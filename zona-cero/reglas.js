// Reglas compartidas. Solo el anfitrión las aplica; en solitario las aplica el propio celular.
import { ARMAS,CUCHILLO,MODOS,UNIFORMES,RACHAS,REGLAS,CAJAS } from './config.js';
export const DURACIONES=[3,5,10];
export function nuevoJugador(id,nombre,orden=0,uniforme='negro',look=''){
  return{id,nombre:String(nombre||'Soldado').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,14)||'Soldado',orden,uniforme:Object.hasOwn(UNIFORMES,uniforme)?uniforme:'negro',look:String(look||'').slice(0,140),equipo:orden%2?'bravo':'alfa',conectado:true,...limpio()};
}
const limpio=()=>({vida:REGLAS.vida,placas:REGLAS.chaleco,vivo:true,bajas:0,muertes:0,puntos:0,racha:0,mejor:0,cabezas:0,listas:[],caidoEn:0,inmune:0,ultGolpe:-9,ultDano:-9,ultCaja:-9,doble:0,furia:0,escudos:0,escudo:0,escudoHasta:0,huye:0,ultHuida:-99,fuego:-9,ultGran:-9,hielos:REGLAS.hielos,muro:0,muroHasta:0,ultHielo:-9,ultBaja:null});
export function crearEstado(host,modo='royale',minutos=5){
  return{version:6,host,mandato:0,fase:'lobby',modo:MODOS[modo]?modo:'royale',minutos:DURACIONES.includes(minutos)?minutos:5,jugadores:[],revision:0,partida:'',inicio:0,ronda:0,oleada:0,faltan:0,pausaHasta:0,bots:0,solo:false,eventos:[],eventoId:0,resultados:null};
}
export function evento(s,tipo,d={}){s.eventos.push({n:++s.eventoId,tipo,...d});s.eventos=s.eventos.slice(-24);}
export const seg=(s,ahora)=>(ahora-s.inicio)/1000;
export const rival=(s,p,q)=>p.id!==q.id&&s.modo!=='horda'&&(s.modo!=='equipos'||p.equipo!==q.equipo);
export const gasDe=(s,t)=>s.modo==='royale'&&t>REGLAS.gasEn?1+Math.floor((t-REGLAS.gasEn)/REGLAS.gasPaso):0;
// Parte del daño que conserva la bala a esa distancia.
export const alcance=(w,d)=>!(d>w.ef)?1:d>w.max?0:1-.65*(d-w.ef)/(w.max-w.ef);
export function comenzarRonda(s,ahora,id){
  const vivos=s.jugadores.filter(p=>p.conectado);
  if(s.fase!=='lobby'||(!s.solo&&s.modo!=='horda'&&vivos.length<2))return false;
  if(s.modo==='equipos'&&!['alfa','bravo'].every(e=>vivos.some(p=>p.equipo===e)))return false;
  s.jugadores=vivos.map(p=>({...p,...limpio()}));
  Object.assign(s,{fase:'jugando',partida:id,ronda:s.ronda+1,inicio:ahora+4000,eventos:[],eventoId:0,resultados:null,bots:s.solo&&s.modo==='royale'?REGLAS.botsRoyale:0,oleada:0,faltan:0,pausaHasta:0,tick:0});
  if(s.modo==='horda')nuevaOleada(s);return true;
}
// Cómo son los soldados de cada oleada: más vida, más rápidos, mejor puntería, más daño y más al tiempo.
export function dificultad(o){return{vida:Math.round(74+o*16+Math.max(0,o-6)*14),vel:Math.min(5.2,2.5+o*.22),punta:Math.min(.95,.4+o*.05),espera:Math.max(.4,1.3-o*.09),dano:1+(o-1)*.1,juntos:Math.min(8,2+Math.ceil(o*.7)),corredor:o<3?0:Math.min(.45,.2+(o-3)*.04),blindado:o<5?0:Math.min(.35,.15+(o-5)*.03),jefe:o%5===0};}
function nuevaOleada(s){s.oleada++;s.faltan=(4+s.oleada*2)*Math.max(1,Math.ceil(s.jugadores.filter(p=>p.conectado).length*.75));for(const p of s.jugadores)if(!p.vivo)revivir(p,0);evento(s,'oleada',{num:s.oleada});}
function revivir(p,t){p.vivo=true;p.vida=REGLAS.vida;p.placas=REGLAS.chaleco;p.inmune=t+REGLAS.inmune;p.caidoEn=0;p.escudo=0;p.escudoHasta=0;p.hielos=Math.max(p.hielos,REGLAS.hielos);p.muro=0;p.muroHasta=0;p.huye=0;p.ultHuida=-99;}
function sumarBaja(s,p,cab){
  p.bajas++;p.racha++;p.mejor=Math.max(p.mejor,p.racha);p.puntos+=100+(cab?50:0);if(cab)p.cabezas++;if(p.vivo)p.vida=Math.min(REGLAS.vida,p.vida+20);
  for(const [k,r]of Object.entries(RACHAS))if(p.racha%7===r.en%7&&p.racha>=r.en&&!p.listas.includes(k)){p.listas.push(k);evento(s,'premio',{de:p.id,r:k});}
}
export function herir(s,q,dano,t,p=null,d={}){
  if(!q.vivo)return false;if(t<q.inmune){if(p)evento(s,'protegido',{de:p.id,a:q.id});return false;}
  // La pared de hielo recibe todo mientras siga en pie. Con soldados (sin tirador) la tapa el propio mapa.
  if(p&&q.muro>0&&t<q.muroHasta){q.muro=Math.max(0,q.muro-dano);evento(s,'golpe',{de:p.id,a:q.id,hielo:true,x:dano});if(!q.muro)evento(s,'hieloroto',{de:q.id,por:p.id});return true;}
  if(t<q.huye)dano=Math.max(1,Math.round(dano*.35));
  const total=dano,previo=p&&{a:q.id,t,puntos:p.puntos,cabezas:p.cabezas,racha:p.racha,mejor:p.mejor,listas:[...p.listas],suya:{racha:q.racha,listas:[...q.listas],placas:q.placas}};
  // Orden: escudo temporal, chaleco y por último la vida.
  const burbuja=t<q.escudoHasta?Math.min(q.escudo,dano):0;q.escudo-=burbuja;dano-=burbuja;if(burbuja&&!q.escudo)evento(s,'escudoroto',{de:q.id});
  const escudo=Math.min(q.placas,dano);q.placas-=escudo;q.vida=Math.max(0,q.vida-(dano-escudo));q.ultDano=t;
  if(p)evento(s,'golpe',{de:p.id,a:q.id,cab:!!d.cab,placa:escudo>0&&q.vida>0,burbuja:burbuja>0,x:total});
  if(q.vida<=0){q.vivo=false;q.caidoEn=t;q.muertes++;q.racha=0;q.listas=[];evento(s,'baja',{de:p?.id||null,a:q.id,cab:!!d.cab,arma:d.arma||null,dist:d.dist||0});if(p){sumarBaja(s,p,d.cab);p.ultBaja={...previo,m:q.muertes,puntos:p.puntos-previo.puntos,cabezas:p.cabezas-previo.cabezas,premios:p.listas.filter(r=>!previo.listas.includes(r))};}}
  return true;
}
// "No era él": quien disparó reconoce que la cámara se equivocó. La baja se borra y la persona vuelve con toda la vida.
function corregir(s,p,a,t){
  const b=p.ultBaja,q=s.jugadores.find(q=>q.id===a.a);if(!b||!q||s.modo==='horda'||b.a!==a.a||t-b.t>REGLAS.corregir)return false;p.ultBaja=null;
  p.bajas--;p.puntos-=b.puntos;p.cabezas-=b.cabezas;p.racha=Math.max(0,p.racha-1);if(p.mejor===b.racha+1)p.mejor=b.mejor;p.listas=p.listas.filter(r=>!b.premios.includes(r));
  q.muertes--;if(!q.vivo&&q.muertes===b.m-1){Object.assign(q,{vivo:true,vida:REGLAS.vida,placas:b.suya.placas,racha:b.suya.racha,listas:b.suya.listas,caidoEn:0,inmune:t+REGLAS.inmune});}
  evento(s,'corregida',{de:p.id,a:q.id});return true;
}
export function aplicarAccion(s,a,ahora){
  const p=s.jugadores.find(p=>p.id===a.de),t=seg(s,ahora);
  if(s.fase!=='jugando'||a.partida!==s.partida||!p?.conectado||t<0)return false;
  if(a.tipo==='corregir')return corregir(s,p,a,t);
  if(!p.vivo)return false; // Quien ya cayó no puede llevarse a nadie: una baja es una sola baja.
  if(a.tipo==='golpe'){
    if(t<p.huye&&t>p.ultHuida+.4)return false; // Quien huye no dispara.
    const q=s.jugadores.find(q=>q.id===a.a),w=a.arma==='cuchillo'?CUCHILLO:ARMAS[a.arma],granada=a.arma==='granada';
    if(!q?.conectado||!q.vivo||!rival(s,p,q)||(!w&&!granada)||!Number.isInteger(a.n)||a.n<1||a.n>6)return false;
    if(Number.isInteger(a.m)&&a.m!==q.muertes)return false; // El tiro era para su vida anterior.
    if(p.ultBaja&&p.ultBaja.a!==q.id&&t-p.ultBaja.t<REGLAS.entreBajas)return false; // Los tiros que sobraron de una baja no tumban al de al lado.
    // La cantidad de impactos no puede superar la cadencia real del arma.
    // Se admite que varios lleguen juntos: el internet del celular los atrasa y los suelta de golpe.
    if(granada){if(t-p.ultGran<1)return false;p.ultGran=t;}else{const f=Math.max(p.fuego,t-3)+a.n*w.cad*.8;if(f>t+.1)return false;p.fuego=f;}
    const dist=Math.max(0,Number(a.dist)||0),base=granada?80:w.dano*REGLAS.danoAmigos*a.n*(a.cab?w.cab:1)*alcance(w,dist);if(base<=0)return false;
    return herir(s,q,Math.round(base*(p.doble>t||p.furia>t?2:1)),t,p,{cab:a.cab,arma:a.arma,dist:Math.round(dist)});
  }
  if(a.tipo==='dano'){if(!Number.isInteger(a.n)||a.n<1||a.n>80)return false;return herir(s,p,a.n,t);}
  if(a.tipo==='bot'){
    if(!(s.modo==='horda'||s.bots>0)||t-p.ultGolpe<.03)return false;p.ultGolpe=t;sumarBaja(s,p,!!a.cab);
    if(s.modo==='horda'){if(s.faltan>0&&--s.faltan===0){s.pausaHasta=t+8;for(const q of s.jugadores)if(q.conectado){q.hielos=Math.min(REGLAS.hielosMax,q.hielos+1);q.placas=Math.max(q.placas,REGLAS.chaleco);}evento(s,'despejado',{num:s.oleada});}}else s.bots--;
    evento(s,'bot',{de:p.id,cab:!!a.cab,arma:a.arma});return true;
  }
  if(a.tipo==='caja'){
    if(!CAJAS[a.que]||t-p.ultCaja<.8)return false;p.ultCaja=t;
    if(a.que==='botiquin')p.vida=REGLAS.vida;if(a.que==='chaleco')p.placas=REGLAS.chalecoMax;if(a.que==='doble')p.doble=t+15;if(a.que==='hielo')p.hielos=Math.min(REGLAS.hielosMax,p.hielos+2);if(a.que==='escudo')p.escudos=Math.min(REGLAS.escudosMax,p.escudos+1);evento(s,'caja',{de:p.id,que:a.que});return true;
  }
  if(a.tipo==='escudo'){if(!p.escudos||t<p.escudoHasta&&p.escudo>0)return false;p.escudos--;p.escudo=REGLAS.escudo;p.escudoHasta=t+REGLAS.escudoDura;evento(s,'escudo',{de:p.id});return true;}
  if(a.tipo==='hielo'){if(!p.hielos||t-p.ultHielo<1)return false;p.hielos--;p.ultHielo=t;p.muro=REGLAS.muro;p.muroHasta=t+REGLAS.muroDura;evento(s,'hielo',{de:p.id});return true;}
  if(a.tipo==='huir'){if(t-p.ultHuida<REGLAS.huidaEspera)return false;p.ultHuida=t;p.huye=t+REGLAS.huida;evento(s,'huye',{de:p.id});return true;}
  if(a.tipo==='racha'){
    const i=p.listas.indexOf(a.r);if(i<0)return false;p.listas.splice(i,1);evento(s,'racha',{de:p.id,r:a.r});
    if(a.r==='furia')p.furia=t+10;
    if(a.r==='aereo')for(const q of s.jugadores)if(q.conectado&&q.vivo&&rival(s,p,q)){const x=Math.min(45,Math.ceil(q.vida+q.placas+(t<q.escudoHasta?q.escudo:0))-10);if(x>0)herir(s,q,x,t,p,{arma:'aereo'});} // Hiere a todos pero no mata a nadie.
    return true;
  }
  return false;
}
export function avanzarEstado(s,ahora){
  if(s.fase!=='jugando')return false;const t=seg(s,ahora);if(t<0)return false;
  const dt=Math.min(1,Math.max(0,t-(s.tick||0)));s.tick=t;const gas=gasDe(s,t),con=s.jugadores.filter(p=>p.conectado);
  for(const p of con){
    if(p.vivo){
      if(gas&&t>=p.inmune){p.vida=Math.max(0,p.vida-gas*dt);if(p.vida<=0)herir(s,p,p.placas+1,t,null,{arma:'gas'});}
      else if(t-p.ultDano>5&&p.vida<REGLAS.vida)p.vida=Math.min(REGLAS.vida,p.vida+14*dt);
    }else if(['equipos','libre'].includes(s.modo)&&t-p.caidoEn>=REGLAS.reaparece){revivir(p,t);evento(s,'vuelve',{de:p.id});}
  }
  if(s.modo==='horda'&&s.faltan<=0&&s.pausaHasta&&t>=s.pausaHasta){s.pausaHasta=0;nuevaOleada(s);}
  const vivos=con.filter(p=>p.vivo);let fin=false;
  if(s.modo==='royale')fin=s.solo?!vivos.length||s.bots<=0:vivos.length<=1;else if(s.modo==='horda')fin=!vivos.length;else fin=t>=s.minutos*60;
  if(fin){s.fase='final';s.resultados=resultados(s,t);}return fin;
}
export function resultados(s,t){
  const muerte=p=>p.vivo?1e9:p.caidoEn,o=[...s.jugadores].sort((a,b)=>(s.modo==='royale'?muerte(b)-muerte(a):0)||b.puntos-a.puntos||a.orden-b.orden);
  const eq={alfa:0,bravo:0};s.jugadores.forEach(p=>eq[p.equipo]+=p.bajas);let g=[];
  if(s.modo==='equipos'){if(eq.alfa!==eq.bravo){const w=eq.alfa>eq.bravo?'alfa':'bravo';g=s.jugadores.filter(p=>p.equipo===w).map(p=>p.id);}}
  else if(s.modo==='horda')g=[];else if(s.solo)g=o[0]?.vivo?[o[0].id]:[];else if(o[0]&&(s.modo==='royale'?o[0].vivo:o[0].bajas>0))g=[o[0].id];
  return{orden:o.map(p=>p.id),equipos:eq,ganadores:g,oleada:s.oleada,tiempo:Math.round(t)};
}
