/* Panel de administración de Eme R Trece.
   Todo se guarda en Supabase (funciones emr_*). Las fotos nuevas suben a la función emr-foto. */
(() => {
"use strict";
const SB = "https://cbvzwwhdfxwlujmninov.supabase.co";
const KEY = "sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9";
const KS = "emr.panel.sesion";
const TALLAS = ["XS","S","M","L","XL","XXL","XXXL","Única"];
const TECNICAS = ["Bordado","Estampado","Sublimado","Marquilla"];
const UBICACIONES = ["Pecho","Espalda","Manga","Frente","Lateral","Bolsillo"];
const ESTADOS = ["Nuevo","Contactado","Visita agendada","Cotizado","Confirmado","Entregado","Descartado"];
const ICONOS = {
  case:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V4h8v3M2 12c5 3 15 3 20 0"/>',
  shirt:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 3-8 3-8 0Z"/>',
  factory:'<path d="M2 21V10l7 3V8l7 4 1-9h4l1 18zM6 17h1m4 0h1m5 0h1"/>',
  cross:'<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>',
  run:'<circle cx="15" cy="4" r="2"/><path d="m6 11 4-4 4 2 3 4h4m-9-4-3 6 5 2-1 5m-4-7-3 5H2"/>',
  cap:'<path d="M3 15a8 8 0 0 1 16 0l3 3c-3 1-6 0-9-2H3zM11 7v8"/>',
  spool:'<path d="m4 16 12-12 4 4L8 20zM3 15l6 6M15 3l6 6M8 13l3 3m0-6 3 3m0-6 3 3"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  home:'<path d="M3 11 12 4l9 7M5 10v10h14V10"/>',
  inbox:'<path d="M3 13h5l1 3h6l1-3h5M5 5h14l2 8v6H3v-6z"/>',
  tag:'<path d="M3 12V3h9l9 9-9 9zM7.5 7.5h.01"/>',
  box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  phone:'<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2 0-1.5-1.5-2-1.5-3s1-2 2.5-2H18a3 3 0 0 0 3-3c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-4 4-6 7-6s6 2 7 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 1 3.5 3 4 6"/>',
  x:'<path d="m5 5 14 14M19 5 5 19"/>', plus:'<path d="M12 5v14M5 12h14"/>', menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  up:'<path d="m6 15 6-6 6 6"/>', down:'<path d="m6 9 6 6 6-6"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/>', star:'<path d="m12 3 2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1L3.2 9.4l6.1-.8z"/>'
};
const ICONOS_LINEA = ["case","shirt","factory","cross","run","cap","spool","grid","tag","box"];
const icon = n => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n]||ICONOS.tag}</svg>`;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const foto = r => !r ? "" : /^https?:|^data:/.test(r) ? r : "../" + r.replace(/^\.?\//,"");
const slug = s => String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50) || "prenda";
const normal = s => String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const lista = v => Array.isArray(v) ? v : [];

let sesion = null; try { sesion = JSON.parse(localStorage.getItem(KS)); } catch {}
const guardarSesion = s => { sesion = s; try { s ? localStorage.setItem(KS, JSON.stringify(s)) : localStorage.removeItem(KS); } catch {} };
let D = null, version = 0, pedidos = [], seccion = "inicio", perfilElegido = null, pinActual = "";
const filtros = {q:"", linea:"", estado:""};

async function rpc(fn, args) {
  let r;
  try { r = await fetch(`${SB}/rest/v1/rpc/${fn}`, {method:"POST", headers:{apikey:KEY,"Content-Type":"application/json"}, body:JSON.stringify(args||{})}); }
  catch { throw new Error("Sin conexión. Revisa tu internet e intenta de nuevo."); }
  const t = await r.text(); const d = t ? JSON.parse(t) : null;
  if (!r.ok) {
    const m = d && (d.message || d.error) || "";
    if (m === "SESION") { guardarSesion(null); const e = new Error("Tu sesión terminó. Vuelve a entrar."); e.sesion = true; throw e; }
    if (m === "CAMBIAR_PIN") { const e = new Error("Primero crea tu PIN personal."); e.cambiar = true; throw e; }
    throw new Error("No se pudo completar. Intenta de nuevo.");
  }
  if (d && d.error) throw new Error(d.error);
  return d;
}
function aviso(txt, ms) { const a = $("#aviso"); a.textContent = txt; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.hidden = true, ms || 2600); }
function estado(txt, tipo) { const e = $("#guardado"); e.textContent = txt; e.className = "estado-guardado " + (tipo||""); }

/* ---------- datos iniciales: la primera vez se copia el catálogo de la web ---------- */
function semilla() {
  const prendas = lista(window.PRENDAS_BASE).map(p => ({...p, activa:true}));
  const nombres = [...new Set(prendas.map(p => p.linea))];
  const ic = ["case","case","shirt","factory","cross","run","cap","spool"];
  return {
    config:{marca:"Eme R Trece",whatsapp:"573222098719",telefonoVisible:"322 209 8719",correo:"emertrecesas@gmail.com",direccion:"Dirección por confirmar al agendar",horario:"Horario por confirmar al agendar"},
    lineas:nombres.map((n,i) => ({id:"linea-"+(i+1),nombre:n,icono:ic[i]||"tag"})),
    prendas,
    kits:[
      {id:"kit-1",nombre:"Oficina",foto:"img/corporativo-reunion.jpg",texto:"Blazer, camisa azul y pantalón de vestir.",ids:["cad001","cad008","cad004"]},
      {id:"kit-2",nombre:"Planta e industria",foto:"img/industrial-planta-produccion.jpg",texto:"Overol, chaleco de alta visibilidad, camisa en dril y gorra.",ids:["overol-enterizo","chaleco-de-alta-visibilidad","camisa-en-dril","gorra-6-cascos"]},
      {id:"kit-3",nombre:"Clínica y laboratorio",foto:"img/salud-bata-y-antifluido.jpg",texto:"Conjunto antifluido, bata blanca y tapabocas.",ids:["conjunto-antifluido-2","bata-de-laboratorio","tapabocas-antifluido"]},
      {id:"kit-4",nombre:"Eventos y marca",foto:"img/personalizado-gorra-camiseta.jpg",texto:"Polo, gorra de malla y chaqueta rompevientos.",ids:["camiseta-polo","gorra-con-malla","chaqueta-rompevientos"]}
    ],
    destacadas:["cad001","cac001","conjunto-antifluido-3","overol-enterizo","camisa-oxford","camiseta-tipo-polo","gorra-6-cascos","chaqueta-rompevientos"],
    colores:{"Azul cielo":"#abcee5","Azul noche":"#24344e","Azul medio":"#5181b1","Azul médico":"#5086b6","Azul rey":"#2d59a0","Malva":"#aa84a4","Verde oliva":"#534e36","Negro":"#222325","Gris medio":"#848488","Gris oscuro":"#55595a","Caqui":"#827b61","Amarillo fluorescente":"#d8ed42","Gris grafito":"#5f5f64","Gris con rojo":"#8c5353","Café grisáceo":"#827366","Lavanda":"#c1b4d7","Blanco":"#ffffff","Arena":"#ddd0b6","Gris jaspe":"#ababaa"}
  };
}

/* ---------- guardar (con control de versión para dos personas a la vez) ---------- */
let cola = Promise.resolve();
function guardar(msg) {
  estado("Guardando…");
  cola = cola.then(async () => {
    try {
      const r = await rpc("emr_admin_guardar", {p_token:sesion.token, p_datos:D, p_version:version});
      if (r.conflicto) {
        estado("Alguien más guardó cambios. Recargando…", "mal");
        await cargar(); pintar();
        aviso("Otra persona cambió la tienda al mismo tiempo. Se cargó la versión más reciente; repite tu último cambio.", 6000);
        return;
      }
      version = r.version; estado("Guardado. Ya se ve en la tienda.", "ok"); if (msg) aviso(msg);
    } catch (e) { manejar(e); estado("No se guardó", "mal"); }
  });
  return cola;
}
async function cargar() {
  const r = await rpc("emr_admin_leer", {p_token:sesion.token});
  version = r.version;
  if (!r.datos) { D = semilla(); const g = await rpc("emr_admin_guardar", {p_token:sesion.token, p_datos:D, p_version:version}); version = g.version || version; }
  else D = r.datos;
  for (const k of ["lineas","prendas","kits","destacadas"]) D[k] = lista(D[k]);
  D.config = D.config || {}; D.colores = D.colores || {};
  try { pedidos = await rpc("emr_pedidos_listar", {p_token:sesion.token}) || []; } catch { pedidos = []; }
}
function manejar(e) {
  if (e.sesion) { aviso("Tu sesión terminó. Vuelve a entrar."); return mostrarEntrada(); }
  if (e.cambiar) return mostrarCambiar();
  aviso(e.message || "Ocurrió un error.", 4000);
}

/* ---------- entrada ---------- */
async function mostrarEntrada() {
  $("#panel").hidden = true; $("#entrada").hidden = false; $("#form-pin").hidden = true; $("#form-cambiar").hidden = true;
  $("#entrada-error").textContent = ""; $("#entrada-paso").textContent = "¿Quién eres?";
  const caja = $("#perfiles"); caja.hidden = false; caja.innerHTML = '<p class="suave">Cargando…</p>';
  try {
    const ps = await rpc("emr_perfiles");
    caja.innerHTML = ps.map(p => `<button class="perfil" type="button" data-u="${esc(p.usuario)}" data-n="${esc(p.nombre)}"><span class="inicial">${esc((p.nombre||"?")[0])}</span>${esc(p.nombre)}</button>`).join("");
  } catch (e) { caja.innerHTML = `<p class="error">${esc(e.message)}</p>`; }
}
function mostrarCambiar() {
  $("#panel").hidden = true; $("#entrada").hidden = false; $("#perfiles").hidden = true; $("#form-pin").hidden = true;
  $("#form-cambiar").hidden = false; $("#entrada-paso").textContent = sesion ? sesion.nombre : ""; $("#pin-nuevo").focus();
}
$("#perfiles").addEventListener("click", e => {
  const b = e.target.closest(".perfil"); if (!b) return;
  perfilElegido = {usuario:b.dataset.u, nombre:b.dataset.n};
  $("#perfiles").hidden = true; $("#form-pin").hidden = false; $("#pin-quien").textContent = perfilElegido.nombre; $("#entrada-paso").textContent = "Hola";
  $("#pin").value = ""; $("#pin").focus();
});
$("#pin-volver").onclick = mostrarEntrada;
$("#form-pin").onsubmit = async e => {
  e.preventDefault(); $("#entrada-error").textContent = "";
  try {
    const r = await rpc("emr_login", {p_usuario:perfilElegido.usuario, p_pin:$("#pin").value});
    pinActual = $("#pin").value;
    guardarSesion({token:r.token, usuario:r.usuario, nombre:r.nombre});
    if (r.debe_cambiar) return mostrarCambiar();
    await abrirPanel();
  } catch (er) { $("#entrada-error").textContent = er.message; $("#pin").select(); }
};
$("#form-cambiar").onsubmit = async e => {
  e.preventDefault(); $("#entrada-error").textContent = "";
  const a = $("#pin-nuevo").value, b = $("#pin-repite").value;
  if (a !== b) { $("#entrada-error").textContent = "Los dos PIN no coinciden."; return; }
  try {
    await rpc("emr_cambiar_pin", {p_token:sesion.token, p_actual:pinActual, p_nuevo:a});
    pinActual = ""; aviso("Listo, tu PIN quedó guardado."); await abrirPanel();
  } catch (er) {
    if (er.sesion) return mostrarEntrada();
    $("#entrada-error").textContent = er.message === "El PIN actual no es correcto." ? "Vuelve a entrar con tu PIN inicial y crea el nuevo." : er.message;
  }
};

/* ---------- panel ---------- */
const SECCIONES = [
  ["inicio","Inicio","home"],["pedidos","Pedidos","inbox"],["prendas","Prendas","shirt"],["lineas","Líneas","grid"],
  ["kits","Kits","box"],["contacto","Contacto y WhatsApp","phone"],["colores","Colores","palette"],["usuarios","Usuarios","users"]
];
async function abrirPanel() {
  $("#entrada").hidden = true; $("#panel").hidden = false; $("#vista").innerHTML = '<p class="suave">Cargando la tienda…</p>';
  $("#yo").textContent = "Sesión: " + (sesion.nombre || ""); $("#abrir-menu").innerHTML = icon("menu");
  try { await cargar(); pintar(); vigilar(); } catch (e) { manejar(e); }
}
function menuHTML() {
  const nuevos = pedidos.filter(p => p.estado === "Nuevo").length;
  $("#menu").innerHTML = SECCIONES.map(([id,n,i]) => `<button type="button" data-sec="${id}" aria-current="${id===seccion}">${icon(i)}${n}${id==="pedidos" && nuevos ? `<span class="cuenta">${nuevos}</span>` : ""}</button>`).join("");
}
$("#menu").addEventListener("click", e => { const b = e.target.closest("[data-sec]"); if (!b) return; ir(b.dataset.sec); });
$("#abrir-menu").onclick = () => $("#panel").classList.toggle("menu-abierto");
$(".lateral").addEventListener("click", e => { if (e.target.closest("button,a")) $("#panel").classList.remove("menu-abierto"); });
$("#salir").onclick = async () => { try { await rpc("emr_salir", {p_token:sesion.token}); } catch {} guardarSesion(null); location.reload(); };
function ir(s) { seccion = s; pintar(); scrollTo(0,0); }
function pintar() {
  menuHTML();
  const [,titulo] = SECCIONES.find(x => x[0] === seccion);
  $("#titulo").textContent = titulo;
  ({inicio:vInicio, pedidos:vPedidos, prendas:vPrendas, lineas:vLineas, kits:vKits, contacto:vContacto, colores:vColores, usuarios:vUsuarios})[seccion]();
}
function vigilar() {
  clearInterval(vigilar.t);
  vigilar.t = setInterval(async () => {
    if ($("#editor").open || document.hidden) return;
    try {
      const v = await rpc("emr_admin_version", {p_token:sesion.token});
      const nuevos = pedidos.filter(p => p.estado === "Nuevo").length;
      if (v.version !== version || v.pedidos_nuevos !== nuevos) { await cargar(); pintar(); if (v.pedidos_nuevos > nuevos) aviso("Llegó un pedido nuevo."); }
    } catch (e) { if (e.sesion) manejar(e); }
  }, 15000);
}

/* Inicio */
function vInicio() {
  const visibles = D.prendas.filter(p => p.activa !== false).length;
  const nuevos = pedidos.filter(p => p.estado === "Nuevo").length;
  $("#vista").innerHTML = `
  <p class="ayuda">Aquí controlas toda la tienda. Cada cambio se guarda solo y se ve en la página al instante.</p>
  <div class="cifras">
    <div class="cifra"><b>${nuevos}</b><span>Pedidos nuevos</span></div>
    <div class="cifra"><b>${pedidos.length}</b><span>Pedidos en total</span></div>
    <div class="cifra"><b>${visibles}</b><span>Prendas visibles de ${D.prendas.length}</span></div>
    <div class="cifra"><b>${D.lineas.length}</b><span>Líneas o categorías</span></div>
  </div>
  <div class="accesos">
    ${[["pedidos","inbox","Ver pedidos","Lo que piden las empresas por WhatsApp"],["nueva","plus","Agregar una prenda","Con foto, ficha técnica y tallas"],["prendas","shirt","Editar prendas","Fotos, nombres, fichas, ocultar"],["lineas","grid","Líneas y categorías","Crear, renombrar u ordenar"],["kits","box","Kits por sector","Paquetes de prendas para cada oficio"],["contacto","phone","WhatsApp y dirección","Datos que ve el cliente"]]
      .map(([s,i,t,d]) => `<button class="acceso" type="button" data-ir="${s}"><span class="icono-caja">${icon(i)}</span><span><strong>${t}</strong><small>${d}</small></span></button>`).join("")}
  </div>`;
}
$("#vista").addEventListener("click", e => {
  const b = e.target.closest("[data-ir]"); if (b) { if (b.dataset.ir === "nueva") editarPrenda(null); else ir(b.dataset.ir); }
});

/* Pedidos */
function vPedidos() {
  const ls = pedidos.filter(p => !filtros.estado || p.estado === filtros.estado);
  $("#vista").innerHTML = `
  <p class="ayuda">Cada vez que una empresa envía su pedido por WhatsApp queda guardado aquí. Cambia el estado para llevar el seguimiento.</p>
  <div class="herramientas"><select class="filtro" id="f-estado" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${ESTADOS.map(s => `<option ${s===filtros.estado?"selected":""}>${s}</option>`).join("")}</select></div>
  <div class="lista">${ls.length ? ls.map(p => {
    const f = new Date(p.creado);
    return `<article class="pedido ${p.estado==="Nuevo"?"nuevo":""}">
      <div class="pedido-cabeza"><strong>${esc(p.empresa || "Sin empresa")}</strong><span class="etiqueta ${p.estado==="Nuevo"?"nuevo":""}">${esc(p.estado)}</span><span class="suave">${esc(p.ref)} · ${f.toLocaleDateString("es-CO",{day:"numeric",month:"short"})} ${f.toLocaleTimeString("es-CO",{hour:"2-digit",minute:"2-digit"})}</span></div>
      <p class="suave">${[p.contacto && "Contacto: "+esc(p.contacto), p.visita && "Visita: "+esc(p.visita==="empresa"?"Que vayan a la empresa":p.visita==="tienda"?"Va a la tienda":p.visita), p.fecha && "Fecha: "+esc(p.fecha), "Unidades: "+p.unidades].filter(Boolean).join(" · ")}</p>
      <table><thead><tr><th>Prenda</th><th>Color</th><th>Tallas</th><th>Logo</th></tr></thead><tbody>
      ${lista(p.items).map(i => `<tr><td>${esc(i.nombre)}${i.ref && i.ref!==i.id ? ` <small class="suave">${esc(i.ref)}</small>` : ""}</td><td>${esc(i.color)}</td><td>${Object.entries(i.tallas||{}).map(([t,n]) => esc(t)+" × "+n).join(", ")}</td><td>${i.logo ? esc(i.logo)+" en "+esc(i.ubicacion) : "No"}</td></tr>`).join("")}
      </tbody></table>
      <div class="pedido-pie">
        <select class="filtro" data-pest="${p.id}" aria-label="Estado del pedido">${ESTADOS.map(s => `<option ${s===p.estado?"selected":""}>${s}</option>`).join("")}</select>
        <textarea data-pnota="${p.id}" placeholder="Nota interna (opcional)">${esc(p.nota||"")}</textarea>
        <button class="btn btn-peligro btn-chico" type="button" data-pborrar="${p.id}">${icon("trash")}Borrar</button>
      </div></article>`;}).join("") : '<div class="vacio">Todavía no hay pedidos con este estado.</div>'}</div>`;
  $("#f-estado").onchange = e => { filtros.estado = e.target.value; vPedidos(); };
}
$("#vista").addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.pest) { await cambiarPedido(+t.dataset.pest, t.value); }
  if (t.dataset.pnota) { const p = pedidos.find(x => x.id === +t.dataset.pnota); await cambiarPedido(p.id, p.estado, t.value); }
});
$("#vista").addEventListener("click", async e => {
  const b = e.target.closest("[data-pborrar]"); if (!b) return;
  if (!confirmar("¿Borrar este pedido del panel? No se puede deshacer.")) return;
  await cambiarPedido(+b.dataset.pborrar, "BORRAR");
});
async function cambiarPedido(id, est, nota) {
  try {
    await rpc("emr_pedido_estado", {p_token:sesion.token, p_id:id, p_estado:est, p_nota:nota ?? null});
    pedidos = await rpc("emr_pedidos_listar", {p_token:sesion.token}) || []; estado("Guardado.", "ok"); if (seccion === "pedidos") vPedidos(); menuHTML();
  } catch (e) { manejar(e); }
}
const confirmar = m => window.confirm(m);

/* Prendas */
function vPrendas() {
  const q = normal(filtros.q);
  const ls = D.prendas.filter(p => (!filtros.linea || p.linea === filtros.linea) && (!q || normal([p.nombre,p.ref,p.linea].join(" ")).includes(q)));
  $("#vista").innerHTML = `
  <div class="herramientas">
    <input class="buscar" id="f-q" type="search" placeholder="Buscar por nombre o referencia" value="${esc(filtros.q)}" aria-label="Buscar prenda">
    <select class="filtro" id="f-linea" aria-label="Filtrar por línea"><option value="">Todas las líneas</option>${D.lineas.map(l => `<option ${l.nombre===filtros.linea?"selected":""}>${esc(l.nombre)}</option>`).join("")}</select>
    <button class="btn btn-azul" type="button" data-nueva>${icon("plus")}Nueva prenda</button>
  </div>
  <p class="suave" style="margin:0 0 12px">${ls.length} prendas. El interruptor muestra u oculta la prenda en la tienda. La estrella la pone de primera en el catálogo.</p>
  <div class="tarjetas">${ls.map(p => `<article class="prenda ${p.activa===false?"oculta":""}">
    <div class="prenda-foto">${p.img ? `<img loading="lazy" src="${esc(foto(p.img))}" alt="">` : icon("photo")}${p.activa===false ? '<span class="sello">Oculta</span>' : ""}${D.destacadas.includes(p.id) ? '<span class="sello oro">Destacada</span>' : ""}</div>
    <div class="prenda-info"><small>${esc(p.linea)}${p.ref && p.ref!==p.id ? " · "+esc(p.ref) : ""}</small><strong>${esc(p.nombre)}</strong>
      <label class="interruptor"><input type="checkbox" data-visible="${esc(p.id)}" ${p.activa!==false?"checked":""}>${p.activa!==false?"Visible":"Oculta"}</label></div>
    <div class="prenda-acciones">
      <button class="btn btn-azul btn-chico" type="button" data-editar="${esc(p.id)}">${icon("edit")}Editar</button>
      <button class="btn btn-borde btn-chico" type="button" data-destacar="${esc(p.id)}" aria-label="Destacar" title="Destacar">${icon("star")}</button>
      <button class="btn btn-borde btn-chico" type="button" data-duplicar="${esc(p.id)}" aria-label="Duplicar" title="Duplicar">${icon("copy")}</button>
      <button class="btn btn-peligro btn-chico" type="button" data-borrar="${esc(p.id)}" aria-label="Borrar" title="Borrar">${icon("trash")}</button>
    </div></article>`).join("") || '<div class="vacio">No hay prendas con ese filtro.</div>'}</div>`;
  $("#f-q").oninput = e => { filtros.q = e.target.value; const pos = e.target.selectionStart; vPrendas(); const n = $("#f-q"); n.focus(); n.setSelectionRange(pos,pos); };
  $("#f-linea").onchange = e => { filtros.linea = e.target.value; vPrendas(); };
}
$("#vista").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || seccion !== "prendas") return; const d = b.dataset;
  if ("nueva" in d) editarPrenda(null);
  else if (d.editar) editarPrenda(d.editar);
  else if (d.destacar) { const i = D.destacadas.indexOf(d.destacar); i < 0 ? D.destacadas.unshift(d.destacar) : D.destacadas.splice(i,1); guardar(i < 0 ? "Prenda destacada: sale de primera en el catálogo." : "Ya no está destacada."); vPrendas(); }
  else if (d.duplicar) { const p = D.prendas.find(x => x.id === d.duplicar); const n = {...structuredClone(p), id:idUnico(p.nombre+" copia"), nombre:p.nombre+" (copia)", activa:false}; D.prendas.splice(D.prendas.indexOf(p)+1, 0, n); guardar("Copia creada (oculta). Edítala y actívala."); editarPrenda(n.id); }
  else if (d.borrar) { const p = D.prendas.find(x => x.id === d.borrar); if (!confirmar(`¿Borrar "${p.nombre}"? Si solo quieres que no se vea, usa el interruptor para ocultarla.`)) return;
    D.prendas = D.prendas.filter(x => x !== p); D.destacadas = D.destacadas.filter(x => x !== p.id); D.kits.forEach(k => k.ids = lista(k.ids).filter(x => x !== p.id)); guardar("Prenda borrada."); vPrendas(); }
});
$("#vista").addEventListener("change", e => {
  const t = e.target; if (!t.dataset.visible) return;
  const p = D.prendas.find(x => x.id === t.dataset.visible); p.activa = t.checked; guardar(t.checked ? "La prenda ya se ve en la tienda." : "Prenda oculta de la tienda."); vPrendas();
});
function idUnico(base) { let s = slug(base), n = s, i = 2; while (D.prendas.some(p => p.id === n)) n = s + "-" + i++; return n; }

/* ---------- editor genérico ---------- */
let alGuardar = null;
function abrirEditor(titulo, html, guardarFn, textoBoton) {
  $("#editor-titulo").textContent = titulo; $("#editor-cuerpo").innerHTML = html; $("#editor-error").textContent = "";
  $("#editor-guardar").textContent = textoBoton || "Guardar cambios";
  $$("[data-i]", $("#editor")).forEach(el => el.innerHTML = icon(el.dataset.i));
  alGuardar = guardarFn; $("#editor").showModal(); $("#editor-cuerpo").scrollTop = 0;
}
function $$(s, raiz) { return Array.from((raiz||document).querySelectorAll(s)); }
$("#editor-form").addEventListener("submit", async e => {
  if (e.submitter && e.submitter.value === "guardar") {
    e.preventDefault();
    try { const ok = await alGuardar(); if (ok !== false) { $("#editor").close(); pintar(); } }
    catch (er) { $("#editor-error").textContent = er.message; }
  }
});
const campo = (id, label, valor, extra) => `<div class="campo ${extra&&extra.ancho?"ancho":""}"><label for="${id}">${label}</label>${extra&&extra.area ? `<textarea id="${id}">${esc(valor)}</textarea>` : `<input id="${id}" type="${extra&&extra.tipo||"text"}" value="${esc(valor)}" ${extra&&extra.ph?`placeholder="${esc(extra.ph)}"`:""}>`}${extra&&extra.ayuda?`<small>${extra.ayuda}</small>`:""}</div>`;

/* fichas (colores, ubicaciones, tallas extra) */
function editorFichas(id, valores, conColor) {
  return `<div class="fichas" id="${id}">${valores.map(v => fichaHTML(v, conColor)).join("")}</div>
  <div class="agregar-ficha"><input id="${id}-nuevo" placeholder="Escribe y presiona Agregar" ${conColor?`list="lista-colores"`:""}>${conColor?`<input type="color" id="${id}-hex" value="#082f58" aria-label="Tono del color" style="width:52px;padding:2px;flex:none">`:""}<button type="button" class="btn btn-borde btn-chico" data-agregar-ficha="${id}" data-color="${conColor?1:""}">${icon("plus")}Agregar</button></div>`;
}
function fichaHTML(v, conColor) { return `<span class="ficha" data-valor="${esc(v)}">${conColor?`<span class="punto" style="background:${esc(D.colores[v]||"#ddd")}"></span>`:""}${esc(v)}<button type="button" data-quitar-ficha aria-label="Quitar ${esc(v)}">${icon("x")}</button></span>`; }
const leerFichas = id => $$(`#${id} .ficha`).map(f => f.dataset.valor);
$("#editor").addEventListener("click", e => {
  const q = e.target.closest("[data-quitar-ficha]"); if (q) { q.closest(".ficha").remove(); return; }
  const a = e.target.closest("[data-agregar-ficha]");
  if (a) {
    const id = a.dataset.agregarFicha, inp = $(`#${id}-nuevo`), v = inp.value.trim(); if (!v) return inp.focus();
    if (leerFichas(id).some(x => normal(x) === normal(v))) { inp.value = ""; return; }
    if (a.dataset.color && !D.colores[v]) D.colores[v] = $(`#${id}-hex`).value;
    $(`#${id}`).insertAdjacentHTML("beforeend", fichaHTML(v, !!a.dataset.color)); inp.value = ""; inp.focus();
  }
});
$("#editor").addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id && e.target.id.endsWith("-nuevo")) { e.preventDefault(); $(`[data-agregar-ficha="${e.target.id.slice(0,-6)}"]`).click(); }
});

