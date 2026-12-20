/* Control del hostal: inventario (aseo, lencería, baño, cocina), gastos y resumen del mes. Lo monta recepcion.js en la pestaña "Control". */
(() => {
  const {t,esc,ico,campo,opciones,area,modal,enviar,aviso,fecha,dinero}=BO;
  const CAT_INV=[['aseo',t('Aseo','Cleaning')],['bano',t('Baños','Bathrooms')],['lenceria',t('Lencería y lavandería','Linen & laundry')],['cocina',t('Cocina','Kitchen')],['mantenimiento',t('Mantenimiento','Maintenance')],['oficina',t('Oficina','Office')],['otro',t('Otro','Other')]];
  const CAT_GAS=[['aseo',t('Aseo','Cleaning')],['lenceria',t('Lencería','Linen')],['comida',t('Comida y desayunos','Food')],['servicios',t('Servicios (luz, agua, internet)','Utilities')],['mantenimiento',t('Mantenimiento','Maintenance')],['personal',t('Personal y pagos','Staff')],['lavanderia',t('Lavandería','Laundry')],['arriendo',t('Arriendo','Rent')],['impuestos',t('Impuestos','Taxes')],['publicidad',t('Publicidad','Marketing')],['transporte',t('Transporte','Transport')],['otro',t('Otro','Other')]];
  const METODOS=[['efectivo',t('Efectivo','Cash')],['transferencia',t('Transferencia','Transfer')],['tarjeta',t('Tarjeta','Card')],['otro',t('Otro','Other')]];
  const nom=(arr,k)=>(arr.find(x=>x[0]===k)||[k,k])[1];
  const num=n=>{const v=Number(n||0);return Number.isInteger(v)?String(v):v.toLocaleString('es-CO',{maximumFractionDigits:2});};
  const hoy=()=>BO.hoy();
  let st={sub:'resumen',mes:hoy().slice(0,8)+'01',cat:'todo',buscar:'',db:null};

  function bajo(i){return Number(i.minimo)>0&&Number(i.cantidad)<=Number(i.minimo);}
  function mesTxt(m){const x=new Intl.DateTimeFormat(t('es-CO','en-GB'),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'T12:00:00Z'));return x.charAt(0).toUpperCase()+x.slice(1);}
  function mover(m,d){const x=new Date(m+'T12:00:00Z');x.setUTCMonth(x.getUTCMonth()+d);return x.toISOString().slice(0,8)+'01';}

  function resumen(db){
    const r=db.resumen||{},faltan=db.items.filter(bajo);
    const cats=Object.entries(db.por_categoria||{}).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...cats.map(c=>c[1]));
    return '<div class="stats ctl-stats">'
      +'<div class="stat"><b>'+dinero(r.ingresos||0)+'</b>'+t('Ingresos del mes','Income this month')+'<small class="smallgap" style="display:block">'+t('Reservas','Bookings')+' '+dinero(r.ingresos_reservas||0)+' · '+t('pedidos','requests')+' '+dinero(r.ingresos_pedidos||0)+'</small></div>'
      +'<div class="stat"><b>'+dinero(r.gastos||0)+'</b>'+t('Gastos del mes','Expenses this month')+'</div>'
      +'<div class="stat"><b style="color:'+((r.ganancia||0)<0?'#89281c':'var(--forest)')+'">'+dinero(r.ganancia||0)+'</b>'+t('Queda (ingresos − gastos)','Left (income − expenses)')+'</div>'
      +'</div>'
      +'<div class="ctl-two">'
      +'<section class="pane"><div class="titleline"><h3>'+t('Por reponer','To restock')+' ('+faltan.length+')</h3><button class="soft" data-ctl-sub="inventario">'+t('Ver inventario','See inventory')+'</button></div>'
        +(faltan.length?'<div class="roster smallgap">'+faltan.map(i=>'<div class="rowitem"><div><strong>'+esc(i.nombre)+'</strong><br><small>'+t('Quedan','Left')+' '+num(i.cantidad)+' '+esc(i.unidad)+' · '+t('mínimo','minimum')+' '+num(i.minimo)+'</small></div><button class="btn" data-ctl-mov="entrada" data-id="'+i.id+'">'+t('Compré','Bought')+'</button></div>').join('')+'</div>'
          :'<p class="muted smallgap">'+t('Todo está sobre el mínimo.','Everything is above the minimum.')+'</p>')
      +'</section>'
      +'<section class="pane"><div class="titleline"><h3>'+t('¿En qué se fue la plata?','Where the money went')+'</h3><button class="soft" data-ctl-gasto>'+t('Registrar gasto','Add expense')+'</button></div>'
        +(cats.length?'<div class="ctl-bars smallgap">'+cats.map(([k,v])=>'<div class="ctl-bar"><span>'+esc(nom(CAT_GAS,k))+'</span><i style="--w:'+Math.max(4,Math.round(v/max*100))+'%"></i><b>'+dinero(v)+'</b></div>').join('')+'</div>'
          :'<p class="muted smallgap">'+t('Todavía no hay gastos este mes.','No expenses this month yet.')+'</p>')
      +'</section></div>'
      +'<p class="muted gap">'+t('Inventario valorizado (cantidad × último costo): ','Stock value (quantity × last cost): ')+'<strong>'+dinero(r.valor_inventario||0)+'</strong></p>';
  }

  function inventario(db){
    const q=BO.norm?BO.norm(st.buscar):st.buscar.toLowerCase();
    const lista=db.items.filter(i=>(st.cat==='todo'||(st.cat==='reponer'?bajo(i):i.categoria===st.cat))&&(!q||(BO.norm?BO.norm(i.nombre+' '+(i.descripcion||'')+' '+(i.proveedor||'')):(i.nombre+' '+(i.descripcion||'')+' '+(i.proveedor||'')).toLowerCase()).includes(q)));
    const chips=[['todo',t('Todo','All')],['reponer',t('Por reponer','To restock')+' ('+db.items.filter(bajo).length+')'],...CAT_INV.filter(c=>db.items.some(i=>i.categoria===c[0]))];
    return '<div class="titleline"><div class="inline">'+chips.map(([k,s])=>'<button class="tab '+(st.cat===k?'active':'')+'" data-ctl-cat="'+k+'">'+esc(s)+'</button>').join('')+'</div><button class="btn" data-ctl-item>'+t('Agregar artículo','Add item')+'</button></div>'
      +'<label class="ctl-search gap">'+t('Buscar','Search')+'<input type="search" id="ctl-buscar" value="'+esc(st.buscar)+'" placeholder="'+t('Ej: papel, cloro, toallas','E.g. paper, bleach, towels')+'"></label>'
      +'<div class="roster gap">'+(lista.map(i=>'<div class="rowitem ctl-row'+(bajo(i)?' ctl-low':'')+'"><button class="ctl-name" data-ctl-edit="'+i.id+'"><strong>'+esc(i.nombre)+'</strong><small>'+esc(nom(CAT_INV,i.categoria))+(i.costo?' · '+dinero(i.costo)+' / '+esc(i.unidad):'')+(i.proveedor?' · '+esc(i.proveedor):'')+'</small>'+(i.descripcion?'<small class="ctl-desc">'+esc(i.descripcion)+'</small>':'')+'<small class="ctl-edit">'+t('Editar','Edit')+'</small></button>'
        +'<div class="ctl-qty"><b>'+num(i.cantidad)+'</b> <span>'+esc(i.unidad)+'</span>'+(bajo(i)?'<span class="status s-pendiente">'+t('Reponer','Restock')+'</span>':'')+'<small>'+t('mín.','min.')+' '+num(i.minimo)+'</small></div>'
        +'<div class="inline ctl-acts"><button class="soft" data-ctl-mov="salida" data-id="'+i.id+'">'+t('Usé','Used')+'</button><button class="soft" data-ctl-mov="entrada" data-id="'+i.id+'">'+t('Compré','Bought')+'</button><button class="soft" data-ctl-mov="ajuste" data-id="'+i.id+'">'+t('Contar','Count')+'</button></div></div>').join('')
        ||'<p class="muted">'+t('No hay artículos con ese filtro.','No items match.')+'</p>')+'</div>'
      +(db.movimientos.length?'<details class="pane gap"'+(st.hist?' open':'')+'><summary><strong>'+t('Últimos movimientos','Latest movements')+'</strong></summary><div class="tablewrap smallgap"><table><thead><tr><th>'+t('Cuándo','When')+'</th><th>'+t('Artículo','Item')+'</th><th>'+t('Qué pasó','What')+'</th><th>'+t('Quedó','Now')+'</th><th>'+t('Quién','Who')+'</th><th></th></tr></thead><tbody>'
        +db.movimientos.slice(0,40).map(m=>'<tr><td>'+fecha(String(m.creado).slice(0,10),true)+'</td><td>'+esc(m.nombre)+'</td><td>'+({entrada:'+ '+num(m.cantidad)+(m.costo_total?' · '+dinero(m.costo_total):''),salida:'− '+num(m.cantidad),ajuste:t('Conteo: ','Count: ')+num(m.cantidad)})[m.tipo]+(m.nota?'<br><small>'+esc(m.nota)+'</small>':'')+'</td><td>'+num(m.despues)+' '+esc(m.unidad)+'</td><td>'+esc(m.quien||'')+'</td><td>'+(m.tipo!=='ajuste'||m.ultimo?'<button class="textbtn" data-ctl-undo="'+m.id+'">'+t('Deshacer','Undo')+'</button>':'')+'</td></tr>').join('')+'</tbody></table></div></details>':'');
  }

  function gastos(db){
    const total=db.gastos.reduce((s,g)=>s+Number(g.monto),0);
    return '<div class="titleline"><h3>'+t('Gastos de ','Expenses for ')+esc(mesTxt(st.mes))+' · '+dinero(total)+'</h3><button class="btn" data-ctl-gasto>'+t('Registrar gasto','Add expense')+'</button></div>'
      +(db.gastos.length?'<div class="tablewrap gap"><table><thead><tr><th>'+t('Fecha','Date')+'</th><th>'+t('Concepto','Item')+'</th><th>'+t('Categoría','Category')+'</th><th>'+t('Valor','Amount')+'</th><th>'+t('Pago','Paid')+'</th><th></th></tr></thead><tbody>'
        +db.gastos.map(g=>'<tr><td>'+fecha(g.fecha,true)+'</td><td>'+esc(g.concepto)+(g.proveedor?'<br><small>'+esc(g.proveedor)+'</small>':'')+(g.nota?'<br><small>'+esc(g.nota)+'</small>':'')+'</td><td>'+esc(nom(CAT_GAS,g.categoria))+'</td><td><strong>'+dinero(g.monto)+'</strong></td><td>'+esc(nom(METODOS,g.metodo))+'<br><small>'+esc(g.quien||'')+'</small></td><td><button class="textbtn" data-ctl-gedit="'+g.id+'">'+t('Editar','Edit')+'</button></td></tr>').join('')+'</tbody></table></div>'
        :'<p class="muted gap">'+t('No hay gastos registrados este mes. Las compras que marcas en el inventario con su valor también aparecen aquí.','No expenses this month. Purchases you log in the inventory with a cost also show up here.')+'</p>');
  }

  function html(db){
    const subs=[['resumen',t('Resumen','Summary')],['inventario',t('Inventario','Inventory')+(db.resumen?.bajo_minimo?' <span class="contador">'+db.resumen.bajo_minimo+'</span>':'')],['gastos',t('Gastos','Expenses')]];
    return '<div class="titleline"><h2>'+t('Control','Control')+'</h2><div class="inline"><button class="circle" data-ctl-mes="-1" aria-label="'+t('Mes anterior','Previous month')+'">'+ico('prev')+'</button><strong class="ctl-mes">'+esc(mesTxt(st.mes))+'</strong><button class="circle" data-ctl-mes="1" aria-label="'+t('Mes siguiente','Next month')+'"'+(st.mes>=hoy().slice(0,8)+'01'?' disabled':'')+'>'+ico('next')+'</button></div></div>'
      +'<nav class="subnav gap">'+subs.map(([k,s])=>'<button class="tab '+(st.sub===k?'active':'')+'" data-ctl-sub="'+k+'">'+s+'</button>').join('')+'</nav>'
      +({resumen,inventario,gastos})[st.sub](db);
  }

  function formItem(ctx,i){
    const dlg=modal(i?t('Editar artículo','Edit item'):t('Agregar artículo','Add item'),'<form class="stack"><div class="fields">'
      +campo(t('Nombre','Name'),'nombre','text',i?.nombre||'')+opciones(t('Categoría','Category'),'categoria',CAT_INV,i?.categoria||'aseo')
      +campo(t('Unidad (rollos, litros, kg...)','Unit (rolls, liters, kg...)'),'unidad','text',i?.unidad||'unidades')
      +campo(t('Avisarme cuando queden','Warn me when there are'),'minimo','number',i?num(i.minimo):'1','min="0" step="any" required')
      +campo(t('Cuántos hay ahora','How many now'),'cantidad','number',i?num(i.cantidad).replace(',','.'):'0','min="0" step="any" required')
      +campo(t('Costo por unidad (opcional)','Cost per unit (optional)'),'costo','number',i?.costo??'','min="0" step="1"')
      +campo(t('Dónde se compra (opcional)','Where to buy (optional)'),'proveedor','text',i?.proveedor||'','placeholder="'+t('Ej: Distribuidora Palomino, 300...','E.g. local store')+'"')
      +area(t('Descripción o notas (opcional)','Description or notes (optional)'),'descripcion',i?.descripcion||'')
      +'</div>'+aviso+'<div class="btnrow"><button type="submit" class="btn">'+t('Guardar','Save')+'</button>'+(i?'<button type="button" class="soft" data-borrar>'+t('Quitar del inventario','Remove')+'</button>':'')+'</div></form>');
    enviar(dlg.querySelector('form'),async v=>{await ctx.rpc('bo_admin_item',{p_datos:{...v,...(i?{id:i.id}:{})}});dlg.close();ctx.ok(t('Artículo guardado','Item saved')+' · '+v.nombre);});
    dlg.querySelector('[data-borrar]')?.addEventListener('click',()=>{const d2=modal(t('Quitar del inventario','Remove item'),'<form class="stack"><p>'+esc(i.nombre)+'</p><p class="muted">'+t('Deja de aparecer en el inventario. Los gastos ya anotados no se borran.','It disappears from the inventory. Logged expenses stay.')+'</p>'+aviso+'<button type="submit" class="btn">'+t('Quitar','Remove')+'</button></form>');enviar(d2.querySelector('form'),async()=>{await ctx.rpc('bo_admin_item',{p_datos:{id:i.id,borrar:true}});d2.close();ctx.ok(t('Artículo quitado','Item removed')+' · '+i.nombre);});});
  }

  function formMov(ctx,i,tipo){
    const tit={entrada:t('Compré','Bought'),salida:t('Usé / gasté','Used'),ajuste:t('Contar lo que hay','Count stock')}[tipo];
    const dlg=modal(tit+' · '+i.nombre,'<form class="stack"><p class="muted">'+t('Hay ahora','Now')+': <strong>'+num(i.cantidad)+' '+esc(i.unidad)+'</strong></p><div class="fields">'
      +campo(tipo==='ajuste'?t('Cuántos hay de verdad','Actual quantity'):t('Cantidad','Quantity')+' ('+i.unidad+')','cantidad','number',tipo==='ajuste'?num(i.cantidad):'1','min="0" step="any" required autofocus')
      +(tipo==='entrada'?campo(t('Cuánto pagué en total (opcional)','Total paid (optional)'),'costo','number','','min="0" step="1"'):'')
      +campo(t('Nota (opcional)','Note (optional)'),'nota','text','',tipo==='entrada'?'placeholder="'+t('Ej: tienda de Don José','E.g. corner shop')+'"':'')
      +'</div>'+(tipo==='entrada'?'<p class="muted">'+t('Si pones el valor, queda también como gasto del mes.','If you add the amount, it is also logged as an expense.')+'</p>':'')+aviso+'<button type="submit" class="btn">'+t('Guardar','Save')+'</button></form>');
    enviar(dlg.querySelector('form'),async v=>{
      const r=await ctx.rpc('bo_admin_mov',{p_item:i.id,p_tipo:tipo,p_cantidad:Number(v.cantidad),p_costo:v.costo?Number(v.costo):null,p_nota:v.nota||''});
      dlg.close();ctx.ok(i.nombre+' · '+t('quedan','now')+' '+num(r.cantidad)+' '+i.unidad+(r.bajo_minimo?' · '+t('hay que reponer','restock needed'):''));
    });
  }

  function formGasto(ctx,g){
    const dlg=modal(g?t('Editar gasto','Edit expense'):t('Registrar gasto','Add expense'),'<form class="stack"><div class="fields">'
      +campo(t('¿En qué fue?','What for?'),'concepto','text',g?.concepto||'','required placeholder="'+t('Ej: recibo de la luz','E.g. electricity bill')+'"')
      +campo(t('Valor (pesos)','Amount (COP)'),'monto','number',g?.monto||'','min="1" step="1" required')
      +opciones(t('Categoría','Category'),'categoria',CAT_GAS,g?.categoria||'otro')+campo(t('Fecha','Date'),'fecha','date',g?.fecha||hoy())
      +opciones(t('Cómo se pagó','Paid with'),'metodo',METODOS,g?.metodo||'efectivo')+campo(t('Proveedor (opcional)','Supplier (optional)'),'proveedor','text',g?.proveedor||'','')
      +area(t('Nota (opcional)','Note (optional)'),'nota',g?.nota||'')
      +'</div>'+aviso+'<div class="btnrow"><button type="submit" class="btn">'+t('Guardar','Save')+'</button>'+(g?'<button type="button" class="soft" data-borrar>'+t('Borrar gasto','Delete')+'</button>':'')+'</div></form>');
    enviar(dlg.querySelector('form'),async v=>{await ctx.rpc('bo_admin_gasto',{p_datos:{...v,...(g?{id:g.id}:{})}});if(v.fecha.slice(0,8)+'01'!==st.mes)st.mes=v.fecha.slice(0,8)+'01';dlg.close();ctx.ok(t('Gasto guardado','Expense saved')+' · '+dinero(Number(v.monto)));});
    dlg.querySelector('[data-borrar]')?.addEventListener('click',()=>{const d2=modal(t('Borrar gasto','Delete expense'),'<form class="stack"><p>'+esc(g.concepto)+' · '+dinero(g.monto)+'</p>'+aviso+'<button type="submit" class="btn">'+t('Borrar','Delete')+'</button></form>');enviar(d2.querySelector('form'),async()=>{await ctx.rpc('bo_admin_gasto',{p_datos:{id:g.id,borrar:true}});d2.close();ctx.ok(t('Gasto borrado','Expense deleted'));});});
  }

  /* ctx = {rpc, ok(mensaje)}: rpc con el token de recepción; ok vuelve a cargar mostrando el mensaje. */
  async function montar(nodo,rpc,mensaje){
    if(!nodo)return;
    const ctx={rpc,ok:m=>montar(nodo,rpc,m)};
    if(!st.db||mensaje!==undefined||nodo.dataset.mes!==st.mes){nodo.innerHTML='<p class="muted">'+t('Cargando…','Loading…')+'</p>';st.db=await rpc('bo_admin_control',{p_mes:st.mes});nodo.dataset.mes=st.mes;}
    const db=st.db;
    nodo.innerHTML=(mensaje?'<p class="feedback" role="status">'+esc(mensaje)+'</p>':'')+html(db);
    const item=id=>db.items.find(x=>x.id===id);
    nodo.querySelectorAll('[data-ctl-sub]').forEach(b=>b.onclick=()=>{st.sub=b.dataset.ctlSub;montar(nodo,rpc);});
    nodo.querySelectorAll('[data-ctl-cat]').forEach(b=>b.onclick=()=>{st.cat=b.dataset.ctlCat;montar(nodo,rpc);});
    nodo.querySelectorAll('[data-ctl-mes]').forEach(b=>b.onclick=()=>{st.mes=mover(st.mes,Number(b.dataset.ctlMes));montar(nodo,rpc).catch(e=>BO.fallo(e));});
    nodo.querySelectorAll('[data-ctl-mov]').forEach(b=>b.onclick=()=>formMov(ctx,item(b.dataset.id),b.dataset.ctlMov));
    nodo.querySelectorAll('[data-ctl-edit]').forEach(b=>b.onclick=()=>formItem(ctx,item(b.dataset.ctlEdit)));
    nodo.querySelector('[data-ctl-item]')?.addEventListener('click',()=>formItem(ctx));
    nodo.querySelectorAll('[data-ctl-gasto]').forEach(b=>b.onclick=()=>formGasto(ctx));
    nodo.querySelectorAll('[data-ctl-gedit]').forEach(b=>b.onclick=()=>formGasto(ctx,db.gastos.find(g=>g.id===b.dataset.ctlGedit)));
    nodo.querySelector('details')?.addEventListener('toggle',e=>{st.hist=e.target.open;});
    nodo.querySelectorAll('[data-ctl-undo]').forEach(b=>b.onclick=()=>{const m=db.movimientos.find(x=>x.id===b.dataset.ctlUndo);
      const dlg=modal(t('Deshacer movimiento','Undo movement'),'<form class="stack"><p>'+esc(m.nombre)+' · '+esc(({entrada:t('compra de ','purchase of '),salida:t('salida de ','use of '),ajuste:t('conteo de ','count of ')})[m.tipo]+num(m.cantidad)+' '+m.unidad)+(m.costo_total?' · '+dinero(m.costo_total):'')+'</p><p class="muted">'+t('La cantidad vuelve a como estaba'+(m.costo_total?' y se borra el gasto de esa compra':'')+'.','The quantity goes back'+(m.costo_total?' and that purchase expense is deleted':'')+'.')+'</p>'+aviso+'<button type="submit" class="btn">'+t('Deshacer','Undo')+'</button></form>');
      enviar(dlg.querySelector('form'),async()=>{const r=await ctx.rpc('bo_admin_mov_borrar',{p_id:m.id});dlg.close();ctx.ok(t('Movimiento deshecho','Movement undone')+' · '+m.nombre+' · '+t('quedan','now')+' '+num(r.cantidad)+' '+m.unidad);});});
    const bus=nodo.querySelector('#ctl-buscar');
    if(bus)bus.oninput=()=>{st.buscar=bus.value;const pos=bus.selectionStart;montar(nodo,rpc).then(()=>{const n=nodo.querySelector('#ctl-buscar');n.focus();n.setSelectionRange(pos,pos);});};
  }
  window.BOControl={montar,reset:()=>{st.db=null;}};
})();
