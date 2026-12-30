/* Escucha de aves. El audio viaja una vez a window.MN_OIDO, no se guarda. */
(()=>{'use strict';
const SEG=10,A=window.MN_AVES,K='mn.album.v1',err=c=>Object.assign(new Error(c),{codigo:c});
let act=null;
const leer=()=>{try{return JSON.parse(localStorage.getItem(K))||{};}catch{return{};}};
const album=c=>(leer()[c]||[]).filter(id=>A.some(a=>a.id===id));
async function descubrir(cuarto,id){
  if(!A.some(a=>a.id===id))return;
  const x=leer(),l=x[cuarto]||[];if(!l.includes(id)){x[cuarto]=[...l,id];try{localStorage.setItem(K,JSON.stringify(x));}catch{/* sin espacio: queda en la visita */}}
  try{await API.enviar('ave.oida',cuarto,{ave:id});}catch{/* el álbum ya quedó guardado en el teléfono */}
}
function parar(){const a=act;act=null;if(!a)return;a.fin?.();}
async function escuchar({alNivel=()=>{},alSegundo=()=>{}}={}){
  parar();const yo=act={};const vivo=()=>{if(act!==yo)throw err('cancelado');};
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw err('sinmicro');
  let flujo,ctx,raf,reloj,ab;
  const limpiar=()=>{cancelAnimationFrame(raf);clearInterval(reloj);flujo?.getTracks().forEach(t=>t.stop());if(ctx&&ctx.state!=='closed')ctx.close();ab?.abort();};
  try{
    try{flujo=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});}
    catch(e){throw err(['NotAllowedError','SecurityError'].includes(e.name)?'permiso':'sinmicro');}
    vivo();
    ctx=new(window.AudioContext||window.webkitAudioContext)();const an=ctx.createAnalyser();an.fftSize=1024;ctx.createMediaStreamSource(flujo).connect(an);ctx.resume?.();
    const b=new Uint8Array(an.fftSize),ver=()=>{an.getByteTimeDomainData(b);let m=0;for(const v of b)m=Math.max(m,Math.abs(v-128));alNivel(Math.min(1,m/70));raf=requestAnimationFrame(ver);};ver();
    const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(m=>MediaRecorder.isTypeSupported(m));
    const rec=new MediaRecorder(flujo,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:128000}),p=[];
    const blob=await new Promise((ok,no)=>{
      rec.ondataavailable=e=>e.data.size&&p.push(e.data);rec.onstop=()=>ok(new Blob(p,{type:rec.mimeType}));rec.onerror=()=>no(err('sinmicro'));
      let r=SEG;alSegundo(r);reloj=setInterval(()=>{alSegundo(--r);if(r<=0){clearInterval(reloj);if(rec.state!=='inactive')rec.stop();}},1000);
      yo.fin=()=>{clearInterval(reloj);if(rec.state!=='inactive')rec.stop();ab?.abort();};rec.start();
    });
    vivo();flujo.getTracks().forEach(t=>t.stop());cancelAnimationFrame(raf);alNivel(0);
    ab=new AbortController();const lim=setTimeout(()=>ab.abort(),25000);let q;
    try{q=await fetch(window.MN_OIDO,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:blob,signal:ab.signal,credentials:'omit'});}
    catch{vivo();throw err('red');}finally{clearTimeout(lim);}
    vivo();if(q.status===429)throw err('ocupado');if(!q.ok)throw err('red');
    const j=await q.json();vivo();j.aves=(j.aves||[]).filter(x=>A.some(a=>a.id===x.id));if(!j.aves.length)j.estado='nada';return j;
  }finally{limpiar();if(act===yo)act=null;}
}
const mezclar=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]];}return l;};
let ultimas=[];
function pregunta(){
  const c=A.filter(a=>a.canto&&a.foto);let l=c.filter(a=>!ultimas.includes(a.id));if(!l.length)l=c;
  const x=mezclar(l)[0];ultimas=[...ultimas,x.id].slice(-10);
  return{id:x.id,canto:x.canto,opciones:mezclar([x.id,...mezclar(c.filter(a=>a.id!==x.id)).slice(0,2).map(a=>a.id)])};
}
const hoy=()=>{const n={};(API.estado().aves||[]).filter(x=>API.fecha()===x.dia).forEach(x=>{n[x.ave]=(n[x.ave]||0)+1;});return Object.entries(n).map(([id,veces])=>({id,veces})).sort((a,b)=>b.veces-a.veces);};
window.AVES={escuchar,parar,album,descubrir,pregunta,hoy,SEG};
addEventListener('pagehide',parar);
})();