/* fotos */
async function subirFoto(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error("Elige una foto (JPG o PNG).");
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error("No se pudo leer la foto.")); i.src = URL.createObjectURL(file); });
  const max = 1400, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth*k); c.height = Math.round(img.naturalHeight*k);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
  const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", .86));
  let r; try { r = await fetch(`${SB}/functions/v1/emr-foto`, {method:"POST", headers:{apikey:KEY,"x-emr-token":sesion.token,"Content-Type":"image/jpeg"}, body:blob}); }
  catch { throw new Error("Sin conexión para subir la foto."); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.url) { if (r.status === 401) { const e = new Error("Tu sesión terminó."); e.sesion = true; throw e; } throw new Error(d.error || "No se pudo subir la foto."); }
  return d.url;
}
function editorFoto(id, actual) {
  return `<div class="foto-editor"><div class="marco" id="${id}-marco">${actual?`<img src="${esc(foto(actual))}" alt="">`:icon("photo")}</div>
  <div style="display:grid;gap:8px"><label class="btn btn-borde" style="cursor:pointer">${icon("photo")}${actual?"Cambiar foto":"Subir foto"}<input type="file" accept="image/*" id="${id}-archivo" hidden></label>
  <small class="suave">Desde el celular puedes tomarla con la cámara.</small><input type="hidden" id="${id}" value="${esc(actual||"")}"></div></div>`;
}
$("#editor").addEventListener("change", async e => {
  const t = e.target; if (!t.id || !t.id.endsWith("-archivo") || !t.files[0]) return;
  const id = t.id.slice(0,-8), marco = $(`#${id}-marco`);
  marco.innerHTML = '<small class="suave">Subiendo…</small>'; $("#editor-guardar").disabled = true;
  try { const url = await subirFoto(t.files[0]); $(`#${id}`).value = url; marco.innerHTML = `<img src="${esc(url)}" alt="">`; }
  catch (er) { marco.innerHTML = icon("photo"); $("#editor-error").textContent = er.message; if (er.sesion) manejar(er); }
  finally { $("#editor-guardar").disabled = false; t.value = ""; }
});

