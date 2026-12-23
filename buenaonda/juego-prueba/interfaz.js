import { CONFIG, FAUNA } from './config.js';
import { datos, guardar, persistente, cerrarPartida } from './datos.js';
import { t, lang, nombre, traducir, cambiarIdioma } from './idioma.js';
import { arte, icono } from './arte.js';
import { pantallaCompleta, horizontal, soltarPantalla } from './pantalla.js';
const $=id=>document.getElementById(id);
const parametro=new URLSearchParams(location.search).get('e');
const estacion=Object.hasOwn(CONFIG.estaciones,parametro)?parametro:'lobby';
let motor, audio, preparando=false, coleccionActual='';
document.querySelectorAll('[data-icono]').forEach(el=>el.innerHTML=icono(el.dataset.icono));
document.querySelectorAll('[data-arte]').forEach(el=>el.innerHTML=arte(el.dataset.arte));
function refrescar(){
  traducir();document.title=t('titulo')+' · '+t('salva');
  document.querySelector('h1').innerHTML=lang()==='es'?'Guardianes<br><span>de Buena Onda</span>':'Guardians<br><span>of Buena Onda</span>';
  document.querySelector('.sol-cartel span').textContent=lang()==='es'?'segundos':'seconds';
  document.querySelector('.sello-cartel').innerHTML=lang()==='es'?'Buena onda.<br>Buen planeta.':'Good vibes.<br>Good planet.';
  $('estacion-nombre').textContent=nombre(CONFIG.estaciones[estacion]);$('record').textContent=datos.record.toLocaleString();
  $('album-cuenta').textContent=datos.album.length+'/8';$('sellos-cuenta').textContent=datos.sellos.length+'/6';$('premios-cuenta').textContent=datos.premios.length;
  $('persistencia').textContent=t(persistente?'guardado':'noguardado');
  if($('coleccion').open)abrirColeccion(coleccionActual);
}
function fichaPremio(p){
  const div=document.createElement('article');div.className='premio-ficha';
  const h=document.createElement('h3');h.textContent=nombre(CONFIG.premios[p.id]);
  const codigo=document.createElement('strong');codigo.className='codigo';codigo.textContent=p.codigo;
  const a=document.createElement('a');a.href='premios.html?c='+encodeURIComponent(p.codigo);a.textContent=t('validar');
  const texto=document.createElement('p');texto.textContent=t('canjear');div.append(h,codigo,texto,a);return div;
}
function abrirColeccion(tipo){
  coleccionActual=tipo;$('coleccion-titulo').textContent=t(tipo);const contenido=$('coleccion-contenido');contenido.replaceChildren();contenido.className='';
  $('coleccion-descripcion').textContent=t(tipo==='album'?'albumpista':tipo==='pasaporte'?'sellosayuda':'canjear');
  if(tipo==='album'){
    contenido.className='rejilla-album';
    for(const [id,n]of Object.entries(FAUNA)){
      const ficha=document.createElement('article');const logrado=datos.album.includes(id);ficha.className='ficha'+(logrado?'':' pendiente');
      ficha.innerHTML=arte(id);const h=document.createElement('h3');h.textContent=nombre(n);const s=document.createElement('small');s.textContent=t(logrado?'recibido':'bloqueada');ficha.append(h,s);contenido.append(ficha);
    }
  }else if(tipo==='pasaporte'){
    contenido.className='rejilla-sellos';
    for(const [id,n]of Object.entries(CONFIG.estaciones)){
      const ficha=document.createElement('article');const logrado=datos.sellos.includes(id);ficha.className='ficha sello'+(logrado?' completo':' pendiente');
      ficha.innerHTML=icono('sello');const h=document.createElement('h3');h.textContent=nombre(n);const s=document.createElement('small');s.textContent=logrado?(lang()==='es'?'Completada':'Completed'):(lang()==='es'?'Busca su QR':'Find its QR');ficha.append(h,s);contenido.append(ficha);
    }
  }else if(datos.premios.length){for(const p of [...datos.premios].reverse())contenido.append(fichaPremio(p));}
  else {const p=document.createElement('p');p.className='nota';p.textContent=t('vacio',{n:CONFIG.puntosPremio});contenido.append(p);}
  if(!$('coleccion').open)$('coleccion').showModal();
}
function mostrarFinal(r){
  const premios=cerrarPartida(r);$('resultado-puntos').textContent=r.puntos.toLocaleString();$('resultado-record').textContent=t('record')+': '+datos.record.toLocaleString();
  const estadisticas=$('resultado-datos');estadisticas.replaceChildren();
  for(const [n,k]of[[r.limpiados,'derrotados'],[r.fotos,'fotos'],[r.racha,'mejorracha']]){const div=document.createElement('div'),strong=document.createElement('strong'),span=document.createElement('span');strong.textContent=n;span.textContent=t(k);div.append(strong,span);estadisticas.append(div);}
  $('resultado-sello').textContent=nombre(CONFIG.estaciones[estacion])+' · '+datos.sellos.length+'/6';const span=document.createElement('span');span.textContent=t('sellonuevo');$('resultado-sello').append(span);
  if(r.zonas.length>1||r.metros){const p=document.createElement('span');p.textContent=t('recorriste',{n:r.metros,z:r.zonas.length});$('resultado-sello').append(p);}
  if(r.albumNuevo.length){const p=document.createElement('span');p.textContent=t('album')+': '+r.albumNuevo.map(k=>nombre(FAUNA[k])).join(', ');$('resultado-sello').append(p);}
  $('resultado-premios').replaceChildren(...premios.map(fichaPremio));
  if(!premios.length){const p=document.createElement('p');p.className='nota';p.textContent=t('vacio',{n:CONFIG.puntosPremio});$('resultado-premios').append(p);}
  $('resultado-guardado').textContent=t(persistente?'guardado':'noguardado');$('final').showModal();$('final').scrollTop=0;refrescar();
}
function volver(){
  soltarPantalla();motor?.abandonar();$('final').close();$('partida').hidden=true;$('inicio').hidden=false;document.body.classList.remove('jugando');refrescar();$('jugar').focus();
}
async function pedirCamara(){
  if(!$('usar-camara').checked||!navigator.mediaDevices?.getUserMedia)return null;
  let expiro=false, reloj;
  const peticion=navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:false}).then(stream=>{if(expiro){stream.getTracks().forEach(t=>t.stop());return null;}return stream;}).catch(()=>null);
  const limite=new Promise(resolve=>{reloj=setTimeout(()=>{expiro=true;resolve(null);},9000);});
  const stream=await Promise.race([peticion,limite]);clearTimeout(reloj);return stream;
}
function pedirSensores(){
  // Debe ejecutarse directamente dentro del toque, antes de cualquier await (Safari).
  try {
    if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function')DeviceMotionEvent.requestPermission().catch(()=>{});
    if(typeof DeviceOrientationEvent==='undefined')return Promise.resolve(false);
    if(typeof DeviceOrientationEvent.requestPermission==='function')return DeviceOrientationEvent.requestPermission().then(r=>r==='granted').catch(()=>false);
    return Promise.resolve(true);
  }catch{return Promise.resolve(false);}
}
let modoActual='clasico';
async function comenzar(modo){
  if(preparando||!motor)return;preparando=true;modoActual=typeof modo==='string'?modo:'clasico';$('jugar').disabled=true;$('estado-carga').textContent=t('cargando');
  const sensores=pedirSensores();const camara=pedirCamara();audio.iniciar($('usar-sonido').checked,$('usar-musica').checked,lang());pantallaCompleta().then(horizontal);
  const [permitidos,stream]=await Promise.all([sensores,camara]);
  $('inicio').hidden=true;$('partida').hidden=false;document.body.classList.add('jugando');$('final').close();motor.redimensionar();
  if(modoActual==='recorrido'&&!stream){$('estado-carga').textContent=t('faltacamara');$('jugar').disabled=false;preparando=false;volver();return;}
  await motor.iniciar({estacion,stream,sensores:permitidos,modo:modoActual});motor.alTerminar=mostrarFinal;
  if(document.hidden)motor.pausar();$('estado-carga').textContent='';$('jugar').disabled=false;preparando=false;
}
document.querySelector('[data-idioma]').addEventListener('click',()=>{cambiarIdioma();refrescar();});
document.querySelectorAll('[data-abrir]').forEach(el=>el.addEventListener('click',()=>abrirColeccion(el.dataset.abrir)));
document.querySelector('[data-cerrar]').addEventListener('click',()=>$('coleccion').close());
$('jugar').addEventListener('click',comenzar);$('jugar-recorrido').addEventListener('click',()=>comenzar('recorrido'));$('abandonar').addEventListener('click',volver);$('inicio-volver').addEventListener('click',volver);
$('repetir').addEventListener('click',()=>{const m=modoActual;volver();comenzar(m);});
$('final').addEventListener('cancel',e=>{e.preventDefault();volver();});
guardar();refrescar();$('jugar').disabled=true;$('estado-carga').textContent=t('cargando');
import('./juego.js').then(async modulo=>{motor=await modulo.prepararJuego();audio=modulo.audio;$('jugar').disabled=$('jugar-recorrido').disabled=false;$('estado-carga').textContent='';
  // Un fallo del multijugador no debe impedir jugar solo.
  import('./amigos.js').then(m=>{m.instalarAmigos({obtenerMotor:()=>motor,obtenerAudio:()=>audio,pedirCamara,pedirSensores,volver,estacion,refrescar});$('jugar-amigos').disabled=false;}).catch(error=>{console.error(error);$('jugar-amigos').hidden=true;});}).catch(error=>{
  $('estado-carga').textContent=error.message===t('sinwebgl')?error.message:t('error');$('jugar').disabled=false;
  $('jugar').removeEventListener('click',comenzar);$('jugar').textContent=lang()==='es'?'Volver a intentar':'Try again';$('jugar').addEventListener('click',()=>location.reload());
});
