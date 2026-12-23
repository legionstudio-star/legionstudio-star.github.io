export class Sonido {
  constructor(){ this.contexto=null; this.activo=true; this.musica=false; this.siguiente=0; this.paso=0; }
  iniciar(activo,musica){
    this.activo=activo;this.musica=musica;
    try { const Audio=window.AudioContext||window.webkitAudioContext; if(Audio&&!this.contexto)this.contexto=new Audio(); this.contexto?.resume().catch(()=>{}); } catch { /* El juego sigue sin audio. */ }
  }
  tono(freq=440, tiempo=.1, tipo='sine', volumen=.08, fin=freq){
    if(!this.contexto||this.contexto.state!=='running')return;
    const c=this.contexto, o=c.createOscillator(), g=c.createGain(), a=c.currentTime;
    o.type=tipo;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(Math.max(20,fin),a+tiempo);
    g.gain.setValueAtTime(.001,a);g.gain.linearRampToValueAtTime(volumen,a+.008);g.gain.exponentialRampToValueAtTime(.001,a+tiempo);
    o.connect(g);g.connect(c.destination);o.start();o.stop(a+tiempo+.02);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  efecto(tipo,n=1){
    if(!this.activo)return;
    const notas={disparo:[700,.08,'sine',.07,150],impacto:[160,.12,'triangle',.12,70],foto:[1200,.08,'sine',.08,1800],fallo:[140,.18,'triangle',.06,90],poder:[480,.32,'sine',.1,1400],jefe:[90,.7,'sawtooth',.045,55],victoria:[520,.65,'triangle',.1,1040],combo:[440+Math.min(n,10)*75,.22,'triangle',.1,1100+Math.min(n,10)*50]};
    this.tono(...(notas[tipo]||notas.impacto));
  }
  latido(t){
    if(!this.musica||t<this.siguiente)return;
    this.siguiente=t+.238;this.paso++;
    if(this.paso%2===0)this.tono(100,.13,'sine',.055,35);
    const melodia=[523,0,659,784,0,659,587,0,523,0,784,880,0,784,659,587];
    const nota=melodia[this.paso%melodia.length];if(nota)this.tono(nota,.12,'sine',.022,nota);
  }
  pausar(){this.contexto?.suspend().catch(()=>{});}
  reanudar(){this.contexto?.resume().catch(()=>{});}
}
