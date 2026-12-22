// ===== UMBRAL · arranque: plan, ingreso, menú y navegación =====

UM.conjunto = { id: 'mirador', nombre: 'Conjunto Mirador del Parque', nit: '900.000.000-0', direccion: 'Cra. 50 # 120-40, Bogotá', torres: 3, pisos: 5, aptosPiso: 4 };

UM.ROLES = {
  porteria: { nombre: 'Portería', clave: '1234', grupos: ['Inicio', 'Portería'] },
  supervisor: { nombre: 'Supervisor', clave: 'super2026', grupos: ['Inicio', 'Portería', 'Sistema'] },
  admin: { nombre: 'Administración', clave: 'admin2026', grupos: null }, // null = todo
};

// ---------- Datos de ejemplo (una sola vez por conjunto) ----------
UM.semillaBase = () => {
  if (UM.DB.conf('semilla_base')) return;
  const nombres = ['Andrea Gómez', 'Carlos Rodríguez', 'Diana Martínez', 'Felipe Herrera', 'Juliana Rojas', 'Mauricio Castro', 'Paola Jiménez', 'Ricardo Vargas', 'Sandra Moreno', 'Tomás Ortiz', 'Valentina Ruiz', 'Wilson Peña', 'Laura Cárdenas', 'Óscar Medina', 'Natalia Suárez'];
  const u = [];
  let n = 0;
  const c = UM.conjunto;
  const total = c.torres * c.pisos * c.aptosPiso;
  for (let t = 1; t <= c.torres; t++) for (let p = 1; p <= c.pisos; p++) for (let a = 1; a <= c.aptosPiso; a++) {
    const area = a === 1 || a === 4 ? 72 : 58;
    const real = UM.modo === 'nube';
    const prop = real ? '' : nombres[n % nombres.length];
    u.push({ id: `T${t}-${p}0${a}`, torre: t, apto: `${p}0${a}`, area, coef: 0, propietario: prop,
      residente: real ? '' : (n % 5 === 0 ? 'Arrendatario ' + (n + 1) : prop), tipo: n % 5 === 0 && !real ? 'Arrendatario' : 'Propietario',
      celular: real ? '' : '3' + String(100000000 + n * 7919).slice(0, 9), correo: '', placa: !real && n % 3 === 0 ? `${'ABCDEFGHJK'[n % 10]}${'LMNPRS'[n % 6]}${'TVWXYZ'[n % 6]}${String(100 + n).slice(-3)}` : '',
      mascotas: !real && n % 4 === 0 ? 'Perro' : '', creado: Date.now() });
    n++;
  }
  const areaTotal = u.reduce((s, x) => s + x.area, 0);
  u.forEach((x) => x.coef = +(x.area / areaTotal * 100).toFixed(4));
  // Ajuste de redondeo para que la suma dé exactamente 100 %
  const suma = u.reduce((s2, x) => s2 + x.coef, 0);
  if (u.length) u[u.length - 1].coef = +(u[u.length - 1].coef + 100 - suma).toFixed(4);
  UM.DB.set('unidades', u);
  UM.DB.setConf('semilla_base', true);
};

// ---------- Plan ----------
UM.planActual = () => UM.PLANES.find((p) => p.id === UM.DB.conf('plan', null)) || null;

function umPantallaPlanes() {
  const r = UM.$('#raiz');
  r.className = 'pantalla-planes';
  r.innerHTML = `
  <header class="planes-top"><div class="marca-h">${UM.SIMBOLO}<span>UMBRAL</span></div><small>Software para conjuntos</small></header>
  <div class="planes-intro"><h1>Escoge el plan del conjunto</h1><p>${UM.esc(UM.conjunto.nombre)} · Elija los servicios que necesita.</p></div>
  <div class="planes">${UM.PLANES.map((p, i) => {
    const propios = p.modulos.map((m) => UM.MOD[m]).filter(Boolean);
    return `<button class="plan ${p.id === 'integral' ? 'destacado' : ''}" data-p="${p.id}">
      <span class="nivel">${p.id === 'bici' ? 'Especializado' : 'Plan ' + i}</span>${p.id === 'integral' ? '<span class="cinta">Más completo</span>' : ''}
      <h2>${UM.esc(p.nombre)}</h2><p>${UM.esc(p.lema)}</p>
      <ul>${propios.map((m) => `<li>${UM.icono(m.icono)}${UM.esc(m.nombre)}</li>`).join('')}</ul>
      <span class="entrar">Abrir este plan</span></button>`;
  }).join('')}</div>`;
  UM.$$('.plan', r).forEach((b) => b.onclick = () => { UM.DB.setConf('plan', b.dataset.p); umPantallaIngreso(); });
}

