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
    document.querySelector('header').innerHTML='<div class="wrap top"><a class="brand" href="'+base+'index.html"><img src="'+base+'img/marca.webp?v=27dic" alt="Buena Onda Hostel"></a><nav class="desk">'+nav+'</nav><div class="utilities"><button class="lang" id="lang" aria-label="'+t('Switch to English','Cambiar a español')+'">'+ico('globe')+' '+A.lang.toUpperCase()+ico('down')+'</button><a class="portal" href="'+base+'mi-reserva.html">'+ico('key')+t('Mi reserva','My booking')+'</a><details class="mobile-menu"><summary aria-label="'+t('Menú','Menu')+'">'+ico('menu')+'</summary><nav>'+nav+'</nav></details></div></div>';
    document.querySelector('#lang').onclick=()=>{A.lang=A.lang==='es'?'en':'es';sessionStorage.setItem('bo.lang',A.lang);cabecera();window.dispatchEvent(new Event('bo-lang'));};
    document.querySelectorAll('header nav a').forEach(a=>a.onclick=e=>{const d=a.closest('details');if(d)d.open=false;const el=document.getElementById(a.hash.slice(1));if(el){e.preventDefault();el.scrollIntoView({behavior:'smooth',block:'start'});history.replaceState(null,'',a.hash);}});
    document.querySelector('footer').innerHTML='<div class="wrap foot"><img src="'+base+'img/logo.webp?v=27dic" alt="Buena Onda Hostel"><div><strong>Buena Onda Hostel</strong><p>Calle 6 #3a-23, Palomino, La Guajira<br>RNT 237716</p></div><div class="footlinks"><a href="https://www.instagram.com/buenaondahostel/">'+ico('ig')+' @buenaondahostel</a><a href="mailto:buenaondahostal@gmail.com">'+ico('mail')+' buenaondahostal@gmail.com</a><a href="'+base+'admin/index.html">'+ico('key')+' '+t('Recepción','Reception')+'</a></div></div>';
  }
  const mensajes={dates:['Revisa las fechas. La salida debe ser posterior a la llegada.','Check your dates. Departure must be after arrival.'],capacity:['Revisa la habitación y el número de huéspedes.','Check the room and number of guests.'],availability:['Ya no hay suficientes cupos para esas noches. Prueba otras fechas.','There are not enough spaces for those nights. Try other dates.'],fields:['Revisa los datos obligatorios.','Check the required details.'],credentials:['Revisa el código y los últimos cuatro dígitos del teléfono.','Check the booking code and last four phone digits.'],login:['Revisa tu usuario y PIN.','Check your username and PIN.'],auth:['La sesión venció. Vuelve a entrar.','Your session expired. Please sign in again.'],pin:['Elige un PIN distinto de 4 a 12 dígitos.','Choose a different PIN of 4 to 12 digits.'],state:['El estado de la reserva ya no permite esta acción.','The booking status no longer allows this action.'],checkout:['La salida digital se habilita desde el día de salida.','Digital checkout opens on departure day.'],registered:['Hay huéspedes o bloqueos asociados. Revisa las reservas antes de cambiar la capacidad.','Guests or blocks are linked to this room. Review bookings before changing capacity.'],missing:['La reserva no aparece. Actualiza el panel.','Booking unavailable. Refresh reception.']};
  const msg=e=>mensajes[e.message]?t(...mensajes[e.message]):/ \/ /.test(e.message||'')?t(...e.message.split(' / ')):t('No pudimos completar la solicitud. Revisa los datos y vuelve a intentar.','We could not complete the request. Check your details and try again.');
  // Selector de país para el WhatsApp (región del navegador preseleccionada; "Otro" abre un campo libre).
  const PAISES=[['CO','Colombia','Colombia','57'],['AR','Argentina','Argentina','54'],['CL','Chile','Chile','56'],['MX','México','Mexico','52'],['PE','Perú','Peru','51'],['EC','Ecuador','Ecuador','593'],['VE','Venezuela','Venezuela','58'],['BR','Brasil','Brazil','55'],['UY','Uruguay','Uruguay','598'],['PY','Paraguay','Paraguay','595'],['BO','Bolivia','Bolivia','591'],['CR','Costa Rica','Costa Rica','506'],['PA','Panamá','Panama','507'],['GT','Guatemala','Guatemala','502'],['SV','El Salvador','El Salvador','503'],['HN','Honduras','Honduras','504'],['NI','Nicaragua','Nicaragua','505'],['DO','Rep. Dominicana','Dominican Rep.','1'],['PR','Puerto Rico','Puerto Rico','1'],['CU','Cuba','Cuba','53'],['US','Estados Unidos','United States','1'],['CA','Canadá','Canada','1'],['ES','España','Spain','34'],['FR','Francia','France','33'],['DE','Alemania','Germany','49'],['IT','Italia','Italy','39'],['GB','Reino Unido','United Kingdom','44'],['IE','Irlanda','Ireland','353'],['NL','Países Bajos','Netherlands','31'],['BE','Bélgica','Belgium','32'],['CH','Suiza','Switzerland','41'],['AT','Austria','Austria','43'],['PT','Portugal','Portugal','351'],['SE','Suecia','Sweden','46'],['NO','Noruega','Norway','47'],['DK','Dinamarca','Denmark','45'],['FI','Finlandia','Finland','358'],['PL','Polonia','Poland','48'],['CZ','Rep. Checa','Czechia','420'],['HU','Hungría','Hungary','36'],['GR','Grecia','Greece','30'],['RU','Rusia','Russia','7'],['UA','Ucrania','Ukraine','380'],['TR','Turquía','Türkiye','90'],['IL','Israel','Israel','972'],['ZA','Sudáfrica','South Africa','27'],['AU','Australia','Australia','61'],['NZ','Nueva Zelanda','New Zealand','64'],['JP','Japón','Japan','81'],['KR','Corea del Sur','South Korea','82'],['CN','China','China','86'],['IN','India','India','91']];
  function listaPaises(){return '<datalist id="bo-paises">'+PAISES.map(p=>'<option value="'+esc(A.lang==='es'?p[1]:p[2])+'">').join('')+'</datalist>';}
  function regionNavegador(){const ls=[...(navigator.languages||[]),navigator.language||''];for(const l of ls){const m=/-([A-Z]{2})$/i.exec(l);if(m&&PAISES.some(p=>p[0]===m[1].toUpperCase()))return m[1].toUpperCase();}return 'CO';}
  function selectorIndicativo(){const r=regionNavegador(),orden=[...PAISES].sort((x,y)=>x[0]==='CO'?-1:y[0]==='CO'?1:(A.lang==='es'?x[1]:x[2]).localeCompare(A.lang==='es'?y[1]:y[2]));
    return '<label>'+esc(t('País del WhatsApp','WhatsApp country'))+'<select name="indicativo" required autocomplete="tel-country-code">'+orden.map(p=>'<option value="'+p[3]+'" data-iso="'+p[0]+'" data-pais="'+esc(A.lang==='es'?p[1]:p[2])+'"'+(p[0]===r?' selected':'')+'>'+esc(A.lang==='es'?p[1]:p[2])+' (+'+p[3]+')</option>').join('')+'<option value="otro">'+esc(t('Otro país…','Other country…'))+'</option></select></label><label data-otro hidden>'+esc(t('Indicativo','Calling code'))+'<input type="tel" name="indicativo_otro" inputmode="tel" maxlength="6" placeholder="+977"></label>';}
  const DOMINIOS={'gmial.com':'gmail.com','gmai.com':'gmail.com','gmail.co':'gmail.com','gamil.com':'gmail.com','gmal.com':'gmail.com','gmail.con':'gmail.com','hotmial.com':'hotmail.com','hotmai.com':'hotmail.com','hotmail.co':'hotmail.com','hotmal.com':'hotmail.com','outlok.com':'outlook.com','outlook.co':'outlook.com','yaho.com':'yahoo.com','yahoo.co':'yahoo.com','icloud.co':'icloud.com','iclod.com':'icloud.com'};
  function vincularIndicativo(form){if(!form)return;const sel=form.querySelector('select[name=indicativo]'),otro=form.querySelector('[data-otro]'),inp=otro?.querySelector('input'),pais=form.querySelector('input[name=pais]'),num=form.querySelector('input[name=telefono]'),mail=form.querySelector('input[name=correo]');if(!sel)return;
    const KEY='bo.contacto';let g={};try{g=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
    for(const k of ['nombre','pais','telefono','correo','indicativo_otro']){const el=form.elements[k];if(el&&!el.value&&g[k])el.value=g[k];}
    if(g.indicativo&&[...sel.options].some(o=>o.value===g.indicativo))sel.value=g.indicativo;
    let tocado=!!g.pais;pais?.addEventListener('input',()=>{tocado=true;});
    const vista=document.createElement('small');vista.className='muted';vista.setAttribute('aria-live','polite');num?.closest('label')?.appendChild(vista);
    const pista=document.createElement('small');pista.className='muted';mail?.closest('label')?.appendChild(pista);
    const verTel=ev=>{if(!num.value.trim()){vista.textContent='';return}try{const tel=telefonoIntl(sel.value==='otro'?inp.value:sel.value,num.value);vista.textContent=t('Te escribiremos a ','We will message you at ')+tel;vista.style.color='';}catch(e){vista.textContent=ev&&ev.type==='blur'?msg(e):'';vista.style.color='#9b2c1f';}};
    const verMail=()=>{const m=/^([^@\s]+)@([^@\s]+)$/.exec(mail.value.trim().toLowerCase()),bien=m&&DOMINIOS[m[2]];pista.innerHTML='';if(bien){const b=document.createElement('button');b.type='button';b.className='textbtn';b.textContent=t('¿Quisiste decir ','Did you mean ')+m[1]+'@'+bien+'?';b.onclick=()=>{mail.value=m[1]+'@'+bien;pista.innerHTML='';};pista.appendChild(b);}};
    const act=()=>{const o=sel.selectedOptions[0],es=sel.value==='otro';otro.hidden=!es;inp.required=es;if(pais&&!tocado&&o?.dataset.pais)pais.value=o.dataset.pais;verTel();};
    sel.addEventListener('change',act);num?.addEventListener('input',verTel);num?.addEventListener('blur',verTel);inp?.addEventListener('input',verTel);mail?.addEventListener('input',verMail);act();verMail();
    const guardar=()=>{try{localStorage.setItem(KEY,JSON.stringify({nombre:form.elements.nombre?.value,pais:pais?.value,indicativo:sel.value,indicativo_otro:inp?.value,telefono:num?.value,correo:mail?.value}))}catch(e){}};form.addEventListener('input',guardar);form.addEventListener('change',guardar);}
  // Teléfono internacional: acepta +, 00, espacios, guiones, puntos y paréntesis; si el número ya trae indicativo (+ o 00) se usa tal cual.
  function telefonoIntl(ind,num){
    const n=String(num||'').trim(),dn=n.replace(/\D/g,'');let full;
    if(/^\+/.test(n))full=dn;else if(/^00/.test(dn))full=dn.slice(2);
    else{let di=String(ind||'').replace(/\D/g,'');if(di.startsWith('00'))di=di.slice(2);
      if(!di||di.length>4)throw new Error('Escribe el indicativo de tu país, por ejemplo +1, +44 o +49. / Enter your country calling code, for example +1, +44 or +49.');
      let local=dn;if(local.startsWith(di)&&local.length-di.length>=7)local=local.slice(di.length);
      if(di!=='39')local=local.replace(/^0+/,'');full=di+local;}
    if(/^57/.test(full)&&!/^573\d{9}$/.test(full))throw new Error('El celular colombiano tiene 10 dígitos y empieza por 3. Si tu número es de otro país, cámbialo en «País del WhatsApp». / Colombian mobiles have 10 digits starting with 3. If your number is from another country, change it in «WhatsApp country».');
    if(/^1/.test(full)&&full.length!==11)throw new Error('Los números de Estados Unidos y Canadá tienen 10 dígitos después del +1. / US and Canada numbers have 10 digits after +1.');
    if(full.length<8||full.length>15)throw new Error('Revisa tu número de WhatsApp: escribe el indicativo y el número completo. / Check your WhatsApp number: enter your country code and full number.');
    return '+'+full;
  }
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

  /* Reseñas: Google abre directo el formulario de opinión; Booking solo deja opinar a quien reservó por Booking (le llega un correo tras la salida). */
  const RESENA={google:'https://www.google.com/maps/place/data=!4m3!3m2!1s0x8ef4b5007fdcdaa3:0xd05bf1d684fd4a7e!12e1',googleVer:'https://www.google.com/maps/place/data=!4m3!3m2!1s0x8ef4b5007fdcdaa3:0xd05bf1d684fd4a7e!9m1!1b1',booking:'https://secure.booking.com/myreservations.html',bookingVer:'https://www.booking.com/hotel/co/hostal-amp-dormitorio-buena-onda.html#tab-reviews'};
  function bloqueResena(deBooking){
    const g='<a class="btn" href="'+RESENA.google+'" target="_blank" rel="noopener">'+ico('star')+t('Opinar en Google','Review us on Google')+'</a>';
    const b='<a class="soft" href="'+RESENA.booking+'" target="_blank" rel="noopener">'+t('Opinar en Booking','Review on Booking')+'</a>';
    return '<section class="shell resena-box"><h3>'+t('Ayúdanos con tu reseña','Help us with a review')+'</h3><p class="smallgap">'+t('Somos un hostal pequeño y cada opinión nos ayuda a que más viajeros nos encuentren. Te toma un minuto.','We are a small hostel and every review helps more travellers find us. It takes one minute.')+'</p>'
      +'<div class="resena-pasos"><div><b>1 · Google</b><p>'+t('Toca el botón, elige las estrellas y cuenta en una frase qué te gustó.','Tap the button, pick the stars and tell us in one line what you liked.')+'</p>'+g+'</div>'
      +'<div'+(deBooking?' class="resena-destacada"':'')+'><b>2 · Booking</b><p>'+(deBooking?t('Reservaste por Booking: después de tu salida te llega un correo de Booking para calificar. Ábrelo o entra a la app en Reservas y toca “Escribir un comentario”.','You booked on Booking: after checkout Booking emails you to rate your stay. Open it, or go to Bookings in the app and tap “Write a review”.'):t('Si reservaste por Booking, después de tu salida te llega un correo para calificar. También lo encuentras en la app, en Reservas.','If you booked on Booking, you will get an email after checkout to rate your stay. You can also find it in the app, under Bookings.'))+'</p>'+b+'</div></div></section>';
  }
  function mensajeResena(r){
    const n=String(r.nombre||'').replace(/\s*\(.*?\)\s*/g,' ').trim().split(' ')[0]||'';
    const bk=r.origen==='booking',en=r.idioma==='en';
    return en
      ?'Hi '+n+'! Thank you for staying at Buena Onda Hostel in Palomino. If you enjoyed it, a short review helps us a lot:\n\nGoogle (1 minute): '+RESENA.google+(bk?'\n\nBooking: you will get an email from Booking to rate your stay, or open the app > Bookings > Write a review.':'')+'\n\nSee you soon! Alan'
      :'¡Hola '+n+'! Gracias por quedarte en Buena Onda Hostel en Palomino. Si te gustó, una reseña corta nos ayuda muchísimo:\n\nGoogle (1 minuto): '+RESENA.google+(bk?'\n\nBooking: te llega un correo de Booking para calificar, o en la app > Reservas > Escribir un comentario.':'')+'\n\n¡Te esperamos de vuelta! Alan';
  }
  function modal(titulo,html){
    const d=document.querySelector('dialog');d.innerHTML='<div class="dialogtop"><h2 id="modal-label">'+esc(titulo)+'</h2><button class="circle close" aria-label="'+t('Cerrar','Close')+'">'+ico('close')+'</button></div>'+html;
    d.querySelector('.close').onclick=()=>d.close();if(!d.open)d.showModal();d.scrollTop=0;return d;
  }
  const servicios=[['desayuno','Desayuno','Breakfast',15000],['lavadora','Lavadora','Washing machine',18000],['tour_tubing','Tour de tubing','Tubing tour',null],['tour_surf','Clase de surf','Surf lesson',null],['tour_cabalgata','Cabalgata','Horse riding',null],['tour_flamencos','Tour de flamencos','Flamingo tour',null],['tour_indigenas','Pueblos indígenas','Indigenous villages',null],['tour_buceo','Buceo','Diving',null],['mototaxi','Mototaxi','Motorbike taxi',null],['tuktuk','TukTuk','TukTuk',null],['otro','Otro pedido','Other request',null]];
  const servicio=k=>{if(k==='actividad')return A.lang==='es'?'Actividad':'Activity';const x=servicios.find(s=>s[0]===k);return x?(A.lang==='es'?x[1]:x[2]):k;};

  /* Horario de actividades interactivo: días, ahora/próxima, cuenta regresiva, sorpréndeme y "me apunto". */
  const DIAS_ES=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'],DIAS_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  function minutosBogota(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).split(':');return Number(p[0])*60+Number(p[1]);}
  const aMin=h=>{const [a,b]=String(h||'0:0').split(':');return Number(a)*60+Number(b||0);};
  function horaBonita(h){const m=aMin(h),hh=Math.floor(m/60),mm=String(m%60).padStart(2,'0');return A.lang==='es'?((hh%12)||12)+':'+mm+(hh<12?' a. m.':' p. m.'):((hh%12)||12)+':'+mm+(hh<12?' am':' pm');}
  function horario(acts,o={}){
    const hoyStr=A.hoy(),dias=Array.from({length:7},(_,i)=>A.sumar(hoyStr,i)),sel=Math.min(6,Math.max(0,o.dia||0)),fechaSel=dias[sel];
    const wd=f=>new Date(f+'T12:00:00').getDay(),delDia=f=>(acts||[]).filter(a=>Number(a.dia)===7||Number(a.dia)===wd(f)).sort((a,b)=>aMin(a.hora)-aMin(b.hora));
    const lista=delDia(fechaSel),ahora=minutosBogota(),esHoy=sel===0;
    let proxima=esHoy?lista.find(a=>aMin(a.hora)>ahora):null;
    const precio=a=>a.precio===0||a.precio==='0'?t('Gratis','Free'):a.precio?dinero(Number(a.precio)):t('Precio en recepción','Ask at reception');
    const espera=m=>{const h=Math.floor(m/60),mm=m%60;return t('en ','in ')+(h?h+' h ':'')+(mm?mm+' min':'');};
    const items=lista.length?lista.map(a=>{const m=aMin(a.hora),enCurso=esHoy&&ahora>=m&&ahora<m+90,paso=esHoy&&ahora>=m+90,prox=proxima&&proxima.id===a.id;
      return '<li class="act'+(enCurso?' act-ahora':'')+(prox?' act-prox':'')+(paso?' act-paso':'')+'" data-act="'+esc(a.id)+'"><time>'+esc(horaBonita(a.hora))+'</time><span class="act-ico">'+ico(a.icono||'sun')+'</span><div class="act-txt"><div class="act-top"><h4>'+esc(A.lang==='es'?a.nombre_es:(a.nombre_en||a.nombre_es))+'</h4>'+(enCurso?'<span class="act-badge vivo">'+t('Ahora','Now')+'</span>':prox?'<span class="act-badge">'+espera(m-ahora)+'</span>':'')+'</div><p>'+esc(A.lang==='es'?a.desc_es:(a.desc_en||a.desc_es))+'</p><div class="act-pie"><span class="act-precio">'+precio(a)+'</span>'+(o.apuntar&&!paso?'<button type="button" class="act-btn" data-apunto="'+esc(a.id)+'" data-fecha="'+fechaSel+'">'+(o.apuntados&&o.apuntados.has(a.id+'|'+fechaSel)?t('Apuntado','You’re in'):t('Me apunto','Count me in'))+'</button>':'')+'</div></div></li>';}).join(''):'<li class="act-vacio">'+t('Día libre: hamaca, playa y río.','Free day: hammock, beach and river.')+'</li>';
    return '<div class="agenda" data-agenda><div class="agenda-head"><div><h2>'+esc(o.titulo||t('Agenda Buena Onda','Buena Onda schedule'))+'</h2><p class="muted">'+t('Toca un día y súmate. Todos son bienvenidos.','Pick a day and join in. Everyone is welcome.')+'</p></div><button type="button" class="act-sorpresa" data-sorpresa>'+ico('star')+t('Sorpréndeme','Surprise me')+'</button></div><div class="agenda-dias" role="tablist">'+dias.map((f,i)=>{const n=delDia(f).length,d=new Date(f+'T12:00:00');return '<button type="button" role="tab" aria-selected="'+(i===sel)+'" class="agenda-dia'+(i===sel?' activo':'')+'" data-dia="'+i+'"><small>'+(i===0?t('Hoy','Today'):i===1?t('Mañana','Tomorrow'):(A.lang==='es'?DIAS_ES:DIAS_EN)[d.getDay()])+'</small><b>'+d.getDate()+'</b><span class="puntos">'+'<i></i>'.repeat(Math.min(n,4))+'</span></button>';}).join('')+'</div><ol class="agenda-lista">'+items+'</ol></div>';
  }
  function vincularHorario(root,acts,o={},onApunto){
    const box=root&&root.querySelector('[data-agenda]');if(!box)return;
    const pintar=()=>{box.outerHTML=horario(acts,o);vincularHorario(root,acts,o,onApunto);};
    box.querySelectorAll('[data-dia]').forEach(b=>b.onclick=()=>{o.dia=Number(b.dataset.dia);pintar();root.querySelector('[data-dia="'+o.dia+'"]')?.focus({preventScroll:true});});
    box.querySelector('[data-sorpresa]').onclick=()=>{
      const cands=[];for(let i=0;i<7;i++){const f=A.sumar(A.hoy(),i),wd=new Date(f+'T12:00:00').getDay();(acts||[]).forEach(a=>{if((Number(a.dia)===7||Number(a.dia)===wd)&&!(i===0&&aMin(a.hora)+90<=minutosBogota()))cands.push([i,a.id]);});}
      if(!cands.length)return;const [d,id]=cands[Math.floor(Math.random()*cands.length)];o.dia=d;pintar();
      const el=root.querySelector('[data-act="'+CSS.escape(id)+'"]');if(el){el.classList.add('act-elegida');el.scrollIntoView({behavior:'smooth',block:'center'});}
    };
    box.querySelectorAll('[data-apunto]').forEach(b=>b.onclick=async()=>{if(!onApunto)return;b.disabled=true;try{await onApunto(b.dataset.apunto,b.dataset.fecha);(o.apuntados=o.apuntados||new Set()).add(b.dataset.apunto+'|'+b.dataset.fecha);b.textContent=t('Apuntado','You’re in');b.classList.add('ok');}catch(e){b.disabled=false;fallo(e,box.querySelector('.agenda-error')||undefined);}});
    clearInterval(box._t);const tick=setInterval(()=>{if(!document.body.contains(box)){clearInterval(tick);return;}if((o.dia||0)===0&&!document.hidden)pintar();},60000);box._t=tick;
  }
  Object.assign(A,{horario,vincularHorario,horaBonita,servicios,servicio,lang,base,t,esc,ico,estado,cabecera,msg,fallo,enviar,telefonoIntl,listaPaises,selectorIndicativo,vincularIndicativo,aviso,campo,opciones,area,dinero,fecha,imagen,texto,enlace,whatsapp,descargar,modal,RESENA,bloqueResena,mensajeResena});
  cabecera();
})();
