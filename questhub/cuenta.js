import {logoViajero} from './marca.js';
// Cuentas de turistas: Google, Facebook, celular (SMS) o correo, con Supabase Auth.
// Los botones aparecen solo para los métodos que estén activados en Supabase.
import {REGISTRO} from './config.js';
import {idioma,t,cat,CATEGORIAS,locale} from './idiomas.js';
import {demo,quester} from './datos.js';
import {esc,icon,dialogo} from './interfaz.js';
import {favoritos,reemplazarFavoritos} from './extras.js';
import {AVATARES,avatarSVG,esAvatar} from './avatares.js';
import {tc} from './comunidad-textos.js';
import {tf} from './configuracion-textos.js';
const {URL_API,LLAVE_PUBLICA} = await import(new URL('config.js', REGISTRO));
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
const REF=new URL(URL_API).hostname.split('.')[0];

let cliente=null, sesion=null, perfil=null, ajustes=null;
export const usuario=()=>sesion?.user||null;
export const datosPerfil=()=>perfil;
export const token=()=>sesion?.access_token||null;
window.qhToken=token;

async function conectar(){
  if(cliente)return cliente;
  const {createClient}=await import(LIB);
  cliente=createClient(URL_API,LLAVE_PUBLICA,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'sb-'+REF+'-auth-token'}});
  cliente.auth.onAuthStateChange((evento,s)=>{
    const antes=sesion?.user?.id;sesion=s;
    if(evento==='PASSWORD_RECOVERY'){sessionStorage.setItem('qh.recuperar','1');location.hash='#/configuracion/seguridad';}
    if(evento==='SIGNED_OUT'){perfil=null;avisar();}
    else if(s&&s.user.id!==antes)alEntrar();
  });
  const {data}=await cliente.auth.getSession();sesion=data.session;
  return cliente;
}
const avisar=()=>dispatchEvent(new CustomEvent('qh:cuenta'));

