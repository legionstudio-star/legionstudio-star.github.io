import {t,idioma,idiomas,mensaje,cambiarIdioma} from './i18n.js';
export const $ = (selector,raiz=document)=>raiz.querySelector(selector);
export const base = document.body.dataset.base || './';
export const app = $('#app');
export const campos = ['nombres','apellidos','tipo_documento','numero_documento','nacionalidad','fecha_nacimiento','pais_residencia','ciudad_procedencia','ciudad_destino','motivo_viaje','telefono','correo'];
export const e = valor=>String(valor??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const hoy = ()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const sumar = (dia,n)=>new Date(Date.parse(dia+'T12:00:00Z')+86400000*n).toISOString().slice(0,10);
export const fecha = dia=>dia ? new Intl.DateTimeFormat(idioma,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(String(dia).slice(0,10)+'T12:00:00Z')) : '';
export const dinero = n=>new Intl.NumberFormat(idioma==='es'?'es-CO':idioma,{style:'currency',currency:'COP',currencyDisplay:'code',maximumFractionDigits:0}).format(Number(n)||0);
export const fallo = clave=>Object.assign(new Error(clave),{local:true});
const clavePublica='sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9';
export async function rpc(nombre,datos={}) {
  let resp;
  try {
    resp=await fetch('https://cbvzwwhdfxwlujmninov.supabase.co/rest/v1/rpc/mp_'+nombre,{
      method:'POST',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000),
      headers:{'Content-Type':'application/json',apikey:clavePublica,Authorization:'Bearer '+clavePublica},
      body:JSON.stringify(datos)
    });
  } catch { throw fallo('red'); }
  const resultado=await resp.json().catch(()=>null);
  if (!resp.ok || resultado?.error) throw new Error(resultado?.message || resultado?.error || t('error'));
  return resultado;
}
export function web(url) {
  try { const valor=new URL(url); return ['https:','http:'].includes(valor.protocol)?valor.href:''; } catch {return '';}
}
export function wa(numero,texto='') {
  const tel=String(numero||'').replace(/\D/g,'');
  return tel.length>=7 ? 'https://wa.me/'+tel+(texto?'?text='+encodeURIComponent(texto):'') : '';
}
export function enlace(url,texto,clase='boton') {
  const href=web(url);
  return href?`<a class="${e(clase)}" href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(texto)} ${icono('externo')}</a>`:'';
}
export function foto(nombre,respaldo='villa-palma') {
  const archivo=String(nombre||'').split('/').pop();
  return base+'media/fotos/'+(/^[\w-]+\.webp$/.test(archivo)?archivo:respaldo+'.webp');
}
const lineas={
  flecha:'m5 12 14 0m-6-6 6 6-6 6',atras:'M20 12H4m6-6-6 6 6 6',externo:'M6 18 18 6M7 6h11v11',
  casa:'m2 12 10-8 10 8M5 10v11h14V10m-9 11v-7h4v7',libro:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1Zm9 1v14',
  servicio:'M2 18h20M4 16a8 8 0 0 1 16 0Zm8-10V4m-2 0h4',sol:'M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0m4-10v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  mapa:'m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2Zm6-2v15m6-12v15',contacto:'M3 4h18v13H9l-6 4Zm4 5h10m-10 4h7',
  wifi:'M2 8q10-9 20 0M5 12q7-7 14 0m-11 4q4-4 8 0m-5 4h2',check:'m4 12 5 5L20 6',
  pausa:'M8 5v14m8-14v14',play:'m7 4 13 8-13 8Z',salida:'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
  calendario:'M3 6h18v15H3ZM7 3v6m10-6v6M3 11h18'
};
export function icono(tipo){return `<svg class="icono" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="${lineas[tipo]||lineas.flecha}"/></svg>`;}
export function idiomasUI(){return `<nav class="idiomas" aria-label="ES / EN / FR">${idiomas.map(v=>`<button lang="${v}" data-lang="${v}" aria-pressed="${v===idioma}">${v.toUpperCase()}</button>`).join('')}</nav>`;}
export function logo(blanco=false){return `<img class="marca" src="${base}media/logo-${blanco?'blanco':'tinta'}.png" alt="MAPUWI · Palomino">`;}
export function cabecera(){return `<header class="barra"><a href="${base}index.html" aria-label="${t('pagina')}">${logo()}</a>${idiomasUI()}</header>`;}
export function video(nombre) {return `<video class="paisaje" muted playsinline autoplay loop preload="metadata" poster="${base}media/${nombre}.jpg" aria-hidden="true"><source src="${base}media/${nombre}.mp4" type="video/mp4"></video>`;}
export function botonVideo(){return `<button class="video-btn" data-video aria-label="${t('pausar')}">${icono('pausa')}</button>`;}
export function prepararVideo(){
  const v=$('video'), b=$('[data-video]'); if(!v||!b)return;
  function rotular(){b.innerHTML=icono(v.paused?'play':'pausa');b.setAttribute('aria-label',t(v.paused?'reproducir':'pausar'));}
  v.onplay=v.onpause=rotular;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){v.autoplay=false;v.pause();}
  rotular(); b.onclick=()=>v.paused?v.play().catch(rotular):v.pause();
}
export function campo(nombre,etiqueta,valor='',tipo='text',atributos='') {
  return `<label>${e(etiqueta)}<input name="${e(nombre)}" type="${e(tipo)}" value="${e(valor)}" ${atributos}></label>`;
}
export function area(nombre,etiqueta,valor='',atributos='') {
  return `<label>${e(etiqueta)}<textarea name="${e(nombre)}" rows="3" ${atributos}>${e(valor)}</textarea></label>`;
}
export function opciones(nombre,etiqueta,lista,valor='') {
  return `<label>${e(etiqueta)}<select name="${e(nombre)}" required>${lista.map(item=>{const [v,l]=Array.isArray(item)?item:[item,item];return `<option value="${e(v)}" ${String(valor)===String(v)?'selected':''}>${e(l)}</option>`;}).join('')}</select></label>`;
}
export function qr(contenido){
  window.qrcode.stringToBytes=window.qrcode.stringToBytesFuncs['UTF-8'];
  const codigo=window.qrcode(0,'M');
  codigo.addData(contenido);codigo.make();
  return codigo.createSvgTag({cellSize:5,margin:20,scalable:true});
}
export function aviso(texto,error=false) {
  const nodo=$('#aviso');
  nodo.classList.toggle('error',error);nodo.textContent=texto;
  clearTimeout(aviso.reloj);aviso.reloj=setTimeout(()=>{nodo.textContent='';},8500);
}
export async function actuar(control,funcion) {
  if(control?.dataset.ocupado)return;
  if(control){control.dataset.ocupado='1';control.disabled=true;}
  try { await funcion(); } catch(err) { aviso(mensaje(err),true); }
  finally {if(control){delete control.dataset.ocupado;control.disabled=false;}}
}
export function formulario(id,funcion) {
  const f=$(id); if(!f)return;
  f.onsubmit=ev=>{ev.preventDefault();actuar(ev.submitter||f.querySelector('[type=submit]'),()=>funcion(Object.fromEntries(new FormData(f)),f,ev.submitter));};
}
export function elegirIdioma(pintar) {
  document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{
    cambiarIdioma(b.dataset.lang);localStorage.setItem('mapuwi.lang',idioma);pintar();
  });
}
export function descargar(nombre,datos,tipo) {
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([datos],{type:tipo}));
  a.href=url;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
