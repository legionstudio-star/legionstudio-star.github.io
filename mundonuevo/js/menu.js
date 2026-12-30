/* Un solo enlace con todo, en el orden en que pasa: puerta, huésped, cocina y dueños. */
sessionStorage.setItem('mn.menu','1');
const CLAVE='mn.menu.cuarto';
const elegido=()=>room(localStorage.getItem(CLAVE))||room('coral');
const ruta=(c,m)=>`${base}?k=${encodeURIComponent(API.enlace(c))}${m?'&abrir='+m:''}`;
function renderMenu(){
 const c=elegido(),L=id=>`<img class="foto" src="${base}media/letreros/${id}.webp" alt="" loading="lazy">`;
 const ir=(id,url,img,titulo,frase)=>`<a class="modulo" href="${url}" ${test('ir-'+id)}>${img}<span><strong>${titulo}</strong><small>${t(frase)}</small></span>${ico('chevron',24)}</a>`;
 const paso=(n,color,cuerpo,sig)=>`<section class="franja paso ${color}" id="paso-${n}"><div class="ancho"><header><b class="numero">${n}</b><div><h2>${t('paso'+n)}</h2><p>${t('frase'+n)}</p></div></header>${cuerpo}</div>${sig?cresta(sig):''}</section>`;
 $('#principal').innerHTML=`${cieloHtml('bajo',`<div class="saludo ancho"><h1>${t('menuTitulo')}</h1></div>${cresta('mango')}`)}
 <nav class="indice" aria-label="${t('menu')}"><div class="ancho">${[1,2,3,4].map(n=>`<a href="#paso-${n}" ${test('paso-'+n)}><b>${n}</b>${t('paso'+n)}</a>`).join('')}</div></nav>
 ${paso(1,'mango',`<div class="puerta"><a class="elegida" href="${ruta(c)}" aria-label="${esc(t('entrar')+' '+c.nombre)}" ${test('ir-placa')}>${placa(c)}${letrero(c)}</a><div>${field('cuarto',t('menuCuarto'),sel('cuarto',MN.CUARTOS.map(x=>opt(x.id,x.nombre,c.id)).join('')))}<div class="acciones"><a class="prim" href="${ruta(c)}" ${test('ir-habitacion')}>${t('entrar')} ${esc(c.nombre)}</a><a class="texto" href="${base}" ${test('ir-todas')}>${t('verTodas')}</a></div></div>${ir('placas',base+'placa/',L('colibri'),t('menuPlacas'),'exPlaca')}</div>`,'selva')}
 ${paso(2,'selva',`<div class="modulos">${ir('cena',ruta(c,'cena'),foto('plato'),nombre(MN.COMIDAS,'cena'),'exCena')}${ir('bar',ruta(c,'bar'),foto('piscina'),t('bar'),'exBar')}${ir('vivir',ruta(c,'vivir'),foto('cascada'),t('vivir'),'exVivir')}${window.MN_LEGION?ir('legion',ruta(c,'legion'),L('guacamaya'),t('legion'),'exLegion'):''}${ir('aves',ruta(c,'aves'),L('tucan'),t('quien'),'exAves')}${ir('transporte',ruta(c,'transporte'),foto('valle'),t('transporte'),'exTransporte')}${ir('ayuda',ruta(c,'ayuda'),foto('hamaca'),t('ayuda'),'exAyuda')}${ir('cuenta',ruta(c,'cuenta'),foto('atardecer'),t('cuenta'),'exCuenta')}</div>`,'agua')}
 ${paso(3,'agua',`<div class="modulos uno">${ir('cocina',base+'hoy/',foto('comedor'),t('menuCocina'),'exCocina')}</div>`,'fuego')}
 ${paso(4,'fuego',`<div class="modulos uno">${ir('casa',base+'casa/',foto('nubes-oro'),t('menuDuenos'),'exCasa')}</div>`)}`;
}
document.addEventListener('change',e=>{if(e.target.name==='cuarto'){localStorage.setItem(CLAVE,e.target.value);renderMenu();vivir();$('#f-cuarto').focus({preventScroll:true});}});
iniciar(()=>{renderMenu();escena();});
