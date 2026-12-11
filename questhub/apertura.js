// Apertura de marca. El casco es el protagonista: aparecen guías de construcción, el casco se forja con un
// barrido de luz, estalla la pintura roja detrás, debajo sale "Q QuestHub" y al final el casco vuela al logo
// de la esquina. Una vez por sesión, se salta tocando o con una tecla; no sale con movimiento reducido (index.html).
const raiz = document.documentElement;
if (raiz.classList.contains('con-apertura')) iniciar();

function cargar(src) { return new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(i); i.src = src; }); }

async function iniciar() {
  sessionStorage.setItem('qh.apertura', '1');
  const casco = new URL('assets/ap-casco.webp', import.meta.url).href, pintura = new URL('assets/ap-salpicon.webp', import.meta.url).href;
  // Espera la letra y las dos capas sin pasar de 900 ms.
  await Promise.race([Promise.all([document.fonts.load('600 80px General').catch(() => {}), cargar(casco), cargar(pintura)]), new Promise(r => setTimeout(r, 900))]);
  const capa = document.createElement('div');
  capa.className = 'apertura';
  capa.setAttribute('role', 'presentation');
  capa.innerHTML = `<div class="ap-fondo"></div>
    <div class="ap-escena">
      <div class="ap-casco">
        <i class="ap-guia ap-caja"></i><i class="ap-guia ap-eje-h"></i><i class="ap-guia ap-eje-v"></i>
        <i class="ap-asa" style="--x:0;--y:0"></i><i class="ap-asa" style="--x:1;--y:0"></i><i class="ap-asa" style="--x:0;--y:1"></i><i class="ap-asa" style="--x:1;--y:1"></i>
        <img class="ap-pintura" src="${pintura}" alt="">
        <img class="ap-sombra" src="${casco}" alt="">
        <img class="ap-forja" src="${casco}" alt="">
        <i class="ap-luz"></i>
      </div>
      <svg class="ap-svg" direction="ltr" aria-hidden="true">
        <defs><clipPath id="apSalida"><rect x="-2000" y="0" width="5000" height="400"/></clipPath></defs>
        <g clip-path="url(#apSalida)"><g class="ap-linea">
          <image class="ap-marca" href="${new URL('assets/q-azul.webp', import.meta.url).href}" x="0" y="6" width="104" height="104"/>
          <text class="ap-palabra" y="96">QuestHub</text>
        </g></g>
      </svg>
    </div>`;
  document.body.append(capa);
  raiz.classList.remove('con-apertura');

  // Mide los textos para armar la línea "Q QuestHub" centrada.
  const svg = capa.querySelector('svg'), marca = capa.querySelector('.ap-marca'), palabra = capa.querySelector('.ap-palabra');
  const bm = marca.getBBox(), sep = 24;
  palabra.setAttribute('x', bm.x + bm.width + sep);
  const bp = palabra.getBBox(), ancho = bp.x + bp.width - bm.x;
  svg.setAttribute('viewBox', `${bm.x - 10} 0 ${ancho + 20} 128`);
  [palabra].forEach(t => t.style.setProperty('--trazo', Math.ceil(t.getComputedTextLength() * 4)));
  capa.classList.add('corre');

  let fuera = false;
  const salir = (rapido) => {
    if (fuera) return; fuera = true;
    clearTimeout(reloj);
    const destino = document.querySelector('#qhLogo'), c = capa.querySelector('.ap-casco');
    const caja = c.getBoundingClientRect(), d = destino && destino.getBoundingClientRect();
    if (!rapido && d && d.width && caja.width) {
      // El casco vuela al logo de la esquina y se encoge hasta su tamaño.
      const s = d.height * 1.25 / caja.height;
      const dx = d.left + d.width / 2 - (caja.left + caja.width / 2), dy = d.top + d.height / 2 - (caja.top + caja.height / 2);
      c.style.setProperty('--vuelo', `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${s.toFixed(3)})`);
    }
    capa.classList.add(rapido ? 'sale-ya' : 'sale');
    setTimeout(() => capa.remove(), rapido ? 320 : 760);
  };
  capa.addEventListener('pointerdown', () => salir(true));
  addEventListener('keydown', () => salir(true), {once: true});
  const reloj = setTimeout(() => salir(false), 3000);
}
