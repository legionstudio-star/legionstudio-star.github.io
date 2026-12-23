// Escenario 3D del menú: tu soldado, el arma en detalle, la escuadra de la sala y el podio.
import * as THREE from './lib/three.module.min.js';
import { Soldado,crearArma } from './modelos.js';
import { pinturaDe,decodificar,validarPintura } from './pieles.js';
import { ARMAS } from './config.js';
const V=THREE.Vector3;
export const empacar=p=>{const i=x=>x==='propia'&&p.look.ca[p.arma]?[x,p.look.ca[p.arma].p,p.look.ca[p.arma].a,...p.look.ca[p.arma].c].join('|'):x||'fabrica';return[p.cod,p.arma,i(p.look.ar[p.arma])].join('~');};
export function desempacar(s){const[a,b,c]=String(s||'').split('~'),d=String(c||'').split('|');return{look:decodificar(a),arma:ARMAS[b]?b:'fusil',pintura:pinturaDe(d[0],validarPintura({p:d[1],a:d[2],c:d.slice(3,6)}))};}
export class Vitrina{
  constructor(motor){
    this.r=motor.render;this.e=new THREE.Scene();this.e.environment=motor.entorno;this.e.background=new THREE.Color('#14171a');this.e.fog=new THREE.Fog('#14171a',5,13);this.c=new THREE.PerspectiveCamera(30,2,.05,40);
    const k=new THREE.DirectionalLight('#ffd9a6',3.6);k.position.set(3,4,3);const f=new THREE.DirectionalLight('#6f9fc4',2.4);f.position.set(-4,3,-3);this.e.add(k,f,new THREE.HemisphereLight('#aab4bd','#1c1a17',.6));
    const s=document.createElement('canvas');s.width=s.height=256;const x=s.getContext('2d'),g=x.createRadialGradient(128,128,10,128,128,128);g.addColorStop(0,'#5a5a52');g.addColorStop(.5,'#2a2c2b');g.addColorStop(1,'#14171a');x.fillStyle=g;x.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(s);t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.Mesh(new THREE.CircleGeometry(6,48),new THREE.MeshBasicMaterial({map:t}));p.rotation.x=-Math.PI/2;this.e.add(p);
    this.l=[];this.giro=.35;this.vel=0;this.meta={y:1.02,d:5.2};this.y=1.02;this.d=5.2;let u=null;
    motor.render.domElement.addEventListener('pointerdown',e=>{u=e.clientX;});addEventListener('pointermove',e=>{if(u===null)return;this.giro+=(e.clientX-u)*.011;u=e.clientX;this.quieto=2;});addEventListener('pointerup',()=>{u=null;});
  }
  quitar(){for(const s of this.l){this.e.remove(s.g);s.soltar();}this.l=[];if(this.ar){this.e.remove(this.ar);this.ar=null;}}
  // lista: [{look,arma,pintura}]
  poner(lista,podio=false){this.quitar();const n=lista.length,paso=Math.min(1.05,3.4/n);this.l=lista.slice(0,6).map((d,i)=>{const s=new Soldado({look:d.look,arma:d.arma,pinturaArma:d.pintura}),k=podio?[0,-1,1,2,-2,3][i]:i-(n-1)/2;s.g.position.set(k*paso,0,podio&&i?-.5:-Math.abs(k)*.22);s.base=n>1?-k*.12:0;s.apunta=.25;this.e.add(s.g);return s;});this.meta={y:.98,d:n>1?4.6+n*.72:4.9};}
  detalle(arma,pintura){this.quitar();const a=crearArma(arma,pintura),g=new THREE.Group();a.g.position.set(0,.03,ARMAS[arma].largo/2);g.add(a.g);g.position.y=1.1;this.e.add(g);this.ar=g;this.meta={y:1.1,d:.55+ARMAS[arma].largo*2.35};this.giro=1.25;this.quieto=3;}
  pintar(dt){
    const w=innerWidth,h=innerHeight,ver=h>w,c=this.c;this.quieto=Math.max(0,(this.quieto||0)-dt);if(!this.quieto&&this.ar)this.giro+=dt*.35;
    this.y+=(this.meta.y-this.y)*Math.min(1,dt*7);const ext=ver?1.5:1;this.d+=(this.meta.d*ext-this.d)*Math.min(1,dt*7);c.aspect=w/h;c.position.set(0,this.y+.12,this.d);c.lookAt(0,this.y,0);
    // Desplaza el encuadre para dejar libre el panel.
    if(ver)c.setViewOffset(w,h,0,h*.27,w,h);else c.setViewOffset(w,h,-w*.22,0,w,h);c.updateProjectionMatrix();
    for(const s of this.l){s.g.rotation.y=s.base+this.giro;s.avanzar(dt);}if(this.ar)this.ar.rotation.y=this.giro;
    this.r.setClearColor(0,1);this.r.clear();this.r.render(this.e,c);
  }
}
