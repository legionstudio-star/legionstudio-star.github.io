// QuestHub · Comunidad: feed, historias, viajeros cerca, buscador por @usuario o nombre, conexiones, chat,
// perfiles, y en la ficha de cada negocio sus historias/ofertas/notas, seguidores y reseñas.
// Todo pasa por funciones de Supabase (SECURITY DEFINER); en ?demo=1 se usan datos en memoria.
import {REGISTRO} from './config.js';
import {idioma,t,cat,locale,IDIOMAS} from './idiomas.js';
import {esc,icon,dialogo,dinero} from './interfaz.js';
import {demo} from './datos.js';
import {token,usuario,asegurarSesion,paginaCuenta} from './cuenta.js';
import {avatarSVG,esAvatar} from './avatares.js';
import {tc} from './comunidad-textos.js';
import {tf} from './configuracion-textos.js';
import {tq} from './cupones-textos.js';
import {estadoPush,activarPush} from './push.js';
const {URL_API,LLAVE_PUBLICA}=await import(new URL('config.js',REGISTRO));
const demoApi=demo?(await import('./comunidad-demo.js')).demoApi:null;

// ---------- Utilidades ----------
export async function api(nombre,args={}){
  if(demo)return demoApi(nombre,args);
  const r=await fetch(URL_API+'/rest/v1/rpc/'+nombre,{method:'POST',headers:{apikey:LLAVE_PUBLICA,Authorization:'Bearer '+(token()||LLAVE_PUBLICA),'Content-Type':'application/json'},body:JSON.stringify(args)});
  const d=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok)throw new Error(d?.code==='PGRST202'?'PRONTO':d?.message||'fallo');
  return d;
}
const fotoUrl=p=>!p?'':/^(https?:|blob:|assets\/)/.test(p)?p:URL_API+'/storage/v1/object/public/qh-historias/'+p.split('/').map(encodeURIComponent).join('/');
const esVideo=p=>/\.(mp4|webm|mov)($|#)|#v\./i.test(String(p||''));
// Foto o video (los videos del feed se reproducen solos, sin sonido, al verse en pantalla).
const medio=(path,clase='',extra='')=>!path?'':esVideo(path)?`<video class="${clase} es-video" src="${esc(fotoUrl(path))}" muted loop playsinline preload="metadata" ${extra}></video>`:`<img class="${clase}" src="${esc(fotoUrl(path))}" alt="" loading="lazy" ${extra}>`;
const autoplay='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting)v.play?.().catch(()=>{});else v.pause?.();}),{threshold:.6}):null;
const vigilarVideos=raiz=>localStorage.getItem('qh.ahorro')==='1'?raiz.querySelectorAll('video.es-video:not([data-v])').forEach(v=>{v.dataset.v='1';v.controls=true;}):raiz.querySelectorAll('video.es-video:not([data-v])').forEach(v=>{v.dataset.v='1';autoplay?.observe(v);});
const iniciales=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'Q';
export function caraDe(p,clase=''){
  const c=p?.cara;clase+=enLinea(p)?' online':'';
  if(typeof c==='string'&&/^data:image\/(webp|jpeg|png);base64,/.test(c))return `<span class="cc ${clase}"><img src="${esc(c)}" alt=""></span>`;
  if(esAvatar(c))return `<span class="cc ${clase}">${avatarSVG(c)}</span>`;
  return `<span class="cc cc-ini ${clase}">${esc(iniciales(p?.nombre))}</span>`;
}
const arroba=p=>p?.usuario?`<small class="tag">@${esc(p.usuario)}</small>`:'';
const bandera=c=>c&&c!=='ZZ'?(()=>{try{return new Intl.DisplayNames([locale],{type:'region'}).of(c);}catch{return c;}})():'';
const rel=new Intl.RelativeTimeFormat(locale,{numeric:'auto',style:'short'});
function hace(f){
  const s=(new Date(f)-Date.now())/1000,a=Math.abs(s);
  if(a<60)return rel.format(0,'second');if(a<3600)return rel.format(Math.round(s/60),'minute');
  if(a<86400)return rel.format(Math.round(s/3600),'hour');if(a<604800)return rel.format(Math.round(s/86400),'day');
  return new Intl.DateTimeFormat(locale,{day:'numeric',month:'short'}).format(new Date(f));
}
export const fechaCorta=f=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'long'}).format(new Date(f));
const mensajeError=e=>e?.message==='NO_ACEPTA'?tf('noAceptaError'):tc({PRONTO:'pronto',VIDEO_LARGO:'videoLargo',VIDEO_NO:'videoNoDisponible',LIMITE:'limite',FOTO:'errFoto',PROPIO:'propio',USUARIO:'usuarioInvalido',USUARIO_TOMADO:'usuarioTomado',NO_EXISTE:'noVisible'}[e?.message]||'error');
function avisar(el,e){const p=el.querySelector('.error')||el.appendChild(Object.assign(document.createElement('p'),{className:'error'}));p.setAttribute('role','alert');p.textContent=mensajeError(e);p.hidden=false;}
const vacioCom=(ic,txt,extra='')=>`<div class="vacio vacio-com">${icon(ic)}<p>${esc(txt)}</p>${extra}</div>`;
const nombreIdioma=c=>IDIOMAS.find(([k])=>k===c)?.[1]||c;
const fueraDe=ruta=>!location.hash.startsWith(ruta);
const enlaceApp=h=>location.origin+location.pathname+h;
async function compartirEnlace(hash,titulo){
  const url=enlaceApp(hash);
  try{if(navigator.share){await navigator.share({title:titulo.slice(0,80),url});return;}await navigator.clipboard.writeText(url);aviso(tc('enlaceCopiado'));}
  catch(e){if(e.name!=='AbortError')aviso(url);}
}
// Aviso flotante corto (copiado, enviado...).
export function aviso(txt){
  document.querySelector('.toast')?.remove();
  const el=Object.assign(document.createElement('div'),{className:'toast',textContent:txt});el.setAttribute('role','status');
  document.body.append(el);setTimeout(()=>el.classList.add('fuera'),1800);setTimeout(()=>el.remove(),2300);
}
const vibrar=ms=>{if(localStorage.getItem('qh.vibrar')==='0')return;try{navigator.vibrate?.(ms);}catch{}};
// Actividad (solo la ven las conexiones): en línea si estuvo en los últimos 5 minutos.
const enLinea=p=>!!p?.activo&&Date.now()-new Date(p.activo)<5*60000;
const actividad=p=>!p?.activo?'':enLinea(p)?`<span class="activo-txt en-linea">${esc(tc('enLinea'))}</span>`:`<span class="activo-txt">${esc(tc('activoHace',{t:hace(p.activo)}))}</span>`;

// Reduce la foto: lado mayor 1080 px, WebP (o JPEG), menos de 700 KB.
async function reducir(archivo){
  if(!archivo?.type?.startsWith('image/'))throw new Error('FOTO');
  const img=await createImageBitmap(archivo).catch(()=>{throw new Error('FOTO');});
  const k=Math.min(1,1080/Math.min(img.width,img.height),1920/Math.max(img.width,img.height)),cv=document.createElement("canvas");
  cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
  for(const q of [.82,.7,.58,.45]){
    let b=await new Promise(r=>cv.toBlob(r,'image/webp',q));
    if(!b||b.type!=='image/webp')b=await new Promise(r=>cv.toBlob(r,'image/jpeg',q));
    if(b&&b.size<700*1024)return b;
  }
  throw new Error('FOTO');
}
async function subir(archivo,prefijo=''){
  if(archivo?.type?.startsWith('video/')){
    if(archivo.size>20*1024*1024)throw new Error('VIDEO_LARGO');
    const tipo=archivo.type.split(';')[0],ext=tipo==='video/mp4'?'mp4':tipo==='video/quicktime'?'mov':'webm';
    if(demo)return URL.createObjectURL(archivo)+'#v.'+ext;
    const ruta=usuario().id+'/'+prefijo+crypto.randomUUID()+'.'+ext;
    const r=await fetch(URL_API+'/storage/v1/object/qh-historias/'+ruta,{method:'POST',headers:{apikey:LLAVE_PUBLICA,Authorization:'Bearer '+token(),'Content-Type':tipo},body:archivo});
    if(!r.ok)throw new Error('VIDEO_NO');
    return ruta;
  }
  const blob=await reducir(archivo);
  if(demo)return URL.createObjectURL(blob);
  const ext=blob.type==='image/webp'?'webp':'jpg', ruta=usuario().id+'/'+prefijo+crypto.randomUUID()+'.'+ext;
  const r=await fetch(URL_API+'/storage/v1/object/qh-historias/'+ruta,{method:'POST',headers:{apikey:LLAVE_PUBLICA,Authorization:'Bearer '+token(),'Content-Type':blob.type},body:blob});
  if(!r.ok)throw new Error('FOTO');
  return ruta;
}

// ---------- Insignia (solicitudes + mensajes) en la navegación y campanita de notificaciones ----------
let insignia={n:0,cuando:0,campana:0,antes:0};
export function pintarInsignia(){
  document.querySelectorAll('a[href="#/comunidad"]').forEach(a=>{
    a.querySelector('.insignia')?.remove();
    if(insignia.n)a.insertAdjacentHTML('beforeend',`<i class="insignia" aria-label="${insignia.n}">${insignia.n>9?'9+':insignia.n}</i>`);
  });
  const c=document.querySelector('#campana'),hay=!!(usuario()||demo);
  if(c){
    c.hidden=!hay;
    const n=insignia.campana;
    c.setAttribute('aria-label',tc('notificaciones')+(n?' · '+n:''));
    c.innerHTML=icon('campana')+(n?`<i class="insignia">${n>9?'9+':n}</i>`:'');
    c.toggleAttribute('aria-current',location.hash.startsWith('#/notificaciones'));
    // Suena como alarma (se mueve) cuando llega algo nuevo, y de nuevo cada tanto mientras siga sin ver.
    c.classList.toggle('sonando',n>0);
    insignia.antes=n;
  }
  const total=(insignia.n||0)+(insignia.campana||0);
  try{total&&localStorage.getItem('qh.insignia')!=='0'?navigator.setAppBadge?.(total):navigator.clearAppBadge?.();}catch{}
  if(hay&&Date.now()-insignia.cuando>60000){
    insignia.cuando=Date.now();
    Promise.all([api('qh_comunidad_yo'),api('qh_notificaciones').catch(()=>null)]).then(([y,nt])=>{
      insignia.n=y.activa?(+y.pendientes||0)+(+y.sin_leer||0):0;
      insignia.campana=nt?+nt.sin_ver||0:0;
      pintarInsignia();
    }).catch(()=>{});
  }
}
setInterval(()=>{if(document.visibilityState==='visible'){insignia.cuando=0;pintarInsignia();}},90000);

// ---------- Notificaciones ----------
// Invitación a recibir los avisos en el celular (se oculta si ya están activos o si la cierran).
async function pushAviso(caja){
  if(!caja||localStorage.getItem('qh.push.cerrado')==='1')return;
  const st=await estadoPush().catch(()=>'no');
  if(st!=='inactivo'&&st!=='ios')return;
  caja.innerHTML=`<span class="push-ic">${icon('campana')}</span><span class="push-txt"><b>${esc(tf('pushBanner'))}</b><small>${esc(tf(st==='ios'?'pushIos':'pushTexto'))}</small></span>
    ${st==='inactivo'?`<button type="button" class="boton chico" data-push-si>${esc(tf('pushActivar'))}</button>`:''}<button type="button" class="push-x" data-push-no aria-label="${esc(t('cerrar')||'X')}">${icon('cerrar')}</button>`;
  caja.hidden=false;
  caja.querySelector('[data-push-no]').onclick=()=>{localStorage.setItem('qh.push.cerrado','1');caja.remove();};
  const si=caja.querySelector('[data-push-si]');
  if(si)si.onclick=async()=>{
    si.disabled=true;
    try{const r=await activarPush();if(r==='activo'){aviso(tf('pushActivo'));caja.remove();return;}
      aviso(tf({bloqueado:'pushBloqueado',ios:'pushIos',no:'pushNo'}[r]||'pushTexto'));}
    catch{aviso(tf('errorGuardar'));}
    si.disabled=false;
  };
}
export async function paginaNotificaciones(main){
  main.innerHTML='<div class="esqueleto"><div class="hueso grande"></div></div>';
  if(!demo&&!(await asegurarSesion()))return portada(main);
  let r;
  try{r=await api('qh_notificaciones');}catch(e){main.innerHTML=vacioCom('campana',mensajeError(e));return;}
  const enlace=x=>x.tipo==='nuevo_miembro'?(x.quien?.comunidad?'#/comunidad/p/'+x.quien.id:'registro/panel/'):x.tipo==='nuevo_negocio'?'registro/panel/':x.tipo==='solicitud'?'#/comunidad/solicitudes':x.tipo==='aceptada'?(x.quien?.id?'#/comunidad/p/'+x.quien.id:'#/comunidad/mensajes'):
    x.objeto==='post'?'#/comunidad/perfil':x.objeto==='pub'?'#/comunidad/negocio/'+encodeURIComponent(x.ref):x.objeto==='negocio'?'#/n/'+encodeURIComponent(x.ref):x.quien?.id?'#/comunidad/p/'+x.quien.id:'#/comunidad';
  const texto=x=>{
    const [e,txt]=x.tipo==='resena'?String(x.texto||'').split('|'):[null,x.texto];
    const n=`<b>${esc(x.quien?.nombre||tc('alguien'))}</b>`;
    return tc('n_'+x.tipo,{n:'\u0001',t:'\u0002',e:esc(e||'')}).split('\u0001').join(n).split('\u0002').join(esc(x.tipo==='respuesta'||x.tipo==='seguidor_negocio'?txt||'':String(txt||'').slice(0,90)))
      +(x.tipo==='resena'&&txt?` <q>${esc(txt.slice(0,90))}</q>`:'');
  };
  const icono={solicitud:'gente',aceptada:'ok',megusta_post:'corazon',megusta_pub:'corazon',comentario_post:'comentario',comentario_pub:'comentario',seguidor:'usuario',seguidor_negocio:'t_negocio',resena:'estrella',respuesta:'chat',mencion_post:'usuario',mencion_comentario:'comentario',nuevo_miembro:'gente',nuevo_negocio:'t_negocio'};
  const fila=x=>`<li class="${x.nueva?'nueva':''}"><a href="${esc(enlace(x))}">
    <span class="notif-cara">${x.quien?caraDe(x.quien):`<span class="cc cc-neg">${icon('t_negocio')}</span>`}<i class="notif-ic n-${esc(x.tipo)}">${icon(icono[x.tipo]||'campana')}</i></span>
    <span class="notif-txt">${texto(x)} <time>${esc(hace(x.fecha))}</time></span>
    ${x.foto?`<img class="notif-foto" src="${esc(fotoUrl(x.foto))}" alt="" loading="lazy">`:x.tipo==='solicitud'?`<span class="boton chico">${esc(tc('verPerfil'))}</span>`:''}</a></li>`;
  const nuevas=r.lista.filter(x=>x.nueva),viejas=r.lista.filter(x=>!x.nueva);
  main.innerHTML=`<section class="lectura notificaciones"><h1>${esc(tc('notificaciones'))}</h1><div class="push-aviso" hidden></div>
    ${+r.mensajes?`<a class="aviso-ubic" href="#/comunidad/mensajes">${icon('chat')}<span>${esc(tc('mensajesSinLeer',{n:+r.mensajes}))}</span>${icon('arrow')}</a>`:''}
    ${!r.lista.length?vacioCom('campana',tc('sinNotif'),`<a class="boton" href="#/comunidad">${esc(tc('comunidad'))}</a>`):''}
    ${nuevas.length?`<h2>${esc(tc('nuevas'))}</h2><ul class="lista-notif">${nuevas.map(fila).join('')}</ul>`:''}
    ${viejas.length?`<h2>${esc(tc('anteriores'))}</h2><ul class="lista-notif">${viejas.map(fila).join('')}</ul>`:''}</section>`;
  pushAviso(main.querySelector('.push-aviso'));
  if(nuevas.length){api('qh_notificaciones_vistas').catch(()=>{});insignia.campana=0;insignia.antes=0;pintarInsignia();}
}

