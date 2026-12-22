// ===== UMBRAL · cuentas (vendedor y clientes), panel comercial y sincronización en la nube =====
// Servidor: Supabase (RPC um_*). El vendedor ve las demostraciones y asigna planes;
// cada cliente entra con su correo y clave y sus datos se guardan en la nube.

UM.SB = { url: 'https://cbvzwwhdfxwlujmninov.supabase.co', key: 'sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9' };
UM.DEMO = { id: 'demo', nombre: 'Conjunto Mirador del Parque', nit: '900.000.000-0', direccion: 'Cra. 50 # 120-40, Bogotá', torres: 3, pisos: 5, aptosPiso: 4 };
UM.DEMO_VERSION = '2';
UM.modo = 'demo'; // 'demo' (local, del vendedor) | 'nube' (cliente real)

UM.api = async (fn, args = {}) => {
  let r;
  try {
    r = await fetch(`${UM.SB.url}/rest/v1/rpc/${fn}`, {
      method: 'POST', headers: { apikey: UM.SB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
    });
  } catch (e) { throw new Error('Sin conexión a internet'); }
  const txt = await r.text();
  const d = txt ? JSON.parse(txt) : null;
  if (!r.ok) throw new Error((d && d.message) || 'Error del servidor');
  if (d && d.error) { const e = new Error(d.error); e.activar = d.activar; throw e; }
  return d;
};
UM.cuenta = () => { try { return JSON.parse(localStorage.getItem('umbral_cuenta') || 'null'); } catch (e) { return null; } };
UM.guardarCuenta = (c) => c ? localStorage.setItem('umbral_cuenta', JSON.stringify(c)) : localStorage.removeItem('umbral_cuenta');

// ---------- Sincronización (solo modo nube) ----------
UM.Nube = {
  pend: {}, desde: null, timer: null, reloj: null, estado: 'ok',
  marcar(clave) {
    if (UM.modo !== 'nube') return;
    this.pend[clave] = 1;
    clearTimeout(this.timer); this.timer = setTimeout(() => this.subir(), 600);
  },
  async subir() {
    const tok = (UM.cuenta() || {}).token;
    for (const clave of Object.keys(this.pend)) {
      let valor = null;
      try { valor = JSON.parse(localStorage.getItem(UM.DB.pref() + clave)); } catch (e) {}
      try { await UM.api('um_datos_guardar', { p_token: tok, p_clave: clave, p_valor: valor }); delete this.pend[clave]; this.pintar('ok'); }
      catch (e) { this.pintar('error'); clearTimeout(this.timer); this.timer = setTimeout(() => this.subir(), 10000); return; }
    }
  },
  async traer() {
    const tok = (UM.cuenta() || {}).token;
    const r = await UM.api('um_datos_traer', { p_token: tok, p_desde: this.desde });
    let cambio = false;
    (r.datos || []).forEach((d) => {
      if (this.pend[d.clave]) return;
      const nuevo = JSON.stringify(d.valor);
      if (localStorage.getItem(UM.DB.pref() + d.clave) !== nuevo) { localStorage.setItem(UM.DB.pref() + d.clave, nuevo); cambio = true; }
    });
    this.desde = r.ahora;
    this.pintar('ok');
    return cambio;
  },
  iniciar() {
    clearInterval(this.reloj);
    this.reloj = setInterval(async () => {
      try {
        const cambio = await this.traer();
        const ocupado = document.querySelector('.modal-fondo') || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
        if (cambio && !ocupado && UM.usuario && document.querySelector('#vista')) UM.refrescar();
      } catch (e) { this.pintar('error'); if (/Sesión vencida/.test(e.message)) umCerrarCuenta(); }
    }, 15000);
  },
  pintar(estado) {
    this.estado = estado;
    const el = document.getElementById('nubeEstado');
    if (el) { el.className = 'nube ' + estado; el.textContent = estado === 'ok' ? 'Guardado en la nube' : 'Sin conexión: se guardará al volver'; }
  },
};
// Engancha la capa de datos: toda escritura se sube a la nube
(() => {
  const g = UM.DB._g.bind(UM.DB), sc = UM.DB.setConf.bind(UM.DB);
  UM.DB._g = (col, arr) => { g(col, arr); UM.Nube.marcar(col); };
  UM.DB.setConf = (clave, v) => { sc(clave, v); UM.Nube.marcar('conf_' + clave); };
})();

// ---------- Pantalla de cuenta ----------
function umPantallaCuenta(modo = 'entrar', msj = '') {
  if (UM.quitarAyuda) UM.quitarAyuda();
  const r = UM.$('#raiz');
  r.className = 'pantalla-ingreso';
  const act = modo === 'activar';
  r.innerHTML = `<form class="ingreso" autocomplete="on">
    <div class="marca-h grande">${UM.SIMBOLO}<span>UMBRAL</span></div>
    <p class="conj">Software para conjuntos residenciales</p>
    ${msj ? `<p class="aviso">${UM.esc(msj)}</p>` : ''}
    <label>Correo<input name="correo" type="email" required autocomplete="username" value="${UM.esc(localStorage.getItem('umbral_ultimo_correo') || '')}"></label>
    ${act ? `<label>Código de activación<input name="codigo" required autocomplete="one-time-code" style="text-transform:uppercase"></label>
      <label>Crea tu contraseña<input name="clave" type="password" required minlength="8" autocomplete="new-password"></label>
      <label>Repite la contraseña<input name="clave2" type="password" required minlength="8" autocomplete="new-password"></label>`
    : `<label>Contraseña<input name="clave" type="password" required autocomplete="current-password"></label>`}
    <button class="btn grande">${act ? 'Activar y entrar' : 'Entrar'}</button>
    <p class="demo"><a href="#" id="cambio">${act ? 'Ya tengo contraseña: entrar' : 'Primera vez: activar mi cuenta con el código'}</a></p>
    ${UM.FIRMA || ''}
  </form>`;
  UM.$('#cambio').onclick = (e) => { e.preventDefault(); umPantallaCuenta(act ? 'entrar' : 'activar'); };
  const f = UM.$('form', r);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = UM.$('button', f); b.disabled = true; b.textContent = 'Verificando…';
    try {
      if (act && f.clave.value !== f.clave2.value) throw new Error('Las contraseñas no coinciden');
      const c = act ? await UM.api('um_activar', { p_correo: f.correo.value, p_codigo: f.codigo.value, p_clave: f.clave.value })
        : await UM.api('um_login', { p_correo: f.correo.value, p_clave: f.clave.value });
      localStorage.setItem('umbral_ultimo_correo', c.correo);
      UM.guardarCuenta(c);
      umEntrarCuenta(c);
    } catch (err) {
      if (err.activar) return umPantallaCuenta('activar', err.message);
      UM.toast(err.message, 'error'); b.disabled = false; b.textContent = act ? 'Activar y entrar' : 'Entrar';
    }
  };
}