// ---------- Foto de perfil o avatar ----------
// Se guardan en los datos de la cuenta (user_metadata): qh_avatar = id del avatar, qh_foto = foto propia reducida a 128 px.
const metaCuenta=()=>sesion?.user?.user_metadata||{};
const inicialesDe=p=>(p?.nombre||sesion?.user?.email||'').trim().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()||'Q';
export function caraPerfil(p=perfil){
  const m=metaCuenta();
  if(typeof m.qh_foto==='string'&&/^data:image\/(webp|jpeg|png);base64,/.test(m.qh_foto))return `<img class="cara" src="${esc(m.qh_foto)}" alt="">`;
  if(esAvatar(m.qh_avatar))return `<span class="cara">${avatarSVG(m.qh_avatar)}</span>`;
  if(p?.foto)return `<img class="cara" src="${esc(p.foto)}" alt="" referrerpolicy="no-referrer">`;
  return `<span class="iniciales">${esc(inicialesDe(p))}</span>`;
}
async function guardarCara(datos){
  const {data,error}=await cliente.auth.updateUser({data:datos});if(error)throw error;
  if(data?.user&&sesion)sesion={...sesion,user:data.user};
  // La comunidad ve la misma cara: se copia a la base (avatar o foto de 128 px).
  if(!demo)rpc('qh_turista_cara',{p_cara:datos.qh_foto||datos.qh_avatar||null}).catch(()=>{});
  avisar();
}
// Para la comunidad: abre la sesión guardada si existe y devuelve el usuario.
export async function asegurarSesion(){
  if(!sesion&&localStorage.getItem('sb-'+REF+'-auth-token')){await conectar();if(sesion&&!perfil)await alEntrar();}
  return usuario();
}
export const caraCuenta=()=>{const m=metaCuenta();return m.qh_foto||m.qh_avatar||null;};
// ---------- Para Configuración ----------
export const proveedores=()=>{const a=sesion?.user?.app_metadata||{};return [...new Set([...(a.providers||[]),a.provider].filter(Boolean))];};
export async function salir(global=false){
  await conectar();await cliente.auth.signOut(global?{scope:'global'}:undefined).catch(()=>cliente.auth.signOut({scope:'local'}));
  sesion=null;perfil=null;avisar();
}
export async function cambiarClave(clave){
  await conectar();const {error}=await cliente.auth.updateUser({password:clave});if(error)throw error;
}
export async function eliminarCuenta(){
  await conectar();await rpc('qh_turista_borrar');await cliente.auth.signOut({scope:'local'}).catch(()=>{});sesion=null;perfil=null;avisar();
}
export const abrirCara=()=>elegirCara();
// Recorta al centro y reduce a 128x128 para que pese poco (unos 4-8 KB).
async function reducirFoto(archivo){
  if(!archivo.type.startsWith('image/'))throw new Error('FOTO');
  const img=await createImageBitmap(archivo).catch(()=>{throw new Error('FOTO');});
  const lado=Math.min(img.width,img.height),cv=document.createElement('canvas');cv.width=cv.height=128;
  cv.getContext('2d').drawImage(img,(img.width-lado)/2,(img.height-lado)/2,lado,lado,0,0,128,128);
  for(const q of [.8,.65,.5]){
    let url=cv.toDataURL('image/webp',q);if(!url.startsWith('data:image/webp'))url=cv.toDataURL('image/jpeg',q);
    if(url.length<12000)return url;
  }
  throw new Error('FOTO');
}
function elegirCara(){
  const m=metaCuenta(),actual=m.qh_foto?'foto':m.qh_avatar||'';
  const d=dialogo(t('fotoPerfil'),`<div class="elegir-cara">
    <div class="cara-actual">${caraPerfil()}</div>
    <div class="acciones-perfil"><label class="boton primario subir-foto">${icon('camara')}${t('subirFoto')}<input type="file" accept="image/*" hidden></label>
      ${actual?`<button type="button" class="boton" data-quitar>${icon('quitar')}${t('quitarFoto')}</button>`:''}</div>
    <h3>${t('elegirAvatar')}</h3>
    <div class="avatares">${AVATARES.map((a,i)=>`<button type="button" data-avatar="${a.id}" aria-label="${esc(t('avatar'))} ${i+1}" ${actual===a.id?'aria-current="true"':''}>${avatarSVG(a.id)}</button>`).join('')}</div>
    <p class="error" hidden role="alert"></p></div>`,'hoja dialogo-cara');
  const err=d.querySelector('.error');
  const hacer=async(fn)=>{err.hidden=true;d.classList.add('guardando');
    try{await fn();d.close();document.querySelectorAll('.cambiar-cara').forEach(b=>{b.firstElementChild.outerHTML=caraPerfil();});}catch(e){console.warn('[qh] foto',e);err.textContent=t(e.message==='FOTO'?'errFoto':'errorCuenta');err.hidden=false;}
    finally{d.classList.remove('guardando');}};
  d.querySelectorAll('[data-avatar]').forEach(b=>b.onclick=()=>hacer(()=>guardarCara({qh_avatar:b.dataset.avatar,qh_foto:null})));
  d.querySelector('input[type=file]').onchange=e=>{const f=e.target.files?.[0];if(f)hacer(async()=>guardarCara({qh_foto:await reducirFoto(f),qh_avatar:null}));};
  d.querySelector('[data-quitar]')?.addEventListener('click',()=>hacer(()=>guardarCara({qh_foto:null,qh_avatar:null})));
}

// Al abrir la app solo se carga la librería si ya hay sesión o si se vuelve de Google/Facebook.
export async function iniciar(){
  const vuelta=new URLSearchParams(location.search).has('code');
  if(!vuelta&&!localStorage.getItem('sb-'+REF+'-auth-token'))return;
  try{
    await conectar();
    if(vuelta){
      // Limpia ?code= de la barra y vuelve a la pantalla donde estaba.
      const p=new URLSearchParams(location.search);p.delete('code');p.delete('state');
      const volver=sessionStorage.getItem('qh.volver')||'#/cuenta';sessionStorage.removeItem('qh.volver');
      history.replaceState(null,'',location.pathname+(p.toString()?'?'+p:'')+volver);
      dispatchEvent(new HashChangeEvent('hashchange'));
    }
    if(sesion)await alEntrar();
  }catch(e){console.warn('[qh] cuenta',e);}
}

