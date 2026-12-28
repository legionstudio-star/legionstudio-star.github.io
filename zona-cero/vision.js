// Puente entre la cámara y el detector. Cada persona se sigue entre cuadros y se guarda en píxeles de video medidos desde la mira.
const mezclar=(a,b)=>{if(!a)return b;const v=[0,1,2,3].map(z=>[hayZona(a,z),hayZona(b,z)]);return a.map((x,i)=>{const[p,q]=v[i>>4];return!q?x:!p?b[i]:x*.6+b[i]*.4;});};
const ALTO=1.7,HOMBROS=.55; // metros
import { parecido,hayZona } from './identidad.js';
export class Vision{
  constructor(video){this.video=video;this.pistas=[];this.poses=[];this.n=0;this.cuadro=0;this.alcance=40;this.lista=false;this.latencia=60;this.activa=false;this.ms=0;this.ultimo=-9e9;this.lienzo=document.createElement('canvas');this.lienzo.width=this.lienzo.height=320;this.c=this.lienzo.getContext('2d');}
  iniciar(){
    if(this.promesa&&!this.fallo)return this.promesa;this.fallo=false;return this.promesa=this.arrancar(false).then(ok=>ok||this.arrancar(true)).then(ok=>{this.fallo=!ok;if(ok){this.lista=true;this.mirar();}return ok;});
  }
  // marco: segundo intento, para celulares que no dejan detectar en segundo plano.
  arrancar(marco){return new Promise(fin=>{
    let listo=false;const ok=x=>{if(listo)return;listo=true;clearTimeout(reloj);if(!x)this.w?.terminate();fin(x);},reloj=setTimeout(()=>ok(false),45000);
    const oye=m=>{if(m.tipo==='lista')ok(true);if(m.tipo==='error'){console.warn('Detector:',m.e);ok(false);}
      if(m.tipo==='cajas'){clearTimeout(this.perro);this.ms=this.ms?this.ms*.8+m.ms*.2:m.ms;this.ocupada=false;this.medirLuz(m.luz);if(this.activa){this.seguir(m.cajas,m.lado,m.en);this.alVer?.(m.en);}marco?setTimeout(()=>this.mirar(),30):this.mirar();}};
    try{
      if(!marco){const w=this.w=new Worker('vision-worker.js');w.onmessage=e=>oye(e.data);w.onerror=()=>ok(false);w.postMessage({tipo:'iniciar'});return;}
      const f=document.createElement('iframe');f.style.cssText='position:fixed;width:1px;height:1px;left:-9px;border:0';f.src='detector.html';const e=x=>{if(x.source!==f.contentWindow||x.origin!==location.origin)return;if(x.data.tipo==='abierto')this.w.postMessage({tipo:'iniciar'});else oye(x.data);};
      this.w={postMessage:(m,t)=>f.contentWindow?.postMessage(m,location.origin,t),terminate:()=>{removeEventListener('message',e);f.remove();}};addEventListener('message',e);document.body.append(f);
    }catch{ok(false);}
  });}
  escala(){const v=this.video;return Math.max(innerWidth/v.videoWidth,innerHeight/v.videoHeight);} // object-fit: cover
  get focal(){return .755*Math.max(this.video.videoWidth,this.video.videoHeight);} // Cámara trasera normal: unos 67° a lo ancho.
  // De noche la foto se aclara antes de buscar personas: x2 o x4 según la luz que haya.
  medirLuz(l){if(!Number.isFinite(l))return;const real=l/2**(this.claro||0);this.brillo=this.brillo===undefined?real:this.brillo*.7+real*.3;this.claro=this.brillo<26?2:this.brillo<58?1:0;}
  // latencia: la imagen de la cámara llega unas centésimas después que el giro del celular.
  // Hacia dónde apuntaba el celular en cada momento: corrige lo que se movió mientras el detector pensaba.
  // mira: hacia dónde apunta la retícula cuando el estabilizador de la mira telescópica está activo.
  pose(yaw,pitch,miraY=yaw,miraP=pitch){const t=performance.now();this.poses.push([t,yaw,pitch,miraY,miraP]);while(this.poses[0][0]<t-2500)this.poses.shift();}
  poseEn(t){let r=this.poses[0];for(const p of this.poses){if(p[0]>t)break;r=p;}return r;}
  donde(p,t,crudo=false){const a=this.poseEn(p.en-this.latencia),b=this.poseEn(t-this.latencia);if(!a||!b)return{x:p.x+(p.vx||0)*Math.max(-.3,Math.min(.45,(t-p.en)/1000)),y:p.y};const s=crudo?Math.max(0,Math.min(.6,(t-p.en)/1000)):Math.max(-.3,Math.min(.45,(t-p.en)/1000)),vx=(p.vx||0)*s,d=b[crudo?1:3]-a[1],g=Math.atan2(Math.sin(d),Math.cos(d));return{x:p.x+vx+g*this.focal,y:p.y+(b[crudo?2:4]-a[2])*this.focal};}
  recorte(){
    const v=this.video,z=this.zoom||1,amplio=Math.min(v.videoWidth,v.videoHeight)*.95/Math.max(1,z*.75);
    // Cerrado: una persona al límite del alcance del arma todavía ocupa buena parte del cuadro.
    const cerca=Math.min(amplio,Math.max(224,this.focal*ALTO/this.alcance/.28));this.cuadro++;if(cerca>amplio*.8)return amplio;
    const m=this.enMira(.5);if(m)return this.cuadro%4===0?amplio:Math.min(amplio,Math.max(cerca,m.caja.h*2.3));const medio=Math.sqrt(cerca*amplio);return[amplio,cerca,amplio,medio][this.cuadro%4]; // Cuerpo entero de cerca, media distancia y lejos.
  }
  mirar(){
    if(!this.activa||!this.lista||this.ocupada)return;const v=this.video;
    if(v.readyState<2||!v.videoWidth){clearTimeout(this.reintento);this.reintento=setTimeout(()=>this.mirar(),120);return;}
    this.ocupada=true;requestAnimationFrame(async()=>{
      try{const lado=this.recorte(),en=performance.now();this.c.drawImage(v,(v.videoWidth-lado)/2,(v.videoHeight-lado)/2,lado,lado,0,0,320,320);if(this.claro){this.c.globalCompositeOperation='lighter';for(let i=0;i<this.claro;i++)this.c.drawImage(this.lienzo,0,0);this.c.globalCompositeOperation='source-over';}const bm=await createImageBitmap(this.lienzo);this.w.postMessage({tipo:'cuadro',bm,lado,en},[bm]);clearTimeout(this.perro);this.perro=setTimeout(()=>{this.ocupada=false;this.mirar();},6000);}
      catch{this.ocupada=false;setTimeout(()=>this.mirar(),200);}
    });
  }
  encender(si){this.activa=si;if(si)this.mirar();else this.pistas=[];}
  olvidar(){this.pistas=[];this.poses=[];} // Al recentrar la vista, los ángulos viejos ya no sirven.
  seguir(cajas,lado,en){
    this.ultimo=en;const libres=new Set(this.pistas);
    for(const k of [...cajas].sort((a,b)=>b.p-a.p)){
      const n={x:(k.x+k.w/2-.5)*lado,y:(k.y+k.h/2-.5)*lado,w:k.w*lado,h:k.h*lado},cortada=k.y<.015||k.y+k.h>.985;let mejor=null,md=1,otro=null,mo=1;
      for(const p of libres){const q=this.donde(p,en,true),s=parecido(p.f,k.f),d=Math.hypot(q.x-n.x,(q.y-n.y)*.6)/(Math.max(p.w,n.w)*.9+Math.max(p.h,n.h)/ALTO*(p.vx===undefined?5:2.6)*Math.min(.9,(en-p.en)/1000))+(s!==null&&s<.4?.7:0); // Quien corre avanza varios cuerpos entre foto y foto. Si la ropa no se parece, es otra persona que se cruzó.
        if(d<md){mo=md;otro=mejor;md=d;mejor=p;}else if(d<mo){mo=d;otro=p;}}
      // Dos personas iguales que se cruzan: ya no se sabe cuál es cuál, así que se vuelve a reconocer (o a preguntar).
      if(otro&&mo-md<.5&&(parecido(mejor.f,otro.f)??1)>.7)for(const p of[mejor,otro]){p.quien=null;p.dicho=false;p.seguidas=0;p.negado=null;p.cruce=(p.cruce||0)+1;}
      if(!mejor){const centro=Math.hypot(n.x,n.y*.6)<Math.max(n.w*1.2,lado*.16);if(k.p<(k.h>.6?.3:centro?.24:.36))continue;this.pistas.push({...n,firme:k.p>=.34,en,v:k.v,s:k.s,piel:k.piel,f:k.f,id:++this.n,falta:0});continue;}
      libres.delete(mejor);const q=this.donde(mejor,en,true);mejor.firme=true;
      // Velocidad de la persona, sin contar el giro del celular: adelanta la caja mientras llega la próxima foto.
      {const dt=(en-mejor.en)/1000,v0=mejor.vx||0;if(dt>.03&&dt<1.2){const v=v0+(n.x-q.x)/dt;mejor.vx=Math.max(-3.8*n.h,Math.min(3.8*n.h,mejor.vx===undefined?v:v0*.35+v*.65));}else if(dt>=1.2)mejor.vx=0;}
      // El recorte cerrado puede cortar a la persona: se conserva el tamaño ya visto y solo se corrige a los lados.
      if(cortada&&mejor.h>n.h*1.08)Object.assign(mejor,{x:n.x,y:q.y,en,falta:0});else Object.assign(mejor,n,{en,falta:0});
      const v={};for(const c of new Set([...Object.keys(mejor.v),...Object.keys(k.v)]))v[c]=(mejor.v[c]||0)*.6+(k.v[c]||0)*.4;mejor.v=v;if(k.f)mejor.f=mezclar(mejor.f,k.f);const s={};for(const c of new Set([...Object.keys(mejor.s||{}),...Object.keys(k.s||{})]))s[c]=(mejor.s?.[c]||0)*.6+(k.s?.[c]||0)*.4;mejor.s=s;mejor.piel=(mejor.piel||0)*.6+(k.piel||0)*.4;
    }
    for(const p of libres){const q=this.donde(p,en,true);if(Math.abs(q.x)<lado*.45&&Math.abs(q.y)<lado*.45&&p.h>lado*.1)p.falta++;}
    this.pistas=this.pistas.filter(p=>p.falta<(this.encima(p)?7:3)&&en-p.en<2300);
  }
  // Un celular lento tarda más por cuadro: la espera se ajusta a él en vez de descartar los tiros.
  get vigencia(){return Math.min(1500,Math.max(850,this.ms*2.6+450));}
  // Muy cerca la persona no cabe en la foto y el detector la pierde a ratos: se le da más tiempo.
  encima(p){return p.h>Math.min(this.video.videoWidth,this.video.videoHeight)*.62;}
  viva(p,t){return t-p.en<this.vigencia*(this.encima(p)?1.6:1);}
  get fresca(){return performance.now()-this.ultimo<this.vigencia;}
  get cajas(){const t=performance.now();return this.pistas.filter(p=>p.firme&&this.viva(p,t));}
  metros(p){const f=this.focal;return Math.min(f*ALTO/p.h,f*HOMBROS/p.w)*.92;} // Un poco a favor de quien dispara: agachado o de lado se ve más pequeño.
  // Persona bajo la mira en el momento t. ayuda: margen a los lados, en anchos de persona.
  enMira(ayuda=.12,t=performance.now()){
    let m=null;
    for(const p of this.pistas){
      if(!p.firme||!this.viva(p,t))continue;const q=this.donde(p,t),extra=ayuda+Math.abs(t-p.en)/1000*.18,pulso=this.focal*(this.zoom>2.5?.005:.011),px=p.w*(.5+extra)+pulso,py=p.h*.54+pulso;if(Math.abs(q.x)>px||Math.abs(q.y)>py)continue;
      const f=Math.abs(q.x)/p.w;if(m&&f>=m.f)continue;const alto=p.h/p.w>1.5?.17:.34,dy=.5-q.y/p.h;m={caja:p,f,cab:dy<alto&&f<.26,dist:this.metros(p)};
    }
    return m;
  }
  enPantalla(p){const e=this.escala()*(this.zoom||1),q=this.donde(p,performance.now());return{x:innerWidth/2+q.x*e,y:innerHeight/2+(q.y-p.h/2)*e,h:p.h*e};}
}
