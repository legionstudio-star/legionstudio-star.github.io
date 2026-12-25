// Tasa de cambio del día (solo de referencia, no se cobra con ella). Se guarda para usarla sin internet.
// Fuente gratis con atribución obligatoria: https://www.exchangerate-api.com/docs/free
import {COP_POR_USD, COP_POR_EUR} from './config.js';
const CLAVE='qh.publico.tasas', URL_TASAS='https://open.er-api.com/v6/latest/USD', CADA=12*36e5;
export const DIVISAS=['USD','EUR','GBP','CAD','AUD','CHF','BRL','MXN','ARS','CLP','PEN','JPY','CNY','KRW','RUB','AED'];
export const ATRIBUCION='<a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a>';
let enMemoria=null; // por si el celular no deja guardar (almacenamiento lleno)
const buena=n=>Number.isFinite(n)&&n>0;
// {fecha, pedido, porUSD:{COP, EUR...}} o null si nunca se ha podido consultar.
export function tasasGuardadas(){
  try{const v=JSON.parse(localStorage.getItem(CLAVE));return v&&buena(v.porUSD?.COP)&&buena(v.fecha)&&!(enMemoria?.pedido>v.pedido)?v:enMemoria;}catch{return enMemoria;}
}
// Cuántos pesos vale una unidad de la moneda; null si no se conoce.
export function pesosPor(moneda){
  const v=tasasGuardadas()?.porUSD;
  if(v&&moneda==='USD')return v.COP;
  if(v&&buena(v[moneda]))return v.COP/v[moneda];
  return {USD:COP_POR_USD,EUR:COP_POR_EUR}[moneda]??null;
}
let enCurso=null;
export function actualizarTasas(){
  const v=tasasGuardadas();
  if(v&&Math.abs(Date.now()-v.pedido)<CADA)return Promise.resolve(v);
  return enCurso??=(async()=>{
    try{
      const r=await fetch(URL_TASAS,{signal:AbortSignal.timeout(10000),referrerPolicy:'no-referrer',credentials:'omit'}), d=await r.json();
      // Un valor absurdo del servicio no debe llegar a los precios.
      if(!r.ok||d.result!=='success'||!(d.rates?.COP>1000&&d.rates.COP<20000))throw new Error('tasas');
      const nuevo={fecha:d.time_last_update_unix*1000,pedido:Date.now(),porUSD:Object.fromEntries(['COP',...DIVISAS].filter(k=>buena(d.rates[k])).map(k=>[k,d.rates[k]]))};
      enMemoria=nuevo;try{localStorage.setItem(CLAVE,JSON.stringify(nuevo));}catch{}
      return nuevo;
    }catch{return v;}
    finally{enCurso=null;}
  })();
}
