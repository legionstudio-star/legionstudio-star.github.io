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
  const r = UM.$('#raiz');
  r.className = 'pantalla-ingreso';
  const act = modo === 'activar';
  r.innerHTML = `<form class="ingreso" autocomplete="on">
    <div class="marca-h grande">${UM.SIMBOLO}<span>UMBRAL</span></div>
    <p class="conj">Software para conjuntos · por 9 ONCE + AMG</p>
    ${msj ? `<p class="aviso">${UM.esc(msj)}</p>` : ''}
    <label>Correo<input name="correo" type="email" required autocomplete="username" value="${UM.esc(localStorage.getItem('umbral_ultimo_correo') || '')}"></label>
    ${act ? `<label>Código de activación<input name="codigo" required autocomplete="one-time-code" style="text-transform:uppercase"></label>
      <label>Crea tu contraseña<input name="clave" type="password" required minlength="8" autocomplete="new-password"></label>
      <label>Repite la contraseña<input name="clave2" type="password" required minlength="8" autocomplete="new-password"></label>`
    : `<label>Contraseña<input name="clave" type="password" required autocomplete="current-password"></label>`}
    <button class="btn grande">${act ? 'Activar y entrar' : 'Entrar'}</button>
    <p class="demo"><a href="#" id="cambio">${act ? 'Ya tengo contraseña: entrar' : 'Primera vez: activar mi cuenta con el código'}</a></p>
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
UM.PRECIOS = {
  parqueadero: 'Desde $120.000 al mes', porteria: '$120.000 + $700 por apto (mín. $230.000)',
  administracion: '$120.000 + $1.500 por apto (mín. $380.000)', integral: '$120.000 + $2.500 por apto (mín. $600.000)',
};

function umPanelComercial(pest = 'demo') {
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
  <div id="pcCuerpo"></div>`;
  UM.$('#salirCuenta').onclick = umCerrarCuenta;
  UM.$('#asignar').onclick = umAsignarPlan;
  UM.pestanas(UM.$('#pc'), [{ id: 'demo', l: 'Demostración de planes' }, { id: 'clientes', l: 'Mis clientes' }], pest, (p) => umPanelComercial(p));
  const cu = UM.$('#pcCuerpo');
  if (pest === 'demo') {
    cu.innerHTML = `<div class="planes">${UM.PLANES.map((p, i) => {
      const propios = p.modulos.map((m) => UM.MOD[m]).filter((m) => m && m.id !== 'guia');
      return `<button class="plan ${i === 3 ? 'destacado' : ''}" data-p="${p.id}">
        <span class="nivel">Plan ${i + 1}</span>${i === 3 ? '<span class="cinta">Más completo</span>' : ''}
        <h2>${UM.esc(p.nombre)}</h2><p>${UM.esc(p.lema)}</p>
        <ul>${propios.map((m) => `<li>${UM.icono(m.icono)}${UM.esc(m.nombre)}</li>`).join('')}</ul>
        <p class="precio">${UM.esc(UM.PRECIOS[p.id])}</p>
        <span class="entrar">Abrir demostración</span></button>`;
    }).join('')}</div>
    <p class="nota" style="margin-top:16px">La demostración usa el Conjunto Mirador del Parque con datos de ejemplo, guardados solo en este equipo. Todo se puede crear, editar y borrar. <a href="#" id="reiniciar">Reiniciar los datos de la demostración</a></p>`;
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
    UM.api('um_clientes', { p_token: c.token }).then((lista) => {
      const nombre = (id) => (UM.PLANES.find((p) => p.id === id) || {}).nombre || id;
      cu.innerHTML = `<div class="panel">${UM.tabla([
        { l: 'Conjunto', v: (x) => `<b>${UM.esc(x.nombre)}</b><br><small class="nota">${UM.esc([x.ciudad, x.unidades ? x.unidades + ' unidades' : ''].filter(Boolean).join(' · '))}</small>` },
        { l: 'Plan', v: (x) => UM.etiqueta(nombre(x.plan), x.plan === 'integral' ? 'oro' : 'azul') },
        { l: 'Pago', v: (x) => UM.esc(x.pago) },
        { l: 'Acceso', v: (x) => UM.esc(x.correo || '-') },
        { l: 'Último ingreso', v: (x) => x.ultimo_ingreso ? UM.fechaHora(x.ultimo_ingreso) : '<span class="nota">Nunca</span>' },
        { l: 'Estado', v: (x) => x.activo ? UM.etiqueta('Activo', 'verde') : UM.etiqueta('Suspendido', 'rojo') },
        { l: '', cls: 'r', v: (x) => `<div class="acciones"><button class="btn chico claro" data-plan="${x.id}">Cambiar plan</button><button class="btn chico claro" data-clave="${x.id}">Nueva clave</button><button class="btn chico ${x.activo ? 'rojo' : 'verde'}" data-act="${x.id}" data-v="${x.activo ? 0 : 1}">${x.activo ? 'Suspender' : 'Activar'}</button></div>` },
      ], lista, 'Todavía no has asignado planes. Usa el botón "Asignar plan a un cliente".')}</div>`;
      UM.$$('[data-plan]', cu).forEach((b) => b.onclick = () => {
        const x = lista.find((y) => y.id === b.dataset.plan);
        UM.form('Cambiar plan de ' + x.nombre, [
          { k: 'plan', l: 'Plan', tipo: 'select', v: x.plan, op: UM.PLANES.map((p) => ({ v: p.id, l: p.nombre })) },
          { k: 'pago', l: 'Forma de pago', tipo: 'select', v: x.pago, op: [{ v: 'mensual', l: 'Mensual' }, { v: 'trimestral', l: 'Trimestral' }, { v: 'anual', l: 'Anual' }] },
        ], (d) => { UM.api('um_actualizar_cliente', { p_token: c.token, p_conjunto: x.id, p: d }).then(() => { UM.toast('Plan actualizado'); umPanelComercial('clientes'); }).catch((e) => UM.toast(e.message, 'error')); });
      });
      UM.$$('[data-clave]', cu).forEach((b) => b.onclick = () => UM.confirmar('Se genera una clave nueva y el cliente deberá entrar otra vez con ella.', () =>
        UM.api('um_nueva_clave', { p_token: c.token, p_conjunto: b.dataset.clave }).then((cr) => umCredenciales({ ...cr, nombre: lista.find((y) => y.id === b.dataset.clave).nombre, celular: lista.find((y) => y.id === b.dataset.clave).celular })).catch((e) => UM.toast(e.message, 'error'))));
      UM.$$('[data-act]', cu).forEach((b) => b.onclick = () => UM.api('um_actualizar_cliente', { p_token: c.token, p_conjunto: b.dataset.act, p: { activo: b.dataset.v === '1' } })
        .then(() => { UM.toast(b.dataset.v === '1' ? 'Cliente activado' : 'Cliente suspendido'); umPanelComercial('clientes'); }).catch((e) => UM.toast(e.message, 'error')));
    }).catch((e) => { if (/Sin permiso|Sesión/.test(e.message)) return umCerrarCuenta(); cu.innerHTML = `<div class="panel"><p class="aviso">${UM.esc(e.message)}</p></div>`; });
  }
}

