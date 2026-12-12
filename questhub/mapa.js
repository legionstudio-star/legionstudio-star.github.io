// Mapa de QuestHub: vectorial (MapLibre + OpenFreeMap, gratis y con uso comercial), con 3D, estilos día/noche,
// pines tipo píldora y un carrusel de tarjetas sincronizado con el mapa. Si el navegador no puede (sin WebGL),
// se usa el mapa sencillo de antes (Leaflet).
import {REGISTRO,CLAVE_CARTO} from './config.js';
import {esc,icon,imagen,enlaceFicha,rango} from './interfaz.js';
import {cat,t} from './idiomas.js';
import {pedirUbicacion,estadoHorario,posicionActual,km,textoKm} from './extras.js';
import {tc} from './comunidad-textos.js';
import {comoLlegar} from './rutas.js';

const ML='https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl';
const ESTILO=k=>'https://tiles.openfreemap.org/styles/'+k;
let libreria, motor, mapa, quitarExtra=()=>{};

export function posicion(f) {
  const lat=f.lat??f.ubicacion?.lat, lng=f.lng??f.ubicacion?.lng;
  if(lat==null||lng==null||String(lat).trim()===''||String(lng).trim()==='')return null;
  return Number.isFinite(+lat)&&Number.isFinite(+lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180 ? [+lat,+lng] : null;
}
export function limpiarMapa(){quitarExtra();quitarExtra=()=>{};mapa?.remove();mapa=null;}

const webgl=()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch{return false;}};
function cargarMotor(){
  if(!motor)motor=new Promise((ok,fallo)=>{
    if(window.maplibregl)return ok(window.maplibregl);
    if(!document.querySelector('link[data-maplibre]')){const css=Object.assign(document.createElement('link'),{rel:'stylesheet',href:ML+'.css'});css.dataset.maplibre='1';document.head.append(css);}
    const js=Object.assign(document.createElement('script'),{src:ML+'.js',async:true});
    js.onload=()=>window.maplibregl?ok(window.maplibregl):fallo(new Error('maplibre'));
    js.onerror=()=>{motor=null;js.remove();fallo(new Error('maplibre'));};
    document.head.append(js);
  });
  return motor;
}
// Noche: azul "fiord" con el tema azul y "dark" con el negro. Día: "liberty", a color y con edificios.
const estiloNoche=()=>document.documentElement.dataset.tema==='oscuro'?'dark':'fiord';
const lngLat=p=>[p[1],p[0]];

export async function mostrarMapa(el,filas,mini=false){
  if(!el)return;
  const puntos=filas.filter(posicion);
  if(!puntos.length){el.classList.add('sin-mapa');el.textContent=t('nomapa');return;}
  if(!webgl())return mapaSencillo(el,puntos,mini);
  let M;
  try{M=await cargarMotor();}catch{return mapaSencillo(el,puntos,mini);}
  if(!el.isConnected)return;
  limpiarMapa();
  return mini?mapaMini(M,el,puntos[0]):mapaCompleto(M,el,puntos);
}

// ---------- Ficha: mapa pequeño inclinado, con el pin del lugar ----------
function mapaMini(M,el,f){
  el.classList.add('mapa-v2');
  mapa=new M.Map({container:el,style:ESTILO(estiloNoche()),center:lngLat(posicion(f)),zoom:15.4,pitch:50,bearing:-18,interactive:false,attributionControl:{compact:true}});
  new M.Marker({element:pin(f,true),anchor:'bottom'}).setLngLat(lngLat(posicion(f))).addTo(mapa);
  // Gira despacio mientras se ve (un detalle de app grande); se detiene si el usuario prefiere menos movimiento.
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let vivo=true;const girar=()=>{if(!vivo||!mapa)return;mapa.easeTo({bearing:mapa.getBearing()+40,duration:16000,easing:x=>x});};
    mapa.on('load',girar);mapa.on('moveend',girar);quitarExtra=()=>{vivo=false;};
  }
}

