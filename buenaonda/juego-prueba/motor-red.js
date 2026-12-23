import * as THREE from './vendor/three.module.min.js';
import { visible,vidaJefe,segundos } from './reglas-red.js';
import { FAUNA,PODERES } from './config.js';
import { datos,guardar } from './datos.js';
import { nombre,t as t2 } from './idioma.js';
import { audio } from './juego.js';
const $=id=>document.getElementById(id);
// Adaptador visual: no asigna puntos, vida ni bajas. Esos datos llegan del anfitrión.
export class MotorRed {
  constructor(motor,sala,actualizar){this.motor=motor;this.sala=sala;this.actualizar=actualizar;this.ultimo=-100;this.fotos=new Set();this.puntos=0;this.pendientes=new Map();motor.limpiar();motor.red=this;}
  get jugador(){return this.sala.estado?.jugadores.find(p=>p.id===this.sala.id);}
  disparar(tocado){
    const j=this.motor,s=this.sala.estado,p=this.jugador,t=segundos(s,this.sala.ahora());
    if(j.estado!=='jugando'||!this.sala.conectada||t<0||t>=s.duracion+s.extra||!p||p.vida<=0)return;
    const e=tocado||j.objetivo();if(!j.tirar(e))return;const def=j.armas.def;j.actualizarHUD();
    if(!e){if(!def.auto&&p.combo)this.sala.accion('golpe',{id:-1,t});return;}
    if(e.clase==='animal'){j.disparando=false;audio.frase('aliado',true);this.sala.accion('golpe',{id:e.redId,t});return;}
    // La resistencia de la basura se lleva en cada celular; al anfitrión solo llega el golpe final. El Rey recibe daño agrupado.
    if(e.clase==='jefe'){this.danoRey=(this.danoRey||0)+def.dano;this.idRey=e.redId;}
    else if(e.clase==='enemigo'&&!p.cocos&&(e.vida-=def.dano)>0){e.modelo.golpe=.07;j.efecto(e);audio.efecto('impacto');j.vibrar('impacto');return;}
    if(e.clase==='jefe'){e.modelo.golpe=.07;j.efecto(e);audio.efecto('impacto');j.vibrar('impacto');return;}
    this.sala.accion('golpe',{id:e.redId,t});
    // Respuesta inmediata en pantalla; si el anfitrión no confirma, el objetivo reaparece.
    j.efecto(e,undefined,e.clase==='poder');audio.efecto(e.clase==='poder'?'poder':'muerte');if(e.clase==='poder')audio.frase('poder');
    this.pendientes.set(e.redId,t+1.6);j.quitar(e,true);
  }
  fotografiar(e=this.motor.objetivo()){
    const t=segundos(this.sala.estado,this.sala.ahora());
    if(this.motor.estado!=='jugando'||!this.jugador?.vida||e?.clase!=='animal'||t-this.ultimo<.3)return;
    this.ultimo=t;this.sala.accion('golpe',{id:e.redId,foto:true,t});
  }
  avanzar(dt){
    const j=this.motor,s=this.sala.estado,p=this.jugador;if(!p||s.fase!=='jugando')return;
    const t=segundos(s,this.sala.ahora());j.transcurrido=Math.max(0,t);j.tiempo=Math.max(0,s.duracion+s.extra-t);
    if(j.giro)j.camara.quaternion.copy(j.qCentro).multiply(j.qSensor);
    else j.camara.quaternion.setFromEuler(new THREE.Euler(j.pitch,j.yaw,0,'YXZ'));
    j.caminar(dt);
    if(this.danoRey&&t-(this.ultimoRey||-1)>=.25){this.ultimoRey=t;this.sala.accion('golpe',{id:this.idRey,t,n:Math.min(8,this.danoRey)});this.danoRey=0;}
    if(this.fraseRey&&t>this.fraseRey&&vidaJefe(s,p)>0){this.fraseRey=t+6;audio.frase('rey'+(1+Math.floor(Math.random()*3)));}
    const lista=this.sala.lista||[],activos=lista.filter(e=>visible(s,p,e,t)&&!(this.pendientes.get(e.id)>t));
    for(const e of [...j.entidades])if(!activos.some(a=>a.id===e.redId))j.quitar(e);
    for(const a of activos){
      let e=j.entidades.find(e=>e.redId===a.id);
      if(!e){
        e=j.crear(a.clase,a.tipo,a.angulo,a.altura,true);if(!e)continue;
        e.redId=a.id;e.fase=a.fase;e.ttl=a.ttl;
        if(a.clase==='jefe'){j.pop(t2('jefeaviso'));audio.intenso=true;audio.efecto('jefe');audio.frase('jefe',true);this.fraseRey=t+5;}
      }
      e.edad=Math.max(0,t-a.en);j.colocar(e,dt);
      if(e.clase==='jefe'){e.vida=vidaJefe(s,p);e.vidaMax=s.vidaMax;}
    }
    if(this.vidaAntes!==undefined&&p.vida<this.vidaAntes){audio.efecto('golpe');j.vibrar('dano');j.animar($('garras'),'activa');j.animar($('flash'),'dano');j.coz=.05;audio.frase(p.vida?'dano':'caido',!p.vida);}this.vidaAntes=p.vida;j.vida=p.vida*20;
    if(p.combo>j.racha){const k=p.combo===2?'doble':p.combo===3?'triple':p.combo===5?'cinco':p.combo%10===0?'diez':null;if(k){j.pop(t2(k));audio.efecto('combo',p.combo);audio.frase(k);j.vibrar('combo');}}
    if(!this.diez&&j.tiempo<=10&&t>5){this.diez=true;audio.frase('diezseg',true);}
    j.puntos=p.puntos;j.racha=p.combo;j.maxRacha=p.maxCombo;j.limpiados=p.limpiados;j.fotos=p.fotos;
    j.escudo=p.escudo;j.cocos=p.cocos;j.rafagaHasta=p.rafaga;j.aliadaHasta=p.aliada;
    if(p.puntos>this.puntos){j.efecto(null,p.puntos-this.puntos);}this.puntos=p.puntos;
    for(const id of p.fotosIds)if(!this.fotos.has(id)){
      this.fotos.add(id);const e=lista.find(e=>e.id===id);
      if(e&&Object.hasOwn(FAUNA,e.tipo)&&!datos.album.includes(e.tipo)){datos.album.push(e.tipo);guardar();}
      j.vibrar('foto');audio.efecto('foto');
    }
    $('boss').hidden=!activos.some(e=>e.clase==='jefe');
    const foco=j.objetivo();if(foco!==j.foco){j.foco=foco;j.enfoque=0;}
    if(j.estado==='jugando'&&p.vida>0&&foco?.clase==='animal'){j.enfoque+=dt;if(j.enfoque>=1)this.fotografiar(foco);}else j.enfoque=0;
    $('mira').classList.toggle('aliado',foco?.clase==='animal');$('mira').querySelector('.foto-progreso').style.strokeDashoffset=183*(1-Math.min(1,j.enfoque));
    $('objetivo-nombre').textContent=foco?.clase==='animal'?nombre(FAUNA[foco.tipo]):foco?.clase==='poder'?nombre(PODERES[foco.tipo]):'';
    $('direccion').textContent='';
    if(j.disparando&&j.armas.def.auto)this.disparar();
    for(const li of [...$('feed').children])if(Number(li.dataset.hasta)<j.transcurrido)li.remove();
    audio.latido(j.transcurrido);
    if(j.transcurrido-j.ultimoHUD>.08||t<0){j.actualizarHUD();j.ultimoHUD=j.transcurrido;this.actualizar(t,p);}
  }
}
