/* Administración: el día, las reservas y la nómina en un solo sitio. */
const PESTANAS=['resumen','reservas','nomina'],COMISION=.15;
let pest=PESTANAS.includes(location.hash.slice(1))?location.hash.slice(1):'resumen',desde=0,periodo=API.periodoDe(API.fecha()),persona=null;
const oidas=()=>{const h=AVES.hoy();return h.length?`${h.length}, ${tr(MN_AVES.find(a=>a.id===h[0].id)?.nombre)||''}`:t('ningunaAun');};
const liq=(p,per=periodo)=>API.liquidar(p,per,estado),pagoDe=(p,per=periodo)=>estado.pagos.find(x=>x.emp===p.id&&x.periodo===per);
const enNomina=per=>estado.empleados.filter(p=>p.activo||pagoDe(p,per)),debe=per=>enNomina(per).filter(p=>!pagoDe(p,per)).reduce((s,p)=>s+liq(p,per).neto,0);
const dato=(k,v,n='',id='')=>`<div class="dato"><dt>${k}</dt><dd ${id?test(id):''}>${v}</dd>${n?`<small>${n}</small>`:''}</div>`;
function verResumen(){
 const r=API.resumen(),f=API.fecha(),oc=MN.CUARTOS.filter(c=>enCasa(c.id).length).length,dir=estado.reservas.filter(x=>x.origen==='directa'&&['confirmada','encasa','salio'].includes(x.estado)),sd=dir.reduce((s,x)=>s+x.total,0),max=Math.max(1,r.comidas,r.bar,r.actividades),per=API.periodoDe(f);
 const ventas=[['comidas',r.comidas],['barVenta',r.bar],['actividades',r.actividades]],pend=[['hoy','cocina'],['recepcion','recepcion'],['aseo','aseo']].map(([v,a])=>[v,API.deArea(a,estado).length]);
 const msg=[t('saludo'),dia(f),'',`${t('ventas')}: ${cop(r.total)}`,...ventas.map(([k,v])=>`${t(k)}: ${cop(v)}`),`${t('ocupadasNoche')}: ${oc} ${t('de')} ${MN.CUARTOS.length}`,`${t('leganHoy')}: ${llegan().length}. ${t('salenHoy')}: ${salen().length}`,`${t('favorito')}: ${r.favorito?`${nombre(MN.BAR,r.favorito[0])} × ${r.favorito[1]}`:t('sinDato')}`,`${t('pendientes')}: ${r.pendientes}`,`${t('avesHoy')}: ${oidas()}`].join('\n');
 return `<section class="venta"><div><strong class="total-dia">${cop(r.total)}</strong><p>${t('vendidoHoy')}</p></div><dl class="barras">${ventas.map(([k,v])=>`<div><dt>${t(k)}</dt><dd>${cop(v)}</dd><i style="--v:${(v/max*100).toFixed(1)}%"></i></div>`).join('')}</dl></section>
 <section class="por-hacer"><h2>${t('porHacer')}</h2><div>${pend.map(([v,n])=>`<a href="${base}${v}/" ${test('pend-'+v)} class="${n?'hay':''}"><b>${n}</b><span>${t(v)}</span></a>`).join('')}</div></section>
 <dl class="datos">${dato(t('ocupadasNoche'),`${oc} <span>${t('de')} ${MN.CUARTOS.length}</span>`,`${t('leganHoy')}: ${llegan().length}. ${t('salenHoy')}: ${salen().length}`,'d-ocupadas')}${dato(t('directasTit'),cop(sd),`${t('ahorro')}: <b>${cop(sd*COMISION)}</b>. ${t('ahorroNota')}`,'d-directas')}${dato(t('porPagar'),cop(debe(per)),nombrePeriodo(per),'d-nomina')}${dato(t('promedio'),r.minutos==null?t('sinDato'):`${r.minutos} ${t('min')}`,`${t('favorito')}: ${r.favorito?`${nombre(MN.BAR,r.favorito[0])} × ${r.favorito[1]}`:t('sinDato')}`)}${dato(t('avesHoy'),esc(oidas()))}</dl>
 <section class="mensaje"><h2>${t('mensaje')}</h2><p class="muted">${t('soloVista')}</p><pre>${esc(msg)}</pre></section>`;
}
// Calendario de 14 noches: cada barra es una estadía
function verReservas(){
 const N=14,d0=API.fecha(desde),fs=Array.from({length:N},(_,i)=>API.fecha(desde+i)),fin=API.fecha(desde+N),nuevas=estado.reservas.filter(r=>r.estado==='nueva');
 const barra=r=>{const a=Math.max(0,API.noches(d0,r.entrada)),b=Math.min(N,API.noches(d0,r.salida));return b>a?`<button type="button" class="tramo ${r.estado} ${r.origen}" style="grid-column:${a+2}/${b+2}" data-clave="${r.id}" ${test('reserva-'+r.id)}><span>${esc(r.nombre)}</span></button>`:'';};
 return `${nuevas.length?`<section class="cola suelta"><div class="cab-cola"><h2>${t('porConfirmarRes')}</h2><b>${nuevas.length}</b></div>${nuevas.map(r=>fichaPedido({...r,reserva:true})).join('')}</section>`:''}
 <div class="mando"><div class="pasos">${act('cal-antes',ico('chevron'),'atras icono',`aria-label="${t('calAntes')}"`)}<b>${corta(d0)} – ${corta(fs[N-1])}</b>${act('cal-despues',ico('chevron'),'icono',`aria-label="${t('calDespues')}"`)}</div>${act('nueva-reserva',ico('mas',18)+t('nuevaReserva'),'prim')}</div>
 <p class="claves"><span class="k directa">${t('directa')}</span><span class="k otro">${t('otroCanal')}</span><span class="k nueva">${t('porConfirmarRes')}</span></p>
 <div class="calendario" tabindex="0" aria-label="${t('reservas')}"><div class="linea cabeza"><span></span>${fs.map(f=>`<span class="${f===API.fecha()?'hoy':''} ${[0,6].includes(new Date(f+'T12:00:00').getDay())?'finde':''}">${dia(f,{weekday:'short'}).slice(0,2)}<b>${+f.slice(8)}</b></span>`).join('')}</div>${MN.CUARTOS.map(c=>`<div class="linea" data-clave="cal-${c.id}"><span class="quien">${c.nombre}</span>${fs.map((f,i)=>`<i class="${f===API.fecha()?'hoy':''}" style="grid-column:${i+2}"></i>`).join('')}${estado.reservas.filter(r=>r.cuarto===c.id&&r.estado!=='rechazada'&&r.entrada<fin&&r.salida>d0).map(barra).join('')}</div>`).join('')}</div>`;
}
function abrirReserva(id){
 const r=estado.reservas.find(x=>x.id===id);if(!r)return;const b={nueva:[['res-si-','confirmarRes','prim'],['res-no-','sinCupo','sec']],confirmada:[['llego-','registrarLlegada','prim'],['res-no-','cancelar','sec']],encasa:[['salio-','registrarSalida','prim']]}[r.estado]||[];
 abrir('reserva',r.nombre,`<div class="cab-aseo">${placa(room(r.cuarto))}<span class="chapa r-${r.estado}">${t('res_'+r.estado)}</span></div><dl class="recibo">${[[t('habitacion'),room(r.cuarto).nombre],[t('entrada'),dia(r.entrada)],[t('salida'),dia(r.salida)],[t('personas'),r.personas],[t('canal'),t(r.origen==='otro'?'otroCanal':'directa')],['Total',r.total?cop(r.total):t('segunFechas')]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${r.nota?`<p>${esc(r.nota)}</p>`:''}<div class="acciones">${b.map(([p,k,c])=>act(p+r.id,t(k),c)).join('')}</div>`);
}
function abrirNueva(){
 abrir('nueva',t('nuevaReserva'),`<form id="form-nueva">${field('nombre',t('nombreP'),`<input id="f-nombre" name="nombre" ${test('n-nombre')} maxlength="40" required>`)}${field('cuarto',t('habitacion'),sel('cuarto',MN.CUARTOS.map(c=>opt(c.id,c.nombre)).join('')))}<div class="dos-campos">${field('entrada',t('entrada'),`<input type="date" id="f-entrada" name="entrada" ${test('n-entrada')} value="${API.fecha(1)}" required>`)}${field('salida',t('salida'),`<input type="date" id="f-salida" name="salida" ${test('n-salida')} value="${API.fecha(2)}" required>`)}</div><div class="fila"><b>${t('personas')}</b>${cantidad('personas',t('personas'),2,1,10)}</div>${field('origen',t('canal'),sel('origen',opt('directa',t('directa'))+opt('otro',t('otroCanal'))))}<button class="prim ancho-btn" ${test('crear-reserva')}>${t('crearReserva')}</button></form>`);
}
// ---------- nómina ----------
const nombrePeriodo=p=>{const [a,b]=API.rango(p);return `${+a.slice(8)} – ${dia(b,{day:'numeric',month:'long',year:'numeric'})}`;};
function verNomina(){
 const l=enNomina(periodo),pag=l.map(p=>pagoDe(p)).filter(Boolean).reduce((s,x)=>s+x.neto,0);
 return `<div class="mando"><div class="pasos">${act('per-antes',ico('chevron'),'atras icono',`aria-label="${t('primera')}"`)}<b>${nombrePeriodo(periodo)}</b>${act('per-despues',ico('chevron'),'icono',`aria-label="${t('siguiente')}"`)}</div>${act('agregar-persona',ico('mas',18)+t('agregarPersona'),'sec')}</div>
 <dl class="datos dos">${dato(t('totalPagar'),cop(debe(periodo)),'','n-debe')}${dato(t('yaPagado'),cop(pag),'','n-pagado')}</dl>
 <div class="gente">${l.map(p=>{const g=pagoDe(p);return `<button type="button" class="persona" data-clave="${p.id}" ${test('persona-'+p.id)}><span class="inicial" aria-hidden="true">${esc(p.nombre.slice(0,1))}</span><span><strong>${esc(p.nombre)}</strong><small>${nombre(MN.CARGOS,p.cargo)}</small></span><b>${cop(g?g.neto:liq(p).neto)}</b><span class="chapa ${g?'limpia':'sucia'}">${t(g?'pagada':'sinPagar')}</span></button>`;}).join('')}</div>
 <p class="muted">${t('notaNomina')}</p>${act('descargar',t('paraContador'),'texto')}`;
}
const lineasDe=(p,L)=>[[`${t('basico')}, ${L.dias} ${t('diasN')}`,L.basico],[t('auxTransporte'),L.aux],...L.lineas.map(x=>[`${nombre(MN.NOVEDADES,x.clase)}${x.cant?` × ${x.cant}`:''}`,x.valor,x.ref]),[t('saludD'),-L.salud],[t('pensionD'),-L.pension]].filter(x=>x[1]);
const reciboHtml=(p,L,quitar)=>`<dl class="recibo">${lineasDe(p,L).map(([k,v,ref])=>`<div class="${v<0?'resta':''}"><dt>${k}${quitar&&ref?act('quitar-'+ref,t('quitar'),'texto'):''}</dt><dd>${cop(v)}</dd></div>`).join('')}${quitar?estado.novedades.filter(n=>n.emp===p.id&&n.periodo===periodo&&n.clase==='ausencia').map(n=>`<div class="resta"><dt>${nombre(MN.NOVEDADES,n.clase)}: ${n.valor}${act('quitar-'+n.id,t('quitar'),'texto')}</dt><dd></dd></div>`).join(''):''}<div class="neto"><dt>${t('netoPagar')}</dt><dd id="neto">${cop(L.neto)}</dd></div></dl>`;
function abrirPersona(id){
 const p=estado.empleados.find(x=>x.id===id);if(!p)return;persona=id;const g=pagoDe(p),L=g?.detalle||liq(p);
 abrir('persona',p.nombre,`<p class="muted">${nombre(MN.CARGOS,p.cargo)}. ${nombrePeriodo(periodo)}</p>${reciboHtml(p,L,!g)}${g?`<p class="hay si">${t('pagadoCon')} ${nombre(MN.MEDIOS,g.medio)}, ${corta(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date(g.creado)))}</p><div class="acciones">${act('comprobante',ico('print',18)+t('comprobante'),'prim')}${act('anular-pago',t('anularPago'),'texto')}</div>`:
 `<form id="form-pago">${field('medio',t('medio'),sel('medio',MN.MEDIOS.map(m=>opt(m.id,tr(m.nombre))).join('')))}<button class="prim ancho-btn" ${test('pagar')} ${L.neto>0?'':'disabled'}>${t('marcarPagada')}</button><p class="muted">${t('soloRegistro')}</p></form>
 <details><summary ${test('ver-novedad')}>${t('agregarNovedad')}</summary><form id="form-novedad">${field('clase',t('tipoNov'),sel('clase',MN.NOVEDADES.map(n=>opt(n.id,tr(n.nombre))).join('')))}<label class="campo" for="f-valor"><span id="pide-valor"></span><input id="f-valor" name="valor" ${test('valor')} type="number" inputmode="decimal" min="0.5" step="any" required></label><button class="sec" ${test('agregar-novedad')}>${t('agregar')}</button></form></details>`}${act('editar-persona',t('editarPersona'),'texto')}`);pideValor();
}
function pideValor(){const f=$('#form-novedad');if(!f)return;const n=MN.NOVEDADES.find(x=>x.id===f.elements.clase.value);$('#pide-valor').textContent=t({horas:'cantHoras',dias:'cantDias',valor:'cantValor'}[n.unidad]);}
function editarPersona(p){
 persona=p?.id||null;abrir('datos',t(p?'editarPersona':'agregarPersona'),`<form id="form-persona">${field('nombre',t('nombreP'),`<input id="f-nombre" name="nombre" ${test('p-nombre')} maxlength="50" value="${esc(p?.nombre||'')}" required>`)}${field('cargo',t('cargo'),sel('cargo',MN.CARGOS.map(c=>opt(c.id,tr(c.nombre),p?.cargo)).join('')))}${field('salario',t('salarioMes'),`<input id="f-salario" name="salario" ${test('p-salario')} type="number" inputmode="numeric" min="0" step="1" value="${p?.salario||minimo()}" required>`)}<label class="switch"><input type="checkbox" role="switch" name="auxilio" ${test('p-auxilio')} ${p&&!p.auxilio?'':'checked'}>${t('auxilioP')}</label>${p?`<label class="switch"><input type="checkbox" role="switch" name="activo" ${test('p-activo')} ${p.activo?'checked':''}>${t('activoP')}</label>`:''}<button class="prim ancho-btn" ${test('guardar-persona')}>${t('guardarP')}</button></form>`);
}
const minimo=()=>(MN.NOMINA[periodo.slice(0,4)]||MN.NOMINA[2027]).minimo;
function imprimirRecibo(p){
 const g=pagoDe(p);$('#recibo')?.remove();document.body.insertAdjacentHTML('beforeend',`<div id="recibo">${logo()}<h1>${t('comprobanteTit')}</h1><p>${esc(p.nombre)}<br>${nombre(MN.CARGOS,p.cargo)}<br>${nombrePeriodo(g.periodo)}</p>${reciboHtml(p,g.detalle||liq(p,g.periodo))}<p>${t('pagadoCon')} ${nombre(MN.MEDIOS,g.medio)}</p><p>${t('demo')}</p></div>`);document.body.classList.add('imprime-recibo');window.print();
}
addEventListener('afterprint',()=>{document.body.classList.remove('imprime-recibo');$('#recibo')?.remove();});
function descargar(){
 const q=v=>{let s=String(v??'');if(/^[=+@\t]|^-(?!\d+$)/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`;},cab=[t('nombreP'),t('cargo'),t('diasN'),t('basico'),t('auxTransporte'),...MN.NOVEDADES.filter(n=>n.unidad!=='dias').map(n=>tr(n.nombre)),t('saludD'),t('pensionD'),t('netoPagar'),t('pagada')];
 const f=enNomina(periodo).map(p=>{const g=pagoDe(p),L=g?.detalle||liq(p),de=id=>L.lineas.filter(x=>x.clase===id).reduce((s,x)=>s+x.valor,0);return [p.nombre,nombre(MN.CARGOS,p.cargo),L.dias,L.basico,L.aux,...MN.NOVEDADES.filter(n=>n.unidad!=='dias').map(n=>de(n.id)),-L.salud,-L.pension,g?g.neto:L.neto,g?nombre(MN.MEDIOS,g.medio):''];});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+[cab,...f].map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=`nomina-${periodo}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function renderCasa(){
 conciliar($('#principal'),`<div class="ancho casa"><div class="titulo-equipo"><h1>${t('hola_duenos')}</h1><p class="fecha">${dia(API.fecha())}</p></div><div class="pestanas" role="group">${PESTANAS.map(k=>act('pest-'+k,t(k),'',`aria-pressed="${pest===k}"`)).join('')}</div><div id="hoja" data-clave="hoja-${pest}">${{resumen:verResumen,reservas:verReservas,nomina:verNomina}[pest]()}</div></div>`);
}
contenido.addEventListener('change',e=>{if(e.target.name==='clase')pideValor();});
contenido.addEventListener('submit',e=>{
 const f=e.target,d=Object.fromEntries(new FormData(f)),mal=k=>{$('#error-panel').textContent=k;};if(!['form-nueva','form-pago','form-novedad','form-persona'].includes(f.id))return;e.preventDefault();
 if(f.id==='form-nueva'){
  const c=room(d.cuarto),n=+d.personas;if(API.noches(d.entrada,d.salida)<1)return mal(t('salidaMal'));if(n>c.cupo)return mal(`${t('noCaben')} ${gente(c.cupo)}.`);
  if(!(c.porCama?API.camas(c.id,d.entrada,d.salida,estado)>=n:API.libre(c.id,d.entrada,d.salida,estado)))return mal(t('chocaRes'));if(!d.nombre.trim())return mal(t('nombreP'));
  ejecutar(async()=>{const ref=await API.enviar('reserva.nueva',c.id,{entrada:d.entrada,salida:d.salida,personas:n,nombre:d.nombre.trim(),origen:d.origen});await API.enviar('reserva.estado',null,{ref,estado:'confirmada'});},()=>{salir();aviso(t('guardado'));});
 }
 const p=estado.empleados.find(x=>x.id===persona);
 if(f.id==='form-pago'){const L=liq(p);enviar('nomina.pago',null,{emp:p.id,periodo,neto:L.neto,medio:d.medio,detalle:L},()=>{abrirPersona(p.id);aviso(`${p.nombre}: ${t('pagada')}`);});}
 if(f.id==='form-novedad'){const n=MN.NOVEDADES.find(x=>x.id===d.clase),v=+d.valor,tope={horas:100,dias:15,valor:2e7}[n.unidad];if(!(v>0&&v<=tope))return mal(t('datoMal'));enviar('novedad',null,{emp:p.id,periodo,clase:d.clase,valor:v},()=>abrirPersona(p.id));}
 if(f.id==='form-persona'){const s=Math.round(+d.salario);if(!d.nombre.trim())return mal(t('nombreP'));if(s<minimo())return mal(`${t('minimoLegal')} ${cop(minimo())}`);enviar('empleado',null,{id:p?.id||'p'+Date.now().toString(36),nombre:d.nombre.trim(),cargo:d.cargo,salario:s,auxilio:!!d.auxilio,activo:p?!!d.activo:true},()=>{salir();aviso(t('guardado'));});}
});
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id)return;const p=estado.empleados.find(x=>x.id===persona);
 if(id.startsWith('pest-')){pest=id.slice(5);history.replaceState(null,'','#'+pest);renderCasa();scrollTo(0,0);}
 if(id==='cal-antes'||id==='cal-despues'){desde+=id==='cal-antes'?-7:7;renderCasa();}
 if(id==='nueva-reserva')abrirNueva();
 if(id.startsWith('reserva-'))abrirReserva(id.slice(8));
 if(id==='per-antes'||id==='per-despues'){periodo=API.mover(periodo,id==='per-antes'?-1:1);renderCasa();}
 if(id==='agregar-persona')editarPersona();
 if(id==='editar-persona')editarPersona(p);
 if(id.startsWith('persona-'))abrirPersona(id.slice(8));
 if(id.startsWith('quitar-'))enviar('novedad.quitar',null,{ref:id.slice(7)},()=>abrirPersona(persona));
 if(id==='anular-pago')enviar('nomina.anular',null,{clave:persona+'|'+periodo},()=>{abrirPersona(persona);aviso(t('guardado'));});
 if(id==='comprobante')imprimirRecibo(p);
 if(id==='descargar')descargar();
});
iniciar(renderCasa,renderCasa);
