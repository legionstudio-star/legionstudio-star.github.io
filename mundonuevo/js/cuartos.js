/* Habitaciones: fotos reales, fechas y reserva directa. Sirve al que no es huésped y al que escanea una placa por curiosidad. */
const BUSCA=(()=>{let g={};try{g=JSON.parse(sessionStorage.getItem('mn.busca'))||{};}catch{}const m=API.fecha(1);return {entrada:g.entrada>=API.fecha()?g.entrada:m,salida:g.salida>(g.entrada>=API.fecha()?g.entrada:m)?g.salida:API.fecha(3),personas:g.personas||2,tipo:'todas',nombre:'',nota:''};})();
const guardaBusca=()=>{try{sessionStorage.setItem('mn.busca',JSON.stringify({entrada:BUSCA.entrada,salida:BUSCA.salida,personas:BUSCA.personas}));}catch{}};
const mias=()=>{try{return JSON.parse(localStorage.getItem('mn.reservas'))||[];}catch{return [];}};
const fotoCuarto=(c,n,extra='loading="lazy"')=>`<img src="${base}media/cuartos/${c.id}-${n}.webp" alt="${esc(`${t('fotoDe')} ${c.nombre} ${n==='m'?'':n}`.trim())}" ${extra}>`;
const GRUPO={Suite:'suites','Habitación':'cuartos','Casa de lujo':'casas',Casa:'casas',Dormitorio:'dormis'};
const precioDe=c=>c.publicada?`<b>${cop(c.tarifa)}</b> ${t(c.porCama?'porCama':'porNoche')}`:t('segunFechas');
const nochesTxt=n=>`${n} ${t(n===1?'nocheN':'nochesN')}`;
const fechasBusca=()=>`${field('entrada',t('entrada'),`<input type="date" id="f-entrada" name="entrada" ${test('entrada')} min="${API.fecha()}" value="${BUSCA.entrada}" required>`)}${field('salida',t('salida'),`<input type="date" id="f-salida" name="salida" ${test('salida')} min="${API.fecha(1)}" value="${BUSCA.salida}" required>`)}${field('personas',t('personas'),sel('personas',Array.from({length:10},(_,i)=>`<option value="${i+1}" ${i+1===+BUSCA.personas?'selected':''}>${i+1}</option>`).join('')))}`;
function listaCuartos(){
 const l=MN.CUARTOS.filter(c=>BUSCA.tipo==='todas'||GRUPO[c.tipo.es]===BUSCA.tipo),cabe=c=>c.cupo>=BUSCA.personas,hay=c=>API.libre(c.id,BUSCA.entrada,BUSCA.salida,estado);
 return l.map(c=>[c,!cabe(c)?2:!hay(c)?1:0]).sort((a,b)=>a[1]-b[1]).map(([c,n])=>`<a class="cuarto ${n?'no':''}" data-clave="${c.id}" href="?h=${c.id}" ${test('ver-'+c.id)}><span class="marco">${fotoCuarto(c,'m')}${n?`<em>${n===2?`${t('hasta')} ${c.cupo}`:t('ocupada')}</em>`:''}</span><span class="info"><strong>${c.nombre}</strong><small>${tr(c.tipo)}. ${t('hasta')} ${gente(c.cupo)}</small><span class="precio">${precioDe(c)}</span></span></a>`).join('');
}
function portadaCuartos(){
 return `${cieloHtml('bajo',`<div class="saludo ancho"><h1>${t('duerma')}</h1><p>${t('duermaTexto')}</p></div>`)}<div class="ancho"><form class="buscador" id="buscador">${fechasBusca()}</form><div class="filtros" role="group">${['todas','suites','cuartos','casas','dormis'].map(k=>act('tipo-'+k,t(k),'',`aria-pressed="${BUSCA.tipo===k}"`)).join('')}</div><div class="lista-cuartos" id="lista-cuartos">${listaCuartos()}</div></div>`;
}
function fichaCuarto(c,conTitulo=true){
 return `<section class="ver-cuarto" data-cuarto="${c.id}"><div class="galeria"><div class="rollo" tabindex="0" aria-label="${esc(c.nombre)}">${Array.from({length:c.fotos},(_,i)=>`<figure>${fotoCuarto(c,i+1,i?'loading="lazy"':'fetchpriority="high"')}</figure>`).join('')}</div>${act('foto-ant',ico('chevron',26),'ant',`aria-label="${t('foto_ant')}"`)}${act('foto-sig',ico('chevron',26),'sig',`aria-label="${t('foto_sig')}"`)}<span class="cuenta-fotos" id="cuenta-fotos">1 / ${c.fotos}</span></div>
 <div class="ancho reserva-cuarto"><div class="sobre">${conTitulo?`<h1>${esc(c.nombre)}</h1>`:`<h2>${esc(c.nombre)}</h2>`}<p class="tipo">${tr(c.tipo)}. ${t('hasta')} ${gente(c.cupo)}</p><p>${tr(c.frase)}</p><p class="precio">${precioDe(c)}</p>${c.publicada?`<small>${t('tarifaRef')}</small>`:''}<div class="con-placa">${placa(c)}${letrero(c)}</div></div>
 <div class="pedir"><div id="mis-reservas">${misReservas(c)}</div><form id="form-reserva" novalidate><div class="fechas">${fechasBusca()}</div><p class="hay" id="hay" role="status"></p>${field('nombre',t('suNombre'),`<input id="f-nombre" name="nombre" ${test('nombre')} maxlength="40" autocomplete="given-name" value="${esc(BUSCA.nombre)}" required>`)}<p class="fila total"><span id="noches-txt"></span><strong id="total-reserva"></strong></p><p class="mal" id="error-reserva" role="alert"></p><button type="submit" class="reservar ancho-btn" id="pedir-hab" ${test('pedir-hab')}>${t('pedirHab')}</button><p class="chico">${t('sinComision')}</p><a class="texto" id="al-motor" target="_blank" rel="noopener noreferrer" ${test('al-motor')}>${t('motorOficial')}</a></form></div></div></section>`;
}
function misReservas(c){
 const l=mias();return estado.reservas.filter(r=>l.includes(r.id)&&r.cuarto===c.id).reverse().map(r=>`<article class="mi-reserva ${r.estado}" data-clave="${r.id}"><strong>${t('suSolicitud')} ${r.codigo}</strong><b>${t('res_'+r.estado)}</b><p>${dia(r.entrada,{day:'numeric',month:'short'})} – ${dia(r.salida,{day:'numeric',month:'short'})}, ${gente(r.personas)}</p>${r.respuesta?`<p class="dice">${esc(r.respuesta)}</p>`:''}</article>`).join('');
}
function calcularReserva(){
 const s=$('.ver-cuarto');if(!s)return;const c=room(s.dataset.cuarto),n=API.noches(BUSCA.entrada,BUSCA.salida),p=+BUSCA.personas,cabe=p<=c.cupo,hay=n>0&&(c.porCama?API.camas(c.id,BUSCA.entrada,BUSCA.salida,estado)>=p:API.libre(c.id,BUSCA.entrada,BUSCA.salida,estado));
 const h=$('#hay');h.textContent=n<=0?t('salidaMal'):!cabe?`${t('noCaben')} ${gente(c.cupo)}.`:t(hay?'libreFechas':'ocupadaFechas');h.className='hay '+(n>0&&cabe&&hay?'si':'no');
 $('#noches-txt').textContent=n>0?nochesTxt(n):'';$('#total-reserva').textContent=n>0?(c.publicada?cop(c.tarifa*n*(c.porCama?p:1)):t('confirmaValor')):'';$('#total-reserva').className=c.publicada?'':'sin';
 $('#pedir-hab').disabled=!(n>0&&cabe&&hay);
 $('#al-motor').href=`${MN.MOTOR_URL}?${c.motor?`roomId=${c.motor}&`:''}checkin=${BUSCA.entrada}&checkout=${n>0?BUSCA.salida:BUSCA.entrada}&adults=${p}&children=0`;
}
function liveCuartos(){
 if($('#lista-cuartos'))conciliar($('#lista-cuartos'),listaCuartos());
 const s=$('.ver-cuarto');if(s){conciliar($('#mis-reservas'),misReservas(room(s.dataset.cuarto)));calcularReserva();}
}
function pasarFoto(d){const r=$('.rollo');if(!r)return;const n=r.children.length,i=Math.round(r.scrollLeft/r.clientWidth);r.scrollTo({left:((i+d+n)%n)*r.clientWidth,behavior:quieto?'auto':'smooth'});}
document.addEventListener('scroll',e=>{if(!e.target.classList?.contains('rollo'))return;const r=e.target,x=$('#cuenta-fotos');if(x)x.textContent=`${Math.min(r.children.length,Math.round(r.scrollLeft/r.clientWidth)+1)} / ${r.children.length}`;},true);
document.addEventListener('keydown',e=>{if(e.target.classList?.contains('rollo')&&/^Arrow(Left|Right)$/.test(e.key)){e.preventDefault();pasarFoto(e.key==='ArrowLeft'?-1:1);}});
document.addEventListener('input',e=>{
 const f=e.target.closest('#buscador,#form-reserva');if(!f)return;const n=e.target.name;if(!(n in BUSCA))return;BUSCA[n]=n==='personas'?+e.target.value:e.target.value;
 if(n==='entrada'&&BUSCA.entrada&&BUSCA.salida<=BUSCA.entrada){const d=new Date(BUSCA.entrada+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+2);BUSCA.salida=d.toISOString().slice(0,10);f.elements.salida.value=BUSCA.salida;}
 guardaBusca();if($('#error-reserva'))$('#error-reserva').textContent='';liveCuartos();
});
document.addEventListener('submit',e=>{
 if(e.target.id==='buscador')return e.preventDefault();
 if(e.target.id!=='form-reserva')return;e.preventDefault();const c=room($('.ver-cuarto').dataset.cuarto),nombreR=e.target.elements.nombre.value.trim();
 if(!nombreR){$('#error-reserva').textContent=t('suNombre');e.target.elements.nombre.focus();return;}if($('#pedir-hab').disabled)return;
 ejecutar(async()=>{const id=await API.enviar('reserva.nueva',c.id,{entrada:BUSCA.entrada,salida:BUSCA.salida,personas:+BUSCA.personas,nombre:nombreR,origen:'directa'});try{localStorage.setItem('mn.reservas',JSON.stringify([...mias(),id].slice(-20)));}catch{}},()=>{liveCuartos();$('#mis-reservas').scrollIntoView({block:'center',behavior:quieto?'auto':'smooth'});aviso(t('llegoRecepcion'));});
});
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id)return;
 if(id==='foto-ant'||id==='foto-sig')pasarFoto(id==='foto-ant'?-1:1);
 if(id.startsWith('tipo-')){BUSCA.tipo=id.slice(5);document.querySelectorAll('.filtros button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.prueba===id));liveCuartos();}
});