function umPantallaIngreso() {
  if (UM.quitarAyuda) UM.quitarAyuda();
  const plan = UM.planActual();
  const r = UM.$('#raiz');
  r.className = 'pantalla-ingreso';
  r.innerHTML = `<form class="ingreso">
    <div class="marca-h grande">${UM.SIMBOLO}<span>UMBRAL</span></div>
    <p class="plan-elegido">${UM.esc(plan.nombre)}${UM.modo === 'nube' ? '' : ' · <a href="#" id="otroPlan">cambiar plan</a>'}</p>
    <p class="conj">${UM.esc(UM.conjunto.nombre)}</p>
    <label>Cargo<select name="rol">${Object.entries(UM.ROLES).map(([k, v]) => `<option value="${k}">${v.nombre}</option>`).join('')}</select></label>
    <label>Nombre de quien ingresa<input name="nombre" required placeholder="Ej. Jorge Ramírez" autocomplete="off"></label>
    <label>Clave<input name="clave" type="password" required inputmode="numeric"></label>
    <button class="btn grande">Ingresar</button>
    <p class="demo">${UM.modo !== 'nube' ? 'Claves iniciales: Portería 1234 · Supervisor super2026 · Administración admin2026. Cámbialas en la guía de inicio.'
      : UM.DB.conf('claves', null) ? 'Cada cargo usa la clave que definió la administración.' : 'Las claves iniciales llegaron con el acceso del conjunto. La administración debe cambiarlas en la guía de inicio.'}</p>
    ${UM.modo === 'nube' ? '<p class="demo"><a href="#" id="cerrarCuenta">Cerrar la sesión de este equipo</a></p>' : ''}
    ${UM.FIRMA || ''}
  </form>`;
  const op = UM.$('#otroPlan'); if (op) op.onclick = (e) => { e.preventDefault(); umPanelComercial(); };
  const cc = UM.$('#cerrarCuenta'); if (cc) cc.onclick = (e) => { e.preventDefault(); umCerrarCuenta(); };
  const f = UM.$('form', r);
  f.onsubmit = (e) => {
    e.preventDefault();
    const rol = f.rol.value;
    const claves = UM.DB.conf('claves', {});
    if (f.clave.value !== (claves[rol] || UM.ROLES[rol].clave)) { UM.toast('Clave incorrecta', 'error'); f.clave.select(); return; }
    UM.usuario = { rol, nombre: f.nombre.value.trim(), desde: Date.now() };
    sessionStorage.setItem('umbral_sesion', JSON.stringify(UM.usuario));
    UM.log('Ingreso al sistema', UM.ROLES[rol].nombre);
    umSistema();
  };
}

// ---------- Sistema ----------
UM.modulosVisibles = () => {
  const plan = UM.planActual();
  const grupos = UM.ROLES[UM.usuario.rol].grupos;
  return UM.modulosDelPlan(plan.id).map((id) => UM.MOD[id])
    .filter((m) => m && (!grupos || grupos.includes(m.grupo)) && (!m.soloAdmin || UM.usuario.rol === 'admin') && (!m.roles || m.roles.includes(UM.usuario.rol)));
};

