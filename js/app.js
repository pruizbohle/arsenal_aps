// Parser CSV mínimo (soporta comillas y comas/saltos de línea dentro de campos)
function parseCSV(text){
  const rows=[];let row=[],f='',q=false;
  text=text.replace(/^﻿/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){ if(c=='"'){ if(text[i+1]=='"'){f+='"';i++} else q=false } else f+=c }
    else if(c=='"') q=true;
    else if(c==','||c==';'&&false){row.push(f);f=''}
    else if(c=='\n'){row.push(f);rows.push(row);row=[];f=''}
    else if(c!='\r') f+=c;
  }
  if(f.length||row.length){row.push(f);rows.push(row)}
  const [h,...b]=rows.filter(r=>r.some(x=>x.trim()));
  return b.map(r=>Object.fromEntries(h.map((k,i)=>[k.trim(),(r[i]||'').trim()])));
}
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
let ARS=[],ATB=[];

async function load(url){const r=await fetch(url);if(!r.ok)throw new Error(url);return parseCSV(await r.text())}

function cardArsenal(m){
  const restr=m.restriccion.trim()!=='';
  return `<article class="card ${m.ejemplo==='si'?'example':''}">
    <h3>${esc(m.principio_activo)} <span class="meta">${esc(m.presentacion)}</span></h3>
    <div class="meta">${m.grupo?`<span class="tag">${esc(m.grupo)}</span>`:''}${restr?'<span class="tag restr">Restringido</span>':''}${m.ejemplo==='si'?'<span class="tag">Dato de ejemplo</span>':''}</div>
    ${m.descriptor?`<p class="desc">Descriptor en sistema: <code>${esc(m.descriptor)}</code></p>`:''}
    ${restr?`<p class="note"><strong>Restricción:</strong> ${esc(m.restriccion)}</p>`:''}
    ${m.observaciones?`<p class="desc">${esc(m.observaciones)}</p>`:''}
  </article>`;
}
function renderArsenal(){
  const q=norm($('#q').value),g=$('#f-grupo').value,r=$('#f-restr').value;
  const out=ARS.filter(m=>{
    if(g&&m.grupo!==g)return false;
    const has=m.restriccion!=='';
    if(r==='si'&&!has)return false; if(r==='no'&&has)return false;
    return !q||norm(Object.values(m).join(' ')).includes(q);
  });
  $('#count').textContent=`${out.length} de ${ARS.length} medicamentos`;
  $('#list').innerHTML=out.length?out.map(cardArsenal).join(''):'<p class="empty">Sin resultados.</p>';
}
function renderAtb(){
  const q=norm($('#q-atb').value);
  const out=ATB.filter(p=>!q||norm(Object.values(p).join(' ')).includes(q));
  $('#list-atb').innerHTML=out.length?out.map(p=>`<article class="card ${p.ejemplo==='si'?'example':''}">
    <h3>${esc(p.titulo)}</h3>
    <div class="meta">${p.condicion?`<span class="tag">${esc(p.condicion)}</span>`:''}${p.ejemplo==='si'?'<span class="tag">Dato de ejemplo</span>':''}</div>
    ${p.resumen?`<p class="desc">${esc(p.resumen)}</p>`:''}
    ${p.enlace?`<p class="desc"><a href="${esc(p.enlace)}" target="_blank" rel="noopener">Abrir protocolo</a></p>`:''}
  </article>`).join(''):'<p class="empty">Sin protocolos.</p>';
}
function view(v){
  document.querySelectorAll('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===v));
  ['arsenal','atb','info'].forEach(x=>$('#view-'+x).hidden=x!==v);
}
document.querySelectorAll('[role=tab]').forEach(b=>b.onclick=()=>view(b.dataset.view));
['q','f-grupo','f-restr'].forEach(id=>$('#'+id).addEventListener('input',renderArsenal));
$('#q-atb').addEventListener('input',renderAtb);

(async()=>{
  try{
    [ARS,ATB]=await Promise.all([load('data/arsenal.csv'),load('data/protocolos_atb.csv')]);
    const grupos=[...new Set(ARS.map(m=>m.grupo).filter(Boolean))].sort();
    $('#f-grupo').innerHTML='<option value="">Todos los grupos</option>'+grupos.map(g=>`<option>${esc(g)}</option>`).join('');
    renderArsenal();renderAtb();
    try{const v=await (await fetch('data/vigencia.txt')).text();$('#vigencia').textContent=v.trim()}catch(e){}
  }catch(e){
    $('#list').innerHTML='<p class="empty">No se pudieron cargar los datos. Si abres el archivo directamente, usa un servidor local (<code>python3 -m http.server</code>) o publícalo en GitHub Pages.</p>';
  }
})();
