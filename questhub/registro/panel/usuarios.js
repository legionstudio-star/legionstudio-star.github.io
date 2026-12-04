// Panel: usuarios (turistas) registrados en QuestHub App. Solo administradores.
import {sesion,llamada,cerrarSesion} from '../datos.js';
import {esc,marco,icon,pintarRed,aviso} from '../ui.js';
import {pestanas} from './pestanas.js';
const agente=sesion();
const IDIOMAS={es:'Español',en:'Inglés',fr:'Francés',pt:'Portugués',de:'Alemán',it:'Italiano',nl:'Neerlandés',zh:'Chino',ja:'Japonés',ko:'Coreano',ru:'Ruso',ar:'Árabe','?':'Sin dato'};
const METODOS={google:'Google',facebook:'Facebook',phone:'Celular',email:'Correo','?':'Sin dato'};
const POR_PAGINA=50;
const TIPOS={viajero:'Viajero',profesional:'Profesional',negocio:'Negocio o empresa',digital:'Soluciones digitales'};
let filtro={buscar:'',proveedor:'',pais:'',tipo:''}, pagina=0, filas=[], total=0, turno=0;
window.addEventListener('qh-salir',()=>location.replace('./'));
window.addEventListener('online',pintarRed);window.addEventListener('offline',pintarRed);

const pais=c=>{if(!c||c==='?')return 'Sin dato';if(c==='ZZ')return 'Otro';try{return new Intl.DisplayNames(['es'],{type:'region'}).of(c);}catch{return c;}};
const fecha=(d,hora)=>d?new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',day:'2-digit',month:'short',year:'numeric',...(hora?{hour:'2-digit',minute:'2-digit'}:{})}).format(new Date(d)):'—';
const wa=n=>n?'https://wa.me/'+String(n).replace(/\D/g,''):'';

