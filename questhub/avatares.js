// Avatares de viajero dibujados en SVG (sin imágenes ni emojis). Cada uno combina fondo, piel, pelo,
// sombrero o casco, gafas y un accesorio de viaje. El id se guarda en la cuenta (user_metadata.qh_avatar).
const P = {
  // fondos en degradé
  atardecer: ['#ff8a5b', '#e0453e'], caribe: ['#3fd0c9', '#1a6fe8'], selva: ['#7bd88f', '#1f8a5b'],
  noche: ['#5b6cff', '#2a2f7a'], arena: ['#ffd27a', '#f08a3c'], cafe: ['#c9935b', '#6b3f22'],
  coral: ['#ff9bb3', '#d9467a'], niebla: ['#9fb3c8', '#46607a'], lima: ['#d8f26b', '#58b33a'], uva: ['#c58cff', '#6a2fc4'],
};
const PIEL = ['#f6d3b3', '#e8b98f', '#c98e62', '#a36a43', '#7a4a2c', '#5a3520'];

// Catálogo: fondo, piel, pelo, color de pelo, cabeza (sombrero), gafas, accesorio, ropa.
export const AVATARES = [
  {id: 'vueltiao', f: 'arena', p: 2, pelo: 'corto', cp: '#2b1a12', cab: 'vueltiao', ropa: '#f4f1ea', acc: 'mochila'},
  {id: 'surf', f: 'caribe', p: 1, pelo: 'largo', cp: '#e9c46a', gafas: 'sol', ropa: '#ff7a59', acc: 'tabla'},
  {id: 'montana', f: 'niebla', p: 3, pelo: 'corto', cp: '#1d1d1d', cab: 'gorro', cg: '#e0453e', ropa: '#2f4858', acc: 'cuerda'},
  {id: 'safari', f: 'selva', p: 0, pelo: 'largo', cp: '#8a4b2a', cab: 'safari', ropa: '#c2a878', acc: 'camara'},
  {id: 'buzo', f: 'caribe', p: 4, pelo: 'rizado', cp: '#141414', gafas: 'buceo', ropa: '#16324f', acc: 'tubo'},
  {id: 'mochilera', f: 'atardecer', p: 1, pelo: 'mono', cp: '#3a2418', gafas: 'redondas', ropa: '#264653', acc: 'mochila'},
  {id: 'dj', f: 'uva', p: 5, pelo: 'rizado', cp: '#0f0f0f', ropa: '#111827', acc: 'audifonos'},
  {id: 'cafetero', f: 'cafe', p: 2, pelo: 'corto', cp: '#2b1a12', cab: 'aguadeno', ropa: '#e9ecef', acc: 'poncho'},
  {id: 'gorra', f: 'coral', p: 0, pelo: 'corto', cp: '#c0703a', cab: 'gorra', cg: '#1a6fe8', gafas: 'sol', ropa: '#ffffff'},
  {id: 'ciclista', f: 'lima', p: 3, pelo: 'corto', cp: '#1d1d1d', cab: 'casco', cg: '#ffb703', gafas: 'deporte', ropa: '#1a6fe8'},
  {id: 'nomada', f: 'noche', p: 1, pelo: 'largo', cp: '#141414', cab: 'pana', cg: '#ff6b6b', ropa: '#3d405b', acc: 'portatil'},
  {id: 'fotografa', f: 'atardecer', p: 4, pelo: 'mono', cp: '#141414', ropa: '#f4a261', acc: 'camara'},
];

const porId = Object.fromEntries(AVATARES.map(a => [a.id, a]));
export const esAvatar = id => !!porId[id];

