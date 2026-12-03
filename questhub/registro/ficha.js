import {campos,OFERTA,DIAS,T,DOCS,FOTOS} from './campos.js';
import {esc,nombreCategoria,btn,icon,fecha,urlSegura} from './ui.js';
import {miniaturas} from './medios.js';
const valor=v=>typeof v==='boolean'?(v?'Sí':'No'):Array.isArray(v)?v.join(', '):String(v??'');
const lista=pairs=>`<dl>${pairs.filter(([,v])=>valor(v)!=='').map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(valor(v))}</dd></div>`).join('')}</dl>`;
const bloque=(titulo,body)=>`<section class="detalle-grupo"><h3>${esc(titulo)}</h3>${body||'<p>Sin información.</p>'}</section>`;
function values(fs,obj={},datos){return lista(fs.filter(x=>!x.when||x.when(datos)).map(x=>[x.label,obj[x.id]]));}
export function fichaHTML(d,detalle=true){
  const cat=d.tipo.categoria,h=d.horarios,c=d.catalogo,a=d.acuerdo,u=d.ubicacion;
  const tramo=x=>x?.modo==='Horario'?`${x.abre} a ${x.cierra}${x.doble?' y '+x.abre2+' a '+x.cierra2:''}`:x?.modo;
  const orden=it=>{const n=c.secciones.indexOf(it.seccion);return n<0?c.secciones.length:n;};
  const items=[...c.items].sort((x,y)=>orden(x)-orden(y)).map(item=>`<article class="producto">${item.foto?miniaturas([item.foto],undefined,false):''}<b>${esc(item.nombre)}</b><p>${esc(item.descripcion)}</p><small>${esc(item.seccion)} · ${esc(Number(item.precio||0).toLocaleString('es-CO'))} COP · ${item.disponible?'Disponible':'Sin disponibilidad'}</small></article>`).join('');
  const coord=u.lat!=null&&u.lng!=null;
  const firma=a.firma?.startsWith('data:image/png;base64,')?`<img class="firma-img" alt="Firma del representante" src="${esc(a.firma)}">`:'';
  return bloque('Tipo de negocio',lista([['Principal',nombreCategoria(cat)],['Subtipo',d.tipo.subtipo],['Secundarias',d.tipo.secundarias]]))+
  bloque('El negocio',values(campos.negocio,d.negocio,d))+bloque('Dueño y contacto',values(campos.contacto,d.contacto,d))+
  bloque('Ubicación',values(campos.ubicacion,u,d)+lista([['Modalidad',u.cobertura?'Zona de cobertura':'Local físico'],['Coordenadas',coord?u.lat+', '+u.lng:''],['Precisión GPS',u.precision?u.precision+' m':'']])+(coord&&detalle?'<div id="mapa"></div>':''))+
  bloque('Horarios',lista([...h.dias.map((v,i)=>[DIAS[i],tramo(v)]),['Festivos',h.festivos==='Horario especial'?tramo({...h.especial,modo:'Horario'}):h.festivos]]))+
  bloque('Oferta y catálogo',values(OFERTA[cat]||[],d.oferta[cat],d)+lista([['Secciones',c.secciones]])+items+miniaturas(c.carta||[],undefined,false))+
  bloque('Pagos y condiciones',values(campos.pagos,d.pagos,d))+bloque('Fotos y redes',miniaturas(d.fotos.archivos,d.fotos.portada_id,false)+values(campos.redes,d.redes,d))+
  bloque('Documentos privados',(d.documentos||[]).map(r=>`<div class="orden">${icon('lock')}<span>${esc(DOCS[r.grupo]||r.grupo)}<small>${esc(r.nombre)}</small></span>${detalle&&r.path?btn('Ver','doc/'+r.id):''}</div>`).join(''))+
  bloque('Acuerdo y firma',`<p>${T.acuerdo}</p>`+lista([['Autoriza el tratamiento de datos',!!a.autoriza],['Acepta WhatsApp',!!a.whatsapp],['Firmante',a.firmante],['Fecha de firma',fecha(a.fecha_firma)]])+firma)+bloque('Notas internas del agente',values(campos.acuerdo.slice(1),a,d));
}
