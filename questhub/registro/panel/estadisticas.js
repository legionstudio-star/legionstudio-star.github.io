import {sesion,llamada,cerrarSesion} from '../datos.js';
import {esc,marco,icon,pintarRed} from '../ui.js';
import {pestanas} from './pestanas.js';
const agente=sesion(), APP='https://legionestudio.com/questhub/';
const IDIOMAS={es:'Español',en:'Inglés',fr:'Francés',pt:'Portugués',de:'Alemán',it:'Italiano',nl:'Neerlandés',zh:'Chino',ja:'Japonés',ko:'Coreano',ru:'Ruso',ar:'Árabe','?':'Sin dato'};
const EVENTOS=[['inicio','Visitas a la app'],['ficha','Fichas vistas'],['whatsapp','Toques a WhatsApp'],['como_llegar','Cómo llegar'],['compartir','Compartidas'],['solicitud_abierta','Formularios de reserva abiertos']];
let dias=30, peticion=0;
window.addEventListener('qh-salir',()=>location.replace('./'));
window.addEventListener('online',pintarRed);window.addEventListener('offline',pintarRed);
// Barras simples, sin librerías: la longitud es proporcional al mayor valor.
function barras(pares){
  if(!pares.length)return '<p class="vacio">Todavía no hay datos en este periodo.</p>';
  const max=Math.max(...pares.map(([,v])=>v),1);
  return `<div class="barras">${pares.map(([k,v])=>`<div class="barra-fila"><span>${esc(k)}</span><div class="barra-pista"><i style="width:${Math.max(2,v/max*100)}%"></i></div><b>${v}</b></div>`).join('')}</div>`;
}
function pintar(r){
  const ev=r.por_evento||{};
  document.querySelector('#cifras').innerHTML=EVENTOS.map(([k,l])=>`<div><small>${l}</small><strong>${ev[k]||0}</strong></div>`).join('');
  const neg=r.por_negocio||[];
  document.querySelector('#negocios').innerHTML=neg.length?`<div class="tabla-scroll"><table><thead><tr><th>Negocio</th><th>Fichas</th><th>WhatsApp</th><th>Cómo llegar</th></tr></thead><tbody>${neg.map(n=>`<tr><td><b>${esc(n.nombre)}</b><br><small>${esc(n.codigo)}</small></td><td>${n.fichas}</td><td>${n.whatsapp}</td><td>${n.como_llegar}</td></tr>`).join('')}</tbody></table></div>`:'<p class="vacio">Aún no hay visitas a fichas. Las fichas aparecen cuando un negocio está publicado.</p>';
  document.querySelector('#idiomas').innerHTML=barras(Object.entries(r.por_idioma||{}).map(([k,v])=>[IDIOMAS[k]||k,v]).sort((a,b)=>b[1]-a[1]));
  document.querySelector('#questers').innerHTML=barras(Object.entries(r.por_quester||{}).sort((a,b)=>b[1]-a[1]));
}
async function cargar(){
  const turno=++peticion, aviso=document.querySelector('#aviso-panel');
  aviso.textContent='Consultando…';
  try{const r=await llamada('qh_visitas_resumen',{p_dias:dias});if(turno!==peticion)return;pintar(r||{});aviso.textContent='';}
  catch{if(turno===peticion)aviso.textContent='No se pudieron cargar las estadísticas. Revisa la conexión y pulsa Actualizar.';}
}
async function copiar(texto,boton){
  try{await navigator.clipboard.writeText(texto);boton.textContent='Copiado';}catch{prompt('Copia tu enlace:',texto);}
  setTimeout(()=>{boton.textContent='Copiar';},1800);
}
function iniciar(){
  if(!agente||agente.debe_cambiar){location.replace('./');return;}
  const enlace=APP+'?q='+encodeURIComponent(agente.usuario);
  marco(`<section class="bandeja"><a href="../" class="back">${icon('back')} Mi jornada</a><h1>Estadísticas de la app</h1><div id="pestanas"></div>
  <article class="peticion"><h2>Mi enlace de quester</h2><p>Compártelo en redes o por WhatsApp. Las visitas y solicitudes que lleguen por este enlace quedan a tu nombre durante 30 días.</p>
    <div class="copiar"><input readonly value="${esc(enlace)}" aria-label="Mi enlace de quester"><button type="button" class="primary" id="copiar">Copiar</button></div>
    <p><small>Para una ficha concreta, agrega su código al final: <code>${esc(enlace)}#/n/QH-BOG-0001</code></small></p></article>
  <div class="controles"><label>Periodo<select id="dias"><option value="7">Últimos 7 días</option><option value="30" selected>Últimos 30 días</option><option value="90">Últimos 90 días</option></select></label><button id="actualizar">Actualizar</button></div>
  <p id="aviso-panel" role="status" aria-live="polite"></p>
  <div class="stats cifras" id="cifras"></div>
  <h2 class="sub">Por negocio</h2><div id="negocios"></div>
  <h2 class="sub">Idioma de los visitantes</h2><div id="idiomas"></div>
  <h2 class="sub">Por quester</h2><div id="questers"></div>
  ${agente.rol==='admin'?`<article class="peticion" id="ia"><h2>Asistente de la app (IA)</h2>
    <p>El chat "Pregúntale a QuestHub" usa primero Gemini (gratis y muy bueno en idiomas) y, si se llena o falla, Groq (la misma IA de ARGOS). Basta con una de las dos.</p>
    <p id="ia-estado">Consultando…</p>
    <form id="ia-form" autocomplete="off"><label>Clave de Gemini <small>(aistudio.google.com, botón "Get API key")</small><input type="password" name="gemini" autocomplete="new-password" placeholder="Pégala aquí para cambiarla"></label>
    <label>Clave de Groq <small>(la misma de OLIMPO / ARGOS)</small><input type="password" name="groq" autocomplete="new-password" placeholder="Pégala aquí para cambiarla"></label>
    <button type="submit" class="primary">Guardar claves</button></form><p><small>Las claves quedan guardadas en privado y nunca se vuelven a mostrar.</small></p></article>`:''}</section>`,agente,true);
  document.querySelector('#pestanas').append(pestanas('Estadísticas'));
  document.querySelector('#copiar').onclick=e=>copiar(enlace,e.currentTarget);
  document.querySelector('#dias').onchange=e=>{dias=Number(e.target.value);cargar();};
  document.querySelector('#actualizar').onclick=cargar;
  document.querySelector('[data-act="salir"]').onclick=async()=>{try{await llamada('qh_salir');}finally{cerrarSesion();}};
  cargar();
  if(agente.rol==='admin'){
    const pintarIA=r=>{document.querySelector('#ia-estado').innerHTML=`Gemini: <b>${r.gemini?'conectada':'sin clave'}</b> · Groq: <b>${r.groq?'conectada':'sin clave'}</b> · Mensajes en 24 h: <b>${r.mensajes_hoy||0}</b>`+(Object.keys(r.por_proveedor||{}).length?` · Último mes: ${Object.entries(r.por_proveedor).map(([k,v])=>esc(k)+' '+v).join(', ')}`:'');};
    llamada('qh_ia_claves',{p_groq:null,p_gemini:null}).then(pintarIA).catch(()=>{document.querySelector('#ia-estado').textContent='No se pudo consultar el estado.';});
    document.querySelector('#ia-form').onsubmit=async e=>{
      e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;
      try{const r=await llamada('qh_ia_claves',{p_groq:f.elements.groq.value.trim()||null,p_gemini:f.elements.gemini.value.trim()||null});f.reset();pintarIA(r);}
      catch{document.querySelector('#ia-estado').textContent='No se pudieron guardar. Revisa la conexión.';}
      finally{b.disabled=false;}
    };
  }
}
iniciar();