// El mapa mueve el envoltorio (transform); el botón de adentro es el que se anima.
function pin(f,activo=false){
  const w=document.createElement('div');w.className='pin-envoltorio';
  const b=document.createElement('button');w.append(b);
  b.type='button';b.className='pin-qh'+(activo?' activo':'');
  b.setAttribute('aria-label',f.nombre);
  b.innerHTML=`<span class="pin-ic">${icon(f.categoria)}</span>${f.calificacion?`<span class="pin-nota">${icon('estrella')}${esc(f.calificacion)}</span>`:''}<i class="pin-punta"></i>`;
  return w;
}
function tarjeta(f,i){
  const est=estadoHorario(f.horarios),yo=posicionActual(),p=posicion(f),d=yo&&p?km(yo,p):null;
  return `<div class="tm" data-i="${i}"><a class="tm-link" href="${enlaceFicha(f.codigo)}">${imagen(f.portada,f.nombre)||`<span class="tm-sin">${icon(f.categoria)}</span>`}
    <span class="tm-datos"><small>${esc(cat(f.categoria))}</small><b>${esc(f.nombre)}</b>
    <em>${esc([f.barrio||f.ubicacion?.barrio,f.ciudad].filter(Boolean).join(', '))}${d!=null?' · '+esc(textoKm(d)):''}</em>
    <span class="tm-pie">${f.calificacion?`<span class="tm-nota">${icon('estrella')} ${esc(f.calificacion)}</span>`:''}${est?`<span class="tm-estado ${est.abierto?'si':'no'}">${esc(est.abierto?t('abierto'):t('cerrado'))}</span>`:''}${f.rango?`<span class="tm-precio">${esc(rango(f.rango)).split('·')[0]}</span>`:''}</span></span></a>
    <button type="button" class="tm-ruta" data-ruta="${i}" aria-label="${esc(tc('comoLlegar'))}">${icon('pin')}<span>${esc(tc('comoLlegar'))}</span></button></div>`;
}

