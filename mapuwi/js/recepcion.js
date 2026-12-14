import {$,app,base,e,rpc,hoy,sumar,fecha,dinero,wa,enlace,foto,icono,logo,campo as input,area as textarea,opciones as select,idiomasUI,qr,aviso,actuar,formulario,campos,descargar} from './comun.js';
import {t,cambiarIdioma,idioma,mensaje} from './i18n.js';

cambiarIdioma(localStorage.getItem('mapuwi.idioma.recepcion')||'es');
const campo=(k,etiqueta,...args)=>input(k,t(etiqueta),...args);
const area=(k,etiqueta,...args)=>textarea(k,t(etiqueta),...args);
const opciones=(k,etiqueta,items,valor)=>select(k,t(etiqueta),items.map(item=>Array.isArray(item)?[item[0],t(item[1])]:item),valor);
const local=()=>idioma==='es'?'es-CO':idioma;
function controlesIdioma(){
  app.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{
    cambiarIdioma(b.dataset.lang);localStorage.setItem('mapuwi.idioma.recepcion',idioma);
    if(tablero){marco();if(tab==='Ajustes')verIcal();}else login();
  });
}
const secciones=['Hoy','Villas','Reservas','Check-ins','Pedidos','Opiniones','Ajustes'];
const estados={pendiente:'Pendiente',confirmada:'Confirmada',en_casa:'En casa',salio:'Salió',cancelada:'Cancelada',no_llego:'No llegó'};
const limpieza={por_limpiar:'Por limpiar',limpiando:'Limpiando',lista:'Lista'};
const cola={nuevo:'Nuevo',en_proceso:'En proceso',listo:'Listo',cancelado:'Cancelado'};
let sesion=JSON.parse(sessionStorage.getItem('mapuwi.recepcion')||'null'),tab='Hoy';
let villas=[],pedidos=[],tablero=null,calendarios=[],eventos=[],cursor=null,sonido=null,reloj=null,sondeando=false,version=0,turno=0;
let desde=sumar(hoy(),-15),hasta=sumar(hoy(),90),busqueda='';
const admin=(fn,datos={})=>rpc('admin_'+fn,{p_token:sesion.token,...datos});
const villa=id=>villas.find(x=>x.id===id);
const reserva=id=>tablero?.reservas.find(r=>r.id===id);
const nombreVilla=id=>villa(id)?.nombre_es||id;
const servicio=k=>tablero.config.servicios?.find(s=>s.clave===k)?.[idioma]||k;
const pares=obj=>Object.entries(obj);
const opcionesObj=(nombre,label,mapa,valor)=>opciones(nombre,label,pares(mapa),valor);
const vacio=(texto='Sin registros en este periodo.')=>`<p class="vacio">${e(t(texto))}</p>`;
const accion=(tipo,id,texto,clase='')=>`<button class="${clase}" data-accion="${tipo}" data-id="${e(id)}">${e(t(texto))}</button>`;
const enlaceVilla=v=>{const u=new URL('../v/',location.href);u.searchParams.set('k',v.nfc);return u;};
function preCheckin(r){
  const v=villa(r.habitacion_id);if(!v?.nfc||!r.telefono)return '';
  const url=enlaceVilla(v),lang=r.idioma||'es';
  url.searchParams.set('r',r.codigo);url.searchParams.set('lang',lang);
  const tel=r.telefono.replace(/\D/g,'');
  return enlace(wa(tel,`${t('invitacion',lang)} ${url.href}\n${t('usar',lang)}: ${tel.slice(-4)}`),t('Enviar pre check-in por WhatsApp'));
}
function activarAudio(){
  try{sonido ||= new AudioContext();if(sonido.state==='suspended')sonido.resume().catch(()=>{});}catch{}
}
function sonar(){
  if(sonido?.state!=='running')return;
  const tono=sonido.createOscillator(),vol=sonido.createGain(),ahora=sonido.currentTime;
  tono.frequency.value=660;vol.gain.setValueAtTime(.0001,ahora);vol.gain.exponentialRampToValueAtTime(.055,ahora+.03);vol.gain.exponentialRampToValueAtTime(.0001,ahora+.48);
  tono.connect(vol).connect(sonido.destination);tono.start();tono.stop(ahora+.5);
}
document.addEventListener('pointerdown',activarAudio,{once:true});
function cerrar(){
  sessionStorage.removeItem('mapuwi.recepcion');sesion=tablero=null;villas=[];pedidos=[];eventos=[];cursor=null;version++;turno++;clearInterval(reloj);tab='Hoy';login();
}
function login(){
  const cambio=sesion?.cambiar_pin;
  app.innerHTML=`<div class="login"><div class="login-paisaje"><img src="${foto('noche.webp')}" loading="lazy" alt=""><div>${logo(true)}</div></div>
    <section class="login-form">${idiomasUI()}<a class="volver" href="../index.html">${icono('atras')} MAPUWI</a><h1>${t(cambio?'Cambiar PIN':'Recepción')}</h1>
    <form class="pila" id="login">${cambio?campo('nuevo','Nuevo PIN','','password','inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" required autocomplete="new-password"'):
    campo('usuario','Usuario','','text','required autocomplete="username"')+campo('pin','PIN','','password','required inputmode="numeric" autocomplete="current-password"')}
    <button type="submit" class="primario">${t(cambio?'Guardar PIN':'Entrar a recepción')} ${icono('flecha')}</button></form></section></div>`;
  controlesIdioma();
  formulario('#login',async d=>{
    if(cambio){await rpc('cambiar_pin',{p_token:sesion.token,p_pin_nuevo:d.nuevo});sesion.cambiar_pin=false;}
    else sesion=await rpc('login',{p_usuario:d.usuario.trim(),p_pin:d.pin});
    sessionStorage.setItem('mapuwi.recepcion',JSON.stringify(sesion));
    if(sesion.cambiar_pin)login();else await iniciar();
  });
}
async function datos(){
  const id=++version;
  const [v,db,p]=await Promise.all([admin('villas'),admin('tablero',{p_desde:desde,p_hasta:hasta}),admin('pedidos',{p_desde:desde})]);
  if(id!==version||!sesion)return false;
  villas=v;tablero=db;pedidos=p.pedidos;return true;
}
function errorPanel(err){
  if(/sesi[oó]n|vuelve a entrar/i.test(err.message)){cerrar();aviso(t('La sesión terminó. Vuelve a entrar.'),true);return;}
  aviso(mensaje(err),true);
}
async function iniciar(){
  clearInterval(reloj);const actual=++turno;
  app.innerHTML=`<section class="contenedor interior">${logo()}<p>${t('Cargando recepción…')}</p><button id="reconectar">${t('Reintentar')}</button></section>`;
  $('#reconectar').onclick=iniciar;
  try{
    if(!await datos()||actual!==turno)return;
    const inicio=await admin('novedades',{p_desde:hoy()+'T00:00:00-05:00'});
    if(actual!==turno)return;
    eventos=(inicio.eventos||[]).slice(0,45);cursor=inicio.ahora;marco();
    reloj=setInterval(sondear,8000);
  }catch(err){errorPanel(err);}
}
function nombreEvento(ev){return t({pedido:'Pedido',checkin:'Check-in',llegada:'Llegada',salida:'Salida',reserva:'Reserva'}[ev.tipo]||ev.tipo)+' · '+nombreVilla(ev.villa);}
async function sondear(){
  if(sondeando||!sesion||!cursor)return;
  sondeando=true;const actual=turno;
  try{
    const n=await admin('novedades',{p_desde:cursor});if(actual!==turno)return;
    const nuevos=n.eventos||[];
    eventos=[...nuevos,...eventos].slice(0,45);cursor=n.ahora;
    if(nuevos.length||n.reservas){sonar();aviso(nuevos.length?nombreEvento(nuevos[0]):t('Nueva reserva'));}
    let actualizado=false;
    if(nuevos.length||n.reservas){
      const codigos=new Set(tablero.reservas.map(r=>r.codigo));
      actualizado=await datos();
      if(actualizado&&n.reservas){
        const altas=tablero.reservas.filter(r=>!codigos.has(r.codigo)).map(r=>({tipo:'reserva',en:r.creada,villa:r.habitacion_id,nombre:r.nombre}));
        eventos=[...altas,...eventos].sort((a,b)=>b.en.localeCompare(a.en)).slice(0,45);
      }
    }else if(tab==='Pedidos'||tab==='Hoy'){
      const resultado=await admin('pedidos',{p_desde:desde});if(actual!==turno)return;
      pedidos=resultado.pedidos;actualizado=true;
    }else if(tab==='Villas'){
      const resultado=await admin('villas');if(actual!==turno)return;
      villas=resultado;actualizado=true;
    }
    if(actualizado&&!$('dialog[open]')&&tab!=='Ajustes'&&!$('#contenido').contains(document.activeElement))dibujar();
    if($('#conexion'))$('#conexion').textContent=t('En vivo');
  }catch(err){if($('#conexion'))$('#conexion').textContent=t('Reconectando');if(actual===turno&&/sesi[oó]n/i.test(err.message))errorPanel(err);}
  finally{sondeando=false;}
}
function marco(){
  app.innerHTML=`<div class="panel"><aside><a href="../index.html">${logo()}</a><h1>${t('Recepción')}</h1>
    <nav aria-label="${t('Secciones')}">${secciones.map(s=>`<button data-tab="${s}">${t(s)}</button>`).join('')}</nav><button id="cerrar">${t('Cerrar sesión')}</button></aside>
    <section class="trabajo"><header class="panel-cab"><span>MAPUWI · Palomino</span>${idiomasUI()}<span id="conexion" role="status">${t('En vivo')}</span></header><div id="contenido"></div></section></div>
    <dialog aria-labelledby="titulo-dialogo"><div class="dialogo-cab"><h2 id="titulo-dialogo"></h2><button id="cerrar-dialogo" aria-label="${t('Cerrar')}">×</button></div><div id="cuerpo-dialogo"></div><p class="error" role="alert" id="error-dialogo"></p></dialog>`;
  $('#cerrar').onclick=cerrar;$('#cerrar-dialogo').onclick=()=>$('dialog').close();
  $('dialog').onclose=()=>{$('#cuerpo-dialogo').replaceChildren();};
  controlesIdioma();
  app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>actuar(b,async()=>{
    tab=b.dataset.tab;
    if(tab==='Hoy'&&(hoy()<desde||hoy()>hasta)){desde=sumar(hoy(),-15);hasta=sumar(hoy(),90);}
    await recargar();if(tab==='Ajustes')await verIcal();
  }));
  dibujar();
}
function dialogo(titulo,contenido){
  $('#titulo-dialogo').textContent=t(titulo);$('#cuerpo-dialogo').innerHTML=contenido;$('#error-dialogo').textContent='';
  if(!$('dialog').open)$('dialog').showModal();
  vincular($('#cuerpo-dialogo'));
}
function enviarDialogo(id,fn){
  formulario(id,async(...args)=>{try{await fn(...args);}catch(err){$('#error-dialogo').textContent=mensaje(err);}});
}
async function recargar(){if(await datos())dibujar();}
function fichaReserva(r){
  return `<article class="fila"><div><h3>${e(r.nombre)}</h3><p>${e(nombreVilla(r.habitacion_id))} · ${fecha(r.llegada)} — ${fecha(r.salida)}</p><small>${e(r.codigo)} · ${e(t(estados[r.estado]))}</small></div>
    <div class="acciones">${accion('editar',r.id,'Editar')}${accion('estado',r.id,'Estado')}${preCheckin(r)}</div></article>`;
}
function paginaHoy(){
  const fechaHoy=hoy(),vigentes=tablero.reservas.filter(r=>!['cancelada','no_llego'].includes(r.estado));
  const grupos=[['Llegadas',vigentes.filter(r=>r.llegada===fechaHoy)],['Salidas',vigentes.filter(r=>r.salida===fechaHoy)],['En casa',vigentes.filter(r=>r.estado==='en_casa'&&r.llegada<=fechaHoy&&r.salida>=fechaHoy)]];
  const notas=vigentes.filter(r=>r.puntaje!=null).map(r=>Number(r.puntaje));
  const indicadores=[...grupos.map(([k,rs])=>[k,rs.length]),['Pedidos pendientes',pedidos.filter(p=>['nuevo','en_proceso'].includes(p.estado)).length],['Nota promedio',notas.length?(notas.reduce((a,b)=>a+b,0)/notas.length).toLocaleString(local(),{maximumFractionDigits:1})+' / 10':'—']];
  return `<p>${fecha(fechaHoy)}</p><div class="indicadores">${indicadores.map(([k,n])=>`<div><strong>${e(n)}</strong><span>${e(t(k))}</span></div>`).join('')}</div>
   <div class="columnas"><section><h2>${t('Actividad en vivo')}</h2>${eventos.map(ev=>`<div class="linea"><strong>${e(nombreEvento(ev))}</strong><p>${e(ev.nombre)} ${ev.servicio?' · '+e(servicio(ev.servicio)):''} ${ev.puntaje?' · '+e(ev.puntaje)+'/10':''}</p><small>${e(new Date(ev.en).toLocaleTimeString(local(),{hour:'2-digit',minute:'2-digit',timeZone:'America/Bogota'}))}</small></div>`).join('')||vacio('Aún no hay actividad hoy.')}</section>
   <section>${grupos.map(([k,rs])=>`<h2>${e(t(k))}</h2>${rs.map(r=>`<p>${e(nombreVilla(r.habitacion_id))} · ${e(r.nombre)}</p>`).join('')||vacio('Sin registros para hoy.')}`).join('')}</section></div>`;
}
function paginaVillas(){
  return `<div class="villas-grid">${villas.map(v=>{
    const r=v.estancia,estado=!v.activa?'Inactiva':!r?'Libre':r.salida===hoy()?'Sale hoy':r.estado==='en_casa'?'En casa':r.llegada===hoy()?'Llega hoy':'Reservada';
    return `<article class="villa-panel"><span class="estado">${e(t(estado))}</span><h2>${e(v.nombre_es)}</h2>${r?`<p>${e(r.nombre)} · Check-in ${t(r.checkin_hecho?'hecho':'pendiente')}</p>`:''}
      <p>${t('Limpieza')} · ${e(t(limpieza[v.limpieza]))}</p><div class="acciones">${accion('limpieza',v.id,{por_limpiar:'Iniciar limpieza',limpiando:'Marcar lista',lista:'Marcar por limpiar'}[v.limpieza])}${accion('villa',v.id,'NFC y wifi')}</div></article>`;
  }).join('')}</div>`;
}
function verVilla(v){
  const url=enlaceVilla(v).href;
  dialogo(v.nombre_es,`<div class="pila"><div class="qr">${qr(url)}</div>${campo('url','Enlace NFC',url,'url','readonly')}
    <div class="acciones">${accion('copiar',v.id,'Copiar enlace')}${accion('qr',v.id,'Descargar QR')}${accion('renovar',v.id,'Generar nuevo enlace')}</div>
    <form id="wifi" class="pila"><h3>${t('Wifi de la villa')}</h3>${campo('wifi_red','Red',v.wifi_red,'text','maxlength="60"')}${campo('wifi_clave','Clave',v.wifi_clave,'text','maxlength="60"')}
    <button class="primario">${t('Guardar wifi')}</button></form></div>`);
  enviarDialogo('#wifi',async d=>{await admin('villa',{p_villa:v.id,p_datos:d});$('dialog').close();await recargar();aviso(t('Wifi guardado.'));});
}
function filtros(){
  return `<form id="filtros" class="filtros">${campo('desde','Desde',desde,'date','required')}${campo('hasta','Hasta',hasta,'date','required')}${tab==='Reservas'?campo('buscar','Nombre o código',busqueda,'search'):''}<button>${t('Aplicar')}</button></form>`;
}
function editarReserva(r={}){
  dialogo(r.id?'Editar reserva':'Crear reserva',`<form id="reserva" class="pila"><div class="campos">
    ${campo('nombre','Huésped titular',r.nombre,'text','required minlength="2" maxlength="80"')}${campo('telefono','WhatsApp con indicativo',r.telefono,'tel','required minlength="7" maxlength="22"')}
    ${opciones('habitacion_id','Villa',villas.filter(v=>v.activa||v.id===r.habitacion_id).map(v=>[v.id,v.nombre_es]),r.habitacion_id)}
    ${campo('cupos','Huéspedes',r.cupos||1,'number','min="1" required')}${campo('llegada','Llegada',r.llegada||hoy(),'date','required')}${campo('salida','Salida',r.salida||sumar(hoy(),1),'date','required')}
    ${opcionesObj('idioma','Idioma',{es:'Español',en:'English',fr:'Français'},r.idioma)}
    ${opcionesObj('origen','Origen',{directo:'Directo',booking:'Booking',walkin:'En recepción',otro:'Otro'},r.origen)}
    ${campo('correo','Correo electrónico',r.correo,'email')}${campo('pais','País',r.pais)}${campo('total','Total COP',r.total,'number','min="0" step="1"')}</div>
    ${area('notas','Notas',r.notas,'maxlength="500"')}<button class="primario">${t('Guardar reserva')}</button></form>`);
  const f=$('#reserva');
  function limites(){f.elements.cupos.max=villa(f.elements.habitacion_id.value)?.capacidad||12;f.elements.salida.min=sumar(f.elements.llegada.value||hoy(),1);}
  f.elements.llegada.onchange=f.elements.habitacion_id.onchange=limites;limites();
  let guardada=r.id;
  enviarDialogo('#reserva',async d=>{
    if(d.telefono.replace(/\D/g,'').length<7)throw new Error(t('Revisa el número de WhatsApp.'));
    const result=await admin('reserva',{p_datos:{...d,id:guardada||null,p_telefono:d.telefono,p_hora_llegada:r.hora_llegada||''}});
    guardada=result.id;
    await admin('idioma',{p_reserva:guardada,p_idioma:d.idioma});
    dialogo('Reserva guardada',`<p>${e(d.nombre)} · ${e(result.codigo)}</p>${preCheckin({...d,codigo:result.codigo})}`);
    await recargar();
  });
}
function paginaReservas(){
  const term=busqueda.trim().toLocaleLowerCase();
  return accion('crear','','Crear reserva','primario')+filtros()+tablero.reservas.filter(r=>(r.nombre+' '+r.codigo).toLocaleLowerCase().includes(term)).map(fichaReserva).join('')+(tablero.reservas.some(r=>(r.nombre+' '+r.codigo).toLocaleLowerCase().includes(term))?'':vacio());
}
async function verCheckin(r){
  const doc=await admin('checkin',{p_reserva:r.id});
  function imagen(datos,alt){return /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(datos||'')?`<img class="documento" alt="${e(alt)}" src="${datos}">`:'';}
  dialogo('Check-in · '+r.nombre,`<p>${e(nombreVilla(r.habitacion_id))} · ${e(r.codigo)} · ${e(doc.hora_llegada)}</p>
    ${doc.huespedes.map((g,i)=>`<details ${i===0?'open':''}><summary>${e(g.nombres)} ${e(g.apellidos)}</summary><dl>${campos.map(k=>`<dt>${e(t(k))}</dt><dd>${e(g[k])}</dd>`).join('')}</dl>${imagen(g.foto_documento,t('Documento de')+' '+g.nombres)}</details>`).join('')}
    <h3>${t('Firma')}</h3>${imagen(doc.firma,t('Firma del huésped'))}${accion('csv',r.id,'Descargar CSV TRA/SIRE')}`);
}
function csv(filas){
  const headers=[...['Código','Llegada','Salida','Villa'].map(k=>t(k)),...campos.map(k=>t(k))];
  const contenido=[headers,...filas.flatMap(r=>(r.huespedes||[]).map(g=>[r.codigo,r.llegada,r.salida,nombreVilla(r.habitacion_id),...campos.map(k=>g[k])]))];
  const celda=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  descargar('MAPUWI-TRA-SIRE-'+desde+'.csv','\uFEFF'+contenido.map(row=>row.map(celda).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function paginaCheckins(){
  const lista=tablero.reservas.filter(r=>r.checkin_hecho);
  return filtros()+accion('csv','','Exportar periodo en CSV TRA/SIRE')+(lista.map(r=>`<article class="fila"><div><h3>${e(r.nombre)}</h3><p>${e(nombreVilla(r.habitacion_id))} · ${fecha(r.llegada)}</p></div>${accion('checkin',r.id,'Ver ficha')}</article>`).join('')||vacio());
}
function paginaPedidos(){
  return pedidos.map(p=>`<article class="fila"><div><h3>${e(servicio(p.servicio))} × ${e(p.cantidad)}</h3><p>${e(nombreVilla(p.habitacion_id))} · ${e(p.nombre)} · ${fecha(p.fecha)} ${e(p.hora)}</p><p>${e(p.detalle)} ${p.precio?' · '+dinero(p.precio):''}</p><span class="estado">${e(t(cola[p.estado]))}</span></div>${accion('pedido',p.id,'Cambiar estado')}</article>`).join('')||vacio('No hay pedidos.');
}
function paginaOpiniones(){
  const porCodigo=new Map(tablero.reservas.filter(r=>r.puntaje!=null).map(r=>[r.codigo,r]));
  const lista=[...new Map([...tablero.opiniones,...porCodigo.values()].map(o=>[o.codigo,o])).values()];
  return filtros()+(lista.map(o=>`<article class="fila"><div><h3>${e(o.nombre)}</h3><p>${e(o.comentario||t('Sin comentario'))}</p><small>${fecha(o.checkout_en||o.fecha)} · ${e(o.codigo)}</small></div>
    <span class="estado">${o.puntaje!=null?`${e(o.puntaje)} / 10 · ${t(o.puntaje<9?'Privada':'Invitación a reseñar')}`:`${e(o.estrellas)} / 5 · ${t('Histórico')}`}</span></article>`).join('')||vacio('No hay opiniones.'));
}
function ajustes(){
  const c=tablero.config;
  return `<form id="ajustes" class="pila"><h2>${t('Recepción y reseñas')}</h2><div class="campos">${campo('whatsapp','WhatsApp con indicativo',c.whatsapp,'tel')}${campo('google','Reseñas en Google',c.google,'url')}
    ${campo('booking','Booking',c.booking,'url')}${campo('questhub','QuestHub',c.questhub,'url')}</div><h2>${t('Normas de la casa')}</h2>
    ${['es','en','fr'].map(l=>area('normas_'+l,t('Normas')+' · '+l.toUpperCase(),c['normas_'+l])).join('')}
    ${editorLista('servicios','Servicios y precios',c.servicios||[])}${editorLista('guia_villa','Guía de villa',c.guia_villa||[])}
    <button class="primario">${t('Guardar ajustes')}</button></form><section><h2>${t('Sincronización Booking iCal')}</h2><div id="ical">${t('Consultando…')}</div></section>`;
}
function editorLista(k,titulo,items){
  return `<section><h2>${e(t(titulo))}</h2><div data-lista="${k}">${items.map(obj=>editorItem(k,obj)).join('')}</div><button type="button" data-agregar="${k}">${t(k==='servicios'?'Agregar servicio':'Agregar entrada')}</button></section>`;
}
function editorItem(k,obj={}){
  const servicio=k==='servicios';
  return `<details class="editor"><summary>${e(obj[idioma]||obj.es||t('Nueva entrada'))}</summary><div class="campos">${campo('clave','Identificador',obj.clave,'text','required pattern="[a-z0-9_]+"')}
    ${servicio?opcionesObj('grupo','Grupo',{villa:'Villa',experiencia:'Experiencia'},obj.grupo)+campo('precio','Precio COP',obj.precio,'number','min="0" step="1"')+campo('opciones',t('optLista'),(obj.opciones||[]).join(' | ')):''}
    ${['es','en','fr'].map(l=>area(l,l.toUpperCase(),obj[l],'required')).join('')}</div><button type="button" data-quitar>${t('Quitar de la lista')}</button></details>`;
}
async function verIcal(){
  const nodo=$('#ical');if(!nodo)return;
  try{calendarios=await admin('ical');if(nodo.isConnected)nodo.innerHTML=calendarios.map(c=>`<div class="linea">${e(nombreVilla(c.habitacion_id))} · ${e(c.ultimo_sync?new Date(c.ultimo_sync).toLocaleString(local(),{timeZone:'America/Bogota'}):t('Sin sincronizar'))} · ${e(c.eventos)} ${t('eventos')}<p>${e(c.error||'')}</p></div>`).join('')||vacio('Aún no hay sincronizaciones registradas.');}
  catch(err){nodo.textContent=mensaje(err);}
}
function conectarAjustes(){
  const f=$('#ajustes');
  f.addEventListener('click',ev=>{
    const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.agregar){const div=$(`[data-lista="${b.dataset.agregar}"]`);div.insertAdjacentHTML('beforeend',editorItem(b.dataset.agregar));div.lastElementChild.open=true;}
    if(b.hasAttribute('data-quitar'))b.closest('details').remove();
  });
  f.addEventListener('invalid',ev=>{const d=ev.target.closest('details');if(d)d.open=true;},true);
  formulario('#ajustes',async()=>{
    const d=Object.fromEntries([...new FormData(f)].filter(([k])=>['whatsapp','google','booking','questhub','normas_es','normas_en','normas_fr'].includes(k)));
    for(const k of ['servicios','guia_villa']){
      d[k]=Array.from(f.querySelectorAll(`[data-lista="${k}"] details`),el=>{
        const obj=Object.fromEntries([...el.querySelectorAll('[name]')].map(a=>[a.name,a.value.trim()]));
        if(k==='servicios'){obj.precio=obj.precio===''?null:Number(obj.precio);obj.opciones=obj.opciones.split('|').map(s=>s.trim()).filter(Boolean);}
        return obj;
      });
      if(new Set(d[k].map(o=>o.clave)).size!==d[k].length)throw new Error(t('Cada identificador debe ser único.'));
    }
    await admin('guardar',{p_config:d,p_habitaciones:null});await recargar();await verIcal();aviso(t('Ajustes guardados.'));
  });
}
function cambiarEstado(titulo,nombre,lista,actual,ejecutar){
  dialogo(titulo,`<form id="estado" class="pila">${opcionesObj('estado',nombre,lista,actual)}<button class="primario">${t('Guardar estado')}</button></form>`);
  enviarDialogo('#estado',async d=>{await ejecutar(d.estado);$('dialog').close();await recargar();});
}
function vincular(raiz){
  raiz.querySelectorAll('[data-accion]').forEach(b=>b.onclick=()=>actuar(b,async()=>{
    const {accion:a,id}=b.dataset,v=villa(id),r=reserva(id);
    switch(a){
      case 'crear':editarReserva();break;
      case 'editar':editarReserva(r);break;
      case 'checkin':await verCheckin(r);break;
      case 'csv':csv(r?[r]:tablero.reservas);break;
      case 'estado':cambiarEstado(r.nombre,'Estado de reserva',estados,r.estado,estado=>admin('estado',{p_reserva:id,p_estado:estado}));break;
      case 'pedido':cambiarEstado('Estado del pedido','Estado',cola,pedidos.find(p=>p.id===id).estado,estado=>admin('pedido_estado',{p_id:id,p_estado:estado}));break;
      case 'villa':verVilla(v);break;
      case 'limpieza':await admin('villa',{p_villa:id,p_datos:{limpieza:{lista:'por_limpiar',por_limpiar:'limpiando',limpiando:'lista'}[v.limpieza]}});await recargar();break;
      case 'copiar':await navigator.clipboard.writeText(enlaceVilla(v).href);$('#error-dialogo').textContent=t('Enlace copiado.');break;
      case 'qr':descargar('MAPUWI-'+id+'-NFC.svg',qr(enlaceVilla(v).href),'image/svg+xml');break;
      case 'renovar':dialogo('Generar nuevo enlace',`<p>${t('El chip y el QR actuales de')} ${e(v.nombre_es)} ${t('dejarán de funcionar. Graba el nuevo enlace en el chip.')}</p>${accion('confirmar-nfc',id,'Generar y anular el anterior','primario')}`);break;
      case 'confirmar-nfc':await admin('villa',{p_villa:id,p_datos:{nuevo_nfc:true}});await recargar();verVilla(villa(id));break;
    }
  }));
}
function dibujar(){
  const raiz=$('#contenido');if(!raiz||!tablero)return;
  app.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false'));
  const paginas={'Hoy':paginaHoy,'Villas':paginaVillas,'Reservas':paginaReservas,'Check-ins':paginaCheckins,'Pedidos':paginaPedidos,'Opiniones':paginaOpiniones,'Ajustes':ajustes};
  raiz.innerHTML=`<h2 class="titulo-panel">${e(t(tab))}</h2>`+paginas[tab]();
  vincular(raiz);
  formulario('#filtros',async d=>{
    if(d.hasta<d.desde||d.hasta>sumar(d.desde,400))throw new Error(t('Selecciona un periodo de hasta 400 días.'));
    desde=d.desde;hasta=d.hasta;busqueda=d.buscar||'';await recargar();
  });
  if(tab==='Ajustes')conectarAjustes();
}
if(sesion&&!sesion.cambiar_pin)iniciar();else login();
