import {sesion,llamada,cerrarSesion} from '../datos.js';
import {esc,marco,icon,pintarRed} from '../ui.js';
import {pestanas} from './pestanas.js';
const agente=sesion(), estados=['nueva','contactada','confirmada','cancelada'];
let filas=[],peticion=0;
function acceso(){location.replace('./');}
window.addEventListener('qh-salir',acceso);
window.addEventListener('storage',e=>{if(e.key==='qh.registro.sesion.v1'&&sesion()?.token!==agente?.token)acceso();});
window.addEventListener('pageshow',()=>{if(!sesion()||sesion().token!==agente?.token)acceso();});
window.addEventListener('online',pintarRed);window.addEventListener('offline',pintarRed);
const opciones=actual=>estados.map(x=>`<option value="${x}" ${x===actual?'selected':''}>${x[0].toUpperCase()+x.slice(1)}</option>`).join('');
const IDIOMAS={es:'Español',en:'Inglés',fr:'Francés',pt:'Portugués',de:'Alemán',it:'Italiano',nl:'Neerlandés',zh:'Chino',ja:'Japonés',ko:'Coreano',ru:'Ruso',ar:'Árabe'};
const SALUDO={
  es:(n,k,x)=>`Hola, ${n}. Te escribo de QuestHub Worldwide por tu solicitud #${k} para ${x}.`,
  en:(n,k,x)=>`Hello ${n}, this is QuestHub Worldwide. I'm contacting you about request #${k} for ${x}.`,
  fr:(n,k,x)=>`Bonjour ${n}, ici QuestHub Worldwide. Je vous écris au sujet de votre demande n°${k} pour ${x}.`,
  pt:(n,k,x)=>`Olá, ${n}! Aqui é da QuestHub Worldwide, sobre sua solicitação nº ${k} para ${x}.`,
  de:(n,k,x)=>`Hallo ${n}, hier ist QuestHub Worldwide. Ich melde mich wegen Ihrer Anfrage Nr. ${k} für ${x}.`,
  it:(n,k,x)=>`Ciao ${n}, sono di QuestHub Worldwide. Ti scrivo per la tua richiesta n. ${k} per ${x}.`,
  nl:(n,k,x)=>`Hallo ${n}, met QuestHub Worldwide. Ik neem contact op over je aanvraag #${k} voor ${x}.`,
  zh:(n,k,x)=>`${n}您好，这里是 QuestHub Worldwide。关于您在 ${x} 的第 ${k} 号申请，我们与您联系。`,
  ja:(n,k,x)=>`${n}様、QuestHub Worldwideです。${x}へのリクエスト #${k} についてご連絡しました。`,
  ko:(n,k,x)=>`${n}님, 안녕하세요. QuestHub Worldwide입니다. ${x} 요청 #${k} 관련해 연락드립니다.`,
  ru:(n,k,x)=>`Здравствуйте, ${n}! Это QuestHub Worldwide. Пишу по вашему запросу №${k} в ${x}.`,
  ar:(n,k,x)=>`مرحبًا ${n}، معك QuestHub Worldwide بخصوص طلبك رقم ${k} لدى ${x}.`
};
function contacto(r){
  const v=String(r.contacto||'').trim();
  const msg=(SALUDO[r.idioma]||SALUDO.en)(r.nombre,r.numero,r.negocio);
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){
    return `<a class="button accent" href="mailto:${esc(encodeURIComponent(v))}?subject=${encodeURIComponent('QuestHub #'+r.numero)}&amp;body=${esc(encodeURIComponent(msg))}">Escribir por correo</a>`;
  }
  let n=v.replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);
  if(/^3\d{9}$/.test(n)&&!v.startsWith('+'))n='57'+n;
  if(!/^[+\d().\s-]+$/.test(v)||!/^\d{7,15}$/.test(n))return '';
  return `<a class="button accent" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${esc(encodeURIComponent(msg))}">Escribir por WhatsApp</a>`;
}
function tarjeta(r){
  const datos=[['Cliente',r.nombre],['Contacto',r.contacto],['País',r.pais],['Idioma',IDIOMAS[r.idioma]?'Responder en '+IDIOMAS[r.idioma].toLowerCase():r.idioma],['Fecha',r.fecha],['Personas',r.personas],['Quester',r.quester]];
  return `<article class="peticion"><div class="titulo"><h2>#${esc(r.numero)} · ${esc(r.negocio)}</h2><span class="estado">${esc(r.estado)}</span></div><small>${esc([r.codigo,r.ciudad].filter(Boolean).join(' · '))}</small>
    <dl>${datos.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v??'—')||'—'}</dd></div>`).join('')}</dl>${r.mensaje?`<p><b>Mensaje</b><br>${esc(r.mensaje)}</p>`:''}
    ${contacto(r)}<form data-id="${esc(r.id)}"><label>Estado<select name="estado">${opciones(r.estado)}</select></label>
    <label>Nota de atención<input name="nota" maxlength="1200" value="${esc(r.nota)}"></label><button type="submit" class="primary">Guardar cambio</button></form></article>`;
}
function pintar(){
  const filtro=document.querySelector('#filtro-estado').value, lista=filas.filter(r=>!filtro||r.estado===filtro);
  const nuevas=filas.filter(r=>r.estado==='nueva').length;
  document.querySelector('#nuevas').textContent=String(nuevas);
  document.title=(nuevas?'('+nuevas+') ':'')+'Solicitudes · QuestHub App';
  document.querySelector('#lista-solicitudes').innerHTML=lista.map(tarjeta).join('')||'<p class="vacio">No hay solicitudes con este estado.</p>';
}
async function cargar(){
  const turno=++peticion, estado=document.querySelector('#aviso-panel');
  estado.textContent='Consultando solicitudes…';
  try{
    const datos=await llamada('qh_solicitudes_listar',{p_estado:''});
    if(turno!==peticion||sesion()?.token!==agente.token)return;
    filas=datos||[];pintar();estado.textContent='';
  }catch{if(turno===peticion)estado.textContent='No se pudo actualizar la bandeja. Revisa la conexión y pulsa Actualizar.';}
}
async function iniciar(){
  if(!agente||agente.debe_cambiar){acceso();return;}
  marco(`<section class="bandeja"><a href="../" class="back">${icon('back')} Mi jornada</a><h1>Solicitudes</h1><div id="pestanas"></div>
  <div class="stats"><div><small>Nuevas</small><strong id="nuevas">—</strong></div></div>
  <div class="controles"><label>Filtrar por estado<select id="filtro-estado"><option value="">Todos los estados</option>${opciones('')}</select></label><button id="actualizar">Actualizar</button></div>
  <p id="aviso-panel" role="status" aria-live="polite"></p><div id="lista-solicitudes"></div></section>`,agente,true);
  document.querySelector('#pestanas').append(pestanas('Solicitudes'));
  document.querySelector('#filtro-estado').onchange=pintar;document.querySelector('#actualizar').onclick=cargar;
  document.querySelector('[data-act="salir"]').onclick=async()=>{try{await llamada('qh_salir');}finally{cerrarSesion();}};
  document.querySelector('#lista-solicitudes').onsubmit=async e=>{
    e.preventDefault();const form=e.target,b=form.querySelector('button'),aviso=document.querySelector('#aviso-panel');
    if(b.disabled)return;b.disabled=true;
    const estado=form.elements.estado.value,nota=form.elements.nota.value.trim();
    try{
      await llamada('qh_solicitud_estado',{p_id:form.dataset.id,p_estado:estado,p_nota:nota});
      if(sesion()?.token!==agente.token)return;
      ++peticion;const r=filas.find(r=>String(r.id)===form.dataset.id);
      if(r){r.estado=estado;r.nota=nota;}pintar();aviso.textContent='Cambio guardado.';
    }catch{aviso.textContent='No se pudo guardar el cambio. Intenta de nuevo.';b.disabled=false;}
  };
  await cargar();
  // Se actualiza sola cada minuto mientras la pestaña está a la vista (sin pisar lo que se está escribiendo).
  setInterval(()=>{if(document.visibilityState==='visible'&&!document.activeElement?.closest('#lista-solicitudes form'))cargar();},60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cargar();});
}
iniciar();