// ---------- Me gusta, comentarios y reportes (compartido) ----------
const marcar=(txt,html)=>esc(txt).split('\u0001').join(html);
const lineaGustas=o=>`<p class="likes" ${+o.megusta?'':'hidden'}>${marcar(tc('meGustaN',{n:'\u0001'}),`<b class="likes-n">${+o.megusta||0}</b>`)}</p>`;
const lineaComent=o=>`<button type="button" class="ver-coment" ${+o.comentarios?'':'hidden'}>${marcar(tc('verComentarios',{n:'\u0001'}),`<span class="coment-n">${+o.comentarios||0}</span>`)}</button>`;
function barraSocial(objeto,o,enlace=''){
  return `<div class="social" data-objeto="${objeto}" data-id="${esc(o.id)}" ${enlace?`data-enlace="${esc(enlace)}"`:''}>
    <button type="button" class="s-gusta ${o.mio?'activo':''}" aria-pressed="${!!o.mio}" aria-label="${esc(tc('megusta'))}">${icon('corazon')}</button>
    <button type="button" class="s-coment" aria-label="${esc(tc('comentarios'))}">${icon('comentario')}</button>
    ${enlace?`<button type="button" class="s-compartir" aria-label="${esc(tc('compartir'))}">${icon('enviar')}</button>`:''}
    <button type="button" class="s-guardar ${o.guardado?'activo':''}" aria-pressed="${!!o.guardado}" aria-label="${esc(tf(o.guardado?'quitarGuardadoPub':'guardarPub'))}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg></button></div>`;
}
function activarSocial(raiz){
  vigilarVideos(raiz);
  // Doble toque en la foto = me gusta, con corazón animado (como Instagram).
  raiz.querySelectorAll('.pub').forEach(pub=>{
    const foto=pub.querySelector('.pub-foto'),boton=pub.querySelector('.s-gusta');if(!foto||!boton||foto.dataset.dt)return;
    foto.dataset.dt='1';let ultimo=0;
    const corazon=()=>{
      const marco=foto.parentElement.classList.contains('foto-marco')?foto.parentElement:(()=>{const m=document.createElement('div');m.className='foto-marco';foto.before(m);m.append(foto);return m;})();
      marco.querySelector('.corazon-grande')?.remove();
      marco.insertAdjacentHTML('beforeend',`<span class="corazon-grande" aria-hidden="true">${icon('corazon')}</span>`);
      setTimeout(()=>marco.querySelector('.corazon-grande')?.remove(),900);
      vibrar(12);
      if(boton.getAttribute('aria-pressed')!=='true')boton.click();
    };
    foto.addEventListener('dblclick',e=>{e.preventDefault();corazon();});
    foto.addEventListener('touchend',e=>{const ahora=Date.now();if(ahora-ultimo<300){e.preventDefault();corazon();ultimo=0;}else ultimo=ahora;},{passive:false});
  });
  raiz.querySelectorAll('.social').forEach(s=>{
    const {objeto,id}=s.dataset;
    s.querySelector('.s-gusta').onclick=async e=>{
      const b=e.currentTarget;
      if(!(await pedirSesion()))return;
      const caja=s.closest('.pub')||s.parentElement,n=caja.querySelector('.likes-n'),linea=caja.querySelector('.likes');
      const si=b.getAttribute('aria-pressed')!=='true';if(si)vibrar(8);
      const poner=v=>{if(n)n.textContent=v;if(linea)linea.hidden=!+v;};
      b.classList.toggle('activo',si);b.setAttribute('aria-pressed',si);poner(Math.max(0,+(n?.textContent||0)+(si?1:-1)));
      try{const r=await api('qh_megusta',{p_objeto:objeto,p_id:id,p_si:si});poner(r.megusta);}catch{b.classList.toggle('activo',!si);b.setAttribute('aria-pressed',!si);}
    };
    const caja=s.closest('.pub')||s.parentElement,abrir=()=>abrirComentarios(objeto,id,caja.querySelector('.coment-n'));
    s.querySelector('.s-coment').onclick=abrir;caja.querySelector('.ver-coment')?.addEventListener('click',abrir);
    caja.querySelector('.pie-texto.largo')?.addEventListener('click',e=>e.currentTarget.classList.add('abierto'));
    caja.querySelector('[data-menu]')?.addEventListener('click',()=>menuPub(caja));
    s.querySelector('.s-guardar')?.addEventListener('click',async e=>{
      const b=e.currentTarget;if(!(await pedirSesion()))return;
      const si=b.getAttribute('aria-pressed')!=='true';b.classList.toggle('activo',si);b.setAttribute('aria-pressed',si);b.setAttribute('aria-label',tf(si?'quitarGuardadoPub':'guardarPub'));if(si)vibrar(8);
      try{await api('qh_guardar_pub',{p_objeto:objeto,p_id:id,p_si:si});aviso(tf(si?'guardadoPub':'quitadoPub'));}catch{b.classList.toggle('activo',!si);b.setAttribute('aria-pressed',!si);}
    });
    s.querySelector('.s-compartir')?.addEventListener('click',()=>compartirEnlace(s.dataset.enlace,s.closest('.pub')?.querySelector('h3,.pub-cuerpo p')?.textContent||'QuestHub'));
  });
}
export async function pedirSesion(){
  if(demo||usuario())return true;
  sessionStorage.setItem('qh.volver',location.hash);location.hash='#/cuenta';return false;
}
async function abrirComentarios(objeto,id,contador){
  const d=dialogo(tc('comentarios'),`<div class="comentarios"><div class="hueso linea"></div></div>
    ${demo||usuario()?`<form class="form-comentar"><input name="texto" maxlength="500" required placeholder="${esc(tc('comentar'))}" autocomplete="off"><button class="primario redondo" aria-label="${esc(tc('enviar'))}">${icon('enviar')}</button></form>`:
    `<a class="boton" href="#/cuenta">${t('entrar')}</a>`}`,'hoja');
  const lista=d.querySelector('.comentarios');
  const fila=c=>`<li data-c="${esc(c.id)}">${c.negocio?`<span class="cc cc-neg">${icon('t_negocio')}</span>`:caraDe(c.autor)}<div><b>${esc(c.autor?.nombre||'')}</b>${c.negocio?`<em class="etq-neg">${esc(tc('negocio'))}</em>`:arroba(c.autor)}
    <p>${enlazar(c.texto)}</p><small>${esc(hace(c.creado))}${c.autor?.usuario&&!c.mio?` · <button type="button" class="texto" data-resp="${esc(c.autor.usuario)}">${esc(tc('responder'))}</button>`:''}${c.mio?` · <button type="button" class="texto" data-borrar>${esc(tc('borrar'))}</button>`:''}</small></div></li>`;
  const pintar=l=>{lista.innerHTML=l.length?`<ul>${l.map(fila).join('')}</ul>`:`<p class="vacio-mini">${esc(tc('sinComentarios'))}</p>`;
    lista.querySelectorAll('[data-resp]').forEach(b=>b.onclick=()=>{const i=d.querySelector('.form-comentar input');if(i){i.value='@'+b.dataset.resp+' ';i.focus();}});
    lista.querySelectorAll('[data-borrar]').forEach(b=>b.onclick=async()=>{const li=b.closest('li');await api('qh_comentario_borrar',{p_id:li.dataset.c}).catch(()=>{});li.remove();if(contador){contador.textContent=Math.max(0,+contador.textContent-1);contador.closest('.ver-coment').hidden=!+contador.textContent;}});};
  try{pintar(await api('qh_comentarios_ver',{p_objeto:objeto,p_id:id}));}catch(e){lista.innerHTML=`<p class="error">${esc(mensajeError(e))}</p>`;}
  const f=d.querySelector('form');
  if(f)f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('button');b.disabled=true;
    try{const c=await api('qh_comentar',{p_objeto:objeto,p_id:id,p_texto:f.elements.texto.value});
      lista.querySelector('.vacio-mini')?.remove();if(!lista.querySelector('ul'))lista.innerHTML='<ul></ul>';
      lista.querySelector('ul').insertAdjacentHTML('beforeend',fila(c));f.reset();if(contador){contador.textContent=+contador.textContent+1;contador.closest('.ver-coment').hidden=false;}pintar(await api('qh_comentarios_ver',{p_objeto:objeto,p_id:id}));}
    catch(er){avisar(d,er);}finally{b.disabled=false;}
  };
}
function reportar(personaId,objetoId=null){
  const motivos=['spam','acoso','falso','inapropiado','estafa','otro'];
  const d=dialogo(tc('reportar'),`<form class="form-solicitud reportar"><fieldset><legend>${esc(tc('motivo'))}</legend>${motivos.map((m,i)=>`<label class="consentir"><input type="radio" name="m" value="${m}" ${i?'':'checked'}><span>${esc(tc('m_'+m))}</span></label>`).join('')}</fieldset>
    <textarea name="detalle" maxlength="500" rows="2" placeholder="${esc(tc('escribe'))}"></textarea><button class="primario">${esc(tc('reportar'))}</button></form>`,'hoja');
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target;
    try{await api('qh_reportar',{p_id:personaId,p_motivo:f.elements.m.value,p_detalle:f.elements.detalle.value||null,p_historia:objetoId});f.outerHTML=`<p class="aviso-ok">${icon('ok')}<span>${esc(tc('reportado'))}</span></p>`;}
    catch(er){avisar(f,er);}};
}
function bloquear(personaId){
  const d=dialogo(tc('bloquear'),`<p>${esc(tc('regla4'))}</p><div class="acciones-perfil"><button type="button" class="peligro-lleno" data-si>${esc(tc('bloquear'))}</button><button type="button" data-no>${t('cerrar')}</button></div>`,'hoja');
  d.querySelector('[data-no]').onclick=()=>d.close();
  d.querySelector('[data-si]').onclick=async()=>{await api('qh_bloquear',{p_id:personaId}).catch(()=>{});d.close();location.hash='#/comunidad';};
}

// ---------- Historias (visor a pantalla completa) ----------
function verHistorias(grupos,inicio=0,{propias=false,objeto='post'}={}){
  let g=inicio,i=0,reloj=null,restante=6000,inicioT=0,ignorarClic=false;
  const d=dialogo(tc('historias'),`<div class="hv"><div class="hv-barras"></div><div class="hv-cab"></div><img class="hv-foto" alt=""><video class="hv-video" playsinline hidden></video><p class="hv-texto"></p>
    <button type="button" class="hv-ant" aria-label="${t('anterior')}"></button><button type="button" class="hv-sig" aria-label="${t('siguiente')}"></button><div class="hv-pie"></div></div>`,'pantalla historia-dialogo');
  const $=s=>d.querySelector(s);
  function mostrar(){
    clearTimeout(reloj);
    const grupo=grupos[g];if(!grupo)return d.close();
    const it=grupo.items[i];if(!it){g++;i=0;return mostrar();}
    $('.hv-barras').innerHTML=grupo.items.map((_,n)=>`<i class="${n<i?'vista':n===i?'actual':''}"></i>`).join('');
    const a=grupo.autor;
    $('.hv-cab').innerHTML=`${a.negocio?`<span class="cc cc-neg">${icon('t_negocio')}</span>`:caraDe(a)}<span><b>${esc(a.nombre)}</b><small>${esc(hace(it.creado))}</small></span>`;
    if(a.id&&!a.negocio){$('.hv-cab').onclick=()=>{d.close();location.hash='#/comunidad/p/'+encodeURIComponent(a.id);};$('.hv-cab').classList.add('enlazable');}
    const vid=$('.hv-video'),esV=esVideo(it.path);
    $('.hv-foto').hidden=esV;vid.hidden=!esV;vid.pause();
    if(esV){vid.src=fotoUrl(it.path);vid.muted=false;vid.currentTime=0;}else{$('.hv-foto').src=fotoUrl(it.path);vid.removeAttribute('src');}
    $('.hv-texto').textContent=it.texto||'';$('.hv-texto').hidden=!it.texto;
    const puedeResponder=!a.yo&&!a.negocio&&a.conexion?.estado==='aceptada';
    $('.hv-pie').innerHTML=(propias||a.yo)&&!a.negocio?`${it.vistas!=null?`<span class="hv-vistas">${icon('ojo')}${esc(tc('vistasN',{n:+it.vistas||0}))}</span>`:''}<button type="button" class="boton" data-borrar>${icon('quitar')}${esc(tc('borrar'))}</button>`:a.negocio?'':
      `${puedeResponder?`<form class="hv-responder"><input name="r" maxlength="500" autocomplete="off" placeholder="${esc(tc('responderA',{n:a.nombre}))}"><button class="redondo" aria-label="${esc(tc('enviar'))}">${icon('enviar')}</button></form>`:''}<button type="button" class="texto hv-rep" data-rep aria-label="${esc(tc('reportar'))}">${icon('bandera')}</button>`;
    const fr=$('.hv-responder');
    if(fr){
      fr.elements.r.onfocus=()=>clearTimeout(reloj);
      fr.elements.r.onblur=()=>{if(!fr.elements.r.value)reloj=setTimeout(()=>{i++;mostrar();},4000);};
      fr.onsubmit=async e=>{e.preventDefault();const txt=fr.elements.r.value.trim();if(!txt)return;
        try{await api('qh_mensaje_enviar',{p_conexion:a.conexion.id,p_texto:tc('respondioHistoria')+(it.texto?' «'+it.texto.slice(0,60)+'»':'')+': '+txt});fr.reset();aviso(tc('enviado'));vibrar(10);}
        catch(er){aviso(mensajeError(er));}};
    }
    $('.hv-pie [data-borrar]')?.addEventListener('click',async()=>{await api('qh_historia_borrar',{p_id:it.id}).catch(()=>{});grupo.items.splice(i,1);mostrar();});
    $('.hv-pie [data-rep]')?.addEventListener('click',()=>{clearTimeout(reloj);reportar(a.id,it.id);});
    if(!a.yo)api(objeto==='pub'?'qh_publicacion_vista':'qh_historia_vista',{p_id:it.id}).catch(()=>{});
    restante=6000;$('.hv').style.setProperty('--dur','6s');
    if(esV){
      const listo=()=>{restante=Math.min(60,vid.duration||6)*1000;$('.hv').style.setProperty('--dur',restante/1000+'s');
        $('.hv-barras i.actual')?.replaceWith(Object.assign(document.createElement('i'),{className:'actual'}));arrancar();};
      let hecho=false;const una=()=>{if(!hecho){hecho=true;listo();}};
      vid.onloadedmetadata=una;setTimeout(una,4000);vid.play().catch(()=>{vid.muted=true;vid.play().catch(()=>{});});
    }else arrancar();
  }
  function arrancar(){clearTimeout(reloj);inicioT=Date.now();$('.hv').classList.remove('pausado');if(!$('.hv-video').hidden)$('.hv-video').play().catch(()=>{});reloj=setTimeout(()=>{i++;mostrar();},restante);}
  function pausar(){clearTimeout(reloj);$('.hv-video').pause();restante=Math.max(400,restante-(Date.now()-inicioT));$('.hv').classList.add('pausado');}
  $('.hv-sig').onclick=()=>{if(ignorarClic)return;i++;mostrar();};
  $('.hv-ant').onclick=()=>{if(ignorarClic)return;if(i>0)i--;else if(g>0){g--;i=0;}mostrar();};
  // Mantener presionado = pausa; deslizar de lado = otra persona; deslizar hacia abajo = cerrar.
  let t0=0,x0=0,y0=0,espera=null;
  const zona=$('.hv');
  zona.addEventListener('pointerdown',e=>{if(e.target.closest('.hv-pie,.dialog-head'))return;t0=Date.now();x0=e.clientX;y0=e.clientY;ignorarClic=false;espera=setTimeout(pausar,200);});
  zona.addEventListener('pointerup',e=>{
    if(!t0)return;clearTimeout(espera);
    const dx=e.clientX-x0,dy=e.clientY-y0,largo=Date.now()-t0;t0=0;
    if(dy>100&&Math.abs(dy)>Math.abs(dx)){ignorarClic=true;d.close();return;}
    if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)){ignorarClic=true;const sig=(dx<0)!==(document.dir==='rtl');
      if(sig){g++;i=0;}else if(g>0){g--;i=0;}mostrar();return;}
    if(largo>250){ignorarClic=true;arrancar();}
    setTimeout(()=>{ignorarClic=false;},50);
  });
  zona.addEventListener('pointercancel',()=>{clearTimeout(espera);if(t0){t0=0;arrancar();}});
  d.addEventListener('close',()=>{clearTimeout(reloj);$('.hv-video').pause();});
  d.onkeydown=e=>{if(e.key==='ArrowRight')$('.hv-sig').click();if(e.key==='ArrowLeft')$('.hv-ant').click();};
  mostrar();
}

