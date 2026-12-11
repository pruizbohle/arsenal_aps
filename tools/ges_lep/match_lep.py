import csv, re, sys, collections as C
sys.path.insert(0,'/home/claude/work')
from lep_nivel import *
M=list(csv.DictReader(open('/home/claude/arsenal/data/medicamentos.csv')))
SYN={'insulina retardada nph':'insulina humana isofana','insulina nph':'insulina humana isofana','insulina isofana':'insulina humana isofana','clorhidrato de pramipexole':'pramipexole','pramipexol':'pramipexole','losaran':'losartan','propanolol':'propranolol','anfebutamona':'bupropion','bupropion':'bupropion','divalproato sodico':'acido valproico','divalproato':'acido valproico','valproato':'acido valproico','acenocumarol':'acenocumarol','levodopa/carbidopa':'levodopa/carbidopa'}
CLASS={
 'estatinas':{'atorvastatina','rosuvastatina','simvastatina','lovastatina','pravastatina'},
 'ieca de accion prolongada':{'enalapril','ramipril','lisinopril','perindopril'},
 'antagonistas de los receptores de angiotensina ii':{'losartan','valsartan','candesartan','telmisartan'},
 'antagonista de los receptores de angiotensina ii':{'losartan','valsartan','candesartan','telmisartan'},
 'betabloqueadores':{'atenolol','propranolol','carvedilol','bisoprolol','metoprolol','nebivolol','labetalol'},
 'bloqueador canal ca dihidropiridinicos de accion':{'amlodipino','nifedipino','felodipino'},
 'sulfonilureas':{'glibenclamida','glimepirida','gliclazida'},
 'aines':{'diclofenaco','ibuprofeno','naproxeno','meloxicam','ketoprofeno','ketorolaco','celecoxib','piroxicam','indometacina'},
 'inhibidor selectivo de la ciclooxigenasa -2':{'celecoxib','etoricoxib'},
 'inhibidor de la bomba de protones':{'omeprazol','esomeprazol','pantoprazol','lansoprazol'},
 'corticoide inhalatorio':{'budesonida','fluticasona','beclometasona','ciclesonida'},
 'corticoide inhalatorio/ beta 2 de accion prolong':{'fluticasona/salmeterol','budesonida/formoterol','beclometasona/formoterol'},
 'broncodilatador':{'salbutamol','bromuro de ipratropio','ipratropio','fenoterol','ipratropio/fenoterol'},
 'corticoides':{'dexametasona','prednisona','betametasona','hidrocortisona','metilprednisolona','prednisolona'},
 'laxante evacuante intestinal':{'bisacodilo','lactulosa','polietilenglicol','fosfato'},
 'antiemetico':{'metoclopramida','ondansetron','domperidona'},
 'anticonvulsivantes orales e inyectables / hipnoticos orales e inyectables':{'fenobarbital','fenitoina','clonazepam','diazepam','midazolam','lorazepam'},
 'inhibidores del cotransportador sodio-glucosa 2':{'empagliflozina','dapagliflozina'},
 'heparina bajo peso molecular':{'enoxaparina','heparina'},
 'bifosfonatos':{'acido zoledronico','alendronato'},
 'aines + opioide debil':{'ibuprofeno/codeina','diclofenaco/tramadol'},
}
def comps(s):
    s=n(s).strip()
    s=re.sub(r'\(.*?\)','',s)
    s=re.split(r'\d',s)[0].strip(' ,-')
    s=re.sub(r'\bac\.? ?clavulanico','acido clavulanico',s)
    s=re.sub(r'acido acetil salicilico|acido acetilsalicilico|aspirina','acido acetilsalicilico',s)
    s=re.sub(r'\s+(comprimidos?|comp|crema|gotas?|suspension|jarabe|inhalador|solucion)$','',s)
    s=SYN.get(s,s)
    parts=[SYN.get(p.strip(),p.strip()) for p in re.split(r'\s*/\s*|\s+con\s+|\s*\+\s*',s) if p.strip()]
    return frozenset(parts)
def medkey(m):
    pa=m['principio_activo'] or ''
    if not pa or n(pa)=='insumos': return None
    return comps(pa), n(m['nombre'])
LEPD=C.defaultdict(list)   # (problem,canasta)->rows
rows=[]
for k,rs in can.items():
    for r in rs: rows.append((k,r))
TOP=re.compile(r'crema|ung\b|ung\.|gel\b|ovulo|colirio|otica|oftalm|locion|shampoo|unidad$|2% unidad|al 0\.12% unidad|0\.12% unidad')
def lep_match(m):
    mk=medkey(m); out=[]
    nm=n(m['nombre'])+' '+n(m['forma'])
    if TOP.search(nm) and not re.search(r'colutorio',nm): return []
    for k,r in rows:
        g=n(r[5]); o=n(r[6]); how=None
        if mk:
            ps,_=mk
            gs=comps(g)
            if ps==gs: how='nombre'
            elif o and ps==comps(o): how='nombre (observación)'
            else:
                for cl,mem in CLASS.items():
                    if g.startswith(cl):
                        memc={comps(x) for x in mem}
                        if ps in memc: how='clase: '+r[5].strip()[:50]; break
                if not how and o:
                    for cl,mem in CLASS.items():
                        if o.startswith(cl) and ps in {comps(x) for x in mem}: how='clase (obs)'; break
        if not how:
            if 'aerocamara' in nm and 'aerocamara' in g:
                ped='pediatric' in n(g) or 'menores de 2' in o
                if ('adulto' in nm and 'adulto' in g) or ('pediatric' in nm and ped) or ('neonatal' in nm and ped) or ('adulto' not in nm and 'pediatric' not in nm and 'neonatal' not in nm): how='insumo (aerocámara)'
            elif re.search(r'cepillo|pasta|hilo|seda',nm) and 'kit salud oral' in g: how='insumo (kit salud oral)'
            elif 'fluor' in nm and 'barniz' in nm and 'barniz' in g: how='insumo (flúor barniz)'
            elif 'clorhexidina' in nm and 'clorhexidina' in g: how='nombre'
        if how: out.append((k,r,how))
    # combinados: todos los principios activos figuran por separado en la misma canasta (Circular IF/494-2025)
    if mk and len(mk[0])>1:
        ps=mk[0]
        for k,rs in can.items():
            gl=[comps(r[5]) for r in rs]; ob=[comps(r[6]) for r in rs if r[6]]
            got=[p for p in ps if any(p in g and len(g)==1 for g in gl+ob) or any(p in {x for c in CLASS.values() for x in map(lambda y:y,{p2 for m2 in c for p2 in comps(m2)})} and False for g in gl)]
            if len(got)==len(ps): out.append((k,rs[0],'combinado: cada principio activo figura por separado'))
    return out
if __name__=='__main__':
    res={}
    for m in M:
        ms=lep_match(m)
        if ms: res[m['id']]=ms
    print(len(M),len(res))
    import pickle; pickle.dump({i:[(k,r[5],h) for k,r,h in v] for i,v in res.items()},open('lepmatch.pkl','wb'))
