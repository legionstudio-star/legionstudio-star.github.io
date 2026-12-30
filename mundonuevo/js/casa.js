const oidas=()=>{const h=AVES.hoy();return h.length?`${h.length} · ${tr(MN_AVES.find(a=>a.id===h[0].id)?.nombre)||''}`:t('ningunaAun');};
function renderCasa(){
 const r=API.resumen(),ventas=['comidas','bar','actividades'].map(k=>[t(k==='bar'?'barVenta':k),cop(r[k])]),detalles=[
 [t('cubiertos'),r.cubiertos],[t('promedio'),r.minutos==null?t('sinDato'):r.minutos+' '+t('min')],[t('favorito'),r.favorito?`${nombre(MN.BAR,r.favorito[0])} × ${r.favorito[1]}`:t('sinDato')],[t('pendientes'),r.pendientes],[t('avesHoy'),oidas()]];
 const fecha=dia(API.fecha()),msg=[t('saludo'),fecha,'',...[[t('ventas'),cop(r.total)],...ventas,...detalles].map(([k,v])=>`${k} · ${v}`)].join('\n');
 conciliar($('#principal'),`<div class="ancho casa"><div class="casa-intro"><h1>${t('jornada')}</h1><p>${fecha}</p></div>
 <div class="libro"><section class="ventas"><h2>${t('ventas')}</h2><strong class="total-dia">${cop(r.total)}</strong><small>COP</small><dl>${ventas.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section><dl class="indicadores">${detalles.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div><section class="mensaje"><div><h2>${t('mensaje')}</h2><p>${t('soloVista')}</p></div><pre>${esc(msg)}</pre></section></div>`);
}
$('#cabecera').insertAdjacentHTML('afterend',cieloHtml('tira',cresta('blanca')));
iniciar(()=>{renderCasa();escena();},renderCasa);