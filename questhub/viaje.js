// "Mi viaje": plan por días con los lugares de QuestHub. Vive solo en este dispositivo (localStorage);
// para compartirlo, el plan viaja dentro del enlace (sin notas) y se arma con las fichas publicadas.
import {demo,listar,quester,bajarFicha,fichaEnDispositivo} from './datos.js';
import {esc,icon,imagen,dialogo,enlaceFicha,vistos,dinero} from './interfaz.js';
import {t,cat,locale} from './idiomas.js';
import {favoritos,resumenFicha,tramos,km,textoKm,enlaceWA} from './extras.js';
import {posicion} from './mapa.js';
import {URL_PUBLICA} from './config.js';
import {tv} from './viaje-textos.js';
import {tk} from './kit-textos.js';
import {leerNumero} from './kit.js';
import {tp} from './plan-textos.js';
import {GUSTOS,armarPlan,archivoCalendario,entregarCalendario} from './plan.js';

const CLAVE=demo?'qh.demo.viaje':'qh.publico.viaje';
const MAX_DIAS=21, MAX_LUGARES=11, POR_DIA=4; // 11 = salida + 9 paradas + llegada, el tope de una ruta de Google Maps
const FECHA=/^\d{4}-\d{2}-\d{2}$/, HORA=/^([01]\d|2[0-3]):[0-5]\d$/, CODIGO=/^[\w-]{3,40}$/;
const nuevo=()=>({nombre:'',inicio:'',dias:[[]]});
let diaActivo=0, abierto=false; // abierto: la primera vez se entra por el día de hoy
// Si el viaje cambia en otra pestaña, la página abierta se pone al día en vez de pisar esos cambios.
let alCambiarFuera=null;
addEventListener('storage',e=>{if(e.key===CLAVE&&/^#\/viaje\/?$/.test(location.hash))alCambiarFuera?.();});

const fechaValida=f=>FECHA.test(f||'')&&!Number.isNaN(Date.parse(f+'T12:00:00Z'))&&new Date(f+'T12:00:00Z').toISOString().slice(0,10)===f;
export function leerViaje(){
  try{
    const v=JSON.parse(localStorage.getItem(CLAVE));
    if(v&&Array.isArray(v.dias)&&v.dias.length)return {nombre:String(v.nombre||''),inicio:fechaValida(v.inicio)?v.inicio:'',dias:v.dias.map(d=>Array.isArray(d)?d.filter(x=>x?.codigo):[])};
  }catch{}
  return null;
}
function guardar(v){try{localStorage.setItem(CLAVE,JSON.stringify(v));return true;}catch{avisar(tv('noGuardo'));return false;}}
const total=v=>v?v.dias.reduce((s,d)=>s+d.length,0):0;
const avisar=txt=>import('./comunidad.js').then(m=>m.aviso(txt)).catch(()=>{});

// ---------- Fechas y horarios ----------
const fechaDia=(v,i)=>{if(!v.inicio)return null;const d=new Date(v.inicio+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i);return d;};
const textoFecha=(d,largo)=>new Intl.DateTimeFormat(locale,{weekday:largo?'long':'short',day:'numeric',month:largo?'long':'short',timeZone:'UTC'}).format(d);
// Día del viaje que corresponde a hoy en Colombia, o -1.
function diaHoy(v){
  if(!v?.inicio)return -1;
  const hoy=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  return v.dias.findIndex((_,i)=>fechaDia(v,i).toISOString().slice(0,10)===hoy);
}
// Festivos de Colombia: fijos, trasladados al lunes y los que dependen de la Pascua.
function esFestivo(d){
  const y=d.getUTCFullYear(), utc=(m,x)=>new Date(Date.UTC(y,m-1,x,12)), mas=(f,n)=>new Date(+f+n*864e5), dia=f=>f.toISOString().slice(0,10);
  const lunes=f=>mas(f,(8-f.getUTCDay())%7);
  const a=y%19,b=Math.floor(y/100),c=y%100,e=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,
    g=(32+2*(b%4)+2*Math.floor(c/4)-e-c%4)%7,m=Math.floor((a+11*e+22*g)/451),k=e+g-7*m+114,pascua=utc(Math.floor(k/31),k%31+1);
  return [...[[1,1],[5,1],[7,20],[8,7],[12,8],[12,25]].map(x=>utc(...x)),
    ...[[1,6],[3,19],[6,29],[8,15],[10,12],[11,1],[11,11]].map(x=>lunes(utc(...x))),
    ...[-3,-2,43,64,71].map(n=>mas(pascua,n))].some(f=>dia(f)===dia(d));
}
// Aviso si el lugar cierra ese día o no atiende a la hora elegida.
function problema(h,fecha,hora){
  if(!fecha||!h?.dias?.length)return '';
  const n=(fecha.getUTCDay()+6)%7, fest=esFestivo(fecha)&&h.festivos&&h.festivos!=='Igual';
  const d=fest?(h.festivos==='Cerrado'?{modo:'Cerrado'}:{...h.especial,modo:'Horario'}):h.dias[n];
  // Turno que empezó la noche anterior y sigue abierto de madrugada.
  if(hora&&tramos(h.dias[(n+6)%7]).some(([a,b])=>b<a&&hora<b))return '';
  if(d?.modo==='Cerrado')return tv('cierraDia');
  const abiertas=tramos(d);
  if(!hora||!abiertas.length)return '';
  return abiertas.some(([a,b])=>a<=hora&&(b<a||hora<b))?'':tv('cierraHora');
}

// ---------- Orden y reparto ----------
function porCercania(lista){
  const con=lista.filter(posicion), sin=lista.filter(x=>!posicion(x));
  if(con.length<3)return lista;
  const orden=[con.shift()];
  while(con.length){
    const p=posicion(orden.at(-1));let mejor=0;
    con.forEach((x,i)=>{if(km(p,posicion(x))<km(p,posicion(con[mejor])))mejor=i;});
    orden.push(con.splice(mejor,1)[0]);
  }
  return [...orden,...sin];
}
// Suma los guardados que faltan: una ciudad a la vez, máximo 4 lugares por día. No mueve lo que ya está.
function sumarGuardados(v){
  const estan=new Set(v.dias.flat().map(x=>x.codigo)), ciudades=new Map();
  for(const f of favoritos())if(!estan.has(f.codigo))ciudades.set(f.ciudad||'',[...(ciudades.get(f.ciudad||'')||[]),{...f}]);
  if(!total(v))v.dias=[];
  let fuera=0;
  for(const lista of ciudades.values()){
    const orden=porCercania(lista);
    for(let i=0;i<orden.length;i+=POR_DIA){
      const grupo=orden.slice(i,i+POR_DIA);
      if(v.dias.length<MAX_DIAS)v.dias.push(grupo);else fuera+=grupo.length;
    }
  }
  if(!v.dias.length)v.dias=[[]];
  return fuera;
}
const faltantes=v=>{const estan=new Set(v?v.dias.flat().map(x=>x.codigo):[]);return favoritos().filter(f=>!estan.has(f.codigo)).length;};

function enlaceRuta(lista){
  const puntos=lista.map(posicion).filter(Boolean).map(p=>p.join(','));
  if(!puntos.length)return '';
  const q=new URLSearchParams({api:'1',destination:puntos.at(-1)});
  if(puntos.length>1){q.set('origin',puntos[0]);const medio=puntos.slice(1,-1).slice(0,9);if(medio.length)q.set('waypoints',medio.join('|'));}
  return 'https://www.google.com/maps/dir/?'+q;
}

// ---------- Compartir ----------
const aB64=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const deB64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)));
function enlaceCompartir(v){
  const datos=aB64(JSON.stringify([v.nombre,v.inicio,v.dias.map(d=>d.map(x=>[x.codigo,x.hora||'']))]));
  const q=quester(), extra=new URLSearchParams([...(demo?[['demo','1']]:[]),...(q?[['q',q]]:[])]).toString();
  return (demo?location.origin+location.pathname:URL_PUBLICA)+(extra?'?'+extra:'')+'#/viaje/'+datos;
}
// El enlace lo puede escribir cualquiera: solo se aceptan códigos, horas y fechas con forma válida.
function abrirEnlace(texto){
  if(texto.length>12000)return null;
  try{
    const [nombre,inicio,dias]=JSON.parse(deB64(texto));
    if(!Array.isArray(dias)||!dias.length)return null;
    return {nombre:String(nombre||'').slice(0,60),inicio:fechaValida(inicio)?inicio:'',
      dias:dias.slice(0,MAX_DIAS).map(d=>(Array.isArray(d)?d:[]).slice(0,MAX_LUGARES).filter(x=>Array.isArray(x)&&CODIGO.test(x[0])).map(([codigo,hora])=>({codigo,hora:HORA.test(hora)?hora:''})))};
  }catch{return null;}
}
function compartir(v){
  const url=enlaceCompartir(v), txt=tv('texto')+(v.nombre?' '+v.nombre:'');
  const d=dialogo(tv('compartir'),`<p class="viaje-nota">${esc(tv('sinNotas'))}</p><div class="viaje-compartir"><a class="boton primario" target="_blank" rel="noopener" href="${esc(enlaceWA('',txt+' '+url))}">${icon('chat')}WhatsApp</a><button type="button" data-copiar>${icon('compartir')}${esc(t('copiar'))}</button></div>`,'hoja');
  d.querySelector('[data-copiar]').onclick=async()=>{
    try{await navigator.clipboard.writeText(url);d.close();avisar(t('copiado'));}
    catch{d.querySelector('.viaje-compartir').innerHTML=`<input readonly aria-label="${esc(t('copiar'))}" value="${esc(url)}">`;d.querySelector('input').select();}
  };
}

