// La cara frontal usa la Q azul y la posterior conserva el casco de la marca.
import {MARCA} from './config.js';
export function logoViajero(el) {
  if (!el) return;
  el.innerHTML = `<div class="qh-flota"><div class="qh-giro">
    <img class="qh-cara" src="assets/q-azul.webp" alt="">
    <img class="qh-cara qh-atras" src="${new URL('qh-casco-mini.webp', MARCA)}" alt="">
  </div></div>`;
}
