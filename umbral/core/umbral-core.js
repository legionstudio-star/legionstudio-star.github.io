// ===== UMBRAL · núcleo del sistema (planes, datos, módulos e interfaz) =====
// Datos: localStorage por conjunto (demo y modo sin internet). La capa DB es la única
// que habría que cambiar para pasar a Supabase.

const UM = {};
window.UM = UM; // visible para la citofonía embebida (misma página)

UM.SIMBOLO = '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="s-marco" d="M12 83V23L28 8H85V22H34L27 29V78Z"/><path class="s-hoja" d="M44 42L85 28V78L44 94Z"/></svg>';

// ---------- Planes (acumulativos) ----------
UM.PLANES = [
  { id: 'bici', nombre: 'UMBRAL Bici', corto: 'Bici',
    lema: 'Inscripción, credenciales y control de entrada y salida de bicicletas.',
    modulos: ['tablero', 'guia', 'miplan', 'tutoriales', 'bicicletas', 'reportes', 'ajustes'] },
  { id: 'parqueadero', nombre: 'UMBRAL Parqueadero', corto: 'Parqueadero',
    lema: 'Tarificación de parqueadero de visitantes, caja y cierres de turno.',
    modulos: ['tablero', 'guia', 'miplan', 'tutoriales', 'parqueadero', 'caja', 'reportes', 'ajustes'] },
  { id: 'porteria', nombre: 'UMBRAL Portería', corto: 'Portería',
    lema: 'Todo lo de Parqueadero, más minuta de visitantes, correspondencia y novedades.',
    modulos: ['bicicletas', 'visitantes', 'correspondencia', 'minuta'] },
  { id: 'administracion', nombre: 'UMBRAL Administración', corto: 'Administración',
    lema: 'Todo lo de Portería, más residentes, cartera, reservas, PQRS, comunicados y proveedores.',
    modulos: ['unidades', 'cartera', 'reservas', 'pqrs', 'comunicados', 'proveedores'] },
  { id: 'integral', nombre: 'UMBRAL Integral', corto: 'Integral',
    lema: 'El sistema completo: citofonía digital, asambleas, mantenimiento e informe al consejo.',
    modulos: ['citofonia', 'asambleas', 'mantenimiento', 'informe'] },
];
UM.modulosDelPlan = (planId) => {
  const plan = UM.PLANES.find(p => p.id === planId);
  if (!plan) return [];
  if (planId === 'bici') return [...plan.modulos];
  return UM.PLANES.slice(1, UM.PLANES.indexOf(plan) + 1).flatMap(p => p.modulos);
};

