const spec={"blobs":{"engine":{"length":4757922,"sha256":"e384e643ae5eca3f2657fccfe0a45db7137370859f0a8537fa7fc557e46a51ca"},"weights":{"length":6800080,"sha256":"5e047883981aef9ef25655e4b5eaf4e0a38ce1c518b40975be9eabe19d2ba8ad"},"reference":{"length":31562538,"sha256":"4290bfa36b7f7e2beea08e959b814b3887e8781f5a12a6ef96f3c7065d4b4e8b"},"smiles":{"length":4595554,"sha256":"6d9b6211b008e2ff08fbfce9c5d04976c05711ca08ee3314ee47ae42fbb58358"}},"stats":{"source":"DrugESP-149k training split (MOSES train minus 10% validation, seed 42), 120,742 molecules","hard_limits":{"mw_min":250.0,"mw_max":350.0,"heavy_min":13,"heavy_max":26,"atoms_min":15,"atoms_max":61,"elements":["H","C","N","O","F","S","Cl"],"formal_charges_allowed":false},"descriptor_range_train":{"mw":[250.106,349.88700000000017],"n_heavy":[13.0,26.0],"n_atoms_with_H":[15.0,61.0],"rotatable_bonds":[0.0,7.0],"rings":[0.0,7.0],"aromatic_rings":[0.0,5.0],"max_ring_size":[0.0,7.0],"hbd":[0.0,7.0],"hba":[1.0,11.0],"logp_crippen":[-3.851399999999997,5.5533000000000055],"tpsa":[3.24,179.48],"fraction_csp3":[0.0,1.0],"stereocenters":[0.0,12.0]},"soft_thresholds":{"sim_out":0.4,"sim_border":0.46,"sim_out_pct_test":1.0323791647114031,"sim_border_pct_test":4.565261111483542,"rare_env_count":5},"calibration":{"note":"SchNet errors vs DFT CHELPG on the held-out MOSES test split (14,917 molecules) using the dataset MMFF94 geometries","by_max_tanimoto":[{"lo":0,"hi":0.3,"n_test_mol":11,"mol_mae_mean":0.03984307482678613,"mol_mae_p90":0.07447429204273226},{"lo":0.3,"hi":0.35,"n_test_mol":34,"mol_mae_mean":0.033795146326375376,"mol_mae_p90":0.04129328844752389},{"lo":0.35,"hi":0.4,"n_test_mol":109,"mol_mae_mean":0.024336737157728897,"mol_mae_p90":0.031428014028970816},{"lo":0.4,"hi":0.45,"n_test_mol":401,"mol_mae_mean":0.021152286909962348,"mol_mae_p90":0.02907309830461608},{"lo":0.45,"hi":0.5,"n_test_mol":904,"mol_mae_mean":0.015970435137260933,"mol_mae_p90":0.026013453734865497},{"lo":0.5,"hi":0.6,"n_test_mol":4863,"mol_mae_mean":0.013603344394290529,"mol_mae_p90":0.022890156544893864},{"lo":0.6,"hi":0.7,"n_test_mol":5567,"mol_mae_mean":0.011321152720086372,"mol_mae_p90":0.019689738119222998},{"lo":0.7,"hi":1.0,"n_test_mol":3028,"mol_mae_mean":0.010876619887180703,"mol_mae_p90":0.019632054883202504}],"by_atom_r2_env_count":[{"label":"unseen","count_lo_exclusive":-1,"count_hi_inclusive":0,"n_test_atoms":2550,"atom_mae":0.056272144151884716},{"label":"1-4","count_lo_exclusive":0,"count_hi_inclusive":4,"n_test_atoms":6709,"atom_mae":0.03981139109395488},{"label":"5-20","count_lo_exclusive":4,"count_hi_inclusive":20,"n_test_atoms":17317,"atom_mae":0.030274871539899023},{"label":"21-100","count_lo_exclusive":20,"count_hi_inclusive":100,"n_test_atoms":44008,"atom_mae":0.023690184453485943},{"label":">100","count_lo_exclusive":100,"count_hi_inclusive":null,"n_test_atoms":525796,"atom_mae":0.010613978636514343}],"atom_unseen_r1_mae":0.08179161719030492,"n_atoms_unseen_r1":68},"test_metrics_dataset_geometry":{"split":"test (MOSES test, held out)","n_mol":14917,"n_atoms":596380,"MAE_e":0.012673469414612806,"RMSE_e":0.0278549619766216,"R":0.9960114256411775,"max_abs_err_e":2.866883984472275,"cpu_seconds":57.9,"MAE_H":0.005954032297892389,"MAE_C":0.020151306952044427,"MAE_N":0.01867339029515415,"MAE_O":0.008067048244227036,"MAE_F":0.005289577265923749,"MAE_S":0.01278030691684924,"MAE_Cl":0.005204759666248851,"mol_MAE_median_e":0.010517604340749631,"mol_MAE_p95_e":0.02668435110586122,"dipole_mag_MAE_D":0.2684229019718352,"dipole_vec_RMSE_D":0.6010160069896744,"dipole_mag_MAE_D_DFTchelpg_vs_DFT":1.791636828988526e-05},"rdkit_selfcheck":{"rdkit_version":"2026.09.1","molecules":[{"smiles":"O=C(NCc1ccncc1)N(Cc1ccccc1)Cc1ccco1","fp_hex":"00004000000000000000800010000000000000000000000044000000002000010000000000000000000000000000002104000000000000000000002000040010000000000000004000100000000000020020800000000000000000000000000000001000010000000000000000004000000000000000000000002000000000000000000000200000800000000000001080000000000100800000400000000000000000000000000000000000080000000000000000000020000000000002000000000000040000001000000000000000000000000000000000000220000000000000000000000000002040000000000402020000000000000000000000800000","env_r2":[2951068830,1079545422,3203606855,2693014400,2734943537,2841955068,2098097768,784585256,2098097768,2841955068,998315549,3083310321,378783258,548386637,62162552,3434436707,62162552,548386637,350380515,3597038059,4144129768,2367084896,773593461,1357125064,400044717,2756880952,2756880952,2448859217,3597353386,3597353386,2448859217,723759212,723759212,2448859217,46483999,46483999,46483999,2448859217,723759212,723759212,2448859217,46483999,2581762792]},{"smiles":"CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1","fp_hex":"00000000000000000000000000000000010000000400000000000080000000000000000000000020020000008000002004000000000000000000000000000000000000000000400000000000000080000020000000000000000008088000000400000002000080400010000000104000000000020100000000000010000000000000000040002000800000000000004000800000000100000000000000000000000100000000000000000000080000000000000000000001000000000000000000000000100000000000000000000000000010000000000000000200000000000000000000000000000040000000001000000000000000000000000000000000","env_r2":[1894057299,3060960549,1643603180,221153925,4045721290,186868645,1832316515,379586349,2507733238,4135705401,1964841439,3233187006,3782709195,1833500145,3523652359,583503149,62162552,3434436707,62162552,583503149,3688482231,3688482231,3688482231,2448859217,2448859217,2449133478,1690632014,1690632014,2448859217,46483999,46483999,46483999,2448859217]},{"smiles":"CC1=CC(NS(=O)(=O)C2=CC=C(N)C=C2)=NO1","fp_hex":"08000000000000000000000000000000000000000000000000000000000000800000000000000001000000020000002000000000000000000000000000000200000000000000000000000000000000000020800000000000001000000000000000000000000000000000000000101080000000000000008000000000000000000000000040000000001000000000000080009000800000000000000000000200000000000000000000000000080002000000000000004000080000000000008002000000000000000000000000000000001000000000002000020200000000000008000000000000000040000000000000000000000000000000000000000000","env_r2":[3882077462,689015101,3014227422,3834212775,2502752127,4289046755,1075446706,1075446706,1385455926,4039337685,1481346858,3889067902,965536355,1481346858,4039337685,2895999632,503074166,3493631859,3493631859,3493631859,2449133478,3736410568,2448859217,2448859217,1568358125,1568358125,2448859217,2448859217]}]}},"patterns":[["Anhydride","O=C-O-C=O"],["Imide","O=[#6]~[#7]~[#6]=O"],["Urea","[#7]~[#6](=O)~[#7]"],["Thiourea","[#7]~[#6](=S)~[#7]"],["Carbamate","[#7]~[#6](=O)~[#8;X2;H0]"],["Carbonate","[OX2H0]-C(=O)-[OX2H0]"],["Guanidine","N-C(=N)-N"],["Amidine","N-C=N"],["Carboxylic acid","C(=O)-[OX2H1]"],["Lactam","O=[#6]@[#7]"],["Lactone","O=[#6]@[#8;X2;H0]"],["Amide","O=C-[#7]"],["Thioamide","S=C-N"],["Ester","O=C-[OX2H0]"],["Thioester","O=C-[SX2H0]"],["Acyl halide","O=C-[F,Cl]"],["Aldehyde","[CH1]=O"],["Ketone","[$([C](-[#6])-[#6])]=O"],["Isocyanate","N=C=O"],["Isothiocyanate","N=C=S"],["Sulfonamide","N-S(=O)(=O)"],["Sulfonic acid","[OX2H1]-S(=O)(=O)"],["Sulfonyl halide","[F,Cl]-S(=O)(=O)"],["Sulfonate ester","[OX2H0]-S(=O)(=O)"],["Sulfone","[$(S(-[#6])-[#6])](=O)(=O)"],["Sulfoxide","[$([SX3](-[#6])-[#6])]=O"],["Disulfide","[SX2]-[SX2]"],["Thiol","[SX2H1]"],["Thioether","[$([SX2](-[#6])-[#6])]"],["Nitrile","C#N"],["Oxime","C=N-[OX2H1]"],["Hydrazone","C=N-N"],["Imine","C=N"],["Azo","N=N"],["Primary amine","[NX3H2;$([N]-[#6])]"],["Secondary amine","[NX3H1;$([N](-[#6])-[#6])]"],["Tertiary amine","[$([NX3](-[#6])(-[#6])-[#6])]"],["Phenol","[OX2H1;$([O]-c)]"],["Alcohol","[OX2H1;$([O]-[CX4])]"],["Enol","[OX2H1]-C=C"],["Epoxide","O1CC1"],["Methoxy","[OX2;$([O]-[#6;!H3]);!$([O]-C=[O,S])]-[CH3]"],["Ether","[$([OX2](-[#6])-[#6])]"],["Peroxide","[OX2]-[OX2]"],["Trifluoromethyl","F-C(-F)(-F)"],["Difluoromethyl","F-[CH1]-F"],["Fluoro","[F]"],["Chloro","[Cl]"],["Alkyne","C#C"],["Alkene","C=C"]],"rings":[["Benzene","c1ccccc1"],["Pyridine","n1ccccc1"],["Pyridazine","n1ncccc1"],["Pyrimidine","n1cnccc1"],["Pyrazine","n1ccncc1"],["Pyrrole","n1cccc1"],["Furan","o1cccc1"],["Thiophene","s1cccc1"],["Imidazole","n1cncc1"],["Pyrazole","n1nccc1"],["Oxazole","o1cncc1"],["Isoxazole","o1nccc1"],["Thiazole","s1cncc1"],["Isothiazole","s1nccc1"],["Triazole","n1nncc1"],["Triazole","n1ncnc1"]],"examples":[{"name":"diazepam","smiles":"CN1C2=CC=C(Cl)C=C2C(=NCC1=O)C1=CC=CC=C1","level":"in-domain","max_sim":0.75},{"name":"sulfamethoxazole","smiles":"CC1=CC(NS(=O)(=O)C2=CC=C(N)C=C2)=NO1","level":"in-domain","max_sim":0.551},{"name":"trimethoprim","smiles":"COC1=CC(CC2=CN=C(N)N=C2N)=CC(OC)=C1OC","level":"in-domain","max_sim":0.725},{"name":"flumazenil","smiles":"CCOC(=O)C1=C2CN(C)C(=O)C3=CC(F)=CC=C3N2C=N1","level":"in-domain","max_sim":0.796},{"name":"leflunomide","smiles":"CC1=C(C=NO1)C(=O)NC1=CC=C(C=C1)C(F)(F)F","level":"in-domain","max_sim":0.651},{"name":"mirtazapine","smiles":"CN1CCN2C(C1)C1=C(CC3=C2N=CC=C3)C=CC=C1","level":"in-domain","max_sim":0.604},{"name":"oxcarbazepine","smiles":"NC(=O)N1C2=CC=CC=C2C(=O)CC2=C1C=CC=C2","level":"in-domain","max_sim":1.0},{"name":"propranolol","smiles":"CC(C)NCC(O)COC1=C2C=CC=CC2=CC=C1","level":"borderline","max_sim":0.531},{"name":"letrozole","smiles":"N#CC1=CC=C(C=C1)C(N1C=NC=N1)C1=CC=C(C=C1)C#N","level":"borderline","max_sim":0.758},{"name":"fentanyl","smiles":"CCC(=O)N(C1CCN(CCC2=CC=CC=C2)CC1)C1=CC=CC=C1","level":"in-domain","max_sim":0.462},{"name":"aspirin (too small)","smiles":"CC(=O)Oc1ccccc1C(=O)O","level":"rejected","max_sim":null,"first_error":"Molecular weight 180.2 Da is outside the training range 250-350 Da."},{"name":"nifedipine (nitro group = charged atoms)","smiles":"COC(=O)C1=C(C)NC(C)=C(C1C1=C(C=CC=C1)[N+]([O-])=O)C(=O)OC","level":"rejected","max_sim":null,"first_error":"Formally charged atoms (N22(+1), O24(-1)). The training set has no charged atoms at all (n"},{"name":"bromazepam (Br not in training set)","smiles":"O=C1CN=C(c2ccccn2)c2cc(Br)ccc2N1","level":"rejected","max_sim":null,"first_error":"Element(s) Br not in the training set (allowed: H, C, N, O, F, S, Cl)."},{"name":"sodium salicylate (salt)","smiles":"O=C([O-])c1ccccc1O.[Na+]","level":"rejected","max_sim":null,"first_error":"2 disconnected fragments (salt or mixture). The training set has single molecules only; th"}],"radii":{"cosmo":{"H":1.3,"C":2.0,"N":1.83,"O":1.72,"F":1.72,"S":2.16,"Cl":2.05},"bondi":{"H":1.2,"C":1.7,"N":1.55,"O":1.52,"F":1.47,"S":1.8,"Cl":1.75}},"ball":{"H":0.22,"C":0.34,"N":0.33,"O":0.32,"F":0.3,"S":0.42,"Cl":0.4},"cpk":{"H":"#EDEDED","C":"#5A5A5A","N":"#2F55E6","O":"#E8342A","F":"#7BD148","S":"#E6C229","Cl":"#25C26E"},"factor":332.063330093,"debye":4.80320427,"provenance":{"software":"CHELSEA 0.1.0","software_author":"Umut Ozuguzel","model_revision":"b73c53986bb93233c28db603ab814e4d5f0161ed","paper_doi":"10.1038/s41597-026-08831-7","dataset_doi":"10.5281/zenodo.21709579"}};
const triangleCases = "/////////////////////wAIA/////////////////8AAQn/////////////////AQgDCQgB/////////////wECCv////////////////8ACAMBAgr/////////////CQIKAAIJ/////////////wIIAwIKCAoJCP////////8DCwL/////////////////AAsCCAsA/////////////wEJAAIDC/////////////8BCwIBCQsJCAv/////////AwoBCwoD/////////////wAKAQAICggLCv////////8DCQADCwkLCgn/////////CQgKCggL/////////////wQHCP////////////////8EAwAHAwT/////////////AAEJCAQH/////////////wQBCQQHAQcDAf////////8BAgoIBAf/////////////AwQHAwAEAQIK/////////wkCCgkAAggEB/////////8CCgkCCQcCBwMHCQT/////CAQHAwsC/////////////wsEBwsCBAIABP////////8JAAEIBAcCAwv/////////BAcLCQQLCQsCCQIB/////wMKAQMLCgcIBP////////8BCwoBBAsBAAQHCwT/////BAcICQALCQsKCwAD/////wQHCwQLCQkLCv////////8JBQT/////////////////CQUEAAgD/////////////wAFBAEFAP////////////8IBQQIAwUDAQX/////////AQIKCQUE/////////////wMACAECCgQJBf////////8FAgoFBAIEAAL/////////AgoFAwIFAwUEAwQI/////wkFBAIDC/////////////8ACwIACAsECQX/////////AAUEAAEFAgML/////////wIBBQIFCAIICwQIBf////8KAwsKAQMJBQT/////////BAkFAAgBCAoBCAsK/////wUEAAUACwULCgsAA/////8FBAgFCAoKCAv/////////CQcIBQcJ/////////////wkDAAkFAwUHA/////////8ABwgAAQcBBQf/////////AQUDAwUH/////////////wkHCAkFBwoBAv////////8KAQIJBQAFAwAFBwP/////CAACCAIFCAUHCgUC/////wIKBQIFAwMFB/////////8HCQUHCAkDCwL/////////CQUHCQcCCQIAAgcL/////wIDCwABCAEHCAEFB/////8LAgELAQcHAQX/////////CQUICAUHCgEDCgML/////wUHAAUACQcLAAEACgsKAP8LCgALAAMKBQAIAAcFBwD/CwoFBwsF/////////////woGBf////////////////8ACAMFCgb/////////////CQABBQoG/////////////wEIAwEJCAUKBv////////8BBgUCBgH/////////////AQYFAQIGAwAI/////////wkGBQkABgACBv////////8FCQgFCAIFAgYDAgj/////AgMLCgYF/////////////wsACAsCAAoGBf////////8AAQkCAwsFCgb/////////BQoGAQkCCQsCCQgL/////wYDCwYFAwUBA/////////8ACAsACwUABQEFCwb/////AwsGAAMGAAYFAAUJ/////wYFCQYJCwsJCP////////8FCgYEBwj/////////////BAMABAcDBgUK/////////wEJAAUKBggEB/////////8KBgUBCQcBBwMHCQT/////BgECBgUBBAcI/////////wECBQUCBgMABAMEB/////8IBAcJAAUABgUAAgb/////BwMJBwkEAwIJBQkGAgYJ/wMLAgcIBAoGBf////////8FCgYEBwIEAgACBwv/////AAEJBAcIAgMLBQoG/////wkCAQkLAgkECwcLBAUKBv8IBAcDCwUDBQEFCwb/////BQELBQsGAQALBwsEAAQL/wAFCQAGBQADBgsGAwgEB/8GBQkGCQsEBwkHCwn/////CgQJBgQK/////////////wQKBgQJCgAIA/////////8KAAEKBgAGBAD/////////CAMBCAEGCAYEBgEK/////wEECQECBAIGBP////////8DAAgBAgkCBAkCBgT/////AAIEBAIG/////////////wgDAggCBAQCBv////////8KBAkKBgQLAgP/////////AAgCAggLBAkKBAoG/////wMLAgABBgAGBAYBCv////8GBAEGAQoECAECAQsICwH/CQYECQMGCQEDCwYD/////wgLAQgBAAsGAQkBBAYEAf8DCwYDBgAABgT/////////BgQICwYI/////////////wcKBgcICggJCv////////8ABwMACgcACQoGBwr/////CgYHAQoHAQcIAQgA/////woGBwoHAQEHA/////////8BAgYBBggBCAkIBgf/////AgYJAgkBBgcJAAkDBwMJ/wcIAAcABgYAAv////////8HAwIGBwL/////////////AgMLCgYICggJCAYH/////wIABwIHCwAJBwYHCgkKB/8BCAABBwgBCgcGBwoCAwv/CwIBCwEHCgYBBgcB/////wgJBggGBwkBBgsGAwEDBv8ACQELBgf/////////////BwgABwAGAwsACwYA/////wcLBv////////////////8HBgv/////////////////AwAICwcG/////////////wABCQsHBv////////////8IAQkIAwELBwb/////////CgECBgsH/////////////wECCgMACAYLB/////////8CCQACCgkGCwf/////////BgsHAgoDCggDCgkI/////wcCAwYCB/////////////8HAAgHBgAGAgD/////////AgcGAgMHAAEJ/////////wEGAgEIBgEJCAgHBv////8KBwYKAQcBAwf/////////CgcGAQcKAQgHAQAI/////wADBwAHCgAKCQYKB/////8HBgoHCggICgn/////////BggECwgG/////////////wMGCwMABgAEBv////////8IBgsIBAYJAAH/////////CQQGCQYDCQMBCwMG/////wYIBAYLCAIKAf////////8BAgoDAAsABgsABAb/////BAsIBAYLAAIJAgoJ/////woJAwoDAgkEAwsDBgQGA/8IAgMIBAIEBgL/////////AAQCBAYC/////////////wEJAAIDBAIEBgQDCP////8BCQQBBAICBAb/////////CAEDCAYBCAQGBgoB/////woBAAoABgYABP////////8EBgMEAwgGCgMAAwkKCQP/CgkEBgoE/////////////wQJBQcGC/////////////8ACAMECQULBwb/////////BQABBQQABwYL/////////wsHBggDBAMFBAMBBf////8JBQQKAQIHBgv/////////BgsHAQIKAAgDBAkF/////wcGCwUECgQCCgQAAv////8DBAgDBQQDAgUKBQILBwb/BwIDBwYCBQQJ/////////wkFBAAIBgAGAgYIB/////8DBgIDBwYBBQAFBAD/////BgIIBggHAgEIBAgFAQUI/wkFBAoBBgEHBgEDB/////8BBgoBBwYBAAcIBwAJBQT/BAAKBAoFAAMKBgoHAwcK/wcGCgcKCAUECgQICv////8GCQUGCwkLCAn/////////AwYLAAYDAAUGAAkF/////wALCAAFCwABBQUGC/////8GCwMGAwUFAwH/////////AQIKCQULCQsICwUG/////wALAwAGCwAJBgUGCQECCv8LCAULBQYIAAUKBQIAAgX/BgsDBgMFAgoDCgUD/////wUICQUCCAUGAgMIAv////8JBQYJBgAABgL/////////AQUIAQgABQYIAwgCBgII/wEFBgIBBv////////////8BAwYBBgoDCAYFBgkICQb/CgEACgAGCQUABQYA/////wADCAUGCv////////////8KBQb/////////////////CwUKBwUL/////////////wsFCgsHBQgDAP////////8FCwcFCgsBCQD/////////CgcFCgsHCQgBCAMB/////wsBAgsHAQcFAf////////8ACAMBAgcBBwUHAgv/////CQcFCQIHCQACAgsH/////wcFAgcCCwUJAgMCCAkIAv8CBQoCAwUDBwX/////////CAIACAUCCAcFCgIF/////wkAAQUKAwUDBwMKAv////8JCAIJAgEIBwIKAgUHBQL/AQMFAwcF/////////////wAIBwAHAQEHBf////////8JAAMJAwUFAwf/////////CQgHBQkH/////////////wUIBAUKCAoLCP////////8FAAQFCwAFCgsLAwD/////AAEJCAQKCAoLCgQF/////woLBAoEBQsDBAkEAQMBBP8CBQECCAUCCwgEBQj/////AAQLAAsDBAULAgsBBQEL/wACBQAFCQILBQQFCAsIBf8JBAUCCwP/////////////AgUKAwUCAwQFAwgE/////wUKAgUCBAQCAP////////8DCgIDBQoDCAUEBQgAAQn/BQoCBQIEAQkCCQQC/////wgEBQgFAwMFAf////////8ABAUBAAX/////////////CAQFCAUDCQAFAAMF/////wkEBf////////////////8ECwcECQsJCgv/////////AAgDBAkHCQsHCQoL/////wEKCwELBAEEAAcEC/////8DAQQDBAgBCgQHBAsKCwT/BAsHCQsECQILCQEC/////wkHBAkLBwkBCwILAQAIA/8LBwQLBAICBAD/////////CwcECwQCCAMEAwIE/////wIJCgIHCQIDBwcECf////8JCgcJBwQKAgcIBwACAAf/AwcKAwoCBwQKAQoABAAK/wEKAggHBP////////////8ECQEEAQcHAQP/////////BAkBBAEHAAgBCAcB/////wQAAwcEA/////////////8ECAf/////////////////CQoICgsI/////////////wMACQMJCwsJCv////////8AAQoACggICgv/////////AwEKCwMK/////////////wECCwELCQkLCP////////8DAAkDCQsBAgkCCwn/////AAILCAAL/////////////wMCC/////////////////8CAwgCCAoKCAn/////////CQoCAAkC/////////////wIDCAIICgABCAEKCP////8BCgL/////////////////AQMICQEI/////////////wAJAf////////////////8AAwj//////////////////////////////////////w==";
// Inference and all structure processing run only inside a dedicated Worker.
function unpackReference(buffer, smiles) {
    const [n, n1, n2] = new Uint32Array(buffer, 0, 3);
    let offset = 12;
    function words(count) {
        const view = new Uint32Array(buffer, offset, count);
        offset += count * 4;
        return view;
    }
    const env = [[words(n1), words(n1)], [words(n2), words(n2)]];
    const fps = words(n * 64), pops = new Uint8Array(buffer, offset);
    const strings = new TextDecoder().decode(smiles).trimEnd().split(/\r?\n/);
    if (pops.length !== n || strings.length !== n) throw Error('Invalid training reference.');

    function lookup([ids, counts], value) {
        let a = 0, b = ids.length;
        while (a < b) {
            const mid = (a + b) >>> 1;
            if (ids[mid] < value) a = mid + 1;
            else b = mid;
        }
        return ids[a] === value && a < ids.length ? counts[a] : 0;
    }
    function neighbors(bits) {
        // Original np.packbits layout. Skip query words containing no set bits.
        const packed = new Uint8Array(256);
        for (const bit of bits) packed[bit >>> 3] |= 128 >>> (bit & 7);
        const query = new Uint32Array(packed.buffer);
        const cols = Uint8Array.from(Array.from(query.keys()).filter(i => query[i]));
        const best = [];
        for (let i = 0; i < n; i++) {
            let count = 0;
            for (let j = 0; j < cols.length; j++) {
                const col = cols[j];
                let w = fps[i * 64 + col] & query[col];
                w -= (w >>> 1) & 0x55555555;
                w = (w & 0x33333333) + ((w >>> 2) & 0x33333333);
                count += Math.imul(((w + (w >>> 4)) & 0x0f0f0f0f), 0x01010101) >>> 24;
            }
            const score = count / Math.max(1, bits.length + pops[i] - count);
            if (best.length === 3 && best[2].tanimoto >= score) continue;
            best.push({smiles: strings[i], tanimoto: score});
            best.sort((a,b) => b.tanimoto - a.tanimoto);
            if (best.length > 3) best.pop();
        }
        return best;
    }
    return d => {
        const t = spec.stats.soft_thresholds, messages = [];
        d.neighbors = neighbors(d.bits);
        d.similarity = d.neighbors[0].tanimoto;
        d.counts = d.env.map(row => [lookup(env[0], row[1]), lookup(env[1], row[2])]);
        const labels = {rotatable_bonds:'Rotatable bonds', max_ring_size:'Largest ring size',
            rings:'Ring count', stereocenters:'Stereocenters', logp_crippen:'Crippen logP', tpsa:'TPSA'};
        for (const [key,label] of Object.entries(labels)) {
            const [lo,hi] = spec.stats.descriptor_range_train[key];
            const v = d.desc[key];
            if (v < lo || v > hi) messages.push(label + ' falls outside the training range.');
        }
        if (d.desc.isotope) messages.push('Isotopes affect the molecular mass but are ignored by the model.');
        const missing = r => d.counts.flatMap((row,i) => row[r] ? [] : [d.species[i] + i]);
        const first = missing(0), second = missing(1);
        if (first.length) messages.push('Unseen first-shell environment at ' + first.join(', ') + '. Treat these charges with caution.');
        else if (second.length) messages.push('Unseen radius-2 environment at ' + second.join(', ') + '.');
        if (d.similarity < t.sim_border) messages.push('Low similarity to training molecules. Interpret predictions cautiously.');
        d.level = first.length || d.similarity < t.sim_out ? 'out-of-domain' : messages.length ? 'borderline' : 'in-domain';
        d.warnings = messages;
        delete d.env;
        delete d.bits;
    };
}

