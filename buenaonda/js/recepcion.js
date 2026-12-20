(() => {
  const {api,t,esc,ico,campo,opciones,area,modal,enviar,aviso,fecha,dinero,texto,estado}=BO;
  const app=document.querySelector('#app'),hoy=BO.hoy(),qr=new URLSearchParams(location.search).get('c');
  let sesion=BO.sesion(),db,vista='hoy',inicio=hoy,duracion=14,desde=BO.sumar(hoy,-7),hasta=BO.sumar(hoy,30),buscar='',abrirQR=qr,feedback='',peticion=0;
  const rpc=(n,p={})=>api(n,{p_token:sesion.token,...p});
  const habitacion=id=>db.habitaciones.find(h=>String(h.id)===String(id));
  const habNombre=r=>texto(habitacion(r.habitacion_id)||r.habitacion,'nombre');
  const persona=r=>esc(r.nombre);
  const activo=r=>['pendiente','confirmada','en_casa'].includes(r.estado);
  const demo=!BO_CONFIG.supabaseUrl;
  function acceso(pin=false){
    app.innerHTML='<section class="wrap auth-layout"><div><h1>'+t('Recepción','Reception')+'</h1><p>'+ (pin?t('Crea tu PIN personal antes de abrir el panel.','Create a personal PIN before opening reception.'):t('Acceso del equipo de Buena Onda Hostel.','Staff access for Buena Onda Hostel.'))+'</p><form class="stack">'+(pin?campo(t('Nuevo PIN','New PIN'),'pin','password','','required pattern="[0-9]{4,12}" minlength="4" maxlength="12" inputmode="numeric" autocomplete="new-password"')+campo(t('Repite el PIN','Repeat PIN'),'repite','password','','required inputmode="numeric" autocomplete="new-password"'):campo(t('Usuario','Username'),'usuario','text','','required autocomplete="username"')+campo('PIN','pin','password','','required inputmode="numeric" autocomplete="current-password"'))+aviso+'<button type="submit" class="btn">'+(pin?t('Guardar mi PIN','Save my PIN'):t('Entrar','Sign in'))+ico('arrow')+'</button></form></div><img src="../img/foto-57.webp" alt="'+t('Recepción del hostal','Hostel reception')+'"></section>';
    enviar(app.querySelector('form'),async v=>{
      if(pin){if(v.pin!==v.repite)throw new Error('pin');await rpc('bo_cambiar_pin',{p_pin_nuevo:v.pin});sesion.cambiar_pin=false;}
      else sesion=await api('bo_login',{p_usuario:v.usuario,p_pin:v.pin});
      BO.sesion(sesion);if(sesion.cambiar_pin)acceso(true);else await cargar();
    });
  }
  function salir(){peticion++;sesion=null;db=null;BO.sesion(null);document.querySelector('dialog').close();acceso();}
  window.addEventListener('bo-auth',salir);
  async function cargar(){
    if(!sesion){acceso();return;}if(sesion.cambiar_pin){acceso(true);return;}
    let a=hoy,b=BO.sumar(hoy,1);
    if(vista==='calendario'){a=inicio;b=BO.sumar(a,duracion);}
    if(vista==='reservas'){a=desde;b=hasta===desde?BO.sumar(hasta,1):hasta;}
    if(vista==='voluntarios'){a=BO.sumar(hoy,-180);b=BO.sumar(hoy,200);} // bo_admin_tablero acepta máx. 400 días
    if(abrirQR){a='1900-01-01';b='2199-12-31';}
    const seq=++peticion,res=await rpc('bo_admin_tablero',{p_desde:a,p_hasta:b});if(seq!==peticion)return;db=res;dibujar();
    if(abrirQR){const c=abrirQR;abrirQR=null;history.replaceState(null,'',location.pathname);const r=db.reservas.find(x=>x.codigo===c);if(r)ficha(r);else BO.fallo(new Error('missing'));}
  }
  function ocupacion(h,d){
    const usadas=db.reservas.filter(r=>activo(r)&&String(r.habitacion_id)===String(h.id)&&r.llegada<=d&&d<r.salida).reduce((v,r)=>v+(h.tipo==='privada'?1:r.cupos),0);
    const bloqueadas=db.bloqueos.filter(b=>String(b.habitacion_id)===String(h.id)&&b.desde<=d&&d<b.hasta).reduce((v,b)=>v+Number(b.cupos),0);
    const cap=h.tipo==='privada'?1:h.capacidad;return {cap,usadas,bloqueadas,libres:Math.max(0,cap-usadas-bloqueadas)};
  }
  function chat(r){
    if(!db.config.whatsapp||!r.telefono)return '';
    const url=new URL('../mi-reserva.html',location.href);url.search=new URLSearchParams({c:r.codigo,t:r.telefono.replace(/\D/g,'').slice(-4)});
    const mensaje=r.idioma==='en'?'Hi '+r.nombre+'! This is Alan from Buena Onda Hostel. Your booking details: '+url:'Hola, '+r.nombre+'. Soy Alan de Buena Onda Hostel. Aquí puedes consultar tu reserva: '+url;
    return '<a class="soft" target="_blank" rel="noopener" href="'+BO.whatsapp(r.telefono,mensaje)+'">WhatsApp</a>';
  }
  const transiciones=r=>({pendiente:[['confirmada',t('Confirmar','Confirm')],['cancelada',t('Cancelar','Cancel')],['no_llego',t('No llegó','No-show')]],confirmada:[['en_casa',t('Llegó','Arrived')],['cancelada',t('Cancelar','Cancel')],['no_llego',t('No llegó','No-show')]],en_casa:[['salio',t('Salió','Departed')]]})[r.estado]||[];
  function acciones(r){return transiciones(r).map(([k,s],i)=>'<button class="'+(i===0?'btn':'soft')+'" data-state="'+k+'" data-code="'+esc(r.codigo)+'">'+s+'</button>').join('');}
  function tarjeta(r){
    return '<article class="daycard'+(/^SOBRECUPO/.test(r.notas||'')?' alerta-cupo':'')+'"><div class="titleline"><h3>'+persona(r)+(r.origen==='booking'?' <span class="etq-booking">Booking</span>':'')+'</h3><span class="status s-'+esc(r.estado)+'">'+esc(estado(r.estado))+'</span></div><p>'+esc(habNombre(r))+' · '+r.cupos+' '+t('huésped(es)','guest(s)')+'</p><small>'+esc(r.codigo)+' · '+fecha(r.llegada,true)+' – '+fecha(r.salida,true)+'</small><div class="btnrow"><button class="textbtn" data-record="'+esc(r.codigo)+'">'+t('Ver ficha','View record')+'</button>'+acciones(r)+chat(r)+'</div></article>';
  }
  function tablero(){
    const grupos=[[t('Llegadas','Arrivals'),db.reservas.filter(r=>r.llegada===hoy&&activo(r))],[t('Salidas','Departures'),db.reservas.filter(r=>r.salida===hoy&&['confirmada','en_casa','salio'].includes(r.estado))],[t('En casa','In house'),db.reservas.filter(r=>r.estado==='en_casa')]];
    const choques=db.reservas.filter(r=>/^SOBRECUPO/.test(r.notas||'')&&activo(r));
    return (choques.length?'<div class="aviso-cupo" role="alert"><strong>'+t('Revisa: Booking vendió fechas que ya estaban llenas','Check: Booking sold dates that were already full')+'</strong>'+choques.map(r=>'<button class="textbtn" data-record="'+esc(r.codigo)+'">'+esc(r.codigo)+' · '+esc(habNombre(r))+' · '+fecha(r.llegada,true)+'</button>').join('')+'</div>':'')+((nPed||nCons||db.reservas.some(r=>r.estado==='pendiente'))?'<div class="pendientes">'+(db.reservas.filter(r=>r.estado==='pendiente').length?'<button data-ir="reservas">'+ico('bed')+'<b>'+db.reservas.filter(r=>r.estado==='pendiente').length+'</b> '+t('por confirmar','to confirm')+'</button>':'')+(nPed?'<button data-ir="pedidos">'+ico('kitchen')+'<b>'+nPed+'</b> '+t('pedidos nuevos','new requests')+'</button>':'')+(nCons?'<button data-ir="consultas">'+ico('people')+'<b>'+nCons+'</b> '+t('consultas del chat','chat inquiries')+'</button>':'')+'</div>':'')+'<div class="titleline"><h2>'+t('Hoy','Today')+'</h2><button class="btn" data-manual>'+ico('bed')+t('Reserva manual','Manual booking')+'</button></div><div class="stats">'+grupos.map(([s,rs])=>'<div class="stat"><b>'+rs.length+'</b>'+s+'</div>').join('')+'</div><div class="pane"><h3>'+t('Disponibilidad de esta noche','Tonight’s availability')+'</h3><div class="roster">'+db.habitaciones.filter(h=>h.activa!==false).map(h=>'<div class="rowitem"><span>'+esc(texto(h,'nombre'))+'</span><strong>'+ocupacion(h,hoy).libres+' / '+(h.tipo==='privada'?1:h.capacidad)+' '+(h.tipo==='privada'?t('habitaciones','rooms'):t('camas','beds'))+'</strong></div>').join('')+'</div></div>'+grupos.map(([s,rs])=>'<section class="gap"><h3>'+s+'</h3><div class="daygrid smallgap">'+(rs.length?rs.map(tarjeta).join(''):'<p class="muted">'+t('Sin registros para hoy.','No entries for today.')+'</p>')+'</div></section>').join('');
  }
  function calendario(){
    const dias=Array.from({length:duracion},(_,i)=>BO.sumar(inicio,i));
    return '<div class="titleline"><h2>'+t('Calendario','Calendar')+'</h2><button class="btn" data-block>'+ico('lock')+t('Bloquear fechas','Block dates')+'</button></div><form id="rango-cal" class="range gap">'+campo(t('Desde','From'),'inicio','date',inicio)+opciones(t('Periodo','Period'),'duracion',[[14,t('14 días','14 days')],[21,t('21 días','21 days')],[30,t('30 días','30 days')]],duracion)+'<button class="soft" type="submit">'+t('Ver periodo','View period')+'</button>'+aviso+'</form><p class="muted gap">'+t('Cada celda muestra los cupos libres esa noche. La habitación privada cuenta como una unidad.','Each cell shows the spaces available that night. A private room counts as one unit.')+'</p><div class="tablewrap smallgap" tabindex="0"><table class="occupancy"><thead><tr><th>'+t('Habitación','Room')+'</th>'+dias.map(d=>'<th scope="col">'+fecha(d,true)+'</th>').join('')+'</tr></thead><tbody>'+db.habitaciones.map(h=>'<tr><th scope="row">'+esc(texto(h,'nombre'))+'</th>'+dias.map(d=>{const o=ocupacion(h,d);return '<td class="'+(!o.libres?'full':o.libres<o.cap?'used':'')+'">'+o.libres+'</td>';}).join('')+'</tr>').join('')+'</tbody></table></div><section class="pane gap"><h3>'+t('Bloqueos del periodo','Blocks in this period')+'</h3>'+ (db.bloqueos.length?db.bloqueos.map(b=>'<div class="rowitem"><div><strong>'+esc(texto(habitacion(b.habitacion_id),'nombre'))+'</strong><p>'+fecha(b.desde,true)+' – '+fecha(b.hasta,true)+' · '+b.cupos+' · '+esc(b.nota)+'</p></div><button class="textbtn" data-unblock="'+esc(b.id)+'">'+t('Quitar bloqueo','Remove block')+'</button></div>').join(''):'<p class="smallgap">'+t('Sin fechas bloqueadas.','No blocked dates.')+'</p>')+'</section>';
  }
  function reservas(){
    const lista=db.reservas.filter(r=>r.llegada<=hasta&&r.salida>=desde&&(r.codigo+' '+r.nombre).toLowerCase().includes(buscar.toLowerCase()));
    return '<div class="titleline"><h2>'+t('Reservas','Bookings')+'</h2><button data-manual class="btn">'+t('Reserva manual','Manual booking')+'</button></div><form class="range gap" id="filtros">'+campo(t('Desde','From'),'desde','date',desde)+campo(t('Hasta','To'),'hasta','date',hasta)+campo(t('Nombre o código','Name or code'),'buscar','search',buscar,'')+'<button type="submit" class="soft">'+t('Filtrar','Filter')+'</button>'+aviso+'</form><div class="btnrow"><button class="soft" data-csv>'+t('Exportar huéspedes del periodo (CSV)','Export guests for period (CSV)')+'</button></div><div class="daygrid gap">'+(lista.map(tarjeta).join('')||'<p>'+t('Sin reservas en este periodo.','No bookings in this period.')+'</p>')+'</div>';
  }
  function pares(obj,keys){return '<dl class="record">'+keys.map(([k,l])=>'<div><dt>'+l+'</dt><dd>'+esc(obj[k]??'—')+'</dd></div>').join('')+'</dl>';}
  const etiquetas=()=>[t('Nombres','Given names'),t('Apellidos','Surnames'),t('Documento','Document type'),t('Número de documento','Document number'),t('Nacionalidad','Nationality'),t('Fecha de nacimiento','Date of birth'),t('País de residencia','Country of residence'),t('Ciudad de procedencia','City travelling from'),t('Ciudad de destino','Destination city'),t('Motivo del viaje','Purpose of travel'),t('Teléfono','Phone'),t('Correo','Email')];
  function ficha(r){
    const labels=etiquetas();
    const d=modal(t('Ficha de reserva','Booking record'),'<div class="stack"><div class="summarybox"><strong>'+persona(r)+' · '+esc(r.codigo)+'</strong><p>'+esc(habNombre(r))+' · '+esc(estado(r.estado))+'</p><p>'+fecha(r.llegada,true)+' – '+fecha(r.salida,true)+' · '+dinero(r.total)+'</p></div>'+pares({...r,mascota:r.mascota?t('Sí','Yes'):'No'},[['cupos',t('Huéspedes','Guests')],['telefono',t('Teléfono','Phone')],['correo',t('Correo','Email')],['pais',t('País','Country')],['idioma',t('Idioma','Language')],['origen',t('Origen','Source')],['hora_llegada',t('Hora de llegada','Arrival time')],['mascota',t('Mascota','Pet')],['notas',t('Notas','Notes')],['firma',t('Firma','Signature')]])+'<h3>'+t('Registro de huéspedes','Guest registration')+'</h3>'+((r.huespedes||[]).map((g,i)=>'<fieldset><legend>'+t('Huésped','Guest')+' '+(i+1)+'</legend>'+pares(g,BO.campos.map((k,i)=>[k,labels[i]]))+'</fieldset>').join('')||'<p>'+t('Check-in en línea pendiente.','Online check-in pending.')+'</p>')+(String(r.telefono||'').replace(/\D/g,'').length>=10?'<div class="pane stack"><h3>'+t('Pedir reseña','Ask for a review')+'</h3><p class="muted">'+t('Mándale por WhatsApp el enlace de Google'+(r.origen==='booking'?' y el recordatorio de Booking':'')+'. Mejor el día de la salida.','Send the Google link by WhatsApp'+(r.origen==='booking'?' plus the Booking reminder':'')+'. Best on checkout day.')+'</p><div class="btnrow"><a class="btn" target="_blank" rel="noopener" href="'+BO.whatsapp(r.telefono,BO.mensajeResena(r))+'">'+t('Pedir reseña por WhatsApp','Ask for a review on WhatsApp')+'</a></div></div>':'')+'<form id="info-huesped" class="pane stack"><h3>'+t('Info para el huésped','Info for the guest')+'</h3><p class="muted">'+t('La ve en su guía apenas haga el check-in, junto con el wifi y la hora de salida.','Shown in their guide right after check-in, with the Wi-Fi and checkout time.')+'</p><div class="fields">'+campo(t('Cama o habitación','Bed or room'),'cama','text',(r.info||{}).cama||'','placeholder="'+t('Ej: Cama 3 abajo','E.g. Bed 3 lower')+'"')+campo(t('Casillero','Locker'),'casillero','text',(r.info||{}).casillero||'','')+campo(t('Clave del candado','Padlock code'),'candado','text',(r.info||{}).candado||'','')+area(t('Nota para el huésped','Note for the guest'),'nota',(r.info||{}).nota||'')+'</div>'+aviso+'<button type="submit" class="btn">'+t('Guardar info','Save info')+'</button></form><div class="btnrow"><button class="soft" id="editar">'+t('Editar reserva','Edit booking')+'</button>'+chat(r)+'</div></div>');
    d.querySelector('#editar').onclick=()=>manual(r);
    enviar(d.querySelector('#info-huesped'),async(v,f)=>{await rpc('bo_admin_info',{p_reserva:r.id,p_info:{cama:v.cama,casillero:v.casillero,candado:v.candado,nota:v.nota}});r.info={cama:v.cama,casillero:v.casillero,candado:v.candado,nota:v.nota};const b=f.querySelector('[type=submit]');b.textContent=t('Guardado','Saved');setTimeout(()=>{b.textContent=t('Guardar info','Save info');},2000);cargar().catch(()=>{});});
  }
  function manual(r={}){
    const habitaciones=db.habitaciones.filter(h=>h.activa!==false||h.id===r.habitacion_id);
    const d=modal(r.codigo?t('Editar reserva','Edit booking'):t('Reserva manual','Manual booking'),'<form class="stack"><div class="fields">'+opciones(t('Habitación','Room'),'habitacion',habitaciones.map(h=>[h.id,texto(h,'nombre')]),r.habitacion_id)+opciones(t('Origen','Source'),'origen',[['directo',t('Directo','Direct')],['pedidos',t('Pedidos','Requests')],['booking','Booking'],['walkin',t('Sin reserva','Walk-in')]],r.origen)+campo(t('Llegada','Arrival'),'llegada','date',r.llegada||hoy)+campo(t('Salida','Departure'),'salida','date',r.salida||BO.sumar(hoy,1))+campo(t('Huéspedes','Guests'),'cupos','number',r.cupos||1,'required min="1" step="1"')+campo(t('Nombre completo','Full name'),'nombre','text',r.nombre)+campo(t('WhatsApp con indicativo','WhatsApp with country code'),'telefono','tel',r.telefono||'+57')+campo(t('Correo','Email'),'correo','email',r.correo)+campo(t('País','Country'),'pais','text',r.pais)+opciones(t('Idioma del huésped','Guest language'),'idioma',[['es','Español'],['en','English']],r.idioma)+campo(t('Hora estimada','Estimated arrival'),'hora','time',r.hora_llegada||'16:00')+opciones(t('Mascota','Pet'),'mascota',[['no','No'],['si',t('Sí','Yes')]],r.mascota?'si':'no')+area(t('Notas','Notes'),'notas',r.notas)+'</div>'+aviso+'<button type="submit" class="btn">'+t('Guardar reserva','Save booking')+'</button></form>');
    enviar(d.querySelector('form'),async v=>{
      const p={};for(const k of ['llegada','salida','nombre','telefono','correo','pais','idioma','notas'])p['p_'+k]=v[k];
      Object.assign(p,{origen:v.origen,p_habitacion:habitacion(v.habitacion).id,p_hora_llegada:v.hora,p_mascota:v.mascota==='si',p_cupos:Number(v.cupos)});if(r.codigo){p.p_codigo=r.codigo;if(r.id)p.id=r.id;if(r.origen==='booking'||Number(r.total)===0)p.total=r.total;}
      const res=await rpc('bo_admin_reserva',{p_datos:p});d.close();feedback=t('Reserva guardada','Booking saved')+' · '+(res?.codigo||r.codigo||'');await cargar();
    });
  }
  function bloqueo(){
    const d=modal(t('Bloquear fechas','Block dates'),'<form class="stack">'+opciones(t('Habitación','Room'),'hab',db.habitaciones.map(h=>[h.id,texto(h,'nombre')]))+'<div class="fields">'+campo(t('Primera noche','First night'),'a','date',inicio)+campo(t('Fecha de liberación','Release date'),'b','date',BO.sumar(inicio,1))+'</div>'+campo(t('Cupos que se bloquean','Spaces to block'),'n','number',1,'required min="1"')+area(t('Motivo','Reason'),'nota')+aviso+'<button type="submit" class="btn">'+t('Guardar bloqueo','Save block')+'</button></form>');
    enviar(d.querySelector('form'),async v=>{await rpc('bo_admin_bloqueo',{p_habitacion:habitacion(v.hab).id,p_desde:v.a,p_hasta:v.b,p_cupos:Number(v.n),p_nota:v.nota,p_borrar_id:null});d.close();await cargar();});
  }
  function csv(){
    const headers=[t('Código','Code'),t('Llegada','Arrival'),t('Salida','Departure'),t('Habitación','Room'),...etiquetas()];
    const filas=[headers,...db.reservas.filter(r=>r.llegada<=hasta&&r.salida>=desde).flatMap(r=>(r.huespedes||[]).map(g=>[r.codigo,r.llegada,r.salida,habNombre(r),...BO.campos.map(k=>g[k])]))];
    const celda=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
    BO.descargar('buena-onda-'+desde+'_'+hasta+'.csv','\uFEFF'+filas.map(row=>row.map(celda).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  }
  function camposHabitacion(h,i){
    const prefix='h'+i+'_';
    const opcionesFoto=[...new Set([...(h.fotos||[]),...BO.catalogo])];
    return '<fieldset class="stack cuartocfg"><legend>'+esc(texto(h,'nombre')||t('Nueva habitación','New room'))+'</legend><div class="fields">'+campo('Nombre (ES)',prefix+'nombre_es','text',h.nombre_es)+campo('Name (EN)',prefix+'nombre_en','text',h.nombre_en)+area('Descripción (ES)',prefix+'desc_es',h.desc_es)+area('Description (EN)',prefix+'desc_en',h.desc_en)+opciones(t('Tipo','Type'),prefix+'tipo',[['cama',t('Por cama','Per bed')],['privada',t('Privada','Private')]],h.tipo)+campo(t('Capacidad en personas','Guest capacity'),prefix+'capacidad','number',h.capacidad,'required min="1" step="1"')+campo(t('Precio por noche (COP)','Nightly price (COP)'),prefix+'precio','number',h.precio,'required min="1" step="1"')+campo(t('Orden','Position'),prefix+'orden','number',h.orden,'required step="1"')+'</div><label class="check"><input name="'+prefix+'activa" type="checkbox" '+(h.activa===false?'':'checked')+'>'+t('Activa','Active')+'</label><p>'+t('Fotos de la habitación','Room photos')+'</p><div class="photoset">'+opcionesFoto.map(f=>'<label><input type="checkbox" name="'+prefix+'fotos" value="'+esc(f)+'" '+(h.fotos?.includes(f)?'checked':'')+' aria-label="'+esc(f)+'"><img loading="lazy" alt="" src="'+BO.imagen(f,true)+'"></label>').join('')+'</div></fieldset>';
  }
  function ajustes(){
    const c=db.config;
    const inputs=[['wifi_red',t('Red wifi','Wi-Fi network'),'text'],['wifi_clave',t('Clave wifi','Wi-Fi password'),'text'],['whatsapp',t('WhatsApp del hostal (con indicativo)','Hostel WhatsApp (with country code)'),'tel'],['google',t('Enlace de reseñas Google','Google review link'),'url'],['booking',t('Enlace de reseñas Booking','Booking review link'),'url'],['checkin_desde',t('Check-in desde','Check-in from'),'time'],['checkin_hasta',t('Check-in hasta','Check-in until'),'time'],['checkout_desde',t('Check-out desde','Checkout from'),'time'],['checkout_hasta',t('Check-out hasta','Checkout until'),'time'],['usd',t('COP por USD (0 oculta)','COP per USD (0 hides)'),'number'],['eur',t('COP por EUR (0 oculta)','COP per EUR (0 hides)'),'number']];
    return '<form class="shell stack" id="ajustes"><h2>'+t('Ajustes','Settings')+'</h2><h3>'+t('Guía y contacto','Guide and contact')+'</h3><div class="fields">'+inputs.map(([k,l,type])=>campo(l,k,type,c[k],type==='time'?'required':type==='number'?'min="0" step="any"':'')).join('')+['guia','normas','emergencia'].map((k,i)=>['es','en'].map(lang=>area([t('Guía','Guide'),t('Normas','Rules'),t('Emergencias','Emergencies')][i]+' ('+lang.toUpperCase()+')',k+'_'+lang,c[k+'_'+lang])).join('')).join('')+'</div><h3>'+t('Agenda de actividades','Activity schedule')+'</h3><p class="muted">'+t('Lo ven los viajeros en la página y en su guía. Precio vacío = se cobra en recepción, 0 = gratis.','Travellers see it on the site and in their guide. Empty price = paid at reception, 0 = free.')+'</p><div id="acts" class="stack">'+(c.actividades||[]).map(filaAct).join('')+'</div><button type="button" id="agregar-act" class="soft">'+t('Agregar actividad','Add activity')+'</button><h3>'+t('Habitaciones','Rooms')+'</h3><div id="cuartos" class="stack">'+db.habitaciones.map(camposHabitacion).join('')+'</div><button type="button" id="agregar" class="soft">'+t('Agregar habitación','Add room')+'</button>'+aviso+'<button type="submit" class="btn">'+t('Guardar ajustes','Save settings')+'</button></form>';
  }
  function filaAct(a={}){
    const dias=[[7,t('Todos los días','Every day')],[1,t('Lunes','Monday')],[2,t('Martes','Tuesday')],[3,t('Miércoles','Wednesday')],[4,t('Jueves','Thursday')],[5,t('Viernes','Friday')],[6,t('Sábado','Saturday')],[0,t('Domingo','Sunday')]];
    const icons=[['sun',t('Sol','Sun')],['wave',t('Agua','Water')],['leaf',t('Naturaleza','Nature')],['people',t('Grupo','Group')],['kitchen',t('Comida','Food')],['star',t('Noche','Night')],['camera',t('Cine/foto','Movie/photo')],['car',t('Salida','Trip')],['pin',t('Lugar','Place')]];
    return '<fieldset class="act-edit" data-act-id="'+esc(a.id||('a'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)))+'"><div class="fields">'+opciones(t('Día','Day'),'act_dia',dias,a.dia??7)+campo(t('Hora','Time'),'act_hora','time',a.hora||'09:00')+campo(t('Nombre','Name'),'act_nombre_es','text',a.nombre_es||'')+campo(t('Nombre en inglés','Name in English'),'act_nombre_en','text',a.nombre_en||'','')+campo(t('Descripción','Description'),'act_desc_es','text',a.desc_es||'','')+campo(t('Descripción en inglés','Description in English'),'act_desc_en','text',a.desc_en||'','')+campo(t('Precio (COP)','Price (COP)'),'act_precio','number',a.precio??'','min="0" step="1000"')+opciones(t('Ícono','Icon'),'act_icono',icons,a.icono||'sun')+'</div><button type="button" class="textbtn" data-quitar-act>'+t('Quitar actividad','Remove activity')+'</button></fieldset>';
  }
  function leerActs(form){return [...form.querySelectorAll('.act-edit')].map(fs=>{const g=n=>fs.querySelector('[name="'+n+'"]').value.trim();const pr=g('act_precio');return {id:fs.dataset.actId,dia:Number(g('act_dia')),hora:g('act_hora'),nombre_es:g('act_nombre_es'),nombre_en:g('act_nombre_en')||g('act_nombre_es'),desc_es:g('act_desc_es'),desc_en:g('act_desc_en')||g('act_desc_es'),precio:pr===''?null:Number(pr),icono:g('act_icono')};});}
  function vincularAjustes(){
    const form=app.querySelector('#ajustes');if(!form)return;
    form.querySelector('#agregar-act').onclick=()=>{form.querySelector('#acts').insertAdjacentHTML('beforeend',filaAct());const n=form.querySelectorAll('.act-edit');n[n.length-1].querySelector('[name=act_nombre_es]').focus();};
    form.addEventListener('click',e=>{const q=e.target.closest('[data-quitar-act]');if(q)q.closest('.act-edit').remove();});
    const cuartos=db.habitaciones.map(h=>({...h}));
    form.querySelector('#agregar').onclick=()=>{const i=cuartos.length,h={id:crypto.randomUUID(),tipo:'cama',capacidad:1,precio:39600,orden:i+1,fotos:[],activa:true};cuartos.push(h);form.querySelector('#cuartos').insertAdjacentHTML('beforeend',camposHabitacion(h,i));};
    enviar(form,async (v,f)=>{
      const config={...db.config};config.actividades=leerActs(f);for(const [k,value] of Object.entries(v))if(!/^(h\d+_|act_)/.test(k))config[k]=['usd','eur'].includes(k)?Number(value):value;
      if(config.checkin_desde>config.checkin_hasta||config.checkout_desde>config.checkout_hasta)throw new Error('fields');
      const fd=new FormData(f),habitaciones=cuartos.map((h,i)=>{const prefix='h'+i+'_',nuevo={...h};for(const k of ['nombre_es','nombre_en','desc_es','desc_en','tipo','capacidad','precio','orden'])nuevo[k]=['capacidad','precio','orden'].includes(k)?Number(v[prefix+k]):v[prefix+k];nuevo.activa=fd.has(prefix+'activa');nuevo.fotos=fd.getAll(prefix+'fotos');if(!nuevo.fotos.length)throw new Error('fields');return nuevo;});
      await rpc('bo_admin_guardar',{p_config:config,p_habitaciones:habitaciones});feedback=t('Ajustes guardados.','Settings saved.');await cargar();
    });
  }
  function enlaceExport(h){
    const c=db.config,base=(window.BO_CONFIG.supabaseUrl||'').replace(/\/+$/,'');
    return base&&c.ical_clave?base+'/functions/v1/bo-ical?h='+encodeURIComponent(h.id)+'&k='+encodeURIComponent(c.ical_clave)+'&f=buenaonda.ics':''; // Booking pide que el enlace termine en .ics
  }
  function booking(){
    const ical=db.config.ical||{};
    const pasos=[t('Entra a la Extranet de Booking y abre Tarifas y disponibilidad → Sincronizar calendarios.','Open the Booking Extranet and go to Rates & availability → Sync calendars.'),
      t('Elige la habitación. En "Exportar calendario" copia el enlace de Booking y pégalo abajo en esa misma habitación.','Choose the room. Under "Export calendar" copy the Booking link and paste it below for that same room.'),
      t('En "Importar calendario" pega Tu enlace para Booking (botón Copiar) y ponle de nombre Buena Onda Web.','Under "Import calendar" paste Your link for Booking (Copy button) and name it Buena Onda Web.'),
      t('Guarda aquí. Cada 15 minutos la página trae las reservas de Booking y Booking cierra las fechas reservadas en la web.','Save here. Every 15 minutes the site pulls Booking reservations and Booking closes the dates booked on the website.')];
    const dorms=db.habitaciones.filter(h=>h.tipo==='cama'&&h.capacidad>1),unicas=db.habitaciones.filter(h=>!(h.tipo==='cama'&&h.capacidad>1));
    return '<div class="shell stack" id="booking"><div><h2>'+t('Booking y la página','Booking and the website')+'</h2><p class="muted">'+t('Así la página y Booking no venden la misma cama dos veces.','So the website and Booking never sell the same bed twice.')+'</p></div>'
      +(dorms.length?'<section class="pane stack"><h3>'+t('Dormitorios: camas apartadas para Booking','Dorms: beds set aside for Booking')+'</h3><p>'+t('Booking no deja sincronizar el calendario de un dormitorio que se vende por cama (solo permite iCal cuando hay una unidad por tipo de habitación). Por eso se reparten las camas: en Booking ofreces solo las camas apartadas y la página vende las demás. Así nunca se cruzan.','Booking does not allow calendar sync for a dorm sold per bed (iCal only works with one unit per room type). So the beds are split: Booking offers only the beds set aside, and the website sells the rest. They never overlap.')+'</p><ol class="pasos"><li>'+t('Pon aquí cuántas camas de cada dormitorio quedan para Booking.','Set how many beds of each dorm are for Booking.')+'</li><li>'+t('En la Extranet de Booking deja disponibles ese mismo número de camas.','In the Booking Extranet make exactly that many beds available.')+'</li><li>'+t('Cada reserva de Booking reenvíasela a Legión por WhatsApp (texto o captura) o regístrala en Reserva manual con origen Booking. Va gastando las camas apartadas; en recepción siempre puedes usar todas.','Forward each Booking reservation to Legión on WhatsApp (text or screenshot) or add it as a Manual booking with source Booking. It uses the beds set aside; reception can always use every bed.')+'</li></ol><form id="form-cupos" class="stack">'+dorms.map(h=>'<label class="cupo-fila"><span>'+esc(texto(h,'nombre'))+' <small class="muted">('+h.capacidad+' '+t('camas','beds')+')</small></span><input type="number" name="cupo_'+esc(h.id)+'" min="0" max="'+h.capacidad+'" step="1" value="'+(h.cupo_booking||0)+'"><small>'+t('para Booking · la página vende ','for Booking · website sells ')+'<b data-web="'+esc(h.id)+'">'+(h.capacidad-(h.cupo_booking||0))+'</b></small></label>').join('')+'<button type="submit" class="btn">'+t('Guardar reparto','Save split')+'</button></form></section>':'')
      +(unicas.length?'<h3 class="gap">'+t('Habitaciones privadas: sincronizar por iCal','Private rooms: sync by iCal')+'</h3><p class="muted">'+t('Las habitaciones de una sola unidad sí se pueden sincronizar. Si en Booking aparece la opción, conéctalas aquí.','Single-unit rooms can be synced. If Booking shows the option, connect them here.')+'</p>':'')
      +'<details class="pane"'+(Object.keys(ical).length?'':' open')+'><summary><strong>'+t('Cómo conectarlo, paso a paso','How to connect it, step by step')+'</strong></summary><ol class="pasos">'+pasos.map(x=>'<li>'+x+'</li>').join('')+'</ol><p class="muted">'+t('Booking actualiza los calendarios cada pocas horas. En temporada alta revisa los avisos rojos de sobrecupo en Hoy.','Booking refreshes calendars every few hours. In high season watch for red overbooking alerts in Today.')+'</p></details>'
      +'<form id="form-booking" class="stack">'+unicas.map(h=>{const ex=enlaceExport(h);return '<section class="pane stack" data-hab="'+esc(h.id)+'"><div class="titleline"><h3>'+esc(texto(h,'nombre'))+'</h3><span class="muted estado-ical" data-estado="'+esc(h.id)+'">'+(ical[h.id]?t('Conectado','Connected'):t('Sin conectar','Not connected'))+'</span></div>'
        +campo(t('Enlace de Booking (Exportar calendario)','Booking link (Export calendar)'),'ical_'+h.id,'url',ical[h.id]||'','placeholder="https://ical.booking.com/v1/export?t=..."')
        +'<div class="stack"><small><strong>'+t('Tu enlace para Booking (Importar calendario)','Your link for Booking (Import calendar)')+'</strong></small>'+(ex?'<div class="btnrow"><input readonly value="'+esc(ex)+'" aria-label="'+t('Enlace para Booking','Link for Booking')+'"><button type="button" class="soft" data-copiar="'+esc(ex)+'">'+t('Copiar','Copy')+'</button></div>':'<p class="muted">'+t('Disponible en la página publicada.','Available on the published site.')+'</p>')+'</div></section>';}).join('')
      +aviso+'<button type="submit" class="btn">'+t('Guardar conexión','Save connection')+'</button></form></div>';
  }
  function vincularBooking(){
    const box=app.querySelector('#booking');if(!box)return;
    box.querySelectorAll('#form-cupos input').forEach(i=>i.oninput=()=>{const id=i.name.slice(5),h=db.habitaciones.find(x=>x.id===id),b=box.querySelector('[data-web="'+id+'"]');if(h&&b)b.textContent=Math.max(0,h.capacidad-(Number(i.value)||0));});
    enviar(box.querySelector('#form-cupos'),async v=>{
      for(const h of db.habitaciones.filter(x=>x.tipo==='cama'&&x.capacidad>1)){const n=Number(v['cupo_'+h.id]);if(!Number.isInteger(n)||n<0||n>h.capacidad)throw new Error('fields');if(n!==(h.cupo_booking||0))await rpc('bo_admin_cupo_booking',{p_habitacion:h.id,p_cupo:n});}
      feedback=t('Reparto guardado. Recuerda dejar ese mismo número de camas disponible en Booking.','Split saved. Remember to make that same number of beds available on Booking.');await cargar();
    });
    box.querySelectorAll('[data-copiar]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copiar);b.textContent=t('Copiado','Copied');}catch(e){b.previousElementSibling.select();}});
    enviar(box.querySelector('#form-booking'),async v=>{
      const ical={};for(const h of db.habitaciones){const u=(v['ical_'+h.id]||'').trim();if(u){if(!/^https:\/\//.test(u))throw new Error('fields');ical[h.id]=u;}}
      await rpc('bo_admin_guardar',{p_config:{ical},p_habitaciones:null});feedback=t('Conexión guardada. En máximo 15 minutos llegan las reservas de Booking.','Connection saved. Booking reservations arrive within 15 minutes.');await cargar();
    });
    rpc('bo_admin_ical').then(lista=>{(lista||[]).forEach(e=>{const el=box.querySelector('[data-estado="'+CSS.escape(e.habitacion_id)+'"]');if(!el)return;
      if(e.error){el.textContent=t('Error: ','Error: ')+e.error;el.classList.add('error-ical');}
      else if(e.ultimo_sync){const min=Math.max(0,Math.round((Date.now()-Date.parse(e.ultimo_sync))/60000));el.textContent=t('Sincronizado hace ','Synced ')+min+' min · '+(e.eventos||0)+' '+t('reservas de Booking','Booking reservations');}
    });}).catch(()=>{});
  }
  let ped=null,cons=null,nPed=0,nCons=0,marcas=null,timer=null,sonido=localStorage.getItem('bo.sonido')!=='no';
  function pitar(){if(!sonido)return;try{const c=new (window.AudioContext||window.webkitAudioContext)();[0,.22].forEach((d,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=i?1320:880;g.gain.setValueAtTime(.0001,c.currentTime+d);g.gain.exponentialRampToValueAtTime(.3,c.currentTime+d+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+d+.2);o.connect(g).connect(c.destination);o.start(c.currentTime+d);o.stop(c.currentTime+d+.22);});}catch(e){}}
  async function revisar(){
    if(!sesion||!db||document.hidden)return;
    try{const [res,cs]=await Promise.all([rpc('bo_admin_pedidos',{p_desde:hoy}),rpc('bo_admin_consultas',{}).catch(()=>cons)]);ped=res.pedidos||[];
      const nuevaCons=cons&&cs&&cs.length&&cs[0].id!==(cons[0]&&cons[0].id)&&cs[0].estado==='nueva';cons=cs||[];nCons=cons.filter(c=>c.estado==='nueva').length;
      const bc=app.querySelector('[data-tab="consultas"]');if(bc)bc.innerHTML=t('Consultas','Inquiries')+(nCons?' <span class="contador">'+nCons+'</span>':'');
      if(nuevaCons){pitar();if(!feedback)feedback=t('Llegó una consulta nueva del chat de la página.','A new inquiry arrived from the website chat.');}
      const nuevas=marcas&&((res.ultima_reserva&&res.ultima_reserva!==marcas.r)||(res.ultimo_pedido&&res.ultimo_pedido!==marcas.p));
      const habia=marcas;marcas={r:res.ultima_reserva,p:res.ultimo_pedido};
      const n=ped.filter(p=>p.estado==='nuevo').length;nPed=n;document.title=(n?'('+n+') ':'')+t('Recepción · Buena Onda','Reception · Buena Onda');
      const badge=app.querySelector('[data-tab="pedidos"]');if(badge)badge.innerHTML=t('Pedidos','Requests')+(n?' <span class="contador">'+n+'</span>':'');
      if(nuevas){pitar();feedback=res.ultima_reserva!==habia.r?t('Llegó una reserva nueva.','A new booking arrived.'):t('Llegó un pedido nuevo.','A new request arrived.');await cargar();}
      else if((vista==='pedidos'||vista==='consultas'||nuevaCons||(!habia&&vista==='hoy'&&(nPed||nCons)))&&!app.querySelector('dialog[open]'))dibujar();
    }catch(e){}
  }
  function pedidos(){
    if(!ped)return '<p class="muted">'+t('Cargando pedidos…','Loading requests…')+'</p>';
    const grupo=(s,lista)=>'<section class="gap"><h3>'+s+' ('+lista.length+')</h3><div class="daygrid smallgap">'+(lista.length?lista.map(p=>'<article class="daycard'+(p.estado==='nuevo'?' pedido-nuevo':'')+'"><div class="titleline"><h3>'+esc(BO.servicio(p.servicio))+(p.cantidad>1?' x'+p.cantidad:'')+'</h3><strong>'+(p.precio?BO.dinero(p.precio):t('Por acordar','To agree'))+'</strong></div><p>'+esc(p.nombre)+' · '+esc(p.codigo)+'</p><small>'+fecha(String(p.fecha).slice(0,10),true)+(p.hora?' · '+esc(p.hora):'')+'</small>'+(p.detalle?'<p class="muted">'+esc(p.detalle)+'</p>':'')+'<div class="btnrow">'+(p.estado==='nuevo'?'<button class="btn" data-ped="'+esc(p.id)+'" data-est="listo">'+t('Listo','Done')+'</button><button class="soft" data-ped="'+esc(p.id)+'" data-est="cancelado">'+t('Cancelar','Cancel')+'</button>':'<button class="textbtn" data-ped="'+esc(p.id)+'" data-est="nuevo">'+t('Volver a pendiente','Back to pending')+'</button>')+(p.telefono?'<a class="textbtn" target="_blank" rel="noopener" href="'+BO.whatsapp(p.telefono,p.codigo)+'">WhatsApp</a>':'')+'</div></article>').join(''):'<p class="muted">'+t('Nada por aquí.','Nothing here.')+'</p>')+'</div></section>';
    const total=ped.filter(p=>p.estado==='listo'&&String(p.fecha).slice(0,10)===hoy).reduce((a,p)=>a+(p.precio||0),0);
    return '<div class="titleline"><h2>'+t('Pedidos de huéspedes','Guest requests')+'</h2><label class="check"><input type="checkbox" id="sonido" '+(sonido?'checked':'')+'>'+t('Sonido de aviso','Alert sound')+'</label></div><div class="stats"><div class="stat"><b>'+ped.filter(p=>p.estado==='nuevo').length+'</b>'+t('Por atender','To do')+'</div><div class="stat"><b>'+BO.dinero(total)+'</b>'+t('Servicios de hoy','Today’s services')+'</div></div>'+grupo(t('Por atender','To do'),ped.filter(p=>p.estado==='nuevo'))+grupo(t('Atendidos','Done'),ped.filter(p=>p.estado!=='nuevo'));
  }
  function vincularPedidos(){
    app.querySelector('#sonido')?.addEventListener('change',e=>{sonido=e.target.checked;localStorage.setItem('bo.sonido',sonido?'si':'no');if(sonido)pitar();});
    app.querySelectorAll('[data-ped]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await rpc('bo_admin_pedido_estado',{p_id:b.dataset.ped,p_estado:b.dataset.est});marcas=null;await revisar();await revisar();}catch(e){BO.fallo(e);b.disabled=false;}});
    if(!timer){timer=setInterval(revisar,60000);document.addEventListener('visibilitychange',revisar);revisar();}
  }
  function consultas(){
    if(!cons)return '<h2>'+t('Consultas del chat','Chat inquiries')+'</h2><p class="muted gap">'+t('Cargando…','Loading…')+'</p>';
    const tarjetaC=c=>{const tel=(c.resumen.match(/\+?\d[\d\s-]{8,}\d/)||[''])[0].replace(/\D/g,'');const num=tel.length===10?'57'+tel:tel;
      return '<article class="daycard'+(c.estado==='nueva'?' pedido-nuevo':'')+'"><div class="titleline"><small>'+new Intl.DateTimeFormat(BO.lang==='es'?'es-CO':'en-GB',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'}).format(new Date(c.creado))+'</small>'+(c.llegada?'<span class="status">'+fecha(c.llegada,true)+(c.salida?' – '+fecha(c.salida,true):'')+(c.personas?' · '+c.personas+' '+t('pers.','guests'):'')+'</span>':'')+'</div><p>'+esc(c.resumen)+'</p>'+(c.ultimo?'<p class="muted smallgap">«'+esc(c.ultimo)+'»</p>':'')+'<div class="btnrow">'+(num.length>=11?'<a class="btn" target="_blank" rel="noopener" href="https://wa.me/'+num+'?text='+encodeURIComponent(t('Hola, te escribo de Buena Onda Hostel por tu consulta en la página.','Hi, this is Buena Onda Hostel about your question on our website.'))+'">WhatsApp</a>':'')+(c.estado==='nueva'?'<button class="soft" data-cons="'+esc(c.id)+'" data-est="atendida">'+t('Ya la atendí','Handled')+'</button>':'<button class="textbtn" data-cons="'+esc(c.id)+'" data-est="nueva">'+t('Volver a pendiente','Back to pending')+'</button>')+'</div></article>';};
    const nuevas=cons.filter(c=>c.estado==='nueva'),viejas=cons.filter(c=>c.estado!=='nueva');
    return '<h2>'+t('Consultas del chat','Chat inquiries')+'</h2><p class="muted smallgap">'+t('Personas que escribieron al asistente Legión en la página y dejaron cómo contactarlas. Legión también te avisa por WhatsApp.','People who wrote to the Legión assistant on the website and left their contact. Legión also lets you know on WhatsApp.')+'</p>'+
      '<section class="gap"><h3>'+t('Por atender','To handle')+' ('+nuevas.length+')</h3><div class="daygrid smallgap">'+(nuevas.map(tarjetaC).join('')||'<p class="muted">'+t('Nada pendiente.','Nothing pending.')+'</p>')+'</div></section>'+
      (viejas.length?'<section class="gap"><h3>'+t('Atendidas','Handled')+' ('+viejas.length+')</h3><div class="daygrid smallgap">'+viejas.slice(0,30).map(tarjetaC).join('')+'</div></section>':'');
  }
  function vincularConsultas(){
    app.querySelectorAll('[data-cons]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await rpc('bo_admin_consulta_estado',{p_id:b.dataset.cons,p_estado:b.dataset.est});const c=cons.find(x=>x.id===b.dataset.cons);if(c)c.estado=b.dataset.est;nCons=cons.filter(x=>x.estado==='nueva').length;dibujar();}catch(e){BO.fallo(e);b.disabled=false;}});
  }
  function opiniones(){return '<h2>'+t('Opiniones del check-out','Checkout feedback')+'</h2><div class="daygrid gap">'+(db.opiniones.slice().reverse().map(o=>'<article class="daycard"><strong>'+esc(o.estrellas)+' / 5 · '+esc(o.nombre||o.codigo)+'</strong><p>'+esc(o.comentario||t('Sin comentario','No comment'))+'</p><small>'+esc(o.codigo)+' · '+esc(o.fecha||'')+'</small></article>').join('')||'<p>'+t('Aún no hay opiniones de salida.','No checkout feedback yet.')+'</p>')+'</div>';}
  function confirmarAccion(titulo,detalle,ejecutar){
    const d=modal(titulo,'<form class="stack"><p>'+esc(detalle)+'</p>'+aviso+'<button type="submit" class="btn">'+t('Confirmar acción','Confirm action')+'</button></form>');
    enviar(d.querySelector('form'),async()=>{await ejecutar();d.close();await cargar();});
  }

  /* Voluntarios: viven en el hostal sin pagar. Se guardan como reservas sin cobro con la nota VOLUNTARIO (igual que las crea Legión). */
  const TAREAS=[['recepcion',t('Recepción','Reception')],['limpieza',t('Limpieza','Cleaning')],['aseo',t('Aseo de baños','Bathrooms')],['cocina',t('Cocina','Kitchen')],['camas',t('Camas y lavandería','Beds & laundry')],['redes',t('Redes y fotos','Social & photos')],['jardin',t('Jardín','Garden')]];
  const esVol=r=>/^VOLUNTARIO/i.test(r.notas||'')||/\(voluntari[oa]\)/i.test(r.nombre||'');
  const volNombre=r=>String(r.nombre||'').replace(/\s*\(voluntari[oa]\)\s*/i,'').trim();
  function volDatos(r){const m=/VOLUNTARIO\s*·?\s*(.*)$/is.exec(r.notas||'');let d={};try{d=JSON.parse((/\{.*\}/s.exec(m?m[1]:'')||['{}'])[0]);}catch(e){}return {turno:d.turno||'',tareas:Array.isArray(d.tareas)?d.tareas:[],nota:d.nota||''};}
  const volNotas=d=>'VOLUNTARIO · no paga · salida abierta '+JSON.stringify({turno:d.turno||'',tareas:d.tareas||[],nota:d.nota||''});
  const CONDICIONES_ES='Hola! Te cuento cómo es el voluntariado en Buena Onda Hostel (Palomino):\n\n- Son 3 horas al día, en el turno que acordemos.\n- Te damos tu cama en el dormitorio compartido sin costo.\n- Por ahora no incluye desayuno, pero siempre compartimos algo: desayunos comunitarios y cocina compartida.\n- Tienes gratis las excursiones guiadas y los talleres de la semana.\n- Las tareas cambian según lo que el hostal necesite: recepción, limpieza, aseo, camas y apoyo general.\n\nSi te animas, dime qué día llegas y te guardo la cama. Buena onda!';
  function voluntarios(){
    const lista=db.reservas.filter(esVol).sort((a,b)=>a.llegada<b.llegada?-1:1);
    const activos=lista.filter(r=>activo(r)),idos=lista.filter(r=>!activo(r)&&r.estado!=='cancelada').reverse();
    const cond=db.config.voluntariado_es||CONDICIONES_ES;
    const tarjetaV=r=>{const d=volDatos(r),dias=Math.max(0,Math.round((Date.parse(hoy)-Date.parse(r.llegada))/864e5));
      return '<article class="daycard"><div class="titleline"><h3>'+esc(volNombre(r))+'</h3><span class="status s-'+esc(r.estado)+'">'+esc(estado(r.estado))+'</span></div><p>'+esc(habNombre(r))+((r.info||{}).cama?' · '+esc(r.info.cama):'')+'</p><small>'+t('Desde','Since')+' '+fecha(r.llegada,true)+(activo(r)?' · '+dias+' '+t('días','days'):' · '+t('salió','left')+' '+fecha(r.salida,true))+'</small>'+(d.turno?'<p><strong>'+t('Turno','Shift')+':</strong> '+esc(d.turno)+'</p>':'')+(d.tareas.length?'<p class="muted">'+d.tareas.map(k=>esc((TAREAS.find(x=>x[0]===k)||[k,k])[1])).join(' · ')+'</p>':'')+(d.nota?'<p class="muted">'+esc(d.nota)+'</p>':'')+'<div class="btnrow">'+(activo(r)?'<button class="soft" data-vol-editar="'+esc(r.codigo)+'">'+t('Editar','Edit')+'</button><button class="btn" data-vol-salio="'+esc(r.codigo)+'">'+t('Salió','Left')+'</button>':'')+(r.telefono?'<a class="textbtn" target="_blank" rel="noopener" href="'+BO.whatsapp(r.telefono,t('Hola ','Hi ')+volNombre(r)+'!')+'">WhatsApp</a>':'')+'</div></article>';};
    return '<div class="titleline"><h2>'+t('Voluntarios','Volunteers')+'</h2><button class="btn" data-vol-nuevo>'+ico('people')+t('Agregar voluntario','Add volunteer')+'</button></div>'
      +'<div class="stats"><div class="stat"><b>'+activos.length+'</b>'+t('En el hostal','In the hostel')+'</div><div class="stat"><b>'+activos.filter(r=>r.estado==='en_casa').length+'</b>'+t('Camas ocupadas por voluntarios','Beds used by volunteers')+'</div></div>'
      +'<section class="gap"><h3>'+t('En el hostal','In the hostel')+' ('+activos.length+')</h3><div class="daygrid smallgap">'+(activos.map(tarjetaV).join('')||'<p class="muted">'+t('No hay voluntarios ahora.','No volunteers right now.')+'</p>')+'</div></section>'
      +'<form class="pane stack gap" id="vol-condiciones"><h3>'+t('Condiciones del voluntariado','Volunteer terms')+'</h3><p class="muted">'+t('Este es el mensaje que le mandas a quien quiera ser voluntario. Edítalo y guárdalo; el botón lo abre en WhatsApp listo para enviar.','This is the message you send to anyone who wants to volunteer. Edit and save it; the button opens it in WhatsApp ready to send.')+'</p>'+area(t('Mensaje','Message'),'voluntariado_es',cond)+aviso+'<div class="btnrow"><button type="submit" class="soft">'+t('Guardar mensaje','Save message')+'</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(cond)+'">'+t('Enviar por WhatsApp','Send on WhatsApp')+'</a></div></form>'
      +(idos.length?'<section class="gap"><h3>'+t('Ya se fueron','Already left')+' ('+idos.length+')</h3><div class="daygrid smallgap">'+idos.slice(0,20).map(tarjetaV).join('')+'</div></section>':'');
  }
  function formVoluntario(r){
    const d=r?volDatos(r):{turno:'',tareas:[],nota:''};
    const camas=db.habitaciones.filter(h=>h.activa!==false&&(h.tipo==='cama'||(r&&h.id===r.habitacion_id)));
    const dlg=modal(r?t('Editar voluntario','Edit volunteer'):t('Agregar voluntario','Add volunteer'),'<form class="stack"><div class="fields">'+campo(t('Nombre','Name'),'nombre','text',r?volNombre(r):'')+campo(t('WhatsApp (opcional)','WhatsApp (optional)'),'telefono','tel',r?.telefono||'','')+opciones(t('Dormitorio','Dorm'),'habitacion',camas.map(h=>[h.id,texto(h,'nombre')]),r?.habitacion_id||(camas[0]||{}).id)+campo(t('Cama (opcional)','Bed (optional)'),'cama','text',(r?.info||{}).cama||'','placeholder="'+t('Ej: Cama 3 arriba','E.g. Bed 3 top')+'"')+campo(t('Llegó el','Arrived on'),'llegada','date',r?.llegada||hoy)+campo(t('Turno','Shift'),'turno','text',d.turno,'placeholder="'+t('Ej: 8:00 a 11:00','E.g. 8:00 to 11:00')+'"')+'</div><fieldset class="stack"><legend>'+t('Tareas','Tasks')+'</legend><div class="btnrow">'+TAREAS.map(([k,l])=>'<label class="check"><input type="checkbox" name="tareas" value="'+k+'" '+(d.tareas.includes(k)?'checked':'')+'>'+esc(l)+'</label>').join('')+'</div></fieldset>'+area(t('Nota interna (opcional)','Internal note (optional)'),'nota',d.nota)+'<p class="muted">'+t('No paga y la salida queda abierta: cuando se vaya, toca Salió.','No charge and departure stays open: when they leave, tap Left.')+'</p>'+aviso+'<button type="submit" class="btn">'+t('Guardar voluntario','Save volunteer')+'</button></form>');
    enviar(dlg.querySelector('form'),async(v,f)=>{
      const tareas=new FormData(f).getAll('tareas'),nombre=v.nombre.trim();if(!nombre)throw new Error('fields');
      const p={p_habitacion:habitacion(v.habitacion).id,p_llegada:v.llegada,p_salida:r?.salida&&r.salida>hoy?r.salida:BO.sumar(hoy,60),p_cupos:1,p_nombre:nombre+' (voluntario)',p_telefono:v.telefono||'',p_correo:r?.correo||'',p_pais:r?.pais||'',p_idioma:r?.idioma||'es',p_hora_llegada:r?.hora_llegada||'',p_mascota:false,p_notas:volNotas({turno:v.turno,tareas,nota:v.nota}),origen:'otro',total:0,...(r?{}:{estado:'en_casa'})};
      if(r){p.p_codigo=r.codigo;p.id=r.id;}
      const res=await rpc('bo_admin_reserva',{p_datos:p});
      const id=res?.id||r?.id;
      if(id&&(v.cama||(r?.info||{}).cama))await rpc('bo_admin_info',{p_reserva:id,p_info:{...(r?.info||{}),cama:v.cama}});
      dlg.close();feedback=t('Voluntario guardado','Volunteer saved')+' · '+nombre;await cargar();
    });
  }
  function vincularVoluntarios(){
    if(vista!=='voluntarios')return;
    app.querySelector('[data-vol-nuevo]')?.addEventListener('click',()=>formVoluntario());
    app.querySelectorAll('[data-vol-editar]').forEach(b=>b.onclick=()=>formVoluntario(db.reservas.find(r=>r.codigo===b.dataset.volEditar)));
    app.querySelectorAll('[data-vol-salio]').forEach(b=>b.onclick=()=>{const r=db.reservas.find(x=>x.codigo===b.dataset.volSalio);
      confirmarAccion(t('Salió','Left'),volNombre(r)+' · '+t('se libera su cama desde hoy','their bed is free from today'),async()=>{
        // La salida abierta se cierra en el día real en que se fue (si llegó hoy, queda una noche).
        const sal=hoy>r.llegada?hoy:BO.sumar(r.llegada,1);
        if(sal<r.salida)await rpc('bo_admin_reserva',{p_datos:{id:r.id,p_codigo:r.codigo,p_habitacion:r.habitacion_id,p_llegada:r.llegada,p_salida:sal,p_cupos:r.cupos||1,p_nombre:r.nombre,p_telefono:r.telefono||'',p_correo:r.correo||'',p_pais:r.pais||'',p_idioma:r.idioma||'es',p_hora_llegada:r.hora_llegada||'',p_mascota:false,p_notas:r.notas||'',origen:r.origen||'otro',total:0}});
        if(r.estado!=='en_casa')await rpc('bo_admin_estado',{p_reserva:r.id,p_estado:'en_casa'});
        await rpc('bo_admin_estado',{p_reserva:r.id,p_estado:'salio'});
      });});
    enviar(app.querySelector('#vol-condiciones'),async v=>{await rpc('bo_admin_guardar',{p_config:{voluntariado_es:v.voluntariado_es},p_habitaciones:null});feedback=t('Mensaje guardado.','Message saved.');await cargar();});
  }
  function dibujar(){
    const tabs=[['hoy',t('Hoy','Today')],['calendario',t('Calendario','Calendar')],['reservas',t('Reservas','Bookings')],['voluntarios',t('Voluntarios','Volunteers')],['pedidos',t('Pedidos','Requests')+(nPed?' <span class="contador">'+nPed+'</span>':'')],['consultas',t('Consultas','Inquiries')+(nCons?' <span class="contador">'+nCons+'</span>':'')],['control',t('Control','Control')],['booking','Booking'],['ajustes',t('Ajustes','Settings')],['opiniones',t('Opiniones','Feedback')]];
    app.innerHTML='<section class="pagehead"><div class="wrap topline"><div><h1>'+t('Recepción','Reception')+'</h1><p>'+esc(sesion.nombre)+' · '+fecha(hoy)+(demo?t(' · Modo demo',' · Demo mode'):'')+'</p></div><button class="soft" id="salir">'+t('Cerrar sesión','Sign out')+'</button></div></section><section class="wrap content"><nav class="subnav">'+tabs.map(([k,s])=>'<button data-tab="'+k+'" class="tab '+(k===vista?'active':'')+'">'+s+'</button>').join('')+'</nav>'+(feedback?'<p class="feedback" role="status">'+esc(feedback)+'</p>':'')+({hoy:tablero,calendario,reservas,voluntarios,pedidos,consultas,booking,ajustes,opiniones,control:()=>'<div id="control"></div>'})[vista]()+'</section>';
    feedback='';app.querySelector('#salir').onclick=salir;
    app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{vista=b.dataset.tab;cargar().catch(e=>BO.fallo(e));});
    app.querySelectorAll('[data-record]').forEach(b=>b.onclick=()=>ficha(db.reservas.find(r=>r.codigo===b.dataset.record)));
    app.querySelectorAll('[data-manual]').forEach(b=>b.onclick=()=>manual());
    app.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>{const r=db.reservas.find(x=>x.codigo===b.dataset.code);confirmarAccion(b.textContent, r.nombre+' · '+r.codigo+' · '+estado(b.dataset.state),()=>rpc('bo_admin_estado',{p_reserva:r.id||r.codigo,p_estado:b.dataset.state}));});
    app.querySelector('[data-block]')?.addEventListener('click',bloqueo);
    app.querySelectorAll('[data-unblock]').forEach(b=>b.onclick=()=>confirmarAccion(t('Quitar bloqueo','Remove block'),t('Los cupos volverán a estar disponibles.','The spaces will become available again.'),()=>rpc('bo_admin_bloqueo',{p_habitacion:null,p_desde:null,p_hasta:null,p_cupos:null,p_nota:null,p_borrar_id:b.dataset.unblock})));
    app.querySelector('[data-csv]')?.addEventListener('click',csv);
    enviar(app.querySelector('#rango-cal'),async v=>{inicio=v.inicio;duracion=Number(v.duracion);await cargar();});
    enviar(app.querySelector('#filtros'),async v=>{if(v.hasta<v.desde)throw new Error('dates');desde=v.desde;hasta=v.hasta;buscar=v.buscar;await cargar();});
    vincularAjustes();vincularBooking();vincularPedidos();vincularConsultas();vincularVoluntarios();
    if(vista==='control')window.BOControl?.montar(app.querySelector('#control'),rpc).catch(e=>BO.fallo(e));
    app.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{vista=b.dataset.ir;cargar().catch(e=>BO.fallo(e));});
  }
  window.addEventListener('bo-lang',()=>db?dibujar():acceso(sesion?.cambiar_pin));
  cargar().catch(e=>BO.fallo(e));
})();
