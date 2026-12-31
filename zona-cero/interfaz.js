import { ARMAS,UNIFORMES,MODOS,EQUIPOS } from './config.js';
import { PINTURAS,PATRONES,ACABADOS,TONOS,LOOK,pinturaDe,codificar,validarPintura } from './pieles.js';
import { Sala,SalaLocal,codigoSala } from './sala.js';
import { DURACIONES } from './reglas.js';
import { confundibles,ropaValida } from './identidad.js';
import { T,IDIOMAS,idioma,ponerIdioma,traducirPagina } from './idiomas.js';
import { pantallaCompleta,horizontal,soltarPantalla } from './pantalla.js';
const $=id=>document.getElementById(id),CLAVE='zonacero.v1';
let repetidos=0,avisado=false,motor,audio,vitrina,Desempacar,Empacar,sala=null,stream=null,modoSolo='royale',tab='soldado',armaVista='fusil',ocupado=false,firmaSala='';
// ---------- Perfil guardado en el celular ----------
const perfil={nombre:'',uniforme:'',arma:'fusil',look:{...LOOK,ar:{},ca:{}},hoja:{bajas:0,victorias:0,partidas:0,mejor:0}};
try{const g=JSON.parse(localStorage.getItem(CLAVE)||'{}');if(typeof g.nombre==='string')perfil.nombre=g.nombre.slice(0,14);if(ARMAS[g.arma]&&g.arma!=='pistola')perfil.arma=g.arma;const l=g.look||{};
  if(PINTURAS[l.u]||l.u==='propia')perfil.look.u=l.u;if(/^#[0-9a-f]{6}$/i.test(l.v))perfil.look.v=l.v;if(TONOS[l.t])perfil.look.t=l.t;if(l.e>=.92&&l.e<=1.08)perfil.look.e=l.e;perfil.look.cu=validarPintura(l.cu);for(const k in ARMAS){if(PINTURAS[l.ar?.[k]]||l.ar?.[k]==='propia')perfil.look.ar[k]=l.ar[k];const c=validarPintura(l.ca?.[k]);if(c)perfil.look.ca[k]=c;}
  for(const k in perfil.hoja)if(Number.isFinite(g.hoja?.[k]))perfil.hoja[k]=g.hoja[k];}catch{/* Perfil nuevo. */}
const guardar=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(perfil));}catch{/* Modo privado. */}};
const mio=()=>Empacar({cod:codificar(perfil.look),arma:perfil.arma,look:perfil.look});
const crear=(t,p={},...h)=>{const e=Object.assign(document.createElement(t),p);e.append(...h);return e;};
const elegir=(caja,lista,sel,al)=>$(caja).replaceChildren(...lista.map(([k,html,estilo])=>{const b=crear('button',{type:'button',className:k===sel?'si':'',onclick:()=>{audio?.efecto('boton');al(k);}});b.setAttribute('aria-pressed',k===sel);if(estilo){b.style.background=estilo;b.setAttribute('aria-label',html);}else if(Array.isArray(html))b.append(crear('b',{textContent:html[0]}),crear('span',{textContent:html[1]}));else b.textContent=html;return b;}));
// ---------- Navegación ----------
let actual='inicio';
function ir(p){
  actual=p;for(const s of document.querySelectorAll('.panel'))s.hidden=s.id!=='p-'+p;$('p-'+p).scrollTop=0;
  if(p==='inicio')$('hoja').textContent=perfil.hoja.partidas?T('{a} partidas · {b} bajas · {c} victorias',{a:perfil.hoja.partidas,b:perfil.hoja.bajas,c:perfil.hoja.victorias}):'';
  if(p==='solo')pintarSolo();if(p==='amigos')pintarAmigos();if(p==='armeria')pintarArmeria();else if(['inicio','solo','amigos'].includes(p))vitrina?.poner([Desempacar(mio())]);
}
function pintarSolo(){elegir('modos-solo',[['royale',['Battle Royale',T('20 soldados contra ti. Una sola vida y el gas avanza.')]],['horda',[T('Supervivencia'),T('Oleadas cada vez más duras. ¿Hasta cuál llegas?')]]],modoSolo,k=>{modoSolo=k;pintarSolo();});}
function pintarAmigos(){$('nombre').value=perfil.nombre;elegir('uniformes',Object.entries(UNIFORMES).map(([k,[n,c]])=>[k,T(n),c]),perfil.uniforme,k=>{perfil.uniforme=k;guardar();pintarAmigos();});}
$('nombre').addEventListener('input',()=>{perfil.nombre=$('nombre').value.slice(0,14);guardar();});
// ---------- Armería ----------
const fondo=x=>({liso:x.c[0],carbono:`repeating-conic-gradient(${x.c[0]} 0 25%,${x.c[1]} 0 50%) 0 0/8px 8px`,tigre:`repeating-linear-gradient(115deg,${x.c[0]} 0 9px,${x.c[1]} 9px 14px)`,hex:`radial-gradient(circle,${x.c[0]} 55%,${x.c[1]} 60%) 0 0/13px 13px`,digital:`conic-gradient(${x.c[0]} 25%,${x.c[1]} 0 50%,${x.c[2]} 0 75%,${x.c[0]} 0) 0 0/20px 20px`,grieta:`repeating-linear-gradient(60deg,${x.c[0]} 0 12px,${x.c[1]} 12px 14px)`,camo:`radial-gradient(ellipse at 25% 40%,${x.c[1]} 28%,transparent 30%),radial-gradient(ellipse at 72% 65%,${x.c[2]} 26%,transparent 28%),${x.c[0]}`})[x.p];
function pintas(caja,sel,propia,al){const l=Object.entries(PINTURAS).map(([k,x])=>[k,T(x.n),x]);l.push(['propia',T('Tu diseño'),propia||{p:'camo',c:['#444444','#ff6a2b','#111111']}]);$(caja).replaceChildren(...l.map(([k,n,x])=>{const i=crear('i');i.style.background=fondo(x);const b=crear('button',{type:'button',className:k===sel?'si':'',onclick:()=>{audio?.efecto('boton');al(k);}},i,crear('span',{textContent:n}));return b;}));}
const NUEVA=()=>({n:'Personalizada',p:'camo',a:'satin',c:['#3b4045','#ff6a2b','#14171a']});
function objetivo(){const l=perfil.look;return tab==='soldado'?{clave:l.u,ver:l.cu,poner:x=>{l.cu=x;}}:{clave:l.ar[armaVista]||'fabrica',ver:l.ca[armaVista],poner:x=>{l.ca[armaVista]=x;}};}
function pintarArmeria(soloVista=false){
  const l=perfil.look;$('t-soldado').hidden=tab!=='soldado';$('t-armas').hidden=tab!=='armas';for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('si',b.dataset.tab===tab);
  pintas('pinta-u',l.u,l.cu,k=>{l.u=k;if(k==='propia')l.cu??=NUEVA();cambio();});elegir('visor',['#d08a1e','#2a6fb0','#c22318','#5fae3a','#8d8f91','#7a3fb5'].map((c,i)=>[c,T(['Ámbar','Azul','Rojo','Verde','Espejo','Violeta'][i]),c]),l.v,k=>{l.v=k;cambio();});elegir('piel',TONOS.map((c,i)=>[i,T('Tono {n}',{n:i+1}),c]),l.t,k=>{l.t=k;cambio();});$('estatura').value=l.e;
  elegir('lista-armas',Object.entries(ARMAS).map(([k,a])=>[k,T(a.n)]),armaVista,k=>{armaVista=k;pintarArmeria();});
  const a=ARMAS[armaVista],f=[['Daño',a.dano/98],['Alcance',a.max/110,a.max+' m'],['Cadencia',.067/a.cad],['Zoom',a.zoom/6],['Cargador',a.carg/32]];$('ficha').replaceChildren(crear('span',{textContent:T(a.tipo)}),...f.map(([n,v,x])=>{const i=crear('i');i.style.setProperty('--w',Math.round(Math.min(1,v)*100)+'%');return crear('div',{},crear('span',{textContent:T(n)}),i,crear('span',{textContent:x||''}));}));
  $('llevar').hidden=armaVista==='pistola';$('llevar').textContent=T(perfil.arma===armaVista?'Es tu arma principal':'Usar como arma principal');$('llevar').disabled=perfil.arma===armaVista;
  pintas('pinta-a',l.ar[armaVista]||'fabrica',l.ca[armaVista],k=>{l.ar[armaVista]=k;if(k==='propia')l.ca[armaVista]??=NUEVA();cambio();});
  const o=objetivo(),x=o.ver;$('taller').hidden=o.clave!=='propia'||!x;if(!$('taller').hidden){elegir('patron',Object.entries(PATRONES).map(([k,v])=>[k,T(v)]),x.p,k=>{x.p=k;cambio();});elegir('acabado',Object.entries(ACABADOS).map(([k,v])=>[k,T(v[0])]),x.a,k=>{x.a=k;cambio();});x.c.forEach((c,i)=>{$('c'+i).value=c;});}
  if(!soloVista||1)verArmeria();
}
function verArmeria(){if(tab==='soldado')vitrina?.poner([Desempacar(mio())]);else vitrina?.detalle(armaVista,pinturaDe(perfil.look.ar[armaVista],perfil.look.ca[armaVista]));}
function cambio(){guardar();const s=$('p-armeria').scrollTop;pintarArmeria();$('p-armeria').scrollTop=s;}
for(let i=0;i<3;i++)$('c'+i).addEventListener('input',e=>{const x=objetivo().ver;if(!x)return;x.c[i]=e.target.value;guardar();clearTimeout(window.tc);window.tc=setTimeout(verArmeria,60);});
$('estatura').addEventListener('input',e=>{perfil.look.e=+e.target.value;guardar();clearTimeout(window.tc);window.tc=setTimeout(verArmeria,60);});
$('llevar').addEventListener('click',()=>{perfil.arma=armaVista;cambio();});
// ---------- Permisos: siempre dentro del toque (Safari) ----------
function pedirSensores(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)DeviceMotionEvent.requestPermission().catch(()=>{});if(typeof DeviceOrientationEvent==='undefined')return Promise.resolve(false);return DeviceOrientationEvent.requestPermission?DeviceOrientationEvent.requestPermission().then(r=>r==='granted').catch(()=>false):Promise.resolve(true);}catch{return Promise.resolve(false);}}
async function pedirCamara(){
  if(stream?.active)return stream;if(!navigator.mediaDevices?.getUserMedia)return null;let tarde=false;
  const p=navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}},audio:false}).then(s=>{if(tarde){s.getTracks().forEach(t=>t.stop());return null;}return s;}).catch(()=>null);
  return stream=await Promise.race([p,new Promise(r=>setTimeout(()=>{tarde=true;r(null);},20000))]);
}
const enlazar=()=>{if(motor)motor.pedirCamara=()=>{stream=null;return pedirCamara();};};
async function permisos(camara=true){const s=pedirSensores(),c=camara?pedirCamara():Promise.resolve(null);audio.iniciar(true);enlazar();pantallaCompleta().then(horizontal);return Promise.all([s,c]);}
// ---------- Solo ----------
$('ir-solo').addEventListener('click',async()=>{
  if(ocupado||!motor)return;ocupado=true;$('ir-solo').disabled=true;const [sensores,s]=await permisos($('con-camara').checked);$('ir-solo').disabled=false;ocupado=false;
  sala=new SalaLocal({cambio:e=>motor.cambio(e)});motor.entrar({sala,stream:s,sensores,perfil});sala.empezar(perfil.nombre||T('Tú'),modoSolo);
});
// ---------- Sala con amigos ----------
const ERR={codigo:'El código tiene 4 letras.',conexion:'Se perdió la conexión. Revisa el internet y vuelve a intentar.',ocupada:'Ese código ya está en uso. Intenta otra vez.',inexistente:'No encontramos esa sala. Revisa el código.',llena:'La sala está llena (máximo 12).',encurso:'La partida ya empezó. Entra cuando termine.',cancelada:''};
async function entrar(crearSala){
  if(ocupado||!motor)return;perfil.nombre=$('nombre').value.trim().slice(0,14);guardar();const codigo=crearSala?codigoSala():$('codigo').value.trim().toUpperCase();if(!UNIFORMES[perfil.uniforme]){$('error').textContent=T('Elige el color de tu ropa');$('uniformes').scrollIntoView({block:'center',behavior:'smooth'});return;}if(!/^[A-Z]{4}$/.test(codigo)){$('error').textContent=T(ERR.codigo);return;}
  ocupado=true;$('crear').disabled=$('unirse').disabled=true;$('error').textContent='';const pide=permisos();$('error').textContent=T('Entrando');
  try{const [sensores,s]=await pide;sala=new Sala({cambio:alCambiar,error:e=>{dejar();$('error').textContent=T(ERR[e]||ERR.conexion);}});motor.entrar({sala,stream:s,sensores,perfil});if(s)motor.vision.iniciar();
    await sala.entrar({codigo,nombre:perfil.nombre||T('Soldado'),uniforme:perfil.uniforme,look:mio(),crear:crearSala});$('error').textContent='';if(perfil.sin)sala.vestir(sala.id,perfil.uniforme,null,true);mostrarSala();}
  catch(e){const m=T(ERR[e.message]??ERR.conexion);await dejar();$('error').textContent=m;}
  finally{ocupado=false;$('crear').disabled=$('unirse').disabled=false;}
}
function alCambiar(e){motor.cambio(e);if(e.fase==='lobby'&&['sala','final'].includes(actual))mostrarSala();}
// Si la lista se vuelve a dibujar con el dedo puesto, el toque se pierde: se espera a que lo levante.
let dedo=0;document.addEventListener('pointerdown',()=>{dedo=performance.now();},true);for(const n of['pointerup','pointercancel'])document.addEventListener(n,()=>{dedo=0;},true);
function mostrarSala(){
  const e=sala?.estado;if(!e||e.fase!=='lobby')return;if(actual==='sala'&&dedo&&performance.now()-dedo<1500)return;if(actual!=='sala'){firmaSala='';avisado=false;ir('sala');}
  const f=JSON.stringify([e.modo,e.minutos,e.host,e.jugadores.map(p=>[p.id,p.nombre,p.equipo,p.uniforme,p.look,p.ropa,p.ropa2,p.sin]),motor.vision.lista,avisado,idioma()]);if(f===firmaSala)return;firmaSala=f;
  const jefe=sala.anfitrion,url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('sala',sala.codigo);
  if($('sala-codigo').textContent!==sala.codigo){$('sala-codigo').textContent=sala.codigo;$('qr').replaceChildren();qr(url.href);}
  $('jugadores').replaceChildren(...e.jugadores.map(p=>{const i=crear('i');i.style.background=UNIFORMES[p.uniforme]?.[1]||'#888';const l=crear('div',{className:'jug sala'+(p.id===sala.id?' yo':'')},i,crear('span',{textContent:p.nombre}));
    if(p.id===sala.id)i.className='mia';else if(e.modo!=='horda'&&e.jugadores.length>2&&stream&&motor.vision.lista)l.append(crear('button',{className:ropaValida(p.ropa)?'hecho':'claro',textContent:T(ropaValida(p.ropa)?'Registrado':'Registrar'),onclick:()=>registrar(p.id,p.nombre)}));
    if(e.modo==='equipos')l.append(jefe?crear('button',{textContent:EQUIPOS[p.equipo],onclick:()=>sala.equipo(p.id,p.equipo==='alfa'?'bravo':'alfa')}):crear('span',{textContent:EQUIPOS[p.equipo]}));l.append(crear('span',{className:'menor',textContent:p.id===e.host?T('Anfitrión'):''}));return l;}));
  const r=e.modo==='horda'?[]:confundibles(e.jugadores);$('repetidos').hidden=!r.length;$('repetidos').textContent=r.length?T('La cámara puede confundir a: {x}. Regístrenlos o cambien de color. Si no, el juego preguntará a quién le disparas.',{x:r.slice(0,3).map(([a,b])=>a.nombre+' / '+b.nombre).join(', ')}):'';repetidos=r.length;
  $('ayuda-registro').hidden=e.modo==='horda'||e.jugadores.length<3;elegir('mi-color',Object.entries(UNIFORMES).map(([k,[n,c]])=>[k,T(n),c]),e.jugadores.find(p=>p.id===sala.id)?.uniforme,k=>{perfil.uniforme=k;sala.vestir(sala.id,k,null,perfil.sin);});
  $('sin-sala').checked=!!e.jugadores.find(p=>p.id===sala.id)?.sin;$('comprobar').hidden=$('registrar-todos').hidden=e.modo==='horda'||e.jugadores.length<3||!stream||!motor.vision.lista;
  $('ajustes').hidden=!jefe;$('empezar').hidden=!jefe;$('espera').hidden=jefe;elegir('modos',Object.entries(MODOS).map(([k,m])=>[k,[T(m.n),T(m.d)]]),e.modo,k=>sala.configurar(k,e.minutos));
  const tiempo=['equipos','libre'].includes(e.modo);$('minutos').hidden=!tiempo;elegir('minutos',DURACIONES.map(n=>[n,n+' min']),e.minutos,n=>sala.configurar(e.modo,n));$('resumen').textContent=jefe?'':T(MODOS[e.modo].n)+(tiempo?` · ${e.minutos} min`:'');
  const falta=e.modo==='equipos'?!['alfa','bravo'].every(q=>e.jugadores.some(p=>p.equipo===q)):e.modo!=='horda'&&e.jugadores.length<2;$('empezar').disabled=falta;$('empezar').textContent=T(falta?'Faltan jugadores':repetidos&&avisado?'Empezar así':'Empezar');
  $('mira-estado').textContent=e.modo==='horda'?'':T(!stream?'Sin cámara no podrás disparar a tus amigos. Activa el permiso y vuelve a entrar.':motor.vision.fallo?'Este celular no pudo iniciar el detector de personas.':motor.vision.lista?'Detector de personas listo':'Preparando el detector de personas');
  vitrina.poner(e.jugadores.map(p=>Desempacar(p.look)));
}
async function qr(u){try{if(!window.qrcode)await new Promise((a,b)=>document.head.append(crear('script',{src:'lib/qrcode-1.4.4.js',onload:a,onerror:b})));const q=window.qrcode(0,'M');q.addData(u);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:3,margin:9,scalable:true});}catch{$('qr').textContent='';}}
$('compartir').addEventListener('click',async()=>{const u=new URL(location.href);u.search='?sala='+sala.codigo;try{if(navigator.share)await navigator.share({title:'Zona Cero',text:T('Entra a mi sala {x}',{x:sala.codigo}),url:u.href});else{await navigator.clipboard.writeText(u.href);$('compartir').textContent=T('Enlace copiado');setTimeout(()=>{$('compartir').textContent=T('Compartir enlace');},1800);}}catch{/* Canceló. */}});
$('empezar').addEventListener('click',()=>{if(repetidos&&!avisado){avisado=true;audio.efecto('aliado');$('repetidos').scrollIntoView({block:'center',behavior:'smooth'});mostrarSala();return;}avisado=false;pantallaCompleta().then(horizontal);sala?.empezar();});
// ---------- Registrar a un amigo con la cámara ----------
let registrando=0;
async function registrar(id,nombre){
  if(registrando||!sala)return;const mia=sala,n=registrando=Date.now();$('registro').hidden=false;document.body.classList.add('registrando');$('reg-quien').textContent=T('Apunta a {x}',{x:nombre});$('reg-barra').style.width='0';
  let r=null;try{r=await motor.registrar((k,atras)=>{$('reg-barra').style.width=k*100+'%';const x=T(atras?'{x}: ahora de espaldas':'Apunta a {x}',{x:nombre});if($('reg-quien').textContent!==x){$('reg-quien').textContent=x;audio.efecto('caja');}},()=>registrando===n&&sala===mia&&mia.estado.fase==='lobby');}catch(e){console.error(e);}
  registrando=0;$('registro').hidden=true;document.body.classList.remove('registrando');if(!r||sala!==mia)return false;avisado=false;audio.efecto('caja');mia.vestir(id,r.uniforme||mia.estado.jugadores.find(p=>p.id===id)?.uniforme,r.ropa,r.sin,r.ropa2);return true;
}
$('registrar-todos').addEventListener('click',async()=>{const l=sala.estado.jugadores.filter(p=>p.id!==sala.id&&p.conectado).sort((a,b)=>!!a.ropa-!!b.ropa);for(const p of l){if(!await registrar(p.id,p.nombre))return;await new Promise(r=>setTimeout(r,700));}});
$('comprobar').addEventListener('click',async()=>{if(registrando||!sala)return;const mia=sala,n=registrando=Date.now();$('registro').hidden=false;$('registro').classList.add('ver');document.body.classList.add('registrando');$('reg-quien').textContent=T('Apunta a tus amigos');
  try{await motor.comprobar(()=>registrando===n&&sala===mia&&mia.estado.fase==='lobby');}catch(e){console.error(e);}registrando=0;$('registro').hidden=true;$('registro').classList.remove('ver');document.body.classList.remove('registrando');});