/* editor de prenda */
function editarPrenda(id) {
  const nueva = !id;
  const p = nueva ? {id:"", ref:"", linea:(D.lineas[0]||{}).nombre||"", nombre:"", img:"", descripcion:"", colores:[], tallas:["S","M","L","XL"], tela:"", gramaje:"", uso:"", cuidados:"", tecnicas:["Bordado","Estampado"], ubicaciones:["Pecho","Espalda","Manga"], minimo:"", plazo:"", activa:true}
                  : D.prendas.find(x => x.id === id);
  const extrasTalla = lista(p.tallas).filter(t => !TALLAS.includes(t));
  const extrasTec = lista(p.tecnicas).filter(t => !TECNICAS.includes(t));
  abrirEditor(nueva ? "Nueva prenda" : "Editar prenda", `
    <datalist id="lista-colores">${Object.keys(D.colores).map(c => `<option value="${esc(c)}">`).join("")}</datalist>
    <div class="campo ancho"><span class="rotulo">Foto</span>${editorFoto("e-img", p.img)}</div>
    <div class="campos">
      ${campo("e-nombre","Nombre de la prenda *",p.nombre,{ph:"Ej. Camisa oxford manga larga"})}
      ${campo("e-ref","Referencia o código",p.ref===p.id?"":p.ref,{ph:"Ej. CAD011"})}
      <div class="campo"><label for="e-linea">Línea o categoría *</label><select id="e-linea">${D.lineas.map(l => `<option ${l.nombre===p.linea?"selected":""}>${esc(l.nombre)}</option>`).join("")}<option value="__nueva">+ Crear una línea nueva</option></select></div>
      <div class="campo"><span class="rotulo">En la tienda</span><label class="interruptor"><input type="checkbox" id="e-activa" ${p.activa!==false?"checked":""}>Mostrar esta prenda</label>
        <label class="interruptor"><input type="checkbox" id="e-dest" ${D.destacadas.includes(p.id)?"checked":""}>Destacar (sale de primera)</label></div>
      ${campo("e-desc","Descripción",p.descripcion,{area:1,ancho:1,ayuda:"Dos o tres frases que vendan la prenda."})}
      <div class="campo ancho"><span class="rotulo">Colores disponibles</span>${editorFichas("e-colores", lista(p.colores), true)}<small>Escribe el color, elige el tono y presiona Agregar.</small></div>
      <div class="campo ancho"><span class="rotulo">Tallas</span><div class="casillas">${TALLAS.map(t => `<label class="casilla"><input type="checkbox" name="talla" value="${t}" ${lista(p.tallas).includes(t)?"checked":""}>${t}</label>`).join("")}</div>
        <small>¿Otra talla (ej. 6, 8, 10 o 28, 30)? Agrégala aquí:</small>${editorFichas("e-tallas-extra", extrasTalla, false)}</div>
      ${campo("e-tela","Tela o composición",p.tela)}
      ${campo("e-gramaje","Gramaje",p.gramaje,{ph:"Ej. 180–220 g/m²"})}
      ${campo("e-uso","Uso recomendado",p.uso)}
      ${campo("e-cuidados","Cuidados de lavado",p.cuidados)}
      <div class="campo ancho"><span class="rotulo">Personalización con logo</span><div class="casillas">${TECNICAS.map(t => `<label class="casilla"><input type="checkbox" name="tecnica" value="${t}" ${lista(p.tecnicas).includes(t)?"checked":""}>${t}</label>`).join("")}</div>${extrasTec.length?`<small>Otras: ${esc(extrasTec.join(", "))}</small>`:""}</div>
      <div class="campo ancho"><span class="rotulo">Dónde puede ir el logo</span>${editorFichas("e-ubic", lista(p.ubicaciones), false)}<small>Sugeridas: ${UBICACIONES.join(", ")}.</small></div>
      ${campo("e-minimo","Pedido mínimo",p.minimo,{ph:"Ej. 12 unidades"})}
      ${campo("e-plazo","Tiempo de confección",p.plazo,{ph:"Ej. 8 a 12 días hábiles"})}
    </div>`, async () => {
    const nombre = $("#e-nombre").value.trim(); if (!nombre) throw new Error("Escribe el nombre de la prenda.");
    let linea = $("#e-linea").value;
    if (linea === "__nueva") { linea = (prompt("Nombre de la nueva línea:") || "").trim(); if (!linea) throw new Error("Escribe el nombre de la línea."); if (!D.lineas.some(l => l.nombre === linea)) D.lineas.push({id:"linea-"+Date.now(), nombre:linea, icono:"tag"}); }
    const tallas = [...$$('input[name=talla]:checked').map(i => i.value), ...leerFichas("e-tallas-extra")];
    if (!tallas.length) throw new Error("Marca al menos una talla.");
    const datos = {nombre, linea, ref:$("#e-ref").value.trim(), img:$("#e-img").value, descripcion:$("#e-desc").value.trim(), colores:leerFichas("e-colores"), tallas,
      tela:$("#e-tela").value.trim(), gramaje:$("#e-gramaje").value.trim(), uso:$("#e-uso").value.trim(), cuidados:$("#e-cuidados").value.trim(),
      tecnicas:[...$$('input[name=tecnica]:checked').map(i => i.value), ...extrasTec], ubicaciones:leerFichas("e-ubic"), minimo:$("#e-minimo").value.trim(), plazo:$("#e-plazo").value.trim(), activa:$("#e-activa").checked};
    let obj;
    if (nueva) { obj = {id:idUnico(datos.ref || nombre), ...datos}; if (!obj.ref) obj.ref = obj.id; D.prendas.unshift(obj); }
    else { obj = p; Object.assign(obj, datos); if (!obj.ref) obj.ref = obj.id; }
    const i = D.destacadas.indexOf(obj.id);
    if ($("#e-dest").checked && i < 0) D.destacadas.unshift(obj.id); if (!$("#e-dest").checked && i >= 0) D.destacadas.splice(i,1);
    await guardar(nueva ? "Prenda creada." : "Cambios guardados.");
  }, nueva ? "Crear prenda" : "Guardar cambios");
}

