// MUNDO NUEVO · motor. Todo es una lista de avisos (eventos); el estado se calcula igual en cada pantalla.
// window.MN_REMOTO={url,clave} -> varios celulares a la vez. Sin eso: modo local (pestañas del mismo navegador).
(function(){
const M=window.MN, KEY='mn.eventos.v1', TZ='America/Bogota';
const byId=(l,id)=>l.find(x=>x.id===id);
const ahora=()=>window.MN_AHORA?new Date(window.MN_AHORA):new Date();
const fechaDe=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(new Date(t));
const fecha=(d=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(new Date(ahora().getTime()+d*864e5));
const horaDec=()=>{const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(ahora()).split(':').map(Number);return h+m/60;};
const nuevoId=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const canal='BroadcastChannel' in window?new BroadcastChannel('mundonuevo'):null;
let eventos=[], oyentes=[], cursor=0, conectado=true, reloj=null, ultimoError=null, provisional=false;
const CACHE='mn.ultimo.v1';
const remoto=()=>window.MN_REMOTO;
async function rpc(n,d){
  const R=remoto(), ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),12000);
  try{
    const r=await fetch(R.url+'/rest/v1/rpc/'+n,{method:'POST',cache:'no-store',signal:ctl.signal,headers:{'Content-Type':'application/json',apikey:R.clave,Authorization:'Bearer '+R.clave},body:JSON.stringify(d)});
    const j=await r.json().catch(()=>null);
    if(!r.ok||j&&j.error) throw new Error(j&&(j.message||j.error)||'HTTP '+r.status);
    return j;
  }finally{clearTimeout(t);}
}
const leerLocal=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[];}catch(e){return [];}};
const mismos=(a,b)=>a.length===b.length&&(!a.length||a[a.length-1].id===b[b.length-1].id&&a[0].id===b[0].id);
function avisar(){const e=estado();oyentes.forEach(f=>{try{f(e);}catch(x){console.error(x);}});}
async function refrescar(){
  if(!remoto()){const l=leerLocal();const cambio=!mismos(l,eventos);eventos=l;if(cambio)avisar();return;}
  try{
    const r=await rpc('mn_leer',{p_desde:cursor});
    const volvio=!conectado; conectado=true; ultimoError=null;
    const era=provisional;provisional=false;if(r.reinicio||era){eventos=[];}
    const vistos=new Set(eventos.map(e=>e.id)), nuevos=r.eventos.filter(e=>!vistos.has(e.id));
    eventos=eventos.concat(nuevos); cursor=r.cursor;
    if(nuevos.length||volvio||r.reinicio||era){try{localStorage.setItem(CACHE,JSON.stringify(eventos));}catch(x){}avisar();}
  }catch(e){ultimoError=e.message;if(conectado){conectado=false;avisar();}}
}
async function enviar(tipo,cuarto,datos){
  const e={id:nuevoId(),tipo,cuarto:cuarto||null,datos:datos||{},creado:ahora().toISOString()};
  if(remoto()){
    try{await rpc('mn_enviar',{p_id:e.id,p_tipo:e.tipo,p_cuarto:e.cuarto,p_datos:e.datos});}
    catch(x){const err=new Error('conexion');err.detalle=x.message;throw err;}
    await refrescar();
    if(!eventos.some(v=>v.id===e.id)){eventos.push(e);avisar();}
  }else{
    const l=leerLocal();l.push(e);
    try{localStorage.setItem(KEY,JSON.stringify(l));}catch(x){throw new Error('conexion');}
    eventos=l;avisar();canal&&canal.postMessage(1);
  }
  return e.id;
}
// ---------- cálculo ----------
const precioComida=(id,veg,carne)=>{const c=byId(M.COMIDAS,id);return veg*c.veg+carne*(c.carne||0);};
const precioActividad=(id,p)=>{const a=byId(M.ACTIVIDADES,id).precio;return typeof a==='number'?a*p:(p>1?a.grupo:a.solo)*p;};
function estado(evs=eventos){
  const E={comidas:{},pedidos:{},actividades:{},transportes:{},ayudas:{},mensajes:[],aseo:{},reservas:{},empleados:{},novedades:{},pagos:{},aves:[],menu:{...M.MENU},conectado,error:ultimoError};
  for(const e of evs)try{const d=e.datos||{};if(e.cuarto&&!byId(M.CUARTOS,e.cuarto))continue;switch(e.tipo){
    case 'comida.si':{const k=[e.cuarto,d.fecha,d.comida].join('|');const v=E.comidas[k];if(v&&v.estado==='servida')break;
      E.comidas[k]={clave:k,id:e.id,cuarto:e.cuarto,fecha:d.fecha,comida:d.comida,veg:+d.veg||0,carne:+d.carne||0,alergias:Array.isArray(d.alergias)?d.alergias:[],nota:d.nota||'',estado:'avisada',vista:false,creado:e.creado,cambio:!!v&&v.estado==='avisada',total:precioComida(d.comida,+d.veg||0,+d.carne||0)};break;}
    case 'comida.no':{const v=E.comidas[d.clave];if(v&&v.estado!=='servida')v.estado='cancelada';break;}
    case 'comida.servida':{const v=E.comidas[d.clave];if(v&&v.estado==='avisada')v.estado='servida';break;}
    case 'comida.reabrir':{const v=E.comidas[d.clave];if(v&&v.estado==='servida')v.estado='avisada';break;}
    case 'pedido.nuevo':{const items=(d.items||[]).map(i=>({id:i.id,cant:Math.min(50,Math.max(1,Math.floor(+i.cant)||1)),precio:byId(M.BAR,i.id).precio}));
      E.pedidos[e.id]={id:e.id,cuarto:e.cuarto,items,lugar:d.lugar,nota:d.nota||'',estado:'nuevo',creado:e.creado,total:items.reduce((s,i)=>s+i.precio*i.cant,0)};break;}
    case 'ave.oida':if(typeof d.ave==='string')E.aves.push({id:e.id,cuarto:e.cuarto,ave:d.ave,dia:fechaDe(e.creado)});break;
    case 'actividad.nueva':E.actividades[e.id]={id:e.id,cuarto:e.cuarto,actividad:d.actividad,fecha:d.fecha,hora:d.hora,personas:+d.personas,estado:'nuevo',creado:e.creado,total:precioActividad(d.actividad,+d.personas)};break;
    case 'transporte.nuevo':E.transportes[e.id]={id:e.id,cuarto:e.cuarto,destino:d.destino,fecha:d.fecha,hora:d.hora,personas:+d.personas,vehiculo:d.vehiculo==='moto'?'moto':'carro',nota:d.nota||'',estado:'nuevo',creado:e.creado,total:d.vehiculo==='moto'?0:byId(M.TRANSPORTES,d.destino).precio};break;
    case 'ayuda.nueva':E.ayudas[e.id]={id:e.id,cuarto:e.cuarto,ayuda:d.ayuda,estado:'nuevo',creado:e.creado,total:0};break;
    // Recepción: el huésped escribe y la casa contesta. 'leido' cierra los mensajes pendientes de ese cuarto.
    case 'mensaje':{const de=d.de==='casa'?'casa':'huesped',m={id:e.id,cuarto:e.cuarto,de,texto:String(d.texto||'').slice(0,600),estado:de==='casa'?'listo':'nuevo',creado:e.creado,total:0};if(!m.texto)break;
      if(de==='casa')E.mensajes.forEach(x=>{if(x.cuarto===e.cuarto)x.estado='listo';});E.mensajes.push(m);break;}
    case 'responder':{const v=[E.actividades,E.transportes,E.ayudas,E.reservas].map(g=>g[d.ref]).find(Boolean);if(!v)break;v.respuesta=String(d.texto||'').slice(0,400);v.respuestaEn=e.creado;if(+d.precio>0)v.total=Math.round(+d.precio);if(v.estado==='nuevo'){v.estado='listo';v.listoEn=e.creado;}break;}
    case 'aseo':if(['sucia','limpiando','limpia','dano'].includes(d.estado))E.aseo[e.cuarto]={estado:d.estado,quien:d.quien||'',nota:d.nota||'',en:e.creado};break;
    case 'reserva.nueva':{const c=byId(M.CUARTOS,e.cuarto),n=noches(d.entrada,d.salida),p=Math.max(1,+d.personas||1);if(!(n>0))break;
      E.reservas[e.id]={id:e.id,codigo:String(d.codigo||e.id).slice(0,6).toUpperCase(),cuarto:e.cuarto,entrada:d.entrada,salida:d.salida,noches:n,personas:p,nombre:String(d.nombre||'').slice(0,40),nota:String(d.nota||'').slice(0,300),origen:d.origen==='otro'?'otro':'directa',estado:'nueva',creado:e.creado,total:c.publicada?c.tarifa*n*(c.porCama?p:1):0};break;}
    case 'reserva.estado':{const v=E.reservas[d.ref];if(!v)break;const pasos={nueva:['confirmada','rechazada'],confirmada:['encasa','rechazada','nueva'],encasa:['salio','confirmada'],rechazada:['nueva'],salio:['encasa']};if(!(pasos[v.estado]||[]).includes(d.estado))break;
      v.estado=d.estado;v.estadoEn=e.creado;if(d.estado==='salio')E.aseo[v.cuarto]={estado:'sucia',quien:'',nota:'',en:e.creado};break;}
    case 'empleado':{const k=d.id||e.id;if(!d.nombre)break;E.empleados[k]={id:k,nombre:String(d.nombre).slice(0,50),cargo:d.cargo,salario:Math.max(0,Math.round(+d.salario)||0),auxilio:!!d.auxilio,activo:d.activo!==false,creado:E.empleados[k]?.creado||e.creado};break;}
    case 'novedad':{const c=byId(M.NOVEDADES,d.clase);if(c&&E.empleados[d.emp]&&+d.valor>0&&!E.pagos[d.emp+'|'+d.periodo])E.novedades[e.id]={id:e.id,emp:d.emp,periodo:d.periodo,clase:d.clase,valor:+d.valor,nota:d.nota||'',creado:e.creado};break;}
    case 'novedad.quitar':{const n=E.novedades[d.ref];if(n&&!E.pagos[n.emp+'|'+n.periodo])delete E.novedades[d.ref];break;}
    case 'nomina.pago':{const k=d.emp+'|'+d.periodo;if(E.empleados[d.emp]&&!E.pagos[k])E.pagos[k]={id:e.id,clave:k,emp:d.emp,periodo:d.periodo,neto:+d.neto||0,medio:d.medio,detalle:d.detalle||null,creado:e.creado};break;}
    case 'nomina.anular':delete E.pagos[d.clave];break;
    // listo = entregado o confirmado. cancelar solo aplica mientras está 'nuevo'. reabrir deshace un 'listo' por error.
    case 'listo':case 'cancelar':case 'reabrir':{
      // En una comida, 'listo' significa que la cocina ya la vio (sale de "Por atender" y sigue en el servicio).
      const co=Object.values(E.comidas).find(x=>x.id===d.ref);if(co){if(e.tipo!=='cancelar')co.vista=e.tipo==='listo';break;}
      const v=[E.pedidos,E.actividades,E.transportes,E.ayudas].map(g=>g[d.ref]).find(Boolean)||E.mensajes.find(m=>m.id===d.ref);if(!v)break;
      if(e.tipo==='listo'&&v.estado==='nuevo'){v.estado='listo';v.listoEn=e.creado;}
      if(e.tipo==='cancelar'&&v.estado==='nuevo')v.estado='cancelado';
      if(e.tipo==='reabrir'&&v.estado==='listo')v.estado='nuevo';break;}
    case 'menu':if(d.comida&&d.texto)E.menu[d.comida]={es:d.texto.es,en:d.texto.en||d.texto.es,fr:d.texto.fr||d.texto.es};break;
  }}catch(x){/* aviso dañado: se ignora para no tumbar las pantallas */}
  for(const g of ['comidas','pedidos','actividades','transportes','ayudas','reservas','empleados','novedades','pagos'])E[g]=Object.values(E[g]).sort((a,b)=>a.creado<b.creado?-1:1);
  return E;
}
// Próxima vez que se puede avisar cada comida (respeta la hora límite)
function proxima(id){
  const c=byId(M.COMIDAS,id),h=horaDec();
  let d=c.diaAntes?(h<c.corte?1:2):(h<c.corte?0:1);
  return {fecha:fecha(d),dias:d,corte:c.corte,diaAntes:!!c.diaAntes};
}
// Cuenta del huésped: solo suma lo servido, entregado o confirmado. El transporte se paga al conductor.
const NOCHES=2; // EJEMPLO
function cuenta(idCuarto,op={}){
  const E=estado(),c=byId(M.CUARTOS,idCuarto),mio=x=>x.cuarto===idCuarto,L=[];
  L.push({clase:'noches',cant:NOCHES,total:c.tarifa*NOCHES});
  E.comidas.filter(x=>mio(x)&&x.estado==='servida').forEach(x=>L.push({clase:'comida',ref:x,total:x.total}));
  E.pedidos.filter(x=>mio(x)&&x.estado==='listo').forEach(x=>L.push({clase:'pedido',ref:x,total:x.total}));
  E.actividades.filter(x=>mio(x)&&x.estado==='listo'&&x.total).forEach(x=>L.push({clase:'actividad',ref:x,total:x.total}));
  const sub=L.reduce((s,x)=>s+x.total,0),iva=op.residente?Math.round(c.tarifa*NOCHES*M.IVA):0,recargo=op.tarjeta?Math.round((sub+iva)*M.RECARGO_TARJETA):0;
  const porConfirmar=E.comidas.filter(x=>mio(x)&&x.estado==='avisada').concat(E.pedidos.filter(x=>mio(x)&&x.estado==='nuevo'),E.actividades.filter(x=>mio(x)&&x.estado==='nuevo')).reduce((s,x)=>s+x.total,0);
  return {lineas:L,subtotal:sub,iva,recargo,total:sub+iva+recargo,porConfirmar};
}
const noches=(a,b)=>/^\d{4}-\d\d-\d\d$/.test(a)&&/^\d{4}-\d\d-\d\d$/.test(b)?Math.round((new Date(b+'T12:00:00Z')-new Date(a+'T12:00:00Z'))/864e5):0;
// A quién le toca cada cosa: cocina (comidas y bar), aseo (limpieza, toallas, ropa) y recepción (todo lo demás)
const areaDe=x=>x.items||x.comida?'cocina':x.ayuda&&x.ayuda!=='hablar'?'aseo':'recepcion';
const deArea=(a,E=estado())=>porAtender(E).filter(x=>areaDe(x)===a);
// Ocupada = hay una reserva confirmada o en casa que se cruza con esas noches (los dormitorios se venden por cama)
const seCruza=(r,a,b)=>r.entrada<b&&r.salida>a;
const vivas=E=>E.reservas.filter(r=>r.estado==='confirmada'||r.estado==='encasa');
function libre(id,a,b,E=estado(),menos){const c=byId(M.CUARTOS,id),l=vivas(E).filter(r=>r.cuarto===id&&r.id!==menos&&seCruza(r,a,b));return c.porCama?l.reduce((s,r)=>s+r.personas,0)<c.cupo:!l.length;}
const camas=(id,a,b,E=estado())=>byId(M.CUARTOS,id).cupo-vivas(E).filter(r=>r.cuarto===id&&seCruza(r,a,b)).reduce((s,r)=>s+r.personas,0);
// Quincenas: '2026-12-2' es la segunda de diciembre
const periodoDe=f=>f.slice(0,7)+(+f.slice(8)<=15?'-1':'-2');
const mover=(p,n)=>{let [a,m,q]=p.split('-').map(Number),i=a*24+(m-1)*2+(q-1)+n;return `${Math.floor(i/24)}-${String(Math.floor(i%24/2)+1).padStart(2,'0')}-${i%2+1}`;};
const rango=p=>{const [a,m,q]=p.split('-').map(Number),fin=new Date(Date.UTC(a,m,0)).getUTCDate(),z=String(m).padStart(2,'0');return q===1?[`${a}-${z}-01`,`${a}-${z}-15`]:[`${a}-${z}-16`,`${a}-${z}-${fin}`];};
// Liquidación de una quincena (mes de 30 días). La revisa su contador antes de usarla con datos reales.
function liquidar(emp,p,E=estado()){
  const N=M.NOMINA,A=N[p.slice(0,4)]||N[2027],nov=E.novedades.filter(n=>n.emp===emp.id&&n.periodo===p),por=id=>nov.filter(n=>n.clase===id).reduce((s,n)=>s+n.valor,0);
  const dias=Math.max(0,15-por('ausencia')),basico=Math.round(emp.salario*dias/30),aux=emp.auxilio&&emp.salario<=2*A.minimo?Math.round(A.auxilio*dias/30):0,hora=emp.salario/N.horasMes;
  const lineas=[];let base=basico,otros=0,menos=0;
  for(const n of nov){const c=byId(M.NOVEDADES,n.clase);if(c.unidad==='dias')continue;const v=Math.round(c.unidad==='horas'?n.valor*hora*c.factor:n.valor)*c.suma;lineas.push({ref:n.id,clase:n.clase,cant:c.unidad==='horas'?n.valor:null,valor:v,nota:n.nota});if(v<0)menos-=v;else if(c.base)base+=v;else otros+=v;}
  const salud=Math.round(base*N.salud),pension=Math.round(base*N.pension);
  return {dias,basico,aux,lineas,salud,pension,base,neto:base+aux+otros-salud-pension-menos};
}
// Todo lo que el equipo aún no ha atendido, comidas incluidas
const porAtender=(E=estado())=>[...E.reservas.filter(x=>x.estado==='nueva').map(x=>({...x,reserva:true})),...E.mensajes,...E.pedidos,...E.actividades,...E.transportes,...E.ayudas].filter(x=>x.estado==='nuevo'||x.reserva).concat(E.comidas.filter(x=>x.estado==='avisada'&&!x.vista&&x.fecha>=fecha())).sort((a,b)=>a.creado<b.creado?-1:1);
// Cocina: totales de un servicio
function cocina(f,id){
  const l=estado().comidas.filter(x=>x.fecha===f&&x.comida===id&&x.estado!=='cancelada'),al={};
  l.forEach(x=>x.alergias.forEach(a=>al[a]=(al[a]||0)+1));
  return {lista:l,veg:l.reduce((s,x)=>s+x.veg,0),carne:l.reduce((s,x)=>s+x.carne,0),personas:l.reduce((s,x)=>s+x.veg+x.carne,0),alergias:al,servidas:l.filter(x=>x.estado==='servida').length};
}
// Resumen del día para Phil y Valérie
function resumen(f=fecha()){
  const E=estado(),dia=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(new Date(t)),u={};
  const ped=E.pedidos.filter(x=>x.estado==='listo'&&dia(x.creado)===f),com=E.comidas.filter(x=>x.fecha===f&&x.estado==='servida'),act=E.actividades.filter(x=>x.fecha===f&&x.estado==='listo');
  ped.forEach(p=>p.items.forEach(i=>u[i.id]=(u[i.id]||0)+i.cant));
  const s=l=>l.reduce((a,x)=>a+x.total,0),pend=porAtender(E).length;
  const min=ped.filter(x=>x.listoEn).map(x=>(new Date(x.listoEn)-new Date(x.creado))/6e4);
  return {comidas:s(com),bar:s(ped),actividades:s(act),total:s(com)+s(ped)+s(act),cubiertos:com.reduce((a,x)=>a+x.veg+x.carne,0),pedidos:ped.length,pendientes:pend,minutos:min.length?Math.round(min.reduce((a,b)=>a+b,0)/min.length):null,favorito:Object.entries(u).sort((a,b)=>b[1]-a[1])[0]||null};
}
// Día de EJEMPLO para que las pantallas no salgan vacías
function ejemplo(){
  const L=[],n=ahora().getTime();let k=0;
  const ev=(tipo,cuarto,datos,min)=>{const e={id:'ej-'+(++k)+'-'+n.toString(36),tipo,cuarto,datos,creado:new Date(n-min*6e4).toISOString()};L.push(e);return e.id;};
  const s=(c,f,co,veg,carne,al=[],nota='')=>ev('comida.si',c,{fecha:f,comida:co,veg,carne,alergias:al,nota},300-k);
  for(const f of [fecha(),fecha(1)]){s('jaguar',f,'cena',1,1);s('flor',f,'cena',3,1,['nueces']);s('mantis',f,'cena',2,0,['vegano']);s('coral',f,'cena',1,1,['gluten']);s('pluma',f,'cena',2,0);s('tucan',f,'almuerzo',2,1);s('jaguar',f,'almuerzo',2,0);s('flor',f,'desayuno',4,0);s('mantis',f,'desayuno',2,0,['vegano']);}
  L.filter(e=>e.tipo==='comida.si').forEach(e=>ev('listo',null,{ref:e.id},210));
  for(const c of ['flor','mantis'])ev('comida.servida',c,{clave:[c,fecha(),'desayuno'].join('|')},200);
  let p=ev('pedido.nuevo','mariposa',{items:[{id:'especial',cant:2},{id:'queso',cant:1}],lugar:'piscina'},58);ev('listo',null,{ref:p},51);
  p=ev('pedido.nuevo','coral',{items:[{id:'coco',cant:2}],lugar:'piscina'},40);ev('listo',null,{ref:p},35);
  ev('pedido.nuevo','jaguar',{items:[{id:'especial',cant:2},{id:'pistachos',cant:1}],lugar:'punta'},4);
  p=ev('actividad.nueva','pluma',{actividad:'aves',fecha:fecha(1),hora:'6:00',personas:2},120);ev('listo',null,{ref:p},110);
  ev('actividad.nueva','flor',{actividad:'masaje',fecha:fecha(1),hora:'10:00',personas:1},9);
  // Recepción, aseo, reservas y equipo: nombres inventados
  ev('mensaje','flor',{de:'huesped',texto:'¿A qué hora sale el sol en La Punta?'},95);ev('mensaje','flor',{de:'casa',texto:'Hacia las 6:10. Les dejamos café listo desde las 5:45.'},92);
  const rs=(c,a,b,personas,nombre,est,min,origen='directa')=>{const id=ev('reserva.nueva',c,{entrada:fecha(a),salida:fecha(b),personas,nombre,origen},min);est.forEach((x,i)=>ev('reserva.estado',null,{ref:id,estado:x},min-2-i));};
  rs('coral',-1,3,2,'Mario',['confirmada','encasa'],2900);rs('oropendula',-1,3,2,'Mario',['confirmada','encasa'],2890);rs('jaguar',-2,2,2,'Hélène',['confirmada','encasa'],4300,'otro');rs('flor',-1,4,4,'Familia Ruiz',['confirmada','encasa'],3100);rs('mantis',-1,1,2,'Tom',['confirmada','encasa'],2700,'otro');rs('pluma',-3,2,2,'Ingrid',['confirmada','encasa'],5200);
  rs('mariposa',0,3,3,'Camila',['confirmada'],1900);rs('armadillo',1,4,4,'Lucas',['confirmada'],1700,'otro');rs('guacamaya',2,5,2,'Sofía',['confirmada'],1500);rs('mundo-alto',4,8,8,'Anna',['confirmada'],1300);rs('angelita',-3,0,2,'Pierre',['confirmada','encasa','salio'],5900);
  ev('reserva.nueva','guacamaya',{entrada:fecha(6),salida:fecha(9),personas:2,nombre:'Julia',origen:'directa'},14);
  [['colibri','limpia','Rosa'],['guacamaya','limpia','Rosa'],['caracoli','limpiando','Rosa'],['moringa','sucia',''],['mariposa','sucia',''],['zehura','limpia','Nelly'],['armadillo','limpia','Nelly'],['tucan','sucia','']].forEach(([c,x,q],i)=>ev('aseo',c,{estado:x,quien:q},170-i*6));
  ev('aseo','chicharra',{estado:'dano',quien:'Nelly',nota:'Gotea la llave del lavamanos'},100);ev('ayuda.nueva','pluma',{ayuda:'toallas'},7);
  const per=periodoDe(fecha()),ant=mover(per,-1),eq=[['e1','Rosa','aseo',1750905,true],['e2','Nelly','aseo',1750905,true],['e3','Jairo','cocina',2300000,true],['e4','Milena','recepcion',2100000,true],['e5','Wilmer','jardin',1750905,false],['e6','Daniela','bar',1900000,true]];
  eq.forEach(([id,nombre,cargo,salario,auxilio])=>ev('empleado',null,{id,nombre,cargo,salario,auxilio,activo:true},9000));
  eq.forEach(x=>{const m={id:x[0],salario:x[3],auxilio:x[4]};ev('nomina.pago',null,{emp:x[0],periodo:ant,medio:'transferencia',neto:liquidar(m,ant,{novedades:[]}).neto},8000);});
  ev('novedad',null,{emp:'e3',periodo:per,clase:'extra',valor:6},2000);ev('novedad',null,{emp:'e1',periodo:per,clase:'anticipo',valor:100000},1800);ev('novedad',null,{emp:'e6',periodo:per,clase:'propina',valor:85000},900);
  return L.sort((a,b)=>a.creado<b.creado?-1:1);
}
async function reiniciar(){
  const L=ejemplo();
  if(remoto()){await rpc('mn_reiniciar',{p_eventos:L});eventos=[];cursor=0;await refrescar();}
  else{localStorage.setItem(KEY,JSON.stringify(L));eventos=L;avisar();canal&&canal.postMessage(1);}
}
async function iniciar(f){
  if(f)oyentes.push(f);
  if(!remoto()&&localStorage.getItem(KEY)===null)localStorage.setItem(KEY,JSON.stringify(ejemplo()));
  // Señal débil: se muestra ya lo último conocido y se actualiza al conectar.
  if(remoto()){try{eventos=JSON.parse(localStorage.getItem(CACHE))||[];}catch(x){eventos=[];}provisional=true;cursor=0;avisar();}
  await refrescar();
  // En línea, el día de ejemplo se renueva solo cuando ya es viejo o está vacío.
  if(remoto()&&conectado&&!eventos.some(e=>e.tipo==='comida.si'&&e.datos&&e.datos.fecha===fecha()))try{await reiniciar();}catch(x){await refrescar();}
  avisar();
  if(!reloj){canal&&(canal.onmessage=refrescar);addEventListener('storage',e=>e.key===KEY&&refrescar());addEventListener('online',refrescar);document.addEventListener('visibilitychange',()=>document.hidden||refrescar());
    const ciclo=async()=>{if(!document.hidden)await refrescar();reloj=setTimeout(ciclo,remoto()?2500:4000);};reloj=setTimeout(ciclo,2500);}
}
const cuartoPorEnlace=()=>{const k=new URLSearchParams(location.search).get('k')||'';const [id,c]=k.split('-').length>2?[k.slice(0,k.lastIndexOf('-')),k.slice(k.lastIndexOf('-')+1)]:k.split('-');return M.CUARTOS.find(x=>x.id===id&&x.k===c)||null;};
window.API={porAtender,areaDe,deArea,libre,camas,noches,periodoDe,mover,rango,liquidar,iniciar,enviar,estado,cuenta,cocina,resumen,proxima,reiniciar,refrescar,fecha,horaDec,cuartoPorEnlace,precioComida,precioActividad,enlace:c=>`${c.id}-${c.k}`,NOCHES};
})();
