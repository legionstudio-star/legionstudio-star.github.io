// QuestHub · Configuración y privacidad (estilo Instagram): un solo lugar para cuenta, privacidad,
// notificaciones, actividad, preferencias de la app, seguridad, datos y ayuda.
// Rutas: #/configuracion[/privacidad|bloqueadas|notificaciones|actividad|app|seguridad|datos|ayuda]
// Lo de privacidad y notificaciones vive en el servidor (qh_turistas.config, migración comunidad-0008);
// lo que es solo de este celular (ahorro de datos, movimiento, vibración, número en el ícono) en localStorage.
import {REGISTRO,WHATSAPP_QH} from './config.js';
import {idioma,t,nombreIdioma,locale} from './idiomas.js';
import {esc,icon,dialogo,moneda} from './interfaz.js';
import {demo} from './datos.js';
import {token,usuario,datosPerfil,caraPerfil,asegurarSesion,proveedores,salir,cambiarClave,eliminarCuenta,abrirCara} from './cuenta.js';
import {caraDe,aviso} from './comunidad.js';
import {tc} from './comunidad-textos.js';
import {tf} from './configuracion-textos.js';
import {nombreApp} from './rutas.js';
import {recientes as vistosRecientes} from './extras.js';
import {estadoPush,activarPush,desactivarPush} from './push.js';
const {URL_API,LLAVE_PUBLICA}=await import(new URL('config.js',REGISTRO));

// ---------- Íconos propios de esta pantalla ----------
const P={
  engrane:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  candado:'M6 11h12v10H6z M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11 M12 15v2',
  actividad:'M3 12h4l3-7 4 14 3-7h4',
  llave:'M8 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8z M12 12h9 M18 12v3 M15 12v2',
  dispositivos:'M3 5h13v9H3z M1 18h17 M19 8h4v11h-4z',
  pausa:'M9 5v14 M15 5v14',
  papelera:'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6',
  info:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5 M12 8h.01',
  vibrar:'M8 3h8v18H8z M4 8v8 M20 8v8',
  datos:'M12 3v12 M7 10l5 5 5-5 M4 19h16',
  ojoNo:'M3 3l18 18 M10.6 6.1A10 10 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3 3.6 M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1 M9.9 9.9a3 3 0 0 0 4.2 4.2',
  buscar:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M21 21l-5-5',
  sol:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 1v2 M12 21v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M1 12h2 M21 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4'
};
export const ico=k=>P[k]?`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${P[k]}"/></svg>`:icon(k);

// ---------- Preferencias de este celular ----------
const local=(k,def=true)=>{const v=localStorage.getItem('qh.'+k);return v==null?def:v==='1';};
const ponerLocal=(k,v)=>localStorage.setItem('qh.'+k,v?'1':'0');
export function aplicarPreferenciasLocales(){const h=document.documentElement;h.classList.toggle('quieto',local('quieto',false));h.classList.toggle('letra-grande',local('letra',false));h.classList.toggle('contraste',local('contraste',false));}