/* Líneas */
function vLineas() {
  $("#vista").innerHTML = `
  <p class="ayuda">Las líneas son las categorías del catálogo (por ejemplo "Bioseguridad"). Aparecen como botones en la tienda, en este orden. Solo se muestran las que tienen prendas visibles.</p>
  <div class="herramientas"><button class="btn btn-azul" type="button" data-lnueva>${icon("plus")}Nueva línea</button></div>
  <div class="lista">${D.lineas.map((l,i) => { const n = D.prendas.filter(p => p.linea === l.nombre).length; return `<div class="fila">
    <span class="mini-icono">${icon(l.icono)}</span><div class="crece"><strong>${esc(l.nombre)}</strong><div class="suave">${n} prendas</div></div>
    <button class="btn-icono" type="button" data-lsubir="${i}" aria-label="Subir" ${i===0?"disabled":""}>${icon("up")}</button>
    <button class="btn-icono" type="button" data-lbajar="${i}" aria-label="Bajar" ${i===D.lineas.length-1?"disabled":""}>${icon("down")}</button>
    <button class="btn btn-azul btn-chico" type="button" data-leditar="${i}">${icon("edit")}Editar</button>
    <button class="btn btn-peligro btn-chico" type="button" data-lborrar="${i}">${icon("trash")}Borrar</button></div>`; }).join("")}</div>`;
}
$("#vista").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || seccion !== "lineas") return; const d = b.dataset;
  const mover = (i, j) => { [D.lineas[i], D.lineas[j]] = [D.lineas[j], D.lineas[i]]; guardar("Orden guardado."); vLineas(); };
  if ("lnueva" in d) editarLinea(-1);
  else if (d.leditar) editarLinea(+d.leditar);
  else if (d.lsubir) mover(+d.lsubir, +d.lsubir - 1);
  else if (d.lbajar) mover(+d.lbajar, +d.lbajar + 1);
  else if (d.lborrar) {
    const l = D.lineas[+d.lborrar]; const ps = D.prendas.filter(p => p.linea === l.nombre);
    if (ps.length) {
      const otras = D.lineas.filter(x => x !== l); if (!otras.length) return aviso("Debe quedar al menos una línea.");
      abrirEditor(`Borrar "${l.nombre}"`, `<p>Esta línea tiene ${ps.length} prendas. ¿A qué línea las pasamos?</p><div class="campo"><label for="e-destino">Pasar las prendas a</label><select id="e-destino">${otras.map(o => `<option>${esc(o.nombre)}</option>`).join("")}</select></div>`, async () => {
        const dest = $("#e-destino").value; ps.forEach(p => p.linea = dest); D.lineas = D.lineas.filter(x => x !== l); await guardar("Línea borrada y prendas movidas.");
      }, "Borrar línea");
    } else if (confirmar(`¿Borrar la línea "${l.nombre}"?`)) { D.lineas = D.lineas.filter(x => x !== l); guardar("Línea borrada."); vLineas(); }
  }
});
function editarLinea(i) {
  const l = i < 0 ? {id:"linea-"+Date.now(), nombre:"", icono:"tag"} : D.lineas[i];
  abrirEditor(i < 0 ? "Nueva línea" : "Editar línea", `
    ${campo("e-lnombre","Nombre de la línea *",l.nombre,{ph:"Ej. Línea gastronómica"})}
    <div class="campo"><span class="rotulo">Ícono</span><div class="iconos-linea">${ICONOS_LINEA.map(n => `<label title="${n}"><input type="radio" name="icono" value="${n}" ${n===l.icono?"checked":""}>${icon(n)}</label>`).join("")}</div></div>`, async () => {
    const nombre = $("#e-lnombre").value.trim(); if (!nombre) throw new Error("Escribe el nombre de la línea.");
    if (D.lineas.some(x => x !== l && normal(x.nombre) === normal(nombre))) throw new Error("Ya existe una línea con ese nombre.");
    if (i >= 0 && nombre !== l.nombre) D.prendas.forEach(p => { if (p.linea === l.nombre) p.linea = nombre; });
    l.nombre = nombre; l.icono = (document.querySelector('input[name=icono]:checked')||{}).value || "tag";
    if (i < 0) D.lineas.push(l);
    await guardar(i < 0 ? "Línea creada. Ahora agrégale prendas." : "Línea actualizada.");
  }, i < 0 ? "Crear línea" : "Guardar cambios");
}

