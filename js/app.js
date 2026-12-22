// Parser CSV mínimo (comillas, comas y saltos de línea dentro de campos)
function parseCSV(text){
  const rows=[];let row=[],f='',q=false;
  text=text.replace(/^﻿/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){ if(c=='"'){ if(text[i+1]=='"'){f+='"';i++} else q=false } else f+=c }
    else if(c=='"') q=true;
    else if(c==',') {row.push(f);f=''}
    else if(c=='\n'){row.push(f);rows.push(row);row=[];f=''}
    else if(c!='\r') f+=c;
  }
  if(f.length||row.length){row.push(f);rows.push(row)}
  const [h,...b]=rows.filter(r=>r.some(x=>x.trim()));
  return b.map(r=>Object.fromEntries(h.map((k,i)=>[k.trim(),(r[i]||'').trim()])));
}
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const split=s=>s?s.split('/').map(x=>x.trim()).filter(Boolean):[];
let ARS=[],ATB=[],MAT=[],PROT=[],MP=[];

async function load(url){const r=await fetch(url);if(!r.ok)throw new Error(url);return parseCSV(await r.text())}
const isAtb=m=>/antibacter|antimicrob/i.test(m.clasificacion)||/PROA/i.test(m.observacion||'');

let COM={},PMD={},GSD={},CT0=[],CP0=[];
const fdate=d=>{const [y,mo,dd]=d.split('-');return `${dd}-${mo}-${y}`};
const mark=v=>/√|✓|x/i.test(v||'');
const LOCS=[['dsm','CESFAM','DSM y Centros de Salud (CESFAM)'],['sar','SAR','Servicio de Alta Resolutividad'],['sapu','SAPU','Servicio de Atención Primaria de Urgencia'],['sur','SUR','Servicio de Urgencia Rural']];
function comite(m){
  const l=COM[m.id];
  if(!l||!l.length)return '';
  return `<details class="blk comite"><summary>Comité de Farmacia (${l.length} acta${l.length>1?'s':''})</summary>${l.map(c=>`<p><strong>Acta N° ${esc(c.acta_n)} · ${fdate(c.acta_fecha)}</strong><br>${esc(c.nota)}</p>`).join('')}</details>`;
}
function pmBlock(m){
  const l=PMD[m.id];
  if(!l||!l.length)return '';
  return `<details class="blk pm"><summary>Programa ministerial</summary>${l.map(p=>`<p><strong>${esc(p.programa)}</strong>${p.cobertura?` · ${esc(p.cobertura)}`:''}${p.nota?`<br>${esc(p.nota)}`:''}</p>`).join('')}<p class="src">Fuente: ${esc(l[0].fuente)}</p></details>`;
}
const isCom=m=>m.origen==='Solo planilla'&&!(PMD[m.id]||[]).length&&!/dispositivo/i.test(m.clasificacion||'');
const isAlert=m=>/exclusiv/i.test(m.observacion||'');
function ctlBlock(m){
  if(!m.control)return '';
  return `<details class="blk ctl"><summary>Medicamento controlado · ${esc(m.control)}</summary><p><strong>${esc(m.control)}</strong>${m.control_nota?` · ${esc(m.control_nota)}`:''}<br>Control legal según DS 404/1983 (estupefacientes) y DS 405/1983 (psicotrópicos). La lista IV se despacha con receta retenida; las listas II y III y los estupefacientes, con receta cheque. El decreto no contempla «receta simple» para estos fármacos.</p></details>`;
}
function obsRestr(o){return /exclusiv|restringid|solo para el año|seg[uú]n indicaci[oó]n de especialidad|programa tbc|uso odontol/i.test(o||'')}
function gesMark(m){
  const l=GSD[m.id]||[];
  const aps=[...new Set(l.filter(g=>/^APS/.test(g.nivel)).map(g=>g.numero))];
  const ne=l.some(g=>g.nivel==='Nivel no explícito');
  if(aps.length)return `<span class="tag gestag" title="GES con canasta de atención primaria según el LEP (DS 29/2025)">GES</span>`;
  if(ne)return `<span class="tag gestag q" title="Figura en el LEP, pero la canasta no indica el nivel de atención">GES</span>`;
  if(!l.length&&/GES/.test(m.observacion||''))return `<span class="tag gestag q" title="La resolución lo marca GES; no se encontró en el LEP">GES</span>`;
  return '';
}
function gesBlock(m){
  const l=GSD[m.id];
  if(!l||!l.length)return '';
  const grp=(t,f)=>{const x=l.filter(f);return x.length?`<p class="gh">${t}</p>`+x.map(g=>`<span class="gtag" title="${esc(g.criterio)}${g.via!=='nombre'?' · coincidencia por '+esc(g.via):''}">GES ${esc(g.numero)} · ${esc(g.problema)}<small>Canasta: ${esc(g.canasta)}</small></span>`).join(''):''};
  return `<details class="blk ges"><summary>GES asociado (LEP)</summary>${grp('Atención primaria',g=>/^APS/.test(g.nivel))}${grp('Nivel no explícito en el LEP',g=>g.nivel==='Nivel no explícito')}${grp('Solo en canastas de especialidad (no APS)',g=>g.nivel==='Solo especialidad')}<p class="src">Fuente: Listado Específico de Prestaciones, DS 29/2025 (Decreto Exento 58/2025). El LEP no declara el nivel de atención: se deduce de la canasta (nombre y prestaciones que incluye).</p></details>`;
}
function card(m){
  const res=m.origen==='Resolución',pmo=m.origen==='Programa ministerial';
  const locs=LOCS.filter(([k])=>mark(m[k]));
  const cp=split(m.carro_paro);
  const desc=m.nombre_ssasur?[m.nombre_ssasur]:[];
  const dBlock=m.nombre_ssasur?`<div class="dss"><span class="lbl">Descriptor SSASUR</span><strong>${esc(m.nombre_ssasur)}</strong>${m.codigo_ssasur?` <code>${esc(m.codigo_ssasur)}</code>`:''} <button class="copy" data-copy="${esc(m.nombre_ssasur)}" type="button">Copiar</button></div>`
    :`<div class="dss none"><span class="lbl">Descriptor SSASUR</span>Sin descriptor vigente en la planilla${m.cotejo_detalle?` · ${esc(m.cotejo_detalle)}`:''}</div>`;
  return `<article class="card ${res||isCom(m)?'':'off'}">
    <h3>${esc(m.nombre)}</h3>
    <div class="meta">
      ${isAlert(m)?'<span class="tag warn" title="La observación indica uso exclusivo">⚠ Alerta</span>':''}
      ${m.control?'<span class="tag ctlt" title="Medicamento de control legal: '+esc(m.control)+'">🔒Controlados</span>':''}
      ${isCom(m)?'<span class="tag comt" title="Incluido solo por el Comité de Farmacia (no figura en la resolución)">Comité de Farmacia</span>':''}
      ${gesMark(m)}
      ${res&&m.observacion?`<span class="tag obs${obsRestr(m.observacion)?' r':''}" title="${obsRestr(m.observacion)?'Observación restrictiva':'Observación informativa'}">Observación</span>`:''}
      ${res&&m.cotejo!=='Coincide'?`<span class="tag off">Cotejo: ${esc(m.cotejo)}</span>`:''}
      ${PMD[m.id]?'<span class="tag pmtag">PM</span>':''}
      ${pmo?'<span class="tag off">Compra centralizada PM · fuera de la resolución</span>':(!res&&!isCom(m)?'<span class="tag off">No figura en la resolución</span>':'')}
    </div>
    ${locs.length||cp.length?`<p class="where">${locs.map(([k,n,t])=>`<span class="loc" title="${esc(t)}">${n}${k==='dsm'?' <span class="info" tabindex="0" aria-label="DSM y Centros de Salud">ⓘ</span>':''}</span>`).join('')}${cp.length?`<span class="loc cp">Carro de paro: ${esc(cp.join(', '))}</span>`:''}</p>`:''}
    ${pmo?'':dBlock}
    ${res&&m.observacion?`<details class="blk note ${obsRestr(m.observacion)?'r':'g'}"><summary>Observación (resolución)</summary><p>${esc(m.observacion)}</p></details>`:''}
    ${m.cotejo==='Revisar'&&m.cotejo_detalle&&desc.length?`<details class="blk note g"><summary>Revisar descriptor</summary><p>${esc(m.cotejo_detalle)}</p></details>`:''}
    ${ctlBlock(m)}
    ${gesBlock(m)}
    ${pmBlock(m)}
    ${comite(m)}
  </article>`;
}
function renderArsenal(){
  const q=norm($('#q').value),es=$('#f-est').value,st=$('#f-estado').value;
  const reg=$('#c-reg').checked,al=$('#c-alerta').checked,ae=$('#c-alert').checked,cp=$('#c-carro').checked,pmc=$('#c-pm').checked,gc=$('#c-ges').checked;
  const out=ARS.filter(m=>{
    if(st===''){if(m.origen!=='Resolución'&&!isCom(m)&&!(pmc&&m.origen==='Programa ministerial'))return false}else if(m.cotejo!==st)return false;
    if(es&&!mark(m[es]))return false;
    if(reg&&!m.observacion)return false;
    if(al&&!m.control)return false;
    if(ae&&!isAlert(m))return false;
    if(cp&&!m.carro_paro)return false;
    if(pmc&&!PMD[m.id])return false;
    if(gc&&!(GSD[m.id]||[]).some(g=>/^APS/.test(g.nivel)))return false;
    return !q||norm(Object.values(m).join(' ')+' '+(COM[m.id]||[]).map(c=>c.nota).join(' ')+' '+(PMD[m.id]||[]).map(p=>p.programa+' '+p.cobertura+' '+p.nota).join(' ')+' '+(GSD[m.id]||[]).map(g=>'ges '+g.numero+' '+g.problema).join(' ')).includes(q);
  });
  $('#count').textContent=`${out.length} de ${ARS.filter(m=>st===''?(m.origen==='Resolución'||isCom(m)):true).length} registros`;
  $('#list').innerHTML=out.length?out.map(card).join(''):'<p class="empty">Sin resultados.</p>';
}
function renderCotejo(ct,cp){
  const q=norm($('#q-cot').value),f=$('#f-cot').value;
  const A=ct.filter(r=>(!f||r.estado===f)&&(!q||norm(Object.values(r).join(' ')).includes(q)));
  const B=cp.filter(r=>!f||f==='Solo en planilla').filter(r=>!q||norm(Object.values(r).join(' ')).includes(q));
  $('#cot-count').textContent=`${A.length} filas de la resolución · ${B.length} descriptores de la planilla no usados`;
  $('#list-cot').innerHTML=A.map(r=>`<article class="card ${r.estado==='Coincide'?'':'off'}"><h3>${esc(r.base_principio_activo)} ${esc(r.base_dosis)} ${esc(r.base_forma)}</h3><div class="meta"><span class="tag ${r.estado==='Coincide'?'':'warn'}">${esc(r.estado)}</span></div>${r.nombre_ssasur?`<div class="dss"><span class="lbl">Descriptor SSASUR</span><strong>${esc(r.nombre_ssasur)}</strong> <code>${esc(r.codigo)}</code></div>`:''}${r.detalle?`<p class="note">${esc(r.detalle)}</p>`:''}</article>`).join('')
   +(B.length?'<h2>Descriptores de la planilla sin fila en la resolución (o sin stock / no ingresados)</h2>'+B.map(r=>`<article class="card off"><h3>${esc(r.nombre_ssasur)}</h3><p class="ss"><code>${esc(r.codigo)}</code> · ${esc(r.estado_planilla)}</p></article>`).join(''):'');
}
function renderAtb(){
  const q=norm($('#q-atb').value);
  const out=ATB.filter(m=>!q||norm(Object.values(m).join(' ')).includes(q));
  $('#list-atb').innerHTML=out.length?out.map(card).join(''):'<p class="empty">Sin resultados.</p>';
}
function renderProt(){
  const q=norm(($('#q-proa')||{}).value||'');
  const rows=PROT.filter(r=>!q||norm(Object.values(r).join(' ')).includes(q));
  if(!rows.length){$('#atb-protocolos').innerHTML='<p class="empty">Sin resultados.</p>';return}
  const byP=new Map();
  rows.forEach(r=>{if(!byP.has(r.protocolo))byP.set(r.protocolo,{t:r.titulo_protocolo,u:r.enlace,s:new Map()});const P=byP.get(r.protocolo);if(!P.s.has(r.situacion))P.s.set(r.situacion,[]);P.s.get(r.situacion).push(r)});
  $('#atb-protocolos').innerHTML=[...byP].map(([k,P])=>`<div class="pr"><h3>${esc(k)} · ${esc(P.t)}</h3><a href="${esc(P.u)}" target="_blank" rel="noopener">Abrir protocolo (PDF)</a></div>`+[...P.s].map(([sit,L])=>`<div class="sit"><h4>${esc(sit)}</h4><table><thead><tr><th>Población</th><th>Línea</th><th>Medicamento</th><th>Esquema</th></tr></thead><tbody>${L.map(r=>`<tr class="${r.linea==='Derivar'?'der':(r.linea==='No usar antibiótico'?'noatb':'')}"><td>${esc(r.poblacion)}</td><td class="lin">${esc(r.linea)}</td><td class="med">${esc(r.medicamento)}</td><td>${esc(r.esquema)}${r.nota?`<span class="nt">${esc(r.nota)}</span>`:''}</td></tr>`).join('')}</tbody></table></div>`).join('')).join('');
}
function matProd(a){
  const l=MP.filter(r=>r.ambito===a.ambito);
  const ids=l.filter(r=>r.id).map(r=>ARS.find(m=>m.id===r.id)).filter(Boolean),nt=l.filter(r=>r.nota&&!r.id);
  if(!ids.length&&!nt.length)return '';
  return `<div class="mprod"><span class="lbl">Productos posibles en el arsenal</span><ul>${ids.map(m=>`<li><strong>${esc(m.nombre)}</strong>${m.nombre_ssasur?`<span class="d"> · Descriptor: ${esc(m.nombre_ssasur)}</span>`:''}${m.origen!=='Resolución'?'<span class="d"> · fuera de la resolución</span>':''}</li>`).join('')}${nt.map(r=>`<li class="nt">${esc(r.nota)}</li>`).join('')}</ul></div>`;
}
function renderMat(){
  $('#list-mat').innerHTML=MAT.map(m=>`<article class="card"><h3>${esc(m.ambito)}</h3>${m.medicamentos_autorizados?`<p class="desc">${esc(m.medicamentos_autorizados)}</p>`:''}${matProd(m)}${m.condiciones?`<p class="note">${esc(m.condiciones)}</p>`:''}</article>`).join('');
}
function view(v){
  document.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===v));
  ['arsenal','atb','mat','cot','info'].forEach(x=>$('#view-'+x).hidden=x!==v);
}
document.querySelectorAll('[role=tab]').forEach(b=>b.onclick=()=>view(b.dataset.view));
['q','f-est','f-estado','c-reg','c-alerta','c-alert','c-carro','c-pm','c-ges'].forEach(id=>$('#'+id).addEventListener('input',renderArsenal));
$('#q-atb').addEventListener('input',renderAtb);$('#q-proa').addEventListener('input',renderProt);
document.addEventListener('click',e=>{
  const b=e.target.closest('.copy'); if(!b)return;
  navigator.clipboard.writeText(b.dataset.copy).then(()=>{b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar',1200)}).catch(()=>{});
});

(async()=>{
  try{
    let CT,CP,BS,PMR,GSR,MPR;
    [ARS,PROT,MAT,CT,CP,BS,PMR,GSR,MP]=await Promise.all([load('data/medicamentos.csv'),load('data/proa.csv'),load('data/matrona.csv'),load('data/cotejo_base.csv'),load('data/cotejo_planilla.csv'),load('data/comite.csv'),load('data/pm.csv'),load('data/ges.csv'),load('data/matrona_prod.csv')]);
    GSR.forEach(g=>{(GSD[g.id]=GSD[g.id]||[]).push(g)});
    PMR.forEach(p=>{(PMD[p.id]=PMD[p.id]||[]).push(p)});
    BS.forEach(c=>{(COM[c.id]=COM[c.id]||[]).push(c)});
    CT0=CT;CP0=CP;renderCotejo(CT,CP);
    ATB=ARS.filter(isAtb);
    renderArsenal();renderAtb();renderProt();renderMat();
    try{const v=await (await fetch('data/vigencia.txt')).text();$('#vigencia').innerHTML=v.trim().split('\n').map(l=>`<p>${esc(l)}</p>`).join('')}catch(e){}
  }catch(e){
    $('#list').innerHTML='<p class="empty">No se pudieron cargar los datos. Si abres el archivo directamente, usa un servidor local (<code>python3 -m http.server</code>) o publícalo en GitHub Pages.</p>';
  }
})();

$('#q-cot').oninput=()=>renderCotejo(CT0,CP0);$('#f-cot').onchange=()=>renderCotejo(CT0,CP0);