// ---------- Crear historia o publicación ----------
// ---------- Cámara: toca para foto, mantén para video (máx. 15 s) ----------
function abrirCamara(){
  if(!navigator.mediaDevices?.getUserMedia)return Promise.resolve('ERROR');
  return new Promise(resolve=>{
    let stream=null,pista=null,cap={},frente='environment',rec=null,partes=[],espera=null,limite=null,resultado=null,flash=false,zoom=1;
    const d=dialogo(tc('camara'),`<div class="cam"><video class="cam-vivo" playsinline muted autoplay></video><div class="cam-previa" hidden></div>
      <div class="cam-arriba"><button type="button" class="redondo cam-flash" hidden aria-pressed="false" aria-label="${esc(tc('flash'))}">${icon('rayo')}</button></div>
      <div class="cam-zoom" hidden></div>
      <p class="cam-ayuda">${esc(tc('tocaMantén'))}</p>
      <div class="cam-controles"><span></span><button type="button" class="cam-disparo" aria-label="${esc(tc('camara'))}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/></svg></button>
        <button type="button" class="redondo cam-girar" aria-label="${esc(tc('girar'))}">${icon('nuevo')}</button></div>
      <div class="cam-decision" hidden><button type="button" class="boton" data-repetir>${icon('nuevo')}${esc(tc('repetir'))}</button><button type="button" class="primario" data-usar>${icon('ok')}${esc(tc('usar'))}</button></div></div>`,'pantalla camara-dialogo');
    const $=x=>d.querySelector(x),vivo=$('.cam-vivo'),cam=$('.cam');
    const parar=()=>stream?.getTracks().forEach(t=>t.stop());
    // Se pide Full HD en el formato nativo del sensor (horizontal); el celular lo gira solo.
    // Pedir 1080x1920 "vertical" hacía que muchos celulares entregaran 640x480 estirado (zoom y pixelado).
    async function iniciar(){
      parar();
      const video={facingMode:{ideal:frente},width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}};
      try{stream=await navigator.mediaDevices.getUserMedia({video,audio:true});}
      catch{try{stream=await navigator.mediaDevices.getUserMedia({video,audio:false});}
        catch{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:frente},audio:false});}catch{resultado='ERROR';d.close();return;}}}
      vivo.srcObject=stream;cam.classList.toggle('espejo',frente==='user');
      // Si la imagen llega horizontal se muestra completa (sin recorte = sin efecto de zoom).
      vivo.onloadedmetadata=()=>cam.classList.toggle('horizontal',vivo.videoWidth>vivo.videoHeight&&innerHeight>innerWidth);
      pista=stream.getVideoTracks()[0];cap=pista?.getCapabilities?.()||{};flash=false;zoom=1;
      // Flash (linterna) y zoom solo si la cámara los tiene.
      const bf=$('.cam-flash');bf.hidden=!cap.torch&&!(window.ImageCapture&&frente==='environment');bf.setAttribute('aria-pressed','false');
      const z=$('.cam-zoom');
      if(cap.zoom&&cap.zoom.max>1){
        zoom=Math.max(cap.zoom.min,Math.min(1,cap.zoom.max));
        const pasos=[...new Set([cap.zoom.min<1?cap.zoom.min:null,1,Math.min(2,cap.zoom.max),cap.zoom.max>=5?5:null].filter(x=>x!=null&&x>=cap.zoom.min&&x<=cap.zoom.max))];
        z.innerHTML=pasos.map(v=>`<button type="button" data-z="${v}" aria-pressed="${v===zoom}">${String(+v.toFixed(1)).replace(/^0\./,'.')}×</button>`).join('');z.hidden=false;
        z.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>ponerZoom(+b.dataset.z));
      }else{z.hidden=true;z.innerHTML='';}
    }
    function ponerZoom(v){
      if(!cap.zoom)return;zoom=Math.max(cap.zoom.min,Math.min(cap.zoom.max,v));
      pista.applyConstraints({advanced:[{zoom}]}).catch(()=>{});
      $('.cam-zoom').querySelectorAll('[data-z]').forEach(b=>b.setAttribute('aria-pressed',Math.abs(+b.dataset.z-zoom)<.05));
    }
    $('.cam-flash').onclick=e=>{
      flash=!flash;e.currentTarget.setAttribute('aria-pressed',flash);
      if(cap.torch)pista.applyConstraints({advanced:[{torch:flash}]}).catch(()=>{});
    };
    // Pellizcar para hacer zoom.
    let dist0=0,zoom0=1;
    cam.addEventListener('touchstart',e=>{if(e.touches.length===2&&cap.zoom){dist0=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);zoom0=zoom;}},{passive:true});
    cam.addEventListener('touchmove',e=>{if(e.touches.length===2&&dist0){const dd=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);ponerZoom(zoom0*dd/dist0);}},{passive:true});
    cam.addEventListener('touchend',()=>{dist0=0;},{passive:true});
    function previa(blob,tipo){
      resultado={blob,tipo};const u=URL.createObjectURL(blob);
      $('.cam-previa').innerHTML=tipo==='video'?`<video src="${u}" autoplay loop playsinline></video>`:`<img src="${u}" alt="">`;
      $('.cam-previa').hidden=false;['.cam-controles','.cam-ayuda','.cam-zoom','.cam-arriba'].forEach(x=>$(x).classList.add('oculto'));$('.cam-decision').hidden=false;vivo.pause();
    }
    function cuadro(){
      const w=vivo.videoWidth,h=vivo.videoHeight;if(!w)return;
      const cv=Object.assign(document.createElement('canvas'),{width:w,height:h}),cx=cv.getContext('2d');
      if(frente==='user'){cx.translate(w,0);cx.scale(-1,1);}
      cx.drawImage(vivo,0,0,w,h);cv.toBlob(b=>b&&previa(b,'imagen'),'image/jpeg',.95);
    }
    // Foto: la captura real del celular a resolución completa (ImageCapture); si no existe, el cuadro del video.
    async function foto(){
      vibrar(15);cam.classList.add('destello');setTimeout(()=>cam.classList.remove('destello'),250);
      if(window.ImageCapture&&pista&&frente==='environment'){
        try{const ic=new ImageCapture(pista);let ajustes={};
          try{const pc=await ic.getPhotoCapabilities();if(flash&&pc.fillLightMode?.includes('flash'))ajustes.fillLightMode='flash';
            if(pc.imageWidth?.max)ajustes.imageWidth=Math.min(pc.imageWidth.max,4032);}catch{}
          const b=await ic.takePhoto(ajustes);if(b?.size){previa(b,'imagen');return;}}catch{}
      }
      cuadro();
    }
    function grabar(){
      if(!window.MediaRecorder)return foto();
      const tipo=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported?.(x))||'';
      try{rec=new MediaRecorder(stream,{...(tipo?{mimeType:tipo}:{}),videoBitsPerSecond:6000000});}catch{return foto();}
      partes=[];rec.ondataavailable=e=>e.data.size&&partes.push(e.data);
      rec.onstop=()=>{cam.classList.remove('grabando');clearTimeout(limite);const b=new Blob(partes,{type:(rec.mimeType||tipo||'video/webm').split(';')[0]});rec=null;if(b.size)previa(b,'video');};
      rec.start(250);cam.classList.add('grabando');vibrar(20);limite=setTimeout(()=>rec?.state==='recording'&&rec.stop(),15000);
    }
    const disparo=$('.cam-disparo');
    disparo.addEventListener('pointerdown',e=>{e.preventDefault();espera=setTimeout(()=>{espera=null;grabar();},350);});
    const soltar=()=>{if(espera){clearTimeout(espera);espera=null;foto();}else if(rec?.state==='recording')rec.stop();};
    disparo.addEventListener('pointerup',soltar);disparo.addEventListener('pointerleave',()=>{if(rec?.state==='recording')rec.stop();});
    disparo.addEventListener('contextmenu',e=>e.preventDefault());
    $('.cam-girar').onclick=()=>{frente=frente==='user'?'environment':'user';iniciar();};
    $('[data-repetir]').onclick=()=>{resultado=null;$('.cam-previa').hidden=true;$('.cam-previa').innerHTML='';['.cam-controles','.cam-ayuda','.cam-zoom','.cam-arriba'].forEach(x=>$(x).classList.remove('oculto'));$('.cam-decision').hidden=true;vivo.play();};
    $('[data-usar]').onclick=()=>d.close();
    d.addEventListener('close',()=>{clearTimeout(limite);if(rec?.state==='recording'){rec.onstop=null;rec.stop();}parar();resolve(resultado==='ERROR'?'ERROR':resultado?.blob?resultado:null);});
    iniciar();
  });
}
// Botones "Cámara" y "Galería". alElegir recibe {blob, tipo:'imagen'|'video', url}.
function selectorMedio(raiz,alElegir,{conVideo=true}={}){
  const acepta=conVideo?'image/*,video/*':'image/*';
  raiz.innerHTML=`<div class="selector-medio"><button type="button" class="medio-btn" data-cam>${icon('camara')}<span>${esc(tc('camara'))}</span></button>
    <label class="medio-btn">${icon('galeria')}<span>${esc(tc('galeria'))}</span><input type="file" accept="${acepta}" hidden data-gal></label>
    <input type="file" accept="${acepta}" capture="environment" hidden data-cap></div>`;
  const elegir=async archivo=>{
    if(!archivo)return;
    const tipo=archivo.type.startsWith('video/')?'video':'imagen';
    if(tipo==='video'){
      if(archivo.size>20*1024*1024)return aviso(tc('videoLargo'));
      const dur=await new Promise(r=>{const v=document.createElement('video');v.preload='metadata';v.onloadedmetadata=()=>r(v.duration);v.onerror=()=>r(0);v.src=URL.createObjectURL(archivo);});
      if(dur>61)return aviso(tc('videoLargo'));
    }
    alElegir({blob:archivo,tipo,url:URL.createObjectURL(archivo)});
  };
  raiz.querySelector('[data-gal]').onchange=e=>elegir(e.target.files[0]);
  raiz.querySelector('[data-cap]').onchange=e=>elegir(e.target.files[0]);
  raiz.querySelector('[data-cam]').onclick=async()=>{
    const r=await abrirCamara();
    if(r==='ERROR'){aviso(tc('sinCamara'));raiz.querySelector('[data-cap]').click();return;}
    if(r)alElegir({...r,url:URL.createObjectURL(r.blob)});
  };
}
// Filtros de foto (se ven en vivo con CSS y se aplican al subir con el filtro del canvas).
const FILTROS={original:'none',vivido:'saturate(1.45) contrast(1.08)',calido:'sepia(.28) saturate(1.3) hue-rotate(-8deg) brightness(1.04)',
  frio:'saturate(1.1) hue-rotate(12deg) brightness(1.03) contrast(1.05)',bn:'grayscale(1) contrast(1.15)',retro:'sepia(.45) contrast(.92) brightness(1.06) saturate(.85)'};