// ---------- Servidor ----------
let demoCfg={privada:false,actividad:true,cerca:true,solicitudes:'todos',n_megusta:true,n_comentarios:true,n_seguidores:true,n_conexiones:true,n_resenas:true,comunidad:true,usuario:'viajero',proveedor:'google',con_ubicacion:true,zona:'Cartagena',bloqueados:0};
async function api(nombre,args={}){
  if(demo){
    if(nombre==='qh_config_guardar'){demoCfg={...demoCfg,...args.p};if(args.p.quitar_ubicacion)demoCfg.con_ubicacion=false;return demoCfg;}
    if(nombre==='qh_config_ver')return demoCfg;
    if(nombre==='qh_mis_datos')return {app:'QuestHub',demo:true};
    return [];
  }
  const r=await fetch(URL_API+'/rest/v1/rpc/'+nombre,{method:'POST',headers:{apikey:LLAVE_PUBLICA,Authorization:'Bearer '+(token()||LLAVE_PUBLICA),'Content-Type':'application/json'},body:JSON.stringify(args)});
  const d=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok)throw new Error(d?.message||'fallo');
  return d;
}
const fotoUrl=p=>!p?'':/^(https?:|blob:|assets\/)/.test(p)?p:URL_API+'/storage/v1/object/public/qh-historias/'+p.split('/').map(encodeURIComponent).join('/');
const esVideo=p=>/\.(mp4|webm|mov)($|#)/i.test(String(p||''));

// ---------- Piezas ----------
const fila=({href,attr='',ic,titulo,sub='',valor='',peligro=false,clave=''})=>{
  const tag=href?'a':'button';
  return `<li data-buscar="${esc((titulo+' '+sub+' '+clave).toLowerCase())}"><${tag} class="cfg-fila${peligro?' peligro':''}" ${href?`href="${href}"`:'type="button"'} ${attr}>
    <span class="cfg-ic">${ico(ic)}</span><span class="cfg-txt"><b>${esc(titulo)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${valor?`<em>${esc(valor)}</em>`:''}${peligro?'':`<span class="cfg-flecha">${icon('arrow')}</span>`}</${tag}></li>`;
};
const interruptor=(nombre,titulo,sub,activo,ic)=>`<li><label class="cfg-fila cfg-switch">${ic?`<span class="cfg-ic">${ico(ic)}</span>`:''}<span class="cfg-txt"><b>${esc(titulo)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>
  <input type="checkbox" role="switch" name="${esc(nombre)}" ${activo?'checked':''}><i aria-hidden="true"></i></label></li>`;
const grupo=(titulo,filas,id='')=>filas?`<section class="cfg-grupo" ${id?`id="${id}"`:''}>${titulo?`<h2>${esc(titulo)}</h2>`:''}<ul>${filas}</ul></section>`:'';
const cabecera=(titulo,volver='#/configuracion')=>`<div class="cfg-cab"><a class="redondo boton" href="${volver}" aria-label="${esc(t('volver')||tf('config'))}">${icon('back')}</a><h1>${esc(titulo)}</h1></div>`;
const onOff=v=>tf(v?'activado':'desactivado');
const vacio=(ic,txt)=>`<div class="vacio vacio-com">${ico(ic)}<p>${esc(txt)}</p></div>`;

// Guarda un cambio al instante; si falla, deshace el interruptor y avisa.
function activarInterruptores(raiz,alCambiar){
  raiz.querySelectorAll('.cfg-switch input').forEach(inp=>inp.onchange=async()=>{
    const v=inp.checked;inp.disabled=true;
    try{await alCambiar(inp.name,v);aviso(tf('guardadoOk'));}
    catch{inp.checked=!v;aviso(tf('errorGuardar'));}
    inp.disabled=false;
  });
}

// ---------- Página principal ----------
async function principal(main,cfg){
  const u=usuario()||(demo?{email:'demo@questhub.app'}:null),p=datosPerfil()||(demo?{nombre:'Viajero Demo'}:null);
  const solTxt=c=>tf('sol_'+(c?.solicitudes||'todos'));
  main.innerHTML=`<section class="lectura cfg">
    ${cabecera(tf('configYPrivacidad'),'#/mas')}
    <label class="cfg-buscar">${ico('buscar')}<input type="search" placeholder="${esc(tf('buscarAjuste'))}" aria-label="${esc(tf('buscarAjuste'))}" autocomplete="off"></label>
    ${u?`<a class="cfg-yo" href="#/comunidad/perfil"><span class="cfg-cara">${caraPerfil(p)}</span><span><b>${esc(p?.nombre||t('cuenta'))}</b>${cfg?.usuario?`<small>@${esc(cfg.usuario)}</small>`:''}</span>${icon('arrow')}</a>`:
      `<div class="cfg-entrar"><p>${esc(tf('entraParaConfig'))}</p><a class="primario" href="#/cuenta">${esc(tf('entrar'))}</a></div>`}
    ${u?grupo(tf('s_cuenta'),
      fila({href:cfg?.comunidad?'#/comunidad/ajustes':'#/cuenta/editar',ic:'editar',titulo:tf('editarPerfilPublico'),sub:tf('editarPerfilTexto')})+
      fila({href:'#/cuenta/editar',ic:'usuario',titulo:tf('infoPersonal'),sub:tf('infoPersonalTexto')})+
      fila({attr:'data-cara',ic:'camara',titulo:tf('cambiarFoto')})):''}
    ${u?grupo(tf('s_quien'),
      fila({href:'#/configuracion/privacidad',ic:'candado',titulo:tf('privacidadCuenta'),valor:tf(cfg?.privada?'privada':'publica'),clave:'privada private'})+
      fila({href:'#/configuracion/privacidad#actividad',ic:'actividad',titulo:tf('estadoActividad'),valor:onOff(cfg?.actividad!==false),clave:'online en linea'})+
      fila({href:'#/configuracion/privacidad#cerca',ic:'pin',titulo:tf('apareceCerca'),valor:onOff(cfg?.cerca!==false),clave:'ubicacion location'})+
      fila({href:'#/configuracion/bloqueadas',ic:'bloquear',titulo:tf('bloqueadas'),valor:cfg?.bloqueados?String(cfg.bloqueados):''})+
      fila({href:'#/configuracion/silenciadas',ic:'campana',titulo:tf('silenciadas'),clave:'mute silenciar'})):''}
    ${u?grupo(tf('s_interaccion'),
      fila({href:'#/configuracion/privacidad#solicitudes',ic:'gente',titulo:tf('solicitudesConexion'),valor:solTxt(cfg)})+
      fila({href:'#/configuracion/notificaciones',ic:'campana',titulo:tf('notificaciones')})):''}
    ${grupo(tf('s_app'),
      (u?fila({href:'#/configuracion/actividad/guardado',ic:'corazon',titulo:tf('guardadoTab'),sub:tf('guardadoPub'),clave:'guardado saved'})+fila({href:'#/configuracion/actividad',ic:'reloj',titulo:tf('tuActividad'),sub:tf('actividadResumen')}):'')+
      fila({href:'#/configuracion/app',ic:'globo',titulo:tf('preferencias'),sub:[nombreIdioma(idioma),moneda==='auto'?t('monedaAuto'):moneda].join(' · '),clave:'idioma language tema theme moneda currency'})+
      fila({href:'#/guardados',ic:'corazon',titulo:t('guardados')}))}
    ${u?grupo(tf('seguridad'),
      fila({href:'#/configuracion/seguridad',ic:'llave',titulo:tf('seguridad'),sub:tf('metodoEntrada'),clave:'contraseña password'})+
      fila({href:'#/configuracion/datos',ic:'datos',titulo:tf('tusDatos'),sub:tf('descargarDatos'),clave:'eliminar delete borrar'})):''}
    ${grupo(tf('s_mas'),
      fila({href:'#/configuracion/ayuda',ic:'ayuda',titulo:tf('ayuda'),sub:tf('reportarProblema')})+
      fila({href:'#/configuracion/ayuda#acerca',ic:'info',titulo:tf('acercaDe')}))}
    ${u?grupo(tf('s_salir'),
      `<li data-buscar="${esc(tf('cerrarSesion').toLowerCase())}"><button type="button" class="cfg-fila cfg-salir" data-salir><span class="cfg-ic">${icon('salir')}</span><span class="cfg-txt"><b>${esc(tf('cerrarSesion'))}</b>${u.email?`<small>${esc(u.email)}</small>`:''}</span></button></li>`+
      `<li data-buscar="${esc(tf('cerrarTodas').toLowerCase())}"><button type="button" class="cfg-fila cfg-salir peligro" data-salir-todo><span class="cfg-ic">${ico('dispositivos')}</span><span class="cfg-txt"><b>${esc(tf('cerrarTodas'))}</b></span></button></li>`):''}
    <p class="cfg-sin" hidden>${esc(tf('sinResultados'))}</p>
    <p class="cfg-pie">QuestHub Worldwide · <span data-version></span></p>
  </section>`;
  // Buscador de ajustes (filtra filas y oculta grupos vacíos).
  const q=main.querySelector('.cfg-buscar input');
  q.oninput=()=>{
    const v=q.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');let algo=false;
    main.querySelectorAll('.cfg-grupo').forEach(g=>{let n=0;
      g.querySelectorAll('li').forEach(li=>{const ok=!v||(li.dataset.buscar||'').normalize('NFD').replace(/[̀-ͯ]/g,'').includes(v);li.hidden=!ok;if(ok)n++;});
      g.hidden=!n;if(n)algo=true;});
    main.querySelector('.cfg-yo,.cfg-entrar')?.toggleAttribute('hidden',!!v);
    main.querySelector('.cfg-sin').hidden=algo;
  };
  main.querySelector('[data-cara]')?.addEventListener('click',abrirCara);
  main.querySelector('[data-salir]')?.addEventListener('click',async()=>{await salir();location.hash='#/';});
  main.querySelector('[data-salir-todo]')?.addEventListener('click',()=>{
    const d=dialogo(tf('cerrarTodas'),`<p>${esc(tf('cerrarTodasTexto'))}</p><div class="acciones-perfil"><button type="button" class="peligro-lleno" data-si>${esc(tf('cerrarTodasSi'))}</button><button type="button" data-no>${esc(t('cerrar'))}</button></div>`,'hoja');
    d.querySelector('[data-no]').onclick=()=>d.close();
    d.querySelector('[data-si]').onclick=async e=>{e.target.disabled=true;await salir(true);d.close();location.hash='#/';};
  });
  pintarVersion(main);
}
async function pintarVersion(raiz){
  try{const k=(await caches.keys()).filter(x=>x.startsWith('qh-publica-v')).sort().pop();const el=raiz.querySelector('[data-version]');if(el)el.textContent=tf('version')+' '+(k?k.replace('qh-publica-v','1.'):'1.0');}catch{}
}

// ---------- Privacidad ----------
function privacidad(main,cfg){
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('privacidadCuenta'))}
    ${cfg.comunidad?'':`<div class="cfg-nota">${ico('info')}<p>${esc(tf('soloComunidad'))}</p><a class="boton" href="#/comunidad">${esc(tf('irComunidad'))}</a></div>`}
    ${grupo('',interruptor('privada',tf('privada'),tf('privadaTexto'),cfg.privada,'candado'))}
    ${grupo('',interruptor('actividad',tf('estadoActividad'),tf('actividadTexto'),cfg.actividad,'actividad'),'actividad')}
    ${grupo('',interruptor('cerca',tf('apareceCerca'),tf('cercaTexto'),cfg.cerca,'pin')+
      `<li><button type="button" class="cfg-fila" data-quitar-ubic ${cfg.con_ubicacion?'':'disabled'}><span class="cfg-ic">${icon('quitar')}</span><span class="cfg-txt"><b>${esc(tf('quitarUbicacion'))}</b>${cfg.con_ubicacion?'':`<small>${esc(tf('sinUbicacion'))}</small>`}</span></button></li>`,'cerca')}
    <section class="cfg-grupo" id="solicitudes"><h2>${esc(tf('quienSolicita'))}</h2><ul class="cfg-radios">${['todos','comunes','nadie'].map(k=>`<li><label class="cfg-fila"><span class="cfg-txt"><b>${esc(tf('sol_'+k))}</b></span><input type="radio" name="solicitudes" value="${k}" ${cfg.solicitudes===k?'checked':''}><i aria-hidden="true"></i></label></li>`).join('')}</ul><p class="cfg-ayuda">${esc(tf('solTexto'))}</p></section>
    ${grupo('',fila({href:'#/configuracion/bloqueadas',ic:'bloquear',titulo:tf('bloqueadas'),valor:cfg.bloqueados?String(cfg.bloqueados):''})+fila({href:'#/configuracion/silenciadas',ic:'campana',titulo:tf('silenciadas')}))}
  </section>`;
  activarInterruptores(main,(k,v)=>api('qh_config_guardar',{p:{[k]:v}}));
  main.querySelectorAll('[name=solicitudes]').forEach(r=>r.onchange=async()=>{
    try{await api('qh_config_guardar',{p:{solicitudes:r.value}});aviso(tf('guardadoOk'));}catch{aviso(tf('errorGuardar'));}
  });
  main.querySelector('[data-quitar-ubic]').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;
    try{await api('qh_config_guardar',{p:{quitar_ubicacion:true}});aviso(tf('ubicacionBorrada'));b.querySelector('.cfg-txt').insertAdjacentHTML('beforeend',`<small>${esc(tf('sinUbicacion'))}</small>`);}
    catch{b.disabled=false;aviso(tf('errorGuardar'));}
  };
  irAncla(main);
}
function irAncla(main){
  const a=location.hash.split('#')[2];if(!a)return;
  const el=main.querySelector('#'+CSS.escape(a));if(!el)return;
  requestAnimationFrame(()=>{el.scrollIntoView({block:'center'});el.classList.add('cfg-resalta');setTimeout(()=>el.classList.remove('cfg-resalta'),1600);});
}

// ---------- Cuentas bloqueadas ----------
async function bloqueadas(main,silencio=false){
  const k=silencio?{t:'silenciadas',x:'silenciadasTexto',v:'sinSilenciadas',api:'qh_silenciados_ver',b:'dejarSilenciar',ok:'dejasteSilenciar',ic:'campana'}:{t:'bloqueadas',x:'bloqueadasTexto',v:'sinBloqueadas',api:'qh_bloqueados',b:'desbloquear',ok:'desbloqueado',ic:'bloquear'};
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf(k.t),'#/configuracion/privacidad')}<p class="cfg-ayuda">${esc(tf(k.x))}</p><div class="cfg-lista"><div class="hueso linea"></div></div></section>`;
  const caja=main.querySelector('.cfg-lista');
  let lista=[];try{lista=await api(k.api);}catch{}
  if(!lista?.length){caja.innerHTML=vacio(k.ic,tf(k.v));return;}
  caja.innerHTML=`<ul class="filas-personas">${lista.map(p=>`<li>${caraDe(p)}<span><b>${esc(p.nombre||'')}</b>${p.usuario?`<small class="tag">@${esc(p.usuario)}</small>`:''}</span><button type="button" class="boton" data-desbloquear="${esc(p.id)}">${esc(tf(k.b))}</button></li>`).join('')}</ul>`;
  caja.querySelectorAll('[data-desbloquear]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{await (silencio?api('qh_silenciar',{p_id:b.dataset.desbloquear,p_si:false}):api('qh_desbloquear',{p_id:b.dataset.desbloquear}));b.textContent=tf(k.ok);b.closest('li').classList.add('cfg-hecho');}
    catch{b.disabled=false;aviso(tf('errorGuardar'));}
  });
}

