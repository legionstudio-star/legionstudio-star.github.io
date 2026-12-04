(() => {
  const {db,lista,vista,campo,unidad,dia,no,panel,tabla,herramientas,guardar,secciones} = UM.gestion;
  const identidad=d=>String(d).replace(/[\s.-]/g,'').toUpperCase();
  const restringido=d=>lista('restringidos').find(r=>r.activa && identidad(r.documento)===identidad(d));
  const persona=[campo('nombre','Nombre completo'),campo('documento','Documento')];
  function codigo(){
    const usados=new Set(lista('preautorizaciones').map(p=>p.codigo));
    let n; do {n=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);} while(usados.has(n)); return n;
  }
  UM.modulo({id:'visitantes',nombre:'Visitantes',grupo:'Portería',icono:'M16 21v-2a5 5 0 0 0-10 0v2M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0m2 6 2 2 3-4',
    semilla(){
      const unidades = UM.unidades();
      if (!unidades.length) return;
      const ahora = Date.now();
      const nombres = [
        'Jorge Cuéllar', 'Lina Rincón', 'Sebastián Ospina', 'Patricia Zamora', 'Nicolás Prieto',
        'Gloria Beltrán', 'Camilo Forero', 'Adriana Rueda', 'Santiago Leal', 'Sandra Buitrago',
        'Álvaro Nieto', 'Isabel Peña', 'Manuel Acosta', 'Claudia Salcedo', 'Ricardo Téllez',
        'Marcela Durán', 'Diego Patiño', 'Carolina Mejía', 'Pedro Franco', 'Paula Cifuentes',
        'Julio Castellanos', 'Natalia Calderón', 'Andrés Páez', 'Laura Rojas', 'Felipe Ramírez'
      ];
      const motivos = ['Visita familiar', 'Clase de música', 'Instalación de internet', 'Visita social', 'Reparación de grifería'];
      nombres.forEach((nombre, i) => {
        const u = unidades[(i * 7) % unidades.length];
        const adentro = i >= nombres.length - 4;
        const minutos = adentro ? (25 - i) * 23 : (21 - i) * 310;
        const entrada = ahora - minutos * 60000;
        db.add('visitantes', {nombre, documento:'DEMO-V' + (710 + i), unidad:u.id, motivo:motivos[i % motivos.length],
          autoriza:u.propietario, creado:entrada, entrada, salida:adentro ? null : entrada + (35 + i * 3) * 60000});
      });
      ['Ana Beltrán', 'Hernando Gómez', 'María Fernanda Tapia'].forEach((nombre, i) => {
        const u = unidades[(i * 13 + 2) % unidades.length];
        db.add('preautorizaciones', {nombre, documento:'DEMO-A' + (410 + i), unidad:u.id, fecha:dia(ahora),
          codigo:codigo(), autoriza:u.propietario, estado:'Vigente'});
      });
      for (const [nombre, documento, motivo] of [
        ['Hugo Serrano', 'DEMO-R501', 'El residente retiró la autorización de ingreso.'],
        ['Nora Quiroga', 'DEMO-R502', 'Contrato de obra finalizado. Remitir a administración.']
      ]) db.add('restringidos', {nombre, documento, motivo, activa:true});
    },
    render(el){vista(el,v=>{
      const tabs=['Adentro','Historial','Preautorizaciones','Restringidos'],tab=v.estado.tab||tabs[0],q=v.estado.q||'';
      const buscador=v.filtro('q','Buscar nombre, documento o unidad',q);
      const buscar=filas=>UM.buscar(filas,q,['nombre','documento','unidad','codigo']);
      const gestionar=UM.usuario.rol==='admin';
      function ingreso(pre){
        const campos=[...persona,unidad(),campo('motivo','Motivo'),campo('placa','Placa (opcional)','text','',false),campo('autoriza','Quién autoriza')].map(c=>({...c,v:pre?.[c.k]||c.v}));
        const modal=v.form('Registrar ingreso',campos,d=>{
          const p=pre && db.get('preautorizaciones',pre.id);
          if(pre && (!p || p.estado!=='Vigente'||p.fecha!==dia()||identidad(d.documento)!==identidad(p.documento)||d.unidad!==p.unidad)) return no('Verifica documento, unidad y vigencia de la autorización.');
          const r=restringido(d.documento); if(r) return no('Ingreso restringido · '+r.motivo);
          if(lista('visitantes').some(x=>!x.salida && identidad(x.documento)===identidad(d.documento))) return no('Esta persona ya está adentro.');
          guardar('visitantes',null,{...d,entrada:Date.now(),salida:null,preautorizacion:pre?.id||null},'Ingreso de visitante');
          if(p) db.update('preautorizaciones',p.id,{estado:'Usada'});
        });
        modal.querySelector('[name=documento]').onchange=e=>{const r=restringido(e.target.value);if(r) no('Ingreso restringido · '+r.motivo);};
      }
      function validar(){v.form('Validar código',[campo('codigo','Código de seis dígitos')],d=>{
        const p=lista('preautorizaciones').find(x=>x.codigo===d.codigo && x.fecha===dia() && x.estado==='Vigente');
        if(!p) return no('Código inválido, vencido o usado.');
        ingreso(p);
      },'Validar');}
      function autorizar(){v.form('Preautorizar visita',[...persona,unidad(),campo('fecha','Fecha de visita','date',dia()),campo('autoriza','Residente o administrador que autoriza','text',UM.usuario.nombre)],d=>{
        if(!gestionar||d.fecha<dia()||restringido(d.documento)) return no('Revisa la fecha y las restricciones.');
        const p=guardar('preautorizaciones',null,{...d,codigo:codigo(),estado:'Vigente'},'Preautorizó visitante');
        UM.toast('Código de visita '+p.codigo);
      });}
      let cuerpo;
      if(tab===tabs[2]) cuerpo=herramientas(gestionar?v.boton('Preautorizar visita',autorizar,'oro'):'',v.boton('Validar código',validar))+tabla([['Visitante','nombre'],['Unidad','unidad'],['Fecha','fecha'],['Código','codigo'],['Estado',x=>UM.esc(x.estado==='Vigente' && x.fecha<dia()?'Vencida':x.estado)]],buscar(lista('preautorizaciones')));
      else if(tab===tabs[3]) {
        const agregar=()=>v.form('Restringir ingreso',[...persona,campo('motivo','Motivo')],d=>{
          if(restringido(d.documento)) return no('Ya existe una restricción activa.');
          guardar('restringidos',null,{...d,activa:true},'Restricción de ingreso');
        });
        cuerpo=(gestionar?v.boton('Agregar restricción',agregar,'oro'):'')+tabla([['Nombre','nombre'],['Documento','documento'],['Motivo','motivo'],['Estado',x=>x.activa?'Activa':'Levantada'],['',x=>gestionar&&x.activa?v.boton('Levantar',()=>v.confirmar('¿Levantar esta restricción?',()=>guardar('restringidos',x.id,{activa:false},'Levantó restricción'))):'']],buscar(lista('restringidos')));
      } else cuerpo=herramientas(v.boton('Registrar ingreso',()=>ingreso(),'oro'),v.boton('Validar código',validar))+tabla([['Visitante','nombre'],['Documento','documento'],['Unidad','unidad'],['Motivo','motivo'],['Autoriza','autoriza'],['Placa','placa'],['Ingreso',x=>UM.fechaHora(x.entrada)],['Salida',x=>x.salida?UM.fechaHora(x.salida):v.boton('Registrar salida',()=>v.confirmar('¿Registrar la salida de '+x.nombre+'?',()=>{if(!db.get('visitantes',x.id)?.salida) guardar('visitantes',x.id,{salida:Date.now()},'Salida de visitante');}))]],buscar(lista('visitantes').filter(x=>tab==='Historial'||!x.salida)));
      return secciones(v,tabs)+panel(tab,buscador+cuerpo);
    });}
  });
})();