// ---------- Explorar: mapa completo ----------
function mapaCompleto(M,el,puntos){
  el.classList.add('mapa-v2','mapa-grande');
  el.innerHTML=`<div class="mapa-lienzo"></div>
    <div class="mapa-zona" aria-live="polite"></div>
    <div class="mapa-botones">
      <button type="button" data-estilo aria-pressed="false" aria-label="${esc(tc('mapaDia'))}">${icon('sol')}<span>${esc(tc('mapaDia'))}</span></button>
      <button type="button" data-3d aria-pressed="false" aria-label="3D">${icon('t_negocio')}<span>${esc(tc('mapa3d'))}</span></button>
      <button type="button" data-todos aria-label="${esc(tc('mapaTodos'))}">${icon('mapa')}<span>${esc(tc('mapaTodos'))}</span></button>
      <button type="button" data-yo aria-label="${esc(t('miUbicacion'))}">${icon('pin')}<span>${esc(t('miUbicacion'))}</span></button>
    </div>
    <div class="mapa-carrusel" role="list">${puntos.map(tarjeta).join('')}</div>`;
  const lienzo=el.querySelector('.mapa-lienzo'),carrusel=el.querySelector('.mapa-carrusel'),zona=el.querySelector('.mapa-zona');
  let dia=false,tres=false,activo=-1,desdeCarrusel=false;
  mapa=new M.Map({container:lienzo,style:ESTILO(estiloNoche()),center:lngLat(posicion(puntos[0])),zoom:12,attributionControl:{compact:true},cooperativeGestures:false,maxPitch:70});
  mapa.addControl(new M.NavigationControl({showCompass:true,showZoom:false,visualizePitch:true}),'top-right');
  const marcas=puntos.map((f,i)=>{
    const e=pin(f);e.firstChild.style.setProperty('--i',i);
    e.firstChild.addEventListener('click',ev=>{ev.stopPropagation();activar(i,'pin');});
    return new M.Marker({element:e,anchor:'bottom'}).setLngLat(lngLat(posicion(f))).addTo(mapa);
  });
  const limites=()=>{const b=new M.LngLatBounds();puntos.forEach(f=>b.extend(lngLat(posicion(f))));return b;};
  const relleno=()=>({top:70,bottom:carrusel.offsetHeight+40,left:40,right:40});
  if(puntos.length>1)mapa.fitBounds(limites(),{padding:relleno(),maxZoom:15,duration:0});else mapa.setZoom(15);

  function activar(i,origen){
    if(i===activo&&origen!=='carrusel')return;
    activo=i;
    marcas.forEach((m,k)=>m.getElement().firstChild.classList.toggle('activo',k===i));
    carrusel.querySelectorAll('.tm').forEach((c,k)=>c.classList.toggle('activa',k===i));
    const f=puntos[i];
    mapa.flyTo({center:lngLat(posicion(f)),zoom:Math.max(mapa.getZoom(),14.5),pitch:tres?60:mapa.getPitch(),offset:[0,-carrusel.offsetHeight/2],speed:1.2,curve:1.4,essential:true});
    if(origen==='pin'){desdeCarrusel=true;carrusel.querySelector(`.tm[data-i="${i}"]`)?.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});setTimeout(()=>{desdeCarrusel=false;},700);}
    try{navigator.vibrate?.(6);}catch{}
  }
  // Al deslizar el carrusel, el mapa vuela a la tarjeta del centro.
  let espera;
  carrusel.addEventListener('scroll',()=>{
    if(desdeCarrusel)return;clearTimeout(espera);
    espera=setTimeout(()=>{const r=carrusel.getBoundingClientRect(),medio=r.left+r.width/2;let mejor=0,dist=1e9;
      carrusel.querySelectorAll('.tm').forEach(c=>{const cr=c.getBoundingClientRect(),dd=Math.abs(cr.left+cr.width/2-medio);if(dd<dist){dist=dd;mejor=+c.dataset.i;}});
      activar(mejor,'carrusel');},140);
  },{passive:true});
  // Lejos, los pines se vuelven puntos; cerca, píldoras. Y se cuenta cuántos lugares hay en la zona.
  const contar=()=>{
    const b=mapa.getBounds(),n=puntos.filter(f=>b.contains(lngLat(posicion(f)))).length;
    zona.textContent=n===1?tc('mapaUno'):tc('mapaEnZona',{n});zona.hidden=!n;
    el.classList.toggle('lejos',mapa.getZoom()<10);
  };
  mapa.on('moveend',contar);mapa.on('zoom',()=>el.classList.toggle('lejos',mapa.getZoom()<10));mapa.on('load',contar);
  mapa.on('click',()=>{activo=-1;marcas.forEach(m=>m.getElement().firstChild.classList.remove('activo'));carrusel.querySelectorAll('.tm').forEach(c=>c.classList.remove('activa'));});

  // Edificios en 3D (en los estilos que no los traen).
  const edificios=()=>{
    if(!tres||mapa.getLayer('qh-edificios')||mapa.getLayer('building-3d')||!mapa.getSource('openmaptiles'))return;
    const noche=!dia;
    mapa.addLayer({id:'qh-edificios',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:13,
      paint:{'fill-extrusion-color':noche?(document.documentElement.dataset.tema==='oscuro'?'#2a2a30':'#2b4a6b'):'#e8dfd0',
        'fill-extrusion-height':['coalesce',['get','render_height'],8],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':noche?.85:.75}});
  };
  mapa.on('style.load',edificios);
  const b=sel=>el.querySelector(sel);
  b('[data-estilo]').onclick=e=>{dia=!dia;const btn=e.currentTarget;btn.setAttribute('aria-pressed',dia);
    btn.innerHTML=icon(dia?'tema':'sol')+`<span>${esc(tc(dia?'mapaNoche':'mapaDia'))}</span>`;
    el.classList.toggle('dia',dia);mapa.setStyle(ESTILO(dia?'liberty':estiloNoche()));};
  b('[data-3d]').onclick=e=>{tres=!tres;e.currentTarget.setAttribute('aria-pressed',tres);
    if(tres){edificios();mapa.easeTo({pitch:62,bearing:-22,zoom:Math.max(mapa.getZoom(),15),duration:1400});}
    else{if(mapa.getLayer('qh-edificios'))mapa.removeLayer('qh-edificios');mapa.easeTo({pitch:0,bearing:0,duration:900});}};
  b('[data-todos]').onclick=()=>{if(puntos.length>1)mapa.fitBounds(limites(),{padding:relleno(),maxZoom:15,pitch:tres?50:0,duration:1200});};
  let yoMarca=null;
  b('[data-yo]').onclick=async e=>{
    const btn=e.currentTarget;btn.classList.add('buscando');
    try{const yo=await pedirUbicacion();if(!mapa)return;
      if(!yoMarca){const d=document.createElement('span');d.className='yo-punto';yoMarca=new M.Marker({element:d}).setLngLat(lngLat(yo)).addTo(mapa);}
      else yoMarca.setLngLat(lngLat(yo));
      mapa.flyTo({center:lngLat(yo),zoom:Math.max(mapa.getZoom(),14),speed:1.3,essential:true});
      carrusel.innerHTML=puntos.map(tarjeta).join('');}
    catch{btn.classList.add('sin-permiso');btn.querySelector('span').textContent=t('sinUbicacion');}
    finally{btn.classList.remove('buscando');}
  };
  // La tarjeta abre la ficha; si se toca la tarjeta que no está activa, primero la muestra en el mapa.
  carrusel.addEventListener('click',e=>{
    const r=e.target.closest('[data-ruta]');if(r){e.preventDefault();const f=puntos[+r.dataset.ruta];comoLlegar(f,posicion(f),f.redes?.maps||f.ubicacion?.maps);return;}
    const c=e.target.closest('.tm-link')?.parentElement;if(!c)return;const i=+c.dataset.i;if(i!==activo&&matchMedia('(pointer:coarse)').matches){e.preventDefault();activar(i,'pin');}});
  // El mapa se ajusta si cambia el tema de la app (claro/oscuro) mientras está abierto.
  const obs=new MutationObserver(()=>{if(!dia&&mapa)mapa.setStyle(ESTILO(estiloNoche()));});
  obs.observe(document.documentElement,{attributes:true,attributeFilter:['data-tema']});
  quitarExtra=()=>obs.disconnect();
}

// ---------- Respaldo: Leaflet (sin WebGL o si MapLibre no carga) ----------
function leaflet(){
  if(!libreria) libreria=new Promise((ok,fallo)=>{
    const js=document.createElement('script');
    js.onload=()=>ok(window.L);js.onerror=()=>{libreria=null;js.remove();fallo(new Error('fallo'));};
    js.src=new URL('assets/leaflet.js',REGISTRO);document.head.append(js);
  });
  return libreria;
}
async function mapaSencillo(el,puntos,mini){
  let L;
  try {L=await leaflet();}catch{el.textContent=t('fallo');return;}
  if(!el.isConnected)return;
  limpiarMapa();
  mapa=L.map(el,{scrollWheelZoom:false,dragging:!mini,zoomControl:!mini}).setView(posicion(puntos[0]),mini?15:13);
  const tiles=CLAVE_CARTO?'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png?key='+encodeURIComponent(CLAVE_CARTO):'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  el.classList.toggle('base-osm',!CLAVE_CARTO);
  L.tileLayer(tiles,{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'+(CLAVE_CARTO?' &copy; <a href="https://carto.com/attributions">CARTO</a>':'')}).addTo(mapa);
  for(const f of puntos){
    const marker=L.marker(posicion(f),{icon:L.divIcon({className:'marcador',html:icon(f.categoria),iconSize:[36,36],iconAnchor:[18,32]}),title:f.nombre,alt:f.nombre}).addTo(mapa);
    marker.bindPopup(`<a class="mini-ficha" href="${enlaceFicha(f.codigo)}">${imagen(f.portada)}<small>${esc(cat(f.categoria))}</small><b>${esc(f.nombre)}</b><span>${esc(f.ciudad)} · ${t('detalle')}</span></a>`);
  }
  if(puntos.length>1)mapa.fitBounds(puntos.map(posicion),{padding:[32,32],maxZoom:15});
}
