(() => {
  const {db,lista,dia,dias,mover,campo,opciones,unidad,medios,no,vista,tabla,panel,herramientas,cifras,guardar,secciones,print,wa} = UM.gestion;
  const config=()=>db.conf('cuota',{presupuesto:9600000,descuento:5,limite:10,mora:1});
  const ultimo=mes=>mover(new Date(Date.UTC(+mes.slice(0,4),+mes.slice(5,7),1,12)).toISOString().slice(0,10),-1);
  function nueva(u,mes,concepto,valor,ordinaria,vence) {
    const reglas=config(), limite=mes+'-'+String(Math.min(reglas.limite,+ultimo(mes).slice(-2))).padStart(2,'0');
    return {id:UM.uid(),creado:Date.now(),unidad:u.id,mes,concepto,valor,principal:valor,pagado:0,ordinaria,vence,limite,descuento:ordinaria?reglas.descuento:0,tasa:reglas.mora,movimientos:[]};
  }
  UM.cuotaExtra = (unidad, mes, concepto, valor, vence) => nueva({id:unidad}, mes, concepto, valor, false, vence);
  // Interés simple por días de mora sobre el capital pendiente, sin capitalizar intereses.
  function liquidar(c,corte=dia()) {
    if(c.mes>corte.slice(0,7)) return {capital:0,interes:0,descuento:0,saldo:0,pagado:0};
    let capital=c.principal??c.valor, interes=0, fecha=c.vence,pagado=0;
    const tasa=(c.tasa||0)/3000;
    function acumular(hasta){
      if(hasta>fecha){interes+=capital*tasa*dias(fecha,hasta); fecha=hasta;}
    }
    for(const m of c.movimientos||[]){
      if(m.fecha>corte) break;
      acumular(m.fecha);
      capital=Math.max(0,capital-m.capital-m.descuento); interes=Math.max(0,Math.round(interes)-m.interes); pagado+=m.valor;
    }
    if(!Array.isArray(c.movimientos)){capital=Math.max(0,capital-(c.pagado||0));pagado=c.pagado||0;}
    acumular(corte); interes=Math.round(interes);
    const descuento=corte<=c.limite?Math.round(capital*(c.descuento||0)/100):0;
    return {capital,interes,descuento,saldo:capital+interes,pagado};
  }
  const cuenta=(id,corte=dia())=>lista('cuotas').filter(c=>c.unidad===id && c.mes<=corte.slice(0,7)).sort((a,b)=>a.mes.localeCompare(b.mes)||a.vence.localeCompare(b.vence)||a.creado-b.creado);
  UM.saldoUnidad=(id,corte=dia())=>cuenta(id,corte).reduce((s,c)=>s+liquidar(c,corte).saldo,0);
  UM.edadesCartera=(corte=dia())=>{
    const edades={'Al día':0,'1–30 días':0,'31–60 días':0,'61–89 días':0,'90+ días':0};
    for(const c of lista('cuotas')) {
      const edad=dias(c.vence,corte), grupo=edad<=0?'Al día':edad<=30?'1–30 días':edad<=60?'31–60 días':edad<90?'61–89 días':'90+ días';
      edades[grupo]+=liquidar(c,corte).saldo;
    }
    return edades;
  };
  UM.cuentaUnidad=(id,corte=dia())=>tabla([['Mes','mes'],['Concepto','concepto'],['Vence','vence'],['Capital inicial',c=>UM.pesos(c.principal??c.valor)],['Abonos',c=>UM.pesos(liquidar(c,corte).pagado)],['Mora',c=>UM.pesos(liquidar(c,corte).interes)],['Descuento disponible',c=>UM.pesos(liquidar(c,corte).descuento)],['Saldo',c=>UM.pesos(liquidar(c,corte).saldo)]],cuenta(id,corte),'Sin cuotas registradas');
  function pagar(d) {
    const fecha=dia(), cuotas=cuenta(d.unidad), ajustes=[];
    if(!Number.isSafeInteger(d.valor)||d.valor<=0) return no('Ingresa un valor positivo en pesos enteros.');
    let disponible=d.valor;
    for(const c of cuotas){
      const l=liquidar(c,fecha); if(!l.saldo || disponible<=0) continue;
      const descuento=disponible>=l.saldo-l.descuento?l.descuento:0;
      const valor=Math.min(disponible,l.saldo-descuento),interes=Math.min(valor,l.interes);
      ajustes.push({c,m:{fecha,valor,interes,capital:valor-interes,descuento}});
      disponible-=valor;
    }
    if(disponible || !ajustes.length) return no('El pago excede el saldo exigible con el descuento aplicable.');
    const pago=guardar('pagos',null,{...d,fecha,aplicaciones:ajustes.map(({c,m})=>({cuota:c.id,...m}))},'Pago de administración');
    for(const {c,m} of ajustes){
      const movimientos=c.movimientos?[...c.movimientos]:[];
      if(!c.movimientos && c.pagado) movimientos.push({fecha:c.mes+'-01',valor:c.pagado,capital:c.pagado,interes:0,descuento:0});
      movimientos.push({...m,pago:pago.id});
      const pagado=(c.pagado||0)+m.valor,principal=c.principal??c.valor;
      const saldo=liquidar({...c,principal,movimientos},fecha).saldo;
      db.update('cuotas',c.id,{principal,movimientos,pagado,valor:pagado+saldo});
    }
  }
  UM.modulo({id:'cartera',nombre:'Cartera y pagos',grupo:'Administración',icono:'M3 6h18v13H3zM3 10h18m-6 5h3',
    semilla(){
      const hoy = dia(), unidades = UM.unidades(), presupuesto = config().presupuesto;
      const formasPago = ['PSE', 'Nequi', 'Consignación', 'Efectivo'];
      const cuotas = [], pagos = [];
      // Tres ciclos consecutivos, con vencimientos a 90, 60 y 30 días del corte.
      const vencimientos = [90, 60, 30].map(edad => mover(hoy, -edad));
      const mesAnterior = mes => mover(mes + '-01', -1).slice(0, 7);
      const reciente = mesAnterior(hoy.slice(0, 7)), intermedio = mesAnterior(reciente);
      let meses = [mesAnterior(intermedio), intermedio, reciente];
      if (meses.some((mes, i) => mes > vencimientos[i].slice(0, 7))) meses = meses.map(mesAnterior);
      for (const [ciclo, mes] of meses.entries()) {
        const vence = vencimientos[ciclo];
        unidades.forEach((u, i) => {
          const principal = Math.round(presupuesto * u.coef / 100);
          const c = nueva(u, mes, 'Administración', principal, true, vence);
          c.creado = Date.parse(mes + '-01T08:00:00-05:00');
          // Por cada doce unidades, nueve están al día y tres adeudan uno, dos o tres meses.
          const mesesEnMora = Math.max(0, i % 12 - 8);
          if (ciclo < 3 - mesesEnMora) {
            const fecha = vence, descuento = liquidar(c, fecha).descuento;
            const valor = principal - descuento;
            const movimiento = {fecha, valor, capital:valor, interes:0, descuento};
            const pago = {id:UM.uid(), creado:Date.parse(fecha + 'T11:00:00-05:00'), unidad:u.id, fecha, valor,
              medio:formasPago[(i + ciclo) % formasPago.length], referencia:'ADM-' + mes + '-' + u.id,
              aplicaciones:[{cuota:c.id, ...movimiento}]};
            pagos.push(pago);
            c.movimientos.push({...movimiento, pago:pago.id});
            c.pagado = valor;
            c.valor = valor;
          }
          cuotas.push(c);
        });
      }
      db.set('cuotas', [...cuotas.reverse(), ...lista('cuotas')]);
      db.set('pagos', [...pagos.reverse(), ...lista('pagos')]);
    },
    render(el){vista(el,v=>{
      const tabs=['Estado de cuenta','Liquidación','Pagos','Cartera por edades'],tab=v.estado.tab||tabs[0];
      const cfg=config(),hoy=dia(),mes=hoy.slice(0,7), ids=UM.unidades().map(u=>u.id),id=v.estado.unidad||ids[0];
      function configurar(){v.form('Configurar cuota',[campo('presupuesto','Presupuesto mensual del conjunto','number',cfg.presupuesto),campo('descuento','Descuento por pronto pago (%)','number',cfg.descuento),campo('limite','Día límite del descuento','number',cfg.limite),campo('mora','Interés de mora mensual (%)','number',cfg.mora)],d=>{
        if(d.presupuesto<=0||d.descuento<0||d.descuento>=100||!Number.isInteger(d.limite)||d.limite<1||d.limite>31||d.mora<0||d.mora>100) return no('Revisa el presupuesto, los porcentajes y el día límite.');
        db.setConf('cuota',d); UM.log('Configuró cuotas de administración');
      });}
      function generar(){v.form('Generar cuotas del mes',[campo('mes','Mes','month',mes)],d=>{
        const us=UM.unidades(); if(!us.length) return no('Registra las unidades del conjunto.');
        const cuotas=lista('cuotas'),existentes=new Set(cuotas.filter(c=>c.mes===d.mes&&(c.ordinaria??c.concepto==='Administración')).map(c=>c.unidad));
        const nuevas=us.filter(u=>!existentes.has(u.id)).map(u=>nueva(u,d.mes,'Administración',Math.round(config().presupuesto*u.coef/100),true,ultimo(d.mes)));
        if(!nuevas.length) return no('Las cuotas de este mes ya están generadas.');
        db.set('cuotas',[...nuevas,...cuotas]); UM.log('Generó cuotas',`${d.mes} · ${nuevas.length} unidades`); UM.toast(`${nuevas.length} cuotas generadas`);
      });}
      function extra(){v.form('Cuota extraordinaria',[opciones('unidad','Aplicar a',['Todas',...ids]),campo('concepto','Concepto'),campo('valor','Valor por unidad','number'),campo('vence','Vencimiento','date',hoy)],d=>{
        if(!Number.isSafeInteger(d.valor)||d.valor<=0) return no('Revisa el valor de la cuota.');
        const us=UM.unidades().filter(u=>d.unidad==='Todas'||u.id===d.unidad), cuotas=lista('cuotas');
        if(!us.length||us.some(u=>cuotas.some(c=>c.unidad===u.id && c.vence===d.vence && c.concepto===d.concepto))) return no('Revisa las unidades y si la cuota ya existe.');
        db.set('cuotas',[...us.map(u=>nueva(u,d.vence.slice(0,7),d.concepto,d.valor,false,d.vence)),...cuotas]); UM.log('Generó cuota extraordinaria',d.concepto);
      });}
      const pago=()=>v.form('Registrar pago',[unidad(id),campo('valor','Valor recibido','number'),opciones('medio','Medio de pago',medios),campo('referencia','Referencia')],pagar);
      let cuerpo;
      if(tab==='Liquidación') cuerpo=cifras([['Presupuesto mensual',UM.pesos(cfg.presupuesto)],['Pronto pago',`${cfg.descuento} % hasta el día ${cfg.limite}`],['Mora mensual',cfg.mora+' %']])+herramientas(v.boton('Configurar cuota',configurar),v.boton('Cuota extraordinaria',extra),v.boton('Generar cuotas del mes',generar,'oro'));
      else if(tab==='Pagos') cuerpo=v.boton('Registrar pago',pago,'oro')+tabla([['Fecha','fecha'],['Unidad','unidad'],['Valor',x=>UM.pesos(x.valor)],['Medio','medio'],['Referencia','referencia']],lista('pagos'));
      else if(tab==='Cartera por edades') cuerpo=cifras(Object.entries(UM.edadesCartera()).map(([k,n])=>[k,UM.pesos(n)]))+tabla([['Unidad','id'],['Vencido',u=>UM.pesos(u.vencido)],['Cobro',u=>wa(u.celular||'',`Hola, ${u.residente}. La unidad ${u.id} presenta un saldo vencido de ${UM.pesos(u.vencido)}. Por favor comunícate con administración.`,'WhatsApp')]],UM.unidades().map(u=>({...u,vencido:cuenta(u.id).filter(c=>c.vence<hoy).reduce((s,c)=>s+liquidar(c).saldo,0)})).filter(u=>u.vencido>0));
      else cuerpo=herramientas(v.filtro('unidad','Unidad',id,'select',ids),v.boton('Registrar pago',pago,'oro'),id&&UM.saldoUnidad(id)===0?v.boton('Imprimir paz y salvo',()=>{
        if(UM.saldoUnidad(id)!==0) return no('La unidad tiene saldo pendiente.');
        print('Paz y salvo',`<p>La administración certifica que la unidad ${UM.esc(id)} está a paz y salvo por las cuotas causadas al ${hoy}.</p><p>${UM.esc(UM.usuario.nombre)} · Administración</p>`);
      }):'')+UM.cuentaUnidad(id)+cifras([['Saldo total',UM.pesos(UM.saldoUnidad(id))]]);
      return secciones(v,tabs)+panel(tab,cuerpo);
    });}
  });
})();