async function umEntrarCuenta(c) {
  if (c.rol === 'vendedor') return umPanelComercial();
  // Cliente: su conjunto, su plan y sus datos de la nube
  const j = c.conjunto;
  UM.modo = 'nube';
  UM.conjunto = { id: j.id, nombre: j.nombre, nit: j.nit, direccion: j.direccion, ciudad: j.ciudad, torres: 1, pisos: 5, aptosPiso: 4 };
  UM.$('#raiz').innerHTML = '<div class="cargando">Cargando los datos del conjunto…</div>';
  UM.Nube.desde = null;
  try { await UM.Nube.traer(); } catch (e) { UM.toast('Sin conexión: se usan los datos guardados en este equipo', 'error'); }
  Object.assign(UM.conjunto, UM.DB.conf('conjunto', {}), { id: j.id });
  localStorage.setItem(UM.DB.pref() + 'conf_plan', JSON.stringify(j.plan)); // el plan lo define el contrato
  UM.suscripcion = { plan: j.plan, pago: j.pago, inicio: j.inicio, vence: j.vence, valor: j.valor, unidades: j.unidades };
  UM.semillaBase();
  UM.Nube.iniciar();
  const s = sessionStorage.getItem('umbral_sesion');
  if (s) { UM.usuario = JSON.parse(s); return umSistema(); }
  umPantallaIngreso();
}

async function umCerrarCuenta() {
  const c = UM.cuenta();
  if (c) UM.api('um_salir', { p_token: c.token }).catch(() => {});
  UM.guardarCuenta(null); sessionStorage.removeItem('umbral_sesion');
  clearInterval(UM.Nube.reloj); UM.usuario = null; UM.modo = 'demo';
  location.hash = ''; umPantallaCuenta();
}

// ---------- Panel comercial (vendedor) ----------
UM.conjuntoDemo = plan => plan === 'bici'
  ? { ...UM.DEMO, id: 'demo_altos', nombre: 'Conjunto Residencial Altos de Madrid', direccion: 'Madrid, Cundinamarca', nit: '' }
  : { ...UM.DEMO };
