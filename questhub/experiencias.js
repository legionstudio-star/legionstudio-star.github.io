import {PAISES, EXPERIENCIAS} from './experiencias-datos.js';
import {t, locale} from './idiomas.js';
import {esc, icon, precioExperiencia} from './interfaz.js';
import {lineasQH, enlaceWA} from './extras.js';

const CLAVE = 'qh.publico.pais';
export const paisActual = () => PAISES.find(p => p.codigo === localStorage.getItem(CLAVE)) || PAISES[0];
export function guardarPais(codigo) {
  if (PAISES.some(p => p.codigo === codigo)) localStorage.setItem(CLAVE, codigo);
}
export const nombrePais = p => t({CO:'colombia', FR:'francia'}[p.codigo]) || p.nombre;
const categoria = k => t('exp_' + k);
const enlace = k => '#/experiencias' + (k ? '?categoria=' + encodeURIComponent(k) : '');
const enPais = p => EXPERIENCIAS.filter(e => e.pais === p.codigo);
const imagenes = {moto:'moto', aereo:'aereo', vip:'vip'};
const arte = k => imagenes[k] ? `<img src="assets/experiencia-${imagenes[k]}.svg" alt="">` : icon('brujula');

export function selectorPais(pais) {
  return `<div class="paises" role="group" aria-label="${esc(t('pais'))}">${PAISES.map(p =>
    `<button type="button" data-pais="${p.codigo}" aria-pressed="${p.codigo === pais.codigo}"><span class="codigo-pais" dir="ltr">${p.codigo}</span>${esc(nombrePais(p))}${p.activo ? '' : `<small>${t('pronto')}</small>`}</button>`
  ).join('')}</div>`;
}

export function destinoProximo(pais) {
  const nombre = nombrePais(pais);
  const linea = lineasQH().find(l => l.region === 'europa');
  const url = enlaceWA(linea.numero, t('waPais', {pais:nombre}));
  return `<section class="proximo">${selectorPais(pais)}
    <div class="postal-francia"><img src="assets/experiencia-francia.svg" alt=""><div>
      <p>${t('pronto')}</p><h1>${esc(nombre)}</h1></div></div>
    <div class="apertura-pais"><div><h2>${t('experiencias')}</h2>
      <ul class="categorias-futuras">${pais.categorias.map(k => `<li>${categoria(k)}</li>`).join('')}</ul></div>
      <div><p>${esc(t('avisoPais',{pais:nombre}))}</p><a class="boton primario" href="${esc(url)}" target="_blank" rel="noopener">${icon('chat')}${t('contactoPais')}</a></div></div></section>`;
}

export function destacadoExperiencias(pais) {
  const lista = enPais(pais);
  const grupos = pais.categorias.filter(k => lista.some(e => e.categoria === k));
  if (!grupos.length) return '';
  return `<section class="seleccion"><div class="seccion-titulo"><h2>${t('experiencias')}</h2>
    <a class="enlace" href="#/experiencias">${t('verTodo')} ${icon('arrow')}</a></div>
    <div class="postales">${grupos.slice(0,3).map(k => `<a class="mini-postal" href="${enlace(k)}">${arte(k)}
      <span><b>${categoria(k)}</b>${icon('arrow')}</span></a>`).join('')}</div></section>`;
}

const unidadPrecio = {'día':'desdeDia', piloto:'desdePiloto', persona:'desdePersona'};
const dias = new Intl.NumberFormat(locale, {style:'unit', unit:'day', unitDisplay:'long'});
function tarjetaExperiencia(e, linea) {
  const precio = e.desde == null ? t('precioConsulta') :
    t(unidadPrecio[e.unidad], {precio:precioExperiencia(e.desde, e.moneda)});
  const mensaje = t('waExperiencia', {nombre:e.nombre, id:e.id});
  return `<article class="experiencia" data-experiencia="${esc(e.id)}">
    <div class="arte-experiencia">${arte(e.categoria)}<span>${categoria(e.categoria)}</span></div>
    <div class="detalle-experiencia"><div class="itinerario"><span>${icon('pin')}<bdi>${esc(e.ciudad)}</bdi></span>
    <span>${icon('reloj')}${e.dias == null ? t('duracionConsulta') : dias.format(e.dias)}</span></div>
    <h2 lang="es" dir="auto">${esc(e.nombre)}</h2>
    <div class="tarifa"><strong>${esc(precio)}</strong>${e.precioReferencial ? `<small>${t('precioReferencia')}</small>` : ''}</div>
    <a class="boton solicitar-exp" href="${esc(enlaceWA(linea.numero, mensaje))}" target="_blank" rel="noopener"
      aria-label="${esc(t('pedirExperiencia') + ' · ' + e.nombre)}">${t('pedirExperiencia')}${icon('chat')}</a></div></article>`;
}

export function catalogoExperiencias(pais, filtro) {
  const seleccion = pais.categorias.includes(filtro) ? filtro : '';
  const todas = enPais(pais);
  const filas = seleccion ? todas.filter(e => e.categoria === seleccion) : todas;
  const linea = lineasQH()[0];
  return `<section class="catalogo">${selectorPais(pais)}<h1>${t('experiencias')}</h1>
    <nav class="filtros-exp" aria-label="${t('categorias')}">${['', ...pais.categorias].map(k =>
      `<a href="${enlace(k)}" ${k === seleccion ? 'aria-current="true"' : ''}>${k ? categoria(k) : t('expTodas')}</a>`).join('')}</nav>
    ${filas.length ? `<div class="rejilla-exp">${filas.map(e => tarjetaExperiencia(e,linea)).join('')}</div>` :
      `<div class="vacio">${icon('brujula')}<h2>${t('sinExperiencias')}</h2><a class="enlace" href="#/experiencias">${t('verTodo')}</a></div>`}</section>`;
}
