// ===== Módulo: Parqueadero (tarificación de visitantes) =====
// Colección 'parq': { placa, tipo, unidad, celular, obs, entrada, salida, minutos, valor, medio, operador, residente }
// Configuración conf('tarifas') y conf('cupos').

UM.TARIFAS_DEF = {
  Carro: { hora: 2400, plena: 12000, gratisMin: 15, fraccion: 'hora' },
  Moto: { hora: 1200, plena: 6000, gratisMin: 15, fraccion: 'hora' },
  Bicicleta: { hora: 0, plena: 0, gratisMin: 0, fraccion: 'hora' },
};
UM.tarifas = () => ({ ...UM.TARIFAS_DEF, ...UM.DB.conf('tarifas', {}) });
UM.cupos = () => UM.DB.conf('cupos', { Carro: 12, Moto: 8, Bicicleta: 10 });

// Cálculo del cobro: minutos gratis, luego por hora o fracción, con tope de tarifa plena por cada 24 h
UM.cobroParqueo = (tipo, entrada, salida = Date.now()) => {
  const t = UM.tarifas()[tipo] || UM.TARIFAS_DEF.Carro;
  const minutos = Math.max(0, Math.round((salida - entrada) / 60000));
  if (minutos <= t.gratisMin || !t.hora) return { minutos, valor: 0 };
  const dias = Math.floor(minutos / 1440);
  const resto = minutos % 1440;
  const bloque = t.fraccion === 'media' ? 30 : 60;
  const valorBloque = t.fraccion === 'media' ? t.hora / 2 : t.hora;
  let valorResto = Math.ceil(resto / bloque) * valorBloque;
  if (t.plena && valorResto > t.plena) valorResto = t.plena;
  return { minutos, valor: dias * (t.plena || t.hora * 24) + valorResto };
};
UM.duracion = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${m} min` : `${m} min`; };
UM.placaResidente = (placa) => UM.unidades().find((u) => u.placa && u.placa.replace(/\s/g, '') === placa);

UM.modulo({
  id: 'parqueadero', nombre: 'Parqueadero', grupo: 'Portería',
  icono: 'M5 17h14M6 17V9l2-4h8l2 4v8M6 13h12M8 17v2M16 17v2',
  semilla() {
    const ahora = Date.now();
    const ej = [['KLM482', 'Carro', 'T1-302', 95], ['RTX19F', 'Moto', 'T2-104', 40], ['JHU731', 'Carro', 'T3-501', 210]];
    ej.forEach(([placa, tipo, unidad, min]) => UM.DB.add('parq', { placa, tipo, unidad, celular: '', obs: '', entrada: ahora - min * 60000, salida: null, operador: 'Demo' }));
    for (let i = 1; i <= 14; i++) {
      const entrada = ahora - (i * 5 + 3) * 3600000, salida = entrada + (40 + i * 23) * 60000;
      const tipo = i % 3 ? 'Carro' : 'Moto';
      const c = UM.cobroParqueo(tipo, entrada, salida);
      UM.DB.add('parq', { placa: 'DEM' + (100 + i), tipo, unidad: UM.unidades()[i * 3].id, entrada, salida, minutos: c.minutos, valor: c.valor, medio: i % 4 ? 'Efectivo' : 'Nequi', operador: 'Demo' });
    }
  },
  render(el) {
    let pest = UM._pestParq || 'patio';
    el.innerHTML = `
      <div class="barra-herr"><div class="pestanas" id="pp"></div>
        <div class="acciones"><button class="btn oro" id="btnIngreso">${UM.icono('M12 5v14M5 12h14')} Registrar ingreso</button></div></div>
      <div id="cifrasParq"></div>
      <div class="panel" id="cuerpoParq"></div>`;
    const pintar = () => {
      UM.pestanas(UM.$('#pp', el), [{ id: 'patio', l: 'En el parqueadero' }, { id: 'hist', l: 'Historial' }, { id: 'tarifas', l: 'Tarifas y cupos' }], pest, (p) => { pest = UM._pestParq = p; pintar(); });
      const todos = UM.DB.list('parq');
      const dentro = todos.filter((x) => !x.salida);
      const hoy = todos.filter((x) => x.salida && UM.mismoDia(x.salida));
      const cup = UM.cupos();
      UM.$('#cifrasParq', el).innerHTML = UM.cifras([
        { l: 'Carros adentro', v: `${dentro.filter((x) => x.tipo === 'Carro').length} / ${cup.Carro}`, s: 'cupos de visitantes' },
        { l: 'Motos adentro', v: `${dentro.filter((x) => x.tipo === 'Moto').length} / ${cup.Moto}` },
        { l: 'Salidas hoy', v: hoy.length },
        { l: 'Recaudo hoy', v: UM.pesos(hoy.reduce((s, x) => s + (x.valor || 0), 0)), cls: 'oro' },
      ]);
      const c = UM.$('#cuerpoParq', el);
      if (pest === 'patio') {
        c.innerHTML = `<div class="barra-herr" style="margin-bottom:12px"><input id="bq" placeholder="Buscar placa o apartamento"></div><div id="tb"></div>`;
        const tb = () => {
          const l = UM.buscar(dentro, UM.$('#bq', c).value, ['placa', 'unidad']).sort((a, b) => a.entrada - b.entrada);
          UM.$('#tb', c).innerHTML = UM.tabla([
            { l: 'Placa', v: (x) => `<b>${UM.esc(x.placa)}</b>` },
            { l: 'Tipo', v: (x) => UM.etiqueta(x.tipo, x.tipo === 'Moto' ? 'azul' : '') },
            { l: 'Destino', v: (x) => UM.esc(x.unidad || '-') + (x.residente ? ' ' + UM.etiqueta('Residente', 'verde') : '') },
            { l: 'Entrada', v: (x) => UM.hora(x.entrada) },
            { l: 'Tiempo', v: (x) => UM.duracion(UM.cobroParqueo(x.tipo, x.entrada).minutos) },
            { l: 'Valor actual', cls: 'r', v: (x) => `<b>${x.residente ? '$0' : UM.pesos(UM.cobroParqueo(x.tipo, x.entrada).valor)}</b>` },
            { l: '', cls: 'r', v: (x) => `<button class="btn chico" data-sal="${x.id}">Dar salida</button>` },
          ], l, 'No hay vehículos de visitantes en el parqueadero');
          UM.$$('[data-sal]', c).forEach((b) => b.onclick = () => salida(b.dataset.sal));
        };
        UM.$('#bq', c).oninput = tb; tb();
        clearInterval(UM._timerVista); UM._timerVista = setInterval(() => { if (document.activeElement !== UM.$('#bq', c)) tb(); }, 30000);
      } else if (pest === 'hist') {
        const l = todos.filter((x) => x.salida).sort((a, b) => b.salida - a.salida).slice(0, 200);
        c.innerHTML = UM.tabla([
          { l: 'Placa', v: (x) => `<b>${UM.esc(x.placa)}</b>` }, { l: 'Tipo', v: (x) => x.tipo },
          { l: 'Destino', v: (x) => UM.esc(x.unidad || '-') },
          { l: 'Entrada', v: (x) => UM.fechaHora(x.entrada) }, { l: 'Salida', v: (x) => UM.fechaHora(x.salida) },
          { l: 'Tiempo', v: (x) => UM.duracion(x.minutos || 0) }, { l: 'Pago', v: (x) => UM.esc(x.medio || '-') },
          { l: 'Valor', cls: 'r', v: (x) => `<b>${UM.pesos(x.valor)}</b>` },
          { l: '', cls: 'r', v: (x) => `<button class="btn chico claro" data-rec="${x.id}">Recibo</button>` },
        ], l);
        UM.$$('[data-rec]', c).forEach((b) => b.onclick = () => recibo(UM.DB.get('parq', b.dataset.rec)));
      } else {
        const t = UM.tarifas();
        c.innerHTML = `<p class="nota" style="margin-bottom:12px">Las tarifas las define el conjunto en su reglamento. El cobro respeta los minutos de gracia y nunca supera la tarifa plena del día.</p>` +
          UM.tabla([
            { l: 'Tipo', v: (k) => `<b>${k}</b>` }, { l: 'Valor hora', v: (k) => UM.pesos(t[k].hora) },
            { l: 'Tarifa plena (24 h)', v: (k) => UM.pesos(t[k].plena) }, { l: 'Gracia', v: (k) => t[k].gratisMin + ' min' },
            { l: 'Cobro por', v: (k) => t[k].fraccion === 'media' ? 'Media hora' : 'Hora o fracción' },
            { l: 'Cupos', v: (k) => UM.cupos()[k] },
            { l: '', cls: 'r', v: (k) => UM.usuario.rol === 'porteria' ? '' : `<button class="btn chico claro" data-t="${k}">Editar</button>` },
          ], Object.keys(t));
        UM.$$('[data-t]', c).forEach((b) => b.onclick = () => {
          const k = b.dataset.t, x = t[k];
          UM.form('Tarifa de ' + k, [
            { k: 'hora', l: 'Valor por hora', tipo: 'number', v: x.hora, media: 1 }, { k: 'plena', l: 'Tarifa plena 24 h', tipo: 'number', v: x.plena, media: 1 },
            { k: 'gratisMin', l: 'Minutos de gracia', tipo: 'number', v: x.gratisMin, media: 1 },
            { k: 'fraccion', l: 'Cobrar por', tipo: 'select', v: x.fraccion, op: [{ v: 'hora', l: 'Hora o fracción' }, { v: 'media', l: 'Media hora' }], media: 1 },
            { k: 'cupos', l: 'Cupos de visitantes', tipo: 'number', v: UM.cupos()[k] },
          ], (d) => {
            const tt = UM.DB.conf('tarifas', {}); tt[k] = { hora: d.hora, plena: d.plena, gratisMin: d.gratisMin, fraccion: d.fraccion }; UM.DB.setConf('tarifas', tt);
            const cc = UM.cupos(); cc[k] = d.cupos; UM.DB.setConf('cupos', cc);
            UM.log('Cambio de tarifa', k); UM.toast('Tarifa actualizada'); pintar();
          });
        });
      }
    };

    const ingreso = () => {
      UM.form('Ingreso de vehículo', [
        { k: 'placa', l: 'Placa', req: 1, ph: 'ABC123', media: 1 },
        { k: 'tipo', l: 'Tipo', tipo: 'select', op: Object.keys(UM.tarifas()), media: 1 },
        { k: 'unidad', l: 'Apartamento que visita', tipo: 'select', op: [{ v: '', l: 'Sin apartamento' }, ...UM.unidades().map((u) => ({ v: u.id, l: `Torre ${u.torre} · ${u.apto}` }))] },
        { k: 'celular', l: 'Celular del conductor', tipo: 'tel', ph: '3001234567', media: 1 },
        { k: 'obs', l: 'Observación', media: 1, ph: 'Ej. rayón en la puerta' },
      ], (d) => {
        const placa = d.placa.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (placa.length < 5) { UM.toast('Placa no válida', 'error'); return false; }
        if (UM.DB.list('parq').some((x) => !x.salida && x.placa === placa)) { UM.toast('Ese vehículo ya está adentro', 'error'); return false; }
        const dentroTipo = UM.DB.list('parq').filter((x) => !x.salida && x.tipo === d.tipo).length;
        if (dentroTipo >= (UM.cupos()[d.tipo] || 999)) { UM.toast('No hay cupos de ' + d.tipo.toLowerCase(), 'error'); return false; }
        const res = UM.placaResidente(placa);
        const reg = UM.DB.add('parq', { ...d, placa, entrada: Date.now(), salida: null, operador: UM.usuario.nombre, residente: !!res, unidad: d.unidad || (res ? res.id : '') });
        UM.log('Ingreso de vehículo', placa);
        UM.toast(res ? `Placa de residente (${res.id}): sin cobro` : 'Ingreso registrado');
        tiquete(reg); pintar();
      }, { boton: 'Registrar e imprimir tiquete' });
    };

    const salida = (id) => {
      const x = UM.DB.get('parq', id);
      const c = x.residente ? { minutos: UM.cobroParqueo(x.tipo, x.entrada).minutos, valor: 0 } : UM.cobroParqueo(x.tipo, x.entrada);
      UM.form(`Salida de ${x.placa}`, [
        { k: 'resumen', l: `Entró ${UM.hora(x.entrada)} · ${UM.duracion(c.minutos)} · A cobrar ${UM.pesos(c.valor)}`, tipo: 'hidden' },
        { k: 'medio', l: 'Medio de pago', tipo: 'select', op: ['Efectivo', 'Nequi', 'Daviplata', 'Tarjeta', 'Transferencia'] },
        { k: 'recibido', l: 'Dinero recibido (para calcular el cambio)', tipo: 'number', v: c.valor },
      ], (d) => {
        if (d.medio === 'Efectivo' && d.recibido < c.valor) { UM.toast('El dinero recibido es menor al valor', 'error'); return false; }
        const r = UM.DB.update('parq', id, { salida: Date.now(), minutos: c.minutos, valor: c.valor, medio: d.medio, recibido: d.recibido, operadorSalida: UM.usuario.nombre });
        UM.log('Salida de vehículo', `${x.placa} ${UM.pesos(c.valor)}`);
        if (d.medio === 'Efectivo' && d.recibido > c.valor) UM.toast('Cambio: ' + UM.pesos(d.recibido - c.valor));
        recibo(r); pintar();
      }, { boton: 'Cobrar e imprimir recibo' });
    };

    const tiquete = (x) => UM.imprimir('Tiquete ' + x.placa, `${UM.encabezadoImpresion()}<h2 class="c">TIQUETE DE INGRESO</h2>
      <table><tr><td>Placa</td><td class="r tot">${UM.esc(x.placa)}</td></tr><tr><td>Tipo</td><td class="r">${x.tipo}</td></tr>
      <tr><td>Destino</td><td class="r">${UM.esc(x.unidad || '-')}</td></tr><tr><td>Entrada</td><td class="r">${UM.fechaHora(x.entrada)}</td></tr>
      <tr><td>Atendió</td><td class="r">${UM.esc(x.operador)}</td></tr></table>
      <p class="c" style="margin-top:10px">Tarifa ${UM.pesos(UM.tarifas()[x.tipo].hora)} por hora · Gracia ${UM.tarifas()[x.tipo].gratisMin} min</p>`);
    const recibo = (x) => UM.imprimir('Recibo ' + x.placa, `${UM.encabezadoImpresion()}<h2 class="c">RECIBO DE PARQUEADERO</h2>
      <table><tr><td>Placa</td><td class="r"><b>${UM.esc(x.placa)}</b></td></tr><tr><td>Tipo</td><td class="r">${x.tipo}</td></tr>
      <tr><td>Entrada</td><td class="r">${UM.fechaHora(x.entrada)}</td></tr><tr><td>Salida</td><td class="r">${UM.fechaHora(x.salida)}</td></tr>
      <tr><td>Tiempo</td><td class="r">${UM.duracion(x.minutos || 0)}</td></tr><tr><td>Medio de pago</td><td class="r">${UM.esc(x.medio || '-')}</td></tr>
      <tr><td class="tot">TOTAL</td><td class="r tot">${UM.pesos(x.valor)}</td></tr></table><p class="c" style="margin-top:10px">Gracias por su visita</p>`);

    UM.$('#btnIngreso', el).onclick = ingreso;
    pintar();
  },
});
