// QuestHub · Detalles de app grande para toda la app (no solo Comunidad):
// buscador con sugerencias en vivo, fotos que aparecen suave, píldora animada en la barra inferior,
// botón "volver arriba", saludo según la hora y cabecera fija en la ficha del negocio.
import {t,cat,CATEGORIAS} from './idiomas.js';
import {esc,icon,enlaceFicha,enlaceExplorar,urlSegura,dialogo,vistos,imagen} from './interfaz.js';
import {listar,leer,demo} from './datos.js';
import {esFavorito,alternarFavorito,estadoHorario} from './extras.js';
import {aviso} from './comunidad.js';
import {datosPerfil} from './cuenta.js';
import {tc} from './comunidad-textos.js';

const main=document.querySelector('#contenido');
const plano=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const vibrar=ms=>{try{navigator.vibrate?.(ms);}catch{}};

// ---------- Fotos que aparecen suave al cargar ----------
function suavizar(raiz){
  raiz.querySelectorAll?.('img:not([data-s])').forEach(img=>{
    img.dataset.s='1';
    if(img.complete&&img.naturalWidth)return;
    img.classList.add('aparece');
    const listo=()=>img.classList.add('cargada');
    img.addEventListener('load',listo,{once:true});img.addEventListener('error',listo,{once:true});
  });
}

// ---------- Saludo según la hora ----------
function saludo(){
  const h1=main.querySelector('.postal-int h1');
  if(!h1||main.querySelector('.saludo'))return;
  const h=new Date().getHours(),k=h<12?'bDias':h<19?'bTardes':'bNoches';
  const nombre=String(datosPerfil()?.nombre||'').trim().split(/\s+/)[0];
  h1.insertAdjacentHTML('beforebegin',`<p class="saludo">${icon(h<19?'sol':'tema')}<span>${esc(tc(k))}${nombre?', '+esc(nombre):''}</span></p>`);
}

// ---------- Píldora que se desliza en la barra inferior ----------
let posPildora=null;
function pildora(){
  const nav=document.querySelector('#abajo');if(!nav||getComputedStyle(nav).display==='none')return;
  let p=nav.querySelector('.abajo-pildora');
  // La barra se vuelve a dibujar en cada pantalla: la píldora nueva arranca donde estaba la anterior y se desliza.
  if(!p){p=document.createElement('span');p.className='abajo-pildora';p.setAttribute('aria-hidden','true');
    if(posPildora){p.style.transform=posPildora.t;p.style.width=posPildora.w;}nav.prepend(p);void p.offsetWidth;}
  const a=nav.querySelector('a[aria-current]');
  if(!a){p.style.opacity='0';return;}
  p.style.opacity='1';p.style.width=a.offsetWidth-12+'px';p.style.transform=`translateX(${a.offsetLeft+6}px)`;
  posPildora={t:p.style.transform,w:p.style.width};
}
document.addEventListener('click',e=>{const a=e.target.closest('#abajo a');if(a){a.classList.remove('rebota');void a.offsetWidth;a.classList.add('rebota');vibrar(6);}});
addEventListener('resize',pildora);

// ---------- Volver arriba ----------
const arriba=Object.assign(document.createElement('button'),{type:'button',className:'arriba-btn',innerHTML:icon('arrow')});
arriba.setAttribute('aria-label',tc('volverArriba'));arriba.hidden=true;
arriba.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
document.body.append(arriba);
let ultimoY=0;
addEventListener('scroll',()=>{
  const y=scrollY;arriba.hidden=!(y>1400&&y<ultimoY);ultimoY=y;
  fichaFija?.classList.toggle('visible',!!fichaTitulo&&fichaTitulo.getBoundingClientRect().bottom<70);
},{passive:true});

