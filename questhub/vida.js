// Interacciones: aparición al hacer scroll, inclinación 3D de tarjetas, parallax de la postal,
// rebote del corazón y contadores animados. Todo se apaga con "reducir movimiento".
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.getItem('qh.quieto') === '1';
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const main = document.querySelector('#contenido');

// ---------- Aparición escalonada ----------
const SELECTOR = '.secciones-tipo,.categorias,.coleccion,.confianza,.como-mini,.tarjeta-caja,.tipos-inicio a,.carril > a,.menu-mas li,.tipos-usuario label';
const vista = !quieto && 'IntersectionObserver' in window ? new IntersectionObserver(entradas => {
  for (const e of entradas) if (e.isIntersecting) { e.target.classList.add('visto'); vista.unobserve(e.target); }
}, {rootMargin: '0px 0px -8% 0px', threshold: .08}) : null;
function preparar() {
  if (!vista) return;
  const grupos = new Map();
  main.querySelectorAll(SELECTOR).forEach(el => {
    if (el.dataset.vida) return;
    el.dataset.vida = '1'; el.classList.add('aparece');
    // Retraso según el orden dentro de su contenedor, para que entren en cascada.
    const padre = el.parentElement, n = grupos.get(padre) || 0; grupos.set(padre, n + 1);
    el.style.setProperty('--retraso', Math.min(n, 8) * 55 + 'ms');
    vista.observe(el);
  });
  contadores();
}

// ---------- Contadores de las categorías ----------
function contadores() {
  if (quieto) return;
  main.querySelectorAll('.carril small:not([data-cuenta])').forEach(el => {
    const fin = Number(el.textContent); el.dataset.cuenta = '1';
    if (!fin) return;
    const t0 = performance.now(), dur = 900;
    const paso = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(paso); };
    el.textContent = '0'; requestAnimationFrame(paso);
  });
}

// ---------- Inclinación 3D (solo con mouse) ----------
if (fino && !quieto) {
  let activa = null;
  main.addEventListener('pointermove', e => {
    const c = e.target.closest('.tarjeta-caja,.tipos-inicio a');
    if (activa && activa !== c) soltar(activa);
    if (!c) return;
    activa = c;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 9).toFixed(2) + 'deg');
    c.style.setProperty('--bx', (x * 100 + 50).toFixed(1) + '%'); c.style.setProperty('--by', (y * 100 + 50).toFixed(1) + '%');
    c.classList.add('inclinada');
  });
  main.addEventListener('pointerleave', () => activa && soltar(activa));
  function soltar(c) { c.classList.remove('inclinada'); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); activa = null; }
}

// ---------- Parallax de la postal ----------
if (!quieto) {
  let pendiente = false;
  addEventListener('scroll', () => {
    if (pendiente) return; pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      const p = main.querySelector('.postal'); if (!p) return;
      const y = Math.min(scrollY, 600);
      p.style.setProperty('--px', (43 + y * .03).toFixed(2) + '%');
      p.style.setProperty('--pz', (1 + y * .0004).toFixed(4));
    });
  }, {passive: true});
}

// ---------- Rebote al guardar y onda al tocar ----------
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]');
  if (f && !quieto) { f.classList.remove('pop'); void f.offsetWidth; f.classList.add('pop'); }
  const b = e.target.closest('.primario,.boton,.tipos-inicio a,.carril > a');
  if (b && !quieto) {
    const r = b.getBoundingClientRect(), o = document.createElement('span');
    o.className = 'onda'; o.style.left = e.clientX - r.left + 'px'; o.style.top = e.clientY - r.top + 'px';
    b.append(o); setTimeout(() => o.remove(), 650);
  }
});

new MutationObserver(preparar).observe(main, {childList: true});
preparar();