// ---------- Desde la ficha ----------
export const enViaje=codigo=>!!leerViaje()?.dias.some(d=>d.some(x=>x.codigo===codigo));
export function botonViaje(f){
  const si=enViaje(f.codigo);
  return `<button type="button" class="boton agregar-viaje ${si?'activo':''}" id="agregar-viaje">${icon(si?'ok':'brujula')}<span>${esc(tv(si?'enViaje':'agregar'))}</span></button>`;
}
export function activarBotonViaje(el,f){
  const b=el.querySelector('#agregar-viaje');if(!b)return;
  b.onclick=()=>{
    const v=leerViaje()||nuevo();
    const donde=v.dias.findIndex(d=>d.some(x=>x.codigo===f.codigo));
    const d=dialogo(tv(donde>=0?'enViaje':'queDia'),`<div class="viaje-dias-elegir">${v.dias.map((lista,i)=>{const fe=fechaDia(v,i),lleno=lista.length>=MAX_LUGARES&&i!==donde;
      return `<button type="button" data-dia="${i}" ${i===donde?'aria-current="true"':''} ${lleno?'disabled':''}><b>${esc(tv('dia',{n:i+1}))}</b><small>${esc([fe&&textoFecha(fe),lista.length?[...new Set(lista.map(x=>x.ciudad).filter(Boolean))].join(', '):tv('libre')].filter(Boolean).join(' · '))}</small></button>`;}).join('')}
      ${v.dias.length<MAX_DIAS?`<button type="button" data-dia="${v.dias.length}">${icon('sumar')}<b>${esc(tv('nuevoDia'))}</b></button>`:''}</div>
      ${total(v)?`<a class="boton viaje-ver" href="#/viaje">${esc(tv('ver'))}</a>`:''}`,'hoja');
    d.querySelectorAll('[data-dia]').forEach(x=>x.onclick=()=>{
      const n=Number(x.dataset.dia), v=leerViaje()||nuevo(), de=v.dias.findIndex(l=>l.some(y=>y.codigo===f.codigo));
      const previo=de>=0?v.dias[de].splice(v.dias[de].findIndex(y=>y.codigo===f.codigo),1)[0]:null;
      while(v.dias.length<=n)v.dias.push([]);
      v.dias[n].push({...resumenFicha(f),hora:previo?.hora||'',nota:previo?.nota||'',gasto:previo?.gasto||0});
      if(!guardar(v))return;
      diaActivo=n;abierto=true;d.close();b.outerHTML=botonViaje(f);activarBotonViaje(el,f);el.querySelector('#agregar-viaje').focus({preventScroll:true});
      avisar(tv('agregado',{n:n+1}));
    });
  };
}
// La tarjeta que anuncia el día de hoy abre siempre en ese día.
document.addEventListener('click',e=>{if(e.target.closest?.('[data-viaje-hoy]'))abierto=false;});
// Tarjeta de la portada: invita a armar el viaje o muestra el que ya existe.
export function tarjetaViaje(){
  const v=leerViaje(), n=total(v), hoy=diaHoy(v);
  const plan=hoy>=0?[t('hoy'),tv('dia',{n:hoy+1}),v.dias[hoy].map(x=>x.nombre).join(', ')||tv('libre')].join(' · '):'';
  return `<a class="viaje-portada" href="#/viaje" ${hoy>=0?'data-viaje-hoy':''}><span class="viaje-sello">${icon('t_viajero')}</span><span><b>${esc(n?v.nombre||tv('titulo'):tv('arma'))}</b><small>${esc(n&&plan?plan:n?tv('resumen',{d:v.dias.length,l:n}):tv('armaTexto'))}</small></span>${icon('arrow')}</a>`;
}
export const cuentaViaje=()=>total(leerViaje());

