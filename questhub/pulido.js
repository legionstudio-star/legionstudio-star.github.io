// QuestHub · Detalles de app grande para toda la app (no solo Comunidad):
// buscador con sugerencias en vivo, fotos que aparecen suave, píldora animada en la barra inferior,
// botón "volver arriba", saludo según la hora y cabecera fija en la ficha del negocio.
import {t,cat,CATEGORIAS} from './idiomas.js';
import {esc,icon,enlaceFicha,enlaceExplorar,urlSegura} from './interfaz.js';
import {listar} from './datos.js';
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

// ---------- Vigilar cambios de pantalla ----------
let pendiente=false;
new MutationObserver(muts=>{
  for(const m of muts)m.addedNodes.forEach(n=>n.nodeType===1&&(n.tagName==='IMG'?suavizar(n.parentElement||n):suavizar(n)));
  if(pendiente)return;pendiente=true;
  requestAnimationFrame(()=>{pendiente=false;saludo();ficha();pildora();});
}).observe(document.body,{childList:true,subtree:true});
suavizar(document);saludo();ficha();pildora();
