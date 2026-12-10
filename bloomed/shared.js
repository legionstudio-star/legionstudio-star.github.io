/* Bloomed by Niky · partes compartidas (encabezado, idioma, tema, bolsa, asistente) */
(function () {
  "use strict";
  var C = window.CONFIG, P = window.PRODUCTS, L = window.LINES;
  var BN = (window.BN = {});
  var $ = (BN.$ = function (s, r) { return (r || document).querySelector(s); });
  var $$ = (BN.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); });
  BN.WA = "https://wa.me/" + C.whatsapp;
  BN.IG = "https://www.instagram.com/" + C.instagram + "/";
  BN.TT = "https://www.tiktok.com/@" + C.tiktok;

  /* idioma */
  var params = (BN.params = new URLSearchParams(location.search));
  var nav = (navigator.language || "en").slice(0, 2);
  BN.lang = params.get("lang") || localStorage.getItem("bn-lang") || (nav === "es" ? "es" : nav === "pt" ? "pt" : "en");
  if (!window.I18N[BN.lang]) BN.lang = "en";
  BN.t = function (k) { return (window.I18N[BN.lang] || {})[k] || window.I18N.en[k] || k; };
  BN.money = function (n) { return "$" + Number(n).toFixed(0); };
  BN.pname = function (p) { return L[p.line].name[BN.lang] || L[p.line].name.en; };
  BN.cname = function (p) { return p.color[BN.lang] || p.color.en; };
  BN.product = function (id) { return P.filter(function (p) { return p.id === id; })[0]; };
  var listeners = [];
  BN.onLang = function (fn) { listeners.push(fn); };
  BN.setLang = function (l) { BN.lang = l; localStorage.setItem("bn-lang", l); BN.applyLang(); };
  BN.applyLang = function () {
    document.documentElement.lang = BN.lang;
    $$("[data-i18n]").forEach(function (el) { el.textContent = BN.t(el.dataset.i18n); });
    $$("[data-i18n-ph]").forEach(function (el) { el.placeholder = BN.t(el.dataset.i18nPh); });
    var lb = $("#langLabel"); if (lb) lb.textContent = BN.lang.toUpperCase();
    $$("#langMenu button").forEach(function (b) { b.classList.toggle("on", b.dataset.lang === BN.lang); });
    renderTopbar(); renderQuick();
    listeners.forEach(function (fn) { fn(); });
  };

  /* tema */
  BN.toggleTheme = function () {
    var n = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = n; localStorage.setItem("bn-theme", n);
    var m = $('meta[name="theme-color"]'); if (m) m.content = n === "dark" ? "#0b0a09" : "#f5efe6";
  };

  /* bolsa */
  var cart = JSON.parse(localStorage.getItem("bn-cart") || "[]").filter(function (l) { return BN.product(l.id); });
  var cartFns = [];
  BN.cart = function () { return cart; };
  BN.onCart = function (fn) { cartFns.push(fn); };
  BN.saveCart = function () { localStorage.setItem("bn-cart", JSON.stringify(cart)); refreshCount(); cartFns.forEach(function (fn) { fn(); }); };
  BN.add = function (id, size, qty) {
    var ex = cart.filter(function (l) { return l.id === id && l.size === size; })[0];
    if (ex) ex.qty += qty || 1; else cart.push({ id: id, size: size, qty: qty || 1 });
    BN.saveCart();
    var b = $("#cartBtn"); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  };
  BN.count = function () { return cart.reduce(function (s, l) { return s + l.qty; }, 0); };
  BN.total = function () { return cart.reduce(function (s, l) { var p = BN.product(l.id); return s + (p ? p.price * l.qty : 0); }, 0); };
  BN.clearCart = function () { cart = []; BN.saveCart(); };
  function refreshCount() { var c = $("#cartCount"); if (!c) return; var n = BN.count(); c.textContent = n; c.classList.toggle("has", n > 0); }

  /* encabezado (igual en todas las páginas) */
  var ICON = {
    menu: '<svg viewBox="0 0 24 24"><path d="M3 8h18M3 16h12"/></svg>',
    moon: '<svg class="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
    sun: '<svg class="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5.5 8h13l-1 12.5h-11L5.5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    ig: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>',
    tt: '<svg viewBox="0 0 24 24"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.6 2.4 4.4 5 4.6"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7Z"/><path d="M9 9.5c.3 2.5 2.5 4.7 5 5l1.2-1.3-1.8-1-1 .8a4 4 0 0 1-2-2l.8-1-1-1.8Z"/></svg>',
  };
  BN.ICON = ICON;
  var home = document.body.dataset.page === "home" ? "" : "index.html";
  function header() {
    var top = $("#top"); if (!top) return;
    top.innerHTML =
      '<div class="topbar" id="topbar"><div class="topbar-track" id="topbarTrack"></div></div>' +
      '<div class="bar">' +
        '<div class="bar-l"><button class="icon-btn" id="menuBtn" aria-label="Menu">' + ICON.menu + "</button>" +
          '<nav class="bar-links"><a href="' + home + '#coleccion" data-i18n="nav.collection"></a><a href="' + home + '#lookbook" data-i18n="nav.lookbook"></a><a href="' + home + '#temporada" data-i18n="nav.season"></a></nav></div>' +
        '<a class="wordmark" href="' + (home || "#inicio") + '" aria-label="Bloomed by Niky"><span class="wm-main">BLOOMED</span><span class="wm-script">by Niky</span></a>' +
        '<div class="bar-r">' +
          '<div class="lang" id="lang"><button class="lang-btn" id="langBtn" aria-haspopup="true"><span id="langLabel">EN</span></button>' +
            '<div class="lang-menu" id="langMenu"><button data-lang="en">English</button><button data-lang="es">Español</button><button data-lang="pt">Português</button></div></div>' +
          '<button class="icon-btn" id="themeBtn" aria-label="Theme">' + ICON.moon + ICON.sun + "</button>" +
          '<a class="icon-btn cart-btn" id="cartBtn" href="carrito.html" aria-label="Bag">' + ICON.bag + '<span class="cart-count" id="cartCount">0</span></a>' +
        "</div></div>";
    var navEl = document.createElement("div"); navEl.className = "drawer-nav"; navEl.id = "nav";
    navEl.innerHTML = '<div class="nav-shade" data-close="nav"></div><div class="nav-inner"><button class="icon-btn nav-close" data-close="nav" aria-label="Close">' + ICON.close + "</button>" +
      '<p class="nav-brand"><span class="wm-main">BLOOMED</span><span class="wm-script">by Niky</span></p>' +
      '<a href="' + (home || "#inicio") + '" data-i18n="nav.home"></a><a href="' + home + '#coleccion" data-i18n="nav.collection"></a><a href="' + home + '#lookbook" data-i18n="nav.lookbook"></a>' +
      '<a href="' + home + '#temporada" data-i18n="nav.season"></a><a href="' + home + '#comunidad" data-i18n="nav.community"></a><a href="carrito.html" data-i18n="nav.bag"></a>' +
      '<div class="nav-social"><a href="' + BN.IG + '" target="_blank" rel="noopener">' + ICON.ig + 'Instagram</a><a href="' + BN.TT + '" target="_blank" rel="noopener">' + ICON.tt + "TikTok</a>" +
      '<a href="' + BN.WA + "?text=" + encodeURIComponent(BN.t("msg.waHello")) + '" target="_blank" rel="noopener">' + ICON.wa + "WhatsApp</a></div></div>";
    document.body.appendChild(navEl);
    $("#menuBtn").addEventListener("click", function () { $("#nav").classList.add("open"); });
    $$("#nav a").forEach(function (a) { a.addEventListener("click", function () { $("#nav").classList.remove("open"); }); });
    $("#themeBtn").addEventListener("click", BN.toggleTheme);
    $("#langBtn").addEventListener("click", function (e) { e.stopPropagation(); $("#lang").classList.toggle("open"); });
    document.addEventListener("click", function () { var l = $("#lang"); if (l) l.classList.remove("open"); });
    $$("#langMenu button").forEach(function (b) { b.addEventListener("click", function () { BN.setLang(b.dataset.lang); }); });
    var last = 0;
    window.addEventListener("scroll", function () {
      var y = window.scrollY; top.classList.toggle("scrolled", y > 30); top.classList.toggle("hidden-bar", y > 300 && y > last); last = y;
    }, { passive: true });
  }

  /* cinta superior: tres mensajes, en celular se van turnando */
  var tbI = 0, tbTimer;
  function renderTopbar() {
    var tr = $("#topbarTrack"); if (!tr) return;
    var msgs = [BN.t("top.1"), BN.t("top.2"), BN.t("top.3")];
    if (BN.season && BN.season.id !== "base") msgs[0] = BN.t("season." + BN.season.id + ".eyebrow") + " · " + BN.t("top.1");
    tr.innerHTML = msgs.map(function (m, i) { return '<span class="tb-item' + (i === tbI ? " on" : "") + '">' + m + "</span>" + (i < 2 ? '<i class="tb-dot"></i>' : ""); }).join("");
    clearInterval(tbTimer);
    tbTimer = setInterval(function () {
      var items = $$(".tb-item"); if (!items.length) return;
      items[tbI].classList.remove("on"); tbI = (tbI + 1) % items.length; items[tbI].classList.add("on");
    }, 3600);
  }

  /* abrir / cerrar capas */
  BN.open = function (id) { var el = $("#" + id); if (!el) return; el.classList.add("open"); el.setAttribute("aria-hidden", "false"); if (id !== "bot") document.body.classList.add("locked"); };
  BN.close = function (id) {
    var el = $("#" + id); if (!el) return; el.classList.remove("open"); el.setAttribute("aria-hidden", "true");
    if (!$(".sheet.open, .thanks.open, .drawer-nav.open")) document.body.classList.remove("locked");
  };
  document.addEventListener("click", function (e) { var c = e.target.closest && e.target.closest("[data-close]"); if (c) BN.close(c.dataset.close); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") ["product", "thanks", "bot", "nav"].forEach(BN.close); });

  BN.toast = function (msg, action) {
    var el = $("#toast"); if (!el) return;
    el.innerHTML = "<span>" + msg + "</span>" + (action ? '<a href="carrito.html">' + action + "</a>" : "");
    el.classList.add("on"); clearTimeout(BN.toast.t); BN.toast.t = setTimeout(function () { el.classList.remove("on"); }, 3200);
  };

  /* asistente */
  var TOPICS = [
    { k: "size", re: /talla|size|tamanh|medida|fit|xl|xs|grande|peque/i },
    { k: "ship", re: /env[ií]|ship|deliver|pa[ií]s|country|llega|entrega|frete/i },
    { k: "order", re: /pedido|order|comprar|buy|carrito|bolsa|bag|sacola/i },
    { k: "pay", re: /pag|pay|precio|price|tarjeta|card|zelle|paypal|cash/i },
    { k: "human", re: /niky|humano|human|persona|whatsapp|hablar|talk|falar|alguien/i },
  ];
  function say(html, who) { var b = $("#botBody"), m = document.createElement("div"); m.className = "msg " + who; m.innerHTML = html; b.appendChild(m); b.scrollTop = 1e6; }
  function reply(k) {
    var b = $("#botBody"), ty = document.createElement("div"); ty.className = "msg b typing"; ty.innerHTML = "<i></i><i></i><i></i>"; b.appendChild(ty); b.scrollTop = 1e6;
    setTimeout(function () {
      ty.remove();
      var extra = k === "human" || k === "fallback" ? '<div class="links"><a href="' + BN.WA + "?text=" + encodeURIComponent(BN.t("msg.waHello")) + '" target="_blank" rel="noopener">' + ICON.wa + "WhatsApp</a></div>" : "";
      say(BN.t("bot.a." + k) + extra, "b");
    }, 650);
  }
  function renderQuick() {
    var q = $("#botQuick"); if (!q) return; q.innerHTML = "";
    ["size", "ship", "order", "pay", "human"].forEach(function (k) {
      var b = document.createElement("button"); b.textContent = BN.t("bot.q." + k);
      b.addEventListener("click", function () { say(b.textContent, "u"); reply(k); }); q.appendChild(b);
    });
  }
  function bot() {
    var fab = $("#botFab"); if (!fab) return; var started = false;
    fab.addEventListener("click", function () {
      if ($("#bot").classList.contains("open")) { BN.close("bot"); return; }
      BN.open("bot"); if (!started) { started = true; say(BN.t("bot.hi"), "b"); }
    });
    $("#botForm").addEventListener("submit", function (e) {
      e.preventDefault(); var v = $("#botText").value.trim(); if (!v) return;
      say(v.replace(/[<>&]/g, ""), "u"); $("#botText").value = "";
      var hit = TOPICS.filter(function (x) { return x.re.test(v); })[0]; reply(hit ? hit.k : "fallback");
    });
  }

  /* temporada activa (la usa la cinta y la portada) */
  BN.season = (function () {
    var force = params.get("temporada"), now = new Date(); now.setHours(12, 0, 0, 0);
    var list = window.SEASONS.list(now.getFullYear());
    if (force) { if (force === "base") return window.SEASONS.base; var f = list.filter(function (s) { return s.id === force; })[0]; if (f) return f; }
    for (var i = 0; i < list.length; i++) {
      var a = new Date(list[i].from), b = new Date(list[i].to); a.setHours(0, 0, 0, 0); b.setHours(23, 59, 59, 0);
      if (now >= a && now <= b) return list[i];
    }
    return window.SEASONS.base;
  })();
  document.body.dataset.season = BN.season.id;

  /* aparición suave al hacer scroll */
  BN.reveal = function (root) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    $$(".rv", root).forEach(function (el) { io.observe(el); });
  };

  header(); bot(); refreshCount();
  document.addEventListener("DOMContentLoaded", function () {});
})();
