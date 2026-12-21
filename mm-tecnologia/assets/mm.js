/* MM Accesorios Tecnología · página del QR del acrílico (demo Legion Estudio)
   Redes + catálogo + ubicación + ruleta de premios + Club de Fans + panel de la tienda.
   Demo: todo se guarda en localStorage de este dispositivo. */
(() => {
  // ====== DATOS DEL NEGOCIO (cambiar por los reales) ======
  const NEG = {
    nombre: "MM Accesorios Tecnología",
    wa: "573138181209",                       // WhatsApp principal (con 57)
    wa2: "573124064161",                      // segundo WhatsApp (20-dic)
    ig: "https://www.instagram.com/mymaccesorios_tecnologiamovil",
    fb: "https://www.facebook.com/share/1BDoeYjqv9/?mibextid=wwXIfr",
    tt: "https://www.tiktok.com/@multija1",
    catalogo: "",                             // enlace al catálogo de WhatsApp; vacío = abre chat
    sedes: [
      { n: "MM 1", dir: "Carrera 112A # 75B-11", maps: "https://maps.app.goo.gl/VFq6tVyQXPgznqxK7" },
      { n: "MM 2", dir: "Carrera 112A # 75B-05", maps: "https://maps.app.goo.gl/jHcPrR687YXpo2Xs7" },
      { n: "MM 3", dir: "Carrera 113 # 77-03", maps: "https://maps.app.goo.gl/Aes2drh8akgMJRSJ7" },
    ],
  };
  // ====== datos editables (mini panel: doble toque en el logo) · Supabase compartido ======
  const SB = "https://cbvzwwhdfxwlujmninov.supabase.co";
  const SBK = "sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9";
  const NSEC = 15, KED = "mm-tec-editable";
  // ====== Google Wallet (Edge Function mm-wallet, 21-dic) ======
  const WL = `${SB}/functions/v1/mm-wallet`;
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let WALLET_ON = false;
  async function wl(body) {
    const r = await fetch(WL, { method: "POST", headers: { apikey: SBK, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r.json().catch(() => ({ ok: false }));
  }
  wl({ accion: "estado" }).then((d) => { if (d && d.wallet) { WALLET_ON = true; if (S.vista === "cliente" && S.me) repintarClub(); } }).catch(() => {});
  // la tienda sella/edita: la tarjeta del Wallet se actualiza sola (si el cliente la tiene guardada)
  function walletSync(id, aviso) { if (WALLET_ON && TK) wl({ accion: "actualizar", token: TK, id, aviso: aviso || "" }).catch(() => {}); }
  function walletBorrar(id) { if (WALLET_ON && TK) wl({ accion: "borrar", token: TK, id }).catch(() => {}); }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("#bWallet"); if (!b || !S.me) return;
    b.disabled = true; const t = b.innerHTML; b.innerHTML = "Preparando tu tarjeta...";
    try { const r = await wl({ accion: "guardar", clave: S.me.clave }); if (r && r.ok && r.url) { location.href = r.url; return; } toast("No se pudo crear la tarjeta. Intenta de nuevo."); }
    catch { toast("No se pudo conectar. Revisa tu internet."); }
    b.disabled = false; b.innerHTML = t;
  });
  const vacio = () => ({ secciones: Array.from({ length: NSEC }, () => ({ n: "", d: "" })), horario: "" });
  let ED = (() => { try { return JSON.parse(localStorage.getItem(KED)) || vacio(); } catch { return vacio(); } })();
  async function rpc(fn, args) {
    const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SBK, "Content-Type": "application/json" }, body: JSON.stringify(args || {}) });
    const t = await r.text(); const d = t ? JSON.parse(t) : null;
    if (!r.ok) { const mm = (d && d.message) || ""; throw new Error(/BLOQUEADO/.test(mm) ? "Demasiados intentos. Espera 10 minutos." : /SESION/.test(mm) ? "SESION" : "No se pudo conectar. Revisa tu internet."); }
    return d;
  }
  function normalizar(d) {
    const v = vacio(); if (!d || typeof d !== "object") return v;
    (Array.isArray(d.secciones) ? d.secciones : []).slice(0, NSEC).forEach((x, i) => { v.secciones[i] = { n: String(x && x.n || "").slice(0, 40), d: String(x && x.d || "").slice(0, 80) }; });
    v.horario = String(d.horario || "").slice(0, 120); return v;
  }
  async function cargarEditable() {
    try { const r = await rpc("mm_leer"); ED = normalizar(r && r.datos); localStorage.setItem(KED, JSON.stringify(ED)); } catch { return; }
    if (S.vista === "cliente") { const c = document.getElementById("catalogo"), u = document.getElementById("ubicacion"); if (c) c.innerHTML = catalogoHtml(); if (u) u.innerHTML = ubicacionHtml(); }
  }
    const META = 6;              // compras para el regalo
  const REGALO = "Vidrio blindado";
  const MITAD = 2;             // el sello de la mitad (3 de 6) trae 5% de descuento
  const INCLUIDOS = 1;         // el Club regala el primer sello al unirse
  const KEY = "mm-tec-demo-v1";

  const PREMIOS = [
    { t: "10%", s: "DESCUENTO", full: "10% de descuento", d: "en tu próxima compra", w: 20 },
    { t: "VIDRIO", s: "GRATIS", full: "Vidrio templado gratis", d: "al comprar tu funda", w: 12 },
    { t: "5%", s: "DESCUENTO", full: "5% de descuento", d: "en toda la tienda", w: 24 },
    { t: "x2", s: "SELLOS", full: "Sello doble", d: "tu próxima compra vale 2 sellos", w: 14 },
    { t: "15%", s: "AUDÍFONOS", full: "15% en audífonos", d: "AirPods y diademas", w: 6 },
    { t: "CABLE", s: "DE REGALO", full: "Cable de carga de regalo", d: "en compras desde $50.000", w: 8 },
    { t: "ENVÍO", s: "GRATIS", full: "Domicilio gratis", d: "en tu próximo pedido", w: 12 },
    { t: "5%", s: "CABLES USB", full: "5% en cables USB", d: "en todas las referencias", w: 10 },
  ];
  const PRODUCTOS = [
    { img: "p1", dk: true, n: "AirPods Pro 2ª generación", c: "Audio" },
    { img: "p2", n: "Audífonos de diadema Max", c: "Audio" },
    { img: "p3", n: "Funda MagSafe mate · iPhone", c: "Fundas" },
    { img: "p4", n: "Funda 360° antigolpes con protector", c: "Fundas" },
  ];

  // ====== estado ======
  const DIA = 864e5, hoy = () => Date.now();
  const KCL = "mm-club-clave";
  const nuevo = () => ({ vista: "cliente", tab: "atender", unlocked: false, me: null, rot: 0 });
  let S = nuevo(), popAt = -1, girando = false, pinTxt = "", R = null, M = null, stream = null;
  let TK = (() => { try { return sessionStorage.getItem("mm-club-tk") || ""; } catch { return ""; } })();
  if (TK) S.unlocked = true;
  function guardar() {}
  // ficha del servidor -> forma que usan las vistas
  function adaptar(f) {
    if (!f) return null;
    return { dbid: f.id, id: f.num, name: f.nombre, stamps: f.sellos, visits: f.compras, giros: f.giros, clave: f.clave, tel: f.tel,
      premios: (f.premios || []).map((p) => ({ i: p.idx, code: p.code, t: Date.parse(p.creado), vence: Date.parse(p.vence), usado: !!p.usado })) };
  }
  async function cargarYo() {
    let k = ""; try { k = localStorage.getItem(KCL) || ""; } catch {}
    if (!k) return;
    try {
      const r = await rpc("mm_club_yo", { p_clave: k });
      if (!r || !r.ok) { if (r && r.ok === false) { try { localStorage.removeItem(KCL); } catch {} S.me = null; if (S.vista === "cliente") render(); } return; }
      const antes = S.me, yo = adaptar(r.yo); S.me = yo;
      if (S.vista !== "cliente" || girando) return;
      if (!antes || antes.stamps !== yo.stamps || antes.giros !== yo.giros || antes.premios.filter((p) => p.usado).length !== yo.premios.filter((p) => p.usado).length) {
        if (antes && yo.stamps > antes.stamps) popAt = antes.stamps;
        repintarClub();
        if (antes && yo.visits > antes.visits) { if (yo.stamps >= META) { confeti(); notificar(`Completaste tu tarjeta, ${n1(yo.name)}. Tu ${REGALO.toLowerCase()} te espera.`); }
          else notificar(`Sello agregado. Llevas ${yo.stamps} de ${META} y ganaste un giro de ruleta.`); }
        else if (antes && antes.stamps >= META && yo.stamps === 0) notificar(`Disfruta tu regalo, ${n1(yo.name)}. Tu nueva tarjeta ya empezó.`);
      }
    } catch {}
  }
  function repintarClub() {
    const r = document.getElementById("ruleta"), c = document.getElementById("club");
    if (r) r.innerHTML = ruletaHtml(); if (c) c.innerHTML = clubHtml();
    const w = document.getElementById("wheel"); if (w) { w.style.transition = "none"; w.style.transform = `rotate(${S.rot}deg)`; void w.offsetWidth; w.style.transition = ""; }
    enlazarCliente(); popAt = -1;
  }
  const $app = document.getElementById("app");
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n1 = (n) => n.split(/\s+/)[0];
  const ini = (n) => n.split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const dias = (t) => Math.floor((hoy() - t) / DIA);
  // ====== local que abrió el QR: ?s=1|2|3 (cada QR físico lleva el suyo) ======
  const SEDE = (() => { const v = new URLSearchParams(location.search).get("s"); return ["1", "2", "3"].includes(v) ? +v : 0; })();
  if (SEDE) document.documentElement.dataset.sede = SEDE;
  const sedeTxt = SEDE ? ` (${NEG.sedes[SEDE - 1].n})` : "";
  const waLink2 = (txt) => `https://wa.me/${NEG.wa2}?text=${encodeURIComponent(txt)}`;
  const waLink = (txt) => `https://wa.me/${NEG.wa}?text=${encodeURIComponent(txt)}`;
  const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

  // ====== íconos SVG de línea ======
  const I = (p, extra = "") => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
  const IC_GW = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5V9H3z"/><path fill="#34A853" d="M3 9h18v3H3z"/><path fill="#FBBC04" d="M3 12h18v3H3z"/><path fill="#EA4335" d="M3 15h18v1.5A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/></svg>`;
  const IC = {
    mano: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"><path d="M9 11V4.6a1.6 1.6 0 0 1 3.2 0V10l.1-1.2a1.5 1.5 0 0 1 3 .2v1.4a1.5 1.5 0 0 1 3 .1v1.2a1.4 1.4 0 0 1 2.8.2V15c0 3.6-2.6 6.5-6.3 6.5h-1.3c-2 0-3.5-.8-4.7-2.4l-3.4-4.7a1.5 1.5 0 0 1 2.3-1.9z"/></svg>',
    wa: I('<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.6c0 3.4 3 6.4 6.4 6.4l1.2-1.6-2-1-1 .9c-1-.4-2-1.4-2.4-2.4l.9-1-1-2z"/>'),
    ig: I('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>'),
    fb: I('<path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.3H9v3h2.5V21"/>'),
    tt: I('<path d="M14 3.5v11.2a3.7 3.7 0 1 1-3.7-3.7"/><path d="M14 3.5c.4 2.7 2.3 4.6 5 4.8"/>'),
    cat: I('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
    pin: I('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/>'),
    gift: I('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>'),
    bag: I('<path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
    cake: I('<path d="M4 20.5h16M5 20.5v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7"/><path d="M5 15.5c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0M12 11.5V8"/><path d="M12 4.5c.8.8.8 2 0 2.5-.8-.5-.8-1.7 0-2.5z"/>'),
    phone: I('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'),
    clock: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    scan: I('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16"/>'),
    wheel: I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3.5V10M12 14v6.5M3.5 12H10M14 12h6.5M6 6l4.6 4.6M13.4 13.4 18 18M18 6l-4.6 4.6M10.6 13.4 6 18"/>'),
    gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    eye: I('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    users: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.7 2.6 3 5.2"/>'),
    mega: I('<path d="M3.5 10v4a1 1 0 0 0 1 1H7l7 4.5V4.5L7 9H4.5a1 1 0 0 0-1 1z"/><path d="M17.5 9a4 4 0 0 1 0 6M8 15l1.2 5"/>'),
    check: I('<path d="M5 12.5l4.2 4.2L19 7"/>', 'stroke-width="2.6"'),
    star: I('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>'),
    arrow: I('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    lock: I('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>'),
  };

  // ====== utilidades ======
  function qrSvg(txt) {
    const q = qrcode(0, "M"); q.addData(txt); q.make();
    const n = q.getModuleCount(); let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges"><path d="${d}" fill="#0b0b0b"/></svg>`;
  }
  let tN;
  function notificar(txt) {
    const el = document.getElementById("notif");
    document.getElementById("notifTxt").textContent = txt;
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");
    clearTimeout(tN); tN = setTimeout(() => el.classList.remove("show"), 4300);
    if (navigator.vibrate) navigator.vibrate(60);
  }
  function toast(t) { const el = document.createElement("div"); el.className = "toast"; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2400); }
  function confeti() {
    const b = document.createElement("div"); b.className = "confetti";
    const cols = ["#d9b876", "#fcdfa3", "#ffffff", "#bdbdbd", "#94743a"];
    for (let i = 0; i < 80; i++) { const c = document.createElement("i"); c.style.left = Math.random() * 100 + "%"; c.style.background = cols[i % 5]; c.style.animationDelay = Math.random() * .5 + "s"; c.style.animationDuration = 1.3 + Math.random() * 1.3 + "s"; b.appendChild(c); }
    document.body.appendChild(b); setTimeout(() => b.remove(), 3200);
  }
  const pendientes = (m) => (m.premios || []).filter((p) => !p.usado);
  const puedeGirar = () => !S.me || S.me.giros > 0;

  // ====== ruleta SVG ======
  function wheelSvg() {
    const N = PREMIOS.length, R = 100, seg = 360 / N;
    const fills = ["url(#gG)", "#0c0c0d", "url(#gS)", "#161618"];
    const txt = ["#1a1307", "#e6c88a", "#1b1b1b", "#e9e9e9"];
    const pt = (a, r) => { const rad = (a - 90) * Math.PI / 180; return [100 + r * Math.cos(rad), 100 + r * Math.sin(rad)]; };
    let p = "";
    PREMIOS.forEach((z, i) => {
      const a0 = i * seg, a1 = a0 + seg, [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R);
      p += `<path d="M100,100 L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z" fill="${fills[i % 4]}" stroke="#050505" stroke-width=".8"/>`;
      p += `<g transform="rotate(${a0 + seg / 2} 100 100)" fill="${txt[i % 4]}" text-anchor="middle" font-family="Chakra Petch">
        <text x="100" y="${z.t.length > 3 ? 31 : 33}" font-size="${z.t.length > 3 ? 12.5 : 17}" font-weight="700">${z.t}</text>
        <text x="100" y="44" font-size="6.2" font-weight="600" letter-spacing=".6">${z.s}</text></g>`;
    });
    return `<svg viewBox="0 0 200 200"><defs>
      <linearGradient id="gG" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#94743a"/><stop offset=".45" stop-color="#fcdfa3"/><stop offset="1" stop-color="#a8865a"/></linearGradient>
      <linearGradient id="gS" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#9c9c9c"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#a9a9a7"/></linearGradient>
      </defs>${p}</svg>`;
  }
  function ringDots() { let s = ""; for (let i = 0; i < 24; i++) { const a = i * 15 * Math.PI / 180; s += `<i class="${i % 2 ? "off" : ""}" style="transform:translate(${Math.sin(a) * 50.5}cqw,${-Math.cos(a) * 50.5}cqw)"></i>`; } return s; }
  function elegir() { const tot = PREMIOS.reduce((a, p) => a + p.w, 0); let r = Math.random() * tot; for (let i = 0; i < PREMIOS.length; i++) { r -= PREMIOS[i].w; if (r < 0) return i; } return 0; }

  async function girar() {
    if (girando || !S.me) return; girando = true;
    const btn = document.getElementById("bGirar"); if (btn) { btn.disabled = true; btn.textContent = "Girando..."; }
    let r;
    try { r = await rpc("mm_club_girar", { p_clave: S.me.clave, p_sede: SEDE || null }); }
    catch (e) { girando = false; toast(e.message); repintarClub(); return; }
    if (!r || !r.ok) { girando = false; toast(r && r.error === "SIN_GIROS" ? "Ya usaste tu giro. Con tu próxima compra ganas otro." : (r && r.error) || "No se pudo girar"); await cargarYo(); repintarClub(); return; }
    const i = r.idx, seg = 360 / PREMIOS.length, centro = i * seg + seg / 2;
    const jitter = (Math.random() - .5) * seg * .6;
    const base = S.rot - (S.rot % 360);
    S.rot = base + 360 * 6 + (360 - centro) + jitter;
    const w = document.getElementById("wheel");
    w.style.transform = `rotate(${S.rot}deg)`;
    const dots = document.querySelectorAll(".ring i"); let k = 0;
    const blink = setInterval(() => { dots.forEach((d, j) => d.classList.toggle("off", (j + k) % 2 === 0)); k++; }, 140);
    setTimeout(() => {
      clearInterval(blink); girando = false;
      const pz = PREMIOS[i]; S.me = adaptar(r.yo);
      confeti(); repintarClub();
      setTimeout(() => notificar(`Ganaste: ${pz.full}. Muestra tu código en la tienda.`), 350);
      setTimeout(() => document.getElementById("premio")?.scrollIntoView({ behavior: "smooth", block: "center" }), 120);
    }, 5300);
  }

  // ====== vista cliente ======
  function render() {
    if (S.vista === "tienda") { S.unlocked ? panel() : vistaPin(); }
    else cliente();
    guardar();
  }

  function cliente() {
    const m = S.me;
    $app.innerHTML = `
      <section class="hero">
        <video class="hv" src="assets/fondo.mp4" poster="assets/fondo.jpg" autoplay muted loop playsinline preload="auto"></video>
        <div class="hshade"></div>
        <div class="hin">
          ${SEDE ? `<a class="sede-banner" href="#ubicacion" aria-label="Ver ubicación de ${esc(NEG.sedes[SEDE - 1].n)}">${IC.pin}${esc(NEG.sedes[SEDE - 1].n)}</a>` : ""}
          <div class="logo-x" id="logoX" title=""><img class="logo" src="assets/logo.webp" alt="${NEG.nombre}"><img class="gorro" src="assets/gorro.webp" alt=""></div>
          <div class="hbot">
            <p class="kick">ACCESORIOS PREMIUM</p>
            <h1 class="h">Bien y <span class="gold-t">mejorando</span></h1>
            <div class="chips"><span class="chip"><span class="dot"></span>Atendemos por WhatsApp</span><span class="chip">${IC.star}Club de Fans</span></div>
          </div>
        </div>
      </section>

      <nav class="links fade">
        <a class="lk wa" href="${waLink("Hola MM, vengo del QR de la tienda" + sedeTxt)}" target="_blank" rel="noopener"><span class="b">${IC.wa}</span>WhatsApp 1</a>
        <a class="lk wa" href="${waLink2("Hola MM, vengo del QR de la tienda" + sedeTxt)}" target="_blank" rel="noopener"><span class="b">${IC.wa}</span>WhatsApp 2</a>
        <a class="lk ig" href="${NEG.ig}" target="_blank" rel="noopener"><span class="b">${IC.ig}</span>Instagram</a>
        <a class="lk fb" href="${NEG.fb}" target="_blank" rel="noopener"><span class="b">${IC.fb}</span>Facebook</a>
        <a class="lk tt" href="${NEG.tt}" target="_blank" rel="noopener"><span class="b">${IC.tt}</span>TikTok</a>
      </nav>
      <div class="big-links fade">
        <a class="bl" href="#catalogo"><span class="ic">${IC.cat}</span><span>Catálogo<small>Ver productos</small></span></a>
        <a class="bl" href="#ubicacion"><span class="ic">${IC.pin}</span><span>Ubicación<small>Cómo llegar</small></span></a>
      </div>
      <div class="gira-wrap fade">
        <a class="btn gold block spin-btn gira h" href="#ruleta"><span class="gira-t">Gira y gana un premio</span> ${IC.arrow}<span class="mano" aria-hidden="true">${IC.mano}</span></a>
      </div>

      <section class="sec" id="ruleta">${ruletaHtml()}</section>
      <section class="sec" id="club">${clubHtml()}</section>
      <section class="sec" id="catalogo">${catalogoHtml()}</section>
      <section class="sec" id="ubicacion">${ubicacionHtml()}</section>

      <footer class="foot">
        <p>${NEG.nombre}</p>
        <p style="margin-top:4px">Página y Club por Legion Estudio</p>
        <button id="bTienda">Acceso tienda</button>
      </footer>`;
    // conservar el video del banner entre renders (no reinicia)
    if (window.__hv) { const nv = $app.querySelector(".hv"); nv.replaceWith(window.__hv); window.__hv.play().catch(() => {}); }
    window.__hv = $app.querySelector(".hv");
    if (!window.__rv) {
      window.__rv = true;
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
      $app.querySelectorAll(".links,.big-links,.sec").forEach((el) => { el.classList.add("rv"); io.observe(el); });
    }
    const w = document.getElementById("wheel"); if (w) { w.style.transition = "none"; w.style.transform = `rotate(${S.rot}deg)`; void w.offsetWidth; w.style.transition = ""; }
    enlazarCliente();
    popAt = -1;
  }

  function ruletaHtml() {
    const m = S.me, ultimo = m && m.premios && m.premios[0];
    const recien = ultimo && hoy() - ultimo.t < 60000 && !ultimo.usado;
    let abajo;
    if (!m) {
      abajo = `<form class="form2" id="fJoin" autocomplete="off">
          <div><label class="f" for="jn">Tu nombre</label><input class="inp" id="jn" required maxlength="40" placeholder="Ej: Laura Méndez"></div>
          <div><label class="f" for="jt">WhatsApp</label><input class="inp" id="jt" required inputmode="numeric" maxlength="14" placeholder="300 123 4567"></div>
          <div><label class="f" for="jb">Mes de cumpleaños</label><select class="inp" id="jb">${MESES.map((x, i) => `<option value="${i + 1}" ${i === new Date().getMonth() ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          <p class="mut" style="font-size:12px;margin:0">Si ya eres del Club, escribe tu mismo nombre y celular y recuperas tu tarjeta.</p>
          <label class="check"><input type="checkbox" id="jc" checked> Acepto unirme al Club de Fans y recibir mis premios y promociones.</label>
          <button class="btn gold block spin-btn h" type="submit" id="bGirar">Girar la ruleta</button>
        </form>`;
    } else if (puedeGirar()) {
      abajo = `<button class="btn gold block spin-btn h" id="bGirar">Girar la ruleta</button>`;
    } else {
      abajo = `<p class="s" style="margin-top:14px">Ya usaste tu giro. <b class="gold-t">Por cada compra</b> en la tienda ganas otro giro de ruleta.</p>`;
    }
    const pz = ultimo ? PREMIOS[ultimo.i] : null;
    return `
      <div class="rul fade">
        <span class="sec-h" style="display:block;margin:0"><span class="k">GANA HOY</span></span>
        <h3 class="h" style="margin-top:6px">Ruleta de <span class="gold-t">premios</span></h3>
        <p class="s">${m ? `Hola ${esc(n1(m.name))}, gira y gana descuentos y regalos.` : "Déjanos tus datos y gira gratis. Siempre ganas algo."}</p>
        <div class="wheel-box" style="container-type:inline-size">
          <svg class="pointer" viewBox="0 0 34 44"><defs><linearGradient id="pg" x1="0" x2="1"><stop offset="0" stop-color="#9e0b16"/><stop offset=".5" stop-color="#ff3b45"/><stop offset="1" stop-color="#9e0b16"/></linearGradient></defs><path d="M17 43 3 14a14 14 0 1 1 28 0z" fill="url(#pg)" stroke="#050505" stroke-width="2"/><circle cx="17" cy="14" r="5" fill="#fff"/></svg>
          <div class="ring">${ringDots()}</div>
          <div id="wheel">${wheelSvg()}</div>
          <div class="hub"><img src="assets/simbolo.webp" alt=""></div>
        </div>
        ${abajo}
      </div>
      ${ultimo && pz ? `
      <div class="prize fade" id="premio" style="margin-top:14px">
        <span class="tag">${recien ? "GANASTE" : ultimo.usado ? "PREMIO USADO" : "TU ÚLTIMO PREMIO"}</span>
        <div class="v gold-t">${pz.t === "x2" ? "Sello doble" : esc(pz.full)}</div>
        <p class="d">${esc(pz.d)}</p>
        <div class="code">${ultimo.code}</div>
        <div class="q">${qrSvg("MMPREMIO-" + ultimo.code)}</div>
        <small>Muéstralo en caja · válido hasta el ${new Date(ultimo.vence).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}. Ya quedó guardado en tu Club de Fans.</small>
        <a class="btn dark block" style="margin-top:14px" target="_blank" rel="noopener" href="${waLink(`Hola MM, gané en la ruleta: ${pz.full}. Mi código es ${ultimo.code}`)}">${IC.wa}Reclamar por WhatsApp</a>
      </div>` : ""}`;
  }

  function sellos(n) {
    return Array.from({ length: META }, (_, i) => {
      const last = i === META - 1, mitad = i === MITAD;
      const ico = last ? IC.gift : mitad ? `<b class="st-t">5%</b>` : i < INCLUIDOS ? `<b class="st-t">MM</b>` : IC.bag;
      return `<span class="stamp ${i < n ? "on" : ""} ${last ? "last" : ""} ${mitad ? "mid" : ""} ${i === popAt ? "pop" : ""}" title="${last ? REGALO : mitad ? "5% de descuento" : i < INCLUIDOS ? "Sello de bienvenida" : "Sello"}">${ico}</span>`;
    }).join("");
  }

  function clubHtml() {
    const m = S.me;
    const head = `<div class="sec-h"><div><span class="k">FIDELIZACIÓN</span><h2 class="h club-t">Club de <span class="gold-t">Fans</span> <img class="club-logo" src="assets/simbolo.webp" alt="MyM"></h2></div></div>`;
    if (!m) return `${head}
      <div class="perks fade">
        <div class="perk"><span class="ic">${IC.bag}</span><div><b>Tarjeta de ${META} sellos, el primero va por nuestra cuenta</b><span>Cada compra suma un sello. En el sello ${MITAD + 1} ganas 5% de descuento y al completar los ${META} te llevas un ${REGALO.toLowerCase()}</span></div></div>
        <div class="perk"><span class="ic">${IC.wheel}</span><div><b>Por cada compra puedes participar en la ruleta de premios</b><span>Descuentos, vidrios, cables y domicilios gratis</span></div></div>
        <div class="perk"><span class="ic">${IC.cake}</span><div><b>Regalo de cumpleaños</b><span>Te esperamos con un detalle en tu mes</span></div></div>
        <div class="perk"><span class="ic">${IC.phone}</span><div><b>Tu tarjeta vive en el celular</b><span>Sin descargar aplicaciones</span></div></div>
        <a class="btn gold block" href="#ruleta">Unirme y girar gratis ${IC.arrow}</a>
      </div>`;
    const falta = META - m.stamps, lleno = m.stamps >= META, pend = pendientes(m);
    return `${head}
      <div class="stack fade">
        <div class="mcard">
          <div class="top"><img src="assets/simbolo.webp" alt=""><div><div class="t1">CLUB DE FANS</div><div class="t2">ACCESORIOS · TECNOLOGÍA</div></div></div>
          <div class="who"><div><div class="s">Miembro</div><div class="n">${esc(m.name)}</div></div><div style="text-align:right"><div class="s">N°</div><b>${m.id}</b></div></div>
          <div class="stamps">${sellos(Math.min(m.stamps, META))}</div>
          <div class="progress">${lleno ? `<b class="gold-t">Tarjeta completa.</b> Reclama tu ${REGALO.toLowerCase()}.` : `${m.stamps > MITAD ? "" : `Sello ${MITAD + 1}: <b>5% de descuento</b>. `}Te ${falta === 1 ? "falta" : "faltan"} <b>${falta}</b> ${falta === 1 ? "compra" : "compras"} para tu <b>${REGALO.toLowerCase()}</b>`}</div>
        </div>
        <div class="box">
          <div class="qrbox">${qrSvg("CLUBMM-" + m.clave)}</div>
          <p class="qrcap">MUESTRA ESTE CÓDIGO EN CADA COMPRA · ${m.id}</p>
        </div>
        ${WALLET_ON && !IOS ? `<button class="gwallet" id="bWallet" type="button" aria-label="Agregar a Google Wallet">${IC_GW}<span>Agregar a Google Wallet</span></button>
        <p class="mut gw-nota">Tu tarjeta queda en el celular, se actualiza sola con cada sello y te avisa tus premios.</p>` : ""}
        ${(m.premios || []).length ? `<div><p class="mut" style="margin-bottom:8px;font-weight:700">Mis premios</p><div class="mylist">${m.premios.map((p) => `
          <div class="mi"><span style="color:var(--g1)">${IC.gift}</span><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(PREMIOS[p.i].full)}</b><div class="c">${p.code}</div></div>
          <span class="pill ${p.usado ? "off" : "ok"}">${p.usado ? "Usado" : "Disponible"}</span></div>`).join("")}</div></div>` : ""}
        <div class="row"><div class="kpi"><b>${m.visits}</b><span>Compras</span></div><div class="kpi"><b>${pend.length}</b><span>Premios por usar</span></div></div>
      </div>`;
  }

  function catalogoHtml() {
    const hay = ED.secciones.some((x) => x.n.trim());
    return `<div class="sec-h"><div><span class="k">PRODUCTOS</span><h2 class="h">Catálogo</h2></div></div>
      <div class="secs">${ED.secciones.map((x, i) => {
        const num = String(i + 1).padStart(2, "0"), nom = x.n.trim();
        return `<a class="sx ${nom ? "" : "vac"}" target="_blank" rel="noopener" href="${waLink(nom ? `Hola MM, quiero ver los productos de ${nom}` : "Hola MM, quiero ver el catálogo")}">
          <span class="num">${num}</span><b>${nom ? esc(nom) : "Sección " + num}</b>${x.d.trim() ? `<small>${esc(x.d)}</small>` : ""}<span class="go">${IC.wa}Ver</span></a>`;
      }).join("")}</div>
      ${hay ? "" : `<p class="mut" style="margin-top:10px;font-size:12.5px">Muy pronto verás aquí todas nuestras secciones.</p>`}
      <a class="btn dark block" style="margin-top:12px" target="_blank" rel="noopener" href="${NEG.catalogo || waLink("Hola MM, quiero ver el catálogo completo")}">${IC.cat}Ver catálogo completo</a>`;
  }

  function ubicacionHtml() {
    return `<div class="sec-h"><div><span class="k">VISÍTANOS</span><h2 class="h">Ubicación</h2></div></div>
      <div class="sedes">${NEG.sedes.map((x, i) => `
        <div class="box sede"${i + 1 === SEDE ? ' aria-current="location"' : ''}><div class="sn">${esc(x.n)}${i + 1 === SEDE ? '<span class="sede-actual">Estás aquí</span>' : ''}</div>
          <div class="inf-row">${IC.pin}<span>${esc(x.dir)}</span></div>
          <a class="btn gold" href="${x.maps}" target="_blank" rel="noopener">${IC.pin}Cómo llegar</a></div>`).join("")}</div>
      <div class="box stack" style="margin-top:12px">
        <div class="inf-row">${IC.clock}<span>${ED.horario.trim() ? esc(ED.horario) : "Horario: escríbenos y te confirmamos"}</span></div>
        <a class="btn dark" href="${waLink("Hola MM, ¿tienen disponible...?")}" target="_blank" rel="noopener">${IC.wa}WhatsApp 313 818 1209</a>
        <a class="btn dark" href="${waLink2("Hola MM, ¿tienen disponible...?")}" target="_blank" rel="noopener">${IC.wa}WhatsApp 312 406 4161</a>
      </div>`;
  }

  function enlazarCliente() {
    const f = document.getElementById("fJoin");
    if (f) f.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById("jn").value.trim().replace(/\s+/g, " ");
      if (!name) return;
      if (!document.getElementById("jc").checked) { toast("Acepta unirte al Club para girar"); return; }
      const b = document.getElementById("bGirar"); b.disabled = true; b.textContent = "Uniéndote...";
      try {
        const r = await rpc("mm_club_unirse", { p_nombre: name, p_tel: document.getElementById("jt").value, p_bmes: +document.getElementById("jb").value, p_sede: SEDE || null });
        if (!r || !r.ok) { toast((r && r.error) || "No se pudo"); b.disabled = false; b.textContent = "Girar la ruleta"; return; }
        S.me = adaptar(r.yo); try { localStorage.setItem(KCL, S.me.clave); } catch {}
        repintarClub();
        notificar(r.nuevo ? `Bienvenido al Club de Fans, ${n1(S.me.name)}. Gira tu ruleta.` : `Hola de nuevo, ${n1(S.me.name)}. Recuperamos tu tarjeta.`);
        if (S.me.giros > 0) setTimeout(girar, 650);
      } catch (er) { toast(er.message); b.disabled = false; b.textContent = "Girar la ruleta"; }
    };
    const g = document.getElementById("bGirar"); if (g && S.me) g.onclick = girar;
    const lx = document.getElementById("logoX");
    if (lx) { let t0 = 0; lx.addEventListener("dblclick", (e) => { e.preventDefault(); abrirMini(); });
      lx.addEventListener("touchend", (e) => { const t = Date.now(); if (t - t0 < 350) { e.preventDefault(); t0 = 0; abrirMini(); } else t0 = t; }); }
    document.getElementById("bTienda").onclick = () => { S.vista = "tienda"; render(); scrollTo(0, 0); };
  }

  // ====== cambiar PIN (forzado tras reseteo y desde Ajustes) ======
  // opts: { actual: PIN ya escrito (si se conoce), titulo, texto, boton, alListo(nuevo), alSalir }
  function formPin(el, opts) {
    const pedirActual = !opts.actual;
    const campo = (id, ph) => `<div class="pinf"><input class="inp" id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" placeholder="${ph}"><button type="button" class="ojo" data-ojo="${id}" aria-label="Mostrar u ocultar">${IC.eye}</button></div>`;
    el.innerHTML = `<form class="stack pinform" novalidate>
        ${opts.titulo ? `<h3 class="h" style="font-size:19px">${esc(opts.titulo)}</h3>` : ""}
        ${opts.texto ? `<p class="mut">${opts.texto}</p>` : ""}
        ${pedirActual ? `<div><label class="f">PIN actual</label>${campo("pA0", "PIN que usas hoy")}</div>` : ""}
        <div><label class="f">PIN nuevo</label>${campo("pA1", "De 4 a 8 números")}</div>
        <div><label class="f">Repite el PIN nuevo</label>${campo("pA2", "Escríbelo otra vez")}</div>
        <button class="btn gold block" type="submit">${esc(opts.boton || "Guardar PIN")}</button>
        ${opts.alSalir ? `<button class="btn ghost block" type="button" data-salir>Salir sin cambiar</button>` : ""}
        <p class="merr"></p></form>`;
    const f = el.querySelector("form"), err = f.querySelector(".merr"), v = (id) => (f.querySelector("#" + id) || {}).value?.trim() || "";
    f.querySelectorAll("[data-ojo]").forEach((b) => (b.onclick = () => { const i = f.querySelector("#" + b.dataset.ojo); i.type = i.type === "password" ? "text" : "password"; }));
    if (opts.alSalir) f.querySelector("[data-salir]").onclick = opts.alSalir;
    setTimeout(() => f.querySelector("input")?.focus(), 60);
    f.onsubmit = async (e) => {
      e.preventDefault(); err.textContent = "";
      const actual = pedirActual ? v("pA0") : opts.actual, n1v = v("pA1"), n2v = v("pA2");
      if (pedirActual && !actual) { err.textContent = "Escribe el PIN actual"; return; }
      if (!/^[0-9]{4,8}$/.test(n1v)) { err.textContent = "El PIN nuevo debe tener de 4 a 8 números"; return; }
      if (n1v !== n2v) { err.textContent = "Los dos PIN nuevos no coinciden"; return; }
      const b = f.querySelector("[type=submit]"); b.disabled = true; b.textContent = "Guardando...";
      try {
        const r = await rpc("mm_cambiar_pin", { p_pin: actual, p_nuevo: n1v });
        if (r && r.ok) { opts.alListo(n1v); return; }
        err.textContent = (r && r.error) || "No se pudo cambiar";
      } catch (er) { err.textContent = er.message === "BLOQUEADO" ? "Demasiados intentos. Espera 10 minutos." : er.message; }
      b.disabled = false; b.textContent = opts.boton || "Guardar PIN";
    };
  }

  // ====== mini panel del dueño (doble toque en el logo) ======
  function abrirMini() {
    if (document.getElementById("mini")) return;
    const box = document.createElement("div"); box.id = "mini"; box.className = "mini";
    let pin = "";
    const cerrar = () => box.remove();
    const vistaPinMini = (msg = "") => {
      box.innerHTML = `<div class="mbox"><button class="mx" aria-label="Cerrar">&times;</button>
        <h3 class="h">Editar catálogo</h3><p class="mut">Ingresa el PIN de la tienda</p>
        <form id="mpf"><input class="inp" id="mpin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="PIN">
        <button class="btn gold block" style="margin-top:12px">Entrar</button></form><p class="merr">${esc(msg)}</p></div>`;
      box.querySelector(".mx").onclick = cerrar;
      const i = box.querySelector("#mpin"); setTimeout(() => i.focus(), 50);
      box.querySelector("#mpf").onsubmit = async (e) => { e.preventDefault(); pin = i.value.trim();
        try { const r = await rpc("mm_entrar", { p_pin: pin }); !r || !r.ok ? vistaPinMini("PIN incorrecto") : r.debe_cambiar ? vistaForzar() : vistaEditar(); } catch (er) { vistaPinMini(er.message); } };
    };
    const vistaForzar = () => {
      box.innerHTML = `<div class="mbox"><button class="mx" aria-label="Cerrar">&times;</button><div id="mfz"></div></div>`;
      box.querySelector(".mx").onclick = cerrar;
      formPin(box.querySelector("#mfz"), { actual: pin, titulo: "Crea tu PIN personal", texto: "El PIN se reinició a 1234. Antes de seguir, elige uno nuevo que solo conozca la tienda.",
        alListo: (nv) => { pin = nv; toast("PIN personal guardado"); vistaEditar(); } });
    };
    const vistaEditar = (msg = "") => {
      box.innerHTML = `<div class="mbox ed"><button class="mx" aria-label="Cerrar">&times;</button>
        <h3 class="h">Editar catálogo</h3><p class="mut">Escribe el nombre de cada sección. Las que dejes vacías se ven como "Sección".</p>
        <form id="mef"><label class="f" for="mh">Horario</label><input class="inp" id="mh" maxlength="120" placeholder="Ej: Lunes a sábado 9:00 a. m. a 8:00 p. m." value="${esc(ED.horario)}">
        <div class="mrows">${ED.secciones.map((x, k) => `<div class="mrow"><span class="num">${String(k + 1).padStart(2, "0")}</span>
          <div><input class="inp" data-n="${k}" maxlength="40" placeholder="Nombre de la sección" value="${esc(x.n)}">
          <input class="inp sm" data-d="${k}" maxlength="80" placeholder="Descripción corta (opcional)" value="${esc(x.d)}"></div></div>`).join("")}</div>
        <div class="mbar"><button class="btn gold block" id="mgo">Guardar cambios</button></div></form>
        <details class="mpin"><summary>Cambiar PIN</summary><div id="mcpf" style="margin-top:10px"></div></details>
        <p class="merr">${esc(msg)}</p></div>`;
      box.querySelector(".mx").onclick = cerrar;
      box.querySelector("#mef").onsubmit = async (e) => { e.preventDefault();
        const nd = { horario: box.querySelector("#mh").value.trim(), secciones: ED.secciones.map((_, k) => ({ n: box.querySelector(`[data-n="${k}"]`).value.trim(), d: box.querySelector(`[data-d="${k}"]`).value.trim() })) };
        const b = box.querySelector("#mgo"); b.disabled = true; b.textContent = "Guardando...";
        try { const r = await rpc("mm_guardar", { p_pin: pin, p_datos: nd });
          if (!r || !r.ok) { vistaEditar((r && r.error) || "No se pudo guardar"); return; }
          ED = normalizar(nd); localStorage.setItem(KED, JSON.stringify(ED)); cerrar(); render(); toast("Catálogo actualizado");
          setTimeout(() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" }), 150);
        } catch (er) { vistaEditar(er.message); } };
      const pintarCp = () => formPin(box.querySelector("#mcpf"), { actual: pin, boton: "Cambiar PIN", alListo: (nv) => { pin = nv; toast("PIN cambiado"); pintarCp(); box.querySelector(".mpin").open = false; } });
      pintarCp();
    };
    box.onclick = (e) => { if (e.target === box) cerrar(); };
    document.body.appendChild(box); vistaPinMini();
  }

  // ====== tienda (panel real · Supabase mm_club_*) ======
  const SEDES_TXT = (s) => (s >= 1 && s <= 3 ? NEG.sedes[s - 1].n : "");
  function salirPanel(msg) { TK = ""; try { sessionStorage.removeItem("mm-club-tk"); } catch {} S.unlocked = false; pararCam(); if (msg) toast(msg); render(); }
  async function rpcP(fn, args) {
    try { return await rpc(fn, Object.assign({ p_token: TK }, args || {})); }
    catch (e) { if (e.message === "SESION") { salirPanel("La sesión se cerró. Entra de nuevo con el PIN."); throw new Error("SESION"); } throw e; }
  }

  function vistaPin(msg = "") {
    $app.innerHTML = `<div class="pin fade" id="pinBox">
        <img src="assets/simbolo.webp" alt="">
        <h2 class="h" style="margin-top:14px;font-size:22px">Panel de la tienda</h2>
        <p class="mut">${SEDE ? `Local: <b>${esc(SEDES_TXT(SEDE))}</b> · ` : ""}Ingresa el PIN</p>
        <div class="dots">${Array.from({ length: Math.max(4, pinTxt.length) }, (_, i) => `<i class="${i < pinTxt.length ? "f" : ""}"></i>`).join("")}</div>
        <div class="pad">${["1","2","3","4","5","6","7","8","9","x","0","<"].map((k) => k === "x" ? `<button data-k="x" style="font-size:13px">Volver</button>` : `<button data-k="${k}">${k === "<" ? "&larr;" : k}</button>`).join("")}</div>
        <button class="btn gold block" id="bEntrar" style="margin-top:16px;max-width:280px;margin-left:auto;margin-right:auto" ${pinTxt.length < 4 ? "disabled" : ""}>Entrar</button>
        <p class="merr" style="margin-top:12px">${esc(msg)}</p>
      </div>`;
    $app.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
      const k = b.dataset.k;
      if (k === "x") { pinTxt = ""; S.vista = "cliente"; render(); return; }
      pinTxt = k === "<" ? pinTxt.slice(0, -1) : (pinTxt + k).slice(0, 8);
      vistaPin();
    }));
    document.getElementById("bEntrar").onclick = async () => {
      const b = document.getElementById("bEntrar"); b.disabled = true; b.textContent = "Entrando...";
      try {
        const escrito = pinTxt;
        const r = await rpc("mm_club_login", { p_pin: pinTxt, p_sede: SEDE || null });
        pinTxt = "";
        if (!r || !r.ok) { vistaPin("PIN incorrecto"); document.getElementById("pinBox").classList.add("err"); return; }
        const entrar = () => { TK = r.token; try { sessionStorage.setItem("mm-club-tk", TK); } catch {} S.unlocked = true; S.tab = "atender"; render(); };
        if (!r.debe_cambiar) { entrar(); return; }
        $app.innerHTML = `<div class="pin fade"><img src="assets/simbolo.webp" alt=""><div id="fz" style="max-width:340px;margin:14px auto 0;text-align:left"></div></div>`;
        formPin(document.getElementById("fz"), { actual: escrito, titulo: "Crea tu PIN personal",
          texto: "El PIN se reinició a <b>1234</b>. Elige uno nuevo que solo conozca la tienda. Lo puedes cambiar cuando quieras en <b>Ajustes</b>.",
          boton: "Guardar y entrar", alListo: () => { toast("PIN personal guardado"); entrar(); },
          alSalir: () => { S.vista = "cliente"; render(); scrollTo(0, 0); } });
      } catch (e) { pinTxt = ""; vistaPin(e.message); }
    };
  }

  function panel() {
    const tabs = [["atender", "Atender", IC.scan], ["ruleta", "Ruleta", IC.wheel], ["clientes", "Clientes", IC.users], ["promos", "Mensajes", IC.mega], ["ajustes", "Ajustes", IC.gear]];
    $app.innerHTML = `<div class="fade">
      <div class="panel-top"><img src="assets/simbolo.webp" alt="">
        <div style="flex:1"><h2 class="h" style="font-size:20px">Panel MM${SEDE ? ` · ${esc(SEDES_TXT(SEDE))}` : ""}</h2><span class="mut">${new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}</span></div>
        <button class="btn ghost" id="bVer" style="padding:8px 12px;font-size:13px">Salir</button></div>
      <div class="tabs">${tabs.map(([k, t, ic]) => `<button data-t="${k}" class="${S.tab === k ? "on" : ""}">${ic}${t}</button>`).join("")}</div>
      <div id="tb" style="margin-top:16px"></div></div>`;
    $app.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { pararCam(); S.tab = b.dataset.t; M = null; render(); }));
    document.getElementById("bVer").onclick = () => { pararCam(); salirPanel(); S.vista = "cliente"; render(); scrollTo(0, 0); };
    ({ atender: tAtender, ruleta: tRuleta, clientes: tClientes, promos: tPromos, ajustes: tAjustes })[S.tab]();
  }

  // --- cámara: Android usa BarcodeDetector, iPhone usa jsQR ---
  function pararCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } const c = document.getElementById("cam"); if (c) c.innerHTML = ""; }
  async function camara(alLeer) {
    const $c = document.getElementById("cam"); if (!$c) return;
    if (stream) return pararCam();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      $c.innerHTML = `<div class="scan" style="margin-top:12px"><video id="vid" playsinline muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video><div class="laser"></div></div>`;
      const v = document.getElementById("vid"); v.srcObject = stream; await v.play();
      let det = null; try { if ("BarcodeDetector" in window) det = new BarcodeDetector({ formats: ["qr_code"] }); } catch {}
      if (!det && !window.jsQR) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "assets/jsqr.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
      const leer = async () => {
        if (det) { const r = await det.detect(v); return r.length ? r[0].rawValue : null; }
        if (!v.videoWidth) return null; const k = Math.min(1, 640 / v.videoWidth);
        cv.width = v.videoWidth * k; cv.height = v.videoHeight * k; cx.drawImage(v, 0, 0, cv.width, cv.height);
        const r = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: "dontInvert" }); return r ? r.data : null;
      };
      const loop = async () => {
        if (!stream) return;
        try { const t = await leer(); if (t) { pararCam(); if (navigator.vibrate) navigator.vibrate(80); return alLeer(t); } } catch {}
        setTimeout(loop, det ? 80 : 180);
      };
      loop();
    } catch { $c.innerHTML = `<p class="mut" style="margin-top:10px">No se pudo abrir la cámara. Busca al cliente por su celular o nombre.</p>`; stream = null; }
  }
  const leido = (t) => { t = String(t || "").trim(); if (/^MMPREMIO-/i.test(t)) return canjearCodigo(t, "res"); buscar(t); };

  function tAtender() {
    if (M) return ficha();
    const $b = document.getElementById("tb");
    $b.innerHTML = `<div class="stack fade">
      <div class="box stack"><b>Atender a un cliente</b>
        <p class="mut">Escanea el QR de su tarjeta del Club de Fans o búscalo por celular, nombre o número de socio.</p>
        ${navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? `<button class="btn gold block" id="bCam">${IC.scan}Escanear tarjeta o premio</button><div id="cam"></div>` : ""}
        <form id="fB" class="row"><input class="inp" id="q" placeholder="Celular, nombre o N° de socio" autocomplete="off"><button class="btn dark" style="flex:0 0 auto">Buscar</button></form>
        <div id="res"></div></div></div>`;
    const bc = document.getElementById("bCam"); if (bc) bc.onclick = () => camara(leido);
    document.getElementById("fB").onsubmit = (e) => { e.preventDefault(); buscar(document.getElementById("q").value); };
  }
  async function buscar(q) {
    q = String(q || "").trim(); const $r = document.getElementById("res"); if (!q || !$r) return;
    $r.innerHTML = `<p class="mut">Buscando...</p>`;
    try {
      const l = await rpcP("mm_club_buscar", { p_q: q });
      if (l.length === 1) return abrirFicha(l[0].id);
      $r.innerHTML = l.length ? `<div class="mylist">${l.map((m) => `<button class="mi" data-id="${m.id}" style="width:100%;text-align:left"><span class="stamp on" style="width:36px;font-size:12px;font-weight:800">${esc(ini(m.nombre))}</span><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(m.nombre)}</b><div class="mut" style="font-size:12px">N° ${m.num} · ${esc(m.tel)}</div></div><span class="pill">${Math.min(m.sellos, META)}/${META}</span></button>`).join("")}</div>`
        : `<p class="mut">No aparece nadie con "${esc(q)}". Pídele que escanee el QR del local y se una al Club de Fans.</p>`;
      $r.onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) abrirFicha(+b.dataset.id); };
    } catch (e) { if (e.message !== "SESION") $r.innerHTML = `<p class="mut">${esc(e.message)}</p>`; }
  }
  async function abrirFicha(id) {
    pararCam();
    try { M = await rpcP("mm_club_ficha", { p_id: id }); S.tab = "atender"; render(); } catch (e) { if (e.message !== "SESION") toast(e.message); }
  }
  function ficha() {
    const $b = document.getElementById("tb"), m = adaptar(M), lleno = m.stamps >= META, pend = pendientes(m).filter((p) => p.vence > hoy());
    const doble = pend.find((p) => p.i === 3);
    $b.innerHTML = `<div class="stack fade">
      <button class="btn ghost" id="bVolver" style="align-self:flex-start;padding:8px 12px;font-size:13px">Volver</button>
      <div class="box" style="display:flex;gap:12px;align-items:center"><span class="stamp on" style="width:50px;font-weight:800">${esc(ini(m.name))}</span>
        <div style="flex:1;min-width:0"><b>${esc(m.name)}</b><div class="mut">N° ${m.id} · ${m.visits} ${m.visits === 1 ? "compra" : "compras"} · ${m.giros} ${m.giros === 1 ? "giro" : "giros"} por usar</div></div><span class="pill">${Math.min(m.stamps, META)}/${META}</span></div>
      <div class="mcard" style="padding:14px"><div class="stamps" style="margin-top:0">${sellos(Math.min(m.stamps, META))}</div></div>
      ${lleno ? `<button class="btn green block" id="bRegalo">${IC.gift}Entregar ${REGALO.toLowerCase()}</button>`
              : `<button class="btn gold block" id="bSello" style="padding:18px">${IC.bag}Registrar compra ${doble ? "(sello doble)" : "(+1 sello)"}</button>`}
      <p class="mut" style="text-align:center">Cada compra registrada le suma un sello y un giro de ruleta.</p>
      ${pend.length ? `<div><p class="mut" style="font-weight:700;margin-bottom:8px">Premios de ruleta por canjear</p><div class="mylist">${pend.map((p) => `
        <div class="mi"><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(PREMIOS[p.i].full)}</b><div class="c">${p.code}</div></div>${p.i === 3 ? `<span class="pill">Se usa al sellar</span>` : `<button class="btn gold" data-c="${p.code}" style="padding:8px 12px;font-size:12px">Canjear</button>`}</div>`).join("")}</div></div>` : ""}
      ${m.premios.length ? `<details class="box"><summary style="cursor:pointer;font-weight:700">Todos sus premios (${m.premios.length})</summary><div class="mylist" style="margin-top:10px">${m.premios.map((p) => `
        <div class="mi"><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(PREMIOS[p.i].full)}</b><div class="c">${p.code} · ${p.usado ? "usado" : p.vence < hoy() ? "vencido" : "disponible"}</div></div><button class="btn ghost" data-del="${p.code}" style="padding:8px 10px;font-size:12px">Quitar</button></div>`).join("")}</div></details>` : ""}
      <details class="box" id="dEd"><summary style="cursor:pointer;font-weight:700">Editar datos del cliente</summary>
        <form id="fEd" class="stack" style="margin-top:12px">
          <div><label class="f" for="eN">Nombre</label><input class="inp" id="eN" maxlength="40" value="${esc(m.name)}"></div>
          <div><label class="f" for="eT">Celular</label><input class="inp" id="eT" inputmode="numeric" maxlength="14" value="${esc(M.tel)}"></div>
          <div><label class="f" for="eB">Mes de cumpleaños</label><select class="inp" id="eB">${MESES.map((x, i) => `<option value="${i + 1}" ${i + 1 === M.bmes ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          <div class="row"><div style="flex:1"><label class="f" for="eS">Sellos (0 a ${META})</label><input class="inp" id="eS" type="number" min="0" max="${META}" value="${m.stamps}"></div>
            <div style="flex:1"><label class="f" for="eG">Giros por usar</label><input class="inp" id="eG" type="number" min="0" max="20" value="${m.giros}"></div></div>
          <button class="btn gold block">Guardar cambios</button>
        </form>
        <button class="btn ghost block" id="bBorrar" style="margin-top:14px;color:#ff7b7b;border-color:#5a2626">Eliminar miembro del Club</button>
      </details>
      <a class="btn dark block" target="_blank" rel="noopener" href="https://wa.me/57${esc(M.tel)}?text=${encodeURIComponent(`Hola ${n1(m.name)}, te escribimos de MM Accesorios.`)}">${IC.wa}Escribirle por WhatsApp</a>
    </div>`;
    popAt = -1;
    document.getElementById("bVolver").onclick = () => { M = null; render(); };
    document.getElementById("fEd").onsubmit = async (e) => {
      e.preventDefault(); const v = (k) => document.getElementById(k).value;
      try { const r = await rpcP("mm_club_editar", { p_id: M.id, p_nombre: v("eN"), p_tel: v("eT"), p_bmes: +v("eB"), p_sellos: +v("eS"), p_giros: +v("eG") });
        if (!r.ok) return toast(r.error); M = r.m; walletSync(M.id, ""); render(); toast("Datos guardados");
      } catch (er) { if (er.message !== "SESION") toast(er.message); }
    };
    const bb = document.getElementById("bBorrar"); let armado = false;
    bb.onclick = async () => {
      if (!armado) { armado = true; bb.textContent = "Toca otra vez para eliminar (no se puede deshacer)"; setTimeout(() => { armado = false; if (bb.isConnected) bb.textContent = "Eliminar miembro del Club"; }, 4000); return; }
      try { const r = await rpcP("mm_club_borrar", { p_id: M.id }); if (!r.ok) return toast("No se pudo"); walletBorrar(M.id); toast(`${n1(m.name)} salió del Club`); M = null; render(); }
      catch (er) { if (er.message !== "SESION") toast(er.message); }
    };
    $b.querySelectorAll("[data-del]").forEach((x) => (x.onclick = async () => {
      if (x.dataset.ok !== "1") { x.dataset.ok = "1"; x.textContent = "¿Seguro?"; return; }
      try { const r = await rpcP("mm_club_premio_borrar", { p_code: x.dataset.del }); toast(r.ok ? "Premio quitado" : "No se pudo"); M = await rpcP("mm_club_ficha", { p_id: M.id }); render(); }
      catch (er) { if (er.message !== "SESION") toast(er.message); }
    }));
    const bs = document.getElementById("bSello");
    if (bs) bs.onclick = async () => {
      bs.disabled = true;
      try {
        const r = await rpcP("mm_club_sello", { p_id: M.id });
        if (!r.ok) { toast(r.error); bs.disabled = false; return; }
        M = r.m; popAt = r.antes; render(); walletSync(M.id, "sello"); const s = M.sellos, f = META - s;
        if (f <= 0) { confeti(); toast(`Tarjeta completa: entrega el ${REGALO.toLowerCase()}`); }
        else if (r.antes <= MITAD && s > MITAD) { confeti(); toast("Llegó al sello 3: aplica 5% de descuento en esta compra"); }
        else toast(`${r.doble ? "Sello doble" : "Sello"} agregado. Lleva ${s} de ${META}`);
      } catch (e) { if (e.message !== "SESION") { toast(e.message); bs.disabled = false; } }
    };
    const br = document.getElementById("bRegalo");
    if (br) br.onclick = async () => {
      br.disabled = true;
      try { const r = await rpcP("mm_club_regalo", { p_id: M.id }); if (!r.ok) { toast(r.error); br.disabled = false; return; } M = r.m; walletSync(M.id, "regalo"); confeti(); toast("Regalo entregado. La tarjeta empieza de nuevo"); render(); }
      catch (e) { if (e.message !== "SESION") { toast(e.message); br.disabled = false; } }
    };
    $b.querySelectorAll("[data-c]").forEach((b) => (b.onclick = async () => {
      b.disabled = true;
      try { const r = await rpcP("mm_club_canjear", { p_code: b.dataset.c }); toast(r.ok ? `Premio canjeado: ${PREMIOS[r.idx].full}` : "Ese premio ya no está disponible"); M = await rpcP("mm_club_ficha", { p_id: M.id }); render(); }
      catch (e) { if (e.message !== "SESION") toast(e.message); }
    }));
  }

  async function canjearCodigo(c, donde) {
    const r0 = document.getElementById(donde); if (!r0) return;
    r0.innerHTML = `<p class="mut">Validando...</p>`;
    try {
      const r = await rpcP("mm_club_canjear", { p_code: c });
      const pz = r.idx != null ? PREMIOS[r.idx].full : "";
      r0.innerHTML = r.ok ? `<p><span class="pill ok" style="margin:0">Válido</span> ${esc(pz)} para ${esc(r.nombre)}. Quedó canjeado.</p>`
        : r.estado === "usado" ? `<p><span class="pill off" style="margin:0">Ya usado</span> ${esc(pz)} de ${esc(r.nombre)} ya se canjeó el ${new Date(r.usado).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}.</p>`
        : r.estado === "vencido" ? `<p><span class="pill off" style="margin:0">Vencido</span> ${esc(pz)} de ${esc(r.nombre)} ya venció.</p>`
        : `<p><span class="pill red" style="margin:0">No existe</span> Revisa el código.</p>`;
      if (r.ok) toast("Premio canjeado");
    } catch (e) { if (e.message !== "SESION") r0.innerHTML = `<p class="mut">${esc(e.message)}</p>`; }
  }

  async function tRuleta() {
    const $b = document.getElementById("tb");
    $b.innerHTML = `<p class="mut">Cargando...</p>`;
    try { R = await rpcP("mm_club_resumen"); } catch (e) { if (e.message !== "SESION") $b.innerHTML = `<p class="mut">${esc(e.message)}</p>`; return; }
    const max = Math.max(1, ...R.dist), pesoTot = R.pesos.reduce((a, b) => a + b, 0) || 1;
    $b.innerHTML = `<div class="stack fade">
      <div class="box stack"><b>Validar código de premio</b>
        ${navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? `<button class="btn gold block" id="bCamP">${IC.scan}Escanear QR del premio</button><div id="cam"></div>` : ""}
        <div class="row"><input class="inp" id="cIn" placeholder="MM-XXXXX" style="text-transform:uppercase" autocomplete="off"><button class="btn dark" id="cBtn" style="flex:0 0 auto">Validar</button></div>
        <div id="cRes"><p class="mut">Escribe el código que muestra el cliente o escanea su QR.</p></div></div>
      <div class="kpis"><div class="kpi"><b>${R.giros}</b><span>Giros de ruleta</span></div><div class="kpi"><b>${R.canjes}</b><span>Premios canjeados</span></div></div>
      <div class="box"><b>Premios que salen</b><p class="mut" style="margin-bottom:10px">Tú decides la probabilidad de cada premio. Escribe un número: más alto, sale más.</p>
        ${PREMIOS.map((p, i) => `<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13.5px"><span style="flex:1">${esc(p.full)}</span><span class="mut">${Math.round(R.pesos[i] / pesoTot * 100)}% · ${R.dist[i]} veces</span><input class="inp" data-w="${i}" type="number" min="0" max="100" value="${R.pesos[i]}" style="width:64px;padding:6px 8px"></div><div class="bar"><i style="width:${R.dist[i] / max * 100}%"></i></div></div>`).join("")}
        <button class="btn gold block" id="bPesos" style="margin-top:14px">Guardar probabilidades</button></div></div>`;
    const bp = document.getElementById("bCamP"); if (bp) bp.onclick = () => camara((t) => canjearCodigo(t, "cRes"));
    document.getElementById("cBtn").onclick = () => { const c = document.getElementById("cIn").value.trim(); if (c) canjearCodigo(c, "cRes"); };
    document.getElementById("bPesos").onclick = async () => {
      const w = PREMIOS.map((_, i) => Math.max(0, Math.min(100, Math.round(+$b.querySelector(`[data-w="${i}"]`).value || 0))));
      try { const r = await rpcP("mm_club_pesos", { p_pesos: w }); toast(r.ok ? "Probabilidades guardadas" : r.error); if (r.ok) tRuleta(); } catch (e) { if (e.message !== "SESION") toast(e.message); }
    };
  }

  async function tClientes() {
    const $b = document.getElementById("tb");
    $b.innerHTML = `<p class="mut">Cargando...</p>`;
    try { R = await rpcP("mm_club_resumen"); } catch (e) { if (e.message !== "SESION") $b.innerHTML = `<p class="mut">${esc(e.message)}</p>`; return; }
    const fd = (t) => { const d = dias(Date.parse(t)); return d === 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`; };
    const fila = (m, der) => `<div class="mi"><span class="stamp on" style="width:36px;font-size:12px;font-weight:800">${esc(ini(m.nombre))}</span><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(m.nombre)}</b><div class="mut" style="font-size:12px">${m.ultima ? "Última visita: " + fd(m.ultima) : esc(m.tel)}</div></div>${der}</div>`;
    $b.innerHTML = `<div class="stack fade">
      <div class="kpis"><div class="kpi"><b>${R.miembros}</b><span>Miembros del club</span></div><div class="kpi"><b>${R.nuevos_mes}</b><span>Nuevos este mes</span></div>
        <div class="kpi"><b>${R.compras_mes}</b><span>Compras con sello este mes</span></div><div class="kpi"><b>${R.miembros ? Math.round(R.volvieron / R.miembros * 100) : 0}%</b><span>Volvieron a comprar</span></div></div>
      <div class="box"><b>Este mes por local</b>${R.por_sede.map((x) => `<div class="inf-row" style="margin-top:8px"><span style="flex:1">${esc(SEDES_TXT(x.sede))}</span><span class="mut">${x.compras} ${x.compras === 1 ? "compra" : "compras"} · ${x.altas} ${x.altas === 1 ? "nuevo" : "nuevos"}</span></div>`).join("")}</div>
      <div><h3 class="h" style="font-size:16px;margin-bottom:8px">No han vuelto (30+ días)</h3>${R.inactivos.length ? `<div class="mylist">${R.inactivos.map((m) => fila(m, `<button class="btn gold" data-g="${m.id}" style="padding:8px 10px;font-size:12px">Regalar giro</button>`)).join("")}</div>
        <p class="mut" style="margin-top:6px">Le suma un giro de ruleta y te abre WhatsApp para avisarle.</p>` : `<p class="mut">Nadie por ahora.</p>`}</div>
      ${R.cumple.length ? `<div><h3 class="h" style="font-size:16px;margin-bottom:8px">Cumplen años este mes</h3><div class="mylist">${R.cumple.map((m) => fila(m, `<a class="btn dark" style="padding:8px 10px;font-size:12px" target="_blank" rel="noopener" href="https://wa.me/57${esc(m.tel)}?text=${encodeURIComponent(`Hola ${n1(m.nombre)}, en MM Accesorios sabemos que este mes es tu cumpleaños. Pasa por tu regalo.`)}">${IC.wa}Felicitar</a>`)).join("")}</div></div>` : ""}
      <div><h3 class="h" style="font-size:16px;margin-bottom:8px">Miembros recientes</h3>${R.recientes.length ? `<div class="mylist">${R.recientes.map((m) => `<button class="mi" data-id="${m.id}" style="width:100%;text-align:left"><span class="stamp on" style="width:36px;font-size:12px;font-weight:800">${esc(ini(m.nombre))}</span><div style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(m.nombre)}</b><div class="mut" style="font-size:12px">N° ${m.num} · ${fd(m.ultima)}</div></div><span class="pill">${Math.min(m.sellos, META)}/${META}</span></button>`).join("")}</div>` : `<p class="mut">Todavía no hay miembros. Cuando un cliente escanee el QR y se una, aparece aquí.</p>`}</div>
    </div>`;
    $b.querySelectorAll("[data-id]").forEach((x) => (x.onclick = () => abrirFicha(+x.dataset.id)));
    $b.querySelectorAll("[data-g]").forEach((x) => (x.onclick = async () => {
      const m = R.inactivos.find((y) => String(y.id) === x.dataset.g);
      try { const r = await rpcP("mm_club_regalar_giro", { p_id: m.id }); if (!r.ok) return toast("No se pudo");
        x.disabled = true; x.textContent = "Enviado"; x.className = "btn dark";
        window.open(`https://wa.me/57${m.tel}?text=${encodeURIComponent(`Hola ${n1(m.nombre)}, te extrañamos en MM Accesorios. Te regalamos un giro de ruleta: entra a ${location.origin}${location.pathname} y gíralo.`)}`, "_blank", "noopener");
      } catch (e) { if (e.message !== "SESION") toast(e.message); }
    }));
  }

  const PLANT = [
    "Llegaron las nuevas fundas MagSafe. Pasa por la tienda y suma sellos en tu Club de Fans",
    "Solo hoy: 15% en audífonos para miembros del Club de Fans",
    "Te extrañamos. Tienes un giro de ruleta esperándote en la tienda",
    "Es tu mes de cumpleaños: pasa por tu regalo",
  ];
  async function tPromos() {
    const $b = document.getElementById("tb");
    $b.innerHTML = `<p class="mut">Cargando...</p>`;
    try { R = await rpcP("mm_club_resumen"); } catch (e) { if (e.message !== "SESION") $b.innerHTML = `<p class="mut">${esc(e.message)}</p>`; return; }
    const grupos = { t: R.todos_tel, i: R.inactivos, c: R.cumple };
    $b.innerHTML = `<div class="stack fade"><div class="box stack">
        <div><label class="f" for="pT">Mensaje para tus clientes</label><textarea class="inp" id="pT" maxlength="300" placeholder="Escribe tu promoción"></textarea></div>
        <div class="tpl">${PLANT.map((p, i) => `<button data-p="${i}">${esc(p.slice(0, 28))}...</button>`).join("")}</div>
        <div><label class="f" for="pA">¿A quién?</label><select class="inp" id="pA"><option value="t">Todos los miembros (${R.todos_tel.length})</option><option value="i">Los que no han vuelto (${R.inactivos.length})</option><option value="c">Cumpleañeros del mes (${R.cumple.length})</option></select></div>
        <p class="mut">Se envía por WhatsApp desde el celular de la tienda: toca "Enviar" en cada cliente y se abre el chat con el mensaje listo.</p></div>
      <div class="mylist" id="pL"></div></div>`;
    const t = document.getElementById("pT"), a = document.getElementById("pA"), L = document.getElementById("pL");
    const pintar = () => {
      const g = grupos[a.value] || [], x = t.value.trim();
      L.innerHTML = g.length ? g.map((m) => `<div class="mi"><b style="font-size:13.5px;flex:1;min-width:0">${esc(m.nombre)}</b><a class="btn ${x ? "gold" : "dark"}" style="padding:8px 12px;font-size:12px" target="_blank" rel="noopener" href="https://wa.me/57${esc(m.tel)}?text=${encodeURIComponent(x ? `Hola ${n1(m.nombre)}. ${x}` : `Hola ${n1(m.nombre)}`)}">${IC.wa}Enviar</a></div>`).join("") : `<p class="mut">No hay clientes en este grupo.</p>`;
    };
    $b.querySelectorAll("[data-p]").forEach((c) => (c.onclick = () => { t.value = PLANT[+c.dataset.p]; pintar(); }));
    t.oninput = pintar; a.onchange = pintar; pintar();
  }

  function tAjustes() {
    const $b = document.getElementById("tb");
    $b.innerHTML = `<div class="stack fade"><div class="box" id="ajPin"></div>
      <div class="box stack"><h3 class="h" style="font-size:17px">Catálogo y horario</h3>
        <p class="mut">Los nombres de las secciones y el horario se editan con doble toque en el logo de la página, con este mismo PIN.</p></div></div>`;
    const pintar = () => formPin(document.getElementById("ajPin"), { titulo: "PIN de la tienda",
      texto: "Es el mismo PIN para el panel de los tres locales y para editar el catálogo. Escribe el actual y el nuevo dos veces.",
      boton: "Cambiar PIN", alListo: () => { toast("PIN cambiado"); pintar(); } });
    pintar();
  }

  render();
  cargarEditable();
  cargarYo();
  setInterval(() => { if (document.visibilityState === "visible" && S.vista === "cliente" && S.me) cargarYo(); }, 12000);
})();