/* Kits */
function vKits() {
  $("#vista").innerHTML = `
  <p class="ayuda">Los kits son paquetes de prendas por oficio (oficina, planta, clínica…). En la tienda se agregan al pedido con un clic.</p>
  <div class="herramientas"><button class="btn btn-azul" type="button" data-knuevo>${icon("plus")}Nuevo kit</button></div>
  <div class="lista">${D.kits.map((k,i) => `<div class="fila"><img src="${esc(foto(k.foto))}" alt=""><div class="crece"><strong>${esc(k.nombre)}</strong><div class="suave">${lista(k.ids).length} prendas · ${esc(k.texto)}</div></div>
    <button class="btn-icono" type="button" data-ksubir="${i}" aria-label="Subir" ${i===0?"disabled":""}>${icon("up")}</button>
    <button class="btn btn-azul btn-chico" type="button" data-keditar="${i}">${icon("edit")}Editar</button>
    <button class="btn btn-peligro btn-chico" type="button" data-kborrar="${i}">${icon("trash")}Borrar</button></div>`).join("") || '<div class="vacio">No hay kits.</div>'}</div>`;
}
$("#vista").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || seccion !== "kits") return; const d = b.dataset;
  if ("knuevo" in d) editarKit(-1);
  else if (d.keditar) editarKit(+d.keditar);
  else if (d.ksubir) { const i = +d.ksubir; [D.kits[i-1], D.kits[i]] = [D.kits[i], D.kits[i-1]]; guardar("Orden guardado."); vKits(); }
  else if (d.kborrar && confirmar("¿Borrar este kit?")) { D.kits.splice(+d.kborrar,1); guardar("Kit borrado."); vKits(); }
});
function editarKit(i) {
  const k = i < 0 ? {id:"kit-"+Date.now(), nombre:"", texto:"", foto:"", ids:[]} : D.kits[i];
  abrirEditor(i < 0 ? "Nuevo kit" : "Editar kit", `
    <div class="campo"><span class="rotulo">Foto del kit</span>${editorFoto("e-kfoto", k.foto)}</div>
    <div class="campos">${campo("e-knombre","Nombre del kit *",k.nombre,{ph:"Ej. Kit restaurante"})}${campo("e-ktexto","Texto corto",k.texto,{ph:"Ej. Chaqueta de chef, delantal y gorro."})}</div>
    <div class="campo"><span class="rotulo">Prendas del kit</span><input class="buscar" id="e-kbuscar" placeholder="Buscar prenda" style="margin-bottom:8px">
    <div class="selector-prendas" id="e-kprendas">${D.prendas.map(p => `<label data-n="${esc(normal(p.nombre+" "+p.ref))}"><input type="checkbox" value="${esc(p.id)}" ${lista(k.ids).includes(p.id)?"checked":""}><img src="${esc(foto(p.img))}" alt="">${esc(p.nombre)}</label>`).join("")}</div></div>`, async () => {
    const nombre = $("#e-knombre").value.trim(); if (!nombre) throw new Error("Escribe el nombre del kit.");
    const ids = $$("#e-kprendas input:checked").map(x => x.value); if (!ids.length) throw new Error("Marca al menos una prenda.");
    Object.assign(k, {nombre, texto:$("#e-ktexto").value.trim(), foto:$("#e-kfoto").value || (D.prendas.find(p => p.id === ids[0])||{}).img || "", ids});
    if (i < 0) D.kits.push(k); await guardar(i < 0 ? "Kit creado." : "Kit actualizado.");
  }, i < 0 ? "Crear kit" : "Guardar cambios");
  $("#e-kbuscar").oninput = e => { const q = normal(e.target.value); $$("#e-kprendas label").forEach(l => l.hidden = q && !l.dataset.n.includes(q)); };
}

