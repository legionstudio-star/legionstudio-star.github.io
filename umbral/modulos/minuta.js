(() => {
  const {db,lista,vista,campo,opciones,dia,panel,tabla,herramientas,guardar,print}=UM.gestion;
  const tipos=['Novedad','Ronda','Incidente','Relevo de turno'],prioridades=['Normal','Alta','Urgente'];
  UM.modulo({id:'minuta',nombre:'Minuta y novedades',grupo:'Portería',icono:'M5 3h14v18H5zM8 7h8M8 11h8m-8 4h5',
    semilla(){
      const ahora = Date.now(), hoy = dia(ahora), inicioHoy = Date.parse(hoy + 'T00:00:00-05:00');
      const guardas = ['Luz Marina Peña', 'Jairo Murcia', 'Adela Torres'];
      const anotaciones = [
        ['Relevo de turno','Normal','Se reciben llaves, radio y libro de consignas.'],
        ['Ronda','Normal','Cuarto de bombas seco y con presión estable.'],
        ['Novedad','Normal','Ingresó el equipo de jardinería para la poda del seto.'],
        ['Incidente','Alta','Se aisló una baldosa suelta frente al salón comunal.'],
        ['Ronda','Normal','Se verificó el cierre de los accesos a cubierta.'],
        ['Relevo de turno','Normal','Se entregó el radio cargado y se informó sobre la baldosa.'],
        ['Ronda','Normal','Se comprobó la iluminación del parqueadero.'],
        ['Relevo de turno','Normal','Se recibió el puesto y se revisaron las cámaras.'],
        ['Novedad','Alta','Se programó visita técnica para el citófono del acceso.'],
        ['Ronda','Normal','Se verificaron los sellos del cuarto de medidores.'],
        ['Incidente','Urgente','Se cerró la llave de paso por una fuga en el sótano.'],
        ['Novedad','Alta','El plomero reparó la unión y se restableció el servicio.'],
        ['Relevo de turno','Normal','Quedó pendiente verificar el secado del sótano.'],
        ['Ronda','Normal','Sótano sin empozamientos durante el recorrido.'],
        ['Relevo de turno','Normal','Se recibió el inventario de radios y linternas.'],
        ['Ronda','Normal','Se revisaron puertas de emergencia y escaleras.'],
        ['Novedad','Normal','Se recibieron los insumos de aseo en portería.'],
        ['Incidente','Alta','Se señalizó el acceso vehicular por falla del brazo eléctrico.'],
        ['Novedad','Alta','El técnico ajustó el sensor y habilitó el acceso.'],
        ['Ronda','Normal','Se verificó el cierre del depósito de herramientas.']
      ];
      anotaciones.forEach(([tipo, prioridad, texto], i) => {
        const jornada = Math.floor(i / 7), posicion = i % 7;
        const inicio = inicioHoy - (2 - jornada) * 86400000;
        const duracion = jornada === 2 ? ahora - inicioHoy : 86400000;
        const creado = inicio + Math.floor(duracion * (posicion + 1) / 8);
        db.add('minuta', {tipo, prioridad, texto, creado, fecha:dia(creado), guarda:guardas[(jornada + (posicion >= 5 ? 1 : 0)) % 3]});
      });
    },
    render(el){vista(el,v=>{
      const fecha=v.estado.fecha??dia(),tipo=v.estado.tipo||'Todos';
      const agregar=()=>v.form('Registrar novedad',[opciones('tipo','Tipo',tipos),opciones('prioridad','Prioridad',prioridades),campo('texto','Descripción','textarea')],d=>guardar('minuta',null,{...d,fecha:dia(),guarda:UM.usuario.nombre},'Anotación en la minuta'));
      const filas=lista('minuta').filter(x=>x.fecha===fecha),cols=[['Hora',x=>UM.hora(x.creado)],['Tipo','tipo'],['Prioridad','prioridad'],['Guarda','guarda'],['Descripción','texto']];
      return herramientas(v.filtro('fecha','Día',fecha,'date'),v.filtro('tipo','Tipo',tipo,'select',['Todos',...tipos]),v.boton('Registrar novedad',agregar,'oro'),v.boton('Imprimir día',()=>print('Minuta del '+fecha,tabla(cols,filas))))+panel('Anotaciones del guarda',tabla(cols,filas.filter(x=>tipo==='Todos'||x.tipo===tipo)));
    });}
  });
})();
