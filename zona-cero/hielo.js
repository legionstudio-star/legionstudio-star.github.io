// Pared de hielo: cinco bloques facetados que brotan del suelo y se agrietan al recibir tiros.
import * as THREE from './lib/three.module.min.js';
export const ANCHO=1.3,ALTO=1.95; // Media anchura y altura en metros.
let mat,borde,geos;
function bloque(w,h,n){const g=new THREE.CylinderGeometry(w*.62,w*.74,h,6,3).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.sin(Math.round(x*90)*1.7+Math.round(y*40)*2.3+n*5)*.045;p.setXYZ(i,x+r,y+(y>h*.45?r*3+x*.35:0),(z+r)*.6);}g.translate(0,h/2,0);g.computeVertexNormals();return g;}
export function crearMuro(){
  mat??=new THREE.MeshStandardMaterial({color:'#3fa9e0',emissive:'#0d5c96',emissiveIntensity:.5,roughness:.2,metalness:.05,envMapIntensity:.45,transparent:true,opacity:.86,flatShading:true});borde??=new THREE.LineBasicMaterial({color:'#eafaff',transparent:true,opacity:.6});
  geos??=[[-1.02,.62,1.45],[-.52,.72,1.85],[0,.76,1.95],[.52,.72,1.78],[1.02,.62,1.4]].map(([x,w,h],i)=>{const g=bloque(w,h,i);return[x,g,new THREE.EdgesGeometry(g,28)];});
  const o=new THREE.Group();o.mat=mat.clone();for(const[x,g,l]of geos){const b=new THREE.Group();b.position.set(x,0,Math.abs(x)*.16);b.rotation.z=-x*.07;b.add(new THREE.Mesh(g,o.mat),new THREE.LineSegments(l,borde));o.add(b);}return o;
}
// vida: 1 entero, 0 roto. nace: segundos desde que cayó.
export function pintarMuro(o,vida,nace=9){o.mat.opacity=.5+.36*vida;o.mat.emissiveIntensity=.25+.3*vida;o.mat.color.setHSL(.555,.3+.5*vida,.6);o.children.forEach((b,i)=>{const k=Math.min(1,Math.max(0,(nace-Math.abs(i-2)*.05)/.22));b.scale.y=Math.max(.01,1-Math.pow(1-k,3));b.rotation.x=(1-vida)*.12*(i%2?1:-1);});}
// Distancia del punto o, en la dirección r, hasta el muro m={x,z,a}. Infinity si no lo cruza.
export function cruce(m,o,r,piso){const nx=Math.sin(m.a),nz=Math.cos(m.a),d=r.x*nx+r.z*nz;if(Math.abs(d)<1e-6)return Infinity;const k=((m.x-o.x)*nx+(m.z-o.z)*nz)/d;if(k<=0)return Infinity;const l=(o.x+r.x*k-m.x)*nz-(o.z+r.z*k-m.z)*nx,y=o.y+r.y*k;return Math.abs(l)<ANCHO&&y<piso+ALTO&&y>piso-.1?k:Infinity;}
