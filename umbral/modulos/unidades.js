(() => {
  const {db,lista,vista,panel,tabla,campo,opciones,herramientas,guardar,no,cifras}=UM.gestion;
  function editar(v,u={}) {
    const campos=[...(!u.id?[campo('torre','Torre','number'),campo('apto','Apartamento')]:[]),campo('propietario','Propietario','text',u.propietario),campo('residente','Residente','text',u.residente),
      opciones('tipo','Ocupación',['Propietario','Arrendatario','Desocupado'],u.tipo),campo('celular','Celular','tel',u.celular,false),campo('correo','Correo','email',u.correo,false),campo('placa','Placa','text',u.placa,false),
      campo('mascotas','Mascotas','text',u.mascotas,false),campo('coef','Coeficiente (%)','number',u.coef)];
    v.form(u.id?'Editar unidad':'Nueva unidad',campos,d=>{
      if(d.coef<=0||d.coef>100) return no('El coeficiente debe ser mayor que cero y hasta 100 %.');
      if(!u.id) {
        if(!Number.isInteger(d.torre)||d.torre<1||!/^[\w-]+$/.test(d.apto)) return no('Revisa la torre y el apartamento.');
        d.id=`T${d.torre}-${d.apto}`; if(db.get('unidades',d.id)) return no('La unidad ya existe.');
      }
      d.placa=d.placa.toUpperCase().replace(/\s/g,'');
      guardar('unidades',u.id,d,'Actualizó censo de unidades');
    });
  }
  UM.modulo({id:'unidades',nombre:'Residentes y unidades',grupo:'Administración',icono:'M3 21h18M5 21V3h12v18M8 7h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1',
    semilla(){}, // La semilla base crea las 60 unidades y sus coeficientes.
    render(el){vista(el,v=>{
      const todas=UM.unidades(),q=v.estado.q||'',torre=v.estado.torre||'Todas';
      const total=todas.reduce((s,u)=>s+Math.round(u.coef*10000),0)/10000;
      const id=v.estado.ficha,u=id&&db.get('unidades',id);
      if(u) {
        const cuotas=lista('cuotas').filter(c=>c.unidad===id);
        return herramientas(v.boton('Volver al censo',()=>{delete v.estado.ficha;v.dibujar();}),v.boton('Editar unidad',()=>editar(v,u),'oro'))+
          panel('Ficha · '+id,tabla([['Propietario','propietario'],['Residente','residente'],['Ocupación','tipo'],['Celular','celular'],['Correo','correo'],['Placa','placa'],['Mascotas','mascotas'],['Coef. %','coef']],[u]))+
          panel('Estado de cuenta',UM.cuentaUnidad?UM.cuentaUnidad(id):tabla([['Mes','mes'],['Concepto','concepto'],['Saldo',c=>UM.pesos(c.valor-c.pagado)]],cuotas,'Sin cuotas registradas'));
      }
      return cifras([['Unidades',todas.length],['Coeficientes',total.toLocaleString('es-CO',{maximumFractionDigits:4})+' %']])+(Math.abs(total-100)>0.00005?panel('Revisar coeficientes','La suma debe ser 100 %. Revisa los valores del censo.'):'')+
        panel('Censo del conjunto',herramientas(v.filtro('q','Buscar unidad o residente',q),v.filtro('torre','Torre',torre,'select',['Todas',...new Set(todas.map(u=>String(u.torre)).sort())]),v.boton('Nueva unidad',()=>editar(v),'oro'))+
        tabla([['Unidad','id'],['Propietario','propietario'],['Residente','residente'],['Coef. %','coef'],['',u=>herramientas(v.boton('Ficha',()=>{v.estado.ficha=u.id;v.dibujar();}),v.boton('Editar',()=>editar(v,u)))]],UM.buscar(todas.filter(u=>torre==='Todas'||String(u.torre)===torre),q,['id','propietario','residente','placa','celular'])));
    });}
  });
})();