let n = 0;
export function avatarSVG(id, etiqueta = '') {
  const a = porId[id] || AVATARES[0], [c1, c2] = P[a.f], piel = PIEL[a.p], u = 'av' + (++n);
  const sombra = 'rgba(0,0,0,.18)', linea = 'rgba(0,0,0,.55)';
  let atras = '', delante = '', cabeza = '', cara = '', cuerpo = '';
  // Pelo detrás de la cabeza
  if (a.pelo === 'largo') atras += `<path d="M36 52c0-16 10-26 24-26s24 10 24 26v30c-6 4-12 5-16 4V60H52v26c-4 1-10 0-16-4z" fill="${a.cp}"/>`;
  if (a.pelo === 'rizado') atras += [[40, 44], [50, 34], [62, 31], [74, 35], [82, 46], [36, 56], [84, 58]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${a.cp}"/>`).join('');
  if (a.pelo === 'mono') atras += `<circle cx="60" cy="24" r="9" fill="${a.cp}"/>`;
  // Cuerpo, cuello y ropa
  cuerpo = `<path d="M18 122c3-24 20-35 42-35s39 11 42 35z" fill="${a.ropa}"/><path d="M52 76h16v14c-4 4-12 4-16 0z" fill="${piel}"/><path d="M52 84c4 3 12 3 16 0v6c-4 4-12 4-16 0z" fill="${sombra}"/>`;
  if (a.acc === 'mochila') cuerpo += `<path d="M34 96c4 8 6 18 6 26M86 96c-4 8-6 18-6 26" stroke="#e76f51" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  if (a.acc === 'poncho') cuerpo += `<path d="M24 112c10-14 22-20 36-20s26 6 36 20" stroke="#c1121f" stroke-width="5" fill="none"/><path d="M30 118c9-11 19-16 30-16s21 5 30 16" stroke="#1d3557" stroke-width="4" fill="none"/>`;
  if (a.acc === 'camara') cuerpo += `<path d="M40 92l20 18 20-18" stroke="#1d1d1d" stroke-width="2.5" fill="none"/><rect x="48" y="104" width="24" height="15" rx="3" fill="#2b2d42"/><circle cx="60" cy="111.5" r="5" fill="#8d99ae" stroke="#edf2f4" stroke-width="1.5"/>`;
  if (a.acc === 'cuerda') cuerpo += `<circle cx="84" cy="106" r="9" fill="none" stroke="#ffb703" stroke-width="4"/><circle cx="84" cy="106" r="4" fill="none" stroke="#ffb703" stroke-width="3"/>`;
  if (a.acc === 'tabla') atras = `<rect x="86" y="18" width="16" height="96" rx="8" fill="#ffd166" transform="rotate(12 94 66)"/><path d="M94 22v88" stroke="#ef476f" stroke-width="3" transform="rotate(12 94 66)"/>` + atras;
  if (a.acc === 'portatil') cuerpo += `<rect x="40" y="104" width="40" height="18" rx="2" fill="#adb5bd"/><circle cx="60" cy="113" r="2.5" fill="#f8f9fa"/>`;
  // Cabeza
  cara = `<ellipse cx="38.5" cy="58" rx="4" ry="6" fill="${piel}"/><ellipse cx="81.5" cy="58" rx="4" ry="6" fill="${piel}"/><ellipse cx="60" cy="56" rx="21" ry="24" fill="${piel}"/>`;
  // Pelo encima
  if (a.pelo === 'corto' && !['vueltiao', 'aguadeno', 'casco', 'gorro', 'safari'].includes(a.cab)) cara += `<path d="M39 54c-1-15 8-25 21-25s23 9 21 25c-4-7-10-11-21-11s-17 4-21 11z" fill="${a.cp}"/>`;
  if (a.pelo === 'corto' && ['vueltiao', 'aguadeno', 'safari'].includes(a.cab)) cara += `<path d="M40 50c3-5 10-8 20-8s17 3 20 8v-6H40z" fill="${a.cp}"/>`;
  if (a.pelo === 'largo') cara += `<path d="M38 56c-2-17 8-28 22-28s24 11 22 28c-6-6-13-12-22-13-4 7-12 11-22 13z" fill="${a.cp}"/>`;
  if (a.pelo === 'rizado') cara += `<path d="M40 50c2-12 10-19 20-19s18 7 20 19c-5-5-12-7-20-7s-15 2-20 7z" fill="${a.cp}"/>`;
  if (a.pelo === 'mono') cara += `<path d="M39 54c-1-15 8-24 21-24s22 9 21 24c-6-6-12-9-21-9s-15 3-21 9z" fill="${a.cp}"/>`;
  // Rasgos (se tapan con gafas cuando las hay)
  const ojos = `<circle cx="51.5" cy="58" r="2.6" fill="#1d1d1d"/><circle cx="68.5" cy="58" r="2.6" fill="#1d1d1d"/>`;
  cara += `<path d="M53 69c4 4 10 4 14 0" stroke="${linea}" stroke-width="2.4" stroke-linecap="round" fill="none"/><ellipse cx="46" cy="66" rx="3.5" ry="2" fill="#ff7b7b" opacity=".35"/><ellipse cx="74" cy="66" rx="3.5" ry="2" fill="#ff7b7b" opacity=".35"/>`;
  if (!a.gafas) cara += ojos;
  if (a.gafas === 'sol') cara += `<path d="M42 54h36" stroke="#111" stroke-width="2.5"/><rect x="42" y="53" width="15" height="10" rx="4" fill="#111"/><rect x="63" y="53" width="15" height="10" rx="4" fill="#111"/><path d="M45 56l5-2" stroke="#fff" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>`;
  if (a.gafas === 'redondas') cara += ojos + `<circle cx="51.5" cy="58" r="7" fill="none" stroke="#3d2b1f" stroke-width="2.2"/><circle cx="68.5" cy="58" r="7" fill="none" stroke="#3d2b1f" stroke-width="2.2"/><path d="M58.5 58h3" stroke="#3d2b1f" stroke-width="2.2"/>`;
  if (a.gafas === 'deporte') cara += `<path d="M40 56c6-4 34-4 40 0l-2 7c-6 2-11 2-14-1h-8c-3 3-8 3-14 1z" fill="url(#${u}g)"/>`;
  if (a.gafas === 'buceo') cara += `<rect x="40" y="48" width="40" height="18" rx="8" fill="#9ee8ff" fill-opacity=".75" stroke="#ffb703" stroke-width="3"/>` + ojos + `<path d="M38 56H34M82 56h4" stroke="#111" stroke-width="3"/>`;
  if (a.acc === 'tubo') delante += `<path d="M84 76V40c0-4 4-6 6-4" stroke="#ffb703" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (a.acc === 'audifonos') delante += `<path d="M36 58c0-20 10-32 24-32s24 12 24 32" stroke="#e0453e" stroke-width="5" fill="none"/><rect x="31" y="52" width="10" height="16" rx="4" fill="#f8f9fa"/><rect x="79" y="52" width="10" height="16" rx="4" fill="#f8f9fa"/>`;
  // Sombreros y cascos
  const cab = {
    vueltiao: `<ellipse cx="60" cy="42" rx="38" ry="8" fill="#f4ecd8"/><path d="M24 42c10 5 62 5 72 0" stroke="#1d1d1d" stroke-width="2" fill="none"/><path d="M44 41c0-14 6-20 16-20s16 6 16 20c-8 3-24 3-32 0z" fill="#f4ecd8"/><path d="M45 35c8 2 22 2 30 0M46 29c8 2 20 2 28 0" stroke="#1d1d1d" stroke-width="2.4" fill="none"/>`,
    aguadeno: `<ellipse cx="60" cy="40" rx="34" ry="7" fill="#e9dcc0"/><path d="M45 39c0-13 6-19 15-19s15 6 15 19c-8 3-22 3-30 0z" fill="#e9dcc0"/><path d="M45 34c8 3 22 3 30 0" stroke="#1d1d1d" stroke-width="3.2" fill="none"/>`,
    safari: `<ellipse cx="60" cy="42" rx="33" ry="7" fill="#b08f5a"/><path d="M42 41c0-15 8-21 18-21s18 6 18 21c-8 3-28 3-36 0z" fill="#c9a66b"/><path d="M42 36c10 3 26 3 36 0" stroke="#6b4f2a" stroke-width="3" fill="none"/>`,
    gorro: `<path d="M38 50c0-16 10-25 22-25s22 9 22 25z" fill="${a.cg}"/><rect x="36" y="44" width="48" height="9" rx="4" fill="${a.cg}" style="filter:brightness(.82)"/><circle cx="60" cy="23" r="6" fill="#f8f9fa"/>`,
    gorra: `<path d="M39 48c0-14 9-22 21-22s21 8 21 22z" fill="${a.cg}"/><path d="M60 46h34c0 4-6 7-16 7H60z" fill="${a.cg}" style="filter:brightness(.8)"/><circle cx="60" cy="27" r="2.5" fill="#fff"/>`,
    casco: `<path d="M35 52c0-17 11-28 26-28 14 0 24 9 27 22l-7 6c-12-5-34-5-46 0z" fill="${a.cg}"/><path d="M46 31c3 4 4 9 4 15M58 27c2 5 3 11 3 18M70 29c1 5 1 11 0 17" stroke="#1d1d1d" stroke-width="3.5" stroke-linecap="round" opacity=".55"/><path d="M38 50c12-4 32-4 44 0" stroke="#1d1d1d" stroke-width="2" opacity=".35" fill="none"/>`,
    pana: `<path d="M38 48c2-12 10-19 22-19s20 7 22 19c-8-4-36-4-44 0z" fill="${a.cg}"/><path d="M82 46l10 6-8 3" fill="${a.cg}"/><circle cx="50" cy="38" r="1.6" fill="#fff"/><circle cx="66" cy="36" r="1.6" fill="#fff"/><circle cx="58" cy="42" r="1.4" fill="#fff"/>`,
  }[a.cab] || '';
  const titulo = etiqueta ? `<title>${etiqueta}</title>` : '';
  return `<svg class="avatar-svg" viewBox="0 0 120 120" role="img" ${etiqueta ? '' : 'aria-hidden="true"'}>${titulo}
    <defs><linearGradient id="${u}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <linearGradient id="${u}g" x1="0" x2="1"><stop offset="0" stop-color="#ff006e"/><stop offset=".5" stop-color="#ffbe0b"/><stop offset="1" stop-color="#3a86ff"/></linearGradient>
    <clipPath id="${u}c"><circle cx="60" cy="60" r="60"/></clipPath></defs>
    <g clip-path="url(#${u}c)"><rect width="120" height="120" fill="url(#${u}f)"/><circle cx="96" cy="22" r="30" fill="#fff" opacity=".12"/>
    ${atras}${cuerpo}${cara}${cab}${delante}</g></svg>`;
}
