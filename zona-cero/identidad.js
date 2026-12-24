// ¿A quién le estoy apuntando? Regla de oro: si hay duda, el tiro no le quita vida a nadie. Nunca se adivina.
// ropa: 32 números; 16 del torso y 16 de las piernas (12 tonos de color y 4 grises). Sale de registrar a la persona con la cámara en la sala.
const PARIENTE={rojo:['naranja','rosado'],naranja:['rojo','amarillo'],amarillo:['naranja'],rosado:['rojo'],azul:['negro']}; // Colores que la luz confunde.
export const VENTAJA=.1,MINIMO=.16;
const suave=(a,o)=>Array.from({length:16},(_,i)=>{const l=i<12?o+(i+11)%12:o+Math.max(12,i-1),r=i<12?o+(i+1)%12:o+Math.min(15,i+1);return a[o+i]*.6+a[l]*.2+a[r]*.2;});
const zona=(a,b,o)=>{let sa=0,sb=0;for(let i=o;i<o+16;i++){sa+=a[i];sb+=b[i];}if(sa<.01||sb<.01)return null;const x=suave(a,o),y=suave(b,o);let n=0;for(let i=0;i<16;i++)n+=Math.min(x[i]/sa,y[i]/sb);return n;};
export const ropaValida=r=>Array.isArray(r)&&r.length===32&&r.every(n=>Number.isFinite(n)&&n>=0&&n<=100);
export function parecido(a,b){if(!a||!b)return null;const t=zona(a,b,0),p=zona(a,b,16);return t===null?p:p===null?t:t*.55+p*.45;}
const color=(v,u)=>(v[u]||0)+(PARIENTE[u]||[]).reduce((n,k)=>n+(v[k]||0)*.5,0);
export function nota(c,p){const k=Math.min(1,color(c.v||{},p.uniforme)),s=ropaValida(p.ropa)?parecido(c.f,p.ropa):null;return s===null?k:k*.25+s*.75;}
// Devuelve {q} si está claro quién es, {duda:[a,b]} si puede ser cualquiera de los dos, o {nadie:true}.
export function reconocer(c,otros){
  if(!otros.length)return{nadie:true};
  if(otros.length===1){const q=otros[0];return ropaValida(q.ropa)&&nota(c,q)<.2?{nadie:true}:{q};}
  const l=otros.map(p=>[p,nota(c,p)]).sort((a,b)=>b[1]-a[1]),claro=l[0][1]-l[1][1]>=VENTAJA,antes=l.find(x=>x[0].id===c.quien);
  if(l[0][1]<MINIMO)return antes&&antes[1]>=l[0][1]-VENTAJA?{q:antes[0]}:{nadie:true};
  if(antes&&antes[0]!==l[0][0]){
    // Ya se sabía quién era: solo cambia si tres fotos seguidas dicen claramente que es otra persona.
    if(!claro){c.otro=0;return l[0][1]-antes[1]<VENTAJA?{q:antes[0]}:{duda:[l[0][0],l[1][0]]};}
    if(c.otroId!==l[0][0].id){c.otroId=l[0][0].id;c.otro=0;c.otroEn=null;}
    if(c.otroEn!==c.en){c.otroEn=c.en;c.otro++;}
    if(c.otro<3)return{duda:[l[0][0],antes[0]]};
  }
  if(!claro&&!antes)return{duda:[l[0][0],l[1][0]]};
  if(claro){c.quien=l[0][0].id;c.otro=0;c.otroId=null;}
  return{q:l[0][0]};
}
// Parejas que la cámara no podría distinguir.
export function confundibles(js){
  if(js.length<3)return[];const r=[];
  for(let i=0;i<js.length;i++)for(let k=i+1;k<js.length;k++){const a=js[i],b=js[k],s=ropaValida(a.ropa)&&ropaValida(b.ropa)?parecido(a.ropa,b.ropa):null;if(s===null?a.uniforme===b.uniforme:s>.8)r.push([a,b]);}
  return r;
}
