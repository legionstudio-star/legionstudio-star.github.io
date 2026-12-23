// Armas en primera persona: fusil automático y pistola, con manos, retroceso, fogonazo, casquillos, trazadora y recarga.
import * as THREE from './vendor/three.module.min.js';
import { fundir,materialToon,contorno } from './monstruos.js';
export const ARMAS={fusil:{auto:true,intervalo:.115,cargador:30,recarga:1.5,dano:1,retro:.045,salto:.035},pistola:{auto:false,intervalo:.24,cargador:12,recarga:1.05,dano:2,retro:.075,salto:.16}};
const ACERO='#33423d',OSCURO='#18231f',SELVA='#1f5a42',SOL='#f4b43a',ARCILLA='#c4532f',GUANTE='#6b3a24',MANGA='#23503f';
const E=.01;
// Perfil lateral (x hacia el frente, y arriba, en centímetros) convertido en pieza con bisel.
function perfil(puntos,ancho,color,x=0){const s=new THREE.Shape(puntos.map(p=>new THREE.Vector2(...p))),b=Math.min(.5,ancho/5);const g=new THREE.ExtrudeGeometry(s,{depth:ancho-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:.35,bevelSegments:2,curveSegments:4});g.translate(0,0,-(ancho-2*b)/2);g.rotateY(Math.PI/2);g.deleteAttribute('uv');return[g,color,x*E,0,0,0,0,0,E];}
const tubo=(r,x0,x1,y,color,x=0,r2=r,s=14)=>[new THREE.CylinderGeometry(r2,r,x1-x0,s).rotateX(-Math.PI/2),color,x*E,y*E,-(x0+x1)/2*E,0,0,0,E];
const cajon=(x0,x1,y0,y1,w,color,x=0)=>[new THREE.BoxGeometry(w,y1-y0,x1-x0),color,x*E,(y0+y1)/2*E,-(x0+x1)/2*E,0,0,0,E];
function mano(x,y,z,l=1){const p=[],esf=new THREE.SphereGeometry(1,12,9),dedo=new THREE.CapsuleGeometry(1.25,3.6,4,8);
  p.push([esf,GUANTE,x*E,y*E,-z*E,0,0,0,3.2*E,4.3*E,3.9*E]);
  for(let i=0;i<4;i++)p.push([dedo,GUANTE,(x-l*2.2)*E,(y+2.9-i*2.05)*E,-(z+2.4)*E,0,0,1.4,E]);
  p.push([dedo,GUANTE,(x+l*1.4)*E,(y+4.2)*E,-(z+2.5)*E,1.3,0,l*.4,E]);
  p.push([new THREE.CylinderGeometry(3.1,3.7,3.4,12),SOL,(x+l*2)*E,(y-3.6)*E,-(z-4)*E,.95,0,l*.35,E],[new THREE.CylinderGeometry(3.4,5.6,30,12),MANGA,(x+l*6.5)*E,(y-13)*E,-(z-16)*E,.95,0,l*.35,E]);return p;}
const FUSIL={cuerpo:[
  perfil([[-14,-3],[13,-3],[16,-1],[16,4.4],[12,5.4],[-14,5.4]],5,SELVA),perfil([[16,-2],[36,-1.6],[39,0],[39,3.6],[36,5],[16,5]],4.8,ACERO),
  perfil([[-14,4.6],[-14,-1.6],[-24,-4],[-30,-8],[-34,-8],[-34,4.6]],4,SELVA),perfil([[-9,-3],[-3.5,-3],[-6.5,-13],[-12.5,-12]],3.8,OSCURO),
  cajon(-11,37,5.4,6.6,2.4,OSCURO),...Array.from({length:9},(_,i)=>cajon(-9+i*5,-7+i*5,6.6,7.2,2.7,ACERO)),
  tubo(1.15,38,56,2.2,OSCURO),tubo(2,52,60,2.2,ACERO),tubo(1.35,60,60.3,2.2,'#050808'),...[53.5,56,58.3].map(x=>tubo(2.2,x,x+.8,2.2,SOL)),
  cajon(17,35,1,2.2,5.6,SOL),...[19,24,29].map(x=>cajon(x,x+3,2.9,4,5.4,OSCURO)),cajon(-5,5,2.2,4.2,5.7,OSCURO),cajon(-13,-10,-1,4,5.8,ARCILLA),
  [new THREE.TorusGeometry(2.7,.55,8,20),OSCURO,0,10.4*E,0,0,0,0,E],[new THREE.TorusGeometry(2.7,.55,8,20),OSCURO,0,10.4*E,-6*E,0,0,0,E],cajon(-1,7,6.6,8,3,OSCURO),tubo(2.9,0,6,10.4,OSCURO,0,2.9,18).map((v,i)=>i===0?new THREE.CylinderGeometry(3,3,6,18,1,true).rotateX(Math.PI/2):v),
  perfil([[2,-3],[2.8,-3],[2.6,-6.2],[-3.6,-6.2],[-3.8,-3],[-3,-3],[-2.8,-5.4],[1.8,-5.4]],1.2,OSCURO),...mano(.6,-8,-8.5),...mano(0,-4.6,27,-1)],
 movil:[perfil([[4.5,-2.5],[10.5,-2.5],[13.4,-13],[12.6,-17],[7,-16],[7.4,-11]],3.4,SOL),cajon(7,12.5,-17.8,-16.6,3.9,OSCURO)],boca:[0,2.2,60],pos:[.125,-.185,-.38],movilRecarga:true};
