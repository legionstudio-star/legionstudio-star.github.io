import {WHATSAPP_QH} from './config.js';
import {idioma,t,locale,valor} from './idiomas.js';
import {demo,visita as enviarVisita,quester} from './datos.js';

// ---------- Favoritos (solo en este dispositivo) ----------
const CLAVE_FAV = demo ? 'qh.demo.guardados' : 'qh.publico.guardados';
function leerFav(){try{const v=JSON.parse(localStorage.getItem(CLAVE_FAV));return Array.isArray(v)?v:[];}catch{return [];}}
export const favoritos = () => leerFav();
export const esFavorito = codigo => leerFav().some(f=>f.codigo===codigo);
// Guarda una copia resumida para mostrarla aunque no haya señal.
export const resumenFicha=f=>({codigo:f.codigo,categoria:f.categoria,nombre:f.nombre,ciudad:f.ciudad,barrio:f.barrio??f.ubicacion?.barrio,subtipo:f.subtipo??f.tipo?.subtipo,
  portada:f.portada,rango:f.rango??f.oferta?.rango,calificacion:f.calificacion??f.redes?.calificacion,idiomas:f.idiomas,lat:f.lat??f.ubicacion?.lat,lng:f.lng??f.ubicacion?.lng,horarios:f.horarios});
// Últimas 8 fichas abiertas en este dispositivo.
const CLAVE_REC = demo ? 'qh.demo.recientes' : 'qh.publico.recientes';
export function recientes(){try{const v=JSON.parse(localStorage.getItem(CLAVE_REC));return Array.isArray(v)?v:[];}catch{return [];}}
export function verReciente(f){
  const lista=recientes().filter(x=>x.codigo!==f.codigo);lista.unshift(resumenFicha(f));
  try{localStorage.setItem(CLAVE_REC,JSON.stringify(lista.slice(0,8)));}catch{}
}
export function alternarFavorito(f){
  const lista=leerFav(), i=lista.findIndex(x=>x.codigo===f.codigo);
  if(i>=0) lista.splice(i,1);
  else lista.unshift(resumenFicha(f));
  localStorage.setItem(CLAVE_FAV,JSON.stringify(lista.slice(0,200)));
  dispatchEvent(new CustomEvent('qh:favorito',{detail:{codigo:f.codigo,si:i<0}}));
  return i<0;
}
// Con sesión abierta, los guardados de la cuenta reemplazan la copia del celular.
export function reemplazarFavoritos(lista){
  try{localStorage.setItem(CLAVE_FAV,JSON.stringify((lista||[]).map(resumenFicha).slice(0,200)));}catch{}
}

// ---------- Visitas (nunca rompen nada) ----------
function visitante(){
  let id=localStorage.getItem('qh.publico.visitante');
  if(!id){id=crypto.randomUUID();localStorage.setItem('qh.publico.visitante',id);}
  return id;
}
export function visita(evento,codigo=null){
  if(demo)return;
  try{enviarVisita({p_evento:evento,p_codigo:codigo,p_idioma:idioma,p_quester:quester(),p_visitante:visitante()});}catch{}
}

// ---------- WhatsApp de QH ----------
// Visitantes de América: línea de Colombia. Europa, África y Asia: línea de Europa.
export function lineasQH(){
  const zona=Intl.DateTimeFormat().resolvedOptions().timeZone||'';
  const europa=/^(Europe|Africa|Asia|Atlantic\/(Canary|Madeira|Azores))/.test(zona);
  return [...WHATSAPP_QH].sort((a,b)=>(a.region==='europa')===europa?-1:(b.region==='europa')===europa?1:0);
}
export const enlaceWA = (numero,texto) => 'https://wa.me/'+numero+'?text='+encodeURIComponent(texto);

// ---------- Horarios: abierto ahora y próxima apertura (hora de Colombia) ----------
const tramos=d=>d?.modo==='Horario'?[[d.abre,d.cierra],...(d.doble?[[d.abre2,d.cierra2]]:[])].filter(([a,b])=>a&&b):[];
export function ahoraColombia(){
  const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Bogota',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const v=k=>p.find(x=>x.type===k).value;
  return {dia:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].indexOf(v('weekday')),hora:v('hour')+':'+v('minute')};
}
const nombreDia=n=>new Intl.DateTimeFormat(locale,{weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1+n)));
const hora=h=>{const [a,b]=String(h).split(':').map(Number);return new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,1,a,b)));};
export const formatoHora = hora;
// Devuelve {abierto, texto} o null si el negocio no publicó horario.
export function estadoHorario(h){
  if(!h?.dias?.length)return null;
  const {dia,hora:ahora}=ahoraColombia(), hoy=h.dias[dia];
  if(hoy?.modo==='Abierto 24 h')return {abierto:true,texto:t('todoDia')};
  const ayer=h.dias[(dia+6)%7];
  const deAyer=tramos(ayer).find(([a,b])=>b<a&&ahora<b);
  if(deAyer)return {abierto:true,texto:t('cierraA',{h:hora(deAyer[1])})};
  const actual=tramos(hoy).find(([a,b])=>a<=ahora&&(b<a||ahora<b));
  if(actual)return {abierto:true,texto:t('cierraA',{h:hora(actual[1])})};
  const luego=tramos(hoy).filter(([a])=>a>ahora).sort()[0];
  if(luego)return {abierto:false,texto:t('abreA',{h:hora(luego[0])})};
  for(let n=1;n<=7;n++){
    const d=h.dias[(dia+n)%7];
    if(d?.modo==='Abierto 24 h')return {abierto:false,texto:n===1?t('abreManana',{h:hora('00:00')}):t('abreDia',{d:nombreDia((dia+n)%7),h:hora('00:00')})};
    const primero=tramos(d).sort()[0];
    if(primero)return {abierto:false,texto:n===1?t('abreManana',{h:hora(primero[0])}):t('abreDia',{d:nombreDia((dia+n)%7),h:hora(primero[0])})};
  }
  return {abierto:false,texto:t('cerrado')};
}
export const abiertoAhora = h => !!estadoHorario(h)?.abierto;
export {tramos, nombreDia};

// ---------- Distancia ----------
let miPosicion=null;
export function pedirUbicacion(){
  return new Promise((ok,fallo)=>{
    if(miPosicion)return ok(miPosicion);
    if(!navigator.geolocation)return fallo(new Error('sin'));
    navigator.geolocation.getCurrentPosition(p=>{miPosicion=[p.coords.latitude,p.coords.longitude];ok(miPosicion);},fallo,{enableHighAccuracy:false,timeout:10000,maximumAge:600000});
  });
}
export const posicionActual = () => miPosicion;
export function km(a,b){
  const r=x=>x*Math.PI/180, R=6371, dLat=r(b[0]-a[0]), dLng=r(b[1]-a[1]);
  const h=Math.sin(dLat/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(h));
}
export const textoKm = d => t('aKm',{n:new Intl.NumberFormat(locale,{maximumFractionDigits:d<10?1:0}).format(d)});
export {valor};