const spiral = Array.from({length:200}, (_,i) => {
    const y = 1 - 2*i/199, r = Math.sqrt(Math.max(0,1-y*y)), theta = Math.PI*(3-Math.sqrt(5))*i;
    return [r*Math.cos(theta),y,r*Math.sin(theta)];
});

function potential(x,y,z,d) {
    let sum=0;
    for (let j=0; j<d.q.length; ++j) {
        const p=d.coords[j], a=x-p[0], b=y-p[1], c=z-p[2];
        sum += d.q[j]/Math.sqrt(a*a+b*b+c*c);
    }
    return spec.factor*sum;
}

function pointSurface(d, includePoints) {
    const radii=d.species.map(s => spec.radii[d.radii][s]);
    const points=[], xyz=d.coords;
    let low=null, high=null;
    for (let i=0; i<xyz.length; ++i) {
        const a=xyz[i], r=radii[i];
        next: for (const u of spiral) {
            const x=a[0]+u[0]*r, y=a[1]+u[1]*r, z=a[2]+u[2]*r;
            for (let j=0; j<xyz.length; ++j) {
                const p=xyz[j], dx=p[0]-x, dy=p[1]-y, dz=p[2]-z;
                if (dx*dx+dy*dy+dz*dz < (radii[j]*.99)**2) continue next;
            }
            const v=potential(x,y,z,d);
            if (includePoints) points.push([x,y,z,v,i]);
            if (!low || v<low.value) low={p:[x,y,z],value:v,owner:i};
            if (!high || v>high.value) high={p:[x,y,z],value:v,owner:i};
        }
    }
    if (!low || !high) throw Error('No exposed surface points.');
    if (includePoints) d.points=points;
    d.extrema=[low,high];
    d.dipole=[0,1,2].map(k=>xyz.reduce((s,p,i)=>s+p[k]*d.q[i],0)*spec.debye);
    d.moment=Math.hypot(...d.dipole);
}

