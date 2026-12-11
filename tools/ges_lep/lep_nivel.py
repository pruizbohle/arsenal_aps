import csv, re, unicodedata, collections as C, sys
sys.path.insert(0,'/home/claude/work')
def n(s): return ''.join(c for c in unicodedata.normalize('NFD',(s or '').lower()) if unicodedata.category(c)!='Mn')
R=[r for r in csv.reader(open('/home/claude/work/lep_raw.csv')) if r[1].strip().isdigit()]
can=C.defaultdict(list)
for r in R: can[(int(r[1]),r[2],r[3],r[4])].append(r)
N_ESP=re.compile(r'\besp$|\besp\b|nivel (especialidad|secundario|terciario)|hospitaliz|especialista|nivel de especialidad|atencion especializada|alta complejidad|urgencia')
N_APS=re.compile(r'nivel primario|atencion primaria|\baps\b')
C_APS=re.compile(r'atencion primaria|consultoria de salud mental')
C_WEAK=re.compile(r'^consulta o control medico$|^visita integral de salud mental')
C_ESP=re.compile(r'consulta de psiquiatria|consulta integral de especialidades|neurologo|especialista|hosp\.|dia cama|hospitaliz|unidad de (cuidados|tratamiento)|pabellon|comite|junta medica')
def nivel(k):
    nm=n(k[3]); cont=[n(r[5]) for r in can[k]]
    if N_ESP.search(nm): return 'ESP','nombre de canasta'
    if N_APS.search(nm): return 'APS','nombre de canasta'
    if any(C_APS.search(c) for c in cont):
        return 'APS','incluye consulta/control de APS'
    if any(C_ESP.search(c) for c in cont): return 'ESP','incluye atención de especialidad/hospital y ninguna de APS'
    if any(C_WEAK.search(c) for c in cont): return 'APS','incluye consulta o control médico'
    return 'SM','sin marca de nivel'
NIV={k:nivel(k) for k in can}
