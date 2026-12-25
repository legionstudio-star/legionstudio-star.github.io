// Kit del viajero: cambio de moneda, frases para mostrar o escuchar, y lugares cerca de una ficha.
import {listar} from './datos.js';
import {esc,icon,imagen,dialogo,enlaceFicha,vistos} from './interfaz.js';
import {idioma,t,cat,locale,nombreIdioma} from './idiomas.js';
import {km,textoKm,estadoHorario} from './extras.js';
import {posicion} from './mapa.js';
import {DIVISAS,ATRIBUCION,tasasGuardadas,pesosPor,actualizarTasas} from './tasas.js';
import {FRASES,IDIOMAS_FRASES,HABLA_ESPANOL} from './kit-frases.js';
import {tk} from './kit-textos.js';

export const tarjetaKit=()=>`<a class="viaje-portada kit-portada" href="#/kit"><span class="viaje-sello">${icon('traducir')}</span><span><b>${esc(tk('titulo'))}</b><small>${esc(tk('texto'))}</small></span>${icon('arrow')}</a>`;

// ---------- Cambio de moneda ----------
const CLAVE_DIVISA='qh.publico.divisa', CLAVE_IDIOMA='qh.publico.frases', BILLETES=[10000,20000,50000,100000];
const leer=k=>{try{return localStorage.getItem(k);}catch{return null;}};
const poner=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
const POR_IDIOMA={fr:'EUR',de:'EUR',it:'EUR',nl:'EUR',pt:'BRL',zh:'CNY',ja:'JPY',ko:'KRW',ru:'RUB'};
function divisaInicial(){
  const elegida=leer(CLAVE_DIVISA), precios=leer('qh.publico.moneda');
  return [elegida,precios,POR_IDIOMA[idioma]].find(x=>DIVISAS.includes(x))||'USD';
}
const nombreDivisa=c=>{try{const n=new Intl.DisplayNames([locale],{type:'currency'}).of(c);return n.charAt(0).toLocaleUpperCase(locale)+n.slice(1);}catch{return c;}};
const numero=(n,dec)=>new Intl.NumberFormat(locale,{maximumFractionDigits:dec}).format(n);
// Acepta "1.250,50", "1,250.50" y "1250.5". Los pesos nunca llevan decimales.
export function leerNumero(texto,entero=false){
  let s=String(texto).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replaceAll('٫','.').replaceAll('٬',',').replace(/[^\d.,]/g,'');
  // "50.000,00" pegado: los centavos se descartan. "50.00" a medio borrar sigue siendo 5.000.
  if(entero)s=s.replace(/^(.*\.\d{3}),\d{1,2}$|^(.*,\d{3})\.\d{1,2}$/,'$1$2').replace(/[.,]/g,'');
  else{const m=s.match(/^(.*)[.,](\d{0,2})$/);s=m?m[1].replace(/[.,]/g,'')+'.'+m[2]:s.replace(/[.,]/g,'');}
  const n=parseFloat(s);
  return Number.isFinite(n)?Math.min(n,1e12):null;
}
function activarCambio(main,vigente){
  const cop=main.querySelector('#kit-cop'), otra=main.querySelector('#kit-otra'), sel=main.querySelector('#kit-divisa'), nota=main.querySelector('#kit-tasa');
  let manda='cop', valor=50000;
  const calcular=()=>{
    const tasa=pesosPor(sel.value), dec=['JPY','KRW','CLP'].includes(sel.value)?0:2, guardada=tasasGuardadas();
    otra.disabled=!tasa;
    if(manda==='cop')otra.value=tasa&&valor!=null?numero(valor/tasa,dec):'';
    else cop.value=tasa&&valor!=null?numero(valor*tasa,0):'';
    const conoce=!!guardada&&(sel.value==='USD'||!!guardada.porUSD[sel.value]);
    nota.innerHTML=esc(!tasa?tk('sinTasa'):conoce?tk('tasa',{f:new Intl.DateTimeFormat(locale,{day:'numeric',month:'long',timeZone:'UTC'}).format(guardada.fecha)}):tk('tasaFija'))+(conoce?' '+ATRIBUCION:'');
  };
  cop.oninput=()=>{manda='cop';valor=leerNumero(cop.value,true);calcular();};
  otra.oninput=()=>{manda='otra';valor=leerNumero(otra.value);calcular();};
  // Los puntos de miles se ponen al salir del campo, para no mover el cursor mientras se escribe.
  cop.onblur=()=>{const n=leerNumero(cop.value,true);cop.value=n==null?'':numero(n,0);};
  // Si mandaba la otra moneda, al cambiarla se conservan los pesos que se ven.
  sel.onchange=()=>{poner(CLAVE_DIVISA,sel.value);if(manda==='otra'){manda='cop';valor=leerNumero(cop.value,true);}calcular();};
  main.querySelectorAll('[data-billete]').forEach(b=>b.onclick=()=>{manda='cop';valor=Number(b.dataset.billete);cop.value=numero(valor,0);calcular();});
  cop.value=numero(valor,0);calcular();
  actualizarTasas().then(()=>{if(vigente()&&cop.isConnected)calcular();});
}

