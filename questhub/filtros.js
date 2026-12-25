// Filtros de Explorar: idioma en que atienden, precio y calificación. Viajan en la dirección para poder compartirlos.
import {esc,icon,dialogo,enlaceExplorar} from './interfaz.js';
import {t,valor} from './idiomas.js';
import {tp} from './plan-textos.js';
export const CLAVES_FILTRO=['habla','precio','nota'];
const NOTAS=['4','4.5','4.8'];
export const nivelPrecio=f=>String(f.rango||'').match(/^\$+/)?.[0].length||0;
export function aplicarFiltros(filas,f){
  const nota=NOTAS.includes(f.nota)?Number(f.nota):0, precio=/^[1-4]$/.test(f.precio)?Number(f.precio):0;
  return filas.filter(x=>(!f.habla||(x.idiomas||[]).includes(f.habla))&&(!precio||nivelPrecio(x)===precio)&&(!nota||Number(x.calificacion)>=nota));
}
// La dirección la puede escribir cualquiera: solo cuentan los valores que existen.
const activos=f=>[f.habla,/^[1-4]$/.test(f.precio),NOTAS.includes(f.nota)].filter(Boolean).length;
export const botonFiltros=f=>`<button type="button" class="filtro ${activos(f)?'activo':''}" id="filtros" aria-haspopup="dialog">${icon('lista')}${esc(tp('filtros'))}${activos(f)?` <b>${activos(f)}</b>`:''}</button>`;
export function activarFiltros(main,f,filas){
  const b=main.querySelector('#filtros');if(!b)return;
  b.onclick=()=>{
    const elegido={habla:f.habla,precio:f.precio,nota:f.nota};
    // El español lo hablan todos: como filtro no separa nada.
    const lenguas=[...new Set([...filas.flatMap(x=>x.idiomas||[]).filter(x=>!['Español','Otro'].includes(x)),f.habla].filter(Boolean))].sort((a,b)=>valor(a).localeCompare(valor(b)));
    const grupo=(k,titulo,ops)=>`<fieldset class="filtro-grupo"><legend>${esc(titulo)}</legend><div>${[['',tp('cualquiera')],...ops].map(([v,l])=>`<button type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="${(elegido[k]||'')===v}">${l===v&&k==='precio'?'$'.repeat(v):esc(l)}</button>`).join('')}</div></fieldset>`;
    const d=dialogo(tp('filtros'),`${lenguas.length?grupo('habla',tp('hablan'),lenguas.map(x=>[x,valor(x)])):''}${grupo('precio',tp('precio'),['1','2','3','4'].map(x=>[x,x]))}${grupo('nota',tp('minimo'),NOTAS.map(x=>[x,x+' +']))}
      <div class="filtro-pie"><button type="button" class="texto" data-limpiar>${esc(t('quitar'))}</button><button type="button" class="primario" data-ver aria-live="polite"></button></div>`,'hoja filtros-hoja');
    const cuenta=()=>{d.querySelector('[data-ver]').textContent=tp('ver',{n:aplicarFiltros(filas,elegido).length});
      d.querySelectorAll('[data-k]').forEach(x=>x.setAttribute('aria-pressed',(elegido[x.dataset.k]||'')===x.dataset.v));};
    d.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{elegido[x.dataset.k]=x.dataset.v;cuenta();});
    d.querySelector('[data-limpiar]').onclick=()=>{for(const k of CLAVES_FILTRO)elegido[k]='';cuenta();};
    d.querySelector('[data-ver]').onclick=()=>{d.close();location.hash=enlaceExplorar({...f,...elegido});};
    cuenta();
  };
}
