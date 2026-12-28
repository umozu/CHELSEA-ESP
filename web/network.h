// Single-molecule CPU implementation of chelpg_esp/model.py for WebAssembly.
// Weights are the original float32 tensors, packed in layer order by build.py.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <numeric>
#include <stdexcept>
#include <vector>

namespace chelsea {
using Matrix = std::vector<float>;
using Point = std::array<double,3>;

// Transposed weights keep each output row contiguous and vectorizable.
// Process four inputs together to reuse each vector of weights.
template<int K, int N>
Matrix dense(const Matrix& X, const float*& weights, bool bias=true) {
    int rows = X.size() / K;
    const float* W = weights;
    weights += K*N;
    Matrix out(rows*N);
    if (bias) {
        for (int r=0; r<rows; ++r) std::copy_n(weights, N, out.data()+r*N);
        weights += N;
    }
    for (int i=0; i<rows; i+=4) {
        for (int k=0; k<K; ++k) {
            const float* __restrict w = W+k*N;
            float* __restrict y = out.data()+i*N;
            if (i+3 < rows) {
                const float a=X[i*K+k], b=X[(i+1)*K+k], c=X[(i+2)*K+k], d=X[(i+3)*K+k];
                for (int j=0; j<N; ++j) {
                    y[j] += a*w[j]; y[N+j] += b*w[j];
                    y[2*N+j] += c*w[j]; y[3*N+j] += d*w[j];
                }
            } else {
                for (int t=0; t<rows-i; ++t) {
                    float x=X[(i+t)*K+k];
                    for (int j=0; j<N; ++j) y[t*N+j] += x*w[j];
                }
            }
        }
    }
    return out;
}

inline void shiftedSoftplus(Matrix& x) {
    for (auto& v:x) v=(v>20.f ? v : std::log1p(std::exp(v))) - 0.6931471805599453f;
}
inline void silu(Matrix& x) {
    for (auto& v:x) v/=1.f+std::exp(-v);
}

inline Matrix infer(const std::vector<int>& z, const std::vector<Point>& pos, const float* w) {
    constexpr int H=256;
    const int n=z.size();
    if (!w || n<1 || n>61 || pos.size()!=z.size()) throw std::invalid_argument("Invalid atom array.");
    Matrix h(n*H);
    for(int i=0; i<n; ++i) {
        if(z[i]<1 || z[i]>17) throw std::invalid_argument("Unsupported element.");
        std::copy_n(w+z[i]*H,H,h.data()+i*H);
    }
    w+=100*H;
    const float* offsets=w;
    w+=50;
    const float coefficient=*w++;
    // Store each undirected distance once. Truncation is directional, just
    // as in the original index-ordered CUDA neighbor list.
    struct Edge { int to, from, pair; };
    std::vector<Edge> edges;
    std::vector<int> pair(n*n,-1);
    Matrix radial, taper;
    for(int i=0; i<n; ++i) {
        int count=0;
        for(int j=0; j<n && count<32; ++j) {
            if(i==j) continue;
            float d2=0;
            for(int k=0;k<3;++k) {
                float delta=float(pos[i][k])-float(pos[j][k]);
                d2+=delta*delta;
            }
            if(d2>=25.f) continue;
            int& p=pair[std::min(i,j)*n+std::max(i,j)];
            if (p<0) {
                p=taper.size();
                float d=std::sqrt(d2);
                taper.push_back(.5f*(std::cos(d*3.14159265359f/5.f)+1.f));
                for(int k=0;k<50;++k) {
                    float t=d-offsets[k];
                    radial.push_back(std::exp(coefficient*(t*t)));
                }
            }
            edges.push_back({i,j,p});
            ++count;
        }
    }
    for(int l=0;l<6;++l) {
        auto f=dense<50,H>(radial,w);
        shiftedSoftplus(f);
        f=dense<H,H>(f,w);
        auto x=dense<H,H>(h,w,false);
        Matrix agg(n*H);
        for (auto [i,j,p]:edges) {
            const float scale=taper[p];
            for(int k=0;k<H;++k) agg[i*H+k]+=x[j*H+k]*(f[p*H+k]*scale);
        }
        x=dense<H,H>(agg,w);
        shiftedSoftplus(x);
        x=dense<H,H>(x,w);
        for(size_t i=0; i<h.size(); ++i) h[i]+=x[i];
    }
    auto a=dense<H,64>(h,w);
    silu(a);
    auto b=dense<64,32>(a,w);
    silu(b);
    auto q=dense<32,1>(b,w);
    const float mean=std::accumulate(q.begin(),q.end(),0.f)/n;
    for(auto& v:q) {
        v-=mean;
        if(!std::isfinite(v)) throw std::runtime_error("Non-finite charge prediction.");
    }
    return q;
}
} // namespace chelsea
