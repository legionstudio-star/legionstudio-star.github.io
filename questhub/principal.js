import {paisActual, guardarPais, nombrePais, selectorPais, destinoProximo, destacadoExperiencias, catalogoExperiencias} from './experiencias.js';
import {logoViajero} from './marca.js';
import {REGISTRO,MARCA} from './config.js';
import {idioma,rtl,IDIOMAS,nombreIdioma,cambiarIdioma,t,cat,CATEGORIAS} from './idiomas.js';
import {demo,resumen,listar,leer,quester,sinConexion} from './datos.js';
import {esc,icon,tarjeta,vacio,enlaceExplorar,dialogo,vistos,MONEDAS,moneda,extra as monedaExtra} from './interfaz.js';
import {mostrarMapa,limpiarMapa,posicion} from './mapa.js';
import {dibujarFicha} from './ficha.js';
import {iniciar as iniciarCuenta,paginaCuenta,usuario,datosPerfil,caraPerfil} from './cuenta.js';
import {paginaComunidad,paginaNotificaciones,socialNegocio,novedadesInicio,pintarInsignia} from './comunidad.js';
import {tc} from './comunidad-textos.js';
import {paginaConfiguracion,aplicarPreferenciasLocales,ico} from './configuracion.js';
import {tf} from './configuracion-textos.js';
import {paginaViaje,tarjetaViaje,cuentaViaje} from './viaje.js';
import {tv} from './viaje-textos.js';
import {paginaKit,tarjetaKit} from './kit.js';
import {tk} from './kit-textos.js';
import {paginaCupones} from './cupones.js';
import {tq} from './cupones-textos.js';
import {CLAVES_FILTRO,aplicarFiltros,botonFiltros,activarFiltros} from './filtros.js';
import {actualizarTasas,ATRIBUCION} from './tasas.js';
aplicarPreferenciasLocales();
const enAjustes=()=>location.hash==='#/mas'||location.hash.startsWith('#/configuracion');
import {elegirAppRuta,nombreApp} from './rutas.js';
import {favoritos,alternarFavorito,visita,lineasQH,enlaceWA,abiertoAhora,pedirUbicacion,posicionActual,km,recientes as vistosAntes} from './extras.js';
const main=document.querySelector('#contenido');
let turno=0, anterior='#/explorar', controlador;
document.documentElement.lang=idioma;document.documentElement.dir=rtl?'rtl':'ltr';
function estilo(url){const link=document.createElement('link');link.rel='stylesheet';link.href=url;document.head.append(link);}
estilo(new URL('qh-intro.css',MARCA));estilo(new URL('assets/leaflet.css',REGISTRO));
const fuentes=document.createElement('style');
fuentes.textContent=[['General','general-sans-400',400],['General','general-sans-600',600]]
  .map(([familia,archivo,peso])=>`@font-face{font-family:${familia};src:url("${new URL('assets/'+archivo+'.woff2',REGISTRO)}") format("woff2");font-weight:${peso};font-display:swap}`).join('\n');
document.head.append(fuentes);
logoViajero(document.querySelector('#qhLogo'));
import('./apertura.js').catch(()=>{});
quester();
visita('inicio');
actualizarTasas();

// ---------- Instalar como app ----------
let instalarPrompt=null;
const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const esIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalarPrompt=e;if(location.hash==='#/mas')ruta();});
window.addEventListener('appinstalled',()=>{instalarPrompt=null;});
async function instalar(){
  if(instalarPrompt){instalarPrompt.prompt();await instalarPrompt.userChoice.catch(()=>{});instalarPrompt=null;ruta();return;}
  dialogo(t('instalar'),`<p class="nota-ios">${esc(t('instalarIOS'))}</p>`,'hoja');
}
function elegirMoneda(){
  const nombre=m=>m==='auto'?t('monedaAuto'):m;
  const d=dialogo(t('moneda'),`<div class="idiomas">${MONEDAS.map(m=>`<button type="button" data-moneda="${m}" ${m===moneda?'aria-current="true"':''}><b>${esc(nombre(m))}</b><small>${m==='auto'?'':m==='COP'?'$':m==='USD'?'US$':'€'}</small></button>`).join('')}</div>`,'hoja');
  d.querySelectorAll('[data-moneda]').forEach(b=>b.onclick=()=>{localStorage.setItem('qh.publico.moneda',b.dataset.moneda);location.reload();});
}

