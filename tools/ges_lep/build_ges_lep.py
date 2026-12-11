# Genera data/ges.csv a partir del LEP (DS 29/2025). Ejecutar: python3 match_lep.py && python3 build_ges_lep.py
import pickle, csv, collections as C, sys
sys.path.insert(0,'/home/claude/work')
from lep_nivel import *
res=pickle.load(open('/home/claude/work/lepmatch.pkl','rb'))
PM=C.defaultdict(list)
for r in csv.DictReader(open('/home/claude/arsenal/data/pm.csv')): PM[r['id']].append(r['programa'])
PMK={7:'cardiovascular',6:'cardiovascular',22:'epilepsia',60:'epilepsia',62:'parkinson',19:'ira-era',20:'ira-era',38:'ira-era',39:'ira-era',61:'ira-era',23:'oral',47:'oral',66:'oral',88:'cirrosis',90:'tabaco',41:'artrosis',76:'hipotiroid'}
OLDP={4,5,7,15,19,20,21,22,23,24,34,37,38,39,41,46,47,60,61,62,66,75,76,80,90,6}  # problemas ya considerados antes
agg={}
for i,v in res.items():
    for k,g,h in v:
        d=agg.setdefault((i,k[0]),{'prob':k[1],'lv':C.Counter(),'can':[]})
        d['lv'][NIV[k][0]]+=1; d['can'].append((NIV[k][0],k[3],h,NIV[k][1]))
REL={N for (i,N),d in agg.items() if d['lv']['APS']}|OLDP
out=[]
for (i,N),d in agg.items():
    lv=d['lv']; pm=[p for p in PM.get(i,[]) if N in PMK and PMK[N] in p.lower()]
    if lv['APS']: nivel='APS'; ev=[c for c in d['can'] if c[0]=='APS']
    elif lv['SM'] and pm: nivel='APS (PM)'; ev=[c for c in d['can'] if c[0]=='SM']
    elif lv['SM']:
        if N not in REL: continue
        nivel='Nivel no explícito'; ev=[c for c in d['can'] if c[0]=='SM']
    else:
        if N not in REL: continue
        nivel='Solo especialidad'; ev=d['can']
    c=ev[0]; how=c[2]
    via='clase' if how.startswith('clase') else 'combinado' if how.startswith('combinado') else 'insumo' if how.startswith('insumo') else 'nombre'
    out.append([i,N,d['prob'],nivel,c[1],via,('programa PM: '+pm[0]) if nivel=='APS (PM)' else c[3]])
order={'APS':0,'APS (PM)':1,'Nivel no explícito':2,'Solo especialidad':3}
out.sort(key=lambda o:(o[0],order[o[3]],o[1]))
with open('/home/claude/arsenal/data/ges.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','numero','problema','nivel','canasta','via','criterio']); w.writerows(out)
print(len(out),C.Counter(o[3] for o in out),len({o[0] for o in out if o[3].startswith('APS')}),'medicamentos con GES en APS')