// Classic marching cubes on the same union-of-spheres signed distance as the
// Python app. The table is from scikit-image, see RUNTIME-LICENSES.txt.
// Only the mesh, histogram and auto scale use this grid. The analytic WebGL
// surface and the scientific extrema above are independent of triangulation.
const cases = Int8Array.from(atob(triangleCases), c=>c.charCodeAt(0));
const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const ends=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];

function buildMesh(d) {
    const h=d.spacing, r=d.species.map(s=>spec.radii[d.radii][s]), pad=Math.max(...r)+2*h+.1;
    const lo=[0,1,2].map(k=>Math.min(...d.coords.map(p=>p[k]))-pad);
    const dims=lo.map((v,k)=>Math.ceil((Math.max(...d.coords.map(p=>p[k]))+pad-v)/h)+1);
    const [nx,ny,nz]=dims, yz=ny*nz, volume=new Float32Array(nx*yz).fill(Infinity);
    // Vertices of cubes crossing a sphere are within sqrt(3)*h of it.
    d.coords.forEach((p,i)=>{
        const extent=r[i]+2*h;
        const lower=lo.map((a,k)=>Math.max(0,Math.floor((p[k]-extent-a)/h)));
        const upper=lo.map((a,k)=>Math.min(dims[k]-1,Math.ceil((p[k]+extent-a)/h)));
        for(let x=lower[0];x<=upper[0];x++) {
            const dx=(x*h+lo[0]-p[0])**2;
            for(let y=lower[1];y<=upper[1];y++) {
                const dxy=dx+(y*h+lo[1]-p[1])**2;
                for(let z=lower[2];z<=upper[2];z++) {
                    const k=x*yz+y*nz+z;
                    volume[k]=Math.min(volume[k],Math.sqrt(dxy+(z*h+lo[2]-p[2])**2)-r[i]);
                }
            }
        }
    });
    const offsets=corners.map(([x,y,z])=>x*yz+y*nz+z);
    const vertices=[], faces=[], values=[], indices=new Map();
    function vertex(edge,base,x,y,z) {
        const [a,b]=ends[edge], ia=base+offsets[a], ib=base+offsets[b];
        const key=Math.min(ia,ib)*3+(edge>=8?2:edge%2);
        if (indices.has(key)) return indices.get(key);
        const t=volume[ia]/(volume[ia]-volume[ib]);
        const p=[x,y,z].map((v,k)=>lo[k]+h*(v+corners[a][k]+t*(corners[b][k]-corners[a][k])));
        const index=vertices.length;
        vertices.push(p);
        values.push(potential(...p,d));
        indices.set(key,index);
        return index;
    }
    for(let x=0;x<nx-1;x++) for(let y=0;y<ny-1;y++) for(let z=0;z<nz-1;z++) {
        const base=x*yz+y*nz+z;
        let mask=0;
        for(let j=0;j<8;j++) if(volume[base+offsets[j]]<0) mask|=1<<j;
        if(!mask || mask===255) continue;
        for(let j=mask*16;cases[j]>=0;j+=3) {
            const a=vertex(cases[j],base,x,y,z), b=vertex(cases[j+1],base,x,y,z);
            const c=vertex(cases[j+2],base,x,y,z);
            faces.push([a,c,b]);
        }
    }
    if(!faces.length) throw Error('Could not triangulate the molecular surface.');
    const abs=Float64Array.from(values,Math.abs).sort(), q=.995*(abs.length-1), k=Math.floor(q);
    d.limit=Math.max(1,abs[k]+(q-k)*(abs[Math.ceil(q)]-abs[k]));
    d.mesh={vertices,faces,values};
    const samples=[],areas=[0,0],sums=[0,0];
    const bins=Array(48).fill(0), range=Math.max(1,Math.ceil(abs[abs.length-1]/5)*5);
    let total=0;
    for(const [i,j,k] of faces) {
        const a=vertices[i],b=vertices[j],c=vertices[k];
        const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
        const u=c[0]-a[0], v=c[1]-a[1], w=c[2]-a[2];
        const area=.5*Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u);
        const val=(values[i]+values[j]+values[k])/3, side=val>0?1:0;
        samples.push([area,val,side]);
        total+=area;
        areas[side]+=area;
        sums[side]+=area*val;
        bins[Math.min(47,Math.max(0,Math.floor((val/range+1)*24)))]+=area;
    }
    const means=sums.map((s,i)=>areas[i]?s/areas[i]:0), mean=(sums[0]+sums[1])/total;
    const vars=[0,0];
    let pi=0;
    for(const [area,val,side] of samples) {
        if(areas[side]) vars[side]+=area*(val-means[side])**2/areas[side];
        pi+=area*Math.abs(val-mean)/total;
    }
    const variance=vars[0]+vars[1];
    d.stats={area_A2:total,area_pos_A2:areas[1],area_neg_A2:areas[0],V_mean:mean,V_pos_mean:means[1],
        V_neg_mean:means[0],sigma2_pos:vars[1],sigma2_neg:vars[0],sigma2_tot:variance,
        nu_balance:variance?vars[0]*vars[1]/variance**2:0,Pi_avg_dev:pi};
    d.histogram={range,bins};
}
// All downloads are static, same-origin and independent of the submitted molecule.
const version = self.location.search;
importScripts('engine.js' + version);

