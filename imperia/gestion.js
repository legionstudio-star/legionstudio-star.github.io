"use strict";
const $ = (selector, raiz = document) => raiz.querySelector(selector);
const panel = $("#panel");
const contenido = $("#contenido");
const modal = $("#editor");
const formulario = $("#formulario");
const aviso = $("#aviso");
const precioCOP = new Intl.NumberFormat("es-CO", {style: "currency", currency: "COP", maximumFractionDigits: 0});
const fechaLocal = new Intl.DateTimeFormat("es-CO", {dateStyle: "medium", timeStyle: "short"});
const estados = ["Recibido", "En preparación", "Entregado", "Cancelado"];
let datos = {categories: [], products: [], orders: []};
let vista = "resumen";
let rangoDias = 14;
let filtroPedidos = "Activos";
let filtro = "";
let focoAnterior;
let guardando = false;
let lectura = 0;

function esc(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, (caracter) => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"})[caracter]);
}

async function api(ruta, data) {
  const opciones = data === undefined ? {} : {method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(data)};
  let respuesta;
  try { respuesta = await fetch(ruta, opciones); }
  catch { throw new Error("La tienda local está desconectada. Abre su lanzador y vuelve a intentarlo."); }
  const resultado = await respuesta.json();
  if (!respuesta.ok) throw new Error(resultado.error || "No se pudo completar la operación.");
  return resultado;
}

function indicadores() {
  const items = [
    ["Piezas visibles", datos.products.filter(pieza => pieza.active).length],
    ["Unidades en inventario", datos.products.reduce((total, pieza) => total + pieza.stock, 0)],
    ["Pedidos por atender", datos.orders.filter(pedido => ["Recibido", "En preparación"].includes(pedido.status)).length]
  ];
  $("#indicadores").innerHTML = items.map(([nombre, valor]) => `<div class="indicador"><small>${nombre}</small><strong>${valor}</strong></div>`).join("");
  cabecera();
}

async function cargar() {
  const numero = ++lectura;
  const resultado = await api("/api/admin");
  if (numero !== lectura) return;
  datos = resultado;
  $("#acceso").hidden = true;
  panel.hidden = false;
  indicadores();
  mostrar();
}

function encabezado(titulo, accion = "", etiqueta = "") {
  return `<div class="herramientas"><h2>${titulo}</h2>${accion ? `<button class="primario" data-accion="${accion}">${etiqueta}</button>` : ""}</div>`;
}




function abrirModal(titulo, html) {
  focoAnterior = document.activeElement;
  $("#titulo-modal").textContent = titulo;
  formulario.innerHTML = html;
  $("#error-modal").textContent = "";
  modal.showModal();
  const campo = $("input:not([type=checkbox]),button.primario", formulario);
  if (campo) campo.focus();
}

function cerrarModal() {
  if (!guardando) modal.close();
}
modal.addEventListener("close", () => {
  if (focoAnterior?.isConnected) focoAnterior.focus();
});
modal.addEventListener("cancel", evento => { if (guardando) evento.preventDefault(); });
$("#cerrar").addEventListener("click", cerrarModal);

function botonera(existe, etiqueta) {
  return `<div class="pieditor">${existe ? '<button class="peligro" type="button" id="eliminar">Eliminar</button>' : ""}<button class="primario" type="submit">${etiqueta}</button></div>`;
}

function confirmar(titulo, explicacion, ejecutar) {
  $("#titulo-modal").textContent = titulo;
  formulario.innerHTML = `<form><p>${esc(explicacion)}</p><div class="pieditor"><button type="button" class="secundario" id="regresar">Volver</button><button class="peligro" type="submit">Confirmar</button></div></form>`;
  $("#regresar").onclick = cerrarModal;
  $("form", formulario).onsubmit = evento => { evento.preventDefault(); guardar(ejecutar); };
  $("#regresar").focus();
}


async function guardar(accion) {
  if (guardando) return;
  guardando = true;
  $("#error-modal").textContent = "";
  const botones = [...modal.querySelectorAll("button")];
  botones.forEach(b => { b.disabled = true; });
  try {
    await accion();
    await cargar();
    modal.close();
    aviso.textContent = "Cambios guardados.";
  } catch (error) { $("#error-modal").textContent = error.message; }
  finally {
    guardando = false;
    botones.forEach(b => { b.disabled = false; });
  }
}





