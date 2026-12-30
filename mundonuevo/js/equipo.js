/* Piezas que comparten recepción, aseo y administración. */
const corta=f=>dia(f,{day:'numeric',month:'short'});
const espera=x=>{const m=Math.max(0,Math.floor(((window.MN_AHORA?new Date(window.MN_AHORA):new Date())-new Date(x.creado))/6e4));return m<60?`${m} ${t('min')}`:m<1440?`${Math.floor(m/60)} h`:`${Math.floor(m/1440)} ${t('diasN')}`;};
const aseoDe=id=>estado.aseo[id]||{estado:'limpia',quien:'',nota:'',en:''};
const chapaAseo=id=>{const a=aseoDe(id).estado;return `<span class="chapa ${a}">${t('as_'+a)}</span>`;};
const enCasa=(id,f=API.fecha())=>estado.reservas.filter(r=>r.cuarto===id&&r.estado==='encasa'&&r.entrada<=f);
const llegan=(f=API.fecha())=>estado.reservas.filter(r=>r.estado==='confirmada'&&r.entrada<=f&&r.salida>f);
const salen=(f=API.fecha())=>estado.reservas.filter(r=>r.estado==='encasa'&&r.salida<=f);
const equipoDe=cargo=>estado.empleados.filter(p=>p.activo&&(!cargo||p.cargo===cargo));
const vacioTx=k=>`<p class="muted">${t(k)}</p>`;
const ico2={mensaje:'charla',reserva:'calendario',actividad:'vivir',destino:'carro',ayuda:'ayuda'};
function fichaPedido(x){
 const men=!!x.texto,res=!!x.reserva,ic=men?'charla':res?'calendario':x.destino?(x.vehiculo||'carro'):x.actividad?'vivir':'cama';
 const tit=men?`“${esc(x.texto)}”`:res?`${esc(x.nombre)}, ${gente(x.personas)}`:esc(detalle(x));
 const sub=res?`${corta(x.entrada)} – ${corta(x.salida)}, ${x.noches} ${t(x.noches===1?'nocheN':'nochesN')}${x.total?`. ${cop(x.total)}`:''}`:men?'':datosPedido(x);
 const bot=res?act('res-si-'+x.id,t('confirmarRes'),'prim')+act('res-no-'+x.id,t('sinCupo'),'sec'):men?act('contestar-'+x.id,t('responder'),'prim'):x.destino||x.actividad||x.ayuda==='hablar'?act('contestar-'+x.id,t('responder'),'prim')+act('listo-'+x.id,t('listo'),'sec'):act('listo-'+x.id,ico('check',17)+t('listo'),'prim');
 return `<article data-clave="${x.id}" class="en-cola ${res?'es-reserva':''}">${placa(room(x.cuarto))}<div><p class="espera">${ico(ic,18)}<b>${room(x.cuarto).nombre}</b><span>${espera(x)}</span></p><h3>${tit}</h3>${sub?`<p>${sub}</p>`:''}${res&&!API.libre(x.cuarto,x.entrada,x.salida,estado)?`<p class="mal">${t('chocaRes')}</p>`:''}<div class="acciones">${bot}</div></div></article>`;
}
let respondiendo=null;
function abrirRespuesta(x){
 respondiendo=x;abrir('respuesta',`${t('respuestaPara')} ${room(x.cuarto).nombre}`,`<form id="form-respuesta"><p class="dice">${esc(detalle(x))}${datosPedido(x)&&!x.texto?`<br><small>${datosPedido(x)}</small>`:''}</p><div class="sugeridas">${[1,2,3].map(n=>act('rapida-'+n,t('rapida'+n),'sec')).join('')}</div>${field('respuesta',t('escribaMensaje'),`<textarea id="f-respuesta" name="respuesta" ${test('respuesta')} rows="3" maxlength="400" required></textarea>`)}${x.destino?field('precio',t('precioConfirmado'),`<input id="f-precio" name="precio" ${test('precio')} type="number" inputmode="numeric" min="0" step="1000" value="${x.total||''}">`):''}<button class="prim ancho-btn" ${test('enviar-respuesta')}>${t('responder')}</button></form>`);
}
const buscarPedido=id=>API.porAtender(estado).find(x=>x.id===id);
function cambiarReserva(ref,e,ok){
 const r=estado.reservas.find(x=>x.id===ref);if(e==='confirmada'&&r.estado==='nueva'&&!(room(r.cuarto).porCama?API.camas(r.cuarto,r.entrada,r.salida,estado)>=r.personas:API.libre(r.cuarto,r.entrada,r.salida,estado,ref)))return aviso(t('chocaRes'));
 return enviar('reserva.estado',null,{ref,estado:e},ok||(()=>{if(panel.open)salir();aviso(`${r.nombre}: ${t('res_'+e)}`);}));
}
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id)return;
 if(id.startsWith('res-si-'))cambiarReserva(id.slice(7),'confirmada');
 if(id.startsWith('res-no-'))cambiarReserva(id.slice(7),'rechazada');
 if(id.startsWith('llego-'))cambiarReserva(id.slice(6),'encasa');
 if(id.startsWith('salio-'))cambiarReserva(id.slice(6),'salio');
 if(id.startsWith('contestar-')){const x=buscarPedido(id.slice(10));if(x)abrirRespuesta(x);}
 if(id.startsWith('rapida-')){const a=$('#f-respuesta');a.value=t('rapida'+id.slice(7));a.focus();}
 if(id.startsWith('listo-')&&vista!=='hoy'){const d={ref:id.slice(6)};enviar('listo',null,d,()=>{const b=document.createElement('button');b.textContent=t('deshacer');b.dataset.prueba='deshacer';b.onclick=()=>enviar('reabrir',null,d,()=>aviso(t('guardado')));aviso(t('listo'),b);});}
});
contenido.addEventListener('submit',e=>{
 if(e.target.id!=='form-respuesta')return;e.preventDefault();const x=respondiendo,f=e.target.elements,texto=f.respuesta.value.trim();if(!texto)return;
 const ok=()=>{salir();aviso(t('enviado2'));};
 if(x.texto)enviar('mensaje',x.cuarto,{de:'casa',texto},ok);else enviar('responder',null,{ref:x.id,texto,precio:+f.precio?.value||0},ok);
});
// Aviso cuando entra algo nuevo al área que se está mirando
let conocidos=null;
function avisarNuevos(area){
 const l=API.deArea(area,estado),n=conocidos&&l.filter(x=>!conocidos.has(x.id)).at(-1);conocidos=new Set(l.map(x=>x.id));if(n)aviso(`${t('nuevo')}: ${room(n.cuarto).nombre}`);
}
