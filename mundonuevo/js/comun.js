'use strict';
const vista=document.body.dataset.vista, base=vista==='huesped'?'':'../';
const $=s=>document.querySelector(s);
const langs=['es','en','fr'];
let idioma=localStorage.getItem('mn.idioma') || navigator.languages.map(x=>x.slice(0,2)).find(x=>langs.includes(x)) || 'es';
if(!langs.includes(idioma)) idioma='es';
const tr=x=>typeof x==='object'&&x!==null?x[idioma]:x;
const t=k=>tr(TEXTOS[k]);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nombre=(lista,id)=>tr(lista.find(x=>x.id===id)?.nombre)||id;
const cop=n=>new Intl.NumberFormat(idioma==='es'?'es-CO':idioma==='fr'?'fr-FR':'en-US',{style:'currency',currency:'COP',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(n);
const dia=(f,op={weekday:'long',day:'numeric',month:'long'})=>new Intl.DateTimeFormat(idioma,op).format(new Date(f+'T12:00:00'));
const paths={casa:'M4 11 12 4l8 7v9h-5v-6H9v6H4Z',cama:'M3 18v-7h18v7M3 14h18M5 11V6h14v5M8 11V9h3v2m2 0V9h3v2',foto:'M3 5h18v14H3ZM3 16l5-5 4 4 3-3 6 5M16 9h.01',moto:'M8 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 17l4-6h6l4 6M9 11 7 8H4m11 3-2-5h4',carro:'M3 16v-4l2-5h14l2 5v4ZM3 12h18M7 16v2H5v-2m14 0v2h-2v-2M7 14h.01M17 14h.01',escoba:'M14 3 11 12M7 12h8l2 9H4ZM8 21l1-4m3 4v-4',persona:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21c0-9 16-9 16 0',calendario:'M4 6h16v15H4ZM4 10h16M8 3v5m8-5v5',billete:'M2 6h20v12H2ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 9h.01M19 15h.01',mas:'M12 5v14M5 12h14',rejilla:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',alerta:'M12 3 2 21h20ZM12 10v5m0 3h.01',charla:'M4 5h16v11H9l-5 4ZM8 9h8M8 12h5',flecha:'M4 12h15m-6-6 6 6-6 6',chevron:'m9 5 7 7-7 7',abajo:'m6 9 6 6 6-6',x:'m6 6 12 12m0-12L6 18',reloj:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6v6l4 2',pin:'M19 10c0 5-7 12-7 12s-7-7-7-12a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',globo:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',mesa:'M4 3v5c0 4 6 4 6 0V3M7 3v18M18 21V3c-3 2-4 6-4 10h4',bar:'M3 4h18l-9 10Zm9 10v6m-5 1h10M7 8h10',vivir:'m2 19 8-15 6 11 3-5 4 9ZM7 10l3 2 3-2',transporte:'M2 15V9l3-4h11l4 6 2 1v5h-2m-5 0H9m-5 0H2v-2M3 10h16M10 5v5M8 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',ayuda:'M3 17h18M5 16a7 7 0 1 1 14 0M12 6V4m-2 0h4M2 20h20',cuenta:'M5 3h14v18l-4-2-3 2-3-2-4 2ZM8 8h8M8 12h6',pedidos:'M5 5h14v16H5ZM9 3h6v4H9ZM8 12h8m-8 4h6',check:'m4 12 5 5L21 5',sol:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',sonido:'M3 9h4l5-4v14l-5-4H3Zm13-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16',print:'M6 8V3h12v5m-12 9H3V8h18v9h-3M6 14h12v7H6Z',hoja:'M4 19C0 9 11 5 21 4c-1 9-6 17-15 14m-3 3L16 9'};
const ico=(k,size=20)=>`<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const act=(id,txt,cls='',extra='')=>`<button type="button" class="${cls}" data-prueba="${esc(id)}" ${extra}>${txt}</button>`;
const test=id=>`data-prueba="${esc(id)}"`;
const placa=c=>`<img class="disco" src="${base}media/letreros/${c.id}.webp" width="560" height="560" alt="">`;
const foto=(id,cls='',priority=false)=>`<img class="foto ${cls}" src="${base}media/fotos/${id}.webp" width="1280" height="853" alt="" ${priority?'fetchpriority="high"':'loading="lazy"'}>`;
const logo=()=>`<img class="logo" src="${base}media/logo-oficial.png" width="250" height="73" alt="Mundo Nuevo, Minca">`;
const room=id=>MN.CUARTOS.find(x=>x.id===id);
const field=(key,label,markup)=>`<label class="campo" for="f-${key}">${label}${markup}</label>`;
const sel=(key,options)=>`<select name="${key}" id="f-${key}" ${test(key)}>${options}</select>`;
const opt=(val,txt,current)=>`<option value="${esc(val)}" ${val===current?'selected':''}>${esc(txt)}</option>`;
const nota=(value='')=>field('nota',`${t('nota')} <small>(${t('opcional')})</small>`,`<textarea id="f-nota" name="nota" ${test('nota')} maxlength="500" rows="2">${esc(value)}</textarea>`);
function cantidad(key,label,n=1,min=0,max=99){
 return `<div class="cantidad"><button type="button" ${test('menos-'+key)} data-paso="-1" data-campo="${key}" aria-label="${esc(t('restar')+' · '+label)}">−</button><input type="number" inputmode="numeric" aria-label="${esc(label)}" name="${key}" ${test(key)} value="${n}" min="${min}" max="${max}" required><button type="button" ${test('mas-'+key)} data-paso="1" data-campo="${key}" aria-label="${esc(t('sumar')+' · '+label)}">+</button></div>`;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-paso]');if(!b)return;
 const i=b.parentElement.querySelector('input');i.value=Math.max(+i.min,Math.min(+i.max,(+i.value||0)+Number(b.dataset.paso)));i.dispatchEvent(new Event('input',{bubbles:true}));
});
let estado, pintar, refresco, tipoPanel='',ocupado=false;
const panel=$('#panel'),contenido=$('#interior');
function selectorIdioma(id){
 return `<label class="lengua">${ico('globo',17)}<select aria-label="${t('idioma')}" ${test(id)}>${langs.map(l=>opt(l,l.toUpperCase(),idioma)).join('')}</select>${ico('abajo',12)}</label>`;
}
// Las cuatro áreas del equipo, siempre a la vista y con lo que cada una tiene pendiente.
const EQUIPO=['hoy','recepcion','aseo','casa'];
function pintarAreas(){
 const n=$('#areas');if(!n)return;const c=estado?{hoy:API.deArea('cocina',estado).length,recepcion:API.deArea('recepcion',estado).length,aseo:API.deArea('aseo',estado).length}:{};
 conciliar(n,EQUIPO.map(v=>`<a href="${base}${v}/" ${test('area-'+v)} ${v===vista?'aria-current="page"':''}>${ico({hoy:'mesa',recepcion:'ayuda',aseo:'cama',casa:'cuenta'}[v],22)}<span>${t(v)}</span>${c[v]?`<b>${c[v]}</b>`:''}</a>`).join(''));
}
function marco(){
 document.documentElement.lang=idioma;document.title=`${t(vista)} | Mundo Nuevo`;
 $('#cabecera').innerHTML=`<div class="banda">${vista==='huesped'?`<a class="ir-inicio" href="${API.cuartoPorEnlace()?'#principal':'./'}" aria-label="${t('inicio')}">${logo()}</a>`:logo()}<div class="herramientas">${vista!=='menu'&&sessionStorage.getItem('mn.menu')?`<a class="al-menu" href="${base}menu/" ${test('al-menu')} aria-label="${t('menu')}">${ico('rejilla',19)}<span>${t('menu')}</span></a>`:''}${selectorIdioma('idioma')}</div></div>${EQUIPO.includes(vista)?`<nav class="areas" id="areas"></nav>`:''}`;pintarAreas();
 if(vista==='huesped'){
  panel.querySelector('.lengua')?.remove();
  panel.querySelector('.icono').insertAdjacentHTML('beforebegin',selectorIdioma('idioma-panel'));
 }
 $('#pie').innerHTML=`<span>${t('demo')}</span>${EQUIPO.includes(vista)?act('reiniciar',t('reiniciar'),'texto'):''}`;
 $('#conexion').textContent=t('sinRed');const b=panel.querySelector('.icono');b.innerHTML=ico('x');b.setAttribute('aria-label',t('cerrar'));
}
document.addEventListener('change',e=>{
 const control=e.target.dataset.prueba;
 if(!['idioma','idioma-panel'].includes(control))return;
 idioma=e.target.value;localStorage.setItem('mn.idioma',idioma);
 const accionOrigen=origenPanel?.dataset.prueba;
 marco();pintar();
 if(control==='idioma-panel'){
  origenPanel=Array.from(document.querySelectorAll('#cabecera button,main button,.barra button')).find(b=>b.dataset.prueba===accionOrigen);
  traducirPanelHuesped();
  panel.querySelector('select[data-prueba="idioma-panel"]').focus({preventScroll:true});
 }else $('#cabecera select').focus({preventScroll:true});
});
function iniciar(render,live){
 pintar=render;refresco=live;marco();
 API.iniciar(e=>{const primero=!estado;estado=e;$('#conexion').hidden=e.conectado!==false;pintarAreas();if(primero)pintar();else refresco?.();});
}
let origenPanel;
function abrir(tipo,titulo,html){
 if(!panel.open){origenPanel=document.activeElement;history.pushState({mnPanel:true},'');}
 panel.dataset.tema=tipo;tipoPanel=tipo;$('#titulo-panel').textContent=titulo;contenido.innerHTML=html;$('#error-panel').textContent='';
 if(!panel.open)panel.showModal(); panel.scrollTop=0; panel.querySelector('.icono').focus({preventScroll:true});
}
function cerrar(){
 if(panel.open){panel.close();contenido.replaceChildren();tipoPanel='';if(origenPanel?.isConnected)origenPanel.focus({preventScroll:true});}
}
let cerrando=false;
function salir(){
 if(!panel.open||cerrando)return;
 if(history.state?.mnPanel){
  cerrando=true;
  history.back();
 }else cerrar();
}
panel.addEventListener('cancel',e=>{e.preventDefault();salir();});
panel.addEventListener('keydown',e=>{
 if(e.key!=='Tab')return;const controles=[...panel.querySelectorAll('button,select,input,textarea,summary,a[href]')].filter(el=>!el.disabled&&el.getClientRects().length);
 if(e.shiftKey&&document.activeElement===controles[0]){e.preventDefault();controles.at(-1)?.focus();}
 else if(!e.shiftKey&&document.activeElement===controles.at(-1)){e.preventDefault();controles[0]?.focus();}
});
addEventListener('popstate',()=>{cerrando=false;cerrar();});
let timer;
function aviso(msg,accion){
 const el=$('#aviso');clearTimeout(timer);el.replaceChildren(document.createTextNode(msg));
 if(accion)el.append(accion);el.classList.add('visible');timer=setTimeout(()=>{el.classList.remove('visible');el.replaceChildren();},accion?9500:4500);
}
async function ejecutar(fn,ok){
 if(ocupado||cerrando)return;
 ocupado=true;document.body.classList.add('enviando');
 panel.setAttribute('aria-busy','true');
 $('#error-panel').textContent='';
 try{await fn();ok?.();}catch{if(panel.open)$('#error-panel').textContent=t('fallo');else aviso(t('fallo'));}
 finally{ocupado=false;panel.removeAttribute('aria-busy');document.body.classList.remove('enviando');}
}
function enviar(tipo,id,datos,ok=()=>{salir();aviso(t('enviado'));}){
 return ejecutar(()=>API.enviar(tipo,id,datos),ok);
}
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-prueba]')?.dataset.prueba;
 if(id==='cerrar'||id==='volver')salir();
 if(id==='reiniciar')abrir('reset',t('reiniciar'),`<p>${t('seguro')}</p><div class="acciones">${act('volver',t('volver'),'sec')}${act('reset-si',t('reiniciar'),'prim')}</div>`);
 if(id==='reset-si')ejecutar(()=>API.reiniciar(),()=>{salir();aviso(t('guardado'));});
});
const gente=n=>`${n} ${t(n===1?'persona':'personasMin')}`;
addEventListener('pointerdown',()=>document.body.classList.add('dedo'));addEventListener('keydown',()=>document.body.classList.remove('dedo'));
const pedidos=()=>[...estado.pedidos,...estado.actividades,...estado.transportes,...estado.ayudas].sort((a,b)=>a.creado.localeCompare(b.creado));
function detalle(x){
 if(x.items)return x.items.map(i=>`${i.cant} × ${nombre(MN.BAR,i.id)}`).join(', ');
 if(x.actividad)return nombre(MN.ACTIVIDADES,x.actividad);
 if(x.destino)return `${t(x.vehiculo||'carro')}, ${nombre(MN.TRANSPORTES,x.destino)}`;
 if(x.comida)return nombre(MN.COMIDAS,x.comida);
 if(x.reserva||x.entrada)return `${t('nuevaReserva')}: ${x.nombre}`;
 if(x.texto)return x.texto;
 return nombre(MN.AYUDAS,x.ayuda);
}
function datosPedido(x){
 return [x.lugar?nombre(MN.LUGARES,x.lugar):'',x.fecha?dia(x.fecha,{day:'numeric',month:'short'}):'',x.hora,x.personas?gente(x.personas):'',x.nota].filter(Boolean).map(esc).join(' · ');
}
// Conserva los nodos existentes (incluidos foco, selección y posición) en las zonas en vivo.
function conciliar(dest,html){
 const temp=document.createElement('template');temp.innerHTML=html;
 const clave=n=>n.nodeType===1?(n.dataset.clave||n.getAttribute('data-prueba')||''):'';
 function hijos(p,modelo){
  let actual=p.firstChild;
  for(const nuevo of [...modelo.childNodes]){
   let nodo=actual;
   if(clave(nuevo)&&clave(nodo||{})!==clave(nuevo))nodo=[...p.childNodes].find(n=>clave(n)===clave(nuevo));
   if(!nodo||nodo.nodeType!==nuevo.nodeType||nodo.nodeName!==nuevo.nodeName||clave(nodo)!==clave(nuevo)){p.insertBefore(nuevo.cloneNode(true),actual);continue;}
   if(nodo!==actual)p.insertBefore(nodo,actual);
   if(nodo.nodeType===1){
    for(const a of [...nodo.attributes])if(!nuevo.hasAttribute(a.name))nodo.removeAttribute(a.name);
    for(const a of nuevo.attributes)if(nodo.getAttribute(a.name)!==a.value)nodo.setAttribute(a.name,a.value);
    hijos(nodo,nuevo);
   }else if(nodo.nodeValue!==nuevo.nodeValue)nodo.nodeValue=nuevo.nodeValue;
   actual=nodo.nextSibling;
  }
  while(actual){const next=actual.nextSibling;actual.remove();actual=next;}
 }
 hijos(dest,temp.content);
}