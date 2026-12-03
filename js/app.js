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
let ARS=[],ATB=[],MAT=[],PROT=[];

async function load(url){const r=await fetch(url);if(!r.ok)throw new Error(url);return parseCSV(await r.text())}
const isAtb=m=>/antibacter/i.test(m.clasificacion)||/PROA/i.test(m.uso_regulado);

function card(m){
  const est=split(m.uso), cp=split(m.carro_paro);
  const bad=m.estado!=='Vigente';
  return `<article class="card ${bad?'off':''}">
    <h3>${esc(m.principio_activo)}</h3>
    <div class="meta">
      ${m.clasificacion?`<span class="tag">${esc(m.clasificacion)}</span>`:''}
      ${m.insumo?'<span class="tag">Insumo / dispositivo</span>':''}
      ${m.alerta?'<span class="tag warn">⚠️ Alerta</span>':''}
      ${m.uso_regulado?'<span class="tag restr">Uso regulado</span>':''}
      ${bad?`<span class="tag off">${esc(m.estado)}</span>`:''}
    </div>
    ${est.length||cp.length?`<p class="where">${est.map(e=>`<span class="loc">${esc(e)}</span>`).join('')}${cp.length?`<span class="loc cp">Carro de paro: ${esc(cp.join(', '))}</span>`:''}</p>`:''}
    ${m.descriptor_rayen?`<p class="desc"><span class="lbl">Descriptor RAYEN</span> <code>${esc(m.descriptor_rayen)}</code> <button class="copy" data-copy="${esc(m.descriptor_rayen)}" type="button">Copiar</button></p>`:''}
    ${m.uso_regulado?`<p class="note">${esc(m.uso_regulado)}</p>`:''}
    ${m.razon&&bad?`<p class="desc"><span class="lbl">Razón</span> ${esc(m.razon)}</p>`:''}
    ${m.nota?`<p class="desc"><span class="lbl">Nota</span> ${esc(m.nota)}</p>`:''}
    ${m.codigo_ssasur||m.nombre_ssasur?`<p class="ss">SSASUR: ${esc(m.nombre_ssasur)} ${m.codigo_ssasur?`· <code>${esc(m.codigo_ssasur)}</code>`:''}</p>`:''}
  </article>`;
}
function renderArsenal(){
  const q=norm($('#q').value),cl=$('#f-clas').value,es=$('#f-est').value,st=$('#f-estado').value;
  const reg=$('#c-reg').checked,al=$('#c-alerta').checked,cp=$('#c-carro').checked;
  const out=ARS.filter(m=>{
    if(st&&m.estado!==st)return false;
    if(cl&&m.clasificacion!==cl)return false;
    if(es&&!split(m.uso).includes(es))return false;
    if(reg&&!m.uso_regulado)return false;
    if(al&&!m.alerta)return false;
    if(cp&&!m.carro_paro)return false;
    return !q||norm(Object.values(m).join(' ')).includes(q);
  });
  $('#count').textContent=`${out.length} de ${ARS.length} registros`;
  $('#list').innerHTML=out.length?out.map(card).join(''):'<p class="empty">Sin resultados.</p>';
}
function renderAtb(){
  const q=norm($('#q-atb').value);
  const out=ATB.filter(m=>!q||norm(Object.values(m).join(' ')).includes(q));
  $('#list-atb').innerHTML=out.length?out.map(card).join(''):'<p class="empty">Sin resultados.</p>';
}
function renderProt(){
  $('#atb-protocolos').innerHTML='<h2>Protocolos de prescripción</h2>'+(PROT.length
    ? PROT.map(p=>`<div class="proto"><strong>${esc(p.titulo)}</strong>${p.condicion?` <span class="tag">${esc(p.condicion)}</span>`:''}${p.resumen?`<p>${esc(p.resumen)}</p>`:''}${p.enlace?`<p><a href="${esc(p.enlace)}" target="_blank" rel="noopener">Abrir protocolo</a></p>`:''}</div>`).join('')
    : '<p>Aún no hay protocolos cargados. Mientras tanto, los antibióticos marcados <span class="tag restr">Uso regulado</span> están <strong>regulados por protocolo PROA</strong> según la planilla del arsenal.</p>');
}
function renderMat(){
  $('#list-mat').innerHTML=MAT.map(m=>`<article class="card"><h3>${esc(m.ambito)}</h3><p class="desc">${esc(m.medicamentos_autorizados)}</p>${m.condiciones?`<p class="note">${esc(m.condiciones)}</p>`:''}</article>`).join('');
}
function view(v){
  document.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===v));
  ['arsenal','atb','mat','info'].forEach(x=>$('#view-'+x).hidden=x!==v);
}
document.querySelectorAll('[role=tab]').forEach(b=>b.onclick=()=>view(b.dataset.view));
['q','f-clas','f-est','f-estado','c-reg','c-alerta','c-carro'].forEach(id=>$('#'+id).addEventListener('input',renderArsenal));
$('#q-atb').addEventListener('input',renderAtb);
document.addEventListener('click',e=>{
  const b=e.target.closest('.copy'); if(!b)return;
  navigator.clipboard.writeText(b.dataset.copy).then(()=>{b.textContent='Copiado';setTimeout(()=>b.textContent='Copiar',1200)}).catch(()=>{});
});

(async()=>{
  try{
    [ARS,PROT,MAT]=await Promise.all([load('data/arsenal.csv'),load('data/protocolos_atb.csv'),load('data/matrona.csv')]);
    ATB=ARS.filter(isAtb);
    const cl=[...new Set(ARS.map(m=>m.clasificacion).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
    $('#f-clas').innerHTML='<option value="">Todas las clasificaciones</option>'+cl.map(g=>`<option>${esc(g)}</option>`).join('');
    renderArsenal();renderAtb();renderProt();renderMat();
    try{const v=await (await fetch('data/vigencia.txt')).text();$('#vigencia').innerHTML=v.trim().split('\n').map(l=>`<p>${esc(l)}</p>`).join('')}catch(e){}
  }catch(e){
    $('#list').innerHTML='<p class="empty">No se pudieron cargar los datos. Si abres el archivo directamente, usa un servidor local (<code>python3 -m http.server</code>) o publícalo en GitHub Pages.</p>';
  }
})();
