import {REGISTRO} from './config.js';
const {URL_API,LLAVE_PUBLICA} = await import(new URL('config.js', REGISTRO));
const params = new URLSearchParams(location.search);
export const demo = params.get('demo') === '1';
const claveQuester = demo ? 'qh.demo.quester' : 'qh.publico.quester';
const codigo = params.get('q')?.trim();
if(codigo) localStorage.setItem(claveQuester, JSON.stringify({codigo, vence:Date.now()+30*86400000}));
export function quester() {
  try {
    const ref = JSON.parse(localStorage.getItem(claveQuester));
    if(ref?.vence > Date.now()) return ref.codigo;
  } catch {}
  localStorage.removeItem(claveQuester);
  return null;
}
async function rpc(nombre, cuerpo, signal, conCuenta=false) {
  const tk = conCuenta && window.qhToken?.();
  const respuesta = await fetch(URL_API+'/rest/v1/rpc/'+nombre, {
    method:'POST',headers:{apikey:LLAVE_PUBLICA,'Content-Type':'application/json',...(tk?{Authorization:'Bearer '+tk}:{})},
    body:JSON.stringify(cuerpo),cache:'no-store',signal:signal ?? AbortSignal.timeout(20000)
  });
  const datos = await respuesta.json();
  if(!respuesta.ok || datos?.error) throw new Error(datos?.error || datos?.message || 'fallo');
  return datos;
}
let muestra;
async function ejemplos(){
  if(!muestra) muestra = fetch(new URL('./pruebas/demo.json',import.meta.url),{cache:'no-store'}).then(r=>{
    if(!r.ok) throw new Error('fallo');
    return r.json();
  }).catch(e=>{muestra=null;throw e;});
  return muestra;
}
// Guarda la última respuesta buena para mostrarla sin señal.
export let sinConexion=false;
async function conRespaldo(clave,fn){
  try{const r=await fn();sinConexion=false;try{localStorage.setItem('qh.cache.'+clave,JSON.stringify(r));}catch{}return r;}
  catch(e){
    if(e.name==='AbortError')throw e;
    if(['NO_EXISTE','LIMITE','DATOS','FECHA','PERSONAS'].includes(e.message))throw e;
    const guardado=localStorage.getItem('qh.cache.'+clave);
    if(guardado){sinConexion=true;return JSON.parse(guardado);}
    throw e;
  }
}
export function visita(cuerpo){
  if(demo)return;
  fetch(URL_API+'/rest/v1/rpc/qh_visita',{method:'POST',keepalive:true,headers:{apikey:LLAVE_PUBLICA,'Content-Type':'application/json'},body:JSON.stringify(cuerpo)}).catch(()=>{});
}
export async function resumen(signal) {
  if(!demo) return conRespaldo('resumen',()=>rpc('qh_publico_resumen',{},signal));
  const filas=await ejemplos(), categorias={}, ciudades={};
  for(const f of filas){categorias[f.categoria]=(categorias[f.categoria]||0)+1;ciudades[f.ciudad]=(ciudades[f.ciudad]||0)+1;}
  return {total:filas.length,categorias,ciudades:Object.entries(ciudades).map(([ciudad,total])=>({ciudad,total}))};
}
const normal = v => String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export async function listar({categoria='',ciudad='',buscar=''}={},signal) {
  if(!demo) return conRespaldo(buscar?'busqueda':'listar.'+[categoria,ciudad].join('|'),()=>rpc('qh_publico_listar',{p_categoria:categoria||null,p_ciudad:ciudad||null,p_buscar:buscar||null},signal));
  return (await ejemplos()).filter(f=>(!categoria||f.categoria===categoria)&&(!ciudad||ciudad===f.ciudad)&&
    normal([f.nombre,f.subtipo,f.ciudad,f.barrio,f.corta,f.categoria,f.negocio.ingles].join(' ')).includes(normal(buscar)));
}
export async function leer(codigo,signal) {
  if(!demo) return conRespaldo('ficha.'+codigo,()=>rpc('qh_publico_leer',{p_codigo:codigo},signal));
  const negocio=(await ejemplos()).find(f=>f.codigo===codigo);
  if(!negocio) throw new Error('NO_EXISTE');
  return negocio;
}
// Fichas para abrir sin internet: usan la misma copia que deja leer(). Falla si no hay señal o espacio.
const claveFicha=codigo=>(demo?'qh.demo.cache.ficha.':'qh.cache.ficha.')+codigo;
export const fichaEnDispositivo=codigo=>{try{return localStorage.getItem(claveFicha(codigo))!=null;}catch{return false;}};
export async function bajarFicha(codigo,signal){
  const f=demo?await leer(codigo,signal):await rpc('qh_publico_leer',{p_codigo:codigo},signal);
  localStorage.setItem(claveFicha(codigo),JSON.stringify(f));
}
export async function solicitar(campos) {
  if(demo) return {ok:true,numero:'DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase()};
  return rpc('qh_solicitud_crear',{...campos,p_quester:quester()},undefined,true);
}