function barras(pares){
  if(!pares.length)return '<p class="vacio">Todavía no hay datos.</p>';
  const max=Math.max(...pares.map(([,v])=>v),1);
  return `<div class="barras">${pares.map(([k,v])=>`<div class="barra-fila"><span>${esc(k)}</span><div class="barra-pista"><i style="width:${Math.max(2,v/max*100)}%"></i></div><b>${v}</b></div>`).join('')}</div>`;
}
// Registros por día (últimos 30): columnas delgadas con el valor al pasar el dedo o el mouse.
function columnas(dias){
  const max=Math.max(...dias.map(d=>d.n),1), suma=dias.reduce((a,d)=>a+d.n,0);
  if(!suma)return '<p class="vacio">Aún no hay registros en los últimos 30 días.</p>';
  return `<div class="columnas" role="img" aria-label="Registros por día, últimos 30 días: ${suma} en total">${dias.map(d=>{
    const etiqueta=new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d.dia));
    return `<div class="col" tabindex="0" data-tip="${esc(etiqueta)}: ${d.n}"><i style="height:${d.n?Math.max(4,d.n/max*100):0}%"></i></div>`;}).join('')}</div>
    <div class="columnas-eje"><span>${esc(new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(dias[0].dia)))}</span><span>Hoy</span></div>`;
}
function pintarResumen(r){
  const cifras=[['Usuarios registrados',r.total],['Nuevos hoy',r.hoy],['Últimos 7 días',r.semana],['Últimos 30 días',r.mes],['Activos esta semana',r.activos_semana],['Perfil completo',r.completos],['Aceptan novedades',r.novedades],['Han pedido reserva',r.con_solicitud]];
  document.querySelector('#cifras').innerHTML=cifras.map(([l,v])=>`<div><small>${l}</small><strong>${v||0}</strong></div>`).join('');
  document.querySelector('#por-dia').innerHTML=columnas(r.por_dia||[]);
  const orden=o=>Object.entries(o||{}).sort((a,b)=>b[1]-a[1]);
  document.querySelector('#por-metodo').innerHTML=barras(orden(r.por_proveedor).map(([k,v])=>[METODOS[k]||k,v]));
  document.querySelector('#por-tipo').innerHTML=barras(orden(r.por_tipo||{}).map(([k,v])=>[TIPOS[k]||k,v]));
  document.querySelector('#por-pais').innerHTML=barras(orden(r.por_pais).slice(0,12).map(([k,v])=>[pais(k),v]));
  document.querySelector('#por-idioma').innerHTML=barras(orden(r.por_idioma).map(([k,v])=>[IDIOMAS[k]||k,v]));
  document.querySelector('#por-quester').innerHTML=barras(orden(r.por_quester));
  const sel=document.querySelector('#f-pais'), actual=sel.value;
  sel.innerHTML='<option value="">Todos los países</option>'+orden(r.por_pais).filter(([k])=>k&&k!=='?').map(([k,v])=>`<option value="${esc(k)}">${esc(pais(k))} (${v})</option>`).join('');
  sel.value=actual;
}
function pintarTabla(){
  const cuerpo=document.querySelector('#lista');
  document.querySelector('#conteo').textContent=total?`${total} usuario${total===1?'':'s'}${filtro.buscar||filtro.proveedor||filtro.pais||filtro.tipo?' con este filtro':''}`:'';
  if(!filas.length){cuerpo.innerHTML='<p class="vacio">No hay usuarios con este filtro. Cuando un turista cree su cuenta en la app aparece aquí al instante.</p>';document.querySelector('#paginas').innerHTML='';return;}
  cuerpo.innerHTML=`<div class="tabla-scroll"><table class="tabla-usuarios"><thead><tr><th>Usuario</th><th>Tipo</th><th>Contacto</th><th>País · idioma</th><th>Registro</th><th>Último acceso</th><th>Solic.</th><th>Guard.</th></tr></thead><tbody>
    ${filas.map((u,i)=>`<tr data-i="${i}" tabindex="0" class="${u.estado==='bloqueado'?'bloqueado':''}">
      <td><div class="u-nombre">${u.foto?`<img src="${esc(u.foto)}" alt="" referrerpolicy="no-referrer">`:`<span class="u-ini">${esc((u.nombre||u.email||'?').trim()[0]?.toUpperCase()||'?')}</span>`}<span><b>${esc(u.nombre||'Sin nombre')}</b><small>${esc(u.numero)} · ${esc(METODOS[u.proveedor]||u.proveedor||'')}${u.completo?'':' · <em>perfil incompleto</em>'}${u.estado==='bloqueado'?' · <em>bloqueado</em>':''}</small></span></div></td>
      <td>${(u.tipos||[]).map(k=>esc(TIPOS[k]||k)).join('<br>')||'<small>—</small>'}${u.profesion||u.empresa?`<br><small>${esc([u.profesion,u.empresa].filter(Boolean).join(' · '))}</small>`:''}</td>
      <td>${u.whatsapp?`<a href="${esc(wa(u.whatsapp))}" target="_blank" rel="noopener">${esc(u.whatsapp)}</a><br>`:''}<small>${esc(u.email||u.telefono||'')}</small></td>
      <td>${esc(pais(u.pais))}<br><small>${esc(IDIOMAS[u.idioma]||u.idioma||'')}</small></td>
      <td>${fecha(u.creado,true)}</td><td>${fecha(u.ultimo_acceso,true)}<br><small>${u.accesos} acceso${u.accesos===1?'':'s'}</small></td>
      <td>${u.n_solicitudes}</td><td>${u.n_guardados}</td></tr>`).join('')}</tbody></table></div>`;
  cuerpo.querySelectorAll('tr[data-i]').forEach(tr=>{
    const abrir=()=>detalle(filas[Number(tr.dataset.i)]);
    tr.onclick=e=>{if(!e.target.closest('a'))abrir();};tr.onkeydown=e=>{if(e.key==='Enter')abrir();};
  });
  const paginas=Math.ceil(total/POR_PAGINA);
  document.querySelector('#paginas').innerHTML=paginas>1?`<button ${pagina?'':'disabled'} data-p="-1">Anterior</button><span>Página ${pagina+1} de ${paginas}</span><button ${pagina+1<paginas?'':'disabled'} data-p="1">Siguiente</button>`:'';
  document.querySelectorAll('#paginas [data-p]').forEach(b=>b.onclick=()=>{pagina+=Number(b.dataset.p);cargarLista();});
}
function detalle(u){
  const d=document.createElement('dialog');d.className='detalle-usuario';
  const fila=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  d.innerHTML=`<div class="dialog-head"><h2>${esc(u.nombre||'Sin nombre')}</h2><button class="navbtn" data-cerrar aria-label="Cerrar">${icon('back')}</button></div>
    <dl>${fila('Número',esc(u.numero))}${fila('Entró con',esc(METODOS[u.proveedor]||u.proveedor))}${fila('Correo',esc(u.email))}${fila('Celular verificado',esc(u.telefono))}
    ${fila('WhatsApp',u.whatsapp?`<a href="${esc(wa(u.whatsapp))}" target="_blank" rel="noopener">${esc(u.whatsapp)}</a>`:'')}${fila('País',esc(pais(u.pais)))}${fila('Idioma',esc(IDIOMAS[u.idioma]||u.idioma))}${fila('Moneda',esc(u.moneda))}
    ${fila('Tipo de usuario',esc((u.tipos||[]).map(k=>TIPOS[k]||k).join(', ')))}${fila('Profesión',esc(u.profesion))}${fila('Negocio o empresa',esc(u.empresa))}${fila('Qué ofrece',esc(u.ofrece))}${fila('Destino',esc(u.destino))}${fila('Viaje',esc([u.viaje_desde,u.viaje_hasta].filter(Boolean).map(x=>fecha(x+'T12:00:00')).join(' – ')))}${fila('Intereses',esc((u.intereses||[]).join(', ')))}
    ${fila('Acepta novedades',u.novedades?'Sí':'No')}${fila('Aceptó términos',u.terminos?fecha(u.terminos,true):'No')}${fila('Llegó por quester',esc(u.quester))}${fila('Origen',esc(u.origen))}
    ${fila('Registro',fecha(u.creado,true))}${fila('Último acceso',fecha(u.ultimo_acceso,true)+' · '+u.accesos+' accesos')}${fila('Solicitudes',String(u.n_solicitudes))}${fila('Guardados',String(u.n_guardados))}${fila('Dispositivo',`<small>${esc(u.dispositivo)}</small>`)}</dl>
    <form class="nota-usuario"><label>Nota interna (solo la ve el equipo)<textarea name="nota" rows="3" maxlength="1000">${esc(u.nota||'')}</textarea></label>
    <div class="acciones"><button class="primary" type="submit">Guardar nota</button><button type="button" data-estado>${u.estado==='bloqueado'?'Desbloquear usuario':'Bloquear usuario'}</button></div></form>`;
  document.body.append(d);d.showModal();d.onclose=()=>d.remove();
  d.querySelector('[data-cerrar]').onclick=()=>d.close();
  const guardar=async(cambios)=>{
    try{await llamada('qh_turista_admin',{p_id:u.id,p_estado:cambios.estado??null,p_nota:cambios.nota??null});Object.assign(u,cambios);aviso('Guardado.');d.close();pintarTabla();}
    catch{aviso('No se pudo guardar. Revisa la conexión.');}
  };
  d.querySelector('form').onsubmit=e=>{e.preventDefault();guardar({nota:e.target.elements.nota.value});};
  d.querySelector('[data-estado]').onclick=()=>guardar({estado:u.estado==='bloqueado'?'activo':'bloqueado'});
}
async function cargarResumen(){
  try{pintarResumen(await llamada('qh_turistas_resumen'));}
  catch{document.querySelector('#aviso-panel').textContent='No se pudo cargar el resumen. Revisa la conexión y pulsa Actualizar.';}
}
async function cargarLista(){
  const t=++turno;document.querySelector('#lista').setAttribute('aria-busy','true');
  try{
    const r=await llamada('qh_turistas_listar',{p_buscar:filtro.buscar||null,p_proveedor:filtro.proveedor||null,p_pais:filtro.pais||null,p_tipo:filtro.tipo||null,p_limite:POR_PAGINA,p_desde:pagina*POR_PAGINA});
    if(t!==turno)return;filas=r.filas||[];total=r.total||0;pintarTabla();
  }catch{if(t===turno)document.querySelector('#lista').innerHTML='<p class="vacio">No se pudo cargar la lista.</p>';}
  finally{document.querySelector('#lista').removeAttribute('aria-busy');}
}
// Exporta todos los usuarios del filtro actual a CSV (Excel lo abre directo).
async function exportar(b){
  b.disabled=true;b.textContent='Preparando…';
  try{
    let todos=[],desde=0;
    for(;;){const r=await llamada('qh_turistas_listar',{p_buscar:filtro.buscar||null,p_proveedor:filtro.proveedor||null,p_pais:filtro.pais||null,p_tipo:filtro.tipo||null,p_limite:500,p_desde:desde});todos=todos.concat(r.filas||[]);desde+=500;if(desde>=r.total)break;}
    const cols=[['numero','Número'],['nombre','Nombre'],['tipos','Tipo'],['profesion','Profesión'],['empresa','Negocio o empresa'],['ofrece','Qué ofrece'],['email','Correo'],['whatsapp','WhatsApp'],['telefono','Celular verificado'],['pais','País'],['idioma','Idioma'],['proveedor','Entró con'],['destino','Destino'],['viaje_desde','Llega'],['viaje_hasta','Sale'],['intereses','Intereses'],['novedades','Acepta novedades'],['quester','Quester'],['origen','Origen'],['creado','Registro'],['ultimo_acceso','Último acceso'],['accesos','Accesos'],['n_solicitudes','Solicitudes'],['n_guardados','Guardados'],['estado','Estado'],['nota','Nota']];
    const celda=v=>{const s=Array.isArray(v)?v.join(' | '):v==null?'':String(v);return /[";\n,]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
    const csv='﻿'+[cols.map(c=>c[1]).join(';'),...todos.map(u=>cols.map(([k])=>celda(k==='pais'?pais(u.pais):k==='proveedor'?METODOS[u[k]]||u[k]:k==='novedades'?(u[k]?'Sí':'No'):k==='tipos'?(u.tipos||[]).map(x=>TIPOS[x]||x).join(', '):u[k])).join(';'))].join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.download='usuarios-questhub-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }catch{aviso('No se pudo exportar.');}
  finally{b.disabled=false;b.textContent='Exportar a Excel (CSV)';}
}
function iniciar(){
  if(!agente||agente.debe_cambiar){location.replace('./');return;}
  if(agente.rol!=='admin'){
    marco(`<section class="bandeja"><a href="../" class="back">${icon('back')} Mi jornada</a><h1>Usuarios</h1><div id="pestanas"></div><p class="vacio">Esta sección la ven solo los administradores, porque tiene datos de contacto de los turistas.</p></section>`,agente,true);
    document.querySelector('#pestanas').append(pestanas('Usuarios'));return;
  }
  marco(`<section class="bandeja"><a href="../" class="back">${icon('back')} Mi jornada</a><h1>Usuarios de la app</h1><div id="pestanas"></div>
  <p>Turistas que crearon su cuenta en <a href="https://legionestudio.com/questhub/#/cuenta" target="_blank" rel="noopener">QuestHub App</a> con Google, Facebook, celular o correo.</p>
  <div class="controles"><button id="actualizar">Actualizar</button><button id="exportar">Exportar a Excel (CSV)</button></div>
  <p id="aviso-panel" role="status" aria-live="polite"></p>
  <div class="stats cifras" id="cifras"></div>
  <h2 class="sub">Registros por día (últimos 30 días)</h2><div id="por-dia"></div>
  <div class="dos-columnas"><div><h2 class="sub">Cómo entraron</h2><div id="por-metodo"></div></div><div><h2 class="sub">Idioma</h2><div id="por-idioma"></div></div></div>
  <h2 class="sub">Tipo de usuario</h2><div id="por-tipo"></div>
  <div class="dos-columnas"><div><h2 class="sub">País de origen</h2><div id="por-pais"></div></div><div><h2 class="sub">Llegaron por quester</h2><div id="por-quester"></div></div></div>
  <h2 class="sub">Lista de usuarios</h2>
  <form class="filtros-usuarios" id="filtros"><input type="search" name="buscar" placeholder="Buscar por nombre, correo, WhatsApp o número QT-" aria-label="Buscar usuario">
    <select name="proveedor" aria-label="Cómo entró"><option value="">Todos los métodos</option>${Object.entries(METODOS).filter(([k])=>k!=='?').map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
    <select name="pais" id="f-pais" aria-label="País"><option value="">Todos los países</option></select><select name="tipo" aria-label="Tipo de usuario"><option value="">Todos los tipos</option>${Object.entries(TIPOS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button class="primary" type="submit">Buscar</button></form>
  <p id="conteo" class="conteo"></p><div id="lista"></div><div class="paginas" id="paginas"></div></section>`,agente,true);
  document.querySelector('#pestanas').append(pestanas('Usuarios'));
  document.querySelector('[data-act="salir"]').onclick=async()=>{try{await llamada('qh_salir');}finally{cerrarSesion();}};
  document.querySelector('#actualizar').onclick=()=>{cargarResumen();cargarLista();};
  document.querySelector('#exportar').onclick=e=>exportar(e.currentTarget);
  const f=document.querySelector('#filtros');
  f.onsubmit=e=>{e.preventDefault();filtro={buscar:f.elements.buscar.value.trim(),proveedor:f.elements.proveedor.value,pais:f.elements.pais.value,tipo:f.elements.tipo.value};pagina=0;cargarLista();};
  f.elements.proveedor.onchange=f.elements.pais.onchange=()=>f.requestSubmit();
  cargarResumen();cargarLista();
  // Se actualiza sola cada 2 minutos mientras la pestaña está a la vista.
  setInterval(()=>{if(document.visibilityState==='visible'&&!document.querySelector('dialog[open]')){cargarResumen();cargarLista();}},120000);
}
iniciar();