// ---------- Frases ----------
const VOZ={es:'es-CO',en:'en-US',fr:'fr-FR',pt:'pt-BR',de:'de-DE',it:'it-IT',nl:'nl-NL',zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',ru:'ru-RU',ar:'ar-SA'};
const habla=()=>'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
function vozDe(c){
  const voces=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().replace('_','-').split('-')[0]===c), pide=v=>v.lang.replace('_','-');
  return voces.find(v=>pide(v)===VOZ[c])||(c==='es'&&voces.find(v=>/^es-(MX|US|419)/i.test(pide(v))))||voces[0]||null;
}
// Con la lista de voces cargada y ninguna del idioma, es mejor no ofrecer audio que leerlo con otro acento.
const puedeHablar=c=>habla()&&(!speechSynthesis.getVoices().length||!!vozDe(c));
function decir(texto,c){
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(texto), voz=vozDe(c);
  u.lang=voz?.lang||VOZ[c];if(voz)u.voice=voz;u.rate=.9;
  speechSynthesis.speak(u);
}
if(habla()){speechSynthesis.getVoices();addEventListener('hashchange',()=>speechSynthesis.cancel());}
// Quien usa la app en español elige a qué idioma traducir; los demás ven la frase en español.
const destino=()=>{if(idioma!=='es')return 'es';const c=leer(CLAVE_IDIOMA);return IDIOMAS_FRASES.includes(c)&&c!=='es'?c:'en';};
function mostrarFrase(frase,c){
  const suena=puedeHablar(c), texto=frase[IDIOMAS_FRASES.indexOf(c)];
  const d=dialogo(tk('frases'),`<div class="kit-grande"><p lang="${c}" dir="auto">${esc(texto)}</p><small dir="auto">${esc(frase[IDIOMAS_FRASES.indexOf(idioma)])}</small></div>${suena?`<button type="button" class="primario kit-oir">${icon('play')}${esc(tk('escuchar'))}</button>`:''}`,'hoja kit-hoja');
  const b=d.querySelector('.kit-oir');if(b)b.onclick=()=>decir(texto,c);
  d.addEventListener('close',()=>{if(habla())speechSynthesis.cancel();});
}
// Quien ya habla español no necesita decir que no lo habla: pregunta si le entienden.
const frasesDe=grupo=>FRASES[grupo].map((f,i)=>idioma==='es'&&grupo==='saludar'&&i===2?HABLA_ESPANOL:f);
function pintarFrases(caja,grupo){
  const c=destino(), mio=IDIOMAS_FRASES.indexOf(idioma), suyo=IDIOMAS_FRASES.indexOf(c);
  caja.innerHTML=`<div class="carril kit-grupos" role="group" aria-label="${esc(tk('frases'))}">${Object.keys(FRASES).map(g=>`<button type="button" data-grupo="${g}" aria-pressed="${g===grupo}">${esc(tk(g))}</button>`).join('')}</div>
    <ul class="kit-frases">${frasesDe(grupo).map((f,i)=>`<li><button type="button" data-frase="${i}"><b lang="${c}" dir="auto">${esc(f[suyo])}</b><small dir="auto">${esc(f[mio])}</small></button></li>`).join('')}</ul>`;
  caja.querySelectorAll('[data-grupo]').forEach(b=>b.onclick=()=>{const x=caja.querySelector('.kit-grupos').scrollLeft;pintarFrases(caja,b.dataset.grupo);caja.querySelector('.kit-grupos').scrollLeft=x;caja.querySelector(`[data-grupo="${b.dataset.grupo}"]`).focus({preventScroll:true});});
  caja.querySelectorAll('[data-frase]').forEach(b=>b.onclick=()=>mostrarFrase(frasesDe(grupo)[b.dataset.frase],c));
}

