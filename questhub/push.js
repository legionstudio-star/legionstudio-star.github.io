// QuestHub · Avisos push en el celular (como WhatsApp): llegan aunque la app esté cerrada.
// La suscripción se guarda en el servidor (qh_push_guardar) y la función qh-push envía cada minuto.
// En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4 o más).
import {REGISTRO} from './config.js';
import {demo} from './datos.js';
import {token} from './cuenta.js';
const {URL_API,LLAVE_PUBLICA}=await import(new URL('config.js',REGISTRO));
const CLAVE='qh.push';

async function rpc(nombre,args={}){
  const r=await fetch(URL_API+'/rest/v1/rpc/'+nombre,{method:'POST',headers:{apikey:LLAVE_PUBLICA,Authorization:'Bearer '+(token()||LLAVE_PUBLICA),'Content-Type':'application/json'},body:JSON.stringify(args)});
  const d=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok)throw new Error(d?.message||'fallo');
  return d;
}
const bytes=b64=>{const s=atob((b64+'='.repeat((4-b64.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(s,c=>c.charCodeAt(0));};
const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const esIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
export const soportaPush=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;

// 'activo' | 'inactivo' | 'bloqueado' | 'ios' (iPhone sin instalar) | 'no' (navegador sin soporte)
export async function estadoPush(){
  if(demo)return localStorage.getItem(CLAVE)==='1'?'activo':'inactivo';
  if(!soportaPush())return esIOS()&&!instalada()?'ios':'no';
  if(Notification.permission==='denied')return 'bloqueado';
  const reg=await navigator.serviceWorker.getRegistration();
  const sub=await reg?.pushManager.getSubscription();
  return sub&&Notification.permission==='granted'?'activo':'inactivo';
}

async function guardar(sub){
  await rpc('qh_push_guardar',{p_sub:sub.toJSON(),p_dispositivo:(navigator.userAgentData?.platform||navigator.platform||'')+(instalada()?' · app':' · web')});
}

export async function activarPush(){
  if(demo){localStorage.setItem(CLAVE,'1');return 'activo';}
  if(!soportaPush())return esIOS()&&!instalada()?'ios':'no';
  const permiso=await Notification.requestPermission();
  if(permiso!=='granted')return permiso==='denied'?'bloqueado':'inactivo';
  const reg=await navigator.serviceWorker.ready;
  const llave=await rpc('qh_push_llave');
  if(!llave)throw new Error('SIN_LLAVE');
  let sub=await reg.pushManager.getSubscription();
  // Si la llave del servidor cambió, la suscripción vieja ya no sirve.
  if(sub&&sub.options?.applicationServerKey){
    const actual=new Uint8Array(sub.options.applicationServerKey),nueva=bytes(llave);
    if(actual.length!==nueva.length||actual.some((b,i)=>b!==nueva[i])){await sub.unsubscribe();sub=null;}
  }
  sub||=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(llave)});
  await guardar(sub);
  localStorage.setItem(CLAVE,'1');
  return 'activo';
}

export async function desactivarPush(){
  localStorage.setItem(CLAVE,'0');
  if(demo||!soportaPush())return 'inactivo';
  const reg=await navigator.serviceWorker.getRegistration();
  const sub=await reg?.pushManager.getSubscription();
  if(sub){try{await rpc('qh_push_quitar',{p_endpoint:sub.endpoint});}catch{}await sub.unsubscribe();}
  return 'inactivo';
}

// Al abrir la app con sesión: vuelve a asociar este celular a la cuenta actual (por si cambió de cuenta
// o el navegador renovó la suscripción).
export async function sincronizarPush(){
  try{
    if(demo||!token()||!soportaPush()||Notification.permission!=='granted'||localStorage.getItem(CLAVE)==='0')return;
    const reg=await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.getSubscription();
    if(sub)await guardar(sub);else if(localStorage.getItem(CLAVE)==='1')await activarPush();
  }catch{}
}
