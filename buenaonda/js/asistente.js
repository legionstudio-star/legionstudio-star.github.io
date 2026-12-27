/* Asistente de IA de Buena Onda: Legión Quester responde con los datos reales del hostal
   (servidor de la oficina QHC) y le avisa a Alan por WhatsApp cuando alguien quiere reservar. */
(function(){
  const URL_CHAT='https://qhc.5-222-40-233.sslip.io/api/publico/buenaonda/chat';
  const K='bo.asistente';
  const lang=()=>(window.BO&&window.BO.lang)||'es';
  const t=(es,en)=>lang()==='es'?es:en;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const svg=p=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
  const IC={
    chat:svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    x:svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    send:svg('<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>'),
    nuevo:svg('<path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/>'),
    cal:svg('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>')
  };
  function rico(txt){
    let h=esc(txt);
    h=h.replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g,u=>'<a href="'+u+'" target="_blank" rel="noopener">'+(u.includes('booking.com')?'Booking':u.includes('google.com/maps')?'Google Maps':u.replace(/^https?:\/\//,'').slice(0,40))+'</a>');
    h=h.replace(/\+57[\s\d]{10,14}\d/g,n=>'<a href="https://wa.me/'+n.replace(/\D/g,'')+'" target="_blank" rel="noopener">'+n+'</a>');
    return h.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
  }
  const fechaCorta=f=>new Intl.DateTimeFormat(lang()==='es'?'es-CO':'en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(f+'T12:00:00Z'));
  function irFechas(f){
    const form=document.querySelector('#buscar');
    if(form&&form.elements.a){form.elements.a.value=f.llegada;form.elements.b.min=f.llegada;form.elements.b.value=f.salida;form.elements.n.value=f.personas||1;abierto=false;pintar();form.requestSubmit();return;}
    location.href='index.html?a='+f.llegada+'&b='+f.salida+'&n='+(f.personas||1);
  }
  let estado;try{estado=JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){}
  if(!estado)estado={sesion:Math.random().toString(36).slice(2)+Date.now().toString(36),mensajes:[]};
  const guardar=()=>{try{sessionStorage.setItem(K,JSON.stringify(estado))}catch(e){}};
  let abierto=false,ocupado=false,aviso=false;
  // Invitación suave una vez por sesión, a los 25 s, solo si no ha usado el chat.
  try{if(!sessionStorage.getItem('bo.asis.aviso')&&!estado.mensajes.length){setTimeout(()=>{if(abierto||estado.mensajes.length||document.getElementById('intro'))return;aviso=true;sessionStorage.setItem('bo.asis.aviso','1');pintar();setTimeout(()=>{if(aviso){aviso=false;pintar();}},12000);},25000);}}catch(e){}

  const raiz=document.createElement('div');raiz.className='asis';
  document.body.appendChild(raiz);

  function sugerencias(){return [t('¿Hay cupo para mis fechas?','Any beds for my dates?'),t('¿Cuánto vale una cama?','How much is a bed?'),t('¿Qué actividades hay hoy?','What’s on today?'),t('¿Cómo llego desde Santa Marta?','How do I get here from Santa Marta?')];}

  function pintar(){
    const lista=estado.mensajes.map((m,i)=>'<p class="asis-msg '+(m.role==='user'?'yo':'el')+'">'+(m.role==='user'?esc(m.content).replace(/\n/g,'<br>'):rico(m.content))+'</p>'+(m.fechas?'<button type="button" class="asis-fechas" data-i="'+i+'">'+IC.cal+t('Ver habitaciones del ','See rooms from ')+fechaCorta(m.fechas.llegada)+t(' al ',' to ')+fechaCorta(m.fechas.salida)+'</button>':'')).join('');
    const bienvenida='<p class="asis-msg el">'+t('Hola, soy Legión, el asistente de Buena Onda. Pregúntame por camas, precios, fechas o actividades. Si quieres, le aviso a Alan para que te escriba.','Hi, I’m Legión, Buena Onda’s assistant. Ask me about beds, prices, dates or activities. I can also let Alan know so he messages you.')+'</p>';
    raiz.innerHTML=
 (!abierto&&aviso?'<button type="button" class="asis-aviso">'+t('¿Dudas con tus fechas? Te respondo al instante.','Questions about your dates? I reply instantly.')+'</button>':'')+
      '<button class="asis-boton" type="button" aria-expanded="'+abierto+'" aria-controls="asis-panel">'+(abierto?IC.x:IC.chat)+'<span>'+(abierto?t('Cerrar','Close'):t('Pregúntale a Legión','Ask Legión'))+'</span></button>'+
      '<section class="asis-panel" id="asis-panel" role="dialog" aria-label="'+t('Asistente del hostal','Hostel assistant')+'" '+(abierto?'':'hidden')+'>'+
        '<header class="asis-cab"><img src="img/logo.webp?v=27dic" alt=""><div><b>Legión</b><small>'+t('Asistente de Buena Onda · responde al instante','Buena Onda assistant · instant replies')+'</small></div>'+(estado.mensajes.length?'<button type="button" class="asis-nuevo" aria-label="'+t('Nueva conversación','New conversation')+'" title="'+t('Nueva conversación','New conversation')+'">'+IC.nuevo+'</button>':'')+'<button type="button" class="asis-cerrar" aria-label="'+t('Cerrar','Close')+'">'+IC.x+'</button></header>'+
        '<div class="asis-lista" aria-live="polite">'+bienvenida+lista+(ocupado?'<p class="asis-msg el asis-escribe"><i></i><i></i><i></i></p>':'')+'</div>'+
        (estado.mensajes.length?'':'<div class="asis-sug">'+sugerencias().map(s=>'<button type="button">'+esc(s)+'</button>').join('')+'</div>')+
        '<form class="asis-form"><input name="m" maxlength="800" autocomplete="off" placeholder="'+t('Escribe tu pregunta','Type your question')+'" aria-label="'+t('Tu mensaje','Your message')+'"'+(ocupado?' disabled':'')+'><button type="submit" aria-label="'+t('Enviar','Send')+'"'+(ocupado?' disabled':'')+'>'+IC.send+'</button></form>'+
      '</section>';
    const l=raiz.querySelector('.asis-lista');if(l)l.scrollTop=l.scrollHeight;
  }

  async function enviar(texto){
    texto=texto.trim();if(!texto||ocupado)return;
    estado.mensajes.push({role:'user',content:texto});ocupado=true;guardar();pintar();
    let resp,fechas=null;
    try{
      const r=await fetch(URL_CHAT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mensajes:estado.mensajes.slice(-12).map(m=>({role:m.role,content:m.content})),sesion:estado.sesion,pagina:document.body.dataset.page==='guest'?'mi-reserva':'inicio'})});
      const j=await r.json().catch(()=>({}));
      resp=j.respuesta||j.error||t('No pude responder ahora. Intenta de nuevo en un momento.','I couldn’t reply right now. Please try again in a moment.');
      if(j.fechas&&j.fechas.llegada)fechas=j.fechas;
      if(j.avisado)resp+='\n\n'+t('Ya le avisé a Alan por WhatsApp.','I’ve let Alan know on WhatsApp.');
    }catch(e){resp=t('Sin conexión con el asistente. Revisa tu internet e intenta de nuevo.','Can’t reach the assistant. Check your connection and try again.');}
    estado.mensajes.push(fechas?{role:'assistant',content:resp,fechas}:{role:'assistant',content:resp});ocupado=false;guardar();pintar();
    const i=raiz.querySelector('.asis-form input');if(i)i.focus();
  }

  raiz.addEventListener('click',e=>{
    if(e.target.closest('.asis-nuevo')){estado={sesion:Math.random().toString(36).slice(2)+Date.now().toString(36),mensajes:[]};guardar();pintar();return;}
    const fb=e.target.closest('.asis-fechas');if(fb){const m=estado.mensajes[Number(fb.dataset.i)];if(m&&m.fechas)irFechas(m.fechas);return;}
    if(e.target.closest('.asis-aviso')){aviso=false;abierto=true;pintar();return;}
    if(e.target.closest('.asis-boton')||e.target.closest('.asis-cerrar')){aviso=false;abierto=!abierto;pintar();if(abierto){const i=raiz.querySelector('.asis-form input');if(i&&matchMedia('(min-width:700px)').matches)i.focus();}return;}
    const s=e.target.closest('.asis-sug button');if(s)enviar(s.textContent);
  });
  raiz.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input');const v=i.value;i.value='';enviar(v);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&abierto){abierto=false;pintar();}});
  window.addEventListener('bo-lang',pintar);
  pintar();
})();