const PISTOLA={cuerpo:[perfil([[-8,-.4],[13,-.4],[13,-2.6],[2.6,-3],[-1.2,-3],[-8,-3]],3.3,SELVA),perfil([[-8.4,-2],[-1.2,-2],[-3.8,-14],[-11.4,-13.2]],3.7,OSCURO),cajon(-9.8,-5,-9,-5,4,SOL),
  perfil([[4,-2.8],[4.8,-2.8],[4.2,-7],[-2,-7],[-1.8,-6.2],[3.4,-6.2]],1.2,SELVA),tubo(1.05,8,14.6,2.2,OSCURO),tubo(.7,14.6,14.8,2.2,'#050808'),...mano(.5,-8,-7.5),...mano(-1.2,-9.4,-4.5,-1)],
 movil:[perfil([[-9,-.2],[13.4,-.2],[13.4,3.4],[12,4.6],[-9,4.6]],3.5,ACERO),...Array.from({length:5},(_,i)=>cajon(-8+i*1.3,-7.4+i*1.3,.4,4,3.8,OSCURO)),cajon(3,7,2.4,4.8,3.2,SOL),cajon(11.3,12.3,4.6,5.9,.7,ARCILLA),cajon(-8,-7,4.6,5.8,.9,OSCURO,-1),cajon(-8,-7,4.6,5.8,.9,OSCURO,1)],boca:[0,2.2,15],pos:[.1,-.135,-.42]};