UM.PRECIOS = {
  bici: 'Valor por acordar',
  parqueadero: 'Desde $120.000 al mes', porteria: '$120.000 + $700 por apto (mín. $230.000)',
  administracion: '$120.000 + $1.500 por apto (mín. $380.000)', integral: '$120.000 + $2.500 por apto (mín. $600.000)',
};

function umPanelComercial(pest = 'demo') {
  if (UM.quitarAyuda) UM.quitarAyuda();
  const c = UM.cuenta();
  UM.modo = 'demo'; UM.conjunto = { ...UM.DEMO };
  const r = UM.$('#raiz');
  r.className = 'pantalla-planes';
  r.innerHTML = `
  <header class="planes-top"><div class="marca-h">${UM.SIMBOLO}<span>UMBRAL</span></div>
    <div class="acciones"><span class="nota">${UM.esc(c.nombre || c.correo)}</span><button class="btn claro chico" id="salirCuenta">Cerrar sesión</button></div></header>
  <div class="planes-intro"><h1>Panel comercial</h1><p>Muestra cualquier plan con datos de ejemplo y, cuando cierres la venta, asígnale el plan al cliente.</p></div>
  <div class="barra-herr" style="margin-bottom:18px"><div class="pestanas" id="pc"></div>
    <div class="acciones"><button class="btn oro" id="asignar">${UM.icono('M12 5v14M5 12h14')} Asignar plan a un cliente</button></div></div>
  <div id="pcCuerpo"></div>
  <div style="text-align:center;margin-top:28px">${UM.FIRMA || ''}</div>`;
  UM.$('#salirCuenta').onclick = umCerrarCuenta;
  UM.$('#asignar').onclick = umAsignarPlan;
  UM.pestanas(UM.$('#pc'), [{ id: 'demo', l: 'Demostración de planes' }, { id: 'clientes', l: 'Mis clientes' }], pest, (p) => umPanelComercial(p));
  const cu = UM.$('#pcCuerpo');
  if (pest === 'demo') {
    cu.innerHTML = `<div class="planes">${UM.PLANES.map((p, i) => {
      const propios = p.modulos.map((m) => UM.MOD[m]).filter((m) => m && m.id !== 'guia');
      return `<button class="plan ${p.id === 'integral' ? 'destacado' : ''}" data-p="${p.id}">
        <span class="nivel">${p.id === 'bici' ? 'Especializado' : 'Plan ' + i}</span>${p.id === 'integral' ? '<span class="cinta">Más completo</span>' : ''}
        <h2>${UM.esc(p.nombre)}</h2><p>${UM.esc(p.lema)}</p>
        <ul>${propios.map((m) => `<li>${UM.icono(m.icono)}${UM.esc(m.nombre)}</li>`).join('')}</ul>
        <p class="precio">${UM.esc(UM.PRECIOS[p.id])}</p>
        <span class="entrar">Abrir demostración</span></button>`;
    }).join('')}</div>
    <p class="nota" style="margin-top:16px">UMBRAL Bici usa Altos de Madrid y los demás planes usan Mirador del Parque. Los datos de ejemplo se guardan en este equipo. <a href="#" id="reiniciar">Reiniciar los datos de la demostración</a></p>`;
    UM.$$('.plan', cu).forEach((b) => b.onclick = () => umAbrirDemo(b.dataset.p));
    UM.$('#reiniciar').onclick = (e) => {
      e.preventDefault();
      UM.confirmar('Se borran todos los datos de la demostración y se vuelven a crear los de ejemplo.', () => {
        Object.keys(localStorage).filter((k) => k.startsWith('umbral_demo_')).forEach((k) => localStorage.removeItem(k));
        UM.toast('Demostración reiniciada'); umPanelComercial('demo');
      });
    };
  } else {
    cu.innerHTML = '<div class="panel"><p class="nota">Cargando clientes…</p></div>';
    UM.api('um_clientes', { p_token: c.token }).then((lista) => umPintarClientes(cu, lista, c))
      .catch((e) => { if (/Sin permiso|Sesión/.test(e.message)) return umCerrarCuenta(); cu.innerHTML = `<div class="panel"><p class="aviso">${UM.esc(e.message)}</p></div>`; });
  }
}

