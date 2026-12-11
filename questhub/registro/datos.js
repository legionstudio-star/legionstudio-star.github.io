import {URL_API, LLAVE_PUBLICA} from './config.js';
import {datosNuevos} from './campos.js';
const CLAVE = 'qh.registro.sesion.v1';
// Modo dueño (?propio=1): quien llena el formulario es el dueño del negocio con su cuenta de QuestHub
// (Supabase Auth, la misma sesión de la app pública). Usa las funciones qh_negocio_propio* en vez de las de agente.
const REF = new URL(URL_API).hostname.split('.')[0];
let cliente = null, dueno = null, modo = false;
export const esPropio = () => !!dueno;
export const datosDueno = () => dueno;
const deSesion = s => s ? {uid: s.user.id, email: s.user.email || '', nombre: s.user.user_metadata?.full_name || s.user.user_metadata?.name || s.user.email || 'Tu cuenta'} : null;
export async function prepararPropio(){
  modo = true;
  const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
  cliente = createClient(URL_API, LLAVE_PUBLICA, {auth:{flowType:'pkce', persistSession:true, autoRefreshToken:true, detectSessionInUrl:false, storageKey:'sb-'+REF+'-auth-token'}});
  const {data} = await cliente.auth.getSession();
  dueno = deSesion(data.session);
  cliente.auth.onAuthStateChange((evento, s) => { const antes = dueno?.uid; dueno = deSesion(s); if (antes !== dueno?.uid) window.dispatchEvent(new Event('qh-salir')); });
  return dueno;
}
async function jwtDueno(){
  const {data} = await cliente.auth.getSession();
  if (!data.session) { dueno = null; throw new Error('Tu sesión terminó. Entra de nuevo con tu cuenta.'); }
  return data.session.access_token;
}
const PROPIAS = {qh_negocio_guardar:'qh_negocio_propio', qh_negocio_leer:'qh_negocio_propio_leer', qh_negocios_listar:'qh_negocios_propios'};
export function sesion(){
  if (modo) return dueno ? {token:'propio:'+dueno.uid, usuario:'propio-'+dueno.uid, nombre:dueno.nombre, rol:'propio', vence:Infinity} : null;
  const s = JSON.parse(localStorage.getItem(CLAVE) || 'null');
  if (s && s.vence > Date.now()) return s;
  if (s) localStorage.removeItem(CLAVE);
  return null;
}
export function guardarSesion(s){localStorage.setItem(CLAVE,JSON.stringify(s));}
export function cerrarSesion(){localStorage.removeItem(CLAVE); window.dispatchEvent(new Event('qh-salir'));}
async function peticion(ruta, headers, body){
  if (dueno) headers = {...headers, Authorization: 'Bearer ' + await jwtDueno()};
  const respuesta = await fetch(URL_API+ruta,{method:'POST',headers:{apikey:LLAVE_PUBLICA,...headers},body,cache:'no-store',signal:AbortSignal.timeout(30000)});
  const raw = await respuesta.text();
  let data;
  try {data = raw ? JSON.parse(raw) : null;} catch {throw new Error('El servidor no pudo responder. Vuelve a intentar.');}
  const mensaje = data?.error || data?.message;
  if(mensaje==='SESION'){if(dueno)throw new Error('Tu sesión terminó. Entra de nuevo con tu cuenta.');cerrarSesion();throw new Error('Tu sesión venció. Ingresa de nuevo.');}
  if(dueno&&mensaje==='REVISADO')throw new Error('Este negocio ya fue revisado por QuestHub. Para cambiarlo escríbenos por WhatsApp.');
  if(dueno&&mensaje==='LIMITE')throw new Error('Ya registraste el máximo de negocios desde esta cuenta. Escríbenos por WhatsApp.');
  if(!respuesta.ok || data?.error) throw new Error(mensaje || 'No se pudo completar la solicitud.');
  return data;
}
export const rpc = (nombre, params={})=>{
  if (dueno) {
    // El dueño solo usa sus propias funciones; lo demás (resumen, PIN, etc.) no aplica.
    if (!PROPIAS[nombre]) return Promise.resolve(nombre === 'qh_resumen' ? {} : null);
    const {p_token, p_completo, ...resto} = params; nombre = PROPIAS[nombre]; params = resto;
  }
  return peticion('/rest/v1/rpc/'+nombre,{'Content-Type':'application/json'},JSON.stringify(params));
};
export const llamada = (nombre,params={})=>rpc(nombre,{...params,p_token:sesion()?.token});
export function archivo(query,body,type){
  return peticion('/functions/v1/qh-archivo?'+new URLSearchParams(query),dueno?{'Content-Type':type}:{'Content-Type':type,'x-qh-token':sesion()?.token},body);
}
const db = new Promise((resolve,reject)=>{
  const req=indexedDB.open('qh-registro-campo',1);
  req.onupgradeneeded=()=>{for(const name of ['fichas','fotos','docs','cache'])req.result.createObjectStore(name,{keyPath:'key'});};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
});
async function leer(store,key){
  const tx=(await db).transaction(store);
  return new Promise((ok,fail)=>{const r=key===undefined?tx.objectStore(store).getAll():tx.objectStore(store).get(key);r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
}
// La lectura y el cambio comparten transacción incluso si hay otra pestaña abierta.
async function modificar(store,key,fn){
  const t=(await db).transaction(store,'readwrite');
  return new Promise((ok,fail)=>{
    const s=t.objectStore(store),r=s.get(key);let result;
    r.onsuccess=()=>{try{result=fn(r.result); if(result)s.put({...result,key});}catch{t.abort();}};
    t.oncomplete=()=>ok(result);t.onabort=()=>fail(t.error||new Error('No se pudo guardar en este dispositivo.'));
  });
}
const clave = (id,user=sesion()?.usuario)=>user+'/'+id;
export const ficha=id=>leer('fichas',clave(id));
export async function misFichas(){const user=sesion()?.usuario;return (await leer('fichas')).filter(f=>f.user===user);}
export const cacheLeer=(id)=>leer('cache',clave(id)).then(v=>v?.valor);
export const cacheGuardar=(id,valor,user=sesion()?.usuario)=>modificar('cache',clave(id,user),()=>({valor}));
export async function crearFicha(remota){
  const s=sesion(), id=remota?.cliente_id||crypto.randomUUID(), key=clave(id);
  return modificar('fichas',key,old=>old||{key,cliente_id:id,user:s.usuario,agente:remota?.agente_usuario||s.usuario,datos:remota?{...datosNuevos(),...remota.datos}:datosNuevos(),paso:0,revision:0,version:remota?.version??null,codigo:remota?.codigo||'',estado:remota?.estado||'borrador',creado:remota?.creado||new Date().toISOString(),actualizado:new Date().toISOString(),local:!remota});
}
export function guardarLocal(f,encolar=false,estado='borrador'){
  const datos=structuredClone(f.datos),paso=f.paso;
  return modificar('fichas',f.key,old=>{
    const revision=old.revision+1;
    const cambio={...old,datos,paso,revision,actualizado:new Date().toISOString(),local:true};
    if(encolar)cambio.cola={revision,datos,estado};
    return cambio;
  });
}
export async function guardarAdjunto(file,doc){
  const user=sesion().usuario,id=crypto.randomUUID();
  let blob=file;
  if(file.type!=='application/pdf'){
    const img=await createImageBitmap(file,{imageOrientation:'from-image'});
    const scale=Math.min(1,1600/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
    blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',0.8));
  }
  if(!blob||blob.size>(doc?15:8)*1024*1024)throw new Error('El archivo supera el tamaño permitido.');
  await modificar(doc?'docs':'fotos',clave(id,user),()=>({blob}));
  return {id,nombre:file.name,tipo:doc?'doc':'foto'};
}
export const adjuntoLocal=(ref,user=sesion()?.usuario)=>leer(ref.tipo==='doc'?'docs':'fotos',clave(ref.id,user));
export function referencias(d){
  return [...(d.fotos.archivos||[]),...(d.documentos||[]),...(d.catalogo.carta||[]),...d.catalogo.items.map(i=>i.foto).filter(Boolean)];
}
export function normalizarPortada(d){const fotos=d.fotos.archivos||[];const ref=fotos.find(f=>f.id===d.fotos.portada_id)||fotos[0];d.fotos.portada_id=ref?.id||'';d.fotos.portada=ref?.url||'';}
async function enviar(f,token){
  const comprobar=()=>{if(sesion()?.token!==token)throw new Error('La sesión cambió.');};
  const q=f.cola,d=structuredClone(q.datos);
  for(const ref of referencias(d)){
    comprobar();
    if(ref.path)continue;
    const local=await adjuntoLocal(ref,f.user);
    if(!local)throw new Error('Falta un archivo local. Revisa los adjuntos.');
    let receipt=local.recibo;
    if(!receipt){
      comprobar();
      receipt=await archivo({tipo:ref.tipo,negocio:f.cliente_id,id:ref.id},local.blob,local.blob.type);
      if(!receipt?.path || (ref.tipo==='foto'&&!receipt.url))throw new Error('El servidor no confirmó el archivo.');
      await modificar(ref.tipo==='doc'?'docs':'fotos',clave(ref.id,f.user),v=>({...v,recibo:receipt}));
    }
    ref.path=receipt.path;if(ref.tipo==='foto')ref.url=receipt.url;
  }
  normalizarPortada(d);comprobar();
  const res=await rpc('qh_negocio_guardar',{p_token:token,p_cliente_id:f.cliente_id,p_datos:d,p_estado:q.estado,p_version:f.version});
  if(res.conflicto){
    // Una respuesta perdida puede haber confirmado exactamente el mismo envío.
    const ordenar=v=>Array.isArray(v)?v.map(ordenar):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordenar(v[k])])):v;
    if(JSON.stringify(ordenar(res.datos))!==JSON.stringify(ordenar(d))){
      await modificar('fichas',f.key,v=>({...v,conflicto:res,error:'Hay una versión más reciente en el panel.'}));return;
    }
    const actual=await rpc('qh_negocio_leer',{p_token:token,p_id:f.cliente_id});
    if(actual.estado!==q.estado){await modificar('fichas',f.key,v=>({...v,conflicto:res}));return;}
    res.estado=actual.estado;
  }
  await modificar('fichas',f.key,v=>({...v,version:res.version,codigo:res.codigo,estado:res.estado,datos:v.revision===q.revision?d:v.datos,local:v.revision!==q.revision,cola:v.cola?.revision===q.revision?null:v.cola,conflicto:null,error:null}));
}
let envio;
export function sincronizar(){
  if(envio)return envio;
  const s=sesion();if(!navigator.onLine||!s||s.debe_cambiar)return Promise.resolve();
  const procesar=async()=>{
    for(const f of await misFichas()){
      if(!f.cola||f.conflicto||sesion()?.token!==s.token)continue;
      window.dispatchEvent(new CustomEvent('qh-enviando',{detail:f.cliente_id}));
      try{await enviar(f,s.token);}catch(e){await modificar('fichas',f.key,v=>({...v,error:e.message}));}
      window.dispatchEvent(new CustomEvent('qh-cambio',{detail:f.cliente_id}));
    }
  };
  envio=(navigator.locks?navigator.locks.request('qh-envios-'+s.usuario,procesar):procesar()).finally(()=>{envio=null;});
  return envio;
}
export const resolver=(f,usarLocal)=>modificar('fichas',f.key,old=>{
  const c=old.conflicto;if(!c)return old;
  return usarLocal?{...old,version:c.version,conflicto:null,error:null}:{...old,datos:c.datos,estado:c.estado||old.estado,version:c.version,codigo:c.codigo,paso:0,local:false,cola:null,conflicto:null,error:null};
});
export async function refrescarFicha(remote){
  const f=await ficha(remote.cliente_id);
  if(!f)return crearFicha(remote);
  if(remote.version>f.version&&!f.local&&!f.cola)return modificar('fichas',f.key,v=>(v.local||v.cola)?v:{...v,datos:remote.datos,version:remote.version,codigo:remote.codigo,estado:remote.estado});
  return f;
}