// ---------- Notificaciones ----------
function notificaciones(main,cfg){
  const tipos=['n_megusta','n_comentarios','n_seguidores','n_conexiones','n_resenas'];
  const icos={n_megusta:'corazon',n_comentarios:'chat',n_seguidores:'gente',n_conexiones:'mas2',n_resenas:'estrella'};
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('notificaciones'))}<div class="cfg-push"></div><p class="cfg-ayuda">${esc(tf('notifTexto'))}</p>
    ${grupo('',tipos.map(k=>interruptor(k,tf(k),'',cfg[k]!==false,icos[k])).join(''))}
    <div class="local">${grupo(tf('enEsteCelular'),interruptor('insignia',tf('insigniaApp'),'',local('insignia'),'nuevo')+interruptor('vibrar',tf('vibracion'),'',local('vibrar'),'vibrar'))}</div>
  </section>`;
  pintarPush(main.querySelector('.cfg-push'));
  activarInterruptores(main.querySelector('.cfg-grupo:not(.grupo-push)'),(k,v)=>api('qh_config_guardar',{p:{[k]:v}}));
  activarInterruptores(main.querySelector('.local'),async(k,v)=>{ponerLocal(k,v);if(k==='insignia'&&!v)try{navigator.clearAppBadge?.();}catch{}});
}

// Avisos push en este celular (push.js): interruptor si se puede, explicación si no.
async function pintarPush(caja){
  if(!caja)return;
  const st=await estadoPush().catch(()=>'no');
  const nota={bloqueado:'pushBloqueado',ios:'pushIos',no:'pushNo'}[st];
  caja.innerHTML=`<section class="cfg-grupo grupo-push"><h2>${esc(tf('pushTitulo'))}</h2><ul>${nota
    ?`<li><div class="cfg-fila"><span class="cfg-ic">${ico('campana')}</span><span class="cfg-txt"><small>${esc(tf(nota))}</small></span></div></li>`
    :interruptor('push',tf(st==='activo'?'pushActivo':'pushActivar'),tf('pushTexto'),st==='activo','campana')}</ul></section>`;
  const inp=caja.querySelector('input');if(!inp)return;
  inp.onchange=async()=>{
    inp.disabled=true;
    try{const r=inp.checked?await activarPush():await desactivarPush();if(r!=='activo'&&inp.checked&&r!=='inactivo')aviso(tf({bloqueado:'pushBloqueado',ios:'pushIos',no:'pushNo'}[r]||'errorGuardar'));}
    catch{aviso(tf('errorGuardar'));}
    pintarPush(caja);
  };
}

// ---------- Tu actividad ----------
const CLAVE_BUSQ='qh.com.recientes';
async function actividad(main,pest='megusta'){
  const pes=[['guardado',tf('guardadoTab')],['megusta',tf('tusMegusta')],['comentarios',tf('tusComentarios')],['busquedas',tf('busquedas')],['vistos',tf('vistos')]];
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('tuActividad'))}
    <nav class="com-pestanas cfg-pestanas">${pes.map(([k,l])=>`<a href="#/configuracion/actividad/${k}" ${k===pest?'aria-current="page"':''}>${esc(l)}</a>`).join('')}</nav>
    <div class="cfg-lista"><div class="hueso linea"></div><div class="hueso linea corta"></div></div></section>`;
  const caja=main.querySelector('.cfg-lista');
  const fecha=f=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'short'}).format(new Date(f));
  const miniatura=p=>!p?`<span class="cfg-mini vacia">${icon('chat')}</span>`:esVideo(p)?`<video class="cfg-mini" src="${esc(fotoUrl(p))}#t=0.5" muted playsinline preload="metadata"></video>`:`<img class="cfg-mini" src="${esc(fotoUrl(p))}" alt="" loading="lazy">`;
  if(pest==='megusta'||pest==='guardado'){
    let l=[];try{l=pest==='guardado'?await api('qh_mis_guardados_pub'):await api('qh_mi_actividad',{p_tipo:'megusta'});}catch{}
    caja.innerHTML=l?.length?`<div class="rejilla-posts">${l.map(x=>`<a href="${x.clase==='pub'?'#/n/'+encodeURIComponent(x.negocio?.codigo||''):'#/comunidad/p/'+esc(x.autor?.id||'')}" aria-label="${esc(x.texto||x.negocio?.nombre||x.autor?.nombre||'')}">${x.path?(esVideo(x.path)?`<video src="${esc(fotoUrl(x.path))}#t=0.5" muted playsinline preload="metadata"></video>`:`<img src="${esc(fotoUrl(x.path))}" alt="" loading="lazy">`):`<span class="cfg-texto-post">${esc((x.texto||'').slice(0,80))}</span>`}</a>`).join('')}</div>`:vacio(pest==='guardado'?'corazon':'corazon',tf('sinActividad'));
  }else if(pest==='comentarios'){
    let l=[];try{l=await api('qh_mi_actividad',{p_tipo:'comentarios'});}catch{}
    caja.innerHTML=l?.length?`<ul class="cfg-comentarios">${l.map(x=>`<li><a href="${x.negocio?'#/n/'+encodeURIComponent(x.negocio.codigo):'#/comunidad/p/'+esc(x.post?.autor?.id||'')}">
      <span><small>${esc(x.negocio?.nombre||(x.post?.autor?.usuario?'@'+x.post.autor.usuario:x.post?.autor?.nombre)||'')} · ${fecha(x.fecha)}</small><b>${esc(x.texto)}</b></span>${miniatura(x.negocio?.path||x.post?.path)}</a></li>`).join('')}</ul>`:vacio('chat',tf('sinActividad'));
  }else{
    const clave=pest==='busquedas'?CLAVE_BUSQ:(demo?'qh.demo.recientes':'qh.publico.recientes');
    const l=pest==='busquedas'?(JSON.parse(localStorage.getItem(clave)||'[]')||[]):vistosRecientes();
    caja.innerHTML=l.length?`<ul class="filas-personas">${l.map(x=>pest==='busquedas'?`<li><a href="#/comunidad/p/${esc(x.id)}">${caraDe(x)}<span><b>${esc(x.nombre||'')}</b>${x.usuario?`<small class="tag">@${esc(x.usuario)}</small>`:''}</span></a></li>`:
        `<li><a href="#/n/${encodeURIComponent(x.codigo)}">${x.portada?`<img class="cfg-mini" src="${esc(x.portada)}" alt="" loading="lazy">`:`<span class="cfg-mini vacia">${icon('pin')}</span>`}<span><b>${esc(x.nombre||'')}</b><small>${esc(x.ciudad||'')}</small></span></a></li>`).join('')}</ul>
      <button type="button" class="boton cfg-borrar-hist">${icon('quitar')}${esc(tf('borrarHistorial'))}</button>`:vacio(pest==='busquedas'?'buscar':'ojo',tf('sinActividad'));
    caja.querySelector('.cfg-borrar-hist')?.addEventListener('click',()=>{localStorage.removeItem(clave);aviso(tf('historialBorrado'));actividad(main,pest);});
  }
}

