(() => {
  'use strict';
  const raiz = new URL('../', document.currentScript.src);
  const activas = new WeakMap();
  const movimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const resolver = valor => typeof valor === 'string' ? document.querySelector(valor) : valor;

  function imagen(src, clase) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.className = clase;
    return img;
  }

  function intro(contenedor, { base = raiz } = {}) {
    const destino = resolver(contenedor);
    if (!destino || movimiento.matches) return Promise.resolve();
    if (activas.has(destino)) return activas.get(destino);
    const src = new URL('media/logo-cobre.png', new URL(base, document.baseURI)).href;
    const capa = document.createElement('div');
    capa.className = 'hk-intro';
    capa.setAttribute('aria-hidden', 'true');
    const marca = document.createElement('div');
    marca.className = 'hk-intro__marca';
    // Cuatro fragmentos exactos del rombo en el original de 595 × 649.
    const piezas = [
      ['inset(0 50% 77% 0)', '-9px', '-9px'],
      ['inset(0 0 77% 50%)', '9px', '-9px'],
      ['inset(23% 50% 54% 0)', '-9px', '9px'],
      ['inset(23% 0 54% 50%)', '9px', '9px']
    ];
    piezas.forEach(([recorte, x, y], i) => {
      const pieza = imagen(src, 'hk-intro__pieza');
      pieza.style.setProperty('--hk-recorte', recorte);
      pieza.style.setProperty('--hk-x', x);
      pieza.style.setProperty('--hk-y', y);
      pieza.style.setProperty('--hk-espera', i * 65 + 'ms');
      marca.append(pieza);
    });
    marca.append(imagen(src, 'hk-intro__palabra'));
    capa.append(marca);
    const fin = new Promise(resolve => {
      function terminar() {
        clearTimeout(respaldo);
        movimiento.removeEventListener('change', alCambiar);
        capa.remove();
        activas.delete(destino);
        resolve();
      }
      function alCambiar() { if (movimiento.matches) terminar(); }
      const respaldo = setTimeout(terminar, 2400);
      movimiento.addEventListener('change', alCambiar);
      capa.addEventListener('animationend', evento => {
        if (evento.target === capa) terminar();
      });
      destino.append(capa);
    });
    activas.set(destino, fin);
    return fin;
  }

  function mini(elemento) {
    const el = resolver(elemento);
    if (!el) return;
    if (el.tagName !== 'IMG' && !el.hasChildNodes()) {
      el.append(imagen(new URL('media/rombo-cobre.png', raiz).href, 'hk-mini__rombo'));
    }
    el.classList.add('hk-mini');
    return el;
  }
  window.HakuLogo = { intro, mini };
})();