// ---------- Suscripciones: precios, vencimientos y cobros ----------
UM.MESES_PAGO = { mensual: 1, trimestral: 3, anual: 12 };
// Valor mensual sugerido según el plan y los apartamentos (las mismas reglas de UM.PRECIOS)
UM.precioSugerido = (plan, aptos = 0) => {
  const u = +aptos || 0;
  return { parqueadero: 120000, porteria: Math.max(230000, 120000 + 700 * u),
    administracion: Math.max(380000, 120000 + 1500 * u), integral: Math.max(600000, 120000 + 2500 * u) }[plan] || 0;
};
// Valor a cobrar por periodo: trimestral 5 % de descuento, anual paga 10 meses
UM.valorPeriodo = (mensual, pago) => pago === 'anual' ? mensual * 10 : pago === 'trimestral' ? Math.round(mensual * 3 * 0.95) : mensual;
UM.diasPara = (fecha) => fecha ? Math.round((Date.parse(fecha + 'T12:00:00') - Date.parse(UM.hoy() + 'T12:00:00')) / 86400000) : null;
UM.estadoSus = (x) => {
  if (!x.activo) return { t: 'Suspendido', cls: 'rojo', orden: 4 };
  const d = UM.diasPara(x.vence);
  if (d === null) return { t: 'Sin fecha', cls: '', orden: 3 };
  if (d < -10) return { t: `Bloqueado (venció hace ${-d} días)`, cls: 'rojo', orden: 0 };
  if (d < 0) return { t: `Vencido hace ${-d} ${-d === 1 ? 'día' : 'días'} (en gracia)`, cls: 'rojo', orden: 1 };
  if (d <= 7) return { t: d === 0 ? 'Vence hoy' : `Vence en ${d} ${d === 1 ? 'día' : 'días'}`, cls: 'oro', orden: 2 };
  return { t: `Al día · ${d} días`, cls: 'verde', orden: 3 };
};
UM.fechaCorta = (f) => f ? new Date(f + 'T12:00:00').toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
UM.celCo = (cel) => { const d = String(cel || '').replace(/\D/g, ''); return d.length === 10 ? '57' + d : d; };

function umPintarClientes(cu, lista, c, filtro = '') {
  const nombre = (id) => (UM.PLANES.find((p) => p.id === id) || {}).nombre || id;
  const activos = lista.filter((x) => x.activo);
  const mrr = activos.reduce((s, x) => s + (x.valor || 0), 0);
  const porVencer = activos.filter((x) => { const d = UM.diasPara(x.vence); return d !== null && d >= 0 && d <= 7; });
  const vencidos = activos.filter((x) => { const d = UM.diasPara(x.vence); return d !== null && d < 0; });
  const f = filtro.trim().toLowerCase();
  const vista = lista.filter((x) => !f || [x.nombre, x.ciudad, x.contacto, x.correo].join(' ').toLowerCase().includes(f))
    .sort((a, b) => UM.estadoSus(a).orden - UM.estadoSus(b).orden || String(a.vence).localeCompare(String(b.vence)));
  cu.innerHTML = `
    ${UM.cifras([
      { l: 'Clientes activos', v: activos.length, s: `${lista.length} en total` },
      { l: 'Ingreso mensual', v: UM.pesos(mrr), s: 'suma de valores pactados', cls: 'oro' },
      { l: 'Por vencer (7 días)', v: porVencer.length, cls: porVencer.length ? 'alerta' : '' },
      { l: 'Vencidos', v: vencidos.length, cls: vencidos.length ? 'alerta' : '' },
    ])}
    <div class="panel">
      <div class="barra-herr"><input class="buscar" id="pcBuscar" placeholder="Buscar conjunto, ciudad o administrador" value="${UM.esc(filtro)}">
        ${porVencer.length + vencidos.length ? `<div class="acciones"><span class="nota">Cobre con el botón "Cobrar" de cada cliente</span></div>` : ''}</div>
      ${UM.tabla([
        { l: 'Conjunto', v: (x) => `<b>${UM.esc(x.nombre)}</b><br><small class="nota">${UM.esc([x.ciudad, x.unidades ? x.unidades + ' aptos' : '', x.contacto].filter(Boolean).join(' · '))}</small>` },
        { l: 'Plan', v: (x) => UM.etiqueta(nombre(x.plan), x.plan === 'integral' ? 'oro' : 'azul') + `<br><small class="nota">${UM.esc(x.pago)}</small>` },
        { l: 'Valor mensual', v: (x) => x.valor ? UM.pesos(x.valor) : '<span class="nota">Sin valor</span>' },
        { l: 'Vence', v: (x) => `${UM.fechaCorta(x.vence)}<br>${UM.etiqueta(UM.estadoSus(x).t, UM.estadoSus(x).cls)}` },
        { l: 'Último ingreso', v: (x) => x.ultimo_ingreso ? UM.fechaHora(x.ultimo_ingreso) : '<span class="nota">Nunca</span>' },
        { l: '', cls: 'r', v: (x) => `<div class="acciones"><button class="btn chico verde" data-pago="${x.id}">Registrar pago</button><button class="btn chico claro" data-cobrar="${x.id}">Cobrar</button><button class="btn chico claro" data-mas="${x.id}">Más</button></div>` },
      ], vista, f ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía no ha asignado planes. Use el botón "Asignar plan a un cliente".')}
    </div>`;
  const buscar = UM.$('#pcBuscar', cu);
  buscar.oninput = () => { const pos = buscar.selectionStart; umPintarClientes(cu, lista, c, buscar.value); const b = UM.$('#pcBuscar', cu); b.focus(); b.setSelectionRange(pos, pos); };
  const de = (id) => lista.find((y) => y.id === id);
  const recargar = () => umPanelComercial('clientes');
  UM.$$('[data-pago]', cu).forEach((b) => b.onclick = () => umRegistrarPago(de(b.dataset.pago), c, recargar));
  UM.$$('[data-cobrar]', cu).forEach((b) => b.onclick = () => umCobrar(de(b.dataset.cobrar)));
  UM.$$('[data-mas]', cu).forEach((b) => b.onclick = () => umMasCliente(de(b.dataset.mas), c, recargar));
}

