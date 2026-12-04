 // Utilidades de los módulos de gestión. La base y el menú siguen a cargo del núcleo.
UM.gestion = (() => {
  const db = UM.DB, esc = UM.esc;
  const lista = col => db.list(col);
  const suma = (filas, campo) => filas.reduce((total, x) => total + Number(x[campo] || 0), 0);
  const dia = (valor = Date.now()) => typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)
    ? valor : new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date(valor));
  const mover = (fecha, dias) => new Date(Date.parse(fecha + 'T12:00:00Z') + dias * 86400000).toISOString().slice(0,10);
  const dias = (desde, hasta) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86400000);
  const campo = (k, l, tipo = 'text', v = '', req = true) => ({ k, l, tipo, v, req });
  const opciones = (k, l, op, v) => ({ ...campo(k,l,'select',v), op });
  const unidad = v => opciones('unidad','Unidad',UM.unidades().map(u => u.id),v);
  const medios = ['Efectivo','Transferencia','Nequi','Daviplata','Tarjeta'];
  const no = mensaje => { UM.toast(mensaje,'error'); return false; };
  const panel = (titulo, contenido) => `<section class="panel gestion-panel"><h2>${esc(titulo)}</h2>${contenido}</section>`;
  const tabla = (columnas, filas, vacio) => UM.tabla(columnas.map(([l, valor]) => ({
    l, v: typeof valor === 'function' ? valor : x => esc(x[valor])
  })), filas, vacio);
  const print = (titulo, html) => UM.imprimir(titulo, UM.encabezadoImpresion() + `<h2>${esc(titulo)}</h2>` + html);
  const wa = (celular, mensaje, texto) => {
    let n = String(celular || '').replace(/\D/g,'');
    if (n.length === 10) n = '57' + n;
    if (celular != null && !/^\d{10,15}$/.test(n)) return '<small>Sin celular válido</small>';
    return `<a class="btn claro chico" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(mensaje)}">${esc(texto)}</a>`;
  };
  const descargar = (nombre, contenido, tipo) => {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    const a = document.createElement('a'); a.href = url; a.download = nombre; a.click();
    setTimeout(() => URL.revokeObjectURL(url),10000);
  };
  // Las operaciones de varios registros comparten un bloqueo entre pestañas y se revierten si falla el almacenamiento.
  const transaccion = async operacion => {
    const ejecutar = () => {
      const pref = db.pref();
      const antes = Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith(pref)).map(k => [k,localStorage.getItem(k)]));
      try { return operacion(); } catch (error) {
        for (const k of Object.keys(localStorage)) if (k.startsWith(pref) && !(k in antes)) localStorage.removeItem(k);
        for (const [k,v] of Object.entries(antes)) if (localStorage.getItem(k) !== v) localStorage.setItem(k,v);
        return no('No se pudo guardar. Revisa el espacio disponible o el archivo.');
      }
    };
    return navigator.locks ? navigator.locks.request(db.pref() + 'gestion', ejecutar) : ejecutar();
  };
  function vista(el, pintar) {
    const raiz = document.createElement('div'); raiz.className = 'gestion-vista'; el.replaceChildren(raiz);
    let acciones = [];
    const v = {
      boton(texto, accion, clase = 'claro chico') {
        const id = acciones.push(accion) - 1;
        return `<button type="button" class="btn ${clase}" data-accion="${id}">${esc(texto)}</button>`;
      },
      filtro(k,l,valor,tipo = 'search',op) {
        const attrs = `data-filtro="${k}" aria-label="${esc(l)}"`;
        const control = op ? `<select ${attrs}>${op.map(o => `<option ${o === valor ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` :
          `<input ${attrs} type="${tipo}" value="${esc(valor)}">`;
        return `<label>${esc(l)}${control}</label>`;
      },
      estado: {},
      dibujar() {
        acciones = [];
        raiz.innerHTML = pintar(v);
      },
      form(titulo, campos, guardar, boton = 'Guardar') {
        let ocupado = false;
        const modal = UM.form(titulo, campos, datos => {
          if (ocupado) return false;
          if (campos.some(c => c.req && typeof datos[c.k] === 'string' && !datos[c.k])) return no('Completa los campos obligatorios.');
          ocupado = true;
          transaccion(() => guardar(datos)).then(resultado => {
            ocupado = false;
            if (resultado !== false) { modal.remove(); if (raiz.isConnected) v.dibujar(); }
          });
          return false;
        }, { boton });
        return modal;
      },
      confirmar(mensaje, accion) {
        UM.confirmar(mensaje, async () => { await transaccion(accion); if (raiz.isConnected) v.dibujar(); });
      }
    };
    raiz.onclick = e => { const b = e.target.closest('[data-accion]'); if (b) acciones[b.dataset.accion]?.(); };
    function filtrar(e) {
      const k = e.target.dataset.filtro;
      if (!k || (e.type === 'input') !== (e.target.type === 'search')) return;
      const posicion = e.target.type === 'search' ? e.target.selectionStart : null;
      v.estado[k] = e.target.value; v.dibujar();
      const nuevo = raiz.querySelector(`[data-filtro="${k}"]`);
      nuevo?.focus(); if (posicion !== null) nuevo?.setSelectionRange(posicion,posicion);
    }
    raiz.oninput = filtrar; raiz.onchange = filtrar;
    v.dibujar(); return v;
  }
  const guardar = (col, id, datos, accion) => {
    const fila = id ? db.update(col,id,datos) : db.add(col,datos);
    if (!fila) return no('El registro ya no está disponible.');
    UM.log(accion,fila.unidad || fila.nombre || fila.numero || fila.id);
    return fila;
  };
  const herramientas = (...items) => `<div class="gestion-herr">${items.join('')}</div>`;
  const cifras = pares => UM.cifras(pares.map(([l,v]) => ({l,v:esc(v)})));
  const secciones = (v, nombres) => herramientas(...nombres.map(n => v.boton(n,() => { v.estado.tab = n; v.dibujar(); }, (v.estado.tab || nombres[0]) === n ? 'oro' : 'claro')));
  return { db, esc, lista, suma, dia, mover, dias, campo, opciones, unidad, medios, no, panel, tabla, print, wa, descargar, transaccion, vista, guardar, herramientas, cifras, secciones };
})();

(() => {
  const {db,lista,suma,campo,no,panel,tabla,print,vista,guardar,herramientas,cifras} = UM.gestion;
  const abierto = () => lista('turnos').find(t => !t.cierre);
  function arqueo(t, fin = Date.now()) {
    const pagos = lista('parq').filter(p => p.salida >= t.inicio && p.salida <= fin);
    const gastos = lista('gastosCaja').filter(g => g.turno === t.id);
    const porMedio = {};
    for (const p of pagos) porMedio[p.medio || 'Sin medio'] = (porMedio[p.medio || 'Sin medio'] || 0) + p.valor;
    return { porMedio, gastos, esperado: t.base + (porMedio.Efectivo || 0) - suma(gastos,'valor') };
  }
  function detalle(t, a) {
    return cifras([['Base',UM.pesos(t.base)],['Gastos',UM.pesos(suma(a.gastos,'valor'))],['Efectivo esperado',UM.pesos(a.esperado)]]) +
      tabla([['Medio','medio'],['Recaudo',x=>UM.pesos(x.valor)]],Object.entries(a.porMedio).map(([medio,valor])=>({medio,valor})), 'Sin recaudo') +
      tabla([['Gasto','concepto'],['Valor',x=>UM.pesos(x.valor)]],a.gastos,'Sin gastos');
  }
  UM.modulo({id:'caja',nombre:'Caja y turnos',grupo:'Portería',icono:'M3 8h18v12H3zM6 8V4h12v4M9 13h6',
    semilla(){
      const hora = 3600000, ahora = Date.now();
      const operadores = ['Luz Marina Peña', 'Jairo Murcia', 'Adela Torres'];
      operadores.forEach((operador, i) => {
        const cierre = ahora - (18 - 8 * i) * hora, inicio = cierre - 8 * hora;
        const t = db.add('turnos', {inicio, creado:inicio, base:80000, operador});
        const a = arqueo(t, cierre);
        db.update('turnos', t.id, {cierre, ...a, contado:a.esperado, diferencia:0, cajero:operador});
      });
    },
    render(el) { vista(el,v=>{
      const t=abierto();
      const abrir=()=>v.form('Abrir turno',[campo('base','Base en efectivo','number',80000)],d=>{
        if (abierto() || d.base<0) return no('Revisa la base y que no haya otro turno abierto.');
        guardar('turnos',null,{...d,inicio:Date.now(),operador:UM.usuario.nombre},'Apertura de turno');
      });
      const gasto=()=>v.form('Registrar gasto',[campo('concepto','Concepto'),campo('valor','Valor','number')],d=>{
        if (abierto()?.id!==t.id || d.valor<=0 || d.valor>arqueo(t).esperado) return no('Verifica el turno y el efectivo disponible.');
        guardar('gastosCaja',null,{...d,turno:t.id},'Gasto de caja menor');
      });
      const cerrar=()=>v.form('Cerrar turno',[campo('contado','Efectivo contado','number')],d=>{
        if(abierto()?.id!==t.id || d.contado<0) return no('Revisa el turno y el valor contado.');
        const cierre=Date.now(), a=arqueo(t,cierre);
        guardar('turnos',t.id,{...a,...d,cierre,diferencia:d.contado-a.esperado,cajero:UM.usuario.nombre},'Cierre de turno');
      });
      const imprimir=x=>print('Cierre de caja',`<p>${UM.fechaHora(x.inicio)} — ${UM.fechaHora(x.cierre)} · ${UM.esc(x.cajero)}</p>`+detalle(x,x)+`<p>Contado ${UM.pesos(x.contado)} · Diferencia ${UM.pesos(x.diferencia)}</p>`);
      return panel(t?'Turno abierto · '+t.operador:'Caja disponible',t?herramientas(v.boton('Registrar gasto',gasto),v.boton('Cerrar turno',cerrar,'oro'))+detalle(t,arqueo(t)):v.boton('Abrir turno',abrir,'oro'))+
        panel('Historial de cierres',tabla([['Cierre',x=>UM.fechaHora(x.cierre)],['Responsable','cajero'],['Esperado',x=>UM.pesos(x.esperado)],['Contado',x=>UM.pesos(x.contado)],['Diferencia',x=>UM.pesos(x.diferencia)],['',x=>v.boton('Imprimir cierre',()=>imprimir(x))]],lista('turnos').filter(x=>x.cierre)));
    });}
  });
})();
