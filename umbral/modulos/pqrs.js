(() => {
  const {db,lista,dia,mover,campo,unidad,opciones,no,esc,tabla,panel,herramientas,vista,guardar}=UM.gestion;
  // Pascua gregoriana y festivos nacionales de Colombia (Ley 51 de 1983).
  function festivos(y){
    const a=y%19,b=Math.floor(y/100),c=y%100,h=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
    const l=(32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;
    const pascua=new Date(Date.UTC(y,Math.floor(n/31)-1,n%31+1,12)).toISOString().slice(0,10);
    const lunes=f=>mover(f,(8-new Date(f+'T12:00:00Z').getUTCDay())%7);
    return new Set([...['01-01','05-01','07-20','08-07','12-08','12-25'].map(d=>y+'-'+d),
      ...['01-06','03-19','06-29','08-15','10-12','11-01','11-11'].map(d=>lunes(y+'-'+d)),...[-3,-2,43,64,71].map(d=>mover(pascua,d))]);
  }
  function plazo(fecha){
    const calendario=new Map(); let faltan=15;
    while(faltan){fecha=mover(fecha,1);const y=+fecha.slice(0,4),sem=new Date(fecha+'T12:00:00Z').getUTCDay();
      if(!calendario.has(y)) calendario.set(y,festivos(y));
      if(sem!==0 && sem!==6 && !calendario.get(y).has(fecha)) faltan--;
    }return fecha;
  }
  function radicar(d,fecha=dia()){
    const pref='PQRS-'+fecha.slice(0,4)+'-',ult=Math.max(0,...lista('pqrs').filter(p=>p.numero?.startsWith(pref)).map(p=>Number(p.numero.slice(pref.length))||0));
    guardar('pqrs',null,{...d,numero:pref+String(ult+1).padStart(4,'0'),fecha,vence:plazo(fecha),estado:'Abierta',historial:[{fecha,estado:'Abierta',texto:'Radicación',usuario:UM.usuario?.nombre||'Administración'}]},'Radicó PQRS');
  }
  UM.modulo({id:'pqrs',nombre:'PQRS',grupo:'Comunidad',icono:'M3 4h18v13H9l-6 4zM7 8h10M7 12h7',
    semilla(){
      const hoy = dia(), unidades = UM.unidades();
      if (!unidades.length) return;
      const casos = [
        [46, 'Petición', 'Iluminación del sendero', 'Falta luz entre el parque infantil y la salida.', 'En proceso', 'El electricista visitó el sendero. Falta la cotización.'],
        [40, 'Reclamo', 'Cobro duplicado del salón', 'El recibo registra dos veces la misma reserva.', 'Abierta'],
        [14, 'Queja', 'Ruido de la puerta del sótano', 'El brazo golpea el marco al cerrar.', 'Cerrada', 'Se ajustó el brazo hidráulico y se probó el cierre con el residente.'],
        [10, 'Petición', 'Copia del acta ordinaria', 'Solicito el acta de la última asamblea.', 'Cerrada', 'Se entregó la copia solicitada por correo.'],
        [8, 'Sugerencia', 'Señalizar los contenedores', 'Proponemos separar vidrio y cartón en el depósito.', 'En proceso', 'El comité ambiental está revisando los rótulos.'],
        [6, 'Reclamo', 'Registro del pago por PSE', 'El abono aún no figura en mi estado de cuenta.', 'Cerrada', 'Contabilidad concilió el comprobante y envió el estado actualizado.'],
        [5, 'Queja', 'Bicicletas en el pasillo', 'Dos bicicletas dificultan el paso hacia la escalera.', 'En proceso', 'Portería contactó a los propietarios.'],
        [3, 'Sugerencia', 'Ampliar el bicicletero', 'Proponemos dos soportes junto al acceso.', 'Abierta'],
        [1, 'Petición', 'Horario de trasteo', 'Solicito los horarios permitidos para la mudanza.', 'Abierta'],
        [0, 'Petición', 'Ingreso de técnico', 'Necesito coordinar el acceso al cuarto de medidores.', 'Abierta']
      ];
      casos.forEach(([edad, tipo, asunto, detalle, estado, respuesta], i) => {
        const fecha = mover(hoy, -edad), u = unidades[(i * 7) % unidades.length];
        const responsable = ['Diana Pardo', 'Mónica Salas', 'Edgar Rincón'][i % 3];
        radicar({unidad:u.id, tipo, asunto, detalle, responsable}, fecha);
        if (respuesta) {
          const solicitud = lista('pqrs')[0], seguimiento = mover(fecha, 2);
          db.update('pqrs', solicitud.id, {estado, respuesta, cierre:estado === 'Cerrada' ? seguimiento : null,
            historial:[...solicitud.historial, {fecha:seguimiento, estado, texto:respuesta, responsable, usuario:responsable}]});
        }
      });
    },
    render(el){vista(el,v=>{
      const q=v.estado.q||'';
      const nueva=()=>v.form('Radicar PQRS',[unidad(),opciones('tipo','Tipo',['Petición','Queja','Reclamo','Sugerencia']),campo('asunto','Asunto'),campo('detalle','Detalle','textarea'),campo('responsable','Responsable')],d=>radicar(d));
      const seguimiento=x=>v.form('Seguimiento · '+x.numero,[opciones('estado','Estado',x.estado==='Abierta'?['Abierta','En proceso','Cerrada']:['En proceso','Cerrada'],x.estado),campo('responsable','Responsable','text',x.responsable),campo('texto','Respuesta o nota de seguimiento','textarea')],d=>{
        const p=db.get('pqrs',x.id);if(p.estado==='Cerrada') return no('La solicitud ya está cerrada.');
        guardar('pqrs',x.id,{estado:d.estado,responsable:d.responsable,respuesta:d.texto,cierre:d.estado==='Cerrada'?dia():null,historial:[...(p.historial||[]),{...d,fecha:dia(),usuario:UM.usuario.nombre}]},'Seguimiento PQRS');
      });
      const filas=UM.buscar(lista('pqrs'),q,['numero','unidad','asunto','responsable','estado','tipo']);
      return panel('Solicitudes',herramientas(v.filtro('q','Buscar radicado o unidad',q),v.boton('Radicar PQRS',nueva,'oro'))+tabla([['Radicado','numero'],['Unidad','unidad'],['Tipo','tipo'],['Asunto','asunto'],['Responsable','responsable'],['Vence','vence'],['Estado',x=>UM.etiqueta(x.estado)+(x.estado!=='Cerrada' && x.vence<dia()?UM.etiqueta('Vencida','rojo'):'')],['Seguimiento',x=>`<details><summary>Ver historial</summary><p>${esc(x.detalle)}</p>${(x.historial||[]).map(h=>`<p>${esc(h.fecha)} · ${esc(h.usuario)} · ${esc(h.estado)}<br>${esc(h.texto)}</p>`).join('')}</details>`+(x.estado==='Cerrada'?'':v.boton('Actualizar',()=>seguimiento(x)))]],filas));
    });}
  });
})();
