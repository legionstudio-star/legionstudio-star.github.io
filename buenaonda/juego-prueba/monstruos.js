// Monstruos 3D propios: piezas fundidas por color, contorno de tinta y mandíbula/brazos animados.
import * as THREE from './vendor/three.module.min.js';
const V=THREE.Vector3;
const rampa=new THREE.DataTexture(new Uint8Array([95,95,95,255,175,175,175,255,255,255,255,255]),3,1);rampa.minFilter=rampa.magFilter=THREE.NearestFilter;rampa.needsUpdate=true;
export const materialToon=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:rampa});
const materialGolpe=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:rampa,emissive:'#ff5a1f',emissiveIntensity:.75});
export function contorno(grosor){const m=new THREE.MeshBasicMaterial({color:'#0e211a',side:THREE.BackSide});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position+normalize(normal)*${grosor.toFixed(4)};`);};m.customProgramCacheKey=()=>'tinta'+grosor;return m;}
const tinta=contorno(.045);
export function fundir(piezas){
  const pos=[],nor=[],col=[],c=new THREE.Color();
  for(const [geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx] of piezas){
    const g=geo.index?geo.toNonIndexed():geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(sx,sy,sz)));
    pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);c.set(color);
    for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b);g.dispose();
  }
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));r.setAttribute('color',new THREE.Float32BufferAttribute(col,3));r.computeBoundingSphere();return r;
}
const esf=(r=1,a=14,b=10)=>new THREE.SphereGeometry(r,a,b),cono=(r,h,s=7)=>new THREE.ConeGeometry(r,h,s),cil=(a,b,h,s=14)=>new THREE.CylinderGeometry(a,b,h,s),cap=(r,h)=>new THREE.CapsuleGeometry(r,h,4,9),caja=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const giro=perfil=>new THREE.LatheGeometry(perfil.map(p=>new THREE.Vector2(...p)),16);
const OJO='#ffd23f',ROJO='#e0261b',NEGRO='#130c0c',DIENTE='#fff4d6';
// Ojos hundidos con ceja pesada; la boca queda abierta en el cuerpo y la mandíbula se mueve aparte.
function ojos(y,z,sep=.3,t=1){const p=[];for(const l of[-1,1])p.push([esf(.2),NEGRO,l*sep,y,z-.05,0,0,0,1.25*t,1.05*t,.6*t],[esf(.17),OJO,l*sep,y-.01,z+.05,0,0,0,t,.8*t,.6*t],[esf(.08),ROJO,l*(sep-.03),y-.01,z+.14,0,0,0,t,t,.6*t],[esf(.05),NEGRO,l*(sep-.03),y-.01,z+.18,0,0,0,.55*t,1.5*t,.5*t],[caja(.46,.13,.2),NEGRO,l*sep,y+.17*t,z+.1,0,0,l*.48,t]);return p;}
function boca(y,z,a=.5,n=6){const p=[[esf(1),NEGRO,0,y,z-.06,0,0,0,a,.2,.12]];for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;p.push([cono(.065,.24,5),DIENTE,u*a*.86,y+.1-Math.abs(u)*.05,z+.06,Math.PI,0,0,1,i%2?.75:1.2,1]);}return p;}
function mandibula(color,a=.5,n=5){const p=[[esf(1,14,8),color,0,-.1,.02,0,0,0,a*1.08,.17,.2]];for(let i=0;i<n;i++){const u=(i+.5)/n*2-1;p.push([cono(.06,.22,5),DIENTE,u*a*.85,.08,.1,0,0,0,1,i%2?1.25:.8,1]);}return p;}
function brazo(l,color,g=.09,largo=.6){const p=[[cap(g,largo*.55),color,l*largo*.32,-.08,.05,0,0,l*1.1],[cap(g*.9,largo*.5),color,l*largo*.72,.02,.25,.9,0,l*.5],[esf(g*1.7),color,l*largo*.82,.16,.48]];for(let i=-1;i<2;i++)p.push([cono(g*.62,.34,5),DIENTE,l*largo*.82+i*g*1.1,.2,.7,1.35,0,0]);return p;}
const piernas=(color,y=-.95,s=.24)=>[-1,1].flatMap(l=>[[cap(.1,.2),color,l*s,y,0],[esf(.16),color,l*s,y-.17,.09,0,0,0,1,.6,1.5]]);
const MODELOS={
  botella(){const c='#2f8f8b',o='#1c5f60';return{cuerpo:[[giro([[0,-.85],[.5,-.85],[.56,-.72],[.5,-.5],[.56,-.3],[.5,-.08],[.56,.25],[.5,.5],[.24,.8],[.2,1.02],[0,1.02]]),c],[cil(.29,.29,.22),'#c4532f',0,1.08,0],[cil(.565,.565,.2),'#f6efe2',0,-.62,0],...ojos(.36,.47,.22),...boca(.02,.55,.36),...piernas(o)],jaw:[mandibula(o,.36),-.12,.5],b:o,hombro:[.48,.05]};},
  bolsa(){const c='#cfd3cc',o='#7f8a86',p=[[esf(.78),c,0,.05,0,0,0,0,1,1.05,.75]];for(const l of[-1,1])p.push([new THREE.TorusGeometry(.24,.09,7,12,Math.PI),c,l*.42,.72,0,0,0,l*-.35],[cono(.1,.3,6),o,l*.62,1.02,0,0,0,l*-.5]);for(let i=0;i<9;i++){const a=i/9*6.283;p.push([cono(.2,.75,6),i%2?c:o,Math.cos(a)*.5,-.8,Math.sin(a)*.36,Math.PI,0,Math.cos(a)*.2]);}return{cuerpo:[...p,...ojos(.27,.53,.29,1.15),...boca(-.13,.6,.5,7)],jaw:[mandibula(o,.5,6),-.3,.55],b:o,hombro:[.7,.05],largo:.75};},
  pitillo(){const p=[];for(let i=0;i<8;i++)p.push([cil(.27,.27,.21),i%2?'#fff4e6':'#d4364a',Math.sin(i*.6)*.07,-.8+i*.2,0]);for(let i=0;i<4;i++)p.push([cil(.25,.25,.2),i%2?'#d4364a':'#fff4e6',0,.86+i*.08,.1+i*.19,1.1,0,0]);return{cuerpo:[...p,...ojos(.42,.26,.17,.85),...boca(.08,.29,.24,5),...piernas('#7d1a28',-.98,.16)],jaw:[mandibula('#7d1a28',.25,4),-.05,.27],b:'#7d1a28',hombro:[.26,.05],largo:.85};},
  tapa(){const p=[[cil(.76,.8,.3,22),'#d99a1c',0,0,0,Math.PI/2]];for(let i=0;i<16;i++){const a=i/16*6.283;p.push([cono(.15,.42,5),'#aeb8b4',Math.cos(a)*.94,Math.sin(a)*.94,0,0,0,a-Math.PI/2-.35]);}return{cuerpo:[...ojos(.24,.2,.28,1.1),...boca(-.18,.24,.44,7),[esf(.68),'#e8b23a',0,0,.02,0,0,0,1,1,.32]],jaw:[mandibula('#9a6410',.44,6),-.34,.2],rueda:p,b:'#9a6410',hombro:[.7,-.05]};},
  lata(){const c='#b8321f',o='#6d1710',p=[[giro([[0,-.85],[.46,-.85],[.56,-.72],[.56,-.2],[.47,-.05],[.58,.12],[.56,.7],[.48,.82],[0,.82]]),c],[cil(.5,.5,.06),'#b9c2be',0,.84,0]];for(let i=0;i<9;i++){const a=i/9*6.283;p.push([cono(.09,.4,4),'#cfd8d4',Math.cos(a)*.43,1.0,Math.sin(a)*.43,Math.sin(a)*.4,0,-Math.cos(a)*.4]);}return{cuerpo:[...p,...ojos(.42,.5,.25,1.1),...boca(.02,.54,.42),...piernas(o),[caja(.18,.5,.05),'#f6efe2',.36,-.5,.42,0,.65,.2]],jaw:[mandibula(o,.42),-.13,.5],b:o,hombro:[.52,.1],grueso:.13};},
  zancudo(){const c='#3b2a2c',o='#1d1416',p=[[esf(.34),c,0,.3,.2],[esf(.4),c,0,0,-.1,.5,0,0,.85,1.1,.9],[esf(.36),'#a3231d',0,-.5,-.35,.7,0,0,.8,1.6,.8],[cono(.07,1.1,6),'#d8d0c0',0,.12,.85,1.75]];for(const l of[-1,1]){p.push([esf(.2,10,8),ROJO,l*.24,.42,.38],[esf(.07,8,6),OJO,l*.27,.45,.56],[caja(.3,.08,.12),o,l*.22,.6,.44,0,0,l*.5]);for(let i=0;i<3;i++)p.push([cap(.035,.7),o,l*.5,-.25-i*.14,.1-i*.2,0,0,l*(.9-i*.2)],[cap(.028,.6),o,l*.82,-.72-i*.12,.1-i*.2,0,0,l*-.12]);}return{cuerpo:p,alas:true,b:o,hombro:[.2,.3]};},
  jefe(){const c='#1f6f70',o='#0f3d41',p=[[esf(.95),c,0,-.05,0,0,0,0,1.1,1,.85],[esf(.62),c,0,.68,.05,0,0,0,1.1,.8,.9],[cil(.52,.58,.2,16),'#d99a1c',0,1.12,0]];
    for(let i=0;i<8;i++){const a=i/8*6.283;p.push([cono(.13,.55,5),'#f4b43a',Math.cos(a)*.5,1.42,Math.sin(a)*.5,Math.sin(a)*.25,0,-Math.cos(a)*.25]);}
    for(const l of[-1,1]){p.push([giro([[0,-.4],[.2,-.4],[.2,.1],[.09,.3],[.09,.42],[0,.42]]),'#58b3ae',l*.95,.72,-.05,0,0,l*-.7],[cil(.2,.2,.42),'#b8321f',l*.72,.55,-.4,0,0,l*-.4]);for(let i=0;i<3;i++)p.push([cono(.12,.5,5),'#d4364a',l*(1+i*.02),.25-i*.32,-.1,0,0,l*(-1.5-i*.15)]);}
    for(let i=0;i<8;i++){const a=i/8*6.283;p.push([cono(.24,.7,6),i%2?o:'#cfd3cc',Math.cos(a)*.7,-.95,Math.sin(a)*.55,Math.PI,0,0]);}
    return{cuerpo:[...p,...ojos(.8,.53,.3,1.35),...boca(.15,.78,.72,9)],jaw:[mandibula(o,.72,8),-.1,.72],b:o,hombro:[1,.1],largo:1.15,grueso:.17};}
};
const cache={};
function preparar(tipo){
  if(cache[tipo])return cache[tipo];const m=MODELOS[tipo]();
  const c={def:m,cuerpo:fundir(m.cuerpo)};if(m.jaw)c.jaw=fundir(m.jaw[0]);if(m.rueda)c.rueda=fundir(m.rueda);
  if(m.alas){c.ala=new THREE.CircleGeometry(.62,12);c.ala.scale(1,.34,1);c.ala.translate(.62,0,0);}
  else{c.izq=fundir(brazo(-1,m.b,m.grueso,m.largo));c.der=fundir(brazo(1,m.b,m.grueso,m.largo));}
  return cache[tipo]=c;
}
const vidrio=new THREE.MeshBasicMaterial({color:'#dfeee8',transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false});
const sombraMat=new THREE.MeshBasicMaterial({color:'#07130e',transparent:true,opacity:.32,depthWrite:false}),sombraGeo=new THREE.CircleGeometry(.75,18).rotateX(-Math.PI/2);
export function crearMonstruo(tipo){
  const c=preparar(tipo),g=new THREE.Group(),cuerpo=new THREE.Group(),mallas=[];g.add(cuerpo);
  const poner=(geo,padre)=>{const m=new THREE.Mesh(geo,materialToon),b=new THREE.Mesh(geo,tinta);m.add(b);padre.add(m);mallas.push(m);return m;};
  const p={g,cuerpo,mallas,tipo,golpe:0};poner(c.cuerpo,cuerpo);
  if(c.rueda)p.rueda=poner(c.rueda,cuerpo);
  if(c.jaw){p.jaw=poner(c.jaw,cuerpo);p.jaw.position.set(0,c.def.jaw[1],c.def.jaw[2]);}
  if(c.ala){p.alas=[-1,1].map(l=>{const a=new THREE.Mesh(c.ala,vidrio);a.position.set(0,.25,-.1);if(l<0)a.rotation.y=Math.PI;cuerpo.add(a);return a;});}
  else for(const [k,l]of[['izq',-1],['der',1]]){p[k]=poner(c[k],cuerpo);p[k].position.set(l*c.def.hombro[0],c.def.hombro[1],0);}
  p.sombra=new THREE.Mesh(sombraGeo,sombraMat);return p;
}
export function animarMonstruo(p,edad,mov,fase=0){
  const s=edad*(p.tipo==='jefe'?3:6)+fase,a=mov.ataque;
  p.cuerpo.rotation.z=mov.giro;p.cuerpo.rotation.x=-.12*a+Math.sin(s*.5)*.05;
  p.cuerpo.scale.set(1+Math.sin(s)*.035,1-Math.sin(s)*.035,1);
  if(p.jaw)p.jaw.rotation.x=.12+Math.abs(Math.sin(s*.55))*.4+a*.5;
  if(p.rueda)p.rueda.rotation.z=-edad*7;
  if(p.alas){p.alas[0].rotation.z=Math.sin(edad*70)*.7;p.alas[1].rotation.z=Math.sin(edad*70)*.7;}
  if(p.izq){p.izq.rotation.x=Math.sin(s*.8)*.35-a*1.5-.25;p.der.rotation.x=-Math.sin(s*.8)*.35-a*1.5-.25;}
  const mat=p.golpe>0?materialGolpe:materialToon;if(p.mallas[0].material!==mat)for(const m of p.mallas)m.material=mat;
}
