// Motor: cámara real de fondo, soldados 3D, disparo a personas detectadas y todo el tablero de combate.
import * as THREE from './lib/three.module.min.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { ARMAS,CUCHILLO,RACHAS,CAJAS,REGLAS,EQUIPOS,UNIFORMES,MODOS } from './config.js';
import { seg,rival,gasDe,alcance,dificultad } from './reglas.js';
import { reconocer,repartir,firme,parecido,hayZona } from './identidad.js';
import { T } from './idiomas.js';
import { cargarModelos,crearObjeto,crearArma,Soldado } from './modelos.js';
import { VistaArma,texturaFuego,humo } from './vista-arma.js';
import { Vision } from './vision.js';
import { crearMuro,pintarMuro,cruce,ALTO } from './hielo.js';
import { Sonido } from './sonido.js';
import { pinturaDe } from './pieles.js';
const V=THREE.Vector3,$=id=>document.getElementById(id),PISO=-1.5,azar=(a,b)=>a+Math.random()*(b-a),tope=(x,a,b)=>Math.min(b,Math.max(a,x)),rad=THREE.MathUtils.degToRad;
const VIB={fusil:24,subfusil:17,escopeta:[70,20,40],francotirador:[90,20,50],pistola:34};
export const audio=new Sonido();
export class Motor{
  constructor(){
    try{this.render=new THREE.WebGLRenderer({canvas:$('lienzo'),alpha:true,antialias:devicePixelRatio<2.5,powerPreference:'high-performance'});}catch{throw new Error('sinwebgl');}
    this.render.setClearColor(0,0);this.render.autoClear=false;this.render.toneMapping=THREE.ACESFilmicToneMapping;this.render.toneMappingExposure=1.15;
    this.entorno=new THREE.PMREMGenerator(this.render).fromScene(new RoomEnvironment(this.render),.04).texture;
    this.mundo=new THREE.Scene();this.mundo.environment=this.entorno;this.mundo.add(new THREE.HemisphereLight('#dfe8f5','#4b4338',1.2));const sol=new THREE.DirectionalLight('#ffe9c8',2.4);sol.position.set(-4,7,3);this.mundo.add(sol);
    this.camara=new THREE.PerspectiveCamera(48,2,.05,90);this.vista=new VistaArma(this.entorno);
    this.vision=new Vision($('camara'));this.vision.alVer=en=>{this.asociar(en);this.revisarTiros(en);};this.tiros=[];
    this.modo='menu';this.q=new THREE.Quaternion();this.qC=new THREE.Quaternion();this.e=new THREE.Euler(0,0,0,'YXZ');this.qP=new THREE.Quaternion();this.qS=new THREE.Quaternion();this.qA=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));this.ejeZ=new V(0,0,1);
    this.yaw=0;this.pitch=0;this.paso=[0,0,9.8];this.calidad=1;this.ultimo=performance.now();this.enemigos=[];this.efectos=[];this.cajas=[];this.granadas=[];this.muros=[];this.ajenos=new Map();this.joy={x:0,y:0};this.dir=new V();this.v=new V();this.w=new V();
    this.fuego=texturaFuego(13);this.nube=humo();this.montarFondo();this.controles();
    addEventListener('resize',()=>this.medidas());addEventListener('deviceorientation',e=>this.orientar(e),true);addEventListener('devicemotion',e=>this.pasos(e),true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.soltarDedos?.();this.pausa();});addEventListener('pageshow',()=>this.pausa());
    document.addEventListener('pointerdown',()=>{if(audio.c&&audio.c.state!=='running')audio.pausar(false);},true); // iPhone corta el sonido tras una llamada.
    for(const n of['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});this.medidas();
  }
  async preparar(avance){await cargarModelos(avance);this.siluetas();requestAnimationFrame(a=>this.bucle(a));}
  medidas(){
    const w=innerWidth,h=innerHeight,ver=h>w;if(this.vertical&&!ver&&this.modo==='juego')setTimeout(()=>this.centrar(),350);this.vertical=ver;$('girar').hidden=!(ver&&this.modo==='juego');
    this.render.setPixelRatio(Math.max(.75,Math.min(devicePixelRatio,1.7)*this.calidad));this.render.setSize(w,h,false);for(const c of[this.camara,this.vista.camara]){c.aspect=w/h;c.updateProjectionMatrix();}this.alMedir?.();this.pausa();
  }
  // ---------- Sensores ----------
  orientar(e){
    if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;this.e.set(rad(e.beta),rad(e.alpha),-rad(e.gamma),'YXZ');this.q.setFromEuler(this.e).multiply(this.qA);
    this.qP.setFromAxisAngle(this.ejeZ,-rad(screen.orientation?.angle??window.orientation??0));this.q.multiply(this.qP);if(!this.sensor){this.sensor=true;this.centrar();}
  }
  // Deja el frente donde mira el celular conservando la inclinación real.
  centrar(){const y=new THREE.Euler().setFromQuaternion(this.q,'YXZ').y;this.qC.setFromAxisAngle(this.w.set(0,1,0),-y);this.yaw=0;this.pitch=0;this.vision?.olvidar();}
  get giro(){return this.sensores&&this.sensor;}
  pasos(e){const g=e.accelerationIncludingGravity;if(!g||!Number.isFinite(g.x)||this.modo!=='juego'||!this.giro)return;const m=Math.hypot(g.x,g.y,g.z),a=performance.now(),p=this.paso;p[2]+=(m-p[2])*.06;const s=m-p[2]>1.15;if(s&&!p[1]&&a-p[0]>280){if(a-p[0]<1050)this.zancada=Math.min(2.1,(this.zancada||0)+.7);p[0]=a;}p[1]=s;}
  vibrar(p){if(this.sinVibrar)return;try{navigator.vibrate?.(p);}catch{/* iPhone. */}}
  controles(){
    const z=$('zona'),dedos=new Map();
    const boton=(id,baja,sube)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');dedos.set(e.pointerId,{x:e.clientX,y:e.clientY,b,sube});try{b.setPointerCapture(e.pointerId);}catch{/* Puntero simulado. */}baja();});};
    const aprieta=()=>{this.gatillo=this.nuevoTiro=true;this.rafaga=(this.rafaga||0)+1;};boton('disparar',aprieta,()=>{this.gatillo=false;});boton('disparar2',aprieta,()=>{this.gatillo=false;});
    boton('apuntar',()=>{this.ads=!this.ads;audio.efecto('boton');});boton('recargar',()=>this.recargar());boton('cambiar',()=>this.cambiar());boton('lanzar',()=>this.lanzar());boton('b-arsenal',()=>this.arsenal());$('arsenal-cerrar').addEventListener('click',()=>{if(performance.now()-this.abierto>300)this.arsenal(false);});boton('huir',()=>this.huir());boton('hielo',()=>this.lanzarHielo());boton('cuchillo',()=>this.acuchillar());boton('zoom',()=>this.cambiarZoom());boton('usar-escudo',()=>this.sala?.accion('escudo',{}));
    z.addEventListener('pointerdown',e=>{e.preventDefault();if(this.recoger(e.clientX,e.clientY))return;const joy=e.clientX<innerWidth*.4&&this.hayBots;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY,joy,x0:e.clientX,y0:e.clientY});if(joy){const p=$('palanca');p.hidden=false;p.style.left=e.clientX+'px';p.style.top=e.clientY+'px';}});
    addEventListener('pointermove',e=>{const d=dedos.get(e.pointerId);if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;
      if(d.joy){let x=(e.clientX-d.x0)/46,y=(e.clientY-d.y0)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}this.joy.x=x;this.joy.y=y;$('palanca').firstElementChild.style.transform=`translate(${x*30}px,${y*30}px)`;}
      else if(!this.giro){const k=.0052/this.camara.zoom;this.yaw-=dx*k;this.pitch=tope(this.pitch-dy*k,-1.2,1.2);}});
    const fin=e=>{const d=dedos.get(e.pointerId);if(!d)return;dedos.delete(e.pointerId);d.b?.classList.remove('on');d.sube?.();if(d.joy){this.joy.x=this.joy.y=0;$('palanca').hidden=true;}};addEventListener('pointerup',fin);addEventListener('pointercancel',fin);addEventListener('blur',()=>this.soltarDedos());this.soltarDedos=()=>{for(const id of[...dedos.keys()])fin({pointerId:id});}; // Ningún botón queda pegado al salir del juego.
    const T={};addEventListener('keydown',e=>{if(this.modo!=='juego'||e.repeat)return;T[e.code]=1;this.teclas=T;if(e.code==='Space')aprieta();({KeyH:()=>this.lanzarHielo(),KeyV:()=>this.acuchillar(),KeyC:()=>this.recoger(),KeyZ:()=>this.cambiarZoom(),KeyR:()=>this.recargar(),KeyQ:()=>this.cambiar(),KeyG:()=>this.lanzar(),KeyT:()=>this.arsenal(),KeyF:()=>{this.ads=!this.ads;},ShiftLeft:()=>this.huir(),KeyE:()=>this.sala?.accion('escudo',{})})[e.code]?.();});addEventListener('keyup',e=>{delete T[e.code];if(e.code==='Space')this.gatillo=false;});
  }
  // ---------- Entrar y salir ----------
  montarFondo(){ // Ciudad en ruinas al anochecer para jugar sin cámara.
    const f=this.fondo=new THREE.Group(),lienzo=(w,h,d)=>{const c=document.createElement('canvas');c.width=w;c.height=h;d(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
    const cielo=lienzo(4,256,x=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#1b2430');g.addColorStop(.34,'#4a4a50');g.addColorStop(.47,'#b8683c');g.addColorStop(.52,'#6b5a4c');g.addColorStop(1,'#3a352e');x.fillStyle=g;x.fillRect(0,0,4,256);});
    this.cielo=new THREE.Mesh(new THREE.SphereGeometry(70,24,16),new THREE.MeshBasicMaterial({map:cielo,side:THREE.BackSide,fog:false,toneMapped:false}));f.add(this.cielo);
    const t=lienzo(256,256,x=>{x.fillStyle='#4d4639';x.fillRect(0,0,256,256);for(let i=0;i<3400;i++){x.fillStyle=`rgba(${Math.random()<.55?'22,20,16':'140,126,98'},${Math.random()*.2})`;x.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*5,1+Math.random()*4);}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(26,26);
    this.piso=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshStandardMaterial({map:t,roughness:.95}));this.piso.rotation.x=-Math.PI/2;this.piso.position.y=PISO;f.add(this.piso);
    const muros=[0,1,2].map(n=>{const m=lienzo(256,256,x=>{x.fillStyle=['#6e675a','#5c5f5f','#77604d'][n];x.fillRect(0,0,256,256);for(let i=0;i<900;i++){x.fillStyle=`rgba(${i%2?'20,18,15':'160,150,130'},${Math.random()*.13})`;x.fillRect(Math.random()*256,Math.random()*256,2+Math.random()*22,1+Math.random()*7);}
      for(let r=0;r<4;r++)for(let k=0;k<4;k++){if((r*7+k*3+n)%5===0)continue;x.fillStyle=(r*5+k+n)%9===0?'#f0a044':'#14151a';x.fillRect(18+k*62,16+r*62,32,38);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(14+k*62,54+r*62,40,4);}});return new THREE.MeshStandardMaterial({map:m,roughness:.95});});
    for(let i=0;i<26;i++){const a=i/26*6.283,r=21+(i*7%5)*3,h=5+(i*13%9),b=new THREE.Mesh(new THREE.BoxGeometry(5+(i%3)*2,h,4),muros[i%3]);b.position.set(Math.sin(a)*r,PISO+h/2-.4,Math.cos(a)*r);b.rotation.set(i%7===0?.09:0,a+(i%4)*.12,i%5===0?.07:0);f.add(b);}
    const esc=new THREE.MeshStandardMaterial({color:'#544d42',roughness:1});for(let i=0;i<40;i++){const a=i*2.4,r=9+(i*5%11),s=.25+(i%5)*.2,b=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),esc);b.position.set(Math.sin(a)*r,PISO+s*.25,Math.cos(a)*r);b.rotation.set(i,i*2,i*3);b.scale.y=.6;f.add(b);}
    for(let i=0;i<4;i++){const a=i*1.7+.5,q=new THREE.Sprite(new THREE.SpriteMaterial({map:this.nube,color:'#2a2725',transparent:true,opacity:.75,fog:false,depthWrite:false}));q.scale.set(9,17,1);q.position.set(Math.sin(a)*34,10,Math.cos(a)*34);f.add(q);}
    f.visible=false;this.mundo.add(f);
  }
  entrar({sala,stream,sensores,perfil}){
    this.sala=sala;this.stream=stream;this.sensores=sensores;this.perfil=perfil;this.partida='';this.modo='menu';const v=$('camara');v.srcObject=stream||null;v.hidden=!stream;if(stream)v.play().catch(()=>{});this.fondo.visible=!stream;this.mundo.fog=stream?null:new THREE.Fog('#7d6350',16,62);
  }
  get yo(){return this.sala?.estado?.jugadores.find(p=>p.id===this.sala.id);}
  get t(){return seg(this.sala.estado,this.sala.ahora());}
  get hayBots(){const s=this.sala?.estado;return !!s&&(s.modo==='horda'||s.solo);}
  ronda(){
    this.limpiar();this.modo='juego';this.vivoAntes=true;this.vidaAntes=0;this.evento=0;this.bolsa=Object.fromEntries(Object.keys(ARMAS).map(k=>[k,{k}]));this.llenar();this.armas=[this.bolsa[this.perfil.arma],this.bolsa.pistola];this.arsenal(false);this.tiros=[];this.matador=null;this.muerte=null;this.atacante=null;this.motivo=null;this.ia=0;this.granN=2;this.ads=false;this.gatillo=false;this.recHasta=0;this.sigTiro=0;this.multi=[0,-9];this.uav=-9;this.uavMalo=-9;this.pend=null;this.presa=null;this.rafaga=0;this.vistas={};this.duda=null;this.blanco=null;this.corregible=null;$('duda').hidden=$('no-era').hidden=true;this.nz=0;this.sigCuch=0;this.sigCaja=12;this.sigBot=1;this.lado=azar(0,6);this.jefeOla=0;this.trail=[];this.camara.position.set(0,0,0);this.anuncios={};
    this.sala.pausar?.(false);this.equipar();$('zona').parentElement.hidden=false;document.body.classList.add('jugando');$('bajas').replaceChildren();if(this.giro)this.centrar();
    this.vision.encender(!!this.stream&&!this.hayBots);if(!this.hayBots&&this.stream)this.vision.iniciar();audio.frase('preparados',true);this.medidas();
  }
  llenar(){for(const a of Object.values(this.bolsa)){a.balas=ARMAS[a.k].carg;a.reserva=a.k==='pistola'?Infinity:ARMAS[a.k].carg*5;}}
  limpiar(){for(const e of this.enemigos)this.quitarBot(e);this.enemigos=[];for(const o of this.ajenos.values())this.mundo.remove(o);this.ajenos.clear();for(const l of[this.efectos,this.cajas,this.granadas,this.muros]){for(const x of l)this.mundo.remove(x.o);l.length=0;}}
  salir(){this.limpiar();this.modo='menu';this.vision.encender(false);this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;$('camara').srcObject=null;$('camara').hidden=true;document.body.classList.remove('jugando');$('zona').parentElement.hidden=true;$('girar').hidden=true;this.sala=null;}
  aMenu(){this.limpiar();this.modo='menu';this.vision.encender(false);document.body.classList.remove('jugando');$('zona').parentElement.hidden=true;$('girar').hidden=true;$('camara').hidden=true;}
  pausa(){if(this.modo!=='juego')return;const p=document.hidden||this.vertical;this.sala?.pausar?.(p);if(p)this.gatillo=false;else{audio.pausar(false);this.revivir();}}
  // Después de una llamada o de bloquear el celular la cámara queda apagada: se vuelve a pedir.
  async revivir(){const v=$('camara'),s=this.stream;if(!s)return;if(s.active&&s.getVideoTracks()[0]?.readyState==='live'){v.play().catch(()=>{});return;}if(this.pidiendo)return;this.pidiendo=true;try{const n=await this.pedirCamara?.();if(n){this.stream=n;v.srcObject=n;await v.play();this.vision.olvidar();}}catch{/* Se reintenta al volver. */}this.pidiendo=false;}
  // ---------- Estado que llega de la sala ----------
  cambio(s){
    if(s.fase==='jugando'&&s.partida!==this.partida){this.partida=s.partida;$('camara').hidden=!this.stream;this.ronda();}
    if(this.modo!=='juego')return;for(const e of s.eventos)if(e.n>this.evento){this.evento=e.n;this.suceso(e,s);}
    if(s.fase==='final'&&this.modo==='juego'){this.gatillo=false;const g=s.modo==='horda'||s.resultados.ganadores.includes(this.sala.id);this.aMenu();audio.efecto(g?'victoria':'derrota');audio.frase(g?'victoria':'derrota',true);this.alFinal?.(s);}
  }
  nombre(id){return this.sala.estado.jugadores.find(p=>p.id===id)?.nombre||T('Enemigo');}
  suceso(e,s){
    const yo=this.sala.id,mio=e.de===yo;
    if(e.tipo==='golpe'){if(mio){if(e.hielo){audio.efecto('hielogolpe');this.decir('Le diste al hielo');}this.marcar(e.cab?'cab':e.placa||e.burbuja||e.hielo?'placa':'',true);this.numero(e.x,e.cab);}if(e.a===yo&&e.de)this.atacante=[e.de,this.t+2];}
    if(e.tipo==='protegido'&&mio)this.decir('Acaba de volver: está protegido');
    if(e.tipo==='baja'){this.linea(e.de?this.nombre(e.de):'',e.a,e.arma,e.cab);if(mio){this.presa=[e.a,this.rafaga];if(this.pend?.a!==e.a)this.pend=null;this.tiros=[];this.festejar(e.cab,this.nombre(e.a));this.ofrecerCorregir(e,s);}if(e.a===yo){this.matador=e.de;this.muerte=e;}if(!this.primera){this.primera=1;}}
    if(e.tipo==='corregida'){if(e.a===yo){this.matador=null;this.aviso(T('Fue un error: sigues en pie'));audio.efecto('escudo');}else if(mio){this.presa=null;this.medalla(T('Baja corregida'),T('{x} sigue en pie',{x:this.nombre(e.a)}));}}
    if(e.tipo==='bot'){this.linea(this.nombre(e.de),T('Soldado'),e.arma,e.cab);}
    if(e.tipo==='premio'&&mio){audio.efecto('racha');this.medalla(T('{x} lista',{x:T(RACHAS[e.r].n)}),T('Tócala para usarla'));}
    if(e.tipo==='racha'){const malo=!mio&&rival(s,this.yo,s.jugadores.find(p=>p.id===e.de)||{});
      if(e.r==='uav'){if(malo){this.uavMalo=this.t+15;audio.frase('enemigouav');}else if(mio||s.modo!=='libre'){this.uav=this.t+20;audio.frase('uav',true);audio.efecto('racha');}}
      if(e.r==='aereo'){audio.efecto('avion');audio.frase(malo?'enemigoaereo':'aereo',true);this.aviso(T(malo?'Ataque aéreo enemigo':'Ataque aéreo'));for(let i=0;i<7;i++)setTimeout(()=>this.modo==='juego'&&this.bomba(i,mio),1000+i*170);}
      if(e.r==='furia'&&mio){audio.frase('furia',true);audio.efecto('racha');this.aviso(T('Modo furia'));}}
    if(e.tipo==='caja'&&mio){audio.efecto('caja');this.medalla(T(CAJAS[e.que]),T(e.que==='escudo'?'Guardado. Actívalo cuando te disparen':'Recogido'));if(e.que==='municion'){this.llenar();this.granN=3;}}
    if(e.tipo==='escudo'&&mio){audio.efecto('escudo');audio.frase('escudo',true);this.vibrar([30,30,60]);}
    if(e.tipo==='escudoroto'&&mio){audio.efecto('escudoroto');audio.frase('escudoroto',true);this.vibrar([80,40,80]);}
    if(e.tipo==='hieloroto'){if(mio||e.por===yo)audio.efecto('hieloroto');if(mio){this.vibrar([60,30,60]);this.aviso(T('Rompieron tu hielo'));}}
    if(e.tipo==='huye'&&mio){audio.efecto('huir');audio.frase('huye',true);this.vibrar(60);this.ads=false;}
    if(e.tipo==='oleada'){this.aviso(T('Oleada {n}',{n:e.num}));if(e.num%5===0||e.num===3||e.num===6)this.medalla(T(e.num%5===0?'Jefe en la zona':e.num===3?'Corredores':'Blindados'),T(e.num%5===0?'Dispárenle entre todos':e.num===3?'Van directo a ti con cuchillo':'Aguantan mucho más'));if(e.num>1)audio.frase('oleada',true);this.sigBot=Math.max(this.t,0)+1;}
    if(e.tipo==='despejado'){for(const x of this.enemigos)if(x.vivo){x.vivo=false;x.muere=0;x.s.anim('Death',{vez:true,mezcla:.08});}this.llenar();this.medalla(T('Oleada superada'),T('Munición, chaleco y una pared de hielo'));this.aviso(T('Zona despejada'));audio.frase('despejado',true);}
  }
  linea(a,b,arma,cab){const p=document.createElement('p'),n=x=>{const s=document.createElement('b');s.textContent=x;return s;};const v=this.sala.estado.jugadores.some(p=>p.id===b)?this.nombre(b):b;p.append(a?n(a):T(arma==='gas'?'El gas':'Soldado'),Object.assign(document.createElement('i'),{textContent:this.nomArma(arma)+(cab?' · '+T('cabeza'):'')}),n(v));$('bajas').append(p);while($('bajas').children.length>4)$('bajas').firstChild.remove();setTimeout(()=>p.remove(),5000);}
  nomArma(k){return T(ARMAS[k]?.n||({cuchillo:CUCHILLO.n,granada:'Granada',aereo:'Ataque aéreo'})[k]||'');}
  festejar(cab,quien){
    const t=this.t;this.multi[0]=t-this.multi[1]<4.5?this.multi[0]+1:1;this.multi[1]=t;const n=this.multi[0],r=(this.yo?.racha||0);audio.efecto('baja');this.marcar('baja');this.vibrar([40,30,90]);
    const s=$('suma');s.textContent='+'+(cab?150:100);s.classList.remove('va');void s.offsetWidth;s.classList.add('va');
    const f=n>=4?['cuadruple','Cuádruple baja']:n===3?['triple','Triple baja']:n===2?['doble','Doble baja']:cab?['cabeza','Tiro a la cabeza']:r===5?['imparable','Imparable']:!this.anuncios.p?['primera','Primera sangre']:null;this.anuncios.p=1;this.medalla(T(f?f[1]:'Enemigo eliminado'),quien);if(f)audio.frase(f[0],n>1);
  }
  medalla(a,b=''){const m=$('medalla');m.replaceChildren(Object.assign(document.createElement('b'),{textContent:a}),Object.assign(document.createElement('span'),{textContent:b}));m.classList.remove('va');void m.offsetWidth;m.classList.add('va');}
  aviso(x){const a=$('aviso');a.textContent=x;a.classList.remove('va');void a.offsetWidth;a.classList.add('va');}
  marcar(c='',red=false){if(red&&performance.now()-(this.ultMarca||0)<140&&!c)return;this.ultMarca=performance.now();const m=$('acierto');m.className='';void m.offsetWidth;m.className='va '+c;audio.efecto(c==='cab'?'cabeza':c==='placa'?'placa':'golpe');}
  numero(x,cab){if(!x)return;const d=$('dano'),t=performance.now();this.sumaD=t-(this.ultD||0)<700?this.sumaD+x:x;this.ultD=t;d.textContent='-'+Math.round(this.sumaD);d.classList.toggle('cab',!!cab);d.classList.remove('va');void d.offsetWidth;d.classList.add('va');}
  // Explica por qué un tiro no hizo daño.
  decir(x,v){this.motivo=[T(x,v),performance.now()+1400];}
  // ---------- Arsenal en plena partida ----------
  siluetas(){ // Foto de perfil de cada arma con el mismo render del juego.
    const r=this.render,w=300,h=120,e=new THREE.Scene(),c=new THREE.OrthographicCamera(-.5,.5,.2,-.2,.01,10);e.environment=this.entorno;const l=new THREE.DirectionalLight('#fff',3);l.position.set(2,3,1);e.add(l,new THREE.HemisphereLight('#fff','#667',1.6));this.fotos={};r.setPixelRatio(1);r.setSize(w,h,false);r.setClearColor(0,0);
    for(const k of Object.keys(ARMAS)){const o=new THREE.Group();o.add(crearArma(k).g);e.add(o);o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),s=b.getSize(new V()),m=b.getCenter(new V()),a=Math.max(s.z*1.06,s.y*1.1*w/h)/2;Object.assign(c,{left:-a,right:a,top:a*h/w,bottom:-a*h/w});c.updateProjectionMatrix();c.position.set(5,m.y,m.z);c.lookAt(m);r.clear();r.render(e,c);this.fotos[k]=r.domElement.toDataURL();e.remove(o);}
    this.medidas();
  }
  arsenal(si=$('arsenal').hidden){
    if(si&&!this.puede)return;const z=$('arsenal');z.hidden=!si;if(!si)return;this.abierto=performance.now();this.gatillo=this.ads=false;audio.efecto('boton');
    $('arsenal-lista').replaceChildren(...Object.entries(ARMAS).map(([k,d])=>{const a=this.bolsa[k],b=document.createElement('button'),f=new Image(),n=document.createElement('b'),r=document.createElement('span'),m=document.createElement('span');b.type='button';b.className=k===this.arma.k?'si':'';b.setAttribute('aria-pressed',k===this.arma.k);f.src=this.fotos[k];f.alt='';n.textContent=T(d.n);r.textContent=T('Alcance {m} m',{m:d.max});m.textContent=a.balas+' / '+(a.reserva===Infinity?'\u221e':a.reserva);b.append(f,n,r,m);b.addEventListener('click',()=>{if(performance.now()-this.abierto>300)this.elegirArma(k);});return b;}));
  }
  elegirArma(k){this.arsenal(false);if(!this.puede||k===this.arma.k)return;if(k==='pistola')this.ia=1;else{this.armas[0]=this.bolsa[k];this.ia=0;}this.enMano(.6);}
  enMano(espera){this.enviarGolpe();this.recHasta=0;this.ads=false;this.gatillo=false;this.sigTiro=this.t+espera;this.equipar();audio.efecto('cambio');}
  // ---------- Armas ----------
  get arma(){return this.armas[this.ia];}
  equipar(){const k=this.arma.k,p=this.perfil;this.vision.alcance=ARMAS[k].max;this.vista.poner(k,pinturaDe(p.look.ar[k],p.look.ca[k]));this.vista.vestir(pinturaDe(p.look.u,p.look.cu));}
  get puede(){const y=this.yo;return this.modo==='juego'&&y?.vivo&&this.t>=0&&!this.vertical;}
  cambiar(){if(!this.puede)return;this.ia^=1;this.enMano(.35);}
  recargar(){const a=this.arma,d=ARMAS[a.k];if(!this.puede||this.recHasta||a.balas>=d.carg)return;if(!a.reserva){audio.efecto('vacio');audio.frase('municion');return;}this.recIni=this.t;this.recHasta=this.t+d.rec;this.ads=false;audio.efecto('sacar');if(Math.random()<.5)audio.frase('recarga');setTimeout(()=>audio.efecto('meter'),d.rec*600);setTimeout(()=>audio.efecto('cerrojo'),d.rec*860);}
  disparar(){
    const a=this.arma,d=ARMAS[a.k],t=this.t,y=this.yo;if(!d.auto&&!this.nuevoTiro)return;if(t<this.sigTiro||this.recHasta||t<y.huye)return;this.nuevoTiro=false;
    if(!a.balas){audio.efecto('vacio');this.sigTiro=t+.25;this.recargar();return;}
    if(!(y.furia>t))a.balas--;this.sigTiro=Math.max(t-.03,this.sigTiro+d.cad>t?this.sigTiro:t)+d.cad;if(this.sigTiro<t+.03)this.sigTiro=t+d.cad;
    audio.disparo(a.k);this.vista.fuego();this.vibrar(VIB[a.k]);this.coz=Math.min(1.6,(this.coz||0)+d.sube*28);this.abre=Math.min(1,(this.abre||0)+(d.auto?.16:.5));
    this.impactar(d,a.k);if(!a.balas)setTimeout(()=>this.modo==='juego'&&this.recargar(),180);
  }
  rayo(){this.camara.getWorldDirection(this.dir);if(!this.ads){const e=.006+.02*(this.abre||0);this.dir.x+=azar(-e,e);this.dir.y+=azar(-e,e);this.dir.z+=azar(-e,e);this.dir.normalize();}return this.dir;}
  impactar(d,k){
    const o=this.camara.position,r=this.rayo(),t=this.t,y=this.yo;let mejor=null;
    for(const e of this.enemigos){if(!e.vivo)continue;const x=this.tocar(o,r,e,d.corto?.42:0);if(x&&(!mejor||x.dist<mejor.dist))mejor=x;}
    const h=this.enHielo(o,r);if(h&&(!mejor||h.dist<mejor.dist)){this.trazo(h.dist);this.chispa(this.w.copy(o).addScaledVector(r,h.dist),.18);audio.efecto('hielogolpe');if(this.hayBots)h.m.vida-=d.dano;return;} // Tu propio hielo también te tapa a ti.
    const fin=mejor?.dist||26;this.trazo(fin);
    if(mejor){const f=alcance(d,mejor.dist)*(y.doble>t||y.furia>t?2:1);if(!f){this.decir('Muy lejos para esta arma');return;}this.chispa(this.w.copy(o).addScaledVector(r,fin),.2);this.herirBot(mejor.e,d.dano*f*(mejor.cab?d.cab:1),mejor.cab,k);return;}
    // Si el detector va atrasado, el tiro espera y se compara con la foto del momento en que se disparó.
    if(!this.hayBots&&this.stream){const x={t:performance.now(),k,ayuda:this.ayuda,r:this.rafaga};if(!this.probarTiro(x)&&this.tiros.push(x)>16)this.tiros.shift();}
  }
  get ayuda(){return ARMAS[this.arma.k].corto?.4:this.ads?.12:.16;}
  probarTiro(x){
    const m=this.vision.enMira(x.ayuda,x.t);if(!m)return false;const t=this.t,q=this.identificar(m.caja,true);
    if(q==='aliado'){audio.efecto('aliado');if(t-(this.ultAliado||-9)>4){this.ultAliado=t;audio.frase('aliado');}return true;}
    if(!q){this.guardarGolpe(m,x.k);return true;}if(this.presa&&q.id!==this.presa[0]&&x.r<=this.presa[1])return true; // La ráfaga que tumbó a uno no alcanza al de al lado: hay que volver a apretar.
    if(!alcance(ARMAS[x.k],m.dist)){this.decir('Muy lejos para esta arma');return true;}
    if(!firme(m.caja)&&this.tumbaria(q,m,x.k)){this.preguntar(m.caja,true);this.guardarGolpe(m,x.k);return true;}
    this.blanco={id:q.id,c:m.caja};this.marcar(m.cab?'cab':'');this.sumarGolpe(q.id,m,x.k);return true;
  }
  guardarGolpe(m,k){const d=this.duda;if(d&&d.c===m.caja&&d.golpes.length<6)d.golpes.push({m,k});}
  // ¿Ese tiro lo dejaría caído? Con dos jugadores no hay con quién confundirse.
  tumbaria(q,m,k){
    const s=this.sala.estado,t=this.t,y=this.yo;if(s.jugadores.filter(p=>p.conectado).length<3||q.muro>0&&t<q.muroHasta)return false;const w=k==='cuchillo'?CUCHILLO:ARMAS[k],p=this.pend?.a===q.id?this.pend.n:0;
    return w.dano*REGLAS.danoAmigos*(p+1)*(m.cab?w.cab:1)*alcance(w,m.dist)*(y.doble>t||y.furia>t?2:1)+30>=q.vida+q.placas+(t<q.escudoHasta?q.escudo:0);
  }
  // Con cada foto: quién es cada persona que se ve, sin repetir a nadie. Si una duda se aclara sola, sus tiros cuentan.
  asociar(en){
    if(this.modo!=='juego'||this.hayBots||!this.sala)return;const js=this.sala.estado.jugadores.filter(p=>p.conectado&&p.id!==this.sala.id);repartir(this.vision.cajas.filter(c=>c.en===en),js,this.vistas);
    const d=this.duda;if(d&&!d.espera&&d.c.en===en&&d.cruce===(d.c.cruce||0)&&firme(d.c)){const r=reconocer(d.c,js,this.vistas,d.c.tomados);if(r.q)this.responder(r.q.id,false);}
  }
  ofrecerCorregir(e,s){
    if(e.arma==='aereo'||s.modo==='horda'||s.jugadores.filter(p=>p.conectado).length<3)return;this.corregible={a:e.a,c:this.blanco?.id===e.a?this.blanco.c:null,hasta:this.t+6};
    const b=$('no-era');b.textContent=T('No era {x}',{x:this.nombre(e.a)});b.onpointerdown=v=>{v.preventDefault();v.stopPropagation();this.corregir();};b.hidden=!$('duda').hidden;
  }
  corregir(){
    const k=this.corregible;this.corregible=null;$('no-era').hidden=true;if(!k)return;audio.efecto('boton');this.vistas[k.a]=[];this.enviarGolpe();this.sala.accion('corregir',{a:k.a});
    if(k.c){Object.assign(k.c,{quien:null,dicho:false,seguidas:0,negado:k.a});if(this.vision.cajas.includes(k.c)&&this.puede){this.preguntar(k.c);if(this.duda?.c===k.c)this.duda.espera=true;}}
  }
  revisarTiros(en){if(this.modo!=='juego'||!this.puede){this.tiros=[];return;}const a=performance.now();this.tiros=this.tiros.filter(x=>{if(en>=x.t-120){if(this.probarTiro(x))return false;if(en>=x.t+400){this.decir('Nadie en la mira');return false;}}return a-x.t<2200;});}
  // ¿Quién es la persona de la mira? Si hay duda entre dos, el tiro no cuenta para ninguno (ver identidad.js).
  identificar(c,avisa=false){
    const s=this.sala.estado,yo=this.yo,no=(x,v)=>{if(avisa)this.decir(x,v);return null;},r=reconocer(c,s.jugadores.filter(p=>p.conectado&&p.id!==this.sala.id),this.vistas,c.tomados);this.caido=r.q&&rival(s,yo,r.q)&&!r.q.vivo?r.q.nombre:'';
    if(r.nadie)return no('No reconozco su ropa');if(r.duda){if(r.duda.every(q=>!rival(s,yo,q)))return'aliado';if(avisa)this.preguntar(c);return no('No distingo a {a} de {b}',{a:r.duda[0].nombre,b:r.duda[1].nombre});}
    return !rival(s,yo,r.q)?'aliado':r.q.vivo?r.q:no('{x} ya cayó',{x:r.q.nombre});
  }
  // Duda: salen los nombres posibles. Al tocar uno, los tiros que ya le dio cuentan y el juego aprende cómo se ve esa persona.
  // sola: puede aclararse con la foto siguiente, así que se espera un momento antes de mostrar los nombres.
  preguntar(c,sola=false){
    if(this.duda?.c===c){this.duda.hasta=this.t+5;return;}
    const s=this.sala.estado,l=s.jugadores.filter(p=>p.conectado&&p.vivo&&p.id!==this.sala.id&&p.id!==c.negado).slice(0,6),z=$('duda');if(l.length<(c.negado?1:2))return;this.duda={c,golpes:[],hasta:this.t+(sola?6:5),ver:this.t+(sola?.9:0),cruce:c.cruce||0};$('no-era').hidden=true;
    z.replaceChildren(Object.assign(document.createElement('span'),{textContent:T('¿Quién es?')}),...l.map(p=>{const b=document.createElement('button');b.type='button';b.textContent=p.nombre;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.responder(p.id);});return b;}));z.hidden=sola;
  }
  responder(id,dicho=true){
    const d=this.duda;this.duda=null;$('duda').hidden=true;if(!d||!this.puede)return;const s=this.sala.estado,q=s.jugadores.find(p=>p.id===id);if(dicho)audio.efecto('boton');if(!q)return;
    if(dicho&&d.cruce===(d.c.cruce||0)){d.c.quien=id;d.c.dicho=true;d.c.otro=0;}if(dicho&&d.c.f&&d.cruce===(d.c.cruce||0)){const v=this.vistas[id]??=[];v.push(d.c.f.map(x=>Math.round(x*100)));if(v.length>4)v.shift();}
    if(!q.vivo||!rival(s,this.yo,q))return;this.blanco={id,c:d.c};for(const g of d.golpes)if(alcance(g.k==='cuchillo'?CUCHILLO:ARMAS[g.k],g.m.dist)){this.marcar(g.m.cab?'cab':'');this.sumarGolpe(id,g.m,g.k);}this.enviarGolpe();
  }
  // Nombre encima de cada persona, para comprobar en la sala que la cámara los reconoce bien.
  async comprobar(seguir){
    const v=this.vision,z=$('nombres');v.zoom=1;v.alcance=15;v.poses=[];$('camara').hidden=false;$('camara').style.transform='';$('camara').play().catch(()=>{});v.encender(true);
    while(seguir()){const js=this.sala.estado.jugadores.filter(p=>p.conectado&&p.id!==this.sala.id),cs=v.cajas;repartir(cs,js);z.replaceChildren(...cs.map(c=>{const r=reconocer(c,js,null,c.tomados),p=v.enPantalla(c),e=document.createElement('b');e.textContent=r.q?r.q.nombre:r.duda?r.duda.map(x=>x.nombre).join(' / ')+' ?':T('Nadie de la sala');e.className=r.q?'':'mal';e.style.transform=`translate(${p.x|0}px,${Math.max(8,p.y-34)|0}px)`;return e;}));await new Promise(r=>setTimeout(r,120));}
    z.replaceChildren();this.cerrarCamara();
  }
  // Antes de la partida: la cámara mira a un amigo de frente y luego de espaldas, y guarda cómo va vestido.
  async registrar(alAvanzar,seguir){
    const v=this.vision;let fotos=[],frente=null,desde=0;v.zoom=1;v.alcance=12;v.poses=[];$('camara').hidden=false;$('camara').style.transform='';$('camara').play().catch(()=>{});v.encender(true);const antes=v.alVer;
    const resumir=l=>Array.from({length:64},(_,i)=>{const u=l.filter(x=>hayZona(x.f,i>>4));return u.length?Math.round(u.reduce((n,x)=>n+x.f[i],0)/u.length*100):0;});
    try{return await new Promise(ok=>{const fin=x=>{clearInterval(z);ok(x);},z=setInterval(()=>{if(!seguir())fin(null);else if(frente&&performance.now()-desde>14000)fin(frente);},150); // Si no se da la vuelta, sirve con el frente.
      v.alVer=()=>{const m=v.enMira(.25);if(!m?.caja.f)return;const c=m.caja;if(frente&&performance.now()-desde<2600)return;if(fotos.id!==c.id){fotos=[];fotos.id=c.id;}if(!hayZona(c.f,2))return;
        if(frente&&parecido(c.f,frente.ropa)<.35)return; // Se atravesó otra persona.
        fotos.push({f:[...c.f],v:{...(c.piel>.45?c.s:c.v)},piel:c.piel});alAvanzar(Math.min(1,fotos.length/9),!!frente);if(fotos.length<9)return;const l=fotos.slice(3),ropa=resumir(l);
        if(frente){fin({...frente,ropa2:ropa});return;}
        const col={};for(const x of l)for(const k in x.v)col[k]=(col[k]||0)+x.v[k]/l.length;const u=Object.entries(col).sort((a,b)=>b[1]-a[1])[0];
        frente={ropa,uniforme:u?.[1]>.15?u[0]:null,sin:l.filter(x=>x.piel>.45).length>l.length/2};desde=performance.now();fotos=[];alAvanzar(0,true);};});}
    finally{v.alVer=antes;this.cerrarCamara();}
  }
  // Si la partida empezó mientras se registraba o comprobaba, la cámara y el detector ya son del combate: no se apagan.
  cerrarCamara(){if(this.modo==='juego')return;this.vision.encender(false);$('camara').hidden=true;}
  sumarGolpe(a,m,k){if(this.pend&&(this.pend.a!==a||this.pend.arma!==k))this.enviarGolpe();const p=this.pend??={a,m:this.sala.estado.jugadores.find(q=>q.id===a)?.muertes,arma:k,n:0,c:0,dist:999,en:this.t};p.n++;p.c+=m.cab?1:0;p.dist=Math.min(p.dist,m.dist);if(p.n>=6||!ARMAS[k]?.auto)this.enviarGolpe();}
  enviarGolpe(){const p=this.pend;this.pend=null;if(p)this.sala.accion('golpe',{a:p.a,m:p.m,arma:p.arma,n:Math.min(6,p.n),cab:p.c*2>=p.n,dist:+p.dist.toFixed(1)});}
  // Cuchillo: golpe rápido a quien esté al frente y muy cerca.
  acuchillar(){
    const t=this.t,y=this.yo;if(!this.puede||t<this.sigCuch||t<y.huye)return;this.sigCuch=t+CUCHILLO.cad;this.sigTiro=Math.max(this.sigTiro,t+.45);this.recHasta=0;this.ads=false;this.vista.tajo();audio.efecto('zumbido');this.vibrar(30);
    if(this.hayBots){const c=this.camara.position;this.camara.getWorldDirection(this.dir);let m=null,d=CUCHILLO.max;for(const e of this.enemigos){if(!e.vivo)continue;const x=e.s.g.position.x-c.x,z=e.s.g.position.z-c.z,l=Math.hypot(x,z);if(l<d&&(x*this.dir.x+z*this.dir.z)/(l||1)>.8){d=l;m=e;}}
      if(m){this.chispa(this.w.copy(m.s.g.position).setY(PISO+1.25),.2);this.herirBot(m,CUCHILLO.dano*(y.doble>t||y.furia>t?2:1),false,'cuchillo');}return;}
    const p=this.stream&&this.vision.enMira(.45);if(!p)return;if(p.dist>CUCHILLO.max){this.decir('Acércate más para usar el cuchillo');return;}
    const q=this.identificar(p.caja,true);if(q==='aliado'){audio.efecto('aliado');return;}const m={...p,cab:false,dist:Math.min(p.dist,CUCHILLO.ef)};if(!q){this.guardarGolpe(m,'cuchillo');return;}if(!firme(p.caja)&&this.tumbaria(q,m,'cuchillo')){this.preguntar(p.caja,true);this.guardarGolpe(m,'cuchillo');return;}this.blanco={id:q.id,c:p.caja};this.enviarGolpe();this.marcar('');this.sala.accion('golpe',{a:q.id,m:q.muertes,arma:'cuchillo',n:1,cab:false,dist:+Math.min(p.dist,CUCHILLO.ef).toFixed(1)});
  }
  get zoomMira(){const d=ARMAS[this.arma.k];return d.zooms?d.zooms[this.nz%d.zooms.length]:d.zoom;}
  cambiarZoom(){if(!this.ads||!ARMAS[this.arma.k].zooms)return;this.nz++;audio.efecto('boton');}
  tocar(o,r,e,extra=0){
    e.s.h.Head.getWorldPosition(this.v);this.v.y+=.09;const ay=this.ads?.03:.015,m=this.w.copy(this.v).sub(o),l=m.dot(r);if(l>.2&&m.addScaledVector(r,-l).length()<.15+ay)return{e,cab:true,dist:l};
    extra+=(e.s.g.scale.x-1)*.4;const p=e.s.g.position,dx=p.x-o.x,dz=p.z-o.z,h=Math.hypot(r.x,r.z)||1e-6,k=(dx*r.x+dz*r.z)/(h*h);if(k<.2)return null;const y=o.y+r.y*k,lat=Math.hypot(o.x+r.x*k-p.x,o.z+r.z*k-p.z);return lat<.27+ay*2+extra&&y>PISO-.05&&y<this.v.y+.1+extra*.4?{e,cab:false,dist:k}:null;
  }
  lanzar(){if(!this.puede||this.granN<1||this.t<(this.sigGran||0)||this.t<this.yo.huye)return;this.granN--;this.sigGran=this.t+1.1;audio.efecto('pin');audio.frase('granada');const o=crearObjeto('granada');this.camara.getWorldDirection(this.dir);o.position.copy(this.camara.position).addScaledVector(this.dir,.5);this.mundo.add(o);
    const m=!this.hayBots&&this.stream?this.vision.enMira(.8):null,q=m&&m.dist<30&&this.identificar(m.caja);this.granadas.push({o,v:this.dir.clone().multiplyScalar(9.5).add(new V(0,3.2,0)),en:this.t+1.25,q:q&&q!=='aliado'?q.id:null});}
  // ---------- Pared de hielo ----------
  lanzarHielo(){
    const t=this.t,y=this.yo;if(!this.puede||!y.hielos||t<(this.sigHielo||0)||t<y.huye)return;this.sigHielo=t+1.2;audio.efecto('zumbido');this.vibrar(25);
    const o=new THREE.Mesh(this.geoC??=new THREE.IcosahedronGeometry(.13,0),this.matC??=new THREE.MeshStandardMaterial({color:'#bfe9ff',emissive:'#2a7db0',emissiveIntensity:.7,roughness:.1,flatShading:true}));this.camara.getWorldDirection(this.dir);const a=Math.atan2(this.dir.x,this.dir.z);o.position.copy(this.camara.position).addScaledVector(this.dir,.4);this.mundo.add(o);
    this.granadas.push({o,a,hielo:true,v:this.dir.clone().multiplyScalar(4.8).add(new V(0,1.6,0)),en:t+3});
  }
  levantarHielo(g){const o=crearMuro(),t=this.t;o.position.set(g.o.position.x,PISO,g.o.position.z);o.rotation.y=g.a;pintarMuro(o,1,0);this.mundo.add(o);this.muros.push({o,x:o.position.x,z:o.position.z,a:g.a,vida:REGLAS.muro,nace:t,hasta:t+REGLAS.muroDura});if(!this.hayBots)while(this.muros.length>1)this.mundo.remove(this.muros.shift().o);
    audio.efecto('hielo');this.vibrar([30,20,50]);for(let i=0;i<4;i++)this.efecto(this.nube,o.position.x+azar(-1,1),PISO+azar(.1,.6),o.position.z+azar(-.4,.4),{de:.5,a:1.8,dura:.6,op:.5,color:'#d8f2ff'});this.sala.accion('hielo',{});}
  enHielo(o,r){let m=null,d=Infinity;for(const x of this.muros){const k=cruce(x,o,r,PISO);if(k<d){d=k;m=x;}}return m&&{m,dist:d};}
  avanzarHielo(t,y){
    this.muros=this.muros.filter(m=>{const quitado=!this.hayBots&&t-m.nace>1.5&&!(y.muro>0&&t<y.muroHasta);if(!this.hayBots&&y.muro>0)m.vida=y.muro;const roto=this.hayBots&&m.vida<=0;
      if(roto||quitado||t>m.hasta||!y.vivo){this.mundo.remove(m.o);if(roto)audio.efecto('hieloroto');for(let i=0;i<5;i++)this.efecto(this.nube,m.x+azar(-1,1),PISO+azar(.2,1.5),m.z+azar(-.3,.3),{de:.3,a:1.3,dura:.5,op:.6,color:'#d8f2ff'});return false;}
      pintarMuro(m.o,tope(m.vida/REGLAS.muro,0,1),t-m.nace);return true;});
    // El hielo de los demás se dibuja delante de la persona que ve la cámara.
    const ver=new Set();if(!this.hayBots&&this.stream&&this.sala.estado.jugadores.some(p=>p.id!==this.sala.id&&p.vivo&&p.muro>0&&t<p.muroHasta))for(const c of this.vision.cajas){
      const r=reconocer(c,this.sala.estado.jugadores.filter(p=>p.conectado&&p.id!==this.sala.id),this.vistas,c.tomados),q=r.q;if(!q?.vivo||!(q.muro>0)||t>=q.muroHasta||ver.has(q.id))continue;ver.add(q.id);
      let o=this.ajenos.get(q.id);if(!o){o=crearMuro();o.nace=t;this.ajenos.set(q.id,o);this.mundo.add(o);}
      const e=this.vision.enPantalla(c),d=Math.max(1.2,this.vision.metros(c)-.4),alto=e.h*1.12/innerHeight*2*d/this.camara.projectionMatrix.elements[5];this.v.set(e.x/innerWidth*2-1,1-(e.y+e.h*1.03)/innerHeight*2,.5).unproject(this.camara).sub(this.camara.position).normalize();this.camara.getWorldDirection(this.dir);
      o.position.copy(this.camara.position).addScaledVector(this.v,d/Math.max(.2,this.v.dot(this.dir)));o.quaternion.copy(this.camara.quaternion);o.scale.set(alto/ALTO*.72,alto/ALTO,.2);pintarMuro(o,tope(q.muro/REGLAS.muro,0,1),t-o.nace);}
    for(const[id,o]of this.ajenos)if(!ver.has(id)){this.mundo.remove(o);this.ajenos.delete(id);}
  }
  bomba(i,mio){const vivos=this.enemigos.filter(e=>e.vivo);const e=mio&&vivos[0];const a=azar(-.7,.7),d=azar(5,10);this.camara.getWorldDirection(this.dir);const b=Math.atan2(this.dir.x,this.dir.z)+a;const p=e?e.s.g.position.clone():new V(this.camara.position.x+Math.sin(b)*d,PISO,this.camara.position.z+Math.cos(b)*d);this.estallar(p,.9);if(e)this.herirBot(e,999,false,'aereo');}
  estallar(p,vol=1){
    audio.explosion(vol);this.vibrar([140,40,90]);const l=Math.hypot(p.x-this.camara.position.x,p.z-this.camara.position.z);this.coz=Math.min(3,(this.coz||0)+14/Math.max(3,l));
    for(let i=0;i<4;i++)this.efecto(this.fuego,p.x+azar(-.7,.7),p.y+azar(.2,1.3),p.z+azar(-.7,.7),{de:.6,a:3.4,dura:.32+i*.06,ad:true,op:1});for(let i=0;i<7;i++)this.efecto(this.nube,p.x+azar(-1,1),p.y+azar(.2,1),p.z+azar(-1,1),{de:.9,a:3.6,dura:1.3+Math.random()*.7,op:.75,color:i%2?'#4d4943':'#7a7468',sube:.9});
  }
  efecto(map,x,y,z,{de=.2,a=.2,dura=.1,ad=false,op=1,color='#fff',sube=0}){if(this.efectos.length>46)return;const o=new THREE.Sprite(new THREE.SpriteMaterial({map,color,transparent:true,depthWrite:false,opacity:op,fog:false,blending:ad?THREE.AdditiveBlending:THREE.NormalBlending,rotation:Math.random()*6}));o.position.set(x,y,z);o.scale.setScalar(de);this.mundo.add(o);this.efectos.push({o,de,a,dura,op,sube,n:0});}
  chispa(p,s){this.efecto(this.fuego,p.x,p.y,p.z,{de:s,a:s*1.8,dura:.09,ad:true});}
  trazo(l,desde=null,hasta=null){
    if(!this.geoT){this.geoT=new THREE.CylinderGeometry(.008,.008,1,5).rotateX(Math.PI/2);this.matT=new THREE.MeshBasicMaterial({color:'#ffd98a',transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});}
    const a=desde||this.camara.localToWorld(new V(.12,-.1,-.8)),b=hasta||this.camara.position.clone().addScaledVector(this.dir,l),o=new THREE.Mesh(this.geoT,this.matT),d=a.distanceTo(b);o.lookAt(1,0,0);o.position.copy(a);o.lookAt(b);o.scale.z=Math.min(2.6,d*.5);this.mundo.add(o);this.efectos.push({o,tr:1,dirT:b.clone().sub(a).normalize(),lar:d,ini:a,dura:Math.min(.16,d/90),n:0});
  }
  // ---------- Soldados enemigos ----------
  crearBot(){
    const s=this.sala.estado,ola=s.modo==='horda'?s.oleada:1+Math.floor((REGLAS.botsRoyale-s.bots)/6);this.camara.getWorldDirection(this.dir);const a=Math.atan2(this.dir.x,this.dir.z)+azar(-1.15,1.15)*(Math.random()<.2?2:1),r=azar(12,16),k=['fusil','subfusil','fusil','escopeta','francotirador'][Math.random()*Math.min(5,2+ola)|0];
    const u=['noche','desierto','selva','carbono','sangre'][Math.random()*Math.min(5,2+ola)|0],so=new Soldado({look:{u,v:ola>3?'#c22318':'#d08a1e',t:Math.random()*5|0,e:azar(.97,1.05)},arma:k});so.g.position.set(this.camara.position.x+Math.sin(a)*r,PISO,this.camara.position.z+Math.cos(a)*r);
    const e={s:so,k,vivo:true,vida:90+ola*10,ola,f:'correr',hasta:0,punta:azar(.55,.8),vel:2.7+ola*.16,espera:Math.max(.55,1.15-ola*.07),fd:1+ola*.06};this.mundo.add(so.g);this.enemigos.push(e);this.destino(e);so.anim('Run');
  }
  // Oleadas: cada soldado sale por un lado distinto alrededor tuyo.
  crearDeOleada(){
    const o=this.sala.estado.oleada,D=dificultad(o),jefe=D.jefe&&this.jefeOla!==o,x=Math.random(),tipo=jefe?'jefe':x<D.corredor?'corredor':x<D.corredor+D.blindado?'blindado':'';if(jefe)this.jefeOla=o;
    this.lado+=2.4+azar(-.35,.35);const r=azar(12,16),k=jefe||tipo==='blindado'?'fusil':['fusil','subfusil','fusil','escopeta','francotirador'][Math.random()*Math.min(5,2+o)|0],u=jefe?'sangre':tipo==='blindado'?'carbono':['noche','desierto','selva'][Math.random()*Math.min(3,1+o)|0];
    const so=new Soldado({look:{u,v:tipo?'#c22318':'#d08a1e',t:Math.random()*5|0,e:jefe?1.32:tipo==='blindado'?1.12:azar(.97,1.05)},arma:k});so.g.position.set(this.camara.position.x+Math.sin(this.lado)*r,PISO,this.camara.position.z+Math.cos(this.lado)*r);if(tipo==='corredor'){so.arma.g.visible=false;so.filo=new THREE.Mesh(this.geoF??=new THREE.ConeGeometry(.028,.34,4).translate(0,.2,0).scale(1,1,.35),this.matF??=new THREE.MeshStandardMaterial({color:'#cfd6db',metalness:.9,roughness:.25}));so.g.add(so.filo);}
    const vida=D.vida*(jefe?7:tipo==='blindado'?2.4:tipo==='corredor'?.8:1),e={s:so,k,tipo,vivo:true,vida,tope:vida,ola:o,f:'correr',hasta:0,punta:D.punta*azar(.85,1.1),vel:D.vel*(jefe?.75:tipo==='blindado'?.75:tipo==='corredor'?1.35:1),espera:D.espera,fd:D.dano*(jefe?1.4:1)};this.mundo.add(so.g);this.enemigos.push(e);if(tipo==='corredor')so.anim('Run',{vel:1.35});else{this.destino(e);so.anim('Run');}
  }
  // Corredor: no dispara, llega hasta ti y acuchilla. El hielo lo detiene.
  correrHacia(e,dt,t,dx,dz,dist){
    const f=e.s.filo,h0=e.s.h;h0.WristR.getWorldPosition(this.v);h0.LowerArmR.getWorldPosition(this.w);const d=this.v.clone().sub(this.w).normalize().add(new V(0,.7,0)).normalize();f.position.copy(e.s.g.worldToLocal(this.v));f.quaternion.setFromUnitVectors(new V(0,1,0),d).premultiply(e.s.g.quaternion.clone().invert());
    const p=e.s.g.position,r=this.v.set(dx/(dist||1),0,dz/(dist||1)),h=this.muros.length?this.enHielo(this.w.set(p.x,PISO+1,p.z),r):null,muro=h&&h.dist<Math.min(dist,.9)?h.m:null;
    if(dist>1.5&&!muro){p.x+=r.x*e.vel*dt;p.z+=r.z*e.vel*dt;if(t>(e.sig||0)-.3)e.s.anim('Run',{vel:1.35});}
    else if(t>(e.sig||0)&&this.yo.vivo){e.sig=t+1.1;e.s.anim('Sword_Slash',{vez:true,mezcla:.06});audio.efecto('zumbido');if(muro){muro.vida-=40;audio.efecto('hielogolpe');}else if(t>=this.yo.inmune){this.sala.accion('dano',{n:Math.min(60,Math.round(15*e.fd))});this.origen(p);}}
  }
  destino(e){const p=e.s.g.position,c=this.camara.position,a=Math.atan2(p.x-c.x,p.z-c.z)+azar(-.55,.55),r=e.k==='escopeta'?azar(3,5):e.k==='francotirador'?azar(10,14):azar(5,10);e.x=c.x+Math.sin(a)*r;e.z=c.z+Math.cos(a)*r;e.f='correr';e.s.anim('Run',{vel:1.15});}
  quitarBot(e){this.mundo.remove(e.s.g);e.s.soltar();}
  herirBot(e,d,cab,arma){if(!e.vivo)return;e.vida-=d;e.pausa=this.t+.22;this.marcar(cab?'cab':'');this.numero(Math.min(d,300),cab);if(e.vida>0)return;e.vivo=false;e.muere=0;e.s.anim('Death',{vez:true,mezcla:.08});e.cae=arma==='granada'||arma==='aereo'?3:1;this.sala.accion('bot',{cab,arma});this.festejar(cab,T('Soldado enemigo'));}
  moverBot(e,dt,t){
    const p=e.s.g.position,c=this.camara.position;if(!e.vivo){e.muere+=dt;e.s.avanzar(dt,true);if(e.muere>1.6)p.y-=dt*.9;if(e.s.arma.g.position.y>.1){e.s.arma.g.position.y-=dt*2.4;e.s.arma.g.rotation.z+=dt*3;}return e.muere<3;}
    const dx=c.x-p.x,dz=c.z-p.z,dist=Math.hypot(dx,dz);let mira=Math.atan2(dx,dz);
    if(t<(e.pausa||0)&&e.tipo!=='jefe'){/* Aturdido por el impacto. */}
    else if(e.tipo==='corredor')this.correrHacia(e,dt,t,dx,dz,dist);
    else if(e.f==='correr'){const x=e.x-p.x,z=e.z-p.z,l=Math.hypot(x,z),v=e.vel*dt;if(l<.25){e.f='apuntar';e.hasta=t+e.espera;e.s.anim('Idle_Gun_Pointing');}else{p.x+=x/l*Math.min(l,v);p.z+=z/l*Math.min(l,v);mira=Math.atan2(x,z);}}
    else if(e.f==='apuntar'&&t>=e.hasta){if(this.yo.vivo){e.f='rafaga';e.balas=e.k==='escopeta'||e.k==='francotirador'?1:e.tipo==='jefe'?9:3+Math.min(3,e.ola>>1);e.sig=t;}else e.hasta=t+1;}
    else if(e.f==='rafaga'&&t>=e.sig){e.sig=t+.13;this.tiroBot(e,dist,t);if(--e.balas<=0)this.destino(e);}
    let g=mira-e.s.g.rotation.y;g=Math.atan2(Math.sin(g),Math.cos(g));e.s.g.rotation.y+=g*Math.min(1,dt*9);e.s.apunta+=((e.f==='correr'?.15:1)-e.s.apunta)*Math.min(1,dt*9);e.s.mirada=Math.atan2(c.y-(PISO+1.4),dist);e.s.avanzar(dt,e.tipo==='corredor');if(dist>26&&e.tipo!=='corredor')this.destino(e);return true;
  }
  // La bala va a donde estabas hace un instante: si te mueves, falla.
  tiroBot(e,dist,t){
    const c=this.camara.position,v=this.trail.find(p=>p[0]>t-.45)||[t,c.x,c.z],mov=Math.hypot(c.x-v[1],c.z-v[2]),b=e.s.boca(new V());e.disparo=t;this.chispa(b,.5);this.v.copy(b).sub(c).applyQuaternion(this.camara.quaternion.clone().invert());const pan=tope(this.v.x/6,-1,1);audio.lejos(dist,pan);
    const fuera=Math.abs(this.v.x)>-this.v.z*1.2||this.v.z>0,aviso=!e.aviso;e.aviso=1;const da=!aviso&&mov<.55&&Math.random()<e.punta*(fuera?.45:1)*tope(1.25-dist/22,.35,1)&&this.t>=this.yo.inmune;const linea=new V().copy(c).sub(b),largo=linea.length(),h=this.muros.length&&this.enHielo(b,linea.divideScalar(largo));if(h&&h.dist<largo){h.m.vida-=({fusil:11,subfusil:8,escopeta:34,francotirador:45})[e.k];this.trazo(0,b,b.clone().addScaledVector(linea,h.dist));this.chispa(b.clone().addScaledVector(linea,h.dist),.2);audio.efecto('hielogolpe');return;}this.trazo(0,b,new V(v[1]+(da?0:azar(-.8,.8)),da?-.15:azar(-.5,.5),v[2]+(da?0:azar(-.8,.8))));
    if(da){const n={fusil:9,subfusil:7,escopeta:Math.round(tope(40-dist*4,8,34)),francotirador:38}[e.k];this.sala.accion('dano',{n:Math.min(80,Math.round(n*e.fd))});this.origen(b);}else{audio.efecto('zumbido');if(aviso)this.origen(b);}
  }
  origen(b){this.v.copy(b).sub(this.camara.position).applyQuaternion(this.camara.quaternion.clone().invert());const d=$('direccion');d.style.setProperty('--a',Math.atan2(this.v.x,-this.v.z)+'rad');d.classList.remove('va');void d.offsetWidth;d.classList.add('va');}
  // ---------- Cajas de suministros ----------
  soltarCaja(){this.camara.getWorldDirection(this.dir);const a=Math.atan2(this.dir.x,this.dir.z)+azar(-1.2,1.2),r=azar(4.5,7),o=crearObjeto('caja');o.position.set(this.camara.position.x+Math.sin(a)*r,9,this.camara.position.z+Math.cos(a)*r);o.rotation.y=a;
    const h=new THREE.Mesh(this.geoH??=new THREE.CylinderGeometry(.05,.3,7,12,1,true),this.matH??=new THREE.MeshBasicMaterial({color:'#e2482d',transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));h.position.y=3.6;o.add(h);this.mundo.add(o);this.cajas.push({o,hasta:this.t+32});audio.frase('botin');this.aviso(T('Suministros en la zona'));}
  // Dónde se ve cada caja en la pantalla y qué tan grande se ve.
  cajaEn(c){const p=this.w.copy(c.o.position).project(this.camara);if(p.z>1||c.o.position.y>PISO+1.6)return null;return{x:(p.x*.5+.5)*innerWidth,y:(-p.y*.5+.5)*innerHeight,r:Math.max(64,.8/this.camara.position.distanceTo(c.o.position)*this.camara.projectionMatrix.elements[5]*innerHeight/2)};}
  // Se recogen tocándolas con el dedo. Sin coordenadas (teclado), la más cercana al centro.
  recoger(x,y){if(!this.puede)return false;const libre=x===undefined;let m=null,md=1e9;for(const c of this.cajas){const p=this.cajaEn(c);if(!p)continue;const d=Math.hypot(p.x-(libre?innerWidth/2:x),p.y-(libre?innerHeight/2:y));if((libre||d<p.r)&&d<md){md=d;m=c;}}
    if(!m||this.t-this.yo.ultCaja<.9)return false;this.abrir(m);return true;}
  pintarCajas(){const z=$('tocar');for(let i=0;i<2;i++){const e=z.children[i],p=this.puede&&!this.ads&&this.cajas[i]&&this.cajaEn(this.cajas[i]);e.hidden=!p||p.x<0||p.x>innerWidth;if(!e.hidden){e.style.transform=`translate(${p.x|0}px,${p.y|0}px)`;}}}
  abrir(c){this.mundo.remove(c.o);this.cajas=this.cajas.filter(x=>x!==c);for(let i=0;i<4;i++)this.efecto(this.nube,c.o.position.x+azar(-.4,.4),c.o.position.y+azar(0,.5),c.o.position.z,{de:.4,a:1.7,dura:.6,op:.6,color:'#b9ad8c'});
    const y=this.yo,ops=['hielo','hielo','escudo','chaleco','municion','doble'];if(y.vida<55)ops.push('botiquin','botiquin');this.sala.accion('caja',{que:ops[Math.random()*ops.length|0]});}
  huir(){const y=this.yo;if(!this.puede||this.t-y.ultHuida<REGLAS.huidaEspera)return;this.recHasta=0;this.sala.accion('huir',{});}
  caminar(dt){
    const y=this.yo,k=this.teclas||{};let x=this.joy.x+(k.KeyD?1:0)-(k.KeyA?1:0),z=-this.joy.y+(k.KeyW?1:0)-(k.KeyS?1:0);const huye=this.t<y.huye;if(!this.hayBots){x=z=0;}else if(huye&&!x&&!z)z=-1;
    const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}let v=huye?6.2:this.ads?1.5:2.9;this.camara.getWorldDirection(this.dir);const h=Math.hypot(this.dir.x,this.dir.z)||1,fx=this.dir.x/h,fz=this.dir.z/h;let mx=(fx*z-fz*x)*v*dt,mz=(fz*z+fx*x)*v*dt;
    if(this.zancada>0){const p=Math.min(this.zancada,dt*1.9);this.zancada-=p;mx+=fx*p;mz+=fz*p;}
    const paso=Math.hypot(mx,mz);if(paso&&this.muros.length){const h=this.enHielo(this.camara.position,this.w.set(mx/paso,0,mz/paso));if(h&&h.dist<paso+.35)mx=mz=0;}
    this.camara.position.x+=mx;this.camara.position.z+=mz;const vel=dt?Math.hypot(mx,mz)/dt:0;this.mov=(this.mov||0)+(Math.min(1.4,vel/2.9)-(this.mov||0))*Math.min(1,dt*8);this.trail.push([this.t,this.camara.position.x,this.camara.position.z]);while(this.trail[0]?.[0]<this.t-1)this.trail.shift();this.cielo.position.copy(this.camara.position);this.piso.position.x=Math.round(this.camara.position.x/6.15)*6.15;this.piso.position.z=Math.round(this.camara.position.z/6.15)*6.15;
  }
  // ---------- Cada cuadro ----------
  avanzar(dt){
    const s=this.sala.estado,y=this.yo,t=this.t;if(!y)return;
    if(this.giro){
      this.qP.copy(this.qC).multiply(this.q);const mira=this.ads&&ARMAS[this.arma.k].mirilla;
      if(mira){const a=this.qS.angleTo(this.qP);this.qS.slerp(this.qP,Math.min(1,dt*(3.5+a*420)));}else this.qS.slerp(this.qP,Math.min(1,dt*30+(this.qS.angleTo(this.qP)<.004?1:0)));this.camara.quaternion.copy(mira?this.qS:this.qP);}
    else this.camara.quaternion.setFromEuler(this.e.set(this.pitch,this.yaw,0,'YXZ'));
    // Mira telescópica: se filtra el temblor de la mano y el video se corre lo mismo, para que retícula e imagen coincidan.
    this.corre=[0,0];if(this.giro){const c=new THREE.Euler().setFromQuaternion(this.qP,'YXZ'),p=new THREE.Euler().setFromQuaternion(this.camara.quaternion,'YXZ');this.vision.pose(c.y,c.x,p.y,p.x);const v=$('camara');if(this.stream&&v.videoWidth){const k=this.vision.focal*this.vision.escala()*this.camara.zoom;this.corre=[Math.atan2(Math.sin(p.y-c.y),Math.cos(p.y-c.y))*k,(p.x-c.x)*k];}}else this.vision.pose(0,0);
    const c=Math.ceil(-t);if(t<0&&c!==this.cuentaN&&c<=3){this.cuentaN=c;audio.efecto('cuenta');this.aviso(String(c));}if(t>=0&&this.cuentaN){this.cuentaN=0;audio.efecto('cuenta',1);audio.frase('adelante',true);this.aviso(T('Fuego libre'));}
    if(this.vivoAntes&&!y.vivo){this.vivoAntes=false;this.arsenal(false);this.tiros=[];this.gatillo=this.ads=false;this.recHasta=0;audio.efecto('derrota');audio.frase('caido',true);this.vibrar([200,80,300]);}
    if(!this.vivoAntes&&y.vivo){this.vivoAntes=true;this.matador=this.muerte=this.atacante=null;this.llenar();this.granN=2;this.trail=[];for(const e of this.enemigos)if(e.vivo)this.destino(e);}
    const total=y.vida+y.placas+Math.max(0,y.escudo);if(this.vidaAntes&&y.ultDano!==this.danoAntes&&total<this.vidaAntes){audio.efecto(y.escudo>0?'burbuja':'dano');this.vibrar(y.escudo>0?25:[70,30,50]);const f=$('sangre');f.classList.remove('va');void f.offsetWidth;f.classList.add('va');this.coz=Math.min(2,(this.coz||0)+.5);if(t-(this.ultGrito||-9)>9&&y.vida<80){this.ultGrito=t;audio.frase('mequema');}}this.vidaAntes=total;this.danoAntes=y.ultDano;
    if(y.vivo&&y.vida<35&&t>(this.sigCor||0)){this.sigCor=t+.85;audio.efecto('corazon');}
    if(this.puede){this.caminar(dt);if(this.gatillo)this.disparar();if(this.recHasta&&t>=this.recHasta){const a=this.arma,n=Math.min(ARMAS[a.k].carg-a.balas,a.reserva);a.balas+=n;a.reserva-=n;this.recHasta=0;}
      if(t>this.sigCaja&&this.cajas.length<2){this.sigCaja=t+azar(20,30);this.soltarCaja();}}
    if(this.duda&&$('duda').hidden&&t>this.duda.ver)$('duda').hidden=false;if(this.corregible&&(t>this.corregible.hasta||!y.vivo)){this.corregible=null;$('no-era').hidden=true;}
    if(this.duda&&(t>this.duda.hasta||!y.vivo)){this.duda=null;$('duda').hidden=true;}
    if(this.pend&&t-this.pend.en>.16)this.enviarGolpe();
    if(this.hayBots&&t>=0&&!s.pausaHasta){const quedan=(s.modo==='horda'?s.faltan:s.bots),v=this.enemigos.filter(e=>e.vivo).length,D=s.modo==='horda'?dificultad(s.oleada):null,max=Math.min(quedan,D?Math.min(D.juntos,this.calidad<.6?4:8):this.calidad<.6?3:Math.min(4,2+Math.floor(t/40)));if(v<max&&t>this.sigBot){this.sigBot=t+(D?Math.max(.35,1.5-s.oleada*.1):azar(.7,1.9));if(D)this.crearDeOleada();else this.crearBot();}}
    this.enemigos=this.enemigos.filter(e=>this.moverBot(e,dt,t)||(this.quitarBot(e),false));
    this.avanzarHielo(t,y);this.pintarCajas();this.cajas=[...this.cajas].filter(c=>{c.o.position.y=Math.max(PISO+.27,c.o.position.y-dt*3.2);if(this.puede&&this.hayBots&&Math.hypot(c.o.position.x-this.camara.position.x,c.o.position.z-this.camara.position.z)<1.2&&c.o.position.y<PISO+.5&&t-y.ultCaja>.9){this.abrir(c);return false;}if(t<c.hasta)return true;this.mundo.remove(c.o);return false;});
    this.granadas=this.granadas.filter(g=>{g.v.y-=9.8*dt;g.o.position.addScaledVector(g.v,dt);g.o.rotation.x+=dt*9;if(g.hielo){if(g.o.position.y>PISO+.1&&t<g.en)return true;this.mundo.remove(g.o);if(y.vivo)this.levantarHielo(g);return false;}if(g.o.position.y<PISO+.07){g.o.position.y=PISO+.07;g.v.y*=-.35;g.v.x*=.6;g.v.z*=.6;}if(t<g.en)return true;this.mundo.remove(g.o);this.estallar(g.o.position);for(const e of this.enemigos){const d=e.s.g.position.distanceTo(g.o.position);if(e.vivo&&d<4)this.herirBot(e,170*(1-d/6),false,'granada');}if(g.q)this.sala.accion('golpe',{a:g.q,arma:'granada',n:1,cab:false,dist:0});return false;});
    this.efectos=this.efectos.filter(f=>{f.n+=dt/f.dura;if(f.n>=1){this.mundo.remove(f.o);if(!f.tr)f.o.material.dispose();return false;}if(f.tr)f.o.position.copy(f.ini).addScaledVector(f.dirT,f.lar*f.n);else{f.o.scale.setScalar(f.de+(f.a-f.de)*f.n);f.o.material.opacity=f.op*(1-f.n);f.o.position.y+=f.sube*dt;}return true;});
    // Zoom de la mira: la cámara real y el mundo 3D crecen juntos.
    const z=this.ads&&y.vivo?this.zoomMira:1;this.camara.zoom+=(z-this.camara.zoom)*Math.min(1,dt*14);this.camara.updateProjectionMatrix();this.vision.zoom=this.camara.zoom;
    this.coz=(this.coz||0)*Math.exp(-dt*11);this.abre=Math.max(0,(this.abre||0)-dt*2.6);const q=this.coz,sx=q*azar(-3,3),sy=q*9;$('camara').style.transform=`translate(${(sx+this.corre[0]).toFixed(1)}px,${(sy+this.corre[1]).toFixed(1)}px) scale(${(this.camara.zoom*(1+q*.012)).toFixed(4)})`;
    const ex=new THREE.Euler().setFromQuaternion(this.camara.quaternion,'YXZ'),gy=dt?tope((ex.y-(this.ey??ex.y))/dt,-3,3):0,gx=dt?tope((ex.x-(this.ex??ex.x))/dt,-3,3):0;this.ey=ex.y;this.ex=ex.x;
    this.vista.avanzar(dt,{ads:this.ads,recarga:this.recHasta?tope((t-this.recIni)/(this.recHasta-this.recIni),.001,1):0,mov:this.mov||0,giro:{x:-gy*.3,y:gx*.3}});this.tablero(s,y,t);
  }
  tablero(s,y,t){
    const m=$('mira'),a=this.arma,d=ARMAS[a.k];m.style.setProperty('--s',(this.ads?3:9+(this.abre||0)*20+(this.mov||0)*8).toFixed(1)+'px');const sn=d.mirilla&&this.ads&&this.vista.ads>.85;$('mirilla').hidden=$('zoom').hidden=!sn;$('juego').classList.toggle('en-mirilla',sn);m.hidden=sn||!y.vivo||!!this.recHasta;m.classList.toggle('ads',this.ads);
    if(performance.now()-(this.ultTab||0)<90)return;this.ultTab=performance.now();const tx=(id,x)=>{const e=$(id);if(e.textContent!==String(x))e.textContent=x;},pc=x=>tope(x*100,0,100)+'%';
    $('b-vida').style.width=pc(y.vida/REGLAS.vida);$('b-vida').parentElement.classList.toggle('baja',y.vida<35);$('b-placa').style.width=pc(y.placas/REGLAS.chalecoMax);tx('n-vida',Math.ceil(y.vida));
    const esc=t<y.escudoHasta&&y.escudo>0;$('burbuja').hidden=!esc;if(esc)$('burbuja').style.setProperty('--k',y.escudo/REGLAS.escudo);$('usar-escudo').hidden=!y.escudos&&!esc;tx('n-escudo',esc?Math.ceil(y.escudoHasta-t)+' s':y.escudos);$('usar-escudo').classList.toggle('activo',esc);
    const falta=REGLAS.huidaEspera-(t-y.ultHuida),h=$('huir');h.classList.toggle('activo',t<y.huye);h.classList.toggle('espera',falta>0&&t>=y.huye);h.classList.toggle('urge',falta<=0&&t-y.ultDano<1.5&&y.vivo);tx('n-huir',t<y.huye?T('Corre'):falta>0?Math.ceil(falta)+' s':T('Huir'));$('velocidad').hidden=!(t<y.huye);
    tx('n-balas',this.recHasta?'--':a.balas);tx('n-reserva',a.reserva===Infinity?'∞':a.reserva);tx('n-arma',T(d.n)+' · '+d.max+' m');$('n-balas').classList.toggle('poca',a.balas<=d.carg*.25);tx('n-gran',this.granN);tx('n-hielo',y.hielos);$('hielo').classList.toggle('espera',!y.hielos);
    const vivos=s.jugadores.filter(p=>p.conectado&&p.vivo).length;let obj='',val='',sub='';const mm=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
    if(s.modo==='royale'){const n=s.solo?s.bots:vivos-(y.vivo?1:0);obj=T('Enemigos');val=n;const g=gasDe(s,t);sub=t<REGLAS.gasEn?T('Gas en {t}',{t:mm(Math.max(0,REGLAS.gasEn-Math.max(0,t)))}):T('Gas activo');if(!g&&t>REGLAS.gasEn-30&&!this.anuncios.gas30){this.anuncios.gas30=1;audio.efecto('cuenta',1);this.aviso(T('Gas en 30 segundos'));}if(g&&!this.anuncios.gas){this.anuncios.gas=1;audio.frase('gas',true);this.aviso(T('El gas avanza'));}if(n<=3&&s.solo&&!this.anuncios.u){this.anuncios.u=1;audio.frase('ultimos');}$('gas').style.opacity=y.vivo&&g?Math.min(.75,.32+g*.08):0;}
    else{$('gas').style.opacity=0;if(s.modo==='horda'){obj=T('Oleada {n}',{n:s.oleada});val=s.faltan;sub=s.pausaHasta?T('Siguiente en {n}',{n:Math.max(0,Math.ceil(s.pausaHasta-t))}):T('Enemigos restantes');const j=this.enemigos.find(e=>e.vivo&&e.tipo==='jefe');if(j)sub=T('Jefe')+' '+Math.ceil(j.vida/j.tope*100)+' %';}else{const r=Math.max(0,s.minutos*60-Math.max(0,t));obj=T(MODOS[s.modo].n);val=mm(r);if(s.modo==='equipos'){const e={alfa:0,bravo:0};s.jugadores.forEach(p=>e[p.equipo]+=p.bajas);sub=`Alfa ${e.alfa} · Bravo ${e.bravo}`;}else{const l=[...s.jugadores].sort((a,b)=>b.bajas-a.bajas);sub=T('Líder: {x}',{x:l[0].nombre+' '+l[0].bajas});}if(r<=60&&!this.anuncios.m){this.anuncios.m=1;audio.frase('minuto');}if(r<=10&&!this.anuncios.d){this.anuncios.d=1;audio.frase('diezseg',true);}}}
    tx('objetivo',obj);tx('valor',val);tx('detalle',sub);tx('n-bajas',y.bajas);tx('n-puntos',y.puntos);
    const cl=y.listas.join();if(cl!==this.claveR){this.claveR=cl;$('rachas').replaceChildren(...y.listas.map(r=>{const b=document.createElement('button');b.className='racha r-'+r;b.innerHTML='<svg viewBox="0 0 24 24"><use href="#i-'+r+'"/></svg>';b.append(T(RACHAS[r].n));b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.sala.accion('racha',{r});});return b;}));}
    const at=y.vivo&&this.atacante?.[1]>t&&this.atacante[0],gas=y.vivo&&gasDe(s,t)>0;tx('potencia',at?T('Te dispara {x}',{x:this.nombre(at)}):gas?T('El gas te está quitando vida'):y.furia>t?T('Modo furia')+' '+Math.ceil(y.furia-t):y.doble>t?T('Daño doble')+' '+Math.ceil(y.doble-t):t<y.inmune?T('Protegido'):'');$('potencia').classList.toggle('peligro',!!(at||gas));
    $('muerto').hidden=y.vivo;if(!y.vivo){const f=this.muerte;tx('m-quien',this.matador?T('Te eliminó {x}',{x:this.nombre(this.matador)}):f?.arma==='gas'?T('Te mató el gas'):T('Caíste en combate'));tx('m-como',this.matador&&f?[this.nomArma(f.arma),f.dist?f.dist+' m':'',f.cab?T('Tiro a la cabeza'):''].filter(Boolean).join(' · '):'');tx('m-que',s.modo==='royale'?T('Solo una vida. Sigue mirando quién gana.'):s.modo==='horda'?T('Vuelves en la próxima oleada'):T('Vuelves en {n}',{n:Math.max(0,Math.ceil(REGLAS.reaparece-(t-y.caidoEn)))}));}
    $('juego').classList.toggle('caido',!y.vivo);this.pintarRadar(t);this.marcasUAV(t);
    const p=!this.hayBots&&this.stream?this.vision.enMira(this.ayuda):null,q=p&&this.identificar(p.caja),dis=p?p.dist:this.enemigoEnMira(),fz=dis?alcance(d,dis):0,por=this.motivo&&performance.now()<this.motivo[1]?this.motivo[0]:p&&!q&&this.caido&&t>this.multi[1]+2.2?T('{x} ya cayó',{x:this.caido}):'',fuera=!!(p&&!q&&this.caido);tx('en-mira',por||(q==='aliado'?T('Aliado'):q?q.nombre+' · '+Math.round(dis)+' m':!p&&dis&&!sn?Math.round(dis)+' m':''));const blanco=!!q&&q!=='aliado'||!p&&!!dis;m.classList.toggle('rojo',blanco&&fz>.75);m.classList.toggle('medio',blanco&&fz>0&&fz<=.75);m.classList.toggle('lejos',blanco&&!fz);m.classList.toggle('verde',q==='aliado');
    // Esquinas sobre la persona que el celular está viendo: si no salen, todavía no la detecta.
    const mk=$('visto'),cv=!this.hayBots&&this.stream&&y.vivo?(p?.caja||this.vision.enMira(1.2)?.caja):null;mk.hidden=!cv;if(cv){const o=this.vision.enPantalla(cv),an=cv.w*this.vision.escala()*this.camara.zoom;mk.style.transform=`translate(${(o.x-an/2)|0}px,${o.y|0}px)`;mk.style.width=Math.max(18,an|0)+'px';mk.style.height=Math.max(26,o.h|0)+'px';mk.className=!p?'':fuera?'fuera':q==='aliado'?'amigo':q&&fz>0?'listo':'';}
    if(sn){const v=$('mirilla');v.classList.toggle('fijo',blanco&&fz>0);v.classList.toggle('amigo',q==='aliado');tx('mir-dist',dis?Math.round(dis)+' m':'--- m');tx('zoom','x'+this.zoomMira);}
    tx('detector',this.hayBots?'':T(!this.stream?'Sin cámara no puedes disparar a tus amigos':this.vision.fallo?'Este celular no pudo iniciar el detector':!this.vision.lista?'Cargando detector de personas':!this.sala.conectada?'Sin conexión. Reconectando':''));
  }
  enemigoEnMira(){this.camara.getWorldDirection(this.dir);const r=this.dir.clone();return Math.min(...this.enemigos.map(e=>e.vivo&&this.tocar(this.camara.position,r,e)?.dist||Infinity),1e9)%1e9;}
  pintarRadar(t){
    const c=$('radar');c.hidden=!this.hayBots;$('flechas').hidden=c.hidden;if(c.hidden)return;const x=c.getContext('2d'),R=64;x.clearRect(0,0,128,128);x.save();x.beginPath();x.arc(R,R,62,0,7);x.clip();x.fillStyle='rgba(8,14,12,.62)';x.fillRect(0,0,128,128);x.strokeStyle='rgba(150,190,165,.28)';for(const r of[21,42,62]){x.beginPath();x.arc(R,R,r,0,7);x.stroke();}x.fillStyle='rgba(160,215,180,.13)';x.beginPath();x.moveTo(R,R);x.arc(R,R,62,-2.1,-1.04);x.fill();
    const uav=t<this.uav;if(uav){const a=t*3%6.283;x.strokeStyle='rgba(160,230,190,.7)';x.beginPath();x.moveTo(R,R);x.lineTo(R+Math.cos(a)*62,R+Math.sin(a)*62);x.stroke();}
    this.camara.getWorldDirection(this.dir);const h=Math.atan2(this.dir.x,-this.dir.z),punto=(p,col,r)=>{const dx=p.x-this.camara.position.x,dz=p.z-this.camara.position.z,a=Math.atan2(dx,-dz)-h,l=Math.min(58,Math.hypot(dx,dz)*3.6);x.fillStyle=col;x.beginPath();x.arc(R+Math.sin(a)*l,R-Math.cos(a)*l,r,0,7);x.fill();};
    for(const e of this.enemigos)if(e.vivo&&(uav||this.sala.estado.modo==='horda'||t-(e.disparo??-9)<2.2))punto(e.s.g.position,e.tipo==='jefe'?'#ffd34d':'#ff4a36',e.tipo==='jefe'?6:4);
    // Flechas hacia los que vienen por los lados o por la espalda.
    const fl=this.sala.estado.modo==='horda'&&this.yo.vivo?this.enemigos.filter(e=>e.vivo).map(e=>{const dx=e.s.g.position.x-this.camara.position.x,dz=e.s.g.position.z-this.camara.position.z,a=Math.atan2(dx,-dz)-h;return[Math.atan2(Math.sin(a),Math.cos(a)),Math.hypot(dx,dz)];}).filter(x=>Math.abs(x[0])>.75).sort((a,b)=>a[1]-b[1]):[];[...$('flechas').children].forEach((f,i)=>{const x=fl[i];f.hidden=!x;if(x){f.style.transform=`rotate(${x[0]}rad)`;f.style.opacity=tope(1.25-x[1]/18,.3,1);}});
    for(const k of this.cajas)punto(k.o.position,'#ffc04a',4);x.restore();x.fillStyle='#f2efe6';x.beginPath();x.moveTo(R,R-6);x.lineTo(R+5,R+5);x.lineTo(R-5,R+5);x.fill();
  }
  marcasUAV(t){const z=$('marcas');if(t>=this.uav){if(z.firstChild)z.replaceChildren();return;}const l=[];
    if(!this.hayBots&&this.vision.fresca)for(const c of this.vision.cajas){const q=this.identificar(c);if(q&&q!=='aliado')l.push([this.vision.enPantalla(c),q.nombre]);}
    for(const e of this.enemigos)if(e.vivo){e.s.h.Head.getWorldPosition(this.v).project(this.camara);if(this.v.z<1)l.push([{x:(this.v.x*.5+.5)*innerWidth,y:(-this.v.y*.5+.5)*innerHeight-16},'']);}
    z.replaceChildren(...l.map(([p,n])=>{const m=document.createElement('i');m.textContent=n;m.style.transform=`translate(${p.x|0}px,${p.y|0}px)`;return m;}));}
  medir(dt){if(dt>.09)return;this.sd=(this.sd||0)+dt;this.cd=(this.cd||0)+1;if(this.sd<2)return;const m=this.sd/this.cd;this.sd=this.cd=0;this.fps=Math.round(1/m);if(m>.022&&this.calidad>.45){this.calidad-=.25;this.medidas();}}
  bucle(a){
    const dt=Math.min(.08,(a-this.ultimo)/1000);this.ultimo=a;requestAnimationFrame(b=>this.bucle(b));
    if(this.modo==='juego'){if(this.vertical||document.hidden)return;this.medir(dt);this.avanzar(dt);if(this.modo!=='juego')return;this.render.clear();if(!this.stream)this.render.setClearColor('#7d6350',1);else this.render.setClearColor(0,0);this.render.render(this.mundo,this.camara);if(this.yo?.vivo&&!(this.t<this.yo.huye&&0)){this.render.clearDepth();this.render.render(this.vista.escena,this.vista.camara);}}
    else if(a>=(this.sigMenu||0)){ // En los menús el 3D cede el paso: en un celular lento primero responden los botones.
      const t0=performance.now();this.vitrina?.pintar(Math.min(.1,(a-(this.antMenu||a))/1000));this.antMenu=a;this.sigMenu=performance.now()+Math.min(400,Math.max(24,(performance.now()-t0)*3));}
  }
}
