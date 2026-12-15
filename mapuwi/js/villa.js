import {$,app,base,e,rpc,hoy,fecha,dinero,fallo,web,wa,enlace,foto,icono,idiomasUI,logo,cabecera,video,botonVideo,prepararVideo,campo,area,opciones,qr,aviso,actuar,formulario,elegirIdioma} from './comun.js';
import {t,traducido,idioma,cambiarIdioma,mensaje} from './i18n.js';
import {registro} from './registro.js';

const parametros=new URLSearchParams(location.search), nfc=parametros.get('k'), previo=parametros.get('r');
const llave='mapuwi.villa.'+nfc;
let ficha=null,errorInicio=null,reserva=null,acceso=null,vista='bienvenida',asistente=null;
let pedidos=[],pedidosCargados=false,ultimaLectura=0,leyendo=null,servicio=null,despedida=null,reloj;
const imagenExp={tubing:'rio',tayrona:'piscina-sol',sierra:'sendero',masaje:'bano',cabalgata:'villa-palapa',transporte:'jardin'};
const guia=()=>reserva?.guia||ficha?.config||{};
const catalogo=()=>guia().servicios||[];
const nombreServicio=clave=>traducido(catalogo().find(s=>s.clave===clave))||clave;
const nombreVilla=()=>traducido(reserva?.villa||ficha?.villa,'nombre');
const suma=()=>pedidos.filter(p=>p.estado!=='cancelado').reduce((n,p)=>n+Number(p.precio||0),0);
cambiarIdioma(localStorage.getItem('mapuwi.lang')||idioma);
function usoReciente(){
  try{return JSON.parse(localStorage.getItem('mapuwi.uso.'+acceso.p_codigo)||'[]').filter(x=>x>Date.now()-900000);}
  catch{return [];}
}
async function privada(fn,datos={}) {
  const intentos=usoReciente();
  localStorage.setItem('mapuwi.uso.'+acceso.p_codigo,JSON.stringify([...intentos,Date.now()].slice(-8)));
  return rpc(fn,{...acceso,...datos});
}
function ir(destino){
  if(vista==='checkin'&&destino!=='checkin')asistente=null;
  vista=destino;pintar();window.scrollTo(0,0);
}
function boton(destino,titulo,clase='',ico='flecha'){return `<button class="${clase}" data-ir="${destino}">${e(t(titulo))} ${icono(ico)}</button>`;}
function contacto(){
  const c=guia(),telefono=String(c.emergencia||'123').replace(/\D/g,'');
  return `<div class="pila"><p>${e(c.direccion)}</p><div class="acciones">${enlace(wa(c.whatsapp),'WhatsApp')||`<small>${t('sinWa')}</small>`}
  ${enlace('https://www.google.com/maps/search/?api=1&query=11.2523,-73.5589',t('mapa'))}
  <a class="boton" href="tel:${telefono}">${t('emergencia')} · ${telefono}</a></div></div>`;
}
function bienvenida(){
  const persona=previo?null:ficha?.estancia?.nombre;
  const frase=persona?`${t('bienvenido')} ${persona}`:t('bienvenida');
  const mensajeInicial=errorInicio?mensaje(errorInicio):!nfc?t('sinChip'):!ficha?t('cargando'):'';
  const letras=Array.from(frase).map((c,i)=>`<span style="--i:${i}">${c===' '?'&nbsp;':e(c)}</span>`).join('');
  return `<section class="bienvenida">${video('bienvenida')}<div class="velo"></div>
    <header class="cab-cine"><a href="${base}index.html">MAPUWI</a>${idiomasUI()}</header>
    <div class="centro-cine">${logo(true)}<div class="saludo" aria-label="${e(frase)}"><span aria-hidden="true">${letras}</span></div>
    <h1>${e(nombreVilla()||'MAPUWI')}</h1>
    ${mensajeInicial?`<p role="status">${e(mensajeInicial)}</p>${errorInicio?`<button class="cristal" id="reintentar">${t('reintentar')}</button>`:''}`:
    `<button class="cristal entrada" id="entrar">${t('entrar')} ${icono('flecha')}</button>`}</div>${botonVideo()}</section>`;
}
async function iniciar(){
  errorInicio=null;pintar();if(!nfc)return;
  try{ficha=await rpc('villa',{p_nfc:nfc});
    cambiarIdioma(localStorage.getItem('mapuwi.lang')||parametros.get('lang')||ficha.estancia?.idioma||idioma);
  }catch(err){errorInicio=err;}
  pintar();
}
async function abrir(){
  if(!previo&&!ficha.estancia){ir('sinEstancia');return;}
  let guardada=null;try{guardada=JSON.parse(localStorage.getItem(llave));}catch{}
  if(guardada&&(!previo||previo===guardada.p_codigo)){
    try{await autenticar(guardada.p_tel4);return;}
    catch(err){if(err.local||/Demasiados/i.test(err.message))throw err;localStorage.removeItem(llave);}
  }
  ir('codigo');
}
async function autenticar(tel){
  const codigo=previo||(await rpc('villa_entrar',{p_nfc:nfc,p_tel4:tel})).codigo;
  acceso={p_codigo:codigo,p_tel4:tel};
  const r=await privada('mi_reserva');
  if(r.habitacion_id!==ficha.villa.id||!['en_casa','confirmada'].includes(r.estado))throw fallo('inactiva');
  reserva=r;localStorage.setItem(llave,JSON.stringify(acceso));
  if(!localStorage.getItem('mapuwi.lang'))cambiarIdioma(r.idioma);
  ir('inicio');
}
function pantallaCodigo(){
  return `<div class="acceso"><img class="acceso-foto" src="${foto(ficha.villa.fotos?.[0],'piscina-selva')}" alt="" loading="lazy">
    <section><span class="paso">${e(nombreVilla())}</span><h1>${t('codigo')}</h1><p>${t('digitos')}</p><form id="acceso" class="pila">
    <div class="digitos">${[1,2,3,4].map(i=>`<input name="d${i}" aria-label="${t('digito')} ${i}" inputmode="numeric" required pattern="[0-9]" maxlength="1" autocomplete="off">`).join('')}</div>
    <button class="primario" type="submit">${t('validar')} ${icono('flecha')}</button></form></section></div>`;
}
function cablearCodigo(){
  const inputs=[...document.querySelectorAll('.digitos input')];
  inputs.forEach((b,i)=>{
    b.oninput=()=>{b.value=b.value.replace(/\D/g,'');if(b.value)inputs[i+1]?.focus();};
    b.onkeydown=ev=>{if(ev.key==='Backspace'&&!b.value)inputs[i-1]?.focus();};
    b.onfocus=()=>b.select();
    b.onpaste=ev=>{ev.preventDefault();const dig=ev.clipboardData.getData('text').replace(/\D/g,'').slice(0,4-i);[...dig].forEach((d,j)=>inputs[i+j].value=d);inputs[Math.min(3,i+dig.length)]?.focus();};
  });
  formulario('#acceso',()=>autenticar(inputs.map(b=>b.value).join('')));
}
function wifi(){
  const w=reserva.wifi;
  if(!w?.red)return `<div><h2>${t('wifi')}</h2><p>${t('sinWifi')}</p></div>`;
  const escapeWifi=s=>String(s||'').replace(/[\\;,":]/g,'\\$&');
  return `<div><span class="paso">${icono('wifi')} ${t('wifi')}</span><h2>${e(w.red)}</h2><p>${t('clave')} · <strong>${e(w.clave)}</strong></p>
    <button id="copiar">${t('copiar')}</button></div><figure class="qr">${qr('WIFI:T:'+(w.clave?'WPA':'nopass')+';S:'+escapeWifi(w.red)+';P:'+escapeWifi(w.clave)+';;')}<figcaption>${t('escanear')}</figcaption></figure>`;
}
function inicio(){
  const r=reserva,enCasa=r.llego||r.estado==='en_casa',hoySalida=r.salida===hoy();
  if(r.checkin_hecho&&!parametros.get('panel')){setTimeout(()=>location.replace(base+'chat/?k='+encodeURIComponent(nfc)),0);return '<p class="espera">Legión Quester…</p>';}
  let destacado;
  if(!r.checkin_hecho)destacado=`<div><span class="paso">${t('checkin')}</span><h2>${t('hazCheckin')}</h2><p>${t('sinFilas')}</p></div>${boton('checkin','siguiente','claro')}`;
  else if(!enCasa)destacado=`<div><span class="paso">${t('entrada')} · ${fecha(r.llegada)}</span><h2>${t('llegue')}</h2><p>${t('avisa')}</p></div><button id="llegue" class="claro" ${hoy()<r.llegada?'disabled':''}>${t('llegue')} ${icono('check')}</button>`;
  else if(hoySalida)destacado=`<div><span class="paso">${fecha(r.salida)}</span><h2>${t('checkout')}</h2></div>${boton('checkout','siguiente','claro')}`;
  else destacado=wifi();
  const accesos=[['chat','contacto'],['villa','casa'],['normas','libro'],['pedir','servicio'],['experiencias','sol'],['pedidos','calendario'],['explorar','mapa'],['contacto','contacto']];
  if(enCasa&&!hoySalida)accesos.push(['checkout','salida']);
  return `<div class="hero-estancia"><img src="${foto(r.villa?.fotos?.[0],'piscina-selva')}" alt="" loading="lazy"><div class="velo"></div>
    <div><span class="paso">${t('estancia')}</span><h1>${e(nombreVilla())}</h1><p>${fecha(r.llegada)} — ${fecha(r.salida)}</p></div></div>
    <div class="contenedor interior"><section class="destacado">${destacado}</section>${hoySalida&&enCasa?`<section class="destacado wifi-extra">${wifi()}</section>`:''}
    <div class="accesos">${accesos.map(([k,i])=>`<button data-ir="${k}">${icono(i)}<span>${t(k)}</span>${icono('flecha')}</button>`).join('')}</div>
    <button id="fin" class="texto-btn">${t('fin')}</button></div>`;
}
function listaPedidos(){
  if(!pedidosCargados)return `<p>${t('cargando')}</p>`;
  return pedidos.length?pedidos.map(p=>`<article class="fila"><div><strong>${e(nombreServicio(p.servicio))} × ${e(p.cantidad)}</strong>
  <p>${fecha(p.fecha)} ${e(p.hora)} · ${p.precio==null?t('incluido'):dinero(p.precio)}</p>${p.detalle?`<small>${e(p.detalle)}</small>`:''}</div><span class="estado">${e(t(p.estado))}</span></article>`).join(''):`<p>${t('sinPedidos')}</p>`;
}
async function cargarPedidos(){
  if(!leyendo)leyendo=privada('mis_pedidos').then(datos=>{pedidos=datos;pedidosCargados=true;ultimaLectura=Date.now();}).finally(()=>{leyendo=null;});
  await leyendo;
}
async function actualizarPedidos(automatico){
  const nodo=$('#lista-pedidos');if(!nodo)return;
  if((automatico||pedidosCargados)&&usoReciente().length>=6){$('#ritmo').textContent=t('limite');return;}
  if(!automatico&&pedidosCargados&&Date.now()-ultimaLectura<15000)return;
  try{await cargarPedidos();if(nodo.isConnected){nodo.innerHTML=listaPedidos();$('#ritmo').textContent=t('regular');}}
  catch(err){if(nodo.isConnected){$('#ritmo').textContent=mensaje(err);nodo.innerHTML=pedidosCargados?listaPedidos():'';}}
}
function servicios(grupo){
  return `<div class="${grupo==='experiencia'?'galeria':'pila'}">${catalogo().filter(s=>s.grupo===grupo).map(s=>`<article class="${grupo==='experiencia'?'experiencia':'fila'}">
    ${grupo==='experiencia'?`<img loading="lazy" src="${foto(null,imagenExp[s.clave]||'jardin')}" alt="">`:''}<div><h3>${e(traducido(s))}</h3>
    <p>${s.precio?dinero(s.precio):t(s.grupo==='experiencia'?'precioRecep':'incluido')}</p></div>
    <button data-pedir="${e(s.clave)}">${t(grupo==='experiencia'?'resExp':'pedir')} ${icono('flecha')}</button></article>`).join('')}</div>`;
}
function pedir(){
  const fechaMin=[hoy(),reserva.llegada].sort().pop();
  return `<form id="pedido" class="pila"><h2>${e(traducido(servicio))}</h2><div class="campos">${campo('fecha',t('fecha'),fechaMin,'date',`required min="${fechaMin}" max="${e(reserva.salida)}"`)}
    ${campo('hora',t('hora'),'','time','required')}${campo('cantidad',t('cantidad'),1,'number','min="1" max="20" required')}
    ${servicio.opciones?.length?opciones('opcion',t('opcion'),servicio.opciones.map(o=>[o,t(o)])):''}</div>${area('detalle',t('detalle'),'',`maxlength="250" ${servicio.clave==='mantenimiento'?'required':''}`)}
    <button class="primario" type="submit">${t('confirmarPedido')}</button></form>`;
}
function salida(){
  return `<section class="consumos"><h2>${t('consumos')}</h2>${listaPedidos()}<p class="total">Total <strong>${dinero(suma())}</strong></p></section>
  <form id="salida" class="pila"><fieldset><legend>${t('puntaje')}</legend><div class="notas">${Array.from({length:10},(_,i)=>`<label><input required type="radio" name="nota" value="${i+1}"><span>${i+1}</span></label>`).join('')}</div></fieldset>
  ${area('comentario',t('comentario'),'','maxlength="1000"')}<button type="submit" class="primario">${t('confirmarSalida')}</button></form>`;
}
function gracias(){
  const d=despedida,reg=d.regreso;
  return `<section class="despedida">${logo()}<h1>${t('gracias')}</h1><p>${t('consumos')} · ${dinero(d.consumos)}</p>
    ${d.resena?`<h2>${t('resena')}</h2><div class="acciones">${enlace(d.resena.google,'Google')}${enlace(d.resena.booking,'Booking')}</div>`:''}
    <h2>${t('regreso')}</h2><strong class="cupon">${e(reg.codigo)}</strong><p>${e(reg.descuento)}% ${t('descuento')}</p>
    ${enlace(wa(reg.whatsapp,'MAPUWI · '+reg.codigo),t('directo'))||`<p>${t('sinWa')}</p>`}</section>`;
}
function seccion(){
  switch(vista){
    case 'villa':return `<div class="guia-villa"><img loading="lazy" src="${foto(reserva.villa.fotos?.[1],'habitacion')}" alt=""><div><p>${e(traducido(reserva.villa,'desc'))}</p>${(guia().guia_villa||[]).map(g=>`<p class="linea">${e(traducido(g))}</p>`).join('')}${Object.values(reserva.info||{}).filter(Boolean).map(v=>`<p>${e(v)}</p>`).join('')}</div></div>`;
    case 'normas':return `<p class="texto-largo">${e(traducido(guia(),'normas'))}</p>`;
    case 'contacto':return contacto();
    case 'explorar':return `<img class="panorama" src="${foto('rio.webp')}" alt="" loading="lazy">${enlace(guia().questhub,t('quest'),'boton primario')}`;
    case 'checkin':return '<div id="registro"></div>';
    case 'pedir':return servicios('villa');
    case 'experiencias':return servicios('experiencia');
    case 'pedido':return pedir();
    case 'pedidos':return `<div id="lista-pedidos">${listaPedidos()}</div><p id="ritmo" role="status">${t('regular')}</p>`;
    case 'checkout':return pedidosCargados?salida():`<button id="cargar-consumos">${t('reintentar')}</button>`;
    default:return '';
  }
}
async function navegar(destino){
  if(destino==='chat'){location.href=base+'chat/?k='+encodeURIComponent(nfc);return;}
  if(destino==='checkout'&&(!pedidosCargados||(Date.now()-ultimaLectura>15000&&usoReciente().length<7))){await cargarPedidos();}
  if(destino==='checkin'&&!asistente)asistente=registro(reserva,async(datos)=>{
    await privada('checkin',datos);reserva.checkin_hecho=true;ir('inicio');aviso(t('registrado'));
  });
  ir(destino);
}
function pintar(){
  clearInterval(reloj);
  if(vista==='bienvenida')app.innerHTML=bienvenida();
  else if(vista==='codigo')app.innerHTML=cabecera()+pantallaCodigo();
  else if(vista==='sinEstancia')app.innerHTML=cabecera()+`<section class="contenedor interior"><h1>${e(nombreVilla())}</h1><p>${t('sinEstancia')}</p>${contacto()}</section>`;
  else if(vista==='inicio')app.innerHTML=cabecera()+inicio();
  else if(vista==='gracias')app.innerHTML=cabecera()+gracias();
  else app.innerHTML=cabecera()+`<section class="contenedor interior"><button class="volver" data-ir="${vista==='pedido'?(servicio.grupo==='villa'?'pedir':'experiencias'):'inicio'}">${icono('atras')} ${t('volver')}</button>
     <h1>${t(vista==='pedido'?'pedir':vista)}</h1>${seccion()}</section>`;
  elegirIdioma(()=>{asistente?.conservar();pintar();});
  prepararVideo();
  document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>actuar(b,()=>navegar(b.dataset.ir)));
  document.querySelectorAll('[data-pedir]').forEach(b=>b.onclick=()=>{servicio=catalogo().find(s=>s.clave===b.dataset.pedir);ir('pedido');});
  if($('#reintentar'))$('#reintentar').onclick=iniciar;
  if($('#entrar'))$('#entrar').onclick=ev=>actuar(ev.currentTarget,abrir);
  if(vista==='codigo')cablearCodigo();
  if(vista==='checkin')asistente.pintar();
  if($('#copiar'))$('#copiar').onclick=ev=>actuar(ev.currentTarget,async()=>{await navigator.clipboard.writeText(reserva.wifi.clave||'');aviso(t('copiado'));});
  if($('#llegue'))$('#llegue').onclick=ev=>actuar(ev.currentTarget,async()=>{await privada('llegue');reserva.llego=true;reserva.estado='en_casa';if(!reserva.wifi)reserva=await privada('mi_reserva');ir('inicio');});
  if($('#fin'))$('#fin').onclick=()=>{localStorage.removeItem(llave);acceso=reserva=null;pedidos=[];pedidosCargados=false;vista='bienvenida';iniciar();};
  formulario('#pedido',async(d)=>{
    const detalle=[d.opcion,d.detalle].filter(Boolean).join(' · '),cantidad=Number(d.cantidad);
    const respuesta=await privada('pedir',{p_servicio:servicio.clave,p_fecha:d.fecha,p_hora:d.hora,p_cantidad:cantidad,p_detalle:detalle});
    if(pedidosCargados)pedidos.unshift({id:respuesta.id,servicio:servicio.clave,fecha:d.fecha,hora:d.hora,cantidad,detalle,precio:servicio.precio?servicio.precio*cantidad:null,estado:'nuevo'});
    ir('pedidos');aviso(t('enviado'));
  });
  if(vista==='pedidos'){actualizarPedidos(false);reloj=setInterval(()=>{if(!document.hidden)actualizarPedidos(true);},15000);}
  formulario('#salida',async(d)=>{
    despedida=await privada('checkout',{p_puntaje:Number(d.nota),p_comentario:d.comentario});
    localStorage.removeItem(llave);ir('gracias');
  });
}
iniciar();
