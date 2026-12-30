/* La Sierra viva: el cielo de sus propias fotos se mueve, las aves cruzan al abrir, y la luz sigue la hora de Minca. */
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOMENTOS=['amanecer','dia','tarde','noche'];
let momentoFijo=null;
function horaMinca(){const d=window.MN_AHORA?new Date(window.MN_AHORA):new Date();const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit',hour12:false}).format(d).split(':');return (+h%24)+m/60;}
function momento(){if(momentoFijo)return momentoFijo;const h=horaMinca();return h>=5&&h<8.5?'amanecer':h>=8.5&&h<16.5?'dia':h>=16.5&&h<18.6?'tarde':'noche';}
// ---------- cielo ----------
const FS=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D f,m;uniform float t,nie;uniform vec2 esc;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.28+n(p*4.3+7.)*.15;}
void main(){vec2 u=(v-.5)*esc+.5;float k=texture2D(m,u).r;vec2 d=vec2(-.085,.006+.012*(n(u*3.)-.5))*(.55+.45*n(u*2.+9.));
float a=fract(t/22.),b=fract(a+.5);vec2 s=vec2(sin(u.y*70.+t*1.1+u.x*22.),cos(u.x*55.+t*.8))*.0006*(1.-k);
vec3 A=texture2D(f,u+s+d*k*(a-.5)).rgb,B=texture2D(f,u+s+d*k*(b-.5)).rgb;vec3 c=mix(A,B,abs(a*2.-1.));
float y=u.y;float banda=smoothstep(.2,.42,y)*smoothstep(.86,.55,y);float ni=smoothstep(.42,.85,fb(vec2(u.x*2.6+t*.018,u.y*5.-t*.004)))*banda*nie;c=mix(c,vec3(1.,.965,.92),ni);
c*=1.+.025*sin(t*.35);gl_FragColor=vec4(c,1.);}`;
class Cielo{
 constructor(caja){
  this.c=caja;this.img=caja.querySelector('.cielo-foto');this.cv=caja.querySelector('.cielo-aire');this.mom=null;this.vis=true;
  new IntersectionObserver(e=>{this.vis=e[0].isIntersecting;if(this.vis)this.vuelta();}).observe(caja);
  new ResizeObserver(()=>{const s=caja.clientWidth>caja.clientHeight?'h':'v';if(s!==this.suf)this.poner();this.medir();}).observe(caja);
  document.addEventListener('visibilitychange',()=>this.vuelta());
 }
 poner(){
  const q=momento();this.suf=this.c.clientWidth>this.c.clientHeight?'h':'v';const clave=q+'-'+this.suf;if(clave===this.mom)return;this.mom=clave;
  const r=base+'media/cielo/'+clave;document.body.dataset.momento=q;this.img.src=r+'.webp';this.cv.classList.remove('listo');
  if(quieto)return;const lee=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u;});
  const ir=()=>Promise.all([lee(r+'.webp'),lee(r+'-m.webp')]).then(([f,m])=>{if(this.mom===clave)this.cargar(f,m,q);}).catch(()=>{/* queda la foto quieta */});
  document.readyState==='complete'?ir():addEventListener('load',()=>setTimeout(ir,150),{once:true});
 }
 gl_(){
  if(this.g!==undefined)return this.g;const g=this.g=this.cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});if(!g)return null;
  const sh=(k,s)=>{const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o;};
  const p=this.p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(p);g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(p,0,'a');const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
  this.tx=[0,1].map(()=>g.createTexture());this.cv.addEventListener('webglcontextlost',()=>{this.muerto=true;this.cv.classList.remove('listo');});return g;
 }
 cargar(f,m,q){
  let g;try{g=this.gl_();}catch{this.g=null;return;}if(!g||this.muerto)return;const u=n=>g.getUniformLocation(this.p,n);
  [f,m].forEach((im,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,this.tx[i]);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,im);for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);});
  g.uniform1i(u('f'),0);g.uniform1i(u('m'),1);g.uniform1f(u('nie'),{amanecer:.6,dia:.42,tarde:.34,noche:.1}[q]);this.ut=u('t');this.ue=u('esc');this.r=f.width/f.height;this.ok=true;this.medir();this.cv.classList.add('listo');this.vuelta();
 }
 medir(){if(!this.ok)return;const w=this.c.clientWidth,h=this.c.clientHeight,d=Math.min(devicePixelRatio||1,1.5)*(this.esc||1);this.cv.width=w*d;this.cv.height=h*d;this.g.viewport(0,0,this.cv.width,this.cv.height);const a=w/h;this.g.uniform2f(this.ue,...(a>this.r?[1,this.r/a]:[a/this.r,1]));}
 // equipo sencillo: primero menos resolución; si aún no alcanza, queda la foto quieta
 ritmo(ms){if(ms<1500){this.n=(this.n||0)+1;this.sum=(this.sum||0)+ms;}if(this.n<20)return;const m=this.sum/this.n;this.n=this.sum=0;if(m<58)return;if((this.esc||1)>.4){this.esc=(this.esc||1)*.6;this.medir();}else{this.muerto=true;this.cv.classList.remove('listo');}}
 vuelta(){if(this.corre||!this.ok||this.muerto)return;this.n=this.sum=0;this.u=0;const f=x=>{if(!this.vis||document.hidden||this.muerto||!this.c.isConnected){this.corre=false;return;}this.corre=true;if(x-(this.u||0)>30){this.ritmo(x-(this.u||x));this.u=x;this.g.uniform1f(this.ut,x/1000);this.g.drawArrays(this.g.TRIANGLES,0,3);}requestAnimationFrame(f);};this.corre=true;requestAnimationFrame(f);}
}
// ---------- aves ----------
const ESPECIES={
 guacamaya:{cu:'#4c9a2a',vi:'#7dc142',al:'#3f8f2b',pl:'#1761b0',pu:'#0b3a78',ba:'#c9b23a',ca:'#5fae2e',fr:'#d6231c',co:'#c22a1c',cp:'#1a63b5',pi:'#1c1a18',lc:1.05,cuello:0},
 azul:{cu:'#1b86cf',vi:'#f7b70f',al:'#1b86cf',pl:'#1668bb',pu:'#0d448c',ba:'#36a0e0',ca:'#2f97d8',fr:'#f8f3e4',co:'#1b78c2',cp:'#f7b70f',pi:'#1c1a18',lc:1.15,cuello:0},
 loro:{cu:'#3fa535',vi:'#8ccf3f',al:'#2f8f30',pl:'#1d6f3b',pu:'#134f58',ba:'#f2c21b',ca:'#5cb83a',fr:'#f2c21b',co:'#2f8f30',cp:'#a9cf36',pi:'#e8d9b5',lc:.42,cuello:0},
 oropendola:{cu:'#1d1713',vi:'#2b211b',al:'#1a1512',pl:'#241c17',pu:'#0f0c0a',ba:'#2f251e',ca:'#16110e',fr:'#16110e',co:'#f3b90f',cp:'#f6c71c',pi:'#f1e3a8',lc:.62,cuello:0},
 buho:{cu:'#6b4a2d',vi:'#c7a77a',al:'#5a3d25',pl:'#7b5a39',pu:'#3d2918',ba:'#cdb086',ca:'#7a5735',fr:'#d9be93',co:'#5a3d25',cp:'#7b5a39',pi:'#2a1c10',lc:.36,cuello:0}
};
const tono=(hex,k)=>{const n=parseInt(hex.slice(1),16);return `rgb(${[n>>16,n>>8&255,n&255].map(c=>Math.round(Math.max(0,Math.min(255,k<1?c*k:c+(255-c)*(k-1))))).join()})`;};
class Ave{
 constructor(o){Object.assign(this,{e:ESPECIES.loro,s:40,f:2.6,am:.95,fase:Math.random()*6,giro:.62,alza:.42},o);}
 // x adelante, y lateral, z arriba -> pantalla
 q(x,y,z){const c=Math.cos(this.giro),s=Math.sin(this.giro);return [this.dir*(x*c-y*s)*this.s,(-(z*Math.cos(this.alza))+(x*s+y*c)*Math.sin(this.alza))*this.s];}
 ala(g,l,w){
  const e=this.e,ph=w-.0,a=this.am*Math.sin(ph)+.16,b=a+.62*Math.sin(ph-1.15)-.1,ple=1-.16*Math.max(0,-Math.cos(ph));
  const P=(sp,x,extra=0)=>{const en=.52*ple,r=sp<=en?sp:en,d=Math.max(0,sp-en);return this.q(x,l*(.07+r*Math.cos(a)+d*Math.cos(b)),.05+r*Math.sin(a)+d*Math.sin(b)+extra);};
  const luz=1+.16*Math.sin(a)*(l>0?-1:1),L=1.28*ple,poli=(p,c)=>{g.beginPath();p.forEach((k,i)=>g[i?'lineTo':'moveTo'](...k));g.closePath();g.fillStyle=c;g.fill();};
  // remeras: cada pluma por separado
  for(let i=0;i<13;i++){const u=i/12,sp=.1+u*(L-.12),abre=Math.max(0,u-.5)*2,le=(.17-.1*u)-abre*.02,ti=-.36-.05*Math.sin(u*3.1)+abre*.27,an=.075;
   poli([P(sp-an,le),P(sp+an,le),P(sp+an*.8+abre*.13,ti),P(sp-an*.2+abre*.13,ti-.035),P(sp-an+abre*.09,ti+.015)],tono(u>.72?e.pu:e.pl,luz*(i%2?1:.9)));}
  for(let i=0;i<9;i++){const u=i/8,sp=.08+u*.72;poli([P(sp-.06,.17-.03*u),P(sp+.06,.17-.03*u),P(sp+.055,-.12),P(sp,-.16),P(sp-.055,-.12)],tono(e.ba,luz*(i%2?1:.92)));}
  g.beginPath();g.moveTo(...P(0,.2));g.quadraticCurveTo(...P(.4,.3),...P(.62*ple,.25));g.quadraticCurveTo(...P(L*.85,.16),...P(L,-.02));g.lineTo(...P(L*.8,.03));g.quadraticCurveTo(...P(.5,-.03),...P(0,-.05));g.closePath();g.fillStyle=tono(e.al,luz);g.fill();
 }
 dibuja(g,t){
  const e=this.e,w=t*this.f*6.283+this.fase,pl=this.planea?this.am*0:0;g.save();g.translate(this.x,this.y-Math.sin(w-.6)*this.s*.07);g.rotate(this.dir*(this.incl||0));g.globalAlpha=this.alfa??1;
  const cerca=1,lejos=-1;this.ala(g,lejos,w);
  const cola=(n,c1,c2)=>{for(let i=0;i<n;i++){const k=(i/(n-1)-.5)*.16;g.beginPath();g.moveTo(...this.q(-.3,k*.4+.03,.03));g.lineTo(...this.q(-.3,k*.4-.03,-.03));g.lineTo(...this.q(-.42-e.lc*(1-Math.abs(k)*2.2),k*1.5-.012,-.05));g.lineTo(...this.q(-.4-e.lc*(1-Math.abs(k)*2.2),k*1.5+.03,-.02));g.closePath();g.fillStyle=i%2?c1:c2;g.fill();}};cola(6,e.co,e.cp);
  const [hx,hy]=this.q(.46,0,.07),[bx,by]=this.q(-.36,0,0),[mx,my]=this.q(.12,0,-.13),[tx,ty]=this.q(.1,0,.16),gr=g.createLinearGradient(0,-this.s*.18,0,this.s*.2);gr.addColorStop(0,tono(e.cu,1.12));gr.addColorStop(.55,e.cu);gr.addColorStop(1,e.vi);
  g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(tx,ty,hx,hy-this.s*.1);g.lineTo(hx,hy+this.s*.11);g.quadraticCurveTo(mx,my+this.s*.09,bx,by);g.fillStyle=gr;g.fill();
  g.beginPath();g.ellipse(hx,hy,this.s*.15,this.s*.125,0,0,7);g.fillStyle=e.ca;g.fill();
  const D=this.dir,S=this.s;g.beginPath();g.moveTo(hx+D*S*.05,hy-S*.115);g.quadraticCurveTo(hx+D*S*.17,hy-S*.1,hx+D*S*.15,hy+S*.02);g.lineTo(hx+D*S*.05,hy+S*.01);g.closePath();g.fillStyle=e.fr;g.fill();
  g.beginPath();g.moveTo(hx+D*S*.11,hy-S*.07);g.quadraticCurveTo(hx+D*S*.29,hy-S*.07,hx+D*S*.225,hy+S*.115);g.quadraticCurveTo(hx+D*S*.18,hy+S*.03,hx+D*S*.11,hy+S*.055);g.closePath();g.fillStyle=e.pi;g.fill();
  if(S>34){g.beginPath();g.arc(hx+D*S*.065,hy-S*.025,S*.026,0,7);g.fillStyle='#fff6d8';g.fill();g.beginPath();g.arc(hx+D*S*.07,hy-S*.025,S*.015,0,7);g.fillStyle='#120d08';g.fill();}
  this.ala(g,cerca,w);g.restore();
 }
}
class Mariposa{
 constructor(x,y){Object.assign(this,{x,y,x0:x,y0:y,n:Math.random()*9,s:15+Math.random()*9,v:.7+Math.random()*.5});}
 dibuja(g,t){const w=Math.abs(Math.sin(t*9.5+this.n)),s=this.s;g.save();g.translate(this.x,this.y);g.rotate(Math.sin(t*1.7+this.n)*.45);
  for(const l of [-1,1]){g.save();g.scale(l*(.18+.82*w),1);const gr=g.createLinearGradient(0,-s,s*1.3,s*.4);gr.addColorStop(0,'#0b4fc4');gr.addColorStop(.55,'#22a5f2');gr.addColorStop(1,'#0a1c3a');g.fillStyle=gr;g.strokeStyle='#08142a';g.lineWidth=s*.13;
   g.beginPath();g.moveTo(0,-s*.1);g.bezierCurveTo(s*.4,-s*1.15,s*1.5,-s*1.1,s*1.25,-s*.25);g.bezierCurveTo(s*1.1,s*.1,s*.5,s*.1,0,s*.05);g.fill();g.stroke();g.beginPath();g.moveTo(0,0);g.bezierCurveTo(s*.8,s*.05,s*1.15,s*.45,s*.75,s*.85);g.bezierCurveTo(s*.45,s*1.05,s*.15,s*.6,0,s*.2);g.fill();g.stroke();g.restore();}
  g.fillStyle='#0a0d14';g.beginPath();g.ellipse(0,s*.1,s*.09,s*.45,0,0,7);g.fill();g.restore();}
}
const Vuelo={
 aves:[],mar:[],
 lienzo(){if(this.c)return;this.c=document.createElement('canvas');this.c.id='vuelo';this.c.setAttribute('aria-hidden','true');document.body.append(this.c);this.g=this.c.getContext('2d');const m=()=>{const d=Math.min(devicePixelRatio||1,2);this.c.width=innerWidth*d;this.c.height=innerHeight*d;this.g.setTransform(d,0,0,d,0,0);};m();addEventListener('resize',m);},
 lanza(l){if(quieto||document.hidden)return;this.lienzo();this.aves.push(...l);this.anda();},
 bandada(){
  const W=innerWidth,H=document.querySelector('.cielo.tira')?230:innerHeight,noc=momento()==='noche',g=Math.min(1.5,.75+W/1500),l=[];
  if(noc){l.push(new Ave({e:ESPECIES.buho,s:52*g,f:1.05,am:.75,dir:1,x:-130,y:H*.42,vx:W/5.2,vy:-H*.028,cur:.4}));this.lanza(l);return;}
  // loros lejos, en grupo; una pareja de guacamayas cruza cerca (vuelan siempre de a dos)
  for(let i=0;i<13;i++){const z=.7+Math.random()*.6;l.push(new Ave({e:ESPECIES.loro,s:11*g*z,f:4.2+Math.random(),am:.9,dir:1,x:-40-Math.random()*W*.34,y:H*(.17+Math.random()*.15),vx:W/4.6*(.93+Math.random()*.14),vy:-H*.012,cur:Math.random()*6,alfa:.93}));}
  l.push(new Ave({e:ESPECIES.guacamaya,s:40*g,f:2.1,dir:1,x:-130*g,y:H*.5,vx:W/4.1,vy:-H*.075,incl:-.12,cur:0,esp:.55}),new Ave({e:ESPECIES.azul,s:48*g,f:2,dir:1,x:-240*g,y:H*.6,vx:W/3.9,vy:-H*.082,incl:-.12,cur:2,esp:.75}));this.lanza(l);
 },
 pareja(x,y){const W=innerWidth,d=Math.random()<.5?1:-1,noc=momento()==='noche',k=noc?['buho']:Math.random()<.5?['oropendola','oropendola']:['loro','loro','loro'];this.lanza(k.map((e,i)=>new Ave({e:ESPECIES[e],s:(e==='loro'?17:30)*(1+Math.random()*.2),f:e==='loro'?4:2.3,dir:d,x:x??(d>0?-60-i*55:W+60+i*55),y:(y??innerHeight*(.2+Math.random()*.3))+i*24,vx:d*W/(4+i*.25),vy:-innerHeight*(x!=null?.13+i*.05:.03),incl:-.1,cur:i})));},
 espanta(x,y){if(momento()==='noche')return this.pareja(x,y);this.lanza(Array.from({length:9},(_,i)=>{const a=-Math.PI*(.12+.76*i/8),d=Math.cos(a)>=0?1:-1;return new Ave({e:i%4?ESPECIES.loro:ESPECIES.guacamaya,s:i%4?16+Math.random()*7:32,f:i%4?4.6:2.8,dir:d,x,y,vx:Math.cos(a)*innerWidth*.42+d*50,vy:Math.sin(a)*innerHeight*.24,incl:-.18,cur:i,esp:Math.random()*.12});}));},
 mariposas(caja){if(quieto)return;this.lienzo();const r=caja.getBoundingClientRect();for(let i=0;i<3;i++){const m=new Mariposa(r.left+r.width*(.55+.15*i),r.top+scrollY+r.height*(.25+.2*i));m.caja=1;this.mar.push(m);}this.mar=this.mar.slice(-6);this.anda();},
 // tres instantes del aleteo superpuestos (como una foto) y la luz del momento encima
 natural(a,t){const g=this.g;const al=a.alfa??1;[[.026,1],[.013,.5],[0,.34]].forEach(([d,k])=>{a.alfa=al*k;a.dibuja(g,t-d);});a.alfa=al;const f={noche:'brightness(.5)',tarde:'brightness(.84) sepia(.16)',amanecer:'brightness(.95) sepia(.1)',dia:''}[momento()];if(this.c.dataset.f!==f){this.c.dataset.f=f;this.c.style.filter=f;}},
 anda(){if(this.on)return;this.on=true;let u=performance.now();const f=x=>{const d=Math.min(.05,(x-u)/1000);u=x;const t=x/1000,g=this.g;g.clearRect(0,0,innerWidth,innerHeight);
   for(const a of this.aves){if(a.esp>0){a.esp-=d;continue;}a.x+=a.vx*d;a.y+=(a.vy+Math.sin(t*1.3+a.cur)*9)*d;if(a.x>-innerWidth&&a.x<innerWidth*2)this.natural(a,t);}
   this.aves=this.aves.filter(a=>(a.dir>0?a.x<innerWidth+a.s*2.4:a.x>-a.s*2.4)&&a.y>-a.s*3);
   for(const m of this.mar){m.edad=(m.edad||0)+d;const h=m.edad*m.v;m.x=m.x0+Math.sin(h*1.1+m.n)*70+Math.sin(h*2.7)*22-Math.max(0,m.edad-9)*90;m.y=m.y0-scrollY+Math.cos(h*1.4+m.n)*38+Math.sin(h*5.3)*7-Math.max(0,m.edad-9)*60;if(m.y>-60&&m.y<innerHeight+60)m.dibuja(g,t);}
   this.mar=this.mar.filter(m=>m.x>-60&&m.edad<24);
   if((this.aves.length||this.mar.length)&&!document.hidden)requestAnimationFrame(f);else{this.on=false;g.clearRect(0,0,innerWidth,innerHeight);if(document.hidden){this.aves=[];this.mar=[];}}};requestAnimationFrame(f);}
};
// ---------- armado ----------
const cieloHtml=(clase,dentro='')=>`<section class="cielo ${clase}"><img class="cielo-foto" alt="" src="${base}media/cielo/${momento()}-${innerWidth>innerHeight?'h':'v'}.webp" fetchpriority="high"><canvas class="cielo-aire" aria-hidden="true"></canvas><div class="lucis" aria-hidden="true">${'<i></i>'.repeat(16)}</div>${dentro}</section>`;
const cresta=(a='')=>`<svg class="cresta ${a}" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V52l58-14 47 9 66-31 52 21 71-29 63 34 49-12 74 27 61-35 57 13 75-31 66 37 58-19 61 25 73-34 55 22 68-17 66 31 80-23v64Z"/></svg>`;
const letrero=(c,cls='')=>`<img class="letrero ${cls}" src="${base}media/letreros/${c.id}-nombre.webp" alt="">`;
const cielos=new Map();
function vivir(){
 document.querySelectorAll('.cielo').forEach(c=>{if(!cielos.has(c)){const k=new Cielo(c);cielos.set(c,k);k.poner();}});
 for(const c of cielos.keys())if(!c.isConnected)cielos.delete(c);
}
let yaVolo=false,ultimaMar=0;
const miraMar='IntersectionObserver'in window?new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting&&Date.now()-ultimaMar>7000){ultimaMar=Date.now();Vuelo.mariposas(e.target);miraMar.unobserve(e.target);}}),{threshold:.45}):null;
function escena(){
 vivir();document.querySelectorAll('[data-mariposas]').forEach(e=>miraMar?.observe(e));
 if(!yaVolo){yaVolo=true;const ir=()=>setTimeout(()=>Vuelo.bandada(),350);document.readyState==='complete'?ir():addEventListener('load',ir,{once:true});}
}
function cambiarMomento(){momentoFijo=MOMENTOS[(MOMENTOS.indexOf(momento())+1)%4];cielos.forEach(c=>c.poner());document.querySelectorAll('[data-saludo]').forEach(e=>e.textContent=t('hola_'+momento()));setTimeout(()=>Vuelo.bandada(),500);}
setInterval(()=>{if(!momentoFijo)cielos.forEach(c=>c.poner());},60000);
setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog[open]')&&!Vuelo.aves.length&&scrollY<innerHeight&&!document.querySelector('.cielo.tira'))Vuelo.pareja();},17000);
// el canto real de la reserva, solo si la persona lo pide
let coro=null;
function sonarSierra(){
 if(coro){clearTimeout(coro.t);coro.a?.pause();coro=null;return false;}
 const l=(window.MN_AVES||[]).filter(a=>a.canto);coro={};const sigue=()=>{if(!coro)return;const a=coro.a=new Audio(base+l[Math.floor(Math.random()*l.length)].canto);a.volume=.5;a.onended=()=>{if(coro)coro.t=setTimeout(sigue,900);};a.play().catch(()=>{});};sigue();return true;
}
