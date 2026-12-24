// Arma en primera persona: balanceo, apuntar, retroceso, fogonazo, casquillos y recarga.
import * as THREE from './lib/three.module.min.js';
import { ARMAS } from './config.js';
import { crearArma } from './modelos.js';
import { fundir } from './geometria.js';
import { materialPintura,repintar } from './pieles.js';
const V=THREE.Vector3,C=.01;
function mano(l){const p=[],e=new THREE.SphereGeometry(1,12,9),d=new THREE.CapsuleGeometry(1.15,3,4,8),N='#23262a',G='#3a3f45';
  p.push([e,N,l*.6*C,0,.4*C,0,0,l*.1,2.5*C,3.7*C,3.1*C],[new THREE.BoxGeometry(1,3.6,3.6),G,l*2.7*C,.7*C,.2*C,0,0,l*.12,C]);for(let i=0;i<4;i++)p.push([d,i%2?N:'#1b1e21',-l*1.2*C,(2.6-i*1.75)*C,-2.3*C,0,l*.35,1.45,.88*C],[new THREE.SphereGeometry(.92,10,7),G,l*1.7*C,(2.7-i*1.65)*C,-2*C,0,0,0,C]);p.push([d,N,l*1.2*C,4*C,-2.2*C,1.3,0,l*.4,C]);return p;}
