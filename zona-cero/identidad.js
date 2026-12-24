// ¿A quién le estoy apuntando? Regla de oro: si hay duda, el tiro no le quita vida a nadie hasta que el que dispara diga quién es.
// Retrato: 64 números, 16 por zona (12 tonos y 4 grises): cabello, torso, pantaloneta y piernas. Sirve con o sin camisa.
const PARIENTE={rojo:['naranja','rosado'],naranja:['rojo','amarillo'],amarillo:['naranja'],rosado:['rojo'],azul:['negro']}; // Colores que la luz confunde.
export const VENTAJA=.1,MINIMO=.16,PESO=[.5,1,1.3,.6];
const suma=(a,z)=>{let s=0;for(let i=z*16;i<z*16+16;i++)s+=a[i];return s;};
export const hayZona=(a,z)=>!!a&&suma(a,z)>.01;
const suave=(a,z)=>{const o=z*16,t=suma(a,z);return Array.from({length:16},(_,i)=>{const l=i<12?o+(i+11)%12:o+Math.max(12,i-1),r=i<12?o+(i+1)%12:o+Math.min(15,i+1);return(a[o+i]*.6+a[l]*.2+a[r]*.2)/t;});};
export function porZona(a,b){return PESO.map((_,z)=>{if(!hayZona(a,z)||!hayZona(b,z))return null;const x=suave(a,z),y=suave(b,z);let n=0;for(let i=0;i<16;i++)n+=Math.min(x[i],y[i]);return n;});}
const junta=(s,w)=>{let n=0,d=0;s.forEach((x,z)=>{if(x!==null){n+=x*w[z];d+=w[z];}});return d?n/d:null;};
export const ropaValida=r=>Array.isArray(r)&&r.length===64&&r.every(n=>Number.isFinite(n)&&n>=0&&n<=100);
export function parecido(a,b){return a&&b?junta(porZona(a,b),PESO):null;}
const color=(v,u)=>(v?.[u]||0)+(PARIENTE[u]||[]).reduce((n,k)=>n+(v?.[k]||0)*.5,0);
const muestras=(p,vistas)=>[...(ropaValida(p.ropa)?[p.ropa]:[]),...(vistas?.[p.id]||[])];
// Pesa más la zona en la que los jugadores se diferencian: si todos van sin camisa, el torso casi no cuenta.
function pesos(otros,vistas){
  const m=otros.map(p=>muestras(p,vistas)[0]).filter(Boolean);if(m.length<2)return PESO;const d=[0,0,0,0];
  for(let i=0;i<m.length;i++)for(let k=i+1;k<m.length;k++)porZona(m[i],m[k]).forEach((s,z)=>{if(s!==null)d[z]=Math.max(d[z],1-s);});
  return PESO.map((w,z)=>w*(.08+d[z]*d[z]));
}
export function nota(c,p,w=PESO,vistas=null){const l=muestras(p,vistas);if(l.length&&c.f){const s=l.map(r=>junta(porZona(c.f,r),w)).filter(x=>x!==null);if(s.length)return Math.max(...s);}return Math.min(1,color(p.sin?c.s:c.v,p.uniforme));}
// ¿La foto muestra la parte del cuerpo en la que se diferencian? Si no, no se decide con esa foto.
const seVe=(c,w,otros,vistas)=>{if(!c.f||w===PESO||!otros.some(p=>muestras(p,vistas).length))return true;let n=0,t=0;w.forEach((x,z)=>{t+=x;if(hayZona(c.f,z))n+=x;});return n>=t*.55;};
// Devuelve {q} si está claro quién es, {duda:[a,b]} si puede ser cualquiera de los dos, o {nadie:true}.
export function reconocer(c,otros,vistas=null){
  if(!otros.length)return{nadie:true};
  if(otros.length===1){const q=otros[0];return muestras(q,vistas).length&&nota(c,q,PESO,vistas)<.2?{nadie:true}:{q};}
  const w=pesos(otros,vistas),l=otros.map(p=>[p,nota(c,p,w,vistas)]).sort((a,b)=>b[1]-a[1]),claro=l[0][1]-l[1][1]>=VENTAJA&&seVe(c,w,otros,vistas),antes=l.find(x=>x[0].id===c.quien);
  if(l[0][1]<MINIMO)return antes?{q:antes[0]}:{duda:[l[0][0],l[1][0]]};
  if(antes&&antes[0]!==l[0][0]){
    // Ya se sabía quién era: solo cambia si varias fotos seguidas dicen claramente que es otra persona.
    if(!claro){c.otro=0;return l[0][1]-antes[1]<VENTAJA||c.dicho?{q:antes[0]}:{duda:[l[0][0],l[1][0]]};}
    if(c.otroId!==l[0][0].id){c.otroId=l[0][0].id;c.otro=0;c.otroEn=null;}
    if(c.otroEn!==c.en){c.otroEn=c.en;c.otro++;}
    if(c.otro<(c.dicho?8:3))return c.dicho?{q:antes[0]}:{duda:[l[0][0],antes[0]]};c.dicho=false;
  }
  if(!claro&&!antes)return{duda:[l[0][0],l[1][0]]};
  if(claro){c.quien=l[0][0].id;c.otro=0;c.otroId=null;}
  return{q:l[0][0]};
}
// Parejas que la cámara no podría distinguir: ninguna zona del cuerpo se les ve distinta.
export function confundibles(js){
  if(js.length<3)return[];const r=[];
  for(let i=0;i<js.length;i++)for(let k=i+1;k<js.length;k++){const a=js[i],b=js[k];
    if(ropaValida(a.ropa)&&ropaValida(b.ropa)){if(Math.max(...porZona(a.ropa,b.ropa).map((s,z)=>s===null||!z?0:1-s))<.4)r.push([a,b]);}
    else if(a.uniforme===b.uniforme&&!!a.sin===!!b.sin||!!a.sin!==!!b.sin)r.push([a,b]);}
  return r;
}