/* Contacto */
function vContacto() {
  const c = D.config;
  $("#vista").innerHTML = `
  <p class="ayuda">Estos datos aparecen en la tienda. El número de WhatsApp es a donde llegan los pedidos.</p>
  <form id="f-contacto" class="campos" style="background:#fff;border:1px solid var(--linea);border-radius:12px;padding:20px">
    ${campo("c-wa","WhatsApp para pedidos *",(c.whatsapp||"").replace(/^57/,""),{tipo:"tel",ayuda:"Solo el número de celular, 10 dígitos. Ej. 3222098719"})}
    ${campo("c-tel","Teléfono como se muestra",c.telefonoVisible,{ph:"322 209 8719"})}
    ${campo("c-correo","Correo",c.correo,{tipo:"email"})}
    ${campo("c-marca","Nombre de la empresa",c.marca)}
    ${campo("c-dir","Dirección de la tienda",c.direccion,{ancho:1,ph:"Ej. Calle 13 # 20-45, Bogotá"})}
    ${campo("c-hor","Horario de atención",c.horario,{ancho:1,ph:"Ej. Lunes a viernes 8:00 a. m. a 6:00 p. m. · Sábados 9:00 a. m. a 1:00 p. m."})}
    <div class="campo ancho"><button class="btn btn-azul grande" type="submit">Guardar datos</button><p class="error" id="c-error"></p></div>
  </form>`;
  $("#f-contacto").onsubmit = e => {
    e.preventDefault(); const wa = $("#c-wa").value.replace(/\D/g,"");
    if (!/^3\d{9}$/.test(wa) && !/^573\d{9}$/.test(wa)) { $("#c-error").textContent = "El WhatsApp debe ser un celular de 10 dígitos que empiece por 3."; return; }
    Object.assign(D.config, {whatsapp:wa.length===10?"57"+wa:wa, telefonoVisible:$("#c-tel").value.trim(), correo:$("#c-correo").value.trim(), marca:$("#c-marca").value.trim()||"Eme R Trece", direccion:$("#c-dir").value.trim(), horario:$("#c-hor").value.trim()});
    guardar("Datos guardados. Ya se ven en la tienda.");
  };
}

