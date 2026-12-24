// Detecta personas en el recorte central de la cámara. Todo ocurre en el celular: ninguna imagen sale de aquí.
let det=null;const base=new URL('lib/',self.location.href).href,T=160;let lienzo,c2;
const COL=['rojo','naranja','amarillo','verde','azul','rosado','negro','blanco'];
function tono(r,g,b){const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,v=M/255,s=M?d/M:0;if(v<.13||(v<.3&&s<.34))return'negro';if(s<.2)return v>.58?'blanco':'';
  let h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;return h<14||h>=346?'rojo':h<42?'naranja':h<72?'amarillo':h<170?'verde':h<262?'azul':'rosado';}
// Retrato de la ropa: 12 tonos y 4 grises del torso, y lo mismo de las piernas si se ven.
function zona(bm,k,y0,y1,f,o){
  const w=k.w*.4*bm.width,h=k.h*(y1-y0)*bm.height;if(w<2||h<2)return;lienzo??=new OffscreenCanvas(20,20);c2??=lienzo.getContext('2d',{willReadFrequently:true});c2.drawImage(bm,(k.x+k.w*.3)*bm.width,(k.y+k.h*y0)*bm.height,w,h,0,0,20,20);const d=c2.getImageData(0,0,20,20).data;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],M=Math.max(r,g,b),m=Math.min(r,g,b),D=M-m,v=M/255,s=M?D/M:0;let n;if(v<.13||s<.2||(v<.3&&s<.34))n=12+(v<.2?0:v<.42?1:v<.66?2:3);else{let h=M===r?((g-b)/D+6)%6:M===g?(b-r)/D+2:(r-g)/D+4;n=Math.floor((h*60+15)%360/30);}f[o+n]+=1/400;}
}
function retrato(bm,k){const f=Array(32).fill(0);zona(bm,k,.24,.5,f,0);if(k.h*bm.height>k.w*bm.width*1.7&&k.y+k.h<.985)zona(bm,k,.6,.85,f,16);return f;}
function votos(bm,k){ // color dominante del torso
  const x=(k.x+k.w*.3)*bm.width,y=(k.y+k.h*.24)*bm.height,w=k.w*.4*bm.width,h=k.h*.26*bm.height;if(w<2||h<2)return{};
  lienzo??=new OffscreenCanvas(20,20);c2??=lienzo.getContext('2d',{willReadFrequently:true});c2.drawImage(bm,x,y,w,h,0,0,20,20);const d=c2.getImageData(0,0,20,20).data,v={};
  for(let i=0;i<d.length;i+=4){const t=tono(d[i],d[i+1],d[i+2]);if(t)v[t]=(v[t]||0)+1/400;}if(v.negro)v.negro*=.8;return v; // Las sombras de la ropa parecen negro: pesa un poco menos.
}
onmessage=async({data:m})=>{
  if(m.tipo==='iniciar'){try{
    const v=await import(base+'vision_bundle.mjs');
    det=await v.ObjectDetector.createFromOptions({wasmLoaderPath:base+'vision_wasm_internal.js',wasmBinaryPath:base+'vision_wasm_internal.wasm'},{baseOptions:{modelAssetPath:base+'persona.tflite',delegate:'CPU'},runningMode:'IMAGE',scoreThreshold:.28,categoryAllowlist:['person'],maxResults:5});
    postMessage({tipo:'lista'});}catch(e){postMessage({tipo:'error',e:String(e).slice(0,200)});}return;}
  const t0=performance.now(),bm=m.bm;let cajas=[];
  try{cajas=det.detect(bm).detections.map(d=>{const b=d.boundingBox,k={x:b.originX/bm.width,y:b.originY/bm.height,w:b.width/bm.width,h:b.height/bm.height,p:d.categories[0].score};k.v=votos(bm,k);k.f=retrato(bm,k);return k;});}catch{/* Cuadro perdido. */}
  bm.close();postMessage({tipo:'cajas',cajas,lado:m.lado,en:m.en,ms:performance.now()-t0});
};
