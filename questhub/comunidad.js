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
const {URL_API,LLAVE_PUBLICA}=await import(new URL('config.js',REGISTRO));
const demoApi=demo?(await import('./comunidad-demo.js')).demoApi:null;

// ---------- Utilidades ----------
async function api(nombre,args={}){
  if(demo)return demoApi(nombre,args);
  const r=await fetch(URL_API+'/rest/v1/rpc/'+nombre,{method:'POST',headers:{apikey:LLAVE_PUBLICA,Authorization:'Bearer '+(token()||LLAVE_PUBLICA),'Content-Type':'application/json'},body:JSON.stringify(args)});
  const d=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok)throw new Error(d?.message||'fallo');
  return d;
}
const fotoUrl=p=>!p?'':/^(https?:|blob:|assets\/)/.test(p)?p:URL_API+'/storage/v1/object/public/qh-historias/'+p.split('/').map(encodeURIComponent).join('/');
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
const fechaCorta=f=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'long'}).format(new Date(f));
const mensajeError=e=>tc({LIMITE:'limite',FOTO:'errFoto',PROPIO:'propio',USUARIO:'usuarioInvalido',USUARIO_TOMADO:'usuarioTomado',NO_EXISTE:'noVisible'}[e?.message]||'error');
function avisar(el,e){const p=el.querySelector('.error')||el.appendChild(Object.assign(document.createElement('p'),{className:'error'}));p.setAttribute('role','alert');p.textContent=mensajeError(e);p.hidden=false;}
const vacioCom=(ic,txt,extra='')=>`<div class="vacio vacio-com">${icon(ic)}<p>${esc(txt)}</p>${extra}</div>`;
const nombreIdioma=c=>IDIOMAS.find(([k])=>k===c)?.[1]||c;
const fueraDe=ruta=>!location.hash.startsWith(ruta);
// Aviso flotante corto (copiado, enviado...).
export function aviso(txt){
  document.querySelector('.toast')?.remove();
  const el=Object.assign(document.createElement('div'),{className:'toast',textContent:txt});el.setAttribute('role','status');
  document.body.append(el);setTimeout(()=>el.classList.add('fuera'),1800);setTimeout(()=>el.remove(),2300);
}
const vibrar=ms=>{try{navigator.vibrate?.(ms);}catch{}};
// Actividad (solo la ven las conexiones): en línea si estuvo en los últimos 5 minutos.
const enLinea=p=>!!p?.activo&&Date.now()-new Date(p.activo)<5*60000;
const actividad=p=>!p?.activo?'':enLinea(p)?`<span class="activo-txt en-linea">${esc(tc('enLinea'))}</span>`:`<span class="activo-txt">${esc(tc('activoHace',{t:hace(p.activo)}))}</span>`;

