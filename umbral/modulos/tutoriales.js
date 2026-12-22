// ===== Módulo: Videos tutoriales (ver, descargar y enviar a los vigilantes) =====
UM.VIDEOS = [
  { id: 'primeros-pasos', titulo: 'Primeros pasos del administrador', para: 'admin', plan: 'parqueadero', archivo: 'videos/primeros-pasos.mp4',
    resumen: 'Cómo entrar, usar la guía de inicio, cambiar las claves de los cargos y dejar todo listo para el primer turno.' },
  { id: 'parqueadero', titulo: 'Parqueadero: entrada, salida y cobro', para: 'vigilante', plan: 'parqueadero', archivo: 'videos/parqueadero.mp4',
    resumen: 'Registrar un vehículo, darle salida, cobrar con cambio, entregar el recibo y cerrar la caja del turno.' },
  { id: 'porteria', titulo: 'Portería: visitantes, paquetes y minuta', para: 'vigilante', plan: 'porteria', archivo: 'videos/porteria.mp4',
    resumen: 'Registrar visitantes, recibir y entregar paquetes y escribir las novedades del turno.' },
  { id: 'administracion', titulo: 'Administración: cartera, reservas, PQRS y comunicados', para: 'admin', plan: 'administracion', archivo: 'videos/administracion.mp4',
    resumen: 'Generar cuotas, registrar pagos, paz y salvo, reservar zonas comunes, PQRS y comunicados.' },
  { id: 'citofonia', titulo: 'Citofonía: llamar a un apartamento', para: 'vigilante', plan: 'integral', archivo: 'videos/citofonia.mp4',
    resumen: 'Escoger el apartamento, llamar, ver la respuesta del residente y dejar seguir o no al visitante.' },
  { id: 'celulares', titulo: 'Conectar los celulares de los residentes', para: 'admin', plan: 'integral', archivo: 'videos/celulares.mp4',
    resumen: 'Enviar a cada apartamento su enlace o QR para que el celular timbre cuando portería llame.' },
  { id: 'integral', titulo: 'Integral: asambleas, mantenimiento e informe', para: 'admin', plan: 'integral', archivo: 'videos/integral.mp4',
    resumen: 'Crear la asamblea, registrar asistencia y votos, programar mantenimientos y sacar el informe al consejo.' },
];

UM.urlVideo = (v) => new URL(v.archivo, location.href).href;

// Reproductor grande (lo usa también el chat de ayuda)
UM.verVideo = (id) => {
  const v = UM.VIDEOS.find((x) => x.id === id);
  if (!v) return;
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo tu-fondo';
  fondo.innerHTML = `<div class="modal tu-modal"><header><h3>${UM.esc(v.titulo)}</h3><button type="button" class="x" aria-label="Cerrar">${UM.icono('M18 6 6 18M6 6l12 12')}</button></header>
    <video src="${UM.esc(v.archivo)}" controls autoplay playsinline></video>
    <footer><a class="btn claro" href="${UM.esc(v.archivo)}" download>Descargar</a><button class="btn verde" data-enviar>Enviar por WhatsApp</button></footer></div>`;
  document.body.appendChild(fondo);
  const cerrar = () => { const vi = UM.$('video', fondo); if (vi) vi.pause(); fondo.remove(); };
  UM.$('.x', fondo).onclick = cerrar;
  fondo.onclick = (e) => { if (e.target === fondo) cerrar(); };
  UM.$('[data-enviar]', fondo).onclick = () => UM.enviarVideo(v);
};

// Comparte el ARCHIVO si el celular lo permite; si no, el enlace por WhatsApp
UM.enviarVideo = async (v) => {
  const texto = `${v.titulo} · UMBRAL\n${v.resumen}\n${UM.urlVideo(v)}`;
  try {
    if (navigator.canShare && navigator.share) {
      UM.toast('Preparando el video…');
      const r = await fetch(v.archivo);
      if (r.ok) {
        const f = new File([await r.blob()], v.archivo.split('/').pop(), { type: 'video/mp4' });
        if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: v.titulo, text: v.titulo + ' · UMBRAL' }); return; }
      }
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
};

