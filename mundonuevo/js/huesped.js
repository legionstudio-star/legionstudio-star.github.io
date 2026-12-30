const habitacion=API.cuartoPorEnlace();
let comidaActiva, actividadActiva,fechaReserva;
const opcionesCuenta={residente:false,tarjeta:false};
const siguiente=id=>t(['hoyDia','manana','pasado'][API.proxima(id).dias]);
const fichaComida=id=>MN.COMIDAS.find(c=>c.id===id);
const turno=(id,f)=>estado.comidas.find(x=>x.cuarto===habitacion.id&&x.comida===id&&x.fecha===f&&x.estado!=='cancelada');
const miCena=()=>turno('cena',API.proxima('cena').fecha);
const tituloCuarto=c=>c.tipo.es==='Suite'?`${tr(c.tipo)} ${c.nombre}`:c.nombre;
const verCuarto=()=>room(new URLSearchParams(location.search).get('h')||'');
let modo=new URLSearchParams(location.search).get('ver')==='fotos'?'fotos':'estadia';
function cena(){
 const c=fichaComida('cena');
 return `<div class="turno">${siguiente('cena')}, ${c.horario}</div><h2>${t('cenaTitulo')}</h2><p class="plato">${esc(tr(estado.menu.cena))}</p><p class="precios">${t('veg')} ${cop(c.veg)} <br> ${t('carne')} ${cop(c.carne)}</p><div class="acciones">${act('comida-cena',(miCena()?t('miReserva'):t('reservarMesa')),'prim')}${act('otras',t('otras'),'texto')}</div><small class="corte">${t('avisar')} ${API.proxima('cena').corte}:00 ${t('mismo')}.</small>`;
}
const NECESITA=[['comer','plato','comer'],['bar','piscina','bar'],['transporte','valle','motoCarro'],['vivir','cascada','vivir'],['ayuda','cuarto-angelita','aseoToallas'],['recepcion','terrazas','escribirRecepcion']];
function renderHuesped(){
 const p=$('#principal');
 if(!habitacion){const c=verCuarto();p.innerHTML=c?`${fichaCuarto(c)}<div class="ancho"><a class="sec" href="./" ${test('ver-todas')}>${t('otrasHab')}</a></div>`:portadaCuartos();calcularReserva();return;}
 const c=habitacion;
 p.innerHTML=`${cieloHtml('alto',`<button type="button" class="colgante" aria-label="${t('tocarPlaca')}" ${test('mecer')}>${placa(c)}${letrero(c)}</button><div class="saludo ancho"><p data-saludo>${t('hola_'+momento())}</p><h1>${esc(tituloCuarto(c))}</h1></div>${act('sierra-suena',ico('sonido',20)+`<span>${t(coro?'callarSierra':'oirSierra')}</span>`,'vidrio',`aria-pressed="${!!coro}"`)}`)}
 <div class="cambia" role="group">${[['estadia','miEstadia'],['fotos','fotosReservar']].map(([k,x])=>act('modo-'+k,t(x),'',`aria-pressed="${modo===k}"`)).join('')}</div>
 <div id="estadia" ${modo==='estadia'?'':'hidden'}><section class="ancho necesita"><h2>${t('queNecesita')}</h2><div class="losas">${NECESITA.map(([id,img,x])=>`<button type="button" class="losa" ${test(id)}>${foto(img)}<strong>${t(x)}</strong></button>`).join('')}</div></section>
 <section class="ancho mesa" data-mariposas><div class="foto-mesa">${foto('comedor')}</div><div class="invitacion" id="cena">${cena()}</div></section>
 <section class="canta"><div class="ancho"><img class="tucan" src="media/letreros/tucan.webp" width="560" height="560" alt="" loading="lazy"><div><h2>${t('quien')}</h2><p>${t('quienTexto')}</p>${act('aves',ico('sonido',22)+t('escucharAve'),'prim claro')}</div></div></section>
 <section class="leyenda" data-gotas="0" data-mariposas><div class="ancho"><button type="button" class="colibri" ${test('gota')} aria-label="${t('darGota')}"><img src="media/letreros/colibri.webp" width="566" height="620" alt=""><i class="gota"></i></button><div><h2>${t('parte')}</h2><p id="gota-txt" role="status">${t('gota0')}</p><div class="acciones">${act('gota-boton',t('darGota'),'prim claro')}${act('leyenda',t('leer'),'texto')}</div></div></div></section></div>
 <div id="fotos" ${modo==='fotos'?'':'hidden'}>${fichaCuarto(c,false)}<div class="ancho"><a class="sec" href="./" ${test('ver-todas')}>${t('otrasHab')}</a></div></div>`;
 calcularReserva();pintarBarra();
}
function pintarBarra(){
 $('.barra')?.remove();document.body.insertAdjacentHTML('beforeend',`<nav class="barra">${[['inicio','casa'],['pedidos','pedidos'],['cuenta','cuenta'],...(window.MN_LEGION?[['legion','charla']]:[])].map(([id,i])=>`<button type="button" ${id==='legion'?'class="llamar-legion"':''} ${test(id)}>${ico(i,23)}<span>${t(id==='legion'?'legionCorto':id)}</span></button>`).join('')}</nav>`);
}
function ponerModo(k){modo=k;$('#estadia').hidden=k!=='estadia';$('#fotos').hidden=k!=='fotos';document.querySelectorAll('.cambia button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.prueba==='modo-'+k));}
// Conversación con recepción
const hilo=()=>estado.mensajes.filter(m=>m.cuarto===habitacion.id).map(m=>`<p class="${m.de==='casa'?'dice':'digo'}" data-clave="${m.id}">${esc(m.texto)}</p>`).join('')||`<p class="muted">${t('hablaRecepcion')}</p>`;
function abrirRecepcion(){abrir('recepcion',t('recepcion'),`<div class="charla" id="hilo" aria-live="polite">${hilo()}</div><form id="form-mensaje" class="escribe"><input name="m" ${test('texto-mensaje')} maxlength="600" autocomplete="off" enterkeyhint="send" aria-label="${t('escribaMensaje')}" placeholder="${t('escribaMensaje')}" required><button class="prim" ${test('enviar-mensaje')} aria-label="${t('enviarMensaje')}">${ico('flecha',22)}</button></form>`);const h=$('#hilo');h.scrollTop=h.scrollHeight;}
// Si recepción contesta, el huésped se entera donde esté
let vistas=null;
function llegaronRespuestas(){
 const l=[...estado.transportes,...estado.actividades,...estado.ayudas,...estado.reservas].filter(x=>x.cuarto===habitacion.id&&x.respuesta&&!x.entrada).map(x=>[x.id+x.respuestaEn,'pedidos',x.respuesta]).concat(estado.mensajes.filter(m=>m.cuarto===habitacion.id&&m.de==='casa').map(m=>[m.id,'recepcion',m.texto]));
 const nueva=vistas&&l.filter(x=>!vistas.has(x[0])).at(-1);vistas=new Set(l.map(x=>x[0]));
 if(!nueva||tipoPanel===nueva[1])return;const b=document.createElement('button');b.textContent=t('ver');b.dataset.prueba='ver-respuesta';b.onclick=()=>{const ir=()=>nueva[1]==='pedidos'?abrir('pedidos',t('pedidos'),listaMixta()):abrirRecepcion();if(panel.open){salir();setTimeout(ir,260);}else ir();};aviso(`${t('contesto')}: ${nueva[2].slice(0,70)}`,b);
}
function liveHuesped(){
 liveCuartos();if(!habitacion)return;
 llegaronRespuestas();conciliar($('#cena'),cena());
 if(tipoPanel==='recepcion'){const h=$('#hilo'),abajo=h.scrollHeight-h.scrollTop-h.clientHeight<60;conciliar(h,hilo());if(abajo)h.scrollTop=h.scrollHeight;}
 if(tipoPanel==='pedidos')conciliar(contenido,listaMixta());
 if(tipoPanel==='cuenta')actualizarCuenta();
 if(tipoPanel==='comida'){
  const c=fichaComida(comidaActiva);$('#menu-abierto').textContent=tr(estado.menu[c.id]);const servida=turno(c.id,fechaReserva)?.estado==='servida';
  const cerrado=fechaReserva<API.proxima(c.id).fecha;
  $('#confirmar-comida').disabled=servida||cerrado;
  if(cerrado)$('#error-panel').textContent=t('cerrado');
  $('#confirmar-comida').textContent=t(servida?'servida':'confirmar');
  const cancelar=$('[data-prueba="declinar"]');if(cancelar)cancelar.disabled=servida||cerrado;
 }
}
function submit(id,txt){return `<button type="submit" class="prim ancho-btn" id="${id}" ${test(id)}>${txt} ${ico('flecha',18)}</button>`;}
function abrirComida(id,fechaElegida){
 comidaActiva=id;const c=fichaComida(id),proxima=API.proxima(id);fechaReserva=fechaElegida||proxima.fecha;
 const reserva=turno(id,fechaReserva);
 abrir('comida',`${tr(c.nombre)} · ${fechaReserva===proxima.fecha?siguiente(id):dia(fechaReserva)}`,`<form id="form-comida"><p class="turno">${ico('reloj',16)} ${c.horario} · ${dia(fechaReserva)}</p><p class="menu-grande" id="menu-abierto">${esc(tr(estado.menu[id]))}</p><p class="muted">${t('avisar')} ${proxima.corte}:00 ${t(proxima.diaAntes?'anterior':'mismo')}.</p>${[['veg',c.veg,reserva?.veg??1],['carne',c.carne,reserva?.carne??0]].filter(a=>a[1]).map(([k,p,n])=>`<div class="fila"><span><b>${t(k)}</b><small>${cop(p)}</small></span>${cantidad(k,t(k),n)}</div>`).join('')}<details ${reserva?.nota||reserva?.alergias.length?'open':''}><summary ${test('preferencias')}>${t('alergias')} · ${t('opcional')}</summary><div class="checks">${MN.ALERGIAS.map(a=>`<label><input type="checkbox" name="alergia" value="${a.id}" ${test('alergia-'+a.id)} ${reserva?.alergias.includes(a.id)?'checked':''}>${tr(a.nombre)}</label>`).join('')}</div>${nota(reserva?.nota)}</details><p class="fila"><b>${t('suma')}</b><output id="total-comida"></output></p>${submit('confirmar-comida',t('confirmar'))}${act('declinar',t(reserva?'cancelarComida':id==='cena'?(proxima.dias?'sinCenaFutura':'sinCena'):'volver'),'texto centrado')}</form>`);
 calcular();liveHuesped();
}
function abrirBar(){
 abrir('bar',t('bar'),`<form id="form-bar">${MN.GRUPOS_BAR.map((g,i)=>`<details ${i===0||g.id==='suave'?'open':''}><summary ${test('grupo-'+g.id)}>${tr(g.nombre)}</summary>${MN.BAR.filter(b=>b.grupo===g.id).map(b=>`<div class="fila"><span>${tr(b.nombre)}<small>${cop(b.precio)}</small></span>${cantidad(b.id,tr(b.nombre),0,0,50)}</div>`).join('')}</details>`).join('')}${field('lugar',t('lugar'),sel('lugar',MN.LUGARES.map(l=>opt(l.id,tr(l.nombre))).join('')))}${nota()}<p class="fila"><b>${t('suma')}</b><output id="total-bar"></output></p>${submit('enviar-bar',t('enviar'))}</form>`);calcular();
}
function abrirVivir(){
 const imagenes={atardecer:'atardecer',aves:'ave',caminata:'cacao',mirador:'punta',cascada:'cascada',piscina:'piscina'};
 abrir('vivir',t('vivir'),MN.ACTIVIDADES.map(a=>`<article class="actividad">${imagenes[a.id]?foto(imagenes[a.id]):''}<h3>${tr(a.nombre)}</h3><p>${tr(a.texto)}</p><small>${[tr(a.cuando),a.dura,a.precio?(a.desde||typeof a.precio==='object'?t('desde')+' ':'')+cop(typeof a.precio==='object'?a.precio.grupo:a.precio):t('libre'),a.enSitio?t('alla'):''].filter(Boolean).join(' · ')}</small>${a.modo==='reserva'?act('reservar-'+a.id,t('reservar')+ico('flecha',16),'sec'):''}</article>`).join(''));
}
const calendario=()=>field('fecha',t('fecha'),`<input id="f-fecha" name="fecha" ${test('fecha')} type="date" min="${API.fecha()}" value="${API.fecha()}" required>`);
const personas=()=>`<div class="fila"><b>${t('personas')}</b>${cantidad('personas',t('personas'),1,1)}</div>`;
function yaPaso(fecha,hora){const [h,m]=hora.split(':').map(Number);return fecha<API.fecha()||(fecha===API.fecha()&&h+m/60<=API.horaDec());}
function reservarActividad(id){
 const a=MN.ACTIVIDADES.find(x=>x.id===id);actividadActiva=a;
 abrir('actividad',tr(a.nombre),`<form id="form-actividad">${calendario()}${field('hora',t('hora'),sel('hora',a.horas.map(h=>opt(h,h)).join('')))}${personas()}<p class="fila"><b>${t(a.desde?'desde':'suma')}</b><output id="precio-act"></output></p>${submit('enviar-actividad',t('solicitar'))}</form>`);if(yaPaso(API.fecha(),a.horas[0]))$('#f-fecha').value=API.fecha(1);calcular();
}
function transporte(){
 abrir('transporte',t('transporte'),`<form id="form-transporte"><fieldset class="vehiculos"><legend>${t('vehiculo')}</legend>${['carro','moto'].map((v,i)=>`<label><input type="radio" name="vehiculo" value="${v}" ${test('va-'+v)} ${i?'':'checked'}><span>${ico(v,34)}<b>${t(v)}</b></span></label>`).join('')}</fieldset>${field('destino',t('destino'),sel('destino',MN.TRANSPORTES.map(d=>opt(d.id,tr(d.nombre))).join('')))}<div class="dos-campos">${calendario()}${field('hora',t('hora'),`<input type="time" name="hora" id="f-hora" ${test('hora')} value="09:00" required>`)}</div>${personas()}<p class="fila total"><span id="precio-nota"></span><strong id="precio-trans"></strong></p>${nota()}${submit('enviar-transporte',t('pedirRecepcion'))}</form>`);if(yaPaso(API.fecha(),'09:00'))$('#f-fecha').value=API.fecha(1);calcular();
}
function listaMixta(){
 const lista=[...pedidos(),...estado.comidas].filter(x=>x.cuarto===habitacion.id).sort((a,b)=>b.creado.localeCompare(a.creado));
 return lista.length?lista.map(x=>`<article class="solicitud" data-clave="${esc(x.clave||x.id)}"><small class="estado">${t(x.vista&&x.estado==='avisada'?'vista':({nuevo:'recibido',avisada:'recibido',cancelada:'cancelado'})[x.estado]||x.estado)}</small><h3>${esc(detalle(x))}</h3><p>${datosPedido(x)} ${x.comida?`, ${gente(x.veg+x.carne)}`:''}</p>${x.respuesta?`<p class="dice">${esc(x.respuesta)}</p>`:''}${x.destino&&x.respuesta&&x.total?`<b>${cop(x.total)}</b>`:''}${x.estado==='nuevo'?act('cancelar-'+x.id,t('cancelar'),'texto'):x.estado==='avisada'?act('editar-'+x.id,t('miReserva'),'texto'):''}</article>`).join(''):`<p>${t('vacio')}</p>`;
}
function cuentaHtml(){
 const c=API.cuenta(habitacion.id,opcionesCuenta);
 const linea=(n,v)=>`<div class="fila"><span>${esc(n)}</span><b>${cop(v)}</b></div>`;
 return c.lineas.map(l=>linea(l.clase==='noches'?`${l.cant} ${t('noches')}`:detalle(l.ref),l.total)).join('')+linea(t('iva'),c.iva)+linea(t('recargo'),c.recargo)+`<p class="fila provisional">${t('pendiente')} <b>${cop(c.porConfirmar)}</b></p><div class="fila total"><b>${t('estimado')}</b><strong>${cop(c.total)}</strong></div><small>${t('estimadoNota')}</small>`;
}
function actualizarCuenta(){conciliar($('#cuenta-lineas'),cuentaHtml());}
function abrirCuenta(){
 abrir('cuenta',t('cuenta'),`${['residente','tarjeta'].map(k=>`<label class="switch"><input type="checkbox" role="switch" ${test(k)} name="${k}" ${opcionesCuenta[k]?'checked':''}>${t(k)}</label>`).join('')}<div id="cuenta-lineas">${cuentaHtml()}</div>`);
}
const itemsBar=()=>MN.BAR.map(b=>({id:b.id,cant:+$('#form-bar').elements[b.id].value})).filter(i=>i.cant>0);
function calcular(){
 if(tipoPanel==='comida'){const f=$('#form-comida');$('#total-comida').textContent=cop(API.precioComida(comidaActiva,+f.elements.veg.value,+(f.elements.carne?.value||0)));}
 if(tipoPanel==='bar')$('#total-bar').textContent=cop(itemsBar().reduce((s,i)=>s+i.cant*MN.BAR.find(x=>x.id===i.id).precio,0));
 if(tipoPanel==='transporte'){const f=$('#form-transporte'),m=f.elements.vehiculo.value==='moto';$('#precio-trans').textContent=m?'':cop(MN.TRANSPORTES.find(x=>x.id===f.elements.destino.value).precio);$('#precio-nota').textContent=t(m?'motoPrecio':'conductor');f.elements.personas.max=m?1:12;if(m)f.elements.personas.value=1;}
 if(tipoPanel==='actividad')$('#precio-act').textContent=cop(API.precioActividad(actividadActiva.id,+$('#form-actividad').elements.personas.value));
}
contenido.addEventListener('input',e=>{
 $('#error-panel').textContent='';calcular();
 if(tipoPanel==='cuenta'){opcionesCuenta[e.target.name]=e.target.checked;actualizarCuenta();}
});
contenido.addEventListener('submit',e=>{
 e.preventDefault();
 if(!panel.open||cerrando||ocupado)return;
 const f=new FormData(e.target),d=Object.fromEntries(f),c=habitacion.id;
 if((tipoPanel==='transporte'||tipoPanel==='actividad')&&yaPaso(d.fecha,d.hora)){$('#error-panel').textContent=t('horaPasada');return;}
 if(tipoPanel==='comida'){
  if(fechaReserva<API.proxima(comidaActiva).fecha){liveHuesped();return;}
  const veg=+d.veg,carne=+(d.carne||0);if(veg+carne<1){$('#error-panel').textContent=t('minimo');return;}
  enviar('comida.si',c,{fecha:fechaReserva,comida:comidaActiva,veg,carne,alergias:f.getAll('alergia'),nota:d.nota});
 }else if(tipoPanel==='bar'){
  const items=itemsBar();if(!items.length){$('#error-panel').textContent=t('sinItems');return;}
  enviar('pedido.nuevo',c,{items,lugar:d.lugar,nota:d.nota});
 }else if(tipoPanel==='actividad')enviar('actividad.nueva',c,{...d,actividad:actividadActiva.id,personas:+d.personas});
 else if(tipoPanel==='transporte')enviar('transporte.nuevo',c,{...d,personas:+d.personas},()=>{salir();aviso(t('llegoRecepcion'));});
 else if(tipoPanel==='recepcion'){const m=d.m.trim();if(m)enviar('mensaje',c,{de:'huesped',texto:m},()=>{e.target.reset();const h=$('#hilo');if(h){conciliar(h,hilo());h.scrollTop=h.scrollHeight;}});}
 else if(tipoPanel==='ayuda')enviar('ayuda.nueva',c,{ayuda:d.ayuda});
});
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id||!habitacion)return;
 if(id.startsWith('comida-'))abrirComida(id.slice(7));
 if(id==='inicio'){ponerModo('estadia');scrollTo({top:0,behavior:quieto?'auto':'smooth'});}
 if(id.startsWith('modo-'))ponerModo(id.slice(5));
 if(id==='recepcion')abrirRecepcion();
 if(id==='otras'||id==='comer')abrir('otras',t('elegir'),MN.COMIDAS.map(c=>act('comida-'+c.id,`<span><b>${tr(c.nombre)}</b><small>${siguiente(c.id)} · ${c.horario}</small></span>`+ico('chevron'),'elegir')).join(''));
 if(id==='declinar'){
  if(fechaReserva<API.proxima(comidaActiva).fecha){liveHuesped();return;}
  const r=turno(comidaActiva,fechaReserva);
  if(r||comidaActiva==='cena')enviar('comida.no',habitacion.id,{clave:r?.clave||[habitacion.id,fechaReserva,comidaActiva].join('|')},()=>{salir();aviso(t('declinada'));});
  else salir();
 }
 if(id==='bar')abrirBar();
 if(id==='vivir')abrirVivir();
 if(id.startsWith('reservar-'))reservarActividad(id.slice(9));
 if(id==='transporte')transporte();
 if(id==='ayuda')abrir('ayuda',t('ayuda'),`<form id="form-ayuda">${field('ayuda',t('ayuda'),sel('ayuda',MN.AYUDAS.map(a=>opt(a.id,tr(a.nombre))).join('')))}${submit('enviar-ayuda',t('solicitar'))}</form>`);
 if(id==='pedidos')abrir('pedidos',t('pedidos'),listaMixta());
 if(id.startsWith('cancelar-'))enviar('cancelar',habitacion.id,{ref:id.slice(9)},()=>aviso(t('cancelado')));
 if(id.startsWith('editar-')){const x=estado.comidas.find(x=>x.id===id.slice(7));if(x)abrirComida(x.comida,x.fecha);}
 if(id==='cuenta')abrirCuenta();
 if(id==='mecer'){const b=e.target.closest('.colgante'),r=b.getBoundingClientRect();b.classList.remove('mece');void b.offsetWidth;b.classList.add('mece');Vuelo.espanta(r.left+r.width/2,r.top+r.height*.4);}
 if(id==='sierra-suena'){const s=sonarSierra(),b=e.target.closest('button');b.setAttribute('aria-pressed',s);b.innerHTML=ico('sonido',20)+`<span>${t(s?'callarSierra':'oirSierra')}</span>`;}
 if(id==='gota'||id==='gota-boton')caeGota();
 if(id==='leyenda')abrir('leyenda',t('leyenda'),`<p class="cuento">${esc(tr(MN.LEYENDA))}</p>`);
});
// Cada gota del colibrí apaga un poco el incendio y la selva vuelve.
function caeGota(){
 const s=$('.leyenda'),g=$('.gota');let n=+s.dataset.gotas;if(n>=5)n=-1;s.dataset.gotas=++n;$('#gota-txt').textContent=t('gota'+n);
 $('[data-prueba="gota-boton"]').textContent=t(n>=5?'otraGota':'darGota');g.classList.remove('cae');void g.offsetWidth;if(n)g.classList.add('cae');if(n===5){const r=s.getBoundingClientRect();Vuelo.espanta(innerWidth/2,r.top+r.height*.35);}
}
function traducirPanelHuesped(){
 const campos=[...contenido.querySelectorAll('input,select,textarea')].map(n=>({id:n.dataset.prueba,valor:n.value,marca:n.checked}));
 const abiertos=[...contenido.querySelectorAll('details')].map(n=>n.open),posicion=panel.scrollTop;
 if(tipoPanel==='comida')abrirComida(comidaActiva,fechaReserva);
 else if(tipoPanel==='actividad')reservarActividad(actividadActiva.id);
 else if(tipoPanel==='aves'){pintarAves();return;}
 else if(tipoPanel==='legion'){pintarLegion();return;}
 else document.querySelector(':is(main,.barra) button[data-prueba="'+(tipoPanel==='otras'?'otras':tipoPanel)+'"]')?.click();
 for(const campo of campos){
  const el=contenido.querySelector('[data-prueba="'+campo.id+'"]');
  if(el){el.value=campo.valor;if(el.type==='checkbox')el.checked=campo.marca;}
 }
 contenido.querySelectorAll('details').forEach((el,i)=>el.open=abiertos[i]);
 calcular();panel.scrollTop=posicion;
}
// ?abrir=bar lleva directo a un módulo (página de todos los módulos).
function abrirModulo(m){
 if(m==='cena')$('#cena').scrollIntoView({block:'center'});
 (m==='cena'?$('#cena .prim'):m==='legion'?$('.llamar-legion'):['bar','vivir','aves','transporte','ayuda','pedidos','cuenta','leyenda','recepcion'].includes(m)?document.querySelector(`:is(main,.barra) [data-prueba="${m}"]`):null)?.click();
 if(m==='fotos')ponerModo('fotos');
}
function abrirDirecto(){
 const q=new URLSearchParams(location.search),m=q.get('abrir');if(!m)return;q.delete('abrir');history.replaceState(null,'','?'+q);
 const ir=()=>setTimeout(()=>abrirModulo(m),60);document.readyState==='complete'?ir():addEventListener('load',ir,{once:true});
}
let directo=false;
iniciar(()=>{renderHuesped();if(habitacion&&!vistas)llegaronRespuestas();escena();if(!directo){directo=true;abrirDirecto();}},liveHuesped);
