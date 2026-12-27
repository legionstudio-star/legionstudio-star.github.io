/* Imperia · versión publicada (legionestudio.com/imperia).
   Reemplaza la API del servidor local por la base compartida en Supabase (funciones imp_*).
   Los dos dueños (Alejandro y Hernández) ven y editan los mismos datos. */
(() => {
  "use strict";
  const SB = "https://cbvzwwhdfxwlujmninov.supabase.co";
  const KEY = "sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9";
  const KS = "imperia.sesion";
  let PERFILES = [["alejandro", "Alejandro"], ["hernandez", "Hernández"]];
  const ESTADOS = ["Recibido", "En preparación", "Entregado", "Cancelado"];
  const base = new URL(".", document.currentScript.src).href;
  const fetchReal = window.fetch.bind(window);
  const esAdmin = document.documentElement.dataset.pagina === "admin";
  const rutaMedia = v => typeof v === "string" && v.startsWith("/media/") ? base + v.slice(1) : v;
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);

  let sesion = null; try { sesion = JSON.parse(localStorage.getItem(KS)); } catch {}
  const guardarSesion = s => { sesion = s; try { s ? localStorage.setItem(KS, JSON.stringify(s)) : localStorage.removeItem(KS); } catch {} };
  let versionVista = null;   // versión de los datos que tiene este panel
  window.imperiaNombre = sesion && sesion.nombre;

  async function rpc(fn, args) {
    let r;
    try {
      r = await fetchReal(`${SB}/rest/v1/rpc/${fn}`, {method: "POST", headers: {apikey: KEY, "Content-Type": "application/json"}, body: JSON.stringify(args || {})});
    } catch { throw new Error("Sin conexión. Revisa tu internet e intenta de nuevo."); }
    const txt = await r.text(); const data = txt ? JSON.parse(txt) : null;
    if (!r.ok) {
      const msg = data && (data.message || data.error) || "";
      if (msg === "SESION") { guardarSesion(null); const e = new Error("Tu sesión terminó. Vuelve a entrar."); e.sesion = true; throw e; }
      if (msg === "SOLO_DUENO") throw new Error("Esto solo lo puede hacer un dueño.");
      if (msg === "CAMBIAR_PIN") { const e = new Error("Primero cambia tu PIN."); e.cambiar = true; throw e; }
      throw new Error("No se pudo completar la operación. Intenta de nuevo.");
    }
    if (data && data.error) throw new Error(data.error);
    return data;
  }

  /* ---------- datos iniciales (solo la primera vez que la base está vacía) ---------- */
  function sembrarPedidos(products) {
    const nombres = ["Valentina Ríos", "Camila Herrera", "Daniela Pardo", "Laura Gómez", "Mariana Torres", "Sofía Castaño", "Juliana Mejía", "Andrea Salazar", "Natalia Rojas", "Paula Restrepo", "Carolina Vélez", "Isabella Duarte", "Manuela Ortiz", "Sara Quintero"];
    let semilla = 26; const azar = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
    const elegir = a => a[Math.floor(azar() * a.length)];
    const pedidos = [];
    for (let d = 29; d >= 0; d--) {
      const k = elegir([0, 1, 1, 1, 2, 2, 3]) + (d < 8 ? 1 : 0);
      for (let n = 0; n < k; n++) {
        const items = [...products].sort(() => azar() - .5).slice(0, elegir([1, 1, 1, 2, 2, 3]))
          .map(p => ({id: p.id, name: p.name, price: p.price, quantity: elegir([1, 1, 1, 2])}));
        const status = d > 6 ? elegir(["Entregado", "Entregado", "Entregado", "Entregado", "Entregado", "Cancelado"]) : d > 2 ? elegir(["Entregado", "Entregado", "En preparación"]) : elegir(["Recibido", "Recibido", "En preparación"]);
        const created = new Date(Date.now() - d * 864e5 - Math.floor(azar() * 10 * 36e5)).toISOString();
        pedidos.push({reference: "IMP-" + hex(5), name: elegir(nombres), contact: "300 " + (1000000 + Math.floor(azar() * 8999999)), items, total: items.reduce((s, i) => s + i.price * i.quantity, 0), created, status, ejemplo: true});
      }
    }
    return pedidos.sort((a, b) => b.created.localeCompare(a.created));
  }
  async function datosIniciales() {
    const inicial = await (await fetchReal(base + "catalogo-inicial.json")).json();
    const categories = inicial.categories.map(c => ({...c, version: 1}));
    const products = inicial.products.map(p => ({...p, active: !!p.active, version: 1}));
    if (products[2]) products[2].stock = 2;
    if (products[6]) products[6].stock = 0;
    return {categories, products, orders: sembrarPedidos(products), meta: 6000000};
  }

  async function leer() {
    const r = await rpc("imp_admin_leer", {p_token: sesion && sesion.token});
    if (r.datos) return r;
    const datos = await datosIniciales();
    const g = await rpc("imp_admin_guardar", {p_token: sesion.token, p_datos: datos, p_version: r.version});
    if (g.conflicto) return leer();
    return {datos, version: g.version};
  }
  /* Aplica un cambio sobre los datos más recientes; si el otro dueño guardó al mismo tiempo, se reintenta sobre lo suyo. */
  async function mutar(cambio) {
    for (let intento = 0; intento < 5; intento++) {
      const {datos, version} = await leer();
      const error = cambio(datos);
      if (error) return error;
      const g = await rpc("imp_admin_guardar", {p_token: sesion.token, p_datos: datos, p_version: version});
      if (!g.conflicto) { versionVista = g.version; return respuesta({ok: true}); }
    }
    return falla("Hubo muchos cambios a la vez. Intenta de nuevo.", 409);
  }

  const respuesta = (obj, codigo = 200) => new Response(JSON.stringify(obj), {status: codigo, headers: {"Content-Type": "application/json"}});
  const falla = (msg, codigo = 400) => respuesta({error: msg}, codigo);
  const conMedia = o => JSON.parse(JSON.stringify(o), (k, v) => k === "image" || k === "puesto" ? rutaMedia(v) : v);
  const slug = t => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

  async function achicarFoto(b64) {
    const img = new Image(); img.src = "data:image/*;base64," + b64;
    await img.decode();
    const lado = 1100, f = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .82);
  }

  async function api(ruta, op) {
    const data = op && op.body ? JSON.parse(op.body) : null;
    if (ruta === "/api/catalog") {
      let cat = await rpc("imp_catalogo");
      if (!cat) { const i = await datosIniciales(); cat = {categories: i.categories, products: i.products.filter(p => p.active)}; }
      return respuesta(conMedia(cat));
    }
    if (ruta === "/api/orders") {
      const r = await rpc("imp_pedido", {p_items: (data.items || []).map(i => ({id: i.id, quantity: i.quantity})), p_nombre: String(data.name || ""), p_contacto: String(data.contact || "")});
      return respuesta(r);
    }
    if (ruta === "/api/session") return respuesta({ok: true});
    if (!ruta.startsWith("/api/admin")) return falla("Ruta no disponible", 404);
    if (!sesion) return falla("Ingresa con tu perfil para administrar.", 401);
    if (ruta === "/api/admin") { const r = await leer(); versionVista = r.version; return respuesta({...conMedia(r.datos), _rol: r.rol || "dueno", _usuario: r.usuario}); }
    if (ruta === "/api/admin/upload") return respuesta({image: await achicarFoto(data.data)});
    if (ruta === "/api/admin/meta") return mutar(d => { d.meta = Math.max(100000, Math.round(Number(data.meta) || 0)); });
    if (ruta === "/api/admin/category" || ruta === "/api/admin/product") {
      const esCat = ruta.endsWith("category");
      return mutar(d => {
        const lista = esCat ? d.categories : d.products;
        const i = lista.findIndex(x => x.id === data.id);
        if (data.action === "delete") {
          if (esCat && d.products.some(p => p.category === data.id)) return falla("Esta categoría tiene piezas. Muévelas antes de eliminarla.");
          if (i >= 0) lista.splice(i, 1); return;
        }
        const nombre = String(data.name || "").trim();
        if (!nombre) return falla("Escribe un nombre.");
        if (esCat) {
          if (i >= 0) { lista[i].name = nombre; lista[i].version = (lista[i].version || 1) + 1; } else lista.push({id: slug(nombre) + "-" + hex(2).toLowerCase(), name: nombre, version: 1});
          return;
        }
        const img = data.image && data.image.startsWith(base) ? "/" + data.image.slice(base.length) : data.image;
        const pieza = {name: nombre, category: data.category, price: Math.max(0, Math.round(data.price || 0)), stock: Math.max(0, Math.round(data.stock || 0)), description: String(data.description || ""), image: img, active: !!data.active};
        if (!pieza.image) return falla("Agrega una fotografía.");
        if (i >= 0) Object.assign(lista[i], pieza, {version: (lista[i].version || 1) + 1}); else lista.push({id: slug(nombre) + "-" + hex(2).toLowerCase(), ...pieza, version: 1});
      });
    }
    if (ruta === "/api/admin/order") {
      return mutar(d => {
        const o = d.orders.find(x => x.reference === data.reference);
        if (!o || !ESTADOS.includes(data.status)) return falla("Pedido no encontrado.");
        if (data.status === "Cancelado" && o.status !== "Cancelado") o.items.forEach(it => { const p = d.products.find(x => x.id === it.id); if (p) { p.stock += it.quantity; p.version = (p.version || 1) + 1; } });
        o.status = data.status;
      });
    }
    return falla("Ruta no disponible", 404);
  }

  window.fetch = (entrada, op) => {
    const url = typeof entrada === "string" ? entrada : entrada.url;
    if (url.startsWith("/api/")) return api(url.split("?")[0], op).catch(e => {
      const panel = document.getElementById("panel");
      if (e.sesion && panel && !panel.hidden) setTimeout(() => location.reload(), 1200);
      return falla(e.message || "Error de conexión", e.sesion ? 401 : 500);
    });
    return fetchReal(entrada, op);
  };

  if (!esAdmin) return;

  /* Lo que usa el panel para editar todo sobre los datos más recientes. */
  async function fotoLista(archivo, lado = 1400) {
    if (archivo.size > 25 * 1024 * 1024) throw new Error("La foto pesa más de 25 MB.");
    const url = URL.createObjectURL(archivo), img = new Image(); img.src = url;
    try { await img.decode(); } catch { throw new Error("No se pudo leer la foto. Usa JPG, PNG o WebP."); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    const f = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .86).split(",")[1];
  }
  window.imperia = {
    rpc: (fn, args) => rpc(fn, {p_token: sesion && sesion.token, ...args}),
    async mutar(cambio) { const r = await mutar(d => { const e = cambio(d); return e ? falla(e) : null; }); const j = await r.json(); if (!r.ok) throw new Error(j.error); },
    async subirFoto(archivo, lado) { const r = await rpc("imp_foto_subir", {p_token: sesion && sesion.token, p_b64: await fotoLista(archivo, lado)}); return `${SB}/rest/v1/rpc/imp_foto?p_id=${r.id}&apikey=${KEY}`; }
  };

  /* ---------- acceso: perfil + PIN, y cambio obligatorio la primera vez ---------- */
  const est = document.createElement("style");
  est.textContent = `.imp-acceso{max-width:340px;margin:28px auto 0;display:grid;gap:14px;text-align:left}
.imp-perfiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.imp-perfil{display:grid;justify-items:center;gap:8px;padding:18px 10px;border:1px solid var(--linea);border-radius:18px;background:transparent;color:var(--tinta);font:inherit;cursor:pointer;transition:.2s}
.imp-perfil:hover,.imp-perfil[aria-pressed="true"]{border-color:var(--oro2,#d8bd85);background:#d8bd8512}
.imp-perfil b{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:400 24px Italiana,serif;color:#1b160e;background:var(--brillo,linear-gradient(135deg,#f3e5c4,#a9864c))}
.imp-acceso input{text-align:center;font-size:22px;letter-spacing:.4em}
.imp-msg{color:#d98a7c;min-height:1.5em;text-align:center;margin:0!important}
.imp-nota{color:var(--muted);font-size:13px;text-align:center;margin:0!important}
.imp-cuenta{display:inline-flex;gap:8px;align-items:center}.imp-cuenta button,.banda .visitar{min-height:34px;padding:6px 14px;white-space:nowrap}
@media(max-width:760px){.imp-cuenta .imp-quien,.imp-cuenta .imp-largo{display:none}.imp-cuenta{gap:6px}.banda .visitar,.imp-cuenta button{padding:6px 11px;font-size:12px}.banda .marca img{width:112px;height:auto}}`;
  document.head.append(est);

  function pantalla(html) {
    const caja = document.getElementById("acceso");
    caja.hidden = false; document.getElementById("panel").hidden = true;
    caja.innerHTML = html;
    return caja;
  }
  async function formularioPin(perfilElegido) {
    try { const l = await rpc("imp_perfiles"); if (l && l.length) PERFILES = l.map(p => [p.usuario, p.nombre]); } catch {}
    const caja = pantalla(`<h1>Centro de <em>mando.</em></h1><p>Elige tu perfil e ingresa tu PIN.</p>
      <form class="imp-acceso" id="imp-login">
        <div class="imp-perfiles">${PERFILES.map(([u, n]) => `<button type="button" class="imp-perfil" data-u="${u}" aria-pressed="${u === perfilElegido}"><b>${esc(n[0])}</b>${esc(n)}</button>`).join("")}</div>
        <label>PIN<input id="imp-pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" required></label>
        <button class="primario" type="submit">Entrar</button>
        <p class="imp-msg" role="alert"></p>
      </form>`);
    let elegido = perfilElegido || null;
    const msg = caja.querySelector(".imp-msg");
    caja.querySelectorAll(".imp-perfil").forEach(b => b.onclick = () => {
      elegido = b.dataset.u; caja.querySelectorAll(".imp-perfil").forEach(x => x.setAttribute("aria-pressed", x === b)); caja.querySelector("#imp-pin").focus();
    });
    caja.querySelector("#imp-login").onsubmit = async e => {
      e.preventDefault(); msg.textContent = "";
      if (!elegido) { msg.textContent = "Elige tu perfil."; return; }
      const pin = caja.querySelector("#imp-pin").value, boton = e.target.querySelector("[type=submit]");
      boton.disabled = true;
      try {
        const r = await rpc("imp_login", {p_usuario: elegido, p_pin: pin});
        guardarSesion({token: r.token, usuario: r.usuario, nombre: r.nombre});
        if (r.debe_cambiar) formularioCambio(true, pin); else location.reload();
      } catch (err) { msg.textContent = err.message; boton.disabled = false; }
    };
  }
  function formularioCambio(obligatorio, pinActual) {
    const nombre = sesion.nombre;
    const caja = pantalla(`<h1>${obligatorio ? `Bienvenido, <em>${esc(nombre)}.</em>` : "Cambiar <em>PIN.</em>"}</h1>
      <p>${obligatorio ? "Es tu primer ingreso. Crea tu PIN personal: solo tú lo sabrás." : "Elige un PIN nuevo de 4 a 8 números."}</p>
      <form class="imp-acceso" id="imp-cambio">
        ${pinActual ? "" : `<label>PIN actual<input name="actual" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" required></label>`}
        <label>PIN nuevo<input name="nuevo" type="password" inputmode="numeric" autocomplete="new-password" minlength="4" maxlength="8" pattern="[0-9]{4,8}" required></label>
        <label>Repite el PIN nuevo<input name="repite" type="password" inputmode="numeric" autocomplete="new-password" minlength="4" maxlength="8" required></label>
        <button class="primario" type="submit">Guardar PIN</button>
        ${obligatorio ? "" : `<button class="secundario" type="button" id="imp-volver">Volver al panel</button>`}
        <p class="imp-nota">Con este PIN entrarás desde cualquier celular o computador.</p>
        <p class="imp-msg" role="alert"></p>
      </form>`);
    caja.querySelector("input").focus();
    const volver = caja.querySelector("#imp-volver"); if (volver) volver.onclick = () => location.reload();
    caja.querySelector("#imp-cambio").onsubmit = async e => {
      e.preventDefault();
      const f = e.target.elements, msg = caja.querySelector(".imp-msg");
      msg.textContent = "";
      if (f.nuevo.value !== f.repite.value) { msg.textContent = "Los dos PIN nuevos no coinciden."; return; }
      const boton = e.target.querySelector("[type=submit]"); boton.disabled = true;
      try {
        await rpc("imp_cambiar_pin", {p_token: sesion.token, p_actual: pinActual || f.actual.value, p_nuevo: f.nuevo.value});
        pantalla(`<h1>Listo, <em>${esc(nombre)}.</em></h1><p>Tu PIN quedó guardado. Entrando al panel…</p>`);
        setTimeout(() => location.reload(), 1100);
      } catch (err) { msg.textContent = err.message; boton.disabled = false; }
    };
  }
  function barraCuenta() {
    const banda = document.querySelector(".banda"); if (!banda || banda.querySelector(".imp-cuenta")) return;
    const c = document.createElement("span"); c.className = "imp-cuenta";
    c.innerHTML = `<span class="imp-quien" style="font-size:12px;color:var(--muted)">${esc(sesion.nombre)}</span><button class="secundario" type="button" data-imp="pin"><span class="imp-largo">Cambiar </span>PIN</button><button class="secundario" type="button" data-imp="salir">Salir</button>`;
    banda.append(c);
    c.querySelector('[data-imp="pin"]').onclick = () => formularioCambio(false);
    c.querySelector('[data-imp="salir"]').onclick = async () => { try { await rpc("imp_salir", {p_token: sesion.token}); } catch {} guardarSesion(null); location.reload(); };
  }
  /* Cuando el otro dueño cambia algo, este panel se actualiza solo. */
  function vigilarCambios() {
    const revisar = async () => {
      if (document.hidden || !sesion || versionVista == null) return;
      if (document.getElementById("editor")?.open || window.imperiaSinGuardar) return;
      try {
        const v = await rpc("imp_admin_version", {p_token: sesion.token});
        if (v.version !== versionVista && typeof window.cargar === "function") {
          await window.cargar();
          const aviso = document.getElementById("aviso");
          if (aviso && v.por && v.por !== sesion.nombre) aviso.textContent = v.por === "Tienda" ? "Entró un pedido nuevo desde la tienda." : `${v.por} hizo cambios. El panel ya está actualizado.`;
        }
      } catch {}
    };
    setInterval(revisar, 12000);
    document.addEventListener("visibilitychange", revisar);
    window.addEventListener("focus", revisar);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    if (!document.getElementById("acceso")) return;
    if (!sesion) { window.cargar = () => {}; return formularioPin(); }
    try {
      const yo = await rpc("imp_yo", {p_token: sesion.token});
      guardarSesion({...sesion, nombre: yo.nombre}); window.imperiaNombre = yo.nombre;
      if (yo.debe_cambiar) return formularioCambio(true);
      barraCuenta(); vigilarCambios();
    } catch { guardarSesion(null); formularioPin(); }
  }, {once: true});
})();
