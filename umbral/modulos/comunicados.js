(() => {
  const {db,lista,dia,esc,campo,unidad,opciones,no,wa,panel,vista,secciones,herramientas,guardar}=UM.gestion;
  UM.modulo({id:'comunicados',nombre:'Comunicados',grupo:'Comunidad',icono:'M3 9h5l12-5v16L8 15H3zm3 6 2 6h3l-2-6',
    semilla(){
      const hoy = dia(), unidades = UM.unidades(), {mover} = UM.gestion;
      const torres = [...new Set(unidades.map(u => 'Torre ' + u.torre))];
      const avisos = [
        [9, 'Jornada de reciclaje', 'Lleve el cartón plegado y el vidrio limpio al punto de acopio junto a portería.', 'Todos', 'Normal'],
        [6, 'Revisión del ascensor', 'El equipo técnico revisará las puertas de cabina entre las ocho y las diez de la mañana.', torres[0], 'Alta'],
        [4, 'Registro de bicicletas', 'Administración recibe el número de marco y una foto para actualizar el registro del bicicletero.', 'Todos', 'Normal'],
        [2, 'Pintura de la escalera', 'Use el acceso del costado oriental mientras seca la pintura de los pasamanos.', torres[1], 'Normal'],
        [0, 'Lavado del tanque de reserva', 'Mañana se suspenderá el agua de ocho a once para lavar el tanque. Agradecemos almacenar la necesaria.', 'Todos', 'Alta']
      ];
      for (const [edad, titulo, texto, destino, importancia] of avisos)
        db.add('comunicados', {titulo, texto, dirigido:destino || 'Todos', importancia, fecha:mover(hoy, -edad)});
      const encuestas = [
        ['¿Qué horario prefiere para la jornada ambiental?', ['Sábado en la mañana', 'Domingo en la mañana'], 'Abierta', 17],
        ['¿Qué mejora debe priorizar el comité?', ['Iluminación del sendero', 'Soportes para bicicletas', 'Bancas del parque'], 'Cerrada', 36]
      ];
      for (const [pregunta, opciones, estado, cantidad] of encuestas) {
        const votos = Object.fromEntries(unidades.slice(0, cantidad).map((u, i) => [u.id, opciones[(i % 5) % opciones.length]]));
        db.add('encuestas', {pregunta, opciones, estado, votos});
      }
    },
    render(el){vista(el,v=>{
      const tabs=['Cartelera','Encuestas'],tab=v.estado.tab||tabs[0],torres=['Todos',...new Set(UM.unidades().map(u=>'Torre '+u.torre))];
      const editar=(x={})=>v.form(x.id?'Editar comunicado':'Nuevo comunicado',[campo('titulo','Título','text',x.titulo),campo('texto','Texto','textarea',x.texto),opciones('dirigido','Dirigido a',torres,x.dirigido),opciones('importancia','Importancia',['Normal','Alta','Urgente'],x.importancia)],d=>guardar('comunicados',x.id,{...d,fecha:x.fecha||dia()},'Guardó comunicado'));
      const crear=()=>v.form('Nueva encuesta',[campo('pregunta','Pregunta'),campo('opciones','Opciones (una por línea)','textarea')],d=>{
        const op=[...new Set(d.opciones.split('\n').map(s=>s.trim()).filter(Boolean))]; if(op.length<2) return no('Escribe al menos dos opciones distintas.');
        guardar('encuestas',null,{pregunta:d.pregunta,opciones:op,estado:'Abierta',votos:{}},'Abrió encuesta');
      });
      const votar=x=>v.form('Registrar voto',[unidad(),opciones('opcion','Opción',x.opciones)],d=>{
        const e=db.get('encuestas',x.id); if(e.estado!=='Abierta'||Object.hasOwn(e.votos,d.unidad)) return no('Encuesta cerrada o unidad con voto registrado.');
        guardar('encuestas',e.id,{votos:{...e.votos,[d.unidad]:d.opcion}},'Voto de unidad');
      });
      const destino=v.estado.destino||'Todos';
      if(tab==='Cartelera') return secciones(v,tabs)+herramientas(v.filtro('destino','Ver cartelera de',destino,'select',torres),v.boton('Nuevo comunicado',()=>editar(),'oro'))+lista('comunicados').filter(x=>destino==='Todos'||x.dirigido==='Todos'||x.dirigido===destino).map(x=>panel(x.titulo,`<p class="nota">${esc(x.fecha)} · ${esc(x.dirigido)} · ${esc(x.importancia)}</p><p class="gestion-texto">${esc(x.texto)}</p>`+herramientas(v.boton('Editar',()=>editar(x)),wa(null,`${x.titulo}\n${x.texto}`,'Compartir por WhatsApp')))).join('');
      return secciones(v,tabs)+herramientas(v.boton('Nueva encuesta',crear,'oro'))+lista('encuestas').map(x=>{
        const votos=Object.values(x.votos),resultados=x.opciones.map(o=>`<p>${esc(o)} · <b>${votos.filter(v=>v===o).length}</b></p>`).join('');
        return panel(x.pregunta,UM.etiqueta(x.estado)+resultados+(x.estado==='Abierta'?herramientas(v.boton('Registrar voto',()=>votar(x)),v.boton('Cerrar encuesta',()=>v.confirmar('¿Cerrar esta encuesta?',()=>guardar('encuestas',x.id,{estado:'Cerrada'},'Cerró encuesta')))):''));
      }).join('');
    });}
  });
})();
