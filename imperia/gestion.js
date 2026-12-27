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

function listaPiezas() {
  const buscar = filtro.trim().toLocaleLowerCase("es");
  const categorias = Object.fromEntries(datos.categories.map(c => [c.id, c.name]));
  const visibles = datos.products.filter(p => (p.name + " " + (categorias[p.category] || "")).toLocaleLowerCase("es").includes(buscar));
  if (!visibles.length) return `<p class="vacio">${buscar ? "Ninguna pieza coincide con la búsqueda." : "Agrega la primera pieza del catálogo."}</p>`;
  return `<div class="cab-lista" aria-hidden="true"><span>Pieza</span><span>Categoría</span><span>Precio</span><span>Unidades</span><span>En tienda</span><span></span></div>` +
    visibles.map(p => `<div class="pieza">
      <div class="identidad"><img src="${esc(p.image)}" alt="" loading="lazy"><span>${esc(p.name)}</span></div>
      <span class="dato-categoria">${esc(categorias[p.category])}</span><span class="dato-precio">${p.price ? precioCOP.format(p.price) : "Por definir"}</span>
      <span class="dato-stock">${controlStock(p)}</span><span class="dato-visible">${interruptor(p)}</span>
      <button class="secundario editar" data-accion="producto" data-id="${esc(p.id)}" aria-label="Editar ${esc(p.name)}">Editar</button></div>`).join("");
}

function pedidos() {
  const grupos = {Activos: o => ["Recibido", "En preparación"].includes(o.status), Todos: () => true, Entregado: o => o.status === "Entregado", Cancelado: o => o.status === "Cancelado"};
  const filtrosHtml = `<div class="filtro-pedidos">${Object.keys(grupos).map(g => `<button data-accion="fped" data-id="${g}" aria-pressed="${g === filtroPedidos}">${g === "Activos" ? "Por atender" : g === "Entregado" ? "Entregados" : g === "Cancelado" ? "Cancelados" : "Todos"} · ${datos.orders.filter(grupos[g]).length}</button>`).join("")}</div>`;
  return filtrosHtml + (datos.orders.filter(grupos[filtroPedidos]).map(p => {
    const cerrado = ["Entregado", "Cancelado"].includes(p.status);
    return `<article class="pedido"><div class="pedido-cab"><div><h3>${esc(p.reference)}</h3><p class="fecha">${esc(fechaLocal.format(new Date(p.created)))}</p></div><div><strong style="font:400 22px var(--serif)">${precioCOP.format(p.total)}</strong><p><span class="chip ${esc(p.status.split(" ")[0])}">${esc(p.status)}</span></p></div></div>
      <details><summary>Detalle del pedido</summary><p class="contacto"><strong>${esc(p.name)}</strong> · ${esc(p.contact)}</p>
      <ul>${p.items.map(i => `<li>${esc(i.name)} × ${i.quantity} · ${precioCOP.format(i.price * i.quantity)}</li>`).join("")}</ul>
      ${cerrado ? "" : `<div class="estados"><label>Estado del pedido<select>${estados.map(e => `<option${e === p.status ? " selected" : ""}>${esc(e)}</option>`).join("")}</select></label>
      <button class="secundario" data-accion="estado" data-id="${esc(p.reference)}">Guardar estado</button></div>`}</details></article>`;
  }).join("") || '<p class="vacio">No hay pedidos en este grupo.</p>');
}