// ---------- Apariencia: clara (azul con dorado) u oscura (negro de vidrio) ----------
const TEMAS=['auto','claro','oscuro'];
const temaGuardado=()=>TEMAS.includes(localStorage.getItem('qh.publico.tema'))?localStorage.getItem('qh.publico.tema'):'auto';
function aplicarTema(){
  const t0=temaGuardado(), c=t0==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'oscuro':'claro'):t0;
  document.documentElement.dataset.tema=c;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',c==='oscuro'?'#000000':'#10283e');
}
aplicarTema();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(temaGuardado()==='auto')aplicarTema();});
const nombreTema=k=>t(k==='auto'?'temaAuto':k==='claro'?'temaClaro':'temaOscuro');
function elegirTema(){
  const muestra=k=>`<i class="muestra-tema muestra-${k}" aria-hidden="true"></i>`;
  const d=dialogo(t('tema'),`<div class="idiomas temas">${TEMAS.map(k=>`<button type="button" data-tema-op="${k}" ${k===temaGuardado()?'aria-current="true"':''}>${muestra(k)}<b>${esc(nombreTema(k))}</b></button>`).join('')}</div>`,'hoja');
  d.querySelectorAll('[data-tema-op]').forEach(b=>b.onclick=()=>{
    localStorage.setItem('qh.publico.tema',b.dataset.temaOp);
    const cambiar=()=>{aplicarTema();if(enAjustes())ruta();};
    // Transición suave entre temas donde el navegador la soporta.
    document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches?document.startViewTransition(cambiar):cambiar();
    d.querySelectorAll('[data-tema-op]').forEach(x=>x.toggleAttribute('aria-current',x===b));
  });
}

// ---------- Marco: barra, navegación inferior, pie ----------
const idiomaBtn=document.querySelector('#idioma');
idiomaBtn.onclick=elegirIdioma;
function elegirIdioma(){
  const d=dialogo(t('elegirIdioma'),`<div class="idiomas">${IDIOMAS.map(([c,n])=>`<button type="button" lang="${c}" data-idioma="${c}" ${c===idioma?'aria-current="true"':''}><b>${esc(n)}</b><small>${c.toUpperCase()}</small></button>`).join('')}</div>`,'hoja');
  d.querySelectorAll('[data-idioma]').forEach(b=>b.onclick=()=>{d.close();cambiarIdioma(b.dataset.idioma);});
}
function hablarQH(motivo='waHola'){
  const lineas=lineasQH();
  const d=dialogo(t(motivo==='waNegocio'?'registrar':'hablar'),`<div class="lineas">${lineas.map((l,i)=>`<a class="linea" target="_blank" rel="noopener" data-wa href="${esc(enlaceWA(l.numero,t(motivo)))}">${icon('chat')}<span><b>${t(l.region)}</b><small>${esc(l.visible)}</small></span>${i===0?`<em>${t('sugerida')}</em>`:''}</a>`).join('')}</div>`,'hoja');
  d.querySelectorAll('[data-wa]').forEach(a=>a.addEventListener('click',()=>visita('whatsapp')));
}
// Botón de cuenta en la barra: foto o iniciales si hay sesión, si no el ícono de usuario.
function pintarCuentaBtn(page){
  const b=document.querySelector('#cuentaBtn'),p=datosPerfil(),u=usuario();
  if(page)b.toggleAttribute('aria-current',page==='cuenta');
  b.setAttribute('aria-label',t(u?'cuenta':'entrar'));
  b.innerHTML=u?caraPerfil(p):icon('usuario')+`<span class="entrar-txt">${t('entrar')}</span>`;
  b.classList.toggle('con-sesion',!!u);
}
addEventListener('qh:cuenta',()=>{pintarCuentaBtn();pintarInsignia();if(location.hash.startsWith('#/cuenta')||location.hash.startsWith('#/comunidad')||location.hash.startsWith('#/notificaciones')||location.hash.startsWith('#/cupones')||enAjustes()||location.hash==='#/guardados'||location.hash==='#/registrar')ruta();});
const PAGINAS=[['inicio','#/','casa'],['explorar','#/explorar','buscar'],['experiencias','#/experiencias','brujula'],['comunidad','#/comunidad','gente'],['mas','#/mas','mas']];
function marco(page,mapa){
  idiomaBtn.innerHTML=icon('globo')+'<span>'+idioma.toUpperCase()+'</span>';idiomaBtn.setAttribute('aria-label',t('idioma')+': '+nombreIdioma(idioma));
  pintarCuentaBtn(page);
  const activo=k=>k==='explorar'?page==='explorar'||page==='n':k==='mas'?['mas','como','terminos','privacidad','cuenta','guardados','viaje','kit','cupones','configuracion'].includes(page):page===k;
  const enlaces=lista=>lista.map(([k,url,ic])=>`<a ${activo(k)?'aria-current="page"':''} href="${url}">${icon(ic)}<span>${k==='comunidad'?tc('comunidad'):t(k)}</span></a>`).join('');
  document.querySelector('#nav').innerHTML=enlaces(PAGINAS);
  document.querySelector('#abajo').innerHTML=enlaces(PAGINAS);document.querySelector('#abajo').setAttribute('aria-label',t('menu'));document.querySelector('#nav')?.setAttribute('aria-label',t('menu')+' · QuestHub');
  const demoEl=document.querySelector('#demo');
  pintarInsignia();
  demoEl.textContent=demo?t('demo'):sinConexion?t('sinConexion'):'';demoEl.hidden=!demo&&!sinConexion;
  document.querySelector('#pie').innerHTML=`<div class="pie-marca"><strong>QuestHub Worldwide</strong><p>${t('verificados')}</p></div>
    <nav aria-label="${esc(t('terminos'))}">${['como','terminos','privacidad'].map(k=>`<a href="#/${k}">${t(k)}</a>`).join('')}<button type="button" class="texto" data-idiomas>${icon('globo')} ${esc(nombreIdioma(idioma))}</button></nav>
    <div class="pie-wa"><button type="button" class="boton" data-hablar>${icon('chat')} ${t('hablar')}</button><button type="button" class="boton secundario" data-registrar>${t('registrar')}</button></div>
    <small>© ${new Date().getFullYear()} QuestHub Worldwide · ${lineasQH().map(l=>t(l.region)+' '+esc(l.visible)).join(' · ')}${monedaExtra?`<span class="pie-tasas">${ATRIBUCION}</span>`:''}</small>`;
}
document.addEventListener('click',e=>{
  const botonPais=e.target.closest('[data-pais]');
  if(botonPais){
    if(botonPais.dataset.pais!==paisActual().codigo){guardarPais(botonPais.dataset.pais);ruta();}
    return;
  }
  const pre=e.target.closest('[data-tipo-pre]');if(pre){sessionStorage.setItem('qh.tipoPre',pre.dataset.tipoPre);return;}
  if(e.target.closest('[data-ruta-app]')){elegirAppRuta(()=>{if(enAjustes())ruta();});return;}
  const inv=e.target.closest('[data-invitar]');
  if(inv){const url=location.origin+location.pathname;
    (navigator.share?navigator.share({title:'QuestHub',text:tc('invitarTexto'),url}):navigator.clipboard.writeText(tc('invitarTexto')+' '+url).then(()=>import('./comunidad.js').then(m=>m.aviso(tc('enlaceCopiado'))))).catch(()=>{});return;}
  const b=e.target.closest('[data-hablar],[data-registrar],[data-idiomas],[data-fav],[data-moneda-abrir],[data-instalar],[data-tema-abrir]');
  if(!b)return;
  if(b.dataset.fav!==undefined){
    e.preventDefault();
    const f=vistos.get(b.dataset.fav);if(!f)return;
    const activo=alternarFavorito(f);
    b.classList.toggle('activo',activo);b.setAttribute('aria-pressed',activo);b.setAttribute('aria-label',activo?t('quitarGuardado'):t('guardar'));
    if(!activo&&location.hash==='#/guardados')ruta();
    return;
  }
  if(b.dataset.idiomas!==undefined)return elegirIdioma();
  if(b.dataset.monedaAbrir!==undefined)return elegirMoneda();
  if(b.dataset.temaAbrir!==undefined)return elegirTema();
  if(b.dataset.instalar!==undefined)return instalar();
  if(b.dataset.registrar!==undefined){location.hash='#/registrar';return;}
  hablarQH('waHola');
});