function umRegistrarPago(x, c, listo) {
  const meses = UM.MESES_PAGO[x.pago] || 1;
  const valor = x.valor ? UM.valorPeriodo(x.valor, x.pago) : '';
  const desde = UM.diasPara(x.vence) !== null && UM.diasPara(x.vence) > 0 ? x.vence : UM.hoy();
  UM.form('Registrar pago · ' + x.nombre, [
    { k: 'valor', l: 'Valor recibido', tipo: 'number', req: 1, v: valor, media: 1, ayuda: x.valor ? `Valor ${x.pago}: ${UM.pesos(valor)}` : 'Este cliente no tiene valor pactado' },
    { k: 'meses', l: 'Meses que paga', tipo: 'number', v: meses, media: 1, ayuda: `Se suman desde ${UM.fechaCorta(desde)}` },
    { k: 'medio', l: 'Medio de pago', tipo: 'select', media: 1, op: ['Transferencia', 'Nequi', 'Daviplata', 'Efectivo', 'Consignación'].map((m) => ({ v: m, l: m })) },
    { k: 'fecha', l: 'Fecha del pago', tipo: 'date', v: UM.hoy(), media: 1 },
    { k: 'nota', l: 'Nota (opcional)', ph: 'Referencia de la transferencia, factura...' },
  ], (d) => {
    UM.api('um_registrar_pago', { p_token: c.token, p_conjunto: x.id, p: d }).then((r) => {
      UM.toast('Pago registrado. Nuevo vencimiento: ' + UM.fechaCorta(r.vence));
      umRecibo({ ...x, ...d, desde: r.desde, hasta: r.vence });
      listo();
    }).catch((e) => UM.toast(e.message, 'error'));
  }, { boton: 'Registrar pago', ancho: 'ancha' });
}

