const VERSION='qh-publica-v49';
const raiz=new URL('./',self.location.href);
const registro=new URL(raiz.pathname.endsWith('/app/')?'../registro/':'./registro/',raiz);
const propios=['index.html','estilos.css','viajes.css','viaje.css','viaje.js','viaje-textos.js','kit.css','cupones.css','cupones.js','cupones-textos.js','kit.js','kit-textos.js','kit-frases.js','tasas.js','plan.js','plan-textos.js','filtros.js','tema-oscuro.css','comunidad.css','pulido.css','configuracion.css','configuracion.js','configuracion-textos.js','push.js','pulido.js','rutas.js','comunidad.js','comunidad-textos.js','comunidad-demo.js','assets/qrcode.js','principal.js','config.js','idiomas.js','interfaz.js','mapa.js','ficha.js','datos.js','experiencias.js','experiencias-datos.js','marca.js','assets/q-azul.webp',...['moto','aereo','vip','francia'].map(k=>'assets/experiencia-'+k+'.svg'),'solicitud.js','extras.js','chat.js','cuenta.js','vida.js','apertura.js','avatares.js','manifest.webmanifest','assets/og.jpg',...['es','en','fr','pt','de','it','nl','zh','ja','ko','ru','ar'].map(c=>'idiomas/'+c+'.js'),'assets/cartagena.webp','assets/ap-casco.webp','assets/ap-salpicon.webp','assets/qh-192.png','assets/qh-512.png'];
const comunes=['config.js','campos.js','ui.js','assets/leaflet.js','assets/leaflet.css','assets/general-sans-400.woff2','assets/general-sans-600.woff2','assets/marca/qh-intro.css','assets/marca/qh-casco-mini.webp','assets/marca/qh-logo-completo.webp','assets/marca/favicon.png'];
const estaticos=new Set([...propios.map(f=>new URL(f,raiz).href),...comunes.map(f=>new URL(f,registro).href)]);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  await cache.addAll([...estaticos].map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('qh-publica-')&&k!==VERSION)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==raiz.origin)return;
  u.hash='';u.search='';
  if(u.href===raiz.href)u.pathname+='index.html';
  if(estaticos.has(u.href))e.respondWith(caches.open(VERSION).then(async cache=>(await cache.match(u.href))||fetch(e.request)));
});


// Avisos push (como WhatsApp): los envía la función qh-push del servidor.
self.addEventListener('push',e=>{
  let d={};try{d=e.data?.json()||{};}catch{d={body:e.data?.text()||''};}
  const titulo=d.title||'QuestHub';
  e.waitUntil(self.registration.showNotification(titulo,{body:d.body||'',tag:d.tag||undefined,renotify:!!d.tag,
    icon:new URL('assets/qh-192.png',raiz).href,badge:new URL('assets/qh-192.png',raiz).href,data:{url:d.url||raiz.href},vibrate:[80,40,80]}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=e.notification.data?.url||raiz.href;
  e.waitUntil((async()=>{
    const vent=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const mia=vent.find(c=>c.url.startsWith(raiz.href));
    if(mia){await mia.focus();try{await mia.navigate(url);}catch{mia.postMessage({qhIr:url});}return;}
    await self.clients.openWindow(url);
  })());
});
