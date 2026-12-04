(() => {
  const {db,lista,dia,dias,mover,campo,opciones,no,panel,tabla,vista,herramientas,secciones,guardar,cifras,suma}=UM.gestion;
  const rubros=['Seguridad','Aseo','Mantenimiento','Servicios públicos','Otros'];
  const nombre=id=>db.get('proveedores',id)?.nombre||'Sin proveedor';
  UM.modulo({id:'proveedores',nombre:'Proveedores y gastos',grupo:'Administración',icono:'M3 21V8l6 3V6l6 4V3h5v18zM7 16h1m4 0h1m4 0h1',
    semilla(){
      const p=db.add('proveedores',{nombre:'Servicios Andinos de Mantenimiento SAS',nit:'DEMO-901',servicio:'Bombas y equipos',contacto:'Lina Rincón',cuenta:''});
      db.add('facturas',{proveedor:p.id,numero:'DEM-104',valor:280000,iva:53200,fecha:dia(),vence:mover(dia(),15),estado:'Por pagar',rubro:'Mantenimiento'});
      db.add('contratos',{proveedor:p.id,tipo:'Contrato',nombre:'Revisión periódica de bombas',vence:mover(dia(),24)});
      db.add('presupuesto',{mes:dia().slice(0,7),rubro:'Mantenimiento',valor:1400000});
    },
    render(el){vista(el,v=>{
      const tabs=['Directorio','Facturas','Contratos y pólizas','Presupuesto'],tab=v.estado.tab||tabs[0],prov=lista('proveedores');
      const proveedor=id=>opciones('proveedor','Proveedor',prov.map(x=>({v:x.id,l:x.nombre})),id);
      const editar=(p={})=>v.form(p.id?'Editar proveedor':'Nuevo proveedor',[campo('nombre','Razón social','text',p.nombre),campo('nit','NIT','text',p.nit),campo('servicio','Servicio','text',p.servicio),campo('contacto','Contacto','text',p.contacto),campo('cuenta','Cuenta de pago (opcional)','text',p.cuenta,false)],d=>{
        if(lista('proveedores').some(x=>x.nit===d.nit && x.id!==p.id)) return no('Este NIT ya está registrado.');
        guardar('proveedores',p.id,d,'Guardó proveedor');
      });
      const factura=()=>v.form('Registrar factura',[proveedor(),campo('numero','Número de factura'),opciones('rubro','Rubro',rubros),campo('valor','Subtotal antes de IVA','number'),campo('iva','IVA en pesos','number',0),campo('fecha','Fecha','date',dia()),campo('vence','Vence','date',dia())],d=>{
        if(d.valor<=0||d.iva<0||d.vence<d.fecha||lista('facturas').some(f=>f.proveedor===d.proveedor&&f.numero===d.numero)) return no('Revisa valores, vencimiento y número de factura.');
        guardar('facturas',null,{...d,estado:'Por pagar'},'Registró factura');
      });
      const contrato=(x={})=>v.form(x.id?'Editar vigencia':'Nuevo contrato o póliza',[proveedor(x.proveedor),opciones('tipo','Tipo',['Contrato','Póliza'],x.tipo),campo('nombre','Descripción','text',x.nombre),campo('vence','Vencimiento','date',x.vence||dia())],d=>guardar('contratos',x.id,d,'Guardó vigencia de proveedor'));
      const mes=v.estado.mes||dia().slice(0,7);
      const presupuesto=()=>v.form('Presupuestar rubro',[campo('mes','Mes','month',mes),opciones('rubro','Rubro',rubros),campo('valor','Presupuesto','number')],d=>{
        if(d.valor<0) return no('El presupuesto debe ser positivo o cero.');
        const actual=lista('presupuesto').find(x=>x.mes===d.mes&&x.rubro===d.rubro);
        guardar('presupuesto',actual?.id,d,'Actualizó presupuesto por rubro');
      });
      let cuerpo;
      if(tab==='Directorio') cuerpo=herramientas(v.filtro('q','Buscar proveedor',v.estado.q||''),v.boton('Nuevo proveedor',()=>editar(),'oro'))+tabla([['Razón social','nombre'],['NIT','nit'],['Servicio','servicio'],['Contacto','contacto'],['Cuenta','cuenta'],['',p=>v.boton('Editar',()=>editar(p))]],UM.buscar(prov,v.estado.q,['nombre','nit','servicio','contacto']));
      else if(tab==='Facturas'){
        const facturas=lista('facturas'),pendientes=facturas.filter(f=>f.estado==='Por pagar');
        cuerpo=cifras([['Cuentas por pagar',UM.pesos(suma(pendientes,'valor')+suma(pendientes,'iva'))]])+v.boton('Registrar factura',factura,'oro')+tabla([['Número','numero'],['Proveedor',x=>UM.esc(nombre(x.proveedor))],['Fecha','fecha'],['Vence','vence'],['Rubro','rubro'],['IVA',x=>UM.pesos(x.iva)],['Total',x=>UM.pesos(x.valor+x.iva)],['Estado','estado'],['',x=>x.estado==='Por pagar'?v.boton('Marcar pagada',()=>v.confirmar('¿Registrar el pago de esta factura?',()=>{if(db.get('facturas',x.id)?.estado==='Por pagar') guardar('facturas',x.id,{estado:'Pagada',pago:dia()},'Pagó factura');})): '']],facturas);
      }else if(tab==='Contratos y pólizas') cuerpo=v.boton('Nuevo contrato o póliza',()=>contrato(),'oro')+tabla([['Tipo','tipo'],['Descripción','nombre'],['Proveedor',x=>UM.esc(nombre(x.proveedor))],['Vence','vence'],['Alerta',x=>{const d=dias(dia(),x.vence);return UM.etiqueta(d<0?'Vencido':d<=30?`Vence en ${d} días`:'Vigente',d<0?'rojo':d<=30?'ambar':'verde');}],['',x=>v.boton('Editar',()=>contrato(x))]],lista('contratos'));
      else {
        const facturas=lista('facturas').filter(f=>f.fecha.startsWith(mes)),pres=lista('presupuesto').filter(p=>p.mes===mes);
        const filas=rubros.map(rubro=>{const fs=facturas.filter(f=>f.rubro===rubro);return {rubro,plan:suma(pres.filter(p=>p.rubro===rubro),'valor'),gasto:suma(fs,'valor')+suma(fs,'iva')};});
        cuerpo=herramientas(v.filtro('mes','Mes de ejecución',mes,'month'),v.boton('Presupuestar rubro',presupuesto,'oro'))+tabla([['Rubro','rubro'],['Presupuesto',x=>UM.pesos(x.plan)],['Facturado con IVA',x=>UM.pesos(x.gasto)],['Disponible',x=>UM.pesos(x.plan-x.gasto)]],filas);
      }
      return secciones(v,tabs)+panel(tab,cuerpo);
    });}
  });
})();
