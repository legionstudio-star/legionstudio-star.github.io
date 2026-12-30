/* ¿Quién canta? Escuchar, descubrir, coleccionar y jugar. Usa AVES (aves-api.js) y MN_AVES. */
let V={p:'inicio'},trazo=[],nivelAve=0,rafAve=0,sonando=null;
const ave=id=>MN_AVES.find(a=>a.id===id);
const fotoAve=(a,cls='',alt='')=>a?.foto?`<img class="foto ${cls}" src="${a.foto}" width="900" height="600" alt="${esc(alt)}">`:`<span class="foto sin-foto ${cls}">${ico('hoja',40)}</span>`;
const mini=a=>a.foto?`<img class="foto" src="${a.foto.replace('aves/','aves/m/')}" width="260" height="260" alt="">`:fotoAve(a);
const coleccion=()=>AVES.album(habitacion.id);
function callar(){if(sonando){sonando.pause();sonando=null;}document.querySelectorAll('.sonando').forEach(e=>e.classList.remove('sonando'));}
function detenerAves(){AVES.parar();callar();cancelAnimationFrame(rafAve);}
function cantar(id,boton){
 const estaba=boton.classList.contains('sonando');callar();if(estaba)return;
 const a=sonando=new Audio(ave(id).canto);boton.classList.add('sonando');
 a.onended=()=>{if(sonando===a)callar();};a.onerror=()=>{if(sonando===a){callar();($('#error-panel').textContent=t('cantoFallo'));}};
 a.play().catch(()=>{if(sonando===a){callar();($('#error-panel').textContent=t('cantoFallo'));}});
}
const tour=()=>`<div class="tour"><div><b>${t('tourAves')}</b><small>${t('tourHora')}</small></div>${act('reservar-aves',t('reservar')+ico('flecha',16),'sec')}</div>`;
const vista_aves={
 inicio:()=>`<div class="oido"><button type="button" class="disco-oir" ${test('escuchar')}><canvas width="560" height="560" aria-hidden="true"></canvas><img src="media/colibri-oficial.png" width="70" height="70" alt=""><b>${t('escuchar')}</b></button><p>${t('acerque')}</p><small>${t('privado')}</small></div>
  <div class="dos">${act('ver-album',`<span><b>${t('album')}</b><small>${progreso()}</small></span>`+ico('chevron',16),'elegir')}${act('jugar',`<span><b>${t('jugar')}</b><small>${t('jugarBreve')}</small></span>`+ico('chevron',16),'elegir')}</div>${tour()}${act('creditos',t('creditos'),'texto centrado')}`,
 oyendo:()=>`<div class="oido activo"><div class="disco-oir"><canvas width="560" height="560" aria-hidden="true"></canvas><strong id="resta">${V.resta??AVES.SEG}</strong><b id="oyendo-txt" role="status">${t(V.fase||'oyendo')}</b></div><p>${t('silencio')}</p>${act('parar',t('cancelar'),'sec')}</div>`,
 seguro:()=>{const a=ave(V.id),ya=coleccion().includes(a.id);return `<article class="hallazgo">${fotoAve(a,'',tr(a.nombre))}<p class="turno">${t(V.elegida?'suEleccion':V.p==='ficha'?'enAlbum':'escuchamos')}</p><h3>${esc(tr(a.nombre))}</h3><p class="latin" lang="la">${esc(a.latin)}</p>${a.dato?`<p>${esc(tr(a.dato))}</p>`:''}<div class="acciones">${ya?act('ver-album',t('verAlbum'),'prim'):act('guardar-ave',t('guardarAve')+ico('check',17),'prim')}${a.canto?act('canto-'+a.id,ico('sonido',18)+t('oirCanto'),'sec canto'):''}</div></article>${tour()}${act('otra-vez',t('otraVez'),'texto centrado')}`;},
 dudoso:()=>`<p class="menu-grande">${t('puede')}</p><p class="muted">${t('puedeAyuda')}</p>${V.aves.map(x=>{const a=ave(x.id);return act('elegir-'+a.id,`${mini(a)}<span><b>${esc(tr(a.nombre))}</b><small lang="la">${esc(a.latin)}</small></span>`+ico('chevron',16),'elegir candidata');}).join('')}${act('otra-vez',t('ninguna'),'texto centrado')}`,
 nada:()=>`<div class="vacio-ave"><img src="media/colibri-oficial.png" width="64" height="64" alt=""><p class="menu-grande">${t('nadaTitulo')}</p><p>${t('nadaTexto')}</p><div class="acciones">${act('otra-vez',t('otraVez'),'prim')}${act('jugar',t('jugar'),'sec')}</div></div>`,
 error:()=>`<div class="vacio-ave"><img src="media/colibri-oficial.png" width="64" height="64" alt=""><p class="menu-grande">${t('errAve')}</p><p>${t('err_'+V.codigo)}</p><div class="acciones">${act('otra-vez',t('otraVez'),'prim')}${act('jugar',t('jugar'),'sec')}</div></div>`,
 album:()=>{const c=coleccion(),l=[...c.map(ave),...MN_AVES.filter(a=>a.album&&!c.includes(a.id))];return `<p class="progreso"><b>${progreso()}</b><progress max="${meta()}" value="${logradas()}" aria-label="${t('album')}"></progress></p><div class="album">${l.map(a=>c.includes(a.id)?`<button type="button" ${test('ficha-'+a.id)}>${mini(a)}<b>${esc(tr(a.nombre))}</b></button>`:`<div class="oculta">${mini(a)}<b>${t('porDescubrir')}</b></div>`).join('')}</div>${tour()}${act('volver-aves',t('volver'),'texto centrado')}`;},
 juego:()=>{const q=V.q,r=V.resp;return `<p class="turno">${t('ronda')} ${V.ronda} / 5 · ${V.puntos} ${t(V.puntos===1?'punto':'puntos')}</p><p class="menu-grande">${t('cual')}</p>${act('canto-'+q.id,ico('sonido',22)+t('oirCanto'),'prim ancho-btn canto')}<div class="opciones">${q.opciones.map((id,i)=>{const a=ave(id),b=r?(id===q.id?'bien':id===r?'mal':'otra'):'';return `<button type="button" class="${b}" ${test('opcion-'+id)} ${r?'disabled':''} aria-label="${r?esc(tr(a.nombre)):t('fotoN')+' '+(i+1)}">${fotoAve(a)}<b>${r?esc(tr(a.nombre)):i+1}</b></button>`;}).join('')}</div><div role="status" class="veredicto">${r?`<h3>${t(r===q.id?'acerto':'casi')}</h3><p>${esc(tr(ave(q.id).nombre))}. ${esc(tr(ave(q.id).dato))}</p>`:`<small>${t('grabados')}</small>`}</div>${r?act('siguiente-ave',t(V.ronda<5?'siguiente':'verPuntaje')+ico('flecha',17),'prim'):''}`;},
 fin:()=>`<div class="vacio-ave"><img src="media/colibri-oficial.png" width="64" height="64" alt=""><p class="puntaje">${V.puntos}<span> / 5</span></p><p class="menu-grande">${t(V.puntos>=4?'finAlto':V.puntos>=2?'finMedio':'finBajo')}</p><div class="acciones">${act('jugar',t('jugarOtra'),'prim')}${act('volver-aves',t('ahoraReal'),'sec')}</div></div>${tour()}`,
 creditos:()=>`<p>${t('credFotos')}</p>${MN_AVES.filter(a=>a.canto).map(a=>`<div class="fila credito"><span><b>${esc(tr(a.nombre))}</b><small>${esc(a.creditoCanto)}</small></span><a href="${esc(a.fuenteCanto)}" target="_blank" rel="noopener noreferrer" ${test('fuente-'+a.id)}>${t('fuente')}</a></div>`).join('')}<p class="muted">${t('credModelo')}</p>${act('volver-aves',t('volver'),'texto centrado')}`
};
vista_aves.ficha=vista_aves.seguro;
const meta=()=>MN_AVES.filter(a=>a.album).length;
const logradas=()=>coleccion().filter(id=>ave(id).album).length;
function progreso(){const extra=coleccion().length-logradas();return `${logradas()} / ${meta()} ${t('descubiertas')}${extra?` · +${extra}`:''}`;}
function pintarAves(){
 const h=vista_aves[V.p]();
 if(panel.open&&tipoPanel==='aves'){contenido.innerHTML=h;$('#titulo-panel').textContent=t(V.p==='album'?'album':'quien');$('#error-panel').textContent='';panel.scrollTop=0;}
 else abrir('aves',t(V.p==='album'?'album':'quien'),h);
 contenido.dataset.ave=V.p;dibujarAnillo();
}
function irAves(v,foco){V=v;callar();pintarAves();(foco&&contenido.querySelector(`[data-prueba="${foco}"]`)||panel.querySelector('.icono')).focus({preventScroll:true});}
// El sonido talla un anillo alrededor del disco: cada rayo es un instante del canto.
function dibujarAnillo(){
 cancelAnimationFrame(rafAve);const c=contenido.querySelector('.disco-oir canvas');if(!c)return;
 const x=c.getContext('2d'),N=150,R=196;
 const pinta=()=>{
  x.clearRect(0,0,560,560);x.lineWidth=4;x.lineCap='round';
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2-Math.PI/2,v=trazo[i],l=v==null?3:6+v*66;x.strokeStyle=v==null?'#cdcec1':v>.55?'#8c3d23':'#283d32';x.beginPath();x.moveTo(280+Math.cos(a)*R,280+Math.sin(a)*R);x.lineTo(280+Math.cos(a)*(R+l),280+Math.sin(a)*(R+l));x.stroke();}
 };
 pinta();if(V.p!=='oyendo')return;
 const bucle=()=>{
  if(!c.isConnected)return;
  if(V.inicio){const i=Math.min(N-1,Math.floor((performance.now()-V.inicio)/(AVES.SEG*1000)*N));for(let k=0;k<=i;k++)if(trazo[k]==null)trazo[k]=nivelAve;trazo[i]=Math.max(trazo[i]||0,nivelAve);}
  pinta();rafAve=requestAnimationFrame(bucle);
 };bucle();
}
async function escucharAve(){
 trazo=[];nivelAve=0;irAves({p:'oyendo',fase:'preparando'},'parar');const yo=V;
 try{
  const r=await AVES.escuchar({alNivel:v=>{nivelAve=v;},alSegundo:s=>{
   if(V!==yo)return;yo.resta=s;if(!yo.inicio)yo.inicio=performance.now();yo.fase=s>0?'oyendo':'pensando';
   const e=$('#resta'),x=$('#oyendo-txt');if(e)e.textContent=s>0?s:'';if(x&&x.textContent!==t(yo.fase))x.textContent=t(yo.fase);
  }});
  if(V!==yo||tipoPanel!=='aves')return;
  irAves(r.estado==='seguro'?{p:'seguro',id:r.aves[0].id}:r.estado==='dudoso'?{p:'dudoso',aves:r.aves}:{p:'nada'});
 }catch(e){
  if(V!==yo||tipoPanel!=='aves'||e.codigo==='cancelado')return;
  irAves({p:'error',codigo:['permiso','sinmicro','red','ocupado'].includes(e.codigo)?e.codigo:'red'});
 }
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-prueba]'),id=b?.dataset.prueba;if(!id||!habitacion)return;
 if(id==='aves'){trazo=[];irAves({p:'inicio'});return;}
 if(tipoPanel!=='aves'){return;}
 if(id==='escuchar'||id==='otra-vez')escucharAve();
 else if(id==='parar'){AVES.parar();trazo=[];irAves({p:'inicio'},'escuchar');}
 else if(id==='volver-aves'){trazo=[];irAves({p:'inicio'},'escuchar');}
 else if(id==='ver-album')irAves({p:'album'});
 else if(id==='creditos')irAves({p:'creditos'});
 else if(id.startsWith('ficha-'))irAves({p:'ficha',id:id.slice(6)});
 else if(id.startsWith('elegir-'))irAves({p:'seguro',id:id.slice(7),elegida:true});
 else if(id.startsWith('canto-'))cantar(id.slice(6),b);
 else if(id==='guardar-ave'){if(b.disabled)return;b.disabled=true;const n=V.id;await AVES.descubrir(habitacion.id,n);if(tipoPanel==='aves'){irAves({p:'album'},'ficha-'+n);}}
 else if(id==='jugar')irAves({p:'juego',ronda:1,puntos:0,q:AVES.pregunta()});
 else if(id.startsWith('opcion-')&&V.p==='juego'&&!V.resp){const r=id.slice(7);irAves({...V,resp:r,puntos:V.puntos+(r===V.q.id?1:0)},'siguiente-ave');contenido.querySelector('.veredicto')?.scrollIntoView({block:'nearest'});}
 else if(id==='siguiente-ave'&&V.resp)irAves(V.ronda<5?{p:'juego',ronda:V.ronda+1,puntos:V.puntos,q:AVES.pregunta()}:{p:'fin',puntos:V.puntos});
});
panel.addEventListener('close',detenerAves);
document.addEventListener('visibilitychange',()=>{if(document.hidden){callar();if(V.p==='oyendo'&&tipoPanel==='aves'){AVES.parar();trazo=[];irAves({p:'inicio'});}}});
