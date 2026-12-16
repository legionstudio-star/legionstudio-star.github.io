(() => {
  const {api,t,esc,ico,fecha,dinero,campo,opciones,area,aviso,enviar,imagen,texto,modal}=BO;
  const app=document.querySelector('#app'), hoy=BO.hoy();
  let datos, disp=[],turno=0,slide=0,seleccion={a:hoy,b:BO.sumar(hoy,1),n:1};
  {const q=new URLSearchParams(location.search),qa=q.get('a'),qb=q.get('b'),qn=Number(q.get('n'));if(/^\d{4}-\d{2}-\d{2}$/.test(qa||'')&&/^\d{4}-\d{2}-\d{2}$/.test(qb||'')&&qa>=hoy&&qb>qa){seleccion={a:qa,b:qb,n:qn>0&&qn<20?qn:1};history.replaceState(null,'',location.pathname);window.__boIrHab=true;}}
  const diapos=[28,54,21], titulos=()=>[t('Cabañas de bambú','Bamboo cabins'),t('Sala de hamacas','Hammock lounge'),t('Patio del hostal','Hostel courtyard')];
  const lugar='Buena Onda Hostel, Calle 6 #3a-23, Palomino, La Guajira, Colombia';
  const mapa='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lugar);
  function portada(){
    return '<section class="hero"><picture><source media="(max-width:600px)" srcset="img/foto-'+diapos[slide]+'-sm.webp"><img src="img/foto-'+diapos[slide]+'.webp" alt="'+titulos()[slide]+'" fetchpriority="high"></picture><div class="shade"></div><div class="wrap heroin"><div class="hero-copy"><span class="place">'+ico('pin')+'Palomino, La Guajira</span><h1>'+t('Quédate en<br><em>Palomino.</em>','Stay in<br><em>Palomino.</em>')+'</h1><p>'+t('Cabañas de bambú, hamacas en el jardín y la playa a nueve minutos a pie.','Bamboo cabins, garden hammocks and the beach just a nine-minute walk away.')+'</p>'+(desde()?'<a class="hero-desde" href="#buscar"><span>'+t('Desde','From')+'</span><b>'+BO.dinero(desde())+'</b><span>'+t('por noche · pagas al llegar','per night · pay on arrival')+'</span></a>':'')+'</div><div class="slider"><span aria-live="polite">'+titulos()[slide]+'</span>'+['prev','next'].map(k=>'<button data-slide="'+k+'" class="circle" aria-label="'+(k==='prev'?t('Foto anterior','Previous photo'):t('Foto siguiente','Next photo'))+'">'+ico(k)+'</button>').join('')+'</div></div></section>';
  }
  function buscador(){
    const {a,b,n}=seleccion;
    return '<form id="buscar" class="search wrap"><label><span>'+ico('calendar')+t('Llegada','Arrival')+'</span><input name="a" type="date" required min="'+hoy+'" value="'+a+'"></label><label><span>'+ico('calendar')+t('Salida','Departure')+'</span><input name="b" type="date" required min="'+BO.sumar(a,1)+'" value="'+b+'"></label><label><span>'+ico('people')+t('Huéspedes','Guests')+'</span><input name="n" type="number" required min="1" step="1" value="'+n+'"></label><button type="submit" class="btn">'+t('Buscar fechas','Search dates')+ico('arrow')+'</button>'+aviso+'</form><div class="wrap quick"><span>'+ico('check')+t('Reserva directa','Direct booking')+'</span><span>'+ico('key')+t('Paga al llegar','Pay on arrival')+'</span></div>';
  }
  function fotos(h){return h.fotos?.length?h.fotos:['foto-28.webp'];}
  function tarjetas(){
    const {n,a,b}=seleccion,c=datos.config;
    return '<div class="sectionhead"><div><h2>'+t('Habitaciones','Rooms')+'</h2><p>'+t('Elige tu espacio para las noches del ','Choose your space for ')+fecha(a,true)+' – '+fecha(b,true)+'.</p></div><span>'+n+' '+t(n===1?'huésped':'huéspedes',n===1?'guest':'guests')+'</span></div><div class="roomgrid">'+datos.habitaciones.map((h,i)=>{
      const filas=disp.filter(d=>String(d.habitacion_id)===String(h.id)&&String(d.fecha).slice(0,10)>=a&&String(d.fecha).slice(0,10)<b),libres=filas.length===BO.dias(a,b)?Math.min(...filas.map(d=>d.libres)):0;
      const privada=h.tipo==='privada',ok=n<=h.capacidad && libres>=(privada?1:n),f=fotos(h),unidad=privada?t('Habitación privada','Private room'):t('Cama en dormitorio','Dorm bed');
      const lectura=privada?(libres?t('Habitación disponible','Room available'):t('Habitación ocupada','Room occupied')):libres+' '+t(libres===1?'cama libre':'camas libres',libres===1?'bed available':'beds available');
      const aprox=['usd','eur'].filter(k=>Number(c[k])>0).map(k=>' ≈ '+(h.precio/c[k]).toFixed(0)+' '+k.toUpperCase()).join('');
      return '<article class="room"><button class="room-photo" data-gallery="'+i+'" aria-label="'+esc(t('Ver fotos de ','View photos of ')+texto(h,'nombre'))+'"><img loading="lazy" src="'+imagen(f[0],true)+'" alt="'+esc(texto(h,'nombre'))+'"><span class="photo-tag">'+ico('bed')+unidad+'</span><span class="photo-count">'+ico('camera')+f.length+'</span></button><div class="room-body"><h3>'+esc(texto(h,'nombre'))+'</h3><p>'+esc(texto(h,'desc'))+'</p><span class="roometa '+(ok?'':'empty')+'">'+lectura+'</span><div class="room-bottom"><span class="price">'+dinero(h.precio)+'</span><small>'+t('por ','per ')+(privada?t('habitación','room'):t('cama','bed'))+t(' y noche',' per night')+esc(aprox)+'</small><button class="btn" data-book="'+i+'" '+(ok?'':'disabled')+'>'+(ok?t('Reservar','Book'):t('Sin cupo para el grupo','Unavailable for this group'))+(ok?ico('arrow'):'')+'</button></div></div></article>';
    }).join('')+'</div>';
  }
  function resto(){
    const c=datos.config;
    const servicios=[['kitchen','Desayuno $15.000','Breakfast COP 15,000'],['wave','Tours: tubing, surf, cabalgata, flamencos, pueblos indígenas, buceo','Tours: tubing, surfing, horse riding, flamingos, indigenous villages, diving'],['check','Lavadora $18.000','Washing machine COP 18,000'],['car','Mototaxi y TukTuk de confianza','Trusted motorbike taxi and TukTuk'],['wifi','Wifi','Wi-Fi'],['kitchen','Cocina compartida','Shared kitchen'],['leaf','Jardín y terraza','Garden and terrace'],['bed','Salón común','Shared lounge'],['car','Parqueadero gratis','Free parking'],['pet','Mascotas gratis','Pets stay free'],['bag','Guardaequipaje','Luggage storage'],['people','Habitaciones familiares','Family rooms']];
    return '<section class="section wrap" id="actividades">'+BO.horario(c.actividades||[],agendaO)+'</section><section class="host section" id="hostal"><div class="wrap"><div class="split story"><img class="storypic" src="img/foto-54.webp" loading="lazy" alt="'+t('Hamacas y sofás de la sala común','Hammocks and sofas in the common room')+'"><div><h2>'+t('La vida en el hostal','Life at the hostel')+'</h2><p>'+t('Alan te recibe entre cabañas de bambú y techos de palma. En la cocina se cruzan viajeros, en el jardín suele aparecer el gato y en la sala siempre hay una hamaca.','Alan welcomes you to palm-roofed bamboo cabins. Meet fellow travellers in the kitchen, look out for the resident cat in the garden, or settle into a hammock in the lounge.')+'</p></div></div><div class="amenities">'+servicios.map(([k,es,en])=>'<div class="amenity">'+ico(k)+t(es,en)+'</div>').join('')+'</div></div></section><section class="section wrap"><div class="sectionhead"><h2>'+t('Lo que cuentan los viajeros','What travellers say')+'</h2></div><div class="reviewgrid"><div class="review"><b>'+t('8,6','8.6')+'</b> / 10<h3>'+t('Fabuloso','Fabulous')+'</h3><small>Booking.com · 58 '+t('opiniones','reviews')+'</small><p class="smallgap">'+t('Ubicación 9,4 · Personal 9,0 · Calidad-precio 9,0 · Google 4,3','Location 9.4 · Staff 9.0 · Value 9.0 · Google 4.3')+'</p></div><div class="review">'+ico('wave')+'<blockquote>“'+t('Te transporta a otro mundo.','It takes you to another world.')+'”</blockquote><small>Maryale · Booking.com</small></div><div class="review">'+ico('leaf')+'<blockquote>“'+t('Fuimos a la Quebrada Valencia con otros huéspedes y la pasamos súper.','We went to Quebrada Valencia with other guests and had a great time.')+'”</blockquote><small>Vitale · Booking.com</small></div></div></section><section id="ubicacion" class="location section"><div class="wrap split"><div><h2>'+t('Encuéntranos en Palomino','Find us in Palomino')+'</h2><p>Calle 6 #3a-23, Palomino, La Guajira.<br>'+t('Junto a la entrada principal de la playa.','By the main entrance to the beach.')+'</p><a class="soft" href="'+mapa+'" target="_blank" rel="noopener">'+ico('pin')+t('Cómo llegar','Get directions')+'</a></div><iframe loading="lazy" title="'+t('Mapa del hostal en Palomino','Hostel map in Palomino')+'" src="https://maps.google.com/maps?q='+encodeURIComponent(lugar)+'&output=embed"></iframe></div></section><section class="section host"><div class="wrap split"><h2>'+t('Antes de llegar','Before you arrive')+'</h2><div><p><strong>Check-in</strong> '+esc(c.checkin_desde)+' – '+esc(c.checkin_hasta)+'<br><strong>Check-out</strong> '+esc(c.checkout_desde)+' – '+esc(c.checkout_hasta)+'</p><p class="smallgap">'+esc(texto(c,'normas'))+'</p>'+(c.whatsapp?'<a class="textbtn" href="'+BO.whatsapp(c.whatsapp,t('Hola, tengo una pregunta sobre el hostal.','Hi, I have a question about the hostel.'))+'">WhatsApp</a>':'')+'</div></div></section>';
  }
  function galeria(i,j=0){
    const h=datos.habitaciones[i],arr=fotos(h),d=modal(texto(h,'nombre'),'<img class="gallery-img" src="'+imagen(arr[j])+'" alt="'+esc(texto(h,'nombre'))+'"><div class="btnrow gallery-controls"><button class="circle anterior" aria-label="'+t('Anterior','Previous')+'">'+ico('prev')+'</button><span>'+(j+1)+' / '+arr.length+'</span><button class="circle siguiente" aria-label="'+t('Siguiente','Next')+'">'+ico('next')+'</button></div>');
    d.querySelector('.anterior').onclick=()=>galeria(i,(j-1+arr.length)%arr.length);d.querySelector('.siguiente').onclick=()=>galeria(i,(j+1)%arr.length);
  }
  function reservar(i){
    const h=datos.habitaciones[i],{a,b,n}=seleccion,total=h.precio*BO.dias(a,b)*(h.tipo==='privada'?1:n);
    const d=modal(t('Solicitar reserva','Request booking'),'<p class="summarybox"><strong>'+esc(texto(h,'nombre'))+'</strong><br>'+fecha(a,true)+' – '+fecha(b,true)+' · '+n+' '+t('huésped(es)','guest(s)')+'<br><small class="muted">'+BO.dias(a,b)+' '+t(BO.dias(a,b)===1?'noche':'noches',BO.dias(a,b)===1?'night':'nights')+' × '+dinero(h.precio)+(h.tipo==='privada'?'':' × '+n+' '+t(n===1?'cama':'camas',n===1?'bed':'beds'))+'</small><br>'+t('Total al llegar','Total on arrival')+' · '+dinero(total)+'</p><form class="stack"><div class="fields">'+campo(t('Nombre completo','Full name'),'nombre','text','','required autocomplete="name"')+campo(t('País de residencia','Country of residence'),'pais','text','','required list="bo-paises" autocomplete="country-name"')+BO.listaPaises()+BO.selectorIndicativo()+campo(t('Número de WhatsApp','WhatsApp number'),'telefono','tel','','required inputmode="tel" maxlength="24" autocomplete="tel-national"')+campo(t('Correo','Email'),'correo','email','','required autocomplete="email"')+campo(t('Hora estimada de llegada','Estimated arrival time'),'hora','time','16:00')+opciones(t('¿Vienes con mascota?','Bringing a pet?'),'mascota',[['no','No'],['si',t('Sí','Yes')]])+area(t('Notas (opcional)','Notes (optional)'),'notas')+'</div><p class="muted">'+t('Alan confirmará tu solicitud. Pagarás en el hostal.','Alan will confirm your request. You will pay at the hostel.')+'</p>'+aviso+'<button type="submit" class="btn">'+t('Solicitar reserva','Request booking')+ico('arrow')+'</button></form>');
    BO.vincularIndicativo(d.querySelector('form'));
    {const f=d.querySelector('form'),hr=f.elements.hora,c=datos.config,nota=document.createElement('small');nota.className='muted';hr?.closest('label')?.appendChild(nota);
      const ver=()=>{const v=hr.value,de=(c.checkin_desde||'').slice(0,5),ha=(c.checkin_hasta||'').slice(0,5);nota.textContent=!v||!de||!ha?'':(v<de||v>ha)?t('Fuera del horario de check-in ('+de+' – '+ha+'). Alan lo tendrá en cuenta.','Outside check-in hours ('+de+' – '+ha+'). Alan will take it into account.'):t('Check-in de '+de+' a '+ha,'Check-in '+de+' – '+ha);};
      hr?.addEventListener('input',ver);ver();}
    enviar(d.querySelector('form'),async v=>{
      const tel=BO.telefonoIntl(v.indicativo==='otro'?v.indicativo_otro:v.indicativo,v.telefono);
      const r=await api('bo_reservar',{p_habitacion:h.id,p_llegada:a,p_salida:b,p_cupos:n,p_nombre:v.nombre,p_telefono:tel,p_correo:v.correo,p_pais:v.pais,p_idioma:BO.lang,p_hora_llegada:v.hora,p_mascota:v.mascota==='si',p_notas:v.notas});
      const exito=modal(t('Solicitud recibida','Request received'),'<div class="stack"><p>'+t('Guarda tu código. Alan revisará tu solicitud.','Keep your code. Alan will review your request.')+'</p><div class="summarybox"><strong class="display" style="font-size:32px">'+esc(r.codigo)+'</strong><p>'+t('Pendiente · Pago al llegar','Pending · Pay on arrival')+' · '+dinero(r.total)+'</p><button type="button" class="textbtn" id="copiar">'+t('Copiar código','Copy code')+'</button></div><a class="btn" href="mi-reserva.html?c='+encodeURIComponent(r.codigo)+'&t='+encodeURIComponent(tel.slice(-4))+'">'+t('Mi reserva','My booking')+ico('arrow')+'</a><button class="soft" id="ics">'+ico('calendar')+t('Agregar a mi calendario','Add to my calendar')+'</button></div>');
      try{localStorage.setItem('bo.ultima',JSON.stringify({codigo:r.codigo,tel4:tel.slice(-4),llegada:a,salida:b}))}catch(e){}
      exito.querySelector('#copiar').onclick=e=>{navigator.clipboard?.writeText(r.codigo).then(()=>{e.target.textContent=t('Copiado','Copied');});};
      exito.querySelector('#ics').onclick=()=>{const compact=x=>x.replace(/-/g,'');BO.descargar(r.codigo+'.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Buena Onda Hostel//Reservas//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+r.codigo+'@buenaonda','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:'+compact(a),'DTEND;VALUE=DATE:'+compact(b),'SUMMARY:Buena Onda Hostel - '+r.codigo,'LOCATION:Palomino\\, La Guajira','STATUS:TENTATIVE','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar;charset=utf-8');};
      await disponibilidad(seleccion);
    });
  }
  const agendaO={dia:0};
  const desde=()=>{const ps=(datos?.habitaciones||[]).filter(h=>h.activa!==false&&h.precio>0).map(h=>Number(h.precio));return ps.length?Math.min(...ps):0;};
  function barra(){
    let b=document.querySelector('.barra-reserva');
    if(!b){b=document.createElement('div');b.className='barra-reserva';document.body.appendChild(b);
      b.addEventListener('click',e=>{if(e.target.closest('button')){const f=document.querySelector('#buscar');f?.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>f?.elements.a?.focus({preventScroll:true}),500);}});
      const ver=()=>{const f=document.querySelector('#buscar'),h=document.querySelector('#habitaciones');if(!f||!h)return;const fr=f.getBoundingClientRect(),hr=h.getBoundingClientRect();const on=fr.bottom<0&&!(hr.top<innerHeight&&hr.bottom>0);b.classList.toggle('on',on);document.body.classList.toggle('con-barra',on);};
      addEventListener('scroll',ver,{passive:true});addEventListener('resize',ver);}
    b.innerHTML='<div><small>'+t('Desde','From')+'</small><b>'+BO.dinero(desde())+'</b><small>'+t('por noche','per night')+'</small></div><button type="button" class="btn">'+t('Ver fechas','Check dates')+'</button>';
  }
  function dibujar(){
    app.innerHTML=portada()+buscador()+'<section class="wrap section" id="habitaciones">'+tarjetas()+'</section>'+resto();
    if(desde())barra();
    try{const u=JSON.parse(localStorage.getItem('bo.ultima')||'null');if(u&&u.salida>=BO.hoy()){const el=document.createElement('a');el.className='soft wrap';el.style.cssText='display:flex;margin:12px auto;justify-content:center';el.href='mi-reserva.html?c='+encodeURIComponent(u.codigo)+'&t='+encodeURIComponent(u.tel4);el.textContent=t('Tienes una reserva ('+u.codigo+'). Ver mi reserva','You have a booking ('+u.codigo+'). View my booking');app.prepend(el);}}catch(e){}
    BO.vincularHorario(app.querySelector('#actividades'),datos.config.actividades||[],agendaO);
    app.onclick=e=>{
      const s=e.target.closest('[data-slide]'),g=e.target.closest('[data-gallery]'),b=e.target.closest('[data-book]');
      if(s){slide=(slide+(s.dataset.slide==='next'?1:diapos.length-1))%diapos.length;const h=app.querySelector('.hero');h.outerHTML=portada();app.querySelector('[data-slide="'+s.dataset.slide+'"]').focus({preventScroll:true});}
      if(g)galeria(Number(g.dataset.gallery));if(b)reservar(Number(b.dataset.book));
    };
    const form=app.querySelector('#buscar');
    form.elements.a.onchange=()=>{if(!form.elements.a.value)return;const min=BO.sumar(form.elements.a.value,1);form.elements.b.min=min;if(form.elements.b.value<min)form.elements.b.value=min;};
    enviar(form,async v=>{await disponibilidad({a:v.a,b:v.b,n:Number(v.n)});document.querySelector('#habitaciones').scrollIntoView();});
  }
  async function disponibilidad(s){const id=++turno, res=await api('bo_disponibilidad',{p_desde:s.a,p_hasta:s.b});if(id!==turno)return;disp=res;seleccion=s;const sec=document.querySelector('#habitaciones');if(sec)sec.innerHTML=tarjetas();}
  async function iniciar(){
    // Pinta al instante con lo guardado de la visita anterior y actualiza en paralelo.
    const K='bo.cache.publico';let pintado=false;
    try{const c=JSON.parse(localStorage.getItem(K)||'null');if(c&&c.datos&&c.disp&&c.a===seleccion.a&&c.b===seleccion.b){datos=c.datos;disp=c.disp;dibujar();pintado=true;}}catch(e){}
    const id=++turno;const [d,r]=await Promise.all([api('bo_publico'),api('bo_disponibilidad',{p_desde:seleccion.a,p_hasta:seleccion.b})]);
    d.habitaciones.sort((a,b)=>a.orden-b.orden);
    try{localStorage.setItem(K,JSON.stringify({datos:d,disp:r,a:seleccion.a,b:seleccion.b}));}catch(e){}
    if(id!==turno)return;
    const igual=pintado&&JSON.stringify(d)===JSON.stringify(datos)&&JSON.stringify(r)===JSON.stringify(disp);
    datos=d;disp=r;if(!igual)dibujar();
    if(window.__boIrHab){window.__boIrHab=false;setTimeout(()=>document.querySelector('#habitaciones')?.scrollIntoView({behavior:'smooth'}),400);}
  }
  window.addEventListener('bo-lang',()=>datos&&dibujar());iniciar().catch(e=>BO.fallo(e));
})();
