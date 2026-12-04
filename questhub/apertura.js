// Apertura de marca: aparecen guías de construcción, el QH se dibuja con líneas y se rellena,
// de su borde sale la palabra "QuestHub" y al final todo vuela al logo de la esquina.
// Una vez por sesión, se salta tocando o con una tecla, y no sale con movimiento reducido (ver index.html).
const raiz = document.documentElement;
if (raiz.classList.contains('con-apertura')) iniciar();

async function iniciar() {
  sessionStorage.setItem('qh.apertura', '1');
  // Espera la letra Clash sin pasar de 700 ms.
  await Promise.race([document.fonts.load('600 80px Clash').catch(() => {}), new Promise(r => setTimeout(r, 700))]);
  const ns = 'http://www.w3.org/2000/svg';
  const capa = document.createElement('div');
  capa.className = 'apertura';
  capa.setAttribute('role', 'presentation');
  capa.innerHTML = `<div class="ap-fondo"></div>
    <svg class="ap-svg" direction="ltr" aria-hidden="true">
      <defs><clipPath id="apSalida"><rect class="ap-boca" x="0" y="-20" height="180" width="2000"/></clipPath></defs>
      <g class="ap-todo">
        <g class="ap-dicho" clip-path="url(#apSalida)"><text class="ap-palabra" y="96">QuestHub</text></g>
        <g class="ap-m">
          <g class="ap-guias"></g>
          <text class="ap-marca" x="0" y="100">QH</text>
        </g>
      </g>
    </svg>`;
  document.body.append(capa);
  raiz.classList.remove('con-apertura');

  // Medidas reales de los textos para centrar el QH y luego correrlo.
  const svg = capa.querySelector('svg'), m = capa.querySelector('.ap-m'), marca = capa.querySelector('.ap-marca'),
    palabra = capa.querySelector('.ap-palabra'), dicho = capa.querySelector('.ap-dicho'), boca = capa.querySelector('.ap-boca');
  const bm = marca.getBBox(), sep = 22;
  palabra.setAttribute('x', bm.x + bm.width + sep);
  const bp = palabra.getBBox(), total = bm.width + sep + bp.width, centro = (total - bm.width) / 2;
  svg.setAttribute('viewBox', `${bm.x - 14} -10 ${total + 28} 150`);
  boca.setAttribute('x', bm.x + bm.width + sep * .35);
  capa.style.setProperty('--centro', centro.toFixed(1));
  capa.style.setProperty('--sale', (-(bp.width + sep)).toFixed(1));
  [marca, palabra].forEach(t => t.style.setProperty('--trazo', Math.ceil(t.getComputedTextLength() * 4)));

  // Guías: caja punteada con agarraderas en las esquinas y dos líneas largas (línea base y eje).
  const g = capa.querySelector('.ap-guias'), x0 = bm.x - 8, y0 = bm.y - 6, w = bm.width + 16, h = bm.height + 12;
  const pieza = (tag, at) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); g.append(e); return e; };
  pieza('rect', {class: 'ap-caja', x: x0, y: y0, width: w, height: h, pathLength: 100});
  pieza('line', {class: 'ap-eje', x1: x0 - 600, x2: x0 + w + 600, y1: bm.y + bm.height * .78, y2: bm.y + bm.height * .78, pathLength: 100});
  pieza('line', {class: 'ap-eje', x1: x0 + w / 2, x2: x0 + w / 2, y1: y0 - 300, y2: y0 + h + 300, pathLength: 100});
  [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]].forEach(([x, y], i) =>
    pieza('rect', {class: 'ap-asa', x: x - 3.5, y: y - 3.5, width: 7, height: 7, style: `animation-delay:${.12 + i * .06}s`}));
  pieza('circle', {class: 'ap-cursor', cx: x0 + w, cy: y0, r: 4});

  capa.classList.add('corre');

  let fuera = false;
  const salir = (rapido) => {
    if (fuera) return; fuera = true;
    clearTimeout(reloj);
    const destino = document.querySelector('#qhLogo');
    const caja = marca.getBoundingClientRect(), d = destino && destino.getBoundingClientRect();
    if (!rapido && d && d.width && caja.width) {
      // El QH vuela al logo de la esquina y se encoge hasta su tamaño.
      const s = Math.min(d.width, d.height) * 1.1 / caja.height;
      const dx = d.left + d.width / 2 - (caja.left + caja.width / 2), dy = d.top + d.height / 2 - (caja.top + caja.height / 2);
      const o = svg.getBoundingClientRect();
      svg.style.transformOrigin = `${caja.left + caja.width / 2 - o.left}px ${caja.top + caja.height / 2 - o.top}px`;
      svg.style.setProperty('--vuelo', `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${s.toFixed(3)})`);
    }
    capa.classList.add(rapido ? 'sale-ya' : 'sale');
    setTimeout(() => capa.remove(), rapido ? 320 : 720);
  };
  capa.addEventListener('pointerdown', () => salir(true));
  addEventListener('keydown', () => salir(true), {once: true});
  const reloj = setTimeout(() => salir(false), 2650);
}
