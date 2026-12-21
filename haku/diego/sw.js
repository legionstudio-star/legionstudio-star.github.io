// Panel de gerencia HÁKU: se instala como app. Red primero (los datos siempre frescos), copia guardada si no hay señal.
const VERSION='haku-gerencia-v3';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(VERSION);
  await c.addAll(['./','./manifest.webmanifest','./icono-192.png','../css/haku.css','../css/gerencia.css','./vista.js','./inventario.js','./inventario.css','../js/haku.js','../media/logo-blanco.png','../media/rombo-cobre.png','../media/rombo-tinta.png','../media/fuentes/EBGaramond-400.woff2','../media/fotos/piscina-jardin.webp'].map(u=>new Request(u,{cache:'reload'}))).catch(()=>{});
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('haku-gerencia-')&&k!==VERSION)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    try{const r=await fetch(e.request);if(r.ok){const c=await caches.open(VERSION);c.put(e.request,r.clone());}return r;}
    catch(err){return (await caches.match(e.request,{ignoreSearch:true}))||Response.error();}
  })());
});