function umSistema() {
  const plan = UM.planActual();
  // Semillas de cada módulo del plan (una sola vez)
  UM.modulosDelPlan(plan.id).forEach((id) => {
    const m = UM.MOD[id];
    if (UM.modo === 'demo' && m && m.semilla && !UM.DB.conf('semilla_' + id)) { try { m.semilla(); } catch (e) { console.error(e); } UM.DB.setConf('semilla_' + id, true); }
  });
  const r = UM.$('#raiz');
  r.className = 'pantalla-sistema';
  const mods = UM.modulosVisibles();
  r.innerHTML = `
  <aside class="lateral" id="lateral">
    <div class="marca-h">${UM.SIMBOLO}<span>UMBRAL</span></div>
    <div class="plan-chip">${UM.esc(plan.nombre)}</div>
    <nav>${UM.GRUPOS.map((g) => {
      const del = mods.filter((m) => m.grupo === g);
      return del.length ? `<p class="grupo">${g}</p>${del.map((m) => `<a href="#/${m.id}" data-m="${m.id}">${UM.icono(m.icono)}<span>${UM.esc(m.nombre)}</span></a>`).join('')}` : '';
    }).join('')}</nav>
    <div class="pie-lat">
      <p><b>${UM.esc(UM.usuario.nombre)}</b><br>${UM.ROLES[UM.usuario.rol].nombre}</p>
      ${UM.modo === 'demo' ? `<label class="ver-como">Ver como<select id="verComo">${Object.entries(UM.ROLES).map(([k, v]) => `<option value="${k}" ${k === UM.usuario.rol ? 'selected' : ''}>${v.nombre}</option>`).join('')}</select></label>
      <button class="btn claro" id="btnPlan">Volver al panel comercial</button>`
      : `<span class="nube" id="nubeEstado">Guardado en la nube</span>
      <button class="btn claro" id="btnSalir">Cerrar turno</button>`}
      ${UM.FIRMA || ''}
    </div>
  </aside>
  <div class="cuerpo">
    <header class="top"><button class="menu-movil" id="btnMenu" aria-label="Menú">${UM.icono('M4 6h16M4 12h16M4 18h16')}</button>
      <div><h1 id="titulo"></h1><p class="conj">${UM.esc(UM.conjunto.nombre)}</p></div>
      <div class="reloj" id="reloj"></div></header>
    <main id="vista"></main>
  </div>
  <div class="velo" id="velo"></div>`;
  const bs = UM.$('#btnSalir');
  if (bs) bs.onclick = () => { UM.log('Salida del sistema'); sessionStorage.removeItem('umbral_sesion'); UM.usuario = null; location.hash = ''; umPantallaIngreso(); };
  const bp = UM.$('#btnPlan');
  if (bp) bp.onclick = () => { sessionStorage.removeItem('umbral_sesion'); UM.usuario = null; location.hash = ''; umPanelComercial(); };
  const vc = UM.$('#verComo');
  if (vc) vc.onchange = () => { UM.usuario.rol = vc.value; sessionStorage.setItem('umbral_sesion', JSON.stringify(UM.usuario)); location.hash = '#/tablero'; umSistema(); };
  UM.Nube.pintar(UM.Nube.estado);
  const lat = UM.$('#lateral'), velo = UM.$('#velo');
  UM.$('#btnMenu').onclick = () => { lat.classList.add('abierto'); velo.classList.add('ver'); };
  velo.onclick = () => { lat.classList.remove('abierto'); velo.classList.remove('ver'); };
  const tic = () => { const e = UM.$('#reloj'); if (e) e.textContent = new Date().toLocaleString('es-CO', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  tic(); clearInterval(UM._reloj); UM._reloj = setInterval(tic, 30000);
  window.onhashchange = umNavegar;
  if (UM.montarExtras) UM.montarExtras(); // chat de ayuda y aviso de vencimiento (modulos/ayuda.js)
  // Primera vez de la administración: abre la guía de inicio
  if (UM.usuario.rol === 'admin' && !UM.DB.conf('guia_ok') && UM.MOD.guia) { if (location.hash === '#/guia') umNavegar(); else location.hash = '#/guia'; }
  else umNavegar();
}

function umNavegar() {
  if (!UM.usuario || !UM.$('#vista')) return;
  const mods = UM.modulosVisibles();
  const id = location.hash.replace('#/', '');
  const m = mods.find((x) => x.id === id) || mods[0];
  UM.$$('#lateral nav a').forEach((a) => a.classList.toggle('act', a.dataset.m === m.id));
  UM.$('#titulo').textContent = m.nombre;
  UM.$('#lateral').classList.remove('abierto'); UM.$('#velo').classList.remove('ver');
  clearInterval(UM._timerVista);
  const v = UM.$('#vista');
  v.innerHTML = '';
  v.className = 'vista-' + m.id;
  try { m.render(v); } catch (e) { console.error(e); v.innerHTML = `<div class="panel"><p>Error al abrir el módulo: ${UM.esc(e.message)}</p></div>`; }
}
UM.refrescar = () => umNavegar();

// ---------- Inicio ----------
window.addEventListener('DOMContentLoaded', async () => {
  let c = UM.cuenta();
  if (!c) return umPantallaCuenta();
  try { c = { ...c, ...(await UM.api('um_yo', { p_token: c.token })) }; UM.guardarCuenta(c); }
  catch (e) { if (/Sesión vencida/.test(e.message)) { UM.guardarCuenta(null); return umPantallaCuenta('entrar', 'Tu sesión venció. Vuelve a entrar.'); } }
  if (c.rol === 'vendedor') {
    // Si estaba en una demostración, vuelve a ella
    const s = sessionStorage.getItem('umbral_sesion');
    if (s) { UM.modo = 'demo'; UM.usuario = JSON.parse(s); UM.conjunto = UM.conjuntoDemo(UM.usuario.planDemo); if (UM.planActual()) return umSistema(); }
    return umPanelComercial();
  }
  umEntrarCuenta(c);
});