/* Colores */
function vColores() {
  const usados = c => D.prendas.filter(p => lista(p.colores).includes(c)).length;
  $("#vista").innerHTML = `
  <p class="ayuda">El tono de cada color es el círculo que ve el cliente al elegir. Toca el círculo para cambiarlo.</p>
  <div class="herramientas"><input class="buscar" id="col-nombre" placeholder="Nombre del color nuevo" style="max-width:300px"><input type="color" id="col-hex" value="#082f58" style="width:56px;height:46px;border:1px solid var(--linea);border-radius:10px;padding:2px" aria-label="Tono"><button class="btn btn-azul" type="button" data-colnuevo>${icon("plus")}Agregar color</button></div>
  <div class="lista">${Object.entries(D.colores).map(([n,h]) => `<div class="fila"><input type="color" value="${esc(h)}" data-colhex="${esc(n)}" class="muestra" style="padding:0;cursor:pointer" aria-label="Tono de ${esc(n)}"><div class="crece"><strong>${esc(n)}</strong><div class="suave">En ${usados(n)} prendas</div></div><button class="btn btn-peligro btn-chico" type="button" data-colborrar="${esc(n)}">${icon("trash")}Borrar</button></div>`).join("")}</div>`;
}
$("#vista").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || seccion !== "colores") return;
  if ("colnuevo" in b.dataset) { const n = $("#col-nombre").value.trim(); if (!n) return $("#col-nombre").focus(); D.colores[n] = $("#col-hex").value; guardar("Color agregado."); vColores(); }
  if (b.dataset.colborrar) { const n = b.dataset.colborrar; if (D.prendas.some(p => lista(p.colores).includes(n)) && !confirmar(`"${n}" está en algunas prendas. Se dejará de mostrar el tono pero el nombre sigue. ¿Borrar?`)) return; delete D.colores[n]; guardar("Color borrado."); vColores(); }
});
$("#vista").addEventListener("change", e => { const t = e.target; if (t.dataset.colhex) { D.colores[t.dataset.colhex] = t.value; guardar("Tono actualizado."); } });

