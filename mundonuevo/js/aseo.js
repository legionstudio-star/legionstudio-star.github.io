/* Aseo: qué habitación sigue, quién la limpia y qué falta por revisar. */
let filtro='',cuartoAseo=null;const marcas={};
const ORDEN={sucia:0,limpiando:1,dano:2,limpia:3};
const llegaHoy=id=>llegan().some(r=>r.cuarto===id);
function renderAseo(){
 const l=API.deArea('aseo',estado).reverse(),n=Object.fromEntries(Object.keys(ORDEN).map(k=>[k,MN.CUARTOS.filter(c=>aseoDe(c.id).estado===k).length]));
 const cs=MN.CUARTOS.filter(c=>!filtro||aseoDe(c.id).estado===filtro).sort((a,b)=>ORDEN[aseoDe(a.id).estado]-ORDEN[aseoDe(b.id).estado]||llegaHoy(b.id)-llegaHoy(a.id));
 conciliar($('#principal'),`<div class="ancho equipo"><div class="titulo-equipo"><h1>${t('aseo')}</h1><p class="fecha">${dia(API.fecha())}</p></div><div class="cuentas" role="group">${Object.keys(ORDEN).map(k=>act('filtro-'+k,`<b>${n[k]}</b><span>${t('as_'+k)}</span>`,k,`aria-pressed="${filtro===k}"`)).join('')}</div>
 ${l.length?`<section class="cola suelta"><div class="cab-cola"><h2>${t('pedidosAseo')}</h2><b>${l.length}</b></div>${l.map(fichaPedido).join('')}</section>`:''}
 <div class="cuartos-aseo">${cs.map(c=>{const a=aseoDe(c.id);return `<button type="button" class="aseo-cuarto ${a.estado}" data-clave="${c.id}" ${test('aseo-'+c.id)}>${placa(c)}<span><strong>${c.nombre}</strong><small>${t(enCasa(c.id).length?'ocupada':'vacia')}${a.quien?`, ${esc(a.quien)}`:''}</small>${llegaHoy(c.id)?`<em>${t('llegaHoy')}</em>`:''}${a.nota&&a.estado==='dano'?`<small class="mal">${esc(a.nota)}</small>`:''}</span>${chapaAseo(c.id)}</button>`;}).join('')}</div></div>`);
}
function abrirAseo(id){
 cuartoAseo=id;const c=room(id),a=aseoDe(id),m=marcas[id]??=new Set(),gente=equipoDe('aseo');
 const quien=field('quien',t('quienLimpia'),sel('quien',`<option value="">${t('elijaPersona')}</option>`+gente.map(p=>opt(p.nombre,p.nombre,a.quien)).join('')));
 const cuerpo={sucia:`${quien}${act('aseo-empezar',t('empezar'),'prim ancho-btn')}`,
  limpiando:`${quien}<fieldset class="lista-aseo"><legend>${t('listaAseo')}</legend>${MN.ASEO.map(x=>`<label><input type="checkbox" value="${x.id}" ${test('rev-'+x.id)} ${m.has(x.id)?'checked':''}><span>${tr(x.nombre)}</span></label>`).join('')}</fieldset><p class="muted" id="falta-rev">${t('faltaRevisar')}</p>${act('aseo-lista',ico('check',18)+t('dejarLista'),'prim ancho-btn')}`,
  limpia:`${a.quien?`<p>${t('as_limpia')}, ${esc(a.quien)}</p>`:''}${act('aseo-sucia',t('marcarSucia'),'prim ancho-btn')}`,
  dano:`<p class="dice">${esc(a.nota)}</p>${act('aseo-arreglado',t('danoArreglado'),'prim ancho-btn')}`}[a.estado];
 abrir('aseo',c.nombre,`<div class="cab-aseo">${placa(c)}${chapaAseo(id)}</div>${cuerpo}${a.estado!=='dano'?`<details class="dano"><summary ${test('ver-dano')}>${t('reportarDano')}</summary><form id="form-dano">${field('dano',t('queDano'),`<textarea id="f-dano" name="dano" ${test('dano')} maxlength="300" rows="2" required></textarea>`)}<button class="sec" ${test('enviar-dano')}>${t('reportarDano')}</button></form></details>`:''}`);revisarLista();
}
function revisarLista(){const b=contenido.querySelector('[data-prueba="aseo-lista"]');if(!b)return;const todo=marcas[cuartoAseo].size===MN.ASEO.length;b.disabled=!todo;$('#falta-rev').hidden=todo;}
const ponerAseo=(e,extra={},ok)=>enviar('aseo',cuartoAseo,{estado:e,quien:$('#f-quien')?.value??aseoDe(cuartoAseo).quien,...extra},ok||(()=>{salir();aviso(`${room(cuartoAseo).nombre}: ${t('as_'+e)}`);}));
contenido.addEventListener('change',e=>{if(!e.target.closest('.lista-aseo'))return;const m=marcas[cuartoAseo];e.target.checked?m.add(e.target.value):m.delete(e.target.value);revisarLista();});
contenido.addEventListener('submit',e=>{if(e.target.id!=='form-dano')return;e.preventDefault();const nota=e.target.dano.value.trim();if(nota)ponerAseo('dano',{nota});});
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id)return;
 if(id.startsWith('filtro-')){filtro=filtro===id.slice(7)?'':id.slice(7);renderAseo();}
 else if(id==='aseo-empezar'){if(!$('#f-quien').value){$('#error-panel').textContent=t('elijaPersona');$('#f-quien').focus();return;}marcas[cuartoAseo]=new Set();ponerAseo('limpiando',{},()=>abrirAseo(cuartoAseo));}
 else if(id==='aseo-lista'){marcas[cuartoAseo]=new Set();ponerAseo('limpia');}
 else if(id==='aseo-sucia'||id==='aseo-arreglado')ponerAseo('sucia',{quien:''});
 else if(id.startsWith('aseo-')&&room(id.slice(5)))abrirAseo(id.slice(5));
});
iniciar(()=>{renderAseo();avisarNuevos('aseo');},()=>{renderAseo();avisarNuevos('aseo');});