function umAbrirDemo(planId) {
  UM.modo = 'demo'; UM.conjunto = { ...UM.DEMO };
  // Si cambian los datos de ejemplo, la demo se renueva sola
  if (localStorage.getItem('umbral_demo_version') !== UM.DEMO_VERSION) {
    Object.keys(localStorage).filter((k) => k.startsWith('umbral_demo_')).forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('umbral_demo_version', UM.DEMO_VERSION);
  }
  UM.DB.setConf('plan', planId);
  UM.DB.setConf('guia_ok', true); // en la demo la guía no se abre sola; está en el menú
  UM.semillaBase();
  UM.usuario = { rol: 'admin', nombre: (UM.cuenta() || {}).nombre || 'Administración', demo: true };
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
  ], (d) => {
    UM.api('um_asignar_plan', { p_token: c.token, p: d })
      .then((cr) => { umCredenciales({ ...cr, nombre: d.nombre, celular: d.celular, plan: d.plan }); })
      .catch((e) => UM.toast(e.message, 'error'));
  }, { boton: 'Asignar plan y generar credenciales', ancho: 'ancha' });
}

function umCredenciales(cr) {
  const url = new URL('index.html', location.href).toString().replace(/index\.html$/, '');
  const plan = cr.plan ? (UM.PLANES.find((p) => p.id === cr.plan) || {}).nombre : '';
  const texto = `Bienvenidos a UMBRAL${plan ? ' (' + plan + ')' : ''}, ${cr.nombre}.\n\nEntren desde el celular o el computador de la administración:\n${url}\n\nCorreo: ${cr.correo}\nContraseña: ${cr.clave}\n\nLa primera vez el sistema los guía paso a paso. Soporte: 9 ONCE + AMG.`;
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
    <p style="margin-top:12px">La primera vez el sistema los guía paso a paso. Soporte: 9 ONCE + AMG.</p>`);
  UM.$('#cOk', fondo).onclick = () => { fondo.remove(); umPanelComercial('clientes'); };
}
