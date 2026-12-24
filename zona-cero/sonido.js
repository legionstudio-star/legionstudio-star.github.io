// Disparos reales grabados + síntesis, con compresor y saturación para que peguen duro en el parlante del celular.
export const VOCES=['preparados','adelante','primera','doble','triple','cuadruple','imparable','cabeza','uav','aereo','furia','enemigoaereo','enemigouav','gas','escudo','escudoroto','huye','recarga','granada','botin','caido','oleada','despejado','diezseg','minuto','victoria','derrota','aliado','municion','ultimos','mequema'];
export const MUESTRAS=['fusil1','fusil2','fusil3','subfusil1','subfusil2','subfusil3','escopeta1','escopeta2','francotirador1','francotirador2','pistola1','pistola2','pistola3','explosion1','lejos1','lejos2','lejos3'];
export class Sonido{
  constructor(){this.c=null;this.activo=true;this.m={};this.v={};this.finVoz=0;}
  iniciar(activo=true){
    this.activo=activo;try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{/* iPhone anterior a iOS 17. */}
    try{const A=window.AudioContext||window.webkitAudioContext;if(A&&!this.c){this.c=new A();this.montar();this.cargar();}this.c?.resume().catch(()=>{});}catch{/* El juego sigue sin audio. */}
  }
  montar(){
    const c=this.c;this.salida=c.createGain();this.salida.gain.value=1.55;const k=c.createDynamicsCompressor();k.threshold.value=-18;k.knee.value=6;k.ratio.value=8;k.attack.value=.002;k.release.value=.11;
    const s=c.createWaveShaper(),q=new Float32Array(1024);for(let i=0;i<1024;i++)q[i]=Math.tanh((i/511.5-1)*2);s.curve=q;this.salida.connect(k);k.connect(s);s.connect(c.destination);
    const n=c.sampleRate;this.rb=c.createBuffer(1,n,n);const d=this.rb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    // Cola de espacio abierto para los disparos.
    this.eco=c.createConvolver();const l=Math.floor(n*1.1),e=c.createBuffer(2,l,n);for(let h=0;h<2;h++){const x=e.getChannelData(h);for(let i=0;i<l;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/l,3.6)*(i<n*.03?0:1);}this.eco.buffer=e;const g=c.createGain(),f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=2300;g.gain.value=.42;this.eco.connect(f);f.connect(g);g.connect(this.salida);
  }
  // Cambia las voces al idioma elegido.
  hablar(l){this.lengua=l;this.v={};if(this.c)this.bajar(this.listaVoces());}
  listaVoces(){const d=this.v,r='voz/'+(this.lengua&&this.lengua!=='es'?this.lengua+'/':'');return VOCES.map(k=>[d,k,r+k+'.mp3']);}
  cargar(){this.carga=this.bajar([...MUESTRAS.map(k=>[this.m,k,'audio/'+k+'.mp3']),...this.listaVoces()]);}
  bajar(cola){
    const pide=([d,k,u])=>fetch(u).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>this.c.decodeAudioData(b)).then(b=>{d[k]=b;});
    const turno=async()=>{for(let x;x=cola.shift();)await pide(x).catch(()=>pide(x)).catch(()=>{});};return Promise.all([turno(),turno(),turno(),turno()]);
  }
  get listo(){return this.activo&&this.c?.state==='running';}
  muestra(k,{vol=1,vel=1,pan=0,corte=0,eco=true,en=0}={}){
    if(!this.listo||!this.m[k])return false;const c=this.c,s=c.createBufferSource(),g=c.createGain(),a=c.currentTime+en;s.buffer=this.m[k];s.playbackRate.value=vel;g.gain.value=vol;let u=s;
    if(corte){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=corte;u.connect(f);u=f;}if(pan&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));u.connect(p);u=p;}
    u.connect(g);g.connect(this.salida);if(eco)g.connect(this.eco);s.start(a);s.onended=()=>g.disconnect();return true;
  }
  disparo(arma){const l=MUESTRAS.filter(k=>k.startsWith(arma)&&this.m[k]);const v=.96+Math.random()*.08;if(l.length)this.muestra(l[Math.random()*l.length|0],{vel:v,vol:1.5});else this.ruido(.16,1.2,6000,200);
    const g={fusil:[105,.09,.8],subfusil:[130,.06,.6],escopeta:[70,.22,1.3],francotirador:[60,.3,1.4],pistola:[120,.1,.8]}[arma];if(g)this.tono(g[0]*v,g[1],'sine',g[2],32);}
  lejos(dist,pan){const k='lejos'+(1+(Math.random()*3|0));this.muestra(k,{vol:Math.max(.25,1.1-dist/18),pan,corte:Math.max(1200,7000-dist*350),vel:.92+Math.random()*.12});}
  explosion(vol=1){this.muestra('explosion1',{vol:1.6*vol});this.tono(75,.7,'sine',1.4*vol,24);this.ruido(.9,1.1*vol,2600,60);}
  frase(k,urgente=false){
    if(!this.listo||!this.v[k])return false;const c=this.c,a=c.currentTime;if(a<this.finVoz){if(!urgente)return false;try{this.voz?.stop();}catch{/* Ya terminó. */}}
    const s=c.createBufferSource(),g=c.createGain();s.buffer=this.v[k];g.gain.value=1.7;s.connect(g);g.connect(this.salida);s.start();this.voz=s;this.finVoz=a+s.buffer.duration+.08;return true;
  }
  tono(f=440,t=.1,tipo='sine',v=.3,fin=f,en=0){if(!this.listo)return;const c=this.c,o=c.createOscillator(),g=c.createGain(),a=c.currentTime+en;o.type=tipo;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(Math.max(20,fin),a+t);g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(v,a+.003);g.gain.exponentialRampToValueAtTime(.0008,a+t);o.connect(g);g.connect(this.salida);o.start(a);o.stop(a+t+.02);o.onended=()=>g.disconnect();}
  ruido(t=.1,v=.5,f1=4000,f2=400,tipo='lowpass',en=0,q=.8){if(!this.listo)return;const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),a=c.currentTime+en;s.buffer=this.rb;f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(f1,a);f.frequency.exponentialRampToValueAtTime(Math.max(40,f2),a+t);g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0008,a+t);s.connect(f);f.connect(g);g.connect(this.salida);s.start(a,Math.random()*.7,t+.05);s.onended=()=>g.disconnect();}
  metal(en,f,v=.8){this.ruido(.05,v,f*4,f*2,'bandpass',en,4);this.tono(f,.05,'square',v*.4,f*.45,en);}
  efecto(k,x=0){
    switch(k){
      case'golpe':this.ruido(.035,.9,7000,3500,'bandpass',0,2);this.tono(1750,.04,'square',.3,1300);break;
      case'cabeza':this.tono(2600,.16,'sine',.7,2300);this.tono(3900,.12,'sine',.35,3700);this.ruido(.05,.9,8000,4000,'bandpass');break;
      case'placa':this.tono(980,.07,'triangle',.6,640);this.ruido(.06,.7,4200,1600,'bandpass',0,3);break;
      case'baja':this.tono(1200,.07,'square',.34,1000);this.tono(1800,.16,'square',.34,1700,.06);this.tono(90,.2,'sine',1,34);break;
      case'dano':this.ruido(.14,1.2,1500,110);this.tono(95,.24,'square',.6,34);break;
      case'zumbido':this.ruido(.13,.75,6500,1400,'bandpass',0,7);break;
      case'vacio':this.metal(0,900,.5);break;
      case'sacar':this.metal(0,420);this.ruido(.12,.3,1800,700,'bandpass');break;
      case'meter':this.metal(0,300,1);break;
      case'cerrojo':this.metal(0,520,.9);this.metal(.1,340,1);break;
      case'cambio':this.ruido(.12,.4,1500,600,'bandpass');this.metal(.1,480,.6);break;
      case'pin':this.tono(3200,.09,'sine',.35,2900);this.metal(0,1100,.5);break;
      case'caja':this.metal(0,240,1);[523,784,1046].forEach((f,i)=>this.tono(f,.16,'triangle',.4,f,.06+i*.07));break;
      case'escudo':this.tono(180,.5,'sawtooth',.35,920);this.tono(360,.55,'sine',.5,1500);break;
      case'hielo':this.ruido(.4,.9,2600,9000,'highpass');[1500,2100,2900].forEach((f,i)=>this.tono(f,.2,'triangle',.3,f*1.2,i*.05));break;
      case'hielogolpe':this.ruido(.07,.8,9000,4200,'highpass');this.tono(2400,.05,'triangle',.4,1700);break;
      case'hieloroto':this.ruido(.5,1.1,9500,1500,'highpass');[3100,2300,1700,1200].forEach((f,i)=>this.tono(f,.14,'triangle',.35,f*.6,i*.05));break;
      case'burbuja':this.tono(700,.12,'sine',.6,1500);break;
      case'escudoroto':this.ruido(.35,1,9000,1800,'highpass');this.tono(1400,.3,'triangle',.5,160);break;
      case'huir':this.ruido(.5,.7,500,3600,'bandpass',0,1.5);break;
      case'racha':[196,294,392].forEach((f,i)=>this.tono(f,.32,'sawtooth',.32,f,i*.08));break;
      case'avion':this.ruido(1.9,1.1,260,2600,'bandpass',0,1.2);this.tono(110,1.9,'sawtooth',.35,300);break;
      case'corazon':this.tono(58,.13,'sine',1.1,38);this.tono(52,.15,'sine',.9,34,.17);break;
      case'cuenta':this.tono(x?1320:660,x?.4:.1,'square',.3,x?1320:660);break;
      case'boton':this.metal(0,1400,.25);break;
      case'aliado':this.tono(210,.13,'square',.35,190);this.tono(160,.16,'square',.35,140,.12);break;
      case'victoria':[147,220,294,370,440].forEach((f,i)=>{this.tono(f,1.1,'sawtooth',.24,f,i*.13);this.tono(f/2,1.1,'square',.12,f/2,i*.13);});break;
      case'derrota':[294,247,196,147].forEach((f,i)=>this.tono(f,.8,'sawtooth',.24,f*.98,i*.2));break;
    }
  }
  pausar(si){si?this.c?.suspend().catch(()=>{}):this.c?.resume().catch(()=>{});}
}