/* ===== Imperia · Centro de mando: resumen con gráficas y control rápido ===== */
const DIA = 864e5;
const corto = new Intl.NumberFormat("es-CO", {notation: "compact", maximumFractionDigits: 1});
const colores = ["#c9a96b", "#8fb4d9", "#d98a7c", "#8fbf8a", "#b49ad9", "#e2b866", "#7fc8c0"];
const validos = () => datos.orders.filter(o => o.status !== "Cancelado");
const diaClave = d => { const x = new Date(d); return x.getFullYear() + "-" + (x.getMonth() + 1) + "-" + x.getDate(); };
function serie(dias) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const mapa = {};
  validos().forEach(o => { const k = diaClave(o.created); mapa[k] = (mapa[k] || 0) + o.total; });
  return Array.from({length: dias}, (_, i) => { const f = new Date(hoy.getTime() - (dias - 1 - i) * DIA); return {f, v: mapa[diaClave(f)] || 0}; });
}
const sumaEntre = (desde, hasta) => validos().filter(o => { const t = Date.now() - new Date(o.created); return t >= desde * DIA && t < hasta * DIA; }).reduce((s, o) => s + o.total, 0);
function leerMeta() { if (datos.meta) return Number(datos.meta); try { return Number(localStorage.getItem("imperia.meta")) || 6000000; } catch { return 6000000; } }
function spark(valores) {
  const max = Math.max(...valores, 1), w = 120, h = 40;
  const pts = valores.map((v, i) => [i * w / (valores.length - 1), h - 4 - v / max * (h - 8)]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a96b" stop-opacity=".35"/><stop offset="1" stop-color="#c9a96b" stop-opacity="0"/></linearGradient></defs><path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#c9a96b" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
}
function tendencia(a, b) {
  if (!b) return a ? '<b class="sube">Nuevo</b> frente a la semana anterior' : "Sin movimiento aún";
  const p = Math.round((a - b) / b * 100);
  return `<b class="${p >= 0 ? "sube" : "baja"}">${p >= 0 ? "▲" : "▼"} ${Math.abs(p)} %</b> vs. semana anterior`;
}
function graficaVentas(dias) {
  const s = serie(dias), W = 640, H = 230, P = {l: 8, r: 8, t: 16, b: 26};
  const max = Math.max(...s.map(x => x.v), 1) * 1.15;
  const x = i => P.l + i * (W - P.l - P.r) / (s.length - 1), y = v => H - P.b - v / max * (H - P.t - P.b);
  const pts = s.map((p, i) => [x(i), y(p.v)]);
  let d = "M" + pts[0][0] + " " + pts[0][1];
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], c = (x1 - x0) / 2; d += `C${x0 + c} ${y0} ${x1 - c} ${y1} ${x1} ${y1}`; }
  const guias = [0.25, 0.5, 0.75, 1].map(k => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(max / 1.15 * k)}" y2="${y(max / 1.15 * k)}" stroke="#2c2a25" stroke-dasharray="2 5"/><text x="${W - P.r}" y="${y(max / 1.15 * k) - 5}" text-anchor="end" fill="#6f685c" font-size="10">${corto.format(max / 1.15 * k)}</text>`).join("");
  const paso = Math.ceil(s.length / 7);
  const etiquetas = s.map((p, i) => i % paso === (s.length - 1) % paso ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" fill="#6f685c" font-size="10">${p.f.toLocaleDateString("es-CO", {day: "numeric", month: "short"})}</text>` : "").join("");
  return `<div class="grafica" id="g-ventas" data-pts='${JSON.stringify(s.map((p, i) => [x(i) / W, y(p.v) / H, p.v, p.f.toLocaleDateString("es-CO", {weekday: "long", day: "numeric", month: "long"})]))}'>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas por día de los últimos ${dias} días"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a96b" stop-opacity=".42"/><stop offset="1" stop-color="#c9a96b" stop-opacity="0"/></linearGradient><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#a9864c"/><stop offset=".5" stop-color="#f3e5c4"/><stop offset="1" stop-color="#c9a96b"/></linearGradient></defs>
    ${guias}<path d="${d}L${pts.at(-1)[0]} ${H - P.b}L${pts[0][0]} ${H - P.b}Z" fill="url(#ga)"/><path class="trazo" d="${d}" fill="none" stroke="url(#gl)" stroke-width="2.4" stroke-linecap="round" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1;animation:dibuja 1.6s cubic-bezier(.2,.7,.1,1) forwards"/>
    <line id="g-guia" y1="${P.t}" y2="${H - P.b}" stroke="#c9a96b55" opacity="0"/><circle id="g-punto" r="5" fill="#0c0c0b" stroke="#f0dcae" stroke-width="2" opacity="0"/>${etiquetas}</svg><div class="tip" id="g-tip"></div></div>`;
}
function dona() {
  const cats = Object.fromEntries(datos.categories.map(c => [c.id, c.name]));
  const prodCat = Object.fromEntries(datos.products.map(p => [p.id, p.category]));
  const acc = {};
  validos().forEach(o => o.items.forEach(i => { const c = cats[prodCat[i.id]] || "Otras"; acc[c] = (acc[c] || 0) + i.price * i.quantity; }));
  const filas = Object.entries(acc).sort((a, b) => b[1] - a[1]), total = filas.reduce((s, f) => s + f[1], 0) || 1;
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  const arcos = filas.map(([n, v], i) => { const l = v / total * C; const a = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${colores[i % colores.length]}" stroke-width="16" stroke-dasharray="${Math.max(l - 2, 0)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" data-cat="${esc(n)}" style="transition:stroke-width .2s"><title>${esc(n)}: ${precioCOP.format(v)}</title></circle>`; off += l; return a; }).join("");
  return `<div class="dona"><svg viewBox="0 0 140 140" aria-hidden="true">${arcos}<text x="70" y="66" text-anchor="middle" fill="#9a9284" font-size="9" letter-spacing="2">TOTAL</text><text x="70" y="84" text-anchor="middle" fill="#efe7d7" font-size="17" font-family="Italiana,serif">${corto.format(total)}</text></svg>
    <ul class="leyenda">${filas.map(([n, v], i) => `<li data-cat="${esc(n)}"><i style="background:${colores[i % colores.length]}"></i><span>${esc(n)}</span><span>${Math.round(v / total * 100)} %</span></li>`).join("") || '<li><span class="nota">Sin ventas todavía</span></li>'}</ul></div>`;
}
function topPiezas() {
  const acc = {};
  validos().forEach(o => o.items.forEach(i => { acc[i.id] = (acc[i.id] || 0) + i.quantity; }));
  const filas = Object.entries(acc).sort((a, b) => b[1] - a[1]).slice(0, 5), max = filas[0]?.[1] || 1;
  return `<ul class="top">${filas.map(([id, n], k) => { const p = datos.products.find(x => x.id === id); if (!p) return ""; return `<li><img src="${esc(p.image)}" alt=""><div><div class="nom">${esc(p.name)}</div><div class="barra"><i style="width:${n / max * 100}%;animation-delay:${k * .08}s"></i></div></div><div class="cant"><b>${n}</b>uds.</div></li>`; }).join("") || '<li class="nota">Las piezas más vendidas aparecerán aquí.</li>'}</ul>`;
}
function anilloMeta() {
  const hoy = new Date(), inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const mes = validos().filter(o => new Date(o.created) >= inicio).reduce((s, o) => s + o.total, 0);
  const meta = leerMeta(), p = Math.min(mes / meta, 1), R = 54, C = 2 * Math.PI * R;
  const faltan = Math.max(meta - mes, 0), diasRest = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() - hoy.getDate() + 1;
  return `<div class="meta"><svg viewBox="0 0 130 130" aria-hidden="true"><defs><linearGradient id="gm" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f3e5c4"/><stop offset="1" stop-color="#a9864c"/></linearGradient></defs><circle r="${R}" cx="65" cy="65" fill="none" stroke="#26241f" stroke-width="10"/><circle r="${R}" cx="65" cy="65" fill="none" stroke="url(#gm)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 65 65)" style="animation:anillo 1.6s .2s cubic-bezier(.2,.7,.1,1) forwards;--fin:${C * (1 - p)}"/><text x="65" y="72" text-anchor="middle" fill="#efe7d7" font-size="24" font-family="Italiana,serif">${Math.round(p * 100)}%</text></svg>
    <div><div class="cifra">${precioCOP.format(mes)}</div><p>de ${precioCOP.format(meta)} este mes.<br>${faltan ? `Faltan ${precioCOP.format(faltan)} en ${diasRest} días: unos <b style="color:var(--oro2)">${precioCOP.format(Math.ceil(faltan / diasRest))}</b> diarios.` : "Meta cumplida. ¡Excelente trabajo, equipo!"}</p><button class="secundario" data-accion="meta">Cambiar meta</button></div></div>`;
}
function resumen() {
  const s14 = serie(14).map(p => p.v), sem = sumaEntre(0, 7), ant = sumaEntre(7, 14);
  const pend = datos.orders.filter(o => ["Recibido", "En preparación"].includes(o.status)).length;
  const v = validos(), ticket = v.length ? Math.round(v.reduce((s, o) => s + o.total, 0) / v.length) : 0;
  const valorInv = datos.products.reduce((s, p) => s + p.price * p.stock, 0), uds = datos.products.reduce((s, p) => s + p.stock, 0);
  const bajos = datos.products.filter(p => p.active && !p.encargo && p.stock <= 1).sort((a, b) => a.stock - b.stock);
  return `<div class="kpis">
    <div class="kpi"><small>Ventas · 7 días</small><strong>${precioCOP.format(sem)}</strong><div class="tend">${tendencia(sem, ant)}</div>${spark(s14)}</div>
    <div class="kpi"><small>Pedidos por atender</small><strong>${pend}</strong><div class="tend">${pend ? '<a href="#" data-accion="ir" data-id="pedidos" style="color:var(--oro2)">Atender ahora →</a>' : "Todo al día"}</div></div>
    <div class="kpi"><small>Ticket promedio</small><strong>${precioCOP.format(ticket)}</strong><div class="tend">${v.length} pedidos válidos</div></div>
    <div class="kpi"><small>Valor en vitrina</small><strong>${precioCOP.format(valorInv)}</strong><div class="tend">${uds} unidades · ${datos.products.filter(p => p.active).length} piezas visibles</div></div></div>
  <div class="rejilla-r">
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Ventas por día</h3><p class="nota">Pasa el cursor sobre la línea para ver cada día</p></div><div class="rango">${[7, 14, 30].map(d => `<button data-accion="rango" data-id="${d}" aria-pressed="${d === rangoDias}">${d} d</button>`).join("")}</div></div>${graficaVentas(rangoDias)}</div>
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Meta del mes</h3><p class="nota">Cada venta suma al anillo</p></div></div>${anilloMeta()}</div>
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Ventas por categoría</h3><p class="nota">Participación en ingresos</p></div></div>${dona()}</div>
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Las favoritas</h3><p class="nota">Piezas más vendidas</p></div></div>${topPiezas()}</div>
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Alertas de inventario</h3><p class="nota">Reponer con un toque</p></div></div>${bajos.length ? `<ul class="alertas">${bajos.slice(0, 5).map(p => `<li><img src="${esc(p.image)}" alt=""><div><strong style="font-size:14px">${esc(p.name)}</strong><div class="estado ${p.stock ? "bajo" : "cero"}">${p.stock ? `Quedan ${p.stock}` : "Agotada"}</div></div>${controlStock(p)}</li>`).join("")}</ul>${bajos.length > 5 ? `<p class="nota">Y ${bajos.length - 5} piezas más con una unidad o menos.</p>` : ""}` : '<p class="ok">Todo el inventario está sano.</p>'}</div>
    <div class="tarjeta"><div class="tarjeta-cab"><div><h3>Últimos pedidos</h3><p class="nota">En tiempo real desde la tienda</p></div><button class="secundario" data-accion="ir" data-id="pedidos">Ver todos</button></div><ul class="ultimos">${datos.orders.slice(0, 5).map(o => `<li><span>${esc(o.name)}</span><strong>${precioCOP.format(o.total)}</strong><span class="q">${esc(o.reference)} · ${esc(fechaLocal.format(new Date(o.created)))}</span><span><span class="chip ${esc(o.status.split(" ")[0])}">${esc(o.status)}</span></span></li>`).join("") || '<li class="nota">Aún no hay pedidos.</li>'}</ul></div>
  </div>`;
}
function controlStock(p) {
  return `<span class="stockctl ${p.stock ? (p.stock <= 2 ? "bajo" : "") : "cero"}"><button data-accion="stock" data-id="${esc(p.id)}" data-delta="-1" aria-label="Restar una unidad de ${esc(p.name)}" ${p.stock ? "" : "disabled"}>−</button><output>${p.stock}</output><button data-accion="stock" data-id="${esc(p.id)}" data-delta="1" aria-label="Sumar una unidad de ${esc(p.name)}">+</button></span>`;
}
function interruptor(p) {
  return `<button class="interruptor" data-accion="visible" data-id="${esc(p.id)}" aria-pressed="${p.active}" aria-label="Mostrar ${esc(p.name)} en la tienda"><i></i>${p.active ? "Visible" : "Oculta"}</button>`;
}
let temporizador;
function avisar(texto) { aviso.textContent = texto; clearTimeout(temporizador); temporizador = setTimeout(() => { aviso.textContent = ""; }, 2600); }
function activarGrafica() {
  const g = document.getElementById("g-ventas"); if (!g) return;
  const pts = JSON.parse(g.dataset.pts), svg = g.querySelector("svg"), tip = g.querySelector(".tip"), guia = svg.querySelector("#g-guia"), punto = svg.querySelector("#g-punto");
  const vb = svg.viewBox.baseVal;
  const mover = ev => {
    const r = svg.getBoundingClientRect(), x = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
    let k = 0; pts.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(pts[k][0] - x)) k = i; });
    const [px, py, v, f] = pts[k];
    guia.setAttribute("x1", px * vb.width); guia.setAttribute("x2", px * vb.width); guia.setAttribute("opacity", 1);
    punto.setAttribute("cx", px * vb.width); punto.setAttribute("cy", py * vb.height); punto.setAttribute("opacity", 1);
    tip.innerHTML = `<b>${precioCOP.format(v)}</b>${f}`; tip.style.left = px * 100 + "%"; tip.style.top = py * r.height + "px"; tip.style.opacity = 1;
  };
  const salir = () => { tip.style.opacity = 0; guia.setAttribute("opacity", 0); punto.setAttribute("opacity", 0); };
  svg.addEventListener("pointermove", mover); svg.addEventListener("pointerleave", salir); svg.addEventListener("touchmove", mover, {passive: true});
  document.querySelectorAll(".leyenda li[data-cat]").forEach(li => {
    const arco = () => document.querySelector(`.dona circle[data-cat="${CSS.escape(li.dataset.cat)}"]`);
    li.addEventListener("mouseenter", () => { const a = arco(); if (a) a.setAttribute("stroke-width", 22); });
    li.addEventListener("mouseleave", () => { const a = arco(); if (a) a.setAttribute("stroke-width", 16); });
  });
}
function cabecera() {
  const h = new Date().getHours(), saludo = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  $("#fecha-hoy").textContent = new Date().toLocaleDateString("es-CO", {weekday: "long", day: "numeric", month: "long"});
  $("#saludo-titulo").innerHTML = window.imperiaNombre ? `${saludo}, <em>${esc(window.imperiaNombre)}.</em>` : `${saludo}, equipo <em>Imperia.</em>`;
  const pend = datos.orders.filter(o => o.status === "Recibido").length, hoy = validos().filter(o => diaClave(o.created) === diaClave(new Date()));
  $("#saludo-sub").textContent = (hoy.length ? `Hoy van ${hoy.length} pedido(s) por ${precioCOP.format(hoy.reduce((s, o) => s + o.total, 0))}. ` : "Hoy es un gran día para vender. ") + (pend ? `Tienes ${pend} pedido(s) nuevo(s) esperando.` : "No hay pedidos nuevos pendientes.");
  const b = document.querySelector('[data-vista="pedidos"]'), n = datos.orders.filter(o => ["Recibido", "En preparación"].includes(o.status)).length;
  b.innerHTML = "Pedidos" + (n ? `<span class="badge">${n}</span>` : "");
}
const estiloAnim = document.createElement("style");
estiloAnim.textContent = "@keyframes dibuja{to{stroke-dashoffset:0}}@keyframes anillo{to{stroke-dashoffset:var(--fin)}}";
document.head.append(estiloAnim);

