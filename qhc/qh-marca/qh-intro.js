/* Quest Hub · intro del logo + logo giratorio de la esquina.
   Uso: <div class="qh-logo3d" id="qhLogo"></div> en la barra de arriba, y QHIntro.iniciar({fx:'sangre'|'fuego', base:'img/'}).
   ?t=1.2 congela la intro en ese segundo (para revisar cuadros). Toque en pantalla = saltar. */
(function () {
  const DUR = 2.9;
  const ease = {
    out: (x) => 1 - Math.pow(1 - x, 3),
    outBack: (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  };
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const lerp = (a, b, k) => a + (b - a) * k;

  function logoEsquina(el, base) {
    if (!el || el.dataset.listo) return;
    el.dataset.listo = '1';
    el.innerHTML = `<canvas class="qh-aura"></canvas><div class="qh-flota"><div class="qh-giro">
      <img class="qh-cara" src="${base}qh-letras-mini.webp" alt="QH">
      <img class="qh-cara qh-atras" src="${base}qh-casco-mini.webp" alt="">
    </div></div>`;
    llamasEsquina(el.querySelector('.qh-aura'));
  }

  // Niebla sutil con pocas chispas alrededor del logo flotante (no tapa el escudo).
  function llamasEsquina(cv) {
    if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cx = cv.getContext('2d'), dpr = Math.min(3, devicePixelRatio || 1);
    const S = 104, C = S / 2; cv.width = S * dpr; cv.height = S * dpr; cx.scale(dpr, dpr);
    const humo = Array.from({ length: 7 }, () => ({ vida: Math.random() * 3, dur: 2.6 + Math.random() * 1.6, x: 0, y: 0, f: Math.random() * 9 }));
    const chispas = Array.from({ length: 7 }, () => ({ vida: Math.random() * 1.4, dur: 0.9 + Math.random() * 0.8, x: 0, y: 0, vx: 0 }));
    const nuevoHumo = (p) => { p.vida = 0; p.x = C + (Math.random() - 0.5) * 34; p.y = C + 14 + Math.random() * 6; };
    const nuevaChispa = (p) => { p.vida = 0; p.x = C + (Math.random() - 0.5) * 36; p.y = C + 10 + Math.random() * 8; p.vx = (Math.random() - 0.5) * 10; };
    humo.forEach((p) => { const v = p.vida; nuevoHumo(p); p.vida = v; });
    chispas.forEach((p) => { const v = p.vida; nuevaChispa(p); p.vida = v; });
    let ant = performance.now();
    const paso = (ahora) => {
      const dt = Math.min(0.05, (ahora - ant) / 1000); ant = ahora;
      if (!cv.isConnected) return;
      if (!document.hidden) {
        cx.clearRect(0, 0, S, S);
        for (const p of humo) {
          p.vida += dt; if (p.vida >= p.dur) nuevoHumo(p);
          const k = p.vida / p.dur, a = Math.sin(Math.PI * k) * 0.13;
          const x = p.x + Math.sin(ahora / 900 + p.f) * 4, y = p.y - k * 26, r = 10 + k * 16;
          const g = cx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(150,120,125,${a})`); g.addColorStop(1, 'rgba(120,90,100,0)');
          cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
        }
        cx.globalCompositeOperation = 'lighter';
        for (const p of chispas) {
          p.vida += dt; if (p.vida >= p.dur) nuevaChispa(p);
          const k = p.vida / p.dur, a = Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(ahora / 60 + p.dur * 50));
          const x = p.x + p.vx * p.vida, y = p.y - k * 34;
          cx.fillStyle = `rgba(255,${150 + 60 * (1 - k)},60,${Math.max(0, a)})`;
          cx.beginPath(); cx.arc(x, y, 0.9, 0, 7); cx.fill();
        }
        cx.globalCompositeOperation = 'source-over';
      }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  function iniciar(op = {}) {
    const base = op.base || 'img/';
    const fx = op.fx || 'sangre';
    const destino = document.getElementById(op.logo || 'qhLogo');
    logoEsquina(destino, base);
    const params = new URLSearchParams(location.search);
    const fijo = params.has('t') ? parseFloat(params.get('t')) : null;
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducido && fijo === null) return Promise.resolve();

    const capa = document.createElement('div');
    capa.className = 'qh-intro';
    capa.innerHTML = `<canvas></canvas><div class="qh-escena"><canvas class="qh-fondo"></canvas>
        <img class="qh-casco" src="${base}qh-casco.webp" alt="">
        <div class="qh-letras"><img class="qh-q" src="${base}qh-q.webp" alt=""><img class="qh-h" src="${base}qh-h.webp" alt="Quest Hub"></div>
      </div><div class="qh-destello"></div>`;
    document.body.appendChild(capa);
    destino && destino.classList.add('qh-oculto');
    const cvs = [capa.querySelector('canvas'), capa.querySelector('.qh-fondo')];
    const cv = cvs[fx === 'fuego' ? 1 : 0], cx = cv.getContext('2d');
    const escena = capa.querySelector('.qh-escena'), casco = capa.querySelector('.qh-casco');
    const letras = capa.querySelector('.qh-letras'), q = capa.querySelector('.qh-q'), h = capa.querySelector('.qh-h');
    const destello = capa.querySelector('.qh-destello');
    let W, H, dpr;
    const medir = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; for (const c of cvs) { c.width = W * dpr; c.height = H * dpr; } cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    medir(); addEventListener('resize', medir);

    // partículas deterministas (misma semilla siempre: se ve igual en cada apertura y en las capturas)
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const gotas = Array.from({ length: 150 }, () => ({ a: rnd() * Math.PI * 2, v: 300 + rnd() * 1300, r: 2 + rnd() * 10, d: rnd() * 0.1 }));
    const llamas = Array.from({ length: 240 }, () => ({ x: rnd() * 2 - 1, y: rnd(), v: 220 + rnd() * 320, r: 22 + rnd() * 46, d: rnd(), w: rnd() * 6 }));
    const T0 = 1.05; // impacto

    function dibujar(t) {
      const m = Math.min(W, H * 0.62);
      // letras: la Q entra por la izquierda, la H por la derecha
      const kQ = ease.outBack(seg(t, 0.0, 0.42)), kH = ease.outBack(seg(t, 0.12, 0.54));
      q.style.transform = `translateX(${lerp(-120, 0, kQ)}vw) skewX(${lerp(-25, 0, kQ)}deg)`;
      h.style.transform = `translateX(${lerp(120, 0, kH)}vw) skewX(${lerp(-25, 0, kH)}deg)`;
      // el casco viene del fondo como sombra
      const kc = ease.out(seg(t, 0.45, T0));
      const luz = ease.out(seg(t, T0 - 0.04, T0 + 0.22));
      const sc = lerp(0.18, 1, kc) * (1 + 0.06 * Math.sin(Math.PI * seg(t, T0, T0 + 0.3)));
      casco.style.opacity = Math.min(1, kc * 1.6);
      const r = lerp(0, 140, ease.out(seg(t, T0, T0 + 0.4)));
      casco.style.filter = `brightness(${lerp(0.1, 1, luz)}) blur(${lerp(10, 0, kc)}px) drop-shadow(0 0 ${lerp(40, 0, luz)}px rgba(255,20,20,${0.55 * kc * (1 - luz)}))` + (fx === 'fuego' ? ` sepia(${0.25 * luz}) saturate(${1 + 0.4 * luz})` : '');
      const mask = luz < 1 || r < 140 ? `radial-gradient(circle at 50% 42%, #000 ${Math.max(22, r * 0.55)}%, transparent ${Math.max(30, r)}%)` : 'none';
      casco.style.webkitMaskImage = casco.style.maskImage = mask;
      casco.style.transform = `translate(-50%,-50%) scale(${sc})`;
      // al llegar el casco, las letras bajan
      const kb = ease.inOut(seg(t, 0.75, T0 + 0.1));
      letras.style.transform = `translate(-50%, ${lerp(-50, m * 0.0 + 70, kb)}%) scale(${lerp(1, 0.78, kb)})`;
      // sacudida + destello en el impacto
      const sh = seg(t, T0, T0 + 0.28) > 0 && seg(t, T0, T0 + 0.28) < 1 ? (1 - seg(t, T0, T0 + 0.28)) * 9 : 0;
      const kf = ease.inOut(seg(t, 2.25, DUR));
      escena.style.transform = `translate(${Math.sin(t * 90) * sh}px, ${Math.cos(t * 70) * sh}px)`;
      destello.style.opacity = Math.max(0, 1 - seg(t, T0, T0 + 0.35)) * (t >= T0 ? 0.55 : 0);
      destello.style.background = fx === 'fuego' ? 'radial-gradient(circle at 50% 40%, #ffb347, #ff4d00 40%, transparent 70%)' : 'radial-gradient(circle at 50% 40%, #ff1a1a, #8a0000 45%, transparent 75%)';
      // salida: todo vuela a la esquina donde queda el logo
      if (destino && kf > 0) {
        const rc = destino.getBoundingClientRect();
        const tx = rc.left + rc.width / 2 - W / 2, ty = rc.top + rc.height / 2 - H / 2;
        escena.style.transform = `translate(${tx * kf}px, ${ty * kf}px) scale(${lerp(1, (rc.width * 1.6) / m, kf)})`;
      }
      capa.style.background = `rgba(6,7,11,${1 - seg(t, 2.45, DUR)})`;
      // partículas
      cx.clearRect(0, 0, W, H);
      const cxC = W / 2 + (destino && kf ? 0 : 0), cyC = H * 0.42;
      if (fx === 'sangre') {
        const tt = t - T0;
        if (tt > 0 && kf < 0.3) for (const g of gotas) {
          const u = tt - g.d; if (u <= 0) continue;
          const dist = g.v * (1 - Math.exp(-u * 3.2)) / 3.2 * (m / 520);
          const x = cxC + Math.cos(g.a) * dist, y = cyC + Math.sin(g.a) * dist + 260 * u * u;
          const al = Math.max(0, 1 - u / 1.3) * (1 - kf * 3);
          const est = Math.max(1, 3.2 - u * 6);
          cx.save(); cx.translate(x, y); cx.rotate(g.a); cx.scale(est, 1);
          cx.fillStyle = `rgba(${170 + g.r * 8},0,0,${al})`; cx.beginPath(); cx.arc(0, 0, g.r * (m / 520), 0, 7); cx.fill(); cx.restore();
        }
      } else {
        const tt = t - (T0 - 0.08);
        if (tt > 0) {
          cx.globalCompositeOperation = 'lighter';
          const fuerza = Math.min(1, tt / 0.25) * (1 - kf);
          for (const p of llamas) {
            const ciclo = ((tt * 1.4 + p.d) % 1);
            const x = cxC + p.x * m * 0.48 * (1 - ciclo * 0.55) + Math.sin(tt * 7 + p.w + ciclo * 4) * 16;
            const y = cyC + m * 0.5 - p.y * m * 0.55 - ciclo * p.v * (m / 300);
            const rr = p.r * (1 - ciclo) * (m / 520);
            if (rr <= 0) continue;
            const gr = cx.createRadialGradient(x, y, 0, x, y, rr);
            gr.addColorStop(0, `rgba(255,${230 - ciclo * 150},${120 - ciclo * 120},${0.6 * fuerza * (1 - ciclo * 0.5)})`);
            gr.addColorStop(0.45, `rgba(255,${90 - ciclo * 80},0,${0.4 * fuerza})`);
            gr.addColorStop(1, 'rgba(120,0,0,0)');
            cx.fillStyle = gr; cx.beginPath(); cx.arc(x, y, rr, 0, 7); cx.fill();
          }
          cx.globalCompositeOperation = 'source-over';
        }
      }
    }

    if (fijo !== null) { dibujar(fijo); window.__qhDibujar = dibujar; return new Promise(() => {}); }
    return new Promise((fin) => {
      let t0 = null, listo = false;
      const terminar = () => { if (listo) return; listo = true; capa.classList.add('qh-sale'); destino && destino.classList.remove('qh-oculto'); setTimeout(() => { capa.remove(); fin(); }, 220); };
      capa.addEventListener('pointerdown', terminar);
      const paso = (now) => { if (listo) return; t0 ??= now; const t = (now - t0) / 1000; dibujar(t); if (t >= DUR) terminar(); else requestAnimationFrame(paso); };
      // espera a que carguen las imágenes para no mostrar la intro a medias
      Promise.all([...capa.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))).then(() => requestAnimationFrame(paso));
    });
  }

  /* Intro en video (Flow/Veo). Suena si el navegador lo permite; si no, va en silencio.
     Al terminar, el último cuadro vuela a la esquina y aparece el logo giratorio. */
  // posición del logo dentro del cuadro final 1080x1920 (casco y=230..1350+QH hasta ~1780)
  const CENTRO_Y = 1005 / 1920, ALTO = 1550 / 1920;
  function iniciarVideo(op = {}) {
    const base = op.base || 'img/';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    document.body.classList.add('qh-intro-activa');
    const versiones = op.versiones || ['sangre', 'fuego'];
    const ver = versiones[Math.floor(Math.random() * versiones.length)];
    const capa = document.createElement('div');
    capa.className = 'qh-intro qh-intro-video';
    capa.innerHTML = `<video playsinline preload="auto" poster="${base}qh-intro-inicio-${ver}.webp" src="${base}qh-intro-${ver}.mp4"></video>
      <img class="qh-ultimo" src="${base}qh-logo-completo.webp" alt="">
      <button class="qh-saltar" type="button">Saltar</button>`;
    document.body.appendChild(capa);
    const v = capa.querySelector('video'), ult = capa.querySelector('.qh-ultimo');
    return new Promise((fin) => {
      let listo = false;
      const cerrar = () => {
        if (listo) return; listo = true;
        v.pause();
        capa.querySelector('.qh-saltar').style.visibility = 'hidden';
        const destino = document.getElementById(op.logo || 'qhLogo');
        const W = innerWidth, H = innerHeight;
        const ajusta = matchMedia('(min-aspect-ratio:3/4)').matches ? Math.min : Math.max;
        const cover = ajusta(W / 540, H / 960), Hr = 960 * cover;
        const cy = H / 2 + (CENTRO_Y - 0.5) * Hr; // centro del logo en pantalla
        ult.style.transformOrigin = `${W / 2}px ${cy}px`;
        ult.style.opacity = 1;
        const anims = [v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' })];
        let fin2 = 760;
        if (destino) {
          const rc = destino.getBoundingClientRect();
          const esc = (rc.height * 1.35) / (ALTO * Hr);
          const tx = rc.left + rc.width / 2 - W / 2, ty = rc.top + rc.height / 2 - cy;
          anims.push(ult.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.3 },
            { transform: `translate(${tx}px, ${ty}px) scale(${esc})`, opacity: 1, offset: 0.92 },
            { transform: `translate(${tx}px, ${ty}px) scale(${esc})`, opacity: 0 },
          ], { duration: 760, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }));
          setTimeout(() => document.body.classList.remove('qh-intro-activa'), 640);
        } else { fin2 = 300; document.body.classList.remove('qh-intro-activa'); }
        capa.animate([{ backgroundColor: '#000' }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 500, delay: 200, fill: 'forwards' });
        setTimeout(() => { capa.remove(); fin(); }, fin2 + 20);
      };
      v.addEventListener('ended', cerrar);
      v.addEventListener('error', cerrar);
      capa.querySelector('.qh-saltar').addEventListener('click', cerrar);
      setTimeout(cerrar, 6500); // seguro: nunca deja la app tapada
      v.muted = false;
      v.play().catch(() => { v.muted = true; v.play().catch(cerrar); });
    });
  }
  window.QHIntro = { iniciar, iniciarVideo, logoEsquina };
})();
