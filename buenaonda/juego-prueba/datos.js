import { CONFIG, FAUNA } from './config.js';
export const CLAVE = 'bo.guardianes.v1';
export let persistente = true;
const limpio = () => ({ record: 0, album: [], sellos: [], premios: [], idioma: 'es', diasPuntaje: [], granPremio: false, diasGrupo: [] });
export function cargar() {
  try {
    const x = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (!x || typeof x !== 'object') return limpio();
    return { ...limpio(), record: Number.isFinite(x.record) ? Math.max(0,x.record) : 0,
      idioma: x.idioma === 'en' ? 'en' : 'es', album: Array.isArray(x.album) ? [...new Set(x.album.filter(k => Object.hasOwn(FAUNA,k)))] : [],
      sellos: Array.isArray(x.sellos) ? [...new Set(x.sellos.filter(k => Object.hasOwn(CONFIG.estaciones,k)))] : [],
      premios: Array.isArray(x.premios) ? x.premios.filter(p => p && validarCodigo(p.codigo)).slice(-50).map(p=>({codigo:validarCodigo(p.codigo).codigo,id:validarCodigo(p.codigo).id,fecha:typeof p.fecha==='string'?p.fecha:''})) : [],
      diasPuntaje: Array.isArray(x.diasPuntaje) ? x.diasPuntaje.filter(v=>typeof v==='string').slice(-90) : [], granPremio: x.granPremio === true,
      diasGrupo: Array.isArray(x.diasGrupo) ? x.diasGrupo.filter(v=>typeof v==='string').slice(-90) : [] };
  } catch { persistente = false; return limpio(); }
}
export const datos = cargar();
export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); persistente = true; }
  catch { persistente = false; }
  return persistente;
}
// Este dígito detecta errores de transcripción. No autentica premios ni reemplaza el registro de recepción.
export function digito(cuerpo) { return String([...cuerpo].reduce((s,n,i)=>s+Number(n)*(i%2 ? 1 : 3),0)%10); }
export function validarCodigo(valor) {
  const s = String(valor || '').trim().toUpperCase();
  if (!/^BO-\d{4}-\d{4}$/.test(s)) return null;
  const n = s.slice(3).replace('-','');
  return CONFIG.premios[n[0]] && n[7] === digito(n.slice(0,7)) ? { id: Number(n[0]), codigo: s, premio: CONFIG.premios[n[0]] } : null;
}
export function emitirPremio(id) {
  let codigo;
  do {
    const cuerpo = String(id) + String(Math.floor(Math.random()*1e6)).padStart(6,'0');
    const n = cuerpo + digito(cuerpo);
    codigo = `BO-${n.slice(0,4)}-${n.slice(4)}`;
  } while(datos.premios.some(p=>p.codigo===codigo));
  const p = { codigo, id, fecha: new Date().toISOString() };
  datos.premios.push(p); datos.premios = datos.premios.slice(-50); guardar(); return p;
}
// Premio multijugador: máximo uno por día y celular.
export function premioGrupo() {
  const hoy = new Date().toLocaleDateString('en-CA');
  if(datos.diasGrupo.includes(hoy)) return null;
  datos.diasGrupo.push(hoy); return emitirPremio(4);
}
export function cerrarPartida({ puntos, estacion, dorada, zonas=[estacion] }) {
  const nuevos = [];
  datos.record = Math.max(datos.record, puntos);
  for(const z of zonas) if(!datos.sellos.includes(z)) datos.sellos.push(z);
  if(dorada) nuevos.push(emitirPremio(1));
  const hoy = new Date().toLocaleDateString('en-CA');
  if(puntos >= CONFIG.puntosPremio && !datos.diasPuntaje.includes(hoy)) {
    datos.diasPuntaje.push(hoy); nuevos.push(emitirPremio(2));
  }
  if(datos.sellos.length === Object.keys(CONFIG.estaciones).length && !datos.granPremio) {
    datos.granPremio = true; nuevos.push(emitirPremio(3));
  }
  guardar(); return nuevos;
}
