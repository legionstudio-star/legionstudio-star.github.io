/* Adaptador único de datos. El modo local sirve exclusivamente para demostraciones. */
window.BO = window.BO || {};
(() => {
  'use strict';
  const clave = 'buenaonda.recepcion.v1';
  const activos = ['pendiente','confirmada','en_casa'];
  const todas = [...activos,'salio','cancelada','no_llego'];
  const catalogo = [0,1,3,5,9,12,13,19,21,25,28,30,31,32,35,36,37,39,42,44,48,53,54,57].map(i => 'foto-'+i+'.webp');
  const hoy = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const sumar = (d,n) => new Date(Date.parse(d+'T12:00:00Z') + n*86400000).toISOString().slice(0,10);
  const dias = (a,b) => Math.round((Date.parse(b)-Date.parse(a))/86400000);
  const valida = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
  function exigir(ok,codigo){ if(!ok) throw new Error(codigo); }
  function rango(a,b){ exigir(valida(a)&&valida(b)&&a<b,'dates'); }
  function noches(a,b){ rango(a,b); return Array.from({length:dias(a,b)},(_,i)=>sumar(a,i)); }
  function cuarto(id,es,en,des,den,tipo,capacidad,precio,fotos){
    return {id,nombre_es:es,nombre_en:en,desc_es:des,desc_en:den,tipo,capacidad,precio,fotos:fotos.map(i=>catalogo.find(f=>f==='foto-'+i+'.webp')),orden:id,activa:true};
  }
  const campos = ['nombres','apellidos','tipo_documento','numero_documento','nacionalidad','fecha_nacimiento','pais_residencia','ciudad_procedencia','ciudad_destino','motivo_viaje','telefono','correo'];
  function inicial(){
    const habitaciones = [
      cuarto(1,'Dormitorio mixto de 8 camas','Mixed 8-bed dorm','Literas de madera en una cabaña de bambú.','Wooden bunks in a bamboo cabin.','cama',8,39600,[13,12,0]),
      cuarto(2,'Dormitorio de 6 camas','6-bed dorm','Una cama propia en un dormitorio compartido.','Your own bed in a shared dorm.','cama',6,45000,[42,39,37]),
      cuarto(3,'Doble con baño privado','Double with private bathroom','Una cama individual y dos dobles, con baño propio.','One single and two double beds, with a private bathroom.','privada',2,140000,[32,36,31,35])
    ];
    const config = {whatsapp:'', wifi_red:'Buena Onda Demo',wifi_clave:'palomino-demo',google:'https://www.google.com/maps/search/?api=1&query=Buena+Onda+Hostal+Palomino+La+Guajira',booking:'https://www.booking.com/hotel/co/hostal-amp-dormitorio-buena-onda.html#tab-reviews',
      checkin_desde:'15:00',checkin_hasta:'19:00',checkout_desde:'10:00',checkout_hasta:'11:00',
      normas_es:'Cuida el descanso de quienes comparten la casa. No se permiten fiestas ni despedidas.',normas_en:'Respect everyone’s rest. Parties and stag or hen events are not allowed.',
      guia_es:'Alan te espera en recepción. Pregúntale por el desayuno del día o por una salida a la quebrada.',guia_en:'Alan is at reception. Ask about today’s breakfast or a trip to the waterfall.',
      emergencia_es:'Ante una emergencia, avisa a recepción o llama al 123.',emergencia_en:'In an emergency, notify reception or call 123.',usd:0,eur:0};
    const huesped = {nombres:'Alex',apellidos:'Demo',tipo_documento:'Pasaporte',numero_documento:'DEMO0001',nacionalidad:'Colombia',fecha_nacimiento:'1995-06-15',pais_residencia:'Colombia',ciudad_procedencia:'Santa Marta',ciudad_destino:'Riohacha',motivo_viaje:'Turismo',telefono:'+570000001234',correo:'alex@example.invalid'};
    const reservas = [['BO-ONDA','Alex Demo',1,0,3,'confirmada'],['BO-MAR1','Sam Demo',2,-2,0,'en_casa'],['BO-SOL1','Luz Demo',3,1,3,'pendiente']].map(([codigo,nombre,id,a,b,estado])=>({
      id:codigo,codigo,nombre,habitacion_id:id,llegada:sumar(hoy(),a),salida:sumar(hoy(),b),estado,cupos:1,total:(b-a)*habitaciones[id-1].precio,
      telefono:'+570000001234',correo:'viajero@example.invalid',pais:'Colombia',idioma:'es',hora_llegada:'16:00',mascota:false,notas:'',origen:'directo',
      huespedes:estado==='en_casa'?[{...huesped,nombres:'Sam'}]:[],checkin_hecho:estado==='en_casa',checkout_hecho:false
    }));
    return {habitaciones,config,reservas,bloqueos:[],opiniones:[],tokens:{},pin:'2026',cambiar_pin:true};
  }
  function libres(db,h,fecha,excepto){
    let usados=0;
    for(const r of db.reservas) if(r.codigo!==excepto && r.habitacion_id===h.id && activos.includes(r.estado) && r.llegada<=fecha && fecha<r.salida) usados+=h.tipo==='privada'?1:r.cupos;
    for(const b of db.bloqueos) if(b.habitacion_id===h.id && b.desde<=fecha && fecha<b.hasta) usados+=b.cupos;
    return Math.max(0,(h.tipo==='privada'?1:h.capacidad)-usados);
  }
  function inventario(db,h,a,b,cupos,excepto){
    exigir(h && Number.isInteger(cupos) && cupos>0 && cupos<=h.capacidad,'capacity');
    exigir(noches(a,b).every(d=>libres(db,h,d,excepto)>=(h.tipo==='privada'?1:cupos)),'availability');
  }
  function guardarReserva(db,p,manual){
    const anterior=p.p_codigo?db.reservas.find(r=>r.codigo===p.p_codigo):null;
    exigir(!p.p_codigo||anterior,'missing');
    const h=db.habitaciones.find(x=>String(x.id)===String(p.p_habitacion));
    exigir(h && (h.activa!==false || anterior?.habitacion_id===h.id),'capacity');
    rango(p.p_llegada,p.p_salida);
    exigir(manual || p.p_llegada>=hoy(),'dates');
    const cupos=Number(p.p_cupos);
    inventario(db,h,p.p_llegada,p.p_salida,cupos,anterior?.codigo);
    exigir(p.p_nombre?.trim() && (p.origen==='otro' || /^[+][\d ()-]+$/.test(p.p_telefono) && p.p_telefono.replace(/\D/g,'').length>=7 && /.+@.+\..+/.test(p.p_correo) && p.p_pais?.trim()),'fields');
    let codigo=anterior?.codigo;
    if(!codigo){ do { codigo='BO-'+crypto.randomUUID().slice(0,6).toUpperCase(); } while(db.reservas.some(r=>r.codigo===codigo)); }
    const r=anterior||{id:codigo,codigo,estado:'pendiente',checkin_hecho:false,checkout_hecho:false,huespedes:[]};
    if(anterior && r.checkin_hecho) exigir(cupos===r.cupos,'registered');
    for(const k of ['llegada','salida','nombre','telefono','correo','pais','idioma','hora_llegada','mascota','notas']) r[k]=p['p_'+k];
    Object.assign(r,{cupos,habitacion_id:h.id,origen:p.origen||'directo',total:p.total!==undefined&&p.total!==''?Number(p.total):dias(r.llegada,r.salida)*h.precio*(h.tipo==='privada'?1:cupos)});
    if(!anterior&&p.estado)r.estado=p.estado;
    if(!anterior) db.reservas.push(r);
    return {id:r.id,codigo,total:r.total};
  }
  function ejecutar(db,n,p){
    if(n.startsWith('bo_admin_')||n==='bo_cambiar_pin'){
      exigir(db.tokens[p.p_token]>Date.now(),'auth');
      exigir(!db.cambiar_pin||n==='bo_cambiar_pin','pinchange');
    }
    const habitacion=id=>db.habitaciones.find(x=>String(x.id)===String(id));
    let r;
    if(['bo_mi_reserva','bo_checkin','bo_checkout'].includes(n)){
      r=db.reservas.find(x=>x.codigo===String(p.p_codigo).trim().toUpperCase());
      exigir(r && /^\d{4}$/.test(p.p_tel4) && r.telefono.replace(/\D/g,'').endsWith(p.p_tel4),'credentials');
    }
    switch(n){
      case 'bo_publico': {
        const {wifi_red,wifi_clave,guia_es,guia_en,emergencia_es,emergencia_en,...config}=db.config;
        return {config,habitaciones:db.habitaciones.filter(h=>h.activa!==false)};
      }
      case 'bo_disponibilidad':return db.habitaciones.filter(h=>h.activa!==false).flatMap(h=>noches(p.p_desde,p.p_hasta).map(fecha=>({habitacion_id:h.id,fecha,libres:libres(db,h,fecha)})));
      case 'bo_reservar':return guardarReserva(db,p,false);
      case 'bo_mi_reserva':return {...r,habitacion:habitacion(r.habitacion_id),guia:['confirmada','en_casa'].includes(r.estado)?db.config:null};
      case 'bo_checkin':
        exigir(['confirmada','en_casa'].includes(r.estado)&&!r.checkout_hecho&&!r.checkin_hecho,'state');
        exigir(p.p_huespedes?.length===r.cupos && p.p_huespedes.every(g=>campos.every(k=>String(g[k]??'').trim()) && valida(g.fecha_nacimiento) && g.fecha_nacimiento<=hoy()) && p.p_firma?.trim() && p.p_hora_llegada,'fields');
        Object.assign(r,{huespedes:p.p_huespedes,firma:p.p_firma,hora_llegada:p.p_hora_llegada,checkin_hecho:true});return {ok:true};
      case 'bo_checkout': {
        exigir(['en_casa','salio'].includes(r.estado) && hoy()>=r.salida && !r.checkout_hecho,'checkout');
        const estrellas=Number(p.p_estrellas);exigir(Number.isInteger(estrellas)&&estrellas>=1&&estrellas<=5,'fields');
        Object.assign(r,{checkout_hecho:true,estado:'salio'});
        db.opiniones.push({codigo:r.codigo,nombre:r.nombre,fecha:hoy(),estrellas,comentario:p.p_comentario||''});
        return {ok:true,resena:estrellas>=4?{google:db.config.google,booking:db.config.booking}:{}};
      }
      case 'bo_login': {
        exigir(String(p.p_usuario).trim().toLowerCase()==='alan' && p.p_pin===db.pin,'login');
        const token=crypto.randomUUID();db.tokens[token]=Date.now()+12*3600000;return {token,nombre:'Alan',cambiar_pin:db.cambiar_pin};
      }
      case 'bo_cambiar_pin':
        exigir(/^\d{4,12}$/.test(p.p_pin_nuevo)&&p.p_pin_nuevo!==db.pin,'pin');
        db.pin=p.p_pin_nuevo;db.cambiar_pin=false;db.tokens={[p.p_token]:db.tokens[p.p_token]};return {ok:true};
      case 'bo_admin_tablero':
        rango(p.p_desde,p.p_hasta);
        return {reservas:db.reservas.filter(x=>x.llegada<=p.p_hasta&&x.salida>=p.p_desde),habitaciones:db.habitaciones,bloqueos:db.bloqueos.filter(b=>b.desde<=p.p_hasta&&b.hasta>p.p_desde),config:db.config,opiniones:db.opiniones};
      case 'bo_admin_estado': {
        r=db.reservas.find(x=>x.id===p.p_reserva||x.codigo===p.p_reserva);exigir(r,'missing');
        const trans={pendiente:['confirmada','cancelada','no_llego'],confirmada:['en_casa','cancelada','no_llego'],en_casa:['salio']};
        exigir(todas.includes(p.p_estado)&&trans[r.estado]?.includes(p.p_estado),'state');r.estado=p.p_estado;return {ok:true};
      }
      case 'bo_admin_reserva':return guardarReserva(db,p.p_datos,true);
      case 'bo_admin_bloqueo': {
        if(p.p_borrar_id){db.bloqueos=db.bloqueos.filter(b=>b.id!==p.p_borrar_id);return {ok:true};}
        const h=habitacion(p.p_habitacion), cupos=Number(p.p_cupos);
        exigir(h && (h.tipo!=='privada'||cupos===1),'capacity');inventario(db,h,p.p_desde,p.p_hasta,cupos);
        db.bloqueos.push({id:crypto.randomUUID(),habitacion_id:h.id,desde:p.p_desde,hasta:p.p_hasta,cupos,nota:p.p_nota});return {ok:true};
      }
      case 'bo_admin_info': {r=db.reservas.find(x=>x.id===p.p_reserva||x.codigo===p.p_reserva);exigir(r,'missing');r.info=p.p_info||{};return {ok:true};}
      case 'bo_admin_guardar': {
        if(p.p_config&&!p.p_habitaciones){Object.assign(db.config,p.p_config);return {ok:true};}
        const nuevas=p.p_habitaciones;exigir(Array.isArray(nuevas)&&nuevas.length,'fields');
        for(const h of nuevas){
          exigir(h.nombre_es?.trim()&&h.nombre_en?.trim()&&['cama','privada'].includes(h.tipo)&&Number.isInteger(h.capacidad)&&h.capacidad>0&&Number.isFinite(h.precio)&&h.precio>0&&h.fotos.length,'fields');
          const prev=habitacion(h.id);
          if(prev && (prev.tipo!==h.tipo||prev.capacidad!==h.capacidad)){
            const abiertas=db.reservas.filter(r=>r.habitacion_id===h.id && activos.includes(r.estado)&&r.salida>hoy());
            exigir(!abiertas.length&&!db.bloqueos.some(b=>b.habitacion_id===h.id&&b.hasta>hoy()),'registered');
          }
        }
        db.config={...db.config,...p.p_config};db.habitaciones=nuevas;return {ok:true};
      }
      case 'bo_admin_pedidos': return {pedidos:[],ultima_reserva:null,ultimo_pedido:null};
      // Control (demo): inventario y gastos guardados en el navegador.
      case 'bo_admin_control': {
        if(!db.inv)db.inv=[['Papel higiénico','bano','rollos',8,24],['Cloro','aseo','litros',5,4],['Jabón de manos','bano','litros',1,2],['Detergente de ropa','lenceria','kg',4,3],['Toallas','lenceria','unidades',18,10],['Café','cocina','kg',0.5,1]].map((x,i)=>({id:'i'+i,nombre:x[0],categoria:x[1],unidad:x[2],cantidad:x[3],minimo:x[4],costo:null}));
        db.gas=db.gas||[];db.mov=db.mov||[];const m=(p.p_mes||hoy()).slice(0,7),g=db.gas.filter(x=>x.fecha.slice(0,7)===m),tot=g.reduce((s,x)=>s+x.monto,0),cat={};g.forEach(x=>cat[x.categoria]=(cat[x.categoria]||0)+x.monto);
        const ing=db.reservas.filter(r=>['confirmada','en_casa','salio'].includes(r.estado)&&r.llegada.slice(0,7)===m).reduce((s,r)=>s+(r.total||0),0);
        return {mes:m+'-01',items:db.inv,movimientos:db.mov.slice(0,60),gastos:g,por_categoria:cat,meses:[],resumen:{ingresos_reservas:ing,ingresos_pedidos:0,ingresos:ing,gastos:tot,ganancia:ing-tot,bajo_minimo:db.inv.filter(i=>i.minimo>0&&i.cantidad<=i.minimo).length,valor_inventario:db.inv.reduce((s,i)=>s+i.cantidad*(i.costo||0),0)}};
      }
      case 'bo_admin_item': {const d=p.p_datos;db.inv=db.inv||[];if(d.borrar){db.inv=db.inv.filter(i=>i.id!==d.id);return {ok:true};}exigir(d.nombre,'fields');
        const i=d.id?db.inv.find(x=>x.id===d.id):{id:'i'+Date.now(),cantidad:Number(d.cantidad||0)};Object.assign(i,{nombre:d.nombre,categoria:d.categoria,unidad:d.unidad||'unidades',minimo:Number(d.minimo||0),costo:d.costo?Number(d.costo):null,descripcion:d.descripcion||'',proveedor:d.proveedor||''});if(d.id&&d.cantidad!==undefined&&d.cantidad!=='')i.cantidad=Number(d.cantidad);if(!d.id)db.inv.push(i);return {ok:true,id:i.id};}
      case 'bo_admin_mov': {const i=(db.inv||[]).find(x=>x.id===p.p_item);exigir(i,'missing');const antes=i.cantidad;i.cantidad=p.p_tipo==='entrada'?antes+p.p_cantidad:p.p_tipo==='salida'?Math.max(0,antes-p.p_cantidad):p.p_cantidad;
        db.mov=[{id:'m'+Date.now(),item_id:i.id,nombre:i.nombre,unidad:i.unidad,tipo:p.p_tipo,cantidad:p.p_cantidad,antes,despues:i.cantidad,costo_total:p.p_costo,nota:p.p_nota,quien:'Demo',creado:new Date().toISOString()},...(db.mov||[])];
        if(p.p_tipo==='entrada'&&p.p_costo>0){db.gas=db.gas||[];db.gas.unshift({id:'g'+Date.now(),fecha:hoy(),categoria:i.categoria==='cocina'?'comida':i.categoria==='bano'?'aseo':i.categoria,concepto:'Compra: '+i.nombre,monto:p.p_costo,metodo:'efectivo',quien:'Demo'});}
        return {ok:true,cantidad:i.cantidad,bajo_minimo:i.minimo>0&&i.cantidad<=i.minimo};}
      case 'bo_admin_mov_borrar': {const m=(db.mov||[]).find(x=>x.id===p.p_id);exigir(m,'missing');const i=db.inv.find(x=>x.id===m.item_id);i.cantidad=m.tipo==='entrada'?Math.max(0,i.cantidad-m.cantidad):m.tipo==='salida'?i.cantidad+(m.antes-m.despues):m.antes;db.mov=db.mov.filter(x=>x!==m);return {ok:true,cantidad:i.cantidad};}
      case 'bo_admin_gasto': {const d=p.p_datos;db.gas=db.gas||[];if(d.borrar){db.gas=db.gas.filter(g=>g.id!==d.id);return {ok:true};}exigir(d.concepto&&Number(d.monto)>0,'fields');
        const g=d.id?db.gas.find(x=>x.id===d.id):{id:'g'+Date.now(),quien:'Demo'};Object.assign(g,{fecha:d.fecha||hoy(),categoria:d.categoria||'otro',concepto:d.concepto,monto:Number(d.monto),metodo:d.metodo||'efectivo',proveedor:d.proveedor||'',nota:d.nota||''});if(!d.id)db.gas.unshift(g);return {ok:true,id:g.id};}
      case 'bo_admin_consultas': {
        if(!db.consultas)db.consultas=[{id:'c1',creado:new Date(Date.now()-36e5).toISOString(),resumen:'Laura Gómez, WhatsApp 310 555 1234. Quiere cama en dormitorio para 2 personas del 27 al 30 de diciembre y pregunta por el tour de tubing.',ultimo:'¿El tubing incluye transporte?',llegada:BO.sumar(hoy(),13),salida:BO.sumar(hoy(),16),personas:2,estado:'nueva'},{id:'c2',creado:new Date(Date.now()-864e5).toISOString(),resumen:'Tom (correo tom@example.com) pregunta si hay descuento por una semana.',ultimo:'Do you have a weekly rate?',llegada:null,salida:null,personas:null,estado:'atendida'}];
        return db.consultas;
      }
      case 'bo_admin_cupo_booking': {const h=habitacion(p.p_habitacion);exigir(h&&p.p_cupo>=0&&p.p_cupo<=h.capacidad,'fields');h.cupo_booking=p.p_cupo;return {ok:true};}
      case 'bo_admin_consulta_estado': {const c=(db.consultas||[]).find(x=>x.id===p.p_id);exigir(c,'missing');c.estado=p.p_estado;return {ok:true};}
      default:throw new Error('rpc');
    }
  }
  const soloLectura=['bo_publico','bo_disponibilidad','bo_mi_reserva','bo_admin_tablero'];
  function local(n,p){
    const raw=localStorage.getItem(clave),db=raw?JSON.parse(raw):inicial();
    const resultado=ejecutar(db,n,p);
    if(!raw||!soloLectura.includes(n)) localStorage.setItem(clave,JSON.stringify(db));
    return resultado;
  }
  BO.api=async (nombre,params={})=>{
    const {supabaseUrl,anonKey}=window.BO_CONFIG;
    if(!supabaseUrl) return navigator.locks?navigator.locks.request(clave,()=>local(nombre,params)):local(nombre,params);
    const response=await fetch(supabaseUrl.replace(/\/+$/,'')+'/rest/v1/rpc/'+encodeURIComponent(nombre),{
      method:'POST',headers:{apikey:anonKey,Authorization:'Bearer '+anonKey,'Content-Type':'application/json'},body:JSON.stringify(params)
    });
    const data=await response.json().catch(()=>null);
    if(!response.ok) throw new Error(data?.message||'network');
    if(data&&typeof data==='object'&&!Array.isArray(data)&&data.error) throw new Error(data.error);
    return data;
  };
  BO.sesion=function(valor){
    const claveSesion='bo.recepcion.'+(window.BO_CONFIG.supabaseUrl||'demo');
    if(arguments.length===0)return JSON.parse(sessionStorage.getItem(claveSesion)||'null');
    if(valor)sessionStorage.setItem(claveSesion,JSON.stringify(valor));
    else sessionStorage.removeItem(claveSesion);
  };
  Object.assign(BO,{hoy,sumar,dias,catalogo,campos});
})();
