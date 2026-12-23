// Trayectorias puras: la misma en todos los celulares para la misma basura y el mismo segundo.
const suave=x=>x*x*(3-2*x), tope=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const SUELO=-1.6;
export const VUELAN=['bolsa','zancudo'];
export const VIDAS={botella:2,bolsa:2,pitillo:2,tapa:3,lata:4,zancudo:1,jefe:45};
export function mover(e,edad){
  const f=e.fase,s=edad;
  if(e.clase==='animal'||e.clase==='poder')return{a:e.angulo+Math.sin(s*.5+f)*(e.clase==='animal'?.16:.04),r:7.5,y:e.altura*5+Math.sin(s*1.4+f)*.18,giro:0,ataque:0};
  if(e.clase==='jefe'){const embate=Math.pow(Math.max(0,Math.sin(s*.75)),8);return{a:e.angulo+Math.sin(s*.55)*.42,r:14-3.5*tope(s/16)-4*embate,y:SUELO+1.75+Math.abs(Math.sin(s*2.2))*.16,giro:Math.sin(s*2.2)*.07,ataque:embate};}
  let k=tope(s/e.ttl),a=e.angulo,y=SUELO+.95,giro=0;
  if(e.tipo==='botella'){y+=Math.abs(Math.sin(s*4+f))*.45;a+=Math.sin(s*.9+f)*.2;giro=Math.sin(s*4+f)*.13;}
  if(e.tipo==='pitillo'){a+=Math.sin(s*2.4+f)*.27;giro=Math.sin(s*4.8+f)*.28;}
  if(e.tipo==='tapa'){a+=Math.sin(s*1.3+f)*.5;}
  if(e.tipo==='lata'){const n=k*4,b=Math.floor(n);k=tope((b+suave(tope((n-b)*2.2)))/4);giro=Math.sin(s*26)*.035;}
  if(e.tipo==='bolsa'){y=.5+Math.sin(s*1.5+f)*.55;a+=Math.sin(s*.8+f)*.38;giro=Math.sin(s*1.5)*.2;}
  if(e.tipo==='zancudo'){y=.4+Math.sin(s*3.1+f)*.45+Math.sin(s*7)*.12;a+=Math.sin(s*1.7+f)*.34+Math.sin(s*4.3)*.07;}
  const ataque=tope((s-(e.ttl-.55))/.55);
  return{a,r:14-(14-3.4)*k-2*ataque*ataque,y:y+(ataque?Math.sin(ataque*Math.PI)*.5:0),giro,ataque};
}
