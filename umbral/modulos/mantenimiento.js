(() => {
  const {db,lista,dia,dias,mover,campo,opciones,no,tabla,panel,herramientas,vista,secciones,guardar}=UM.gestion;
  function sumarMeses(fecha,n){
    const [y,m,d]=fecha.split('-').map(Number),ultimo=new Date(Date.UTC(y,m-1+n+1,0,12));
    ultimo.setUTCDate(Math.min(d,ultimo.getUTCDate()));return ultimo.toISOString().slice(0,10);
  }
  UM.modulo({id:'mantenimiento',nombre:'Mantenimiento',grupo:'Administración',icono:'M14 6a5 5 0 0 0-6 6l-5 5a3 3 0 0 0 4 4l5-5a6 6 0 0 0 7-8l-4 3-3-3z',
    semilla(){
      const hoy = dia();
      for(const [i,nombre] of ['Ascensores','Bombas de presión','Lavado de tanques','Extintores','Planta eléctrica','Citofonía'].entries()){
        const meses=[1,3,6,12,1,3][i],ultima=sumarMeses(mover(hoy,i*5-7),-meses);
        db.add('mantenimientos',{nombre,meses,ultima,proxima:sumarMeses(ultima,meses),historial:[ultima]});
      }
      const activos = [
        ['BOM-01', 'Bomba principal', 'Cuarto hidráulico', 'En servicio'],
        ['BOM-02', 'Bomba auxiliar', 'Cuarto hidráulico', 'En reparación'],
        ['ASC-01', 'Ascensor de pasajeros', 'Vestíbulo principal', 'En servicio'],
        ['GEN-01', 'Planta eléctrica', 'Cuarto de máquinas', 'En servicio'],
        ['EXT-01', 'Extintor multipropósito', 'Salón comunal', 'En servicio'],
        ['CIT-01', 'Consola de citofonía', 'Portería', 'En servicio'],
        ['CCT-01', 'Grabador de cámaras', 'Cuarto de seguridad', 'En servicio'],
        ['PIS-01', 'Filtro de arena', 'Piscina', 'En servicio'],
        ['BAR-01', 'Barrera vehicular', 'Entrada al sótano', 'En servicio'],
        ['POD-01', 'Guadañadora', 'Depósito de jardinería', 'En servicio']
      ];
      for (const [codigo, nombre, ubicacion, estado] of activos) db.add('activos', {codigo, nombre, ubicacion, estado});
      const ordenes = [
        [12, 'Preventivo', 'Cambio de arena del filtro', 'Piscinas Agua Clara SAS', 310000, 'Cerrada'],
        [6, 'Correctivo', 'Ajuste de puertas de cabina', 'Elevadores del Altiplano SAS', 420000, 'Cerrada'],
        [2, 'Correctivo', 'Reposición del sello de la bomba auxiliar', 'Electromecánica Capital SAS', 365000, 'En curso'],
        [0, 'Preventivo', 'Revisión de tablero de transferencia', 'Electromecánica Capital SAS', 240000, 'Abierta']
      ];
      for (const [edad, tipo, trabajo, proveedor, costo, estado] of ordenes)
        db.add('ordenes', {tipo, trabajo, proveedor, costo, fecha:mover(hoy, -edad), estado});
    },
    render(el){vista(el,v=>{
      const tabs=['Plan preventivo','Órdenes de trabajo','Inventario'],tab=v.estado.tab||tabs[0];
      const tarea=(t={})=>v.form(t.id?'Editar tarea':'Nueva tarea',[campo('nombre','Equipo o tarea','text',t.nombre),campo('meses','Periodicidad (meses)','number',t.meses||1),campo('ultima','Última ejecución','date',t.ultima||dia())],d=>{
        if(!Number.isInteger(d.meses)||d.meses<1||d.meses>600||d.ultima>dia())return no('Revisa la periodicidad y la última fecha.');
        const hist=new Set(t.historial||[]);if(t.ultima)hist.delete(t.ultima);hist.add(d.ultima);
        guardar('mantenimientos',t.id,{...d,proxima:sumarMeses(d.ultima,d.meses),historial:[...hist].sort()},'Guardó tarea preventiva');
      });
      const ejecutar=t=>v.form('Registrar ejecución',[campo('fecha','Fecha realizada','date',dia())],d=>{
        const actual=db.get('mantenimientos',t.id);if(d.fecha<=actual.ultima||d.fecha>dia()) return no('La fecha debe superar la última ejecución y ser hasta hoy.');
        guardar('mantenimientos',t.id,{ultima:d.fecha,proxima:sumarMeses(d.fecha,actual.meses),historial:[...(actual.historial||[actual.ultima]),d.fecha]},'Ejecutó mantenimiento');
      });
      const orden=()=>v.form('Nueva orden',[opciones('tipo','Tipo',['Correctivo','Preventivo']),campo('trabajo','Trabajo requerido','textarea'),campo('proveedor','Proveedor'),campo('costo','Costo estimado','number',0)],d=>{
        if(d.costo<0)return no('Revisa el costo.');
        guardar('ordenes',null,{...d,fecha:dia(),estado:'Abierta'},'Abrió orden de trabajo');
      });
      const cambiar=x=>v.form('Actualizar orden',[opciones('estado','Estado',x.estado==='Abierta'?['En curso','Cerrada','Cancelada']:['Cerrada','Cancelada']),campo('costo','Costo','number',x.costo)],d=>{
        if(d.costo<0||db.get('ordenes',x.id).estado!==x.estado)return no('Revisa el costo y el estado de la orden.');
        guardar('ordenes',x.id,{...d,actualizada:dia()},'Actualizó orden de trabajo');
      });
      const activo=(x={})=>v.form(x.id?'Editar activo':'Nuevo activo',[campo('codigo','Código','text',x.codigo),campo('nombre','Nombre','text',x.nombre),campo('ubicacion','Ubicación','text',x.ubicacion),opciones('estado','Estado',['En servicio','En reparación','Dado de baja'],x.estado)],d=>{
        if(lista('activos').some(a=>a.id!==x.id&&a.codigo===d.codigo))return no('Ya existe un activo con ese código.');
        guardar('activos',x.id,d,'Guardó activo');
      });
      let cuerpo;
      if(tab==='Plan preventivo') cuerpo=v.boton('Nueva tarea',()=>tarea(),'oro')+tabla([['Equipo o tarea','nombre'],['Meses','meses'],['Última','ultima'],['Próxima','proxima'],['Alerta',x=>{const d=dias(dia(),x.proxima);return UM.etiqueta(d<0?'Vencido':d<=15?`Vence en ${d} días`:'Al día',d<0?'rojo':d<=15?'ambar':'verde');}],['',x=>herramientas(v.boton('Registrar ejecución',()=>ejecutar(x)),v.boton('Editar',()=>tarea(x)))]],lista('mantenimientos').sort((a,b)=>a.proxima.localeCompare(b.proxima)));
      else if(tab==='Órdenes de trabajo') cuerpo=v.boton('Nueva orden',orden,'oro')+tabla([['Trabajo','trabajo'],['Tipo','tipo'],['Proveedor','proveedor'],['Costo',x=>UM.pesos(x.costo)],['Estado','estado'],['',x=>['Abierta','En curso'].includes(x.estado)?v.boton('Actualizar',()=>cambiar(x)):'']],lista('ordenes'));
      else cuerpo=v.boton('Nuevo activo',()=>activo(),'oro')+tabla([['Código','codigo'],['Activo','nombre'],['Ubicación','ubicacion'],['Estado','estado'],['',x=>v.boton('Editar',()=>activo(x))]],lista('activos'));
      return secciones(v,tabs)+panel(tab,cuerpo);
    });}
  });
})();