// Reduce la foto: lado mayor 1080 px, WebP (o JPEG), menos de 700 KB.
async function reducir(archivo){
  if(!archivo?.type?.startsWith('image/'))throw new Error('FOTO');
  const img=await createImageBitmap(archivo).catch(()=>{throw new Error('FOTO');});
  const k=Math.min(1,1080/Math.max(img.width,img.height)),cv=document.createElement('canvas');
  cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
  for(const q of [.82,.7,.58,.45]){
    let b=await new Promise(r=>cv.toBlob(r,'image/webp',q));
    if(!b||b.type!=='image/webp')b=await new Promise(r=>cv.toBlob(r,'image/jpeg',q));
    if(b&&b.size<700*1024)return b;
  }
  throw new Error('FOTO');
}
async function subir(archivo,prefijo=''){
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
  try{total?navigator.setAppBadge?.(total):navigator.clearAppBadge?.();}catch{}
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
export async function paginaNotificaciones(main){
  main.innerHTML='<div class="esqueleto"><div class="hueso grande"></div></div>';
  if(!demo&&!(await asegurarSesion()))return portada(main);
  let r;
  try{r=await api('qh_notificaciones');}catch(e){main.innerHTML=vacioCom('campana',mensajeError(e));return;}
  const enlace=x=>x.tipo==='solicitud'?'#/comunidad/solicitudes':x.tipo==='aceptada'?(x.quien?.id?'#/comunidad/p/'+x.quien.id:'#/comunidad/mensajes'):
    x.objeto==='post'?'#/comunidad/perfil':x.objeto==='pub'?'#/comunidad/negocio/'+encodeURIComponent(x.ref):x.objeto==='negocio'?'#/n/'+encodeURIComponent(x.ref):x.quien?.id?'#/comunidad/p/'+x.quien.id:'#/comunidad';
  const texto=x=>{
    const [e,txt]=x.tipo==='resena'?String(x.texto||'').split('|'):[null,x.texto];
    const n=`<b>${esc(x.quien?.nombre||tc('alguien'))}</b>`;
    return tc('n_'+x.tipo,{n:'\u0001',t:'\u0002',e:esc(e||'')}).split('\u0001').join(n).split('\u0002').join(esc(x.tipo==='respuesta'||x.tipo==='seguidor_negocio'?txt||'':String(txt||'').slice(0,90)))
      +(x.tipo==='resena'&&txt?` <q>${esc(txt.slice(0,90))}</q>`:'');
  };
  const icono={solicitud:'gente',aceptada:'ok',megusta_post:'corazon',megusta_pub:'corazon',comentario_post:'comentario',comentario_pub:'comentario',seguidor:'usuario',seguidor_negocio:'t_negocio',resena:'estrella',respuesta:'chat'};
  const fila=x=>`<li class="${x.nueva?'nueva':''}"><a href="${esc(enlace(x))}">
    <span class="notif-cara">${x.quien?caraDe(x.quien):`<span class="cc cc-neg">${icon('t_negocio')}</span>`}<i class="notif-ic n-${esc(x.tipo)}">${icon(icono[x.tipo]||'campana')}</i></span>
    <span class="notif-txt">${texto(x)} <time>${esc(hace(x.fecha))}</time></span>
    ${x.foto?`<img class="notif-foto" src="${esc(fotoUrl(x.foto))}" alt="" loading="lazy">`:x.tipo==='solicitud'?`<span class="boton chico">${esc(tc('verPerfil'))}</span>`:''}</a></li>`;
  const nuevas=r.lista.filter(x=>x.nueva),viejas=r.lista.filter(x=>!x.nueva);
  main.innerHTML=`<section class="lectura notificaciones"><h1>${esc(tc('notificaciones'))}</h1>
    ${+r.mensajes?`<a class="aviso-ubic" href="#/comunidad/mensajes">${icon('chat')}<span>${esc(tc('mensajesSinLeer',{n:+r.mensajes}))}</span>${icon('arrow')}</a>`:''}
    ${!r.lista.length?vacioCom('campana',tc('sinNotif'),`<a class="boton" href="#/comunidad">${esc(tc('comunidad'))}</a>`):''}
    ${nuevas.length?`<h2>${esc(tc('nuevas'))}</h2><ul class="lista-notif">${nuevas.map(fila).join('')}</ul>`:''}
    ${viejas.length?`<h2>${esc(tc('anteriores'))}</h2><ul class="lista-notif">${viejas.map(fila).join('')}</ul>`:''}</section>`;
  if(nuevas.length){api('qh_notificaciones_vistas').catch(()=>{});insignia.campana=0;insignia.antes=0;pintarInsignia();}
}

// ---------- Me gusta, comentarios y reportes (compartido) ----------
function barraSocial(objeto,o){
  return `<div class="social" data-objeto="${objeto}" data-id="${esc(o.id)}">
    <button type="button" class="s-gusta ${o.mio?'activo':''}" aria-pressed="${!!o.mio}" aria-label="${esc(tc('megusta'))}">${icon('corazon')}<span>${+o.megusta||0}</span></button>
    <button type="button" class="s-coment" aria-label="${esc(tc('comentarios'))}">${icon('comentario')}<span>${+o.comentarios||0}</span></button></div>`;
}
function activarSocial(raiz){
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
      const si=b.getAttribute('aria-pressed')!=='true',n=b.querySelector('span');if(si)vibrar(8);
      b.classList.toggle('activo',si);b.setAttribute('aria-pressed',si);n.textContent=+n.textContent+(si?1:-1);
      try{const r=await api('qh_megusta',{p_objeto:objeto,p_id:id,p_si:si});n.textContent=r.megusta;}catch{b.classList.toggle('activo',!si);b.setAttribute('aria-pressed',!si);}
    };
    s.querySelector('.s-coment').onclick=()=>abrirComentarios(objeto,id,s.querySelector('.s-coment span'));
  });
}
async function pedirSesion(){
  if(demo||usuario())return true;
  sessionStorage.setItem('qh.volver',location.hash);location.hash='#/cuenta';return false;
}
async function abrirComentarios(objeto,id,contador){
  const d=dialogo(tc('comentarios'),`<div class="comentarios"><div class="hueso linea"></div></div>
    ${demo||usuario()?`<form class="form-comentar"><input name="texto" maxlength="500" required placeholder="${esc(tc('comentar'))}" autocomplete="off"><button class="primario redondo" aria-label="${esc(tc('enviar'))}">${icon('enviar')}</button></form>`:
    `<a class="boton" href="#/cuenta">${t('entrar')}</a>`}`,'hoja');
  const lista=d.querySelector('.comentarios');
  const fila=c=>`<li data-c="${esc(c.id)}">${c.negocio?`<span class="cc cc-neg">${icon('t_negocio')}</span>`:caraDe(c.autor)}<div><b>${esc(c.autor?.nombre||'')}</b>${c.negocio?`<em class="etq-neg">${esc(tc('negocio'))}</em>`:arroba(c.autor)}
    <p>${esc(c.texto)}</p><small>${esc(hace(c.creado))}${c.mio?` · <button type="button" class="texto" data-borrar>${esc(tc('borrar'))}</button>`:''}</small></div></li>`;
  const pintar=l=>{lista.innerHTML=l.length?`<ul>${l.map(fila).join('')}</ul>`:`<p class="vacio-mini">${esc(tc('sinComentarios'))}</p>`;
    lista.querySelectorAll('[data-borrar]').forEach(b=>b.onclick=async()=>{const li=b.closest('li');await api('qh_comentario_borrar',{p_id:li.dataset.c}).catch(()=>{});li.remove();if(contador)contador.textContent=Math.max(0,+contador.textContent-1);});};
  try{pintar(await api('qh_comentarios_ver',{p_objeto:objeto,p_id:id}));}catch(e){lista.innerHTML=`<p class="error">${esc(mensajeError(e))}</p>`;}
  const f=d.querySelector('form');
  if(f)f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('button');b.disabled=true;
    try{const c=await api('qh_comentar',{p_objeto:objeto,p_id:id,p_texto:f.elements.texto.value});
      lista.querySelector('.vacio-mini')?.remove();if(!lista.querySelector('ul'))lista.innerHTML='<ul></ul>';
      lista.querySelector('ul').insertAdjacentHTML('beforeend',fila(c));f.reset();if(contador)contador.textContent=+contador.textContent+1;pintar(await api('qh_comentarios_ver',{p_objeto:objeto,p_id:id}));}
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
  let g=inicio,i=0,reloj=null;
  const d=dialogo(tc('historias'),`<div class="hv"><div class="hv-barras"></div><div class="hv-cab"></div><img class="hv-foto" alt=""><p class="hv-texto"></p>
    <button type="button" class="hv-ant" aria-label="${t('anterior')}"></button><button type="button" class="hv-sig" aria-label="${t('siguiente')}"></button><div class="hv-pie"></div></div>`,'pantalla historia-dialogo');
  const $=s=>d.querySelector(s);
  function mostrar(){
    clearTimeout(reloj);
    const grupo=grupos[g];if(!grupo)return d.close();
    const it=grupo.items[i];if(!it){g++;i=0;return mostrar();}
    $('.hv-barras').innerHTML=grupo.items.map((_,n)=>`<i class="${n<i?'vista':n===i?'actual':''}"></i>`).join('');
    const a=grupo.autor;
    $('.hv-cab').innerHTML=`${a.negocio?`<span class="cc cc-neg">${icon('t_negocio')}</span>`:caraDe(a)}<span><b>${esc(a.nombre)}</b><small>${esc(hace(it.creado))}</small></span>`;
    $('.hv-foto').src=fotoUrl(it.path);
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
    reloj=setTimeout(()=>{i++;mostrar();},6000);
  }
  $('.hv-sig').onclick=()=>{i++;mostrar();};
  $('.hv-ant').onclick=()=>{if(i>0)i--;else if(g>0){g--;i=0;}mostrar();};
  d.addEventListener('close',()=>clearTimeout(reloj));
  d.onkeydown=e=>{if(e.key==='ArrowRight')$('.hv-sig').click();if(e.key==='ArrowLeft')$('.hv-ant').click();};
  mostrar();
}