function umRecibo(p) {
  const plan = (UM.PLANES.find((y) => y.id === p.plan) || {}).nombre || p.plan;
  const txt = `Recibo de pago UMBRAL\n${p.nombre}\n\nPlan: ${plan}\nValor: ${UM.pesos(p.valor)} (${p.medio})\nFecha de pago: ${UM.fechaCorta(p.fecha)}\nCubre: ${UM.fechaCorta(p.desde)} al ${UM.fechaCorta(p.hasta)}\n\nGracias por su pago. Equipo UMBRAL`;
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal"><header><h3>Pago registrado</h3></header>
    <div class="campos" style="display:block"><pre class="recibo-txt">${UM.esc(txt)}</pre></div>
    <footer><button class="btn claro" id="rbCerrar">Cerrar</button><button class="btn claro" id="rbImprimir">Imprimir</button>
      <a class="btn verde" target="_blank" rel="noopener" href="https://wa.me/${UM.celCo(p.celular)}?text=${encodeURIComponent(txt)}">Enviar por WhatsApp</a></footer></div>`;
  document.body.appendChild(fondo);
  UM.$('#rbCerrar', fondo).onclick = () => fondo.remove();
  UM.$('#rbImprimir', fondo).onclick = () => UM.imprimir('Recibo de pago', `<pre style="font:15px/1.6 Manrope,sans-serif">${UM.esc(txt)}</pre>`);
}

function umCobrar(x) {
  const d = UM.diasPara(x.vence);
  const plan = (UM.PLANES.find((y) => y.id === x.plan) || {}).nombre || x.plan;
  const valor = x.valor ? UM.pesos(UM.valorPeriodo(x.valor, x.pago)) : '';
  const cuando = d === null ? '' : d > 0 ? `vence el ${UM.fechaCorta(x.vence)} (en ${d} días)` : d === 0 ? 'vence hoy' : `venció el ${UM.fechaCorta(x.vence)}`;
  const extra = d !== null && d < 0 ? `\n\nTiene ${Math.max(0, 10 + d)} días de gracia antes de que se bloquee el acceso.` : '';
  const txt = `Hola ${x.contacto || ''}. Le recordamos que la suscripción de UMBRAL (${plan}) de ${x.nombre} ${cuando}.${valor ? `\n\nValor a pagar (${x.pago}): ${valor}` : ''}${extra}\n\nCuando realice el pago, envíenos el comprobante por este medio. Gracias.\nEquipo UMBRAL`;
  window.open(`https://wa.me/${UM.celCo(x.celular)}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
}