// ---------- Buscador ----------
function opciones(lista,valor,primero){
  return `<option value="">${t(primero)}</option>`+lista.map(([k,l])=>`<option value="${esc(k)}" ${k===valor?'selected':''}>${esc(l)}</option>`).join('');
}
// Destinos principales siempre visibles; se suman las ciudades de los negocios publicados.
const CIUDADES_BASE=['Cartagena','Medellín','Bogotá','Santa Marta','Cali','San Andrés','Barranquilla','Bucaramanga','Pereira','Armenia','Manizales','Salento','Palomino','Villa de Leyva','Guatapé','Leticia','Popayán','Riohacha','Cabo de la Vela','Tayrona','Minca','Capurganá','Nuquí','Bahía Solano','Providencia','San Gil','Barichara','Tolú','Coveñas','Santa Fe de Antioquia','Jardín','Girardot','Melgar','Villavicencio','Neiva','Pasto','Ibagué','Cúcuta','Montería','Sincelejo','Valledupar','Tunja','Mompox'];
const sinTilde=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
function listaCiudades(s){
  const mapa=new Map();
  for(const c of CIUDADES_BASE)mapa.set(sinTilde(c),c);
  for(const c of s.ciudades||[])if(c.ciudad&&!mapa.has(sinTilde(c.ciudad)))mapa.set(sinTilde(c.ciudad),c.ciudad);
  return [...mapa.values()].sort((a,b)=>a.localeCompare(b,'es'));
}
function buscador(s,f={},inicio=false){
  return `<form class="buscador ${inicio?'en-inicio':''}" id="buscar" role="search"><label class="texto-busca">${icon('buscar')}<input aria-label="${t('buscar')}" placeholder="${t('pregunta')}" type="search" name="buscar" maxlength="160" value="${esc(f.buscar)}" enterkeyhint="search"></label>
  <label class="elegir">${icon('pin')}<select name="ciudad" aria-label="${t('ciudad')}">${opciones(listaCiudades(s).map(c=>[c,c]),f.ciudad,'ciudades')}</select></label>
  ${inicio?'':`<label class="elegir"><select name="categoria" aria-label="${t('categoria')}">${opciones(Object.keys(CATEGORIAS).map(k=>[k,cat(k)]),f.categoria,'todas')}</select></label>`}
  <button class="primario" type="submit">${t('buscar')}</button></form>`;
}
function activarBusqueda(f){
  const form=main.querySelector('#buscar');if(!form)return;
  const aplicar=()=>{const campos=Object.fromEntries(new FormData(form));location.hash=enlaceExplorar({...f,...campos,buscar:campos.buscar.trim()});};
  form.onsubmit=e=>{e.preventDefault();aplicar();};
  form.querySelectorAll('select').forEach(el=>el.onchange=aplicar);
}

