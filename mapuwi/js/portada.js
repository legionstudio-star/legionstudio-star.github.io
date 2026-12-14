import {app,e,foto,rpc,wa,enlace,logo,idiomasUI,elegirIdioma,video,botonVideo,prepararVideo,icono} from './comun.js';
import {t,traducido,cambiarIdioma,idioma} from './i18n.js';
cambiarIdioma(localStorage.getItem('mapuwi.lang')||idioma);
// Datos iniciales del SQL para la portada en caso de desconexión.
const iniciales=[
  ['Charlotte',6,'Piscina privada, cocina equipada y suites con baño propio.','Private pool, full kitchen and suites with private bathroom.','Piscine privée, cuisine équipée et suites avec salle de bain.'],
  ['Francilia',6,'Piscina privada entre la selva, zona chill y cocina abierta.','Private pool in the jungle, chill area and open kitchen.','Piscine privée dans la jungle, espace détente et cuisine ouverte.'],
  ['Lyla',4,'Piscina privada, terraza de madera y suites amplias.','Private pool, wooden deck and large suites.','Piscine privée, terrasse en bois et grandes suites.'],
  ['Sacha',4,'Pensada en los pequeños detalles para una estadía inolvidable.','Designed down to the small details for an unforgettable stay.','Pensée dans les moindres détails pour un séjour inoubliable.'],
  ['Lolie',4,'Piscina privada y zona chill bajo la palma.','Private pool and chill area under the palm roof.','Piscine privée et espace détente sous le toit de palme.'],
  ['Liwa',6,'Diseño étnico chic, piscina privada y cocina equipada.','Ethnic chic design, private pool and full kitchen.','Design ethnique chic, piscine privée et cuisine équipée.'],
  ['Ewan',6,'Entre la selva tropical y el mar Caribe, para desconectarte del ruido.','Between the rainforest and the Caribbean sea, to switch off.','Entre la forêt tropicale et la mer des Caraïbes, pour déconnecter.'],
  ['Laya',4,'Tiene todo lo que necesitas: piscina, cocina y descanso.','Everything you need: pool, kitchen and rest.','Tout ce qu’il vous faut : piscine, cuisine et repos.']
];
let villas=iniciales.map(([n,capacidad,desc_es,desc_en,desc_fr])=>({nombre_es:'Villa '+n,capacidad,desc_es,desc_en,desc_fr}));
let config={booking:'https://www.booking.com/hotel/co/mapuwi.es.html',direccion:'Calle 6, Palomino, La Guajira'};
const imagenes=['piscina-selva','villa-palapa','balcon','jardin','terraza','piscina-2','villa-palma','sombrilla'];
let seleccion=0;
function mostrarVilla(){
  const v=villas[seleccion];if(!v)return '';
  const referencia=iniciales.find(([n])=>'Villa '+n===v.nombre_es);
  const desc=idioma==='fr'&&!v.desc_fr?referencia?.[4]:traducido(v,'desc');
  return `<figure class="foto-villa"><img loading="lazy" src="${foto(v.fotos?.[0],imagenes[seleccion%imagenes.length])}" alt="${v.fotos?.length?e(traducido(v,'nombre')):''}">${v.fotos?.length?'':'<figcaption>'+t('galeriaHotel')+'</figcaption>'}</figure>
    <div class="villa-texto"><h3>${e(traducido(v,'nombre'))}</h3><p>${e(v.capacidad)} ${t('personas')}</p>${desc?`<p>${e(desc)}</p>`:''}</div>`;
}
function portada(){
  app.innerHTML=`<section class="portada-hero">${video('rio')}<div class="velo"></div>
    <div class="cab-portada">${logo(true)}${idiomasUI()}</div>
    <div class="portada-titulo"><h1>Mapuwi</h1><p>Villa &amp; Suite · Palomino</p><a href="#villas" class="boton cristal">${t('verVillas')} ${icono('flecha')}</a></div>${botonVideo()}</section>
    <section class="contenedor editorial" id="villas"><h2>${t('villas')}</h2>
    <div class="selector-villa">${villas.map((v,i)=>`<button data-i="${i}" aria-pressed="${i===seleccion}">${e(traducido(v,'nombre'))}</button>`).join('')}</div>
    <div class="muestra">${mostrarVilla()}</div></section>
    <footer class="pie"><div>${logo(true)}<p>${e(config.direccion)}</p></div><div class="acciones">
    ${enlace(wa(config.whatsapp),t('reservar'),'boton cristal')||`<span>${t('sinWa')}</span>`}${enlace(config.booking,t('booking'),'boton cristal')}
    <a href="admin/">${t('recepcion')}</a></div></footer>`;
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{
    seleccion=Number(b.dataset.i);app.querySelector('.muestra').innerHTML=mostrarVilla();
    app.querySelectorAll('[data-i]').forEach(el=>el.setAttribute('aria-pressed',el===b));
  });
  prepararVideo();elegirIdioma(portada);
}
portada();
rpc('publico').then(datos=>{config=datos.config;villas=datos.habitaciones;seleccion=0;portada();}).catch(()=>{});
