// ===== Módulo: Citofonía (portería llama al apartamento por la app) =====
UM.citoParams = () => `c=${encodeURIComponent(UM.conjunto.id)}&n=${encodeURIComponent(UM.conjunto.nombre)}`;
UM.modulo({
  id: 'citofonia', nombre: 'Citofonía', grupo: 'Portería',
  icono: 'M5 3h4l2 6-3 2a14 14 0 0 0 5 5l2-3 6 2v4a2 2 0 0 1-2 2C10 20 4 14 3 5z',
  render(el) {
    const conectados = UM.unidades().length;
    el.innerHTML = `<section class="panel cito-cab">
        <div><h2>Citofonía digital</h2>
        <p class="nota">Escoge el apartamento y llama. El punto verde indica que el celular del residente está conectado. Cada residente se conecta con el enlace o el QR de su apartamento.</p></div>
        <div class="acciones">${UM.MOD.guia && UM.usuario.rol === 'admin' ? '<a class="btn claro" href="#/guia" id="irCel">Conectar celulares</a>' : ''}</div>
      </section>
      <iframe class="cito-marco" title="Citofonía de portería" src="porteria.html?${UM.citoParams()}&embebido=1" allow="camera; microphone; autoplay"></iframe>`;
    const ir = UM.$('#irCel', el);
    if (ir) ir.onclick = () => UM.DB.setConf('guia_ir', 'celulares');
  },
});
