// Respaldo mientras llega la tasa del día (tasas.js). Valores del 24-dic-2026; no se cobra con ellas.
export const COP_POR_USD = 3480;
export const COP_POR_EUR = 3715;
// Líneas de WhatsApp de QH. La sugerida se elige por la zona horaria del visitante.
export const WHATSAPP_QH = [
  {region:'colombia', numero:'573024906366', visible:'+57 302 490 6366'},
  {region:'europa',  numero:'33766939389',  visible:'+33 7 66 93 93 89'}
];
// Dirección pública de la app (para enlaces compartidos y del quester).
export const URL_PUBLICA = 'https://legionestudio.com/questhub/';
// Clave pública de basemaps de QH, restringida al dominio del marketplace.
export const CLAVE_CARTO = '';

// En el proyecto local app/ y registro/ son hermanas. En producción registro/ cuelga de la raíz pública.
const carpeta = new URL('./', import.meta.url);
export const REGISTRO = new URL(carpeta.pathname.endsWith('/app/') ? '../registro/' : './registro/', carpeta);
export const MARCA = new URL('assets/marca/', REGISTRO);