// ---------- Página ----------
function lugar(x,i,lista,v,n,editable){
  const fecha=fechaDia(v,n), mal=problema(x.horarios,fecha,x.hora), a=i&&posicion(lista[i-1]), b=posicion(x);
  const cab=`${a&&b?`<p class="viaje-tramo">${esc(textoKm(km(a,b)))}</p>`:''}`;
  const boton=(acc,ic,txt,off)=>`<button type="button" class="redondo" data-acc="${acc}" data-i="${i}" aria-label="${esc(txt+': '+x.nombre)}" title="${esc(txt)}" ${off?'disabled':''}>${ic}</button>`;
  const flecha=arriba=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${arriba?'M6 14l6-6 6 6':'M6 10l6 6 6-6'}"/></svg>`;
  return `<li>${cab}<article class="viaje-lugar"><a class="viaje-ficha" href="${enlaceFicha(x.codigo)}"><span class="viaje-foto">${imagen(x.portada,'')||icon(x.categoria)}</span><span><b>${esc(x.nombre)}</b><small>${esc([cat(x.categoria),x.barrio,x.ciudad].filter(Boolean).join(' · '))}</small>${!editable&&x.hora?`<small>${esc(x.hora)}</small>`:''}</span></a>
    ${mal?`<p class="viaje-alerta">${icon('reloj')}${esc(mal)}</p>`:''}
    ${editable?`<div class="viaje-datos"><label><span>${esc(tv('hora'))}</span><input type="time" data-hora="${i}" value="${esc(x.hora||'')}"></label><label><span>${esc(tp('gasto'))}</span><input type="text" inputmode="numeric" autocomplete="off" maxlength="14" data-gasto="${i}" value="${x.gasto?esc(new Intl.NumberFormat(locale).format(x.gasto)):''}"></label><label class="crece"><span>${esc(tv('nota'))}</span><input type="text" maxlength="140" data-nota="${i}" value="${esc(x.nota||'')}"></label></div>
    <div class="viaje-acciones">${boton('subir',flecha(true),tv('subir'),!i)}${boton('bajar',flecha(false),tv('bajar'),i===lista.length-1)}
      ${v.dias.length>1?`<select data-mover="${i}" aria-label="${esc(tv('mover')+': '+x.nombre)}">${v.dias.map((d,k)=>`<option value="${k}" ${k===n?'selected':''} ${k!==n&&d.length>=MAX_LUGARES?'disabled':''}>${esc(tv('dia',{n:k+1}))}</option>`).join('')}</select>`:''}
      ${boton('quitar',icon('quitar'),tv('quitar'))}</div>`:''}</article></li>`;
}
// Copia de las fichas del viaje para abrirlas sin internet.
const pendientes=v=>[...new Set(v.dias.flat().map(x=>x.codigo))].filter(c=>!fichaEnDispositivo(c));
// El avance vive fuera del botón: la página se puede redibujar (cambiar de día) mientras se guarda.
let bajando=null, alTerminarBajada=null;
const textoBajada=()=>tk('guardando',bajando);
const sinRed=v=>`<div class="viaje-sinred" role="status">${bajando||pendientes(v).length?`<button type="button" data-acc="sinred" ${bajando?'disabled':''}>${icon('bajar')}<span>${esc(bajando?textoBajada():tk('sinInternet'))}</span></button>`:`<p><b>${icon('ok')}${esc(tk('listo'))}</b></p>`}<small>${esc(tk('nota'))}</small></div>`;
async function bajarViaje(v){
  if(bajando)return;
  const cola=pendientes(v);let fallas=0;
  bajando={a:0,b:cola.length};
  const avance=()=>{const b=document.querySelector('[data-acc="sinred"]');if(b){b.disabled=true;b.querySelector('span').textContent=textoBajada();}};avance();
  // De a cuatro: rápido sin saturar una conexión lenta.
  await Promise.all(Array.from({length:4},async()=>{for(let c;(c=cola.shift());){try{await bajarFicha(c);}catch{fallas++;}bajando.a++;avance();}}));
  bajando=null;
  if(fallas)avisar(tk('faltan',{n:fallas}));
  if(document.querySelector('.viaje-sinred'))alTerminarBajada?.();
}
const pestanas=(v)=>`<div class="carril viaje-dias" role="group" aria-label="${esc(tv('titulo'))}">${v.dias.map((d,i)=>{const f=fechaDia(v,i);return `<button type="button" data-ir="${i}" aria-pressed="${i===diaActivo}"><b>${esc(tv('dia',{n:i+1}))}</b><small>${esc(f?textoFecha(f):tv('lugares',{n:d.length}))}</small></button>`;}).join('')}</div>`;
// Deja a la vista el día elegido sin mover la página (sirve también de derecha a izquierda).
function centrarDia(main){
  const c=main.querySelector('.viaje-dias'),b=c?.querySelector('[aria-pressed=true]');if(!b)return;
  const x=c.getBoundingClientRect(),y=b.getBoundingClientRect();c.scrollLeft+=y.left+y.width/2-x.left-x.width/2;
}
// Gastos del día y del viaje; nada si no se ha anotado ninguno.
const suma=l=>l.reduce((s,x)=>s+(Number(x.gasto)||0),0);
function gastos(v){
  const todo=suma(v.dias.flat()), dia=suma(v.dias[diaActivo]);
  return todo?`<dl class="viaje-gastos"><div><dt>${esc(tp('gastoDia'))}</dt><dd>${esc(dinero(dia))}</dd></div>${v.dias.length>1?`<div><dt>${esc(tp('gastoTotal'))}</dt><dd>${esc(dinero(todo))}</dd></div>`:''}<p>${esc(tp('soloTu'))}</p></dl>`:'';
}
// ---------- Armar el viaje solo ----------
const hoyColombia=mas=>new Date(Date.now()-5*36e5+mas*864e5).toISOString().slice(0,10);
let abriendo=false;
async function abrirArmador(v,alListo){
  if(abriendo)return;
  let filas;abriendo=true;
  try{filas=await listar();}catch{return avisar(t('fallo'));}finally{abriendo=false;}
  if(!/^#\/viaje\/?$/.test(location.hash))return;
  const ciudades=new Map();
  for(const f of filas)if(f.ciudad&&GUSTOS.includes(f.categoria))ciudades.set(f.ciudad,(ciudades.get(f.ciudad)||0)+1);
  const orden=[...ciudades].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  if(!orden.length)return avisar(tp('nada'));
  const elige={ciudad:orden[0][0],dias:Math.min(2,MAX_DIAS),gustos:new Set(['restaurante','tours','bar'])};
  const d=dialogo(tp('armar'),`<form class="armar"><p>${esc(tp('armarTexto'))}</p>
    <label><span>${esc(t('ciudad'))}</span><select name="ciudad">${orden.map(([c,n])=>`<option value="${esc(c)}">${esc(c)} (${n})</option>`).join('')}</select></label>
    <label><span>${esc(tv('inicio'))}</span><input type="date" name="inicio" required min="${hoyColombia(0)}" value="${esc(v.inicio>=hoyColombia(0)?v.inicio:hoyColombia(1))}"></label>
    <fieldset><legend>${esc(tp('cuantos'))}</legend><div>${[1,2,3,4,5].map(n=>`<button type="button" data-n="${n}">${n}</button>`).join('')}</div></fieldset>
    <fieldset><legend>${esc(tp('gustos'))}</legend><div data-gustos></div></fieldset>
    <p class="viaje-alerta" data-nada role="alert" hidden></p>
    ${total(v)?`<p class="viaje-alerta">${icon('ayuda')}${esc(tv('reemplazar'))}</p>`:''}
    <button type="submit" class="primario">${icon('estrella')}${esc(tp('crear'))}</button></form>`,'hoja');
  const form=d.querySelector('form'), caja=d.querySelector('[data-gustos]');
  const pintar=()=>{
    form.querySelectorAll('[data-n]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.n)===elige.dias));
    const hay=GUSTOS.filter(g=>filas.some(f=>f.ciudad===elige.ciudad&&f.categoria===g));
    if(!hay.some(g=>elige.gustos.has(g)))hay.forEach(g=>elige.gustos.add(g));
    caja.innerHTML=hay.map(g=>`<button type="button" data-g="${g}" aria-pressed="${elige.gustos.has(g)}">${icon(g)}${esc(cat(g))}</button>`).join('');
    caja.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{
      const g=b.dataset.g, activos=hay.filter(x=>elige.gustos.has(x));
      if(elige.gustos.has(g)){if(activos.length>1)elige.gustos.delete(g);}else elige.gustos.add(g);
      b.setAttribute('aria-pressed',elige.gustos.has(g));
    });
  };
  form.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{elige.dias=Number(b.dataset.n);pintar();});
  form.elements.ciudad.onchange=e=>{elige.ciudad=e.target.value;pintar();};
  form.onsubmit=async e=>{
    e.preventDefault();
    const inicio=form.elements.inicio.value;if(!fechaValida(inicio)||abriendo)return;
    // La lista general llega hasta 300 negocios; si se llena, se pide la ciudad completa.
    if(filas.length>=300){abriendo=true;try{filas=await listar({ciudad:elige.ciudad});}catch{}finally{abriendo=false;}if(!d.open)return;}
    const base={inicio}, dias=armarPlan(filas,{ciudad:elige.ciudad,dias:elige.dias,gustos:[...elige.gustos]},(f,i,hora)=>problema(f.horarios,fechaDia(base,i),hora));
    while(dias.length&&!dias.at(-1).length)dias.pop();
    // Dentro del cuadro: un aviso flotante quedaría tapado por él.
    const nada=form.querySelector('[data-nada]');nada.hidden=!!dias.length;
    if(!dias.length){nada.textContent=tp('nada');return;}
    d.close();
    alListo({nombre:elige.ciudad,inicio,dias:dias.map(l=>l.map(x=>({...resumenFicha(x),hora:x.hora,nota:'',gasto:0})))});
    if(dias.length<elige.dias)avisar(tp('pocos',{n:dias.length}));
  };
  pintar();
}
function alCalendario(v,main){
  if(!v.inicio){avisar(tp('ponFecha'));main.querySelector('#viaje-inicio')?.focus();return;}
  entregarCalendario(archivoCalendario(v,fechaDia,c=>URL_PUBLICA+'#/n/'+encodeURIComponent(c)),'questhub-'+v.inicio+'.ics');
}
const cabDia=(v)=>{const f=fechaDia(v,diaActivo),fest=f&&esFestivo(f);return `<h2>${esc(tv('dia',{n:diaActivo+1}))}${f?` <small>${esc(textoFecha(f,true)+(fest?' · '+tv('festivo'):''))}</small>`:''}</h2>`;};
const botonRuta=lista=>{const u=enlaceRuta(lista);return u?`<a class="boton primario" target="_blank" rel="noopener" href="${esc(u)}">${icon('mapa')}${esc(tv('ruta'))}</a>`:'';};

