// Elementos compartidos por portería, la impresora CD800 y la tarjeta digital.
UM.biciCredencial = (() => {
  const esc = UM.esc;
  const icono = 'M5 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8m14 0a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 16l5-8 4 8H5m3-10h4m2 10 3-10h-3m3 0 2 10';
  function qr(codigo) {
    const matriz = qrcode(0, 'M');
    matriz.addData(codigo); matriz.make();
    return '<img class="bici-qr" alt="Código QR" src="' + matriz.createDataURL(6, 24) + '">';
  }
  function foto(b) {
    const imagen = b.foto === 'core/bici-kona-demo.jpg' ? new URL(b.foto,location.href).href : b.foto;
    return b.foto === 'core/bici-kona-demo.jpg' || /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(imagen || '')
      ? '<img class="bici-foto" alt="Foto de la bicicleta" src="' + esc(imagen) + '">'
      : '<span class="bici-sinfoto">' + UM.icono(icono) + '<small>Sin foto</small></span>';
  }
  function tarjeta(b) {
    return `<article class="bici-tarjeta"><header><b>UMBRAL</b><span>Biciparqueadero</span></header>
      <div class="bici-titular">${foto(b)}<div><strong>${esc(b.dueno)}</strong><small>${esc(b.marca)} · ${esc(b.color)}</small></div></div>
      <div class="bici-pie"><div><b>${esc(b.unidad)} · Gancho ${esc(b.cupo)}</b><small>${esc(UM.conjunto.nombre)}</small></div>
      <div>${qr(b.tarjeta)}<small>${esc(b.tarjeta)}</small></div></div></article>`;
  }
  function marco(b) {
    return `<article class="bici-marco">${qr(b.codigo)}<div><strong>UMBRAL</strong><br>Gancho ${esc(b.cupo)}<br><small>${esc(b.codigo)}</small></div></article>`;
  }
  function enlace(b) {
    const url = new URL('bici.html', location.href);
    url.search = new URLSearchParams({c:UM.conjunto.id, t:b.tarjeta});
    return url.href;
  }
  // El estilo va incrustado: con un <link> externo la ventana de impresión podía quedar en blanco o imprimir antes de cargarlo.
  let estiloImpresion = '';
  fetch(new URL('core/bicicletas.css?v=12', location.href).href).then(r=>r.ok?r.text():'').then(t=>{estiloImpresion=t;}).catch(()=>{});
  function imprimir(titulo, html, formato) {
    const estilo = new URL('core/bicicletas.css?v=12', location.href).href;
    const css = estiloImpresion ? `<style>${estiloImpresion.replace(/<\/style/gi,'')}</style>` : `<link rel="stylesheet" href="${esc(estilo)}">`;
    return UM.imprimir(titulo, `${css}<style>@page{size:${formato};margin:0}body{margin:0}</style>${html}`);
  }
  return {icono, foto, qr, tarjeta, marco, enlace, imprimir};
})();
