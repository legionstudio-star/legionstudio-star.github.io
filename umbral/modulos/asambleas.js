(() => {
  const {db,lista,dia,esc,campo,opciones,unidad,no,tabla,panel,herramientas,cifras,vista,guardar,print}=UM.gestion;
  const porcentaje=n=>(n/10000).toLocaleString('es-CO',{maximumFractionDigits:4})+' %';
  const peso=x=>Math.round(Number(x.coef)*10000);
  function asistencia(a){
    const filas=Object.values(a.asistencia),total=filas.reduce((s,x)=>s+peso(x),0);
    return {filas,total,quorum:total>500000 && filas.length>1};
  }
  function resultado(a,p){
    if(p.resultado) return p.resultado;
    const {filas,total,quorum}=asistencia(a),votos={'Sí':0,'No':0,'Abstención':0};
    for(const u of filas){const opcion=p.votos[u.unidad];if(opcion) votos[opcion]+=peso(u);}
    const mayoria=votos['Sí']*2>total;
    return {votos,total,quorum,pendiente:total-Object.values(votos).reduce((s,n)=>s+n,0),texto:!quorum?'Sin quórum':mayoria?'Aprobado':'Sin mayoría afirmativa'};
  }
  const puntos=orden=>orden.split('\n').map(s=>s.trim()).filter(Boolean).map(nombre=>({id:UM.uid(),nombre,votos:{}}));
  function acta(a){
    const {filas,total,quorum}=asistencia(a);
    return `<p>Asamblea ${esc(a.tipo.toLowerCase())} · ${esc(a.fecha)} · ${esc(a.estado)}</p><h2>Asistencia y poderes</h2><p>${filas.length} unidades · ${porcentaje(total)} del conjunto · ${quorum?'Con quórum':'Sin quórum'}.</p>`+
      tabla([['Unidad','unidad'],['Asistencia','modo'],['Representante','representante'],['Coeficiente',x=>porcentaje(peso(x))]],filas)+
      '<h2>Orden del día y votaciones</h2>'+tabla([['Punto','nombre'],['Sí',p=>porcentaje(resultado(a,p).votos['Sí'])],['No',p=>porcentaje(resultado(a,p).votos.No)],['Abstención',p=>porcentaje(resultado(a,p).votos['Abstención'])],['Sin voto',p=>porcentaje(resultado(a,p).pendiente)],['Resultado',p=>p.resultado?esc(p.resultado.texto):'Votación abierta']],a.puntos);
  }
  UM.modulo({id:'asambleas',nombre:'Asambleas',grupo:'Comunidad',icono:'M3 20v-2a4 4 0 0 1 8 0v2m2 0v-2a4 4 0 0 1 8 0v2M10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0m10 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    semilla(){
      const hoy = dia(), {mover} = UM.gestion, unidades = UM.unidades();
      const asistentes = unidades.slice(0, Math.round(unidades.length * 0.7));
      const ordinaria = {tipo:'Ordinaria', fecha:mover(hoy, -28), estado:'Cerrada', asistencia:{},
        puntos:puntos('Aprobación del presupuesto anual\nRenovación de luminarias del sendero\nCompra de mobiliario para el salón')};
      asistentes.forEach((u, i) => {
        const poder = i % 8 === 7;
        ordinaria.asistencia[u.id] = {unidad:u.id, coef:u.coef, modo:poder ? 'Con poder' : 'Presente',
          representante:poder ? asistentes[i - 1].id : u.id};
      });
      ordinaria.puntos.forEach((p, j) => {
        const opciones = ['Sí', 'No', 'Abstención'];
        const reparto = [[0,0,0,0,1,2], [0,0,0,1,0,0], [1,0,1,2,1,0]][j];
        asistentes.forEach((u, i) => { p.votos[u.id] = opciones[reparto[i % reparto.length]]; });
        p.resultado = resultado(ordinaria, p);
      });
      db.add('asambleas', ordinaria);
      db.add('asambleas', {tipo:'Extraordinaria', fecha:mover(hoy, 12), estado:'Programada', asistencia:{},
        puntos:puntos('Reposición de la bomba auxiliar\nFinanciación de la reparación')});
    },
    render(el){vista(el,v=>{
      const crear=()=>v.form('Crear asamblea',[opciones('tipo','Tipo',['Ordinaria','Extraordinaria']),campo('fecha','Fecha','date',dia()),campo('orden','Orden del día (un punto por línea)','textarea')],d=>{
        const ps=puntos(d.orden);if(!ps.length)return no('Agrega un punto al orden del día.');
        const a=guardar('asambleas',null,{tipo:d.tipo,fecha:d.fecha,estado:'Abierta',asistencia:{},puntos:ps},'Creó asamblea');v.estado.id=a.id;
      });
      const a=db.get('asambleas',v.estado.id);
      if(!a) return panel('Convocatorias',v.boton('Crear asamblea',crear,'oro')+tabla([['Fecha','fecha'],['Tipo','tipo'],['Estado','estado'],['',x=>v.boton('Abrir',()=>{v.estado.id=x.id;v.dibujar();})]],lista('asambleas')));
      const leer=()=>db.get('asambleas',a.id),abierta=a.estado==='Abierta',{filas,total,quorum}=asistencia(a);
      function registrar(){v.form('Registrar asistencia',[unidad(),opciones('modo','Asistencia',['Presente','Con poder','Retirar asistencia']),opciones('representante','Unidad apoderada (si hay poder)',['Seleccione',...filas.filter(u=>u.modo==='Presente').map(u=>u.unidad)])],d=>{
        const actual=leer(), us={...actual.asistencia},u=db.get('unidades',d.unidad);
        if(actual.estado!=='Abierta'||actual.puntos.some(p=>!p.resultado&&Object.keys(p.votos).length)) return no('Cierra la votación en curso antes de cambiar asistencia.');
        if(d.modo!=='Presente' && Object.values(us).some(x=>x.modo==='Con poder'&&x.representante===d.unidad)) return no('Reasigna los poderes de esta unidad primero.');
        if(d.modo==='Con poder' && (d.representante===d.unidad||us[d.representante]?.modo!=='Presente')) return no('Selecciona otra unidad presente como apoderada.');
        if(d.modo==='Retirar asistencia') delete us[d.unidad];
        else us[d.unidad]={...d,coef:u.coef,representante:d.modo==='Presente'?d.unidad:d.representante};
        guardar('asambleas',a.id,{asistencia:us},'Actualizó asistencia');
      });}
      function votar(p){v.form('Votar · '+p.nombre,[opciones('unidad','Unidad representada',filas.map(u=>u.unidad)),opciones('voto','Sentido del voto',['Sí','No','Abstención'])],d=>{
        const actual=leer(),pt=actual.puntos.find(x=>x.id===p.id);
        if(actual.estado!=='Abierta'||pt.resultado||!actual.asistencia[d.unidad]||!asistencia(actual).quorum) return no('Verifica quórum, asistencia y estado del punto.');
        pt.votos[d.unidad]=d.voto; guardar('asambleas',a.id,{puntos:actual.puntos},'Registró voto por coeficiente');
      });}
      function cerrarPunto(p){v.confirmar('¿Cerrar la votación y fijar el resultado de este punto?',()=>{
        const actual=leer(),pt=actual.puntos.find(x=>x.id===p.id);
        if(pt.resultado||actual.estado!=='Abierta'||!asistencia(actual).quorum) return no('Revisa el quórum y el estado.');
        pt.resultado=resultado(actual,pt);guardar('asambleas',a.id,{puntos:actual.puntos},'Cerró votación');
      });}
      const cerrar=()=>v.confirmar('¿Cerrar la asamblea con el acta actual?',()=>{
        const actual=leer();for(const p of actual.puntos) if(!p.resultado){p.resultado=resultado(actual,p);p.resultado.texto='Sin decisión';}
        guardar('asambleas',a.id,{estado:'Cerrada',puntos:actual.puntos},'Cerró asamblea');
      });
      return herramientas(v.boton('Volver a convocatorias',()=>{delete v.estado.id;v.dibujar();}),abierta?v.boton('Registrar asistencia',registrar,'oro'):'',abierta?v.boton('Cerrar asamblea',cerrar):'',v.boton('Imprimir borrador del acta',()=>print('Borrador del acta',acta(leer()))))+
        cifras([['Asamblea',a.tipo],['Coeficiente presente',porcentaje(total)],['Quórum ordinario',quorum?'Alcanzado':'Pendiente']])+
        panel('Votaciones por coeficiente','<p class="nota">Mayoría ordinaria sobre el coeficiente representado. Los puntos con mayoría especial requieren revisión del consejo.</p>'+tabla([['Punto','nombre'],['Sí',p=>porcentaje(resultado(a,p).votos['Sí'])],['No',p=>porcentaje(resultado(a,p).votos.No)],['Abstención',p=>porcentaje(resultado(a,p).votos['Abstención'])],['Resultado',p=>esc(resultado(a,p).texto)+(p.resultado?'':' (parcial)')],['',p=>abierta&&quorum&&!p.resultado?herramientas(v.boton('Votar',()=>votar(p)),v.boton('Cerrar punto',()=>cerrarPunto(p))):'']],a.puntos))+panel('Borrador del acta',acta(a));
    });}
  });
})();