const manga=l=>[[new THREE.CylinderGeometry(3.3,6,34,14),'#ffffff',l*6*C,-14*C,17*C,-.95,0,l*.3,C]],puno=l=>[[new THREE.CylinderGeometry(3.6,3.6,3.2,14),'#15171a',l*1.4*C,-3.6*C,3.4*C,-.95,0,l*.3,C]];
export function texturaFuego(n=11){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);x.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){const a=i/n*6.283+Math.sin(i*5)*.3,l=34+((i*37)%29);const g=x.createLinearGradient(0,0,Math.cos(a)*l,Math.sin(a)*l);g.addColorStop(0,'rgba(255,214,130,.9)');g.addColorStop(1,'rgba(255,90,10,0)');x.strokeStyle=g;x.lineWidth=9;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*l,Math.sin(a)*l);x.stroke();}
  const g=x.createRadialGradient(0,0,0,0,0,34);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.4,'rgba(255,220,130,.9)');g.addColorStop(1,'rgba(255,120,20,0)');x.fillStyle=g;x.fillRect(-64,-64,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
export class VistaArma{
  constructor(entorno){
    this.escena=new THREE.Scene();this.escena.environment=entorno;this.camara=new THREE.PerspectiveCamera(52,2,.01,20);
    const sol=new THREE.DirectionalLight('#ffe6c2',2.6);sol.position.set(-1.5,2.4,1);const f=new THREE.DirectionalLight('#8fb0d8',1.1);f.position.set(2,.5,-1);this.escena.add(sol,f);this.luz=new THREE.PointLight('#ffb45a',0,3);this.escena.add(this.luz);
    this.guante=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});this.tela=materialPintura({p:'liso',c:['#222','#222','#222'],a:'mate'},.34);
    this.manos=[1,-1].map(l=>{const g=new THREE.Group();g.add(new THREE.Mesh(fundir([...mano(l),...puno(l)]),this.guante),new THREE.Mesh(fundir(manga(l)),this.tela));return g;});
    this.fogonazo=new THREE.Sprite(new THREE.SpriteMaterial({map:texturaFuego(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));this.escena.add(this.fogonazo);
    this.humo=new THREE.Sprite(new THREE.SpriteMaterial({color:'#b9b4aa',transparent:true,opacity:0,depthWrite:false,map:humo()}));this.escena.add(this.humo);
    // Cuchillo de combate con su mano: aparece solo durante el tajo.
    const hoja=new THREE.Shape();hoja.moveTo(0,-.016);hoja.lineTo(.13,-.016);hoja.quadraticCurveTo(.185,-.01,.205,.016);hoja.lineTo(.15,.013);hoja.lineTo(0,.013);
    const filo=new THREE.Mesh(new THREE.ExtrudeGeometry(hoja,{depth:.003,bevelEnabled:true,bevelSize:.0035,bevelThickness:.0025,bevelSegments:1}),new THREE.MeshStandardMaterial({color:'#c3cad0',metalness:.95,roughness:.24})),negro=new THREE.MeshStandardMaterial({color:'#1b1d20',roughness:.75}),cacha=new THREE.Mesh(new THREE.CapsuleGeometry(.0145,.1,4,10).rotateZ(Math.PI/2),negro),guarda=new THREE.Mesh(new THREE.BoxGeometry(.012,.062,.022),negro);
    cacha.position.set(-.062,-.001,.001);guarda.position.x=-.002;const acero=new THREE.Group();acero.add(filo,cacha,guarda);acero.quaternion.setFromUnitVectors(new V(1,0,0),new V(-.35,.8,-.48).normalize());acero.position.set(-.012,.035,-.03);acero.scale.setScalar(1.15);
    this.cuchillo=new THREE.Group();this.cuchillo.add(acero,...this.manos[0].children.map(m=>new THREE.Mesh(m.geometry,m.material)));this.cuchillo.visible=false;this.escena.add(this.cuchillo);this.tajoEn=-9;
    const cg=new THREE.CylinderGeometry(.0042,.0042,.022,8),cm=new THREE.MeshStandardMaterial({color:'#d9a441',metalness:1,roughness:.3});this.cas=Array.from({length:10},()=>{const m=new THREE.Mesh(cg,cm);m.visible=false;m.v=new V();this.escena.add(m);return m;});this.ic=0;
    this.r=0;this.retro=new V();this.rv=new V();this.ads=0;this.reloj=0;this.cambio=0;this.sway=new THREE.Vector2();
  }
  tajo(){this.tajoEn=this.reloj;}
  vestir(pintura){repintar(this.tela,pintura);}
  poner(k,pintura){if(this.a)this.escena.remove(this.a.g);this.tipo=k;this.a=crearArma(k,pintura);this.a.g.add(...this.manos);this.escena.add(this.a.g);this.cambio=1;
    this.manos[0].position.copy(this.a.mano).add(new V(.004,-.012,.012));this.manos[1].position.copy(this.a.mano2).add(new V(-.004,-.03,0));this.manos[1].rotation.set(k==='pistola'?0:.5,0,k==='pistola'?0:-.5);}
  fuego(){const d=this.a.def,k=1-this.ads*.35;this.rv.z+=d.retro*26*k;this.rv.y+=d.retro*7*k;this.rv.x+=(Math.random()-.5)*d.retro*6;this.brilla=this.reloj+.045;this.fogonazo.material.rotation=Math.random()*6;this.escF=(.2+Math.random()*.12)*(d.corto?1.7:d.mirilla?1.5:1);this.humo.nace=this.reloj;
    if(this.tipo!=='escopeta'||1){const c=this.cas[this.ic++%10];c.visible=true;this.a.g.localToWorld(c.position.set(.02,.02,-d.largo*.45));c.v.set(.8+Math.random()*.5,.9+Math.random()*.5,.3);c.hasta=this.reloj+.7;}}
  avanzar(dt,{ads=false,recarga=0,mov=0,giro=null,corre=false}={}){
    this.reloj+=dt;const t=this.reloj,d=this.a.def,g=this.a.g;this.ads+=((ads?1:0)-this.ads)*Math.min(1,dt*13);this.cambio=Math.max(0,this.cambio-dt*3.2);
    // Resorte amortiguado del retroceso.
    this.rv.addScaledVector(this.retro,-dt*330).multiplyScalar(Math.exp(-dt*22));this.retro.addScaledVector(this.rv,dt);
    if(giro){this.sway.x+=(giro.x-this.sway.x)*Math.min(1,dt*8);this.sway.y+=(giro.y-this.sway.y)*Math.min(1,dt*8);}
    const k=this.ads,h=1-k,agarre=this.tipo==='pistola'?-.4:-.27,z=-this.a.mano.z+agarre,b=mov*h;
    const x=.105*h+Math.sin(t*6.5)*.011*b+Math.sin(t*1.1)*.0016*h-this.sway.x*.05*h,y=(-.115)*h-(this.a.mira+.004)*k-Math.abs(Math.cos(t*6.5))*.012*b+Math.sin(t*1.7)*.0018-this.sway.y*.04*h-this.cambio*.28;
    const s=recarga?Math.sin(Math.min(1,recarga*1.15)*Math.PI):0;g.position.set(x+this.retro.x*.2,y+this.retro.y*.25-s*.07,z+this.retro.z*.5+k*.05);
    g.rotation.set(this.retro.y*1.4+s*.55-this.cambio*.7,.06*h+this.retro.x*.5+s*.35+this.sway.x*.12,s*-.6+this.sway.x*.15*h);
    const m=this.manos[1],b0=this.a.mano2;m.position.set(b0.x-.004,b0.y-.03-(recarga>.1&&recarga<.8?Math.sin((recarga-.1)/.7*Math.PI)*.2:0),b0.z+(recarga>.1&&recarga<.8?.1:0));
    const j=(t-this.tajoEn)/.42,c=this.cuchillo;c.visible=j<1;
    if(c.visible){const p=j<.25?j/.25*.18:j<.6?.18+(1-Math.pow(1-(j-.25)/.35,3))*.82:1,s=j>.6?(j-.6)/.4:0;c.position.set(.2-.36*p,-.1-.05*Math.sin(p*Math.PI)-s*.28,-.42-.06*Math.sin(p*Math.PI)+s*.1);c.rotation.set(-.15*p,-.35+.7*p,-.55+1.5*p);}
    g.visible=!(d.mirilla&&k>.85)&&!c.visible;const f=t<(this.brilla||0)&&g.visible;this.fogonazo.visible=f;this.luz.intensity=f?6:0;
    g.updateMatrixWorld(true);g.localToWorld(this.humo.position.set(0,0,-d.largo-.03));if(f){this.fogonazo.position.copy(this.humo.position);this.luz.position.copy(this.humo.position);this.fogonazo.scale.setScalar(this.escF);}
    const e=t-(this.humo.nace??-9);this.humo.visible=e<.5&&g.visible;if(this.humo.visible){this.humo.material.opacity=.26*(1-e/.5);this.humo.scale.setScalar(.06+e*.35);this.humo.position.y+=e*.12;}
    for(const c of this.cas)if(c.visible){c.v.y-=5.5*dt;c.position.addScaledVector(c.v,dt);c.rotation.x+=dt*19;c.rotation.z+=dt*13;if(t>c.hasta)c.visible=false;}
  }
}
export function humo(){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');for(let i=0;i<16;i++){const a=i*2.4,r=9+(i*7)%17,px=48+Math.cos(a)*r,py=48+Math.sin(a)*r,g=x.createRadialGradient(px,py,0,px,py,24);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,96,96);}return new THREE.CanvasTexture(c);}