// ---------- Crear historia o publicación ----------
function crear(alListo){
  const d=dialogo(tc('publicar'),`<form class="form-solicitud crear-pub">
    <div class="tipo-pub" role="radiogroup">${[['historia','nuevaHistoria','reloj'],['post','nuevoPost','camara']].map(([k,l,ic],n)=>`<label><input type="radio" name="tipo" value="${k}" ${n?'':'checked'}><span>${icon(ic)}${esc(tc(l))}</span></label>`).join('')}</div>
    <label class="elegir-foto">${icon('camara')}<span>${esc(tc('elegirFoto'))}</span><input type="file" name="foto" accept="image/*" required hidden></label>
    <img class="vista-previa" alt="" hidden>
    <textarea name="texto" maxlength="500" rows="2" placeholder="${esc(tc('escribe'))}"></textarea>
    <p class="error" hidden></p><button class="primario">${esc(tc('publicar'))}</button></form>`,'hoja');
  const f=d.querySelector('form'),prev=f.querySelector('.vista-previa');
  f.elements.foto.onchange=()=>{const a=f.elements.foto.files[0];if(a){prev.src=URL.createObjectURL(a);prev.hidden=false;f.querySelector('.elegir-foto span').textContent=a.name.slice(0,40);}};
  f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('.primario');b.disabled=true;b.textContent=tc('subiendo');
    try{
      const ruta=await subir(f.elements.foto.files[0]);
      await api(f.elements.tipo.value==='post'?'qh_post_crear':'qh_historia_crear',{p_path:ruta,p_texto:f.elements.texto.value||null});
      d.close();alListo?.();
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
function tarjetaPub(o,{conNegocio=true}={}){
  const n=o.negocio;
  return `<article class="pub pub-${esc(o.tipo)}">
    ${conNegocio&&n?`<header class="pub-cab"><a href="#/n/${esc(n.codigo)}"><span class="cc cc-neg">${icon(n.categoria)}</span><span><b>${esc(n.nombre)}</b><small>${esc([cat(n.categoria),n.ciudad].filter(Boolean).join(' · '))} · ${esc(hace(o.creado))}</small></span></a>
      ${o.sigo===false?`<button type="button" class="texto seguir-mini" data-seguir-neg="${esc(n.codigo)}">${esc(tc('seguir'))}</button>`:''}</header>`:''}
    ${o.path?`<img class="pub-foto" src="${esc(fotoUrl(o.path))}" alt="" loading="lazy">`:''}
    <div class="pub-cuerpo"><span class="etq-tipo">${icon(o.tipo==='oferta'?'ticket':'chat')}${esc(tc(o.tipo))}</span>
      ${o.titulo?`<h3>${esc(o.titulo)}</h3>`:''}${o.texto?`<p>${esc(o.texto)}</p>`:''}${precio(o)}
      ${o.tipo==='oferta'?`<small class="vence">${esc(tc('hasta',{f:fechaCorta(o.vence)}))}</small>`:''}</div>
    ${barraSocial('pub',o)}</article>`;
}
function tarjetaPost(o){
  const a=o.autor||{};
  return `<article class="pub pub-post">
    <header class="pub-cab"><a href="#/comunidad/p/${esc(a.id)}">${caraDe(a)}<span><b>${esc(a.nombre)}</b><small>${a.usuario?'@'+esc(a.usuario)+' · ':''}${esc([o.zona,hace(o.creado)].filter(Boolean).join(' · '))}</small></span></a></header>
    ${o.path?`<img class="pub-foto" src="${esc(fotoUrl(o.path))}" alt="" loading="lazy">`:''}
    ${o.texto?`<div class="pub-cuerpo"><p>${esc(o.texto)}</p></div>`:''}
    ${barraSocial('post',o)}</article>`;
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
  try{yo=await api('qh_comunidad_yo');}catch(e){main.innerHTML=vacioCom('gente',mensajeError(e));return;}
  insignia.n=yo.activa?(+yo.pendientes||0)+(+yo.sin_leer||0):0;pintarInsignia();
  if(!yo.activa||vista==='ajustes')return ajustes(main,yo);
  if(vista==='p')return perfil(main,yo,decodeURIComponent(id||''));
  if(vista==='perfil')return perfil(main,yo,yo.id);
  if(vista==='chat')return chat(main,yo,id);
  return inicioComunidad(main,yo,['feed','cerca','solicitudes','mensajes'].includes(vista)?vista:'feed');
}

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

async function inicioComunidad(main,yo,pestana){
  const pest=[['feed','feed','casa',0],['cerca','cerca','pin',0],['solicitudes','solicitudes','gente',+yo.pendientes||0],['mensajes','mensajes','chat',+yo.sin_leer||0]];
  main.innerHTML=`<section class="comunidad">
    <div class="com-cab"><h1>${esc(tc('comunidad'))}</h1>
      <button type="button" class="redondo primario" data-crear aria-label="${esc(tc('publicar'))}">${icon('mas2')}</button>
      <a class="com-yo" href="#/comunidad/perfil" aria-label="${esc(tc('miPerfil'))}">${caraDe(yo)}</a></div>
    <form class="buscar-gente" role="search"><label>${icon('buscar')}<input type="search" name="q" maxlength="60" autocomplete="off" autocapitalize="none" placeholder="${esc(tc('buscarGente'))}" aria-label="${esc(tc('buscarGente'))}"></label></form>
    <div id="resultados-gente" hidden></div>
    <div id="com-cuerpo">
      <div class="historias-carril" aria-label="${esc(tc('historias'))}"><div class="hueso historia-hueso"></div></div>
      <nav class="com-pestanas" aria-label="${esc(tc('comunidad'))}">${pest.map(([k,l,ic,n])=>`<a href="#/comunidad/${k}" ${k===pestana?'aria-current="page"':''}>${esc(tc(l))}${n?`<i class="insignia">${n>9?'9+':n}</i>`:''}</a>`).join('')}</nav>
      <div id="com-lista"><div class="hueso grande"></div></div></div></section>`;
  const recargar=()=>dispatchEvent(new HashChangeEvent('hashchange'));
  main.querySelector('[data-crear]').onclick=()=>crear(recargar);
  buscadorGente(main);
  historiasCarril(main.querySelector('.historias-carril'),recargar);
  const lista=main.querySelector('#com-lista');
  try{
    if(pestana==='feed'){
      const [items,gente]=await Promise.all([api('qh_feed',{p_antes:null}),api('qh_comunidad_cerca',{p_zona:null}).catch(()=>[])]);
      const sug=gente.filter(p=>!p.conexion).slice(0,10);
      const carrusel=sug.length?`<section class="sugeridos"><h2>${esc(tc('sugeridos'))}</h2><div class="carril-sug">${sug.map(p=>`<article class="sug">
        <a href="#/comunidad/p/${esc(p.id)}">${caraDe(p,'grande')}<b>${esc(p.nombre)}</b>${arroba(p)}<small>${ubicacionDe(p)}</small></a>${botonConexion(p)}</article>`).join('')}</div></section>`:'';
      const tarjeta=o=>o.clase==='pub'?tarjetaPub(o):tarjetaPost(o);
      lista.innerHTML=items.length?`<div class="feed">${items.slice(0,2).map(tarjeta).join('')}${carrusel}${items.slice(2).map(tarjeta).join('')}<div class="feed-fin" aria-hidden="true"></div></div>`:
        carrusel+vacioCom('gente',tc('sinFeed'),`<a class="boton" href="#/comunidad/cerca">${esc(tc('cerca'))}</a>`);
      activarSocial(lista);activarSeguirNeg(lista);activarConexiones(lista,recargar);
      // Cargar más al llegar al final.
      const vistos=new Set(items.map(o=>o.clase+o.id));let antes=items.at(-1)?.creado,cargando=false,fin=items.length<10;
      const centinela=lista.querySelector('.feed-fin');
      if(centinela&&!fin&&'IntersectionObserver' in window){
        const obs=new IntersectionObserver(async([e])=>{
          if(!e.isIntersecting||cargando||fin)return;
          if(fueraDe('#/comunidad')){obs.disconnect();return;}
          cargando=true;centinela.classList.add('cargando');
          try{const mas=(await api('qh_feed',{p_antes:antes})).filter(o=>!vistos.has(o.clase+o.id));
            if(!mas.length){fin=true;obs.disconnect();}
            else{mas.forEach(o=>vistos.add(o.clase+o.id));antes=mas.at(-1).creado;
              const tmp=document.createElement('div');tmp.innerHTML=mas.map(tarjeta).join('');activarSocial(tmp);activarSeguirNeg(tmp);centinela.before(...tmp.children);}}
          catch{fin=true;}
          cargando=false;centinela.classList.remove('cargando');
        },{rootMargin:'600px'});
        obs.observe(centinela);
      }
      deslizarRecargar(main,recargar);
    }else if(pestana==='cerca'){
      const gente=await api('qh_comunidad_cerca',{p_zona:null});
      lista.innerHTML=(!yo.con_ubicacion&&!yo.zona?`<a class="aviso-ubic" href="#/comunidad/ajustes">${icon('pin')}<span>${esc(tc('usarUbicacion'))}</span>${icon('arrow')}</a>`:'')+
        (gente.length?`<div class="personas">${gente.map(tarjetaPersona).join('')}</div>`:vacioCom('pin',tc('sinCerca')));
      activarConexiones(lista,recargar);
    }else if(pestana==='solicitudes'){
      const c=await api('qh_conexiones_mias');
      const fila=(p,botones)=>`<li class="fila-persona"><a href="#/comunidad/p/${esc(p.id)}">${caraDe(p)}<span><b>${esc(p.nombre)}</b>${arroba(p)}${p.mensaje?`<em>${esc(p.mensaje)}</em>`:`<small>${ubicacionDe(p)}</small>`}</span></a><div>${botones}</div></li>`;
      lista.innerHTML=(c.recibidas.length?`<h2>${esc(tc('recibidas'))}</h2><ul class="filas-personas">${c.recibidas.map(p=>fila(p,`<button type="button" class="primario" data-aceptar="${esc(p.conexion.id)}">${esc(tc('aceptar'))}</button><button type="button" class="boton" data-rechazar="${esc(p.conexion.id)}">${esc(tc('rechazar'))}</button>`)).join('')}</ul>`:vacioCom('gente',tc('sinSolicitudes')))+
        (c.enviadas.length?`<h2>${esc(tc('enviadas'))}</h2><ul class="filas-personas">${c.enviadas.map(p=>fila(p,`<button type="button" class="boton" data-cancelar="${esc(p.conexion.id)}">${esc(tc('quitar'))}</button>`)).join('')}</ul>`:'');
      activarConexiones(lista,recargar);
    }else{
      const {amigos}=await api('qh_conexiones_mias');
      lista.innerHTML=amigos.length?`<ul class="filas-personas chats">${amigos.map(p=>`<li><a class="fila-chat" href="#/comunidad/chat/${esc(p.conexion.id)}">${caraDe(p)}<span><b>${esc(p.nombre)}</b><small>${p.ultimo?esc(p.ultimo.texto):arroba(p)}</small></span>${p.ultimo?`<time>${esc(hace(p.ultimo.creado))}</time>`:''}${p.sin_leer?`<i class="insignia">${+p.sin_leer}</i>`:''}</a></li>`).join('')}</ul>`:vacioCom('chat',tc('sinMensajes'),`<a class="boton" href="#/comunidad/cerca">${esc(tc('cerca'))}</a>`);
    }
  }catch(e){lista.innerHTML=vacioCom('gente',mensajeError(e));}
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
function buscadorGente(main){
  const f=main.querySelector('.buscar-gente'),caja=main.querySelector('#resultados-gente'),cuerpo=main.querySelector('#com-cuerpo');
  let espera,ultimo='';
  const buscar=async()=>{
    const q=f.elements.q.value.trim();
    if(q===ultimo)return;ultimo=q;
    if(q.replace(/^@/,'').length<2){caja.hidden=true;cuerpo.hidden=false;return;}
    caja.hidden=false;cuerpo.hidden=true;caja.innerHTML='<div class="hueso linea"></div>';
    try{const r=await api('qh_comunidad_buscar',{p_q:q});if(q!==ultimo)return;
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
      ${mio?`<a class="redondo boton" href="#/comunidad/ajustes" aria-label="${esc(tc('ajustes'))}">${icon('editar')}</a>`:`<button type="button" class="redondo" data-opciones aria-label="${esc(t('mas'))}">${icon('mas')}</button>`}</div>
    <header class="perfil-com">
      <button type="button" class="perfil-cara" ${p.historias?'data-historias':''} ${p.historias?'':'disabled'}>${caraDe(p,'grande'+(p.historias?' con-historia':''))}</button>
      <div class="perfil-cifras">${[[datos.posts.length,'posts'],[datos.seguidores,'seguidores'],[p.conexiones||0,'conexiones']].map(([n,k])=>`<span><b>${+n||0}</b><small>${esc(tc(k))}</small></span>`).join('')}</div>
    </header>
    <h1>${esc(p.nombre)}</h1>${arroba(p)}
    <p class="perfil-donde">${ubicacionDe(p)}${p.activo?' · '+actividad(p):''}</p>
    ${p.bio?`<p class="perfil-bio">${esc(p.bio)}</p>`:''}
    ${p.idiomas?.length||p.intereses?.length?`<ul class="chips-mini">${(p.idiomas||[]).map(c=>`<li>${icon('traducir')}${esc(nombreIdioma(c))}</li>`).join('')}${(p.intereses||[]).map(k=>`<li>${icon(k)}${esc(cat(k))}</li>`).join('')}</ul>`:''}
    ${p.instagram?`<a class="chip ig" target="_blank" rel="noopener" href="https://instagram.com/${encodeURIComponent(p.instagram)}">${icon('arroba')}${esc(p.instagram)}</a>`:''}
    <div class="persona-acciones perfil-acciones">${mio?`<a class="boton" href="#/comunidad/ajustes">${icon('editar')}${esc(tc('ajustes'))}</a><button type="button" class="primario" data-crear>${icon('mas2')}${esc(tc('publicar'))}</button><button type="button" class="boton" data-compartir aria-label="${esc(tc('compartirPerfil'))}">${icon('compartir')}</button>`:
      `<button type="button" class="${datos.sigo?'boton':'primario'}" data-seguir aria-pressed="${!!datos.sigo}">${esc(tc(datos.sigo?'siguiendo':'seguir'))}</button>${botonConexion(p)}`}</div>
    <h2 class="titulo-posts">${icon('camara')} ${esc(tc('posts'))}</h2>
    ${datos.posts.length?`<div class="rejilla-posts">${datos.posts.map((o,n)=>`<button type="button" data-post="${n}"><img src="${esc(fotoUrl(o.path))}" alt="" loading="lazy"></button>`).join('')}</div>`:vacioCom('camara',tc('sinPosts'))}
  </section>`;
  const recargar=()=>dispatchEvent(new HashChangeEvent('hashchange'));
  main.querySelector('[data-crear]')?.addEventListener('click',()=>crear(recargar));
  main.querySelector('[data-compartir]')?.addEventListener('click',async()=>{
    const url=location.origin+location.pathname+'#/comunidad/p/@'+encodeURIComponent(p.usuario||'');
    try{if(navigator.share){await navigator.share({title:tc('miPerfilQH'),text:'@'+p.usuario,url});return;}await navigator.clipboard.writeText(url);aviso(tc('enlaceCopiado'));}
    catch(e){if(e.name!=='AbortError')aviso(url);}
  });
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
    const d=dialogo(p.nombre,`<div class="lineas"><button type="button" class="fila-mas" data-rep>${icon('bandera')}<span>${esc(tc('reportar'))}</span></button><button type="button" class="fila-mas peligro" data-bloq>${icon('bloquear')}<span>${esc(tc('bloquear'))}</span></button>
      ${p.conexion?.estado==='aceptada'?`<button type="button" class="fila-mas" data-quitar>${icon('quitar')}<span>${esc(tc('quitar'))} · ${esc(tc('conectados'))}</span></button>`:''}</div>`,'hoja');
    d.querySelector('[data-rep]').onclick=()=>{d.close();reportar(p.id);};
    d.querySelector('[data-bloq]').onclick=()=>{d.close();bloquear(p.id);};
    d.querySelector('[data-quitar]')?.addEventListener('click',async()=>{await api('qh_conexion_quitar',{p_id:p.conexion.id}).catch(()=>{});d.close();recargar();});
  });
  main.querySelectorAll('[data-post]').forEach(b=>b.onclick=()=>{
    const o={...datos.posts[+b.dataset.post],autor:p};
    const d=dialogo(p.nombre,`<div class="post-abierto">${tarjetaPost(o)}${mio?`<button type="button" class="texto peligro" data-borrar>${esc(tc('borrar'))}</button>`:''}</div>`,'hoja post-dialogo');
    activarSocial(d);
    d.querySelector('[data-borrar]')?.addEventListener('click',async()=>{await api('qh_historia_borrar',{p_id:o.id}).catch(()=>{});d.close();recargar();});
  });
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
  let neg,pubs;
  try{[neg,pubs]=await Promise.all([api('qh_mis_negocios').then(l=>l.find(n=>n.codigo===codigo)),api('qh_negocio_mis_publicaciones',{p_codigo:codigo})]);}
  catch(e){main.innerHTML=vacioCom('t_negocio',mensajeError(e));return;}
  if(!neg){main.innerHTML=vacioCom('t_negocio',tc('sinNegocios'));return;}
  const manana=new Date(Date.now()+864e5).toISOString().slice(0,10),max=new Date(Date.now()+89*864e5).toISOString().slice(0,10);
  main.innerHTML=`<section class="lectura com-negocio">
    <a class="enlace" href="${unico?'#/cuenta':'#/comunidad/negocios'}">${icon('back')} ${esc(unico?t('cuenta'):tc('misNegocios'))}</a>
    <h1>${esc(neg.nombre)}</h1><p>${esc([cat(neg.categoria),neg.ciudad].filter(Boolean).join(' · '))} · <a href="#/n/${esc(codigo)}">${esc(tc('verNegocio'))}</a></p>
    <form class="form-solicitud publicar-negocio" id="f-pub"><h2>${esc(tc('publicarNegocio'))}</h2>
      <div class="tipo-pub tres" role="radiogroup" aria-label="${esc(tc('tipoPub'))}">${[['oferta','ticket','dOferta'],['nota','chat','dNota'],['historia','reloj','dHistoria']].map(([k,ic,dk],n)=>`<label><input type="radio" name="tipo" value="${k}" ${n?'':'checked'}><span>${icon(ic)}<b>${esc(tc(k))}</b><small>${esc(tc(dk))}</small></span></label>`).join('')}</div>
      <label class="elegir-foto">${icon('camara')}<span>${esc(tc('elegirFoto'))}</span><input type="file" name="foto" accept="image/*" hidden></label><img class="vista-previa" alt="" hidden>
      <label data-para="oferta">${esc(tc('titulo'))}<input name="titulo" maxlength="80"></label>
      <label data-para="oferta nota">${esc(tc('escribe'))}<textarea name="texto" maxlength="500" rows="3"></textarea></label>
      <div class="par" data-para="oferta"><label>${esc(tc('antes'))}<input name="antes" inputmode="numeric" placeholder="40000"></label><label>${esc(tc('ahora'))}<input name="ahora" inputmode="numeric" placeholder="20000"></label></div>
      <label data-para="oferta">${esc(tc('validaHasta'))}<input type="date" name="vence" min="${manana}" max="${max}"></label>
      <p class="error" hidden></p><button class="primario">${esc(tc('publicar'))}</button></form>
    <h2>${esc(tc('activas'))} <small>${pubs.length}</small></h2>
    ${pubs.length?`<div class="mis-pubs">${pubs.map(o=>`<article class="mi-pub">${o.path?`<img src="${esc(fotoUrl(o.path))}" alt="" loading="lazy">`:`<span class="sin-foto">${icon(o.tipo==='oferta'?'ticket':'chat')}</span>`}
      <div><span class="etq-tipo">${esc(tc(o.tipo))}</span><b>${esc(o.titulo||o.texto||'')}</b><small>${esc(tc('hasta',{f:fechaCorta(o.vence)}))} · ${+o.vistas||0} ${esc(tc('vistas'))} · ${+o.megusta||0} ${icon('corazon')} · ${+o.comentarios||0} ${icon('comentario')}</small></div>
      <button type="button" class="redondo" data-ver="${esc(o.id)}" aria-label="${esc(tc('comentarios'))}">${icon('comentario')}</button><button type="button" class="redondo" data-quitar="${esc(o.id)}" aria-label="${esc(tc('quitar'))}">${icon('quitar')}</button></article>`).join('')}</div>`:''}
  </section>`;
  const f=main.querySelector('#f-pub'),prev=f.querySelector('.vista-previa');
  const tipo=()=>f.elements.tipo.value;
  const mostrar=()=>f.querySelectorAll('[data-para]').forEach(x=>x.hidden=!x.dataset.para.split(' ').includes(tipo()));
  f.querySelectorAll('[name=tipo]').forEach(x=>x.onchange=mostrar);mostrar();
  f.elements.foto.onchange=()=>{const a=f.elements.foto.files[0];if(a){prev.src=URL.createObjectURL(a);prev.hidden=false;}};
  f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector('.primario');b.disabled=true;b.textContent=tc('subiendo');
    try{
      const archivo=f.elements.foto.files[0];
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
      <div class="carril-novedades">${l.map(o=>`<a class="novedad" href="#/n/${esc(o.negocio.codigo)}">${o.path?`<img src="${esc(fotoUrl(o.path))}" alt="" loading="lazy">`:`<span class="sin-foto">${icon(o.negocio.categoria)}</span>`}
        <span class="novedad-cuerpo"><em class="etq-tipo">${esc(tc(o.tipo))}</em><b>${esc(o.titulo||o.texto||'')}</b>${o.ahora?`<strong>${esc(dinero(o.ahora).split(' (')[0])}</strong>`:''}<small>${esc(o.negocio.nombre)} · ${esc(o.negocio.ciudad||'')}</small></span></a>`).join('')}</div>`;
    el.hidden=false;
  }catch{}
}
