const habitacion=API.cuartoPorEnlace();
let comidaActiva, actividadActiva,fechaReserva;
const opcionesCuenta={residente:false,tarjeta:false};
const siguiente=id=>t(['hoyDia','manana','pasado'][API.proxima(id).dias]);
const fichaComida=id=>MN.COMIDAS.find(c=>c.id===id);
const turno=(id,f)=>estado.comidas.find(x=>x.cuarto===habitacion.id&&x.comida===id&&x.fecha===f&&x.estado!=='cancelada');
const miCena=()=>turno('cena',API.proxima('cena').fecha);
const tituloCuarto=c=>c.tipo.es==='Suite'?`${tr(c.tipo)} ${c.nombre}`:c.nombre;
const enlaceCuarto=c=>`?k=${encodeURIComponent(API.enlace(c))}`;
function portada(){
 return `<section class="portada-elegir">${foto('sierra','',true)}<div><h1>${t('seleccione')}</h1><p>${ico('pin',16)} ${t('local')}</p></div></section><div class="ancho habitaciones">${MN.CUARTOS.map(c=>`<a href="${enlaceCuarto(c)}" ${test('cuarto-'+c.id)}>${placa(c)}<span><small>${tr(c.tipo)}</small><strong>${esc(c.nombre)}</strong></span>${ico('chevron',16)}</a>`).join('')}</div>`;
}
function cena(){
 const c=fichaComida('cena');
 return `<div class="turno">${ico('reloj',16)} ${siguiente('cena')} · ${c.horario}</div><h2>${t('cenaTitulo')}</h2><p class="plato">${esc(tr(estado.menu.cena))}</p><p class="precios">${t('veg')} ${cop(c.veg)} <span> / </span> ${t('carne')} ${cop(c.carne)}</p><div class="acciones">${act('comida-cena',(miCena()?t('miReserva'):t('reservarMesa'))+ico('flecha',17),'prim')}${act('otras',t('otras'),'texto')}</div><small class="corte">${t('avisar')} ${API.proxima('cena').corte}:00 ${t('mismo')}.</small>`;
}
function renderHuesped(){
 if(!habitacion){$('#principal').innerHTML=portada();return;}
 const c=habitacion;
 $('#principal').innerHTML=`<section class="paisaje">${foto('valle','panorama',true)}<div class="paisaje-interior ancho"><div class="colgante">${placa(c)}</div><div class="saludo"><h1>${esc(tituloCuarto(c))}</h1><p>${t('bienvenida')} · ${t('local')}</p></div><span class="altura">${ico('vivir',18)} 1.000 m</span></div></section>
 <div class="ancho"><section class="mesa"><div class="foto-mesa">${foto('plato','',true)}<span>${ico('mesa',18)} ${t('mesa')}</span></div><div class="invitacion" id="cena">${cena()}</div></section>
 <section class="servicios"><h2>${t('descubrir')}</h2><div class="experiencias"><button class="experiencia canta" ${test('aves')}><img class="foto" src="media/aves/ramphastos-sulfuratus.webp" width="900" height="600" alt="" loading="lazy"><span class="desc"><small>${t('quienBreve')}</small><strong>${t('quien')}</strong></span><span class="ir">${ico('sonido')}</span></button>${[['bar','bar','barBreve','bar'],['vivir','cascada','vivirBreve','vivir']].map(([id,img,sub,icon])=>`<button class="experiencia" ${test(id)}>${foto(img)}<span class="desc"><small>${t(sub)}</small><strong>${t(id)}</strong></span><span class="ir">${ico('flecha')}</span></button>`).join('')}</div>
 <div class="servicios-linea">${[['transporte','transBreve'],['ayuda','ayudaBreve'],['pedidos',''],['cuenta','']].map(([id,sub])=>act(id,ico(id,24)+`<span><b>${t(id)}</b>${sub?`<small>${t(sub)}</small>`:''}</span>`+ico('chevron',16),'servicio')).join('')}</div></section>
 <section class="leyenda"><img src="media/colibri-oficial.png" width="48" height="48" alt=""><h2>${t('parte')}</h2>${act('leyenda',t('leer'),'texto')}</section></div>`;
}
function liveHuesped(){
 if(!habitacion)return;
 conciliar($('#cena'),cena());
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
 abrir('transporte',t('transporte'),`<form id="form-transporte">${field('destino',t('destino'),sel('destino',MN.TRANSPORTES.map(d=>opt(d.id,tr(d.nombre)+' · '+cop(d.precio))).join('')))}<p>${t('conductor')}</p>${calendario()}${field('hora',t('hora'),`<input type="time" name="hora" id="f-hora" ${test('hora')} value="09:00" required>`)}${personas()}${submit('enviar-transporte',t('solicitar'))}</form>`);if(yaPaso(API.fecha(),'09:00'))$('#f-fecha').value=API.fecha(1);
}
function listaMixta(){
 const lista=[...pedidos(),...estado.comidas].filter(x=>x.cuarto===habitacion.id).sort((a,b)=>b.creado.localeCompare(a.creado));
 return lista.length?lista.map(x=>`<article class="solicitud" data-clave="${esc(x.clave||x.id)}"><small class="estado">${t(({nuevo:'recibido',avisada:'recibido',cancelada:'cancelado'})[x.estado]||x.estado)}</small><h3>${esc(detalle(x))}</h3><p>${datosPedido(x)} ${x.comida?` · ${gente(x.veg+x.carne)}`:''}</p>${x.estado==='nuevo'?act('cancelar-'+x.id,t('cancelar'),'texto'):x.estado==='avisada'?act('editar-'+x.id,t('miReserva'),'texto'):''}</article>`).join(''):`<p>${t('vacio')}</p>`;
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
 else if(tipoPanel==='transporte')enviar('transporte.nuevo',c,{...d,personas:+d.personas});
 else if(tipoPanel==='ayuda')enviar('ayuda.nueva',c,{ayuda:d.ayuda});
});
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id||!habitacion)return;
 if(id.startsWith('comida-'))abrirComida(id.slice(7));
 if(id==='otras')abrir('otras',t('elegir'),MN.COMIDAS.map(c=>act('comida-'+c.id,`<span><b>${tr(c.nombre)}</b><small>${siguiente(c.id)} · ${c.horario}</small></span>`+ico('chevron'),'elegir')).join(''));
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
 if(id==='leyenda')abrir('leyenda',t('leyenda'),`<p class="cuento">${esc(tr(MN.LEYENDA))}</p>`);
});
function traducirPanelHuesped(){
 const campos=[...contenido.querySelectorAll('input,select,textarea')].map(n=>({id:n.dataset.prueba,valor:n.value,marca:n.checked}));
 const abiertos=[...contenido.querySelectorAll('details')].map(n=>n.open),posicion=panel.scrollTop;
 if(tipoPanel==='comida')abrirComida(comidaActiva,fechaReserva);
 else if(tipoPanel==='actividad')reservarActividad(actividadActiva.id);
 else if(tipoPanel==='aves'){pintarAves();return;}
 else document.querySelector('main button[data-prueba="'+tipoPanel+'"]')?.click();
 for(const campo of campos){
  const el=contenido.querySelector('[data-prueba="'+campo.id+'"]');
  if(el){el.value=campo.valor;if(el.type==='checkbox')el.checked=campo.marca;}
 }
 contenido.querySelectorAll('details').forEach((el,i)=>el.open=abiertos[i]);
 calcular();panel.scrollTop=posicion;
}
iniciar(renderHuesped,liveHuesped);
let ultimoTurno=API.proxima('desayuno').fecha+API.proxima('almuerzo').fecha+API.proxima('cena').fecha;
setInterval(()=>{
 if(!estado||document.hidden||!habitacion)return;
 const turnoActual=MN.COMIDAS.map(c=>API.proxima(c.id).fecha).join('');
 if(turnoActual!==ultimoTurno){ultimoTurno=turnoActual;liveHuesped();}
},30000);