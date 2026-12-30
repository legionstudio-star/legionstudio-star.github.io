let elegida=0;const codigos=new Map();
function codigo(c){
 if(!codigos.has(c.id)){const qr=qrcode(0,'M');qr.addData('https://legionestudio.com/mundonuevo/?k='+API.enlace(c));qr.make();codigos.set(c.id,qr.createSvgTag({cellSize:3,scalable:true}));}return codigos.get(c.id);
}
function tarjeta(c){
 return `<article class="pieza" data-cuarto="${c.id}"><div class="arte-placa">${placa(c)}${letrero(c)}</div><h2>${esc(c.nombre)}</h2><div class="matriz" role="img" aria-label="QR · ${esc(c.nombre)}">${codigo(c)}</div><p>${langs.map(l=>`<span lang="${l}">${TEXTOS.instruccion[l]}</span>`).join('')}</p>${logo()}</article>`;
}
function renderPlacas(){
 const c=MN.CUARTOS[elegida];
 $('#principal').innerHTML=`<div class="ancho taller"><div class="taller-info"><h1>${t('placas')}</h1><p>${t('impresion')}</p>${field('habitacion',t('cuarto'),sel('habitacion',MN.CUARTOS.map(x=>opt(x.id,x.nombre,c.id)).join('')))}<div class="botones-print">${act('imprimir',ico('print')+t('imprimir'),'prim')}${act('imprimir-todas',t('imprimirTodo'),'texto')}</div></div><div class="expositor"><div class="muestra">${tarjeta(c)}</div><nav class="pasador">${act('anterior',ico('flecha'),'atras',`aria-label="${t('primera')}"`)}<span>${elegida+1} / ${MN.CUARTOS.length}</span>${act('siguiente',ico('flecha'),'',`aria-label="${t('siguiente')}"`)}</nav></div></div><div class="para-imprimir">${MN.CUARTOS.map(tarjeta).join('')}</div>`;
}
function cambiarPlaca(n,foco){
 elegida=(n+MN.CUARTOS.length)%MN.CUARTOS.length;renderPlacas();document.querySelector(`[data-prueba="${foco}"]`)?.focus({preventScroll:true});
}
document.addEventListener('change',e=>{if(e.target.dataset.prueba==='habitacion')cambiarPlaca(MN.CUARTOS.findIndex(c=>c.id===e.target.value),'habitacion');});
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-prueba]')?.dataset.prueba;
 if(id==='anterior'||id==='siguiente')cambiarPlaca(elegida+(id==='anterior'?-1:1),id);
 if(id==='imprimir'||id==='imprimir-todas'){
  document.querySelectorAll('.para-imprimir .pieza').forEach((el,i)=>{el.classList.toggle('omitir',id==='imprimir'&&i!==elegida);});window.print();
 }
});
addEventListener('afterprint',()=>document.querySelectorAll('.omitir').forEach(el=>el.classList.remove('omitir')));
$('#cabecera').insertAdjacentHTML('afterend',cieloHtml('tira',cresta('blanca')));
iniciar(()=>{renderPlacas();escena();});