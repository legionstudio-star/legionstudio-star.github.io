// ===== Chat de ayuda (botón flotante en todo el sistema) + aviso de vencimiento =====
(() => {
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
  const VACIAS = new Set('el la los las un una unos unas de del a al y o que como cual cuales donde cuando por para con sin se me mi mis su sus es en lo le hago puedo hacer quiero necesito tengo hay esto eso ese esta'.split(' '));
  const palabras = (t) => norm(t).split(' ').filter((w) => w.length > 2 && !VACIAS.has(w));
  const idxPlan = (id) => UM.PLANES.findIndex((p) => p.id === id);
  const incluido = e => e.m ? UM.modulosDelPlan(UM.planActual().id).includes(e.m) : idxPlan(e.plan) <= idxPlan(UM.planActual().id);
  const rol = () => (UM.usuario || {}).rol || 'porteria';
  const CLAVE = 'umbral_chat';

  // Puntaje: frases clave completas pesan más; luego palabras de las claves y de la pregunta (con raíz de 5 letras)
  function buscar(q) {
    const nq = norm(q), ws = palabras(q);
    if (!ws.length && !nq) return [];
    return UM.AYUDA.map((e) => {
      let s = 0;
      for (const c of e.c) { const nc = norm(c); if (nc.includes(' ') ? nq.includes(nc) : ws.includes(nc)) s += nc.includes(' ') ? 6 : 4; }
      const bolsa = palabras(e.p + ' ' + e.c.join(' '));
      for (const w of ws) {
        if (bolsa.includes(w)) s += 2;
        else if (w.length >= 5 && bolsa.some((b) => b.length >= 5 && b.slice(0, 5) === w.slice(0, 5))) s += 1;
      }
      return { e, s };
    }).filter((x) => x.s >= 2).sort((a, b) => b.s - a.s);
  }

  function sugeridas() {
    const plan = UM.planActual();
    const deRol = rol() === 'porteria'
      ? ['¿Cómo registro la entrada de un carro?', '¿Cómo cobro la salida?', '¿Cómo registro un visitante?', '¿Cómo recibo un paquete?', '¿Cómo llamo a un apartamento?', '¿Cómo hago el cierre de caja?']
      : ['¿Por dónde empiezo?', '¿Cómo conecto los celulares de los residentes?', '¿Cómo genero las cuotas de administración?', '¿Cómo cambio las claves de los cargos?', '¿Cómo capacito a un vigilante nuevo?', '¿Cuándo vence mi suscripción y cómo pago?'];
    if (UM.modulosDelPlan(plan.id).includes('bicicletas')) deRol.unshift('¿Cómo registro una salida de bicicleta?');
    return deRol.map(p => UM.AYUDA.find(e => e.p === p)).filter(e => e && incluido(e)).slice(0, 5);
  }

  function respuestaHtml(e, otras) {
    const plan = UM.planActual(), ie = idxPlan(e.plan);
    const conj = (UM.conjunto || {}).nombre || 'nuestro conjunto';
    if (!incluido(e)) {
      const p = UM.PLANES[ie];
      return `<p><b>${UM.esc(e.p)}</b></p><p>Eso viene en <b>${UM.esc(p.nombre)}</b>. Su plan actual es ${UM.esc(plan.nombre)}.</p>
        <div class="ay-acc"><a class="btn chico oro" target="_blank" rel="noopener" href="${UM.soporteWa(`Hola, somos ${conj} y tenemos ${plan.nombre}. Nos interesa ${p.nombre}.`)}">Quiero mejorar mi plan</a></div>`;
    }
    const visible = e.m && UM.MOD[e.m] && UM.modulosVisibles().some((m) => m.id === e.m);
    const video = e.v && UM.VIDEOS && UM.VIDEOS.find((x) => x.id === e.v);
    return `<p><b>${UM.esc(e.p)}</b></p><p>${UM.esc(e.r)}</p>
      <div class="ay-acc">${visible ? `<button class="btn chico" data-ir="${e.m}">Ir a ${UM.esc(UM.MOD[e.m].nombre)}</button>` : ''}
      ${video ? `<button class="btn chico claro" data-video="${video.id}">Ver video</button>` : ''}</div>
      ${otras.length ? `<p class="ay-tam">También le puede servir:</p><div class="ay-chips">${otras.map((o) => `<button class="ay-chip" data-q="${UM.esc(o.p)}">${UM.esc(o.p)}</button>`).join('')}</div>` : ''}`;
  }

  function responder(q) {
    const r = buscar(q);
    if (!r.length) {
      const conj = (UM.conjunto || {}).nombre || 'el conjunto';
      return `<p>No encontré eso. ¿Le escribimos a soporte?</p><div class="ay-acc"><a class="btn chico verde" target="_blank" rel="noopener" href="${UM.soporteWa(`Hola, somos ${conj}. Tengo una pregunta sobre UMBRAL: ${q}`)}">Escribir a soporte por WhatsApp</a></div>
        <p class="ay-tam">O pruebe con otras palabras, por ejemplo "cobrar parqueadero" o "paz y salvo".</p>`;
    }
    const otras = r.slice(1).map(x => x.e).filter(incluido).slice(0, 3);
    return respuestaHtml(r[0].e, otras);
  }

  const historial = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE) || '[]'); } catch (e) { return []; } };
  const guardar = (h) => sessionStorage.setItem(CLAVE, JSON.stringify(h.slice(-30)));

  function pintar(panel) {
    const h = historial();
    const msgs = UM.$('.ay-msgs', panel);
    const saludo = `<div class="ay-msg bot"><p>Hola, soy la ayuda de UMBRAL. ¿Qué necesita hacer?</p>
      <div class="ay-chips">${sugeridas().map((e) => `<button class="ay-chip" data-q="${UM.esc(e.p)}">${UM.esc(e.p)}</button>`).join('')}</div></div>`;
    msgs.innerHTML = saludo + h.map((m) => m.yo ? `<div class="ay-msg yo">${UM.esc(m.t)}</div>` : `<div class="ay-msg bot">${responder(m.t)}</div>`).join('');
    msgs.scrollTop = msgs.scrollHeight;
  }

  function preguntar(panel, q) {
    q = String(q || '').trim();
    if (!q) return;
    const h = historial(); h.push({ yo: 1, t: q }, { yo: 0, t: q }); guardar(h);
    pintar(panel);
  }

  function abrir() {
    let panel = UM.$('#ayPanel');
    if (panel) { panel.classList.add('ver'); UM.$('.ay-entrada input', panel).focus(); return; }
    panel = document.createElement('div');
    panel.id = 'ayPanel'; panel.className = 'ay-panel ver';
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Ayuda de UMBRAL');
    panel.innerHTML = `<header><div><b>Ayuda UMBRAL</b></div>
        <div><button class="ay-x" data-limpiar title="Borrar conversación">${UM.icono('M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14')}</button>
        <button class="ay-x" data-cerrar aria-label="Cerrar">${UM.icono('M18 6 6 18M6 6l12 12')}</button></div></header>
      <div class="ay-msgs"></div>
      <form class="ay-entrada"><input placeholder="Escriba su pregunta" autocomplete="off" maxlength="200"><button class="btn" aria-label="Enviar">${UM.icono('M22 2 11 13M22 2l-7 20-4-9-9-4z')}</button></form>`;
    document.body.appendChild(panel);
    UM.$('[data-cerrar]', panel).onclick = () => panel.classList.remove('ver');
    UM.$('[data-limpiar]', panel).onclick = () => { guardar([]); pintar(panel); };
    UM.$('.ay-entrada', panel).onsubmit = (ev) => { ev.preventDefault(); const i = UM.$('input', panel); preguntar(panel, i.value); i.value = ''; };
    panel.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-q],[data-ir],[data-video]');
      if (!b) return;
      if (b.dataset.q) preguntar(panel, b.dataset.q);
      if (b.dataset.ir) { panel.classList.remove('ver'); location.hash = '#/' + b.dataset.ir; }
      if (b.dataset.video && UM.verVideo) UM.verVideo(b.dataset.video);
    });
    pintar(panel);
    if (matchMedia('(min-width: 700px)').matches) UM.$('.ay-entrada input', panel).focus();
  }

  // Aviso de vencimiento arriba del sistema (solo administración y supervisor)
  function avisoVence() {
    const sus = UM.suscripcion;
    const cuerpo = UM.$('.pantalla-sistema .cuerpo');
    if (!cuerpo || !sus || !sus.vence || sus.demo || !UM.diasPara || !['admin', 'supervisor'].includes(rol())) return;
    const d = UM.diasPara(sus.vence);
    if (d === null || d > 7) return;
    const txt = d < 0 ? `La suscripción venció hace ${-d} ${-d === 1 ? 'día' : 'días'}. En ${Math.max(0, 10 + d)} días se bloquea el acceso.` : d === 0 ? 'La suscripción vence hoy.' : `La suscripción vence en ${d} ${d === 1 ? 'día' : 'días'}.`;
    const a = document.createElement('div');
    a.className = 'ay-vence ' + (d < 0 ? 'rojo' : '');
    a.innerHTML = `<span>${UM.esc(txt)}</span><a href="#/miplan">Ver cómo pagar</a>`;
    cuerpo.insertBefore(a, cuerpo.firstChild);
  }

  UM.montarExtras = () => {
    if (!UM.$('#ayBoton')) {
      const b = document.createElement('button');
      b.id = 'ayBoton'; b.className = 'ay-boton'; b.setAttribute('aria-label', 'Ayuda');
      b.innerHTML = UM.icono('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4M12 17h.01') + '<span>Ayuda</span>';
      b.onclick = abrir;
      document.body.appendChild(b);
    }
    const p = UM.$('#ayPanel'); if (p) p.remove(); // el plan o el rol pudieron cambiar
    avisoVence();
  };
  UM.quitarAyuda = () => { ['#ayBoton', '#ayPanel'].forEach((s) => { const e = UM.$(s); if (e) e.remove(); }); };
  UM.abrirAyuda = abrir;
  UM.buscarAyuda = buscar; // para pruebas
})();

// Firma del desarrollador (sutil, al final de las pantallas de ingreso y del menú)
Object.defineProperty(UM, 'FIRMA', { get: () => `<div class="firma-zona">${UM.botonTema()}<p class="firma-dev">Desarrollado por Ing. Mario Bonilla</p></div>` });
