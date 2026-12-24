// Detecta personas en el recorte central de la cámara. Todo ocurre en el celular: ninguna imagen sale de aquí.
// Corre en segundo plano. En iPhone viejos que no lo permiten, el mismo archivo corre dentro de detector.html.
const MARCO=typeof document!=='undefined',enviar=m=>MARCO?parent.postMessage(m,location.origin):postMessage(m);
let det=null;const base=new URL('lib/',self.location.href).href,T=160;let lienzo,c2;
const COL=['rojo','naranja','amarillo','verde','azul','rosado','negro','blanco'];
function tono(r,g,b){const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,v=M/255,s=M?d/M:0;if(v<.13||(v<.3&&s<.34))return'negro';if(s<.2)return v>.58?'blanco':'';
  let h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;return h<14||h>=346?'rojo':h<42?'naranja':h<72?'amarillo':h<170?'verde':h<262?'azul':'rosado';}
// Lee un pedazo de la persona. y0,y1: de la cabeza (0) a los pies (1). Si la foto la corta por abajo, se calcula cuánto mediría entera.
const alto=(bm,k)=>k.y+k.h>.975?Math.max(k.h,k.w*bm.width/bm.height*2.7):k.h;
// La foto se lee una sola vez y de ahí salen todas las muestras: leerla por pedazos ponía lento al celular.
let foto=null;
function leer(bm){foto=null;try{if(!c2){lienzo=typeof OffscreenCanvas==='function'?new OffscreenCanvas(bm.width,bm.height):Object.assign(document.createElement('canvas'),{width:bm.width,height:bm.height});c2=lienzo.getContext('2d',{willReadFrequently:true});}c2.drawImage(bm,0,0);foto=c2.getImageData(0,0,bm.width,bm.height);}catch{/* Sin colores, pero la persona sí se detecta. */}}
function muestra(x,y,w,h){const W=foto.width,H=foto.height,d=foto.data,o=new Uint8ClampedArray(1600);for(let i=0,n=0;i<20;i++){const v=Math.max(0,Math.min(H-1,y+h*(i+.5)/20|0))*W;for(let k=0;k<20;k++,n+=4){const a=(v+Math.max(0,Math.min(W-1,x+w*(k+.5)/20|0)))*4;o[n]=d[a];o[n+1]=d[a+1];o[n+2]=d[a+2];o[n+3]=255;}}return o;}
function pixeles(bm,k,y0,y1,x0=.3,x1=.7){
  const H=alto(bm,k),y=(k.y+H*y0)*bm.height,h=H*(y1-y0)*bm.height,x=(k.x+k.w*x0)*bm.width,w=k.w*(x1-x0)*bm.width;return!foto||w<2||h<1.5||y+h>bm.height+1?null:muestra(x,y,w,h);
}
const ZONAS=[[.01,.075,.38,.62],[.2,.4,.3,.7],[.47,.6,.3,.7],[.68,.88,.28,.72]]; // Cabello, torso, pantaloneta y piernas.
function retrato(d,f,o){for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],M=Math.max(r,g,b),m=Math.min(r,g,b),D=M-m,v=M/255,s=M?D/M:0;let n;if(v<.13||s<.2||(v<.3&&s<.34))n=12+(v<.2?0:v<.42?1:v<.66?2:3);else{const h=M===r?((g-b)/D+6)%6:M===g?(b-r)/D+2:(r-g)/D+4;n=Math.floor((h*60+15)%360/30);}f[o+n]+=1/400;}}
function votos(d){const v={};if(!d)return v;for(let i=0;i<d.length;i+=4){const t=tono(d[i],d[i+1],d[i+2]);if(t)v[t]=(v[t]||0)+1/400;}if(v.negro)v.negro*=.8;return v;} // Las sombras parecen negro: pesa un poco menos.
function piel(d){let n=0;if(d)for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],s=r?(r-b)/r:0,h=r>b?(g-b)/(r-b)*60:-1;if(r>45&&r>=g&&g>=b&&h>4&&h<46&&s>.16&&s<.74)n+=1/400;}return n;}
// Sin camisa: se baja por el cuerpo hasta donde termina la piel; ahí empieza la pantaloneta, sin importar si la foto corta a la persona.
function pantaloneta(bm,k){for(let y=.3;y<.8;y+=.03){const a=pixeles(bm,k,y,y+.03);if(!a)return null;if(piel(a)<.3){const b=pixeles(bm,k,y+.03,y+.06);if(b&&piel(b)<.3)return pixeles(bm,k,y+.03,y+.11);}}return null;}
function describir(bm,k){
  const f=Array(64).fill(0),d=ZONAS.map(z=>pixeles(bm,k,...z)),cortada=k.y+k.h>.975;if(cortada)d[2]=d[3]=null;
  if(piel(d[1])>.45){const x=pantaloneta(bm,k);if(x)d[2]=x;}
  d.forEach((x,z)=>x&&retrato(x,f,z*16));return{f,v:votos(d[1]),s:votos(d[2]),piel:piel(d[1])};}
onmessage=async({data:m})=>{if(!m?.tipo)return;
  if(m.tipo==='iniciar'){try{
    const v=await import(base+'vision_bundle.mjs');
    det=await v.ObjectDetector.createFromOptions({wasmLoaderPath:base+'vision_wasm_internal.js',wasmBinaryPath:base+'vision_wasm_internal.wasm'},{baseOptions:{modelAssetPath:base+'persona.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.22,categoryAllowlist:['person'],maxResults:5});
    enviar({tipo:'lista'});}catch(e){enviar({tipo:'error',e:String(e).slice(0,200)});}return;}
  if(m.tipo!=='cuadro')return;const t0=performance.now(),bm=m.bm;let cajas=[],luz;
  try{leer(bm);if(foto){const d=muestra(0,0,foto.width,foto.height);luz=0;for(let i=0;i<d.length;i+=4)luz+=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/400;}
    cajas=det.detect(foto||bm).detections.map(d=>{const b=d.boundingBox,k={x:b.originX/bm.width,y:b.originY/bm.height,w:b.width/bm.width,h:b.height/bm.height,p:d.categories[0].score};return Object.assign(k,describir(bm,k));});}catch{/* Cuadro perdido. */}
  bm.close();enviar({tipo:'cajas',luz,cajas,lado:m.lado,en:m.en,ms:performance.now()-t0});
};
if(MARCO)enviar({tipo:'abierto'});
