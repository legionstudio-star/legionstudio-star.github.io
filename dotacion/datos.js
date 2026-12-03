/* Eme R Trece: carga el catálogo editable desde el panel (Supabase) y luego arranca la tienda.
   Si no hay conexión, usa el catálogo incluido en fichas.js. */
(() => {
  "use strict";
  const SB = "https://cbvzwwhdfxwlujmninov.supabase.co";
  const KEY = "sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9";
  const VERSION_APP = "3";
  const rpc = (fn, args, ms) => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms || 6000);
    return fetch(`${SB}/rest/v1/rpc/${fn}`, {method: "POST", signal: ctl.signal, headers: {apikey: KEY, "Content-Type": "application/json"}, body: JSON.stringify(args || {})})
      .then(r => r.ok ? r.json() : null).finally(() => clearTimeout(t));
  };
  window.EMR_REGISTRAR = p => rpc("emr_pedido", {p_empresa: p.empresa, p_contacto: p.contacto, p_visita: p.visita, p_fecha: p.fecha, p_items: p.items}, 8000).catch(() => null);
  const arrancar = () => { const s = document.createElement("script"); s.src = "app.js?v=" + VERSION_APP; document.body.appendChild(s); };
  rpc("emr_catalogo", {}, 5000)
    .then(d => { if (d && Array.isArray(d.prendas)) window.EMR_DATOS = d; })
    .catch(() => {})
    .finally(arrancar);
})();