// ---------- Preferencias de la app ----------
function preferencias(main){
  const tema=localStorage.getItem('qh.publico.tema')||'auto';
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('preferencias'))}
    ${grupo('',fila({attr:'data-idiomas',ic:'globo',titulo:tf('idiomaApp'),valor:nombreIdioma(idioma)})+
      fila({attr:'data-tema-abrir',ic:'tema',titulo:tf('temaApp'),valor:t(tema==='auto'?'temaAuto':tema==='claro'?'temaClaro':'temaOscuro')})+
      fila({attr:'data-moneda-abrir',ic:'ticket',titulo:tf('monedaApp'),valor:moneda==='auto'?t('monedaAuto'):moneda})+
      fila({attr:'data-ruta-app',ic:'mapa',titulo:tf('appRuta'),valor:nombreApp()}))}
    ${grupo(tf('enEsteCelular'),interruptor('ahorro',tf('ahorroDatos'),tf('ahorroTexto'),local('ahorro',false),'datos')+interruptor('quieto',tf('reducirMovimiento'),tf('movimientoTexto'),local('quieto',false),'actividad')+interruptor('letra',tf('letraGrande'),tf('letraTexto'),local('letra',false),'info')+interruptor('contraste',tf('altoContraste'),tf('contrasteTexto'),local('contraste',false),'tema'),'local')}
  </section>`;
  activarInterruptores(main.querySelector('#local'),async(k,v)=>{ponerLocal(k,v);aplicarPreferenciasLocales();});
}

// ---------- Seguridad ----------
function seguridad(main,cfg){
  const prov=proveedores();const conCorreo=prov.includes('email');
  const nombre=k=>tf(k==='google'?'conGoogle':k==='facebook'?'conFacebook':'conCorreo');
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('seguridad'))}
    ${grupo(tf('metodoEntrada'),(prov.length?prov:[cfg.proveedor||'email']).map(k=>`<li><div class="cfg-fila"><span class="cfg-ic">${icon(k==='google'?'globo':k==='facebook'?'gente':'correo')}</span><span class="cfg-txt"><b>${esc(nombre(k))}</b>${cfg.email?`<small>${esc(cfg.email)}</small>`:''}</span><span class="cfg-ok">${icon('ok')}</span></div></li>`).join(''))}
    ${conCorreo?grupo('',fila({attr:'data-clave',ic:'llave',titulo:tf('cambiarClave')})):''}
    ${grupo('',`<li><button type="button" class="cfg-fila" data-salir><span class="cfg-ic">${icon('salir')}</span><span class="cfg-txt"><b>${esc(tf('cerrarSesion'))}</b></span></button></li>`+
      `<li><button type="button" class="cfg-fila peligro" data-salir-todo><span class="cfg-ic">${ico('dispositivos')}</span><span class="cfg-txt"><b>${esc(tf('cerrarTodas'))}</b><small>${esc(tf('cerrarTodasTexto'))}</small></span></button></li>`)}
  </section>`;
  main.querySelector('[data-clave]')?.addEventListener('click',()=>{
    const d=dialogo(tf('cambiarClave'),`<form class="form-solicitud"><label>${esc(tf('claveNueva'))}<input type="password" name="a" minlength="8" autocomplete="new-password" required></label>
      <label>${esc(tf('claveRepite'))}<input type="password" name="b" minlength="8" autocomplete="new-password" required></label><p class="error" hidden></p>
      <button class="primario">${esc(tc('guardar'))}</button></form>`,'hoja');
    const f=d.querySelector('form'),err=f.querySelector('.error');
    f.onsubmit=async e=>{e.preventDefault();err.hidden=true;
      const a=f.elements.a.value,b=f.elements.b.value;
      if(a.length<8){err.textContent=tf('claveCorta');err.hidden=false;return;}
      if(a!==b){err.textContent=tf('claveNoCoincide');err.hidden=false;return;}
      const btn=f.querySelector('.primario');btn.disabled=true;
      try{await cambiarClave(a);d.close();aviso(tf('claveCambiada'));}catch{btn.disabled=false;err.textContent=tf('errorGuardar');err.hidden=false;}
    };
  });
  if(sessionStorage.getItem('qh.recuperar')){sessionStorage.removeItem('qh.recuperar');main.querySelector('[data-clave]')?.click();}
  main.querySelector('[data-salir]').onclick=async()=>{await salir();location.hash='#/';};
  main.querySelector('[data-salir-todo]').onclick=async e=>{e.currentTarget.disabled=true;await salir(true);location.hash='#/';};
}