// ---------- Páginas ----------
function inicio(s,filas){
  const recientes=[...filas].sort((a,b)=>String(b.actualizado).localeCompare(String(a.actualizado)));
  const destacados=[...filas].sort((a,b)=>(Number(b.calificacion)||0)-(Number(a.calificacion)||0));
  const abiertos=filas.filter(f=>abiertoAhora(f.horarios));
  const grupo=(k,lista,url='#/explorar')=>lista.length?`<section class="coleccion"><div class="seccion-titulo"><h2>${t(k)}</h2><a href="${url}" class="enlace">${t('verTodo')} ${icon('arrow')}</a></div><div class="rejilla">${lista.slice(0,4).map(tarjeta).join('')}</div></section>`:'';
  const categorias=Object.keys(CATEGORIAS).sort((a,b)=>(s.categorias[b]||0)-(s.categorias[a]||0));
  main.innerHTML=`<section class="postal">${selectorPais(paisActual())}<div class="postal-int"><h1>${t('titulo')}</h1>${buscador(s,{},true)}</div><small class="lugar">${icon('pin')} Cartagena de Indias</small></section>
    ${destacadoExperiencias(paisActual())}
    ${tarjetaViaje()}${tarjetaKit()}
    <section class="coleccion novedades" id="novedades" hidden></section>
    <section class="secciones-tipo"><h2>${t('tipoPregunta')}</h2><div class="tipos-inicio">${['viajero','profesional','negocio','digital'].map(k=>`<a href="${k==='viajero'?'#/explorar':k==='negocio'?'#/registrar':usuario()&&datosPerfil()?.completo?'#/cuenta/editar':'#/cuenta'}" data-tipo-pre="${k}">${icon('t_'+k)}<b>${t('t_'+k)}</b><small>${t('d_'+k)}</small></a>`).join('')}</div></section>
    <section class="categorias"><div class="seccion-titulo"><h2>${t('categorias')}</h2><a href="#/explorar" class="enlace">${t('explorar')} ${icon('arrow')}</a></div>
      <div class="carril">${categorias.map(k=>`<a href="${enlaceExplorar({categoria:k})}">${icon(k)}<span>${esc(cat(k))}</span><small>${s.categorias[k]||0}</small></a>`).join('')}</div></section>
    ${vistosAntes().length?`<section class="coleccion"><div class="seccion-titulo"><h2>${t('recientes')}</h2></div><div class="carril-tarjetas">${vistosAntes().map(tarjeta).join('')}</div></section>`:''}
    ${(()=>{const int=datosPerfil()?.intereses||[];const mios=int.length?destacados.filter(f=>int.includes(f.categoria)):[];
      return mios.length?`<section class="coleccion para-ti"><div class="seccion-titulo"><h2>${icon('estrella')} ${esc(tc('paraTiInicio'))}</h2></div><div class="carril-tarjetas">${mios.slice(0,8).map(tarjeta).join('')}</div></section>`:'';})()}
    ${filas.length?grupo('destacados',destacados)+grupo('soloAbiertos',abiertos,enlaceExplorar({abiertos:'1'}))+grupo('nuevos',recientes):vacio()}
    <aside class="confianza">${[['seguridad','verificados'],['globo','atencion'],['ticket','gratis']].map(([i,k])=>`<span>${icon(i)}${t(k)}</span>`).join('')}</aside>
    <section class="como-mini"><h2>${t('como')}</h2><ol>${[1,2,3].map(n=>`<li><b>${t('paso'+n+'t')}</b><p>${t('paso'+n)}</p></li>`).join('')}</ol>
      <button type="button" class="boton secundario" data-registrar>${t('registrar')}</button></section>`;
  activarBusqueda({});
  novedadesInicio(main.querySelector('#novedades'));
}
function ordenar(filas,orden){
  const lista=[...filas], yo=posicionActual();
  if(orden==='nota')lista.sort((a,b)=>(Number(b.calificacion)||0)-(Number(a.calificacion)||0));
  else if(orden==='precio'){const p=f=>{const m=String(f.rango||'').match(/\d[\d.]*/);return m?Number(m[0].replaceAll('.','')):Infinity;};lista.sort((a,b)=>p(a)-p(b));}
  else if(orden==='cerca'&&yo){const d=f=>posicion(f)?km(yo,posicion(f)):Infinity;lista.sort((a,b)=>d(a)-d(b));}
  return lista;
}
function explorar(s,todas,f){
  const mapa=f.vista==='mapa';
  const base=f.abiertos?todas.filter(x=>abiertoAhora(x.horarios)):todas, filas=ordenar(aplicarFiltros(base,f),f.orden);
  const sinPunto=filas.filter(x=>!posicion(x));
  const ordenes=[['','recomendados'],['nota','mejorCalificados'],['precio','precioMenor'],['cerca','cercanos']];
  main.innerHTML=`<section class="explora"><h1>${t('explorar')}</h1>${buscador(s,f)}
    <div class="herramientas"><label class="elegir orden">${icon('ordenar')}<select id="orden" aria-label="${t('ordenar')}">${ordenes.map(([k,l])=>`<option value="${k}" ${k===(f.orden||'')?'selected':''}>${t(l)}</option>`).join('')}</select></label>
      <a class="filtro ${f.abiertos?'activo':''}"${f.abiertos?' aria-current="true"':''} href="${esc(enlaceExplorar({...f,abiertos:f.abiertos?'':'1'}))}">${icon('reloj')}${t('soloAbiertos')}</a>${botonFiltros(f)}</div>
    <div class="carril chips-cat">${Object.keys(CATEGORIAS).filter(k=>s.categorias[k]||k===f.categoria).map(k=>`<a ${k===f.categoria?'aria-current="true"':''} href="${esc(enlaceExplorar({...f,categoria:k===f.categoria?'':k}))}">${icon(k)}<span>${esc(cat(k))}</span><small>${s.categorias[k]||0}</small></a>`).join('')}</div>
    <p id="aviso-ubicacion" class="aviso" hidden>${t('sinUbicacion')}</p>
    <div class="seccion-titulo"><h2 class="cuenta">${t('resultados')} <span>${filas.length}</span></h2><div class="conmutador">${['lista','mapa'].map(k=>`<a aria-current="${(mapa?k==='mapa':k==='lista')}" href="${esc(enlaceExplorar({...f,vista:k==='mapa'?k:''}))}">${icon(k)}${t(k)}</a>`).join('')}</div></div>
    ${!filas.length?vacio(!!(f.categoria||f.buscar||f.ciudad||f.abiertos||CLAVES_FILTRO.some(k=>f[k]))):mapa?`<div id="mapa" class="mapa"></div>${sinPunto.length?`<h2 class="t3">${t('sinPunto')}</h2><div class="rejilla">${sinPunto.map(tarjeta).join('')}</div>`:''}`:`<div class="rejilla">${filas.map(tarjeta).join('')}</div>`}</section>`;
  activarBusqueda(f);activarFiltros(main,f,base);
  main.querySelector('#orden').onchange=async e=>{
    const orden=e.target.value;
    if(orden==='cerca'){try{await pedirUbicacion();}catch{main.querySelector('#aviso-ubicacion').hidden=false;e.target.value=f.orden||'';return;}}
    location.hash=enlaceExplorar({...f,orden});
  };
  if(mapa)mostrarMapa(main.querySelector('#mapa'),filas);
}
function guardados(){
  const lista=favoritos(),cats=[...new Set(lista.map(f=>f.categoria).filter(Boolean))];
  const filtro=cats.length>1?`<div class="carril chips-cat filtro-guardados"><a href="#/guardados" aria-current="true" data-gcat=""><span>${esc(t('todas'))}</span><small>${lista.length}</small></a>${cats.map(k=>`<a href="#/guardados" data-gcat="${esc(k)}">${icon(k)}<span>${esc(cat(k))}</span><small>${lista.filter(f=>f.categoria===k).length}</small></a>`).join('')}</div>`:'';
  setTimeout(()=>main.querySelectorAll('[data-gcat]').forEach(a=>a.onclick=e=>{e.preventDefault();const k=a.dataset.gcat;
    main.querySelectorAll('[data-gcat]').forEach(x=>x.toggleAttribute('aria-current',x===a));
    main.querySelectorAll('.rejilla .tarjeta-caja').forEach((c,i)=>c.hidden=!!k&&lista[i]?.categoria!==k);}));
  main.innerHTML=`<section class="explora"><h1>${t('guardados')}</h1>${tarjetaViaje()}${filtro}${lista.length?`<div class="rejilla">${lista.map(tarjeta).join('')}</div>`:
    `<div class="vacio">${icon('corazon')}<h2 class="t3">${t('sinGuardados')}</h2><p>${t('sinGuardadosTexto')}</p><a class="boton" href="#/explorar">${t('explorar')}</a></div>`}</section>`;
}
function mas(){
  const fila=(attr,ic,k,extra='')=>`<li><${attr.startsWith('href')?'a':'button type="button"'} class="fila-mas" ${attr}>${icon(ic)}<span>${k==="viajeFila"?tv("titulo"):k==="kitFila"?tk("titulo"):k==="cuponesFila"?tq("titulo"):k==="notifTitulo"?tc("notificaciones"):k==="invitarAmigos"?tc("invitar"):k==="appRutaFila"?tc("appRuta"):t(k)}</span>${extra}${icon('arrow')}</${attr.startsWith('href')?'a':'button'}></li>`;
  const p=datosPerfil(),u=usuario();
  const cab=u?`<a class="mas-perfil" href="#/cuenta">${caraPerfil(p)}<span><b>${esc(p?.nombre||t('cuenta'))}</b><small>${esc(t('editarPerfil')||'')}</small></span>${icon('arrow')}</a>`:
    `<a class="mas-perfil invitado" href="#/cuenta"><span class="mas-ic">${icon('usuario')}</span><span><b>${esc(t('entrar'))}</b><small>${esc(t('cuentaTexto')||'')}</small></span>${icon('arrow')}</a>`;
  main.innerHTML=`<section class="lectura mas"><h1>${t('mas')}</h1>${cab}<ul class="menu-mas">
<li><a class="fila-mas fila-config" href="#/configuracion">${ico('engrane')}<span>${esc(tf('configYPrivacidad'))}</span>${icon('arrow')}</a></li>${fila('href="#/viaje"','t_viajero','viajeFila',cuentaViaje()?`<small>${cuentaViaje()}</small>`:'')}${fila('href="#/cupones"','ticket','cuponesFila')}${fila('href="#/kit"','traducir','kitFila')}${fila('href="#/guardados"','corazon','guardados',favoritos().length?`<small>${favoritos().length}</small>`:'')}${fila('href="#/notificaciones"','campana','notifTitulo')}${fila('data-idiomas','globo','idioma',`<small>${esc(nombreIdioma(idioma))}</small>`)}${fila('data-moneda-abrir','ticket','moneda',`<small>${esc(moneda==='auto'?t('monedaAuto'):moneda)}</small>`)}${fila('data-tema-abrir','tema','tema',`<small>${esc(nombreTema(temaGuardado()))}</small>`)}${fila('data-ruta-app','pin','appRutaFila',`<small>${esc(nombreApp())}</small>`)}${fila('href="#/experiencias"','brujula','experiencias')}${fila('href="#/explorar?vista=mapa"','mapa','mapa')}
    ${!instalada()&&(instalarPrompt||esIOS)?fila('data-instalar','casa','instalar'):''}${fila('data-invitar','gente','invitarAmigos')}${fila('data-hablar','chat','hablar')}${fila('data-registrar','ticket','registrar')}
    ${fila('href="#/como"','ayuda','como')}${fila('href="#/terminos"','lista','terminos')}${fila('href="#/privacidad"','seguridad','privacidad')}</ul>
    <a class="emergencia" href="tel:123">${icon('ayuda')}<span><b>${t('emergencia')}</b><small>${t('emergenciaTexto')}</small></span></a></section>`;
}
function lectura(page){
  const parrafos=k=>t(k).split('\n\n').map(p=>`<p>${esc(p)}</p>`).join('');
  let cuerpo='';
  if(page==='como')cuerpo=`<ol class="pasos-como">${[1,2,3].map(n=>`<li><b>${t('paso'+n+'t')}</b><p>${t('paso'+n)}</p></li>`).join('')}</ol>
    <h2>${t('faq')}</h2>${[1,2,3,4].map(n=>`<details><summary>${t('faq'+n+'q')}</summary><p>${t('faq'+n+'a')}</p></details>`).join('')}
    <div class="pie-wa"><button type="button" class="boton" data-hablar>${icon('chat')} ${t('hablar')}</button></div>`;
  else cuerpo=parrafos(page+'Texto')+(page==='privacidad'?`<p><a target="_blank" rel="noopener" href="https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981">${t('ley')}</a></p>`:'')+
    `<div class="pie-wa"><button type="button" class="boton" data-hablar>${icon('chat')} ${t('hablar')}</button></div>`;
  main.innerHTML=`<article class="lectura"><a class="enlace" href="#/mas">${icon('back')} ${t('mas')}</a><h1>${t(page)}</h1>${cuerpo}</article>`;
}
function esqueleto(){
  return `<div class="esqueleto" role="status" aria-label="${t('cargando')}"><div class="hueso grande"></div><div class="rejilla">${'<div><div class="hueso foto"></div><div class="hueso linea"></div><div class="hueso linea corta"></div></div>'.repeat(4)}</div></div>`;
}
function meta(titulo,descripcion){
  document.title=titulo;
  document.querySelector('meta[name=description]').content=descripcion;
}