UM.modulo({
  id: 'tutoriales', nombre: 'Videos tutoriales', grupo: 'Inicio',
  icono: 'M23 7l-7 5 7 5zM1 5h15v14H1z',
  render(el, pest) {
    const plan = UM.planActual(), ip = UM.PLANES.findIndex((p) => p.id === plan.id);
    const esPorteria = (UM.usuario || {}).rol === 'porteria';
    const delPlan = UM.VIDEOS.filter(v => plan.id === 'bici' ? v.id === 'primeros-pasos' : UM.PLANES.findIndex(p => p.id === v.plan) <= ip);
    pest = esPorteria ? 'vigilante' : (pest || UM._tuPest || 'admin');
    UM._tuPest = pest;
    const lista = delPlan.filter((v) => v.para === pest);
    el.innerHTML = `
      ${esPorteria ? '' : '<div class="barra-herr"><div class="pestanas" id="tuPest"></div></div>'}
      <div class="panel tu-intro"><p>${pest === 'vigilante'
        ? 'Videos cortos para su personal de portería. Envíelos por WhatsApp o imprima la hoja con QR y péguela en la portería.'
        : 'Videos para la administración. Puede verlos aquí, descargarlos o enviarlos.'}</p>
        ${pest === 'vigilante' && !esPorteria ? `<div class="acciones"><button class="btn verde" id="tuTodos">Enviar todos por WhatsApp</button><button class="btn claro" id="tuQr">Imprimir hoja con QR</button></div>` : ''}</div>
      <div class="tu-grilla">${lista.map((v) => `
        <article class="tu-card" data-id="${v.id}">
          <button class="tu-mini" data-ver="${v.id}" aria-label="Ver ${UM.esc(v.titulo)}">
            <video src="${UM.esc(v.archivo)}#t=4" preload="metadata" muted playsinline></video>
            <span class="tu-play">${UM.icono('M8 5v14l11-7z')}</span><span class="tu-dur"></span></button>
          <div class="tu-txt"><h3>${UM.esc(v.titulo)}</h3><p>${UM.esc(v.resumen)}</p>
            <p class="tu-prep oculto">Video en preparación</p>
            <div class="acciones"><a class="btn chico claro" href="${UM.esc(v.archivo)}" download>Descargar</a>
              <button class="btn chico verde" data-env="${v.id}">WhatsApp</button><button class="btn chico claro" data-cop="${v.id}">Copiar enlace</button></div></div>
        </article>`).join('') || '<div class="panel"><p class="nota">No hay videos para esta sección en su plan.</p></div>'}</div>`;
    const pe = UM.$('#tuPest', el);
    if (pe) UM.pestanas(pe, [{ id: 'admin', l: 'Para usted (administración)' }, { id: 'vigilante', l: 'Para sus vigilantes' }], pest, (p) => UM.MOD.tutoriales.render(el, p));
    UM.$$('[data-ver]', el).forEach((b) => b.onclick = () => UM.verVideo(b.dataset.ver));
    UM.$$('[data-env]', el).forEach((b) => b.onclick = () => UM.enviarVideo(UM.VIDEOS.find((v) => v.id === b.dataset.env)));
    UM.$$('[data-cop]', el).forEach((b) => b.onclick = () => {
      const u = UM.urlVideo(UM.VIDEOS.find((v) => v.id === b.dataset.cop));
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => UM.toast('Enlace copiado')).catch(() => prompt('Copie el enlace', u));
    });
    // Duración real y videos que aún no existen
    UM.$$('.tu-card', el).forEach((card) => {
      const vi = UM.$('video', card);
      vi.addEventListener('loadedmetadata', () => { const s = Math.round(vi.duration || 0); UM.$('.tu-dur', card).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; });
      vi.addEventListener('error', () => { card.classList.add('tu-falta'); UM.$('.tu-prep', card).classList.remove('oculto'); });
    });
    const todos = UM.$('#tuTodos', el);
    if (todos) todos.onclick = () => {
      const txt = `Videos de capacitación UMBRAL · ${UM.conjunto.nombre}\n\n` + lista.map((v) => `${v.titulo}\n${UM.urlVideo(v)}`).join('\n\n');
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    };
    const qr = UM.$('#tuQr', el);
    if (qr) qr.onclick = () => UM.imprimir('Videos de capacitación', `<h1>Videos de capacitación UMBRAL</h1><p>${UM.esc(UM.conjunto.nombre)} · Escanee el código con la cámara del celular.</p>
      <table>${lista.map((v) => `<tr><td style="width:130px"><img src="${UM.qr(UM.urlVideo(v), 220)}" width="120" height="120"></td><td><b>${UM.esc(v.titulo)}</b><br>${UM.esc(v.resumen)}</td></tr>`).join('')}</table>`);
  },
});