for(const id of['sin','sin-sala'])$(id).addEventListener('change',e=>{perfil.sin=e.target.checked;$('sin').checked=perfil.sin;if(sala&&perfil.uniforme)sala.vestir(sala.id,perfil.uniforme,null,perfil.sin);});
$('reg-cancelar').addEventListener('click',()=>{registrando=0;});$('crear').addEventListener('click',()=>entrar(true));$('unirse').addEventListener('click',()=>entrar(false));
async function dejar(destino='amigos'){const s=sala;sala=null;firmaSala='';motor?.salir();stream=null;soltarPantalla();ir(destino);await s?.salir().catch(()=>{});}
$('dejar').addEventListener('click',()=>dejar('inicio'));$('salir').addEventListener('click',()=>dejar('inicio'));$('girar-salir').addEventListener('click',()=>dejar('inicio'));
// Al volver de WhatsApp se pierde la pantalla completa, y con la rotación bloqueada no había cómo seguir.
$('girar-ya').hidden=!(document.documentElement.requestFullscreen&&screen.orientation?.lock);$('girar-ya').addEventListener('click',()=>pantallaCompleta().then(horizontal));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sala&&!sala.local&&actual==='sala')motor?.revivir();});
$('f-salir').addEventListener('click',()=>dejar('inicio'));
$('revancha').addEventListener('click',()=>{if(!sala)return;if(sala.local){const v=sala;sala=new SalaLocal({cambio:e=>motor.cambio(e)});v.salir();motor.entrar({sala,stream,sensores:motor.sensores,perfil});pantallaCompleta().then(horizontal);sala.empezar(perfil.nombre||T('Tú'),modoSolo);}else sala.revancha();});
// ---------- Final ----------
function final(e){
  const r=e.resultados,yo=e.jugadores.find(p=>p.id===sala.id),g=r.ganadores.includes(sala.id),h=perfil.hoja;h.partidas++;h.bajas+=yo?.bajas||0;h.victorias+=g?1:0;h.mejor=Math.max(h.mejor,yo?.mejor||0);guardar();ir('final');
  const nom=id=>e.jugadores.find(p=>p.id===id)?.nombre;$('f-titulo').textContent=e.modo==='horda'?T('Oleada {n}',{n:r.oleada}):T(g?'Victoria':r.ganadores.length||e.solo?'Derrota':'Empate');
  $('f-sub').textContent=e.modo==='horda'?T('Tiempo resistido: {m} min {s} s',{m:Math.floor(r.tiempo/60),s:r.tiempo%60}):e.modo==='equipos'?`Alfa ${r.equipos.alfa} · Bravo ${r.equipos.bravo}`:e.solo?(g?T('Eliminaste a los 20 soldados'):T('Quedaron {n} soldados',{n:e.bots})):r.ganadores[0]?T('Ganó {x}',{x:nom(r.ganadores[0])}):'';
  $('f-tabla').replaceChildren(...r.orden.map((id,n)=>{const p=e.jugadores.find(p=>p.id===id),i=crear('i');i.style.background=UNIFORMES[p.uniforme][1];return crear('div',{className:'jug'+(id===sala.id?' yo':'')},i,crear('span',{textContent:`${n+1}. ${p.nombre}`}),crear('span',{className:'menor',textContent:T('{a} de cabeza · racha {b}',{a:p.cabezas,b:p.mejor})}),crear('span',{textContent:T(p.bajas===1?'{n} baja':'{n} bajas',{n:p.bajas})}));}));
  $('revancha').hidden=!sala.anfitrion;$('revancha').textContent=T(sala.local?'Otra vez':'Revancha');vitrina.poner(r.orden.slice(0,3).map(id=>Desempacar(sala.local?mio():e.jugadores.find(p=>p.id===id).look)),true);
}
for(const b of document.querySelectorAll('[data-ir]'))b.addEventListener('click',()=>{audio?.efecto('boton');ir(b.dataset.ir);});for(const b of document.querySelectorAll('[data-tab]'))b.addEventListener('click',()=>{tab=b.dataset.tab;if(tab==='armas')armaVista=perfil.arma;pintarArmeria();});
document.addEventListener('contextmenu',e=>e.preventDefault());
// ---------- Idioma ----------
const lista=$('idioma');lista.replaceChildren(...Object.entries(IDIOMAS).map(([k,n])=>crear('option',{value:k,textContent:n})));lista.value=idioma();traducirPagina();
lista.addEventListener('change',()=>{ponerIdioma(lista.value);traducirPagina();audio?.hablar(idioma());if(motor)ir(actual);});
const invitado=(new URLSearchParams(location.search).get('sala')||'').toUpperCase();
(async()=>{
  for(const b of document.querySelectorAll('.acciones button'))b.disabled=true;
  try{const [m,v]=await Promise.all([import('./juego.js'),import('./vitrina.js')]);motor=new m.Motor();audio=m.audio;audio.hablar(idioma());Desempacar=v.desempacar;Empacar=v.empacar;await motor.preparar(x=>{$('carga').textContent=T('Cargando arsenal')+' '+Math.round(x*100)+' %';});vitrina=motor.vitrina=new v.Vitrina(motor);motor.alFinal=final;motor.alMedir=()=>{};$('carga').textContent='';window.zc=motor;
    for(const b of document.querySelectorAll('.acciones button'))b.disabled=false;if(/^[A-Z]{4}$/.test(invitado)){$('codigo').value=invitado;$('fila-crear').hidden=true;$('t-amigos').textContent=T('Entra a la sala {x}',{x:invitado});ir('amigos');}else ir('inicio');
    setInterval(()=>{if(actual==='sala')mostrarSala();},700);}
  catch(e){console.error(e);$('carga').textContent=T(e.message==='sinwebgl'?'Este celular no permite gráficos 3D en el navegador.':'No cargó el juego. Revisa el internet y recarga la página.');}
})();
