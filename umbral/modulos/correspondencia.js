(() => {
  const {db,lista,vista,panel,tabla,campo,unidad,dia,dias,herramientas,guardar,secciones,wa,no}=UM.gestion;
  UM.modulo({id:'correspondencia',nombre:'Correspondencia',grupo:'Portería',icono:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10',
    semilla(){
      const unidades = UM.unidades(), ahora = Date.now();
      if (!unidades.length) return;
      const empresas = ['Servientrega', 'Coordinadora', 'Interrapidísimo', 'Mercado Libre', 'Amazon', 'Rappi'];
      const paquetes = ['Caja de libros', 'Repuestos de cocina', 'Sobre de documentos', 'Juego de toallas', 'Accesorios de escritorio',
        'Artículos de papelería', 'Filtro de agua', 'Zapatos deportivos', 'Muestras de tela', 'Lámpara de lectura',
        'Audífonos', 'Útiles escolares', 'Cafetera', 'Ropa de cama', 'Organizador de baño'];
      paquetes.forEach((descripcion, i) => {
        const u = unidades[(2 + i * 7) % unidades.length];
        const pendiente = i >= 9;
        const recibido = ahora - (pendiente ? (14 - i) * 24 + 1 : (11 - i) * 24 + 4) * 3600000;
        const entrega = pendiente ? {} : {receptor:u.propietario, documento:'DEMO-E' + (601 + i)};
        db.add('paquetes', {unidad:u.id, empresa:empresas[i % empresas.length], guia:'MIR-' + (48210 + i),
          descripcion, creado:recibido, recibido, entregado:pendiente ? null : recibido + (2 + i) * 3600000, ...entrega});
      });
    },
    render(el){vista(el,v=>{
      const tabs=['Pendientes','Entregados'],tab=v.estado.tab||tabs[0],q=v.estado.q||'';
      const recibir=()=>v.form('Recibir paquete',[unidad(),campo('empresa','Empresa transportadora'),campo('guia','Guía'),campo('descripcion','Descripción')],d=>{
        if(lista('paquetes').some(p=>p.empresa.toLowerCase()===d.empresa.toLowerCase() && p.guia===d.guia)) return no('Ya se registró esta guía.');
        guardar('paquetes',null,{...d,recibido:Date.now(),entregado:null},'Recibió paquete');
      });
      const entregar=x=>v.form('Entregar paquete',[campo('receptor','Nombre de quien recibe'),campo('documento','Documento')],d=>{
        if(db.get('paquetes',x.id)?.entregado) return no('El paquete ya fue entregado.');
        guardar('paquetes',x.id,{...d,entregado:Date.now()},'Entregó paquete');
      });
      const filas=UM.buscar(lista('paquetes').filter(x=>Boolean(x.entregado)===(tab==='Entregados')),q,['unidad','empresa','guia','descripcion','receptor']);
      return secciones(v,tabs)+panel(tab,herramientas(v.filtro('q','Buscar apartamento o guía',q),v.boton('Recibir paquete',recibir,'oro'))+tabla([['Unidad','unidad'],['Empresa','empresa'],['Guía','guia'],['Descripción','descripcion'],['Recibido',x=>UM.fechaHora(x.recibido)],...(tab==='Pendientes'?[['Días',x=>dias(dia(x.recibido),dia())],['Aviso',x=>wa(db.get('unidades',x.unidad)?.celular||'',`Hola, en portería tenemos un paquete de ${x.empresa} para ${x.unidad}, guía ${x.guia}.`,'Avisar por WhatsApp')],['',x=>v.boton('Entregar',()=>entregar(x))]]:[['Entrega',x=>UM.fechaHora(x.entregado)],['Recibió','receptor'],['Documento','documento']])],filas));
    });}
  });
})();
