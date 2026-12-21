// HÁKU · Gerencia: inventario completo, platos y márgenes, proveedores, compras y gastos.
// Usa las utilidades de la página (pin, rpc, $, $$, esc, peso, millones, toast, legion, w, icono).
Object.assign(ICON, {
  lupa: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  carrito: 'M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6.2M9 20h.01M17 20h.01',
  lista: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  deshacer: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  editar: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  conteo: 'M5 4h14v16H5zM9 8h6M9 12h6M9 16h3',
  camion: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01',
  whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8.4 19zM9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z',
  basura: 'M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'
});

let INV = null, invErr = '', invTab = 'insumos', invCat = 'todos', invBuscar = '', invSoloBajos = false;
const CATS = { cocina: 'Cocina', bar: 'Bar', cabanas: 'Cabañas', aseo: 'Aseo', tienda: 'Tienda', mantenimiento: 'Mantenimiento' };
const UNIDADES = ['und', 'kg', 'l', 'botella', 'bolsa', 'paquete', 'rollo', 'manojo', 'caja'];
const CAT_GASTO = ['Insumos', 'Servicios públicos', 'Arriendo', 'Mantenimiento', 'Lavandería', 'Publicidad', 'Transporte', 'Impuestos', 'Bancos', 'Otros'];
const TIPOS = { compra: 'COMPRA', uso: 'USO', venta: 'VENTA', merma: 'MERMA', conteo: 'CONTEO', devolucion: 'DEVOLUCIÓN' };

const num = n => Number(n) || 0;
function cant(n, u) {
  n = num(n);
  if (u === 'kg' && Math.abs(n) < 1 && n !== 0) return Math.round(n * 1000) + ' g';
  if (u === 'l' && Math.abs(n) < 1 && n !== 0) return Math.round(n * 1000) + ' ml';
  return n.toLocaleString('es-CO', { maximumFractionDigits: 2 }) + ' ' + u;
}
const bajo = i => num(i.cantidad) <= num(i.minimo);
function dias(i) { const d = num(i.uso_7d) / 7; if (d <= 0) return null; return Math.floor(num(i.cantidad) / d); }
function sugerido(i) { const m = num(i.minimo); let q = Math.max(m * 2 - num(i.cantidad), m); if (['kg', 'l'].includes(i.unidad)) return Math.ceil(q * 2) / 2; return Math.ceil(q); }
const margen = r => r.precio ? Math.round((r.precio - r.costo) / r.precio * 100) : 0;
const foodCost = r => r.precio ? Math.round(r.costo / r.precio * 100) : 0;
const alcanza = r => r.ingredientes.length ? Math.floor(Math.min(...r.ingredientes.map(g => num(g.hay) / num(g.cantidad)))) : null;
const telWa = t => { t = String(t || '').replace(/[^0-9]/g, ''); if (!t) return ''; return t.length === 10 ? '57' + t : t; };

async function cargarInv() {
  try { INV = await rpc('inventario', { p_pin: pin }); invErr = ''; }
  catch (e) { invErr = /function|does not exist|schema cache|Could not find/i.test(e.message) ? 'El módulo de inventario se está activando en el servidor.' : e.message; }
  pintarInv(); if (typeof pintar === 'function' && G) pintarResumenInv();
}

// ---------------------------------------------------------------- tarjetas del resumen (reemplaza la de stock viejo y las finanzas estimadas)
function pintarResumenInv() {
  if (!INV) return;
  const b = INV.insumos.filter(bajo).sort((a, c) => num(a.cantidad) / Math.max(num(a.minimo), .001) - num(c.cantidad) / Math.max(num(c.minimo), .001));
  $('#nInv').textContent = b.length ? b.length + ' por reponer' : 'todo en orden'; $('#nInv').style.color = b.length ? '#ffb3a5' : '';
  $('#inv').innerHTML = (b.length ? b.slice(0, 6) : INV.insumos.slice().sort((a, c) => num(a.cantidad) / Math.max(num(a.minimo), .001) - num(c.cantidad) / Math.max(num(c.minimo), .001)).slice(0, 6)).map(i => {
    const pct = Math.min(100, num(i.cantidad) / Math.max(num(i.minimo) * 2, .001) * 100);
    return `<div class="iv ${bajo(i) ? 'bajo' : ''}"><div><b>${esc(i.nombre)}</b><br><small>${cant(i.cantidad, i.unidad)} · mínimo ${cant(i.minimo, i.unidad)}</small></div><button data-imov="compra" data-iid="${i.id}">Compré</button><div class="bar"><i style="width:${pct}%"></i></div></div>`;
  }).join('') + `<a class="ver-inv" href="#inventario">Ver inventario completo</a>`;
  const r = INV.resumen, util = r.ingresos_mes - r.cmv_mes - r.gastos_operativos_mes;
  $('#fin').innerHTML = `<div><span>Ingresos del mes</span><b>${millones(r.ingresos_mes)}</b></div><div><span>Costo de lo vendido</span><b>${millones(r.cmv_mes)}</b></div><div><span>Gastos del mes</span><b>${millones(r.gastos_operativos_mes)}</b></div><div class="u"><span>Utilidad</span><b>${millones(util)}</b></div>`;
  const fh = $('#ventas .c:nth-child(2) h3 em'); if (fh) fh.textContent = 'Real del mes';
  $('#gastos').innerHTML = INV.gastos.slice(0, 6).map(g => `<div class="it"><span class="tag">${esc(g.categoria.slice(0, 4).toUpperCase())}</span><span>${esc(g.concepto)}<small>${g.fecha.slice(8, 10)}/${g.fecha.slice(5, 7)}${g.proveedor ? ' · ' + esc(g.proveedor) : ''}</small></span><span>${peso(g.monto)}</span></div>`).join('') || '<small style="color:#8c7d6e">Sin gastos este mes.</small>';
}

