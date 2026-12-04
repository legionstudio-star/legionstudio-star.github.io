import {REGISTRO,CLAVE_CARTO} from './config.js';
import {esc,icon,imagen,enlaceFicha} from './interfaz.js';
import {cat,t} from './idiomas.js';
import {pedirUbicacion} from './extras.js';
let libreria, mapa;
export function posicion(f) {
  const lat=f.lat??f.ubicacion?.lat, lng=f.lng??f.ubicacion?.lng;
  if(lat==null||lng==null||String(lat).trim()===''||String(lng).trim()==='')return null;
  return Number.isFinite(+lat)&&Number.isFinite(+lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180 ? [+lat,+lng] : null;
}
export function limpiarMapa(){mapa?.remove();mapa=null;}
function leaflet(){
  if(!libreria) libreria=new Promise((ok,fallo)=>{
    const js=document.createElement('script');
    js.onload=()=>ok(window.L);js.onerror=()=>{libreria=null;js.remove();fallo(new Error('fallo'));};
    js.src=new URL('assets/leaflet.js',REGISTRO);document.head.append(js);
  });
  return libreria;
}
export async function mostrarMapa(el,filas,mini=false){
  if(!el)return;
  const puntos=filas.filter(posicion);
  if(!puntos.length){el.classList.add('sin-mapa');el.textContent=t('nomapa');return;}
  let L;
  try {L=await leaflet();}catch{el.textContent=t('fallo');return;}
  if(!el.isConnected)return;
  limpiarMapa();
  mapa=L.map(el,{scrollWheelZoom:false,dragging:!mini,zoomControl:!mini}).setView(posicion(puntos[0]),mini?15:13);
  const tiles=CLAVE_CARTO?'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png?key='+encodeURIComponent(CLAVE_CARTO):'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  el.classList.toggle('base-osm',!CLAVE_CARTO);
  L.tileLayer(tiles,{
    maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'+(CLAVE_CARTO?' &copy; <a href="https://carto.com/attributions">CARTO</a>':'')
  }).addTo(mapa);
  for(const f of puntos){
    const pin=L.divIcon({className:'marcador',html:icon(f.categoria),iconSize:[36,36],iconAnchor:[18,32]});
    const marker=L.marker(posicion(f),{icon:pin,title:f.nombre,alt:f.nombre}).addTo(mapa);
    marker.bindPopup(`<a class="mini-ficha" href="${enlaceFicha(f.codigo)}">${imagen(f.portada)}<small>${esc(cat(f.categoria))}</small><b>${esc(f.nombre)}</b><span>${esc(f.ciudad)} · ${t('detalle')}</span></a>`);
  }
  if(puntos.length>1)mapa.fitBounds(puntos.map(posicion),{padding:[32,32],maxZoom:15});
  if(!mini){
    // Botón "Mi ubicación": punto azul y acerca el mapa.
    const Control=L.Control.extend({onAdd(){
      const b=L.DomUtil.create('button','mi-ubicacion');b.type='button';b.innerHTML=icon('pin')+'<span>'+esc(t('miUbicacion'))+'</span>';
      L.DomEvent.disableClickPropagation(b);
      b.onclick=async()=>{
        try{const yo=await pedirUbicacion();if(!mapa)return;
          L.circleMarker(yo,{radius:8,color:'#fff',weight:3,fillColor:'#4a93ff',fillOpacity:1}).addTo(mapa);
          mapa.setView(yo,Math.max(mapa.getZoom(),14));}
        catch{b.classList.add('sin-permiso');b.querySelector('span').textContent=t('sinUbicacion');}
      };
      return b;}});
    new Control({position:'topright'}).addTo(mapa);
  }
}

