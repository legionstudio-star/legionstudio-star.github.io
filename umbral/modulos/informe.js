(() => {
  const {lista,dia,mover,suma,esc,tabla,panel,herramientas,cifras,vista,print}=UM.gestion;
  function informe(mes){
    const finMes=mover(new Date(Date.UTC(+mes.slice(0,4),+mes.slice(5),1,12)).toISOString().slice(0,10),-1);
    const corte=mes===dia().slice(0,7)?dia():finMes, inicio=mes+'-01';
    const enMes=t=>t && dia(t)>=inicio && dia(t)<=corte;
    const datos=(col,fecha)=>lista(col).filter(x=>enMes(x[fecha]));
    const bloque=(titulo,filas,contenido)=>panel(titulo,filas.length?contenido:'<p>Sin datos</p>');
    const pagos=datos('pagos','fecha'),cuotas=lista('cuotas').filter(c=>c.mes<=mes),fac=datos('facturas','fecha'),gastos=datos('gastosCaja','creado');
    const parqueo=lista('parq'),entradas=parqueo.filter(x=>enMes(x.entrada)),salidas=parqueo.filter(x=>enMes(x.salida)),visitas=datos('visitantes','entrada');
    const solicitudes=lista('pqrs').filter(p=>p.fecha<=corte),abiertas=solicitudes.filter(p=>p.cierre?p.cierre>corte:p.estado!=='Cerrada'),cerradas=solicitudes.filter(p=>enMes(p.cierre)),radicadas=solicitudes.filter(p=>enMes(p.fecha));
    const reservas=datos('reservas','fecha'),mt=lista('mantenimientos').flatMap(t=>(t.historial||[t.ultima]).filter(enMes).map(fecha=>({nombre:t.nombre,fecha}))),ordenes=datos('ordenes','fecha');
    const contratos=lista('contratos').filter(c=>c.vence>=corte && c.vence<=mover(corte,30) && (!c.creado || dia(c.creado)<=corte));
    const totalFacturas=suma(fac,'valor')+suma(fac,'iva');
    return `<article class="gestion-informe"><header><p>Administración · ${esc(UM.conjunto.nombre)}</p><h2>Informe mensual al consejo</h2><p>${esc(UM.nombreMes(mes))} · Corte al ${esc(corte)}</p></header>`+
      bloque('Recaudo de cuotas',pagos,cifras([['Recaudado',UM.pesos(suma(pagos,'valor'))],['Pagos registrados',pagos.length]]))+
      bloque('Cartera por edades al corte',cuotas,cifras(Object.entries(UM.edadesCartera(corte)).map(([k,n])=>[k,UM.pesos(n)])))+
      bloque('Gastos de caja menor',gastos,cifras([['Total',UM.pesos(suma(gastos,'valor'))]])+tabla([['Concepto','concepto'],['Valor',g=>UM.pesos(g.valor)]],gastos))+
      bloque('Facturas de proveedores',fac,cifras([['Facturación con IVA',UM.pesos(totalFacturas)]])+tabla([['Factura','numero'],['Rubro','rubro'],['Valor con IVA',x=>UM.pesos(x.valor+x.iva)],['Estado al corte',x=>x.pago && x.pago>corte?'Por pagar':esc(x.estado)]],fac))+
      bloque('Parqueadero',[...entradas,...salidas],cifras([['Ingresos',entradas.length],['Salidas',salidas.length],['Recaudo',UM.pesos(suma(salidas,'valor'))]]))+
      bloque('Visitantes',visitas,cifras([['Ingresos del mes',visitas.length],['Unidades visitadas',new Set(visitas.map(x=>x.unidad)).size]]))+
      bloque('PQRS',solicitudes,cifras([['Radicadas en el mes',radicadas.length],['Abiertas al corte',abiertas.length],['Cerradas en el mes',cerradas.length]]))+
      bloque('Zonas comunes',reservas,tabla([['Fecha','fecha'],['Zona','nombreZona'],['Unidad','unidad'],['Estado registrado','estado']],reservas))+
      bloque('Mantenimientos ejecutados',mt,tabla([['Equipo o tarea','nombre'],['Ejecución','fecha']],mt))+
      bloque('Órdenes de trabajo del mes',ordenes,tabla([['Trabajo','trabajo'],['Proveedor','proveedor'],['Costo',x=>UM.pesos(x.costo)]],ordenes))+
      bloque('Contratos y pólizas por vencer en 30 días',contratos,tabla([['Tipo','tipo'],['Descripción','nombre'],['Vencimiento','vence']],contratos))+'</article>';
  }
  UM.modulo({id:'informe',nombre:'Informe al consejo',grupo:'Administración',icono:'M5 2h10l4 4v16H5zM14 2v5h5M8 11h8m-8 4h8m-8 4h5',
    semilla(){}, // Consolida los ejemplos de los módulos del plan.
    render(el){vista(el,v=>{
      const mes=v.estado.mes||dia().slice(0,7),cuerpo=informe(mes);
      return herramientas(v.filtro('mes','Mes del informe',mes,'month'),v.boton('Imprimir informe',()=>print('Informe al consejo · '+UM.nombreMes(mes),`<style>@page{size:A4;margin:16mm}body{font:11pt Arial;color:#142b41}.gestion-informe header{border-bottom:3px solid #936210;padding-bottom:8px}.gestion-informe section{break-inside:avoid}.gestion-informe h2{margin-top:16px}.cifras{display:flex;gap:18px;flex-wrap:wrap}.cifra{display:grid}.cifra span{font-size:9pt;color:#475866}.tabla-env{overflow:visible}thead{display:table-header-group}</style>`+cuerpo),'oro'))+cuerpo;
    });}
  });
})();
