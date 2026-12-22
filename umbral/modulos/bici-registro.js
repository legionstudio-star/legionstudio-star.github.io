/* Inscripción, historial y reglas de portería. Cada operación de escritura del
   módulo se ejecuta dentro de la transacción de UM.gestion. */
UM.biciRegistro = (() => {
  const {db,lista,dia,no,campo,opciones,unidad} = UM.gestion;
  const tipos = ['Urbana','MTB','Ruta','Eléctrica','Infantil'];
  const estados = ['Activa','Suspendida','Reportada robada','Retirada'];
  const bicis = () => lista('bicicletas');
  const pases = () => lista('biciPases');
  const capacidad = () => db.conf('biciCapacidad',48);
  const documento = s => String(s).trim().toUpperCase().replace(/[.\s-]/g,'');
  const valido = s => /^[A-Z0-9]{4,20}$/.test(documento(s));
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function codigo(prefijo, usados) {
    let valor;
    do {
      const bytes = crypto.getRandomValues(new Uint8Array(12));
      valor = prefijo + '-' + Array.from(bytes,n => alfabeto[n % alfabeto.length]).join('');
    } while (usados.has(valor));
    usados.add(valor); return valor;
  }
  const usados = () => new Set([...bicis().flatMap(b => [b.codigo,b.tarjeta]), ...pases().map(p => p.codigo)]);
  function credenciales(reserva = usados()) {
    return {codigo:codigo('B',reserva),tarjeta:codigo('T',reserva)};
  }
  function nuevoPase(datos) {
    return db.add('biciPases',{...datos, codigo:codigo('V',usados()), vence:dia(), adentro:false});
  }
  function evento(b, tipo, detalle, creado = Date.now()) {
    return db.add('biciHistorial',{bici:b.id,unidad:b.unidad,nombre:b.dueno || b.nombre,tipo,detalle,creado,guarda:UM.usuario?.nombre || 'Portería'});
  }
  function alerta(b,motivo) {
    const texto = 'Biciparqueadero · ' + b.unidad + ' · ' + motivo;
    evento(b,'Alerta',motivo);
    db.add('minuta',{tipo:'Incidente',prioridad:'Urgente',texto,fecha:dia(),guarda:UM.usuario.nombre});
    UM.log('Alerta de biciparqueadero',texto);
    evento(b,'Aviso enviado al residente','Simulación del aviso a ' + b.dueno);
    UM.log('Aviso enviado al residente',b.unidad + ' · Simulación');
    UM.toast('Aviso enviado al residente (simulado)','error');
    return {error:true,titulo:'NO AUTORIZADO',detalle:motivo};
  }
  function movimiento(b,adentro,persona,coleccion = 'bicicletas') {
    const tipo = adentro ? 'Entrada' : 'Salida';
    db.update(coleccion,b.id,{adentro,ultimo:Date.now()});
    evento(b,tipo,persona); UM.log(tipo + ' de bicicleta',b.unidad + ' · ' + persona);
    return {titulo:adentro ? 'Entrada registrada' : 'Salida autorizada',detalle:persona + ' · ' + b.unidad};
  }
  function cambiar(id,entrada,lectura) {
    const b = db.get('bicicletas',id);
    if (!b) return {error:true,titulo:'Ficha no disponible'};
    if (b.estado !== 'Activa') return alerta(b,b.estado);
    if (b.adentro === entrada) return {error:true,titulo:'El registro cambió',detalle:'Vuelva a leer la calcomanía.'};
    if (entrada) return movimiento(b,true,b.dueno);
    if (lectura === b.tarjeta) return movimiento(b,false,b.dueno);
    const persona = !/^[BTV]-/.test(lectura) && b.autorizados.find(a => documento(a.documento) === documento(lectura) && (!a.vence || a.vence >= dia()));
    return persona ? movimiento(b,false,persona.nombre) : alerta(b,'Tarjeta o documento sin autorización vigente');
  }
  async function reducir(archivo) {
    const imagen = await createImageBitmap(archivo);
    try {
      const escala = Math.min(1,480 / Math.max(imagen.width,imagen.height));
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.max(1,Math.round(imagen.width*escala));
      lienzo.height = Math.max(1,Math.round(imagen.height*escala));
      const ctx = lienzo.getContext('2d');
      ctx.fillStyle='#fff'; ctx.fillRect(0,0,lienzo.width,lienzo.height);
      ctx.drawImage(imagen,0,0,lienzo.width,lienzo.height);
      return lienzo.toDataURL('image/jpeg',0.72);
    } finally { imagen.close(); }
  }
  function inscribir(v,b) {
    const ocupados = new Set(bicis().filter(x=>x.id!==b?.id && x.estado!=='Retirada').map(x=>x.cupo));
    const ganchos = Array.from({length:capacidad()},(_,i)=>i+1).filter(i=>!ocupados.has(i));
    if (!ganchos.length && !b) return no('Todos los ganchos están asignados.');
    if (b && !ganchos.includes(b.cupo)) ganchos.push(b.cupo);
    const campos = [unidad(b?.unidad),campo('dueno','Dueño', 'text',b?.dueno),campo('marca','Marca','text',b?.marca),
      campo('color','Color','text',b?.color),opciones('tipo','Tipo',tipos,b?.tipo),campo('serial','Serial del marco','text',b?.serial),
      opciones('cupo','Gancho',ganchos,b?.cupo),opciones('estado','Estado',estados,b?.estado),
      {...campo('personas','Autorizados permanentes','textarea',b?.autorizados.filter(a=>!a.vence).map(a=>a.nombre+' | '+a.documento).join('\n'),false),ayuda:'Una persona por línea. Escriba nombre | documento.'}];
    let foto = b?.foto || '', cargando = false, errorFoto = false;
    const modal = v.form(b ? 'Editar bicicleta' : 'Inscribir bicicleta',campos,d=>{
      if (cargando || errorFoto) return no('Espere la foto o seleccione otra imagen.');
      const actual = b && db.get('bicicletas',b.id);
      if (b && (!actual || actual.revision !== b.revision || actual.estado !== b.estado)) return no('La ficha cambió. Cierre y vuelva a abrirla.');
      const otras = bicis().filter(x=>x.id!==b?.id);
      d.cupo = Number(d.cupo);
      if (d.estado !== 'Retirada' && (d.cupo > capacidad() || otras.some(x=>x.cupo===d.cupo && x.estado!=='Retirada'))) return no('Ese gancho ya está asignado.');
      if (otras.some(x=>x.serial.toUpperCase()===d.serial.toUpperCase())) return no('Ese serial ya está inscrito.');
      if (actual?.adentro && d.estado==='Retirada') return no('Registre la salida antes de retirar la inscripción.');
      const permanentes = [];
      for (const linea of d.personas.split('\n').filter(x=>x.trim())) {
        const partes = linea.split('|').map(x=>x.trim());
        if (partes.length!==2 || !partes[0] || !valido(partes[1])) return no('Revise el nombre y el documento de cada autorizado.');
        permanentes.push({nombre:partes[0],documento:documento(partes[1])});
      }
      delete d.personas;
      const datos = {...d,foto,revision:UM.uid(),conjuntoNombre:UM.conjunto.nombre,autorizados:[...permanentes,...(actual?.autorizados || []).filter(a=>a.vence)]};
      const ficha = b ? db.update('bicicletas',b.id,datos) : db.add('bicicletas',{...datos,...credenciales(),adentro:false,impresa:false});
      UM.log(b?'Actualizó bicicleta':'Inscribió bicicleta',ficha.unidad+' · '+ficha.serial);
      v.estado.ficha = ficha.id; UM.toast('Ficha guardada');
    });
    const etiqueta = document.createElement('label');
    etiqueta.innerHTML = 'Foto de la bicicleta<input type="file" accept="image/*"><small>Se guarda a un máximo de 480 px.</small>';
    modal.querySelector('.campos').append(etiqueta);
    const input = etiqueta.querySelector('input');
    input.onchange = async () => {
      const archivo = input.files[0]; errorFoto = false;
      if (!archivo) { foto = b?.foto || ''; return; }
      input.disabled = true; cargando = true;
      try { foto = await reducir(archivo); etiqueta.querySelector('small').textContent = 'Foto lista para guardar.'; }
      catch { errorFoto = true; no('No se pudo leer la foto. Seleccione otra imagen.'); }
      finally { input.disabled = false; cargando = false; }
    };
  }
  function semilla() {
    const unidades = UM.unidades(), reserva = usados(), ahora = Date.now(), jornada = 86400000;
    const marcas = ['GW','Venzo','Specialized','Trek','Giant','Scott','Optimus'];
    const colores = ['Azul','Negra','Verde','Roja','Gris','Blanca'];
    const filas = [], historial = [];
    for (let i=0;i<40;i++) {
      const u = unidades[(i%3)*20 + Math.floor(i/3)] || unidades[i%unidades.length];
      if (!u) break;
      const adentro = i<12, antigua = i<3;
      const ultimo = antigua ? ahora-(65+i)*jornada : ahora-(i%10)*jornada-(i+1)*60000;
      const b = {id:UM.uid(),...credenciales(reserva),creado:ahora-100*jornada,unidad:u.id,dueno:u.propietario,marca:marcas[i%marcas.length],color:colores[i%6],
        tipo:tipos[i%5],serial:'ADM-'+(820001+i),cupo:i+1,autorizados:[],adentro,estado:i===38?'Reportada robada':'Activa',ultimo,
        foto:'',conjuntoNombre:UM.conjunto.nombre,impresa:i<38};
      if (i === 12) Object.assign(b,{tipo:'MTB',marca:'Kona Kula',color:'Verde con horquilla amarilla',foto:'core/bici-kona-demo.jpg'});
      filas.push(b);
      for (let n=0;n<(antigua?1:6);n++) {
        const entrada = n%2===0 ? adentro : !adentro;
        historial.push({id:UM.uid(),creado:ultimo-n*4*jornada,bici:b.id,unidad:b.unidad,nombre:b.dueno,tipo:entrada?'Entrada':'Salida',detalle:b.dueno,guarda:'María Pardo'});
      }
    }
    db.set('bicicletas',[...bicis(),...filas]);
    db.set('biciHistorial',[...lista('biciHistorial'),...historial].sort((a,b)=>b.creado-a.creado));
    for (const b of filas.slice(-2)) {
      const detalle = b.estado==='Activa'?'Tarjeta sin autorización':b.estado;
      evento(b,'Alerta',detalle); evento(b,'Aviso enviado al residente','Aviso simulado');
      db.add('minuta',{tipo:'Incidente',prioridad:'Alta',texto:'Biciparqueadero · '+b.unidad+' · '+detalle,fecha:dia(),guarda:'María Pardo'});
    }
    ['Mariana Ríos','Diego Ortiz'].forEach((nombre,i)=>nuevoPase({nombre,documento:'8000700'+i,unidad:unidades[i].id}));
  }
  return {bicis,pases,capacidad,documento,valido,nuevoPase,evento,alerta,movimiento,cambiar,inscribir,semilla};
})();
