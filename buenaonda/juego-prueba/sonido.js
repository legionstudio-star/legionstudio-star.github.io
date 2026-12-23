// Mezcla con compresor y saturación: los disparos suenan secos y fuertes también en el parlante del celular.
export class Sonido {
  constructor(){this.contexto=null;this.activo=true;this.musica=false;this.siguiente=0;this.paso=0;this.voces={};this.finVoz=0;this.idioma='es';this.intenso=false;}
  iniciar(activo,musica,idioma='es'){
    this.activo=activo;this.musica=musica;
    try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{/* iPhone anterior a iOS 17. */}
    try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio&&!this.contexto){this.contexto=new Audio();this.montar();}this.contexto?.resume().catch(()=>{});}catch{/* El juego sigue sin audio. */}
    this.idioma=idioma;if(activo)this.cargarVoces();
  }
  montar(){
    const c=this.contexto;this.salida=c.createGain();this.salida.gain.value=1.5;
    const comp=c.createDynamicsCompressor();comp.threshold.value=-20;comp.knee.value=8;comp.ratio.value=9;comp.attack.value=.002;comp.release.value=.13;
    const sat=c.createWaveShaper(),k=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;k[i]=Math.tanh(x*1.9);}sat.curve=k;
    this.salida.connect(comp);comp.connect(sat);sat.connect(c.destination);
    this.fondo=c.createGain();this.fondo.gain.value=.55;this.fondo.connect(this.salida);
    const n=c.sampleRate;this.ruidoBuf=c.createBuffer(1,n,n);const d=this.ruidoBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  }
  get listo(){return this.contexto?.state==='running';}
  cargarVoces(){
    if(!this.contexto||this.cargado===this.idioma)return;const l=this.cargado=this.idioma;this.voces={};
    const pide=k=>fetch(`voz/${l}/${k}.mp3`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>this.contexto.decodeAudioData(b)).then(b=>{if(this.idioma===l)this.voces[k]=b;});
    const cola=['inicio','mas','doble','triple','cinco','diez','recarga','atras','dano','caido','aliado','foto','jefe','reyfuera','diezseg','zona','victoria','poder','rey1','rey2','rey3'];
    const turno=async()=>{for(let k;k=cola.shift();)await pide(k).catch(()=>pide(k)).catch(()=>{});};turno();turno();turno(); // De a tres, con un reintento.
  }
  // Una frase a la vez; las urgentes interrumpen a las demás.
  frase(k,urgente=false){
    if(!this.activo||!this.listo||!this.voces[k])return false;const c=this.contexto,a=c.currentTime;
    if(a<this.finVoz){if(!urgente)return false;try{this.vozActual?.stop();}catch{/* Ya terminó. */}}
    const s=c.createBufferSource(),g=c.createGain();s.buffer=this.voces[k];g.gain.value=1.7;s.connect(g);g.connect(this.salida);s.start();this.vozActual=s;this.finVoz=a+s.buffer.duration+.12;
    this.fondo.gain.setTargetAtTime(.22,a,.03);this.fondo.gain.setTargetAtTime(.55,this.finVoz,.12);return true;
  }
  tono(freq=440,tiempo=.1,tipo='sine',volumen=.3,fin=freq,destino=this.salida,retraso=0){
    if(!this.listo)return;const c=this.contexto,o=c.createOscillator(),g=c.createGain(),a=c.currentTime+retraso;
    o.type=tipo;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(Math.max(20,fin),a+tiempo);
    g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(volumen,a+.003);g.gain.exponentialRampToValueAtTime(.0008,a+tiempo);
    o.connect(g);g.connect(destino);o.start(a);o.stop(a+tiempo+.02);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  ruido(tiempo=.1,volumen=.5,desde=4000,hasta=400,tipo='lowpass',destino=this.salida,retraso=0,q=.8){
    if(!this.listo)return;const c=this.contexto,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),a=c.currentTime+retraso;
    s.buffer=this.ruidoBuf;f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(desde,a);f.frequency.exponentialRampToValueAtTime(Math.max(40,hasta),a+tiempo);
    g.gain.setValueAtTime(volumen,a);g.gain.exponentialRampToValueAtTime(.0008,a+tiempo);
    s.connect(f);f.connect(g);g.connect(destino);s.start(a,Math.random()*.7,tiempo+.05);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};
  }
  efecto(tipo,n=1){
    if(!this.activo||!this.listo)return;const v=.94+Math.random()*.12;
    switch(tipo){
      case'fusil':this.ruido(.035,1.1,9000,3000,'highpass');this.ruido(.15,1,5200*v,260);this.tono(190*v,.12,'square',.5,42);this.tono(95*v,.16,'sine',.9,32);break;
      case'pistola':this.ruido(.04,1.3,9500,2600,'highpass');this.ruido(.28,1.2,4200*v,130);this.tono(150*v,.2,'square',.6,34);this.tono(82*v,.26,'sine',1.1,28);break;
      case'vacio':this.tono(1900,.03,'square',.25,900);break;
      case'recarga':this.ruido(.06,.7,3000,1200,'bandpass',this.salida,0,3);this.tono(420,.05,'square',.3,180,this.salida,.02);this.ruido(.07,.8,2200,900,'bandpass',this.salida,.42,3);this.tono(300,.06,'square',.4,120,this.salida,.44);break;
      case'cerrojo':this.ruido(.05,.9,4200,1500,'bandpass',this.salida,0,3);this.ruido(.06,1,2600,900,'bandpass',this.salida,.09,3);this.tono(260,.06,'square',.45,90,this.salida,.09);break;
      case'impacto':this.ruido(.08,.8,2600,500,'bandpass',this.salida,0,1.4);this.tono(230*v,.09,'triangle',.6,70);break;
      case'muerte':this.ruido(.3,1,3400,110);this.tono(150*v,.34,'sawtooth',.5,34);this.tono(520*v,.12,'square',.22,90);break;
      case'grunido':for(const x of[1,1.09])this.tono(88*v*x,.5,'sawtooth',.42,44*x);this.ruido(.45,.5,700,180,'bandpass',this.salida,0,2);break;
      case'golpe':this.ruido(.22,1.2,1800,90);this.tono(120,.3,'square',.7,30);this.tono(70,.4,'sine',1,24);break;
      case'jefe':for(const x of[1,1.06,1.5])this.tono(58*x,1.5,'sawtooth',.5,30*x);this.ruido(1.4,.9,900,60);this.tono(420,1,'sawtooth',.16,180);break;
      case'foto':this.ruido(.03,.8,8000,5000,'highpass');this.ruido(.04,.8,6000,3000,'highpass',this.salida,.07);this.tono(1300,.12,'sine',.35,1900,this.salida,.05);break;
      case'fallo':this.tono(150,.16,'square',.35,70);break;
      case'poder':[392,523,784,1046].forEach((f,i)=>this.tono(f,.2,'sawtooth',.28,f*1.01,this.salida,i*.055));this.ruido(.4,.4,600,6000,'bandpass');break;
      case'combo':{const b=330+Math.min(n,12)*48;[1,1.25,1.5].forEach((x,i)=>this.tono(b*x,.24,'sawtooth',.3,b*x*1.02,this.salida,i*.035));this.tono(70,.25,'sine',.9,30);break;}
      case'victoria':[262,330,392,523,659].forEach((f,i)=>this.tono(f,.5,'sawtooth',.28,f,this.salida,i*.1));this.ruido(.8,.6,5000,200);break;
      default:this.tono(300,.1);
    }
  }
  // Percusión caribeña a 128 pulsos con bajo; se duplica cuando llega el Rey.
  latido(t){
    if(!this.musica||!this.listo||t<this.siguiente)return;this.siguiente=t+.1172;const p=this.paso++%32,f=this.fondo;
    if(p%4===0)this.tono(130,.2,'sine',1,34,f);
    if([3,6,11,14,19,22,27,30].includes(p))this.tono(p%8===6?330:250,.11,'triangle',.55,p%8===6?230:170,f);
    if(p%8===4)this.ruido(.13,.6,5200,1300,'bandpass',f);
    if(p%2===1||this.intenso)this.ruido(.03,.24,9000,7000,'highpass',f);
    const bajo=[55,0,0,55,0,0,65,0,55,0,0,73,0,0,65,0][p%16];if(bajo)this.tono(bajo*(this.intenso&&p>15?1.335:1),.17,'sawtooth',.42,bajo*.97,f);
    if(this.intenso&&p%8===0)this.tono(220,.34,'sawtooth',.2,208,f);
  }
  pausar(){this.contexto?.suspend().catch(()=>{});}
  reanudar(){this.contexto?.resume().catch(()=>{});}
}
