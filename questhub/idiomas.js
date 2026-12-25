import {REGISTRO} from './config.js';
export const {CATEGORIAS, OFERTA} = await import(new URL('campos.js', REGISTRO));

// 12 idiomas. El nombre va en su propia lengua (sin banderas).
export const IDIOMAS = [
  ['es','Español'],['en','English'],['fr','Français'],['pt','Português'],['de','Deutsch'],['it','Italiano'],
  ['nl','Nederlands'],['zh','中文'],['ja','日本語'],['ko','한국어'],['ru','Русский'],['ar','العربية']
];
const CODIGOS = IDIOMAS.map(([c])=>c);
const CLAVE = 'qh.publico.idioma';
function detectar(){
  const guardado = localStorage.getItem(CLAVE);
  if(CODIGOS.includes(guardado)) return guardado;
  for(const l of navigator.languages || [navigator.language || 'en']){
    const c = String(l).toLowerCase().split('-')[0];
    if(CODIGOS.includes(c)) return c;
  }
  return 'en';
}
export const idioma = detectar();
export const rtl = idioma === 'ar';
export const nombreIdioma = c => IDIOMAS.find(([k])=>k===c)?.[1] || c;
export function cambiarIdioma(c){
  if(!CODIGOS.includes(c) || c === idioma) return;
  localStorage.setItem(CLAVE, c);
  location.reload();
}

const cargar = c => import('./idiomas/'+c+'.js').then(m=>m.default);
const [ES, EN, ACTUAL] = await Promise.all([cargar('es'), cargar('en'), idioma==='es'||idioma==='en' ? null : cargar(idioma)]);
const dic = idioma==='es' ? ES : idioma==='en' ? EN : ACTUAL;

// Si falta una clave cae a inglés y luego a español; nunca muestra la clave.
export const t = (k, vars) => {
  let s = dic.ui?.[k] ?? EN.ui[k] ?? ES.ui[k] ?? '';
  if(vars) for(const [n,v] of Object.entries(vars)) s = s.replaceAll('{'+n+'}', v);
  return s;
};
export const cat = k => idioma==='es' ? (CATEGORIAS[k] || t('otro')) : (dic.cat?.[k] || EN.cat[k] || CATEGORIAS[k] || t('otro'));
export function etiquetaOferta(campo, categoria){
  if(idioma==='es') return campo.label;
  const id = campo.id==='minimo' && categoria==='alojamiento' ? 'minimoNoches' : campo.id;
  return dic.oferta?.[id] || EN.oferta[id] || campo.label;
}
// Traduce valores fijos del registro (Sí, Wifi, Efectivo, Lunes...). Lo libre se deja como viene.
// Nombres de idiomas que escribe el negocio y no están en el diccionario (Alemán, Italiano...).
const LENGUAS={'Español':'es','Inglés':'en','Francés':'fr','Portugués':'pt','Alemán':'de','Italiano':'it','Neerlandés':'nl','Holandés':'nl','Chino':'zh','Mandarín':'zh','Japonés':'ja','Coreano':'ko','Ruso':'ru','Árabe':'ar','Hebreo':'he','Catalán':'ca'};
const lengua=v=>{try{const n=LENGUAS[v]&&new Intl.DisplayNames([idioma],{type:'language'}).of(LENGUAS[v]);return n?n.charAt(0).toLocaleUpperCase(idioma)+n.slice(1):undefined;}catch{}};
export const valor = v => {
  if(idioma==='es' || v == null) return v;
  if(Array.isArray(v)) return v.map(valor);
  return dic.val?.[v] ?? lengua(v) ?? EN.val[v] ?? v;
};
// Locale para Intl (fechas, números, días).
export const locale = {es:'es-CO',en:'en-US',fr:'fr-FR',pt:'pt-BR',de:'de-DE',it:'it-IT',nl:'nl-NL',zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',ru:'ru-RU',ar:'ar-u-nu-latn'}[idioma];
