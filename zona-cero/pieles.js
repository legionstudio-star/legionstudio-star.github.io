// Pinturas para armas y uniformes calculadas en la tarjeta gráfica: no pesan ni necesitan texturas.
import * as THREE from './lib/three.module.min.js';
export const PATRONES={liso:'Liso',camo:'Camuflaje',digital:'Digital',tigre:'Tigre',hex:'Panal',carbono:'Carbono',grieta:'Lava'};
export const ACABADOS={mate:['Mate',.1,.78],satin:['Satinado',.55,.42],metal:['Metal',.95,.24]};
export const PINTURAS={
  fabrica:{n:'De fábrica',p:'liso',c:['#23272b','#23272b','#23272b'],a:'satin'},selva:{n:'Selva',p:'camo',c:['#2f3d24','#5a5b34','#15190f'],a:'mate'},desierto:{n:'Desierto',p:'camo',c:['#a88d62','#6f5536','#cdb78d'],a:'mate'},
  noche:{n:'Noche urbana',p:'digital',c:['#1c2126','#3c454d','#0c0e10'],a:'mate'},artico:{n:'Ártico',p:'digital',c:['#d9dee0','#8e9aa3','#f5f6f5'],a:'mate'},tigre:{n:'Tigre',p:'tigre',c:['#d9741a','#120c08','#f0a03a'],a:'satin'},
  oro:{n:'Oro',p:'liso',c:['#e3a92f','#e3a92f','#e3a92f'],a:'metal'},platino:{n:'Platino',p:'hex',c:['#c9ced2','#8b9298','#eef0f1'],a:'metal'},carbono:{n:'Carbono',p:'carbono',c:['#1a1c1f','#34383d','#08090a'],a:'satin'},
  lava:{n:'Lava',p:'grieta',c:['#160d0b','#ff5a1a','#3a1710'],a:'mate'},sangre:{n:'Rojo guerra',p:'tigre',c:['#8d1713','#160505','#c52a20'],a:'satin'},colombia:{n:'Tricolor',p:'camo',c:['#d8a916','#1f3f8f','#b3202a'],a:'satin'},
};
export const TONOS=['#f0c8a4','#d49f73','#a8703f','#6e4524','#3f2614'];
export const LOOK={u:'noche',v:'#d08a1e',t:1,e:1,cu:null,ar:{},ca:{}};
const claves=Object.keys(PATRONES),HEX=/^#[0-9a-f]{6}$/i;
export function validarPintura(x){return x&&PATRONES[x.p]&&ACABADOS[x.a]&&Array.isArray(x.c)&&x.c.length===3&&x.c.every(c=>HEX.test(c))?{n:'Personalizada',p:x.p,a:x.a,c:[...x.c]}:null;}
export const pinturaDe=(clave,propia)=>clave==='propia'?validarPintura(propia)||PINTURAS.fabrica:PINTURAS[clave]||PINTURAS.fabrica;
// El aspecto viaja a los demás celulares en un texto corto y se valida al llegar.
export const codificar=l=>[l.u,l.v,l.t,l.e,...(l.u==='propia'&&l.cu?[l.cu.p,l.cu.a,...l.cu.c]:[])].join('|');
export function decodificar(s){const a=String(s||'').split('|').slice(0,9),l={...LOOK};if(PINTURAS[a[0]]||a[0]==='propia')l.u=a[0];if(HEX.test(a[1]))l.v=a[1];if(TONOS[+a[2]])l.t=+a[2];const e=Number(a[3]);if(e>=.92&&e<=1.08)l.e=e;l.cu=validarPintura({p:a[4],a:a[5],c:a.slice(6,9)});return l;}
const GLSL=`
uniform vec3 pc1,pc2,pc3;uniform int pp;varying vec3 vObj;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruidoP(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbmP(vec3 p){return ruidoP(p)*.6+ruidoP(p*2.1)*.28+ruidoP(p*4.3)*.12;}
vec3 pintar(vec3 q,out float brilla){brilla=0.;
 if(pp==0)return pc1;
 if(pp==1){float a=fbmP(q*7.),b=fbmP(q*9.+31.);return b>.6?pc3:a>.5?pc2:pc1;}
 if(pp==2){vec3 g=floor(q*46.)/46.;float a=fbmP(g*8.),b=fbmP(g*11.+17.);return b>.6?pc3:a>.5?pc2:pc1;}
 if(pp==3){float s=sin((q.z+q.x)*42.+fbmP(q*9.)*11.+q.y*9.);return s>.28?pc2:mix(pc1,pc3,smoothstep(-1.,.1,s)*.7);}
 if(pp==4){vec2 u=vec2(q.z+q.x,q.y)*26.;vec2 r=vec2(1.,1.732),a=mod(u,r)-r*.5,b=mod(u-r*.5,r)-r*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);float d=max(dot(g,normalize(r)),g.x);return d>.44?pc2:mix(pc3,pc1,smoothstep(0.,.4,d));}
 if(pp==5){vec2 u=floor(vec2(q.z+q.x,q.y+q.x*.5)*90.);return mod(u.x+u.y,2.)<1.?pc1:pc2;}
 float v=abs(fbmP(q*7.)-.5);brilla=smoothstep(.035,.0,v);return mix(mix(pc1,pc3,fbmP(q*3.)),pc2,brilla);}
`;
export function materialPintura(pintura,tamano=1){
  const m=new THREE.MeshStandardMaterial({envMapIntensity:1});m.u={pc1:{value:new THREE.Color()},pc2:{value:new THREE.Color()},pc3:{value:new THREE.Color()},pp:{value:0},esc:{value:1/tamano}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.u);
    s.vertexShader='uniform float esc;varying vec3 vObj;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvObj=position*esc;');
    s.fragmentShader=GLSL+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat brillaP;diffuseColor.rgb=pintar(vObj,brillaP);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=pc2*brillaP*1.6;');};
  m.customProgramCacheKey=()=>'pintura';repintar(m,pintura);return m;
}
export function repintar(m,x){m.u.pp.value=claves.indexOf(x.p);x.c.forEach((c,i)=>m.u['pc'+(i+1)].value.set(c));const a=ACABADOS[x.a];m.metalness=a[1];m.roughness=a[2];}
