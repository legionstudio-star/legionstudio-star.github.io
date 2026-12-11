// Legión Quester, el guía del registro para dueños de negocio: un consejo por paso y un chat corto
// (Edge Function qh-asistente en modo "registro"). Solo aparece en el modo dueño (?propio=1).
import {URL_API, LLAVE_PUBLICA} from './config.js';
import {T} from './campos.js';
import {esc, base} from './ui.js';

const WA = 'https://wa.me/573024906366?text=' + encodeURIComponent('Hola, estoy registrando mi negocio en QuestHub y necesito ayuda.');
const CONSEJOS = [
  'Hola, soy Legión Quester y te acompaño en el registro. Son 11 pasos cortos y todo se guarda solo: puedes salir y volver cuando quieras. Empieza eligiendo la actividad principal de tu negocio.',
  'Escribe el nombre tal como te conocen tus clientes. En la descripción corta cuenta en una frase qué te hace único: es lo primero que leen los viajeros.',
  'Estos datos son privados. Solo los usa el equipo de QuestHub para confirmar el registro contigo. El WhatsApp va con el indicativo del país, por ejemplo +57.',
  'Si estás en el negocio, toca «Usar mi ubicación actual» y listo. Si no, toca el mapa en el punto exacto: así los viajeros llegan sin perderse.',
  'Pon el horario del lunes y toca «Copiar a todos los días». Después cambia solo los días que sean distintos.',
  'Entre más claro, más clientes. Agrega tus productos o servicios con precio, o sube una foto de la carta y QuestHub la transcribe por ti.',
  'Los viajeros extranjeros preguntan mucho por tarjeta y dólares. Si ofreces un beneficio para clientes de QuestHub, aquí es donde te destacas.',
  'Las fotos venden. Sube el logo, la fachada y al menos una foto del interior con buena luz. La portada es la primera que verán.',
  'Estos documentos son opcionales y privados: solo los ve el equipo de QuestHub para verificar tu negocio. Con el RUT o la Cámara de Comercio te verificamos más rápido.',
  'La preinscripción es gratis y puedes retirarte cuando quieras. Lee el acuerdo, marca la autorización y firma con el dedo en el recuadro.',
  'Ya casi. Revisa que todo esté bien y toca «Registrar negocio». Te damos un código y un asesor de QuestHub te contacta antes de publicarlo.',
];

export function guiaHTML(paso) {
  return `<aside class="guia" aria-label="Legión Quester, tu guía">
    <img class="guia-cara" src="${new URL('assets/marca/qh-casco-mini.webp', base).href}" alt="">
    <div class="guia-texto"><b>Legión Quester</b><p>${esc(CONSEJOS[paso] || CONSEJOS[0])}</p>
      <div class="guia-acciones"><button type="button" class="guia-preguntar" data-guia="preguntar">Pregúntame</button><a href="${WA}" target="_blank" rel="noopener">Ayuda por WhatsApp</a></div></div>
  </aside>`;
}

let historial = [];
export function abrirChat(paso, categoria) {
  const d = document.createElement('dialog');
  d.className = 'guia-chat';
  d.innerHTML = `<div class="guia-cab"><img class="guia-cara" src="${new URL('assets/marca/qh-casco-mini.webp', base).href}" alt=""><div><b>Legión Quester</b><small>Te ayudo con el paso «${esc(T.pasos[paso])}»</small></div><button type="button" class="guia-cerrar" aria-label="Cerrar">×</button></div>
    <div class="guia-lista" aria-live="polite"></div>
    <div class="guia-sug">${['¿Qué pongo aquí?', '¿Es obligatorio?', '¿Cuánto cuesta estar en QuestHub?'].map(x => `<button type="button">${esc(x)}</button>`).join('')}</div>
    <form class="guia-form"><input name="q" maxlength="600" autocomplete="off" placeholder="Escribe tu pregunta" required><button class="primary" type="submit">Enviar</button></form>`;
  document.body.append(d); d.showModal();
  const lista = d.querySelector('.guia-lista');
  const pintar = () => {
    lista.innerHTML = [{rol: 'asistente', texto: CONSEJOS[paso]}, ...historial].map(m => `<p class="msg ${m.rol === 'usuario' ? 'yo' : 'qh'}">${esc(m.texto)}</p>`).join('');
    lista.scrollTop = lista.scrollHeight;
  };
  pintar();
  d.querySelector('.guia-cerrar').onclick = () => d.close();
  d.onclose = () => d.remove();
  const enviar = async (texto) => {
    historial.push({rol: 'usuario', texto}); pintar();
    lista.insertAdjacentHTML('beforeend', '<p class="msg qh pensando">Escribiendo…</p>'); lista.scrollTop = lista.scrollHeight;
    let id = localStorage.getItem('qh.publico.visitante');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('qh.publico.visitante', id); }
    let respuesta = '';
    try {
      const r = await fetch(URL_API + '/functions/v1/qh-asistente', {method: 'POST', headers: {apikey: LLAVE_PUBLICA, 'Content-Type': 'application/json'},
        body: JSON.stringify({modo: 'registro', paso: T.pasos[paso], categoria: categoria || '', idioma: 'es', visitante: id, mensajes: historial.slice(-8)}), signal: AbortSignal.timeout(45000)});
      const j = await r.json().catch(() => ({}));
      respuesta = j.texto || (j.error === 'LIMITE' ? 'Hiciste muchas preguntas seguidas. Espera unos minutos o escríbenos por WhatsApp.' : '');
    } catch {}
    historial.push({rol: 'asistente', texto: respuesta || 'Ahora no pude responder. Intenta de nuevo o escríbenos por WhatsApp y un asesor de QuestHub te ayuda.'});
    pintar();
  };
  d.querySelector('.guia-form').onsubmit = e => { e.preventDefault(); const q = e.target.elements.q.value.trim(); if (!q) return; e.target.reset(); enviar(q); };
  d.querySelectorAll('.guia-sug button').forEach(b => b.onclick = () => enviar(b.textContent));
  return d;
}
