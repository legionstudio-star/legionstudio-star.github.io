import { CONFIG } from './config.js';
const $=id=>document.getElementById(id);
$('url-base').value=CONFIG.urlPublica;
function generar(){
  $('imprimir').disabled=true;
  let base;
  try{base=new URL($('url-base').value);if(!['http:','https:'].includes(base.protocol))throw new Error();}
  catch{$('carteles').replaceChildren();$('qr-estado').textContent='Revisa la dirección del juego. / Check the game URL.';return;}
  if(!window.qrcode){$('qr-estado').textContent='No cargó el generador QR. Revisa la conexión y recarga. / QR generator failed. Check your connection and reload.';return;}
  const fragmento=document.createDocumentFragment();let i=0;
  try{
    for(const [id,estacion]of Object.entries(CONFIG.estaciones)){
      i++;const url=new URL(base);url.search='';url.hash='';url.searchParams.set('e',id);
      const qr=window.qrcode(0,'M');qr.addData(url.href);qr.make();
      const cartel=document.createElement('article');cartel.className='cartel-qr';
      const logo=document.createElement('img');logo.src='img/logo.webp?v=27dic';logo.alt='Buena Onda Hostel';logo.className='logo';
      const h=document.createElement('h2');h.textContent='Guardianes de Buena Onda';
      const titulo=document.createElement('h3');titulo.textContent=estacion.es+' / '+estacion.en;
      const imagen=document.createElement('div');imagen.className='qr';imagen.innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});imagen.setAttribute('role','img');imagen.setAttribute('aria-label','QR '+estacion.es);imagen.dataset.url=url.href;
      const es=document.createElement('p');es.textContent='Escanea. Limpia el Caribe. Gana tu sello.';
      const en=document.createElement('p');en.textContent='Scan. Clean the Caribbean. Earn your stamp.';
      const pista=document.createElement('p');pista.textContent=estacion.pista.join(' / ');
      const sello=document.createElement('span');sello.className='numero-estacion';sello.textContent=`Estación ${i}/6 · Station ${i}/6`;
      const enlace=document.createElement('a');enlace.className='destino';enlace.href=url.href;enlace.textContent=url.href;
      cartel.append(logo,h,titulo,imagen,es,en,pista,sello,enlace);fragmento.append(cartel);
    }
    $('carteles').replaceChildren(fragmento);$('imprimir').disabled=false;$('qr-estado').textContent='6 enlaces únicos listos. / 6 unique links ready.';
  }catch{$('qr-estado').textContent='La dirección es demasiado larga para el QR. Usa una URL más corta. / Use a shorter URL.';$('imprimir').disabled=true;}
}
$('configurar-qr').addEventListener('submit',e=>{e.preventDefault();generar();});$('imprimir').addEventListener('click',()=>window.print());generar();