// Fondos de las historias de texto (degradados de la marca y de viaje).
const FONDOS=[['#0b2a4a','#1a6fe8'],['#10283e','#efd197'],['#1b1b1f','#3a3a40'],['#ff7a59','#c2185b'],['#0f766e','#a3e635'],['#4c1d95','#f472b6']];
const canvasFiltro='filter' in (CanvasRenderingContext2D?.prototype||{});
async function fotoConFiltro(archivo,filtro){
  if(filtro==='original'||!canvasFiltro)return archivo;
  const img=await createImageBitmap(archivo);const k=Math.min(1,1440/Math.max(img.width,img.height));
  const cv=Object.assign(document.createElement('canvas'),{width:Math.round(img.width*k),height:Math.round(img.height*k)});
  const cx=cv.getContext('2d');cx.filter=FILTROS[filtro];cx.drawImage(img,0,0,cv.width,cv.height);
  return await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));
}
// Historia de solo texto: imagen 1080x1920 con el degradado y el texto centrado.
async function historiaTexto(texto,fondo){
  await document.fonts?.ready;
  const cv=Object.assign(document.createElement('canvas'),{width:1080,height:1920}),cx=cv.getContext('2d');
  const g=cx.createLinearGradient(0,0,1080,1920);g.addColorStop(0,fondo[0]);g.addColorStop(1,fondo[1]);cx.fillStyle=g;cx.fillRect(0,0,1080,1920);
  const largo=texto.length,tam=largo<40?96:largo<90?78:largo<160?62:50;
  cx.font=`600 ${tam}px General, "Segoe UI", system-ui, sans-serif`;cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';
  cx.shadowColor='rgba(0,0,0,.25)';cx.shadowBlur=18;
  const lineas=[];for(const parrafo of texto.split('\n')){let l='';for(const w of parrafo.split(/\s+/)){const t=l?l+' '+w:w;if(cx.measureText(t).width>880&&l){lineas.push(l);l=w;}else l=t;}lineas.push(l);}
  const alto=tam*1.25,y0=960-(lineas.length-1)*alto/2;lineas.slice(0,14).forEach((l,i)=>cx.fillText(l,540,y0+i*alto));
  cx.shadowBlur=0;cx.font='600 34px General, system-ui, sans-serif';cx.fillStyle='rgba(255,255,255,.7)';cx.fillText('QuestHub',540,1820);
  return await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));
}
function crear(alListo,tipoInicial='historia',{accion=''}={}){
  const d=dialogo(tc('publicar'),`<form class="form-solicitud crear-pub">
    <div class="tipo-pub" role="radiogroup">${[['historia','nuevaHistoria','reloj'],['post','nuevoPost','camara']].map(([k,l,ic])=>`<label><input type="radio" name="tipo" value="${k}" ${k===tipoInicial?'checked':''}><span>${icon(ic)}${esc(tc(l))}</span></label>`).join('')}</div>
    <div class="modo-crear" role="tablist" data-solo="historia">${['foto','texto'].map((m,n)=>`<button type="button" role="tab" data-modo="${m}" aria-selected="${!n}">${esc(tc(n?'modoTexto':'modoFoto'))}</button>`).join('')}</div>
    <div data-modo-panel="foto">
      <div class="sitio-medio"></div>
      <div class="previa-marco" hidden><img class="vista-previa" alt=""><video class="vista-video" playsinline loop muted autoplay hidden></video></div>
      <div class="filtros-foto" hidden>${Object.keys(FILTROS).map((k,n)=>`<button type="button" data-filtro="${k}" aria-pressed="${!n}"><span style="filter:${FILTROS[k]}"></span>${esc(tc('f_'+k))}</button>`).join('')}</div>
      <textarea name="texto" maxlength="500" rows="2" placeholder="${esc(tc('escribe'))}"></textarea>
    </div>
    <div data-modo-panel="texto" hidden>
      <div class="lienzo-texto" style="--a:${FONDOS[0][0]};--b:${FONDOS[0][1]}"><textarea name="historia" maxlength="220" rows="4" placeholder="${esc(tc('escribeHistoria'))}"></textarea></div>
      <div class="fondos">${FONDOS.map((f,n)=>`<button type="button" data-fondo="${n}" aria-pressed="${!n}" style="--a:${f[0]};--b:${f[1]}" aria-label="${n+1}"></button>`).join('')}</div>
    </div>
    <p class="error" hidden></p><button class="primario">${esc(tc('publicar'))}</button></form>`,'hoja dialogo-crear');
  const f=d.querySelector('form'),prev=f.querySelector('.vista-previa');
  let modo='foto',filtro='original',fondo=0,elegido=null;
  const BORRADOR='qh.borrador';
  try{const b=JSON.parse(localStorage.getItem(BORRADOR)||'{}');if(b.texto)f.elements.texto.value=b.texto;if(b.historia)f.elements.historia.value=b.historia;}catch{}
  f.addEventListener('input',e=>{if(!['texto','historia'].includes(e.target.name))return;const v={texto:f.elements.texto.value,historia:f.elements.historia.value};
    if(v.texto.trim()||v.historia.trim())localStorage.setItem(BORRADOR,JSON.stringify(v));else localStorage.removeItem(BORRADOR);});
  const tipo=()=>f.elements.tipo.value;
  const ajustar=()=>{const h=tipo()==='historia';f.querySelector('[data-solo]').hidden=!h;if(!h&&modo==='texto')cambiarModo('foto');};
  const cambiarModo=m=>{modo=m;f.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-selected',b.dataset.modo===m));f.querySelectorAll('[data-modo-panel]').forEach(x=>x.hidden=x.dataset.modoPanel!==m);
    if(m==='texto')f.elements.historia.focus();};
  f.querySelectorAll('[name=tipo]').forEach(x=>x.onchange=ajustar);ajustar();
  f.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>cambiarModo(b.dataset.modo));
  selectorMedio(f.querySelector('.sitio-medio'),m=>{
    elegido=m;const v=f.querySelector('.vista-video'),es=m.tipo==='video';
    f.querySelector('.previa-marco').hidden=false;prev.hidden=es;v.hidden=!es;
    if(es){v.src=m.url;v.play().catch(()=>{});}else{prev.src=m.url;v.removeAttribute('src');}
    f.querySelector('.filtros-foto').hidden=es;if(!es)f.querySelectorAll('.filtros-foto span').forEach(x=>x.style.backgroundImage=`url("${m.url}")`);
  });
  if(accion==='texto')cambiarModo('texto');
  else if(accion==='camara')f.querySelector('[data-cam]')?.click();
  else if(accion==='galeria')f.querySelector('[data-gal]')?.click();
  f.querySelectorAll('[data-filtro]').forEach(b=>b.onclick=()=>{filtro=b.dataset.filtro;prev.style.filter=FILTROS[filtro];f.querySelectorAll('[data-filtro]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
  f.querySelectorAll('[data-fondo]').forEach(b=>b.onclick=()=>{fondo=+b.dataset.fondo;const l=f.querySelector('.lienzo-texto');l.style.setProperty('--a',FONDOS[fondo][0]);l.style.setProperty('--b',FONDOS[fondo][1]);
    f.querySelectorAll('[data-fondo]').forEach(x=>x.setAttribute('aria-pressed',x===b));});
  f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('.primario');
    try{
      let archivo,texto=null;
      if(modo==='texto'){const t=f.elements.historia.value.trim();if(!t)throw new Error('VACIO');archivo=await historiaTexto(t,FONDOS[fondo]);}
      else{if(!elegido)throw new Error('FOTO');archivo=elegido.tipo==='video'?elegido.blob:await fotoConFiltro(elegido.blob,filtro);texto=f.elements.texto.value||null;}
      b.disabled=true;b.textContent=tc('subiendo');
      const ruta=await subir(archivo);
      await api(tipo()==='post'?'qh_post_crear':'qh_historia_crear',{p_path:ruta,p_texto:texto});
      localStorage.removeItem('qh.borrador');vibrar(12);d.close();aviso(tc('enviado'));alListo?.();
    }catch(er){avisar(f,er);b.disabled=false;b.textContent=tc('publicar');}
  };
}

// ---------- Tarjetas ----------
function botonConexion(p){
  const c=p.conexion;
  if(p.yo)return '';
  if(c?.estado==='aceptada')return `<a class="boton" href="#/comunidad/chat/${esc(c.id)}">${icon('chat')}${esc(tc('mensaje'))}</a>`;
  if(c?.estado==='pendiente'&&!c.mia)return `<button type="button" class="primario" data-aceptar="${esc(c.id)}">${icon('ok')}${esc(tc('aceptar'))}</button>`;
  if(c?.estado==='pendiente')return `<button type="button" class="boton" disabled>${icon('reloj')}${esc(tc('pendiente'))}</button>`;
  if(p.acepta===false)return `<button type="button" class="boton" disabled>${icon('bloquear')}${esc(tf('noAcepta'))}</button>`;
  return `<button type="button" class="primario" data-conectar="${esc(p.id)}">${icon('mas2')}${esc(tc('conectar'))}</button>`;
}
function ubicacionDe(p){
  return [p.cerca?tc('aMenosDe',{n:p.cerca}):p.zona,bandera(p.pais)].filter(Boolean).map(esc).join(' · ');
}
function tarjetaPersona(p){
  return `<article class="persona">
    <a class="persona-cab" href="#/comunidad/p/${esc(p.id)}">${caraDe(p,p.historias?'con-historia':'')}<span><b>${esc(p.nombre)}</b>${arroba(p)}<small>${ubicacionDe(p)}</small></span></a>
    ${p.bio?`<p class="persona-bio">${esc(p.bio)}</p>`:''}
    ${p.comunes?`<p class="comunes">${icon('gente')}${esc(tc('comunes',{n:p.comunes}))}</p>`:''}
    ${p.idiomas?.length?`<ul class="chips-mini">${p.idiomas.map(c=>`<li>${esc(nombreIdioma(c))}</li>`).join('')}</ul>`:''}
    <div class="persona-acciones">${botonConexion(p)}<a class="boton" href="#/comunidad/p/${esc(p.id)}">${esc(tc('verPerfil'))}</a></div></article>`;
}
function activarConexiones(raiz,alCambiar){
  raiz.querySelectorAll('[data-conectar]').forEach(b=>b.onclick=()=>{
    const d=dialogo(tc('conectar'),`<form class="form-solicitud"><p class="aviso-seg">${icon('seguridad')}<span>${esc(tc('avisoChat'))}</span></p>
      <label>${esc(tc('mensajeOpcional'))}<textarea name="m" maxlength="200" rows="3"></textarea></label><button class="primario">${esc(tc('enviarSolicitud'))}</button></form>`,'hoja');
    d.querySelector('form').onsubmit=async e=>{e.preventDefault();
      try{await api('qh_conexion_pedir',{p_para:b.dataset.conectar,p_mensaje:e.target.elements.m.value||null});d.close();alCambiar();}catch(er){avisar(e.target,er);}};
  });
  raiz.querySelectorAll('[data-aceptar],[data-rechazar]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    await api('qh_conexion_responder',{p_id:b.dataset.aceptar||b.dataset.rechazar,p_aceptar:!!b.dataset.aceptar}).catch(()=>{});
    insignia.cuando=0;alCambiar();
  });
  raiz.querySelectorAll('[data-cancelar]').forEach(b=>b.onclick=async()=>{b.disabled=true;await api('qh_conexion_quitar',{p_id:b.dataset.cancelar}).catch(()=>{});alCambiar();});
}
function precio(o){
  if(!o.ahora&&!o.antes)return '';
  return `<p class="precio-oferta">${o.antes?`<s>${esc(dinero(o.antes).split(' (')[0])}</s>`:''}${o.ahora?`<b>${esc(dinero(o.ahora))}</b>`:''}</p>`;
}
// @usuario abre el perfil y #etiqueta busca en Explorar.
const enlazar=txt=>esc(txt).replace(/(^|[\s(])@([a-z0-9._]{3,24})/gi,(m,a,u)=>`${a}<a class="mencion" href="#/comunidad/p/@${u.toLowerCase()}">@${u}</a>`).replace(/(^|[\s(])#([\p{L}0-9_]{2,40})/giu,(m,a,h)=>`${a}<a class="etiqueta-hash" href="#/explorar?buscar=${encodeURIComponent(h)}">#${h}</a>`);
const pieTexto=(quien,txt)=>txt?`<p class="pie-texto ${txt.length>110?'largo':''}">${quien?`<b>${esc(quien)}</b> `:''}${enlazar(txt)}${txt.length>110?`<span class="ver-mas">… ${esc(tc('verMas'))}</span>`:''}</p>`:'';
let miId=null;
const botonMenu=`<button type="button" class="pub-menu" data-menu aria-label="${esc(t('mas'))}">${icon('mas')}</button>`;
function tarjetaPub(o,{conNegocio=true}={}){
  const n=o.negocio,enlace=n?'#/n/'+encodeURIComponent(n.codigo):'';
  const contenido=`<span class="etq-tipo">${icon(o.tipo==='oferta'?'ticket':'chat')}${esc(tc(o.tipo))}</span>${o.titulo?`<h2>${esc(o.titulo)}</h2>`:''}${precio(o)}${pieTexto('',o.texto)}
    ${o.tipo==='oferta'?`<small class="vence">${esc(tc('hasta',{f:fechaCorta(o.vence)}))}</small><button type="button" class="primario pedir-cupon" data-cupon="${esc(o.id)}">${icon('ticket')}${esc(tq('quiero'))}</button>`:''}`;
  return `<article class="pub pub-${esc(o.tipo)}" data-enlace="${esc(enlace)}" ${n?`data-negocio="${esc(n.codigo)}" data-nombre="${esc(n.nombre)}"`:''} ${o.sigo?'data-sigo="1"':''}>
    ${conNegocio&&n?`<header class="pub-cab"><a href="${esc(enlace)}"><span class="cc cc-neg">${icon(n.categoria)}</span><span><b>${esc(n.nombre)}</b><small>${esc([cat(n.categoria),n.ciudad].filter(Boolean).join(' · '))}</small></span></a>
      ${o.sigo===false?`<button type="button" class="texto seguir-mini" data-seguir-neg="${esc(n.codigo)}">${esc(tc('seguir'))}</button>`:''}${botonMenu}</header>`:''}
    ${o.path?medio(o.path,'pub-foto'):`<div class="pub-cuerpo pub-solo-texto">${contenido}</div>`}
    ${barraSocial('pub',o,enlace)}
    <div class="pub-cuerpo">${lineaGustas(o)}${o.path?contenido:''}${lineaComent(o)}<time class="pub-hora">${esc(hace(o.creado))}</time></div></article>`;
}
function tarjetaPost(o){
  const a=o.autor||{},enlace=a.usuario?'#/comunidad/p/@'+encodeURIComponent(a.usuario):'#/comunidad/p/'+encodeURIComponent(a.id||'');
  return `<article class="pub pub-post" data-enlace="${esc(enlace)}" data-autor="${esc(a.id||'')}" data-nombre="${esc(a.nombre||'')}" data-nombre-usuario="${esc(a.usuario||a.nombre||'')}" data-obj="${esc(o.id)}" ${o.sigo?'data-sigo="1"':''} ${a.id&&(a.id===miId||a.id===usuario()?.id)?'data-mio="1"':''} data-texto="${esc(o.texto||'')}">
    <header class="pub-cab"><a href="#/comunidad/p/${esc(a.id)}">${caraDe(a)}<span><b>${esc(a.usuario||a.nombre)}</b><small>${esc([o.zona,a.usuario?a.nombre:''].filter(Boolean).join(' · '))}</small></span></a>${botonMenu}</header>
    ${medio(o.path,'pub-foto')}
    ${barraSocial('post',o,enlace)}
    <div class="pub-cuerpo">${lineaGustas(o)}${pieTexto(a.usuario||a.nombre,o.texto)}${lineaComent(o)}<time class="pub-hora">${esc(hace(o.creado))}</time></div></article>`;
}
// Menú "···" de cada publicación (hoja como en Instagram).
function menuPub(caja){
  const {enlace,negocio,autor,nombre,sigo,obj}=caja.dataset;
  const filas=[
    ['compartir','compartir',tc('compartir')],['copiar','etiqueta',tc('copiarEnlace')],
    [negocio?'negocio':'perfil',negocio?'t_negocio':'usuario',negocio?tc('verNegocio'):tc('verPerfil')],
    ...(obj?[[caja.querySelector('.s-guardar.activo')?'noguardar':'guardar','etiqueta',tf(caja.querySelector('.s-guardar.activo')?'quitarGuardadoPub':'guardarPub')]]:[]),
    ...(autor&&!caja.dataset.mio?[['silenciar','campana',tf('silenciar')]]:[]),
    ...(sigo?[['dejar','bloquear',tc('dejarSeguir')]]:[]),
    ...(autor&&!caja.dataset.mio?[['reportar','bandera',tc('reportar')]]:[]),
    ...(caja.dataset.mio?[['editar','editar',tc('editar')],['borrar','quitar',tc('borrar')]]:[])];
  const d=dialogo(nombre||tc('comunidad'),`<div class="lineas menu-pub">${filas.map(([k,ic,l])=>`<button type="button" class="fila-mas ${['reportar','dejar','borrar'].includes(k)?'peligro':''}" data-op="${k}">${icon(ic)}<span>${esc(l)}</span></button>`).join('')}</div>`,'hoja');
  d.querySelectorAll('[data-op]').forEach(b=>b.onclick=async()=>{
    const op=b.dataset.op;d.close();
    if(op==='compartir')compartirEnlace(enlace,nombre||'QuestHub');
    else if(op==='copiar'){try{await navigator.clipboard.writeText(enlaceApp(enlace));aviso(tc('enlaceCopiado'));}catch{aviso(enlaceApp(enlace));}}
    else if(op==='negocio')location.hash='#/n/'+encodeURIComponent(negocio);
    else if(op==='perfil')location.hash='#/comunidad/p/'+encodeURIComponent(autor);
    else if(op==='dejar'){await api('qh_seguir',negocio?{p_negocio:negocio,p_persona:null,p_seguir:false}:{p_negocio:null,p_persona:autor,p_seguir:false}).catch(()=>{});caja.removeAttribute('data-sigo');aviso(tc('dejarSeguir'));}
    else if(op==='guardar'||op==='noguardar')caja.querySelector('.s-guardar')?.click();
    else if(op==='silenciar'){try{await api('qh_silenciar',{p_id:autor,p_si:true});caja.remove();aviso(tf('silenciadoOk'));}catch(e){aviso(mensajeError(e));}}
    else if(op==='reportar')reportar(autor,obj||null);
    else if(op==='editar'){
      const de=dialogo(tc('editar'),`<form class="form-solicitud"><textarea name="t" maxlength="500" rows="5">${esc(caja.dataset.texto||'')}</textarea><p class="error" hidden></p><button class="primario">${esc(tc('guardar'))}</button></form>`,'hoja');
      const fe=de.querySelector('form');fe.elements.t.focus();
      fe.onsubmit=async ev=>{ev.preventDefault();const txt=fe.elements.t.value.trim();
        try{await api('qh_post_editar',{p_id:obj,p_texto:txt||null});caja.dataset.texto=txt;
          const cuerpo=caja.querySelector('.pub-cuerpo:last-child'),viejo=cuerpo.querySelector('.pie-texto'),nuevo=pieTexto(caja.dataset.nombreUsuario||nombre,txt);
          if(viejo)viejo.outerHTML=nuevo;else cuerpo.querySelector('.likes')?.insertAdjacentHTML('afterend',nuevo);
          de.close();aviso(tc('guardado'));}
        catch(er){avisar(fe,er);}};
    }
    else if(op==='borrar'){await api('qh_historia_borrar',{p_id:obj}).catch(()=>{});caja.remove();aviso(tc('borrar'));}
  });
}
function activarSeguirNeg(raiz){
  raiz.querySelectorAll('[data-seguir-neg]').forEach(b=>b.onclick=async()=>{
    if(!(await pedirSesion()))return;b.disabled=true;
    try{await api('qh_seguir',{p_negocio:b.dataset.seguirNeg,p_persona:null,p_seguir:true});b.textContent=tc('siguiendo');}catch{b.disabled=false;}
  });
}

// ---------- Página Comunidad ----------
export async function paginaComunidad(main,partes=[]){
  const [vista='feed',id]=partes;
  main.innerHTML='<div class="esqueleto"><div class="hueso grande"></div></div>';
  const u=demo?true:await asegurarSesion();
  if(!u)return portada(main);
  if(vista==='negocios')return misNegocios(main);
  if(vista==='negocio')return gestionarNegocio(main,decodeURIComponent(id||''));
  let yo;
  try{yo=await api('qh_comunidad_yo');miId=yo.id;}catch(e){main.innerHTML=vacioCom('gente',mensajeError(e));return;}
  insignia.n=yo.activa?(+yo.pendientes||0)+(+yo.sin_leer||0):0;pintarInsignia();
  if(!yo.activa||vista==='ajustes')return ajustes(main,yo);
  if(vista==='p')return perfil(main,yo,decodeURIComponent(id||''));
  if(vista==='perfil')return perfil(main,yo,yo.id);
  if(vista==='chat')return chat(main,yo,id);
  return inicioComunidad(main,yo,['feed','siguiendo','cerca','solicitudes','mensajes'].includes(vista)?vista:'feed');
}

const esqueletoFeed=()=>`<div class="feed" aria-hidden="true">${'<div class="pub pub-hueso"><div class="pub-cab"><span class="hueso cc"></span><span class="hueso linea"></span></div><div class="hueso pub-foto"></div><div class="pub-cuerpo"><span class="hueso linea"></span><span class="hueso linea corta"></span></div></div>'.repeat(2)}</div>`;
function portada(main){
  main.innerHTML=`<section class="lectura com-portada"><div class="com-hero">${icon('gente')}</div><h1>${esc(tc('introTitulo'))}</h1><p>${esc(tc('introTexto'))}</p>
    <ul class="ventajas">${['regla2','regla3','regla4'].map(k=>`<li>${icon('seguridad')}<span>${esc(tc(k))}</span></li>`).join('')}</ul>
    <h2 class="registrar-entra">${esc(tc('entraUnirte'))}</h2><div id="com-login"></div></section>`;
  sessionStorage.setItem('qh.volver','#/comunidad');
  paginaCuenta(main.querySelector('#com-login'));
}

function ajustes(main,yo){
  const nuevo=!yo.activa;
  main.innerHTML=`<section class="lectura com-ajustes">
    ${nuevo?`<div class="com-hero">${icon('gente')}</div>`:`<a class="enlace" href="#/comunidad/perfil">${icon('back')} ${esc(tc('miPerfil'))}</a>`}
    <h1>${esc(tc(nuevo?'activarTitulo':'ajustes'))}</h1>${nuevo?`<p>${esc(tc('activarTexto'))}</p>`:''}
    <form class="form-solicitud" id="f-com">
      <label>${esc(tc('usuario'))}<span class="campo-arroba"><i>@</i><input name="usuario" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(yo.usuario||'')}" placeholder="${esc((yo.nombre||'viajero').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,''))}"></span><small class="ayuda-usuario">${esc(tc('usuarioAyuda'))}</small></label>
      <label>${esc(tc('bio'))}<textarea name="bio" maxlength="280" rows="3" placeholder="${esc(tc('bioAyuda'))}">${esc(yo.bio||'')}</textarea></label>
      <label>${esc(tc('zona'))}<input name="zona" maxlength="60" value="${esc(yo.zona||'')}" placeholder="Cartagena, Medellín…"></label>
      <button type="button" class="boton ubic" data-ubic>${icon('pin')}<span>${esc(tc(yo.con_ubicacion?'ubicacionLista':'usarUbicacion'))}</span></button>
      <fieldset class="intereses idiomas-habla"><legend>${esc(tc('hablo'))}</legend>${IDIOMAS.map(([c,n])=>`<label><input type="checkbox" name="idiomas" value="${c}" ${(yo.idiomas||(nuevo?[idioma]:[])).includes(c)?'checked':''}><span lang="${c}">${esc(n)}</span></label>`).join('')}</fieldset>
      <label>${esc(tc('instagram'))}<span class="campo-arroba"><i>@</i><input name="instagram" maxlength="30" autocapitalize="none" value="${esc(yo.instagram||'')}"></span></label>
      ${yo.acepto?'':`<div class="reglas"><h2>${esc(tc('reglasTitulo'))}</h2><ul>${[1,2,3,4].map(n=>`<li>${icon('seguridad')}<span>${esc(tc('regla'+n))}</span></li>`).join('')}</ul>
        <label class="consentir"><input type="checkbox" name="acepto" required><span>${esc(tc('acepto'))}</span></label></div>`}
      <p class="error" hidden></p>
      <button class="primario">${esc(tc(nuevo?'unirme':'guardar'))}</button>
      ${nuevo?'':`<button type="button" class="texto peligro" data-ocultar>${esc(tc('ocultarme'))}</button>`}
    </form></section>`;
  const f=main.querySelector('form'),ayuda=f.querySelector('.ayuda-usuario');
  let ubic=null,espera;
  f.elements.usuario.oninput=()=>{
    const v=f.elements.usuario.value=f.elements.usuario.value.toLowerCase().replace(/^@/,'').replace(/[^a-z0-9._]/g,'');
    clearTimeout(espera);ayuda.className='ayuda-usuario';ayuda.textContent=tc('usuarioAyuda');
    if(!v||v===yo.usuario)return;
    espera=setTimeout(async()=>{const r=await api('qh_usuario_libre',{p_usuario:v}).catch(()=>null);if(!r||f.elements.usuario.value!==v)return;
      ayuda.className='ayuda-usuario '+(r.valido&&r.libre?'ok':'mal');ayuda.textContent=tc(!r.valido?'usuarioInvalido':r.libre?'usuarioLibre':'usuarioTomado');},350);
  };
  f.querySelector('[data-ubic]').onclick=e=>{
    const b=e.currentTarget;if(!navigator.geolocation)return;b.disabled=true;
    navigator.geolocation.getCurrentPosition(p=>{ubic={lat:Math.round(p.coords.latitude*100)/100,lng:Math.round(p.coords.longitude*100)/100};b.disabled=false;b.classList.add('activo');b.querySelector('span').textContent=tc('ubicacionLista');},
      ()=>{b.disabled=false;},{maximumAge:600000,timeout:15000});
  };
  f.querySelector('[data-ocultar]')?.addEventListener('click',async()=>{await api('qh_comunidad_guardar',{p:{activa:false}}).catch(()=>{});location.hash='#/cuenta';});
  f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('.primario');b.disabled=true;
    const p={activa:true,bio:f.elements.bio.value,zona:f.elements.zona.value,instagram:f.elements.instagram.value,
      idiomas:[...f.querySelectorAll('[name=idiomas]:checked')].map(x=>x.value),...(ubic||{})};
    if(f.elements.usuario.value&&f.elements.usuario.value!==yo.usuario)p.usuario=f.elements.usuario.value;
    if(f.elements.acepto)p.acepto=f.elements.acepto.checked;
    try{await api('qh_comunidad_guardar',{p});location.hash=nuevo?'#/comunidad':'#/comunidad/perfil';dispatchEvent(new HashChangeEvent('hashchange'));}
    catch(er){b.disabled=false;avisar(f,er);}
  };
}

// Pantalla principal: cabecera con íconos (crear, notificaciones, mensajes), historias, pestañas y contenido.
// En computador: tres columnas como Instagram web (menú, contenido, perfil y sugerencias).
async function inicioComunidad(main,yo,pestana){
  if(pestana==='mensajes')return pantallaMensajes(main,yo);
  const nPend=+yo.pendientes||0,nMsj=+yo.sin_leer||0,nNot=insignia.campana||0,b9=n=>n?`<i class="insignia">${n>9?'9+':n}</i>`:'';
  const pest=[['feed','feed',0],['siguiendo','siguiendo',0],['cerca','cerca',0],['solicitudes','solicitudes',nPend]];
  const nombreCorto=String(yo.nombre||'').split(/\s+/)[0];
  const izq=[['feed','#/comunidad','casa',tc('feed'),0],['siguiendo','#/comunidad/siguiendo','gente',tc('siguiendo'),0],['cerca','#/comunidad/cerca','pin',tc('cerca'),0],
    ['solicitudes','#/comunidad/solicitudes','mas2',tc('solicitudes'),nPend],['mensajes','#/comunidad/mensajes','enviar',tc('mensajes'),nMsj],['notif','#/notificaciones','corazon',tc('notificaciones'),nNot]];
  main.innerHTML=`<div class="com-layout">
    <aside class="com-izq" aria-label="${esc(tc('comunidad'))}"><nav>${izq.map(([k,h,ic,l,n])=>`<a href="${h}" ${k===pestana?'aria-current="page"':''}>${icon(ic)}<span>${esc(l)}</span>${b9(n)}</a>`).join('')}
      <button type="button" data-crear>${icon('mas2')}<span>${esc(tc('publicar'))}</span></button>
      <a href="#/comunidad/perfil">${caraDe(yo)}<span>${esc(tc('miPerfil'))}</span></a></nav></aside>
    <section class="comunidad">
    <div class="com-cab"><h1>${esc(tc('comunidad'))}</h1>
      <button type="button" class="ic-cab" data-crear aria-label="${esc(tc('publicar'))}">${icon('nuevoPost')}</button>
      <a class="ic-cab" href="#/notificaciones" aria-label="${esc(tc('notificaciones'))}">${icon('corazon')}${b9(nNot)}</a>
      <a class="ic-cab" href="#/comunidad/mensajes" aria-label="${esc(tc('mensajes'))}">${icon('enviar')}${b9(nMsj)}</a></div>
    <form class="buscar-gente" role="search"><label>${icon('buscar')}<input type="search" name="q" maxlength="60" autocomplete="off" autocapitalize="none" placeholder="${esc(tc('buscarGente'))}" aria-label="${esc(tc('buscarGente'))}"></label></form>
    <div id="resultados-gente" hidden></div>
    <div id="com-cuerpo">
      <div class="historias-carril" aria-label="${esc(tc('historias'))}"><div class="hueso historia-hueso"></div></div>
      <nav class="com-pestanas" aria-label="${esc(tc('comunidad'))}">${pest.map(([k,l,n])=>`<a href="#/comunidad/${k}" ${k===pestana?'aria-current="page"':''}>${esc(tc(l))}${b9(n)}</a>`).join('')}</nav>
      ${['feed','siguiendo'].includes(pestana)?`<div class="compositor"><a href="#/comunidad/perfil" aria-label="${esc(tc('miPerfil'))}">${caraDe(yo)}</a>
        <button type="button" class="compositor-txt" data-accion="post">${esc(tc('quePiensas',{n:nombreCorto}))}</button>
        <button type="button" class="compositor-ic" data-accion="camara" aria-label="${esc(tc('camara'))}">${icon('camara')}</button>
        <button type="button" class="compositor-ic" data-accion="galeria" aria-label="${esc(tc('galeria'))}">${icon('galeria')}</button>
        <button type="button" class="compositor-ic aa" data-accion="texto" aria-label="${esc(tc('modoTexto'))}">Aa</button></div>`:''}
      <div id="com-lista">${esqueletoFeed()}</div></div></section>
    <aside class="com-der"><div class="mini-yo"><a href="#/comunidad/perfil">${caraDe(yo,'grande')}</a><span><b>${esc(yo.nombre||'')}</b>${arroba(yo)}</span><a class="enlace" href="#/comunidad/perfil">${esc(tc('verPerfil'))}</a></div>
      <div class="der-sug"></div>
      <p class="der-pie"><a href="#/como">${t('como')}</a> · <a href="#/terminos">${t('terminos')}</a> · <a href="#/privacidad">${t('privacidad')}</a><br>© ${new Date().getFullYear()} QuestHub Worldwide</p></aside></div>`;
  const recargar=()=>dispatchEvent(new HashChangeEvent('hashchange'));
  main.querySelectorAll('[data-crear]').forEach(b=>b.onclick=()=>crear(recargar));
  main.querySelectorAll('.compositor [data-accion]').forEach(b=>b.onclick=()=>{const ac=b.dataset.accion;crear(recargar,ac==='texto'?'historia':'post',{accion:ac});});
  buscadorGente(main);
  historiasCarril(main.querySelector('.historias-carril'),recargar);
  const lista=main.querySelector('#com-lista');
  const genteP=api('qh_comunidad_cerca',{p_zona:null}).catch(()=>[]);
  // Columna derecha (solo computador): sugerencias.
  genteP.then(g=>{const sug=g.filter(p=>!p.conexion).slice(0,5),el=main.querySelector('.der-sug');if(!el||!sug.length)return;
    el.innerHTML=`<h2>${esc(tc('sugerenciasParaTi'))}</h2><ul>${sug.map(p=>`<li><a href="#/comunidad/p/${esc(p.id)}">${caraDe(p)}<span><b>${esc(p.nombre)}</b><small>${ubicacionDe(p)}</small></span></a><button type="button" class="texto" data-conectar="${esc(p.id)}">${esc(tc('conectar'))}</button></li>`).join('')}</ul>`;
    activarConexiones(el,recargar);});
  try{
    if(pestana==='feed'||pestana==='siguiendo'){
      const [todos,gente]=await Promise.all([api('qh_feed',{p_antes:null}),genteP]);
      const solo=o=>pestana!=='siguiendo'||o.sigo||o.autor?.id===yo.id;
      const items=todos.filter(solo);
      const sug=gente.filter(p=>!p.conexion).slice(0,10);
      const carrusel=pestana==='feed'&&sug.length?`<section class="sugeridos"><h2>${esc(tc('sugeridos'))}</h2><div class="carril-sug">${sug.map(p=>`<article class="sug">
        <a href="#/comunidad/p/${esc(p.id)}">${caraDe(p,'grande')}<b>${esc(p.nombre)}</b>${arroba(p)}<small>${ubicacionDe(p)}</small></a>${botonConexion(p)}</article>`).join('')}</div></section>`:'';
      const tarjeta=o=>o.clase==='pub'?tarjetaPub(o):tarjetaPost(o);
      lista.innerHTML=items.length?`<div class="feed">${items.slice(0,2).map(tarjeta).join('')}${carrusel}${items.slice(2).map(tarjeta).join('')}<div class="feed-fin" aria-hidden="true"></div></div>`:
        carrusel+vacioCom('gente',tc(pestana==='siguiendo'?'sinSeguidos':'sinFeed'),`<a class="boton" href="#/comunidad/cerca">${esc(tc('cerca'))}</a>`);
      activarSocial(lista);activarSeguirNeg(lista);activarConexiones(lista,recargar);
      // Cargar más al llegar al final.
      const vistos=new Set(todos.map(o=>o.clase+o.id));let antes=todos.at(-1)?.creado,cargando=false,fin=todos.length<10;
      const centinela=lista.querySelector('.feed-fin');
      if(centinela&&!fin&&'IntersectionObserver' in window){
        const obs=new IntersectionObserver(async([e])=>{
          if(!e.isIntersecting||cargando||fin)return;
          if(fueraDe('#/comunidad')){obs.disconnect();return;}
          cargando=true;centinela.classList.add('cargando');
          try{const nuevos=(await api('qh_feed',{p_antes:antes})).filter(o=>!vistos.has(o.clase+o.id));
            if(!nuevos.length){fin=true;obs.disconnect();}
            else{nuevos.forEach(o=>vistos.add(o.clase+o.id));antes=nuevos.at(-1).creado;
              const tmp=document.createElement('div');tmp.innerHTML=nuevos.filter(solo).map(tarjeta).join('');activarSocial(tmp);activarSeguirNeg(tmp);centinela.before(...tmp.children);}}
          catch{fin=true;}
          cargando=false;centinela.classList.remove('cargando');
        },{rootMargin:'600px'});
        obs.observe(centinela);
      }
      deslizarRecargar(main,recargar);
      // Cada minuto revisa si hay publicaciones nuevas y muestra el aviso arriba (como Instagram).
      const revisar=setInterval(async()=>{
        if(fueraDe('#/comunidad')||!main.contains(lista)){clearInterval(revisar);return;}
        if(document.visibilityState!=='visible'||main.querySelector('.pildora-nuevas'))return;
        try{const ult=await api('qh_feed',{p_antes:null});if(ult.some(o=>!vistos.has(o.clase+o.id))){
          const b=Object.assign(document.createElement('button'),{type:'button',className:'pildora-nuevas',innerHTML:icon('arrow')+esc(tc('nuevasPub'))});
          b.onclick=()=>{scrollTo({top:0,behavior:'smooth'});setTimeout(recargar,300);};main.append(b);}}catch{}
      },60000);
    }else if(pestana==='cerca'){
      const gente=await genteP;
      lista.innerHTML=(!yo.con_ubicacion&&!yo.zona?`<a class="aviso-ubic" href="#/comunidad/ajustes">${icon('pin')}<span>${esc(tc('usarUbicacion'))}</span>${icon('arrow')}</a>`:'')+
        (gente.length?`<div class="personas">${gente.map(tarjetaPersona).join('')}</div>`:vacioCom('pin',tc('sinCerca')));
      activarConexiones(lista,recargar);
    }else{
      const c=await api('qh_conexiones_mias');
      const fila=(p,botones)=>`<li class="fila-persona"><a href="#/comunidad/p/${esc(p.id)}">${caraDe(p)}<span><b>${esc(p.nombre)}</b>${arroba(p)}${p.mensaje?`<em>${esc(p.mensaje)}</em>`:`<small>${ubicacionDe(p)}</small>`}</span></a><div>${botones}</div></li>`;
      lista.innerHTML=(c.recibidas.length?`<h2>${esc(tc('recibidas'))}</h2><ul class="filas-personas">${c.recibidas.map(p=>fila(p,`<button type="button" class="primario" data-aceptar="${esc(p.conexion.id)}">${esc(tc('aceptar'))}</button><button type="button" class="boton" data-rechazar="${esc(p.conexion.id)}">${esc(tc('rechazar'))}</button>`)).join('')}</ul>`:vacioCom('gente',tc('sinSolicitudes')))+
        (c.enviadas.length?`<h2>${esc(tc('enviadas'))}</h2><ul class="filas-personas">${c.enviadas.map(p=>fila(p,`<button type="button" class="boton" data-cancelar="${esc(p.conexion.id)}">${esc(tc('quitar'))}</button>`)).join('')}</ul>`:'');
      activarConexiones(lista,recargar);
    }
  }catch(e){lista.innerHTML=vacioCom('gente',mensajeError(e));}
}

// Mensajes (como los directos de Instagram): buscador y lista de chats.
async function pantallaMensajes(main,yo){
  main.innerHTML=`<section class="lectura com-mensajes"><div class="mensajes-cab"><a class="redondo boton" href="#/comunidad" aria-label="${t('volver')}">${icon('back')}</a><h1>${esc(tc('mensajes'))}</h1>
    <a class="ic-cab" href="#/comunidad/solicitudes" aria-label="${esc(tc('solicitudes'))}">${icon('gente')}${+yo.pendientes?`<i class="insignia">${+yo.pendientes}</i>`:''}</a></div>
    <label class="buscar-chats">${icon('buscar')}<input type="search" placeholder="${esc(tc('buscarChats'))}" aria-label="${esc(tc('buscarChats'))}"></label>
    <div id="com-lista"><div class="hueso linea"></div></div></section>`;
  const lista=main.querySelector('#com-lista');
  try{
    const {amigos}=await api('qh_conexiones_mias');
    const enLin=amigos.filter(enLinea);
    lista.innerHTML=(enLin.length?`<div class="carril-linea">${enLin.map(p=>`<a href="#/comunidad/chat/${esc(p.conexion.id)}">${caraDe(p,'grande')}<small>${esc(String(p.nombre).split(' ')[0])}</small></a>`).join('')}</div>`:'')+
      (amigos.length?`<ul class="filas-personas chats">${amigos.map(p=>`<li data-nombre="${esc((p.nombre+' '+(p.usuario||'')).toLowerCase())}"><a class="fila-chat ${p.sin_leer?'sin-leer':''}" href="#/comunidad/chat/${esc(p.conexion.id)}">${caraDe(p)}<span><b>${esc(p.nombre)}</b><small>${p.ultimo?esc((p.ultimo.mio?tc('enviado')+': ':'')+p.ultimo.texto):actividad(p)||arroba(p)}</small></span>${p.ultimo?`<time>${esc(hace(p.ultimo.creado))}</time>`:''}${p.sin_leer?`<i class="insignia">${+p.sin_leer}</i>`:''}</a></li>`).join('')}</ul>`:
      vacioCom('chat',tc('sinMensajes'),`<a class="boton" href="#/comunidad/cerca">${esc(tc('cerca'))}</a>`));
    main.querySelector('.buscar-chats input').oninput=e=>{const q=e.target.value.trim().toLowerCase();lista.querySelectorAll('.chats li').forEach(li=>li.hidden=!!q&&!li.dataset.nombre.includes(q));};
  }catch(e){lista.innerHTML=vacioCom('chat',mensajeError(e));}
}

// Deslizar hacia abajo desde arriba para recargar (celular).
function deslizarRecargar(main,recargar){
  if(!matchMedia('(pointer:coarse)').matches)return;
  const ind=document.createElement('div');ind.className='ptr';ind.innerHTML=icon('nuevo');main.prepend(ind);
  let y0=null,dy=0;
  main.addEventListener('touchstart',e=>{y0=scrollY<=0?e.touches[0].clientY:null;dy=0;},{passive:true});
  main.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);ind.style.setProperty('--d',Math.min(dy,110)+'px');ind.classList.toggle('listo',dy>80);},{passive:true});
  main.addEventListener('touchend',()=>{if(y0!=null&&dy>80){ind.classList.add('girando');vibrar(10);setTimeout(recargar,250);}else ind.style.setProperty('--d','0px');y0=null;},{passive:true});
}
const CLAVE_REC='qh.com.recientes';
const recientes=()=>{try{return JSON.parse(localStorage.getItem(CLAVE_REC))||[];}catch{return [];}};
function guardarReciente(p){const l=[{id:p.id,nombre:p.nombre,usuario:p.usuario,cara:p.cara},...recientes().filter(x=>x.id!==p.id)].slice(0,8);localStorage.setItem(CLAVE_REC,JSON.stringify(l));}
function buscadorGente(main){
  const f=main.querySelector('.buscar-gente'),caja=main.querySelector('#resultados-gente'),cuerpo=main.querySelector('#com-cuerpo');
  let espera,ultimo='';
  const mostrarRecientes=()=>{
    const l=recientes();if(f.elements.q.value.trim()||!l.length)return;
    caja.hidden=false;cuerpo.hidden=true;
    caja.innerHTML=`<div class="rec-cab"><h2>${esc(tc('recientes'))}</h2><button type="button" class="texto" data-borrar-rec>${esc(tc('borrarTodo'))}</button></div>
      <ul class="filas-personas recientes">${l.map(p=>`<li><a href="#/comunidad/p/${esc(p.id)}">${caraDe(p)}<span><b>${esc(p.nombre)}</b>${arroba(p)}</span></a><button type="button" class="redondo" data-quitar-rec="${esc(p.id)}" aria-label="${esc(tc('quitar'))}">${icon('cerrar')}</button></li>`).join('')}</ul>`;
    caja.querySelector('[data-borrar-rec]').onclick=()=>{localStorage.removeItem(CLAVE_REC);caja.hidden=true;cuerpo.hidden=false;};
    caja.querySelectorAll('[data-quitar-rec]').forEach(b=>b.onclick=()=>{localStorage.setItem(CLAVE_REC,JSON.stringify(recientes().filter(x=>x.id!==b.dataset.quitarRec)));if(recientes().length)mostrarRecientes();else{caja.hidden=true;cuerpo.hidden=false;}});
  };
  f.elements.q.addEventListener('focus',mostrarRecientes);
  f.elements.q.addEventListener('blur',()=>setTimeout(()=>{if(!f.elements.q.value.trim()&&!caja.contains(document.activeElement)){caja.hidden=true;cuerpo.hidden=false;}},200));
  caja.addEventListener('click',e=>{const a=e.target.closest('.persona-cab,.persona a.boton');if(!a)return;const id=decodeURIComponent(a.getAttribute('href').split('/').pop());const p=(caja._lista||[]).find(x=>x.id===id);if(p)guardarReciente(p);});
  const buscar=async()=>{
    const q=f.elements.q.value.trim();
    if(q===ultimo)return;ultimo=q;
    if(q.replace(/^@/,'').length<2){if(!q)return mostrarRecientes();caja.hidden=true;cuerpo.hidden=false;return;}
    caja.hidden=false;cuerpo.hidden=true;caja.innerHTML='<div class="hueso linea"></div>';
    try{const r=await api('qh_comunidad_buscar',{p_q:q});if(q!==ultimo)return;
      caja._lista=r;
      caja.innerHTML=r.length?`<h2>${esc(tc('personas'))}</h2><div class="personas">${r.map(tarjetaPersona).join('')}</div>`:vacioCom('buscar',tc('sinResultados'));
      activarConexiones(caja,()=>{ultimo='';buscar();});}
    catch(e){caja.innerHTML=vacioCom('buscar',mensajeError(e));}
  };
  f.elements.q.oninput=()=>{clearTimeout(espera);espera=setTimeout(buscar,280);};
  f.onsubmit=e=>{e.preventDefault();clearTimeout(espera);buscar();};
}

