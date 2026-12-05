(() => {
  const {db,lista,dia,dias,mover,campo,opciones,no,panel,tabla,vista,herramientas,secciones,guardar,cifras,suma}=UM.gestion;
  const rubros=['Seguridad','Aseo','Mantenimiento','Servicios públicos','Otros'];
  const nombre=id=>db.get('proveedores',id)?.nombre||'Sin proveedor';
  UM.modulo({id:'proveedores',nombre:'Proveedores y gastos',grupo:'Administración',icono:'M3 21V8l6 3V6l6 4V3h5v18zM7 16h1m4 0h1m4 0h1',
    semilla(){
      const hoy = dia(), inicioMes = hoy.slice(0, 7) + '-01';
      const servicios = [
        ['Aseo Sabana SAS', 'Aseo', 'Milena Rojas', 'Aseo', 1480000, 28120],
        ['Vigilancia Andina LTDA', 'Vigilancia', 'Gustavo Mora', 'Seguridad', 4860000, 92340],
        ['Elevadores del Altiplano SAS', 'Ascensores', 'Julio Niño', 'Mantenimiento', 640000, 121600],
        ['Vivero La Arboleda SAS', 'Jardinería', 'Ana Lucía Vega', 'Mantenimiento', 320000, 60800],
        ['Piscinas Agua Clara SAS', 'Mantenimiento de piscina', 'Iván Solano', 'Mantenimiento', 385000, 73150],
        ['Balance PH SAS', 'Contabilidad', 'Mónica Salas', 'Otros', 590000, 112100]
      ];
      const contratos = [
        ['Aseo de zonas comunes', 156], ['Vigilancia de accesos', 242],
        ['Mantenimiento de ascensores', 20], ['Cuidado de jardines', 98], ['Tratamiento de la piscina', 183]
      ];
      servicios.forEach(([nombre, servicio, contacto, rubro, valor, iva], i) => {
        const p = db.add('proveedores', {nombre, nit:'DEMO-' + (901240100 + i), servicio, contacto, cuenta:''});
        const anterior = mover(inicioMes, -25 + i * 2);
        for (const [periodo, fecha] of [anterior, inicioMes].entries()) {
          const pagada = periodo === 0 || i === 5;
          db.add('facturas', {proveedor:p.id, numero:'FE-' + (4010 + 2 * i + periodo), valor, iva, fecha,
            vence:mover(fecha, 15), estado:pagada ? 'Pagada' : 'Por pagar', rubro,
            ...(pagada ? {pago:periodo === 0 ? mover(fecha, 8) : fecha} : {})});
        }
        if (i < contratos.length) {
          const [nombreContrato, diasHasta] = contratos[i];
          db.add('contratos', {proveedor:p.id, tipo:'Contrato', nombre:nombreContrato, vence:mover(hoy, diasHasta)});
        }
      });
      const montos = [5000000, 1600000, 1650000, 650000, 700000];
      rubros.forEach((rubro, i) => db.add('presupuesto', {mes:hoy.slice(0, 7), rubro, valor:montos[i]}));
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
