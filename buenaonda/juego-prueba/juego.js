import * as THREE from './vendor/three.module.min.js';
import { CONFIG, FAUNA, PODERES, BASURA } from './config.js';
import { datos, guardar } from './datos.js';
import { t, nombre } from './idioma.js';
import { arte } from './arte.js';
import { Sonido } from './sonido.js';
import { Armas } from './armas.js';
import { crearMonstruo,animarMonstruo } from './monstruos.js';
import { mover,VIDAS,VUELAN,SUELO } from './movimiento.js';
import { Escaner } from './escaner.js';
const $=id=>document.getElementById(id);
const elegir=a=>a[Math.floor(Math.random()*a.length)];
const colores=['#f4b43a','#c4532f','#cfe5dc','#1f4d3a','#fffaf1'];
export const audio=new Sonido();
export class Juego {
  constructor(){
    this.escena=new THREE.Scene();this.camara=new THREE.PerspectiveCamera(42,1,.1,60);
    try { this.render=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'high-performance'}); }
    catch { throw new Error(t('sinwebgl')); }
    this.render.setPixelRatio(Math.min(devicePixelRatio,1.6));this.render.setClearColor(0x000000,0);
    this.render.outputColorSpace=THREE.SRGBColorSpace;$('escena').append(this.render.domElement);this.render.autoClear=false;
    this.escena.add(new THREE.HemisphereLight('#fff8e6','#4a6b5c',2.1));const sol=new THREE.DirectionalLight('#fff0cf',2.4);sol.position.set(-3,6,4);this.escena.add(sol);
    this.armas=new Armas();this.armas.recargaLista=()=>{audio.efecto('cerrojo');this.actualizarHUD();};this.muriendo=[];this.vida=100;this.avance=0;this.metros=0;this.velocidad=0;this.ritmoPaso=[0,0,9.8];
    this.mira=new THREE.Vector2(0,.04);this.texturas={};this.entidades=[];
    this.estado='inicio';this.giro=false;this.sensorRecibido=false;this.qSensor=new THREE.Quaternion();this.qCentro=new THREE.Quaternion();
    this.euler=new THREE.Euler(0,0,0,'YXZ');this.qPantalla=new THREE.Quaternion();this.qAjuste=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));this.ejeZ=new THREE.Vector3(0,0,1);
    this.yaw=0;this.pitch=0;this.reducir=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.vista=new THREE.Vector3();this.ultimo=performance.now();this.ultimoHUD=0;this.arrastre=null;this.disparando=false;
    this.redimensionar();window.addEventListener('resize',()=>this.redimensionar());
    window.addEventListener('deviceorientation',e=>this.orientar(e),true);window.addEventListener('devicemotion',e=>this.sentirPaso(e),true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pausar();});
    window.addEventListener('pagehide',()=>{this.pausar();this.detenerCamara();});
    window.addEventListener('blur',()=>this.pausar());
    this.render.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.pausar();$('modo-control').textContent=t('sinwebgl');});
    const superficie=$('partida');
    superficie.addEventListener('pointerdown',e=>{
      if(e.target.closest('button,select,input,label,a,dialog,.red-marcador')||this.estado!=='jugando')return;
      this.toque={x:e.clientX,y:e.clientY,en:performance.now()};
      if(!this.giro)this.arrastre={x:e.clientX,y:e.clientY};superficie.setPointerCapture(e.pointerId);
    });
    superficie.addEventListener('pointermove',e=>{
      if(!this.arrastre||this.giro)return;
      this.yaw-=(e.clientX-this.arrastre.x)*.005;this.pitch-= (e.clientY-this.arrastre.y)*.004;
      this.pitch=THREE.MathUtils.clamp(this.pitch,-1.15,1.15);this.arrastre={x:e.clientX,y:e.clientY};
    });
    // Toque corto = disparo al objetivo tocado (o a la mira). Arrastrar solo mueve la vista.
    superficie.addEventListener('pointerup',e=>{
      const q=this.toque;this.toque=null;
      if(q&&performance.now()-q.en<350&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<14)this.disparar(this.objetivoEn(e.clientX,e.clientY));
    });
    const soltar=()=>{this.toque=null;this.arrastre=null;this.disparando=false;};
    window.addEventListener('pointerup',soltar);window.addEventListener('pointercancel',soltar);
    $('disparar').addEventListener('pointerdown',e=>{e.preventDefault();$('disparar').setPointerCapture(e.pointerId);this.disparando=true;this.disparar();});
    $('disparar').addEventListener('click',e=>{if(e.detail===0)this.disparar();});
    $('cambiar-arma').addEventListener('click',()=>this.cambiarArma());$('recargar').addEventListener('click',()=>this.recargar());
    $('fotografiar').addEventListener('click',()=>this.fotografiar());
    $('centrar').addEventListener('click',()=>this.centrar());
    $('pausar').addEventListener('click',()=>this.pausar());
    $('reanudar').addEventListener('click',()=>this.reanudar());
    $('alternar-control').addEventListener('click',()=>this.alternar());
    $('pausa').addEventListener('cancel',e=>{e.preventDefault();this.reanudar();});
    window.addEventListener('keydown',e=>{
      if(this.estado!=='jugando')return;
      if(e.code==='Space'){e.preventDefault();this.disparar();}
      if(e.code==='KeyF')this.fotografiar();if(e.code==='KeyR')this.recargar();if(e.code==='KeyQ')this.cambiarArma();if(e.code==='KeyW')this.paso();
      if(e.code==='Escape'||e.code==='KeyP')this.pausar();
      if(!this.giro){if(e.code==='ArrowLeft')this.yaw+=.13;if(e.code==='ArrowRight')this.yaw-=.13;if(e.code==='ArrowUp')this.pitch=Math.min(1.15,this.pitch+.1);if(e.code==='ArrowDown')this.pitch=Math.max(-1.15,this.pitch-.1);}
    });
    requestAnimationFrame(a=>this.bucle(a));
  }
  async preparar(){
    const tipos=[...Object.keys(FAUNA),'botella','bolsa','pitillo','tapa','lata','zancudo','jefe','dorada',...Object.keys(PODERES)];
    await Promise.all(tipos.map(tipo=>new Promise((resolve,reject)=>{
      const imagen=new Image();imagen.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(imagen,0,0,256,256);const textura=new THREE.CanvasTexture(c);textura.colorSpace=THREE.SRGBColorSpace;this.texturas[tipo]=textura;resolve();};
      let svg=arte(tipo);
      if(PODERES[tipo])svg=svg.replace('>','><circle cx="110" cy="110" r="104" fill="#f4b43a" stroke="#fffaf1" stroke-width="8"/><g transform="translate(16 16) scale(.85)">').replace('</svg>','</g></svg>');
      imagen.onerror=reject;imagen.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    })));
  }
  redimensionar(){this.vertical=innerHeight>innerWidth;$('girar').hidden=!this.vertical;const a=innerWidth/innerHeight;if(this.eraVertical&&!this.vertical)setTimeout(()=>this.centrar(),350);this.eraVertical=this.vertical;this.camara.aspect=a;this.camara.fov=a>1?Math.max(36,2*Math.atan(Math.tan(.66)/a)*57.3):58;this.armas.camara.aspect=a;this.armas.camara.updateProjectionMatrix();this.camara.updateProjectionMatrix();this.render.setSize(innerWidth,innerHeight);}
  orientar(e){
    if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
    const r=THREE.MathUtils.degToRad;
    this.euler.set(r(e.beta),r(e.alpha),-r(e.gamma),'YXZ');this.qSensor.setFromEuler(this.euler).multiply(this.qAjuste);
    this.qPantalla.setFromAxisAngle(this.ejeZ,-r(screen.orientation?.angle??window.orientation??0));this.qSensor.multiply(this.qPantalla);
    if(!this.sensorRecibido){
      this.sensorRecibido=true;this.qCentro.copy(this.qSensor).invert();
      if(this.sensorDeseado&&this.estado==='jugando'){this.giro=true;this.mostrarModo();}
    }
  }
  // Dos picos seguidos con ritmo de caminata = un paso hacia donde mira el celular.
  sentirPaso(e){
    const g=e.accelerationIncludingGravity;if(!g||!Number.isFinite(g.x)||this.estado!=='jugando'||!this.giro)return;
    const m=Math.hypot(g.x,g.y,g.z),ahora=performance.now(),p=this.ritmoPaso;p[2]+=(m-p[2])*.06;const sube=m-p[2]>1.15;
    if(sube&&!p[1]&&ahora-p[0]>280){if(ahora-p[0]<1050)this.paso();p[0]=ahora;}p[1]=sube;
  }
  paso(){if(this.estado==='jugando')this.avance=Math.min(2.1,this.avance+.7);}
  caminar(dt){
    const m=Math.min(this.avance,dt*1.9);this.avance-=m;this.metros+=m;this.velocidad+=((m>0?1:0)-this.velocidad)*Math.min(1,dt*6);
    if(m){this.camara.getWorldDirection(this.vista);const l=Math.hypot(this.vista.x,this.vista.z)||1;this.camara.position.x+=this.vista.x/l*m;this.camara.position.z+=this.vista.z/l*m;}
  }
  cambiarArma(){if(this.estado!=='jugando')return;this.disparando=false;this.armas.cambiar();audio.efecto('cerrojo');this.actualizarHUD();}
  recargar(){if(this.estado==='jugando'&&this.armas.recargar()){audio.efecto('recarga');audio.frase('recarga');this.actualizarHUD();}}
  // Aprieta el gatillo una vez; devuelve true si salió una bala.
  tirar(e){
    let destino=null;if(e){const q=e.sprite.position.clone().project(this.camara);if(q.z<1)destino=new THREE.Vector2(THREE.MathUtils.clamp(q.x,-.9,.9),THREE.MathUtils.clamp(q.y,-.8,.8));}
    const r=this.armas.gatillo(this.rafagaHasta>this.transcurrido,destino);
    if(r==='recarga'){audio.efecto('vacio');audio.efecto('recarga');audio.frase('recarga');this.disparando=false;}
    if(r!=='fuego')return false;
    audio.efecto(this.armas.tipo);this.vibrar(this.armas.tipo);this.animar($('mira'),'acierto');this.coz=this.armas.tipo==='fusil'?.006:.016;return true;
  }
  async iniciar({estacion,stream,sensores,modo='clasico'}){
    this.limpiar();this.modo=modo;this.zonas=[estacion];this.vida=100;this.ultimoDano=-9;this.caidoHasta=0;this.avance=0;this.metros=0;this.velocidad=0;this.coz=0;this.camara.position.set(0,0,0);this.armas.reiniciar();audio.intenso=false;this.diez=false;this.fraseRey=0;this.ultimoAtras=-9;this.estacion=estacion;this.config=CONFIG.estaciones[estacion];
    this.puntos=0;this.racha=0;this.maxRacha=0;this.limpiados=0;this.fotos=0;this.albumNuevo=[];this.dorada=false;
    this.tiempo=modo==='recorrido'?CONFIG.recorrido.inicio:CONFIG.duracion;this.transcurrido=0;this.ultimoHUD=-1;this.proximoEnemigo=.9;this.proximaFauna=7;this.proximoPoder=6;this.indicePoder=0;
    this.listaPoderes=Object.keys(PODERES).sort(()=>Math.random()-.5);this.rafagaHasta=0;this.aliadaHasta=0;this.escudo=0;this.cocos=0;this.relojUsado=false;
    this.proximoAliado=0;this.foco=null;this.enfoque=0;this.lentoHasta=0;this.jefeSalio=false;this.jefeDerrotado=false;
    this.habraDorada=Math.random()<CONFIG.probabilidadDorada;this.doradaSalio=false;this.ultimaMuerte=-10;this.multi=0;
    this.sensorDeseado=sensores;this.giro=sensores&&this.sensorRecibido;this.yaw=0;this.pitch=0;this.camara.quaternion.identity();if(this.sensorRecibido)this.qCentro.copy(this.qSensor).invert();
    this.stream=stream;
    if(stream){$('camara').srcObject=stream;try{await $('camara').play();$('camara').classList.add('activa');}catch{this.detenerCamara();}}
    this.escaner?.cerrar();this.escaner=null;if(modo==='recorrido'&&this.stream)this.escaner=new Escaner($('camara'),x=>this.leerZona(x));
    this.estado='jugando';this.ultimo=performance.now();audio.siguiente=0;audio.paso=0;setTimeout(()=>audio.frase('inicio',true),350);
    $('feed').replaceChildren();$('boss').hidden=true;$('efectos').replaceChildren();$('combo-pop').textContent='';
    $('estacion-hud').textContent=nombre(this.config);this.mostrarModo();
    this.crear('enemigo',elegir(this.config.enemigos),-.2,.02);this.crear('enemigo',elegir(this.config.enemigos),.34,-.1);
    this.crear('animal',elegir(this.config.animales),-.48,.2);this.crear('enemigo',elegir(this.config.enemigos),1.5,0);this.objetivoZona();
    this.actualizarHUD();this.aviso(t('tutorial'));
  }
  mostrarModo(){
    $('modo-control').textContent=(this.stream?'':t('sincamara')+' ')+t(this.giro?'conmovimiento':'sinmovimiento');
    $('alternar-control').textContent=t(this.giro?'manual':'sensores');$('alternar-control').hidden=!this.sensorRecibido;
  }
  alternar(){
    if(this.giro){const e=new THREE.Euler().setFromQuaternion(this.camara.quaternion,'YXZ');this.yaw=e.y;this.pitch=e.x;this.giro=false;}
    else if(this.sensorRecibido){this.qCentro.copy(this.camara.quaternion).multiply(this.qSensor.clone().invert());this.giro=true;}
    this.mostrarModo();
  }
  centrar(){if(this.estado!=='jugando')return;if(this.giro)this.qCentro.copy(this.qSensor).invert();else{this.yaw=0;this.pitch=0;}this.aviso(t('centro'));}
  // El ángulo es relativo a donde mira el jugador, salvo en red, donde todos comparten el mismo norte.
  crear(clase,tipo,angulo,altura,absoluto=false){
    if(this.entidades.length>=(this.red?64:CONFIG.maxObjetivos)){const viejo=this.entidades.find(e=>e.clase!=='jefe'&&e.tipo!=='dorada');if(viejo)this.quitar(viejo);else return null;}
    const vivo=clase==='enemigo'||clase==='jefe';let sprite,modelo=null;
    if(vivo){modelo=crearMonstruo(tipo);sprite=modelo.g;this.escena.add(modelo.sombra);}
    else sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.texturas[tipo],transparent:true,depthWrite:false,alphaTest:.12}));
    this.camara.getWorldDirection(this.vista);const norte=absoluto?0:Math.atan2(this.vista.x,-this.vista.z);
    const a=norte+(angulo??(Math.random()<.4?(Math.random()-.5)*Math.PI*2:(Math.random()-.5)*1.2));
    const tam=clase==='jefe'?1.75:clase==='poder'?1.35:clase==='animal'?1.7:tipo==='zancudo'?.95:.88;
    const e={clase,tipo,sprite,modelo,angulo:a,altura:altura??(Math.random()-.5)*.4,origen:new THREE.Vector3(this.camara.position.x,0,this.camara.position.z),edad:0,vida:VIDAS[tipo]||1,vidaMax:VIDAS[tipo]||1,
      tam,radio:clase==='jefe'?2.1:clase==='animal'?.75:clase==='poder'?.8:1.02,fase:Math.random()*6,ttl:clase==='animal'?16:clase==='poder'?18:Math.max(6.5,11-this.transcurrido*.06),foto:false,embate:false};
    sprite.userData.entidad=e;this.entidades.push(e);this.escena.add(sprite);this.colocar(e,0);return e;
  }
  colocar(e,dt){
    const m=mover(e,e.edad),c=this.camara.position,s=e.sprite;
    // La basura persigue: si caminas, su centro se corre hacia ti.
    if(e.modelo){const k=Math.min(1,dt*(.45+m.ataque*4));e.origen.x+=(c.x-e.origen.x)*k;e.origen.z+=(c.z-e.origen.z)*k;}
    s.position.set(e.origen.x+Math.sin(m.a)*m.r,m.y,e.origen.z-Math.cos(m.a)*m.r);const nace=Math.min(1,.15+e.edad*3);s.scale.setScalar(e.tam*nace);
    if(e.modelo){
      s.rotation.y=Math.atan2(c.x-s.position.x,c.z-s.position.z);e.modelo.golpe=Math.max(0,e.modelo.golpe-dt);animarMonstruo(e.modelo,e.edad,m,e.fase);
      const q=e.modelo.sombra;q.position.set(s.position.x,SUELO+.02,s.position.z);q.scale.setScalar(e.tam*(VUELAN.includes(e.tipo)?.7:1.15)*nace);
    }else if(!this.reducir)s.material.rotation=Math.sin(e.edad*1.6+e.fase)*.07;
    return m;
  }
  quitar(e,muere=false){
    const i=this.entidades.indexOf(e);if(i<0)return;this.entidades.splice(i,1);
    if(e.modelo){this.escena.remove(e.modelo.sombra);if(muere){e.modelo.golpe=.07;e.fin=0;this.muriendo.push(e);}else this.escena.remove(e.sprite);}
    else{this.escena.remove(e.sprite);e.sprite.material.dispose();}
    if(this.foco===e){this.foco=null;this.enfoque=0;}
  }
  animarMuertes(dt){for(const e of [...this.muriendo]){e.fin+=dt;const k=e.fin/.38,s=e.sprite;if(k>=1){this.escena.remove(s);this.muriendo.splice(this.muriendo.indexOf(e),1);continue;}
    e.modelo.golpe-=dt;animarMonstruo(e.modelo,e.edad,{giro:k*2.4,ataque:0},e.fase);s.scale.set(e.tam*(1+k*.7),e.tam*(1-k)*(1+k),e.tam*(1+k*.7));s.position.y+=dt*(2.4-k*7);}}
  objetivoEn(x,y){return this.objetivo(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),1.25);}
  // Puntería por ángulo: más barata que intersectar mallas y con una ayuda pequeña y pareja.
  objetivo(punto=this.mira,ayuda=1){
    this.camara.updateMatrixWorld();const c=this.camara.position,d=(this.rumbo??=new THREE.Vector3()).set(punto.x,punto.y,.5).unproject(this.camara).sub(c).normalize();let mejor=null,cerca=Infinity;
    for(const e of this.entidades){const v=this.vista.copy(e.sprite.position).sub(c),l=v.length();if(l<cerca&&v.dot(d)>0&&v.angleTo(d)<Math.atan(e.radio/l)*(e.clase==='animal'?.85:ayuda)){mejor=e;cerca=l;}}
    return mejor;
  }
  enPantalla(e){this.vista.copy(e.sprite.position).project(this.camara);return this.vista.z<1&&Math.abs(this.vista.x)<.97&&Math.abs(this.vista.y)<.9;}
  proyectar(e){const p=e?e.sprite.position.clone().project(this.camara):new THREE.Vector3(0,.04,0);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};}
  vibrar(tipo){const patrones={disparo:12,fusil:14,pistola:26,impacto:[18,12,24],combo:[25,20,25,20,45],dano:[70,30,70],jefe:[100,40,100],foto:16,poder:[25,15,55]};try{navigator.vibrate?.(patrones[tipo]||15);}catch{/* Safari no tiene vibración. */}}
  animar(el,clase){el.classList.remove(clase);void el.offsetWidth;el.classList.add(clase);}
  efecto(e,puntos,grande=false){
    const p=this.proyectar(e),contenedor=$('efectos');
    const poner=(clase,texto)=>{const n=document.createElement('span');n.className=clase;n.style.left=p.x+'px';n.style.top=p.y+'px';if(texto)n.textContent=texto;contenedor.append(n);n.addEventListener('animationend',()=>n.remove(),{once:true});return n;};
    if(puntos!==undefined)poner('numero',puntos>0?'+'+puntos:String(puntos));
    poner('onda');if(!this.reducir)for(let i=0;i<(grande?18:8)*(this.calidad??1);i++){const g=poner('gota');const a=Math.random()*Math.PI*2,r=35+Math.random()*(grande?150:65);g.style.setProperty('--dx',Math.cos(a)*r+'px');g.style.setProperty('--dy',Math.sin(a)*r+35+'px');g.style.setProperty('--giro',Math.random()*500+'deg');g.style.background=colores[i%colores.length];}
    while(contenedor.children.length>150)contenedor.firstChild.remove();
  }
  aviso(texto){const li=document.createElement('li');li.textContent=texto;li.dataset.hasta=String(this.transcurrido+3.2);$('feed').prepend(li);while($('feed').children.length>3)$('feed').lastChild.remove();}
  pop(texto){$('combo-pop').textContent=texto;this.animar($('combo-pop'),'activo');}
  sumar(n,e){this.puntos+=n;this.efecto(e,n);}
  romper(motivo,penalidad=0){
    if(this.escudo>0&&motivo==='escape'){this.escudo--;this.aviso(t('bloqueado'));audio.efecto('poder');return;}
    if(motivo==='aliado')audio.frase('aliado',true);
    this.racha=0;this.multi=0;this.puntos=Math.max(0,this.puntos-penalidad);this.aviso(t(motivo));
    if(penalidad){this.animar($('flash'),'dano');this.animar($('mundo'),'sacudir');this.vibrar('dano');}audio.efecto('fallo');
  }
  golpear(e,dano=20){
    const cubierto=this.escudo>0;this.romper('escape',25);audio.efecto(cubierto?'poder':'golpe');if(cubierto)return;
    this.vida-=dano;this.ultimoDano=this.transcurrido;this.animar($('garras'),'activa');this.coz=.05;
    if(this.vida<=0){this.vida=0;this.caidoHasta=this.transcurrido+3;this.puntos=Math.max(0,this.puntos-200);this.disparando=false;this.pop(t('caido'));audio.frase('caido',true);}
    else audio.frase('dano');
  }
  // Recorrido: cada QR del hostal es una zona. Llegar a ella da tiempo, munición, escudo y una horda propia.
  leerZona(texto){
    if(this.estado!=='jugando'||this.modo!=='recorrido')return;let k=null;try{k=new URL(texto).searchParams.get('e');}catch{return;}
    if(!Object.hasOwn(CONFIG.estaciones,k)||this.zonas.includes(k))return;
    this.zonas.push(k);this.estacion=k;this.config=CONFIG.estaciones[k];this.tiempo+=CONFIG.recorrido.porZona;this.armas.llenar();this.escudo=3;this.vida=100;this.puntos+=500;
    $('estacion-hud').textContent=nombre(this.config);this.pop(nombre(this.config)+' '+this.zonas.length+'/6');this.aviso(t('zona'));audio.efecto('victoria');audio.frase('zona',true);this.vibrar('poder');this.animar($('flash'),'agua');
    for(let i=0;i<5;i++)this.crear('enemigo',elegir(this.config.enemigos),(i-2)*.45);this.objetivoZona();
  }
  objetivoZona(){
    const caja=$('mision');caja.hidden=this.modo!=='recorrido';if(caja.hidden)return;
    const falta=Object.keys(CONFIG.estaciones).find(k=>!this.zonas.includes(k));caja.textContent=falta?t('mision',{zona:nombre(CONFIG.estaciones[falta]),n:this.zonas.length}):t('misionfinal');
  }

  derrotar(e){
    if(!this.entidades.includes(e))return;
    this.racha++;this.maxRacha=Math.max(this.maxRacha,this.racha);this.limpiados++;
    this.multi=this.transcurrido-this.ultimaMuerte<1.1?this.multi+1:1;this.ultimaMuerte=this.transcurrido;
    const multiplicador=Math.min(5,1+Math.floor(this.racha/3));const puntos=(e.clase==='jefe'?500:100)*multiplicador;
    this.sumar(puntos,e);audio.efecto('muerte');this.vibrar('impacto');this.aviso(nombre(BASURA[e.tipo])+' +'+puntos);
    const hito=this.racha===2?'doble':this.racha===3?'triple':this.racha===5?'cinco':this.racha>0&&this.racha%10===0?'diez':null;
    if(hito){this.pop(t(hito));this.aviso(t(hito)+' ×'+multiplicador);audio.efecto('combo',this.racha);audio.frase(hito);this.vibrar('combo');if(this.racha>=5){this.lentoHasta=this.transcurrido+.55;this.animar($('mundo'),'sacudir');this.efecto(e,undefined,true);}}
    else if(this.multi===2||this.multi===3){this.pop(t(this.multi===2?'doble':'triple'));audio.efecto('combo',this.multi);}
    if(e.clase==='jefe'){this.jefeDerrotado=true;audio.intenso=false;audio.frase('reyfuera',true);$('boss').hidden=true;this.pop(t('reyfuera'));this.aviso(t('reyfuera'));this.efecto(e,undefined,true);audio.efecto('victoria');}
    this.quitar(e,true);if(e.clase==='jefe'&&this.modo==='recorrido'&&this.zonas.length>=6)setTimeout(()=>this.terminar(),1300);
  }
  disparar(tocado){
    if(this.red)return this.red.disparar(tocado);
    if(this.estado!=='jugando'||this.caidoHasta>this.transcurrido)return;
    const e=tocado||this.objetivo();if(!this.tirar(e))return;
    const dano=this.armas.def.dano;
    if(!e){if(!this.armas.def.auto)this.romper('fallo');this.actualizarHUD();return;}  // Con el fusil fallar solo gasta balas.
    if(e.clase==='animal'){this.efecto(e,-75);this.romper('aliado',75);this.disparando=false;return;}
    if(e.clase==='poder'){this.poder(e.tipo,e);this.quitar(e);return;}
    if(this.cocos>0){this.cocos--;const centro=e.sprite.position.clone();for(const otro of [...this.entidades])if((otro.clase==='enemigo'||otro.clase==='jefe')&&otro.sprite.position.distanceTo(centro)<4)this.herir(otro,15,true);}
    else this.herir(e,dano);
    this.actualizarHUD();
  }
  herir(e,dano,grande=false){
    e.vida-=dano;if(e.vida<=0)return this.derrotar(e);
    e.modelo.golpe=.07;e.edad=Math.max(.1,e.edad-(e.clase==='jefe'?0:.12));this.efecto(e,undefined,grande);audio.efecto('impacto');this.vibrar('impacto');
  }
  fotografiar(e=this.objetivo()){
    if(this.red)return this.red.fotografiar(e);
    if(this.estado!=='jugando')return;
    if(!e||e.clase!=='animal'){this.aviso(t('sinfoto'));return;}
    if(e.foto){this.aviso(t('repetida'));return;}
    e.foto=true;this.fotos++;this.sumar(e.tipo==='dorada'?500:180,e);audio.efecto('foto');this.vibrar('foto');this.animar($('flash'),'agua');audio.frase('foto');
    if(e.tipo==='dorada'){this.dorada=true;this.pop(t('doradapremio'));this.aviso(t('doradapremio'));}
    else {if(!datos.album.includes(e.tipo)){datos.album.push(e.tipo);this.albumNuevo.push(e.tipo);guardar();}this.aviso(t('fotohecha')+' · '+nombre(FAUNA[e.tipo]));}
    this.quitar(e);this.actualizarHUD();
  }
  poder(tipo,e){
    audio.efecto('poder');audio.frase('poder');this.vibrar('poder');this.efecto(e,undefined,true);this.pop(nombre(PODERES[tipo]));this.aviso(nombre(PODERES[tipo]));
    if(tipo==='coco')this.cocos+=2;
    if(tipo==='rafaga')this.rafagaHasta=this.transcurrido+6;
    if(tipo==='escudo')this.escudo=3;
    if(tipo==='reloj'&&!this.relojUsado){this.tiempo+=10;this.relojUsado=true;this.aviso(t('reloj'));}
    if(tipo==='aliada'){this.aliadaHasta=this.transcurrido+8;this.proximoAliado=this.transcurrido;}
    if(tipo==='ola'){for(const enemigo of [...this.entidades])if((enemigo.clase==='enemigo'||enemigo.clase==='jefe')&&this.enPantalla(enemigo))this.herir(enemigo,20,true);this.animar($('mundo'),'sacudir');}
  }
  pausar(){if(this.estado!=='jugando')return;this.estado='pausado';this.disparando=false;this.arrastre=null;audio.pausar();this.stream?.getVideoTracks().forEach(t=>t.enabled=false);$('pausa').showModal();}
  reanudar(){if(this.estado!=='pausado')return;$('pausa').close();this.estado='jugando';this.ultimo=performance.now();audio.reanudar();this.stream?.getVideoTracks().forEach(t=>t.enabled=true);}
  detenerCamara(){this.escaner?.cerrar();this.escaner=null;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;$('camara').srcObject=null;$('camara').classList.remove('activa');}
  limpiar(){for(const e of [...this.entidades])this.quitar(e);for(const e of this.muriendo)this.escena.remove(e.sprite);this.muriendo=[];this.disparando=false;}
  abandonar(){this.estado='inicio';$('pausa').close();audio.pausar();this.detenerCamara();this.limpiar();}
  terminar(){
    if(this.estado!=='jugando')return;
    this.estado='final';this.disparando=false;this.detenerCamara();audio.efecto('victoria');audio.frase('victoria',true);
    this.alTerminar?.({puntos:this.puntos,estacion:this.estacion,dorada:this.dorada,limpiados:this.limpiados,fotos:this.fotos,racha:this.maxRacha,albumNuevo:[...this.albumNuevo],jefe:this.jefeDerrotado,zonas:[...this.zonas],metros:Math.round(this.metros)});
  }
  actualizarHUD(){
    $('puntos').textContent=this.puntos.toLocaleString();$('tiempo').textContent=Math.ceil(Math.max(0,this.tiempo));
    $('tiempo').parentElement.classList.toggle('urgente',this.tiempo<=10);$('oleada').textContent=t('oleada')+' '+Math.min(4,1+Math.floor(this.transcurrido/15));
    $('multiplicador').textContent='×'+Math.min(5,1+Math.floor(this.racha/3));$('multiplicador').title=this.racha+' '+t('consecutivo');
    $('racha-actual').textContent=this.racha+' '+t('consecutivo');
    const jefe=this.entidades.find(e=>e.clase==='jefe');if(jefe)$('boss-vida').style.width=Math.max(0,jefe.vida/jefe.vidaMax*100)+'%';
    const ar=this.armas;$('municion').textContent=ar.recargando?'···':ar.municion;$('cargador').textContent='/'+ar.def.cargador;$('nombre-arma').textContent=t(ar.tipo);$('arma').classList.toggle('baja',!ar.recargando&&ar.municion<=ar.def.cargador*.25);
    $('vida-barra').style.width=this.vida+'%';$('vida-caja').classList.toggle('critica',this.vida<=40);$('partida').classList.toggle('caido',this.caidoHasta>this.transcurrido);
    const activos=[];if(this.cocos)activos.push(nombre(PODERES.coco)+' ×'+this.cocos);if(this.escudo)activos.push(t('escudo',{n:this.escudo}));
    for(const [tipo,hasta]of[['rafaga',this.rafagaHasta],['aliada',this.aliadaHasta]])if(hasta>this.transcurrido)activos.push(nombre(PODERES[tipo])+' '+Math.ceil(hasta-this.transcurrido)+'s');
    const clave=activos.join('|');if(clave!==this.claveActivos){this.claveActivos=clave;$('poderes-activos').replaceChildren(...activos.map(texto=>{const s=document.createElement('span');s.textContent=texto;return s;}));}
  }
  avanzar(dt){
    this.transcurrido+=dt;this.tiempo-=dt;if(this.tiempo<=0){this.terminar();return;}
    if(this.giro)this.camara.quaternion.copy(this.qCentro).multiply(this.qSensor);else this.camara.quaternion.setFromEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ'));
    this.caminar(dt);const mov=dt*(this.lentoHasta>this.transcurrido&&!this.reducir?.25:1);
    if(this.vida<=0&&this.transcurrido>=this.caidoHasta){this.vida=100;for(const e of [...this.entidades])if(e.clase==='enemigo')this.quitar(e,true);}
    else if(this.vida>0&&this.vida<100&&this.transcurrido-this.ultimoDano>4)this.vida=Math.min(100,this.vida+dt*7);
    if(!this.diez&&this.tiempo<=10){this.diez=true;audio.frase('diezseg',true);}else if(this.tiempo>12)this.diez=false;
    if(this.transcurrido>=this.proximoEnemigo){this.crear('enemigo',elegir(this.config.enemigos));this.proximoEnemigo=this.transcurrido+Math.max(this.modo==='recorrido'?.85:.65,1.65-this.transcurrido*.018);if(this.transcurrido-(this.ultimaOleada||0)>15||this.transcurrido<this.ultimaOleada){this.ultimaOleada=this.transcurrido;if(this.transcurrido>8)audio.frase('mas');}}
    if(this.transcurrido>=this.proximaFauna){this.crear('animal',elegir(this.config.animales));this.proximaFauna=this.transcurrido+7;}
    if(this.transcurrido>=this.proximoPoder&&this.indicePoder<this.listaPoderes.length){this.crear('poder',this.listaPoderes[this.indicePoder++],(Math.random()-.5)*.65,.06);this.proximoPoder+=8;}
    if(!this.doradaSalio&&this.habraDorada&&this.transcurrido>=24){this.doradaSalio=true;this.crear('animal','dorada',.25,.13);this.aviso(t('dorada'));audio.efecto('poder');}
    if(!this.jefeSalio&&(this.modo==='recorrido'?this.zonas.length>=6||this.tiempo<=18:this.transcurrido>=CONFIG.jefeEn)){this.jefeSalio=true;this.crear('jefe','jefe',0,.03);$('boss').hidden=false;this.pop(t('jefeaviso'));this.aviso(t('jefeaviso'));this.vibrar('jefe');audio.intenso=true;audio.efecto('jefe');audio.frase('jefe',true);this.fraseRey=this.transcurrido+5;}
    for(const e of [...this.entidades]){
      e.edad+=mov;const m=this.colocar(e,mov);
      if(e.clase==='poder'&&Math.hypot(e.sprite.position.x-this.camara.position.x,e.sprite.position.z-this.camara.position.z)<4.2){this.poder(e.tipo,e);this.quitar(e);continue;} // Caminar hasta un poder también lo recoge.
      if(e.clase==='jefe'){
        if(m.ataque>.9&&!e.embate&&this.caidoHasta<=this.transcurrido){e.embate=true;audio.efecto('grunido');this.golpear(e,25);}if(m.ataque<.2)e.embate=false;
        if(this.transcurrido>this.fraseRey){this.fraseRey=this.transcurrido+6;audio.efecto('grunido');audio.frase('rey'+(1+Math.floor(Math.random()*3)));}
      }else if(e.clase==='enemigo'){if(m.ataque>0&&!e.embate){e.embate=true;audio.efecto('grunido');}if(e.edad>e.ttl){if(this.caidoHasta<=this.transcurrido)this.golpear(e);this.quitar(e);}}
      else if(e.edad>e.ttl)this.quitar(e);
    }
    if(this.aliadaHasta>this.transcurrido&&this.transcurrido>=this.proximoAliado){this.proximoAliado=this.transcurrido+.55;const e=this.entidades.find(e=>(e.clase==='enemigo'||e.clase==='jefe')&&this.enPantalla(e));if(e)this.herir(e,4);}
    if(this.disparando&&this.armas.def.auto)this.disparar();
    const foco=this.objetivo();if(foco!==this.foco){this.foco=foco;this.enfoque=0;}
    if(foco?.clase==='animal'){this.enfoque+=dt;if(this.enfoque>=1)this.fotografiar(foco);}else this.enfoque=0;
    $('mira').classList.toggle('aliado',foco?.clase==='animal');$('mira').querySelector('.foto-progreso').style.strokeDashoffset=183*(1-Math.min(1,this.enfoque));
    $('objetivo-nombre').textContent=foco?.clase==='animal'?(foco.tipo==='dorada'?nombre(['Tortuga dorada','Golden turtle']):nombre(FAUNA[foco.tipo])):foco?.clase==='poder'?nombre(PODERES[foco.tipo]):'';
    this.pintarRadar();
    const visible=this.entidades.some(e=>(e.clase==='enemigo'||e.clase==='jefe')&&this.enPantalla(e));
    let direccion='';if(!visible){const e=this.entidades.find(e=>e.clase==='enemigo'||e.clase==='jefe');if(e){const local=e.sprite.position.clone().sub(this.camara.position).applyQuaternion(this.camara.quaternion.clone().invert());if(local.z>0&&this.transcurrido-this.ultimoAtras>7){this.ultimoAtras=this.transcurrido;audio.frase('atras');}direccion=local.z>0?'↶ '+t('atras'):(local.x<0?'‹ ':'')+t('buscar')+(local.x>=0?' ›':'');}}
    $('direccion').textContent=direccion;
    for(const li of $('feed').children)if(Number(li.dataset.hasta)<this.transcurrido)li.remove();
    audio.latido(this.transcurrido);if(this.transcurrido-this.ultimoHUD>.08){this.actualizarHUD();this.ultimoHUD=this.transcurrido;}
  }
  pintarRadar(){
    if(this.transcurrido-(this.ultimoRadar??-1)<.1&&this.transcurrido>=this.ultimoRadar)return;this.ultimoRadar=this.transcurrido;
    const l=$('radar'),c=l.getContext('2d');if(!c?.arc)return;const R=l.width/2;c.clearRect(0,0,l.width,l.width);
    c.fillStyle='#0e211acc';c.beginPath();c.arc(R,R,R-3,0,7);c.fill();c.strokeStyle='#cfe5dc66';c.lineWidth=2;for(const k of[.45,.93]){c.beginPath();c.arc(R,R,R*k,0,7);c.stroke();}
    c.fillStyle='#cfe5dc33';c.beginPath();c.moveTo(R,R);c.arc(R,R,R*.93,-Math.PI/2-.66,-Math.PI/2+.66);c.fill();
    this.camara.getWorldDirection(this.vista);const norte=Math.atan2(this.vista.x,-this.vista.z);
    for(const e of this.entidades){const x=e.sprite.position.x-this.camara.position.x,z=e.sprite.position.z-this.camara.position.z,a=Math.atan2(x,-z)-norte,d=Math.min(.86,Math.hypot(x,z)/15);
      c.fillStyle=e.modelo?'#ff4b33':e.clase==='animal'?'#7be0a0':'#f4b43a';c.beginPath();c.arc(R+Math.sin(a)*d*R,R-Math.cos(a)*d*R,e.clase==='jefe'?11:e.modelo?6.5:5,0,7);c.fill();}
    c.fillStyle='#fffaf1';c.beginPath();c.moveTo(R,R-9);c.lineTo(R+7,R+7);c.lineTo(R-7,R+7);c.fill();$('metros').textContent=Math.round(this.metros)+' m';
  }
  pintar(dt){
    this.armas.avanzar(dt,this.velocidad);this.animarMuertes(dt);
    if(this.coz>.0005){this.camara.rotateX(this.coz);this.coz*=Math.exp(-dt*14);} // Culatazo: solo visual, no mueve la puntería guardada.
    this.render.clear();this.render.render(this.escena,this.camara);this.render.clearDepth();this.render.render(this.armas.escena,this.armas.camara);
  }
  // Calidad adaptable: si el celular baja de ~48 cuadros por segundo, reduce resolución y partículas por pasos.
  medir(dt){
    if(dt>.09)return;
    this.sumaDt=(this.sumaDt||0)+dt;this.cuadros=(this.cuadros||0)+1;
    if(this.sumaDt<2)return;
    const media=this.sumaDt/this.cuadros;this.sumaDt=this.cuadros=0;
    if(media>.021&&(this.calidad??1)>.4){
      this.calidad=(this.calidad??1)-.3;
      this.render.setPixelRatio(Math.max(.8,Math.min(devicePixelRatio,1.6)*this.calidad));this.redimensionar();
    }
  }
  bucle(ahora){
    const dt=Math.min(.1,(ahora-this.ultimo)/1000);this.ultimo=ahora;if(this.estado==='jugando')this.medir(dt);
    if(this.red&&['jugando','pausado'].includes(this.estado)){this.red.avanzar(dt);this.pintarRadar();this.pintar(dt);}
    else if(this.estado==='jugando'&&!this.vertical){this.avanzar(dt);if(this.estado==='jugando')this.pintar(dt);}
    requestAnimationFrame(a=>this.bucle(a));
  }
}
export let juego;
export async function prepararJuego(){if(!juego){juego=new Juego();await juego.preparar();}return juego;}
