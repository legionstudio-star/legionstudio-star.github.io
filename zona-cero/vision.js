// Puente entre la cámara y el detector. Cada persona se sigue entre cuadros y se guarda en píxeles de video medidos desde la mira.
const piernas=f=>f.some((x,i)=>i>15&&x>0);
const ALTO=1.7,HOMBROS=.55; // metros
import { parecido } from './identidad.js';
export class Vision{
  constructor(video){this.video=video;this.pistas=[];this.poses=[];this.n=0;this.cuadro=0;this.alcance=40;this.lista=false;this.activa=false;this.ms=0;this.ultimo=-9e9;this.lienzo=document.createElement('canvas');this.lienzo.width=this.lienzo.height=320;this.c=this.lienzo.getContext('2d');}
  iniciar(){
    if(this.w)return this.promesa;this.w=new Worker('vision-worker.js');
    this.promesa=new Promise(ok=>{this.w.onmessage=({data:m})=>{
      if(m.tipo==='lista'){this.lista=true;ok(true);this.mirar();}
      if(m.tipo==='error'){console.warn('Detector:',m.e);this.fallo=true;ok(false);}
      if(m.tipo==='cajas'){this.ms=this.ms?this.ms*.8+m.ms*.2:m.ms;this.ocupada=false;if(this.activa){this.seguir(m.cajas,m.lado,m.en);this.alVer?.(m.en);}this.mirar();}
    };this.w.onerror=()=>{this.fallo=true;ok(false);};});
    this.w.postMessage({tipo:'iniciar'});return this.promesa;
  }
  escala(){const v=this.video;return Math.max(innerWidth/v.videoWidth,innerHeight/v.videoHeight);} // object-fit: cover
  get focal(){return .755*Math.max(this.video.videoWidth,this.video.videoHeight);} // Cámara trasera normal: unos 67° a lo ancho.
  // Hacia dónde apuntaba el celular en cada momento: corrige lo que se movió mientras el detector pensaba.
  // mira: hacia dónde apunta la retícula cuando el estabilizador de la mira telescópica está activo.
  pose(yaw,pitch,miraY=yaw,miraP=pitch){const t=performance.now();this.poses.push([t,yaw,pitch,miraY,miraP]);while(this.poses[0][0]<t-2500)this.poses.shift();}
  poseEn(t){let r=this.poses[0];for(const p of this.poses){if(p[0]>t)break;r=p;}return r;}
  donde(p,t,crudo=false){const a=this.poseEn(p.en),b=this.poseEn(t);if(!a||!b)return{x:p.x,y:p.y};const d=b[crudo?1:3]-a[1],g=Math.atan2(Math.sin(d),Math.cos(d));return{x:p.x+g*this.focal,y:p.y+(b[crudo?2:4]-a[2])*this.focal};}
  recorte(){
    const v=this.video,z=this.zoom||1,amplio=Math.min(v.videoWidth,v.videoHeight)*.95/Math.max(1,z*.75);
    // Cerrado: una persona al límite del alcance del arma todavía ocupa buena parte del cuadro.
    const cerca=Math.min(amplio,Math.max(224,this.focal*ALTO/this.alcance/.28));this.cuadro++;if(cerca>amplio*.8)return amplio;
    const m=this.enMira(.5);if(m)return this.cuadro%4===0?amplio:Math.min(amplio,Math.max(cerca,m.caja.h*2.3));return this.cuadro%2?cerca:amplio;
  }
  mirar(){
    if(!this.activa||!this.lista||this.ocupada)return;const v=this.video;
    if(v.readyState<2||!v.videoWidth){clearTimeout(this.reintento);this.reintento=setTimeout(()=>this.mirar(),120);return;}
    this.ocupada=true;requestAnimationFrame(async()=>{
      try{const lado=this.recorte(),en=performance.now();this.c.drawImage(v,(v.videoWidth-lado)/2,(v.videoHeight-lado)/2,lado,lado,0,0,320,320);const bm=await createImageBitmap(this.lienzo);this.w.postMessage({tipo:'cuadro',bm,lado,en},[bm]);}
      catch{this.ocupada=false;setTimeout(()=>this.mirar(),200);}
    });
  }
  encender(si){this.activa=si;if(si)this.mirar();else this.pistas=[];}
  seguir(cajas,lado,en){
    this.ultimo=en;const libres=new Set(this.pistas);
    for(const k of [...cajas].sort((a,b)=>b.p-a.p)){
      const n={x:(k.x+k.w/2-.5)*lado,y:(k.y+k.h/2-.5)*lado,w:k.w*lado,h:k.h*lado},cortada=k.y<.015||k.y+k.h>.985;let mejor=null,md=1;
      for(const p of libres){const q=this.donde(p,en,true),s=parecido(p.f,k.f),d=Math.hypot(q.x-n.x,(q.y-n.y)*.6)/Math.max(p.w,n.w)/.9+(s!==null&&s<.4?.45:0); // Si la ropa no se parece, es otra persona que se cruzó.
        if(d<md){md=d;mejor=p;}}
      if(!mejor){if(k.p<(k.h>.6?.3:.36))continue;this.pistas.push({...n,en,v:k.v,f:k.f,id:++this.n,falta:0});continue;}
      libres.delete(mejor);const q=this.donde(mejor,en,true);
      // El recorte cerrado puede cortar a la persona: se conserva el tamaño ya visto y solo se corrige a los lados.
      if(cortada&&mejor.h>n.h*1.08)Object.assign(mejor,{x:n.x,y:q.y,en,falta:0});else Object.assign(mejor,n,{en,falta:0});
      const v={};for(const c of new Set([...Object.keys(mejor.v),...Object.keys(k.v)]))v[c]=(mejor.v[c]||0)*.6+(k.v[c]||0)*.4;mejor.v=v;if(k.f)mejor.f=mejor.f?mejor.f.map((x,i)=>i>15&&!piernas(k.f)?x:i>15&&!piernas(mejor.f)?k.f[i]:x*.6+k.f[i]*.4):k.f;
    }
    for(const p of libres){const q=this.donde(p,en,true);if(Math.abs(q.x)<lado*.45&&Math.abs(q.y)<lado*.45&&p.h>lado*.1)p.falta++;}
    this.pistas=this.pistas.filter(p=>p.falta<(this.encima(p)?7:3)&&en-p.en<2300);
  }
  // Un celular lento tarda más por cuadro: la espera se ajusta a él en vez de descartar los tiros.
  get vigencia(){return Math.min(1500,Math.max(650,this.ms*2.4+350));}
  // Muy cerca la persona no cabe en la foto y el detector la pierde a ratos: se le da más tiempo.
  encima(p){return p.h>Math.min(this.video.videoWidth,this.video.videoHeight)*.62;}
  viva(p,t){return t-p.en<this.vigencia*(this.encima(p)?1.6:1);}
  get fresca(){return performance.now()-this.ultimo<this.vigencia;}
  get cajas(){const t=performance.now();return this.pistas.filter(p=>this.viva(p,t));}
  metros(p){const f=this.focal;return Math.min(f*ALTO/p.h,f*HOMBROS/p.w);}
  // Persona bajo la mira en el momento t. ayuda: margen a los lados, en anchos de persona.
  enMira(ayuda=.12,t=performance.now()){
    let m=null;
    for(const p of this.pistas){
      if(!this.viva(p,t))continue;const q=this.donde(p,t),extra=ayuda+Math.abs(t-p.en)/1000*.18,px=p.w*(.5+extra)+5,py=p.h*.53+5;if(Math.abs(q.x)>px||Math.abs(q.y)>py)continue;
      const f=Math.abs(q.x)/p.w;if(m&&f>=m.f)continue;const alto=p.h/p.w>1.5?.17:.34,dy=.5-q.y/p.h;m={caja:p,f,cab:dy<alto&&f<.26,dist:this.metros(p)};
    }
    return m;
  }
  enPantalla(p){const e=this.escala()*(this.zoom||1),q=this.donde(p,performance.now());return{x:innerWidth/2+q.x*e,y:innerHeight/2+(q.y-p.h/2)*e,h:p.h*e};}
}