// ---------------------------------------------------------------- módulo completo
function pintarInv() {
  if (!$('#invVista')) return;
  if (!INV) { $('#invVista').innerHTML = `<p class="inv-vacio">${esc(invErr || 'Cargando inventario…')}</p>`; return; }
  const r = INV.resumen, mb = r.ingresos_mes ? Math.round((r.ingresos_mes - r.cmv_mes) / r.ingresos_mes * 100) : null;
  $('#invKpis').innerHTML = [
    ['Valor en bodega', millones(r.valor), INV.insumos.length + ' insumos'],
    ['Por reponer', r.por_reponer, r.agotados ? r.agotados + ' agotados' : 'ninguno agotado', r.por_reponer ? 'mal' : ''],
    ['Compras del mes', millones(r.compras_mes), 'registradas como gasto'],
    ['Mermas del mes', millones(r.mermas_mes), 'producto perdido', r.mermas_mes ? 'mal' : ''],
    ['Costo de lo vendido', millones(r.cmv_mes), 'según las recetas'],
    ['Margen bruto', mb === null ? '—' : mb + ' %', 'ventas menos insumos']
  ].map(k => `<div class="ik ${k[3] || ''}"><span>${k[0]}</span><b>${esc(k[1])}</b><small>${esc(k[2])}</small></div>`).join('');
  $$('#invTabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.itab === invTab)));
  const v = $('#invVista');
  if (invTab === 'insumos') v.innerHTML = vistaInsumos();
  else if (invTab === 'movimientos') v.innerHTML = vistaMovs();
  else if (invTab === 'platos') v.innerHTML = vistaPlatos();
  else if (invTab === 'consumo') v.innerHTML = vistaConsumo();
  else if (invTab === 'proveedores') v.innerHTML = vistaProveedores();
  else v.innerHTML = vistaGastos();
}

function vistaInsumos() {
  const q = invBuscar.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const L = INV.insumos.filter(i => (invCat === 'todos' || i.categoria === invCat) && (!invSoloBajos || bajo(i)) &&
    (!q || (i.nombre + ' ' + (i.proveedor || '') + ' ' + (i.ubicacion || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)));
  const n = c => INV.insumos.filter(i => c === 'todos' || i.categoria === c).length;
  return `<div class="inv-filtros"><label class="buscar">${icono('lupa')}<input id="invQ" placeholder="Buscar insumo, proveedor o lugar" value="${esc(invBuscar)}"></label>
    <div class="chips">${['todos', ...Object.keys(CATS)].filter(c => c === 'todos' || n(c)).map(c => `<button data-icat="${c}" aria-pressed="${invCat === c}">${c === 'todos' ? 'Todos' : CATS[c]} <i>${n(c)}</i></button>`).join('')}
    <button data-ibajos aria-pressed="${invSoloBajos}" class="rojo">Por reponer <i>${INV.resumen.por_reponer}</i></button></div></div>
    <div class="ins-lista">${L.map(i => {
      const pct = Math.min(100, num(i.cantidad) / Math.max(num(i.minimo) * 2, .001) * 100), d = dias(i);
      return `<div class="ins ${bajo(i) ? 'bajo' : ''} ${num(i.cantidad) <= 0 ? 'cero' : ''}">
        <button class="ins-nom" data-iedit="${i.id}"><b>${esc(i.nombre)}</b><small>${CATS[i.categoria]}${i.ubicacion ? ' · ' + esc(i.ubicacion) : ''}${i.proveedor ? ' · ' + esc(i.proveedor) : ''}</small></button>
        <div class="ins-cant"><b>${cant(i.cantidad, i.unidad)}</b><small>${num(i.cantidad) <= 0 ? 'AGOTADO' : bajo(i) ? 'Reponer · mín. ' + cant(i.minimo, i.unidad) : d !== null ? 'Alcanza ~' + d + ' días' : 'mín. ' + cant(i.minimo, i.unidad)}</small></div>
        <div class="ins-val"><b>${peso(i.valor)}</b><small>${peso(i.costo)} / ${esc(i.unidad)}</small></div>
        <div class="ins-acc"><button data-imov="compra" data-iid="${i.id}">Compré</button><button data-imov="uso" data-iid="${i.id}">Usé</button><button data-imov="merma" data-iid="${i.id}" class="s">Merma</button></div>
        <div class="bar"><i style="width:${pct}%"></i></div></div>`;
    }).join('') || '<p class="inv-vacio">No hay insumos con ese filtro.</p>'}</div>`;
}

function vistaMovs() {
  const M = INV.movimientos;
  return `<div class="movs">${M.map(m => `<div class="mv"><span class="t ${m.tipo}">${TIPOS[m.tipo]}</span>
    <span><b>${esc(m.insumo)}</b><small>${m.nota ? esc(m.nota) + ' · ' : ''}${new Date(m.creado).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Bogota' })}</small></span>
    <span class="mv-c ${num(m.cantidad) < 0 ? 'neg' : 'pos'}">${num(m.cantidad) > 0 ? '+' : ''}${cant(m.cantidad, m.unidad)}<small>queda ${cant(m.saldo, m.unidad)}</small></span>
    <span class="mv-v">${m.costo_total ? peso(m.costo_total) : ''}${m.ultimo && !['venta', 'devolucion'].includes(m.tipo) ? `<button data-ideshacer="${m.id}" title="Deshacer">${icono('deshacer')}Deshacer</button>` : ''}</span></div>`).join('') || '<p class="inv-vacio">Aún no hay movimientos.</p>'}</div>
    <p class="inv-nota">Cada plato que se vende descuenta solo sus insumos según la receta. Si en caja se anula un pedido, los insumos vuelven.</p>`;
}

// gramajes: la receta se guarda en la unidad del insumo; se muestra y se edita en g / ml
const FACT = { kg: [1000, 'g'], l: [1000, 'ml'], botella: [750, 'ml'] };
const fac = u => FACT[u] || [1, u];
function porcion(q, u) { const [f, su] = fac(u), v = num(q) * f; return (f > 1 ? Math.round(v) : v.toLocaleString('es-CO', { maximumFractionDigits: 2 })) + ' ' + su; }
let platEst = 'cocina', platVista = 'fichas';

function vistaPlatos() {
  const R = INV.recetas.filter(r => r.estacion !== 'caja');
  const con = R.filter(r => r.costo > 0), prom = con.length ? Math.round(con.reduce((a, r) => a + foodCost(r), 0) / con.length) : 0;
  const mejor = con.slice().sort((a, b) => margen(b) - margen(a))[0], peor = con.slice().sort((a, b) => margen(a) - margen(b))[0];
  const L = R.filter(r => r.estacion === platEst);
  const sinR = R.filter(r => !r.ingredientes.length).length;
  return `<div class="plat-res"><div><span>Costo promedio de insumos</span><b>${prom} %</b><small>del precio de venta (lo sano: menos de 35 %)</small></div>
    ${mejor ? `<div><span>Mejor margen</span><b>${esc(mejor.nombre)}</b><small>${margen(mejor)} % · deja ${peso(mejor.precio - mejor.costo)} por unidad</small></div>` : ''}
    ${peor ? `<div class="mal"><span>Margen más bajo</span><b>${esc(peor.nombre)}</b><small>${margen(peor)} % · revisar precio o porción</small></div>` : ''}</div>
    <div class="inv-filtros"><div class="chips"><button data-pest="cocina" aria-pressed="${platEst === 'cocina'}">Cocina <i>${R.filter(r => r.estacion === 'cocina').length}</i></button><button data-pest="bar" aria-pressed="${platEst === 'bar'}">Bar <i>${R.filter(r => r.estacion === 'bar').length}</i></button>
      <span class="sep"></span><button data-pvista="fichas" aria-pressed="${platVista === 'fichas'}">Fichas con gramajes</button><button data-pvista="tabla" aria-pressed="${platVista === 'tabla'}">Tabla de márgenes</button>
      <button data-pimprimir class="impr">${icono('lista')}Imprimir para la cocina</button></div>${sinR ? `<p class="inv-nota" style="margin:0">${sinR} productos aún sin receta: tócalos y agrégale los gramajes.</p>` : ''}</div>
    ${platVista === 'tabla' ? `<div class="scroll"><table class="tabla plat"><tr><th>PLATO</th><th>PRECIO</th><th>COSTO</th><th>GANANCIA</th><th>MARGEN</th><th>VENDIDOS 30 D</th><th>ALCANZA PARA</th><th></th></tr>
    ${L.map(r => { const fc = foodCost(r), a = alcanza(r); return `<tr><td><b>${esc(r.nombre)}</b><small>${esc(r.categoria)}${r.ingredientes.length ? ' · ' + r.ingredientes.length + ' insumos' : ''}</small></td>
      <td>${peso(r.precio)}</td><td>${r.costo ? peso(r.costo) : '<span class="sin">sin receta</span>'}</td><td>${r.costo ? peso(r.precio - r.costo) : ''}</td>
      <td>${r.costo ? `<span class="fc ${fc > 40 ? 'rojo' : fc > 32 ? 'ambar' : 'verde'}">${margen(r)} %</span>` : ''}</td><td>${r.vendidos_30d}</td>
      <td>${a === null ? '' : a <= 5 ? `<span class="fc rojo">${a} ${a === 1 ? 'plato' : 'platos'}</span>` : a + ' platos'}</td>
      <td><button class="btn" data-ireceta="${esc(r.producto_id)}">${icono('editar')}Gramajes</button></td></tr>`; }).join('')}</table></div>`
    : `<div class="fichas">${L.map(r => { const fc = foodCost(r), a = alcanza(r); return `<article class="ficha">
      <header><div><b>${esc(r.nombre)}</b><small>${esc(r.categoria)}</small></div><button class="icn" data-ireceta="${esc(r.producto_id)}" aria-label="Editar gramajes">${icono('editar')}</button></header>
      ${r.ingredientes.length ? `<table class="gr"><tr><th>INSUMO</th><th>PORCIÓN</th><th>COSTO</th></tr>${r.ingredientes.map(g => `<tr><td>${esc(g.nombre)}</td><td><b>${porcion(g.cantidad, g.unidad)}</b></td><td>${peso(g.costo)}<i style="width:${r.costo ? g.costo / r.costo * 100 : 0}%"></i></td></tr>`).join('')}</table>`
        : `<button class="btn w sinrec" data-ireceta="${esc(r.producto_id)}">${icono('mas')}Agregar gramajes</button>`}
      <footer><span>Precio <b>${peso(r.precio)}</b></span><span>Costo <b>${r.costo ? peso(r.costo) : '—'}</b></span><span>Deja <b>${r.costo ? peso(r.precio - r.costo) : '—'}</b></span>
        ${r.costo ? `<span class="fc ${fc > 40 ? 'rojo' : fc > 32 ? 'ambar' : 'verde'}">${margen(r)} %</span>` : ''}</footer>
      <p class="fi-pie">${r.vendidos_30d} vendidos en 30 días${a === null ? '' : ' · con lo que hay alcanza para ' + a + (a === 1 ? ' más' : ' más')}</p></article>`; }).join('')}</div>`}
    <p class="inv-nota">Cada plato vendido descuenta de la bodega exactamente estos gramajes. El costo de cada porción sale del último precio de compra del insumo y se actualiza solo con cada compra.</p>`;
}

function vistaConsumo() {
  const C = INV.consumo || [], t30 = C.reduce((a, c) => a + num(c.costo_30), 0), t7 = C.reduce((a, c) => a + num(c.costo_7), 0);
  return `<div class="plat-res"><div><span>Insumos gastados en ventas · 7 días</span><b>${peso(t7)}</b><small>lo que costó producir lo vendido</small></div>
    <div><span>Insumos gastados en ventas · 30 días</span><b>${peso(t30)}</b><small>${C.length} insumos distintos</small></div></div>
    ${C.length ? `<div class="scroll"><table class="tabla plat"><tr><th>INSUMO</th><th>GASTADO 7 D</th><th>GASTADO 30 D</th><th>COSTO 30 D</th><th>% DEL COSTO</th></tr>
      ${C.map(c => `<tr><td><b>${esc(c.nombre)}</b><small>${CATS[c.categoria] || ''}</small></td><td>${cant(c.cantidad_7, c.unidad)}</td><td>${cant(c.cantidad_30, c.unidad)}</td><td>${peso(c.costo_30)}</td>
        <td><span class="barra-pct"><i style="width:${t30 ? c.costo_30 / t30 * 100 : 0}%"></i></span>${t30 ? Math.round(c.costo_30 / t30 * 100) : 0} %</td></tr>`).join('')}</table></div>`
      : '<p class="inv-vacio">Todavía no hay ventas con receta. Cuando se venda un plato, aquí aparece cuánto se gastó de cada insumo.</p>'}
    <p class="inv-nota">Sale de los gramajes de cada plato multiplicados por lo que se vendió. Si el conteo físico da menos de lo que dice aquí, hay pérdidas o porciones más grandes de lo debido.</p>`;
}

function imprimirFichas() {
  const R = INV.recetas.filter(r => r.estacion !== 'caja' && r.ingredientes.length), v = open('', '_blank');
  if (!v) { toast('Permite las ventanas emergentes para imprimir.'); return; }
  v.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>HÁKU · Fichas técnicas</title><style>
    body{font:13px/1.35 -apple-system,Segoe UI,sans-serif;color:#1d1a16;margin:24px}h1{font:400 28px Georgia,serif;margin:0 0 4px}p{margin:0 0 18px;color:#6b6157}
    .g{display:grid;grid-template-columns:1fr 1fr;gap:14px}.f{border:1px solid #cfc6ba;border-radius:10px;padding:12px;break-inside:avoid}
    .f b{font-size:15px}.f small{color:#6b6157;float:right}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{padding:4px 0;border-top:1px solid #e6dfd5;text-align:left}th{font-size:10px;letter-spacing:.08em;color:#6b6157}
    td:nth-child(2),th:nth-child(2){text-align:right;font-weight:700}h2{font:400 20px Georgia,serif;margin:22px 0 10px}@media print{body{margin:10mm}}</style></head><body>
    <h1>HÁKU · Fichas técnicas</h1><p>Gramajes por porción. Servir siempre esta cantidad. Actualizado ${new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
    ${['cocina', 'bar'].map(es => `<h2>${es === 'cocina' ? 'Cocina' : 'Bar'}</h2><div class="g">${R.filter(r => r.estacion === es).map(r => `<div class="f"><b>${esc(r.nombre)}</b><small>${esc(r.categoria)}</small>
      <table><tr><th>INSUMO</th><th>PORCIÓN</th></tr>${r.ingredientes.map(g => `<tr><td>${esc(g.nombre)}</td><td>${porcion(g.cantidad, g.unidad)}</td></tr>`).join('')}</table></div>`).join('')}</div>`).join('')}
    <script>onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);
  v.document.close();
}

function listaCompras() {
  const g = {};
  for (const i of INV.insumos.filter(bajo)) { const k = i.proveedor_id || 'sin'; (g[k] = g[k] || []).push(i); }
  return Object.entries(g).map(([k, L]) => ({ prov: INV.proveedores.find(p => p.id === k) || null, items: L.map(i => ({ ...i, pedir: sugerido(i) })) }));
}
function textoPedido(grupo) {
  return `Hola${grupo.prov ? ' ' + grupo.prov.nombre : ''}, le escribe Diego de HÁKU Palomino. Necesitamos:\n` +
    grupo.items.map(i => `- ${cant(i.pedir, i.unidad)} de ${i.nombre}`).join('\n') + `\n¿Nos confirma precio y hora de entrega? Gracias.`;
}

function vistaProveedores() {
  const C = listaCompras();
  return `<div class="provs">${INV.proveedores.map(p => {
    const pend = C.find(c => c.prov && c.prov.id === p.id), tel = telWa(p.telefono);
    return `<div class="prov"><div class="prov-top"><span class="av">${esc(p.nombre.split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>
      <span><b>${esc(p.nombre)}</b><small>${esc(p.categoria || '')}${p.telefono ? ' · ' + esc(p.telefono) : ' · sin WhatsApp'}</small></span>
      <button class="icn" data-iprov="${p.id}" aria-label="Editar proveedor">${icono('editar')}</button></div>
      <div class="prov-dat"><span><b>${p.insumos}</b> insumos</span><span><b>${millones(p.compras_mes)}</b> comprado este mes</span></div>
      ${pend ? `<div class="prov-pend">${pend.items.length} por pedir: ${pend.items.map(i => esc(i.nombre)).join(', ')}</div>
        ${tel ? `<a class="btn p" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(textoPedido(pend))}">${icono('whatsapp')}Hacer pedido por WhatsApp</a>` : `<button class="btn" data-iprov="${p.id}">Agregar WhatsApp para pedir</button>`}` : '<div class="prov-ok">Nada pendiente por pedir.</div>'}</div>`;
  }).join('')}</div>`;
}

function vistaGastos() {
  const m0 = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Bogota' }).slice(0, 7);
  const delMes = INV.gastos.filter(g => g.fecha.slice(0, 7) === m0), tot = delMes.reduce((a, g) => a + g.monto, 0);
  const pc = INV.resumen.por_categoria, max = Math.max(...Object.values(pc), 1);
  return `<div class="gas-grid"><div><div class="gas-tot"><span>Gastos de este mes</span><b>${peso(tot)}</b><small>${delMes.length} registros · las compras de insumos entran solas</small></div>
    <div class="gas-cats">${Object.entries(pc).sort((a, b) => b[1] - a[1]).map(([c, s]) => `<div><span>${esc(c)}</span><i><em style="width:${s / max * 100}%"></em></i><b>${peso(s)}</b></div>`).join('') || '<small style="color:#8c7d6e">Sin gastos este mes.</small>'}</div>
    <button class="btn p" data-igasto="">${icono('mas')}Registrar gasto</button></div>
    <div class="lst gas-l">${INV.gastos.map(g => `<button class="it gas" data-igasto="${g.id}"><span class="tag">${esc(g.categoria.slice(0, 4).toUpperCase())}</span><span>${esc(g.concepto)}<small>${g.fecha.slice(8, 10)}/${g.fecha.slice(5, 7)}${g.proveedor ? ' · ' + esc(g.proveedor) : ''}${g.automatico ? ' · automático' : ''}</small></span><span>${peso(g.monto)}</span></button>`).join('') || '<small style="color:#8c7d6e">Aún no hay gastos.</small>'}</div></div>`;
}

// ---------------------------------------------------------------- ventanas
function abrir(html, cls = '') { const m = $('#mInv'); m.innerHTML = `<form class="form ${cls}" autocomplete="off">${html}</form>`; m.hidden = false; const f = $('form', m); setTimeout(() => f.querySelector('input:not([type=hidden]),select')?.focus(), 30); return f; }
function cerrar() { $('#mInv').hidden = true; $('#mInv').innerHTML = ''; }
const acc = (txt = 'Guardar', extra = '') => `<div class="acc">${extra}<button type="button" class="btn" data-icerrar>Cancelar</button><button class="btn p">${txt}</button></div>`;
async function hacer(f, fn, ok) { const b = f.querySelector('.btn.p'); b.disabled = true; try { await fn(); cerrar(); toast(ok); await cargarInv(); } catch (e) { toast(e.message); b.disabled = false; } }

function ventanaMov(id, tipo) {
  const i = INV.insumos.find(x => x.id === id); if (!i) return;
  const T = { compra: ['Compré', '¿Cuánto llegó?'], uso: ['Usé', '¿Cuánto se usó?'], merma: ['Merma', '¿Cuánto se dañó o se perdió?'] }[tipo];
  const f = abrir(`<h3>${T[0]} · ${esc(i.nombre)}</h3><p class="w sub">Hay ${cant(i.cantidad, i.unidad)}. ${T[1]}</p>
    <label>CANTIDAD (${esc(i.unidad)})<input name="c" type="number" step="any" min="0" required inputmode="decimal" value="${tipo === 'compra' && bajo(i) ? sugerido(i) : ''}"></label>
    ${tipo === 'compra' ? `<label>VALOR PAGADO<input name="v" type="number" min="0" step="100" inputmode="numeric" placeholder="${peso(i.costo)} c/u"></label>` : '<span></span>'}
    <label class="w">NOTA<input name="n" placeholder="${tipo === 'merma' ? 'Se venció, se cayó…' : tipo === 'compra' ? (i.proveedor ? 'Proveedor: ' + esc(i.proveedor) : 'Factura, proveedor…') : 'Para qué se usó'}"></label>
    ${tipo === 'compra' ? '<p class="w sub">Si escribes el valor, queda como gasto del mes y se actualiza el costo de los platos.</p>' : ''}${acc(T[0])}`);
  const c = f.querySelector('[name=c]'), v = f.querySelector('[name=v]');
  if (v) c.oninput = () => { v.placeholder = c.value ? 'aprox. ' + peso(num(c.value) * i.costo) : ''; };
  f.onsubmit = e => { e.preventDefault(); hacer(f, () => rpc('insumo_movimiento', { p_pin: pin, p_insumo: id, p_tipo: tipo, p_cantidad: num(c.value), p_valor: v ? Math.round(num(v.value)) : 0, p_nota: f.querySelector('[name=n]').value || null }), 'Inventario actualizado.'); };
}

function ventanaInsumo(id) {
  const i = id ? INV.insumos.find(x => x.id === id) : { categoria: invCat !== 'todos' ? invCat : 'cocina', unidad: 'und', cantidad: 0, minimo: 0, costo: 0 };
  const f = abrir(`<h3>${id ? 'Editar insumo' : 'Nuevo insumo'}</h3>
    <label class="w">NOMBRE<input name="nombre" required value="${esc(i.nombre || '')}"></label>
    <label>CATEGORÍA<select name="categoria">${Object.entries(CATS).map(([k, t]) => `<option value="${k}" ${i.categoria === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>UNIDAD<select name="unidad">${[...new Set([...UNIDADES, i.unidad])].map(u => `<option ${i.unidad === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
    <label>HAY AHORA<input name="cantidad" type="number" step="any" min="0" value="${num(i.cantidad)}"></label>
    <label>MÍNIMO (AVISO)<input name="minimo" type="number" step="any" min="0" value="${num(i.minimo)}"></label>
    <label>COSTO POR UNIDAD<input name="costo" type="number" min="0" step="50" value="${num(i.costo)}"></label>
    <label>PROVEEDOR<select name="proveedor_id"><option value="">Sin proveedor</option>${INV.proveedores.map(p => `<option value="${p.id}" ${i.proveedor_id === p.id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
    <label class="w">DÓNDE SE GUARDA<input name="ubicacion" value="${esc(i.ubicacion || '')}" placeholder="Nevera, bodega, bar…"></label>
    <label class="w">NOTAS<textarea name="notas" rows="2">${esc(i.notas || '')}</textarea></label>
    ${id && i.platos ? `<p class="w sub">Se usa en ${i.platos} ${i.platos === 1 ? 'plato' : 'platos'} de la carta.</p>` : ''}
    ${acc('Guardar', id ? `<button type="button" class="btn quitar" data-iquitar="${id}">${icono('basura')}Retirar</button>` : '')}`);
  f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); if (id) d.id = id; hacer(f, () => rpc('insumo_guardar', { p_pin: pin, p: d }), 'Insumo guardado.'); };
}

function ventanaReceta(pid) {
  const r = INV.recetas.find(x => x.producto_id === pid); if (!r) return;
  const opciones = sel => `<option value="">Elige un insumo</option>` + Object.entries(CATS).map(([k, t]) => {
    const L = INV.insumos.filter(i => i.categoria === k); return L.length ? `<optgroup label="${t}">${L.map(i => `<option value="${i.id}" ${sel === i.id ? 'selected' : ''}>${esc(i.nombre)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const fila = g => { const i = g && INV.insumos.find(y => y.id === g.insumo_id), [f, su] = fac(i?.unidad);
    return `<div class="rc-f"><select name="i">${opciones(g?.insumo_id)}</select><span class="rc-q"><input name="q" type="number" step="any" min="0" placeholder="Porción" value="${g ? +(num(g.cantidad) * f).toFixed(2) : ''}" inputmode="decimal"><em>${i ? esc(su) : ''}</em></span><span class="rc-c"></span><button type="button" class="icn" data-rcq aria-label="Quitar">${icono('cerrar')}</button></div>`; };
  const f = abrir(`<h3>Gramajes · ${esc(r.nombre)}</h3><p class="w sub">Cuánto lleva UNA porción de cada insumo. Los sólidos en gramos, los líquidos en mililitros (una botella de licor = 750 ml) y lo demás en unidades. Precio de venta ${peso(r.precio)}.</p>
    <div class="w rc" id="rcFilas"><div class="rc-cab"><span>INSUMO</span><span>PORCIÓN</span><span>COSTO</span><span></span></div>${(r.ingredientes.length ? r.ingredientes : [null]).map(fila).join('')}</div>
    <button type="button" class="btn w" data-rcmas>${icono('mas')}Agregar insumo</button>
    <div class="w rc-tot" id="rcTot"></div>${acc('Guardar gramajes')}`, 'ancha');
  const calc = () => { let c = 0; $$('.rc-f', f).forEach(x => { const i = INV.insumos.find(y => y.id === x.querySelector('select').value), [fa, su] = fac(i?.unidad);
      x.querySelector('em').textContent = i ? su : ''; const v = i ? num(x.querySelector('input').value) / fa * i.costo : 0; x.querySelector('.rc-c').textContent = v ? peso(v) : ''; c += v; });
    const m = r.precio ? Math.round((r.precio - c) / r.precio * 100) : 0; $('#rcTot').innerHTML = `Costo del plato <b>${peso(c)}</b> · deja <b>${peso(r.precio - c)}</b> · margen <b class="${m < 60 ? 'rojo' : m < 68 ? 'ambar' : 'verde'}">${m} %</b>`; };
  f.oninput = calc; f.onchange = calc; calc();
  f.onclick = e => { if (e.target.closest('[data-rcmas]')) { $('#rcFilas').insertAdjacentHTML('beforeend', fila(null)); calc(); } const q = e.target.closest('[data-rcq]'); if (q) { q.parentElement.remove(); calc(); } };
  f.onsubmit = e => { e.preventDefault(); const L = $$('.rc-f', f).map(x => { const id = x.querySelector('select').value, i = INV.insumos.find(y => y.id === id); return { insumo_id: id, cantidad: i ? +(num(x.querySelector('input').value) / fac(i.unidad)[0]).toFixed(4) : 0 }; }).filter(x => x.insumo_id && x.cantidad > 0);
    hacer(f, () => rpc('receta_guardar', { p_pin: pin, p_producto: pid, p: L }), 'Gramajes guardados. El costo del plato quedó actualizado.'); };
}

function ventanaProveedor(id) {
  const p = id ? INV.proveedores.find(x => x.id === id) : {};
  const f = abrir(`<h3>${id ? 'Editar proveedor' : 'Nuevo proveedor'}</h3>
    <label class="w">NOMBRE<input name="nombre" required value="${esc(p.nombre || '')}"></label>
    <label>WHATSAPP<input name="telefono" inputmode="tel" value="${esc(p.telefono || '')}" placeholder="300 123 4567"></label>
    <label>QUÉ VENDE<input name="categoria" value="${esc(p.categoria || '')}"></label>
    <label class="w">NOTAS<textarea name="notas" rows="2" placeholder="Días de entrega, forma de pago…">${esc(p.notas || '')}</textarea></label>${acc()}`);
  f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); if (id) d.id = id; hacer(f, () => rpc('proveedor_guardar', { p_pin: pin, p: d }), 'Proveedor guardado.'); };
}

function ventanaGasto(id) {
  const g = id ? INV.gastos.find(x => x.id === id) : { fecha: hoy(), categoria: 'Servicios públicos' };
  const f = abrir(`<h3>${id ? 'Editar gasto' : 'Registrar gasto'}</h3>
    <label class="w">CONCEPTO<input name="concepto" required value="${esc(g.concepto || '')}" placeholder="Luz de diciembre, gas, arreglo de la bomba…"></label>
    <label>VALOR<input name="monto" type="number" min="1" step="100" required inputmode="numeric" value="${g.monto || ''}"></label>
    <label>FECHA<input name="fecha" type="date" value="${g.fecha}"></label>
    <label>CATEGORÍA<select name="categoria">${[...new Set([...CAT_GASTO, g.categoria])].map(c => `<option ${g.categoria === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <label>PROVEEDOR<select name="proveedor_id"><option value="">Ninguno</option>${INV.proveedores.map(p => `<option value="${p.id}" ${g.proveedor_id === p.id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
    <label class="w">NOTA<input name="nota" value="${esc(g.nota || '')}"></label>
    ${acc('Guardar', id ? `<button type="button" class="btn quitar" data-igborrar="${id}">${icono('basura')}Borrar</button>` : '')}`);
  f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); if (id) d.id = id; hacer(f, () => rpc('gasto_guardar', { p_pin: pin, p: d }), 'Gasto guardado.'); };
}

function ventanaConteo() {
  const f = abrir(`<h3>Conteo físico</h3><p class="w sub">Recorre la bodega y escribe lo que realmente hay. Solo se guardan los que cambien; la diferencia queda registrada.</p>
    <div class="w cnt">${Object.entries(CATS).map(([k, t]) => { const L = INV.insumos.filter(i => i.categoria === k); return L.length ? `<h4>${t}</h4>` + L.map(i => `<label class="cnt-f"><span>${esc(i.nombre)}<small>${esc(i.ubicacion || '')} · sistema: ${cant(i.cantidad, i.unidad)}</small></span><span class="cnt-in"><input type="number" step="any" min="0" inputmode="decimal" data-cid="${i.id}" data-orig="${num(i.cantidad)}" value="${num(i.cantidad)}"><em>${esc(i.unidad)}</em></span></label>`).join('') : ''; }).join('')}</div>
    <div class="w rc-tot" id="cntTot">Sin cambios todavía.</div>${acc('Guardar conteo')}`, 'ancha');
  f.oninput = () => { const ch = $$('[data-cid]', f).filter(x => x.value !== '' && num(x.value) !== num(x.dataset.orig)); ch.forEach(x => x.classList.add('cambio')); $('#cntTot').textContent = ch.length ? ch.length + ' insumos con diferencia.' : 'Sin cambios todavía.'; };
  f.onsubmit = e => { e.preventDefault(); const L = $$('[data-cid]', f).filter(x => x.value !== '' && num(x.value) !== num(x.dataset.orig)).map(x => ({ id: x.dataset.cid, cantidad: num(x.value) }));
    if (!L.length) { cerrar(); toast('El conteo coincide con el sistema.'); return; }
    hacer(f, () => rpc('insumo_conteo', { p_pin: pin, p: L }), L.length + ' insumos ajustados con el conteo.'); };
}

function ventanaCompras() {
  const C = listaCompras(), tot = C.reduce((a, g) => a + g.items.reduce((b, i) => b + i.pedir * i.costo, 0), 0);
  const f = abrir(`<h3>Lista de compras</h3><p class="w sub">${C.length ? `Lo que está en el mínimo o por debajo, agrupado por proveedor. Total estimado <b>${peso(tot)}</b>.` : 'Todo está por encima del mínimo. No hay nada que comprar.'}</p>
    <div class="w lc">${C.map(g => { const tel = telWa(g.prov?.telefono); return `<div class="lc-g"><h4>${esc(g.prov?.nombre || 'Sin proveedor')}<span>${peso(g.items.reduce((b, i) => b + i.pedir * i.costo, 0))}</span></h4>
      ${g.items.map(i => `<div class="lc-i"><span>${esc(i.nombre)}<small>hay ${cant(i.cantidad, i.unidad)} · mín. ${cant(i.minimo, i.unidad)}</small></span><b>${cant(i.pedir, i.unidad)}</b></div>`).join('')}
      ${tel ? `<a class="btn p" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(textoPedido(g))}">${icono('whatsapp')}Pedir por WhatsApp</a>` : `<button type="button" class="btn" data-copiar="${encodeURIComponent(textoPedido(g))}">${icono('lista')}Copiar pedido</button>`}</div>`; }).join('')}</div>
    <div class="acc"><button type="button" class="btn p" data-icerrar>Listo</button></div>`, 'ancha');
  f.onsubmit = e => e.preventDefault();
}

// ---------------------------------------------------------------- eventos
document.addEventListener('click', async e => {
  const t = e.target;
  if (t.closest('[data-icerrar]') || t.id === 'mInv') { cerrar(); return; }
  const tb = t.closest('[data-itab]'); if (tb) { invTab = tb.dataset.itab; pintarInv(); return; }
  const pe = t.closest('[data-pest]'); if (pe) { platEst = pe.dataset.pest; pintarInv(); return; }
  const pvv = t.closest('[data-pvista]'); if (pvv) { platVista = pvv.dataset.pvista; pintarInv(); return; }
  if (t.closest('[data-pimprimir]')) { imprimirFichas(); return; }
  const ct = t.closest('[data-icat]'); if (ct) { invCat = ct.dataset.icat; pintarInv(); return; }
  if (t.closest('[data-ibajos]')) { invSoloBajos = !invSoloBajos; pintarInv(); return; }
  const mv = t.closest('[data-imov]'); if (mv && INV) { ventanaMov(mv.dataset.iid, mv.dataset.imov); return; }
  const ed = t.closest('[data-iedit]'); if (ed) { ventanaInsumo(ed.dataset.iedit); return; }
  if (t.closest('[data-inuevo]')) { ventanaInsumo(null); return; }
  if (t.closest('[data-iconteo]')) { ventanaConteo(); return; }
  if (t.closest('[data-icompras]')) { ventanaCompras(); return; }
  const rc = t.closest('[data-ireceta]'); if (rc) { ventanaReceta(rc.dataset.ireceta); return; }
  const pv = t.closest('[data-iprov]'); if (pv) { ventanaProveedor(pv.dataset.iprov); return; }
  if (t.closest('[data-iprovnuevo]')) { ventanaProveedor(null); return; }
  const gs = t.closest('[data-igasto]'); if (gs) { ventanaGasto(gs.dataset.igasto || null); return; }
  const cp = t.closest('[data-copiar]'); if (cp) { try { await navigator.clipboard.writeText(decodeURIComponent(cp.dataset.copiar)); toast('Pedido copiado. Pégalo en el chat del proveedor.'); } catch { toast('No se pudo copiar.'); } return; }
  const dq = t.closest('[data-iquitar]'); if (dq) { if (dq.dataset.ok) { await hacer(dq.closest('form'), () => rpc('insumo_quitar', { p_pin: pin, p_id: dq.dataset.iquitar }), 'Insumo retirado del inventario.'); } else { dq.dataset.ok = 1; dq.innerHTML = icono('basura') + 'Toca otra vez para retirar'; } return; }
  const gb = t.closest('[data-igborrar]'); if (gb) { if (gb.dataset.ok) { await hacer(gb.closest('form'), () => rpc('gasto_borrar', { p_pin: pin, p_id: gb.dataset.igborrar }), 'Gasto borrado.'); } else { gb.dataset.ok = 1; gb.innerHTML = icono('basura') + 'Toca otra vez para borrar'; } return; }
  const dh = t.closest('[data-ideshacer]'); if (dh) { if (dh.dataset.ok) { dh.disabled = true; try { await rpc('insumo_mov_borrar', { p_pin: pin, p_id: dh.dataset.ideshacer }); toast('Movimiento deshecho.'); await cargarInv(); } catch (err) { toast(err.message); dh.disabled = false; } } else { dh.dataset.ok = 1; dh.innerHTML = icono('deshacer') + '¿Seguro?'; } return; }
});
document.addEventListener('input', e => { if (e.target.id === 'invQ') { invBuscar = e.target.value; const p = e.target.selectionStart; pintarInv(); const q = $('#invQ'); q.focus(); q.setSelectionRange(p, p); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#mInv').hidden) cerrar(); });

// ---------------------------------------------------------------- Legión entiende inventario
const normal = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function buscarInsumo(txt) {
  const t = normal(txt); let mejor = null, pts = 0;
  for (const i of INV?.insumos || []) { const n = normal(i.nombre), pal = n.split(/\s+/).filter(p => p.length > 2 && !['de', 'del', 'para'].includes(p));
    let s = t.includes(n) ? 100 : pal.filter(p => t.includes(p.replace(/s$/, ''))).length * 10; if (s > pts) { pts = s; mejor = i; } }
  return pts >= 10 ? mejor : null;
}
function montoDe(t) {
  const m = t.match(/(?:en|por|a|de)\s*\$?\s*([\d.,]+)\s*(mil|k|millones?|m)?\b(?!\s*(?:kg|kilo|l\b|litro|und|unidad|botella|g\b|gramo))/g); if (!m) return 0;
  const x = m.at(-1).match(/([\d.,]+)\s*(mil|k|millones?|m)?/); let n = num(x[1].replace(/\./g, '').replace(',', '.'));
  if (/mil|k/.test(x[2] || '')) n *= 1000; else if (/mill|^m$/.test(x[2] || '')) n *= 1e6; return Math.round(n);
}
window.preguntarInventario = async function (q) {
  if (!INV) return false;
  const x = normal(q);
  const compra = x.match(/(compr[eo]|llego|llegaron|entraron|recibi)\s+([\d.,]+)\s*(kilos?|kg|k|litros?|l|unidades?|und|botellas?|bolsas?|paquetes?|rollos?|cajas?|manojos?)?\s*(?:de\s+)?(.+)/);
  if (compra) {
    const i = buscarInsumo(compra[4]); if (!i) { legion('No encontré ese insumo en el inventario. ¿Cómo se llama exactamente?'); return true; }
    const c = num(compra[2].replace(',', '.')), v = montoDe(x.slice(x.indexOf(compra[2]) + compra[2].length));
    try { await rpc('insumo_movimiento', { p_pin: pin, p_insumo: i.id, p_tipo: 'compra', p_cantidad: c, p_valor: v, p_nota: 'Por WhatsApp a Legión' }); await cargarInv();
      const n = INV.insumos.find(y => y.id === i.id); legion(`Anotado, jefe: entraron <b>${cant(c, i.unidad)} de ${esc(i.nombre)}</b>${v ? ` por ${peso(v)} (quedó como gasto del mes)` : ''}.\nAhora hay ${cant(n?.cantidad ?? 0, i.unidad)}.`); }
    catch (e) { legion('No pude anotarlo: ' + esc(e.message)); }
    return true;
  }
  const merma = x.match(/(se dano|se danaron|se vencio|se vencieron|se perdio|se perdieron|bote|botamos|merma de)\s+([\d.,]+)\s*(kilos?|kg|litros?|l|unidades?|und|botellas?)?\s*(?:de\s+)?(.+)/);
  if (merma) {
    const i = buscarInsumo(merma[4]); if (!i) { legion('¿De qué insumo fue la pérdida?'); return true; }
    try { await rpc('insumo_movimiento', { p_pin: pin, p_insumo: i.id, p_tipo: 'merma', p_cantidad: num(merma[2].replace(',', '.')), p_valor: 0, p_nota: 'Por WhatsApp a Legión' }); await cargarInv(); legion(`Registré la merma de ${cant(num(merma[2].replace(',', '.')), i.unidad)} de ${esc(i.nombre)}. Este mes las mermas van en ${peso(INV.resumen.mermas_mes)}.`); }
    catch (e) { legion('No pude anotarlo: ' + esc(e.message)); }
    return true;
  }
  if (/(lista de compras|que (hay que|toca|debo) (comprar|pedir)|que compro|pedido)/.test(x)) {
    const C = listaCompras(); if (!C.length) { legion('No hay nada en el mínimo. El inventario está en orden.'); return true; }
    legion(`<b>Lista de compras</b>\n${C.map(g => `\n<b>${esc(g.prov?.nombre || 'Sin proveedor')}</b>\n` + g.items.map(i => `· ${cant(i.pedir, i.unidad)} de ${esc(i.nombre)}`).join('\n')).join('\n')}\n\nTotal estimado ${peso(C.reduce((a, g) => a + g.items.reduce((b, i) => b + i.pedir * i.costo, 0), 0))}.`, `<div class="bt"><button data-icompras>Ver y pedir por WhatsApp</button></div>`); return true;
  }
  if (/(valor del inventario|cuanto (vale|hay en) (el inventario|la bodega)|bodega)/.test(x)) { const r = INV.resumen; legion(`En bodega hay <b>${peso(r.valor)}</b> en insumos (${INV.insumos.length} productos).\n${r.por_reponer} por reponer${r.agotados ? ', ' + r.agotados + ' agotados' : ''}.\nCompras del mes ${peso(r.compras_mes)} · mermas ${peso(r.mermas_mes)}.`); return true; }
  if (/(gramaje|porcion|receta|que lleva|cuanto lleva|ficha)/.test(x)) {
    const p = INV.recetas.find(r => x.includes(normal(r.nombre)) || normal(r.nombre).split(' ').filter(w => w.length > 4).some(w => x.includes(w)));
    if (p && p.ingredientes.length) { legion(`<b>${esc(p.nombre)}</b> · una porción lleva:\n${p.ingredientes.map(g => `· ${porcion(g.cantidad, g.unidad)} de ${esc(g.nombre)} (${peso(g.costo)})`).join('\n')}\n\nCosto ${peso(p.costo)} · se vende en ${peso(p.precio)} · deja ${peso(p.precio - p.costo)}.`); return true; }
    if (p) { legion(`${esc(p.nombre)} aún no tiene gramajes. Ábrelo en Inventario > Gramajes por plato.`); return true; }
  }
  if (/(margen|costo de|cuanto me cuesta|cuanto cuesta hacer|rentable|ganancia de)/.test(x)) {
    const R = INV.recetas.filter(r => r.costo > 0 && r.estacion !== 'caja'), p = R.find(r => x.includes(normal(r.nombre)) || normal(r.nombre).split(' ').filter(w => w.length > 4).some(w => x.includes(w)));
    if (p) legion(`<b>${esc(p.nombre)}</b>\nSe vende en ${peso(p.precio)} y los insumos cuestan ${peso(p.costo)}.\nDeja <b>${peso(p.precio - p.costo)}</b> por plato (margen ${margen(p)} %).\n${p.ingredientes.slice(0, 4).map(g => `· ${esc(g.nombre)}: ${peso(g.costo)}`).join('\n')}`);
    else { const o = R.slice().sort((a, b) => margen(b) - margen(a)); legion(`Los que más dejan:\n${o.slice(0, 3).map(r => `· ${esc(r.nombre)}: ${margen(r)} %`).join('\n')}\n\nLos de margen más bajo:\n${o.slice(-3).reverse().map(r => `· ${esc(r.nombre)}: ${margen(r)} %`).join('\n')}`); }
    return true;
  }
  if (/(cuanto (hay|queda|quedan)|hay de|queda de|quedan de)/.test(x)) { const i = buscarInsumo(x); if (i) { const d = dias(i); legion(`De ${esc(i.nombre)} hay <b>${cant(i.cantidad, i.unidad)}</b> (mínimo ${cant(i.minimo, i.unidad)}).${d !== null ? `\nAl ritmo de esta semana alcanza para unos ${d} días.` : ''}`); return true; } }
  if (/(inventario|reponer|falta|agotad|stock)/.test(x)) { const b = INV.insumos.filter(bajo); legion(b.length ? `Hay que reponer ${b.length}:\n${b.slice(0, 10).map(i => `· ${esc(i.nombre)}: quedan ${cant(i.cantidad, i.unidad)} (mínimo ${cant(i.minimo, i.unidad)})`).join('\n')}` : 'El inventario está en orden.', b.length ? `<div class="bt"><button data-icompras>Armar la lista de compras</button></div>` : ''); return true; }
  if (/(gasto|utilidad|ganancia|finanz)/.test(x)) { const r = INV.resumen, u = r.ingresos_mes - r.cmv_mes - r.gastos_operativos_mes; legion(`Este mes:\nIngresos ${peso(r.ingresos_mes)}\nCosto de lo vendido ${peso(r.cmv_mes)}\nGastos ${peso(r.gastos_operativos_mes)}\n<b>Utilidad ${peso(u)}</b>\n\nPuedes decirme "pagué la luz 380 mil" y lo anoto.`); return true; }
  const pago = x.match(/(pague|pagamos|gaste|gastamos)\s+(?:la |el |los |las )?(.+?)\s+(?:en |por |de )?\$?\s*([\d.,]+)\s*(mil|k|millones?)?\s*$/);
  if (pago) {
    let v = num(pago[3].replace(/\./g, '').replace(',', '.')); if (/mil|k/.test(pago[4] || '')) v *= 1000; else if (/mill/.test(pago[4] || '')) v *= 1e6;
    const c = pago[2], cat = /luz|agua|gas|internet|energia/.test(c) ? 'Servicios públicos' : /arriendo/.test(c) ? 'Arriendo' : /arreglo|reparac|bomba|mantenimiento/.test(c) ? 'Mantenimiento' : /lavander/.test(c) ? 'Lavandería' : /publicidad|pauta|anuncio/.test(c) ? 'Publicidad' : /transporte|flete|gasolina/.test(c) ? 'Transporte' : /impuesto|dian/.test(c) ? 'Impuestos' : 'Otros';
    try { await rpc('gasto_guardar', { p_pin: pin, p: { concepto: c.charAt(0).toUpperCase() + c.slice(1), monto: Math.round(v), categoria: cat } }); await cargarInv(); legion(`Listo, anoté <b>${esc(c)}</b> por ${peso(v)} en ${cat}. Los gastos del mes van en ${peso(INV.resumen.gastos_mes)}.`); }
    catch (e) { legion('No pude anotarlo: ' + esc(e.message)); }
    return true;
  }
  return false;
};
document.addEventListener('click', e => { const b = e.target.closest('#wa [data-icompras]'); if (b) e.stopPropagation(); }, true);

// ---------------------------------------------------------------- arranque (cuando la página ya tiene el PIN)
(function esperar() {
  if (typeof pin === 'undefined' || !pin || !G) return setTimeout(esperar, 300);
  cargarInv(); setInterval(() => { if ($('#mInv').hidden) cargarInv(); }, 20000);
})();
