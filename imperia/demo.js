/* Imperia · modo demo publicado (legionestudio.com/imperia).
   Reemplaza la API del servidor local por datos guardados en este navegador. */
(() => {
  "use strict";
  const PIN = "2026";
  const K = "imperia.demo.v1";
  const ESTADOS = ["Recibido", "En preparación", "Entregado", "Cancelado"];
  const base = new URL(".", document.currentScript.src).href;
  const fetchReal = window.fetch.bind(window);
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };
  let memoria = null;
  const guardar = db => { memoria = db; try { localStorage.setItem(K, JSON.stringify(db)); } catch {} };
  const rutaMedia = v => typeof v === "string" && v.startsWith("/media/") ? base + v.slice(1) : v;
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, "0")).join("").toUpperCase();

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
        pedidos.push({reference: "IMP-" + hex(5), name: elegir(nombres), contact: "300 " + (1000000 + Math.floor(azar() * 8999999)), items, total: items.reduce((s, i) => s + i.price * i.quantity, 0), created, status});
      }
    }
    return pedidos.sort((a, b) => b.created.localeCompare(a.created));
  }

  async function db() {
    if (memoria) return memoria;
    const guardada = leer();
    if (guardada && guardada.products) return (memoria = guardada);
    const inicial = await (await fetchReal(base + "catalogo-inicial.json")).json();
    const categories = inicial.categories.map(c => ({...c, version: 1}));
    const products = inicial.products.map(p => ({...p, active: !!p.active, version: 1}));
    if (products[2]) products[2].stock = 2;
    if (products[6]) products[6].stock = 0;
    const nueva = {categories, products, orders: sembrarPedidos(products)};
    guardar(nueva);
    return nueva;
  }
  const respuesta = (obj, codigo = 200) => new Response(JSON.stringify(obj), {status: codigo, headers: {"Content-Type": "application/json"}});
  const falla = (msg, codigo = 400) => respuesta({error: msg}, codigo);
  const conMedia = o => JSON.parse(JSON.stringify(o), (k, v) => k === "image" ? rutaMedia(v) : v);
  const autorizado = () => { try { return sessionStorage.getItem("imperia.pin") === "ok"; } catch { return false; } };
  const slug = t => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";

  async function api(ruta, op) {
    const data = op && op.body ? JSON.parse(op.body) : null;
    const d = await db();
    if (ruta === "/api/catalog") {
      return respuesta(conMedia({categories: d.categories.map(({version, ...c}) => c), products: d.products.filter(p => p.active).map(({version, ...p}) => p)}));
    }
    if (ruta === "/api/orders") {
      let total = 0; const items = [];
      for (const it of data.items || []) {
        const p = d.products.find(x => x.id === it.id && x.active);
        if (!p) return falla("Una pieza ya no está disponible. Actualiza tu bolsa.", 409);
        if (p.stock < it.quantity) return falla(`Disponibilidad actual de ${p.name}: ${p.stock}.`, 409);
        items.push({id: p.id, name: p.name, price: p.price, quantity: it.quantity}); total += p.price * it.quantity;
      }
      items.forEach(i => { const p = d.products.find(x => x.id === i.id); p.stock -= i.quantity; p.version++; });
      const ref = "IMP-" + hex(5);
      d.orders.unshift({reference: ref, name: String(data.name || "").slice(0, 120), contact: String(data.contact || "").slice(0, 180), items, total, created: new Date().toISOString(), status: "Recibido"});
      guardar(d); return respuesta({reference: ref, total});
    }
    if (ruta === "/api/session") return respuesta({ok: true});
    if (!ruta.startsWith("/api/admin")) return falla("Ruta no disponible", 404);
    if (!autorizado()) return falla("Ingresa el PIN para administrar.", 401);
    if (ruta === "/api/admin") return respuesta(conMedia(d));
    if (ruta === "/api/admin/upload") return respuesta({image: "data:image/jpeg;base64," + data.data});
    if (ruta === "/api/admin/category" || ruta === "/api/admin/product") {
      const lista = ruta.endsWith("category") ? d.categories : d.products;
      const i = lista.findIndex(x => x.id === data.id);
      if (data.action === "delete") {
        if (ruta.endsWith("category") && d.products.some(p => p.category === data.id)) return falla("Esta categoría tiene piezas. Muévelas antes de eliminarla.");
        if (i >= 0) lista.splice(i, 1); guardar(d); return respuesta({ok: true});
      }
      const nombre = String(data.name || "").trim();
      if (!nombre) return falla("Escribe un nombre.");
      if (ruta.endsWith("category")) {
        if (i >= 0) { lista[i].name = nombre; lista[i].version++; } else lista.push({id: slug(nombre) + "-" + hex(2).toLowerCase(), name: nombre, version: 1});
      } else {
        const img = data.image && data.image.startsWith(base) ? "/" + data.image.slice(base.length) : data.image;
        const pieza = {name: nombre, category: data.category, price: Math.max(1, Math.round(data.price || 0)), stock: Math.max(0, Math.round(data.stock || 0)), description: String(data.description || ""), image: img, active: !!data.active};
        if (!pieza.image) return falla("Agrega una fotografía.");
        if (i >= 0) Object.assign(lista[i], pieza, {version: lista[i].version + 1}); else lista.push({id: slug(nombre) + "-" + hex(2).toLowerCase(), ...pieza, version: 1});
      }
      try { guardar(d); } catch { return falla("La foto es muy pesada para la demo."); }
      return respuesta({ok: true});
    }
    if (ruta === "/api/admin/order") {
      const o = d.orders.find(x => x.reference === data.reference);
      if (!o || !ESTADOS.includes(data.status)) return falla("Pedido no encontrado.");
      if (data.status === "Cancelado" && o.status !== "Cancelado") o.items.forEach(it => { const p = d.products.find(x => x.id === it.id); if (p) { p.stock += it.quantity; p.version++; } });
      o.status = data.status; guardar(d); return respuesta({ok: true});
    }
    return falla("Ruta no disponible", 404);
  }

  window.fetch = (entrada, op) => {
    const url = typeof entrada === "string" ? entrada : entrada.url;
    if (url.startsWith("/api/")) return api(url.split("?")[0], op).catch(e => falla(e.message || "Error en la demo", 500));
    return fetchReal(entrada, op);
  };

  // Acceso con PIN en el panel
  if (document.documentElement.dataset.pagina === "admin" && !autorizado()) {
    document.addEventListener("DOMContentLoaded", () => {
      const caja = document.getElementById("acceso");
      if (!caja) return;
      caja.innerHTML = '<h1>Centro de <em>mando.</em></h1><form id="pin-form" style="max-width:320px;margin:28px auto 0;display:grid;gap:12px"><label>PIN de administración<input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" required style="text-align:center;font-size:22px;letter-spacing:.4em"></label><button class="primario" type="submit">Entrar</button><p id="mensaje-acceso" role="alert" style="color:#d98a7c;min-height:1.5em"></p></form>';
      document.getElementById("pin").focus();
      document.getElementById("pin-form").onsubmit = e => {
        e.preventDefault();
        if (document.getElementById("pin").value === PIN) { try { sessionStorage.setItem("imperia.pin", "ok"); } catch {} location.reload(); }
        else document.getElementById("mensaje-acceso").textContent = "PIN incorrecto.";
      };
    }, {once: true});
  }
})();