contenido.addEventListener("input", evento => {
  if (evento.target.id === "busqueda") { filtro = evento.target.value; $("#piezas").innerHTML = listaPiezas(); }
});
contenido.addEventListener("click", async evento => {
  const boton = evento.target.closest("[data-accion]");
  if (!boton) return;
  aviso.textContent = "";
  const id = boton.dataset.id;
  if (boton.dataset.accion === "producto") return producto(datos.products.find(p => p.id === id));
  if (boton.dataset.accion === "categoria") return categoria(datos.categories.find(c => c.id === id));
  const accion = boton.dataset.accion;
  if (accion === "ir") { evento.preventDefault(); vista = id; mostrar(); scrollTo({top: 0, behavior: "smooth"}); return; }
  if (accion === "rango") { rangoDias = Number(id); mostrar(); return; }
  if (accion === "fped") { filtroPedidos = id; mostrar(); return; }
  if (accion === "stock" || accion === "visible") {
    if (accion === "stock") return void ajustarStock(id, Number(boton.dataset.delta), boton);
    const p = datos.products.find(x => x.id === id); if (!p) return;
    boton.disabled = true;
    return mudar(d => { const x = d.products.find(q => q.id === id); if (x) { x.active = !p.active; x.version = (x.version || 1) + 1; } }, p.active ? `${p.name} quedó oculta en la tienda.` : `${p.name} ya se ve en la tienda.`);
  }
  if (accion === "meta") {
    abrirModal("Meta del mes", `<form><label>Meta de ventas en COP<input name="meta" type="number" min="100000" step="100000" required value="${leerMeta()}"></label><p class="nota">${window.imperiaNombre ? "La ven todos los perfiles." : "Se guarda en este equipo."} El anillo muestra el avance del mes.</p><div class="pieditor"><button class="primario" type="submit">Guardar meta</button></div></form>`);
    $("form", formulario).onsubmit = async e => { e.preventDefault(); const valor = e.target.elements.meta.value; try { localStorage.setItem("imperia.meta", valor); } catch {} try { await api("/api/admin/meta", {meta: Number(valor)}); await cargar(); } catch {} modal.close(); mostrar(); avisar("Meta actualizada. ¡A por ella!"); };
    return;
  }
});
document.querySelectorAll("[data-vista]").forEach(b => b.addEventListener("click", () => {
  if (window.imperiaSinGuardar && b.dataset.vista !== vista) { avisar("Primero publica los cambios de Mi página, o toca Actualizar datos para descartarlos."); return; }
  vista = b.dataset.vista;
  aviso.textContent = "";
  mostrar();
}));
$("#recargar").addEventListener("click", async () => {
  try { await cargar(); aviso.textContent = "Datos actualizados."; } catch (error) { aviso.textContent = error.message; }
});