async function historiasCarril(el,recargar){
  try{
    const grupos=await api('qh_historias_ver');
    const propio=grupos.findIndex(g=>g.autor.yo);
    el.innerHTML=`<button type="button" class="historia-burbuja nueva" data-nueva><span class="anillo">${icon('mas2')}</span><small>${esc(tc('tuHistoria'))}</small></button>`+
      grupos.map((g,n)=>`<button type="button" class="historia-burbuja" data-g="${n}"><span class="anillo">${caraDe(g.autor)}</span><small>${esc(g.autor.yo?tc('tuHistoria'):g.autor.nombre)}</small></button>`).join('');
    el.querySelector('[data-nueva]').onclick=()=>crear(recargar);
    el.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{b.classList.add('vista');verHistorias(grupos,+b.dataset.g);});
    if(propio>-1)el.querySelector('[data-nueva]').hidden=true;
  }catch{el.hidden=true;}
}

async function perfil(main,yo,id){
  let p,datos;
  try{
    p=id.startsWith('@')?await api('qh_comunidad_por_usuario',{p_usuario:id}):id===yo.id?yo:await api('qh_comunidad_ver',{p_id:id});
    datos=await api('qh_persona_posts',{p_id:p.id});
  }catch(e){main.innerHTML=vacioCom('usuario',mensajeError(e),`<a class="boton" href="#/comunidad">${esc(tc('comunidad'))}</a>`);return;}
  const mio=p.yo||p.id===yo.id;
  main.innerHTML=`<section class="lectura com-perfil">
    <div class="fila-cab"><a class="enlace" href="#/comunidad">${icon('back')} ${esc(tc('comunidad'))}</a>
      ${mio?`<a class="redondo boton" href="#/configuracion" aria-label="${esc(tf('configYPrivacidad'))}">${(await import('./configuracion.js')).ico('engrane')}</a>`:`<button type="button" class="redondo" data-opciones aria-label="${esc(t('mas'))}">${icon('mas')}</button>`}</div>
    <header class="perfil-com">
      <button type="button" class="perfil-cara" ${p.historias?'data-historias':''} ${p.historias?'':'disabled'}>${caraDe(p,'grande'+(p.historias?' con-historia':''))}</button>
      <div class="perfil-cifras">${[[datos.total??datos.posts.length,'posts'],[datos.seguidores,'seguidores'],[p.conexiones||0,'conexiones']].map(([n,k])=>`<span><b>${+n||0}</b><small>${esc(tc(k))}</small></span>`).join('')}</div>
    </header>
    <h1>${esc(p.nombre)}</h1>${arroba(p)}
    <p class="perfil-donde">${ubicacionDe(p)}${p.activo?' · '+actividad(p):''}</p>
    ${p.bio?`<p class="perfil-bio">${esc(p.bio)}</p>`:''}
    ${p.idiomas?.length||p.intereses?.length?`<ul class="chips-mini">${(p.idiomas||[]).map(c=>`<li>${icon('traducir')}${esc(nombreIdioma(c))}</li>`).join('')}${(p.intereses||[]).map(k=>`<li>${icon(k)}${esc(cat(k))}</li>`).join('')}</ul>`:''}
    ${p.instagram?`<a class="chip ig" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(p.instagram)}">${icon('arroba')}${esc(p.instagram)}</a>`:''}
    <div class="persona-acciones perfil-acciones">${mio?`<a class="boton" href="#/comunidad/ajustes">${icon('editar')}${esc(tc('ajustes'))}</a><button type="button" class="primario" data-crear>${icon('mas2')}${esc(tc('publicar'))}</button><button type="button" class="boton" data-qr aria-label="${esc(tc('miQR'))}">${icon('qr')}</button><button type="button" class="boton" data-compartir aria-label="${esc(tc('compartirPerfil'))}">${icon('compartir')}</button>`:
      `<button type="button" class="${datos.sigo?'boton':'primario'}" data-seguir aria-pressed="${!!datos.sigo}">${esc(tc(datos.sigo?'siguiendo':'seguir'))}</button>${botonConexion(p)}`}</div>
    <h2 class="titulo-posts">${icon('camara')} ${esc(tc('posts'))}</h2>
    ${datos.privada?`<div class="vacio vacio-com cfg-privada">${(await import('./configuracion.js')).ico('candado')}<p><b>${esc(tf('cuentaPrivada'))}</b><br>${esc(tf('cuentaPrivadaTexto'))}</p></div>`:datos.posts.length?`<div class="rejilla-posts">${datos.posts.map((o,n)=>`<button type="button" data-post="${n}">${esVideo(o.path)?`<video src="${esc(fotoUrl(o.path))}#t=0.5" muted playsinline preload="metadata"></video><i class="es-video-ic">${icon('play')}</i>`:`<img src="${esc(fotoUrl(o.path))}" alt="" loading="lazy">`}</button>`).join('')}</div>`:vacioCom('camara',tc('sinPosts'))}
  </section>`;
  const recargar=()=>dispatchEvent(new HashChangeEvent('hashchange'));
  main.querySelector('[data-crear]')?.addEventListener('click',()=>crear(recargar,'post'));
  main.querySelector('[data-compartir]')?.addEventListener('click',async()=>{
    const url=location.origin+location.pathname+'#/comunidad/p/@'+encodeURIComponent(p.usuario||'');
    try{if(navigator.share){await navigator.share({title:tc('miPerfilQH'),text:'@'+p.usuario,url});return;}await navigator.clipboard.writeText(url);aviso(tc('enlaceCopiado'));}
    catch(e){if(e.name!=='AbortError')aviso(url);}
  });
  main.querySelector('[data-qr]')?.addEventListener('click',()=>tarjetaQR(p));
  activarConexiones(main,recargar);
  main.querySelector('[data-historias]')?.addEventListener('click',async()=>{
    const g=(await api('qh_historias_ver').catch(()=>[])).filter(x=>x.autor.id===p.id);if(g.length)verHistorias(g,0);
  });
  main.querySelector('[data-seguir]')?.addEventListener('click',async e=>{
    const b=e.currentTarget,si=b.getAttribute('aria-pressed')!=='true';b.disabled=true;
    try{const r=await api('qh_seguir',{p_negocio:null,p_persona:p.id,p_seguir:si});b.setAttribute('aria-pressed',si);b.className=si?'boton':'primario';b.textContent=tc(si?'siguiendo':'seguir');
      main.querySelector('.perfil-cifras span:nth-child(2) b').textContent=r.seguidores;}catch{}
    b.disabled=false;
  });
  main.querySelector('[data-opciones]')?.addEventListener('click',()=>{
    const d=dialogo(p.nombre,`<div class="lineas"><button type="button" class="fila-mas" data-rep>${icon('bandera')}<span>${esc(tc('reportar'))}</span></button><button type="button" class="fila-mas" data-silenciar>${icon('campana')}<span>${esc(tf(p.silenciado?'dejarSilenciar':'silenciar'))}</span></button><button type="button" class="fila-mas peligro" data-bloq>${icon('bloquear')}<span>${esc(tc('bloquear'))}</span></button>
      ${p.conexion?.estado==='aceptada'?`<button type="button" class="fila-mas" data-quitar>${icon('quitar')}<span>${esc(tc('quitar'))} · ${esc(tc('conectados'))}</span></button>`:''}</div>`,'hoja');
    d.querySelector('[data-rep]').onclick=()=>{d.close();reportar(p.id);};
    d.querySelector('[data-bloq]').onclick=()=>{d.close();bloquear(p.id);};
    d.querySelector('[data-silenciar]').onclick=async()=>{d.close();const si=!p.silenciado;
      try{await api('qh_silenciar',{p_id:p.id,p_si:si});p.silenciado=si;aviso(tf(si?'silenciadoOk':'dejasteSilenciar'));}catch(e){aviso(mensajeError(e));}};
    d.querySelector('[data-quitar]')?.addEventListener('click',async()=>{await api('qh_conexion_quitar',{p_id:p.conexion.id}).catch(()=>{});d.close();recargar();});
  });
  main.querySelectorAll('[data-post]').forEach(b=>b.onclick=()=>{
    const o={...datos.posts[+b.dataset.post],autor:p};
    const d=dialogo(p.nombre,`<div class="post-abierto">${tarjetaPost(o)}${mio?`<button type="button" class="texto peligro" data-borrar>${esc(tc('borrar'))}</button>`:''}</div>`,'hoja post-dialogo');
    activarSocial(d);
    d.querySelector('[data-borrar]')?.addEventListener('click',async()=>{await api('qh_historia_borrar',{p_id:o.id}).catch(()=>{});d.close();recargar();});
  });
}

// Tarjeta con el QR del perfil (como la "nametag" de Instagram).
export async function cargarQR(){
  if(window.qrcode)return;
  await new Promise((ok,mal)=>{const sc=Object.assign(document.createElement('script'),{src:new URL('assets/qrcode.js',import.meta.url).href,onload:ok,onerror:mal});document.head.append(sc);});
}
async function tarjetaQR(p){
  const url=enlaceApp('#/comunidad/p/@'+encodeURIComponent(p.usuario||''));
  const d=dialogo(tc('miQR'),`<div class="qr-tarjeta"><div class="qr-cuerpo">${caraDe(p,'grande')}<div class="qr-codigo"></div><b>@${esc(p.usuario||'')}</b><small>${esc(tc('escaneaQR'))}</small></div>
    <div class="acciones-perfil"><button type="button" class="primario" data-compartir>${icon('compartir')}${esc(tc('compartir'))}</button><button type="button" class="boton" data-bajar>${icon('bajar')}${esc(tc('descargar'))}</button></div></div>`,'hoja');
  try{await cargarQR();const q=qrcode(0,'M');q.addData(url);q.make();
    d.querySelector('.qr-codigo').innerHTML=q.createSvgTag({cellSize:6,margin:2,scalable:true});
    d.querySelector('.qr-codigo svg')?.setAttribute('aria-label','QR @'+(p.usuario||''));
    d.querySelector('[data-bajar]').onclick=()=>{
      const n=q.getModuleCount(),c=14,m=4,lado=(n+m*2)*c,cv=Object.assign(document.createElement('canvas'),{width:lado,height:lado+120}),cx=cv.getContext('2d');
      cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.fillStyle='#0d1b2a';
      for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))cx.fillRect((x+m)*c,(y+m)*c,c,c);
      cx.font='600 44px General, system-ui, sans-serif';cx.textAlign='center';cx.fillText('@'+(p.usuario||''),lado/2,lado+60);
      cv.toBlob(b=>{const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(b),download:'questhub-'+(p.usuario||'perfil')+'.png'});a.click();});
    };
  }catch{d.querySelector('.qr-codigo').textContent=url;}
  d.querySelector('[data-compartir]').onclick=()=>compartirEnlace('#/comunidad/p/@'+encodeURIComponent(p.usuario||''),tc('miPerfilQH'));
}
async function chat(main,yo,conexionId){
  let amigo;
  try{amigo=(await api('qh_conexiones_mias')).amigos.find(p=>p.conexion?.id===conexionId);}catch{}
  if(!amigo){main.innerHTML=vacioCom('chat',tc('noVisible'),`<a class="boton" href="#/comunidad/mensajes">${esc(tc('mensajes'))}</a>`);return;}
  main.innerHTML=`<section class="com-chat">
    <header><a class="redondo boton" href="#/comunidad/mensajes" aria-label="${t('volver')}">${icon('back')}</a>
      <a class="chat-quien" href="#/comunidad/p/${esc(amigo.id)}">${caraDe(amigo)}<span><b>${esc(amigo.nombre)}</b>${amigo.activo?actividad(amigo):arroba(amigo)}</span></a></header>
    <p class="aviso-seg">${icon('seguridad')}<span>${esc(tc('avisoChat'))}</span></p>
    <ol class="burbujas" aria-live="polite"></ol>
    <form class="chat-escribir"><textarea name="texto" rows="1" maxlength="1000" required placeholder="${esc(tc('escribeMensaje'))}"></textarea><button class="primario redondo" aria-label="${esc(tc('enviar'))}">${icon('enviar')}</button></form></section>`;
  const lista=main.querySelector('.burbujas'),f=main.querySelector('form');
  let desde=0,reloj,ultimoMio=null;
  const marcarVisto=()=>{lista.querySelectorAll('.visto-txt').forEach(x=>x.remove());
    const mios=[...lista.querySelectorAll('li.mio')],ult=mios.at(-1);
    if(ult&&ult.dataset.leido==='1'&&ult===lista.lastElementChild)ult.insertAdjacentHTML('beforeend',`<span class="visto-txt">${esc(tc('visto'))}</span>`);};
  const hora=f=>new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit'}).format(new Date(f));
  async function leer(){
    try{const nuevos=await api('qh_mensajes_leer',{p_conexion:conexionId,p_desde:desde});
      if(nuevos.length){lista.insertAdjacentHTML('beforeend',nuevos.map(m=>`<li class="${m.mio?'mio':''}" data-m="${+m.id}" data-leido="${m.leido?1:0}"><p>${esc(m.texto)}</p><time>${esc(hora(m.creado))}</time></li>`).join(''));
        desde=nuevos.at(-1).id;lista.lastElementChild.scrollIntoView({block:'end'});insignia.cuando=0;
        const m=[...nuevos].reverse().find(x=>x.mio);if(m)ultimoMio=m.leido?null:m.id;}
      // ¿Ya leyó mi último mensaje?
      if(ultimoMio){const r=await api('qh_mensajes_leer',{p_conexion:conexionId,p_desde:ultimoMio-1});const m=r.find(x=>x.id===ultimoMio);
        if(m?.leido){const li=lista.querySelector(`li[data-m="${ultimoMio}"]`);if(li)li.dataset.leido='1';ultimoMio=null;}}
      marcarVisto();}catch{}
  }
  const ciclo=async()=>{if(fueraDe('#/comunidad/chat/'+conexionId))return;await leer();reloj=setTimeout(ciclo,document.hidden?15000:4000);};
  ciclo();
  addEventListener('hashchange',()=>clearTimeout(reloj),{once:true});
  const area=f.elements.texto;
  area.oninput=()=>{area.style.height='auto';area.style.height=Math.min(area.scrollHeight,130)+'px';};
  area.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();f.requestSubmit();}};
  f.onsubmit=async e=>{
    e.preventDefault();const texto=area.value.trim();if(!texto)return;const b=f.querySelector('button');b.disabled=true;
    try{await api('qh_mensaje_enviar',{p_conexion:conexionId,p_texto:texto});area.value='';area.style.height='';await leer();}catch(er){avisar(f,er);}finally{b.disabled=false;area.focus();}
  };
}

// ---------- Mis negocios: publicar historias, notas y ofertas ----------
async function misNegocios(main){
  let lista=[];
  try{lista=await api('qh_mis_negocios');}catch{}
  if(lista.length===1)return gestionarNegocio(main,lista[0].codigo,true);
  main.innerHTML=`<section class="lectura com-negocios"><a class="enlace" href="#/cuenta">${icon('back')} ${t('cuenta')}</a><h1>${esc(tc('misNegocios'))}</h1>
    ${lista.length?`<ul class="menu-mas">${lista.map(n=>`<li><a class="fila-mas" href="#/comunidad/negocio/${esc(encodeURIComponent(n.codigo))}">${icon(n.categoria)}<span>${esc(n.nombre)}<small>${esc([cat(n.categoria),n.ciudad].filter(Boolean).join(' · '))}</small></span><small>${+n.activas||0} ${esc(tc('activas'))}</small>${icon('arrow')}</a></li>`).join('')}</ul>`:
      vacioCom('t_negocio',tc('sinNegocios'),`<a class="boton" href="#/registrar">${t('registrar')}</a>`)}</section>`;
}
async function gestionarNegocio(main,codigo,unico=false){
  let neg,pubs,cup;
  try{[neg,pubs,cup]=await Promise.all([api('qh_mis_negocios').then(l=>l.find(n=>n.codigo===codigo)),api('qh_negocio_mis_publicaciones',{p_codigo:codigo}),api('qh_cupones_negocio',{p_codigo:codigo}).catch(()=>null)]);}
  catch(e){main.innerHTML=vacioCom('t_negocio',mensajeError(e));return;}
  if(!neg){main.innerHTML=vacioCom('t_negocio',tc('sinNegocios'));return;}
  const manana=new Date(Date.now()+864e5).toISOString().slice(0,10),max=new Date(Date.now()+89*864e5).toISOString().slice(0,10);
  main.innerHTML=`<section class="lectura com-negocio">
    <a class="enlace" href="${unico?'#/cuenta':'#/comunidad/negocios'}">${icon('back')} ${esc(unico?t('cuenta'):tc('misNegocios'))}</a>
    <h1>${esc(neg.nombre)}</h1><p>${esc([cat(neg.categoria),neg.ciudad].filter(Boolean).join(' · '))} · <a href="#/n/${esc(codigo)}">${esc(tc('verNegocio'))}</a></p>
    ${cup?`<div class="cupones-negocio"><dl><div><dt>${esc(tq('pedidos'))}</dt><dd>${+cup.pedidos||0}</dd></div><div><dt>${esc(tq('usados'))}</dt><dd>${+cup.usados||0}</dd></div></dl><a class="boton" href="#/cupones/cobrar">${icon('qr')}${esc(tq('cobrar'))}</a></div>`:''}
    <form class="form-solicitud publicar-negocio" id="f-pub"><h2>${esc(tc('publicarNegocio'))}</h2>
      <div class="tipo-pub tres" role="radiogroup" aria-label="${esc(tc('tipoPub'))}">${[['oferta','ticket','dOferta'],['nota','chat','dNota'],['historia','reloj','dHistoria']].map(([k,ic,dk],n)=>`<label><input type="radio" name="tipo" value="${k}" ${n?'':'checked'}><span>${icon(ic)}<b>${esc(tc(k))}</b><small>${esc(tc(dk))}</small></span></label>`).join('')}</div>
      <div class="sitio-medio"></div><div class="previa-marco" hidden><img class="vista-previa" alt=""><video class="vista-video" playsinline loop muted autoplay hidden></video></div>
      <label data-para="oferta">${esc(tc('titulo'))}<input name="titulo" maxlength="80"></label>
      <label data-para="oferta nota">${esc(tc('escribe'))}<textarea name="texto" maxlength="500" rows="3"></textarea></label>
      <div class="par" data-para="oferta"><label>${esc(tc('antes'))}<input name="antes" inputmode="numeric" placeholder="40000"></label><label>${esc(tc('ahora'))}<input name="ahora" inputmode="numeric" placeholder="20000"></label></div>
      <label data-para="oferta">${esc(tc('validaHasta'))}<input type="date" name="vence" min="${manana}" max="${max}"></label>
      <p class="error" hidden></p><button class="primario">${esc(tc('publicar'))}</button></form>
    <h2>${esc(tc('activas'))} <small>${pubs.length}</small></h2>
    ${pubs.length?`<div class="mis-pubs">${pubs.map(o=>`<article class="mi-pub">${o.path?medio(o.path):`<span class="sin-foto">${icon(o.tipo==='oferta'?'ticket':'chat')}</span>`}
      <div><span class="etq-tipo">${esc(tc(o.tipo))}</span><b>${esc(o.titulo||o.texto||'')}</b><small>${esc(tc('hasta',{f:fechaCorta(o.vence)}))} · ${+o.vistas||0} ${esc(tc('vistas'))} · ${+o.megusta||0} ${icon('corazon')} · ${+o.comentarios||0} ${icon('comentario')}</small></div>
      <button type="button" class="redondo" data-editar-pub="${esc(o.id)}" aria-label="${esc(tc('editar'))}">${icon('editar')}</button><button type="button" class="redondo" data-ver="${esc(o.id)}" aria-label="${esc(tc('comentarios'))}">${icon('comentario')}</button><button type="button" class="redondo" data-quitar="${esc(o.id)}" aria-label="${esc(tc('quitar'))}">${icon('quitar')}</button></article>`).join('')}</div>`:''}
  </section>`;
  const f=main.querySelector('#f-pub'),prev=f.querySelector('.vista-previa');
  const tipo=()=>f.elements.tipo.value;
  const mostrar=()=>f.querySelectorAll('[data-para]').forEach(x=>x.hidden=!x.dataset.para.split(' ').includes(tipo()));
  f.querySelectorAll('[name=tipo]').forEach(x=>x.onchange=mostrar);mostrar();
  let elegido=null;
  selectorMedio(f.querySelector('.sitio-medio'),m=>{
    elegido=m;const v=f.querySelector('.vista-video'),es=m.tipo==='video';f.querySelector('.previa-marco').hidden=false;prev.hidden=es;v.hidden=!es;
    if(es){v.src=m.url;v.play().catch(()=>{});}else prev.src=m.url;
  });
  f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('.primario');b.disabled=true;b.textContent=tc('subiendo');
    try{
      const archivo=elegido?.blob;
      if(tipo()==='historia'&&!archivo)throw new Error('FOTO');
      if(tipo()==='oferta'&&!f.elements.titulo.value.trim())throw new Error('VACIO');
      const p={tipo:tipo(),titulo:f.elements.titulo.value,texto:f.elements.texto.value,antes:f.elements.antes.value.replace(/\D/g,''),ahora:f.elements.ahora.value.replace(/\D/g,''),vence:f.elements.vence.value||null};
      if(archivo)p.path=await subir(archivo,'n-');
      await api('qh_negocio_publicar',{p_codigo:codigo,p});
      dispatchEvent(new HashChangeEvent('hashchange'));
    }catch(er){avisar(f,er);b.disabled=false;b.textContent=tc('publicar');}
  };
  main.querySelectorAll('[data-quitar]').forEach(b=>b.onclick=async()=>{b.disabled=true;await api('qh_negocio_publicacion_borrar',{p_id:b.dataset.quitar}).catch(()=>{});b.closest('.mi-pub').remove();});
  main.querySelectorAll('[data-ver]').forEach(b=>b.onclick=()=>abrirComentarios('pub',b.dataset.ver));
  main.querySelectorAll('[data-editar-pub]').forEach(b=>b.onclick=()=>{
    const o=pubs.find(x=>x.id===b.dataset.editarPub);if(!o)return;
    const de=dialogo(tc('editar'),`<form class="form-solicitud">${o.tipo==='oferta'?`<label>${esc(tc('titulo'))}<input name="titulo" maxlength="80" value="${esc(o.titulo||'')}" required></label>`:''}
      <label>${esc(tc('escribe'))}<textarea name="texto" maxlength="500" rows="4">${esc(o.texto||'')}</textarea></label>
      ${o.tipo==='oferta'?`<div class="par"><label>${esc(tc('antes'))}<input name="antes" inputmode="numeric" value="${o.antes?+o.antes:''}"></label><label>${esc(tc('ahora'))}<input name="ahora" inputmode="numeric" value="${o.ahora?+o.ahora:''}"></label></div>`:''}
      <p class="error" hidden></p><button class="primario">${esc(tc('guardar'))}</button></form>`,'hoja');
    const fe=de.querySelector('form');
    fe.onsubmit=async ev=>{ev.preventDefault();const el=fe.elements,p={texto:el.texto.value};
      if(el.titulo){p.titulo=el.titulo.value;p.antes=el.antes.value.replace(/\D/g,'');p.ahora=el.ahora.value.replace(/\D/g,'');}
      try{await api('qh_negocio_publicacion_editar',{p_id:o.id,p});de.close();aviso(tc('guardado'));dispatchEvent(new HashChangeEvent('hashchange'));}catch(er){avisar(fe,er);}};
  });
}

// ---------- Ficha del negocio: historias, novedades, seguir y reseñas ----------
const estrellas=(n,clase='')=>`<span class="estrellas ${clase}" aria-label="${esc(tc('estrellasDe',{n}))}">${[1,2,3,4,5].map(i=>`<i class="${i<=Math.round(n)?'llena':''}">${icon('estrella')}</i>`).join('')}</span>`;
export async function socialNegocio(el,f){
  const ancla=el.querySelector('#compartir-wa');if(!ancla)return;
  const caja=document.createElement('div');caja.className='social-negocio';ancla.before(caja);
  const cab=el.querySelector('.ficha-titulo');
  let pubs=[],res=null;
  try{[pubs,res]=await Promise.all([api('qh_negocio_publicaciones',{p_codigo:f.codigo}),api('qh_resenas_ver',{p_codigo:f.codigo})]);}catch{return;}
  if(!caja.isConnected)return;
  // Seguir + historias junto al título
  const hist=pubs.filter(p=>p.tipo==='historia');
  const barra=document.createElement('div');barra.className='barra-negocio';
  barra.innerHTML=`${hist.length?`<button type="button" class="historia-negocio" aria-label="${esc(tc('historias'))}"><span class="anillo"><img src="${esc(fotoUrl(hist[0].path))}" alt=""></span><small>${esc(tc('historias'))}</small></button>`:''}
    <div class="seguidores"><b>${+res.seguidores||0}</b><small>${esc(tc('seguidores'))}</small></div>
    ${res.total?`<a class="resumen-estrellas" href="#resenas" data-ir-resenas>${estrellas(res.promedio)}<b>${esc(String(res.promedio))}</b><small>(${+res.total})</small></a>`:''}
    ${res.soy_duenio?`<a class="primario boton" href="#/comunidad/negocio/${esc(encodeURIComponent(f.codigo))}">${icon('mas2')}${esc(tc('publicarNegocio'))}</a>`:
      `<button type="button" class="${res.sigo?'boton':'primario'}" data-seguir aria-pressed="${!!res.sigo}">${esc(tc(res.sigo?'siguiendo':'seguir'))}</button>`}`;
  cab?.append(barra);
  barra.querySelector('.historia-negocio')?.addEventListener('click',()=>verHistorias([{autor:{nombre:f.nombre,negocio:true},items:hist}],0,{objeto:'pub'}));
  barra.querySelector('[data-ir-resenas]')?.addEventListener('click',e=>{e.preventDefault();caja.querySelector('#resenas')?.scrollIntoView({behavior:'smooth',block:'start'});});
  barra.querySelector('[data-seguir]')?.addEventListener('click',async e=>{
    const b=e.currentTarget;
    if(!(await pedirSesion()))return;
    const si=b.getAttribute('aria-pressed')!=='true';b.disabled=true;
    try{const r=await api('qh_seguir',{p_negocio:f.codigo,p_persona:null,p_seguir:si});b.setAttribute('aria-pressed',si);b.className=si?'boton':'primario';b.textContent=tc(si?'siguiendo':'seguir');barra.querySelector('.seguidores b').textContent=r.seguidores;}catch{}
    b.disabled=false;
  });
  // Novedades (ofertas y notas)
  const nov=pubs.filter(p=>p.tipo!=='historia');
  caja.innerHTML=(nov.length?`<section class="bloque novedades-negocio"><h2>${esc(tc('ofertas'))}</h2><div class="carril-pubs">${nov.map(o=>tarjetaPub(o,{conNegocio:false})).join('')}</div></section>`:'')+
    `<section class="bloque resenas" id="resenas"></section>`;
  activarSocial(caja);
  nov.forEach(o=>api('qh_publicacion_vista',{p_id:o.id}).catch(()=>{}));
  pintarResenas(caja.querySelector('#resenas'),f,res);
}
function pintarResenas(sec,f,r){
  const max=Math.max(1,...Object.values(r.por_estrella||{}).map(Number));
  const puedo=demo||usuario();
  sec.innerHTML=`<h2>${esc(tc('resenas'))}</h2>
    ${r.total?`<div class="resumen-resenas"><div class="nota-grande"><b>${esc(String(r.promedio))}</b>${estrellas(r.promedio)}<small>${+r.total} ${esc(tc('resenas').toLowerCase())}</small></div>
      <ol class="barras-estrellas">${[5,4,3,2,1].map(n=>`<li><span>${n}</span><i style="--p:${Math.round((+(r.por_estrella||{})[n]||0)/max*100)}%"></i></li>`).join('')}</ol></div>`:`<p class="vacio-mini">${esc(tc('sinResenas'))}</p>`}
    ${r.soy_duenio?'':puedo?`<form class="form-resena"><h3>${esc(tc(r.mia?'tuResena':'escribirResena'))}</h3>
      <div class="elegir-estrellas" role="radiogroup" aria-label="${esc(tc('resenas'))}">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="e" value="${n}" ${r.mia?.estrellas===n?'checked':''} required><span aria-label="${esc(tc('estrellasDe',{n}))}">${icon('estrella')}</span></label>`).join('')}</div>
      <textarea name="texto" maxlength="1000" rows="3" placeholder="${esc(tc('resenaTexto'))}">${esc(r.mia?.texto||'')}</textarea><p class="error" hidden></p>
      <div class="acciones-perfil"><button class="primario">${esc(tc('publicar'))}</button>${r.mia?`<button type="button" class="texto peligro" data-borrar-resena>${esc(tc('borrar'))}</button>`:''}</div></form>`:
      `<a class="boton" href="#/cuenta" data-volver>${icon('estrella')}${esc(tc('entraResenar'))}</a>`}
    <ul class="lista-resenas">${r.lista.map(x=>`<li data-r="${esc(x.id)}"><div class="resena-cab">${caraDe(x.autor)}<span><b>${esc(x.autor?.nombre||'')}</b><small>${x.autor?.pais?esc(bandera(x.autor.pais))+' · ':''}${esc(hace(x.creado))}</small></span>${estrellas(x.estrellas,'chicas')}</div>
      ${x.texto?`<p>${esc(x.texto)}</p>`:''}
      ${x.respuesta?`<div class="respuesta"><b>${icon('t_negocio')}${esc(tc('respuestaNegocio'))}</b><p>${esc(x.respuesta)}</p></div>`:''}
      <div class="resena-pie">${r.soy_duenio?`<button type="button" class="texto" data-responder>${esc(tc('responder'))}</button>`:''}${!x.mio&&puedo?`<button type="button" class="texto" data-rep-resena>${esc(tc('reportar'))}</button>`:''}</div></li>`).join('')}</ul>`;
  sec.querySelector('[data-volver]')?.addEventListener('click',()=>sessionStorage.setItem('qh.volver',location.hash));
  const form=sec.querySelector('.form-resena');
  if(form)form.onsubmit=async e=>{
    e.preventDefault();const b=form.querySelector('.primario');b.disabled=true;
    try{pintarResenas(sec,f,await api('qh_resena_guardar',{p_codigo:f.codigo,p_estrellas:+form.elements.e.value,p_texto:form.elements.texto.value||null}));}
    catch(er){b.disabled=false;avisar(form,er);}
  };
  sec.querySelector('[data-borrar-resena]')?.addEventListener('click',async()=>{pintarResenas(sec,f,await api('qh_resena_borrar',{p_codigo:f.codigo}));});
  sec.querySelectorAll('[data-responder]').forEach(b=>b.onclick=()=>{
    const id=b.closest('li').dataset.r;
    const d=dialogo(tc('responder'),`<form class="form-solicitud"><textarea name="t" maxlength="800" rows="4" required></textarea><button class="primario">${esc(tc('responder'))}</button></form>`,'hoja');
    d.querySelector('form').onsubmit=async e=>{e.preventDefault();try{pintarResenas(sec,f,await api('qh_resena_responder',{p_id:id,p_texto:e.target.elements.t.value}));d.close();}catch(er){avisar(e.target,er);}};
  });
  sec.querySelectorAll('[data-rep-resena]').forEach(b=>b.onclick=()=>reportar(null,b.closest('li').dataset.r));
}