/* Usuarios */
async function vUsuarios() {
  $("#vista").innerHTML = '<p class="suave">Cargando…</p>';
  let us = []; try { us = await rpc("emr_usuarios", {p_token:sesion.token, p_accion:"listar", p_usuario:null, p_nombre:null, p_pin:null}); } catch (e) { return manejar(e); }
  $("#vista").innerHTML = `
  <p class="ayuda">Crea un perfil para cada persona que maneje la tienda. Entran con su PIN; la primera vez el sistema les pide crear uno propio.</p>
  <form id="f-usuario" class="campos" style="background:#fff;border:1px solid var(--linea);border-radius:12px;padding:20px;margin-bottom:18px">
    ${campo("u-nombre","Nombre que se muestra *","",{ph:"Ej. Laura Ventas"})}${campo("u-usuario","Usuario (sin espacios) *","",{ph:"Ej. laura"})}
    ${campo("u-pin","PIN inicial (4 a 8 números) *","",{tipo:"tel",ayuda:"Dáselo a la persona; al entrar lo cambia por uno propio."})}
    <div class="campo" style="align-self:end"><button class="btn btn-azul" type="submit">${icon("plus")}Crear perfil</button></div>
  </form>
  <div class="lista">${us.map(u => `<div class="fila"><span class="inicial">${esc((u.nombre||"?")[0])}</span><div class="crece"><strong>${esc(u.nombre)}</strong><div class="suave">Usuario: ${esc(u.usuario)}${u.debe_cambiar?" · Aún no ha creado su PIN":""}${u.usuario===sesion.usuario?" · Eres tú":""}</div></div>
    <button class="btn btn-borde btn-chico" type="button" data-ureset="${esc(u.usuario)}">Reiniciar PIN</button>
    ${u.usuario!==sesion.usuario?`<button class="btn btn-peligro btn-chico" type="button" data-uborrar="${esc(u.usuario)}">${icon("trash")}Borrar</button>`:""}</div>`).join("")}</div>`;
  $("#f-usuario").onsubmit = async e => {
    e.preventDefault();
    try { await rpc("emr_usuarios", {p_token:sesion.token, p_accion:"crear", p_usuario:$("#u-usuario").value || slug($("#u-nombre").value), p_nombre:$("#u-nombre").value, p_pin:$("#u-pin").value}); aviso("Perfil creado."); vUsuarios(); }
    catch (er) { manejar(er); }
  };
}
$("#vista").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b || seccion !== "usuarios") return;
  try {
    if (b.dataset.ureset) { const pin = prompt("PIN temporal (4 a 8 números). La persona lo cambia al entrar:"); if (!pin) return; await rpc("emr_usuarios", {p_token:sesion.token, p_accion:"reiniciar", p_usuario:b.dataset.ureset, p_nombre:null, p_pin:pin}); aviso("PIN reiniciado."); }
    if (b.dataset.uborrar) { if (!confirmar("¿Borrar este perfil?")) return; await rpc("emr_usuarios", {p_token:sesion.token, p_accion:"borrar", p_usuario:b.dataset.uborrar, p_nombre:null, p_pin:null}); aviso("Perfil borrado."); vUsuarios(); }
  } catch (er) { manejar(er); }
});

/* arranque */
(async () => {
  if (!sesion) return mostrarEntrada();
  try { const y = await rpc("emr_yo", {p_token:sesion.token}); if (y.debe_cambiar) return mostrarEntrada(); await abrirPanel(); }
  catch { guardarSesion(null); mostrarEntrada(); }
})();
})();
