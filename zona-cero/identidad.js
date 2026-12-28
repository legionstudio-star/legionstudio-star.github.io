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
// ropa: de frente. ropa2: de espaldas (sin camisa cambia mucho: cara o cabello).
const muestras=(p,vistas)=>[...(ropaValida(p.ropa)?[p.ropa]:[]),...(ropaValida(p.ropa2)?[p.ropa2]:[]),...(vistas?.[p.id]||[])];
// Lo más que se parecen dos jugadores, zona por zona, entre todas las fotos que hay de cada uno.
const cruzar=(A,B)=>{const r=[null,null,null,null];for(const a of A)for(const b of B)porZona(a,b).forEach((s,z)=>{if(s!==null)r[z]=Math.max(r[z]??0,s);});return r;};
// Pesa más la zona en la que los jugadores se diferencian: si todos van sin camisa, el torso casi no cuenta.
function pesos(otros,vistas){
  const m=otros.map(p=>muestras(p,vistas)).filter(l=>l.length);if(m.length<2)return PESO;const d=[0,0,0,0];
  for(let i=0;i<m.length;i++)for(let k=i+1;k<m.length;k++)cruzar(m[i],m[k]).forEach((s,z)=>{if(s!==null)d[z]=Math.max(d[z],1-s);});
  return PESO.map((w,z)=>w*(.08+d[z]*d[z]));
}
export function nota(c,p,w=PESO,vistas=null){const l=muestras(p,vistas);if(l.length&&c.f){
  // Se quitó o se puso la camisa después de registrarse: el torso ya no dice nada, se compara lo demás con un pequeño descuento.
  const cambio=Number.isFinite(c.piel)&&ropaValida(p.ropa)&&(p.sin?c.piel<.2:c.piel>.6),sinTorso=w.map((x,z)=>z===1?0:x),s=l.map((r,i)=>cambio&&(r===p.ropa||r===p.ropa2)?(junta(porZona(c.f,r),sinTorso)??0)*.85:junta(porZona(c.f,r),w)).filter(x=>x!==null);if(s.length)return Math.max(...s);}return Math.min(1,color(p.sin?c.s:c.v,p.uniforme));}
// ¿La foto muestra la parte del cuerpo en la que se diferencian? Si no, no se decide con esa foto.
const seVe=(c,w,otros,vistas)=>{if(!c.f||w===PESO||!otros.some(p=>muestras(p,vistas).length))return true;let n=0,t=0;w.forEach((x,z)=>{t+=x;if(hayZona(c.f,z))n+=x;});return n>=t*.55;};
// Seguro: varias fotos seguidas dicen que es esa persona. Solo así un tiro puede tumbar a alguien.
export const firme=c=>!!c.dicho||(c.seguidas||0)>=3||c.seguidas>=2&&c.margen>=.2;
const olvidar=c=>{c.quien=null;c.dicho=false;c.seguidas=0;c.otro=0;c.otroId=null;};
// Nadie puede estar en dos sitios: si en la misma foto ya se sabe quién es uno, los demás no pueden ser él.
export function repartir(cajas,otros,vistas=null){
  for(const c of cajas){c.tomados=null;reconocer(c,otros,vistas);}
  const lejos=(a,b)=>Math.abs(a.x-b.x)>Math.max(a.w,b.w)*.7,fuerza=c=>(c.dicho?2:0)+(c.nota||0);
  for(let i=0;i<cajas.length;i++)for(let k=i+1;k<cajas.length;k++){const a=cajas[i],b=cajas[k];if(!a.quien||a.quien!==b.quien||a.en!==b.en||!lejos(a,b))continue;const d=fuerza(a)-fuerza(b);if(d>.06)olvidar(b);else if(d<-.06)olvidar(a);else{olvidar(a);olvidar(b);}}
  for(const c of cajas){const l=cajas.filter(o=>o!==c&&o.en===c.en&&o.quien&&o.quien!==c.quien&&firme(o)&&lejos(o,c)).map(o=>o.quien);c.tomados=l.length?new Set(l):null;}
}
// Devuelve {q} si está claro quién es, {duda:[a,b]} si puede ser cualquiera de los dos, o {nadie:true}.
export function reconocer(c,otros,vistas=null,tomados=null){
  if(!otros.length)return{nadie:true};
  if(c.negado)tomados=new Set([...(tomados||[]),c.negado]); // Ya dijeron que esa persona no es.
  if(otros.length===1){const q=otros[0];if(tomados?.has(q.id))return{nadie:true};return muestras(q,vistas).length&&nota(c,q,PESO,vistas)<.2?{nadie:true}:{q};}
  // Si de unos hay registro y de otros no, comparar el registro con el simple color le daba siempre la razón al registrado.
  // Entonces todos se miden por color, y el registro solo sirve para descartar a quien claramente no es.
  const con=otros.map(p=>muestras(p,vistas).length>0),mezcla=!!c.f&&con.includes(true)&&con.includes(false),w=mezcla?PESO:pesos(otros,vistas);
  const medir=(p,i)=>{if(tomados?.has(p.id))return-1;if(!mezcla)return nota(c,p,w,vistas);const n=nota({...c,f:null},p);return con[i]&&nota(c,p,PESO,vistas)<.5?n*.4:n;};
  const l=otros.map((p,i)=>[p,medir(p,i)]).sort((a,b)=>b[1]-a[1]),piso=l[1][1]<0?(!mezcla&&con[0]?.5:MINIMO*1.5):MINIMO,claro=l[0][1]-l[1][1]>=VENTAJA&&l[0][1]>=piso&&(mezcla||seVe(c,w,otros,vistas)),antes=l.find(x=>x[0].id===c.quien&&x[1]>=0);c.nota=l[0][1];c.margen=l[0][1]-Math.max(0,l[1][1]);
  if(l[0][1]<MINIMO)return antes?{q:antes[0]}:{duda:[l[0][0],l[1][0]]};
  if(antes&&antes[0]!==l[0][0]){
    // Ya se sabía quién era: solo cambia si varias fotos seguidas dicen claramente que es otra persona.
    if(!claro){c.otro=0;return l[0][1]-antes[1]<VENTAJA||c.dicho?{q:antes[0]}:{duda:[l[0][0],l[1][0]]};}
    if(c.otroId!==l[0][0].id){c.otroId=l[0][0].id;c.otro=0;c.otroEn=null;}
    if(c.otroEn!==c.en){c.otroEn=c.en;c.otro++;}
    if(c.otro<(c.dicho?8:3))return c.dicho?{q:antes[0]}:{duda:[l[0][0],antes[0]]};c.dicho=false;
  }
  if(!claro&&!antes)return{duda:[l[0][0],l[1][0]]};
  if(claro){if(c.quien!==l[0][0].id)c.seguidas=1;else if(c.contada!==c.en)c.seguidas=(c.seguidas||0)+1;c.contada=c.en;c.quien=l[0][0].id;c.otro=0;c.otroId=null;}
  return{q:l[0][0]};
}
// Parejas que la cámara no podría distinguir: ninguna zona del cuerpo se les ve distinta.
export function confundibles(js){
  if(js.length<3)return[];const r=[];
  for(let i=0;i<js.length;i++)for(let k=i+1;k<js.length;k++){const a=js[i],b=js[k];
    if(ropaValida(a.ropa)&&ropaValida(b.ropa)){if(Math.max(...cruzar(muestras(a),muestras(b)).map((s,z)=>s===null||!z?0:1-s))<.4)r.push([a,b]);}
    else if(a.uniforme===b.uniforme&&!!a.sin===!!b.sin||!!a.sin!==!!b.sin)r.push([a,b]);}
  return r;
}