// ---------- Registrar mi negocio ----------
// El dueño llena el mismo formulario de los agentes (registro/?propio=1) con su cuenta de QuestHub.
async function paginaRegistrar(){
  const formulario=new URL('?propio=1',REGISTRO).href, wa=enlaceWA('573024906366',t('waNegocio'));
  const pasos=[['editar','regPaso1'],['ok','regPaso2'],['globo','regPaso3']];
  const cab=`<section class="registrar-cab"><div class="registrar-sello">${icon('t_negocio')}</div><h1>${t('regTitulo')}</h1><p>${t('regTexto')}</p>
    <ol class="registrar-pasos">${pasos.map(([ic,k],i)=>`<li style="--i:${i}">${icon(ic)}<span><b>${i+1}</b>${t(k)}</span></li>`).join('')}</ol></section>`;
  if(!usuario()){
    main.innerHTML=`<div class="lectura registrar">${cab}<h2 class="registrar-entra">${t('regEntrar')}</h2><div id="registrar-login"></div>
      <a class="boton" target="_blank" rel="noopener" href="${wa}">${icon('chat')} ${t('regAyuda')}</a></div>`;
    await paginaCuenta(main.querySelector('#registrar-login'));
    return;
  }
  main.innerHTML=`<div class="lectura registrar">${cab}
    <div class="acciones-registrar"><a class="primario boton" href="${formulario}#nuevo">${icon('arrow')} ${t('regEmpezar')}</a>${datosPerfil()?.negocios?`<a class="boton" href="${formulario}">${icon('ticket')} ${t('regMisNegocios')} <small>${datosPerfil().negocios}</small></a>`:''}</div>
    <p class="registrar-guia">${icon('chat')} ${t('regGuia')}</p>
    <a class="enlace" target="_blank" rel="noopener" href="${wa}">${t('regAyuda')} ${icon('arrow')}</a></div>`;
}

