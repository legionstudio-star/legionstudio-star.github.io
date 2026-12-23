import * as THREE from './lib/three.module.min.js';
const V=THREE.Vector3;
// Une piezas simples en una sola malla con color por vértice.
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