export class Armas{
  constructor(){
    this.escena=new THREE.Scene();this.camara=new THREE.PerspectiveCamera(50,2,.02,20);this.tinta=contorno(.0035);
    this.escena.add(new THREE.HemisphereLight('#fff6e0','#3b5a4d',2));const sol=new THREE.DirectionalLight('#fff1cf',2.6);sol.position.set(-1,2.2,1);this.escena.add(sol);
    this.modelos={};for(const [k,d]of[['fusil',FUSIL],['pistola',PISTOLA]]){
      const g=new THREE.Group(),pieza=lista=>{const geo=fundir(lista),m=new THREE.Mesh(geo,materialToon);m.add(new THREE.Mesh(geo,this.tinta));g.add(m);return m;};
      pieza(d.cuerpo);const movil=pieza(d.movil),boca=new THREE.Object3D();boca.position.set(d.boca[0]*E,d.boca[1]*E,-d.boca[2]*E);g.add(boca);g.visible=false;this.escena.add(g);this.modelos[k]={g,movil,boca,pos:new THREE.Vector3(...d.pos),d};
    }
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
    if(x?.createRadialGradient){x.translate(64,64);for(const [r,col,n]of[[62,'#f08a24',9],[46,'#ffd23f',9],[27,'#fffbe8',7]]){x.fillStyle=col;x.beginPath();for(let i=0;i<n*2;i++){const a=i/n*Math.PI,q=i%2?r*.42:r*(.75+((i*7)%5)/16);x.lineTo(Math.cos(a)*q,Math.sin(a)*q);}x.fill();}}
    this.fogonazo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));this.fogonazo.visible=false;this.escena.add(this.fogonazo);
    this.traza=new THREE.Mesh(new THREE.CylinderGeometry(.006,.014,1,6).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff0a8',transparent:true}));this.traza.visible=false;this.escena.add(this.traza);
    const cg=new THREE.CylinderGeometry(.006,.006,.022,7),cm=new THREE.MeshBasicMaterial({color:'#e9a92c'});this.casquillos=Array.from({length:8},()=>{const m=new THREE.Mesh(cg,cm);m.visible=false;m.v=new THREE.Vector3();this.escena.add(m);return m;});this.iCas=0;
    this.reloj=0;this.balas={};this.a=new THREE.Vector3();this.b=new THREE.Vector3();this.apunta=new THREE.Vector2(0,.04);this.reiniciar();
  }
  reiniciar(){this.tipo='fusil';for(const k in ARMAS)this.balas[k]=ARMAS[k].cargador;this.ultimo=-9;this.finRecarga=0;this.retro=0;this.salto=0;this.cambio=.35;this.hastaFuego=0;this.mostrar();}
  mostrar(){for(const k in this.modelos)this.modelos[k].g.visible=k===this.tipo;}
  get def(){return ARMAS[this.tipo];}get municion(){return this.balas[this.tipo];}get recargando(){return this.finRecarga>0;}
  cambiar(){this.tipo=this.tipo==='fusil'?'pistola':'fusil';this.finRecarga=0;this.cambio=.35;this.mostrar();}
  recargar(){if(this.recargando||this.municion>=this.def.cargador)return false;this.finRecarga=this.reloj+this.def.recarga;return true;}
  llenar(){for(const k in ARMAS)this.balas[k]=ARMAS[k].cargador;this.finRecarga=0;}
  // Devuelve 'fuego', 'recarga' (se vació) o '' si todavía no puede.
  gatillo(rafaga=false,destino=null){
    if(this.recargando||this.cambio>.12||this.reloj-this.ultimo<this.def.intervalo*(rafaga?.65:1))return'';
    if(this.municion<=0){this.recargar();return'recarga';}
    this.ultimo=this.reloj;if(!rafaga)this.balas[this.tipo]--;
    this.retro=Math.min(.12,this.retro+this.def.retro);this.salto=Math.min(.3,this.salto+this.def.salto);this.hastaFuego=this.reloj+.05;
    if(destino)this.apunta.copy(destino);else this.apunta.set(0,.04);
    this.fogonazo.material.rotation=Math.random()*6;this.fogonazo.scale.setScalar((this.tipo==='fusil'?.2:.24)*(.8+Math.random()*.5));
    const q=this.casquillos[this.iCas++%8];q.visible=true;const m=this.modelos[this.tipo];q.position.copy(m.g.position);q.position.x+=.03;q.position.y+=.04;q.v.set(.7+Math.random()*.5,.9+Math.random()*.5,.2);q.hasta=this.reloj+.6;
    return'fuego';
  }
  avanzar(dt,mov=0){
    this.reloj+=dt;const d=this.def,m=this.modelos[this.tipo],r=this.reloj;
    if(this.finRecarga&&r>=this.finRecarga){this.finRecarga=0;this.balas[this.tipo]=d.cargador;this.recargaLista?.();}
    this.retro*=Math.exp(-dt*16);this.salto*=Math.exp(-dt*13);this.cambio=Math.max(0,this.cambio-dt);
    const k=this.recargando?1-(this.finRecarga-r)/d.recarga:0,baja=k?Math.sin(k*Math.PI):0,vaiven=Math.min(1,mov);
    m.g.position.copy(m.pos);m.g.position.x+=Math.sin(r*7)*.008*vaiven+Math.sin(r*1.3)*.0015;m.g.position.y+=-Math.abs(Math.cos(r*7))*.01*vaiven+Math.sin(r*1.9)*.002-this.cambio*.9-baja*.07;m.g.position.z+=this.retro;
    const tx=this.apunta.x,ty=this.apunta.y;m.g.rotation.set(this.salto*.55+ty*.2+.02-baja*.25,.1-tx*.45,baja*.55);
    if(m.d.movilRecarga)m.movil.position.y=k?-.3*Math.sin(Math.min(1,k*1.25)*Math.PI):0;else m.movil.position.z=k?(k<.85?.035:0):Math.min(.04,this.retro*.6);
    m.g.updateMatrixWorld(true);const fuego=r<this.hastaFuego;this.fogonazo.visible=this.traza.visible=fuego;
    if(fuego){m.boca.getWorldPosition(this.a);this.fogonazo.position.copy(this.a);this.b.set(tx,ty,.5).unproject(this.camara).normalize().multiplyScalar(9);this.traza.position.copy(this.a).lerp(this.b,.5);this.traza.scale.z=this.a.distanceTo(this.b);this.traza.lookAt(this.b);}
    for(const q of this.casquillos)if(q.visible){q.v.y-=5*dt;q.position.addScaledVector(q.v,dt);q.rotation.x+=dt*17;q.rotation.z+=dt*11;if(r>q.hasta)q.visible=false;}
  }
}