// ---------- Rutas ----------
async function ruta(){
  const actual=++turno;controlador?.abort();controlador=new AbortController();
  const signal=AbortSignal.any([controlador.signal,AbortSignal.timeout(20000)]);
  limpiarMapa();document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  if(/^#\/mapa\/?$/.test(location.hash)){location.replace('#/explorar?vista=mapa');return;}
  const [path,query='']=location.hash.slice(1).split('?');
  const [,parte,id]=path.split('/'),page=parte||'inicio';
  const p=new URLSearchParams(query);
  const f=Object.fromEntries(['ciudad','categoria','buscar','vista','orden','abiertos',...CLAVES_FILTRO].map(k=>[k,p.get(k)||'']));
  marco(page,f.vista==='mapa');document.body.classList.toggle('con-reserva',page==='n');document.body.classList.toggle('en-chat',location.hash.startsWith('#/comunidad/chat/'));document.body.classList.toggle('en-comunidad',/^#\/comunidad(\/(feed|siguiendo|cerca|solicitudes))?\/?$/.test(location.hash));
  window.scrollTo(0,0);
  const pais=paisActual();
  meta('QuestHub App · '+nombrePais(pais),t('verificados')+'. '+t('gratis')+'.');
  try{
    if(!pais.activo && ['inicio','experiencias','explorar'].includes(page)){
      main.innerHTML=destinoProximo(pais);
    }else if(page==='experiencias'){
      meta(t('experiencias')+' · '+nombrePais(pais)+' · QuestHub',t('experiencias'));
      main.innerHTML=catalogoExperiencias(pais,f.categoria);
    }else if(page==='n'){
      main.innerHTML=esqueleto();
      const ficha=await leer(decodeURIComponent(id||''),signal);if(actual!==turno)return;
      if(!ficha?.codigo)throw new Error('NO_EXISTE');
      meta(ficha.nombre+' · '+cat(ficha.categoria)+' · QuestHub App',[ficha.negocio?.corta||ficha.corta,ficha.ciudad].filter(Boolean).join(' · '));
      dibujarFicha(main,ficha,anterior);socialNegocio(main,ficha);visita('ficha',ficha.codigo);
    }else if(['como','terminos','privacidad'].includes(page)){meta(t(page)+' · QuestHub App',t('verificados'));lectura(page);}
    else if(page==='guardados'){meta(t('guardados')+' · QuestHub App',t('sinGuardadosTexto'));guardados();}
    else if(page==='viaje'){meta(tv('titulo')+' · QuestHub App',tv('armaTexto'));if(id)main.innerHTML=esqueleto();await paginaViaje(main,id,signal,()=>actual===turno);}
    else if(page==='kit'){meta(tk('titulo')+' · QuestHub App',tk('texto'));paginaKit(main,()=>actual===turno);}
    else if(page==='cupones'){meta(tq('titulo')+' · QuestHub App',tq('intro'));await paginaCupones(main,path.split('/').slice(2),()=>actual===turno);}
    else if(page==='mas')mas();
    else if(page==='configuracion'){meta(tf('configYPrivacidad')+' · QuestHub App',tf('configYPrivacidad'));await paginaConfiguracion(main,path.split('/').slice(2));}
    else if(page==='comunidad'){meta(tc('comunidad')+' · QuestHub App',tc('introTexto'));await paginaComunidad(main,path.split('/').slice(2));}
    else if(page==='notificaciones'){meta(tc('notificaciones')+' · QuestHub App',tc('sinNotif'));await paginaNotificaciones(main);}
    else if(page==='registrar'){meta(t('regTitulo')+' · QuestHub App',t('regTexto'));await paginaRegistrar();}
    else if(page==='cuenta'){meta(t('cuenta')+' · QuestHub App',t('cuentaTexto'));await paginaCuenta(main,id);}
    else if(page==='inicio'||page==='explorar'){
      main.innerHTML=esqueleto();
      if(f.orden==='cerca')await pedirUbicacion().catch(()=>{});
      const [s,filas]=await Promise.all([resumen(signal),listar(page==='explorar'?f:{},signal)]);if(actual!==turno)return;
      marco(page,f.vista==='mapa');
      if(page==='explorar'){anterior=enlaceExplorar(f);meta(t('explorar')+(f.categoria?' · '+cat(f.categoria):'')+(f.ciudad?' · '+f.ciudad:'')+' · QuestHub App',t('verificados'));explorar(s,filas,f);}
      else{anterior='#/explorar';inicio(s,filas);}
    }else throw new Error('PAGINA');
  }catch(e){
    if(actual!==turno)return;
    if(!['NO_EXISTE','PAGINA'].includes(e.message))console.error('[qh] ruta',e);
    if(actual!==turno||e.name==='AbortError'&&controlador.signal.aborted)return;
    const noEsta=e.message==='NO_EXISTE'||e.message==='PAGINA';
    main.innerHTML=`<div class="vacio">${icon('brujula')}<h2>${t(e.message==='PAGINA'?'noEncontrada':noEsta?'NO_EXISTE':'fallo')}</h2>${noEsta?`<a class="boton" href="#/explorar">${t('volver')}</a>`:`<button id="reintentar">${t('reintentar')}</button>`}</div>`;
    const b=main.querySelector('#reintentar');if(b)b.onclick=ruta;
  }
  main.focus({preventScroll:true});
}
// Transición suave entre pantallas (View Transitions) donde exista; la parte síncrona de ruta() pinta ya la pantalla nueva o su esqueleto.
window.addEventListener('hashchange',()=>{
  if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('.apertura'))return ruta();
  document.startViewTransition(()=>{ruta();});
});
window.addEventListener('online',()=>{if(sinConexion)ruta();});
for(const sel of ['#abajo','#nav'])document.querySelector(sel)?.addEventListener('click',e=>{
  const a=e.target.closest('a[aria-current="page"]');if(!a||a.getAttribute('href')!==location.hash&&!(a.getAttribute('href')==='#/'&&!location.hash))return;
  e.preventDefault();if(scrollY>40)scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('quieto')?'auto':'smooth'});else ruta();
});
iniciarCuenta();
// Avisos push: vuelve a asociar este celular a la cuenta al abrir la app (y al entrar con otra cuenta).
import('./push.js').then(m=>{setTimeout(m.sincronizarPush,4000);addEventListener('qh:cuenta',()=>m.sincronizarPush());}).catch(()=>{});

ruta();
import('./chat.js').catch(()=>{});
import('./vida.js').catch(()=>{});
import('./pulido.js').catch(e=>console.warn('[qh] pulido',e));
if('serviceWorker' in navigator){
  const habiaControl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(reg=>{
    // Revisa si hay versión nueva cada vez que se vuelve a la app.
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{});});
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!habiaControl||document.querySelector('.aviso-version'))return;
    const a=document.createElement('div');a.className='aviso-version';a.setAttribute('role','status');
    a.innerHTML=`${icon('nuevo')}<span>${esc(tc('nuevaVersion'))}</span><button type="button" class="primario">${esc(tc('actualizar'))}</button>`;
    a.querySelector('button').onclick=()=>location.reload();document.body.append(a);
  });
}