// ---------- Inicio: ofertas y novedades de los negocios ----------
export async function novedadesInicio(el){
  if(!el)return;
  try{
    const l=await api('qh_publico_novedades',{p_ciudad:null});
    if(!l.length||!el.isConnected)return;
    el.innerHTML=`<div class="seccion-titulo"><h2>${esc(tc('ofertas'))}</h2><a href="#/comunidad" class="enlace">${esc(tc('comunidad'))} ${icon('arrow')}</a></div>
      <div class="carril-novedades">${l.map(o=>`<a class="novedad" href="#/n/${esc(o.negocio.codigo)}">${o.path?medio(o.path,'','autoplay'):`<span class="sin-foto">${icon(o.negocio.categoria)}</span>`}
        <span class="novedad-cuerpo"><em class="etq-tipo">${esc(tc(o.tipo))}</em><b>${esc(o.titulo||o.texto||'')}</b>${o.ahora?`<strong>${esc(dinero(o.ahora).split(' (')[0])}</strong>`:''}<small>${esc(o.negocio.nombre)} · ${esc(o.negocio.ciudad||'')}</small></span></a>`).join('')}</div>`;
    el.hidden=false;
  }catch{}
}

// ---------- Sugerencias de @usuario al escribir (publicaciones, historias, comentarios, respuestas) ----------
// Escribes "@ma" y salen las personas de la comunidad: tocas una y queda "@mariobonilla " bien escrito,
// así la mención siempre le llega a la persona correcta.
(()=>{
  if(typeof document==='undefined'||window.__qhMenciones)return;window.__qhMenciones=true;
  const CAMPOS='textarea[name="texto"],textarea[name="t"],textarea[name="historia"],.form-comentar input[name="texto"],.hv-responder input[name="r"]';
  let caja=null,campo=null,lista=[],activo=0,espera=0,pedido=0;
  const cerrar=()=>{caja?.remove();caja=null;lista=[];};
  const fichaAntes=el=>{const v=el.value.slice(0,el.selectionStart??el.value.length);const m=/(^|[\s(])@([a-z0-9._]{2,24})$/i.exec(v);return m?{q:m[2],desde:v.length-m[2].length-1}:null;};
  const elegir=p=>{
    if(!campo||!p?.usuario)return;const f=fichaAntes(campo);if(!f)return cerrar();
    const fin=campo.selectionStart??campo.value.length,antes=campo.value.slice(0,f.desde),despues=campo.value.slice(fin);
    const pone='@'+p.usuario+' ';
    if(antes.length+pone.length+despues.length>(+campo.maxLength>0?+campo.maxLength:1e4))return cerrar();
    campo.value=antes+pone+despues;const pos=antes.length+pone.length;campo.setSelectionRange(pos,pos);
    campo.dispatchEvent(new Event('input',{bubbles:true}));cerrar();campo.focus();
  };
  const pintar=()=>{
    if(!lista.length||!campo)return cerrar();
    // Dentro de una ventana (<dialog>) va adentro: si no, queda detrás de la capa superior.
    const casa=campo.closest('dialog')||document.body;
    if(caja&&caja.parentElement!==casa)cerrar();
    if(!caja){caja=document.createElement('ul');caja.className='menciones-sug';caja.setAttribute('role','listbox');casa.append(caja);
      caja.addEventListener('pointerdown',e=>{const li=e.target.closest('li[data-i]');if(!li)return;e.preventDefault();elegir(lista[+li.dataset.i]);});}
    caja.innerHTML=lista.map((p,i)=>`<li data-i="${i}" role="option" aria-selected="${i===activo}" class="${i===activo?'activo':''}">${caraDe(p)}<span><b>@${esc(p.usuario)}</b><small>${esc(p.nombre||'')}</small></span></li>`).join('');
    const r=campo.getBoundingClientRect(),alto=Math.min(lista.length,5)*54+8,abajo=innerHeight-r.bottom;
    const base=casa===document.body?{left:0,top:0}:casa.getBoundingClientRect();
    caja.style.position=casa===document.body?'fixed':'absolute';
    caja.style.left=(Math.max(8,Math.min(r.left,innerWidth-308))-base.left)+'px';caja.style.width=Math.min(300,innerWidth-16)+'px';
    caja.style.top=((abajo>alto+12||abajo>r.top?r.bottom+6:Math.max(8,r.top-alto-6))-base.top+(casa.scrollTop||0))+'px';
  };
  const buscar=async q=>{
    const n=++pedido;
    try{const r=await api('qh_comunidad_buscar',{p_q:'@'+q});if(n!==pedido)return;lista=(Array.isArray(r)?r:[]).filter(p=>p.usuario).slice(0,6);activo=0;pintar();}
    catch{if(n===pedido)cerrar();}
  };
  document.addEventListener('input',e=>{
    const el=e.target;if(!(el instanceof HTMLElement)||!el.matches?.(CAMPOS))return;
    campo=el;const f=fichaAntes(el);clearTimeout(espera);
    if(!f)return cerrar();
    espera=setTimeout(()=>buscar(f.q.toLowerCase()),180);
  });
  document.addEventListener('keydown',e=>{
    if(!caja||e.target!==campo)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();activo=(activo+(e.key==='ArrowDown'?1:lista.length-1))%lista.length;pintar();}
    else if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();elegir(lista[activo]);}
    else if(e.key==='Escape'){e.preventDefault();cerrar();}
  },true);
  document.addEventListener('focusout',e=>{if(e.target===campo)setTimeout(()=>{if(document.activeElement!==campo)cerrar();},150);});
  addEventListener('hashchange',cerrar);addEventListener('resize',()=>caja&&pintar());
})();
