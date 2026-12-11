import {META_MENSUAL} from './config.js';
import {T} from './campos.js';
import {app,base,esc,btn,icon,marco,pintarRed,aviso,dialogo,hero,nombreCategoria,estado,confirmar} from './ui.js';
import {rpc,llamada,sesion,guardarSesion,cerrarSesion,ficha,misFichas,cacheLeer,sincronizar,resolver,prepararPropio,esPropio} from './datos.js';
import {abrirEditor,salirEditor,accionEditor} from './asistente.js';
import {cargarPanel,panelLista,panelFicha,accionPanel} from './panel.js';
import {fichaHTML} from './ficha.js';
import {limpiarMapa,limpiarMedios} from './medios.js';
const esPanel=document.body.dataset.page==='panel';
// Modo dueño: el negocio se registra solo con su cuenta de QuestHub (ver datos.js).
const modoPropio=!esPanel&&new URLSearchParams(location.search).has('propio');
const APP=new URL('../',base).pathname==='/'?new URL('../app/',base):new URL('../',base);
const WA_QH='573024906366';
const ayudaWA=(texto='Hola, quiero registrar mi negocio en QuestHub y necesito ayuda.')=>`https://wa.me/${WA_QH}?text=${encodeURIComponent(texto)}`;
let perfiles=[],seleccion='',routing=0,enAccion=false;
const problemas={CREDENCIALES:'El perfil o el PIN es incorrecto.',BLOQUEADO:'Perfil bloqueado por 10 minutos. Inténtalo después.',PIN_FORMATO:'El PIN debe tener entre 4 y 8 dígitos.',PIN_DEBIL:'Elige un PIN distinto y menos fácil de adivinar.'};
function mensaje(e){return problemas[e.message]||(/fetch|network|timeout|aborted/i.test(e.message)?'No se pudo conectar. Revisa la señal y vuelve a intentar.':e.message);}
async function validarSesion(){
  if(modoPropio)return;
  const s=sesion();if(!s||!navigator.onLine)return;
  try{const yo=await llamada('qh_yo');if(sesion()?.token===s.token)guardarSesion({...s,...yo});}catch(e){if(!sesion())return;if(!/fetch|network|timeout|aborted/i.test(e.message))aviso(mensaje(e));}
}
function entrada(cambio=false){
  const s=sesion();
  marco(`<div class="entrada">${hero('Registro de negocios','Preinscripción de aliados en Colombia.','Cuaderno de campo')}<section class="login"><div class="kicker">${icon('lock')} Acceso de agentes</div><h2>${cambio?'Crea tu nuevo PIN':'Entra a tu jornada'}</h2><p>${cambio?'Elige entre 4 y 8 dígitos para proteger tu perfil.':'Selecciona tu perfil e ingresa tu PIN.'}</p><form id="acceso">${cambio?'':`<fieldset><legend>Perfil de agente</legend><div class="perfiles">${perfiles.map(p=>`<label><input type="radio" required name="perfil" value="${esc(p.usuario)}" ${p.usuario===seleccion?'checked':''}><span><b>${esc(p.nombre.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</b>${esc(p.nombre.split(' ')[0])}</span></label>`).join('')}</div></fieldset>`}<label for="pin">${cambio?'Nuevo PIN':'PIN de acceso'}</label><input id="pin" type="password" inputmode="numeric" autocomplete="${cambio?'new-password':'current-password'}" pattern="[0-9]{4,8}" minlength="4" maxlength="8" required placeholder="••••">${cambio?'<label for="confirmar">Confirmar nuevo PIN</label><input id="confirmar" type="password" inputmode="numeric" maxlength="8" required autocomplete="new-password">':''}<p id="error-acceso" role="alert"></p><button class="primary wide" type="submit">${cambio?'Guardar nuevo PIN':T.entrar}${icon('arrow')}</button></form><small class="pie-login">${icon('lock')} Sesión de 30 días en este dispositivo</small></section></div>`,s,esPanel);
  document.querySelector('#acceso').onsubmit=async e=>{
    e.preventDefault();const form=e.target,pin=form.querySelector('#pin').value,boton=form.querySelector('button');boton.disabled=true;
    try{if(cambio){
      if(pin!==form.querySelector('#confirmar').value)throw new Error('Los dos PIN deben coincidir.');
      const r=await llamada('qh_cambiar_pin',{p_nuevo:pin});if(!r?.ok)throw new Error('No se confirmó el cambio.');guardarSesion({...s,debe_cambiar:false});
    }else{seleccion=form.elements.perfil.value;const r=await rpc('qh_login',{p_usuario:seleccion,p_pin:pin});if(!r.token)throw new Error('CREDENCIALES');guardarSesion({...r,vence:Date.now()+30*86400000});}
    await ruta();if(!sesion()?.debe_cambiar)sincronizar();
    }catch(err){const box=document.querySelector('#error-acceso');if(box)box.textContent=mensaje(err);}finally{boton.disabled=false;}
  };
}
function entrarPropio(){
  marco(`<div class="entrada propio" id="entrar-propio">${hero('Registra tu negocio','Gratis. Aparece ante viajeros de todo el mundo en QuestHub App.','Para dueños de negocio')}<section class="login"><div class="kicker">${icon('lock')} Tu cuenta de QuestHub</div><h2>Entra para empezar</h2><p>Usamos tu cuenta para guardar tu registro y avisarte cuando tu negocio esté publicado. Si no tienes cuenta, se crea en un minuto con Google.</p><a class="button primary wide" href="${APP.href}#/registrar">Entrar con mi cuenta${icon('arrow')}</a><a class="button wide" target="_blank" rel="noopener" href="${ayudaWA()}">Prefiero que me ayuden por WhatsApp</a></section></div>`,null);
}
async function login(){
  perfiles=JSON.parse(localStorage.getItem('qh.registro.perfiles')||'null')||['Mario','Elian','Alan'].map(nombre=>({nombre,usuario:nombre.toLowerCase()}));
  entrada();
  if(navigator.onLine)try{const arr=await rpc('qh_perfiles');if(arr?.length){perfiles=arr;localStorage.setItem('qh.registro.perfiles',JSON.stringify(arr));if(document.querySelector('#acceso')&&!document.querySelector('#pin')?.value&&!document.querySelector('#acceso :checked')&&!sesion())entrada();}}catch{}
}
const meta=()=>Number(localStorage.getItem('qh.meta.'+sesion().usuario))||META_MENSUAL;
const ESTADO_DUENO={borrador:'Borrador',registrado:'En revisión por QuestHub',verificado:'Verificado',publicado:'Publicado',descartado:'No aprobado'};
async function inicioPropio(turno){
  const s=sesion(),filas=await cargarPanel();if(!s||turno!==routing||!filas)return;
  const pendientes=filas.filter(r=>r.cola);
  marco(`<div class="inicio propio">${hero('Mis negocios',s.nombre,'Registro de negocios')}<div class="inicio-grid"><section><a class="nuevo" href="#nuevo"><div class="mas">${icon('plus')}</div><strong>${filas.length?'Registrar otro negocio':'Registrar mi negocio'}</strong>${icon('arrow')}</a><div class="note pasos-propio"><b>Así funciona</b><ol><li>Llenas el registro: toma unos 10 minutos y se guarda solo.</li><li>El equipo de QuestHub lo revisa y te contacta.</li><li>Tu negocio aparece en QuestHub App para viajeros de todo el mundo.</li></ol></div><a class="button wide" target="_blank" rel="noopener" href="${ayudaWA()}">¿Necesitas ayuda? Escríbenos por WhatsApp</a></section><section><div class="titulo"><h2>Mis registros</h2></div>${pendientes.length?`<div class="note">Hay ${pendientes.length} registro(s) por subir.</div>${btn('Reintentar subida','sync')}`:''}${filas.length?filas.map(r=>`<div class="registro"><a href="${r.conflicto?'#conflicto/'+r.cliente_id:r.cola?.estado==='registrado'?'#listo/'+r.cliente_id:['borrador','registrado'].includes(r.estado)||r.local?'#editar/'+r.cliente_id:'#listo/'+r.cliente_id}"><span class="thumb">${icon(r.categoria)}</span><span><b>${esc(r.nombre||'Negocio sin nombre')}</b><small>${esc(r.conflicto?'Revisar cambios':r.cola?'Pendiente de subir':r.local&&!r.codigo?'Borrador en este celular':(r.codigo?r.codigo+' · ':'')+(ESTADO_DUENO[r.estado]||r.estado))}</small></span>${estado(r.estado)}</a></div>`).join(''):'<p class="vacio">Aquí verás tu negocio cuando empieces el registro.</p>'}</section></div><p class="volver-app"><a class="back" href="${APP.href}">${icon('back')} Volver a QuestHub App</a></p></div>`,s);
}
async function inicio(turno){
  if(esPropio())return inicioPropio(turno);
  const s=sesion(),filas=await cargarPanel();if(!s||turno!==routing||!filas)return;
  const registros=filas.filter(r=>r.agente_usuario===s.usuario||r.user===s.usuario);
  const pendientes=registros.filter(r=>r.cola),res=await cacheLeer('resumen')||{};
  const cantidad=res.mios_mes??registros.filter(r=>r.estado!=='borrador'&&r.estado!=='descartado'&&r.creado?.slice(0,7)===new Date().toISOString().slice(0,7)).length;
  if(turno!==routing)return;
  marco(`<div class="inicio">${hero('Mi jornada',s.nombre+' · '+new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'long'}).format(new Date()))}<div class="inicio-grid"><section><a class="nuevo" href="#nuevo"><div class="mas">${icon('plus')}</div><strong>${T.nuevo}</strong>${icon('arrow')}</a><div class="meta"><div><small>Negocios registrados este mes</small><strong>${cantidad}<em> / ${meta()}</em></strong></div>${btn('Ajustar meta','meta','link')}<progress max="${meta()}" value="${cantidad}"></progress></div></section><section><div class="titulo"><h2>Mis registros</h2><a class="back" href="${base}panel/">Ver panel ${icon('arrow')}</a></div>${pendientes.length?`<div class="note">Hay ${pendientes.length} registro(s) por subir.</div>${btn('Reintentar subida','sync')}`:''}${registros.length?registros.map(r=>`<div class="registro"><a href="${r.conflicto?'#conflicto/'+r.cliente_id:r.cola?.estado==='registrado'?'#listo/'+r.cliente_id:r.estado==='borrador'||r.local?'#editar/'+r.cliente_id:base+'panel/#ficha/'+r.cliente_id}"><span class="thumb">${icon(r.categoria)}</span><span><b>${esc(r.nombre)}</b><small>${esc(r.conflicto?'Revisar conflicto':r.cola?'Pendiente de subir':r.local?'Borrador en este celular':r.codigo||nombreCategoria(r.categoria))}</small></span>${estado(r.estado)}</a></div>`).join(''):'<p class="vacio">Tu primer negocio aparecerá aquí cuando inicies el registro.</p>'}</section></div></div>`,s);
}
async function listo(id){
  const f=await ficha(id);if(!f||location.hash!=='#listo/'+id)return;
  if(f.conflicto){location.hash='conflicto/'+id;return;}
  const enviado=!f.cola&&!!f.codigo,d=f.datos;
  if(esPropio()){
    marco(`<article class="resultado"><div class="sello">${icon(enviado?'check':'save')}</div><div class="paso">Registro de tu negocio</div><h1>${enviado?'¡Listo! Tu negocio quedó registrado':'Guardado en este celular'}</h1><h2>${esc(d.negocio.nombre_comercial||'')}</h2>${enviado?`<div class="codigo">${esc(f.codigo)}</div><p>Guarda este código. El equipo de QuestHub revisa tu registro y te contacta por WhatsApp antes de publicarlo en QuestHub App. Mientras esté en revisión puedes corregir lo que quieras.</p><a class="button primary" target="_blank" rel="noopener" href="${ayudaWA('Hola, registré mi negocio '+(d.negocio.nombre_comercial||'')+' en QuestHub con el código '+f.codigo+'.')}">Avisar a QuestHub por WhatsApp</a>`:`<p id="sincronizando">${esc(f.error?'Pendiente. '+mensaje(new Error(f.error)):'Se sube solo cuando haya señal. El código aparecerá cuando el servidor lo confirme.')}</p>${btn('Reintentar subida','sync')}`}<a class="back" href="#inicio">${icon('back')} Mis negocios</a></article>`,sesion());
    return;
  }
  const texto=`Hola, ${d.contacto.nombre}. ¡Te damos la bienvenida a Quest Hub! ${d.negocio.nombre_comercial} quedó preinscrito con el código ${f.codigo}. El equipo revisará la ficha y te contactará para confirmar las condiciones antes de publicar. Gracias por recibirnos.`;
  marco(`<article class="resultado"><div class="sello">${icon(enviado?'check':'save')}</div><div class="paso">Preinscripción</div><h1>${enviado?'Negocio registrado':'Guardado en este celular'}</h1><h2>${esc(d.negocio.nombre_comercial)}</h2>${enviado?`<div class="codigo">${esc(f.codigo)}</div><p>El equipo revisará la ficha antes de publicarla.</p>${d.acuerdo.whatsapp?`<a class="button primary" target="_blank" rel="noopener" href="https://wa.me/${String(d.contacto.whatsapp).replace(/\D/g,'')}?text=${encodeURIComponent(texto)}">Enviar resumen al dueño por WhatsApp</a>`:'<p>El dueño no autorizó comunicaciones por WhatsApp.</p>'}`:`<p id="sincronizando">${esc(f.error?'Pendiente. '+mensaje(new Error(f.error)):'El código aparecerá cuando el servidor confirme la subida.')}</p>${btn('Reintentar subida','sync')}`}<a class="back" href="#inicio">${icon('back')} Volver a mi jornada</a></article>`,sesion());
}
async function conflicto(id){
  const f=await ficha(id);if(!f?.conflicto){location.hash='inicio';return;}
  marco(`<article class="detalle"><h1>Revisar cambios</h1><p>Otro agente guardó una versión más reciente. Compara ambas fichas antes de elegir.</p><details><summary>Versión de este celular</summary>${fichaHTML(f.datos,false)}</details><details><summary>Versión del panel</summary>${fichaHTML(f.conflicto.datos,false)}</details>${btn('Enviar mi versión','usar-local/'+id,'primary')}${btn('Conservar la del panel','usar-panel/'+id)}<a class="back" href="#inicio">Decidir después</a></article>`,sesion());
}
async function ruta(){
  const turno=++routing;let hash=location.hash.slice(1),[page,id]=hash.split('/');
  try{
    if(!sesion()){await salirEditor();limpiarMapa();limpiarMedios();if(modoPropio){entrarPropio();return;}await login();return;}
    if(sesion().debe_cambiar){entrada(true);return;}
    if(!esPanel&&['editar','nuevo'].includes(page)){await abrirEditor(page==='nuevo'?null:id);return;}
    await salirEditor();limpiarMapa();limpiarMedios();if(turno!==routing)return;
    if(esPanel){if(page==='ficha')await panelFicha(id);else await panelLista();}
    else if(page==='listo'){await listo(id);if(navigator.onLine)sincronizar();}
    else if(page==='conflicto')await conflicto(id);
    else await inicio(turno);
  }catch(e){if(turno!==routing)return;aviso(mensaje(e));if(!app.querySelector('main')||!app.querySelector('main').childElementCount)marco('<p>'+esc(mensaje(e))+'</p><a class="back" href="'+base+'">Volver a mi jornada</a>',sesion());}
}
app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||enAccion)return;
  const [name,arg]=b.dataset.act.split('/');enAccion=true;
  try{
    if(name==='salir'){const s=sesion();await salirEditor();if(navigator.onLine)try{await rpc('qh_salir',{p_token:s.token});}catch{}cerrarSesion();return;}
    if(name==='sync'){await sincronizar();return;}
    if(name==='meta'){const d=dialogo('Meta mensual','<form id="meta-form"><label>Negocios por mes<input type="number" inputmode="numeric" min="1" max="9999" required value="'+meta()+'"></label><button class="primary">Guardar meta</button></form>');d.querySelector('#meta-form').onsubmit=ev=>{ev.preventDefault();localStorage.setItem('qh.meta.'+sesion().usuario,d.querySelector('input').value);d.close();ruta();};return;}
    if(name.startsWith('usar-')){const f=await ficha(arg);if(!await confirmar(name==='usar-local'?'¿Enviar los datos de este celular sobre la versión del panel?':'¿Reemplazar los cambios locales con la versión del panel?'))return;await resolver(f,name==='usar-local');await sincronizar();location.hash='inicio';return;}
    if(esPanel)await accionPanel(name,arg);else await accionEditor(b.dataset.act);
  }catch(err){aviso(mensaje(err));}finally{enAccion=false;}
});
window.addEventListener('hashchange',ruta);
window.addEventListener('qh-salir',()=>{history.replaceState(null,'',location.pathname+location.search);ruta();});
window.addEventListener('storage',e=>{if(e.key==='qh.registro.sesion.v1')ruta();});
window.addEventListener('qh-enviando',()=>{const el=document.querySelector('#sincronizando');if(el)el.textContent='Subiendo registro y archivos…';});
window.addEventListener('qh-cambio',async e=>{
  if(location.hash==='#listo/'+e.detail)await listo(e.detail);
  else if(!esPanel&&['','#inicio'].includes(location.hash)&&sesion())await inicio(routing);
});
window.addEventListener('online',async()=>{pintarRed();await validarSesion();await sincronizar();if(!location.hash.startsWith('#editar/'))ruta();});
window.addEventListener('offline',pintarRed);
setInterval(()=>{if(!sesion()){if(!document.querySelector('#acceso,#entrar-propio'))ruta();}else sincronizar();},30000);
if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js',base)).catch(()=>aviso('No se pudo preparar el arranque sin señal.'));
if(modoPropio)await prepararPropio().catch(e=>console.warn('[qh] cuenta',e));
await validarSesion();await ruta();sincronizar();

