(() => {
  const {lista,dia,suma,vista,panel,tabla,cifras,herramientas,esc,print,descargar} = UM.gestion;
  function agrupar(filas,clave) {
    const grupos = new Map();
    for (const x of filas) { const k=clave(x); grupos.set(k,(grupos.get(k)||0)+(x.valor||0)); }
    return [...grupos].sort(([a],[b])=>a.localeCompare(b));
  }
  function barras(titulo, pares) {
    const max=Math.max(1,...pares.map(p=>p[1]));
    return panel(titulo,pares.map(([k,v])=>`<div class="gestion-barra"><span>${esc(k)}</span><b>${UM.pesos(v)}</b><progress value="${v}" max="${max}"></progress></div>`).join('') || '<p>Sin datos</p>');
  }
  UM.modulo({id:'reportes',nombre:'Reportes',grupo:'Sistema',icono:'M3 3v18h18M7 16v-4m5 4V7m5 9v-6',
    semilla(){}, // Los ejemplos proceden del parqueadero.
    render(el){vista(el,v=>{
      const desde=v.estado.desde??dia().slice(0,7)+'-01',hasta=v.estado.hasta??dia();
      const filtros=herramientas(v.filtro('desde','Desde',desde,'date'),v.filtro('hasta','Hasta',hasta,'date'));
      if(!desde||!hasta||desde>hasta) return filtros+panel('Rango de fechas','Selecciona un rango válido.');
      const rango=t=>t && dia(t)>=desde && dia(t)<=hasta;
      if (UM.planActual().id === 'bici') {
        const filas = lista('biciHistorial').filter(x => rango(x.creado));
        const columnas = [['Fecha',x=>UM.fechaHora(x.creado)],['Movimiento','tipo'],['Unidad','unidad'],['Titular','nombre'],['Detalle','detalle']];
        const detalle = panel('Movimientos de bicicletas',tabla(columnas,filas));
        return filtros+herramientas(v.boton('Imprimir reporte',()=>print('Biciparqueadero · '+desde+' a '+hasta,detalle),'oro'))+detalle;
      }
      const todos=lista('parq'), entradas=todos.filter(x=>rango(x.entrada)), pagos=todos.filter(x=>rango(x.salida));
      const resumen=cifras([['Ingresos de vehículos',entradas.length],['Salidas',pagos.length],['Recaudo',UM.pesos(suma(pagos,'valor'))]]);
      const cuerpo=resumen+barras('Recaudo por día',agrupar(pagos,x=>dia(x.salida)))+barras('Por tipo de vehículo',agrupar(pagos,x=>x.tipo))+barras('Por medio de pago',agrupar(pagos,x=>x.medio||'Sin medio'));
      const filas=[...entradas.map(x=>({...x,mov:'Ingreso',momento:x.entrada,importe:0,pago:''})),...pagos.map(x=>({...x,mov:'Salida',momento:x.salida,importe:x.valor,pago:x.medio}))].sort((a,b)=>b.momento-a.momento);
      const detalle=panel('Movimientos',tabla([['Movimiento','mov'],['Fecha',x=>UM.fechaHora(x.momento)],['Placa','placa'],['Tipo','tipo'],['Medio','pago'],['Valor',x=>UM.pesos(x.importe)]],filas));
      function csv() {
        const celda=valor=>{let s=String(valor??'');if(/^[=+@\-\t\r]/.test(s)) s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
        const lineas=[['Movimiento','Fecha','Placa','Tipo','Unidad','Medio','Valor'],...filas.map(x=>[x.mov,UM.fechaHora(x.momento),x.placa,x.tipo,x.unidad,x.pago,x.importe])];
        descargar(`parqueadero-${desde}-${hasta}.csv`,'\uFEFF'+lineas.map(f=>f.map(celda).join(';')).join('\r\n'),'text/csv;charset=utf-8');
      }
      return filtros+herramientas(v.boton('Exportar CSV',csv),v.boton('Imprimir reporte',()=>print(`Parqueadero · ${desde} a ${hasta}`,cuerpo+detalle),'oro'))+cuerpo+detalle;
    });}
  });
})();