// ---------- Cabecera fija en la ficha ----------
let fichaFija=null,fichaTitulo=null;
function ficha(){
  const art=main.querySelector('.ficha');
  if(!art){fichaFija?.remove();fichaFija=null;fichaTitulo=null;return;}
  if(fichaFija&&document.body.contains(fichaFija)&&fichaFija.dataset.cod===location.hash)return;
  fichaFija?.remove();
  fichaTitulo=art.querySelector('.ficha-titulo h1');
  const volver=art.querySelector('.fila-cab .enlace')?.getAttribute('href')||'#/explorar';
  fichaFija=document.createElement('div');fichaFija.className='ficha-fija';fichaFija.dataset.cod=location.hash;
  fichaFija.innerHTML=`<a class="redondo boton" href="${esc(volver)}" aria-label="${esc(t('volver'))}">${icon('back')}</a><b>${esc(fichaTitulo?.textContent||'')}</b>
    <button type="button" class="redondo" data-fijo-fav aria-label="${esc(t('guardar'))}">${icon('corazon')}</button>`;
  const fav=art.querySelector('#guardar'),b=fichaFija.querySelector('[data-fijo-fav]');
  const copiar=()=>b.classList.toggle('activo',fav?.classList.contains('activo'));copiar();
  b.onclick=()=>{fav?.click();copiar();vibrar(10);};
  fav?.addEventListener('click',()=>setTimeout(copiar));
  document.body.append(fichaFija);
}