// ---------- Registro de módulos ----------
// UM.modulo({ id, nombre, grupo, icono (path SVG 24x24), render(el, ctx) })
// Modo claro / oscuro (se guarda en el equipo; por defecto sigue al celular o computador)
UM.tema = () => localStorage.getItem('umbral_tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
UM.aplicarTema = () => { document.documentElement.dataset.tema = UM.tema(); UM.$$ && UM.$$('.tema-btn').forEach((b) => b.innerHTML = UM.textoTema()); };
UM.textoTema = () => UM.tema() === 'oscuro'
  ? '<svg viewBox="0 0 24 24"><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>Modo claro'
  : '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>Modo oscuro';
UM.botonTema = () => `<button type="button" class="tema-btn">${UM.textoTema()}</button>`;
document.addEventListener('click', (e) => { if (e.target.closest('.tema-btn')) { e.preventDefault(); localStorage.setItem('umbral_tema', UM.tema() === 'oscuro' ? 'claro' : 'oscuro'); UM.aplicarTema(); } });
UM.aplicarTema();
UM.MOD = {};
// Soporte (por ahora el de Mario). Se puede cambiar en Ajustes con la clave 'soporte_whatsapp'.
UM.SOPORTE = { whatsapp: '573234953988', nombre: 'Soporte UMBRAL' };
UM.soporteWa = (texto) => `https://wa.me/${(UM.DB && UM.DB.conf && UM.DB.conf('soporte_whatsapp')) || UM.SOPORTE.whatsapp}?text=${encodeURIComponent(texto)}`;
UM.GRUPOS = ['Inicio', 'Portería', 'Administración', 'Comunidad', 'Sistema'];
UM.modulo = (def) => { UM.MOD[def.id] = def; };

// ---------- Datos ----------
UM.DB = {
  pref: () => 'umbral_' + (UM.conjunto ? UM.conjunto.id : 'x') + '_',
  _l(col) { try { return JSON.parse(localStorage.getItem(this.pref() + col) || '[]'); } catch (e) { return []; } },
  _g(col, arr) { localStorage.setItem(this.pref() + col, JSON.stringify(arr)); },
  list(col) { return this._l(col); },
  get(col, id) { return this._l(col).find((x) => x.id === id) || null; },
  add(col, obj) { const a = this._l(col); const o = { id: UM.uid(), creado: Date.now(), ...obj }; a.unshift(o); this._g(col, a); return o; },
  update(col, id, patch) { const a = this._l(col); const i = a.findIndex((x) => x.id === id); if (i >= 0) { a[i] = { ...a[i], ...patch }; this._g(col, a); return a[i]; } return null; },
  remove(col, id) { this._g(col, this._l(col).filter((x) => x.id !== id)); },
  set(col, arr) { this._g(col, arr); },
  conf(clave, def) { try { const v = JSON.parse(localStorage.getItem(this.pref() + 'conf_' + clave)); return v == null ? def : v; } catch (e) { return def; } },
  setConf(clave, v) { localStorage.setItem(this.pref() + 'conf_' + clave, JSON.stringify(v)); },
};

// ---------- Utilidades ----------
UM.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
UM.$ = (sel, el = document) => el.querySelector(sel);
UM.$$ = (sel, el = document) => [...el.querySelectorAll(sel)];
UM.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
UM.pesos = (n) => '$' + Math.round(n || 0).toLocaleString('es-CO');
UM.fecha = (t) => new Date(t).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
UM.hora = (t) => new Date(t).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
UM.fechaHora = (t) => UM.fecha(t) + ' ' + UM.hora(t);
// Fecha local (Colombia), no la de Londres: a las 7 p. m. toISOString ya marca el día siguiente
UM.local = (t = Date.now()) => { const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString(); };
UM.hoy = () => UM.local().slice(0, 10);
UM.mismoDia = (t, d = new Date()) => { const a = new Date(t); return a.toDateString() === d.toDateString(); };
UM.mes = (t = Date.now()) => UM.local(t).slice(0, 7);
UM.nombreMes = (ym) => { const [y, m] = ym.split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }); };
UM.icono = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
UM.unidades = () => UM.DB.list('unidades');
UM.nombreUnidad = (id) => { const u = UM.DB.get('unidades', id); return u ? `T${u.torre}-${u.apto}` : (id || '-'); };

UM.toast = (txt, tipo = 'ok') => {
  const t = document.createElement('div');
  t.className = 'toast ' + tipo; t.textContent = txt;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('ver'), 10);
  setTimeout(() => { t.classList.remove('ver'); setTimeout(() => t.remove(), 300); }, 2600);
};

// Formulario en ventana. campos: [{ k, l, tipo:'text|number|select|textarea|date|time|datetime-local', op:[...], req, v, ayuda }]
UM.form = (titulo, campos, onGuardar, { boton = 'Guardar', ancho = '' } = {}) => {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  const campo = (c) => {
    const v = c.v == null ? '' : c.v;
    const req = c.req ? 'required' : '';
    let input;
    if (c.tipo === 'select') input = `<select name="${c.k}" ${req}>${(c.op || []).map((o) => { const val = typeof o === 'object' ? o.v : o; const lab = typeof o === 'object' ? o.l : o; return `<option value="${UM.esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${UM.esc(lab)}</option>`; }).join('')}</select>`;
    else if (c.tipo === 'textarea') input = `<textarea name="${c.k}" rows="3" ${req}>${UM.esc(v)}</textarea>`;
    else input = `<input name="${c.k}" type="${c.tipo || 'text'}" value="${UM.esc(v)}" ${req} ${c.tipo === 'number' ? 'step="any"' : ''} ${c.ph ? `placeholder="${UM.esc(c.ph)}"` : ''}>`;
    return `<label class="${c.media ? 'media' : ''}">${UM.esc(c.l)}${input}${c.ayuda ? `<small>${UM.esc(c.ayuda)}</small>` : ''}</label>`;
  };
  fondo.innerHTML = `<form class="modal ${ancho}"><header><h3>${UM.esc(titulo)}</h3><button type="button" class="x" aria-label="Cerrar">${UM.icono('M18 6 6 18M6 6l12 12')}</button></header>
    <div class="campos">${campos.map(campo).join('')}</div>
    <footer><button type="button" class="btn claro cancelar">Cancelar</button><button class="btn">${UM.esc(boton)}</button></footer></form>`;
  document.body.appendChild(fondo);
  const cerrar = () => fondo.remove();
  fondo.querySelector('.x').onclick = cerrar;
  fondo.querySelector('.cancelar').onclick = cerrar;
  fondo.addEventListener('mousedown', (e) => { if (e.target === fondo) cerrar(); });
  const f = fondo.querySelector('form');
  setTimeout(() => { const p = f.querySelector('input,select,textarea'); p && p.focus(); }, 30);
  f.onsubmit = (e) => {
    e.preventDefault();
    const d = {};
    campos.forEach((c) => { let v = f.elements[c.k].value; if (c.tipo === 'number') v = v === '' ? 0 : +v; d[c.k] = typeof v === 'string' ? v.trim() : v; });
    if (onGuardar(d) !== false) cerrar();
  };
  return fondo;
};

