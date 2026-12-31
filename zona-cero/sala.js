import { crearEstado,nuevoJugador,comenzarRonda,aplicarAccion,avanzarEstado,DURACIONES,evento } from './reglas.js';
import { MODOS,UNIFORMES } from './config.js';
import { ropaValida } from './identidad.js';
const URL_SUPABASE='https://cbvzwwhdfxwlujmninov.supabase.co';
const CLAVE_PUBLICA='sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9';
const cargarCliente=()=>globalThis.supabase?.createClient?Promise.resolve(globalThis.supabase):import('./lib/supabase-2.45.4.js').then(()=>globalThis.supabase);
const CAMPOS=['eventos','eventoId','oleada','faltan','pausaHasta','bots'];
const GRACIA=12000; // Tiempo para recuperar el wifi antes de sacar al jugador.
export const codigoSala=()=>Array.from(crypto.getRandomValues(new Uint8Array(4)),n=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[n%26]).join('');
const esperar=ms=>new Promise(r=>setTimeout(r,ms));
export class Sala {
  constructor({cambio=()=>{},error=()=>{},cliente=null,reloj=()=>Date.now()}={}){
    this.id=crypto.randomUUID();this.cambio=cambio;this.error=error;this.cliente=cliente;this.reloj=reloj;
    this.estado=null;this.canal=null;this.presencias=new Map();this.latidos=new Map();this.desfase=0;this.mejorRTT=Infinity;
    this.cerrada=false;this.conectada=false;this.ultimoEstado=0;this.ultimoEnvio=0;this.ultimoPulso=0;this.revision=-1;this.historial=null;
    this.cola=[];this.serie=0;this.ropas=new Map();
  }
  ahora(){return this.reloj()+this.desfase;}
  get anfitrion(){return this.estado?.host===this.id;}
  async entrar({codigo,nombre,uniforme='negro',look='',crear=false,modo='royale',minutos=5}){
    if(!/^[A-Z]{4}$/.test(codigo))throw new Error('codigo');
    if(globalThis.navigator?.onLine===false)throw new Error('conexion');
    this.codigo=codigo;this.nombre=nuevoJugador(this.id,nombre).nombre;this.uniforme=uniforme;this.look=look;this.creando=crear;
    if(!this.cliente){
      const modulo=await Promise.race([cargarCliente(),esperar(10000).then(()=>{throw new Error('conexion');})]);
      this.cliente=modulo.createClient(URL_SUPABASE,CLAVE_PUBLICA,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:30}}});
    }
    if(this.cerrada)throw new Error('cancelada');
    this.canal=this.cliente.channel('zc-sala-'+codigo,{config:{broadcast:{self:false,ack:false},presence:{key:this.id}}});
    for(const tipo of ['unirse','equipo','empezar','accion','marcador','fin','pulso','reloj','salir','rechazo','ropa'])
      this.canal.on('broadcast',{event:tipo},({payload})=>this.recibir(tipo,payload));
    this.canal.on('presence',{event:'sync'},()=>this.presencia());
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('conexion')),11000);
      this.canal.subscribe(async status=>{
        if(this.cerrada)return;
        if(status==='SUBSCRIBED'){
          this.conectada=true;this.caida=0;this.ultimoEstado=this.reloj();clearTimeout(timeout);
          const resultado=await this.canal.track({id:this.id,nombre:this.nombre,uniforme:this.uniforme,look:this.look});
          if(resultado!=='ok'){reject(new Error('conexion'));return;}
          if(this.estado&&!this.anfitrion)this.enviar('unirse',{de:this.id,nombre:this.nombre});
          resolve();
        }else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){
          clearTimeout(timeout);this.conectada=false;this.caida||=this.reloj();reject(new Error('conexion'));
        }
      });
    });
    await esperar(900);
    if(this.cerrada)throw new Error('cancelada');
    if(crear){
      if(this.estado||[...this.presencias.keys()].some(id=>id!==this.id))throw new Error('ocupada');
      this.estado=crearEstado(this.id,modo,minutos);this.estado.jugadores=[nuevoJugador(this.id,this.nombre,0,this.uniforme,this.look)];
      this.publicar('marcador',true);
    }
    this.enviar('unirse',{de:this.id,nombre:this.nombre});
    this.temporizador=setInterval(()=>this.tick(),100);
    const limite=this.reloj()+7000;
    while(!this.cerrada&&this.reloj()<limite){
      if(this.rechazo)throw new Error(this.rechazo);
      if(this.estado?.jugadores.some(p=>p.id===this.id))return this;
      await esperar(100);
    }
    throw new Error(this.rechazo||'inexistente');
  }
  enviar(tipo,datos){
    if(!this.conectada||this.cerrada)return;
    return this.canal.send({type:'broadcast',event:tipo,payload:datos}).catch(()=>{}); // Un mensaje perdido se corrige con el estado completo de cada segundo.
  }
  presencia(){
    if(this.cerrada)return;
    const antes=this.presencias;this.presencias=new Map();
    for(const [id,entradas]of Object.entries(this.canal.presenceState())){
      const p=entradas.find(p=>p.id===id);if(p&&typeof p.nombre==='string')this.presencias.set(id,{id,nombre:p.nombre,uniforme:p.uniforme,look:p.look});
      if(!antes.has(id))this.latidos.set(id,this.reloj());
    }
    this.elegirAnfitrion();
    if(this.anfitrion){this.conciliar();this.publicar('marcador',true);}
    else if(this.conectada)this.enviar('unirse',{de:this.id,nombre:this.nombre});
  }
  conciliar(){
    const s=this.estado;if(!s)return;
    for(const p of s.jugadores)p.conectado=this.presencias.has(p.id)&&(this.reloj()-(this.latidos.get(p.id)??this.reloj())<10000||p.id===this.id);
    if(s.fase==='lobby'){
      s.jugadores=s.jugadores.filter(p=>p.conectado);
      for(const p of this.presencias.values())if(!s.jugadores.some(q=>q.id===p.id)&&s.jugadores.length<12){
        const orden=Math.max(-1,...s.jugadores.map(p=>p.orden))+1,q=nuevoJugador(p.id,p.nombre,orden,p.uniforme,p.look);
        q.equipo=s.jugadores.filter(p=>p.equipo==='alfa').length<=s.jugadores.filter(p=>p.equipo==='bravo').length?'alfa':'bravo';s.jugadores.push(q);
      }
    }
  }
  elegirAnfitrion(){
    const s=this.estado;if(!s)return;
    const vivo=id=>this.presencias.has(id)&&(id===this.id||this.reloj()-(this.latidos.get(id)||0)<10000);
    if(vivo(s.host))return;
    const siguiente=[...s.jugadores].filter(p=>vivo(p.id)).sort((a,b)=>a.orden-b.orden||a.id.localeCompare(b.id))[0];
    if(!siguiente)return;
    s.host=siguiente.id;s.mandato=(s.mandato||0)+1;this.historial=null;
    if(this.anfitrion){evento(s,'anfitrion',{de:this.id});this.conciliar();this.publicar('marcador',true);}
  }
  // Quien creó la sala sale a mandar el enlace y otro queda al mando: al volver a la sala lo recupera.
  recuperarMando(ahora){
    const s=this.estado,puede=this.creando&&s?.fase==='lobby'&&!this.anfitrion&&this.conectada&&!globalThis.document?.hidden&&ahora-this.ultimoEstado<2500&&this.presencias.has(this.id)&&s.jugadores.some(p=>p.id===this.id);
    if(!puede){this.vuelta=0;return;}this.vuelta||=ahora;if(ahora-this.vuelta<1500)return;
    this.vuelta=0;s.host=this.id;s.mandato=(s.mandato||0)+1;this.historial=null;this.conciliar();this.publicar('marcador',true);
  }
  recibir(tipo,m){
    if(this.cerrada||!m||typeof m!=='object')return;
    if(tipo==='pulso'&&this.presencias.has(m.de)){
      this.latidos.set(m.de,this.reloj());
      if(this.anfitrion&&Number.isFinite(m.hora))this.enviar('reloj',{de:this.id,a:m.de,eco:m.hora,hora:this.ahora()});
      return;
    }
    if(tipo==='reloj'&&m.a===this.id&&m.de===this.estado?.host&&Number.isFinite(m.hora)&&Number.isFinite(m.eco)){
      const rtt=this.reloj()-m.eco;if(rtt>=0&&rtt<Math.min(3000,this.mejorRTT+100)){this.mejorRTT=Math.min(this.mejorRTT,rtt);this.desfase=m.hora+rtt/2-this.reloj();}return;
    }
    if(tipo==='rechazo'&&m.a===this.id){this.rechazo=m.motivo;if(this.estado)this.fallar(m.motivo);return;}
    if(m.estado||m.delta){
      if(!this.presencias.has(m.de))return;
      this.elegirAnfitrion();
      if(m.estado){
        const s=m.estado,mio=this.estado,mandato=s.mandato||0;
        if(mio){
          const orden=id=>mio.jugadores.find(p=>p.id===id)?.orden??99,actual=mio.mandato||0;
          // Tras una desconexión manda quien tenga el mandato más reciente; así no quedan dos partidas.
          if(mandato<actual||(mandato===actual&&m.de!==mio.host&&orden(m.de)>=orden(mio.host)))return;
          if(m.de!==mio.host){this.revision=-1;this.mejorRTT=Infinity;this.historial=null;}
        }
        if(s.host!==m.de||s.version!==6||!Object.hasOwn(MODOS,s.modo)||!DURACIONES.includes(s.minutos)||!Array.isArray(s.jugadores)||s.jugadores.length>12||!Number.isFinite(s.revision))return;
        if(this.estado&&s.revision<this.revision)return;
        this.estado=s;
      }else{
        if(!this.estado||m.de!==this.estado.host||m.partida!==this.estado.partida||!Number.isFinite(m.revision)||m.revision<=this.revision)return;
        const d=m.delta;if(!Array.isArray(d.jugadores)||d.jugadores.length>12)return;
        for(const p of d.jugadores){const i=this.estado.jugadores.findIndex(q=>q.id===p.id);if(i>=0)this.estado.jugadores[i]=p;}
        for(const k of CAMPOS)if(d[k]!==undefined)this.estado[k]=d[k];
        this.estado.revision=m.revision;
      }
      this.revision=this.estado.revision;this.ultimoEstado=this.reloj();this.latidos.set(m.de,this.reloj());this.ponerRopas();
      this.cambio(this.estado);return;
    }
    if(tipo==='salir'&&this.presencias.has(m.de)){
      this.presencias.delete(m.de);this.latidos.delete(m.de);this.elegirAnfitrion();
      if(this.anfitrion){this.conciliar();this.publicar('marcador',true);}return;
    }
    if(!this.anfitrion||!this.presencias.has(m.de))return;
    if(tipo==='unirse'){
      this.conciliar();
      if(!this.estado.jugadores.some(p=>p.id===m.de))this.enviar('rechazo',{de:this.id,a:m.de,motivo:this.estado.fase==='lobby'?'llena':'encurso'});
      else this.publicar('marcador',true);return;
    }
    if(tipo==='ropa'){
      const p=this.estado.jugadores.find(p=>p.id===m.id);if(!p||this.estado.fase!=='lobby')return;
      if(Object.hasOwn(UNIFORMES,m.uniforme))p.uniforme=m.uniforme;p.ropa=ropaValida(m.ropa)?m.ropa:null;p.ropa2=ropaValida(m.ropa2)?m.ropa2:null;p.sin=!!m.sin;this.publicar('equipo',true);return;
    }
    if(tipo==='accion'){
      const p=this.estado.jugadores.find(p=>p.id===m.de),k=Number.isInteger(m.k)?m.k:0;
      if(k&&p){p.vistos||=[];this.porEnviar='marcador';if(p.vistos.includes(k))return;p.vistos=[...p.vistos.slice(-29),k];} // Ya se aplicó: solo se vuelve a confirmar.
      const ev=this.estado.eventoId;if(aplicarAccion(this.estado,{...m,tipo:m.que_es},this.ahora())||this.estado.eventoId!==ev){this.porEnviar='marcador';this.cambio(this.estado);}return;
    }
  }
  publicar(tipo='marcador',completo=false){
    if(!this.anfitrion)return;
    const s=this.estado;this.porEnviar=null;s.revision++;this.revision=s.revision;
    const copia=JSON.parse(JSON.stringify(s));
    if(completo||!this.historial||['empezar','fin','equipo'].includes(tipo))this.enviar(tipo,{de:this.id,estado:copia});
    else{
      const delta={jugadores:copia.jugadores.filter(p=>JSON.stringify(p)!==JSON.stringify(this.historial.jugadores.find(q=>q.id===p.id)))};
      for(const k of CAMPOS)if(JSON.stringify(copia[k])!==JSON.stringify(this.historial[k]))delta[k]=copia[k];
      this.enviar(tipo,{de:this.id,partida:s.partida,revision:s.revision,delta});
    }
    this.historial=copia;this.ultimoEstado=this.reloj();this.cambio(s);
  }
  accion(tipo,datos){
    if(!this.estado)return;
    const m={...datos,que_es:tipo,de:this.id,partida:this.estado.partida};
    if(this.anfitrion){this.recibir('accion',m);return;}
    m.k=++this.serie;this.cola.push({m,desde:this.reloj(),ult:this.reloj()});this.enviar('accion',m);
  }
  // Nada se pierde en silencio: cada acción se repite hasta que el anfitrión confirma que la recibió.
  repetir(ahora){
    const v=this.estado?.jugadores.find(p=>p.id===this.id)?.vistos||[];
    this.cola=this.cola.filter(x=>!v.includes(x.m.k)&&x.m.partida===this.estado?.partida&&ahora-x.desde<4000);
    for(const x of this.cola)if(ahora-x.ult>400){x.ult=ahora;if(this.anfitrion)this.recibir('accion',x.m);else this.enviar('accion',x.m);}
  }
  // Cómo va vestido un jugador: el color que eligió o lo que vio la cámara al registrarlo.
  vestir(id,uniforme,ropa=null,sin=false,ropa2=null){const m={de:this.id,id,uniforme,ropa,sin,ropa2};if(this.anfitrion){this.recibir('ropa',m);return;}
    this.ropas.set(id,{m,desde:this.reloj(),ult:this.reloj()});this.enviar('ropa',m);this.ponerRopas();if(this.estado)this.cambio(this.estado);}
  // El invitado ve su cambio al instante; se reenvía hasta que el anfitrión lo confirme.
  ponerRopas(){
    for(const [id,x]of this.ropas){const p=this.estado?.jugadores.find(p=>p.id===id),m=x.m;if(!p||this.estado.fase!=='lobby'||this.reloj()-x.desde>5000){this.ropas.delete(id);continue;}
      const r=ropaValida(m.ropa)?m.ropa:null,r2=ropaValida(m.ropa2)?m.ropa2:null,u=Object.hasOwn(UNIFORMES,m.uniforme)?m.uniforme:p.uniforme;
      if(p.uniforme===u&&!!p.sin===!!m.sin&&JSON.stringify([p.ropa||null,p.ropa2||null])===JSON.stringify([r,r2])){if(x.puesta!==p)this.ropas.delete(id);continue;}
      p.uniforme=u;p.sin=!!m.sin;p.ropa=r;p.ropa2=r2;x.puesta=p;}
  }
  configurar(modo,minutos){if(!this.anfitrion||this.estado.fase!=='lobby'||!Object.hasOwn(MODOS,modo)||!DURACIONES.includes(minutos))return;Object.assign(this.estado,{modo,minutos});this.publicar('equipo',true);}
  equipo(id,equipo){if(!this.anfitrion||this.estado.fase!=='lobby'||!['alfa','bravo'].includes(equipo))return;const p=this.estado.jugadores.find(p=>p.id===id);if(p){p.equipo=equipo;this.publicar('equipo',true);}}
  equilibrar(){if(!this.anfitrion||this.estado.fase!=='lobby')return;this.estado.jugadores.forEach((p,i)=>p.equipo=i%2?'bravo':'alfa');this.publicar('equipo',true);}
  empezar(){
    if(!this.anfitrion)return false;
    if(!comenzarRonda(this.estado,this.ahora(),crypto.randomUUID()))return false;
    this.publicar('empezar',true);return true;
  }
  revancha(){if(!this.anfitrion||this.estado.fase!=='final')return;this.estado.fase='lobby';this.conciliar();this.publicar('equipo',true);}
  tick(){
    if(this.cerrada)return;const ahora=this.reloj();
    if(this.caida&&ahora-this.caida>GRACIA){this.fallar('conexion');return;}
    if(ahora-this.ultimoPulso>1500){this.ultimoPulso=ahora;this.latidos.set(this.id,ahora);this.enviar('pulso',{de:this.id,hora:ahora});}
    this.elegirAnfitrion();this.recuperarMando(ahora);for(const x of this.ropas.values())if(ahora-x.ult>500){x.ult=ahora;if(this.anfitrion)this.recibir('ropa',x.m);else this.enviar('ropa',x.m);}if(this.cola.length)this.repetir(ahora);
    if(this.anfitrion){
      const fin=avanzarEstado(this.estado,this.ahora());
      if(fin)this.publicar('fin',true);
      else if(this.porEnviar)this.publicar(this.porEnviar); // Agrupa los golpes: máximo 10 envíos por segundo.
      if(!fin&&ahora-this.ultimoEnvio>=1000){this.ultimoEnvio=ahora;this.conciliar();this.publicar('marcador',true);}
    }else if(this.estado&&ahora-this.ultimoEstado>GRACIA+3000)this.fallar('conexion');
  }
  fallar(causa){if(this.cerrada||this.notificado)return;this.notificado=true;this.conectada=false;this.error(causa);}
  async salir(){
    if(this.cerrada)return;
    this.enviar('salir',{de:this.id});this.cerrada=true;clearInterval(this.temporizador);this.conectada=false;
    if(this.canal){await this.canal.untrack();await this.cliente.removeChannel(this.canal);}
  }
}

// Misma interfaz sin internet: para jugar solo.
export class SalaLocal {
  constructor({cambio}){this.id='yo';this.cambio=cambio;this.conectada=true;this.local=true;}
  get anfitrion(){return true;}
  ahora(){return performance.timeOrigin+performance.now()-(this.pausado||0);}
  empezar(nombre,modo){const s=this.estado=crearEstado(this.id,modo,5);s.solo=true;s.jugadores=[nuevoJugador(this.id,nombre)];comenzarRonda(s,this.ahora(),crypto.randomUUID());this.temporizador=setInterval(()=>this.tick(),100);this.cambio(s);}
  tick(){if(this.desde)return;const f=this.estado.fase;avanzarEstado(this.estado,this.ahora());if(f!=='final'||this.estado.fase!==f)this.cambio(this.estado);}
  pausar(si){if(si&&!this.desde)this.desde=performance.now();else if(!si&&this.desde){this.pausado=(this.pausado||0)+performance.now()-this.desde;this.desde=0;}}
  accion(tipo,d){if(this.desde)return;if(aplicarAccion(this.estado,{...d,tipo,de:this.id,partida:this.estado.partida},this.ahora()))this.cambio(this.estado);}
  async salir(){clearInterval(this.temporizador);}
}
