import {app,base,esc,btn,icon,marco,nombreCategoria,estado,fecha,aviso,urlSegura,confirmar} from './ui.js';
import {sesion,llamada,misFichas,ficha,cacheGuardar,cacheLeer,refrescarFicha,referencias} from './datos.js';
import {ESTADOS,CATEGORIAS} from './campos.js';
import {fichaHTML} from './ficha.js';
import {mostrarMiniaturas,verDoc,dibujarMapa,limpiarMapa,limpiarMedios} from './medios.js';
let filas=[],resumen={},actual,offline=false;
const filtros={q:'',categoria:'',ciudad:'',agente:'',estado:'',desde:'',hasta:''};
const fechaLocal=v=>{if(!v)return '';const d=new Date(v);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
export const normal=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function filaLocal(f){const d=f.datos;return {...f,id:f.cliente_id,nombre:d.negocio.nombre_comercial||'Negocio sin nombre',categoria:d.tipo.categoria,ciudad:d.ubicacion.ciudad,agente_usuario:f.agente,agente:f.agente,estado:f.cola?.estado||f.estado,portada:d.fotos.portada};}
export async function cargarPanel(){
  const user=sesion().usuario;offline=!navigator.onLine;
  let lista=await cacheLeer('listado')||[];
  resumen=await cacheLeer('resumen')||{};
  if(navigator.onLine){try{const [l,r]=await Promise.all([llamada('qh_negocios_listar',{p_completo:true}),llamada('qh_resumen')]);if(sesion()?.usuario!==user)return;lista=l||[];resumen=r||{};await Promise.all([cacheGuardar('listado',lista,user),cacheGuardar('resumen',resumen,user)]);}catch(e){if(!sesion())throw e;offline=true;}}
  const m=new Map(lista.map(v=>[v.cliente_id,v]));for(const f of await misFichas()){const r=m.get(f.cliente_id);if(f.local||f.cola||!r||r.version<f.version)m.set(f.cliente_id,{...r,...filaLocal(f)});}
  filas=[...m.values()].sort((a,b)=>String(b.actualizado).localeCompare(String(a.actualizado)));return filas;
}
function filtrar(){return filas.filter(r=>{
  const day=fechaLocal(r.creado);return (!filtros.q||normal([r.nombre,r.codigo,r.ciudad,r.agente].join(' ')).includes(normal(filtros.q)))&&(!filtros.categoria||r.categoria===filtros.categoria)&&(!filtros.ciudad||r.ciudad===filtros.ciudad)&&(!filtros.agente||r.agente_usuario===filtros.agente)&&(!filtros.estado||r.estado===filtros.estado)&&(!filtros.desde||day>=filtros.desde)&&(!filtros.hasta||day<=filtros.hasta);
});}
function select(k,label,pares){return `<label>${label}<select data-filtro="${k}"><option value="">Todos</option>${pares.map(([v,l])=>`<option value="${esc(v)}" ${v===filtros[k]?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`;}
function tabla(){
  const out=document.querySelector('#resultados');if(!out)return;const list=filtrar();
  out.innerHTML=`<p>${list.length} ${list.length===1?'negocio':'negocios'}</p>`+(!list.length?'<div class="vacio">No hay negocios con estos filtros.</div>':`<div class="filas"><div class="columnas"><b>Negocio</b><b>Ciudad</b><b>Agente</b><b>Estado</b></div>${list.map(r=>`<a class="fila" href="#ficha/${encodeURIComponent(r.cliente_id)}"><div class="identity"><div class="thumb">${urlSegura(r.portada)?`<img alt="" src="${esc(urlSegura(r.portada))}">`:icon(r.categoria)}</div><div><b>${esc(r.nombre)}</b><small>${esc(r.codigo||'Código pendiente')} · ${esc(nombreCategoria(r.categoria))}</small></div></div><span>${esc(r.ciudad)}</span><span>${esc(r.agente)}</span><div>${estado(r.estado)}${r.local?'<small>Guardado local</small>':''}</div></a>`).join('')}</div>`);
}
export async function panelLista(){
  actual=null;await cargarPanel();if(!sesion()||location.hash.startsWith('#ficha/'))return;
  const unique=k=>[...new Set(filas.map(x=>x[k]).filter(Boolean))].sort().map(v=>[v,v]);
  const desglose=(label,k,trad)=>{const m={};for(const r of filas){const key=r[k]||'Sin asignar';m[key]=(m[key]||0)+1;}return `<details><summary>${label}</summary><dl>${Object.entries(m).map(([n,v])=>`<div><dt>${esc(trad(n))}</dt><dd>${v}</dd></div>`).join('')||'<dt>Sin registros</dt>'}</dl></details>`;};
  marco(`<div class="panel"><a class="back" href="${base}">${icon('back')} Mi jornada</a><div class="titulo"><div><div class="paso">Quest Hub Worldwide</div><h1>Panel de negocios</h1></div>${btn('Exportar CSV','csv')}</div>${offline?'<p class="note">Mostrando la copia de este dispositivo.</p>':''}<div class="stats"><div><small>Total</small><strong>${esc(resumen.total??filas.length)}</strong></div><div><small>Este mes</small><strong>${esc(resumen.este_mes??0)}</strong></div>${desglose('Por agente','agente',x=>x)}${desglose('Por categoría','categoria',nombreCategoria)}</div><div class="filtros"><label class="busca">Buscar negocio<input data-filtro="q" type="search" placeholder="Nombre, código o ciudad" value="${esc(filtros.q)}"></label>${select('categoria','Categoría',Object.entries(CATEGORIAS))}${select('ciudad','Ciudad',unique('ciudad'))}${select('agente','Agente',unique('agente_usuario'))}${select('estado','Estado',ESTADOS.map(v=>[v,v]))}${['desde','hasta'].map(k=>`<label>${k==='desde'?'Desde':'Hasta'}<input type="date" data-filtro="${k}" value="${esc(filtros[k])}"></label>`).join('')}${btn('Limpiar filtros','filtros')}</div><section id="resultados"></section></div>`,sesion(),true);
  tabla();
}
export async function panelFicha(id){
  const user=sesion().usuario,local=await ficha(id);let r;
  if(navigator.onLine)try{r=await llamada('qh_negocio_leer',{p_id:id});if(r?.datos)await cacheGuardar('ficha/'+id,r,user);}catch(e){if(!sesion())throw e;}
  const remota=r||await cacheLeer('ficha/'+id)||(await cacheLeer('listado')||[]).find(v=>v.cliente_id===id);
  if(local&&(local.local||local.cola||!remota||local.version>remota.version))r={...remota,...filaLocal(local)};else r=remota;
  if(!r?.datos)throw new Error('Conéctate para consultar la ficha completa.');
  if(sesion()?.usuario!==user||location.hash!=='#ficha/'+id)return;
  if(!r.local)await refrescarFicha(r);
  actual=r;const s=sesion(),d=r.datos;
  marco(`<article class="detalle"><a class="back" href="#listado">${icon('back')} Volver al panel</a><div class="paso">${esc(r.codigo||'Código pendiente')}</div><div class="titulo"><h1>${esc(r.nombre||d.negocio.nombre_comercial)}</h1>${estado(r.estado)}</div><p>${esc(nombreCategoria(r.categoria||d.tipo.categoria))} · ${esc(r.ciudad||d.ubicacion.ciudad)}</p><div class="actions"><a class="button primary" href="${base}#editar/${encodeURIComponent(id)}">Editar ficha</a></div>${fichaHTML(d)}<section class="detalle-grupo"><h3>Estado del negocio</h3>${r.local||!navigator.onLine?'<p>Sincroniza la ficha para cambiar su estado.</p>':`<label>Nuevo estado<select id="nuevo-estado">${ESTADOS.filter(v=>s.rol==='admin'||!['verificado','publicado'].includes(v)).map(v=>`<option ${v===r.estado?'selected':''}>${v}</option>`).join('')}</select></label><label>Nota del cambio (opcional)<input id="nota-estado"></label>${btn('Cambiar estado','estado')}`}</section><section class="detalle-grupo"><h3>Historial</h3>${(r.historial||[]).map(h=>`<p><strong>${esc(h.accion)}</strong> · ${esc(h.agente)}<br>${esc(typeof h.detalle==='object'?JSON.stringify(h.detalle):h.detalle)} <small>${esc(fecha(h.fecha))}</small></p>`).join('')||'<p>Sin movimientos disponibles.</p>'}</section></article>`,s,true);
  limpiarMapa();dibujarMapa(d.ubicacion);limpiarMedios();mostrarMiniaturas(referencias(d));window.scrollTo(0,0);
}
app.addEventListener('input',e=>{if(e.target.dataset.filtro){filtros[e.target.dataset.filtro]=e.target.value;tabla();}});
export async function accionPanel(name,arg){
  if(name==='doc'){const ref=actual.datos.documentos.find(r=>r.id===arg);if(ref)await verDoc(ref.path);}
  if(name==='estado'){
    const nuevo=document.querySelector('#nuevo-estado').value;
    if(nuevo===actual.estado)return aviso('Selecciona otro estado.');
    if(!await confirmar('¿Cambiar el estado a '+nuevo+'?'))return;
    await llamada('qh_negocio_estado',{p_id:actual.cliente_id,p_estado:nuevo,p_nota:document.querySelector('#nota-estado').value});
    await panelFicha(actual.cliente_id);aviso('Estado actualizado.');
  }
  if(name==='filtros'){Object.keys(filtros).forEach(k=>filtros[k]='');document.querySelectorAll('[data-filtro]').forEach(i=>i.value='');tabla();}
  if(name==='csv'){
    const celda=v=>{let s=String(v??'');if(/^[\s]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
    const lines=[['Código','Nombre','Categoría','Ciudad','Agente','Estado','Creado','Actualizado','Contacto','WhatsApp','Correo'],...filtrar().map(r=>[r.codigo,r.nombre,nombreCategoria(r.categoria),r.ciudad,r.agente,r.estado,r.creado,r.actualizado,r.datos?.contacto?.nombre,r.datos?.contacto?.whatsapp,r.datos?.contacto?.correo])];
    const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(row=>row.map(celda).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='quest-hub-negocios.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
}