UM.confirmar = (txt, si) => {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal chico"><p>${UM.esc(txt)}</p><footer><button class="btn claro no">Cancelar</button><button class="btn rojo si">Confirmar</button></footer></div>`;
  document.body.appendChild(fondo);
  fondo.querySelector('.no').onclick = () => fondo.remove();
  fondo.querySelector('.si').onclick = () => { fondo.remove(); si(); };
};

// Tabla: cols [{ l, v: (fila)=>html, cls }], filas, vacio
UM.tabla = (cols, filas, vacio = 'Sin registros') =>
  `<div class="tabla-env"><table class="tabla"><thead><tr>${cols.map((c) => `<th class="${c.cls || ''}">${UM.esc(c.l)}</th>`).join('')}</tr></thead><tbody>${
    filas.length ? filas.map((f) => `<tr>${cols.map((c) => `<td class="${c.cls || ''}">${c.v(f)}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${cols.length}" class="vacio">${UM.esc(vacio)}</td></tr>`}</tbody></table></div>`;

UM.cifras = (items) => `<div class="cifras">${items.map((i) => `<div class="cifra ${i.cls || ''}"><span>${UM.esc(i.l)}</span><b>${i.v}</b>${i.s ? `<small>${UM.esc(i.s)}</small>` : ''}</div>`).join('')}</div>`;
UM.etiqueta = (txt, cls = '') => `<span class="tag ${cls}">${UM.esc(txt)}</span>`;
UM.pestanas = (el, lista, activa, onCambio) => {
  el.innerHTML = lista.map((p) => `<button class="pest ${p.id === activa ? 'act' : ''}" data-p="${p.id}">${UM.esc(p.l)}</button>`).join('');
  UM.$$('.pest', el).forEach((b) => b.onclick = () => onCambio(b.dataset.p));
};
UM.buscar = (lista, q, campos) => {
  q = (q || '').toLowerCase().trim();
  if (!q) return lista;
  return lista.filter((x) => campos.some((c) => String(typeof c === 'function' ? c(x) : x[c] || '').toLowerCase().includes(q)));
};

// Impresión en ventana aparte (recibos, informes)
UM.imprimir = (titulo, cuerpo) => {
  const w = window.open('', '_blank', 'width=420,height=640');
  if (!w) { UM.toast('Permite las ventanas emergentes para imprimir', 'error'); return; }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${UM.esc(titulo)}</title>
  <style>body{font-family:Arial,sans-serif;font-size:13px;margin:16px;color:#111}h1{font-size:16px;margin:0 0 4px}h2{font-size:14px;margin:14px 0 6px}
  table{width:100%;border-collapse:collapse}td,th{padding:4px 2px;border-bottom:1px solid #ddd;text-align:left}.c{text-align:center}.r{text-align:right}.tot{font-size:16px;font-weight:bold}</style></head>
  <body>${cuerpo}</body></html>`);
  w.document.close();
  let hecho = false;
  const ir = () => { if (hecho || w.closed) return; hecho = true; w.focus(); w.print(); };
  if (w.document.readyState === 'complete') setTimeout(ir, 200); else w.onload = ir;
  setTimeout(ir, 1500);
  return w;
};
UM.encabezadoImpresion = () => {
  const c = UM.conjunto;
  return `<div class="c"><h1>${UM.esc(c.nombre)}</h1>${c.nit ? `<div>NIT ${UM.esc(c.nit)}</div>` : ''}<div>${UM.esc(c.direccion || '')}</div><div style="font-size:11px;margin-top:4px">Generado con UMBRAL</div></div><hr>`;
};

// Bitácora de auditoría: quién hizo qué
UM.log = (accion, detalle = '') => UM.DB.add('bitacora', { usuario: UM.usuario ? UM.usuario.nombre : '-', rol: UM.usuario ? UM.usuario.rol : '-', accion, detalle });
