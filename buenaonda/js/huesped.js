(() => {
  const {api,t,esc,ico,campo,opciones,area,aviso,enviar,texto,fecha,dinero}=BO,app=document.querySelector('#app');
  const q=new URLSearchParams(location.search);
  const agendaO={dia:0,apuntar:true,apuntados:new Set()};let enviado=false,pedidos=[],acceso=(()=>{if(q.get('c'))return {p_codigo:q.get('c'),p_tel4:q.get('t')||''};try{const u=JSON.parse(localStorage.getItem('bo.ultima')||'null');if(u&&u.salida>=BO.hoy())return {p_codigo:u.codigo,p_tel4:u.tel4};}catch(e){}return {p_codigo:'',p_tel4:''};})(),r,vista='resumen',resena=null;
  function entrada(){
    app.innerHTML='<section class="wrap auth-layout"><div><h1>'+t('Mi reserva','My booking')+'</h1><p>'+t('Consulta tu estancia con el código de reserva y los últimos cuatro dígitos de tu teléfono.','Find your stay with your booking code and the last four digits of your phone number.')+'</p><form class="stack">'+campo(t('Código de reserva','Booking code'),'codigo','text',acceso.p_codigo,'required autocapitalize="characters" placeholder="BO-…"')+campo(t('Últimos 4 dígitos del teléfono','Last 4 phone digits'),'tel4','text',acceso.p_tel4,'required maxlength="4" pattern="[0-9]{4}" inputmode="numeric"')+aviso+'<button type="submit" class="btn">'+t('Consultar reserva','Find booking')+ico('arrow')+'</button></form></div><img src="img/foto-44.webp" alt="'+t('Cabaña de palma en el jardín','Palm-roofed cabin in the garden')+'"></section>';
    enviar(app.querySelector('form'),async v=>{acceso={p_codigo:v.codigo.trim().toUpperCase(),p_tel4:v.tel4};await cargar();});
  }
  async function cargar(){r=await api('bo_mi_reserva',acceso);if(['confirmada','en_casa'].includes(r.estado))await cargarPedidos();dibujar();}
  const autorizado=()=>['confirmada','en_casa'].includes(r.estado);
  const puedeSalir=()=>['en_casa','salio'].includes(r.estado)&&BO.hoy()>=r.salida&&!r.checkout_hecho;
  function resumen(){
    return '<div class="shell stack"><div class="titleline"><h2>'+esc(texto(r.habitacion,'nombre'))+'</h2><span class="status s-'+esc(r.estado)+'">'+esc(BO.estado(r.estado))+'</span></div><p>'+fecha(r.llegada)+' – '+fecha(r.salida)+' · '+r.cupos+' '+t('huésped(es)','guest(s)')+'</p><p><strong>'+t('Total de la estancia','Stay total')+'</strong> '+dinero(r.total)+'</p>'+(r.estado==='pendiente'?'<p class="notice">'+t('Alan revisará la solicitud. Cuando la confirme podrás completar el registro y consultar la guía.','Alan will review your request. Once confirmed, you can register your guests and open the guide.')+'</p>':'')+(autorizado()?'<button class="btn" data-view="checkin">'+ico(r.checkin_hecho?'key':'people')+(r.checkin_hecho?t('Ver pase de llegada','View arrival pass'):t('Completar check-in','Complete check-in'))+'</button>':'')+(puedeSalir()?'<button class="soft" data-view="checkout">'+t('Hacer check-out','Check out')+'</button>':'')+'</div>';
  }
  const etiquetas=()=>({nombres:t('Nombres','Given names'),apellidos:t('Apellidos','Surnames'),tipo_documento:t('Tipo de documento','Document type'),numero_documento:t('Número de documento','Document number'),nacionalidad:t('Nacionalidad','Nationality'),fecha_nacimiento:t('Fecha de nacimiento','Date of birth'),pais_residencia:t('País de residencia','Country of residence'),ciudad_procedencia:t('Ciudad de procedencia','City travelling from'),ciudad_destino:t('Ciudad de destino','Destination city'),motivo_viaje:t('Motivo del viaje','Purpose of travel'),telefono:t('Teléfono con indicativo','Phone with country code'),correo:t('Correo','Email')});
  function formularioPersona(i){
    const labels=etiquetas(),old=r.huespedes?.[i]||{},docs=[['CC',t('Cédula de ciudadanía (CC)','Colombian national ID (CC)')],['CE',t('Cédula de extranjería (CE)','Foreign resident ID (CE)')],['Pasaporte',t('Pasaporte','Passport')],['PEP/PPT','PEP/PPT'],['Otro',t('Otro','Other')]];
    return '<fieldset><legend>'+t('Huésped','Guest')+' '+(i+1)+'</legend><div class="fields">'+BO.campos.map(k=>{
      const key=k+'_'+i,value=old[k]||'';
      if(k==='tipo_documento')return opciones(labels[k],key,[['',t('Seleccionar','Select')],...docs],value);
      let type='text',attr='required';if(k==='fecha_nacimiento'){type='date';attr+=' max="'+BO.hoy()+'"';}if(k==='telefono')type='tel';if(k==='correo')type='email';
      return campo(labels[k],key,type,value,attr);
    }).join('')+'</div></fieldset>';
  }
  function registro(){
    if(r.checkin_hecho){
      const url=new URL('admin/index.html',location.href);url.searchParams.set('c',r.codigo);
      const qr=qrcode(0,'M');qr.addData(url.href);qr.make();
      return '<div class="shell pass"><div aria-label="QR">'+qr.createSvgTag({cellSize:4,margin:16,scalable:true})+'</div><div><h2>'+t('Pase de llegada','Arrival pass')+'</h2><p class="smallgap">'+t('Muestra este QR o el código a Alan al llegar.','Show Alan this QR or code when you arrive.')+'</p><h3 class="gap">'+esc(r.codigo)+'</h3><p>'+esc(r.nombre)+' · '+fecha(r.llegada,true)+'</p></div></div>';
    }
    return '<form id="registro" class="shell stack"><div><h2>'+t('Check-in en línea','Online check-in')+'</h2><p class="smallgap">'+t('Completa los datos tal como aparecen en el documento de cada huésped.','Enter each guest’s details as shown on their identity document.')+'</p></div>'+Array.from({length:r.cupos},(_,i)=>formularioPersona(i)).join('')+campo(t('Hora estimada de llegada','Estimated arrival time'),'hora','time',r.hora_llegada||'16:00')+'<div class="notice"><strong>'+t('Normas de la casa','House rules')+'</strong><p>'+esc(texto(r.guia,'normas'))+'</p></div><label class="check"><input type="checkbox" required>'+t('Acepto las normas de la casa.','I accept the house rules.')+'</label>'+campo(t('Nombre completo como firma','Full name as signature'),'firma')+aviso+'<button type="submit" class="btn">'+t('Guardar y ver mi pase','Save and view my pass')+ico('arrow')+'</button></form>';
  }
  function miEstadia(){
    const g=r.guia||{},i=r.info||{};
    if(!r.checkin_hecho)return '<div class="notice estadia-bloq">'+ico('lock')+'<div><strong>'+t('Haz tu check-in para ver tu cama y la clave del wifi','Complete check-in to see your bed and Wi-Fi password')+'</strong><p>'+t('Toma dos minutos desde la pestaña Check-in.','It takes two minutes from the Check-in tab.')+'</p><button class="btn" data-view="checkin">Check-in</button></div></div>';
    const fila=(k,s,v,copiar)=>v?'<div class="estadia-dato">'+ico(k)+'<div><small>'+s+'</small><b>'+esc(v)+'</b></div>'+(copiar?'<button type="button" class="soft" data-copiar="'+esc(v)+'">'+t('Copiar','Copy')+'</button>':'')+'</div>':'';
    return '<section class="estadia"><h2>'+t('Tu estadía','Your stay')+'</h2><div class="estadia-grid">'+fila('bed',t('Habitación','Room'),texto(r.habitacion,'nombre'))+fila('bed',t('Tu cama','Your bed'),i.cama)+fila('lock',t('Casillero','Locker'),i.casillero)+fila('key',t('Clave del candado','Padlock code'),i.candado,true)+fila('wifi',t('Red wifi','Wi-Fi network'),g.wifi_red)+fila('wifi',t('Clave wifi','Wi-Fi password'),g.wifi_clave,true)+fila('calendar',t('Check-out','Checkout'),fecha(r.salida)+' · '+t('hasta las ','until ')+(g.checkout_hasta||'11:00'))+'</div>'+(i.nota?'<p class="notice">'+esc(i.nota)+'</p>':'')+'</section>';
  }
  function guia(){
    const g=r.guia||{},cards=[
      ['wifi','Wi-Fi',g.wifi_red?esc(g.wifi_red)+'<br>'+t('Clave','Password')+' · '+esc(g.wifi_clave):t('Pregunta en recepción.','Ask at reception.')],
      ['clock',t('Horarios','Hours'),'Check-in · '+esc(g.checkin_desde)+' – '+esc(g.checkin_hasta)+'<br>Check-out · '+esc(g.checkout_desde)+' – '+esc(g.checkout_hasta)],
      ['kitchen',t('Desayuno y cocina','Breakfast and kitchen'),t('Desayuno: $15.000 COP. La cocina compartida está a disposición de los huéspedes.','Breakfast: COP 15,000. The shared kitchen is available for guests.')],
      ['pet',t('Mascotas y equipaje','Pets and luggage'),t('Las mascotas se alojan gratis. Pide a recepción que te guarde el equipaje.','Pets stay for free. Ask reception to store your luggage.')],
      ['wave',t('Tours','Tours'),t('Tubing, surf, cabalgata, flamencos, pueblos indígenas, buceo y más. La playa está a nueve minutos a pie. Reserva tu tour en recepción.','Tubing, surfing, horse riding, flamingos, indigenous villages, diving and more. The beach is a nine-minute walk. Book your tour at reception.')],
      ['sun',t('Servicios','Services'),t('Lavadora: $18.000.','Washing machine: COP 18,000.')],
      ['car',t('Transporte','Transport'),t('Mototaxi (Devis)','Motorbike taxi (Devis)')+': <a class="textbtn" href="https://wa.me/573024083562">+57 302 408 3562</a><br>TukTuk (Alex): <a class="textbtn" href="https://wa.me/573011948427">+57 301 194 8427</a>'],
      ['key',t('Llaves y objetos prestados','Keys and borrowed items'),t('Llave perdida: $20.000 por llave. Candado perdido: $30.000. Cargador perdido o dañado: $80.000.','Lost key: COP 20,000 per key. Lost padlock: COP 30,000. Lost or damaged charger: COP 80,000.')],
      ['leaf',t('Normas de la casa','House rules'),esc(texto(g,'normas'))],
      ['mail',t('Contactos y emergencias','Contacts and emergencies'),esc(texto(g,'emergencia'))+'<br><a class="textbtn" href="tel:123">123</a><br><a class="textbtn" href="mailto:buenaondahostal@gmail.com">'+t('Correo de recepción','Reception email')+'</a>'+(g.whatsapp?' <a class="textbtn" href="'+BO.whatsapp(g.whatsapp,r.codigo)+'">WhatsApp</a>':'')]
    ];
    return '<div class="stack">'+miEstadia()+'<section class="shell">'+BO.horario(g.actividades||[],agendaO)+'<p class="error agenda-error" role="alert" hidden></p></section><div><h2>'+t('Guía del huésped','Guest guide')+'</h2><p class="smallgap">'+esc(texto(g,'guia'))+'</p></div><div class="guide-grid">'+cards.map(([k,s,v])=>'<article class="guide-card">'+ico(k)+'<h3>'+s+'</h3><p>'+v+'</p></article>').join('')+'</div></div>';
  }
  function pedir(){
    const hoy=BO.hoy(),min=r.llegada>hoy?r.llegada:hoy;
    const lista=pedidos.length?'<div class="daygrid smallgap">'+pedidos.map(p=>'<article class="daycard"><div class="titleline"><h3>'+esc(BO.servicio(p.servicio))+(p.cantidad>1?' x'+p.cantidad:'')+'</h3><span class="status s-'+(p.estado==='listo'?'confirmada':p.estado==='cancelado'?'cancelada':'pendiente')+'">'+(p.estado==='listo'?t('Listo','Ready'):p.estado==='cancelado'?t('Cancelado','Cancelled'):t('Recibido','Received'))+'</span></div><small>'+fecha(String(p.fecha).slice(0,10),true)+(p.hora?' · '+esc(p.hora):'')+(p.precio?' · '+dinero(p.precio):' · '+t('Precio en recepción','Price at reception'))+'</small>'+(p.detalle?'<p>'+esc(p.detalle)+'</p>':'')+'</article>').join('')+'</div>':'<p class="muted">'+t('Aún no has pedido nada.','No requests yet.')+'</p>';
    return '<div class="stack"><form id="pedido" class="shell stack"><div><h2>'+t('Pedir a recepción','Ask reception')+'</h2><p class="muted">'+t('Desayuno, lavadora, tours o transporte. Alan lo ve al instante y se paga en el hostal.','Breakfast, laundry, tours or transport. Alan sees it right away and you pay at the hostel.')+'</p></div><div class="fields">'
      +opciones(t('¿Qué necesitas?','What do you need?'),'servicio',BO.servicios.map(x=>[x[0],(BO.lang==='es'?x[1]:x[2])+(x[3]?' · '+dinero(x[3]):'')]))
      +campo(t('Fecha','Date'),'fecha','date',min,'required min="'+min+'" max="'+r.salida+'"')
      +campo(t('Hora (opcional)','Time (optional)'),'hora','time','','')
      +campo(t('Cantidad','Quantity'),'cantidad','number','1','required min="1" max="20"')
      +area(t('Detalle (opcional)','Details (optional)'),'detalle')+'</div>'+aviso+''+(enviado?'<p class="notice" role="status">'+t('Pedido enviado. Alan ya lo tiene en recepción.','Request sent. Alan already has it at reception.')+'</p>':'')+'<button type="submit" class="btn">'+t('Enviar pedido','Send request')+'</button></form><section class="gap"><h3>'+t('Mis pedidos','My requests')+'</h3>'+lista+'</section></div>';
  }
  async function cargarPedidos(){try{pedidos=await api('bo_mis_pedidos',acceso)||[];}catch(e){pedidos=[];}}
  function salida(){
    if(r.checkout_hecho){
      const links=Object.entries(resena||{}).filter(([,url])=>BO.enlace(url));
      return '<div class="shell stack"><h2>'+t('Salida registrada','Checkout complete')+'</h2><p>'+t('Gracias por compartir tu experiencia con Alan.','Thank you for sharing your experience with Alan.')+'</p><div class="inline">'+links.map(([k,url])=>'<a class="soft" href="'+BO.enlace(url)+'" target="_blank" rel="noopener">'+t('Opinar en ','Review on ')+(k==='google'?'Google':'Booking')+'</a>').join('')+'</div></div>';
    }
    if(!puedeSalir())return '<div class="shell"><h2>Check-out</h2><p class="gap">'+t('Se habilita desde el ','Available from ')+fecha(r.salida)+t(', con la llegada registrada en recepción.',', after reception has marked you as arrived.')+'</p></div>';
    const tareas=[[ 'Devolví la llave y el candado (si falta: llave $20.000, candado $30.000)','I returned the key and padlock (if missing: key COP 20,000, padlock COP 30,000)'],['Dejé las toallas','I left the towels'],['Revisé el casillero','I checked my locker'],['Devolví el cargador prestado y recogí los míos (perdido o dañado: $80.000)','I returned the borrowed charger and packed mine (lost or damaged: COP 80,000)']];
    return '<form id="salida" class="shell stack"><h2>'+t('Check-out digital','Digital checkout')+'</h2><p class="notice">'+t('Saldo informativo','Balance information')+' · '+dinero(r.saldo??r.total)+'<br>'+t('Verifica con recepción los pagos realizados.','Confirm any payments with reception.')+'</p><fieldset><legend>'+t('Antes de salir','Before you leave')+'</legend>'+tareas.map(x=>'<label class="check"><input type="checkbox" required>'+t(...x)+'</label>').join('')+'</fieldset><fieldset><legend>'+t('¿Cómo estuvo tu estancia?','How was your stay?')+'</legend><div class="stars">'+[1,2,3,4,5].map(i=>'<label><input type="radio" name="estrellas" value="'+i+'" required><span>'+i+ico('star')+'</span></label>').join('')+'</div></fieldset>'+area(t('Comentario para Alan','Feedback for Alan'),'comentario')+aviso+'<button type="submit" class="btn">'+t('Registrar mi salida','Complete checkout')+'</button></form>';
  }
  function dibujar(){
    const tabs=[['resumen',t('Mi estancia','My stay')],...(autorizado()?[['checkin',r.checkin_hecho?t('Pase de llegada','Arrival pass'):'Check-in'],['guia',t('Guía','Guide')],['pedir',t('Pedir','Order')]]:[]),...(['confirmada','en_casa','salio'].includes(r.estado)?[['checkout','Check-out']]:[])];
    if(!tabs.some(x=>x[0]===vista))vista='resumen';
    app.innerHTML='<section class="pagehead"><div class="wrap topline"><div><h1>'+t('Mi reserva','My booking')+'</h1><p>'+esc(r.nombre)+' · '+esc(r.codigo)+'</p></div><button id="otra" class="soft">'+t('Otra reserva','Another booking')+'</button></div></section><section class="wrap content"><nav class="subnav">'+tabs.map(([k,s])=>'<button class="tab '+(vista===k?'active':'')+'" data-view="'+k+'">'+s+'</button>').join('')+'</nav><div id="detalle">'+({resumen,checkin:registro,guia,pedir,checkout:salida})[vista]()+'</div></section>';
    app.querySelector('#otra').onclick=()=>{r=null;vista='resumen';resena=null;acceso={p_codigo:'',p_tel4:''};try{localStorage.removeItem('bo.ultima')}catch(e){}history.replaceState(null,'',location.pathname);entrada();};
    app.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{vista=b.dataset.view;enviado=false;dibujar();});
    enviar(app.querySelector('#registro'),async v=>{const personas=Array.from({length:r.cupos},(_,i)=>Object.fromEntries(BO.campos.map(k=>[k,v[k+'_'+i]])));await api('bo_checkin',{...acceso,p_huespedes:personas,p_hora_llegada:v.hora,p_firma:v.firma});await cargar();window.scrollTo(0,0);});
    if(vista==='guia'){BO.vincularHorario(app.querySelector('#detalle'),(r.guia||{}).actividades||[],agendaO,async(id,f)=>{await api('bo_pedir',{...acceso,p_servicio:'actividad',p_fecha:f,p_hora:null,p_cantidad:r.cupos||1,p_detalle:id});await cargarPedidos();});
      app.querySelectorAll('[data-copiar]').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copiar);b.textContent=t('Copiado','Copied');}catch(e){}});}
    enviar(app.querySelector('#pedido'),async (v,f)=>{await api('bo_pedir',{...acceso,p_servicio:v.servicio,p_fecha:v.fecha,p_hora:v.hora||null,p_cantidad:Number(v.cantidad),p_detalle:v.detalle||null});await cargarPedidos();enviado=true;dibujar();});
    enviar(app.querySelector('#salida'),async v=>{const estrellas=Number(v.estrellas),res=await api('bo_checkout',{...acceso,p_estrellas:estrellas,p_comentario:v.comentario});resena=estrellas>=4?res.resena:null;await cargar();});
  }
  window.addEventListener('bo-lang',()=>r?dibujar():entrada());entrada();
  if(acceso.p_codigo && acceso.p_tel4)cargar().catch(e=>BO.fallo(e,app.querySelector('[role=alert]')));
})();
