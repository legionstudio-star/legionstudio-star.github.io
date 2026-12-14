(() => {
  const A=window.BO,base=document.body.dataset.base||'',page=document.body.dataset.page;
  const lang=sessionStorage.getItem('bo.lang')||((navigator.language||'es').startsWith('es')?'es':'en');
  const t=(es,en)=>A.lang==='es'?es:en;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',prev:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
    pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    bed:'<path d="M3 19V6m18 13V9M3 16h18M4 9h6v4H4zm7 1h7c2 0 3 1 3 4H3"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m0-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    wave:'<path d="M2 9q3 4 6 0t6 0 8 0M2 15q3 4 6 0t6 0 8 0"/>',star:'<path d="m12 3 2.6 5.7 6.3.8-4.6 4.5 1.2 6.3L12 17.1l-5.5 3.2 1.2-6.3L3 9.5l6.4-.8Z"/>',
    key:'<circle cx="8" cy="9" r="5"/><path d="m12 12 8 8 2-2m-5-1 2-2"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    wifi:'<path d="M2 8a17 17 0 0 1 20 0M5 12a12 12 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
    kitchen:'<path d="M4 3v5c0 4 6 4 6 0V3M7 3v18M19 3c-4 3-5 8-3 10h3m0-10v18"/>',
    pet:'<path d="M6 15c3-6 9-6 12 0 3 7-4 3-6 3s-9 4-6-3Z"/><circle cx="4" cy="10" r="1.5"/><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="20" cy="10" r="1.5"/>',
    leaf:'<path d="M4 19C-1 9 8 4 21 3c0 11-4 19-14 15m-4 3L16 8"/>',bag:'<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M8 7V4h8v3m-8 4v6m8-6v6"/>',
    car:'<path d="m3 13 2-7h14l2 7v5H3zm0 0h18M6 18v2m12-2v2m-12-5h2m8 0h2"/>',
    check:'<path d="m4 12 5 5L20 6"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
    ig:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".7"/>',camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',book:'<path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1Zm10 1v14"/>'
  };
  const ico=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[k]||paths.sun)+'</svg>';
  const estado=k=>({pendiente:t('Pendiente','Pending'),confirmada:t('Confirmada','Confirmed'),en_casa:t('En casa','In house'),salio:t('Salió','Checked out'),cancelada:t('Cancelada','Cancelled'),no_llego:t('No llegó','No-show')})[k]||k;
  function cabecera(){
    document.documentElement.lang=A.lang;document.title=({home:t('Reservar','Book a stay'),guest:t('Mi reserva','My booking'),admin:t('Recepción','Reception')})[page]+' | Buena Onda Hostel';
    const nav='<a href="'+base+'index.html#habitaciones">'+t('Habitaciones','Rooms')+'</a><a href="'+base+'index.html#hostal">'+t('El hostal','The hostel')+'</a><a href="'+base+'index.html#ubicacion">'+t('Ubicación','Location')+'</a>';
    document.querySelector('header').innerHTML='<div class="wrap top"><a class="brand" href="'+base+'index.html"><img src="'+base+'img/marca.webp" alt="Buena Onda Hostel"></a><nav class="desk">'+nav+'</nav><div class="utilities"><button class="lang" id="lang" aria-label="'+t('Switch to English','Cambiar a español')+'">'+ico('globe')+' '+A.lang.toUpperCase()+ico('down')+'</button><a class="portal" href="'+base+'mi-reserva.html">'+ico('key')+t('Mi reserva','My booking')+'</a><details class="mobile-menu"><summary aria-label="'+t('Menú','Menu')+'">'+ico('menu')+'</summary><nav>'+nav+'</nav></details></div></div>';
    document.querySelector('#lang').onclick=()=>{A.lang=A.lang==='es'?'en':'es';sessionStorage.setItem('bo.lang',A.lang);cabecera();window.dispatchEvent(new Event('bo-lang'));};
    document.querySelectorAll('.mobile-menu a').forEach(a=>a.onclick=()=>a.closest('details').open=false);
    document.querySelector('footer').innerHTML='<div class="wrap foot"><img src="'+base+'img/logo.webp" alt="Buena Onda Hostel"><div><strong>Buena Onda Hostel</strong><p>Calle 6 #3a-23, Palomino, La Guajira<br>RNT 237716</p></div><div class="footlinks"><a href="https://www.instagram.com/buenaondahostel/">'+ico('ig')+' @buenaondahostel</a><a href="mailto:buenaondahostal@gmail.com">'+ico('mail')+' buenaondahostal@gmail.com</a><a href="'+base+'admin/index.html">'+ico('key')+' '+t('Recepción','Reception')+'</a></div></div>';
  }
  const mensajes={dates:['Revisa las fechas. La salida debe ser posterior a la llegada.','Check your dates. Departure must be after arrival.'],capacity:['Revisa la habitación y el número de huéspedes.','Check the room and number of guests.'],availability:['Ya no hay suficientes cupos para esas noches. Prueba otras fechas.','There are not enough spaces for those nights. Try other dates.'],fields:['Revisa los datos obligatorios.','Check the required details.'],credentials:['Revisa el código y los últimos cuatro dígitos del teléfono.','Check the booking code and last four phone digits.'],login:['Revisa tu usuario y PIN.','Check your username and PIN.'],auth:['La sesión venció. Vuelve a entrar.','Your session expired. Please sign in again.'],pin:['Elige un PIN distinto de 4 a 12 dígitos.','Choose a different PIN of 4 to 12 digits.'],state:['El estado de la reserva ya no permite esta acción.','The booking status no longer allows this action.'],checkout:['La salida digital se habilita desde el día de salida.','Digital checkout opens on departure day.'],registered:['Hay huéspedes o bloqueos asociados. Revisa las reservas antes de cambiar la capacidad.','Guests or blocks are linked to this room. Review bookings before changing capacity.'],missing:['La reserva no aparece. Actualiza el panel.','Booking unavailable. Refresh reception.']};
  const msg=e=>mensajes[e.message]?t(...mensajes[e.message]):/ \/ /.test(e.message||'')?t(...e.message.split(' / ')):t('No pudimos completar la solicitud. Revisa los datos y vuelve a intentar.','We could not complete the request. Check your details and try again.');
  function fallo(e,node){if(e.message==='auth'&&page==='admin')window.dispatchEvent(new Event('bo-auth'));const el=node||document.querySelector('#alert');el.hidden=false;el.textContent=msg(e);el.focus?.();}
  function enviar(form,fn){
    if(!form)return;form.onsubmit=async e=>{e.preventDefault();const btn=e.submitter||form.querySelector('[type=submit]');if(btn?.disabled)return;
      const err=form.querySelector('[role=alert]')||document.querySelector('#alert');err.hidden=true;if(btn)btn.disabled=true;
      try{await fn(Object.fromEntries(new FormData(form)),form);}catch(e){fallo(e,err);}finally{if(btn)btn.disabled=false;}
    };
  }
  const aviso='<p class="error" role="alert" tabindex="-1" hidden></p>';
  function campo(label,key,type='text',value='',attrs='required'){return '<label>'+esc(label)+'<input type="'+type+'" name="'+esc(key)+'" value="'+esc(value)+'" '+attrs+'></label>';}
  function opciones(label,key,arr,value='',attrs='required'){return '<label>'+esc(label)+'<select name="'+esc(key)+'" '+attrs+'>'+arr.map(([v,s])=>'<option value="'+esc(v)+'" '+(String(value)===String(v)?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>';}
  const area=(label,k,v='')=>'<label class="wide">'+esc(label)+'<textarea name="'+k+'" rows="3">'+esc(v)+'</textarea></label>';
  const dinero=n=>new Intl.NumberFormat(A.lang==='es'?'es-CO':'en-US',{maximumFractionDigits:0}).format(n)+' COP';
  const fecha=(d,short=false)=>new Intl.DateTimeFormat(A.lang==='es'?'es-CO':'en-GB',{day:'numeric',month:short?'short':'long',...(short?{}:{year:'numeric'}),timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
  function imagen(f,mini=false){
    if(/^https:\/\//i.test(f))return esc(f);
    if(!/^[\w.-]+\.webp$/.test(f))f='foto-28.webp';
    return base+'img/'+esc(mini?f.replace('.webp','-sm.webp'):f);
  }
  const texto=(x,k)=>x?.[k+'_'+A.lang]||x?.[k+'_es']||'';
  const enlace=url=>{try{const u=new URL(url);return /^https?:$/.test(u.protocol)?esc(u.href):'';}catch{return '';}};
  const whatsapp=(num,mensaje)=>'https://wa.me/'+String(num).replace(/\D/g,'')+'?text='+encodeURIComponent(mensaje);
  function descargar(nombre,contenido,tipo){const u=URL.createObjectURL(new Blob([contenido],{type:tipo}));const a=document.createElement('a');a.href=u;a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);}
  function modal(titulo,html){
    const d=document.querySelector('dialog');d.innerHTML='<div class="dialogtop"><h2 id="modal-label">'+esc(titulo)+'</h2><button class="circle close" aria-label="'+t('Cerrar','Close')+'">'+ico('close')+'</button></div>'+html;
    d.querySelector('.close').onclick=()=>d.close();if(!d.open)d.showModal();d.scrollTop=0;return d;
  }
  const servicios=[['desayuno','Desayuno','Breakfast',15000],['bicicleta_dia','Bicicleta por día','Bike, full day',25000],['bicicleta_2h','Bicicleta por 2 horas','Bike, 2 hours',10000],['lavadora','Lavadora','Washing machine',18000],['tour_tubing','Tour de tubing','Tubing tour',null],['tour_surf','Clase de surf','Surf lesson',null],['tour_cabalgata','Cabalgata','Horse riding',null],['tour_flamencos','Tour de flamencos','Flamingo tour',null],['tour_indigenas','Pueblos indígenas','Indigenous villages',null],['tour_buceo','Buceo','Diving',null],['mototaxi','Mototaxi','Motorbike taxi',null],['tuktuk','TukTuk','TukTuk',null],['otro','Otro pedido','Other request',null]];
  const servicio=k=>{const x=servicios.find(s=>s[0]===k);return x?(A.lang==='es'?x[1]:x[2]):k;};
  Object.assign(A,{servicios,servicio,lang,base,t,esc,ico,estado,cabecera,msg,fallo,enviar,aviso,campo,opciones,area,dinero,fecha,imagen,texto,enlace,whatsapp,descargar,modal});
  cabecera();
})();
