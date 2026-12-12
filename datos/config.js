/*
  CONFIGURACIÓN — LEGION Studio Digital
  -------------------------------------
  Los clientes ya no se editan aquí: se crean y se editan en el panel (legionestudio.com/panel/).
  Los datos viven en Supabase (proyecto de demos de LEGION, ref cbvzwwhdfxwlujmninov; antes legion-habladores).

  La llave de abajo es la "publishable": es pública a propósito. Solo permite LEER los
  negocios activos; crear, editar o borrar exige iniciar sesión como administrador.
*/

// Dirección base de todos los enlaces (QR y NFC). Nunca cambiar el slug de un cliente con hablador impreso.
window.LEGION_URL = "https://legionestudio.com/";

window.SUPABASE_URL = "https://cbvzwwhdfxwlujmninov.supabase.co";
window.SUPABASE_KEY = "sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9";

// Lectura pública de negocios (sin librerías). Desde el 12-dic-2026 va por funciones:
// la tabla ya no se puede listar completa desde internet (tenía datos de dueños y vehículos).
window.LEGION = {
  async _rpc(fn, cuerpo) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo || {})
    });
    if (!r.ok) throw new Error("No se pudieron cargar los datos (" + r.status + ")");
    return r.json();
  },
  // Un negocio por slug, o null si no existe
  async negocio(slug) {
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(slug || "")) return null;
    return (await this._rpc("legion_negocio", { p_slug: slug })) || null;
  },
  // Todos los negocios activos: { slug: datos } (sin teléfonos, dueños ni vehículos)
  async negocios() {
    return (await this._rpc("legion_negocios_lista")) || {};
  }
};