async function load(name) {
    const response=await fetch(name+'.bin'+version);
    if(!response.ok) throw Error('Unable to load '+name+' (HTTP '+response.status+').');
    const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    if (bytes.byteLength!==spec.blobs[name].length || hex!==spec.blobs[name].sha256)
        throw Error('Unexpected '+name+' contents. Reload the page.');
    return bytes;
}

let evaluate, depict, preview, domain, weights;
let batch=[], stopped=false;
const rules=JSON.stringify({patterns:spec.patterns,rings:spec.rings});

async function initialize() {
    const [engine,model,ref,smiles]=await Promise.all([
        load('engine').then(bytes=>WebAssembly.compile(bytes)).then(module=>initCHELSEA({
            instantiateWasm(imports,receive) {
                const instance=new WebAssembly.Instance(module,imports);
                receive(instance,module);
                return instance.exports;
            },
            printErr:()=>{}
        })),
        load('weights'),load('reference'),load('smiles')
    ]);
    weights=engine._malloc(model.byteLength);
    engine.HEAPU8.set(new Uint8Array(model),weights);
    evaluate=engine.cwrap('evaluate','string',['string','number','number']);
    depict=engine.cwrap('depict','string',['string','string','string']);
    preview=engine.cwrap('preview','string',['string']);
    domain=unpackReference(ref,smiles);
    postMessage({type:'ready'});
}

