let servicio='cena',desplazamiento=0,sonido=false,audioEquipo,anteriores=null;
const tiempoEspera=x=>Math.max(0,Math.floor(((window.MN_AHORA?new Date(window.MN_AHORA):new Date())-new Date(x.creado))/60000));
const alergias=ids=>ids.map(a=>`<span class="alergia">${esc(nombre(MN.ALERGIAS,a))}</span>`).join('');
const cuando=f=>f===API.fecha()?t('hoyDia'):f===API.fecha(1)?t('manana'):dia(f);
const raciones=x=>[x.veg&&x.veg+' '+t(x.veg===1?'vegUna':'vegVarias'),x.carne&&x.carne+' '+t('conCarne')].filter(Boolean).join(', ');
// Una ficha por cada cosa que pidió un huésped: bar, paseo, transporte, ayuda o comida.
function ficha(x){
 const c=x.comida&&MN.COMIDAS.find(c=>c.id===x.comida);
 return `<article data-clave="${x.id}" class="en-cola">${placa(room(x.cuarto))}<div><p class="espera">${ico('reloj',16)}<span data-min="${x.creado}">${tiempoEspera(x)}</span> ${t('min')} ${t('esperando')}</p><h3>${room(x.cuarto).nombre}</h3><p class="que">${c?`${tr(c.nombre)}, ${cuando(x.fecha)}, ${c.horario}`:esc(detalle(x))}</p>${c?`<p>${raciones(x)}</p>${alergias(x.alergias)}${x.cambio?`<span class="cambio">${t('modificado')}</span>`:''}${x.nota?`<p>${esc(x.nota)}</p>`:''}`:`<small>${datosPedido(x)}</small>`}${act('listo-'+x.id,ico('check',17)+t(c?'recibir':'listo'),'prim')}</div></article>`;
}
function contenidoEquipo(){
 const fecha=API.fecha(desplazamiento),co=API.cocina(fecha,servicio),pend=API.porAtender().reverse(); // lo más nuevo arriba
 const plato=MN.COMIDAS.find(c=>c.id===servicio);
 return `<div class="ancho equipo"><div class="titulo-equipo"><div><h1>${t('servicio')}</h1><p class="fecha">${dia(fecha)}</p></div>${act('sonido',ico('sonido')+`<span>${t('sonido')} · ${t(sonido?'activo':'inactivo')}</span>`,'sec',`aria-pressed="${sonido}"`)}<a class="salto-cola" href="#cola" data-prueba="ver-cola">${t('cola')} (${pend.length}) ${ico('abajo',16)}</a></div><div class="tablero"><section class="cocina"><div class="cab-cocina"><h2>${t('cocina')}</h2><div class="segmentos">${[0,1].map(d=>act('dia-'+d,t(d?'manana':'hoyDia'),'',`aria-pressed="${desplazamiento===d}"`)).join('')}</div></div><div class="pestanas">${MN.COMIDAS.map(c=>act('turno-'+c.id,tr(c.nombre),'',`aria-pressed="${c.id===servicio}"`)).join('')}</div>
 <div class="cifra-cocina"><div><strong>${co.personas}</strong><span>${t('personas')}</span></div><div class="desglose"><span><b>${co.veg}</b> ${t('racionesVeg')}</span>${plato.carne?`<span><b>${co.carne}</b> ${t('carne')}</span>`:''}</div></div>
 <div class="menu-equipo"><p>${esc(tr(estado.menu[servicio]))}</p>${act('menu-'+servicio,t('menu'),'texto')}</div>
 <div class="reservas">${co.lista.map(x=>`<article data-clave="${esc(x.clave)}" class="reserva ${x.estado==='servida'?'hecho':x.vista?'':'nueva'}"><div class="mini">${placa(room(x.cuarto))}</div><div class="res-info"><h3>${room(x.cuarto).nombre}${x.estado==='avisada'&&!x.vista?` <em>${t('esNueva')}</em>`:''}</h3><p>${raciones(x)}</p>${alergias(x.alergias)}${x.cambio?`<span class="cambio">${t('modificado')}</span>`:''}${x.nota?`<p>${esc(x.nota)}</p>`:''}</div>${act('servir-'+x.cuarto,ico('check',17)+t('servida'),'sec',`data-ref="${esc(x.clave)}" ${x.estado==='servida'?'disabled':''}`)}</article>`).join('')||`<p>${t('sinMesas')}</p>`}</div></section>
 <section class="cola" id="cola" tabindex="-1"><div class="cab-cola"><h2>${t('cola')}</h2><b>${pend.length}</b></div>${pend.map(ficha).join('')||`<p>${t('sinCola')}</p>`}</section></div></div>`;
}
function clavesEntrantes(){return new Set(API.porAtender().map(x=>x.id));}
function renderEquipo(){conciliar($('#principal'),contenidoEquipo());anteriores=clavesEntrantes();}
function liveEquipo(){
 const nuevos=clavesEntrantes();
 if(anteriores&&[...nuevos].some(x=>!anteriores.has(x))){
  const x=API.porAtender().filter(x=>!anteriores.has(x.id)).at(-1);aviso(`${t('nuevo')}: ${room(x.cuarto).nombre}`);if(sonido&&audioEquipo){const osc=audioEquipo.createOscillator(),gain=audioEquipo.createGain();osc.frequency.value=740;gain.gain.value=.055;gain.gain.exponentialRampToValueAtTime(.001,audioEquipo.currentTime+.18);osc.connect(gain).connect(audioEquipo.destination);osc.start();osc.stop(audioEquipo.currentTime+.18);}
 }renderEquipo();
}
function conDeshacer(tipo,datos){
 const btn=document.createElement('button');btn.textContent=t('deshacer');btn.dataset.prueba='deshacer';
 btn.onclick=()=>enviar(tipo,null,datos,()=>aviso(t('guardado')));aviso(t(tipo==='reabrir'?'listo':'servida'),btn);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-prueba]'),id=b?.dataset.prueba||'';
 if(id==='sonido'){sonido=!sonido;if(sonido){try{audioEquipo??=new AudioContext();await audioEquipo.resume();}catch{sonido=false;}}renderEquipo();}
 if(id.startsWith('dia-')){desplazamiento=Number(id.slice(4));renderEquipo();}
 if(id.startsWith('turno-')){servicio=id.slice(6);renderEquipo();}
 if(id.startsWith('servir-')){const d={clave:b.dataset.ref};enviar('comida.servida',null,d,()=>conDeshacer('comida.reabrir',d));}
 if(id.startsWith('listo-')){const d={ref:id.slice(6)};enviar('listo',null,d,()=>conDeshacer('reabrir',d));}
 if(id==='menu-'+servicio)abrir('menu',t('menu')+' · '+nombre(MN.COMIDAS,servicio),`<form id="form-menu">${langs.map((l,i)=>field('menu-'+l,['Español','English','Français'][i],`<textarea id="f-menu-${l}" ${test('menu-'+l)} name="${l}" maxlength="500" required>${esc(estado.menu[servicio][l])}</textarea>`)).join('')}<button class="prim" ${test('guardar-menu')}>${t('guardar')}</button></form>`);
});
contenido.addEventListener('submit',e=>{if(e.target.id!=='form-menu')return;e.preventDefault();enviar('menu',null,{comida:servicio,texto:Object.fromEntries(new FormData(e.target))},()=>{salir();aviso(t('guardado'));});});
setInterval(()=>document.querySelectorAll('[data-min]').forEach(el=>{el.textContent=tiempoEspera({creado:el.dataset.min});}),30000);
$('#cabecera').insertAdjacentHTML('afterend',cieloHtml('tira',cresta('blanca')));
iniciar(()=>{renderEquipo();escena();},liveEquipo);