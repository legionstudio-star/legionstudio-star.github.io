import {base,esc,btn,icon,aviso,urlSegura} from './ui.js';
import {adjuntoLocal,archivo} from './datos.js';
let urls=[];
export function limpiarMedios(){for(const u of urls)URL.revokeObjectURL(u);urls=[];}
export async function mostrarMiniaturas(refs,scope=document){
  for(const img of scope.querySelectorAll('img[data-ref]')){
    const ref=refs.find(r=>r.id===img.dataset.ref);if(!ref)continue;
    const local=await adjuntoLocal(ref);
    if(!img.isConnected)continue;
    if(local?.blob){const u=URL.createObjectURL(local.blob);urls.push(u);img.src=u;}
    else if(urlSegura(ref.url))img.src=urlSegura(ref.url);
  }
}
export function selectorArchivos(id,nombre,doc=false,multiple=true){
  const accept=doc?'image/jpeg,image/png,image/webp,application/pdf':'image/*';
  const input=(cam)=>`<label class="filebtn">${icon(cam?'foto':doc?'lock':'plus')}${cam?'Cámara':doc?'Elegir archivo':'Galería'}<input type="file" data-upload="${esc(id)}" aria-label="${esc(nombre)} · ${cam?'cámara':'archivo'}" accept="${cam?'image/*':accept}" ${cam?'capture="environment"':multiple?'multiple':''}></label>`;
  return `<div class="upload"><b>${esc(nombre)}</b> <small>(opcional)</small><div class="actions">${input(false)}${input(true)}</div></div>`;
}
export function miniaturas(refs,portada,editable=true){
  return `<div class="galeria">${refs.map(r=>`<figure><img data-ref="${esc(r.id)}" alt="${esc(r.nombre||'Foto del negocio')}"><figcaption>${esc(r.grupo||r.nombre)} ${portada===r.id?'<strong>Portada</strong>':''}</figcaption>${editable?`<div>${portada!==undefined&&portada!==r.id?btn('Usar de portada','portada/'+r.id):''}${btn('Quitar','quitar/'+r.id)}</div>`:''}</figure>`).join('')}</div>`;
}
export async function verDoc(path){
  if(!path)throw new Error('El documento está pendiente de subida.');
  const popup=window.open('about:blank','_blank');if(popup)popup.opener=null;
  try{const data=await archivo({accion:'firmar'},JSON.stringify({path}),'application/json');const url=urlSegura(data.url);if(!url)throw new Error('No se recibió el enlace.');if(popup)popup.location.replace(url);else{const link=document.createElement('a');link.href=url;link.textContent='Abrir documento';link.target='_blank';link.rel='noopener';const d=document.createElement('dialog');d.append(link);const cerrar=document.createElement('button');cerrar.textContent='Cerrar';cerrar.onclick=()=>d.close();d.append(cerrar);d.onclose=()=>d.remove();document.body.append(d);d.showModal();}}catch(e){popup?.close();throw e;}
}
let mapa;
export function limpiarMapa(){if(mapa){mapa.remove();mapa=null;}}
export function dibujarMapa(ubic,actualizar){
  const el=document.querySelector('#mapa');if(!el||!window.L)return;
  const coord=ubic.lat!=null&&ubic.lng!=null?[ubic.lat,ubic.lng]:[4.648,-74.078];
  mapa=L.map(el,{scrollWheelZoom:false}).setView(coord,ubic.lat!=null?16:10);
  if(navigator.onLine)L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(mapa);
  const marca=L.divIcon({className:'pin-mapa',html:icon('pin'),iconSize:[30,36],iconAnchor:[15,34]});
  let marker;
  const colocar=(pos,guardar=false)=>{
    if(!marker){marker=L.marker(pos,{icon:marca,draggable:!!actualizar}).addTo(mapa);if(actualizar)marker.on('dragend',()=>colocar(marker.getLatLng(),true));}else marker.setLatLng(pos);
    if(guardar)actualizar(marker.getLatLng());
  };
  if(ubic.lat!=null)colocar(coord);
  if(actualizar)mapa.on('click',e=>colocar(e.latlng,true));
}
export function gps(callback){if(!navigator.geolocation)return aviso('Este navegador no ofrece ubicación. Escribe la dirección.');navigator.geolocation.getCurrentPosition(p=>callback({lat:p.coords.latitude,lng:p.coords.longitude,precision:Math.round(p.coords.accuracy)}),()=>aviso('Permite el acceso a la ubicación o marca el punto en el mapa.'),{enableHighAccuracy:true,timeout:15000});}
export function activarFirma(canvas,acuerdo,guardar){
  if(!canvas)return;
  const ctx=canvas.getContext('2d');ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#0a1622';
  if(acuerdo.firma?.startsWith('data:image/png;base64,')){const img=new Image();img.onload=()=>{if(!tocado)ctx.drawImage(img,0,0,canvas.width,canvas.height);};img.src=acuerdo.firma;}
  let activo=false,tocado=false,movido=false;
  const pos=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];};
  canvas.onpointerdown=e=>{activo=true;tocado=true;movido=false;canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...pos(e));};
  canvas.onpointermove=e=>{if(activo){movido=true;ctx.lineTo(...pos(e));ctx.stroke();}};
  const fin=()=>{if(activo&&movido){acuerdo.firma=canvas.toDataURL('image/png');acuerdo.fecha_firma=new Date().toISOString();guardar();}activo=false;};
  canvas.onpointerup=fin;canvas.onpointercancel=fin;
}