function umMasCliente(x, c, listo) {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal"><header><h3>${UM.esc(x.nombre)}</h3><button type="button" class="x" aria-label="Cerrar">${UM.icono('M18 6 6 18M6 6l12 12')}</button></header>
    <div class="campos" style="display:block">
      <div class="cred"><span>Acceso</span><b>${UM.esc(x.correo || '-')}</b></div>
      <div class="cred"><span>Administrador</span><b>${UM.esc([x.contacto, x.celular].filter(Boolean).join(' · ') || '-')}</b></div>
      <div class="cred"><span>Inicio</span><b>${UM.fechaCorta(x.inicio)}</b></div>
      <div class="cred"><span>Vence</span><b>${UM.fechaCorta(x.vence)}</b></div>
      <div id="mcPagos" class="nota" style="margin:12px 0">Cargando pagos…</div>
      <div class="mc-acciones">
        <button class="btn claro" data-a="editar">Valor y vencimiento</button>
        <button class="btn claro" data-a="plan">Cambiar plan</button>
        <button class="btn claro" data-a="clave">Nueva clave</button>
        <button class="btn ${x.activo ? 'rojo' : 'verde'}" data-a="activo">${x.activo ? 'Suspender' : 'Activar'}</button>
      </div></div></div>`;
  document.body.appendChild(fondo);
  const cerrar = () => fondo.remove();
  UM.$('.x', fondo).onclick = cerrar;
  fondo.onclick = (e) => { if (e.target === fondo) cerrar(); };
  UM.api('um_pagos', { p_token: c.token, p_conjunto: x.id }).then((pg) => {
    UM.$('#mcPagos', fondo).innerHTML = pg.length ? `<b>Pagos</b>${UM.tabla([
      { l: 'Fecha', v: (p) => UM.fechaCorta(p.fecha) }, { l: 'Valor', v: (p) => UM.pesos(p.valor) },
      { l: 'Cubre', v: (p) => `${UM.fechaCorta(p.desde)} al ${UM.fechaCorta(p.hasta)}` }, { l: 'Medio', v: (p) => UM.esc(p.medio) },
      { l: '', cls: 'r', v: (p, i) => `<button class="btn chico claro" data-rec="${UM.esc(p.id)}">Recibo</button>` },
    ], pg, '')}` : 'Todavía no hay pagos registrados.';
    UM.$$('[data-rec]', fondo).forEach((b) => b.onclick = () => { const p = pg.find((y) => y.id === b.dataset.rec); umRecibo({ ...x, ...p }); });
  }).catch(() => { UM.$('#mcPagos', fondo).textContent = 'No se pudieron cargar los pagos.'; });
  UM.$$('[data-a]', fondo).forEach((b) => b.onclick = () => {
    const a = b.dataset.a; cerrar();
    if (a === 'editar') UM.form('Valor y vencimiento · ' + x.nombre, [
      { k: 'valor', l: 'Valor mensual pactado', tipo: 'number', v: x.valor || UM.precioSugerido(x.plan, x.unidades), media: 1, ayuda: `Sugerido: ${UM.pesos(UM.precioSugerido(x.plan, x.unidades))}` },
      { k: 'vence', l: 'Vence', tipo: 'date', v: x.vence || '', media: 1 },
    ], (d) => UM.api('um_ajustar_cliente', { p_token: c.token, p_conjunto: x.id, p: d }).then(() => { UM.toast('Datos actualizados'); listo(); }).catch((e) => UM.toast(e.message, 'error')));
    if (a === 'plan') UM.form('Cambiar plan · ' + x.nombre, [
      { k: 'plan', l: 'Plan', tipo: 'select', v: x.plan, op: UM.PLANES.map((p) => ({ v: p.id, l: p.nombre })) },
      { k: 'pago', l: 'Forma de pago', tipo: 'select', v: x.pago, op: [{ v: 'mensual', l: 'Mensual' }, { v: 'trimestral', l: 'Trimestral' }, { v: 'anual', l: 'Anual' }] },
    ], (d) => UM.api('um_actualizar_cliente', { p_token: c.token, p_conjunto: x.id, p: d }).then(() => { UM.toast('Plan actualizado. Revise el valor mensual.'); listo(); }).catch((e) => UM.toast(e.message, 'error')));
    if (a === 'clave') UM.confirmar('Se genera una clave nueva y el cliente deberá entrar otra vez con ella.', () =>
      UM.api('um_nueva_clave', { p_token: c.token, p_conjunto: x.id }).then((cr) => umCredenciales({ ...cr, nombre: x.nombre, celular: x.celular, plan: x.plan })).catch((e) => UM.toast(e.message, 'error')));
    if (a === 'activo') {
      const hacer = () => UM.api('um_actualizar_cliente', { p_token: c.token, p_conjunto: x.id, p: { activo: !x.activo } })
        .then(() => { UM.toast(x.activo ? 'Cliente suspendido' : 'Cliente activado'); listo(); }).catch((e) => UM.toast(e.message, 'error'));
      x.activo ? UM.confirmar('El cliente y sus vigilantes no podrán entrar hasta que lo active de nuevo. Sus datos se conservan.', hacer) : hacer();
    }
  });
}

function umAbrirDemo(planId) {
  UM.modo = 'demo'; UM.conjunto = UM.conjuntoDemo(planId);
  const v = new Date(); v.setDate(v.getDate() + 23);
  UM.suscripcion = { plan: planId, pago: 'mensual', inicio: UM.hoy(), vence: UM.local(v).slice(0, 10), valor: UM.precioSugerido(planId, 60), unidades: 60, demo: true };
  // Si cambian los datos de ejemplo, la demo se renueva sola
  if (localStorage.getItem('umbral_demo_version') !== UM.DEMO_VERSION) {
    Object.keys(localStorage).filter((k) => k.startsWith('umbral_demo_')).forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('umbral_demo_version', UM.DEMO_VERSION);
  }
  UM.DB.setConf('plan', planId);
  UM.DB.setConf('guia_ok', true); // en la demo la guía no se abre sola; está en el menú
  UM.semillaBase();
  UM.usuario = { rol: 'admin', nombre: (UM.cuenta() || {}).nombre || 'Administración', demo: true, planDemo: planId };
  sessionStorage.setItem('umbral_sesion', JSON.stringify(UM.usuario));
  location.hash = '#/tablero';
  umSistema();
}

function umAsignarPlan() {
  const c = UM.cuenta();
  UM.form('Asignar plan a un cliente', [
    { k: 'plan', l: '¿Qué plan vendiste?', tipo: 'select', op: UM.PLANES.map((p) => ({ v: p.id, l: `${p.nombre} · ${UM.PRECIOS[p.id]}` })), v: 'integral' },
    { k: 'nombre', l: 'Nombre del conjunto', req: 1, ph: 'Conjunto Residencial San Mateo' },
    { k: 'nit', l: 'NIT', media: 1 }, { k: 'unidades', l: 'Número de apartamentos', tipo: 'number', media: 1 },
    { k: 'direccion', l: 'Dirección', media: 1 }, { k: 'ciudad', l: 'Ciudad', media: 1, v: 'Bogotá' },
    { k: 'contacto', l: 'Administrador(a)', media: 1, req: 1 }, { k: 'celular', l: 'Celular del administrador', tipo: 'tel', media: 1 },
    { k: 'correo', l: 'Correo con el que va a entrar', tipo: 'email', req: 1, ayuda: 'Ese correo y la clave que se genera son el acceso del cliente.' },
    { k: 'pago', l: 'Forma de pago', tipo: 'select', media: 1, op: [{ v: 'mensual', l: 'Mensual' }, { v: 'trimestral', l: 'Trimestral (5 % de descuento)' }, { v: 'anual', l: 'Anual (paga 10, usa 12)' }] },
    { k: 'inicio', l: 'Inicio del contrato', tipo: 'date', media: 1, v: UM.hoy() },
    { k: 'valor', l: 'Valor mensual pactado', tipo: 'number', media: 1, ayuda: 'Si lo deja vacío se usa el precio de lista según plan y apartamentos' },
  ], (d) => {
    const valor = +d.valor || UM.precioSugerido(d.plan, d.unidades);
    d.notas = 'valor:' + valor + ' ' + (d.notas || ''); delete d.valor;
    UM.api('um_asignar_plan', { p_token: c.token, p: d })
      .then((cr) => { umCredenciales({ ...cr, nombre: d.nombre, celular: d.celular, plan: d.plan }); })
      .catch((e) => UM.toast(e.message, 'error'));
  }, { boton: 'Asignar plan y generar credenciales', ancho: 'ancha' });
}

function umCredenciales(cr) {
  const url = new URL('index.html', location.href).toString().replace(/index\.html$/, '');
  const plan = cr.plan ? (UM.PLANES.find((p) => p.id === cr.plan) || {}).nombre : '';
  const texto = `Bienvenidos a UMBRAL${plan ? ' (' + plan + ')' : ''}, ${cr.nombre}.\n\nEntren desde el celular o el computador de la administración:\n${url}\n\nCorreo: ${cr.correo}\nContraseña: ${cr.clave}\n\nClaves iniciales de los cargos (cámbienlas el primer día en la guía de inicio):\nPortería 1234 · Supervisor super2026 · Administración admin2026\n\nLa primera vez el sistema los guía paso a paso. Soporte: equipo UMBRAL.`;
  const cel = String(cr.celular || '').replace(/\D/g, '');
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal"><header><h3>Credenciales del cliente</h3></header>
    <div class="campos" style="display:block">
      <p class="nota" style="margin-bottom:12px">Entrégaselas al cliente. Por seguridad, <b>la contraseña solo se muestra esta vez</b>: si se pierde, genera una nueva desde Mis clientes.</p>
      <div class="cred"><span>Enlace</span><b>${UM.esc(url)}</b></div>
      <div class="cred"><span>Correo</span><b>${UM.esc(cr.correo)}</b></div>
      <div class="cred"><span>Contraseña</span><b class="clave">${UM.esc(cr.clave)}</b></div>
      <img class="cred-qr" src="${UM.qr ? UM.qr(url, 160) : ''}" alt="QR del enlace" width="140" height="140">
    </div>
    <footer><button class="btn claro" id="cCopiar">Copiar todo</button>
      <a class="btn verde" target="_blank" rel="noopener" href="https://wa.me/${cel.length === 10 ? '57' + cel : ''}?text=${encodeURIComponent(texto)}">WhatsApp</a>
      <button class="btn claro" id="cImp">Imprimir</button><button class="btn" id="cOk">Listo</button></footer></div>`;
  document.body.appendChild(fondo);
  UM.$('#cCopiar', fondo).onclick = async () => { try { await navigator.clipboard.writeText(texto); UM.toast('Credenciales copiadas'); } catch (e) { prompt('Copia las credenciales', texto); } };
  UM.$('#cImp', fondo).onclick = () => UM.imprimir('Credenciales UMBRAL', `<h1>UMBRAL · Credenciales de acceso</h1><p>${UM.esc(cr.nombre)}${plan ? ' · ' + UM.esc(plan) : ''}</p><hr><table>
    <tr><td>Enlace</td><td><b>${UM.esc(url)}</b></td></tr><tr><td>Correo</td><td><b>${UM.esc(cr.correo)}</b></td></tr><tr><td>Contraseña</td><td class="tot">${UM.esc(cr.clave)}</td></tr></table>
    <p style="margin-top:12px">La primera vez el sistema los guía paso a paso. Soporte: equipo UMBRAL.</p>`);
  UM.$('#cOk', fondo).onclick = () => { fondo.remove(); umPanelComercial('clientes'); };
}
