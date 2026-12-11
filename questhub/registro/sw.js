const CACHE='qh-registro-campo-20261211-1';
const archivos=['index.html','panel/index.html','estilos.css','app.js','config.js','campos.js','datos.js','ui.js','medios.js','asistente.js','guia.js','panel.js','ficha.js','assets/leaflet.js','assets/leaflet.css','assets/vuelo.webp','assets/qh.webp','assets/clash-600.woff2','assets/general-sans-400.woff2','assets/general-sans-600.woff2','assets/marca/qh-intro.css','assets/marca/qh-intro.js','assets/marca/qh-casco-mini.webp','assets/marca/qh-letras-mini.webp','assets/marca/favicon.png'];
const urls=new Set(archivos.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...urls])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('qh-registro-campo-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  u.search='';u.hash='';if(u.pathname.endsWith('/'))u.pathname+='index.html';
  if(urls.has(u.href))e.respondWith(caches.open(CACHE).then(async c=>(await c.match(u.href))||fetch(e.request)));
});
