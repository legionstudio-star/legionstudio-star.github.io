import {idioma,t,cat,OFERTA,etiquetaOferta,valor,locale} from './idiomas.js';
import {esc,icon,imagen,dinero,rango,urlSegura,dialogo,vistos} from './interfaz.js';
import {estadoHorario,tramos,nombreDia,ahoraColombia,formatoHora,esFavorito,alternarFavorito,visita,enlaceWA,verReciente} from './extras.js';
import {URL_PUBLICA} from './config.js';
import {quester,demo} from './datos.js';
import {posicion,mostrarMapa} from './mapa.js';
import {abrirSolicitud,accionSolicitud} from './solicitud.js';
import {comoLlegar} from './rutas.js';
import {tc} from './comunidad-textos.js';
import {botonViaje,activarBotonViaje} from './viaje.js';
import {cercaDe} from './kit.js';
const seccion=(label,body)=>body?`<section class="bloque"><h2>${esc(label)}</h2>${body}</section>`:'';
const chip=v=>`<span class="chip">${esc(valor(v))}</span>`;
const etiqueta=(k,v)=>`<span class="dato"><small>${esc(k)}</small><b>${esc(v)}</b></span>`;
function oferta(f){
  const valores=f.oferta?.[f.categoria]||f.oferta||{};
  return (OFERTA[f.categoria]||[]).map(c=>{
    const v=valores[c.id];
    if(v==null||v===''||Array.isArray(v)&&!v.length)return '';
    const k=etiquetaOferta(c,f.categoria);
    if(c.type==='url')return urlSegura(v)?`<a class="chip" href="${esc(urlSegura(v))}" target="_blank" rel="noopener">${esc(k)}</a>`:'';
    const texto=Array.isArray(v)?valor(v).join(' · '):['noche','mes','precio','deposito','hora','pagina'].includes(c.id)?dinero(v):c.id==='rango'?rango(v):valor(v);
    return etiqueta(k,texto);
  }).join('');
}
function horarioDia(d){
  if(!d)return t('sinHorario');
  if(d.modo==='Abierto 24 h')return t('todoDia');
  if(d.modo==='Cerrado')return t('cerradoDia');
  return tramos(d).map(([x,y])=>formatoHora(x)+' – '+formatoHora(y)).join(' / ')||t('sinHorario');
}
function horarios(h){
  if(!h?.dias?.length)return '';
  const {dia:i}=ahoraColombia(), estado=estadoHorario(h);
  const semana=h.dias.map((d,n)=>`<div class="dia ${i===n?'hoy':''}"><b>${esc(nombreDia(n))} ${i===n?'· '+t('hoy'):''}</b><span>${esc(horarioDia(d))}</span></div>`).join('');
  const festivo=h.festivos==='Igual'?t('igual'):h.festivos==='Cerrado'?t('cerradoDia'):horarioDia({...h.especial,modo:'Horario'});
  return `<p class="estado-hora ${estado?.abierto?'si':'no'}">${icon('reloj')}<b>${estado?.abierto?t('abierto'):t('cerrado')}</b> · ${esc(estado?.texto||'')} <small>(${t('horaColombia')})</small></p>${semana}${h.festivos?`<div class="dia"><b>${t('festivos')}</b><span>${esc(festivo)}</span></div>`:''}`;
}
function catalogo(f,botonFoto){
  const c=f.catalogo||{},items=c.items||[],secciones=[...new Set([...(c.secciones||[]),...items.map(it=>it.seccion||'')])];
  const contenido=secciones.map(s=>{
    const filas=items.filter(it=>(it.seccion||'')===s);
    return filas.length?`<h3>${esc(s||t('otro'))}</h3>${filas.map(it=>`<article class="plato">${botonFoto(it.foto?.url||it.foto,it.nombre)}<div><b>${esc(it.nombre)}</b><p>${esc(it.descripcion)}</p><strong>${esc(dinero(it.precio))}</strong> ${it.disponible===false?chip(t('agotado')):''}</div></article>`).join('')}`:'';
  }).join('');
  const carta=(c.carta||[]).map(x=>botonFoto(x.url||x,t('carta'))).join('');
  return seccion(t(['restaurante','bar'].includes(f.categoria)?'menu':'catalogo'),contenido)+seccion(t('carta'),carta&&`<div class="carta">${carta}</div>`);
}
function enlaces(redes={}){
  const bases={instagram:'https://www.instagram.com/',facebook:'https://www.facebook.com/',tiktok:'https://www.tiktok.com/@'};
  return Object.entries({...bases,web:''}).map(([k,base])=>{
    const v=String(redes[k]||'').trim();if(!v)return '';
    const url=urlSegura(v)||urlSegura(/^(?:www\.|[\w.-]+\.(?:com|co|net|org)\b)/i.test(v)?'https://'+v:base&&base+encodeURIComponent(v.replace(/^@/,'')));
    return url?`<a class="chip" target="_blank" rel="noopener" href="${esc(url)}">${k==='web'?t('web'):({tiktok:'TikTok',instagram:'Instagram',facebook:'Facebook'})[k]}</a>`:'';
  }).join('');
}
export function dibujarFicha(el,f,volver){
  const fotos=[], negocio=f.negocio||{},ubic=f.ubicacion||{},pagos=f.pagos||{};
  function botonFoto(url,alt){
    if(!urlSegura(url))return '';
    const n=fotos.push({url,alt})-1;
    return `<button class="foto" data-foto="${n}" aria-label="${esc(t('foto')+' · '+alt)}">${imagen(url,alt)}</button>`;
  }
  const urls=[...new Set([f.portada,...(f.fotos||[]).map(x=>x.url)].filter(urlSegura))];
  const galeria=urls.map((u,i)=>botonFoto(u,f.nombre+' · '+(i+1))).join('');
  const textos=idioma!=='es'&&negocio.ingles?[negocio.ingles]:[negocio.corta||f.corta,negocio.larga];
  const original=[negocio.corta||f.corta,negocio.larga,negocio.especial].filter(Boolean).join('\n\n');
  const traducible=idioma!=='es'&&original&&!(idioma==='en'&&negocio.ingles);
  const traducir=traducible?`<a class="chip traducir" target="_blank" rel="noopener" href="https://translate.google.com/?sl=auto&tl=${idioma==='zh'?'zh-CN':idioma}&op=translate&text=${encodeURIComponent(original.slice(0,1800))}">${icon('traducir')}${t('traducir')}</a>`:'';
  const pos=posicion(f), maps=urlSegura(ubic.maps)||urlSegura(f.redes?.maps)||(pos?'https://www.google.com/maps/dir/?api=1&destination='+pos.join(','):'');
  const medios=(pagos.medios||[]).map(chip).join('')+(pagos.extranjeros==='Sí'||pagos.extranjeros===true?`<span class="chip">${esc(t('extranjeros'))}</span>`:'');
  const local=[ubic.direccion,ubic.complemento,f.barrio||ubic.barrio,f.ciudad,ubic.ciudades,ubic.referencias].filter(Boolean).join(' · ');
  const datos=oferta(f);
  const q=quester(), extra=new URLSearchParams([...(demo?[['demo','1']]:[]),...(q?[['q',q]]:[])]).toString();
  const compartible=URL_PUBLICA+(extra?'?'+extra:'')+'#/n/'+encodeURIComponent(f.codigo);
  vistos.set(f.codigo,f);
  el.innerHTML=`<article class="ficha"><div class="fila-cab"><a href="${esc(volver)}" class="enlace">${icon('back')}${t('volver')}</a><span class="acciones-ficha"><button id="guardar" class="redondo corazon-ficha ${esFavorito(f.codigo)?'activo':''}" aria-pressed="${esFavorito(f.codigo)}" aria-label="${esc(esFavorito(f.codigo)?t('quitarGuardado'):t('guardar'))}">${icon('corazon')}</button><button id="compartir" aria-label="${t('compartido')}" class="redondo">${icon('compartir')}</button></span></div>
  ${galeria?`<div class="galeria ${urls.length===1?'unica':''}">${galeria}</div>`:''}
  <div class="cuerpo-ficha"><div class="ficha-titulo"><span class="verificado">${icon('seguridad')}${t('verificado')}</span><h1>${esc(f.nombre)}</h1><p>${esc([cat(f.categoria),f.subtipo].filter(Boolean).join(' · '))}</p><p>${icon('pin')} ${esc([f.barrio,f.ciudad].filter(Boolean).join(', '))} ${f.calificacion?' · '+icon('estrella')+' '+esc(f.calificacion):''}</p>${botonViaje(f)}</div>
  <div class="texto-ficha">${textos.filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join('')}${traducir}${seccion(t('especial'),negocio.especial&&`<p>${esc(negocio.especial)}</p>`)}
  ${seccion(t('oferta'),datos&&`<div class="chips">${datos}</div>`)}${catalogo(f,botonFoto)}
  ${pagos.beneficio?`<aside class="beneficio">${icon('ticket')}<div><h2>${t('beneficio')}</h2><p>${esc(pagos.beneficio)}</p></div></aside>`:''}
  ${seccion(t('horarios'),horarios(f.horarios))}${seccion(t('pagos'),medios&&`<div class="chips">${medios}</div>`)}
  ${seccion(t('ubicacion'),`<p>${esc(local)}</p>${pos?'<div id="mapa-ficha" class="mapa mini"></div>':''}<div class="rutas">${pos?`<button type="button" class="primario" id="llegar">${icon('pin')}${esc(tc('comoLlegar'))}</button>`:maps?`<a class="boton" id="llegar" href="${esc(maps)}" target="_blank" rel="noopener">${icon('pin')}${t('llegar')}</a>`:''}</div>`)}
  <section class="bloque" id="cerca" hidden></section>
  ${seccion(t('redes'),enlaces(f.redes))}
  <a class="boton secundario compartir-wa" id="compartir-wa" target="_blank" rel="noopener" href="${esc(enlaceWA('',t('waFicha')+' '+f.nombre+' '+compartible))}">${icon('chat')}${t('compartirWA')}</a></div></div>
  <div class="reserva-fija"><div class="ancho"><div><b>${esc(f.nombre)}</b><small>${esc(f.ciudad)}</small></div>${urlSegura(f.redes?.reservas)?`<a class="boton primario" id="reservar-web" target="_blank" rel="noopener" href="${esc(urlSegura(f.redes.reservas))}">${t('reserva')} ${icon('arrow')}</a>`:`<button class="primario" id="solicitar">${t(accionSolicitud(f))} ${icon('arrow')}</button>`}</div></div></article>`;
  el.querySelectorAll('[data-foto]').forEach(b=>b.onclick=()=>abrirFotos(fotos,Number(b.dataset.foto)));
  const solicitar=el.querySelector('#solicitar');if(solicitar)solicitar.onclick=()=>abrirSolicitud(f);
  const guardar=el.querySelector('#guardar');
  guardar.onclick=()=>{const activo=alternarFavorito(f);guardar.classList.toggle('activo',activo);guardar.setAttribute('aria-pressed',activo);guardar.setAttribute('aria-label',activo?t('quitarGuardado'):t('guardar'));};
  const llegar=el.querySelector('#llegar');
  if(llegar?.tagName==='BUTTON')llegar.onclick=()=>comoLlegar(f,pos,maps);else llegar?.addEventListener('click',()=>visita('como_llegar',f.codigo));
  verReciente(f);activarBotonViaje(el,f);cercaDe(el,f);
  el.querySelector('#compartir-wa').addEventListener('click',()=>visita('compartir',f.codigo));
  el.querySelector('#compartir').onclick=async()=>{
    const url=compartible;visita('compartir',f.codigo);
    try{if(navigator.share){await navigator.share({title:f.nombre,url});return;}await navigator.clipboard.writeText(url);dialogo(t('copiado'),`<p>${esc(url)}</p>`);}
    catch(e){if(e.name!=='AbortError')dialogo(t('copiar'),`<input readonly value="${esc(url)}">`);}
  };
  mostrarMapa(el.querySelector('#mapa-ficha'),[f],true);
}
function abrirFotos(fotos,i){
  const d=dialogo(t('galeria'),`<div class="visor"></div><div class="paginador"><button data-ant>${t('anterior')}</button><span aria-live="polite"></span><button data-sig>${t('siguiente')}</button></div>`,'pantalla');
  function mover(n){i=(i+n+fotos.length)%fotos.length;d.querySelector('.visor').innerHTML=imagen(fotos[i].url,fotos[i].alt);d.querySelector('.paginador span').textContent=(i+1)+' / '+fotos.length;}
  d.querySelector('[data-ant]').onclick=()=>mover(-1);d.querySelector('[data-sig]').onclick=()=>mover(1);
  d.onkeydown=e=>{if(e.key==='ArrowRight')mover(1);if(e.key==='ArrowLeft')mover(-1);};
  // Deslizar con el dedo para pasar de foto.
  let x0=null;const visor=d.querySelector('.visor');
  visor.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null;},{passive:true});
  visor.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>45)mover((dx<0)!==(document.dir==='rtl')?1:-1);},{passive:true});
  mover(0);
}

