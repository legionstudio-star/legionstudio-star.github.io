import {REGISTRO} from './config.js';
import {pesosPor} from './tasas.js';
import {idioma, cat, t, locale, valor} from './idiomas.js';
import {esFavorito, estadoHorario, posicionActual, km, textoKm} from './extras.js';
export const {esc, urlSegura, icon:iconoRegistro} = await import(new URL('ui.js', REGISTRO));
const lineas = {
  buscar:'m20 20-5-5 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0', globo:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2q9 10 0 20-9-10 0-20',
  mapa:'m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17 M16 5v17', lista:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
  estrella:'m12 2 3 6.5 7 .9-5.1 5 1.2 7.2-6.1-3.5-6.3 3.5 1.3-7.2-5.1-5 7-.9z',
  cerrar:'m5 5 14 14M19 5 5 19', brujula:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16 7l-2 7-7 3 3-8z',
  ticket:'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M15 7v2m0 2v2m0 2v2',
  compartir:'M12 16V2m-4 4 4-4 4 4M6 10H3v11h18V10h-3',
  corazon:'M12 20.5s-8-4.9-8-11A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9c0 6.1-8 11-8 11z',
  casa:'M3 11 12 3l9 8 M5 9.5V21h14V9.5 M10 21v-6h4v6', mas:'M5 12h.01M12 12h.01M19 12h.01',
  reloj:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 7v5l3 2', traducir:'M4 5h9M8.5 3v2M6 5c1 4 4 7 7 8M11 5c-1 4-4 7-7 8 M13 21l4.5-10 4.5 10 M14.5 17.5h6',
  usuario:'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M3.5 21a8.5 8.5 0 0 1 17 0',
  telefono:'M7 2h10v20H7z M11 18h2',
  correo:'M3 5h18v14H3z m0 0 9 7 9-7',
  ok:'m4 12 5 5L20 6',
  editar:'M4 20h4L19 9l-4-4L4 16z M14 6l4 4',
  camara:'M4 8h3.5l2-3h5l2 3H20v11H4z M12 16.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7',
  sumar:'M12 5v14M5 12h14',
  quitar:'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13',
  tema:'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
  nuevo:'M3 12a9 9 0 0 1 15.5-6.2L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15.5 6.2L3 16 M3 21v-5h5',
  chat:'M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z', ordenar:'M7 4v16m0 0-3-3m3 3 3-3 M17 20V4m0 0-3 3m3-3 3 3',
  ayuda:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.9 M12 17.5h.01',
  gente:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M16 3.5a4 4 0 0 1 0 7.5 M18 14.5a7 7 0 0 1 4 6.5',
  enviar:'M22 2 11 13 M22 2l-7 20-4-9-9-4z', mas2:'M12 5v14 M5 12h14', bandera:'M5 21V4 M5 4h12l-2 4 2 4H5',
  bloquear:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M5 5l14 14', comentario:'M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z',
  etiqueta:'M3 3h8l10 10-8 8L3 11z M7.5 7.5h.01', arroba:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1',
  campana:'M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z M10 20a2.2 2.2 0 0 0 4 0',
  ojo:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  qr:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h3v3h-3z M20 14v3 M14 20h3 M20 20h1 M6 6h1 M17 6h1 M6 17h1',
  bajar:'M12 3v12 M7 10l5 5 5-5 M4 21h16',
  galeria:'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15.5 9.5h.01',
  play:'M7 4l13 8-13 8z',
  nuevoPost:'M4 4h16v16H4z M12 8v8 M8 12h8',
  rayo:'M13 2 4 14h7l-1 8 9-12h-7z',
  sol:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 1v2 M12 21v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M1 12h2 M21 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4',
  mic:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 11a7 7 0 0 0 14 0 M12 18v3',
  nube:'M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 18z',
  lluvia:'M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 15z M8 18l-1 3 M12 18l-1 3 M16 18l-1 3',
  t_viajero:'M6 8h12v12H6z M9 8V5h6v3 M9 20v1 M15 20v1 M10 12h4',
  t_profesional:'M3 8h18v12H3z M9 8V5h6v3 M3 13h18 M11 13v2h2v-2',
  t_negocio:'M3 21h18 M4 21V10l8-6 8 6v11 M9 21v-6h6v6 M3 10h18',
  t_digital:'M3 4h18v12H3z M8 20h8 M12 16v4 M9 8l-2 2 2 2 M15 8l2 2-2 2'
};
export const icon = k => lineas[k] ? `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${lineas[k]}"/></svg>` : iconoRegistro(k);
export const enlaceFicha = codigo => '#/n/'+encodeURIComponent(codigo);
export function enlaceExplorar(filtros={}) {
  const p = new URLSearchParams(Object.entries(filtros).filter(([,v])=>v));
  return '#/explorar'+(p.size?'?'+p:'');
}
// Moneda aproximada según el idioma: euros para idiomas de Europa continental, dólares para el resto.
// Preferencia guardada: 'auto' (según idioma), 'COP' (solo pesos), 'USD' o 'EUR'.
export const MONEDAS=['auto','COP','USD','EUR'];
export const moneda=MONEDAS.includes(localStorage.getItem('qh.publico.moneda'))?localStorage.getItem('qh.publico.moneda'):'auto';
export const extra=moneda==='auto'?(idioma==='es'?null:['fr','de','it','nl'].includes(idioma)?'EUR':'USD'):moneda==='COP'?null:moneda;
const aprox=n=>{const tasa=pesosPor(extra);return new Intl.NumberFormat(locale,{style:'currency',currency:extra,maximumFractionDigits:n/tasa<100?2:0}).format(n/tasa);};
const cop=n=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:0}).format(n)+' COP';
// En automático, las experiencias conservan su moneda de origen salvo en los idiomas que usan euros.
export function precioExperiencia(valor, origen) {
  const destino = moneda === 'auto' ? (extra || origen) : moneda;
  const tasas = {COP:1, USD:pesosPor('USD'), EUR:pesosPor('EUR')};
  const importe = valor * tasas[origen] / tasas[destino];
  const formato = new Intl.NumberFormat(locale, {style:'currency', currency:destino, maximumFractionDigits:0});
  return formato.formatToParts(importe).map(p => {
    if (p.type === 'currency' && destino === 'USD' && idioma === 'es') return 'US$';
    if (p.type === 'currency' && destino === 'COP') return 'COP ';
    return p.value;
  }).join('');
}
export function dinero(v){
  if(v == null || v === '' || !Number.isFinite(Number(v))) return '';
  const n=Number(v);
  return !extra ? cop(n) : cop(n)+' (≈ '+aprox(n)+' '+t('aprox')+')';
}
// Rango del registro: "$$ · 25.001 a 50.000 COP", "$ · hasta 25.000 COP", "$$$$ · más de 100.000 COP".
export function rango(v){
  if(v==null||v==='')return '';
  if(!isNaN(v))return dinero(v);
  if(!extra&&idioma==='es')return String(v);
  const nums=String(v).match(/\d[\d.]*/g)?.map(n=>Number(n.replaceAll('.','')));
  if(!nums?.length)return String(v);
  const signo=String(v).match(/^\$+/)?.[0]||'';
  const pre=String(v).includes('hasta')?'≤ ':String(v).includes('más de')?'> ':'';
  return (signo?signo+' · ':'')+pre+nums.map(cop).join(' – ')+(extra?' (≈ '+nums.map(aprox).join(' – ')+')':'');
}
export function imagen(url,alt=''){
  const src=urlSegura(url);
  return src?`<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(alt)}">`:'';
}
export const vistos=new Map();
export function tarjeta(f){
  vistos.set(f.codigo,f);
  const lugar=[f.barrio,f.ciudad].filter(Boolean).join(', ');
  const estado=estadoHorario(f.horarios), fav=esFavorito(f.codigo), yo=posicionActual();
  const lat=Number(f.lat), lng=Number(f.lng), dist=yo&&Number.isFinite(lat)&&Number.isFinite(lng)&&f.lat!=null?km(yo,[lat,lng]):null;
  return `<article class="tarjeta-caja"><a href="${enlaceFicha(f.codigo)}" class="tarjeta"><div class="portada"><span class="sustituto">${icon(f.categoria)}</span>${imagen(f.portada,f.nombre)}${f.calificacion ? `<span class="nota">${icon('estrella')} ${esc(f.calificacion)}</span>`:''}
    ${estado?`<span class="horita ${estado.abierto?'si':'no'}">${esc(estado.abierto?t('abierto'):t('cerrado'))}</span>`:''}</div>
    <small>${esc(cat(f.categoria))}</small><h3>${esc(f.nombre)}</h3><p>${esc([f.subtipo,lugar,dist!=null?textoKm(dist):''].filter(Boolean).join(' · '))}</p>
    <div class="tarjeta-pie"><span>${esc(rango(f.rango)||t('consultar'))}</span><span>${esc((valor(f.idiomas)||[]).join(' / '))}</span></div></a>
    <button type="button" class="corazon ${fav?'activo':''}" data-fav="${esc(f.codigo)}" aria-pressed="${fav}" aria-label="${esc(fav?t('quitarGuardado'):t('guardar'))}">${icon('corazon')}</button></article>`;
}
export function vacio(limpiar=false){
  return `<div class="vacio">${icon('brujula')}<h3>${t('vacio')}</h3><p>${t('visitando')}</p>${limpiar?`<a class="boton" href="#/explorar">${t('quitar')}</a>`:''}</div>`;
}
export function dialogo(titulo,html,clase=''){
  const d=document.createElement('dialog');
  d.className=clase;d.setAttribute('aria-label',titulo);
  d.innerHTML=`<div class="dialog-head"><h2>${esc(titulo)}</h2><button class="redondo" data-cerrar aria-label="${t('cerrar')}">${icon('cerrar')}</button></div>${html}`;
  document.body.append(d);d.showModal();
  d.querySelector('[data-cerrar]').onclick=()=>d.close();
  d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
  d.onclose=()=>d.remove();
  return d;
}
document.addEventListener('error', e=>{if(e.target.tagName==='IMG')e.target.hidden=true;},true);