async function rpc(nombre,cuerpo={}){
  const {data,error}=await cliente.rpc(nombre,cuerpo);
  if(error)throw new Error(error.message||'fallo');
  return data;
}
let entrando=null;
function alEntrar(){
  if(entrando)return entrando;
  entrando=(async()=>{
    try{
      perfil=await rpc('qh_turista_yo');
      // Primera vez: guarda idioma, moneda, quester y de dónde llegó.
      if(!perfil.idioma){
        perfil=await rpc('qh_turista_guardar',{p:{idioma,moneda:localStorage.getItem('qh.publico.moneda')||'auto',quester:quester(),
          visitante:localStorage.getItem('qh.publico.visitante'),origen:document.referrer?new URL(document.referrer).hostname:'directo',
          dispositivo:navigator.userAgent.slice(0,120)}}).then(p=>({...perfil,...p}));
      }
      const cara=metaCuenta().qh_foto||metaCuenta().qh_avatar;
      if(!demo&&cara&&!sessionStorage.getItem('qh.caraSync')){sessionStorage.setItem('qh.caraSync','1');rpc('qh_turista_cara',{p_cara:cara}).catch(()=>{});}
      if(!demo){
        // Une los guardados del celular con los de la cuenta.
        const lista=await rpc('qh_turista_guardados',{p_agregar:favoritos().map(f=>f.codigo),p_quitar:null});
        reemplazarFavoritos(lista);
      }
    }catch(e){
      console.warn('[qh] perfil',e);
      if(e.message==='BLOQUEADO'){await cliente.auth.signOut();}
    }finally{entrando=null;avisar();}
  })();
  return entrando;
}
// Cuando el turista toca el corazón con sesión abierta, también se guarda en la cuenta.
addEventListener('qh:favorito',e=>{
  if(!sesion||demo)return;
  const {codigo,si}=e.detail;
  rpc('qh_turista_guardados',si?{p_agregar:[codigo],p_quitar:null}:{p_agregar:null,p_quitar:codigo}).catch(()=>{});
});

// Facebook queda oculto hasta que Meta apruebe la app (modo activo). Para probarlo: ?fb=1
const FACEBOOK_LISTO=false||new URLSearchParams(location.search).has('fb');
async function metodos(){
  if(ajustes)return ajustes;
  try{ajustes=await fetch(URL_API+'/auth/v1/settings',{headers:{apikey:LLAVE_PUBLICA}}).then(r=>r.json());}catch{ajustes={external:{}};}
  return ajustes;
}

// ---------- Pantalla "Mi cuenta" ----------
const logoGoogle='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
const logoFacebook='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v2.9h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"/></svg>';