function mostrar() {
  document.querySelectorAll("[data-vista]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vista === vista)));
  if (vista === "resumen") {
    contenido.innerHTML = resumen();
    activarGrafica();
  } else if (vista === "catalogo") {
    contenido.innerHTML = encabezado("Catálogo de piezas", "producto", "Nueva pieza") +
      `<label class="busqueda">Buscar por pieza o categoría<input id="busqueda" type="search" value="${esc(filtro)}"></label><div id="piezas" class="inventario">${listaPiezas()}</div>`;
  } else if (vista === "categorias") {
    contenido.innerHTML = encabezado("Categorías", "categoria", "Nueva categoría") +
      (datos.categories.map(c => `<div class="cat-fila"><div><strong>${esc(c.name)}</strong><p>${datos.products.filter(p => p.category === c.id).length} piezas</p></div><button class="secundario" data-accion="categoria" data-id="${esc(c.id)}" aria-label="Editar ${esc(c.name)}">Editar</button></div>`).join("") || '<p class="vacio">Crea una categoría para organizar tus piezas.</p>');
  } else {
    contenido.innerHTML = encabezado("Pedidos de la tienda") + pedidos();
  }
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

function alEliminar(tipo, valor) {
  $("#eliminar").onclick = () => confirmar(`Eliminar ${tipo === "product" ? "pieza" : "categoría"}`,
    `Se eliminará «${valor.name}» del catálogo. Esta acción es definitiva.`,
    () => api("/api/admin/" + tipo, {action:"delete", id:valor.id, version:valor.version}));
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

function categoria(c) {
  abrirModal(c ? "Editar categoría" : "Nueva categoría",
    `<form><label>Nombre<input name="nombre" required maxlength="120" value="${esc(c?.name)}"></label>${botonera(c, "Guardar categoría")}</form>`);
  const form = $("form", formulario);
  form.onsubmit = evento => {
    evento.preventDefault();
    guardar(() => api("/api/admin/category", {action:"save", id:c?.id, version:c?.version, name:form.elements.nombre.value}));
  };
  if (c) alEliminar("category", c);
}

async function leerFoto(archivo) {
  if (archivo.size > 4 * 1024 * 1024) throw new Error("El tamaño máximo de la foto es 4 MB.");
  const foto = await new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(lector.result.split(",")[1]);
    lector.onerror = () => rechazar(new Error("No se pudo leer la fotografía."));
    lector.readAsDataURL(archivo);
  });
  return (await api("/api/admin/upload", {data:foto})).image;
}

function producto(p) {
  if (!datos.categories.length) { aviso.textContent = "Crea una categoría antes de agregar piezas."; vista = "categorias"; mostrar(); return; }
  abrirModal(p ? "Editar pieza" : "Nueva pieza", `<form><label>Nombre de la pieza<input required maxlength="120" name="nombre" value="${esc(p?.name)}"></label>
    <label>Categoría<select name="categoria">${datos.categories.map(c => `<option value="${esc(c.id)}"${c.id === p?.category ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
    <div class="pareja"><label>Precio en COP (0 = a consultar)<input required type="number" inputmode="numeric" name="precio" min="0" max="1000000000000" step="1" value="${esc(p?.price ?? 0)}"></label>
    <label>Unidades<input required type="number" inputmode="numeric" name="stock" min="0" max="99999" step="1" value="${p?.stock ?? 0}"></label></div>
    <label>Descripción<textarea name="descripcion" rows="3" maxlength="1800">${esc(p?.description)}</textarea></label>
    <div class="foto-label"><img id="miniatura" ${p ? `src="${esc(p.image)}"` : "hidden"} alt=""><label>Fotografía<input type="file" accept="image/jpeg,image/png,image/webp" name="foto" ${p ? "" : "required"}><span class="nota">JPG, PNG o WebP. Hasta 4 MB.</span></label></div>
    <label class="check"><input type="checkbox" name="activo" ${(p?.active ?? true) ? "checked" : ""}> Mostrar en la tienda</label>${botonera(p, "Guardar pieza")}</form>`);
  const form = $("form", formulario);
  const campos = form.elements;
  let urlPrevia;
  let subida;
  campos.foto.onchange = () => {
    subida = null;
    if (urlPrevia) URL.revokeObjectURL(urlPrevia);
    const fichero = campos.foto.files[0];
    urlPrevia = fichero ? URL.createObjectURL(fichero) : null;
    const img = $("#miniatura");
    if (urlPrevia || p?.image) img.src = urlPrevia || p.image;
    img.hidden = !(urlPrevia || p?.image);
  };
  modal.addEventListener("close", () => { if (urlPrevia) URL.revokeObjectURL(urlPrevia); }, {once:true});
  form.onsubmit = evento => {
    evento.preventDefault();
    guardar(async () => {
      const archivo = campos.foto.files[0];
      if (archivo && !subida) subida = await leerFoto(archivo);
      await api("/api/admin/product", {action:"save", id:p?.id, version:p?.version, name:campos.nombre.value,
        category:campos.categoria.value, price:campos.precio.valueAsNumber, stock:campos.stock.valueAsNumber,
        description:campos.descripcion.value, image:subida || p?.image, active:campos.activo.checked});
    });
  };
  if (p) alEliminar("product", p);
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
  const bajos = datos.products.filter(p => p.active && p.stock <= 1).sort((a, b) => a.stock - b.stock);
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
async function rapido(p, cambios, mensaje) {
  try {
    await api("/api/admin/product", {action: "save", id: p.id, version: p.version, name: p.name, category: p.category, price: p.price, stock: p.stock, description: p.description, image: p.image, active: p.active, ...cambios});
    await cargar(); avisar(mensaje);
  } catch (e) { avisar(e.message); }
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
    const p = datos.products.find(x => x.id === id); if (!p) return;
    boton.disabled = true;
    if (accion === "stock") { const n = Math.max(0, p.stock + Number(boton.dataset.delta)); return rapido(p, {stock: n}, `${p.name}: ${n} unidad(es).`); }
    return rapido(p, {active: !p.active}, p.active ? `${p.name} quedó oculta en la tienda.` : `${p.name} ya se ve en la tienda.`);
  }
  if (accion === "meta") {
    abrirModal("Meta del mes", `<form><label>Meta de ventas en COP<input name="meta" type="number" min="100000" step="100000" required value="${leerMeta()}"></label><p class="nota">${window.imperiaNombre ? "La ven los dos dueños." : "Se guarda en este equipo."} El anillo muestra el avance del mes.</p><div class="pieditor"><button class="primario" type="submit">Guardar meta</button></div></form>`);
    $("form", formulario).onsubmit = async e => { e.preventDefault(); const valor = e.target.elements.meta.value; try { localStorage.setItem("imperia.meta", valor); } catch {} try { await api("/api/admin/meta", {meta: Number(valor)}); await cargar(); } catch {} modal.close(); mostrar(); avisar("Meta actualizada. ¡A por ella!"); };
    return;
  }
  if (boton.dataset.accion === "estado") {
    const pedido = datos.orders.find(p => p.reference === id);
    const nuevo = $("select", boton.closest(".estados")).value;
    if (nuevo === pedido.status) { aviso.textContent = "El pedido ya tiene ese estado."; return; }
    abrirModal("Actualizar pedido", "");
    confirmar(`${nuevo === "Cancelado" ? "Cancelar" : "Actualizar"} pedido`, nuevo === "Cancelado"
      ? `Se cancelará ${id} y sus unidades volverán al inventario de las piezas existentes.`
      : `El pedido ${id} quedará en estado «${nuevo}».`,
      () => api("/api/admin/order", {reference:id, previous:pedido.status, status:nuevo}));
  }
});
document.querySelectorAll("[data-vista]").forEach(b => b.addEventListener("click", () => {
  vista = b.dataset.vista;
  aviso.textContent = "";
  mostrar();
}));
$("#recargar").addEventListener("click", async () => {
  try { await cargar(); aviso.textContent = "Datos actualizados."; } catch (error) { aviso.textContent = error.message; }
});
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
