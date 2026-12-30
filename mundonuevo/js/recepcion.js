/* Recepción: responde mensajes, confirma transporte y reservas, registra llegadas y salidas. */
const filaEstadia=(r,accion)=>`<article class="estadia" data-clave="${r.id}">${placa(room(r.cuarto))}<div><h3>${esc(r.nombre)}</h3><p>${room(r.cuarto).nombre}, ${gente(r.personas)}, ${t('hastaEl')} ${corta(r.salida)}</p>${accion==='llego'?chapaAseo(r.cuarto):''}</div>${accion?act(accion+'-'+r.id,t(accion==='llego'?'registrarLlegada':'registrarSalida'),'sec'):''}</article>`;
function renderRecepcion(){
 const l=API.deArea('recepcion',estado).reverse(),a=llegan(),b=salen(),c=estado.reservas.filter(r=>r.estado==='encasa'&&!b.includes(r));
 conciliar($('#principal'),`<div class="ancho equipo"><div class="titulo-equipo"><h1>${t('recepcion')}</h1><p class="fecha">${dia(API.fecha())}</p></div><div class="tablero"><section class="cola"><div class="cab-cola"><h2>${t('cola')}</h2><b>${l.length}</b></div>${l.map(fichaPedido).join('')||vacioTx('sinCola')}</section>
 <div class="lado"><section><h2>${t('leganHoy')} <b>${a.length}</b></h2>${a.map(r=>filaEstadia(r,'llego')).join('')||vacioTx('nadieLlega')}</section><section><h2>${t('salenHoy')} <b>${b.length}</b></h2>${b.map(r=>filaEstadia(r,'salio')).join('')||vacioTx('nadieSale')}</section><section><h2>${t('enCasa')} <b>${c.length}</b></h2>${c.map(r=>filaEstadia(r,'salio')).join('')}</section></div></div></div>`);
}
iniciar(()=>{renderRecepcion();avisarNuevos('recepcion');},()=>{renderRecepcion();avisarNuevos('recepcion');});
