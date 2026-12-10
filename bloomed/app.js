/* Bloomed by Niky · portada */
(function () {
  "use strict";
  var BN = window.BN, P = window.PRODUCTS, L = window.LINES, C = window.CONFIG, $ = BN.$, $$ = BN.$$, t = BN.t;

  /* ---------- apertura del logo ---------- */
  var intro = $("#intro");
  if (intro) {
    if (BN.params.get("intro") === "0") intro.remove();
    else {
      document.body.classList.add("locked");
      var dust = $("#introDust");
      for (var i = 0; i < 34; i++) {
        var s = document.createElement("i");
        s.style.left = (Math.random() * 100).toFixed(1) + "%";
        s.style.animationDelay = (Math.random() * 1.6).toFixed(2) + "s";
        s.style.animationDuration = (2.4 + Math.random() * 2.2).toFixed(2) + "s";
        var z = (0.5 + Math.random() * 1.3).toFixed(2); s.style.width = s.style.height = z * 3 + "px";
        dust.appendChild(s);
      }
      var done = false;
      var end = function () {
        if (done) return; done = true; intro.classList.add("open");
        setTimeout(function () { intro.remove(); document.body.classList.remove("locked"); document.body.classList.add("ready"); }, 1100);
      };
      requestAnimationFrame(function () { intro.classList.add("play"); });
      setTimeout(end, 3300);
      intro.addEventListener("click", end);
    }
  }

  /* ---------- redes del pie ---------- */
  $("#footSocial").innerHTML =
    '<a href="' + BN.IG + '" target="_blank" rel="noopener" aria-label="Instagram">' + BN.ICON.ig + "</a>" +
    '<a href="' + BN.TT + '" target="_blank" rel="noopener" aria-label="TikTok">' + BN.ICON.tt + "</a>" +
    '<a href="' + BN.WA + "?text=" + encodeURIComponent(t("msg.waHello")) + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + BN.ICON.wa + "</a>";
  $("#igCard").href = BN.IG; $("#ttCard").href = BN.TT;

  /* ---------- perchero ---------- */
  var idx = 0, track = $("#rackTrack");
  P.forEach(function (p, i) {
    var h = document.createElement("div"); h.className = "hanger";
    var depth = "";
    for (var k = 1; k <= 7; k++) depth += '<img class="h-depth" src="' + p.img + '" alt="" draggable="false" style="transform:translateZ(' + (-k * 1.5) + 'px)">';
    h.innerHTML = '<span class="hanger-shadow" style="background-image:url(' + p.img + ')"></span>' +
      '<div class="h3d">' + depth + '<img class="h-front" src="' + p.img + '" alt="" draggable="false">' +
      '<span class="h-shine" style="-webkit-mask-image:url(' + p.img + ');mask-image:url(' + p.img + ')"></span></div>';
    h.addEventListener("click", function () { if (dragged) return; if (i === idx) openProduct(p.id); else go(i); });
    track.appendChild(h);
    var d = document.createElement("button"); d.setAttribute("aria-label", String(i + 1)); d.addEventListener("click", function () { go(i); });
    $("#rackDots").appendChild(d);
  });
  function layout() {
    var w = window.innerWidth, gap = w < 700 ? w * 0.5 : Math.min(w * 0.24, 340), n = P.length;
    $$(".hanger").forEach(function (h, i) {
      var off = ((i - idx + n + Math.floor(n / 2)) % n) - Math.floor(n / 2), a = Math.abs(off);
      h.style.transform = "translateX(" + off * gap + "px) scale(" + (off === 0 ? 1 : w < 700 ? 0.74 : 0.8) + ")";
      h.style.opacity = a > 1 ? 0 : off === 0 ? 1 : a === 1 ? 0.62 : 0.3;
      
      h.style.zIndex = 10 - a; h.classList.toggle("center", off === 0);
    });
    $$("#rackDots button").forEach(function (d, i) { d.classList.toggle("on", i === idx); });
  }
  function info() {
    var p = P[idx], c = $("#rackColor"), pr = $("#rackPrice");
    c.classList.add("out"); pr.classList.add("out");
    setTimeout(function () { c.textContent = BN.cname(p); pr.textContent = BN.money(p.price); c.classList.remove("out"); pr.classList.remove("out"); }, 220);
  }
  function go(i) {
    var old = centerEl(); if (old) old.style.transform = "";
    idx = (i + P.length) % P.length; ry = ry * 0.3; layout(); info();
    var h = $$(".hanger")[idx]; h.classList.remove("swing"); void h.offsetWidth; h.classList.add("swing");
  }
  $("#rackPrev").addEventListener("click", function () { stopAuto(); go(idx - 1); });
  $("#rackNext").addEventListener("click", function () { stopAuto(); go(idx + 1); });
  $("#rackView").addEventListener("click", function () { openProduct(P[idx].id); });
  /* ---------- ropero: el saco del centro se gira en 3D ---------- */
  var ry = 0, rx = 0, vy = 0, drag = null, dragged = false, idleT = 0, hoverY = 0, lastT = 0;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function centerEl() { return $(".hanger.center .h3d"); }
  $("#rack").addEventListener("pointerdown", function (e) {
    if (e.button > 0 || e.target.closest(".rack-arrow")) return;
    stopAuto(); dragged = false;
    var onCenter = !!e.target.closest(".hanger.center");
    drag = { x: e.clientX, y: e.clientY, ry: ry, rx: rx, t: performance.now(), center: onCenter, lx: e.clientX };
    if (onCenter) { try { $("#rack").setPointerCapture(e.pointerId); } catch (x) {} document.body.classList.add("turning"); }
  });
  $("#rack").addEventListener("pointermove", function (e) {
    if (!drag) {
      if (e.pointerType === "mouse") { var r = $("#rack").getBoundingClientRect(); hoverY = ((e.clientX - r.left) / r.width - 0.5) * 26; }
      return;
    }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) > 6) dragged = true;
    if (!drag.center) return;
    var now = performance.now(), raw = drag.ry + dx * 0.55;
    vy = (e.clientX - drag.lx) * 0.55 / Math.max(8, now - drag.t) * 16; drag.lx = e.clientX; drag.t = now;
    ry = Math.abs(raw) > 45 ? Math.sign(raw) * Math.min(62, 45 + (Math.abs(raw) - 45) * 0.3) : raw;
    rx = Math.max(-12, Math.min(12, drag.rx - dy * 0.12));
  });
  function endDrag(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.center && Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
    if (drag.center && dragged) { var h = $$(".hanger")[idx]; h.classList.remove("swing"); void h.offsetWidth; h.classList.add("swing"); }
    drag = null; document.body.classList.remove("turning");
    setTimeout(function () { dragged = false; }, 60);
  }
  $("#rack").addEventListener("pointerup", endDrag);
  $("#rack").addEventListener("pointercancel", endDrag);
  $("#rack").addEventListener("pointerleave", function () { hoverY = 0; });
  function tick(t) {
    var dt = Math.min(48, t - (lastT || t)) / 16; lastT = t; idleT += dt;
    if (!drag) {
      var target = hoverY + (reduce ? 0 : Math.sin(idleT / 70) * 9);
      vy += ((target - ry) * 0.045 - vy * 0.16) * dt; ry += vy * dt;
      rx += (0 - rx) * 0.08 * dt;
    }
    var el = centerEl();
    if (el) {
      el.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      el.style.setProperty("--shine", (50 - ry * 1.1).toFixed(1) + "%");
      el.style.setProperty("--shade", (1 - Math.min(0.32, Math.abs(ry) / 190)).toFixed(3));
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.addEventListener("resize", layout);
  var auto = setInterval(function () { go(idx + 1); }, 6000);
  function stopAuto() { clearInterval(auto); }
  layout();

  /* ---------- colección ---------- */
  var filter = "all";
  function renderGrid() {
    var g = $("#grid"); g.innerHTML = "";
    P.forEach(function (p, i) {
      var model = p.ella || p.el, sib = P.filter(function (q) { return q.line === p.line; });
      var c = document.createElement("article");
      c.className = "pcard rv" + (i === 0 ? " feature" : "") + (filter !== "all" && p.type !== filter ? " hide" : "");
      c.style.transitionDelay = (i % 3) * 90 + "ms";
      c.innerHTML =
        '<div class="pc-media">' +
          '<span class="pc-badge">' + t("badge." + p.badge) + "</span>" +
          '<img class="pc-garment" src="' + p.img + '" alt="' + BN.pname(p) + " " + BN.cname(p) + '" loading="lazy">' +
          (model ? '<img class="pc-model" src="' + model + '" alt="" loading="lazy">' : "") +
          (model ? '<button class="pc-eye" aria-label="' + t("col.onModel") + '"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>' + t("col.onModel") + "</span></button>" : "") +
          '<span class="pc-quick">' + t("hero.view") + "</span>" +
        "</div>" +
        '<div class="pc-body"><div><h3>' + BN.pname(p) + "</h3><p>" + BN.cname(p) + (sib.length > 1 ? " · " + sib.length + " " + t("col.colors") : "") + "</p></div>" +
          '<span class="pc-price">' + BN.money(p.price) + "</span></div>" +
        '<div class="pc-dots">' + sib.map(function (q) { return '<i class="' + (q.id === p.id ? "on" : "") + '" style="background:' + q.swatch + '"></i>'; }).join("") + "</div>";
      var eye = c.querySelector(".pc-eye");
      if (eye) eye.addEventListener("click", function (e) { e.stopPropagation(); c.classList.toggle("show-model"); });
      c.addEventListener("click", function () { openProduct(p.id); });
      g.appendChild(c);
    });
    BN.reveal(g);
  }
  $$("#filters .tab").forEach(function (b) {
    b.addEventListener("click", function () { filter = b.dataset.filter; $$("#filters .tab").forEach(function (x) { x.classList.toggle("on", x === b); }); renderGrid(); });
  });

  /* ---------- lookbook ---------- */
  function renderLook() {
    var tr = $("#lookTrack"); tr.innerHTML = "";
    P.forEach(function (p) {
      [["ella", "look.her"], ["el", "look.him"]].forEach(function (v) {
        if (!p[v[0]]) return;
        var a = document.createElement("figure"); a.className = "look rv";
        a.innerHTML = '<img src="' + p[v[0]] + '" alt="" loading="lazy"><figcaption><span>' + t(v[1]) + " · " + BN.cname(p) + "</span><b>" + BN.pname(p) + "</b>" +
          '<button class="look-btn">' + t("look.shop") + ' <svg viewBox="0 0 24 24"><path d="M4 12h15m-5-5 5 5-5 5"/></svg></button></figcaption>';
        a.addEventListener("click", function () { openProduct(p.id, v[0]); });
        tr.appendChild(a);
      });
    });
    BN.reveal(tr);
  }

  /* ---------- temporada ---------- */
  function renderSeason() {
    var s = BN.season, k = "season." + s.id + ".";
    $("#temporada").dataset.season = s.id;
    $("#seasonImg").src = s.img;
    $("#seasonEyebrow").textContent = t(k + "eyebrow"); $("#seasonTitle").textContent = t(k + "title");
    $("#seasonText").textContent = t(k + "text"); $("#seasonCta").textContent = t(k + "cta");
  }

  /* ---------- ficha de producto ---------- */
  var cur = null, view = "garment", size = null;
  var GUIDE = { hoodie: [21, 22.5, 24, 25.5, 27, 28.5], tee: [19.5, 21, 22.5, 24, 25.5, 27] };
  function openProduct(id, startView, keepSize) {
    var p = BN.product(id); if (!p) return;
    if (!keepSize) size = null;
    cur = p; view = startView || (keepSize ? view : "garment");
    var views = [["garment", p.img, t("pp.garment")]];
    if (p.ella) views.push(["ella", p.ella, t("pp.her")]);
    if (p.el) views.push(["el", p.el, t("pp.him")]);
    if (!views.some(function (v) { return v[0] === view; })) view = "garment";
    $("#ppStage").innerHTML = views.map(function (v) {
      return '<img class="' + (v[0] === "garment" ? "garment" : "") + (v[0] === view ? " on" : "") + '" data-v="' + v[0] + '" src="' + v[1] + '" alt="' + BN.pname(p) + " · " + v[2] + '">';
    }).join("");
    function setView(v) {
      view = v;
      $$("#ppStage img").forEach(function (im) { im.classList.toggle("on", im.dataset.v === view); });
      $$("#viewToggle button, #ppModel button").forEach(function (x) { x.classList.toggle("on", x.dataset.v === view); });
    }
    var vt = $("#viewToggle"); vt.innerHTML = ""; vt.hidden = views.length < 2;
    views.forEach(function (v) {
      var b = document.createElement("button"); b.textContent = v[2]; b.dataset.v = v[0]; b.classList.toggle("on", v[0] === view);
      b.addEventListener("click", function () { setView(v[0]); });
      vt.appendChild(b);
    });
    var ICON = {
      ella: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M5 21c0-4 3.1-7 7-7s7 3 7 7"/><path d="M8 7.5c0 3-1.2 4.5-2.5 5.2M16 7.5c0 3 1.2 4.5 2.5 5.2"/></svg>',
      el: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="4"/><path d="M5 21c0-4 3.1-7 7-7s7 3 7 7"/></svg>'
    };
    var mp = $("#ppModel"); mp.innerHTML = "";
    [["ella", t("pp.her")], ["el", t("pp.him")]].forEach(function (v) {
      var has = !!p[v[0]], b = document.createElement("button");
      b.dataset.v = v[0]; b.disabled = !has; b.classList.toggle("on", v[0] === view);
      b.innerHTML = ICON[v[0]] + "<span>" + v[1] + "</span>" + (has ? "" : "<small>" + t("pp.soon") + "</small>");
      b.addEventListener("click", function () {
        setView(view === v[0] ? "garment" : v[0]);
        var panel = document.querySelector(".product-panel");
        if (panel && panel.scrollTop > 0 && window.innerWidth < 920) panel.scrollTo({ top: 0, behavior: "smooth" });
      });
      mp.appendChild(b);
    });
    $("#ppBadge").textContent = t("badge." + p.badge);
    $("#ppName").textContent = BN.pname(p);
    $("#ppPhrase").textContent = "“" + L[p.line].phrase + "”";
    $("#ppPrice").textContent = BN.money(p.price) + " " + C.currency;
    $("#ppColorName").textContent = BN.cname(p);
    $("#ppDesc").textContent = L[p.line].desc[BN.lang] || L[p.line].desc.en;
    var sw = $("#ppSwatches"); sw.innerHTML = "";
    P.filter(function (q) { return q.line === p.line; }).forEach(function (q) {
      var b = document.createElement("button"); b.className = "swatch" + (q.id === p.id ? " on" : ""); b.style.background = q.swatch; b.setAttribute("aria-label", BN.cname(q));
      b.addEventListener("click", function () { openProduct(q.id, null, true); }); sw.appendChild(b);
    });
    var sz = $("#ppSizes"); sz.innerHTML = "";
    C.sizes.forEach(function (s) {
      var b = document.createElement("button"); b.className = "size" + (s === size ? " on" : ""); b.textContent = s;
      b.addEventListener("click", function () { size = s; $$(".size").forEach(function (x) { x.classList.toggle("on", x === b); }); $("#ppHint").classList.remove("warn"); });
      sz.appendChild(b);
    });
    $("#sizeGuide").innerHTML = "<table><tr><th></th>" + C.sizes.map(function (s) { return "<th>" + s + "</th>"; }).join("") + "</tr><tr><td>" + t("guide.head") + "</td>" +
      GUIDE[p.type].map(function (n) { return "<td>" + n + "</td>"; }).join("") + "</tr></table><p>" + t("guide.note") + "</p>";
    BN.open("product");
  }
  $("#sizeGuideBtn").addEventListener("click", function () { var g = $("#sizeGuide"); g.hidden = !g.hidden; });
  function needSize() {
    if (size) return false;
    var h = $("#ppHint"); h.classList.add("warn");
    h.animate([{ transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: 320 });
    return true;
  }
  $("#ppAdd").addEventListener("click", function () { if (needSize()) return; BN.add(cur.id, size); BN.close("product"); BN.toast(t("toast.added"), t("toast.view")); });
  $("#ppBuy").addEventListener("click", function () { if (needSize()) return; BN.add(cur.id, size); location.href = "carrito.html"; });

  /* ---------- idioma ---------- */
  BN.onLang(function () { info(); renderGrid(); renderLook(); renderSeason(); if (cur && $("#product").classList.contains("open")) openProduct(cur.id, view, true); });
  BN.applyLang();
  BN.reveal(document);
  var r = $(".hero"); setTimeout(function () { r.classList.add("in"); }, 100);
})();