// ---------- Buscador con sugerencias en vivo ----------
let control=null;
function cerrarSug(form){form?.querySelector('.sugerencias')?.remove();form?.classList.remove('con-sug');}
async function sugerir(input){
  const form=input.closest('form'),q=input.value.trim();
  if(q.length<2){cerrarSug(form);return;}
  control?.abort();control=new AbortController();const yo=control;
  const pq=plano(q);
  const cats=Object.keys(CATEGORIAS).filter(k=>plano(cat(k)).includes(pq)).slice(0,3);
  const ciudades=[...(form.querySelector('select[name=ciudad]')?.options||[])].map(o=>o.value).filter(c=>c&&plano(c).includes(pq)).slice(0,3);
  let lugares=[];
  try{lugares=(await listar({buscar:q},yo.signal)).slice(0,5);}catch{}
  if(yo!==control||input.value.trim()!==q)return;
  const sec=(titulo,items)=>items.length?`<p class="sug-titulo">${esc(titulo)}</p>${items.join('')}`:'';
  const html=sec(tc('sugLugares'),lugares.map(f=>`<a class="sug-item" role="option" href="${enlaceFicha(f.codigo)}">${urlSegura(f.portada)?`<img src="${esc(urlSegura(f.portada))}" alt="">`:`<span class="sug-ic">${icon(f.categoria)}</span>`}<span><b>${esc(f.nombre)}</b><small>${esc([cat(f.categoria),f.ciudad].filter(Boolean).join(' · '))}</small></span></a>`))+
    sec(tc('sugCategorias'),cats.map(k=>`<a class="sug-item" role="option" href="${enlaceExplorar({categoria:k})}"><span class="sug-ic">${icon(k)}</span><span><b>${esc(cat(k))}</b></span></a>`))+
    sec(tc('sugCiudades'),ciudades.map(c=>`<a class="sug-item" role="option" href="${enlaceExplorar({ciudad:c})}"><span class="sug-ic">${icon('pin')}</span><span><b>${esc(c)}</b></span></a>`))+
    `<button type="submit" class="sug-item sug-todos" role="option">${icon('buscar')}<span>${esc(tc('verResultados',{q}))}</span></button>`;
  let caja=form.querySelector('.sugerencias');
  if(!caja){caja=document.createElement('div');caja.className='sugerencias';caja.setAttribute('role','listbox');form.append(caja);}
  caja.innerHTML=html;form.classList.add('con-sug');input.setAttribute('aria-expanded','true');
  caja.querySelectorAll('a.sug-item').forEach(a=>a.addEventListener('mousedown',e=>e.preventDefault()));
}
let esperaSug;
document.addEventListener('input',e=>{
  const i=e.target;if(!i.matches?.('#buscar input[name=buscar]'))return;
  clearTimeout(esperaSug);esperaSug=setTimeout(()=>sugerir(i),220);
});
document.addEventListener('keydown',e=>{
  const i=e.target;if(!i.matches?.('#buscar input[name=buscar]'))return;
  const form=i.closest('form'),items=[...form.querySelectorAll('.sug-item')];
  if(e.key==='Escape'){cerrarSug(form);return;}
  if(!items.length||!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  let n=items.findIndex(x=>x.classList.contains('activo'));
  if(e.key==='Enter'){if(n>-1&&items[n].tagName==='A'){e.preventDefault();location.hash=items[n].getAttribute('href');cerrarSug(form);}return;}
  e.preventDefault();n=(n+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;
  items.forEach((x,k)=>x.classList.toggle('activo',k===n));items[n].scrollIntoView({block:'nearest'});
});
document.addEventListener('focusout',e=>{if(e.target.matches?.('#buscar input[name=buscar]'))setTimeout(()=>cerrarSug(e.target.closest('form')),150);});
document.addEventListener('submit',e=>{if(e.target.id==='buscar')cerrarSug(e.target);},true);

// ---------- Rapidez: la ficha se precarga al poner el dedo o el mouse encima ----------
const precargadas=new Set();
const precargar=e=>{const a=e.target.closest?.('a[href^="#/n/"]');if(!a)return;const cod=decodeURIComponent(a.getAttribute('href').slice(4));
  if(!cod||precargadas.has(cod)||precargadas.size>40)return;precargadas.add(cod);leer(cod).catch(()=>precargadas.delete(cod));};
document.addEventListener('pointerover',precargar,{passive:true});document.addEventListener('touchstart',precargar,{passive:true});

// ---------- Conexión: avisos al perderla y al recuperarla ----------
addEventListener('offline',()=>aviso(tc('sinRed')));
addEventListener('online',()=>aviso(tc('conexionOk')));

// ---------- Vista previa al mantener presionada una tarjeta (como "peek" de Instagram) ----------
let presion=null,sinClic=false;
document.addEventListener('touchstart',e=>{
  const a=e.target.closest?.('.tarjeta');if(!a||e.touches.length>1)return;
  const x=e.touches[0].clientX,y=e.touches[0].clientY;
  presion=setTimeout(()=>{presion=null;sinClic=true;vibrar(12);vistaPrevia(a);},480);
  a.addEventListener('touchmove',function mover(ev){if(Math.hypot(ev.touches[0].clientX-x,ev.touches[0].clientY-y)>10){clearTimeout(presion);presion=null;a.removeEventListener('touchmove',mover);}},{passive:true});
},{passive:true});
document.addEventListener('touchend',()=>{clearTimeout(presion);presion=null;},{passive:true});
document.addEventListener('click',e=>{if(sinClic&&e.target.closest('.tarjeta')){e.preventDefault();e.stopPropagation();}sinClic=false;},true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.tarjeta')&&matchMedia('(pointer:coarse)').matches)e.preventDefault();});
function vistaPrevia(a){
  const cod=decodeURIComponent(a.getAttribute('href').slice(4)),f=vistos.get(cod);if(!f)return;
  const est=estadoHorario(f.horarios),fav=esFavorito(f.codigo);
  const d=dialogo(f.nombre,`<div class="peek">${imagen(f.portada,f.nombre)||`<span class="peek-sin">${icon(f.categoria)}</span>`}
    <div class="peek-datos"><small>${esc(cat(f.categoria))}</small><b>${esc(f.nombre)}</b><p>${esc([f.subtipo,f.barrio,f.ciudad].filter(Boolean).join(' · '))}</p>
    <p class="peek-chips">${f.calificacion?`<span>${icon('estrella')} ${esc(f.calificacion)}</span>`:''}${est?`<span class="${est.abierto?'si':'no'}">${esc(est.abierto?t('abierto'):t('cerrado'))}</span>`:''}</p></div>
    <div class="peek-acciones"><a class="primario boton" href="${enlaceFicha(f.codigo)}">${icon('arrow')}${esc(tc('verNegocio'))}</a>
      <button type="button" class="boton ${fav?'activo':''}" data-pfav aria-pressed="${fav}">${icon('corazon')}</button>
      <button type="button" class="boton" data-pcomp aria-label="${esc(tc('compartir'))}">${icon('compartir')}</button></div></div>`,'hoja peek-dialogo');
  d.querySelector('[data-pfav]').onclick=e=>{const si=alternarFavorito(f);e.currentTarget.classList.toggle('activo',si);e.currentTarget.setAttribute('aria-pressed',si);vibrar(10);
    document.querySelectorAll(`[data-fav="${CSS.escape(f.codigo)}"]`).forEach(b=>{b.classList.toggle('activo',si);b.setAttribute('aria-pressed',si);});};
  d.querySelector('[data-pcomp]').onclick=async()=>{const url=location.origin+location.pathname+(demo?'?demo=1':'')+enlaceFicha(f.codigo);
    try{if(navigator.share)await navigator.share({title:f.nombre,url});else{await navigator.clipboard.writeText(url);aviso(tc('enlaceCopiado'));}}catch{}};
}

// ---------- Atajo "/" para buscar (computador) ----------
document.addEventListener('keydown',e=>{
  if(e.key!=='/'||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)||document.querySelector('dialog[open]'))return;
  const i=document.querySelector('#buscar input[name=buscar],.buscar-gente input');if(!i)return;e.preventDefault();i.focus();i.select?.();
});

// ---------- Deslizar hacia abajo para recargar (inicio, explorar, guardados, experiencias) ----------
if(matchMedia('(pointer:coarse)').matches){
  const ind=document.createElement('div');ind.className='ptr ptr-app';ind.innerHTML=icon('nuevo');document.body.append(ind);
  let y0=null,dy=0;
  const aplica=()=>/^#\/(explorar|guardados|experiencias)?(\?|$)/.test(location.hash||'#/')&&!document.querySelector('dialog[open]');
  document.addEventListener('touchstart',e=>{y0=scrollY<=0&&aplica()&&!e.target.closest('.carril,.carril-tarjetas,.galeria,.mapa,.sugerencias')?e.touches[0].clientY:null;dy=0;},{passive:true});
  document.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);ind.style.setProperty('--d',Math.min(dy,110)+'px');ind.classList.toggle('listo',dy>85);},{passive:true});
  document.addEventListener('touchend',()=>{if(y0!=null&&dy>85){ind.classList.add('girando');vibrar(10);setTimeout(()=>{dispatchEvent(new HashChangeEvent('hashchange'));setTimeout(()=>{ind.classList.remove('girando');ind.style.setProperty('--d','0px');},700);},200);}
    else ind.style.setProperty('--d','0px');y0=null;},{passive:true});
}

