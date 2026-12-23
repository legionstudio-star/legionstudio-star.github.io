import * as THREE from './vendor/three.module.min.js';
import { visible,vidaJefe,segundos } from './reglas-red.js';
import { FAUNA,PODERES } from './config.js';
import { datos,guardar } from './datos.js';
import { nombre } from './idioma.js';
import { audio } from './juego.js';
const $=id=>document.getElementById(id);
// Adaptador visual: no asigna puntos, vida ni bajas. Esos datos llegan del anfitrión.
export class MotorRed {
  constructor(motor,sala,actualizar){this.motor=motor;this.sala=sala;this.actualizar=actualizar;this.ultimo=-100;this.fotos=new Set();this.puntos=0;this.pendientes=new Map();motor.limpiar();motor.red=this;}
  get jugador(){return this.sala.estado?.jugadores.find(p=>p.id===this.sala.id);}
  disparar(tocado){
    const j=this.motor,p=this.jugador,t=segundos(this.sala.estado,this.sala.ahora());
    if(j.estado!=='jugando'||!this.sala.conectada||t<0||t>=this.sala.estado.duracion+this.sala.estado.extra||!p||p.vida<=0||t-this.ultimo<(p.rafaga>t?.11:.28))return;
    this.ultimo=t;const e=tocado||j.objetivo();
    audio.efecto('disparo');j.vibrar('disparo');j.animar($('flash'),'agua');j.animar($('mira'),'acierto');
    if(!e&&!p.combo)return;                       // Un fallo sin racha no cambia nada: no gasta red.
    this.sala.accion('golpe',{id:e?.redId??-1,t});
    // Respuesta inmediata en pantalla; si el anfitrión no confirma, el objetivo reaparece.
    if(e&&e.clase!=='animal'){
      j.efecto(e,undefined,e.clase==='poder');
      if(e.clase!=='jefe'){this.pendientes.set(e.redId,t+1.6);j.quitar(e);}else{audio.efecto('impacto');j.vibrar('impacto');}
    }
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
    const lista=this.sala.lista||[],activos=lista.filter(e=>visible(s,p,e,t)&&!(this.pendientes.get(e.id)>t));
    for(const e of [...j.entidades])if(!activos.some(a=>a.id===e.redId))j.quitar(e);
    for(const a of activos){
      let e=j.entidades.find(e=>e.redId===a.id);
      if(!e){
        e=j.crear(a.clase,a.tipo,a.angulo,a.altura);if(!e)continue;
        e.redId=a.id;e.base.set(Math.sin(a.angulo)*8,a.altura*8,-Math.cos(a.angulo)*8);e.fase=a.fase;
      }
      e.edad=Math.max(0,t-a.en);e.sprite.position.copy(e.base);e.sprite.position.y+=Math.sin(e.edad*1.4+e.fase)*.16;
      if(!j.reducir)e.sprite.material.rotation=Math.sin(e.edad*1.6+e.fase)*.07;
      if(e.clase==='jefe'){e.vida=vidaJefe(s,p);e.vidaMax=s.vidaMax;}
    }
    j.puntos=p.puntos;j.racha=p.combo;j.maxRacha=p.maxCombo;j.limpiados=p.limpiados;j.fotos=p.fotos;
    j.escudo=p.escudo;j.cocos=p.cocos;j.rafagaHasta=p.rafaga;j.aliadaHasta=p.aliada;
    if(p.puntos>this.puntos){j.efecto(null,p.puntos-this.puntos);audio.efecto('impacto');j.vibrar('impacto');}this.puntos=p.puntos;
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
    if(j.disparando)this.disparar();
    for(const li of [...$('feed').children])if(Number(li.dataset.hasta)<j.transcurrido)li.remove();
    audio.latido(j.transcurrido);
    if(j.transcurrido-j.ultimoHUD>.08||t<0){j.actualizarHUD();j.ultimoHUD=j.transcurrido;this.actualizar(t,p);}
  }
}
