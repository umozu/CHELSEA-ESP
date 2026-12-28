// Browser bindings for the same RDKit operations as chelpg_esp/*.py.
#include "network.h"
#include <emscripten/emscripten.h>
#include <nlohmann/json.hpp>
#include <GraphMol/GraphMol.h>
#include <GraphMol/MolOps.h>
#include <GraphMol/SmilesParse/SmilesParse.h>
#include <GraphMol/SmilesParse/SmilesWrite.h>
#include <GraphMol/Depictor/RDDepictor.h>
#include <GraphMol/Descriptors/Crippen.h>
#include <GraphMol/Descriptors/MolSurf.h>
#include <GraphMol/Descriptors/MolDescriptors.h>
#include <GraphMol/Descriptors/Lipinski.h>
#include <GraphMol/DistGeomHelpers/Embedder.h>
#include <GraphMol/ForceFieldHelpers/MMFF/MMFF.h>
#include <GraphMol/Fingerprints/MorganGenerator.h>
#include <GraphMol/FileParsers/FileWriters.h>
#include <GraphMol/Substruct/SubstructMatch.h>
#include <GraphMol/MolDraw2D/MolDraw2DSVG.h>

namespace {
using namespace RDKit;
using namespace RDKit::Descriptors;
using Json = nlohmann::json;
using Str = std::string;
using Ids = std::vector<int>;
using Mol = std::unique_ptr<RWMol>;

Mol parse(const Str& s) {
    if (s.empty()) throw std::invalid_argument("Enter a SMILES string.");
    if (s.size()>512 || s.find_first_of(" \t\n\r|")!=Str::npos)
        throw std::invalid_argument("Enter a single SMILES string without a name or spaces.");
    Mol m(SmilesToMol(s));
    if(!m || !m->getNumAtoms()) throw std::invalid_argument("RDKit could not parse this SMILES.");
    return m;
}

Json validate(const RWMol& m) {
    std::vector<int> fragments;
    if (MolOps::getMolFrags(m,fragments)!=1)
        throw std::invalid_argument("Use one connected molecule. Salts and mixtures are outside the model.");
    bool hetero=false, isotope=false;
    for(auto a:m.atoms()) {
        int z=a->getAtomicNum();
        if (z!=1 && z!=6 && z!=7 && z!=8 && z!=9 && z!=16 && z!=17)
            throw std::invalid_argument(a->getSymbol()+" is unsupported. Use H, C, N, O, F, S or Cl.");
        if (a->getFormalCharge()) throw std::invalid_argument("The model excludes formally charged atoms, including nitro groups.");
        if (a->getNumRadicalElectrons()) throw std::invalid_argument("The model excludes radicals.");
        hetero|=z!=1 && z!=6;
        isotope|=a->getIsotope()!=0;
    }
    double mw=calcAMW(m);
    if(mw<250 || mw>350) throw std::invalid_argument("Molecular weight "+std::to_string(int(std::round(mw)))+" Da is outside 250–350 Da.");
    if(!hetero) throw std::invalid_argument("Include at least one heteroatom.");
    if(m.getNumHeavyAtoms()<13 || m.getNumHeavyAtoms()>26)
        throw std::invalid_argument("Use a molecule with 13–26 heavy atoms.");
    size_t biggest=0;
    for(const auto& ring:m.getRingInfo()->atomRings()) biggest=std::max(biggest,ring.size());
    return {{"mw",mw},{"n_heavy",m.getNumHeavyAtoms()},{"rotatable_bonds",calcNumRotatableBonds(m)},
            {"rings",calcNumRings(m)},{"aromatic_rings",calcNumAromaticRings(m)},{"max_ring_size",biggest},
            {"hbd",calcNumHBD(m)},{"hba",calcNumHBA(m)},{"tpsa",calcTPSA(m)},{"logp_crippen",calcClogP(m)},
            {"fraction_csp3",calcFractionCSP3(m)},{"stereocenters",numAtomStereoCenters(m)},{"isotope",isotope}};
}

Json predict(const Str& smiles, int nconf, const float* w) {
    if(nconf<1 || nconf>50) throw std::invalid_argument("Choose 1 to 50 conformers.");
    auto m=parse(MolToSmiles(*parse(smiles)));
    Json result={{"canonical",MolToSmiles(*m)},{"desc",validate(*m)},{"notes",Json::array()}};
    using Gen = std::unique_ptr<FingerprintGenerator<uint64_t>>;
    static Gen fpgen(MorganFingerprint::getMorganGenerator<uint64_t>(2,false,false,true,false,false));
    static Gen envgen(MorganFingerprint::getMorganGenerator<uint64_t>(2,false,false,true,false,true));
    std::unique_ptr<ExplicitBitVect> fp(fpgen->getFingerprint(*m));
    std::vector<int> bits;
    fp->getOnBits(bits);
    result["bits"]=bits;
    MolOps::addHs(*m);
    if(m->getNumAtoms()<15 || m->getNumAtoms()>61)
        throw std::invalid_argument("Use 15–61 atoms including hydrogen.");
    result["desc"]["n_atoms_with_H"]=m->getNumAtoms();
    AdditionalOutput ao;
    ao.allocateAtomToBits();
    std::unique_ptr<SparseIntVect<uint64_t>> counts(envgen->getSparseCountFingerprint(*m,nullptr,nullptr,-1,&ao));
    result["env"]=*ao.atomToBits;
    Ids z;
    for (auto a:m->atoms()) {
        result["species"].push_back(a->getSymbol());
        z.push_back(a->getAtomicNum());
    }
    for(auto b:m->bonds()) result["bonds"].push_back({b->getBeginAtomIdx(),b->getEndAtomIdx()});
    auto params=DGeomHelpers::ETKDGv3;
    params.randomSeed=42;
    params.enforceChirality=true;
    params.numThreads=1;
    if(nconf>1) params.pruneRmsThresh=0.3;
    auto ids=DGeomHelpers::EmbedMultipleConfs(*m,nconf,params);
    if(ids.empty() && nconf==1) {
        params.useRandomCoords=true;
        ids=DGeomHelpers::EmbedMultipleConfs(*m,1,params);
        result["notes"].push_back("ETKDGv3 required random starting coordinates.");
    }
    if(ids.empty()) throw std::invalid_argument("RDKit could not generate a 3D conformation.");
    int best=0;
    bool converged=true;
    std::vector<double> energies;
    for(int cid:ids) {
        // The Python wrapper uses 100 Å. The shorter C++ convenience
        // default changes nonbonded terms even for some drug-sized inputs.
        auto [status,energy]=MMFF::MMFFOptimizeMolecule(*m,2000,"MMFF94",100.,cid);
        if(status<0 || !std::isfinite(energy)) throw std::invalid_argument("MMFF94 could not optimize this molecule.");
        converged &= status==0;
        std::vector<chelsea::Point> coords;
        for(auto& p:m->getConformer(cid).getPositions()) coords.push_back({p.x,p.y,p.z});
        auto q=chelsea::infer(z,coords,w);
        if(energies.empty() || energy<energies[best]) {
            best=energies.size();
            result["coords"]=coords;
            result["q"]=q;
        }
        energies.push_back(energy);
        result["chargesAll"].push_back(q);
    }
    if(!converged) result["notes"].push_back("MMFF94 did not fully converge for one or more conformers.");
    result["energies"]=energies;
    result["best"]=best;
    result["molblock"]=MolToMolBlock(*m,true,ids[best]);
    return result;
}

Str thumbnail(const RWMol& m,const Ids& core={},Json* sites=nullptr) {
    Ids bonds;
    for(auto b:m.bonds()) {
        if(std::binary_search(core.begin(),core.end(),b->getBeginAtomIdx()) &&
           std::binary_search(core.begin(),core.end(),b->getEndAtomIdx())) bonds.push_back(b->getIdx());
    }
    MolDraw2DSVG draw(320,156);
    auto& opts=draw.drawOptions();
    opts.clearBackground=false;
    opts.padding=.08;
    opts.bondLineWidth=2.3;
    opts.highlightRadius=.49;
    opts.highlightColour={1.,.76,.18};
    if(!core.empty()) assignBWPalette(opts.atomColourPalette);
    draw.drawMolecule(m,&core,&bonds);
    if(sites) for(int i:core) {
        auto p=draw.getDrawCoords(i);
        sites->push_back({p.x,p.y});
    }
    draw.finishDrawing();
    return draw.getDrawingText();
}

std::vector<Ids> matches(const RWMol& m, const Str& smarts) {
    Mol q(SmartsToMol(smarts));
    if(!q) throw std::runtime_error("Invalid functional group definition.");
    std::vector<Ids> res;
    for(auto& match:SubstructMatch(m,*q)) {
        Ids ids;
        for(auto [i,j]:match) ids.push_back(j);
        res.push_back(ids);
    }
    return res;
}

// Reuse the ordered SMARTS lists from functional_groups.py. More specific
// groups take precedence over subsets. Rings stay independently selectable.
Json annotate(const Str& canonical,const Str& nearest,const Json& rules) {
    auto m=parse(canonical);
    RDDepict::compute2DCoords(*m);
    auto near=parse(nearest);
    RDDepict::compute2DCoords(*near);
    Json result={{"query",thumbnail(*m)},{"neighbor",thumbnail(*near)},{"groups",Json::array()}};
    RWMol full(*m);
    MolOps::addHs(full);
    auto add=[&](Str name,Ids core,bool ring) {
        std::sort(core.begin(),core.end());
        std::set<int> atoms(core.begin(),core.end());
        for(int i:core) for(auto a:full.atomNeighbors(full.getAtomWithIdx(i)))
            if(a->getAtomicNum()==1) atoms.insert(a->getIdx());
        result["groups"].push_back({{"name",name},{"atoms",atoms},{"ring",ring},{"core",core}});
    };
    std::vector<Ids> previous;
    for(const auto& rule:rules.at("patterns")) {
        for(Ids ids:matches(*m,rule.at(1))) {
            std::sort(ids.begin(),ids.end());
            if(std::any_of(previous.begin(),previous.end(),[&](const Ids& prior){
                return std::includes(prior.begin(),prior.end(),ids.begin(),ids.end());
            })) continue;
            previous.push_back(ids);
            add(rule.at(0),ids,false);
        }
    }
    std::set<int> exo;
    for(auto& ids:matches(*m,"c=[O,S,N]")) exo.insert(ids.at(0));
    std::map<Ids,Str> names;
    for(auto& rule:rules.at("rings")) {
        for(auto ids:matches(*m,rule.at(1))) {
            std::sort(ids.begin(),ids.end());
            if(std::none_of(ids.begin(),ids.end(),[&](int i){return exo.count(i);})) names[ids]=rule.at(0);
        }
    }
    for(auto ids:m->getRingInfo()->atomRings()) {
        if(!std::all_of(ids.begin(),ids.end(),[&](int i){return m->getAtomWithIdx(i)->getIsAromatic();})) continue;
        std::sort(ids.begin(),ids.end());
        add(names.count(ids)?names.at(ids):"Aromatic ring",ids,true);
    }
    RDDepict::compute2DCoords(full);
    auto& conf=full.getConformer();
    const int n=full.getNumAtoms();
    // Separate coincident labels, preferentially moving hydrogens, then
    // choose a landscape orientation. Only this drawing copy is changed.
    for(int it=0;it<32;++it) {
        std::vector<RDGeom::Point3D> step(n);
        bool crowded=false;
        for(int i=0;i<n;++i) for(int j=i+1;j<n;++j) {
            auto v=conf.getAtomPos(i)-conf.getAtomPos(j);
            double d=v.length();
            if(d>=.88) continue;
            crowded=true;
            if(d<1e-8) v=RDGeom::Point3D(0,1,0); else v/=d;
            const double a=full.getAtomWithIdx(i)->getAtomicNum()==1?4:1;
            const double b=full.getAtomWithIdx(j)->getAtomicNum()==1?4:1;
            v*=(.89-d)/(a+b);
            step[i]+=v*a;
            step[j]-=v*b;
        }
        if(!crowded) break;
        for(int i=0;i<n;++i) conf.setAtomPos(i,conf.getAtomPos(i)+step[i]);
    }
    double best=0,angle=0,sx=0,sy=0;
    for(int k=0;k<36;++k) {
        double t=k*M_PI/36,c=std::cos(t),s=std::sin(t);
        double lo=1e9,hi=-lo,bot=lo,top=hi;
        for(auto p:conf.getPositions()) {
            double x=p.x*c+p.y*s,y=-p.x*s+p.y*c;
            lo=std::min(lo,x);hi=std::max(hi,x);bot=std::min(bot,y);top=std::max(top,y);
        }
        double scale=std::min(694./(hi-lo),416./(top-bot));
        if(scale>best) {best=scale;angle=t;sx=hi-lo;sy=top-bot;}
    }
    for(auto& p:conf.getPositions()) {
        double x=p.x,y=p.y;
        p.x=x*std::cos(angle)+y*std::sin(angle);
        p.y=-x*std::sin(angle)+y*std::cos(angle);
    }
    double scale=std::max(43.,best);
    MolDraw2DSVG draw(std::ceil(sx*scale)+2,std::ceil(sy*scale)+2);
    auto& opts=draw.drawOptions();
    opts.noAtomLabels=true; opts.padding=0; opts.clearBackground=false;
    opts.bondLineWidth=2.1; opts.multipleBondOffset=.095;
    assignBWPalette(opts.atomColourPalette);
    draw.drawMolecule(full);
    for(int i=0;i<n;++i) {
        auto p=draw.getDrawCoords(i);
        result["xy"].push_back({p.x,p.y});
    }
    draw.finishDrawing();
    result["drawing"]=draw.getDrawingText();
    // Use the charge map's orientation. Show explicit H only for members
    // of this group, so even two H on the same parent have separate sites.
    for(auto& group:result["groups"]) {
        Ids core=group["core"];
        group.erase("core");
        RWMol card(*m);
        UINT_VECT parents(core.begin(),core.end());
        MolOps::addHs(card,false,false,&parents);
        Ids sites;
        auto& coords=card.getConformer();
        for(unsigned i=0;i<m->getNumAtoms();++i) coords.setAtomPos(i,conf.getAtomPos(i));
        unsigned h=m->getNumAtoms();
        // RDKit appends H in parent order. Keep the original prediction
        // indices on the card, including isotopes already present in m.
        for(int i:group["atoms"].get<Ids>()) {
            unsigned local=i<m->getNumAtoms()?i:h++;
            if(local>=card.getNumAtoms()) throw std::runtime_error("Missing thumbnail atom.");
            coords.setAtomPos(local,conf.getAtomPos(i));
            sites.push_back(local);
        }
        group["svg"]=thumbnail(card,sites,&group["sites"]);
    }
    return result;
}

// Preview a resolved structure independently of the charge model. Never
// remove fragments or neutralize atoms to force a prediction.
Json structurePreview(const Str& smiles) {
    auto m=parse(smiles);
    if(m->getNumAtoms()>160) throw std::invalid_argument("Structure too large for a preview.");
    RDDepict::compute2DCoords(*m);
    MolDraw2DSVG draw(820,480);
    draw.drawOptions().clearBackground=false;
    draw.drawOptions().padding=.08;
    draw.drawOptions().bondLineWidth=2.6;
    draw.drawMolecule(*m);
    draw.finishDrawing();
    Json result={{"svg",draw.getDrawingText()}};
    // A single illustrative ETKDG conformer, bounded by the WebGL scene's
    // atom and edge limits. A salt or failed embedding stays a 2D drawing.
    std::vector<int> fragments;
    if(MolOps::getMolFrags(*m,fragments)!=1 || m->getNumHeavyAtoms()>42) return result;
    try {
        m->clearConformers();
        MolOps::addHs(*m);
        if(m->getNumAtoms()<2 || m->getNumAtoms()>64 || m->getNumBonds()>96) return result;
        for(auto a:m->atoms()) {
            static const std::set<int> supported={1,5,6,7,8,9,14,15,16,17,35,53};
            if(!supported.count(a->getAtomicNum())) return result;
        }
        auto params=DGeomHelpers::ETKDGv3;
        params.randomSeed=42;
        params.numThreads=1;
        params.maxIterations=40;
        auto id=DGeomHelpers::EmbedMolecule(*m,params);
        if(id<0) return result;
        Json geometry;
        for(auto& p:m->getConformer(id).getPositions()) {
            if(!std::isfinite(p.x+p.y+p.z)) return result;
            geometry["coords"].push_back({p.x,p.y,p.z});
        }
        for(auto a:m->atoms()) geometry["species"].push_back(a->getSymbol());
        for(auto b:m->bonds()) geometry["bonds"].push_back({b->getBeginAtomIdx(),b->getEndAtomIdx()});
        result["geometry"]=geometry;
    } catch(...) { /* Keep the original drawing. */ }
    return result;
}

template<class F> const char* run(F operation) {
    static Str out;
    try { out=operation().dump(); }
    catch(const std::exception& e) { out=Json({{"error",e.what()}}).dump(-1,' ',false,Json::error_handler_t::replace); }
    catch(...) { out=R"({"error":"RDKit could not process this structure."})"; }
    return out.c_str();
}
} // namespace

extern "C" {
EMSCRIPTEN_KEEPALIVE const char* preview(const char* smiles) {
    return run([&]{ return structurePreview(smiles); });
}
EMSCRIPTEN_KEEPALIVE const char* evaluate(const char* smiles,int nconf,const float* weights) {
    return run([&]{ return predict(smiles,nconf,weights); });
}
EMSCRIPTEN_KEEPALIVE const char* depict(const char* canonical,const char* nearest,const char* rules) {
    return run([&]{ return annotate(canonical,nearest,Json::parse(rules)); });
}
// Exposed separately for tests on the fixed validation conformers.
EMSCRIPTEN_KEEPALIVE const char* fixedGeometry(const char* record,const float* weights) {
    return run([&]{
        auto x=Json::parse(record);
        return Json(chelsea::infer(x.at("z").get<Ids>(),x.at("coords").get<std::vector<chelsea::Point>>(),weights));
    });
}
}