function pantallaEntrar(main,m){
  const ext=m.external||{};
  const botones=[
    ext.google&&`<button type="button" class="entrar-con google" data-prov="google">${logoGoogle}<span>${t('conGoogle')}</span></button>`,
    ext.facebook&&FACEBOOK_LISTO&&`<button type="button" class="entrar-con facebook" data-prov="facebook">${logoFacebook}<span>${t('conFacebook')}</span></button>`,
    ext.phone&&`<button type="button" class="entrar-con" data-metodo="celular">${icon('telefono')}<span>${t('conCelular')}</span></button>`,
    ext.email&&m.mailer_autoconfirm&&`<button type="button" class="entrar-con" data-metodo="correo">${icon('correo')}<span>${t('conCorreo')}</span></button>`].filter(Boolean);
  main.innerHTML=`<section class="cuenta-entrar">
    <span class="qh-logo3d cuenta-logo"></span>
    <h1>${t('crearCuenta')}</h1><p>${t('cuentaTexto')}</p>
    <ul class="chips-tipo para-todos" aria-label="${esc(t('paraTodos'))}">${TIPOS.map(k=>`<li>${icon('t_'+k)}${t('t_'+k)}</li>`).join('')}</ul>
    <ul class="ventajas">${['ventaja1','ventaja2','ventaja3'].map(k=>`<li>${icon('ok')}<span>${t(k)}</span></li>`).join('')}</ul>
    ${botones.length?`<div class="botones-entrar">${botones.join('')}</div>`:`<p class="aviso">${t('sinMetodos')}</p>`}
    <div id="metodo"></div>
    <p class="legal">${t('alContinuar')} <a href="#/terminos">${t('terminos')}</a> · <a href="#/privacidad">${t('privacidad')}</a></p></section>`;
  logoViajero(main.querySelector('.cuenta-logo'));
  main.querySelectorAll('[data-prov]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{
      await conectar();
      sessionStorage.setItem('qh.volver',location.hash||'#/cuenta');
      const volverA=location.origin+location.pathname+(demo?'?demo=1':'');
      const {error}=await cliente.auth.signInWithOAuth({provider:b.dataset.prov,options:{redirectTo:volverA,queryParams:b.dataset.prov==='google'?{prompt:'select_account'}:undefined}});
      if(error)throw error;
    }catch(e){b.disabled=false;mostrarError(main,e);}
  });
  main.querySelectorAll('[data-metodo]').forEach(b=>b.onclick=()=>{
    main.querySelectorAll('[data-metodo]').forEach(x=>x.classList.toggle('activo',x===b));
    (b.dataset.metodo==='celular'?formCelular:formCorreo)(main.querySelector('#metodo'),m);
  });
}
function mostrarError(main,e){
  const caja=main.querySelector('#metodo');
  const msj={CLAVE:'errClave',CODIGO:'errCodigo',CORREO_EXISTE:'errCorreoExiste',CREDENCIALES:'errCredenciales'}[e.code||e.message]||'errorCuenta';
  caja.querySelector('.error')?.remove();
  caja.insertAdjacentHTML('afterbegin',`<p class="error" role="alert">${t(msj)}</p>`);
}
const codigoError=e=>{
  const s=String(e?.message||'').toLowerCase();
  if(s.includes('invalid login'))return 'CREDENCIALES';
  if(s.includes('already registered')||s.includes('already been registered'))return 'CORREO_EXISTE';
  if(s.includes('password'))return 'CLAVE';
  if(s.includes('token')||s.includes('otp')||s.includes('expired'))return 'CODIGO';
  return 'fallo';
};
function formCelular(caja){
  caja.innerHTML=`<form class="form-solicitud" id="f-cel"><label>${t('celular')}<input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="+57 300 000 0000" required></label>
    <button class="primario" type="submit">${t('enviarCodigo')}</button></form>`;
  caja.querySelector('form').onsubmit=async e=>{
    e.preventDefault();const f=e.target,btn=f.querySelector('button');
    const tel='+'+f.elements.tel.value.replace(/\D/g,'');
    if(tel.length<9)return mostrarError(caja.parentElement,{message:'fallo'});
    btn.disabled=true;
    try{
      await conectar();
      const {error}=await cliente.auth.signInWithOtp({phone:tel});if(error)throw error;
      caja.innerHTML=`<form class="form-solicitud"><p>${t('codigoEnviado',{n:esc(tel)})}</p><label>${t('codigoSms')}<input name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="8" required></label>
        <button class="primario" type="submit">${t('verificar')}</button></form>`;
      caja.querySelector('form').onsubmit=async ev=>{
        ev.preventDefault();const b2=ev.target.querySelector('button');b2.disabled=true;
        const {error:er}=await cliente.auth.verifyOtp({phone:tel,token:ev.target.elements.codigo.value.trim(),type:'sms'});
        if(er){b2.disabled=false;mostrarError(caja.parentElement,{message:codigoError(er)});}
      };
    }catch(er){btn.disabled=false;mostrarError(caja.parentElement,{message:codigoError(er)});}
  };
}
// Correos mal escritos más comunes (gmial.com, hotmal.com...).
const DOMINIOS=['gmail.com','hotmail.com','outlook.com','yahoo.com','icloud.com','live.com','hotmail.es','yahoo.es','outlook.es','protonmail.com'];
function distancia(a,b){const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let prev=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t;}}return m[b.length];}
export function sugerirCorreo(correo){
  const [u,d]=String(correo).trim().toLowerCase().split('@');if(!u||!d||DOMINIOS.includes(d))return '';
  const mejor=DOMINIOS.map(x=>[x,distancia(d,x)]).sort((a,b)=>a[1]-b[1])[0];
  return mejor&&mejor[1]>0&&mejor[1]<=2?u+'@'+mejor[0]:'';
}
export function nivelClave(c){
  if(!c)return 0;let p=0;
  if(c.length>=8)p++;if(c.length>=12)p++;
  if(/[a-z]/.test(c)&&/[A-Z]/.test(c))p++;if(/\d/.test(c))p++;if(/[^A-Za-z0-9]/.test(c))p++;
  if(/^(.)\1+$/.test(c)||/^(12345678|password|contrase|qwerty|11111111)/i.test(c))p=1;
  return c.length<8?1:p<=2?1:p<=3?2:3;
}
function ayudasCorreo(caja,nuevo){
  const f=caja.querySelector('form'),correo=f.elements.email,sug=f.querySelector('.sugerencia-correo');
  const revisar=()=>{const s=sugerirCorreo(correo.value);sug.hidden=!s;if(s)sug.innerHTML=`${esc(tf('quisisteDecir'))} <button type="button" class="texto" data-usar-correo>${esc(s)}</button>`;};
  correo.addEventListener('blur',revisar);
  sug.addEventListener('click',e=>{if(!e.target.closest('[data-usar-correo]'))return;correo.value=e.target.textContent;sug.hidden=true;f.elements.clave.focus();});
  f.querySelector('[data-ver-clave]').onclick=e=>{const b=e.currentTarget,ver=f.elements.clave.type==='password';f.elements.clave.type=ver?'text':'password';b.setAttribute('aria-pressed',ver);b.setAttribute('aria-label',tf(ver?'ocultarClave':'verClave'));};
  const fuerza=f.querySelector('.fuerza-clave');
  if(fuerza)f.elements.clave.addEventListener('input',()=>{const n=nivelClave(f.elements.clave.value);fuerza.dataset.nivel=n;fuerza.querySelector('small').textContent=n?tf(['','claveDebil','claveMedia','claveFuerte'][n]):'';});
  f.querySelector('[data-olvide]')?.addEventListener('click',async e=>{
    const b=e.currentTarget,email=correo.value.trim();
    if(!correo.checkValidity()||!email){correo.focus();correo.reportValidity();return;}
    b.disabled=true;
    try{await conectar();const {error}=await cliente.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});if(error)throw error;
      caja.innerHTML=`<p class="aviso-ok">${icon('correo')}<span>${esc(tf('enlaceClaveEnviado'))}</span></p>`;}
    catch(er){b.disabled=false;mostrarError(caja.parentElement,{message:codigoError(er)});}
  });
}
function formCorreo(caja,m,nuevo=true){
  caja.innerHTML=`<form class="form-solicitud" id="f-correo">
    ${nuevo?`<label>${t('nombreCompleto')}<input name="nombre" autocomplete="name" maxlength="120" required></label>`:''}
    <label>${t('correo')}<input name="email" type="email" autocomplete="email" required></label>
    <p class="sugerencia-correo" hidden></p>
    <label>${t('clave')}<span class="campo-clave"><input name="clave" type="password" autocomplete="${nuevo?'new-password':'current-password'}" minlength="8" required><button type="button" class="ver-clave" data-ver-clave aria-pressed="false" aria-label="${esc(tf('verClave'))}">${icon('ojo')}</button></span></label>
    ${nuevo?`<div class="fuerza-clave" data-nivel="0" aria-live="polite"><span></span><span></span><span></span><small></small></div>`:''}
    <button class="primario" type="submit">${t(nuevo?'registrarme':'entrarCorreo')}</button>
    ${nuevo?'':`<button class="texto" type="button" data-olvide>${esc(tf('olvideClave'))}</button>`}
    <button class="texto" type="button" data-cambiar>${t(nuevo?'yaTengo':'noTengo')}</button></form>`;
  caja.querySelector('[data-cambiar]').onclick=()=>formCorreo(caja,m,!nuevo);
  ayudasCorreo(caja,nuevo);
  caja.querySelector('form').onsubmit=async e=>{
    e.preventDefault();const f=e.target,btn=f.querySelector('.primario');btn.disabled=true;
    try{
      await conectar();
      const email=f.elements.email.value.trim(),clave=f.elements.clave.value;
      if(nuevo){
        const {data,error}=await cliente.auth.signUp({email,password:clave,options:{data:{nombre:f.elements.nombre.value.trim()},emailRedirectTo:location.origin+location.pathname}});
        if(error)throw error;
        if(!data.session){caja.innerHTML=`<p class="aviso-ok">${icon('correo')}<span>${t('confirmaCorreo')}</span></p>`;return;}
      }else{
        const {error}=await cliente.auth.signInWithPassword({email,password:clave});if(error)throw error;
      }
    }catch(er){btn.disabled=false;mostrarError(caja.parentElement,{message:codigoError(er)});}
  };
}