export function paginaKit(main,vigente){
  const actual=divisaInicial();
  main.innerHTML=`<section class="explora kit"><h1>${esc(tk('titulo'))}</h1>
    <section class="kit-bloque"><h2>${esc(tk('cambio'))}</h2>
      <div class="kit-cambio"><label><span>${esc(tk('pesos'))}</span><input id="kit-cop" type="text" inputmode="numeric" autocomplete="off" maxlength="16"></label>
        <label><span>${esc(nombreDivisa(actual))}</span><input id="kit-otra" type="text" inputmode="decimal" autocomplete="off" maxlength="16"></label>
        <label><span>${esc(tk('moneda'))}</span><select id="kit-divisa">${DIVISAS.map(c=>`<option value="${c}" ${c===actual?'selected':''}>${c} · ${esc(nombreDivisa(c))}</option>`).join('')}</select></label></div>
      <div class="kit-billetes" role="group" aria-label="${esc(tk('pesos'))}">${BILLETES.map(n=>`<button type="button" data-billete="${n}">$ ${esc(numero(n,0))}</button>`).join('')}</div>
      <p class="viaje-nota" id="kit-tasa"></p></section>
    <section class="kit-bloque"><h2>${esc(tk('frases'))}</h2><p class="viaje-nota">${esc(tk('frasesTexto'))}</p>
      ${idioma==='es'?`<label class="kit-idioma"><span>${esc(tk('idiomaFrases'))}</span><select id="kit-idioma">${IDIOMAS_FRASES.filter(c=>c!=='es').map(c=>`<option value="${c}" ${c===destino()?'selected':''}>${esc(nombreIdioma(c))}</option>`).join('')}</select></label>`:''}
      <div id="kit-lista"></div></section>
    <a class="emergencia" href="tel:123">${icon('ayuda')}<span><b>${t('emergencia')}</b><small>${t('emergenciaTexto')}</small></span></a></section>`;
  activarCambio(main,vigente);
  main.querySelector('#kit-divisa').addEventListener('change',e=>{main.querySelector('#kit-otra').previousElementSibling.textContent=nombreDivisa(e.target.value);});
  const caja=main.querySelector('#kit-lista');pintarFrases(caja,'saludar');
  const sel=main.querySelector('#kit-idioma');
  if(sel)sel.onchange=()=>{poner(CLAVE_IDIOMA,sel.value);pintarFrases(caja,caja.querySelector('[aria-pressed=true]').dataset.grupo);};
}

// ---------- Cerca de aquí (en la ficha) ----------
const RADIO=15;
export async function cercaDe(el,f){
  const p=posicion(f), caja=el.querySelector('#cerca');
  if(!caja||!p)return;
  try{
    // Sin filtrar por ciudad: así aparecen también los del municipio vecino.
    let todos=await listar();
    // La lista general llega hasta 300 negocios; si se llena, se suman los de la misma ciudad.
    if(todos.length>=300&&f.ciudad)todos=[...new Map([...todos,...await listar({ciudad:f.ciudad})].map(x=>[x.codigo,x])).values()];
    const lista=todos.filter(x=>x.codigo!==f.codigo&&posicion(x)).map(x=>({x,d:km(p,posicion(x))})).filter(({d})=>d<=RADIO).sort((a,b)=>a.d-b.d).slice(0,8);
    if(!caja.isConnected||!lista.length)return;
    caja.innerHTML=`<h2>${esc(tk('cerca'))}</h2><div class="carril cerca-carril">${lista.map(({x,d})=>{vistos.set(x.codigo,x);const e=estadoHorario(x.horarios);
      return `<a class="cerca-lugar" href="${enlaceFicha(x.codigo)}"><span class="viaje-foto">${imagen(x.portada,'')||icon(x.categoria)}</span><span><b>${esc(x.nombre)}</b><small>${esc(cat(x.categoria))}</small><small>${esc([textoKm(d),e&&t(e.abierto?'abierto':'cerrado')].filter(Boolean).join(' · '))}</small></span></a>`;}).join('')}</div>`;
    caja.hidden=false;
  }catch(e){if(e.name!=='AbortError')console.warn('[qh] cerca',e.message);}
}
