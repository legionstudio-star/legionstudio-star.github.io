// Reglas deterministas compartidas. Solo el anfitrión aplica acciones y calcula puntos.
import { CONFIG } from './config.js';
export const MODOS = ['coop', 'libre', 'equipos'];
export const DURACIONES = [60, 90, 120];
export const COLORES = ['#1f4d3a','#c4532f','#246688','#835341','#705584','#b57a13'];
export function azarSemilla(semilla) {
  let n = semilla >>> 0;
  return () => { n = (Math.imul(n,1664525)+1013904223) >>> 0; return n/4294967296; };
}
// 'gente' solo sube de 1 en cooperativo: más guardianes, más basura y más ancho el campo.
export function oleada(semilla, duracion, estacion='lobby', gente=1) {
  const azar=azarSemilla(semilla), elegir=a=>a[Math.floor(azar()*a.length)], lista=[];
  const cfg=CONFIG.estaciones[estacion]||CONFIG.estaciones.lobby;
  const paso=Math.max(.42,1.4/(1+(gente-1)*.4)),ancho=Math.min(5.4,2.6+(gente-1)*.35);
  const agregar=(clase,tipo,en,ttl=11)=>lista.push({id:lista.length,clase,tipo,en,ttl,
    angulo:(azar()-.5)*ancho,altura:(azar()-.5)*.4,fase:azar()*6});
  for(let s=0;s<duracion-3;s+=paso)agregar('enemigo',elegir(cfg.enemigos),Math.round(s*1000)/1000);
  for(let s=5;s<duracion-8;s+=11)agregar('animal',elegir(cfg.animales),s,14);
  const poderes=['ola','escudo','rafaga','coco','aliada','reloj'];
  for(let s=6,i=0;s<duracion-5;s+=12,i++)agregar('poder',poderes[i%6],s,12);
  agregar('jefe','jefe',duracion-18,40);
  return lista;
}
export function nuevoJugador(id,nombre,orden=0) {
  return {id,nombre:String(nombre||'Guardián').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,20)||'Guardián',
    orden,equipo:orden%2?'sol':'selva',color:COLORES[orden%COLORES.length],conectado:true,
    puntos:0,combo:0,maxCombo:0,limpiados:0,fotos:0,vida:5,cargas:1,ultimo:-100,ultimoRey:-100,ultimoPoder:-100,
    escudo:0,cocos:0,rafaga:0,aliada:0,proximoAliado:0,niebla:0,lluvia:0,caido:0,muertos:[],fotosIds:[],recogidos:[],escapados:[]};
}
export function crearEstado(host,modo='coop',duracion=60,estacion='lobby') {
  return {version:1,host,fase:'lobby',modo:MODOS.includes(modo)?modo:'coop',duracion:DURACIONES.includes(duracion)?duracion:60,
    estacion:Object.hasOwn(CONFIG.estaciones,estacion)?estacion:'lobby',jugadores:[],revision:0,ronda:0,partida:'',inicio:0,semilla:0,gente:1,vidaMax:45,mandato:0,
    muertos:[],recogidos:[],jefes:{},eventos:[],eventoId:0,extra:0,resultados:null};
}
export function evento(s,tipo,datos={}) { s.eventos.push({n:++s.eventoId,tipo,...datos});s.eventos=s.eventos.slice(-8); }
export function comenzarRonda(s,ahora,semilla,id) {
  if(s.fase!=='lobby'||s.jugadores.filter(p=>p.conectado).length<2)return false;
  if(s.modo==='equipos'&&!['selva','sol'].every(e=>s.jugadores.some(p=>p.conectado&&p.equipo===e)))return false;
  s.jugadores=s.jugadores.filter(p=>p.conectado).map(p=>({...nuevoJugador(p.id,p.nombre,p.orden),equipo:p.equipo}));
  const n=s.jugadores.length,mayor=Math.max(...['selva','sol'].map(e=>s.jugadores.filter(p=>p.equipo===e).length));
  s.gente=s.modo==='coop'?n:1;s.vidaMax=45+25*((s.modo==='coop'?n:s.modo==='equipos'?mayor:1)-1);
  Object.assign(s,{fase:'jugando',ronda:s.ronda+1,partida:id,semilla:semilla>>>0,inicio:ahora+4000,
    muertos:[],recogidos:[],jefes:{},eventos:[],eventoId:0,extra:0,resultados:null});return true;
}
export const segundos=(s,ahora)=>(ahora-s.inicio)/1000;
export const grupo=(s,p)=>s.modo==='coop'?'todos':s.modo==='equipos'?p.equipo:p.id;
export const bajas=(s,p)=>s.modo==='coop'?s.muertos:p.muertos;
export const vidaJefe=(s,p)=>s.jefes[grupo(s,p)]??s.vidaMax??45;
export function visible(s,p,e,t) {
  if(t<e.en||t>e.en+e.ttl)return false;
  if(e.clase==='jefe')return vidaJefe(s,p)>0;
  if(e.clase==='animal')return !p.fotosIds.includes(e.id);
  if(e.clase==='poder')return !(s.modo==='coop'?s.recogidos:p.recogidos).includes(e.id);
  return !bajas(s,p).includes(e.id);
}
function premiarBaja(s,p,e) {
  p.combo++;p.maxCombo=Math.max(p.maxCombo,p.combo);p.limpiados++;
  const puntos=(e.clase==='jefe'?500:100)*Math.min(5,1+Math.floor(p.combo/3));p.puntos+=puntos;
  if(p.limpiados%3===0)p.cargas=Math.min(3,p.cargas+1);
  if(e.clase==='jefe')evento(s,'jefe',{de:p.id,equipo:p.equipo});
  else bajas(s,p).push(e.id);
  if(p.combo===2||p.combo===3||p.combo===5||p.combo%10===0)evento(s,'combo',{de:p.id,nivel:p.combo});
}
function herir(s,p,e,daño) {
  if(e.clase==='jefe') { const g=grupo(s,p);s.jefes[g]=Math.max(0,vidaJefe(s,p)-daño);if(s.jefes[g]>0)return; }
  premiarBaja(s,p,e);
}
function aliados(s,p){return s.jugadores.filter(q=>q.conectado&&(s.modo==='coop'||(s.modo==='equipos'&&q.equipo===p.equipo)||q.id===p.id));}
function recoger(s,p,e,lista,t) {
  (s.modo==='coop'?s.recogidos:p.recogidos).push(e.id);
  const equipo=aliados(s,p);
  if(e.tipo==='reloj'){if(!s.extra)s.extra=10;}
  if(e.tipo==='ola') {
    // En cooperativo se limpia la oleada activa para todos, aunque miren en otra dirección.
    const afectados=s.modo==='coop'?[p]:equipo;
    for(const q of afectados)for(const objetivo of lista)if(['enemigo','jefe'].includes(objetivo.clase)&&visible(s,q,objetivo,t))herir(s,q,objetivo,20);
  }
  for(const q of equipo){
    if(e.tipo==='escudo')q.escudo=3;
    if(e.tipo==='rafaga')q.rafaga=t+6;
    if(e.tipo==='coco')q.cocos+=2;
    if(e.tipo==='aliada'){q.aliada=t+8;q.proximoAliado=t;}
  }
  evento(s,'poder',{de:p.id,poder:e.tipo});
}
export function aplicarAccion(s,a,ahora,lista) {
  const p=s.jugadores.find(p=>p.id===a.de),t=segundos(s,ahora);
  if(s.fase!=='jugando'||a.partida!==s.partida||!p?.conectado||p.vida<=0||t<0||t>=s.duracion+s.extra)return false;
  // Nunca se aceptan puntajes o daño arbitrarios recibidos del cliente.
  if(a.puntos!==undefined&&(!Number.isInteger(a.puntos)||a.puntos<0||a.puntos>2500))return false;
  if(a.tipo==='poder'){
    if(!['lluvia','niebla','cangrejo','revivir','escudo'].includes(a.poder)||p.cargas<1||t-p.ultimoPoder<3)return false;
    const q=s.jugadores.find(q=>q.id===a.a&&q.conectado);
    if(a.poder==='revivir'){
      if(s.modo==='libre'||!q||q.id===p.id||q.vida>0||!aliados(s,p).includes(q))return false;
      q.vida=3;q.caido=0;evento(s,'revivir',{de:p.id,a:q.id});
    }else if(a.poder==='escudo'){
      if(s.modo==='libre')return false;aliados(s,p).forEach(q=>q.escudo=3);evento(s,'poder',{de:p.id,poder:'escudo'});
    }else{
      if(s.modo==='coop'||!q||q.id===p.id||q.vida<=0||(s.modo==='equipos'&&q.equipo===p.equipo))return false;
      if(a.poder==='cangrejo'){p.combo=Math.min(50,p.combo+q.combo);p.maxCombo=Math.max(p.maxCombo,p.combo);q.combo=0;}
      else q[a.poder]=t+3;
      evento(s,'sabotaje',{de:p.id,a:q.id,poder:a.poder});
    }
    p.cargas--;p.ultimoPoder=t;return true;
  }
  // Se juzga con la hora del disparo (acotada), no con la de llegada: el wifi irregular no roba tiros.
  const tiro=Number.isFinite(a.t)?Math.min(t+.3,Math.max(t-1.5,a.t)):t;
  if(a.tipo!=='golpe'||tiro-p.ultimo<.07&&!a.n)return false;
  const e=lista.find(e=>e.id===a.id);
  if(a.id===-1){p.ultimo=tiro;p.combo=0;return true;}
  if(!e||!visible(s,p,e,tiro))return false;
  if(e.clase==='jefe'){if(!Number.isInteger(a.n)||a.n<1||a.n>8||tiro-p.ultimoRey<.2)return false;p.ultimoRey=tiro;herir(s,p,e,p.cocos>0?(p.cocos--,15):a.n);return true;}
  p.ultimo=tiro;
  if(a.foto){if(e.clase!=='animal')return false;p.fotosIds.push(e.id);p.fotos++;p.puntos+=180;return true;}
  if(e.clase==='animal'){p.combo=0;p.puntos=Math.max(0,p.puntos-75);return true;}
  if(e.clase==='poder'){recoger(s,p,e,lista,t);return true;}
  if(p.cocos>0){p.cocos--;for(const q of lista)if(['enemigo','jefe'].includes(q.clase)&&visible(s,p,q,t)&&Math.abs(q.angulo-e.angulo)<.5)herir(s,p,q,15);}
  else herir(s,p,e,1);
  return true;
}
export function avanzarEstado(s,ahora,lista) {
  if(s.fase!=='jugando')return false;const t=segundos(s,ahora);if(t<0)return false;
  const vivos=s.jugadores.filter(p=>p.conectado);
  for(const p of vivos){
    if(p.vida<=0&&t-p.caido>=8){p.vida=3;p.caido=0;evento(s,'regreso',{de:p.id});}
    for(const e of lista)if(e.clase==='enemigo'&&t>e.en+e.ttl&&!p.escapados.includes(e.id)){
      p.escapados.push(e.id);
      // En cooperativo cada basura que escapa golpea a un guardián, no a todo el grupo.
      if(!bajas(s,p).includes(e.id)&&p.vida>0&&(s.modo!=='coop'||vivos[e.id%vivos.length]===p)){
        if(p.escudo>0)p.escudo--;
        else{p.vida--;p.combo=0;p.puntos=Math.max(0,p.puntos-25);if(!p.vida){p.caido=t;evento(s,'caido',{de:p.id});}}
      }
    }
    if(p.vida>0&&p.aliada>t&&p.proximoAliado<=t){p.proximoAliado=t+.55;const e=lista.find(e=>['enemigo','jefe'].includes(e.clase)&&visible(s,p,e,t));if(e)herir(s,p,e,4);}
  }
  if(t>=s.duracion+s.extra){s.fase='final';s.resultados=resultados(s);return true;}return false;
}
export function resultados(s){
  const orden=[...s.jugadores].sort((a,b)=>b.puntos-a.puntos||b.limpiados-a.limpiados||a.orden-b.orden);
  const equipos={selva:0,sol:0};s.jugadores.forEach(p=>equipos[p.equipo]+=p.puntos);
  const empate=equipos.selva===equipos.sol;
  const ganador=s.modo==='coop'?(s.jefes.todos===0?'todos':null):s.modo==='equipos'?(empate?null:equipos.selva>equipos.sol?'selva':'sol'):(orden[0]?.puntos>0?orden[0].id:null);
  const ganadores=s.jugadores.filter(p=>p.conectado&&(ganador==='todos'||ganador===p.id||(s.modo==='equipos'&&p.equipo===ganador))).map(p=>p.id);
  return {orden:orden.map(p=>p.id),equipos,ganador,ganadores,mvp:{selva:orden.find(p=>p.equipo==='selva')?.id,sol:orden.find(p=>p.equipo==='sol')?.id},grupo:s.jugadores.reduce((a,p)=>a+p.puntos,0)};
}