/* ===== Control total: piezas, pedidos, página, perfiles y respaldo ===== */
const IMP = () => window.imperia;
const esDueno = () => datos._rol !== "equipo";
const nuevoId = t => (t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item") + "-" + Math.random().toString(16).slice(2, 7);
const MOSTRARIO = {"anillos-dama": "Mano de mujer", "anillos-hombre": "Mano de hombre", aretes: "Oreja", cadenas: "Cuello"};
const seleccion = new Set();
let filtroCat = "", panelPerfiles = null, panelCopias = null;
async function mudar(cambio, mensaje) {
  try { await IMP().mutar(cambio); await cargar(); if (mensaje) avisar(mensaje); return true; }
  catch (e) { avisar(e.message); return false; }
}
const activo = o => o.status !== "Cancelado";
/* Mueve unidades del inventario según lo que cambió entre dos versiones de un pedido. */
function ajustarUnidades(d, antes, despues) {
  const suma = {};
  if (antes && activo(antes)) antes.items.forEach(i => { suma[i.id] = (suma[i.id] || 0) + i.quantity; });
  if (despues && activo(despues)) despues.items.forEach(i => { suma[i.id] = (suma[i.id] || 0) - i.quantity; });
  for (const [id, n] of Object.entries(suma)) {
    const p = d.products.find(x => x.id === id);
    if (!p || p.encargo || !n) continue;
    if (p.stock + n < 0) return `Solo quedan ${p.stock} unidad(es) de ${p.name}.`;
  }
  for (const [id, n] of Object.entries(suma)) {
    const p = d.products.find(x => x.id === id);
    if (p && !p.encargo && n) { p.stock += n; p.version = (p.version || 1) + 1; }
  }
}
const papelera = d => { d.papelera = d.papelera || {}; d.papelera.products = d.papelera.products || []; d.papelera.orders = d.papelera.orders || []; return d.papelera; };
function botarPiezas(d, ids) {
  const t = papelera(d), fecha = new Date().toISOString();
  d.products.filter(p => ids.has(p.id)).forEach(p => t.products.unshift({...p, borrado: fecha}));
  t.products = t.products.slice(0, 200);
  d.products = d.products.filter(p => !ids.has(p.id));
}

/* ---------- inventario ---------- */
function filtradas() {
  const buscar = filtro.trim().toLocaleLowerCase("es"), cats = Object.fromEntries(datos.categories.map(c => [c.id, c.name]));
  return datos.products.filter(p => (!filtroCat || (filtroCat === "_ocultas" ? !p.active : filtroCat === "_sinprecio" ? p.active && !p.price : filtroCat === "_agotadas" ? !p.stock && !p.encargo : p.category === filtroCat))
    && (p.name + " " + (cats[p.category] || "") + " " + (p.etiqueta || "")).toLocaleLowerCase("es").includes(buscar));
}
function vistaInventario() {
  const op = (v, t) => `<option value="${esc(v)}"${v === filtroCat ? " selected" : ""}>${esc(t)}</option>`;
  return `<div class="herramientas"><h2>Inventario</h2>${esDueno() ? '<button class="primario" data-accion="producto">Nueva pieza</button>' : ""}</div>
    <div class="buscador"><label>Buscar<input id="busqueda" type="search" value="${esc(filtro)}"></label>
    <label>Mostrar<select id="filtro-cat">${op("", "Todas las piezas")}${datos.categories.map(c => op(c.id, c.name)).join("")}${op("_sinprecio", "Sin precio")}${op("_agotadas", "Agotadas")}${op("_ocultas", "Ocultas en la tienda")}</select></label></div>
    <div id="lote"></div><div id="piezas" class="inventario">${listaPiezas()}</div>`;
}
function listaPiezas() {
  const lista = filtradas(), cats = Object.fromEntries(datos.categories.map(c => [c.id, c.name])), d = esDueno();
  if (!lista.length) return '<p class="vacio">Ninguna pieza coincide.</p>';
  return lista.map((p, i) => `<div class="fila-pieza${p.active ? "" : " oculta"}">
    ${d ? `<label class="marca-lote"><input type="checkbox" data-sel="${esc(p.id)}" ${seleccion.has(p.id) ? "checked" : ""} aria-label="Seleccionar ${esc(p.name)}"></label>` : "<span></span>"}
    <img src="${esc(p.image)}" alt="" loading="lazy">
    <div class="quien"><strong>${esc(p.name)}</strong><small>${esc(cats[p.category] || "Sin categoría")}${p.etiqueta ? " · " + esc(p.etiqueta) : ""}${p.puesto ? " · con foto puesta" : ""}</small></div>
    ${d ? `<button class="precio-rapido" data-accion="precio" data-id="${esc(p.id)}" aria-label="Cambiar precio de ${esc(p.name)}">${p.price ? precioCOP.format(p.price) : "Poner precio"}</button>` : `<span class="precio-rapido">${p.price ? precioCOP.format(p.price) : "A consultar"}</span>`}
    <div class="controles">${p.encargo ? '<span class="nota">Por encargo</span>' : controlStock(p)}${d ? interruptor(p) : ""}
    ${d ? `<span class="orden-fila"><button data-accion="subir" data-id="${esc(p.id)}" aria-label="Subir ${esc(p.name)}" ${i ? "" : "disabled"}>↑</button><button data-accion="bajar" data-id="${esc(p.id)}" aria-label="Bajar ${esc(p.name)}" ${i < lista.length - 1 ? "" : "disabled"}>↓</button></span><button class="secundario" data-accion="producto" data-id="${esc(p.id)}" aria-label="Editar ${esc(p.name)}">Editar</button>` : ""}</div></div>`).join("");
}
function barraLote() {
  const caja = $("#lote"); if (!caja) return;
  [...seleccion].forEach(id => { if (!datos.products.some(p => p.id === id)) seleccion.delete(id); });
  if (!esDueno()) return;
  const n = seleccion.size;
  caja.innerHTML = `<div class="lote"><button class="secundario" data-accion="lote-todas">${n ? "Quitar selección" : "Seleccionar todas"}</button>${n ? `<strong>${n} seleccionada${n > 1 ? "s" : ""}</strong>
    <button class="secundario" data-accion="lote" data-id="precio">Precio</button><button class="secundario" data-accion="lote" data-id="unidades">Unidades</button><button class="secundario" data-accion="lote" data-id="categoria">Categoría</button><button class="secundario" data-accion="lote" data-id="etiqueta">Etiqueta</button>
    <button class="secundario" data-accion="lote" data-id="mostrar">Mostrar</button><button class="secundario" data-accion="lote" data-id="ocultar">Ocultar</button><button class="peligro" data-accion="lote" data-id="eliminar">Eliminar</button>` : '<span class="nota">Marca varias piezas para cambiarlas al tiempo.</span>'}</div>`;
}
function enLote(tipo) {
  const ids = new Set(seleccion), n = ids.size;
  const cada = f => d => { d.products.forEach(p => { if (ids.has(p.id)) { f(p); p.version = (p.version || 1) + 1; } }); };
  if (tipo === "mostrar" || tipo === "ocultar") return mudar(cada(p => { p.active = tipo === "mostrar"; }), `${n} pieza(s) ${tipo === "mostrar" ? "visibles" : "ocultas"}.`);
  if (tipo === "eliminar") { abrirModal("", ""); return confirmar("Eliminar piezas", `Se quitarán ${n} pieza(s) de la tienda. Quedan en la papelera por si las necesitas.`, () => IMP().mutar(d => botarPiezas(d, ids)).then(() => seleccion.clear())); }
  const campos = {
    precio: ["Cambiar precio", `<label>Qué hacer<select name="modo"><option value="fijo">Poner este precio</option><option value="sube">Subir este porcentaje</option><option value="baja">Bajar este porcentaje</option></select></label><label>Valor<input name="v" type="number" min="0" step="1" required></label><p class="nota">Con 0 en precio, la pieza sale como «Precio a consultar». Los porcentajes se redondean a mil pesos.</p>`],
    unidades: ["Cambiar unidades", '<label>Unidades de cada pieza<input name="v" type="number" min="0" max="99999" step="1" required></label><label class="check"><input type="checkbox" name="encargo"> Vender por encargo, sin límite de unidades</label>'],
    categoria: ["Mover a otra categoría", `<label>Categoría<select name="v">${datos.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></label>`],
    etiqueta: ["Poner etiqueta", '<label>Etiqueta<input name="v" maxlength="18" placeholder="Nuevo, Oferta, Últimas"></label><p class="nota">Déjala vacía para quitarla.</p>']}[tipo];
  abrirModal(campos[0], `<form><p>${n} pieza(s) seleccionadas.</p>${campos[1]}<div class="pieditor"><button class="primario" type="submit">Aplicar</button></div></form>`);
  $("form", formulario).onsubmit = e => {
    e.preventDefault(); const f = e.target.elements, v = f.v.value;
    guardar(() => IMP().mutar(cada(p => {
      if (tipo === "precio") p.price = f.modo.value === "fijo" ? Math.round(Number(v)) : Math.max(0, Math.round(p.price * (1 + (f.modo.value === "sube" ? 1 : -1) * Number(v) / 100) / 1000) * 1000);
      if (tipo === "unidades") { p.stock = Math.round(Number(v)); p.encargo = f.encargo.checked; }
      if (tipo === "categoria") p.category = v;
      if (tipo === "etiqueta") p.etiqueta = v.trim();
    })));
  };
}
function mover(id, paso) {
  const lista = filtradas(), vecino = lista[lista.findIndex(p => p.id === id) + paso]; if (!vecino) return;
  mudar(d => { const a = d.products.findIndex(p => p.id === id); if (a < 0) return; const [x] = d.products.splice(a, 1); const b = d.products.findIndex(p => p.id === vecino.id); d.products.splice(paso < 0 ? b : b + 1, 0, x); });
}
function campoFoto(nombre, titulo, valor, nota, quitar) {
  return `<div class="foto-label"><img data-mini="${nombre}" ${valor ? `src="${esc(valor)}"` : "hidden"} alt=""><label>${titulo}<input type="file" accept="image/*" name="${nombre}"><span class="nota">${nota}</span></label>${quitar && valor ? `<label class="check"><input type="checkbox" name="quitar_${nombre}"> Quitar</label>` : ""}</div>`;
}
function vistaPrevia(form) {
  form.querySelectorAll("input[type=file]").forEach(c => c.addEventListener("change", () => {
    const img = form.querySelector(`[data-mini="${c.name}"]`), a = c.files[0]; if (!a) return;
    if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
    img.dataset.url = img.src = URL.createObjectURL(a); img.hidden = false;
  }));
}
function producto(p) {
  if (!datos.categories.length) { avisar("Crea una categoría antes de agregar piezas."); vista = "categorias"; mostrar(); return; }
  abrirModal(p ? "Editar pieza" : "Nueva pieza", `<form><label>Nombre<input required maxlength="120" name="nombre" value="${esc(p?.name)}"></label>
    <label>Categoría<select name="categoria">${datos.categories.map(c => `<option value="${esc(c.id)}"${c.id === (p?.category || filtroCat) ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
    <div class="pareja"><label>Precio en COP<input required type="number" inputmode="numeric" name="precio" min="0" max="1000000000000" step="1" value="${p?.price ?? 0}"></label>
    <label>Precio anterior<input type="number" inputmode="numeric" name="antes" min="0" max="1000000000000" step="1" value="${p?.antes || ""}"></label></div>
    <p class="nota">Con precio 0 sale «Precio a consultar». El precio anterior aparece tachado, para mostrar una rebaja.</p>
    <div class="pareja"><label>Unidades<input required type="number" inputmode="numeric" name="stock" min="0" max="99999" step="1" value="${p?.stock ?? 1}"></label>
    <label>Etiqueta<input name="etiqueta" maxlength="18" placeholder="Nuevo, Oferta" value="${esc(p?.etiqueta)}"></label></div>
    <label class="check"><input type="checkbox" name="encargo" ${p?.encargo ? "checked" : ""}> Vender por encargo, sin límite de unidades</label>
    <label>Descripción<textarea name="descripcion" rows="3" maxlength="1800">${esc(p?.description)}</textarea></label>
    ${campoFoto("foto", "Foto de la joya", p?.image, "Desde el celular o el computador.")}
    ${campoFoto("puesto", "Foto puesta", p?.puesto, "Opcional. Con ella la joya entra al mostrario.", true)}
    <label class="check"><input type="checkbox" name="activo" ${(p?.active ?? true) ? "checked" : ""}> Mostrar en la tienda</label>
    <div class="pieditor">${p ? '<button class="peligro" type="button" id="eliminar">Eliminar</button><button class="secundario" type="button" id="duplicar">Duplicar</button>' : ""}<button class="primario" type="submit">Guardar pieza</button></div></form>`);
  const form = $("form", formulario), f = form.elements; vistaPrevia(form);
  const subidas = {};
  form.onsubmit = e => {
    e.preventDefault();
    guardar(async () => {
      for (const k of ["foto", "puesto"]) { const a = f[k].files[0]; if (a && subidas[k]?.a !== a) subidas[k] = {a, url: await IMP().subirFoto(a)}; }
      if (!p && !subidas.foto) throw new Error("Agrega la foto de la joya.");
      await IMP().mutar(d => {
        let x = p && d.products.find(q => q.id === p.id);
        if (p && !x) return "Otro perfil eliminó esta pieza.";
        if (!x) { x = {id: nuevoId(f.nombre.value), version: 0}; d.products.unshift(x); }
        const nombre = f.nombre.value.trim(); if (!nombre) return "Escribe un nombre.";
        Object.assign(x, {name: nombre, category: f.categoria.value, price: f.precio.valueAsNumber || 0, antes: f.antes.valueAsNumber || 0, stock: f.stock.valueAsNumber || 0,
          etiqueta: f.etiqueta.value.trim(), encargo: f.encargo.checked, description: f.descripcion.value.trim(), active: f.activo.checked, version: (x.version || 0) + 1});
        if (subidas.foto) x.image = subidas.foto.url;
        if (subidas.puesto) x.puesto = subidas.puesto.url; else if (f.quitar_puesto?.checked) delete x.puesto;
      });
    });
  };
  if (!p) return;
  $("#eliminar").onclick = () => confirmar("Eliminar pieza", `«${p.name}» saldrá de la tienda. Queda en la papelera por si la necesitas.`, () => IMP().mutar(d => botarPiezas(d, new Set([p.id]))));
  $("#duplicar").onclick = () => guardar(() => IMP().mutar(d => { const i = d.products.findIndex(q => q.id === p.id); if (i < 0) return "La pieza ya no existe."; const nombre = d.products[i].name + " (copia)"; d.products.splice(i + 1, 0, {...d.products[i], id: nuevoId(nombre), name: nombre, active: false, version: 1}); }));
}
function precioRapido(p) {
  abrirModal(p.name, `<form><label>Precio en COP<input name="v" type="number" inputmode="numeric" min="0" step="1" required value="${p.price || ""}"></label><p class="nota">Escribe 0 para que salga «Precio a consultar».</p><div class="pieditor"><button class="primario" type="submit">Guardar precio</button></div></form>`);
  $("form", formulario).onsubmit = e => { e.preventDefault(); const v = e.target.elements.v.valueAsNumber; guardar(() => IMP().mutar(d => { const x = d.products.find(q => q.id === p.id); if (!x) return "La pieza ya no existe."; x.price = v; x.version = (x.version || 1) + 1; })); };
}

/* ---------- categorías ---------- */
function vistaCategorias() {
  return encabezado("Categorías", "categoria", "Nueva categoría") + (datos.categories.map((c, i) => `<div class="cat-fila"><div><strong>${esc(c.name)}</strong><p>${datos.products.filter(p => p.category === c.id).length} piezas${c.oculta ? " · oculta en la tienda" : ""}${(c.mostrario ?? MOSTRARIO[c.id]) ? " · en el mostrario como «" + esc(c.mostrario ?? MOSTRARIO[c.id]) + "»" : ""}</p></div>
    <span class="orden-fila"><button data-accion="cat-mover" data-id="${esc(c.id)}" data-delta="-1" aria-label="Subir ${esc(c.name)}" ${i ? "" : "disabled"}>↑</button><button data-accion="cat-mover" data-id="${esc(c.id)}" data-delta="1" aria-label="Bajar ${esc(c.name)}" ${i < datos.categories.length - 1 ? "" : "disabled"}>↓</button><button class="secundario" data-accion="categoria" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.name)}">Editar</button></span></div>`).join("") || '<p class="vacio">Crea una categoría para organizar tus piezas.</p>');
}
function categoria(c) {
  abrirModal(c ? "Editar categoría" : "Nueva categoría", `<form><label>Nombre<input name="nombre" required maxlength="60" value="${esc(c?.name)}"></label>
    <label>Nombre en el mostrario<input name="mostrario" maxlength="24" placeholder="Por ejemplo, Muñeca" value="${esc(c ? c.mostrario ?? MOSTRARIO[c.id] : "")}"></label><p class="nota">El mostrario enseña las joyas con foto puesta. Vacío: esta categoría no aparece allí.</p>
    <label class="check"><input type="checkbox" name="oculta" ${c?.oculta ? "checked" : ""}> Ocultar esta categoría y sus piezas en la tienda</label>${botonera(c, "Guardar categoría")}</form>`);
  const form = $("form", formulario);
  form.onsubmit = e => { e.preventDefault(); const f = form.elements; guardar(() => IMP().mutar(d => {
    const nombre = f.nombre.value.trim(); if (!nombre) return "Escribe un nombre.";
    let x = c && d.categories.find(q => q.id === c.id); if (!x) { x = {id: nuevoId(nombre)}; d.categories.push(x); }
    Object.assign(x, {name: nombre, mostrario: f.mostrario.value.trim(), oculta: f.oculta.checked, version: (x.version || 0) + 1});
  })); };
  if (c) $("#eliminar").onclick = () => {
    const n = datos.products.filter(p => p.category === c.id).length, otras = datos.categories.filter(x => x.id !== c.id);
    if (n && !otras.length) { $("#error-modal").textContent = "Crea otra categoría para mover estas piezas."; return; }
    formulario.innerHTML = `<form><p>Se eliminará la categoría «${esc(c.name)}».</p>${n ? `<label>Mover sus ${n} pieza(s) a<select name="destino">${otras.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select></label>` : ""}<div class="pieditor"><button class="peligro" type="submit">Eliminar categoría</button></div></form>`;
    $("form", formulario).onsubmit = e => { e.preventDefault(); const destino = e.target.elements.destino?.value; guardar(() => IMP().mutar(d => {
      if (!destino && d.products.some(p => p.category === c.id)) return "Esta categoría ahora tiene piezas. Vuelve a intentarlo.";
      d.products.forEach(p => { if (p.category === c.id) p.category = destino; }); d.categories = d.categories.filter(x => x.id !== c.id); })); };
  };
}

/* ---------- pedidos ---------- */
const telefono = t => { const n = String(t || "").replace(/\D/g, ""); return n.length === 10 ? "57" + n : n.length > 10 && n.length < 15 ? n : ""; };
function pedidos() {
  const grupos = {Activos: o => ["Recibido", "En preparación"].includes(o.status), Todos: () => true, Entregado: o => o.status === "Entregado", Cancelado: o => o.status === "Cancelado"};
  const nombres = {Activos: "Por atender", Todos: "Todos", Entregado: "Entregados", Cancelado: "Cancelados"};
  return `<div class="filtro-pedidos">${Object.keys(grupos).map(g => `<button data-accion="fped" data-id="${g}" aria-pressed="${g === filtroPedidos}">${nombres[g]} · ${datos.orders.filter(grupos[g]).length}</button>`).join("")}</div>` +
    (datos.orders.filter(grupos[filtroPedidos]).map(p => { const w = telefono(p.contact); return `<article class="pedido"><div class="pedido-cab"><div><h3>${esc(p.name || p.reference)}</h3><p class="fecha">${esc(p.reference)} · ${esc(fechaLocal.format(new Date(p.created)))}</p></div><div><strong style="font:400 22px var(--serif)">${p.total ? precioCOP.format(p.total) : "Por definir"}</strong><p><span class="chip ${esc(p.status.split(" ")[0])}">${esc(p.status)}</span></p></div></div>
      <ul>${p.items.map(i => `<li>${i.quantity} × ${esc(i.name)} · ${i.price ? precioCOP.format(i.price * i.quantity) : "precio por definir"}</li>`).join("")}</ul>
      <p class="contacto">${esc(p.contact)}${p.nota ? "<br>" + esc(p.nota) : ""}</p>
      <div class="acciones-pedido"><label>Estado<select data-estado="${esc(p.reference)}">${estados.map(e => `<option${e === p.status ? " selected" : ""}>${esc(e)}</option>`).join("")}</select></label>
      ${w ? `<a class="secundario" target="_blank" rel="noopener" href="https://wa.me/${w}?text=${encodeURIComponent(`Hola ${p.name}, te escribimos de Imperia Jewelry por tu pedido ${p.reference}.`)}">WhatsApp</a>` : ""}<button class="secundario" data-accion="pedido" data-id="${esc(p.reference)}">Editar</button></div></article>`; }).join("") || '<p class="vacio">No hay pedidos en este grupo.</p>');
}
function editarPedido(o) {
  const lineas = o ? o.items.map(i => ({...i})) : [];
  abrirModal(o ? "Editar pedido" : "Nuevo pedido", `<form><div class="pareja"><label>Cliente<input name="nombre" required maxlength="120" value="${esc(o?.name)}"></label><label>Correo o teléfono<input name="contacto" maxlength="180" value="${esc(o?.contact)}"></label></div>
    <div id="lineas"></div><label>Agregar una joya<select id="sumar"><option value="">Elige una pieza</option>${datos.products.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></label>
    <label>Estado<select name="estado">${estados.map(e => `<option${e === (o?.status || "Recibido") ? " selected" : ""}>${esc(e)}</option>`).join("")}</select></label>
    <label>Nota interna<textarea name="nota" rows="2" maxlength="600">${esc(o?.nota)}</textarea></label><p class="total-pedido"></p>${botonera(o && esDueno(), "Guardar pedido")}</form>`);
  const form = $("form", formulario);
  const suma = () => { $(".total-pedido", form).textContent = "Total: " + precioCOP.format(lineas.reduce((s, i) => s + i.price * i.quantity, 0)); };
  const pinta = () => { $("#lineas").innerHTML = lineas.map((i, k) => `<div class="linea"><span>${esc(i.name)}</span><label>Cantidad<input type="number" min="1" max="999" required data-k="${k}" data-c="quantity" value="${i.quantity}"></label><label>Precio c/u<input type="number" min="0" required data-k="${k}" data-c="price" value="${i.price}"></label><button type="button" class="peligro" data-quita="${k}" aria-label="Quitar ${esc(i.name)}">Quitar</button></div>`).join("") || '<p class="nota">Agrega al menos una joya.</p>'; suma(); };
  pinta();
  $("#lineas").oninput = e => { const t = e.target; if (t.dataset.c) { lineas[t.dataset.k][t.dataset.c] = Math.max(0, Math.round(Number(t.value) || 0)); suma(); } };
  $("#lineas").onclick = e => { const k = e.target.dataset.quita; if (k !== undefined) { lineas.splice(k, 1); pinta(); } };
  $("#sumar").onchange = e => { const p = datos.products.find(x => x.id === e.target.value); e.target.value = ""; if (!p) return; const y = lineas.find(i => i.id === p.id); if (y) y.quantity++; else lineas.push({id: p.id, name: p.name, price: p.price, quantity: 1}); pinta(); };
  form.onsubmit = e => { e.preventDefault(); const f = form.elements; guardar(async () => {
    if (!lineas.length) throw new Error("Agrega al menos una joya.");
    await IMP().mutar(d => {
      const antes = o && d.orders.find(x => x.reference === o.reference); if (o && !antes) return "Otro perfil eliminó este pedido.";
      const n = {...(antes || {reference: "IMP-" + Math.random().toString(16).slice(2, 7).toUpperCase(), created: new Date().toISOString()}), name: f.nombre.value.trim(), contact: f.contacto.value.trim(), nota: f.nota.value.trim(), status: f.estado.value, items: lineas.map(i => ({...i})), total: lineas.reduce((s, i) => s + i.price * i.quantity, 0)};
      const error = ajustarUnidades(d, antes, n); if (error) return error;
      if (antes) Object.assign(antes, n); else d.orders.unshift(n);
    }); }); };
  const borrar = $("#eliminar", form); if (borrar) borrar.onclick = () => confirmar("Eliminar pedido", `El pedido de ${o.name} irá a la papelera.${["Recibido", "En preparación"].includes(o.status) ? " Sus unidades vuelven al inventario." : ""}`, () => IMP().mutar(d => {
    const i = d.orders.findIndex(x => x.reference === o.reference); if (i < 0) return;
    const [x] = d.orders.splice(i, 1), devuelve = ["Recibido", "En preparación"].includes(x.status);
    if (devuelve) ajustarUnidades(d, x, null);
    const t = papelera(d); t.orders.unshift({...x, borrado: new Date().toISOString(), devuelto: devuelve}); t.orders = t.orders.slice(0, 200);
  }));
}
function cambiarEstado(ref, nuevo) {
  return mudar(d => { const o = d.orders.find(x => x.reference === ref); if (!o) return "El pedido ya no existe."; const n = {...o, status: nuevo}, error = ajustarUnidades(d, o, n); if (error) return error; o.status = nuevo; }, `Pedido ${ref}: ${nuevo}.`);
}

/* ---------- mi página ---------- */
const CAMPOS = [
  ["Aviso superior", "Una franja arriba de la tienda. Vacía, no aparece.", [["aviso", "Aviso", "", 90]]],
  ["Portada", "", [["portada1", "Primera línea", "Un legado", 24], ["portada2", "Segunda línea", "hecho para", 24], ["portada3", "Tercera línea, en dorado", "brillar.", 24], ["portada_boton", "Texto del botón", "Ver las joyas puestas", 30]]],
  ["Mostrario", "", [["mostrario_titulo", "Título", "Mírala puesta.", 40], ["mostrario_guia", "Texto", "Elige una joya de la bandeja y mira cómo se ve al usarla.", 160]]],
  ["Colección", "", [["coleccion_titulo", "Título", "La colección.", 40]]],
  ["Manifiesto", "", [["manifiesto1", "Frase, primera línea", "Una joya no se usa.", 50], ["manifiesto2", "Frase, segunda línea", "Se hereda.", 50],
    ["pilar1", "Punto 1", "Diseño con carácter", 40], ["pilar1_texto", "Texto 1", "Piezas elegidas para acompañar los momentos que se recuerdan.", 160], ["pilar2", "Punto 2", "Acabados que perduran", 40], ["pilar2_texto", "Texto 2", "Detalle, brillo y forma pensados para durar en el tiempo.", 160], ["pilar3", "Punto 3", "Atención uno a uno", 40], ["pilar3_texto", "Texto 3", "Te asesoramos para encontrar la pieza exacta, o el regalo perfecto.", 160]]],
  ["La casa", "", [["casa_titulo", "Título", "La firma del laurel.", 50], ["casa_texto", "Texto", "Dos ramas de laurel enmarcan las iniciales de Imperia Jewelry. Un sello pensado para acompañar cada pieza, desde el estuche.", 400]]],
  ["Contacto", "Aparece al pie de la página. Con WhatsApp, el cliente puede escribirles al apartar una joya.", [["whatsapp", "WhatsApp", "", 20], ["instagram", "Usuario de Instagram", "", 40], ["facebook", "Enlace de Facebook", "", 160], ["correo", "Correo", "", 80], ["direccion", "Dirección", "", 120], ["horario", "Horario", "", 120]]],
  ["Pedidos", "", [["pedido_nota", "Mensaje al apartar una joya", "Usamos estos datos solo para confirmarte precio y disponibilidad. En la página no se hace ningún cobro.", 300]]]];
function vistaPagina() {
  const t = datos.tienda || {};
  return `<form id="mi-pagina"><div class="herramientas"><h2>Mi página</h2><button class="primario" type="submit">Publicar cambios</button></div><p class="nota">Lo que guardes aquí se ve en la tienda de inmediato. Si dejas un texto vacío, vuelve el original.</p>
    <div class="bloques"><fieldset><legend>Qué se muestra</legend>${[["ver_mostrario", "Mostrario", "sin_mostrario"], ["ver_manifiesto", "Manifiesto", "sin_manifiesto"], ["ver_casa", "La casa", "sin_casa"]].map(([n, e, k]) => `<label class="check"><input type="checkbox" name="${n}" ${t[k] ? "" : "checked"}> ${e}</label>`).join("")}
    <label class="check"><input type="checkbox" name="pausa" ${t.pausa ? "checked" : ""}> Pausar pedidos: la tienda se ve, pero no recibe apartados</label></fieldset>
    ${CAMPOS.map(([titulo, nota, lista]) => `<fieldset><legend>${titulo}</legend>${nota ? `<p class="nota">${nota}</p>` : ""}${lista.map(([k, e, def, max]) => `<label>${e}${max > 100 && k !== "facebook" ? `<textarea name="${k}" rows="3" maxlength="${max}" placeholder="${esc(def)}">${esc(t[k])}</textarea>` : `<input name="${k}" maxlength="${max}" placeholder="${esc(def)}" value="${esc(t[k])}">`}</label>`).join("")}
    ${titulo === "Portada" ? campoFoto("portada_foto", "Foto de portada", t.portada_foto, "Reemplaza el video de la portada. Mejor horizontal.", true) : ""}</fieldset>`).join("")}</div>
    <p class="error-form" role="alert"></p><div class="pieditor"><button class="primario" type="submit">Publicar cambios</button></div></form>`;
}
function activarPagina() {
  const form = $("#mi-pagina"); if (!form) return; vistaPrevia(form);
  form.oninput = () => { window.imperiaSinGuardar = true; };
  form.onsubmit = async e => {
    e.preventDefault(); const f = form.elements, error = $(".error-form", form), botones = form.querySelectorAll("[type=submit]"); error.textContent = "";
    const w = f.whatsapp.value.trim(); if (w && !telefono(w)) { error.textContent = "Revisa el WhatsApp: debe tener 10 números."; f.whatsapp.focus(); return; }
    const fb = f.facebook.value.trim(); if (fb && !/^https:\/\//.test(fb)) { error.textContent = "El enlace de Facebook debe empezar por https://"; f.facebook.focus(); return; }
    botones.forEach(b => { b.disabled = true; });
    try {
      const foto = f.portada_foto.files[0] ? await IMP().subirFoto(f.portada_foto.files[0], 1920) : null;
      await IMP().mutar(d => {
        const t = {...(d.tienda || {})};
        CAMPOS.forEach(([, , l]) => l.forEach(([k]) => { const v = f[k].value.trim(); if (v) t[k] = v; else delete t[k]; }));
        [["ver_mostrario", "sin_mostrario"], ["ver_manifiesto", "sin_manifiesto"], ["ver_casa", "sin_casa"]].forEach(([n, k]) => { t[k] = !f[n].checked; });
        t.pausa = f.pausa.checked;
        if (foto) t.portada_foto = foto; else if (f.quitar_portada_foto?.checked) delete t.portada_foto;
        d.tienda = t;
      });
      window.imperiaSinGuardar = false; await cargar(); avisar("Tu página quedó actualizada.");
    } catch (x) { error.textContent = x.message; } finally { botones.forEach(b => { b.disabled = false; }); }
  };
}

/* ---------- perfiles ---------- */
async function vistaPerfiles() {
  contenido.innerHTML = '<div class="herramientas"><h2>Perfiles</h2><button class="primario" data-accion="perfil">Nuevo perfil</button></div><p class="nota">Un dueño controla todo. Un perfil de equipo solo atiende pedidos y cambia unidades.</p><div id="perfiles"><p class="vacio">Cargando…</p></div>';
  try { panelPerfiles = await IMP().rpc("imp_admin_perfiles"); } catch (e) { panelPerfiles = null; const c = $("#perfiles"); if (c) c.innerHTML = `<p class="vacio">${esc(e.message)}</p>`; return; }
  const c = $("#perfiles"); if (!c) return;
  c.innerHTML = panelPerfiles.map(p => `<div class="cat-fila"><div><strong>${esc(p.nombre)}${p.usuario === datos._usuario ? " (tú)" : ""}</strong><p>${p.rol === "dueno" ? "Dueño" : "Equipo"}${p.activo ? "" : " · bloqueado"}${p.debe_cambiar ? " · aún no crea su PIN" : ""}${p.ingreso ? " · último ingreso " + esc(fechaLocal.format(new Date(p.ingreso))) : ""}</p></div><button class="secundario" data-accion="perfil" data-id="${esc(p.usuario)}" aria-label="Editar ${esc(p.nombre)}">Editar</button></div>`).join("");
}
function perfil(p) {
  const yo = p && p.usuario === datos._usuario;
  abrirModal(p ? "Editar perfil" : "Nuevo perfil", `<form autocomplete="off"><label>Nombre<input name="nombre" required maxlength="40" value="${esc(p?.nombre)}"></label>
    ${yo ? '<p class="nota">Este es tu perfil. Para cambiar tu PIN usa el botón PIN de arriba.</p>' : `<label>Tipo<select name="rol"><option value="equipo">Equipo: pedidos y unidades</option><option value="dueno"${p?.rol === "dueno" ? " selected" : ""}>Dueño: control total</option></select></label>
    <label>${p ? "Nuevo PIN temporal" : "PIN temporal"}<input name="pin" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" autocomplete="off" ${p ? "" : "required"}></label><p class="nota">${p ? "Úsalo si olvidó su PIN. Vacío, no cambia." : "De 4 a 8 números."} Al entrar, la persona crea el suyo.</p>
    ${p ? `<label class="check"><input type="checkbox" name="activo" ${p.activo ? "checked" : ""}> Puede entrar al panel</label>` : ""}`}${botonera(p && !yo, "Guardar perfil")}</form>`);
  $("form", formulario).onsubmit = e => { e.preventDefault(); const f = e.target.elements; guardar(() => IMP().rpc("imp_admin_perfil_guardar", {p_usuario: p?.usuario ?? null, p_nombre: f.nombre.value, p_rol: yo ? "dueno" : f.rol.value, p_activo: f.activo ? f.activo.checked : true, p_pin: f.pin ? f.pin.value : ""})); };
  if (p && !yo) $("#eliminar").onclick = () => confirmar("Eliminar perfil", `${p.nombre} no podrá volver a entrar al panel. Los pedidos y las piezas no cambian.`, () => IMP().rpc("imp_admin_perfil_eliminar", {p_usuario: p.usuario}));
}

/* ---------- respaldo ---------- */
async function vistaRespaldo() {
  const t = datos.papelera || {}, ps = t.products || [], os = t.orders || [];
  contenido.innerHTML = `<div class="herramientas"><h2>Respaldo</h2></div><div class="bloques">
    <section class="tarjeta"><h3>Papelera</h3><p class="nota">Lo que eliminan queda aquí para recuperarlo.</p>${ps.map(p => `<div class="cat-fila"><div><strong>${esc(p.name)}</strong><p>Pieza · ${esc(fechaLocal.format(new Date(p.borrado)))}</p></div><button class="secundario" data-accion="recuperar" data-id="${esc(p.id)}">Recuperar</button></div>`).join("")}${os.map(o => `<div class="cat-fila"><div><strong>${esc(o.name)}</strong><p>Pedido ${esc(o.reference)} · ${esc(fechaLocal.format(new Date(o.borrado)))}</p></div><button class="secundario" data-accion="recuperar-pedido" data-id="${esc(o.reference)}">Recuperar</button></div>`).join("")}${ps.length + os.length ? '<button class="peligro" data-accion="vaciar" style="margin-top:14px">Vaciar papelera</button>' : '<p class="vacio">La papelera está vacía.</p>'}</section>
    <section class="tarjeta"><h3>Volver a una copia</h3><p class="nota">El panel guarda una copia antes de los cambios. Volver a una restaura piezas, categorías y textos. Los pedidos no se tocan.</p><div id="copias"><p class="vacio">Cargando…</p></div></section>
    <section class="tarjeta"><h3>Descargar</h3><p class="nota">Archivos que abren en Excel.</p><div class="descargas"><button class="secundario" data-accion="bajar" data-id="pedidos">Pedidos</button><button class="secundario" data-accion="bajar" data-id="inventario">Inventario</button></div></section></div>`;
  try { panelCopias = await IMP().rpc("imp_admin_historial"); const c = $("#copias"); if (c) c.innerHTML = panelCopias.map(h => `<div class="cat-fila"><div><strong>${esc(fechaLocal.format(new Date(h.creado)))}</strong><p>Antes de los cambios de ${esc(h.por || "Imperia")} · ${h.piezas} piezas</p></div><button class="secundario" data-accion="restaurar" data-id="${h.id}">Volver</button></div>`).join("") || '<p class="vacio">La primera copia se crea con el próximo cambio.</p>'; }
  catch (e) { const c = $("#copias"); if (c) c.innerHTML = `<p class="vacio">${esc(e.message)}</p>`; }
}
function bajarTabla(tipo) {
  const cats = Object.fromEntries(datos.categories.map(c => [c.id, c.name]));
  const filas = tipo === "pedidos" ? [["Referencia", "Fecha", "Estado", "Cliente", "Contacto", "Joyas", "Total", "Nota"], ...datos.orders.map(o => [o.reference, fechaLocal.format(new Date(o.created)), o.status, o.name, o.contact, o.items.map(i => i.quantity + " x " + i.name).join(", "), o.total, o.nota])]
    : [["Pieza", "Categoría", "Precio", "Unidades", "Por encargo", "Visible", "Descripción"], ...datos.products.map(p => [p.name, cats[p.category], p.price, p.stock, p.encargo ? "Sí" : "No", p.active ? "Sí" : "No", p.description])];
  const celda = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + filas.map(f => f.map(celda).join(";")).join("\r\n")], {type: "text/csv;charset=utf-8"}));
  a.download = `imperia-${tipo}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function mostrar() {
  window.imperiaSinGuardar = false;
  const permitidas = esDueno() ? null : ["resumen", "catalogo", "pedidos"];
  if (permitidas && !permitidas.includes(vista)) vista = "pedidos";
  document.querySelectorAll("[data-vista]").forEach(b => { b.hidden = !!permitidas && !permitidas.includes(b.dataset.vista); b.setAttribute("aria-pressed", String(b.dataset.vista === vista)); });
  if (vista === "resumen") { contenido.innerHTML = resumen(); if (!esDueno()) contenido.querySelectorAll('[data-accion="meta"]').forEach(b => b.remove()); activarGrafica(); }
  else if (vista === "catalogo") { contenido.innerHTML = vistaInventario(); barraLote(); }
  else if (vista === "categorias") contenido.innerHTML = vistaCategorias();
  else if (vista === "pagina") { contenido.innerHTML = vistaPagina(); activarPagina(); }
  else if (vista === "perfiles") vistaPerfiles();
  else if (vista === "respaldo") vistaRespaldo();
  else contenido.innerHTML = encabezado("Pedidos", "pedido", "Nuevo pedido") + pedidos();
}
contenido.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "filtro-cat") { filtroCat = t.value; seleccion.clear(); $("#piezas").innerHTML = listaPiezas(); barraLote(); }
  if (t.dataset.sel) { t.checked ? seleccion.add(t.dataset.sel) : seleccion.delete(t.dataset.sel); barraLote(); }
  if (t.dataset.estado) { t.disabled = true; cambiarEstado(t.dataset.estado, t.value).then(ok => { if (!ok) mostrar(); }); }
});
const ACCIONES = {
  precio: id => precioRapido(datos.products.find(p => p.id === id)), subir: id => mover(id, -1), bajar: id => mover(id, 1), lote: enLote,
  "lote-todas": () => { if (seleccion.size) seleccion.clear(); else filtradas().forEach(p => seleccion.add(p.id)); $("#piezas").innerHTML = listaPiezas(); barraLote(); },
  "cat-mover": (id, b) => mudar(d => { const i = d.categories.findIndex(c => c.id === id), j = i + Number(b.dataset.delta); if (i < 0 || j < 0 || j >= d.categories.length) return; const [x] = d.categories.splice(i, 1); d.categories.splice(j, 0, x); }),
  pedido: id => editarPedido(datos.orders.find(o => o.reference === id)), perfil: id => perfil(panelPerfiles?.find(p => p.usuario === id)),
  recuperar: id => mudar(d => { const t = papelera(d), i = t.products.findIndex(p => p.id === id); if (i < 0) return; const [{borrado, ...p}] = t.products.splice(i, 1); if (!d.categories.some(c => c.id === p.category)) p.category = d.categories[0]?.id; if (d.products.some(x => x.id === p.id)) return "Esa pieza ya está en el inventario."; d.products.unshift(p); }, "Pieza recuperada."),
  "recuperar-pedido": id => mudar(d => { const t = papelera(d), i = t.orders.findIndex(o => o.reference === id); if (i < 0) return; const [{borrado, devuelto, ...o}] = t.orders.splice(i, 1); if (devuelto) { const error = ajustarUnidades(d, null, o); if (error) return error; } d.orders.push(o); d.orders.sort((a, b) => b.created.localeCompare(a.created)); }, "Pedido recuperado."),
  vaciar: () => { abrirModal("", ""); confirmar("Vaciar papelera", "Se borrará para siempre todo lo que está en la papelera.", () => IMP().mutar(d => { d.papelera = {products: [], orders: []}; })); },
  restaurar: id => { abrirModal("", ""); confirmar("Volver a esta copia", "Las piezas, categorías y textos quedarán como estaban en ese momento. Los pedidos no cambian. Antes se guarda una copia de lo que tienes ahora.", () => IMP().rpc("imp_admin_restaurar", {p_id: Number(id)})); }
};
contenido.addEventListener("click", e => {
  const b = e.target.closest("[data-accion]"); if (!b) return;
  if (vista === "respaldo" && b.dataset.accion === "bajar") return bajarTabla(b.dataset.id);
  if (Object.hasOwn(ACCIONES, b.dataset.accion)) ACCIONES[b.dataset.accion](b.dataset.id, b);
});
addEventListener("beforeunload", e => { if (window.imperiaSinGuardar) e.preventDefault(); });

async function ajustarStock(id, delta, boton) {
  boton.disabled = true; let n = 0, nombre = "";
  const ok = await mudar(d => { const x = d.products.find(q => q.id === id); if (!x) return "La pieza ya no existe."; n = x.stock = Math.max(0, x.stock + delta); nombre = x.name; x.version = (x.version || 1) + 1; });
  if (ok) avisar(`${nombre}: ${n} unidad(es).`); else boton.disabled = false;
}
async function iniciar() {
  try {
    const token = new URLSearchParams(location.hash.slice(1)).get("ingreso");
    if (token) {
      history.replaceState({}, "", location.pathname);
      await api("/api/session", {token});
    }
    await cargar();
  } catch (error) { const m = $("#mensaje-acceso"); if (m) m.textContent = error.message; }
}
iniciar();
