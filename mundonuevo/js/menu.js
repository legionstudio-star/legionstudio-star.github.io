/* Un solo enlace con todo: quién lo usa y qué ve. */
sessionStorage.setItem('mn.menu','1');
const CLAVE='mn.menu.cuarto';
const elegido=()=>room(localStorage.getItem(CLAVE))||room('coral');
const ruta=(c,m)=>`${base}?k=${encodeURIComponent(API.enlace(c))}${m?'&abrir='+m:''}`;
function renderMenu(){
 const c=elegido(),losa=(id,url,img,tit)=>`<a class="losa" href="${url}" ${test('ir-'+id)}>${typeof img==='string'?foto(img):fotoCuarto(img,'m')}<strong>${tit}</strong></a>`;
 const fotoCuarto=(x,n)=>`<img class="foto" src="${base}media/cuartos/${x.id}-${n}.webp" alt="" loading="lazy">`;
 const grupo=(k,cuerpo)=>`<section class="ancho grupo" id="${k}"><header><h2>${t(k)}</h2><p>${t(k+'Tx')}</p></header>${cuerpo}</section>`;
 $('#principal').innerHTML=`${cieloHtml('bajo',`<div class="saludo ancho"><h1>${t('menuTitulo')}</h1><p>${t('menuGuia')}</p></div>`)}
 ${grupo('gHuesped',`<div class="elige"><a class="elegida" href="${ruta(c)}" aria-label="${esc(t('entrar')+' '+c.nombre)}" ${test('ir-placa')}>${placa(c)}${letrero(c)}</a><div>${field('cuarto',t('menuCuarto'),sel('cuarto',MN.CUARTOS.map(x=>opt(x.id,x.nombre,c.id)).join('')))}<a class="prim" href="${ruta(c)}" ${test('ir-habitacion')}>${t('entrar')} ${esc(c.nombre)}</a></div></div><div class="losas">${losa('cena',ruta(c,'cena'),'plato',t('comer'))}${losa('bar',ruta(c,'bar'),'piscina',t('bar'))}${losa('transporte',ruta(c,'transporte'),'valle',t('motoCarro'))}${losa('vivir',ruta(c,'vivir'),'cascada',t('vivir'))}${losa('ayuda',ruta(c,'ayuda'),'cuarto-angelita',t('aseoToallas'))}${losa('recepcion-h',ruta(c,'recepcion'),'terrazas',t('escribirRecepcion'))}${losa('aves',ruta(c,'aves'),'ave',t('quien'))}${window.MN_LEGION?losa('legion',ruta(c,'legion'),'sierra',t('legion')):''}${losa('cuenta',ruta(c,'cuenta'),'atardecer',t('cuenta'))}</div>`)}
 ${grupo('gPublico',`<div class="losas dos">${losa('habitaciones',base,room('mariposa'),t('mHabitaciones'))}${losa('fotos',base+'?h='+c.id,c,`${t('fotosDe')} ${esc(c.nombre)}`)}</div>`)}
 ${grupo('gEquipo',`<div class="losas">${losa('cocina',base+'hoy/','comedor',t('hoy'))}${losa('recepcion',base+'recepcion/','punta',t('recepcion'))}${losa('aseo',base+'aseo/','cuarto-velo',t('aseo'))}</div>`)}
 ${grupo('gDuenos',`<div class="losas cuatro">${losa('casa',base+'casa/','nubes-oro',t('mAdmin'))}${losa('reservas',base+'casa/#reservas','ventana-piscina',t('reservas'))}${losa('nomina',base+'casa/#nomina','jardin',t('nomina'))}${losa('placas',base+'placa/','hamaca',t('menuPlacas'))}</div>`)}`;
}
document.addEventListener('change',e=>{if(e.target.name==='cuarto'){localStorage.setItem(CLAVE,e.target.value);renderMenu();vivir();$('#f-cuarto').focus({preventScroll:true});}});
iniciar(()=>{renderMenu();escena();});
