import {T,campos,OFERTA,CATEGORIAS,COBERTURA,DIAS,FOTOS,DOCS} from './campos.js';
import {app,esc,btn,icon,marco,base,aviso,dialogo,control,fecha,camposHTML,nombreCategoria} from './ui.js';
import {rpc,sesion,guardarLocal,guardarAdjunto,normalizarPortada,referencias,sincronizar,ficha,refrescarFicha,crearFicha,llamada,esPropio} from './datos.js';
import {guiaHTML,abrirChat} from './guia.js';
// Textos del modo dueño (el negocio se registra solo).
const AYUDAS_DUENO=['Elige la actividad principal de tu negocio.','Así aparecerá tu negocio en QuestHub.','Tus datos de contacto. Son privados.','Indica dónde te encuentran los clientes.','Define cuándo atiendes al público.','Cuenta lo que podrá encontrar el visitante.','Indica cómo te pueden pagar.','Elige las imágenes que presentarán tu negocio.','Agrega los soportes que quieras compartir. Son opcionales.','Lee el acuerdo y firma.','Revisa tus datos antes de terminar.'];
import {limpiarMedios,mostrarMiniaturas,selectorArchivos,miniaturas,dibujarMapa,limpiarMapa,gps,activarFirma} from './medios.js';
import {fichaHTML} from './ficha.js';
let f,escritura=Promise.resolve(),fallo=false,liberar,ocupado=false;
const set=(obj,path,value)=>{const keys=path.split('.');for(const key of keys.slice(0,-1))obj=obj[key]??=( {} );obj[keys.at(-1)]=value;};
const select=(id,label,values,required=false)=>({id,label,values,type:'select',required});
const field=(id,label,type='text',required=false)=>({id,label,type,required});
function persistir(cola=false,estado){
  if(!f)return;
  const est=document.querySelector('#guardado');if(est)est.textContent='Guardando…';
  escritura=guardarLocal(f,cola,estado).then(()=>{
    fallo=false;if(est)est.textContent='Guardado en este celular';
  }).catch(e=>{fallo=true;if(est)est.textContent='Error al guardar';aviso('No se pudo guardar. Libera espacio y vuelve a intentarlo.');throw e;});
  escritura.catch(()=>{});return escritura;
}
export async function salirEditor(){if(ocupado)throw new Error('Espera mientras se guardan los archivos.');if(fallo&&f)await persistir();await escritura;limpiarMapa();limpiarMedios();liberar?.();liberar=null;f=null;}
export async function abrirEditor(id){
  if(f?.cliente_id===id)return;
  if(f)await salirEditor();
  let local=id?await ficha(id):null;
  if(id&&!local){let r;if(navigator.onLine)try{r=await llamada('qh_negocio_leer',{p_id:id});}catch(e){if(!sesion())throw e;}if(!r){const {cacheLeer}=await import('./datos.js');r=(await cacheLeer('listado'))?.find(v=>v.cliente_id===id);}if(!r?.datos)throw new Error('Conéctate para descargar esta ficha.');local=await refrescarFicha(r);}
  local=local||await crearFicha();
  if(navigator.locks){
    const disponible=await new Promise(resolve=>navigator.locks.request('qh-editar-'+local.cliente_id,{ifAvailable:true},lock=>{
      if(!lock){resolve(false);return;}return new Promise(fin=>{liberar=fin;resolve(true);});
    }));
    if(!disponible)throw new Error('Esta ficha está abierta en otra pestaña.');
  }
  f=await ficha(local.cliente_id);fallo=false;escritura=Promise.resolve();history.replaceState(null,'','#editar/'+f.cliente_id);pintar();
}
function pasoTipo(d){
  return `<div class="categorias" role="group" aria-label="Categoría principal">${Object.entries(CATEGORIAS).map(([k,v])=>`<button type="button" data-act="categoria/${k}" aria-pressed="${d.tipo.categoria===k}" class="categoria">${icon(k)}<span>${esc(v)}</span></button>`).join('')}</div>${d.tipo.categoria?control(field('subtipo',d.tipo.categoria==='otro'?'¿Cuál es el tipo de negocio?':'Subtipo', 'text',d.tipo.categoria==='otro'),d.tipo.subtipo,'tipo')+`<details><summary>Categorías secundarias (opcional)</summary>${control({id:'secundarias',label:'Actividades adicionales',type:'multi',values:Object.entries(CATEGORIAS).filter(([k])=>k!==d.tipo.categoria).map(([,v])=>v)},d.tipo.secundarias,'tipo')}</details>`:''}`;
}
const hora=(id,label,obj,g)=>control(field(id,label,'time',true),obj[id],g);
function franjas(obj,g){
  return `<div class="dos">${hora('abre','Abre',obj,g)}${hora('cierra','Cierra',obj,g)}</div>${control(field('doble','Agregar segunda franja','check'),obj.doble,g)}${obj.doble?`<div class="dos">${hora('abre2','Vuelve a abrir',obj,g)}${hora('cierra2','Cierre final',obj,g)}</div>`:''}`;
}
function horarios(d){
  const h=d.horarios;return h.dias.map((dia,i)=>`<section class="grupo"><h3>${DIAS[i]}</h3>${control(select('modo','Atención',['Horario','Abierto 24 h','Cerrado'],true),dia.modo,'horarios.dias.'+i)}${dia.modo==='Horario'?franjas(dia,'horarios.dias.'+i):''}${i===0?btn('Copiar a todos los días','copiar'):''}</section>`).join('')+control(select('festivos','Festivos',['Igual','Cerrado','Horario especial'],true),h.festivos,'horarios')+(h.festivos==='Horario especial'?franjas(h.especial||{},'horarios.especial'):'');
}
function catalogo(d){
  const c=d.catalogo;
  return `<section class="grupo"><h3>Catálogo o menú</h3><p>Agrega los productos o fotografía la carta para que QuestHub la transcriba.</p>${c.secciones.map((s,i)=>`<div class="orden"><b>${esc(s)}</b>${i?btn('Subir','subir/'+i):''}${i<c.secciones.length-1?btn('Bajar','bajar/'+i):''}</div>`).join('')}${control(field('nueva','Nueva sección'),c.nueva,'catalogo')}${btn('Agregar sección','seccion')}${c.items.map((it,i)=>{const g='catalogo.items.'+i;return `<section class="item"><h4>Producto o servicio ${i+1}</h4>${[field('nombre','Nombre del ítem','text',true),field('descripcion','Descripción','textarea'),{...field('precio','Precio (COP)','number',true),min:0},select('seccion','Sección',c.secciones),field('disponible','Disponible','check')].map(a=>control(a,it[a.id],g)).join('')}${selectorArchivos('item/'+i,'Foto del ítem',false,false)}${it.foto?miniaturas([it.foto]):''}${btn('Quitar ítem','quitar-item/'+i)}</section>`;}).join('')}${btn('Agregar ítem','item','accent','plus')}${selectorArchivos('carta','Fotografiar la carta')}${miniaturas(c.carta||[])}</section>`;
}
function documentos(d){
  return `<p class="note">${icon('lock')}${T.privado}</p>`+Object.entries(DOCS).map(([k,label])=>selectorArchivos('doc/'+k,label,true)+d.documentos.filter(r=>r.grupo===k).map(r=>`<div class="orden">${icon('lock')} ${esc(r.nombre)} ${btn('Quitar','quitar/'+r.id)}</div>`).join('')).join('');
}
function acuerdo(d){const a=d.acuerdo;return `<div class="acuerdo">${T.acuerdo}</div><label class="check"><input type="checkbox" data-path="acuerdo.autoriza" ${a.autoriza?'checked':''} required>${T.autorizo}</label>${btn('Ver texto completo','privacidad','link')}${control(field('whatsapp',T.whatsapp,'check'),a.whatsapp,'acuerdo')}${control(campos.acuerdo[0],a.firmante,'acuerdo')}<h3>${esPropio()?'Tu firma':'Firma del dueño'}</h3><canvas id="firma" aria-label="${esPropio()?'Tu firma':'Firma del dueño'}" width="720" height="260"></canvas><div class="orden"><small id="fecha-firma">${a.fecha_firma?fecha(a.fecha_firma):'Firma con el dedo en el recuadro.'}</small>${btn('Limpiar firma','limpiar')}</div>${esPropio()?'':`<h3>Notas internas del agente</h3><p>Solo las ve el equipo de Quest Hub.</p>${camposHTML(campos.acuerdo.slice(1),'acuerdo',d)}`}`;}
function contenido(i,d){
  const cat=d.tipo.categoria;
  switch(i){
    case 0:return pasoTipo(d);
    case 1:return camposHTML(campos.negocio,'negocio',d);
    case 2:return camposHTML(campos.contacto,'contacto',d);
    case 3:return control(field('cobertura','Atiende por zona de cobertura','check'),d.ubicacion.cobertura,'ubicacion')+camposHTML(campos.ubicacion,'ubicacion',d)+(!d.ubicacion.cobertura?`${btn('Usar mi ubicación actual','gps','accent','pin')}<p id="coordenadas">${coordenadas(d.ubicacion)}</p><div id="mapa"></div>`:'');
    case 4:return horarios(d);
    case 5:return (['salud','estetica'].includes(cat)?'<p class="note">La cirugía solo se registra con una clínica habilitada.</p>':'')+camposHTML(OFERTA[cat]||[],'oferta.'+cat,d,d.oferta[cat]||{})+catalogo(d);
    case 6:return camposHTML(campos.pagos,'pagos',d);
    case 7:return Object.entries(FOTOS).map(([k,v])=>selectorArchivos('foto/'+k,v,false,!['logo','fachada'].includes(k))+miniaturas(d.fotos.archivos.filter(a=>a.grupo===k),d.fotos.portada_id)).join('')+'<h3>Redes y web</h3>'+camposHTML(campos.redes,'redes',d);
    case 8:return documentos(d);
    case 9:return acuerdo(d);
    case 10:return fichaHTML(d,false);
  }
}
const coordenadas=u=>u.lat==null?'Toca el mapa para marcar la ubicación o usa el GPS.':`${Number(u.lat).toFixed(5)}, ${Number(u.lng).toFixed(5)}${u.precision?' · Precisión '+u.precision+' m':''}`;
function pintar(arriba=true){
  limpiarMapa();limpiarMedios();const i=f.paso,d=f.datos;
  marco(`<article class="wizard"><div class="orden"><a class="back" href="#inicio">${icon('back')} ${esPropio()?'Mis negocios':'Mi jornada'}</a><span id="guardado">Guardado en este celular</span></div><nav class="pasos" aria-label="Ir a un paso">${T.pasos.map((n,k)=>`<button type="button" data-act="ir/${k}" class="${k<i?'hecho':k===i?'actual':''}" aria-label="Paso ${k+1}: ${esc(n)}" ${k===i?'aria-current="step"':''}></button>`).join('')}</nav><div class="paso">Paso ${i+1} de 11 · toca la barra para saltar</div><h1>${T.pasos[i]}</h1><p class="intro">${esPropio()?AYUDAS_DUENO[i]:T.ayudas[i]}</p>${esPropio()?guiaHTML(i):''}<form novalidate id="paso-form">${contenido(i,d)}<p id="error-paso" role="alert"></p><div class="pasopie">${i?btn('Atrás','atras','','back'):''}${btn(i===10?T.nuevo:T.continuar,'siguiente','primary','arrow')}</div>${btn(T.guardar,'borrador','link','save')}</form></article>`,sesion());
  if(i===3)dibujarMapa(d.ubicacion,p=>{Object.assign(d.ubicacion,{lat:p.lat,lng:p.lng,precision:null});document.querySelector('#coordenadas').textContent=coordenadas(d.ubicacion);persistir();});
  if(i===9)activarFirma(document.querySelector('#firma'),d.acuerdo,()=>{document.querySelector('#fecha-firma').textContent=fecha(d.acuerdo.fecha_firma);persistir();});
  mostrarMiniaturas(referencias(d));if(arriba)window.scrollTo(0,0);
}
function validar(i,form,d){
  if(i===0&&!d.tipo.categoria)return 'Elige la categoría principal.';
  for(const el of form.querySelectorAll('input,select,textarea')){
    if(el.required && el.type!=='checkbox' && !el.value.trim() || !el.validity.valid || (el.type==='tel'&&el.value&&!(el.dataset.path==='contacto.whatsapp'?/^\+\d{8,15}$/:/^\+?\d{7,15}$/).test(el.value.replace(/[\s()-]/g,'')))){
      el.focus();return el.type==='checkbox'?'Marca la autorización para continuar.':`Revisa el campo «${el.labels?.[0]?.textContent.replace(' (opcional)','').trim()||'dato requerido'}».`;
    }
  }
  for(const multi of form.querySelectorAll('[data-required]'))if(!multi.querySelector(':checked')){multi.querySelector('input')?.focus();return 'Selecciona al menos una opción en '+multi.querySelector('legend').textContent+'.';}
  if(i===4){const h=d.horarios;for(const [n,dia] of [...h.dias,...(h.festivos==='Horario especial'?[{...h.especial,modo:'Horario'}]:[])].entries()){
    if(dia.modo!=='Horario')continue;
    if(dia.abre===dia.cierra||dia.doble&&(dia.abre2===dia.cierra2||!(dia.abre<dia.cierra&&dia.cierra<=dia.abre2&&(dia.cierra2>dia.abre2||dia.cierra2<dia.abre))))return 'Revisa las franjas de '+(DIAS[n]||'festivos')+'. Deben ser distintas y no superponerse.';
  }}
  if(i===5&&d.tipo.categoria==='tours'&&Number(d.oferta.tours?.minimo)>Number(d.oferta.tours?.maximo)&&d.oferta.tours?.maximo)return 'Los cupos máximos deben cubrir los mínimos.';
  if(i===9&&!d.acuerdo.firma)return esPropio()?'Firma en el recuadro para terminar.':'Pide al dueño que firme el recuadro.';
  return '';
}
function errorPaso(msg){const el=document.querySelector('#error-paso');el.textContent=msg;aviso(msg);}
export async function accionEditor(action){
  if(!f||ocupado)return;
  const [name,arg]=action.split('/'),d=f.datos,c=d.catalogo;
  switch(name){
    case 'categoria':{const cambia=arg!==d.tipo.categoria;d.tipo.categoria=arg;if(cambia){d.tipo.subtipo='';d.ubicacion.cobertura=COBERTURA.includes(arg);d.tipo.secundarias=(d.tipo.secundarias||[]).filter(v=>v!==CATEGORIAS[arg]);}break;}
    case 'atras':f.paso--;await persistir();pintar();return;
    case 'ir':{const n=Number(arg);if(n>=0&&n<=10&&n!==f.paso){f.paso=n;await persistir();pintar();}return;}
    case 'siguiente':{
      let err='';
      if(f.paso===10){for(let i=0;i<10;i++){const form=document.createElement('form');form.innerHTML=contenido(i,d);err=validar(i,form,d);if(err){f.paso=i;await persistir();pintar();errorPaso(err);return;}}}
      else err=validar(f.paso,document.querySelector('#paso-form'),d);
      if(err)return errorPaso(err);
      if(f.paso===10){const id=f.cliente_id;await persistir(true,'registrado');location.hash='listo/'+id;return;}
      f.paso++;await persistir();pintar();return;}
    case 'borrador':await persistir(f.estado==='borrador','borrador');location.hash='inicio';sincronizar();return;
    case 'copiar':d.horarios.dias=d.horarios.dias.map(()=>structuredClone(d.horarios.dias[0]));break;
    case 'privacidad':dialogo('Autorización de datos personales','<p>'+T.privacidad+'</p>');return;
    case 'limpiar':delete d.acuerdo.firma;delete d.acuerdo.fecha_firma;break;
    case 'gps':{const target=f;gps(p=>{if(f===target&&f.paso===3){Object.assign(d.ubicacion,p);persistir();pintar(false);}});return;}
    case 'seccion':{const s=c.nueva?.trim();if(!s||c.secciones.includes(s))return aviso('Escribe un nombre de sección nuevo.');c.secciones.push(s);c.nueva='';break;}
    case 'subir':case 'bajar':{const a=Number(arg),b=a+(name==='subir'?-1:1);[c.secciones[a],c.secciones[b]]=[c.secciones[b],c.secciones[a]];break;}
    case 'item':c.items.push({nombre:'',disponible:true,seccion:c.secciones[0]||''});await persistir();pintar(false);document.querySelector('[data-path="catalogo.items.'+(c.items.length-1)+'.nombre"]')?.focus();return;
    case 'quitar-item':c.items.splice(Number(arg),1);break;
    case 'portada':d.fotos.portada_id=arg;normalizarPortada(d);break;
    case 'quitar':d.fotos.archivos=d.fotos.archivos.filter(v=>v.id!==arg);d.documentos=d.documentos.filter(v=>v.id!==arg);c.carta=(c.carta||[]).filter(v=>v.id!==arg);for(const item of c.items)if(item.foto?.id===arg)delete item.foto;normalizarPortada(d);break;
    default:return;
  }
  await persistir();pintar(false);
}
app.addEventListener('submit',e=>{if(e.target.id==='paso-form')e.preventDefault();});
app.addEventListener('click',e=>{if(f&&e.target.closest('[data-guia=preguntar]'))abrirChat(f.paso,f.datos.tipo.categoria);});
app.addEventListener('input',e=>{
  if(!f)return;const el=e.target,p=el.dataset.path||el.dataset.choice;if(!p)return;
  let v=el.type==='checkbox'?el.checked:el.value;
  if(el.dataset.choice)v=Array.from(el.closest('fieldset').querySelectorAll(':checked'),x=>x.value);
  set(f.datos,p,v);persistir();
  if(['contacto.otro','contacto.idiomas','pagos.medios','ubicacion.cobertura','ubicacion.nacional','horarios.festivos'].includes(p)||p.endsWith('.modo')||p.endsWith('.doble'))pintar(false);
});
// Al salir de un campo: ordena redes y enlaces, y avisa si el negocio ya parece estar en QuestHub.
const RED={'redes.instagram':'instagram.com','redes.facebook':'facebook.com','redes.tiktok':'tiktok.com'};
function ordenar(path,v){
  v=v.trim();if(!v)return v;
  if(RED[path]){const m=v.match(new RegExp(RED[path].replace('.','\\.')+'/(@?[^/?#\\s]+)','i'));const u=(m?m[1]:v).replace(/^@+/,'').replace(/\s+/g,'');return u?'@'+u:'';}
  if(['redes.web','redes.maps'].includes(path)&&!/^https?:\/\//i.test(v))return 'https://'+v.replace(/^\/+/,'');
  if(path==='contacto.correo')return v.toLowerCase().replace(/\s+/g,'');
  if(path==='contacto.whatsapp'){const d=v.replace(/[^\d+]/g,'');return d.startsWith('+')?d:(d.length===10&&d.startsWith('3')?'+57'+d:'+'+d);}
  return v;
}
let ultimoRepetido='';
async function revisarRepetido(el){
  const nombre=el.value.trim(),clave=nombre.toLowerCase()+'|'+(f.datos.ubicacion?.ciudad||'');
  el.parentElement.querySelector('.aviso-repetido')?.remove();
  if(nombre.length<3||clave===ultimoRepetido)return;ultimoRepetido=clave;
  let r;try{r=await rpc('qh_negocio_parecidos',{p_nombre:nombre,p_ciudad:f.datos.ubicacion?.ciudad||null,p_cliente_id:f.cliente_id||null});}catch{return;}
  if(!r||(!r.publicados?.length&&!r.en_curso)||el.value.trim()!==nombre)return;
  const lista=(r.publicados||[]).map(n=>`<li><b>${esc(n.nombre)}</b>${n.ciudad?' · '+esc(n.ciudad):''}</li>`).join('');
  el.insertAdjacentHTML('afterend',`<div class="aviso-repetido" role="status"><b>Este negocio podría estar ya en QuestHub.</b>${lista?`<ul>${lista}</ul>`:''}${r.en_curso?`<p>Hay ${r.en_curso===1?'un registro':r.en_curso+' registros'} en curso con este mismo nombre.</p>`:''}<p>Si es el mismo negocio, no lo registres dos veces: escríbenos y lo unimos a tu cuenta. Si es otro, sigue sin problema.</p></div>`);
}
app.addEventListener('focusout',e=>{
  if(!f)return;const el=e.target,p=el.dataset?.path;if(!p||!('value' in el))return;
  const v=ordenar(p,el.value);
  if(v!==el.value){el.value=v;set(f.datos,p,v);persistir();}
  if(p==='negocio.nombre_comercial')revisarRepetido(el);
});
app.addEventListener('change',async e=>{
  const input=e.target,tag=input.dataset.upload;if(!tag||!f)return;
  const d=f.datos,[tipo,grupo]=tag.split('/');ocupado=true;
  try{
    for(const file of input.files){
      if(tipo==='doc'&&!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Elige un PDF o una imagen JPG, PNG o WebP.');
      const ref=await guardarAdjunto(file,tipo==='doc');ref.grupo=grupo||tipo;
      if(tipo==='doc')d.documentos.push(ref);
      else if(tipo==='foto'){if(['logo','fachada'].includes(grupo))d.fotos.archivos=d.fotos.archivos.filter(v=>v.grupo!==grupo);d.fotos.archivos.push(ref);normalizarPortada(d);}
      else if(tipo==='item')d.catalogo.items[Number(grupo)].foto=ref;else (d.catalogo.carta??=[]).push(ref);
      await persistir();
    }
    pintar(false);
  }catch(err){aviso(err.message);}finally{ocupado=false;}
});

