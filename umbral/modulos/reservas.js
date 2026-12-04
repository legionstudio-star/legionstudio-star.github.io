(() => {
  const {db,lista,dia,dias,mover,campo,opciones,unidad,no,vista,tabla,panel,herramientas,secciones,guardar,print,esc}=UM.gestion;
  const lunes=fecha=>mover(fecha,-((new Date(fecha+'T12:00:00Z').getUTCDay()+6)%7));
  const zona=id=>db.get('zonas',id);
  function recibo(r){print('Recibo de reserva',tabla([['Unidad','unidad'],['Zona','nombreZona'],['Fecha','fecha'],['Desde','desde'],['Hasta','hasta'],['Valor',x=>UM.pesos(x.valor)],['Depósito',x=>UM.pesos(x.deposito)],['Estado','estado']],[r])+(r.acta?`<p>Acta de entrega · ${esc(r.acta)} · ${esc(r.recibe)}</p>`:''));}
  UM.modulo({id:'reservas',nombre:'Zonas comunes',grupo:'Comunidad',icono:'M3 5h18v16H3zM7 3v5m10-5v5M3 10h18',
    semilla(){
      const hoy = dia(), unidades = UM.unidades();
      const zonas = [
        ['Salón comunal', 65, 120000, 80000], ['BBQ', 15, 50000, 0], ['Piscina', 24, 0, 0],
        ['Cancha', 12, 0, 0], ['Gimnasio', 8, 0, 0]
      ].map(([nombre, aforo, valor, deposito]) => db.add('zonas', {nombre, aforo, desde:'07:00', hasta:'21:00', valor, deposito}));
      if (!unidades.length) return;
      const agenda = [
        [1, 0, '14:00', '18:00', 32, 'Aprobada'], [1, 4, '07:00', '08:00', 4, 'Aprobada'],
        [2, 2, '09:00', '11:00', 12, 'Pendiente'], [3, 1, '12:00', '15:00', 10, 'Aprobada'],
        [4, 3, '18:00', '20:00', 10, 'Aprobada'], [6, 0, '10:00', '13:00', 24, 'Cancelada'],
        [7, 1, '13:00', '16:00', 14, 'Pendiente'], [9, 4, '08:00', '09:00', 5, 'Aprobada'],
        [11, 2, '15:00', '17:00', 16, 'Pendiente'], [13, 0, '16:00', '20:00', 40, 'Aprobada']
      ];
      agenda.forEach(([diasHasta, zona, desde, hasta, asistentes, estado], i) => {
        const z = zonas[zona];
        db.add('reservas', {zona:z.id, nombreZona:z.nombre, unidad:unidades[(i * 11) % unidades.length].id,
          fecha:mover(hoy, diasHasta), desde, hasta, asistentes, estado, valor:z.valor, deposito:z.deposito});
      });
    },
    render(el){vista(el,v=>{
      const tabs=['Calendario semanal','Reservas','Zonas'],tab=v.estado.tab||tabs[0],zonas=lista('zonas');
      const editar=(z={})=>v.form(z.id?'Editar zona':'Nueva zona',[campo('nombre','Nombre','text',z.nombre),campo('aforo','Aforo','number',z.aforo||10),campo('desde','Apertura','time',z.desde||'07:00'),campo('hasta','Cierre','time',z.hasta||'21:00'),campo('valor','Valor','number',z.valor||0),campo('deposito','Depósito','number',z.deposito||0)],d=>{
        if(!Number.isInteger(d.aforo)||d.aforo<1||d.desde>=d.hasta||d.valor<0||d.deposito<0) return no('Revisa aforo, horario y valores.');
        guardar('zonas',z.id,d,'Actualizó zona común');
      });
      const reservar=()=>v.form('Reservar zona',[opciones('zona','Zona',zonas.map(z=>({v:z.id,l:z.nombre}))),unidad(),campo('fecha','Fecha','date',dia()),campo('desde','Desde','time','09:00'),campo('hasta','Hasta','time','10:00'),campo('asistentes','Asistentes','number',1)],d=>{
        const z=zona(d.zona);
        if(!z||d.fecha<dia()||d.desde>=d.hasta||d.desde<z.desde||d.hasta>z.hasta||d.asistentes<1||!Number.isInteger(d.asistentes)||d.asistentes>z.aforo) return no('Revisa fecha, horario de la zona y aforo.');
        if(UM.saldoUnidad?.(d.unidad)>0) return no('La unidad debe estar a paz y salvo.');
        if(lista('reservas').some(r=>r.zona===d.zona && r.fecha===d.fecha && r.estado!=='Cancelada' && r.desde<d.hasta && r.hasta>d.desde)) return no('El horario se cruza con otra reserva.');
        guardar('reservas',null,{...d,nombreZona:z.nombre,valor:z.valor,deposito:z.deposito,estado:'Pendiente'},'Registró reserva');
        v.estado.tab='Reservas';
      });
      function cambiar(r,estado){
        const actualizar=d=>{if(db.get('reservas',r.id)?.estado!==r.estado) return no('La reserva cambió. Actualiza la vista.');
          guardar('reservas',r.id,{...d,estado},'Reserva '+estado.toLowerCase());};
        if(estado==='Entregada') v.form('Acta de entrega',[campo('acta','Condiciones de entrega','textarea'),campo('recibe','Quién recibe')],actualizar);
        else v.confirmar(`¿Cambiar esta reserva a ${estado.toLowerCase()}?`,()=>actualizar({}));
      }
      const acciones=r=>herramientas(...(r.estado==='Pendiente'?['Aprobada','Cancelada']:r.estado==='Aprobada'?['Entregada','Cancelada']:[]).map(e=>v.boton({Aprobada:'Aprobar',Cancelada:'Cancelar',Entregada:'Entregar'}[e],()=>cambiar(r,e))),v.boton('Recibo',()=>recibo(r)));
      let cuerpo;
      if(tab==='Zonas') cuerpo=v.boton('Nueva zona',()=>editar(),'oro')+tabla([['Zona','nombre'],['Aforo','aforo'],['Apertura','desde'],['Cierre','hasta'],['Valor',z=>UM.pesos(z.valor)],['Depósito',z=>UM.pesos(z.deposito)],['',z=>v.boton('Editar',()=>editar(z))]],zonas);
      else if(tab==='Reservas') cuerpo=v.boton('Reservar zona',reservar,'oro')+tabla([['Fecha','fecha'],['Zona','nombreZona'],['Unidad','unidad'],['Desde','desde'],['Hasta','hasta'],['Estado','estado'],['Gestión',acciones]],lista('reservas'));
      else {
        const fecha=v.estado.fecha||dia(),inicio=lunes(fecha),todo=lista('reservas');
        const navegar=n=>{v.estado.fecha=mover(inicio,n);v.dibujar();};
        cuerpo=herramientas(v.filtro('fecha','Semana del día',fecha,'date'),v.boton('Anterior',()=>navegar(-7)),v.boton('Siguiente',()=>navegar(7)),v.boton('Reservar zona',reservar,'oro'))+'<div class="gestion-semana">'+Array.from({length:7},(_,i)=>{
          const f=mover(inicio,i), rs=todo.filter(r=>r.fecha===f && r.estado!=='Cancelada').sort((a,b)=>a.desde.localeCompare(b.desde));
          return `<section><h3>${new Date(f+'T12:00:00Z').toLocaleDateString('es-CO',{weekday:'short',day:'numeric',month:'short'})}</h3>${rs.map(r=>`<p><b>${esc(r.desde)}–${esc(r.hasta)}</b><br>${esc(r.nombreZona)} · ${esc(r.unidad)}<br>${esc(r.estado)}</p>`).join('')||'<small>Disponible</small>'}</section>`;
        }).join('')+'</div>';
      }
      return secciones(v,tabs)+panel(tab,cuerpo);
    });}
  });
})();