export async function paginaViaje(main,datos,signal,vigente){
  if(datos)return paginaCompartida(main,datos,signal,vigente);
  const v=leerViaje()||nuevo();
  if(!abierto){abierto=true;diaActivo=Math.max(0,diaHoy(v));}
  diaActivo=Math.min(diaActivo,v.dias.length-1);
  const pintar=(foco)=>{
    const lista=v.dias[diaActivo], n=total(v), faltan=faltantes(v);
    main.innerHTML=`<section class="explora viaje"><h1>${esc(tv('titulo'))}</h1>
      ${!n?`<div class="vacio">${icon('t_viajero')}<h2 class="t3">${esc(tv('arma'))}</h2><p>${esc(tv('armaTexto'))}</p><button type="button" class="primario" data-acc="armar">${icon('estrella')}${esc(tp('armar'))}</button>${faltan?`<button type="button" class="boton" data-acc="guardados">${icon('corazon')}${esc(tv('conGuardados',{n:faltan}))}</button>`:''}<a class="boton" href="#/explorar">${t('explorar')}</a></div>`:`
      <div class="viaje-cab"><label class="crece"><span>${esc(tv('nombre'))}</span><input id="viaje-nombre" type="text" maxlength="60" placeholder="${esc(tv('titulo'))}" value="${esc(v.nombre)}"></label>
        <label><span>${esc(tv('inicio'))}</span><input id="viaje-inicio" type="date" value="${esc(v.inicio)}"></label>
        <button type="button" data-acc="compartir">${icon('compartir')}${esc(tv('compartir'))}</button></div>
      ${pestanas(v)}
      <div class="viaje-dia">${cabDia(v)}
        ${lista.length?`<ol class="viaje-lista">${lista.map((x,i)=>lugar(x,i,lista,v,diaActivo,true)).join('')}</ol>
          <div class="viaje-pie">${botonRuta(lista)}${lista.filter(posicion).length>2?`<button type="button" data-acc="ordenar">${icon('ordenar')}${esc(tv('ordenar'))}</button>`:''}</div>`
          :`<p class="viaje-nota">${esc(tv('diaVacio'))}</p><a class="boton" href="#/explorar">${icon('buscar')}${t('explorar')}</a>`}${gastos(v)}</div>
      <div class="viaje-pie"><button type="button" data-acc="calendario">${icon('reloj')}${esc(tp('calendario'))}</button><button type="button" data-acc="armar">${icon('estrella')}${esc(tp('armar'))}</button>${faltan?`<button type="button" data-acc="guardados">${icon('corazon')}${esc(tv('conGuardados',{n:faltan}))}</button>`:''}
        ${v.dias.length<MAX_DIAS?`<button type="button" data-acc="dia">${icon('sumar')}${esc(tv('nuevoDia'))}</button>`:''}
        ${v.dias.length>1&&!lista.length?`<button type="button" data-acc="quitardia">${icon('quitar')}${esc(tv('quitarDia'))}</button>`:''}
        <button type="button" class="texto" data-acc="borrar">${esc(tv('borrar'))}</button></div>
      ${sinRed(v)}`}
      <p class="viaje-nota">${esc(tv('local'))}</p></section>`;
    centrarDia(main);
    if(foco){
      let el=main.querySelector(foco);
      if(el?.disabled&&el.dataset.i)el=main.querySelector(`[data-acc="${el.dataset.acc==='subir'?'bajar':'subir'}"][data-i="${el.dataset.i}"]`);
      if(el&&!el.disabled)el.focus({preventScroll:true});
    }
  };
  // main es el mismo nodo para toda la app: los eventos se ponen en la sección de esta página.
  const enlazar=()=>{
    main.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{diaActivo=Number(b.dataset.ir);redibujar(`[data-ir="${diaActivo}"]`);});
    main.querySelectorAll('[data-hora]').forEach(e=>e.onchange=()=>{v.dias[diaActivo][e.dataset.hora].hora=HORA.test(e.value)?e.value:'';cambiar(`[data-hora="${e.dataset.hora}"]`);});
    main.querySelectorAll('[data-nota]').forEach(e=>e.oninput=()=>{v.dias[diaActivo][e.dataset.nota].nota=e.value.slice(0,140);guardar(v);});
    main.querySelectorAll('[data-gasto]').forEach(e=>e.onchange=()=>{v.dias[diaActivo][e.dataset.gasto].gasto=Math.min(leerNumero(e.value,true)||0,1e10);cambiar(`[data-gasto="${e.dataset.gasto}"]`);});
    main.querySelectorAll('[data-mover]').forEach(e=>e.onchange=()=>{const [x]=v.dias[diaActivo].splice(Number(e.dataset.mover),1),n=Number(e.value);v.dias[n].push(x);if(cambiar())avisar(tv('agregado',{n:n+1}));});
    const nombre=main.querySelector('#viaje-nombre'), inicio=main.querySelector('#viaje-inicio');
    if(nombre)nombre.oninput=()=>{v.nombre=nombre.value.trim().slice(0,60);guardar(v);};
    if(inicio)inicio.onchange=()=>{v.inicio=fechaValida(inicio.value)?inicio.value:'';cambiar('#viaje-inicio');};
    main.querySelectorAll('[data-acc]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.i), lista=v.dias[diaActivo], acc=b.dataset.acc;
      if(acc==='compartir')return compartir(v);
      if(acc==='armar')return void abrirArmador(v,nuevoViaje=>{Object.assign(v,nuevoViaje);diaActivo=0;cambiar('[data-ir="0"]');});
      if(acc==='calendario')return alCalendario(v,main);
      if(acc==='sinred')return void bajarViaje(v);
      if(acc==='subir'||acc==='bajar'){const j=i+(acc==='subir'?-1:1);[lista[i],lista[j]]=[lista[j],lista[i]];return cambiar(`[data-acc="${acc}"][data-i="${j}"]`);}
      if(acc==='quitar'){lista.splice(i,1);return cambiar();}
      if(acc==='ordenar'){v.dias[diaActivo]=porCercania(lista);return cambiar('[data-acc="ordenar"]');}
      if(acc==='dia'){v.dias.push([]);diaActivo=v.dias.length-1;return cambiar(`[data-ir="${diaActivo}"]`);}
      if(acc==='quitardia'){v.dias.splice(diaActivo,1);diaActivo=Math.max(0,diaActivo-1);return cambiar(`[data-ir="${diaActivo}"]`);}
      if(acc==='guardados'){const antes=total(v)?v.dias.length:0,fuera=sumarGuardados(v);diaActivo=Math.min(antes,v.dias.length-1);if(cambiar()&&fuera)avisar(tv('noCaben',{n:fuera}));return;}
      if(acc==='borrar'){
        const d=dialogo(tv('borrar'),`<p>${esc(tv('borrarTexto'))}</p><div class="viaje-compartir"><button type="button" data-si>${icon('quitar')}${esc(tv('borrar'))}</button></div>`,'hoja');
        d.querySelector('[data-si]').onclick=()=>{localStorage.removeItem(CLAVE);Object.assign(v,nuevo());diaActivo=0;d.close();redibujar();};
      }
    });
  };
  const redibujar=foco=>{pintar(foco);enlazar();};
  const recargar=()=>{Object.assign(v,leerViaje()||nuevo());diaActivo=Math.min(diaActivo,v.dias.length-1);};
  // Si no se pudo guardar, la pantalla vuelve a lo que de verdad quedó guardado.
  const cambiar=foco=>{const bien=guardar(v);if(!bien)recargar();redibujar(foco);return bien;};
  alTerminarBajada=()=>{main.querySelector('.viaje-sinred').outerHTML=sinRed(v);enlazar();};
  alCambiarFuera=()=>{recargar();redibujar();};
  redibujar();
}
async function paginaCompartida(main,datos,signal,vigente){
  const v=abrirEnlace(datos);
  if(!v)throw new Error('PAGINA');
  const fichas=new Map((await listar({},signal)).map(f=>[f.codigo,f]));
  if(!vigente())return;
  let faltan=0;
  v.dias=v.dias.map(d=>d.flatMap(x=>{const f=fichas.get(x.codigo);if(!f){faltan++;return [];}vistos.set(f.codigo,f);return [{...resumenFicha(f),hora:x.hora,nota:''}];}));
  diaActivo=0;
  const pintar=()=>{
    const lista=v.dias[diaActivo];
    main.innerHTML=`<section class="explora viaje"><h1>${esc(v.nombre||tv('titulo'))}</h1><p class="viaje-nota">${esc(tv('recibido'))} ${esc(tv('resumen',{d:v.dias.length,l:total(v)}))}</p>
      ${faltan?`<p class="aviso">${esc(tv('noDisponibles',{n:faltan}))}</p>`:''}
      ${total(v)?`<button type="button" class="primario" id="copiar-viaje">${icon('ok')}${esc(tv('usar'))}</button>`:''}
      ${pestanas(v)}<div class="viaje-dia">${cabDia(v)}${lista.length?`<ol class="viaje-lista">${lista.map((x,i)=>lugar(x,i,lista,v,diaActivo,false)).join('')}</ol><div class="viaje-pie">${botonRuta(lista)}</div>`:`<p class="viaje-nota">${esc(tv('libre'))}</p>`}</div></section>`;
    main.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{diaActivo=Number(b.dataset.ir);pintar();centrarDia(main);main.querySelector(`[data-ir="${diaActivo}"]`).focus({preventScroll:true});});
    const usar=main.querySelector('#copiar-viaje');
    if(usar)usar.onclick=()=>{
      const poner=()=>{if(!guardar(v))return;diaActivo=0;location.hash='#/viaje';};
      if(!cuentaViaje())return poner();
      const d=dialogo(tv('usar'),`<p>${esc(tv('reemplazar'))}</p><div class="viaje-compartir"><button type="button" data-si>${esc(tv('usar'))}</button></div>`,'hoja');
      d.querySelector('[data-si]').onclick=()=>{d.close();poner();};
    };
  };
  pintar();
}