// ---------- Tus datos ----------
function datos(main,cfg){
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('tusDatos'))}
    ${grupo('',`<li><button type="button" class="cfg-fila" data-descargar><span class="cfg-ic">${ico('datos')}</span><span class="cfg-txt"><b>${esc(tf('descargarDatos'))}</b><small>${esc(tf('descargarTexto'))}</small></span></button></li>`)}
    ${cfg.comunidad?grupo('',`<li><button type="button" class="cfg-fila" data-pausar><span class="cfg-ic">${ico('pausa')}</span><span class="cfg-txt"><b>${esc(tf('pausarComunidad'))}</b><small>${esc(tf('pausarTexto'))}</small></span></button></li>`):''}
    ${grupo('',`<li><button type="button" class="cfg-fila peligro" data-eliminar><span class="cfg-ic">${ico('papelera')}</span><span class="cfg-txt"><b>${esc(tf('eliminarCuenta'))}</b><small>${esc(tf('eliminarTexto'))}</small></span></button></li>`)}
  </section>`;
  main.querySelector('[data-descargar]').onclick=async e=>{
    const b=e.currentTarget;b.disabled=true;aviso(tf('preparando'));
    try{
      const d=await api('qh_mis_datos');
      const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'});
      const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(blob),download:'questhub-mis-datos-'+new Date().toISOString().slice(0,10)+'.json'});
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);aviso(tf('descargado'));
    }catch{aviso(tf('errorGuardar'));}
    b.disabled=false;
  };
  main.querySelector('[data-pausar]')?.addEventListener('click',()=>{
    const d=dialogo(tf('pausarComunidad'),`<p>${esc(tf('pausarTexto'))}</p><div class="acciones-perfil"><button type="button" class="primario" data-si>${esc(tf('pausar'))}</button><button type="button" data-no>${esc(t('cerrar'))}</button></div>`,'hoja');
    d.querySelector('[data-no]').onclick=()=>d.close();
    d.querySelector('[data-si]').onclick=async e=>{e.target.disabled=true;
      try{await api('qh_comunidad_guardar',{p:{activa:false}});d.close();location.hash='#/configuracion';}catch{e.target.disabled=false;aviso(tf('errorGuardar'));}};
  });
  main.querySelector('[data-eliminar]').onclick=()=>{
    const palabra=tf('palabraEliminar');
    const d=dialogo(tf('eliminarCuenta'),`<p>${esc(tf('eliminarTexto'))}</p><form class="form-solicitud"><label>${esc(tf('escribeEliminar'))}<input name="c" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      <div class="acciones-perfil"><button class="peligro-lleno" disabled>${esc(tf('eliminarSi'))}</button><button type="button" data-no>${esc(t('cerrar'))}</button></div></form>`,'hoja');
    const f=d.querySelector('form'),si=f.querySelector('.peligro-lleno');
    f.elements.c.oninput=()=>{si.disabled=f.elements.c.value.trim().toUpperCase()!==palabra.toUpperCase();};
    d.querySelector('[data-no]').onclick=()=>d.close();
    f.onsubmit=async e=>{e.preventDefault();si.disabled=true;
      try{await eliminarCuenta();d.close();location.hash='#/';}catch{si.disabled=false;aviso(tf('errorGuardar'));}};
  };
}

// ---------- Ayuda ----------
function ayuda(main){
  const linea=WHATSAPP_QH.find(l=>l.region===(/^(Europe|Africa|Asia)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'')?'europa':'colombia'))||WHATSAPP_QH[0];
  main.innerHTML=`<section class="lectura cfg">${cabecera(tf('ayuda'))}
    <section class="cfg-grupo"><h2>${esc(tf('reportarProblema'))}</h2><form class="form-solicitud cfg-reporte"><p class="cfg-ayuda">${esc(tf('reportarTexto'))}</p>
      <label class="sr">${esc(tf('quepaso'))}<textarea name="txt" rows="4" maxlength="800" placeholder="${esc(tf('quepaso'))}" required></textarea></label>
      <button class="primario">${icon('chat')}${esc(tf('enviarWA'))}</button></form></section>
    ${grupo('',fila({href:'#/como',ic:'ayuda',titulo:tf('centroAyuda')})+fila({href:'#/terminos',ic:'lista',titulo:tf('terminos')})+fila({href:'#/privacidad',ic:'seguridad',titulo:tf('privacidadPol')}))}
    <section class="cfg-grupo cfg-acerca" id="acerca"><h2>${esc(tf('acercaDe'))}</h2><div class="cfg-acerca-caja"><img src="assets/qh-120.png" alt="" width="56" height="56"><p><b>QuestHub</b><small data-version></small><small>${esc(tf('hechoPor'))}</small></p></div></section>
  </section>`;
  const f=main.querySelector('.cfg-reporte');
  f.onsubmit=e=>{e.preventDefault();
    const info=[`[QuestHub · ${tf('reportarProblema')}]`,f.elements.txt.value.trim(),'',`${location.hash} · ${idioma} · ${navigator.userAgent.slice(0,90)}`].join('\n');
    window.open('https://wa.me/'+linea.numero+'?text='+encodeURIComponent(info),'_blank','noopener');
  };
  pintarVersion(main);irAncla(main);
}

// ---------- Entrada ----------
export async function paginaConfiguracion(main,partes=[]){
  aplicarPreferenciasLocales();
  const [vista='',sub='']=partes.map(x=>String(x||'').split('#')[0]);
  main.innerHTML='<section class="lectura cfg"><div class="hueso linea"></div><div class="hueso grande"></div></section>';
  if(vista==='app')return preferencias(main);
  if(vista==='ayuda')return ayuda(main);
  const u=demo?{}:await asegurarSesion();
  if(!u&&!demo){if(vista){location.replace('#/configuracion');return;}return principal(main,null);}
  let cfg=null;
  try{cfg=await api('qh_config_ver');}catch{cfg=null;}
  if(!cfg){if(!vista)return principal(main,null);main.innerHTML=`<section class="lectura cfg">${cabecera(tf('config'))}${vacio('info',tf('errorGuardar'))}</section>`;return;}
  if(vista==='privacidad')return privacidad(main,cfg);
  if(vista==='bloqueadas')return bloqueadas(main);
  if(vista==='silenciadas')return bloqueadas(main,true);
  if(vista==='notificaciones')return notificaciones(main,cfg);
  if(vista==='actividad')return actividad(main,['guardado','megusta','comentarios','busquedas','vistos'].includes(sub)?sub:'megusta');
  if(vista==='seguridad')return seguridad(main,cfg);
  if(vista==='datos')return datos(main,cfg);
  return principal(main,cfg);
}
