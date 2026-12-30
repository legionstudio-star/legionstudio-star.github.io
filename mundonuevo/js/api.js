// MUNDO NUEVO · motor. Todo es una lista de avisos (eventos); el estado se calcula igual en cada pantalla.
// window.MN_REMOTO={url,clave} -> varios celulares a la vez. Sin eso: modo local (pestañas del mismo navegador).
(function(){
const M=window.MN, KEY='mn.eventos.v1', TZ='America/Bogota';
const byId=(l,id)=>l.find(x=>x.id===id);
const ahora=()=>window.MN_AHORA?new Date(window.MN_AHORA):new Date();
const fechaDe=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(new Date(t));
const fecha=(d=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(new Date(ahora().getTime()+d*864e5));
const horaDec=()=>{const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ahora()).split(':').map(Number);return h+m/60;};
const nuevoId=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const canal='BroadcastChannel' in window?new BroadcastChannel('mundonuevo'):null;
let eventos=[], oyentes=[], cursor=0, conectado=true, reloj=null, ultimoError=null, provisional=false;
const CACHE='mn.ultimo.v1';
const remoto=()=>window.MN_REMOTO;
async function rpc(n,d){
  const R=remoto(), ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),12000);
  try{
    const r=await fetch(R.url+'/rest/v1/rpc/'+n,{method:'POST',cache:'no-store',signal:ctl.signal,headers:{'Content-Type':'application/json',apikey:R.clave,Authorization:'Bearer '+R.clave},body:JSON.stringify(d)});
    const j=await r.json().catch(()=>null);
    if(!r.ok||j&&j.error) throw new Error(j&&(j.message||j.error)||'HTTP '+r.status);
    return j;
  }finally{clearTimeout(t);}
}
const leerLocal=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[];}catch(e){return [];}};
const mismos=(a,b)=>a.length===b.length&&(!a.length||a[a.length-1].id===b[b.length-1].id&&a[0].id===b[0].id);
function avisar(){const e=estado();oyentes.forEach(f=>{try{f(e);}catch(x){console.error(x);}});}
async function refrescar(){
  if(!remoto()){const l=leerLocal();const cambio=!mismos(l,eventos);eventos=l;if(cambio)avisar();return;}
  try{
    const r=await rpc('mn_leer',{p_desde:cursor});
    const volvio=!conectado; conectado=true; ultimoError=null;
    const era=provisional;provisional=false;if(r.reinicio||era){eventos=[];}
    const vistos=new Set(eventos.map(e=>e.id)), nuevos=r.eventos.filter(e=>!vistos.has(e.id));
    eventos=eventos.concat(nuevos); cursor=r.cursor;
    if(nuevos.length||volvio||r.reinicio||era){try{localStorage.setItem(CACHE,JSON.stringify(eventos));}catch(x){}avisar();}
  }catch(e){ultimoError=e.message;if(conectado){conectado=false;avisar();}}
}
async function enviar(tipo,cuarto,datos){
  const e={id:nuevoId(),tipo,cuarto:cuarto||null,datos:datos||{},creado:ahora().toISOString()};
  if(remoto()){
    try{await rpc('mn_enviar',{p_id:e.id,p_tipo:e.tipo,p_cuarto:e.cuarto,p_datos:e.datos});}
    catch(x){const err=new Error('conexion');err.detalle=x.message;throw err;}
    await refrescar();
    if(!eventos.some(v=>v.id===e.id)){eventos.push(e);avisar();}
  }else{
    const l=leerLocal();l.push(e);
    try{localStorage.setItem(KEY,JSON.stringify(l));}catch(x){throw new Error('conexion');}
    eventos=l;avisar();canal&&canal.postMessage(1);
  }
  return e.id;
}
// ---------- cálculo ----------
const precioComida=(id,veg,carne)=>{const c=byId(M.COMIDAS,id);return veg*c.veg+carne*(c.carne||0);};
const precioActividad=(id,p)=>{const a=byId(M.ACTIVIDADES,id).precio;return typeof a==='number'?a*p:(p>1?a.grupo:a.solo)*p;};
function estado(evs=eventos){
  const E={comidas:{},pedidos:{},actividades:{},transportes:{},ayudas:{},aves:[],menu:{...M.MENU},conectado,error:ultimoError};
  for(const e of evs)try{const d=e.datos||{};if(e.cuarto&&!byId(M.CUARTOS,e.cuarto))continue;switch(e.tipo){
    case 'comida.si':{const k=[e.cuarto,d.fecha,d.comida].join('|');const v=E.comidas[k];if(v&&v.estado==='servida')break;
      E.comidas[k]={clave:k,id:e.id,cuarto:e.cuarto,fecha:d.fecha,comida:d.comida,veg:+d.veg||0,carne:+d.carne||0,alergias:Array.isArray(d.alergias)?d.alergias:[],nota:d.nota||'',estado:'avisada',vista:false,creado:e.creado,cambio:!!v&&v.estado==='avisada',total:precioComida(d.comida,+d.veg||0,+d.carne||0)};break;}
    case 'comida.no':{const v=E.comidas[d.clave];if(v&&v.estado!=='servida')v.estado='cancelada';break;}
    case 'comida.servida':{const v=E.comidas[d.clave];if(v&&v.estado==='avisada')v.estado='servida';break;}
    case 'comida.reabrir':{const v=E.comidas[d.clave];if(v&&v.estado==='servida')v.estado='avisada';break;}
    case 'pedido.nuevo':{const items=(d.items||[]).map(i=>({id:i.id,cant:Math.min(50,Math.max(1,Math.floor(+i.cant)||1)),precio:byId(M.BAR,i.id).precio}));
      E.pedidos[e.id]={id:e.id,cuarto:e.cuarto,items,lugar:d.lugar,nota:d.nota||'',estado:'nuevo',creado:e.creado,total:items.reduce((s,i)=>s+i.precio*i.cant,0)};break;}
    case 'ave.oida':if(typeof d.ave==='string')E.aves.push({id:e.id,cuarto:e.cuarto,ave:d.ave,dia:fechaDe(e.creado)});break;
    case 'actividad.nueva':E.actividades[e.id]={id:e.id,cuarto:e.cuarto,actividad:d.actividad,fecha:d.fecha,hora:d.hora,personas:+d.personas,estado:'nuevo',creado:e.creado,total:precioActividad(d.actividad,+d.personas)};break;
    case 'transporte.nuevo':E.transportes[e.id]={id:e.id,cuarto:e.cuarto,destino:d.destino,fecha:d.fecha,hora:d.hora,personas:+d.personas,estado:'nuevo',creado:e.creado,total:byId(M.TRANSPORTES,d.destino).precio};break;
    case 'ayuda.nueva':E.ayudas[e.id]={id:e.id,cuarto:e.cuarto,ayuda:d.ayuda,estado:'nuevo',creado:e.creado,total:0};break;
    // listo = entregado o confirmado. cancelar solo aplica mientras está 'nuevo'. reabrir deshace un 'listo' por error.
    case 'listo':case 'cancelar':case 'reabrir':{
      // En una comida, 'listo' significa que la cocina ya la vio (sale de "Por atender" y sigue en el servicio).
      const co=Object.values(E.comidas).find(x=>x.id===d.ref);if(co){if(e.tipo!=='cancelar')co.vista=e.tipo==='listo';break;}
      const v=[E.pedidos,E.actividades,E.transportes,E.ayudas].map(g=>g[d.ref]).find(Boolean);if(!v)break;
      if(e.tipo==='listo'&&v.estado==='nuevo'){v.estado='listo';v.listoEn=e.creado;}
      if(e.tipo==='cancelar'&&v.estado==='nuevo')v.estado='cancelado';
      if(e.tipo==='reabrir'&&v.estado==='listo')v.estado='nuevo';break;}
    case 'menu':if(d.comida&&d.texto)E.menu[d.comida]={es:d.texto.es,en:d.texto.en||d.texto.es,fr:d.texto.fr||d.texto.es};break;
  }}catch(x){/* aviso dañado: se ignora para no tumbar las pantallas */}
  for(const g of ['comidas','pedidos','actividades','transportes','ayudas'])E[g]=Object.values(E[g]).sort((a,b)=>a.creado<b.creado?-1:1);
  return E;
}
// Próxima vez que se puede avisar cada comida (respeta la hora límite)
function proxima(id){
  const c=byId(M.COMIDAS,id),h=horaDec();
  let d=c.diaAntes?(h<c.corte?1:2):(h<c.corte?0:1);
  return {fecha:fecha(d),dias:d,corte:c.corte,diaAntes:!!c.diaAntes};
}
// Cuenta del huésped: solo suma lo servido, entregado o confirmado. El transporte se paga al conductor.
const NOCHES=2; // EJEMPLO
function cuenta(idCuarto,op={}){
  const E=estado(),c=byId(M.CUARTOS,idCuarto),mio=x=>x.cuarto===idCuarto,L=[];
  L.push({clase:'noches',cant:NOCHES,total:c.tarifa*NOCHES});
  E.comidas.filter(x=>mio(x)&&x.estado==='servida').forEach(x=>L.push({clase:'comida',ref:x,total:x.total}));
  E.pedidos.filter(x=>mio(x)&&x.estado==='listo').forEach(x=>L.push({clase:'pedido',ref:x,total:x.total}));
  E.actividades.filter(x=>mio(x)&&x.estado==='listo'&&x.total).forEach(x=>L.push({clase:'actividad',ref:x,total:x.total}));
  const sub=L.reduce((s,x)=>s+x.total,0),iva=op.residente?Math.round(c.tarifa*NOCHES*M.IVA):0,recargo=op.tarjeta?Math.round((sub+iva)*M.RECARGO_TARJETA):0;
  const porConfirmar=E.comidas.filter(x=>mio(x)&&x.estado==='avisada').concat(E.pedidos.filter(x=>mio(x)&&x.estado==='nuevo'),E.actividades.filter(x=>mio(x)&&x.estado==='nuevo')).reduce((s,x)=>s+x.total,0);
  return {lineas:L,subtotal:sub,iva,recargo,total:sub+iva+recargo,porConfirmar};
}
// Todo lo que el equipo aún no ha atendido, comidas incluidas
const porAtender=(E=estado())=>[...E.pedidos,...E.actividades,...E.transportes,...E.ayudas].filter(x=>x.estado==='nuevo').concat(E.comidas.filter(x=>x.estado==='avisada'&&!x.vista&&x.fecha>=fecha())).sort((a,b)=>a.creado<b.creado?-1:1);
// Cocina: totales de un servicio
function cocina(f,id){
  const l=estado().comidas.filter(x=>x.fecha===f&&x.comida===id&&x.estado!=='cancelada'),al={};
  l.forEach(x=>x.alergias.forEach(a=>al[a]=(al[a]||0)+1));
  return {lista:l,veg:l.reduce((s,x)=>s+x.veg,0),carne:l.reduce((s,x)=>s+x.carne,0),personas:l.reduce((s,x)=>s+x.veg+x.carne,0),alergias:al,servidas:l.filter(x=>x.estado==='servida').length};
}
// Resumen del día para Phil y Valérie
function resumen(f=fecha()){
  const E=estado(),dia=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(new Date(t)),u={};
  const ped=E.pedidos.filter(x=>x.estado==='listo'&&dia(x.creado)===f),com=E.comidas.filter(x=>x.fecha===f&&x.estado==='servida'),act=E.actividades.filter(x=>x.fecha===f&&x.estado==='listo');
  ped.forEach(p=>p.items.forEach(i=>u[i.id]=(u[i.id]||0)+i.cant));
  const s=l=>l.reduce((a,x)=>a+x.total,0),pend=porAtender(E).length;
  const min=ped.filter(x=>x.listoEn).map(x=>(new Date(x.listoEn)-new Date(x.creado))/6e4);
  return {comidas:s(com),bar:s(ped),actividades:s(act),total:s(com)+s(ped)+s(act),cubiertos:com.reduce((a,x)=>a+x.veg+x.carne,0),pedidos:ped.length,pendientes:pend,minutos:min.length?Math.round(min.reduce((a,b)=>a+b,0)/min.length):null,favorito:Object.entries(u).sort((a,b)=>b[1]-a[1])[0]||null};
}
// Día de EJEMPLO para que las pantallas no salgan vacías
function ejemplo(){
  const L=[],n=ahora().getTime();let k=0;
  const ev=(tipo,cuarto,datos,min)=>{const e={id:'ej-'+(++k)+'-'+n.toString(36),tipo,cuarto,datos,creado:new Date(n-min*6e4).toISOString()};L.push(e);return e.id;};
  const s=(c,f,co,veg,carne,al=[],nota='')=>ev('comida.si',c,{fecha:f,comida:co,veg,carne,alergias:al,nota},300-k);
  for(const f of [fecha(),fecha(1)]){s('jaguar',f,'cena',1,1);s('flor',f,'cena',3,1,['nueces']);s('mantis',f,'cena',2,0,['vegano']);s('coral',f,'cena',1,1,['gluten']);s('pluma',f,'cena',2,0);s('tucan',f,'almuerzo',2,1);s('jaguar',f,'almuerzo',2,0);s('flor',f,'desayuno',4,0);s('mantis',f,'desayuno',2,0,['vegano']);}
  L.filter(e=>e.tipo==='comida.si').forEach(e=>ev('listo',null,{ref:e.id},210));
  for(const c of ['flor','mantis'])ev('comida.servida',c,{clave:[c,fecha(),'desayuno'].join('|')},200);
  let p=ev('pedido.nuevo','mariposa',{items:[{id:'especial',cant:2},{id:'queso',cant:1}],lugar:'piscina'},58);ev('listo',null,{ref:p},51);
  p=ev('pedido.nuevo','coral',{items:[{id:'coco',cant:2}],lugar:'piscina'},40);ev('listo',null,{ref:p},35);
  ev('pedido.nuevo','jaguar',{items:[{id:'especial',cant:2},{id:'pistachos',cant:1}],lugar:'punta'},4);
  p=ev('actividad.nueva','pluma',{actividad:'aves',fecha:fecha(1),hora:'6:00',personas:2},120);ev('listo',null,{ref:p},110);
  ev('actividad.nueva','flor',{actividad:'masaje',fecha:fecha(1),hora:'10:00',personas:1},9);
  return L.sort((a,b)=>a.creado<b.creado?-1:1);
}
async function reiniciar(){
  const L=ejemplo();
  if(remoto()){await rpc('mn_reiniciar',{p_eventos:L});eventos=[];cursor=0;await refrescar();}
  else{localStorage.setItem(KEY,JSON.stringify(L));eventos=L;avisar();canal&&canal.postMessage(1);}
}
async function iniciar(f){
  if(f)oyentes.push(f);
  if(!remoto()&&localStorage.getItem(KEY)===null)localStorage.setItem(KEY,JSON.stringify(ejemplo()));
  // Señal débil: se muestra ya lo último conocido y se actualiza al conectar.
  if(remoto()){try{eventos=JSON.parse(localStorage.getItem(CACHE))||[];}catch(x){eventos=[];}provisional=true;cursor=0;avisar();}
  await refrescar();
  // En línea, el día de ejemplo se renueva solo cuando ya es viejo o está vacío.
  if(remoto()&&conectado&&!eventos.some(e=>e.tipo==='comida.si'&&e.datos&&e.datos.fecha===fecha()))try{await reiniciar();}catch(x){await refrescar();}
  avisar();
  if(!reloj){canal&&(canal.onmessage=refrescar);addEventListener('storage',e=>e.key===KEY&&refrescar());addEventListener('online',refrescar);document.addEventListener('visibilitychange',()=>document.hidden||refrescar());
    const ciclo=async()=>{if(!document.hidden)await refrescar();reloj=setTimeout(ciclo,remoto()?2500:4000);};reloj=setTimeout(ciclo,2500);}
}
const cuartoPorEnlace=()=>{const k=new URLSearchParams(location.search).get('k')||'';const [id,c]=k.split('-').length>2?[k.slice(0,k.lastIndexOf('-')),k.slice(k.lastIndexOf('-')+1)]:k.split('-');return M.CUARTOS.find(x=>x.id===id&&x.k===c)||null;};
window.API={porAtender,iniciar,enviar,estado,cuenta,cocina,resumen,proxima,reiniciar,refrescar,fecha,horaDec,cuartoPorEnlace,precioComida,precioActividad,enlace:c=>`${c.id}-${c.k}`,NOCHES};
})();
