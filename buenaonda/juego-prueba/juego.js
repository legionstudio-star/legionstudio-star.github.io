import * as THREE from './vendor/three.module.min.js';
import { CONFIG, FAUNA, PODERES, BASURA } from './config.js';
import { datos, guardar } from './datos.js';
import { t, nombre } from './idioma.js';
import { arte } from './arte.js';
import { Sonido } from './sonido.js';
const $=id=>document.getElementById(id);
const elegir=a=>a[Math.floor(Math.random()*a.length)];
const colores=['#f4b43a','#c4532f','#cfe5dc','#1f4d3a','#fffaf1'];
export const audio=new Sonido();
export class Juego {
  constructor(){
    this.escena=new THREE.Scene();this.camara=new THREE.PerspectiveCamera(65,1,.1,60);
    try { this.render=new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'high-performance'}); }
    catch { throw new Error(t('sinwebgl')); }
    this.render.setPixelRatio(Math.min(devicePixelRatio,1.6));this.render.setClearColor(0x000000,0);
    this.render.outputColorSpace=THREE.SRGBColorSpace;$('escena').append(this.render.domElement);
    this.rayo=new THREE.Raycaster();this.mira=new THREE.Vector2(0,.04);this.texturas={};this.entidades=[];
    this.estado='inicio';this.giro=false;this.sensorRecibido=false;this.qSensor=new THREE.Quaternion();this.qCentro=new THREE.Quaternion();
    this.euler=new THREE.Euler(0,0,0,'YXZ');this.qPantalla=new THREE.Quaternion();this.qAjuste=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));this.ejeZ=new THREE.Vector3(0,0,1);
    this.yaw=0;this.pitch=0;this.reducir=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.vista=new THREE.Vector3();this.ultimo=performance.now();this.ultimoHUD=0;this.arrastre=null;this.disparando=false;
    this.redimensionar();window.addEventListener('resize',()=>this.redimensionar());
    window.addEventListener('deviceorientation',e=>this.orientar(e),true);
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
    $('fotografiar').addEventListener('click',()=>this.fotografiar());
    $('centrar').addEventListener('click',()=>this.centrar());
    $('pausar').addEventListener('click',()=>this.pausar());
    $('reanudar').addEventListener('click',()=>this.reanudar());
    $('alternar-control').addEventListener('click',()=>this.alternar());
    $('pausa').addEventListener('cancel',e=>{e.preventDefault();this.reanudar();});
    window.addEventListener('keydown',e=>{
      if(this.estado!=='jugando')return;
      if(e.code==='Space'){e.preventDefault();this.disparar();}
      if(e.code==='KeyF')this.fotografiar();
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
  redimensionar(){this.camara.aspect=innerWidth/innerHeight;this.camara.updateProjectionMatrix();this.render.setSize(innerWidth,innerHeight);}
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
  async iniciar({estacion,stream,sensores}){
    this.limpiar();this.estacion=estacion;this.config=CONFIG.estaciones[estacion];
    this.puntos=0;this.racha=0;this.maxRacha=0;this.limpiados=0;this.fotos=0;this.albumNuevo=[];this.dorada=false;
    this.tiempo=CONFIG.duracion;this.transcurrido=0;this.ultimoHUD=-1;this.proximoEnemigo=.9;this.proximaFauna=7;this.proximoPoder=6;this.indicePoder=0;
    this.listaPoderes=Object.keys(PODERES).sort(()=>Math.random()-.5);this.rafagaHasta=0;this.aliadaHasta=0;this.escudo=0;this.cocos=0;this.relojUsado=false;
    this.proximoAliado=0;this.ultimoTiro=-10;this.foco=null;this.enfoque=0;this.lentoHasta=0;this.jefeSalio=false;this.jefeDerrotado=false;
    this.habraDorada=Math.random()<CONFIG.probabilidadDorada;this.doradaSalio=false;this.ultimaMuerte=-10;this.multi=0;
    this.sensorDeseado=sensores;this.giro=sensores&&this.sensorRecibido;this.yaw=0;this.pitch=0;this.camara.quaternion.identity();if(this.sensorRecibido)this.qCentro.copy(this.qSensor).invert();
    this.stream=stream;
    if(stream){$('camara').srcObject=stream;try{await $('camara').play();$('camara').classList.add('activa');}catch{this.detenerCamara();}}
    this.estado='jugando';this.ultimo=performance.now();audio.siguiente=0;audio.paso=0;
    $('feed').replaceChildren();$('boss').hidden=true;$('efectos').replaceChildren();$('combo-pop').textContent='';
    $('estacion-hud').textContent=nombre(this.config);this.mostrarModo();
    this.crear('enemigo',elegir(this.config.enemigos),-.2,.02);this.crear('enemigo',elegir(this.config.enemigos),.34,-.1);
    this.crear('animal',elegir(this.config.animales),-.48,.2);this.crear('enemigo',elegir(this.config.enemigos),1.5,0);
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
  crear(clase,tipo,angulo,altura){
    if(this.entidades.length>=(this.red?64:CONFIG.maxObjetivos)){const viejo=this.entidades.find(e=>e.clase!=='jefe'&&e.tipo!=='dorada');if(viejo)this.quitar(viejo);else return null;}
    const material=new THREE.SpriteMaterial({map:this.texturas[tipo],transparent:true,depthWrite:false,alphaTest:.12});
    const sprite=new THREE.Sprite(material);const a=angulo??(Math.random()<.25?(Math.random()-.5)*Math.PI*2:(Math.random()-.5)*1.35);
    const y=altura??(Math.random()-.5)*.65;const pos=new THREE.Vector3(Math.sin(a)*8,y*8,-Math.cos(a)*8).applyQuaternion(this.camara.quaternion);
    sprite.position.copy(pos);const tam=clase==='jefe'?3.5:clase==='poder'?1.55:1.8;sprite.scale.setScalar(tam);
    const entidad={clase,tipo,sprite,base:pos.clone(),edad:0,vida:clase==='jefe'?18:1,tam,fase:Math.random()*6,ttl:clase==='animal'?16:clase==='poder'?18:Math.max(9,17-this.transcurrido*.09),foto:false};
    sprite.userData.entidad=entidad;this.entidades.push(entidad);this.escena.add(sprite);return entidad;
  }
  quitar(e){const i=this.entidades.indexOf(e);if(i<0)return;this.entidades.splice(i,1);this.escena.remove(e.sprite);e.sprite.material.dispose();if(this.foco===e){this.foco=null;this.enfoque=0;}}
  objetivoEn(x,y){return this.objetivo(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2));}
  objetivo(punto=this.mira){this.camara.updateMatrixWorld();this.escena.updateMatrixWorld(true);this.rayo.setFromCamera(punto,this.camara);const hits=this.rayo.intersectObjects(this.entidades.map(e=>e.sprite));return hits[0]?.object.userData.entidad||null;}
  enPantalla(e){this.vista.copy(e.sprite.position).project(this.camara);return this.vista.z<1&&Math.abs(this.vista.x)<.97&&Math.abs(this.vista.y)<.9;}
  proyectar(e){const p=e?e.sprite.position.clone().project(this.camara):new THREE.Vector3(0,.04,0);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};}
  vibrar(tipo){const patrones={disparo:12,impacto:[18,12,24],combo:[25,20,25,20,45],dano:[70,30,70],jefe:[100,40,100],foto:16,poder:[25,15,55]};try{navigator.vibrate?.(patrones[tipo]||15);}catch{/* Safari no tiene vibración. */}}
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
    this.racha=0;this.multi=0;this.puntos=Math.max(0,this.puntos-penalidad);this.aviso(t(motivo));
    if(penalidad){this.animar($('flash'),'dano');this.animar($('mundo'),'sacudir');this.vibrar('dano');}audio.efecto('fallo');
  }
  derrotar(e){
    if(!this.entidades.includes(e))return;
    this.racha++;this.maxRacha=Math.max(this.maxRacha,this.racha);this.limpiados++;
    this.multi=this.transcurrido-this.ultimaMuerte<1.1?this.multi+1:1;this.ultimaMuerte=this.transcurrido;
    const multiplicador=Math.min(5,1+Math.floor(this.racha/3));const puntos=(e.clase==='jefe'?500:100)*multiplicador;
    this.sumar(puntos,e);audio.efecto('impacto');this.vibrar('impacto');this.aviso(nombre(BASURA[e.tipo])+' +'+puntos);
    const hito=this.racha===2?'doble':this.racha===3?'triple':this.racha===5?'cinco':this.racha>0&&this.racha%10===0?'diez':null;
    if(hito){this.pop(t(hito));this.aviso(t(hito)+' ×'+multiplicador);audio.efecto('combo',this.racha);this.vibrar('combo');if(this.racha>=5){this.lentoHasta=this.transcurrido+.55;this.animar($('mundo'),'sacudir');this.efecto(e,undefined,true);}}
    else if(this.multi===2||this.multi===3){this.pop(t(this.multi===2?'doble':'triple'));audio.efecto('combo',this.multi);}
    if(e.clase==='jefe'){this.jefeDerrotado=true;$('boss').hidden=true;this.pop(t('reyfuera'));this.aviso(t('reyfuera'));this.efecto(e,undefined,true);audio.efecto('victoria');}
    this.quitar(e);
  }
  disparar(tocado){
    if(this.red)return this.red.disparar(tocado);
    if(this.estado!=='jugando'||this.transcurrido-this.ultimoTiro<(this.rafagaHasta>this.transcurrido?.11:.28))return;
    this.ultimoTiro=this.transcurrido;audio.efecto('disparo');this.vibrar('disparo');this.animar($('mira'),'acierto');this.animar($('flash'),'agua');
    const chorro=document.createElement('span');chorro.className='chorro';$('efectos').append(chorro);chorro.addEventListener('animationend',()=>chorro.remove(),{once:true});
    const e=tocado||this.objetivo();if(!e){this.romper('fallo');return;}
    if(e.clase==='animal'){this.efecto(e,-75);this.romper('aliado',75);return;}
    if(e.clase==='poder'){this.poder(e.tipo,e);this.quitar(e);return;}
    if(this.cocos>0){this.cocos--;const centro=e.sprite.position.clone();for(const otro of [...this.entidades])if((otro.clase==='enemigo'||otro.clase==='jefe')&&otro.sprite.position.distanceTo(centro)<4){otro.vida-=6;if(otro.vida<=0)this.derrotar(otro);else this.efecto(otro,undefined,true);}}
    else {e.vida--;if(e.vida<=0)this.derrotar(e);else{this.efecto(e);audio.efecto('impacto');this.vibrar('impacto');}}
    this.actualizarHUD();
  }
  fotografiar(e=this.objetivo()){
    if(this.red)return this.red.fotografiar(e);
    if(this.estado!=='jugando')return;
    if(!e||e.clase!=='animal'){this.aviso(t('sinfoto'));return;}
    if(e.foto){this.aviso(t('repetida'));return;}
    e.foto=true;this.fotos++;this.sumar(e.tipo==='dorada'?500:180,e);audio.efecto('foto');this.vibrar('foto');this.animar($('flash'),'agua');
    if(e.tipo==='dorada'){this.dorada=true;this.pop(t('doradapremio'));this.aviso(t('doradapremio'));}
    else {if(!datos.album.includes(e.tipo)){datos.album.push(e.tipo);this.albumNuevo.push(e.tipo);guardar();}this.aviso(t('fotohecha')+' · '+nombre(FAUNA[e.tipo]));}
    this.quitar(e);this.actualizarHUD();
  }
  poder(tipo,e){
    audio.efecto('poder');this.vibrar('poder');this.efecto(e,undefined,true);this.pop(nombre(PODERES[tipo]));this.aviso(nombre(PODERES[tipo]));
    if(tipo==='coco')this.cocos+=2;
    if(tipo==='rafaga')this.rafagaHasta=this.transcurrido+6;
    if(tipo==='escudo')this.escudo=3;
    if(tipo==='reloj'&&!this.relojUsado){this.tiempo+=10;this.relojUsado=true;this.aviso(t('reloj'));}
    if(tipo==='aliada'){this.aliadaHasta=this.transcurrido+8;this.proximoAliado=this.transcurrido;}
    if(tipo==='ola'){for(const enemigo of [...this.entidades])if((enemigo.clase==='enemigo'||enemigo.clase==='jefe')&&this.enPantalla(enemigo)){enemigo.vida-=8;if(enemigo.vida<=0)this.derrotar(enemigo);else this.efecto(enemigo,undefined,true);}this.animar($('mundo'),'sacudir');}
  }
  pausar(){if(this.estado!=='jugando')return;this.estado='pausado';this.disparando=false;this.arrastre=null;audio.pausar();this.stream?.getVideoTracks().forEach(t=>t.enabled=false);$('pausa').showModal();}
  reanudar(){if(this.estado!=='pausado')return;$('pausa').close();this.estado='jugando';this.ultimo=performance.now();audio.reanudar();this.stream?.getVideoTracks().forEach(t=>t.enabled=true);}
  detenerCamara(){this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;$('camara').srcObject=null;$('camara').classList.remove('activa');}
  limpiar(){for(const e of [...this.entidades])this.quitar(e);this.disparando=false;}
  abandonar(){this.estado='inicio';$('pausa').close();audio.pausar();this.detenerCamara();this.limpiar();}
  terminar(){
    if(this.estado!=='jugando')return;
    this.estado='final';this.disparando=false;this.detenerCamara();audio.efecto('victoria');
    this.alTerminar?.({puntos:this.puntos,estacion:this.estacion,dorada:this.dorada,limpiados:this.limpiados,fotos:this.fotos,racha:this.maxRacha,albumNuevo:[...this.albumNuevo],jefe:this.jefeDerrotado});
  }
  actualizarHUD(){
    $('puntos').textContent=this.puntos.toLocaleString();$('tiempo').textContent=Math.ceil(Math.max(0,this.tiempo));
    $('tiempo').parentElement.classList.toggle('urgente',this.tiempo<=10);$('oleada').textContent=t('oleada')+' '+Math.min(4,1+Math.floor(this.transcurrido/15));
    $('multiplicador').textContent='×'+Math.min(5,1+Math.floor(this.racha/3));$('multiplicador').title=this.racha+' '+t('consecutivo');
    $('racha-actual').textContent=this.racha+' '+t('consecutivo');
    const jefe=this.entidades.find(e=>e.clase==='jefe');if(jefe)$('boss-vida').style.width=Math.max(0,jefe.vida/(jefe.vidaMax||18)*100)+'%';
    const activos=[];if(this.cocos)activos.push(nombre(PODERES.coco)+' ×'+this.cocos);if(this.escudo)activos.push(t('escudo',{n:this.escudo}));
    for(const [tipo,hasta]of[['rafaga',this.rafagaHasta],['aliada',this.aliadaHasta]])if(hasta>this.transcurrido)activos.push(nombre(PODERES[tipo])+' '+Math.ceil(hasta-this.transcurrido)+'s');
    const clave=activos.join('|');if(clave!==this.claveActivos){this.claveActivos=clave;$('poderes-activos').replaceChildren(...activos.map(texto=>{const s=document.createElement('span');s.textContent=texto;return s;}));}
  }
  avanzar(dt){
    this.transcurrido+=dt;this.tiempo-=dt;if(this.tiempo<=0){this.terminar();return;}
    if(this.giro)this.camara.quaternion.copy(this.qCentro).multiply(this.qSensor);else this.camara.quaternion.setFromEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ'));
    const mov=dt*(this.lentoHasta>this.transcurrido&&!this.reducir?.25:1);
    if(this.transcurrido>=this.proximoEnemigo){this.crear('enemigo',elegir(this.config.enemigos));this.proximoEnemigo=this.transcurrido+Math.max(.65,1.65-this.transcurrido*.018);}
    if(this.transcurrido>=this.proximaFauna){this.crear('animal',elegir(this.config.animales));this.proximaFauna=this.transcurrido+7;}
    if(this.transcurrido>=this.proximoPoder&&this.indicePoder<this.listaPoderes.length){this.crear('poder',this.listaPoderes[this.indicePoder++],(Math.random()-.5)*.65,.12);this.proximoPoder+=8;}
    if(!this.doradaSalio&&this.habraDorada&&this.transcurrido>=24){this.doradaSalio=true;this.crear('animal','dorada',.25,.13);this.aviso(t('dorada'));audio.efecto('poder');}
    if(!this.jefeSalio&&this.transcurrido>=CONFIG.jefeEn){this.jefeSalio=true;this.crear('jefe','jefe',0,.03);$('boss').hidden=false;this.pop(t('jefeaviso'));this.aviso(t('jefeaviso'));this.vibrar('jefe');audio.efecto('jefe');}
    for(const e of [...this.entidades]){
      e.edad+=mov;e.sprite.position.copy(e.base);e.sprite.position.y+=Math.sin(e.edad*1.4+e.fase)*.16;
      if(!this.reducir)e.sprite.material.rotation=Math.sin(e.edad*1.6+e.fase)*.07;
      const crecer=e.clase==='enemigo'?1+Math.min(.5,e.edad/e.ttl*.45):1;e.sprite.scale.setScalar(e.tam*crecer);
      if(e.clase!=='jefe'&&e.edad>e.ttl){if(e.clase==='enemigo')this.romper('escape',25);this.quitar(e);}
    }
    if(this.aliadaHasta>this.transcurrido&&this.transcurrido>=this.proximoAliado){this.proximoAliado=this.transcurrido+.55;const e=this.entidades.find(e=>(e.clase==='enemigo'||e.clase==='jefe')&&this.enPantalla(e));if(e){e.vida-=2;if(e.vida<=0)this.derrotar(e);else this.efecto(e);}}
    if(this.disparando)this.disparar();
    const foco=this.objetivo();if(foco!==this.foco){this.foco=foco;this.enfoque=0;}
    if(foco?.clase==='animal'){this.enfoque+=dt;if(this.enfoque>=1)this.fotografiar(foco);}else this.enfoque=0;
    $('mira').classList.toggle('aliado',foco?.clase==='animal');$('mira').querySelector('.foto-progreso').style.strokeDashoffset=183*(1-Math.min(1,this.enfoque));
    $('objetivo-nombre').textContent=foco?.clase==='animal'?(foco.tipo==='dorada'?nombre(['Tortuga dorada','Golden turtle']):nombre(FAUNA[foco.tipo])):foco?.clase==='poder'?nombre(PODERES[foco.tipo]):'';
    const visible=this.entidades.some(e=>(e.clase==='enemigo'||e.clase==='jefe')&&this.enPantalla(e));
    let direccion='';if(!visible){const e=this.entidades.find(e=>e.clase==='enemigo'||e.clase==='jefe');if(e){const local=e.sprite.position.clone().applyQuaternion(this.camara.quaternion.clone().invert());direccion=local.z>0?'↶ '+t('atras'):(local.x<0?'‹ ':'')+t('buscar')+(local.x>=0?' ›':'');}}
    $('direccion').textContent=direccion;
    for(const li of $('feed').children)if(Number(li.dataset.hasta)<this.transcurrido)li.remove();
    audio.latido(this.transcurrido);if(this.transcurrido-this.ultimoHUD>.08){this.actualizarHUD();this.ultimoHUD=this.transcurrido;}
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
    if(this.red&&['jugando','pausado'].includes(this.estado)){this.red.avanzar(dt);this.render.render(this.escena,this.camara);}
    else if(this.estado==='jugando'){this.avanzar(dt);this.render.render(this.escena,this.camara);}
    requestAnimationFrame(a=>this.bucle(a));
  }
}
export let juego;
export async function prepararJuego(){if(!juego){juego=new Juego();await juego.preparar();}return juego;}
