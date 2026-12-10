/* Bloomed by Niky · página de la bolsa (siempre cierra por WhatsApp) */
(function () {
  "use strict";
  var BN = window.BN, P = window.PRODUCTS, C = window.CONFIG, $ = BN.$, $$ = BN.$$, t = BN.t;
  var saved = JSON.parse(localStorage.getItem("bn-buyer") || "{}");
  ["fName", "fCity", "fCountry"].forEach(function (id) { if (saved[id]) $("#" + id).value = saved[id]; });

  function render() {
    var cart = BN.cart(), n = BN.count();
    $("#bagFull").hidden = n === 0; $("#bagEmpty").hidden = n !== 0;
    $("#steps").hidden = n === 0;
    $("#bagCount").textContent = n ? n + " " + t(n === 1 ? "cart.item" : "cart.items") : "";
    if (!n) { renderSuggest(); return; }
    var box = $("#bagLines"); box.innerHTML = "";
    cart.forEach(function (l, i) {
      var p = BN.product(l.id), d = document.createElement("article"); d.className = "bline";
      d.innerHTML =
        '<a class="bl-img" href="index.html?intro=0#coleccion"><img src="' + p.img + '" alt=""></a>' +
        '<div class="bl-info"><h3>' + BN.pname(p) + "</h3>" +
          '<p class="bl-meta"><i style="background:' + p.swatch + '"></i>' + BN.cname(p) + "</p>" +
          '<div class="bl-ctrl">' +
            '<label class="sel"><span>' + t("cart.size") + '</span><select aria-label="' + t("cart.size") + '">' +
              C.sizes.map(function (s) { return "<option" + (s === l.size ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
            '<div class="qty"><button data-a="-" aria-label="-">−</button><span>' + l.qty + '</span><button data-a="+" aria-label="+">+</button></div>' +
          "</div></div>" +
        '<div class="bl-right"><b>' + BN.money(p.price * l.qty) + "</b>" + (l.qty > 1 ? "<small>" + BN.money(p.price) + " c/u</small>" : "") +
          '<button class="bl-remove" data-a="x"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/></svg><span>' + t("cart.remove") + "</span></button></div>";
      d.addEventListener("click", function (e) {
        var b = e.target.closest("[data-a]"); if (!b) return; var a = b.dataset.a;
        if (a === "+") l.qty++; if (a === "-") l.qty--;
        if (a === "x" || l.qty < 1) { d.classList.add("leaving"); setTimeout(function () { cart.splice(cart.indexOf(l), 1); BN.saveCart(); }, 320); return; }
        BN.saveCart();
      });
      d.querySelector("select").addEventListener("change", function (e) {
        var ns = e.target.value, other = cart.filter(function (x) { return x !== l && x.id === l.id && x.size === ns; })[0];
        if (other) { other.qty += l.qty; cart.splice(cart.indexOf(l), 1); } else l.size = ns;
        BN.saveCart();
      });
      box.appendChild(d);
    });
    $("#sumThumbs").innerHTML = cart.map(function (l) { var p = BN.product(l.id); return '<span><img src="' + p.img + '" alt="">' + (l.qty > 1 ? "<b>" + l.qty + "</b>" : "") + "</span>"; }).join("");
    var tot = BN.money(BN.total()) + " " + C.currency;
    $("#sumSub").textContent = tot; $("#sumTotal").textContent = tot;
    steps();
  }
  function renderSuggest() {
    $("#suggest").innerHTML = P.slice(0, 3).map(function (p) {
      return '<a class="sg" href="index.html?intro=0#coleccion"><span><img src="' + p.img + '" alt=""></span><b>' + BN.pname(p) + "</b><em>" + BN.cname(p) + " · " + BN.money(p.price) + "</em></a>";
    }).join("");
  }
  function steps() {
    var li = $$("#steps li"), name = $("#fName").value.trim();
    li[1].classList.toggle("on", !!name || document.activeElement && document.activeElement.closest && !!document.activeElement.closest("#details"));
  }
  ["fName", "fCity", "fCountry", "fNotes", "fGiftMsg"].forEach(function (id) { $("#" + id).addEventListener("input", function () { steps(); $("#need").hidden = true; $("#fName").closest(".field").classList.remove("error"); }); });
  $("#details").addEventListener("focusin", steps);
  $("#fGift").addEventListener("change", function () { $("#giftMsgWrap").hidden = !this.checked; });

  var orderNo = null, lastUrl = null;
  function message() {
    var cart = BN.cart();
    var lines = cart.map(function (l) { var p = BN.product(l.id); return "• " + l.qty + " x " + BN.pname(p) + " · " + BN.cname(p) + " · " + t("cart.size") + " " + l.size + " · " + BN.money(p.price * l.qty); });
    var out = [t("msg.hello"), "", lines.join("\n"), "", t("msg.total") + ": " + BN.money(BN.total()) + " " + C.currency, t("msg.order") + ": " + orderNo, "",
      t("msg.name") + ": " + $("#fName").value.trim()];
    if ($("#fCity").value.trim()) out.push(t("msg.city") + ": " + $("#fCity").value.trim());
    if ($("#fCountry").value.trim()) out.push(t("msg.country") + ": " + $("#fCountry").value.trim());
    if ($("#fNotes").value.trim()) out.push(t("msg.notes") + ": " + $("#fNotes").value.trim());
    if ($("#fGift").checked) out.push($("#fGiftMsg").value.trim() ? t("msg.gift") + ": " + $("#fGiftMsg").value.trim() : t("msg.giftNo"));
    out.push("", t("msg.bye"));
    return out.join("\n");
  }
  $("#checkout").addEventListener("click", function () {
    if (!$("#fName").value.trim()) {
      $("#need").hidden = false; var f = $("#fName"); f.closest(".field").classList.add("error"); f.focus();
      f.scrollIntoView({ behavior: "smooth", block: "center" }); return;
    }
    localStorage.setItem("bn-buyer", JSON.stringify({ fName: $("#fName").value.trim(), fCity: $("#fCity").value.trim(), fCountry: $("#fCountry").value.trim() }));
    orderNo = "BN-" + Date.now().toString(36).toUpperCase().slice(-6);
    lastUrl = BN.WA + "?text=" + encodeURIComponent(message());
    $$("#steps li")[2].classList.add("on");
    openWA(lastUrl);
    $("#thanksOrder").textContent = t("thanks.order") + " " + orderNo;
    showThanks();
    BN.clearCart();
  });
  $("#again").addEventListener("click", function () { if (lastUrl) openWA(lastUrl); });

  function openWA(u) { var a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); }
  function showThanks() {
    var th = $("#thanks"); BN.open("thanks"); th.classList.remove("play"); void th.offsetWidth; th.classList.add("play");
    var box = $("#petals"); box.innerHTML = "";
    for (var i = 0; i < 30; i++) {
      var s = document.createElement("i"); s.style.left = Math.random() * 100 + "%";
      s.style.animationDuration = 3.2 + Math.random() * 3 + "s"; s.style.animationDelay = 1.2 + Math.random() * 1.8 + "s";
      var z = 0.5 + Math.random(); s.style.width = s.style.height = 8 * z + "px"; box.appendChild(s);
    }
  }

  BN.onCart(render);
  BN.onLang(function () { document.title = t("cart.title") + " · Bloomed by Niky"; render(); });
  BN.applyLang();
})();