// Tipos de usuario: se pueden marcar varios (viajero que además ofrece servicios, etc.).
const TIPOS=['viajero','profesional','negocio','digital'];
// País sugerido por el idioma del navegador.
const PAISES='CO US CA MX BR AR CL PE EC VE PA CR GT DO PR UY PY BO ES FR DE IT NL BE CH AT PT GB IE SE NO DK FI PL CZ RU UA IL AE SA TR IN CN JP KR TW HK SG TH PH ID MY VN AU NZ ZA MA EG NG KE'.split(' ');
const nombrePais=c=>{try{return new Intl.DisplayNames([locale],{type:'region'}).of(c);}catch{return c;}};
function paisSugerido(){const r=(navigator.language||'').split('-')[1];return PAISES.includes(r)?r:'';}

function formPerfil(main,p,editar=false){
  const ordenados=[...PAISES].sort((a,b)=>nombrePais(a).localeCompare(nombrePais(b),locale));
  const pais=p.pais||paisSugerido(), pre=sessionStorage.getItem('qh.tipoPre'), tipos=[...new Set([...(p.tipos?.length?p.tipos:(p.completo?['viajero']:[])),...(pre?[pre]:[])])];
  sessionStorage.removeItem('qh.tipoPre');
  const antiguo=!editar&&!!(p.nombre&&(p.whatsapp||p.telefono)&&!p.tipos?.length);
  main.innerHTML=`<section class="cuenta-perfil lectura">
    ${antiguo?`<div class="aviso-novedad">${icon('t_viajero')}<div><b>${t('novedadPerfil')}</b><p>${t('novedadTexto')}</p></div></div>`:''}
    <h1>${t(editar||antiguo?'editarPerfil':'completaPerfil')}</h1><p>${t(antiguo?'novedadAyuda':'completaTexto')}</p>
    <div class="perfil-cab en-form"><button type="button" class="cambiar-cara" data-cara aria-label="${esc(t('cambiarFoto'))}">${caraPerfil(p)}<span class="lapiz">${icon('camara')}</span></button><div><b>${t('fotoPerfil')}</b><p>${t('fotoAyuda')}</p></div></div>
    <form class="form-solicitud" id="f-perfil">
      <fieldset class="tipos-usuario"><legend>${t('tipoPregunta')}</legend><p class="ayuda-tipos">${t('tipoAyuda')}</p>
        ${TIPOS.map(k=>`<label><input type="checkbox" name="tipos" value="${k}" ${tipos.includes(k)?'checked':''}><span>${icon('t_'+k)}<b>${t('t_'+k)}</b><small>${t('d_'+k)}</small></span></label>`).join('')}</fieldset>
      <label>${t('nombreCompleto')}<input name="nombre" autocomplete="name" maxlength="120" required value="${esc(p.nombre||'')}"></label>
      <label>${t('whatsapp')}<input name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 555 000 0000" required value="${esc(p.whatsapp||p.telefono||'')}"></label>
      <label>${t('pais')}<select name="pais" required><option value="">—</option>${ordenados.map(c=>`<option value="${c}" ${c===pais?'selected':''}>${esc(nombrePais(c))}</option>`).join('')}<option value="ZZ" ${pais==='ZZ'?'selected':''}>${t('otroPais')}</option></select></label>
      <div data-para="profesional digital" class="grupo-tipo"><label>${t('profesion')}<input name="profesion" maxlength="100" value="${esc(p.profesion||'')}" placeholder="${esc(t('d_profesional').split(':').pop().trim())}"></label></div>
      <div data-para="negocio digital" class="grupo-tipo"><label>${t('empresa')}<input name="empresa" maxlength="120" value="${esc(p.empresa||'')}"></label></div>
      <div data-para="profesional negocio digital" class="grupo-tipo"><label>${t('ofrece')} <small>(${t('opcional')})</small><textarea name="ofrece" maxlength="500" rows="3">${esc(p.ofrece||'')}</textarea></label></div>
      <div data-para="viajero" class="grupo-tipo">
      <label>${t('destino')} <small>(${t('opcional')})</small><input name="destino" maxlength="80" value="${esc(p.destino||'')}" placeholder="Cartagena, Medellín, Bogotá…"></label>
      <div class="par"><label>${t('llegada')}<input type="date" name="viaje_desde" value="${esc(p.viaje_desde||'')}"></label><label>${t('salida')}<input type="date" name="viaje_hasta" value="${esc(p.viaje_hasta||'')}"></label></div>
      </div>
      <fieldset class="intereses"><legend>${t('intereses')}</legend>${Object.keys(CATEGORIAS).map(k=>`<label><input type="checkbox" name="intereses" value="${k}" ${p.intereses?.includes(k)?'checked':''}><span>${icon(k)}${esc(cat(k))}</span></label>`).join('')}</fieldset>
      <label class="consentir"><input type="checkbox" name="novedades" ${p.novedades?'checked':''}><span>${t('novedades')}</span></label>
      ${editar?'':`<label class="consentir comunidad-registro"><input type="checkbox" name="comunidad" checked><span>${tc('unirmeAlRegistro')} (<a href="#/terminos">${t('terminos')}</a>)</span></label>`}
      ${p.completo||p.terminos?'':`<label class="consentir"><input type="checkbox" name="terminos" required><span>${t('aceptoTerminos')} (<a href="#/terminos">${t('terminos')}</a> · <a href="#/privacidad">${t('privacidad')}</a>)</span></label>`}
      <p class="error" hidden role="alert"></p>
      <button class="primario" type="submit">${t('guardarPerfil')}</button>
      ${editar?`<a class="boton" href="#/cuenta">${t('cerrar')}</a>`:''}
    </form></section>`;
  const form=main.querySelector('form');
  main.querySelector('[data-cara]').onclick=elegirCara;
  const mostrarGrupos=()=>{const sel=[...form.querySelectorAll('[name=tipos]:checked')].map(x=>x.value);
    form.querySelectorAll('[data-para]').forEach(g=>g.hidden=!g.dataset.para.split(' ').some(k=>sel.includes(k)));};
  form.querySelectorAll('[name=tipos]').forEach(x=>x.onchange=mostrarGrupos);mostrarGrupos();
  form.onsubmit=async e=>{
    e.preventDefault();const f=e.target,btn=f.querySelector('.primario'),err=f.querySelector('.error');
    const tiposSel=[...f.querySelectorAll('[name=tipos]:checked')].map(x=>x.value);
    if(!tiposSel.length){err.textContent=t('errTipos');err.hidden=false;f.querySelector('.tipos-usuario').scrollIntoView({block:'center',behavior:'smooth'});return;}
    const desde=f.elements.viaje_desde.value,hasta=f.elements.viaje_hasta.value;
    if(desde&&hasta&&hasta<desde){err.textContent=t('FECHA');err.hidden=false;return;}
    btn.disabled=true;err.hidden=true;
    try{
      const nuevo=await rpc('qh_turista_guardar',{p:{nombre:f.elements.nombre.value,whatsapp:f.elements.whatsapp.value,pais:f.elements.pais.value,
        destino:f.elements.destino.value,viaje_desde:desde,viaje_hasta:hasta,intereses:[...f.querySelectorAll('[name=intereses]:checked')].map(x=>x.value),
        novedades:f.elements.novedades.checked,tipos:tiposSel,profesion:f.elements.profesion.value,empresa:f.elements.empresa.value,ofrece:f.elements.ofrece.value,terminos:f.elements.terminos?f.elements.terminos.checked:!!p.terminos}});
      perfil={...perfil,...nuevo};
      // Desde el primer registro queda activo en Comunidad (su @usuario se crea solo con el nombre).
      if(f.elements.comunidad?.checked)await rpc('qh_comunidad_guardar',{p:{activa:true,acepto:true,idiomas:[idioma],...(f.elements.destino.value?{zona:f.elements.destino.value}:{})}}).catch(e=>console.warn('[qh] comunidad',e));
      location.hash='#/cuenta';dispatchEvent(new HashChangeEvent('hashchange'));
    }catch(er){btn.disabled=false;err.textContent=t(er.message==='WHATSAPP'?'errWhatsapp':er.message==='TIPOS'?'errTipos':'errorCuenta');err.hidden=false;}
  };
}

