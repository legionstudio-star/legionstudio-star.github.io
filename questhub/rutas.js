// "Cómo llegar": el viajero elige con qué app ir (Google Maps, Waze, Apple Maps en iPhone o Uber).
// Puede recordar la elección; se cambia en Más > App para cómo llegar.
import {esc,icon,dialogo} from './interfaz.js';
import {visita} from './extras.js';
import {tc} from './comunidad-textos.js';

const CLAVE='qh.publico.ruta';
const esApple=/iphone|ipad|ipod|macintosh/i.test(navigator.userAgent)&&'ontouchend' in document;
export const APPS=[
  {k:'google',nombre:'Google Maps',url:(p,f,maps)=>maps||`https://www.google.com/maps/dir/?api=1&destination=${p[0]},${p[1]}`},
  {k:'waze',nombre:'Waze',url:p=>`https://waze.com/ul?ll=${p[0]},${p[1]}&navigate=yes`},
  ...(esApple?[{k:'apple',nombre:'Apple Maps',url:(p,f)=>`https://maps.apple.com/?daddr=${p[0]},${p[1]}&q=${encodeURIComponent(f.nombre||'')}`}]:[]),
  {k:'uber',nombre:'Uber',url:(p,f)=>`https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${p[0]}&dropoff[longitude]=${p[1]}&dropoff[nickname]=${encodeURIComponent(f.nombre||'')}`}
];
const LOGO={
  google:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ea4335" d="M12 2C8 2 5 5 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-4-3-7-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>',
  waze:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#33ccff" d="M12 3c5 0 8.5 3.4 8.5 7.6 0 2.6-1.3 4.6-3.4 5.9.2 1.4-.7 2.6-2 2.6-.9 0-1.6-.5-1.9-1.3-.7.1-1.5.1-2.3 0-.3.8-1 1.3-1.9 1.3-1.2 0-2.1-1-2-2.2C4.7 15.7 3.5 13.9 3.5 12 3.5 6.8 7 3 12 3z"/><circle cx="9.5" cy="10" r="1" fill="#1b2a3a"/><circle cx="14.5" cy="10" r="1" fill="#1b2a3a"/><path d="M9.3 12.8c1.6 1.2 3.8 1.2 5.4 0" stroke="#1b2a3a" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>',
  apple:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="#34c759"/><path d="M7 15.5 16.5 7l-3 10-2-3.5z" fill="#fff"/></svg>',
  uber:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#000" stroke="rgba(255,255,255,.5)" stroke-width=".8"/><text x="12" y="14.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="7.2" fill="#fff">Uber</text></svg>'
};
export const appGuardada=()=>{const k=localStorage.getItem(CLAVE);return APPS.find(a=>a.k===k)||null;};
export const nombreApp=()=>appGuardada()?.nombre||tc('preguntarSiempre');
export function elegirAppRuta(alCambiar){
  const actual=localStorage.getItem(CLAVE)||'';
  const d=dialogo(tc('appRuta'),`<div class="lineas rutas-apps">${[{k:'',nombre:tc('preguntarSiempre')},...APPS].map(a=>`<button type="button" class="fila-mas" data-app="${a.k}" ${a.k===actual?'aria-current="true"':''}>${a.k?`<span class="ruta-logo">${LOGO[a.k]}</span>`:icon('ayuda')}<span>${esc(a.nombre)}</span>${a.k===actual?icon('ok'):''}</button>`).join('')}</div>`,'hoja');
  d.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>{b.dataset.app?localStorage.setItem(CLAVE,b.dataset.app):localStorage.removeItem(CLAVE);d.close();alCambiar?.();});
}
function abrir(app,p,f,maps){
  visita('como_llegar',f.codigo);
  window.open(app.url(p,f,maps),'_blank','noopener');
}
/** Abre la ruta hasta el lugar: con la app guardada, o preguntando cuál. */
export function comoLlegar(f,p,maps){
  if(!p)return;
  const guardada=appGuardada();
  if(guardada)return abrir(guardada,p,f,maps);
  const d=dialogo(tc('comoLlegar'),`<p class="ruta-sub">${esc(tc('abrirCon'))}</p>
    <div class="ruta-opciones">${APPS.map(a=>`<button type="button" class="ruta-op" data-app="${a.k}"><span class="ruta-logo">${LOGO[a.k]}</span><b>${esc(a.nombre)}</b></button>`).join('')}</div>
    <label class="consentir ruta-recordar"><input type="checkbox" name="recordar"><span>${esc(tc('recordarApp'))}</span></label>`,'hoja ruta-dialogo');
  d.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>{
    const app=APPS.find(a=>a.k===b.dataset.app);
    if(d.querySelector('[name=recordar]').checked)localStorage.setItem(CLAVE,app.k);
    d.close();abrir(app,p,f,maps);
  });
}