function predict(item,settings) {
    const d=JSON.parse(evaluate(item.smiles,settings.nconf,weights));
    if(d.error) throw Error(d.error);
    Object.assign(d,item,settings);
    domain(d);
    pointSurface(d,false);
    return d;
}

function display(prediction,index=null) {
    const d={...prediction};
    d.art=JSON.parse(depict(d.canonical,d.neighbors[0].smiles,rules));
    if(d.art.error) throw Error(d.art.error);
    pointSurface(d,true);
    buildMesh(d);
    postMessage({type:'result',d,index});
}

async function runBatch(items,settings) {
    stopped=false;
    batch=[];
    for(const item of items) {
        if(stopped) break;
        let row;
        try { row=predict(item,{...settings,nconf:1}); }
        catch(e) { row={...item,error:e.message,level:'rejected'}; }
        batch.push(row);
        postMessage({type:'row',row});
        // Yield between molecules so Stop remains responsive.
        await new Promise(resolve=>setTimeout(resolve,0));
    }
    const first=batch.findIndex(row=>!row.error);
    if(first>=0) display(batch[first],first);
    postMessage({type:'complete',stopped});
}

self.onmessage=async ({data})=>{
    try {
        if(data.type==='predict') display(predict(data.item,data.settings));
        if(data.type==='batch') await runBatch(data.items,data.settings);
        if(data.type==='show') display(batch[data.index],data.index);
        if(data.type==='stop') stopped=true;
    } catch(e) {
        if(data.type==='predict' && data.item.lookup) {
            const drawing=JSON.parse(preview(data.item.smiles));
            if(drawing.svg) {
                postMessage({type:'preview',drawing,name:data.item.name,reason:e.message});
                return;
            }
        }
        postMessage({type:'error',message:e.message || 'Could not compute this molecule.'});
    }
};
initialize().catch(e=>postMessage({type:'fatal',message:e.message || 'The browser engine could not start.'}));