const fecha=d=>d?new Intl.DateTimeFormat(locale,{day:'numeric',month:'long',year:'numeric'}).format(new Date(d)):'';
function pantallaPerfil(main,p){
  main.innerHTML=`<section class="cuenta-perfil lectura">
    <div class="perfil-cab"><button type="button" class="cambiar-cara" data-cara aria-label="${esc(t('cambiarFoto'))}">${caraPerfil(p)}<span class="lapiz">${icon('camara')}</span></button>
      <div><h1>${esc(p.nombre||t('cuenta'))}</h1><p>${esc(p.numero)} · ${t('miembroDesde',{f:fecha(p.creado)})}</p></div></div>
    ${p.tipos?.length?`<ul class="chips-tipo">${p.tipos.map(k=>`<li>${icon('t_'+k)}${t('t_'+k)}</li>`).join('')}</ul>`:''}
    <dl class="datos-perfil">
      ${p.profesion?`<div><dt>${t('profesion')}</dt><dd>${esc(p.profesion)}</dd></div>`:''}
      ${p.empresa?`<div><dt>${t('empresa')}</dt><dd>${esc(p.empresa)}</dd></div>`:''}
      ${p.ofrece?`<div><dt>${t('ofrece')}</dt><dd>${esc(p.ofrece)}</dd></div>`:''}
      ${p.email?`<div><dt>${t('correo')}</dt><dd>${esc(p.email)}</dd></div>`:''}
      ${p.whatsapp?`<div><dt>WhatsApp</dt><dd>${esc(p.whatsapp)}</dd></div>`:''}
      ${p.pais&&p.pais!=='ZZ'?`<div><dt>${t('pais')}</dt><dd>${esc(nombrePais(p.pais))}</dd></div>`:''}
      ${p.destino||p.viaje_desde?`<div><dt>${t('miViaje')}</dt><dd>${esc([p.destino,[fecha(p.viaje_desde),fecha(p.viaje_hasta)].filter(Boolean).join(' – ')].filter(Boolean).join(' · '))}</dd></div>`:''}
    </dl>
    <div class="acciones-perfil"><a class="boton" href="#/configuracion">${icon('seguridad')}${tf('configYPrivacidad')}</a><a class="boton" href="#/cuenta/editar">${icon('editar')}${t('editarPerfil')}</a><a class="boton" href="#/guardados">${icon('corazon')}${t('guardados')} <small>${p.guardados||0}</small></a><a class="boton" href="#/comunidad/perfil">${icon('gente')}${tc('miComunidad')}</a>${p.negocios?`<a class="boton" href="#/comunidad/negocios">${icon('t_negocio')}${tc('misNegocios')} <small>${p.negocios}</small></a>`:''}${p.tipos?.some(k=>k!=='viajero')?`<button type="button" class="boton" data-registrar>${icon('t_negocio')}${t('publicarNegocio')}</button>`:''}</div>
    <h2>${t('misSolicitudes')}</h2>
    ${p.solicitudes?.length?`<ul class="mis-solicitudes">${p.solicitudes.map(s=>`<li><a href="#/n/${esc(s.codigo)}"><b>${esc(s.negocio)}</b><small>#${esc(s.numero)} · ${fecha(s.creado)}${s.fecha?' · '+t('fecha')+': '+fecha(s.fecha):''}</small></a><span class="estado-sol ${esc(s.estado)}">${t('est_'+s.estado)}</span></li>`).join('')}</ul>`:`<p class="vacio-mini">${t('sinSolicitudes')}</p>`}
    <div class="acciones-perfil fin"><button type="button" data-salir>${icon('salir')}${t('cerrarSesion')}</button><button type="button" class="texto peligro" data-borrar>${t('borrarCuenta')}</button></div>
  </section>`;
  main.querySelector('[data-cara]').onclick=elegirCara;
  main.querySelector('[data-salir]').onclick=async()=>{await cliente.auth.signOut();sesion=null;perfil=null;dispatchEvent(new HashChangeEvent('hashchange'));};
  main.querySelector('[data-borrar]').onclick=()=>{
    const d=dialogo(t('borrarCuenta'),`<p>${t('borrarConfirma')}</p><div class="acciones-perfil"><button type="button" class="peligro-lleno" data-si>${t('siBorrar')}</button><button type="button" data-no>${t('cerrar')}</button></div>`,'hoja');
    d.querySelector('[data-no]').onclick=()=>d.close();
    d.querySelector('[data-si]').onclick=async e=>{
      e.target.disabled=true;
      try{await rpc('qh_turista_borrar');await cliente.auth.signOut();sesion=null;perfil=null;d.close();location.hash='#/';}
      catch{e.target.disabled=false;}
    };
  };
}

export async function paginaCuenta(main,sub){
  main.innerHTML='<div class="esqueleto"><div class="hueso grande"></div></div>';
  const m=await metodos();
  if(!sesion&&localStorage.getItem('sb-'+REF+'-auth-token'))await conectar();
  if(!sesion)return pantallaEntrar(main,m);
  if(!perfil)await alEntrar();
  if(!perfil)return pantallaEntrar(main,m);
  if(!perfil.completo||sub==='editar')return formPerfil(main,perfil,perfil.completo);
  pantallaPerfil(main,perfil);
}
