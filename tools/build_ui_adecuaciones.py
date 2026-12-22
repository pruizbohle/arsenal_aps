import csv
D='data/'
M=list(csv.DictReader(open(D+'medicamentos.csv'))); H=list(M[0].keys())
CH='Receta cheque'; RR='Receta retenida'
L2='Lista II · DS 405/1983'; L3='Lista III · DS 405/1983'; L4='Lista IV · DS 405/1983'; EST='Estupefaciente · DS 404/1983'
CTRL={'B216':(CH,L2),'P239':(CH,L2),'B127':(CH,L3),'P134':(CH,L3),'P36':(CH,L3),
 'B228':(CH,EST),'B229':(CH,EST),'B230':(CH,EST),'B128':(CH,EST),'B211':(CH,EST),'B248':(CH,EST),
 'B19':(RR,L4),'B68':(RR,L4),'B69':(RR,L4),'B89':(RR,L4),'B90':(RR,L4),'B202':(RR,L4),'B203':(RR,L4),'B223':(RR,L4),
 'B66':(RR,'Benzodiazepina; verificar lista vigente'),'B333':(RR,'Hipnótico; verificar lista vigente'),'C1':(RR,L4)}
# aciclovir crema: se muestra el descriptor de la planilla (estaba oculto por «sin stock»)
for m in M:
    if m['id']=='B1':
        m.update(nombre_ssasur='ACICLOVIR 5% CREMA X 5 GR',codigo_ssasur='51142031-32-113-113',cotejo='Coincide',
                 cotejo_detalle='Descriptor vigente en la planilla (estado de stock en la planilla: «Sin stock»).')
# clotiazepam: solo por actas del Comité de Farmacia
if not any(m['id']=='C1' for m in M):
    c=dict.fromkeys(H,''); c.update(id='C1',origen='Solo planilla',nombre='Clotiazepam 10 mg CM',principio_activo='Clotiazepam',dosis='10 mg',forma='CM',dsm='√',
        cotejo='Solo en planilla',cotejo_detalle='No figura en la resolución ni tiene descriptor vigente; se usa el stock según las actas del Comité de Farmacia.',clasificacion='Ansiolíticos')
    M.append(c)
H2=[h for h in H if h!='alerta']+['control','control_nota']
for m in M:
    m['control'],m['control_nota']=CTRL.get(m['id'],('',''))
    m.pop('alerta',None)
w=csv.DictWriter(open(D+'medicamentos.csv','w',newline=''),fieldnames=H2); w.writeheader(); w.writerows(M)
print('controlados:',sum(1 for m in M if m['control']))
# comité: notas de clotiazepam
cm=list(csv.DictReader(open(D+'comite.csv')))
if not any(r['id']=='C1' for r in cm):
    cm+= [dict(id='C1',acta_n='29',acta_fecha='2026-08-05',nota='Coadyuvante en inicio de tratamiento de salud mental, máximo 1 mes (30 comp), en receta de morbilidad. Hasta agotar stock (quedaban ~3.210). Se pedirá V°B° a la encargada del convenio.'),
          dict(id='C1',acta_n='27',acta_fecha='2026-04-27',nota='Saldo de canasta 2024: se sugiere liberar para pacientes de CESFAM; el criterio se definirá en el subcomité.'),
          dict(id='C1',acta_n='11',acta_fecha='2025-05-07',nota='No se continúa comprando. El stock disponible se prescribe SOLO a apoderados/cuidadores/padres de usuarios del PRAPS, como morbilidad uso SOS (1 tratamiento por centro).')]
    csv.DictWriter(open(D+'comite.csv','w',newline=''),fieldnames=['id','acta_n','acta_fecha','nota']).writeheader
    w2=csv.DictWriter(open(D+'comite.csv','w',newline=''),fieldnames=['id','acta_n','acta_fecha','nota']); w2.writeheader(); w2.writerows(cm)
# cotejo_base: aciclovir crema
cb=list(csv.DictReader(open(D+'cotejo_base.csv'))); hb=list(cb[0].keys())
for r in cb:
    if r['base_principio_activo']=='Aciclovir' and r['base_dosis']=='5%':
        r.update(estado='Coincide',nombre_ssasur='ACICLOVIR 5% CREMA X 5 GR',codigo='51142031-32-113-113',detalle='Descriptor vigente en la planilla (estado de stock en la planilla: «Sin stock»).')
w3=csv.DictWriter(open(D+'cotejo_base.csv','w',newline=''),fieldnames=hb); w3.writeheader(); w3.writerows(cb)
# matronas: productos del arsenal por ámbito
MP=[('Parto normal',['B250','B111','P360','B163','B162','B254','P6'],''),
 ('Planificación familiar y regulación de la fertilidad',['B122','B123','B124','B192','B193','B194','B195','B206','B207','B208','B238','P211','B274','B311','B199'],''),
 ('Embarazo',['B129','B4','B5','P38','P39','B46'],''),
 ('Control de la diada',['B266'],'Vitamina D 400 UI: no hay un producto específico en el arsenal; el polivitamínico ACD en gotas es el único con vitamina D (confirmar la dosis por gota)'),
 ('Consulta ginecológica',['B221','B222','B82','B81','B134','P167','B258'],'Tinidazol (comprimidos): no figura en el arsenal')]
rows=[]
for a,ids,nota in MP:
    rows+= [dict(ambito=a,id=i,nota='') for i in ids]
    if nota: rows.append(dict(ambito=a,id='',nota=nota))
csv.DictWriter(open(D+'matrona_prod.csv','w',newline=''),fieldnames=['ambito','id','nota']).writeheader
w4=csv.DictWriter(open(D+'matrona_prod.csv','w',newline=''),fieldnames=['ambito','id','nota']); w4.writeheader(); w4.writerows(rows)
ids={m['id'] for m in M}; print('ids inexistentes en matronas:',[r['id'] for r in rows if r['id'] and r['id'] not in ids])
