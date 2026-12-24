// Carga y normaliza los modelos (todos de dominio público, ver CREDITOS.md).
import * as THREE from './lib/three.module.min.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clone } from './lib/SkeletonUtils.js';
import { ARMAS } from './config.js';
import { materialPintura,repintar,pinturaDe,TONOS,LOOK } from './pieles.js';
const V=THREE.Vector3,cargador=new GLTFLoader(),R={armas:{}};
export async function cargarModelos(avance=()=>{}){
  const lista=[...Object.keys(ARMAS),'soldado','granada','caja','botiquin','municion'];let n=0;
  await Promise.all(lista.map(async k=>{const g=await cargador.loadAsync('modelos/'+k+'.glb');if(k!=='soldado')hornear(g.scene);if(ARMAS[k])R.armas[k]=normalizar(g.scene,ARMAS[k]);else if(k==='soldado')R.soldado=g;else R[k]=chico(g.scene,{granada:.13,caja:.85,botiquin:.42,municion:.34}[k]);avance(++n/lista.length);}));
  R.soldado.scene.traverse(m=>{if(m.isMesh){m.frustumCulled=false;}});
}
// Las armas traen esqueleto de fábrica: se fija la pose y quedan como mallas normales, que sí se pueden copiar.
function hornear(g){
  g.updateMatrixWorld(true);const l=[];g.traverse(m=>m.isSkinnedMesh&&l.push(m));
  for(const m of l){const o=m.geometry.clone(),p=o.attributes.position,v=new V();m.skeleton.update();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);m.applyBoneTransform(i,v);p.setXYZ(i,v.x,v.y,v.z);}o.deleteAttribute('skinIndex');o.deleteAttribute('skinWeight');o.computeVertexNormals();
    const n=new THREE.Mesh(o,m.material);n.name=m.name;n.position.copy(m.position);n.quaternion.copy(m.quaternion);n.scale.copy(m.scale);m.parent.add(n);m.parent.remove(m);}
}
function aclarar(m){const c=m.color,l=Math.max(c.r,c.g,c.b);if(l<.03){const k=.03/Math.max(l,.004);c.multiplyScalar(Math.min(k,5));if(l<.006)c.set('#181a1d');}m.metalness=Math.max(m.metalness,.5);m.roughness=Math.min(m.roughness,.48);}
function chico(g,alto){const b=new THREE.Box3().setFromObject(g),s=b.getSize(new V()),c=b.getCenter(new V()),k=alto/Math.max(...s.toArray()),w=new THREE.Group();g.position.sub(c).multiplyScalar(1);w.add(g);w.scale.setScalar(k);const o=new THREE.Group();o.add(w);return o;}
// Cañón hacia -Z, eje del cañón en y=0, culata en z=0.
function normalizar(g,d){
  const w=new THREE.Group(),i=new THREE.Group();i.add(g);w.add(i);if(d.giro)i.rotation.y=Math.PI/2;w.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(w),s=b.getSize(new V());i.scale.setScalar(d.largo/s.z);w.updateMatrixWorld(true);
  b=new THREE.Box3().setFromObject(w);s=b.getSize(new V());const y=b.max.y-d.boca*s.y;i.position.sub(new V((b.min.x+b.max.x)/2,y,b.max.z));
  const pts=([f,h])=>new V(0,b.max.y-y-h*s.y,-f*d.largo),uso={};w.traverse(m=>{if(m.isMesh){aclarar(m.material);m.frustumCulled=false;uso[m.material.uuid]=(uso[m.material.uuid]||0)+m.geometry.attributes.position.count;m.geometry.computeBoundingBox();}});
  const principales=Object.entries(uso).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  return{w,mano:pts(d.mano),mano2:pts(d.mano2),mira:b.max.y-y,principales,alto:s.y};
}
export function crearArma(k,pintura){
  const r=R.armas[k],g=r.w.clone(true),mats=[];
  g.traverse(m=>{if(m.isMesh&&pintura&&r.principales.includes(m.material.uuid)&&pintura!==pinturaDe('fabrica')){const s=m.geometry.boundingBox.getSize(new V());m.material=materialPintura(pintura,Math.max(s.x,s.y,s.z)/ARMAS[k].largo);mats.push(m.material);}});
  return{g,def:ARMAS[k],mano:r.mano,mano2:r.mano2,mira:r.mira,mats};
}
export const crearObjeto=k=>R[k].clone(true);
const buscar=(o,n)=>{let r;o.traverse(x=>{if(x.name===n)r=x;});return r;};
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v1=new V(),v2=new V(),v3=new V();
function girarHueso(h,punta,meta){h.getWorldPosition(v1);punta.getWorldPosition(v2).sub(v1).normalize();v3.copy(meta).sub(v1).normalize();q1.setFromUnitVectors(v2,v3);h.getWorldQuaternion(q2).premultiply(q1);h.parent.getWorldQuaternion(q1).invert();h.quaternion.copy(q1.multiply(q2));h.updateMatrixWorld(true);}
export class Soldado{
  constructor({look=LOOK,arma='fusil',pinturaArma=null}={}){
    this.g=new THREE.Group();this.cuerpo=clone(R.soldado.scene);this.g.add(this.cuerpo);this.mats={};
    this.cuerpo.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;const n=m.material.name;this.mats[n]??=n==='Swat'?materialPintura(pinturaDe('noche'),.02):n==='Swat_Black'?new THREE.MeshStandardMaterial({color:'#17191c',roughness:.7,metalness:.15}):n==='Visor'?new THREE.MeshStandardMaterial({color:'#111',roughness:.12,metalness:.9}):new THREE.MeshStandardMaterial({roughness:.75});m.material=this.mats[n];
      if(n==='Swat'){m.geometry.computeBoundingBox();const s=m.geometry.boundingBox.getSize(new V());this.tam=Math.max(this.tam||0,s.x,s.y,s.z);}});
    if(this.mats.Swat)this.mats.Swat.u.esc.value=1.6/(this.tam||1);
    this.mezcla=new THREE.AnimationMixer(this.cuerpo);this.clips=Object.fromEntries(R.soldado.animations.map(a=>[a.name.split('|')[1],a]));
    this.h=Object.fromEntries(['UpperArmL','LowerArmL','WristL','UpperArmR','LowerArmR','WristR','Head','Chest'].map(n=>[n,buscar(this.cuerpo,n)]));
    this.ponerArma(arma,pinturaArma);this.vestir(look);this.apunta=0;this.mirada=0;this.anim('Idle_Gun');
  }
  vestir(l){repintar(this.mats.Swat,pinturaDe(l.u,l.cu));this.mats.Visor?.color.set(l.v);this.mats.Skin?.color.set(TONOS[l.t]||TONOS[1]);this.g.scale.setScalar(l.e||1);}
  ponerArma(k,p){if(this.arma)this.g.remove(this.arma.g);this.arma=crearArma(k,p);this.g.add(this.arma.g);this.tipoArma=k;}
  anim(n,{vez=false,mezcla=.18,vel=1}={}){if(this.actual===n&&!vez)return;this.actual=n;const a=this.mezcla.clipAction(this.clips[n]);a.reset();a.timeScale=vel;a.setLoop(vez?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=vez;if(this.accion&&this.accion!==a)a.crossFadeFrom(this.accion,mezcla);a.play();this.accion=a;}
  avanzar(dt,suelta=false){
    this.mezcla.update(dt);if(suelta)return;this.g.updateMatrixWorld(true);
    // Postura de rifle: el arma manda y los dos brazos la alcanzan.
    const a=this.arma,corto=this.tipoArma==='pistola',k=this.apunta,s=this.g.scale.x;a.g.rotation.set(-this.mirada-.45*(1-k),Math.PI+.35*(1-k),0,'YXZ');
    v1.copy(a.mano).applyEuler(a.g.rotation);a.g.position.set(-.09-.03*(1-k),1.3+.1*k,corto?.42:.27).sub(v1);a.g.updateMatrixWorld(true);
    const m1=a.g.localToWorld(a.mano.clone()),m2=a.g.localToWorld(a.mano2.clone());m1.y-=.03*s;m2.y-=.03*s;const h=this.h;
    for(let i=0;i<2;i++){girarHueso(h.LowerArmR,h.WristR,m1);girarHueso(h.UpperArmR,h.WristR,m1);girarHueso(h.LowerArmL,h.WristL,m2);girarHueso(h.UpperArmL,h.WristL,m2);}
  }
  boca(v){return this.arma.g.localToWorld(v.set(0,0,-this.arma.def.largo));}
  soltar(){this.cuerpo.traverse(m=>m.isSkinnedMesh&&m.skeleton.dispose()); /* Sin esto cada soldado deja texturas en la memoria y el celular se cae. */for(const k in this.mats)this.mats[k].dispose();for(const m of this.arma.mats)m.dispose();this.mezcla.stopAllAction();this.mezcla.uncacheRoot(this.cuerpo);}
}
