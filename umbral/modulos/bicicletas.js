(() => {
  const {db,lista,dia,campo,opciones,unidad,no,panel,tabla,vista,herramientas,cifras,transaccion,descargar,esc} = UM.gestion;
  const R = UM.biciRegistro, C = UM.biciCredencial;
  const secciones = ['Control de portería','Inscripciones','Pases','Administración','Lo que ve el residente'];
  const porId = id => db.get('bicicletas',id);
  const posicion = b => b.adentro ? 'Adentro' : 'Afuera';
  const columnas = [['Fecha',x=>UM.fechaHora(x.creado)],['Movimiento','tipo'],['Unidad','unidad'],['Titular','nombre'],['Detalle','detalle'],['Guarda','guarda']];
  const historial = () => lista('biciHistorial').sort((a,b)=>b.creado-a.creado);
  function ficha(b) {
    return `<div class="bici-ficha">${C.foto(b)}<div><b>${esc(b.marca)} · ${esc(b.color)}</b>
      <small>${esc(b.dueno)} · ${esc(b.unidad)}</small><strong>Gancho ${esc(b.cupo)}</strong>
      <small>${esc(b.estado)} · ${posicion(b)}</small></div></div>`;
  }
  function credenciales(v,b) {
    function individual(tarjeta) {
      const campoPieza = tarjeta ? 'tarjetaImpresa' : 'marcoImpreso';
      const abierta = tarjeta ? C.imprimir('Tarjeta CR80',C.tarjeta(b),'85.6mm 54mm') : C.imprimir('Calcomanía',C.marco(b),'60mm 30mm');
      if (abierta && !(b[campoPieza] ?? b.impresa)) {
        v.confirmar('¿Se imprimió la pieza? Confirme para retirarla del próximo lote.',()=>db.update('bicicletas',b.id,{[campoPieza]:true}));
      }
    }
    return herramientas(v.boton('Imprimir calcomanía',()=>individual(false)),
      v.boton('Imprimir tarjeta',()=>individual(true)),
      `<a class="btn claro chico" target="_blank" rel="noopener" href="${esc(C.enlace(b))}">Tarjeta digital</a>`);
  }
  function lote(v) {
    const tipo = v.estado.pieza || 'Tarjetas', tarjeta = tipo === 'Tarjetas';
    const campoPieza = tarjeta ? 'tarjetaImpresa' : 'marcoImpreso';
    const nuevas = R.bicis().filter(b=>b.estado==='Activa' && !(b[campoPieza] ?? b.impresa));
    if (!nuevas.length) return no('No hay piezas nuevas de este tipo.');
    const abierta = C.imprimir('Lote de '+tipo.toLowerCase(),nuevas.map(tarjeta ? C.tarjeta : C.marco).join(''),tarjeta?'85.6mm 54mm':'60mm 30mm');
    if (!abierta) return;
    v.confirmar('¿Se imprimieron las '+nuevas.length+' piezas? Confirme para retirarlas de la cola de impresión.',()=>{
      nuevas.forEach(b=>db.update('bicicletas',b.id,{[campoPieza]:true}));
      UM.log('Imprimió lote de bicicletas',tipo+' · '+nuevas.length);
    });
  }
  function registro(v) {
    const listado = UM.buscar(R.bicis(),v.estado.buscar,['dueno','unidad','marca','color','serial','cupo']);
    const b = porId(v.estado.ficha);
    const detalle = b ? panel('Ficha de la bicicleta',ficha(b)+`<p>${esc(b.tipo)} · Serial ${esc(b.serial)}</p><p>Calcomanía <b>${esc(b.codigo)}</b></p>`+
      credenciales(v,b)+v.boton('Editar bicicleta',()=>R.inscribir(v,b))) : '';
    return herramientas(v.boton('Inscribir bicicleta',()=>R.inscribir(v),'oro'),v.filtro('pieza','Piezas del lote',v.estado.pieza||'Tarjetas','select',['Tarjetas','Calcomanías']),v.boton('Imprimir lote',()=>lote(v)))+
      `<div class="bici-flujos">${panel('Bicicletas inscritas',v.filtro('buscar','Buscar por dueño, unidad, serial o gancho',v.estado.buscar||'')+
      '<div class="bici-lista">'+listado.map(x=>v.boton(x.unidad+' · '+x.dueno+' · Gancho '+x.cupo,()=>{v.estado.ficha=x.id;v.dibujar();})).join('')+(listado.length?'':'Sin coincidencias')+'</div>')}${detalle}</div>`;
  }
  function visitante(v) {
    const emitir = ()=>v.form('Pase temporal',[campo('nombre','Nombre del visitante'),campo('documento','Documento'),unidad()],d=>{
      if (!R.valido(d.documento)) return no('Revise el documento.');
      const p = R.nuevoPase(d); v.estado.pase = p.id; UM.log('Emitió pase de bicicleta',p.unidad); UM.toast('Pase creado');
    });
    const p = db.get('biciPases',v.estado.pase);
    const credencial = p ? panel('Pase de '+p.nombre,C.qr(p.codigo)+`<b>${esc(p.codigo)}</b><p>${esc(p.unidad)} · Vence el ${esc(p.vence)} a las 23:59.</p>`+
      v.boton('Imprimir pase',()=>UM.imprimir('Pase de visitante',C.qr(p.codigo)+`<p>${esc(p.nombre)} · ${esc(p.unidad)}</p><p>${esc(p.codigo)} · Válido hasta ${esc(p.vence)} 23:59</p>`))) : '';
    return herramientas(v.boton('Crear pase de visitante',emitir,'oro'))+credencial+panel('Pases de visitante',tabla([['Visitante','nombre'],['Unidad','unidad'],['Vence',x=>esc(x.vence)+' 23:59'],['Estado',x=>x.vence<dia()?'Vencido':posicion(x)],
      ['',x=>v.boton('Ver pase',()=>{v.estado.pase=x.id;v.dibujar();})]],R.pases()));
  }
  function residente(v) {
    const bicis = R.bicis();
    if (!bicis.length) return panel('Mis bicicletas','Todavía no hay bicicletas inscritas.');
    const unidades = [...new Set(bicis.map(b=>b.unidad))].sort();
    const hogar = unidades.includes(v.estado.hogar)?v.estado.hogar:unidades[0];
    const propias = bicis.filter(b=>b.unidad===hogar);
    const b = propias.find(b=>b.serial===v.estado.miSerial) || propias[0];
    const autorizar = ()=>v.form('Autorización temporal',[campo('nombre','Nombre de quien retira'),campo('documento','Documento'),campo('vence','Válida hasta','date',dia())],d=>{
      if (d.vence<dia() || !R.valido(d.documento)) return no('Revise el documento y la fecha de vencimiento.');
      const actual=porId(b.id);
      if (actual?.estado!=='Activa') return no('La bicicleta debe estar activa.');
      db.update('bicicletas',b.id,{autorizados:[...actual.autorizados,{...d,documento:R.documento(d.documento)}]});
      UM.log('Autorizó retiro temporal',b.unidad); UM.toast('Autorización guardada');
    });
    const robo = ()=>v.confirmar('¿Reportar la pérdida de esta bicicleta y bloquear sus movimientos?',()=>{
      if (porId(b.id)?.estado==='Reportada robada') return;
      db.update('bicicletas',b.id,{estado:'Reportada robada'}); R.evento(b,'Reporte de pérdida','Reportado por el residente');
      UM.log('Reporte de robo o pérdida',b.unidad); UM.toast('Bicicleta bloqueada');
    });
    return herramientas(v.filtro('hogar','Unidad de la demo',hogar,'select',unidades),v.filtro('miSerial','Bicicleta',b.serial,'select',propias.map(b=>b.serial)))+
      panel('Mi bicicleta',ficha(b)+herramientas(b.estado==='Activa'?v.boton('Autorizar retiro temporal',autorizar,'oro'):'',b.estado!=='Reportada robada'?v.boton('Reportar robo/pérdida',robo,'rojo'):'')+
        tabla([['Autorizado','nombre'],['Documento','documento'],['Vigencia',a=>esc(a.vence||'Permanente')]],b.autorizados,'Sin autorizaciones'))+
      panel('Historial de mi bicicleta',tabla(columnas,historial().filter(x=>x.bici===b.id)));
  }
  function administracion(v) {
    const bicis = R.bicis(), vigentes=bicis.filter(b=>b.estado!=='Retirada');
    const ganchos = new Map(vigentes.map(b=>[b.cupo,b]));
    const todo = historial(), hoy=dia(), mes=hoy.slice(0,7);
    const datos = [['Inscritas',vigentes.length],['Adentro ahora',bicis.filter(b=>b.adentro).length],['Cupos libres',R.capacidad()-ganchos.size],
      ['Movimientos hoy',todo.filter(x=>['Entrada','Salida'].includes(x.tipo)&&dia(x.creado)===hoy).length],['Alertas del mes',todo.filter(x=>x.tipo==='Alerta'&&dia(x.creado).startsWith(mes)).length]];
    const abandonadas = vigentes.filter(b=>Date.now()-(b.ultimo||b.creado)>=60*86400000);
    const filtrado = UM.buscar(todo,v.estado.q,['unidad','nombre','detalle','guarda']).filter(x=>(!v.estado.fecha || dia(x.creado)===v.estado.fecha)&&(!v.estado.mov||v.estado.mov==='Todos'||x.tipo===v.estado.mov));
    const mapa = Array.from({length:R.capacidad()},(_,i)=>{
      const b=ganchos.get(i+1);
      return `<span class="${b?'asignado':''}"><b>${i+1}</b><small>${b?esc(b.unidad):'Libre'}</small></span>`;
    }).join('');
    const cfg = db.conf('biciCobro',{activo:false,valor:0});
    function configurar() {
      v.form('Configurar cupos y cobro',[campo('capacidad','Total de ganchos','number',R.capacidad()),opciones('cobro','Cobro mensual',['Desactivado','Activo'],cfg.activo?'Activo':'Desactivado'),
        campo('valor','Valor por gancho (COP)','number',cfg.valor)],d=>{
        const mayor = Math.max(1,...R.bicis().filter(b=>b.estado!=='Retirada').map(b=>b.cupo));
        if (!Number.isSafeInteger(d.capacidad)||d.capacidad<mayor||d.capacidad>5000) return no('La capacidad debe cubrir los ganchos asignados, hasta 5.000.');
        if (!Number.isSafeInteger(d.valor)||d.valor<0||(d.cobro==='Activo'&&!d.valor)) return no('Indique el valor mensual en pesos.');
        db.setConf('biciCapacidad',d.capacidad); db.setConf('biciCobro',{activo:d.cobro==='Activo',valor:d.valor}); UM.log('Configuró cupos y cobro'); UM.toast('Configuración guardada');
      });
    }
    const cobrar = ()=>v.confirmar('¿Generar las cuotas de '+mes+' a '+UM.pesos(cfg.valor)+' por gancho asignado?',()=>{
      const tarifa=db.conf('biciCobro',{}); if(!tarifa.activo||tarifa.valor!==cfg.valor) return no('La tarifa cambió. Revise el cobro.');
      const cuotas=lista('cuotas'), facturados=new Set(cuotas.filter(c=>c.mes===mes && c.origen==='biciparqueadero').map(c=>c.cupo));
      const vence = new Date(Date.UTC(+mes.slice(0,4),+mes.slice(5),0,12)).toISOString().slice(0,10);
      const nuevas=R.bicis().filter(b=>b.estado!=='Retirada'&&!facturados.has(b.cupo)).map(b=>({...UM.cuotaExtra(b.unidad,mes,'Biciparqueadero · Gancho '+b.cupo,tarifa.valor,vence),origen:'biciparqueadero',cupo:b.cupo,bici:b.id}));
      if (!nuevas.length) return no('No hay cupos pendientes de cobro este mes.');
      db.set('cuotas',[...nuevas,...cuotas]); UM.log('Generó cuotas de biciparqueadero',mes+' · '+nuevas.length); UM.toast(nuevas.length+' cuotas generadas');
    });
    const colsAb = [['Gancho','cupo'],['Unidad','unidad'],['Dueño','dueno'],['Última actividad',b=>UM.fecha(b.ultimo||b.creado)]];
    function csv() {
      const celda = texto=>'"'+String(texto).replace(/^[\s]*[=+@\-\t\r]/,m=>"'"+m).replaceAll('"','""')+'"';
      const filas=[columnas.map(c=>c[0]),...filtrado.map(x=>[UM.fechaHora(x.creado),x.tipo,x.unidad,x.nombre,x.detalle,x.guarda])];
      descargar('biciparqueadero-'+hoy+'.csv','\uFEFF'+filas.map(row=>row.map(celda).join(';')).join('\r\n'),'text/csv;charset=utf-8');
    }
    return cifras(datos)+panel('Cupos y cobro mensual',herramientas(v.boton('Configurar cupos y cobro',configurar),cfg.activo?v.boton('Generar cuotas del mes',cobrar,'oro'):'')+
      '<p>'+ (cfg.activo?UM.pesos(cfg.valor)+' por gancho al mes.':'Cobro desactivado.')+'</p><div class="bici-mapa">'+mapa+'</div>')+
      panel('Abandonadas · 60 días sin movimiento',tabla(colsAb,abandonadas))+
      panel('Historial',herramientas(v.filtro('q','Buscar por unidad o persona',v.estado.q||''),v.filtro('fecha','Fecha',v.estado.fecha||'','date'),
        v.filtro('mov','Movimiento',v.estado.mov||'Todos','select',['Todos',...new Set(todo.map(x=>x.tipo))]),v.boton('Exportar CSV',csv),
        v.boton('Imprimir informe',()=>UM.gestion.print('Informe de biciparqueadero · '+hoy,tabla([['Indicador',x=>esc(x[0])],['Valor',x=>esc(x[1])]],datos)+'<h2>Abandonadas</h2>'+tabla(colsAb,abandonadas)+'<h2>Historial filtrado</h2>'+tabla(columnas,filtrado))))+tabla(columnas,filtrado));
  }
  function render(el) {
    let camara, sesionCamara=0;
    const cerrarCamara = () => { sesionCamara++; camara?.getTracks().forEach(t=>t.stop()); camara=null; };
    const s = {respuesta:null,pendiente:null,ocupado:false};
    async function leer(texto) {
      if (s.ocupado || !raiz.isConnected) return;
      s.ocupado=true; cerrarCamara();
      try {
        const codigo=texto.trim().toUpperCase();
        const resultado=await transaccion(()=>{
          if (!raiz.isConnected || v.estado.tab && v.estado.tab!==secciones[0]) return;
          if (s.pendiente?.salida) return R.cambiar(s.pendiente.id,false,codigo);
          const b=R.bicis().find(b=>b.codigo===codigo);
          if (b) {
            if (b.estado!=='Activa') return R.alerta(b,b.estado);
            return {pendiente:{id:b.id,salida:b.adentro}};
          }
          const p=R.pases().find(p=>p.codigo===codigo);
          if (p) {
            if (p.vence!==dia()) return {error:true,titulo:'Pase vencido',detalle:'Emita un pase de hoy.'};
            return {pendiente:{pase:p.id,salida:p.adentro}};
          }
          return {error:true,titulo:'Código no reconocido',detalle:'Lea la calcomanía del marco o el pase de visitante.'};
        });
        s.pendiente=resultado?.pendiente; s.respuesta=resultado?.pendiente?null:resultado;
      } finally {s.ocupado=false; v.dibujar(); foco();}
    }
    function foco() {raiz.querySelector('[name=lectura]')?.focus({preventScroll:true});}
    async function confirmarMovimiento() {
      if (s.ocupado || !s.pendiente) return;
      s.ocupado=true;
      const pte=s.pendiente;
      try {
        s.respuesta=await transaccion(()=>{
          if (!raiz.isConnected) return;
          if (!pte.pase) return R.cambiar(pte.id,true,'');
          const p=db.get('biciPases',pte.pase);
          if (!p || p.vence!==dia() || p.adentro!==pte.salida) return {error:true,titulo:'Revise nuevamente el pase'};
          return R.movimiento(p,!p.adentro,p.nombre,'biciPases');
        });
      } finally {s.pendiente=null;s.ocupado=false;v.dibujar();foco();}
    }
    async function escanear() {
      cerrarCamara();
      const numero=sesionCamara;
      const video=raiz.querySelector('video');
      try {
        if (!window.BarcodeDetector || !navigator.mediaDevices) throw Error();
        const detector=new BarcodeDetector({formats:['qr_code']});
        const flujo=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
        if (!video.isConnected || sesionCamara!==numero) {flujo.getTracks().forEach(t=>t.stop());return;}
        camara=flujo;video.srcObject=flujo;video.hidden=false;await video.play();
        while (sesionCamara===numero && video.isConnected) {
          const [qr]=await detector.detect(video);
          if (sesionCamara!==numero || !video.isConnected) return;
          if (qr) {await leer(qr.rawValue);return;}
          await new Promise(r=>setTimeout(r,180));
        }
      } catch {
        if (sesionCamara===numero) {UM.toast('Use el lector USB o escriba el código.','error');foco();}
      } finally {if (sesionCamara===numero) cerrarCamara();video.hidden=true;}
    }
    function control(v) {
      const p=s.pendiente, b=p?.id && porId(p.id), pase=p?.pase && db.get('biciPases',p.pase);
      const titulo=b?.adentro?'Verificar quién retira':pase?'Pase de visitante':'Leer calcomanía';
      const peticion=b?.adentro?'Tarjeta del dueño o documento verificado':'Código del marco o del pase';
      return `<section class="panel gestion-panel bici-lector"><h2>${titulo}</h2>${b?ficha(b):''}${pase?'<b>'+esc(pase.nombre)+' · '+esc(pase.unidad)+'</b>':''}
        ${s.respuesta?`<div role="status" class="bici-respuesta ${s.respuesta.error?'error':'ok'}"><strong>${esc(s.respuesta.titulo)}</strong><span>${esc(s.respuesta.detalle)}</span></div>`:''}
        ${(!p || b && p.salida)?`<form><label>${peticion}<input name="lectura" autocomplete="off" maxlength="100" required></label><button class="btn">Verificar</button></form>
        ${v.boton('Escanear',escanear,'oro')}<video muted playsinline hidden></video>`:''}
        ${p && (!p.salida||pase)?v.boton(p.salida?'Registrar SALIDA':'Registrar ENTRADA',confirmarMovimiento,'oro'):''}
        ${p?v.boton('Cancelar lectura',()=>{cerrarCamara();s.pendiente=null;s.respuesta=null;v.dibujar();foco();}):''}</section>`;
    }
    const admin=UM.usuario.rol==='admin';
    const tabs=secciones.filter((_,i)=>i===0||i===2||admin&&(i!==4||UM.modo==='demo'));
    const v=vista(el,v=>{
      const tab=v.estado.tab||secciones[0];
      const nav=tabs.map(t=>v.boton(t,()=>{cerrarCamara();s.pendiente=null;s.respuesta=null;v.estado.tab=t;v.dibujar();if(t===secciones[0]) foco();},t===tab?'oro':'claro')).join('');
      const contenido=[control,registro,visitante,administracion,residente][secciones.indexOf(tab)](v);
      return '<nav class="bici-tabs" aria-label="Biciparqueadero">'+nav+'</nav>'+contenido;
    });
    const raiz=el.firstElementChild;
    raiz.onsubmit=e=>{e.preventDefault();const input=e.target.elements.lectura;if(input?.value.trim()) leer(input.value);};
    const observador=new MutationObserver(()=>{if(!raiz.isConnected){cerrarCamara();observador.disconnect();}});
    observador.observe(document.querySelector('#raiz'),{childList:true,subtree:true});
    foco();
  }
  UM.modulo({id:'bicicletas',nombre:'Biciparqueadero',grupo:'Portería',icono:C.icono,semilla:R.semilla,render});
})();