// ---------- Vibración leve en botones principales ----------
document.addEventListener('click',e=>{if(e.target.closest('.primario,.solicitar-exp,[data-fav],.corazon-ficha'))vibrar(8);},{passive:true});

// ---------- Búsqueda por voz (micrófono en el buscador) ----------
const Reconocer=window.SpeechRecognition||window.webkitSpeechRecognition;
const LOCALES={es:'es-CO',en:'en-US',fr:'fr-FR',pt:'pt-BR',de:'de-DE',it:'it-IT',nl:'nl-NL',zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',ru:'ru-RU',ar:'ar-SA'};
function microfono(){
  if(!Reconocer)return;
  main.querySelectorAll('#buscar .texto-busca:not([data-mic])').forEach(label=>{
    label.dataset.mic='1';
    const b=Object.assign(document.createElement('button'),{type:'button',className:'mic-buscar',innerHTML:icon('mic')});
    b.setAttribute('aria-label',tc('hablaBuscar'));
    label.append(b);
    b.onclick=e=>{
      e.preventDefault();
      const input=label.querySelector('input'),form=label.closest('form');
      const r=new Reconocer();r.lang=LOCALES[document.documentElement.lang]||'es-CO';r.interimResults=true;r.maxAlternatives=1;
      const antes=input.placeholder;input.placeholder=tc('escuchando');b.classList.add('escuchando');vibrar(10);
      r.onresult=ev=>{const txt=[...ev.results].map(x=>x[0].transcript).join(' ');input.value=txt;input.dispatchEvent(new Event('input',{bubbles:true}));
        if(ev.results[ev.results.length-1].isFinal){r.stop();setTimeout(()=>form.requestSubmit(),250);}};
      r.onend=()=>{b.classList.remove('escuchando');input.placeholder=antes;};
      r.onerror=()=>{b.classList.remove('escuchando');input.placeholder=antes;};
      try{r.start();}catch{b.classList.remove('escuchando');}
    };
  });
}

// ---------- Clima en vivo (Open-Meteo, gratis y sin clave) ----------
const CLIMA_CACHE=new Map();
function climaDe(lat,lng){
  const k=lat.toFixed(2)+','+lng.toFixed(2);
  if(!CLIMA_CACHE.has(k))CLIMA_CACHE.set(k,fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,is_day&timezone=auto`)
    .then(r=>r.ok?r.json():null).then(j=>j?.current?{t:Math.round(j.current.temperature_2m),c:j.current.weather_code,dia:j.current.is_day!==0}:null).catch(()=>null));
  return CLIMA_CACHE.get(k);
}
const tipoClima=(c,dia=true)=>c<=1?(dia?'sol':'noche'):c<=3?'nubes':c===45||c===48?'niebla':c>=95?'tormenta':'lluvia';
const iconoClima=(c,dia=true)=>{const k=tipoClima(c,dia);return k==='sol'?icon('sol'):k==='noche'?icon('tema'):k==='tormenta'?icon('rayo'):icon(k==='lluvia'?'lluvia':'nube');};
async function climaInicio(){
  const chip=main.querySelector('.postal .lugar');if(!chip||chip.dataset.clima)return;chip.dataset.clima='1';
  const c=await climaDe(10.4236,-75.5478);if(!c||!chip.isConnected)return;
  chip.insertAdjacentHTML('beforeend',`<span class="clima-chip">${iconoClima(c.c,c.dia)}${c.t}° ${esc(tc('c_'+tipoClima(c.c,c.dia)))}</span>`);
}
async function climaFicha(){
  const cab=main.querySelector('.ficha-titulo');if(!cab||cab.dataset.clima)return;cab.dataset.clima='1';
  const cod=decodeURIComponent((location.hash.match(/^#\/n\/([^?]+)/)||[])[1]||'');const f=vistos.get(cod);
  const lat=Number(f?.lat??f?.ubicacion?.lat),lng=Number(f?.lng??f?.ubicacion?.lng);if(!Number.isFinite(lat)||!Number.isFinite(lng))return;
  const c=await climaDe(lat,lng);if(!c||!cab.isConnected)return;
  cab.insertAdjacentHTML('beforeend',`<p class="ficha-clima" title="${esc(tc('climaAhora',{c:f.ciudad||''}))}">${iconoClima(c.c,c.dia)}${c.t}° · ${esc(tc('c_'+tipoClima(c.c,c.dia)))} · ${esc(f.ciudad||'')}</p>`);
}

// ---------- Vigilar cambios de pantalla ----------
let pendiente=false;
new MutationObserver(muts=>{
  for(const m of muts)m.addedNodes.forEach(n=>n.nodeType===1&&(n.tagName==='IMG'?suavizar(n.parentElement||n):suavizar(n)));
  if(pendiente)return;pendiente=true;
  requestAnimationFrame(()=>{pendiente=false;saludo();ficha();pildora();microfono();climaInicio();climaFicha();});
}).observe(document.body,{childList:true,subtree:true});
suavizar(document);saludo();ficha();pildora();microfono();climaInicio();climaFicha();
