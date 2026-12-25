// Arma un viaje con los lugares abiertos de una ciudad, y lo pasa a un archivo de calendario.
import {km} from './extras.js';
import {posicion} from './mapa.js';

// Categorías que tienen sentido como plan de un turista (hoteles, clínicas o asesorías no son una parada del día).
export const GUSTOS=['restaurante','tours','bar','tienda'];
// Se reparte por rondas y empezando por el día más vacío: así no queda todo en el primero.
const RONDAS=[['13:00',['restaurante']],['10:00',['tours','tienda']],['19:30',['restaurante']],['16:00',['antojo','tienda','tours']],['21:30',['bar']]];
// Una heladería o un café son para la tarde, no para almorzar.
const ANTOJO=/helad|gelat|paleter|caf[eé]|reposter|pasteler|panader|postre|jug(o|ue)/i;
const clase=f=>['restaurante','bar'].includes(f.categoria)&&ANTOJO.test((f.subtipo||'')+' '+f.nombre)&&!/restaurante|cocina|coctel|discoteca/i.test(f.subtipo||'')?'antojo':f.categoria;
// cierra(ficha, dia, hora) devuelve texto si ese lugar no atiende a esa hora.
export function armarPlan(filas,{ciudad,dias,gustos},cierra){
  const libres=filas.filter(f=>f.ciudad===ciudad&&gustos.includes(f.categoria)), plan=Array.from({length:dias},()=>[]);
  const puntos=(f,dia)=>{
    const p=posicion(f), otros=dia.map(posicion).filter(Boolean);
    const lejos=p&&otros.length?Math.min(...otros.map(o=>km(p,o))):0;
    return (Number(f.calificacion)||4)-Math.min(lejos,30)*.08;
  };
  for(const [hora,cats] of RONDAS)for(const d of plan.map((_,i)=>i).sort((a,b)=>plan[a].length-plan[b].length||a-b)){
    const van=new Set(plan[d].map(clase));
    const opciones=libres.filter(f=>cats.includes(clase(f))&&!cierra(f,d,hora));
    if(!opciones.length)continue;
    // Entre lo que atiende a esa hora: primero algo distinto a lo que ya tiene el día, luego nota y cercanía.
    const valor=f=>puntos(f,plan[d])-(van.has(clase(f))&&clase(f)!=='restaurante'?1:0);
    const mejor=opciones.reduce((a,b)=>valor(b)>valor(a)?b:a);
    libres.splice(libres.indexOf(mejor),1);
    plan[d].push({...mejor,hora});
  }
  return plan.map(l=>l.sort((a,b)=>a.hora.localeCompare(b.hora)));
}

// ---------- Calendario (.ics) ----------
const texto=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
// El formato pide líneas de máximo 75 bytes; las siguientes empiezan con un espacio.
function doblar(linea){
  const cod=new TextEncoder();let sale='', actual='';
  for(const c of linea){if(cod.encode(actual+c).length>74){sale+=actual+'\r\n';actual=' ';}actual+=c;}
  return sale+actual;
}
const sello=d=>d.toISOString().replace(/[-:]|\.\d+/g,'');
export function archivoCalendario(v,fechaDia,enlace){
  const lineas=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//QuestHub Worldwide//QuestHub App//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH'], ahora=sello(new Date());
  v.dias.forEach((lista,i)=>{const dia=fechaDia(v,i).toISOString().slice(0,10);
    for(const x of lista){
      const p=posicion(x);
      lineas.push('BEGIN:VEVENT','UID:'+x.codigo+'-'+dia+'@questhub','DTSTAMP:'+ahora);
      if(x.hora){const ini=new Date(dia+'T'+x.hora+':00-05:00');lineas.push('DTSTART:'+sello(ini),'DTEND:'+sello(new Date(+ini+90*6e4)));}
      else{const fin=new Date(dia+'T12:00:00Z');fin.setUTCDate(fin.getUTCDate()+1);lineas.push('DTSTART;VALUE=DATE:'+dia.replaceAll('-',''),'DTEND;VALUE=DATE:'+fin.toISOString().slice(0,10).replaceAll('-',''));}
      lineas.push('SUMMARY:'+texto(x.nombre),'LOCATION:'+texto([x.nombre,x.barrio,x.ciudad].filter(Boolean).join(', ')));
      if(p)lineas.push('GEO:'+p.join(';'));
      lineas.push('DESCRIPTION:'+texto([x.nota,enlace(x.codigo)].filter(Boolean).join('\n')),'URL:'+enlace(x.codigo),'END:VEVENT');
    }});
  return [...lineas,'END:VCALENDAR',''].map(doblar).join('\r\n');
}
export async function entregarCalendario(contenido,nombre){
  const archivo=new File([contenido],nombre,{type:'text/calendar'});
  // En iPhone la descarga dentro de la app instalada no abre el calendario: ahí se usa la hoja de compartir.
  if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&navigator.canShare?.({files:[archivo]})){
    try{await navigator.share({files:[archivo]});return;}catch(e){if(e.name==='AbortError')return;}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(archivo);a.download=nombre;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
