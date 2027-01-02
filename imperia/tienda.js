"use strict";
const $ = selector => document.querySelector(selector);
const shapes = {
  buscar:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bolsa:'<path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
  corazon:'<path d="M20.6 5.5c-2.2-2.4-6-1.9-8.6 1.1C9.4 3.6 5.6 3.1 3.4 5.5.2 9.2 3.5 13.3 12 20c8.5-6.7 11.8-10.8 8.6-14.5Z"/>',
  menu:'<path d="M3 8h18M3 15h13"/>', cerrar:'<path d="m5 5 14 14M19 5 5 19"/>',
  prev:'<path d="m14.5 5-7 7 7 7"/>',next:'<path d="m9.5 5 7 7-7 7"/>',
  estrella:'<path d="m12 2 1.9 8.1L21 12l-7.1 1.9L12 22l-1.9-8.1L3 12l7.1-1.9Z"/>'
};
const icon = key => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+shapes[key]+'</svg>';
document.querySelectorAll('[data-i]').forEach(el=>{el.innerHTML=icon(el.dataset.i)});
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const money = value => '$ '+new Intl.NumberFormat('es-CO').format(value);
const price = value => value>0?money(value):'Precio a consultar';
const before = p => p.price>0&&p.antes>p.price?'<s>'+money(p.antes)+'</s> ':'';
const priceCop = value => value>0?money(value)+' COP':'Precio a consultar';
const read = (key,fallback) => {try{return JSON.parse(localStorage.getItem('imperia.'+key)) ?? fallback}catch{return fallback}};
const save = (key,value) => {try{localStorage.setItem('imperia.'+key,JSON.stringify(value))}catch{}};
const state={products:[],categories:[],filter:'',sort:'destacadas',view:'',selected:'',quantity:1,query:'',ready:false,limit:12,wear:false,shop:{}};
let bag=read('bolsa',[]), saved=read('favoritos',[]), pending=read('intento',null);
if(!Array.isArray(bag))bag=[];if(!Array.isArray(saved))saved=[];
const product=id=>state.products.find(p=>p.id===id);
const category=id=>state.categories.find(c=>c.id===id)?.name || '';
const body=$('#panel-body'), panel=$('#panel');
let toastTimer, checking=false;
function announce(message){const el=$('#aviso');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),1900)}
function persistBag(){save('bolsa',bag);$('#cuenta').textContent=bag.reduce((sum,l)=>sum+l.quantity,0)}
function show(view,title,html){
  state.view=view;$('#panel-title').textContent=title;body.innerHTML=html;
  if(!panel.open)panel.showModal();panel.scrollTop=0;
}
const closePanel=()=>panel.close();
$('#cerrar').onclick=closePanel;
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right)closePanel()}});
const empty=(msg,action='Explorar la colección')=>'<p class="mensaje">'+esc(msg)+'</p><button class="boton" data-act="explorar">'+action+'</button>';
function renderCatalogue(){
  const tabs=[{id:'',name:'Todas'},...state.categories.filter(c=>state.products.some(p=>p.category===c.id))];
  $('#filtros').innerHTML=tabs.map(c=>'<button data-cat="'+esc(c.id)+'" aria-pressed="'+(state.filter===c.id)+'">'+esc(c.name)+'</button>').join('');
  let list=state.products.filter(p=>!state.filter||p.category===state.filter);
  if(state.sort==='asc')list.sort((a,b)=>(a.price||Infinity)-(b.price||Infinity)||0);if(state.sort==='desc')list.sort((a,b)=>b.price-a.price);
  if(state.sort==='az')list.sort((a,b)=>a.name.localeCompare(b.name,'es'));
  const total=list.length;list=list.slice(0,state.limit);
  $('#mas-joyas').hidden=total<=list.length;$('#mas-joyas').textContent='Ver más joyas ('+(total-list.length)+')';
  $('#rejilla').innerHTML=list.map(p=>'<article class="pieza"><button class="pieza-link" data-act="pieza" data-id="'+esc(p.id)+'"><span class="marco"><img loading="lazy" src="'+esc(p.image)+'" alt="'+esc(p.name)+'">'+(p.puesto?'<img class="marco-puesto" loading="lazy" src="'+esc(p.puesto)+'" alt="">':'')+'</span><span class="cat-meta">'+esc(category(p.category))+'</span><span class="pieza-nombre">'+esc(p.name)+'</span><span class="precio">'+before(p)+price(p.price)+'</span></button><button class="fav-btn" data-act="favorito" data-id="'+esc(p.id)+'" aria-label="'+(saved.includes(p.id)?'Quitar de favoritos':'Guardar en favoritos')+' '+esc(p.name)+'" aria-pressed="'+saved.includes(p.id)+'">'+icon('corazon')+'</button>'+(!p.stock||p.etiqueta?'<span class="agotada">'+(p.stock?esc(p.etiqueta):'Agotada')+'</span>':'')+'</article>').join('') || '<p class="vacio">Todavía no hay piezas en esta categoría.</p>';
}
async function loadCatalog(){
  const response=await fetch('/api/catalog',{cache:'no-store'});if(!response.ok)throw Error('Catálogo no disponible');
  const data=await response.json();state.products=data.products.map(p=>p.encargo?{...p,stock:20}:p);applyShop(data.tienda||{});state.categories=data.categories;state.ready=true;
  if(state.filter&&!state.categories.some(c=>c.id===state.filter))state.filter='';
  renderCatalogue();renderShowcase();persistBag();
}
function fav(id){saved=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id];save('favoritos',saved);renderCatalogue();
  if(panel.open&&state.view==='favoritos')openFavorites();
  else if(panel.open&&state.view==='pieza')detail(id,false);
  else announce(saved.includes(id)?'Joya guardada en favoritos':'Joya retirada de favoritos');
}
const counter=(minus,plus,qty,min,max,id='')=>'<div class="contador"><button data-act="'+minus+'" data-id="'+esc(id)+'" aria-label="Restar una unidad" '+(qty<=min?'disabled':'')+'>−</button><span aria-label="Cantidad">'+qty+'</span><button data-act="'+plus+'" data-id="'+esc(id)+'" aria-label="Sumar una unidad" '+(qty>=max?'disabled':'')+'>+</button></div>';
function detail(id,reset=true){
  const p=product(id);if(!p)return show('pieza','Pieza no disponible',empty('Esta joya ya no está disponible.'));
  state.selected=id;if(reset){state.quantity=1;state.wear=false}
  const inBag=bag.find(l=>l.id===id)?.quantity||0,max=Math.max(0,p.stock-inBag);
  state.quantity=Math.min(Math.max(1,state.quantity),Math.max(1,max));
  const addButton=max?'Añadir a la bolsa':p.stock?'Todas las unidades están en tu bolsa':'Agotada';
  show('pieza','Detalle de la joya',(p.puesto?'<div class="ver-modo" role="group" aria-label="Forma de ver la joya"><button data-act="ver-joya" aria-pressed="'+!state.wear+'">La joya</button><button data-act="ver-puesta" aria-pressed="'+state.wear+'">Puesta</button></div>':'')+'<img class="detail-img'+(state.wear&&p.puesto?' puesta':'')+'" src="'+esc(state.wear&&p.puesto?p.puesto:p.image)+'" alt="'+esc(p.name)+(state.wear&&p.puesto?', puesta':'')+'">'+(state.wear&&p.puesto?'<p class="nota-foto">Imagen ilustrativa. El tamaño puede variar.</p>':'')+'<p class="cat-meta">'+esc(category(p.category))+'</p><h3 class="detail-name">'+esc(p.name)+'</h3><p class="detalle-precio">'+before(p)+priceCop(p.price)+'</p><p class="detail-desc">'+esc(p.description)+'</p><p class="stock">'+(p.encargo?'Se hace por encargo.':!p.stock?'Sin existencias':p.price?'Disponibles: '+p.stock:'Añádela a tu bolsa y te confirmamos precio y disponibilidad.')+'</p><div class="acciones">'+(max?counter('menos','mas',state.quantity,1,max):'')+'<button class="boton" data-act="agregar" '+(!max?'disabled':'')+'>'+addButton+'</button></div>'+askLink(p)+'<button class="text-link" data-act="favorito" data-id="'+esc(id)+'">'+(saved.includes(id)?'Quitar de favoritos':'Guardar en favoritos')+'</button>');
}
function mini(p){return '<div class="mini"><img src="'+esc(p.image)+'" alt=""><div><button class="mini-nombre" data-act="pieza" data-id="'+esc(p.id)+'">'+esc(p.name)+'</button><p>'+price(p.price)+'</p></div></div>'}
function openFavorites(){const list=saved.map(product).filter(Boolean);show('favoritos','Tus favoritos',list.length?list.map(mini).join(''):empty('Guarda tus joyas con el corazón que aparece en cada fotografía.'))}
function searchResults(){
  const norm=s=>s.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const term=norm(state.query.trim());const list=state.products.filter(p=>norm(p.name+' '+category(p.category)+' '+p.description).includes(term));
  $('#resultados').innerHTML=list.length?list.map(mini).join(''):'<p class="hint">No encontramos piezas. Prueba con «corazón» o «mariposa».</p>';
}
function openSearch(){state.query='';show('buscar','Buscar una joya','<label class="campo">Nombre o categoría<input id="busqueda" type="search" autocomplete="off" placeholder="Por ejemplo, mariposa"></label><div id="resultados" aria-live="polite"></div>');searchResults();$('#busqueda').focus();$('#busqueda').oninput=e=>{state.query=e.target.value;searchResults()}}
function sum(){return bag.reduce((s,l)=>s+(product(l.id)?.price||0)*l.quantity,0)}
const porConsultar=()=>bag.reduce((n,l)=>n+(product(l.id)&&!product(l.id).price?l.quantity:0),0);
function totalText(){const s=sum(),n=porConsultar();return !n?money(s)+' COP':!s?'Precio a consultar':money(s)+' COP + '+n+' por consultar'}
function conflicts(){return bag.some(l=>!product(l.id)||product(l.id).stock<l.quantity||l.price!==product(l.id).price)}
function openBag(){
  if(!bag.length)return show('bolsa','Tu bolsa',empty('Tu bolsa está vacía. Descubre las piezas de la colección.'));
  const rows=bag.map(l=>{const p=product(l.id);return '<div class="mini">'+(p?'<img src="'+esc(p.image)+'" alt="">':'<span></span>')+'<div><span class="mini-nombre">'+esc(p?.name||'Pieza retirada')+'</span><p>'+(p?price(p.price):'Sin disponibilidad')+'</p>'+counter('bolsa-menos','bolsa-mas',l.quantity,1,p?.stock||0,l.id)+(p&&l.quantity>p.stock?'<small>Solo quedan '+p.stock+'.</small>':'')+(p&&l.price!==p.price?'<small>Precio actualizado.</small>':'')+'</div><button class="quitar" data-act="quitar" data-id="'+esc(l.id)+'">Quitar</button></div>'}).join('');
  show('bolsa','Tu bolsa',rows+'<div class="total"><span>Subtotal</span><strong>'+totalText()+'</strong></div>'+(conflicts()?'<p class="hint">Cambió el precio o la disponibilidad de una joya.</p><button class="boton ancho" data-act="ajustar">Actualizar bolsa</button>':'<button class="boton ancho" data-act="pedido">Continuar con el pedido</button>')+'<button class="text-link" data-act="explorar">Seguir explorando</button>');
}
function checkout(){
  if(!bag.length||conflicts())return openBag();
  if(state.shop.pausa)return show('pedido','Pedidos en pausa','<p class="mensaje">Por ahora no estamos recibiendo pedidos en la página.</p>'+whatsLink('Hola, quiero preguntar por una joya.'));
  show('pedido','Reservar las joyas','<p class="mensaje">Tu selección: '+bag.reduce((n,l)=>n+l.quantity,0)+' pieza(s). <strong>'+totalText()+'</strong>.</p><form id="pedido"><label class="campo">Nombre<input name="name" required maxlength="100" autocomplete="name"></label><label class="campo">Correo o teléfono<input name="contact" required maxlength="120" autocomplete="off"></label><p class="hint">'+esc(state.shop.pedido_nota||'Usamos estos datos solo para confirmarte precio y disponibilidad. En la página no se hace ningún cobro.')+'</p><p id="fallo" class="error" role="alert"></p><button class="boton ancho">Registrar reserva</button></form><button class="text-link" data-act="bolsa">Volver a la bolsa</button>');
  $('#pedido').onsubmit=submitOrder;
}
async function submitOrder(e){
  e.preventDefault();if(checking)return;const form=e.currentTarget;
  const data=new FormData(form);const name=data.get('name').trim(),contact=data.get('contact').trim();
  if(!name||!contact){$('#fallo').textContent='Completa los dos campos.';return}
  const payload={name,contact,items:bag.map(l=>({id:l.id,quantity:l.quantity,price:l.price}))};
  const sig=JSON.stringify(payload);if(!pending||pending.sig!==sig){pending={key:crypto.randomUUID(),sig};save('intento',pending)}
  checking=true;const btn=form.querySelector('button');btn.disabled=true;btn.textContent='Registrando…';
  try{
    const res=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,key:pending.key})});
    const out=await res.json();
    if(!res.ok){
      if(res.status===409){await loadCatalog();openBag();body.insertAdjacentHTML('afterbegin','<p class="error" role="alert">'+esc(out.error||'Revisa las existencias y el precio.')+'</p>');return}
      throw Error(out.error||'No se pudo registrar la reserva.');
    }
    const consulta=porConsultar();bag=[];pending=null;save('intento',null);persistBag();
    show('listo','Reserva registrada','<div class="confirmacion"><h3>Tus joyas están reservadas.</h3><p>Referencia <strong>'+esc(out.reference)+'</strong></p><p>'+(out.total>0&&!consulta?'Total de la reserva: '+money(out.total)+' COP.':'Imperia te confirma el precio y la disponibilidad al contacto que dejaste.')+'</p>'+whatsLink('Hola, acabo de apartar una joya en la página. Mi referencia es '+out.reference+'.')+'<button class="boton" data-act="explorar">Volver a la colección</button></div>');loadCatalog().catch(()=>{});
  }catch(err){const fail=$('#fallo');if(fail)fail.textContent=err instanceof TypeError?'No se pudo conectar. Vuelve a intentar con los mismos datos.':err.message}
  finally{checking=false;btn.disabled=false;btn.textContent='Registrar reserva'}
}
function openView(view){
  if(view==='menu'){show('menu','Imperia Jewelry','<button class="menu-link" data-act="explorar">Colección</button><button class="menu-link" data-act="mostrario">Mostrario</button><button class="menu-link" data-act="casa">La casa</button><button class="menu-link" data-act="favoritos">Mis favoritos</button><button class="menu-link" data-act="buscar">Buscar una joya</button>');return}
  if(view==='bolsa')openBag();if(view==='favoritos')openFavorites();if(view==='buscar')openSearch();
}
const slides=[['hero2.webp','Estudio de luz','Detalle de argolla y anillos dorados en una modelo'],['hero3.webp','El gesto dorado','Perfil de una mujer con collar y arete dorados'],['hero4.webp','Oro en la sombra','Retrato en claroscuro con joyas de volumen escultórico']];
let slideIndex=0;
document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.slide){slideIndex=(slideIndex+Number(button.dataset.slide)+slides.length)%slides.length;const [src,label,alt]=slides[slideIndex];$('#hero-img').src='media/'+src;$('#hero-img').alt=alt;$('#foto-label').textContent=label;$('#foto-indice').textContent='0'+(slideIndex+1)+' / 03';return}
  if(button.hasAttribute('data-cat')){state.filter=button.dataset.cat;state.limit=12;renderCatalogue();[...$('#filtros').children].find(b=>b.dataset.cat===state.filter)?.focus({preventScroll:true});return}
  if(button.dataset.open){openView(button.dataset.open);return}
  const {act,id}=button.dataset;if(!act)return;
  switch(act){
    case 'explorar':case 'casa':case 'mostrario':closePanel();document.getElementById(act==='explorar'?'coleccion':act).scrollIntoView();break;
    case 'pieza':detail(id);break;
    case 'pieza-puesta':detail(id);state.wear=true;detail(id,false);break;
    case 'ver-joya':case 'ver-puesta':state.wear=act==='ver-puesta';detail(state.selected,false);body.querySelector('[data-act="'+act+'"]')?.focus({preventScroll:true});break;
    case 'mas-joyas':state.limit+=12;renderCatalogue();break;
    case 'cuerpo':showcase.body=id;showcase.id='';renderShowcase();$('#mostrario-bandeja').scrollTo(0,0);$('#mostrario [data-act="cuerpo"][aria-pressed="true"]')?.focus({preventScroll:true});break;
    case 'probar':tryOn(id);break;
    case 'probar-otra':tryStep(Number(id));break;
    case 'acercar':{const on=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',on);button.textContent=on?'Alejar':'Acercar';$('#mostrario-foto').classList.toggle('cerca',on);break}
    case 'favorito':fav(id);break;
    case 'favoritos':case 'bolsa':case 'buscar':openView(act);break;
    case 'mas':case 'menos':state.quantity+=act==='mas'?1:-1;detail(state.selected,false);break;
    case 'agregar':{const p=product(state.selected),l=bag.find(line=>line.id===state.selected);if(!p)break;
      if(l)l.quantity=Math.min(p.stock,l.quantity+state.quantity);else bag.push({id:p.id,quantity:Math.min(state.quantity,p.stock),price:p.price});
      persistBag();openBag();break}
    case 'quitar':bag=bag.filter(l=>l.id!==id);persistBag();openBag();break;
    case 'bolsa-mas':case 'bolsa-menos':{const l=bag.find(line=>line.id===id);l.quantity=Math.max(1,l.quantity+(act==='bolsa-mas'?1:-1));persistBag();openBag();break}
    case 'ajustar':bag=bag.filter(l=>product(l.id)?.stock>0).map(l=>({id:l.id,quantity:Math.min(l.quantity,product(l.id).stock),price:product(l.id).price}));persistBag();openBag();break;
    case 'pedido':checkout();break;
    case 'reintentar':initial();break;
  }
});
/* Textos, contacto y secciones que los dueños cambian desde el panel */
const phone=t=>{const n=String(t||'').replace(/\D/g,'');return n.length===10?'57'+n:n};
const whatsLink=text=>state.shop.whatsapp?'<a class="boton ancho whats" target="_blank" rel="noopener" href="https://wa.me/'+phone(state.shop.whatsapp)+'?text='+encodeURIComponent(text)+'">Escribir por WhatsApp</a>':'';
const askLink=p=>state.shop.whatsapp?'<a class="boton ancho preguntar" target="_blank" rel="noopener" href="https://wa.me/'+phone(state.shop.whatsapp)+'?text='+encodeURIComponent((p.price?'Hola, quiero preguntar por esta joya: ':'Hola, quiero saber el precio de esta joya: ')+p.name+' ('+category(p.category)+', ref. '+p.id+').')+'">'+(p.price?'Preguntar por esta joya':'Preguntar el precio')+'</a>':'';
const originals={};
function applyShop(s){
  state.shop=s;save('tienda',s);
  document.querySelectorAll('[data-t]').forEach(el=>{const k=el.dataset.t;originals[k]??=el.innerHTML;const v=s[k];
    if(!v)el.innerHTML=originals[k];else if(el.hasAttribute('data-brillo')){const w=v.trim().split(/\s+/),last=w.pop();el.innerHTML=esc(w.join(' '))+(w.length?' ':'')+'<em>'+esc(last)+'</em>'}else el.textContent=v});
  const bar=$('#aviso-tienda');bar.textContent=s.aviso||'';bar.hidden=!s.aviso;
  document.querySelector('.manifiesto').hidden=!!s.sin_manifiesto;$('#casa').hidden=!!s.sin_casa;
  document.querySelectorAll('a[href="#casa"]').forEach(a=>a.hidden=!!s.sin_casa);document.querySelectorAll('a[href="#mostrario"]:not(.boton)').forEach(a=>a.hidden=!!s.sin_mostrario);
  document.querySelector('.hero .boton').setAttribute('href',s.sin_mostrario?'#coleccion':'#mostrario');
  const video=$('#hero-video'),img=$('#hero-img');originals.hero??=img.getAttribute('src');video.hidden=!!s.portada_foto;const src=s.portada_foto||originals.hero;if(img.getAttribute('src')!==src)img.src=src;
  const c=[];if(s.whatsapp)c.push('<a target="_blank" rel="noopener" href="https://wa.me/'+phone(s.whatsapp)+'">WhatsApp</a>');
  if(s.instagram)c.push('<a target="_blank" rel="noopener" href="https://www.instagram.com/'+encodeURIComponent(s.instagram.replace(/^.*instagram\.com\//,'').replace(/^@/,'').replace(/[\/?].*$/,''))+'/">Instagram</a>');
  if(/^https:\/\//.test(s.facebook||''))c.push('<a target="_blank" rel="noopener" href="'+esc(s.facebook)+'">Facebook</a>');
  if(s.correo)c.push('<a href="mailto:'+esc(s.correo)+'">'+esc(s.correo)+'</a>');
  if(s.direccion)c.push('<span>'+esc(s.direccion)+'</span>');if(s.horario)c.push('<span>'+esc(s.horario)+'</span>');
  $('#contacto').innerHTML=c.join('');$('#contacto').hidden=!c.length;
}
/* Mostrario: el cuerpo queda quieto y la joya cambia */
const bodyNames={'anillos-dama':'Mano de mujer','anillos-hombre':'Mano de hombre',aretes:'Oreja',cadenas:'Cuello'};
const bodiesNow=()=>state.categories.map(c=>[c.id,c.mostrario??bodyNames[c.id]]).filter(b=>b[1]);
const showcase={body:'anillos-dama',id:''};
const wearable=()=>state.products.filter(p=>p.puesto&&p.category===showcase.body);
function renderShowcase(){
  const available=state.shop.sin_mostrario?[]:bodiesNow().filter(([c])=>state.products.some(p=>p.puesto&&p.category===c));
  $('#mostrario').hidden=!available.length;if(!available.length)return;
  if(!available.some(([c])=>c===showcase.body))showcase.body=available[0][0];
  $('#mostrario-cuerpos').innerHTML=available.map(([c,n])=>'<button data-act="cuerpo" data-id="'+c+'" aria-pressed="'+(c===showcase.body)+'">'+esc(n)+'</button>').join('');
  const list=wearable();
  $('#mostrario-bandeja').innerHTML=list.map(p=>'<button data-act="probar" data-id="'+esc(p.id)+'" aria-label="Probar '+esc(p.name)+'"><img loading="lazy" src="'+esc(p.image)+'" alt=""></button>').join('');
  $('#mostrario-foto').dataset.cuerpo=showcase.body;
  tryOn(list.some(p=>p.id===showcase.id)?showcase.id:list[0].id,false);
}
let tryTurn=0;
function tryOn(id,follow=true){
  const p=product(id);if(!p||!p.puesto)return;showcase.id=id;const turn=++tryTurn;
  const list=wearable(),n=list.findIndex(x=>x.id===id);
  const tray=$('#mostrario-bandeja');
  [...tray.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
  if(follow){const b=tray.children[n];tray.scrollTo({left:b.offsetLeft-(tray.clientWidth-b.offsetWidth)/2,top:b.offsetTop-(tray.clientHeight-b.offsetHeight)/2,behavior:'smooth'})}
  $('#mostrario-datos').innerHTML='<h3>'+esc(p.name)+'</h3><p>'+esc(p.description)+'</p><p class="mostrario-precio">'+priceCop(p.price)+'</p><button class="boton marfil" data-act="pieza-puesta" data-id="'+esc(id)+'">Ver esta joya</button>';
  $('#mostrario-cuenta').textContent=(n+1)+' de '+list.length;
  const [a,b]=$('#mostrario-foto').querySelectorAll('img'),top=a.classList.contains('activa')?a:b,next=top===a?b:a;
  if(top.getAttribute('src')===p.puesto)return;
  const load=new Image();load.src=p.puesto;
  const swap=()=>{if(turn!==tryTurn)return;next.src=p.puesto;next.alt=p.name+', puesta';top.alt='';next.classList.add('activa');top.classList.remove('activa')};
  load.decode().then(swap,swap);
  const after=list[(n+1)%list.length];if(after){new Image().src=after.puesto}
}
function tryStep(d){const l=wearable(),n=l.findIndex(p=>p.id===showcase.id);if(l.length)tryOn(l[(n+d+l.length)%l.length].id)}
{let x=null,y=0;const f=$('#mostrario-foto');f.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
f.addEventListener('touchend',e=>{if(x===null)return;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;x=null;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)tryStep(dx<0?1:-1)},{passive:true})}
$('#orden').onchange=e=>{state.sort=e.target.value;renderCatalogue()};
async function initial(){try{await loadCatalog()}catch{$('#rejilla').innerHTML='<div class="vacio">No se pudo cargar el catálogo. <button class="text-link" data-act="reintentar">Reintentar</button></div>'}}
applyShop(read('tienda',{})||{});
initial();window.addEventListener('focus',()=>{if(state.ready&&!panel.open)loadCatalog().catch(()=>{})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.ready&&!panel.open)loadCatalog().catch(()=>{})});

/* Imperia v2: revelado al hacer scroll, parallax del busto y portada automática */
(()=>{
  const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visto');io.unobserve(e.target)}}),{threshold:.18}):null;
  document.querySelectorAll('.revela').forEach(el=>io?io.observe(el):el.classList.add('visto'));
  const busto=document.getElementById('busto');
  const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(busto&&!quieto){let t=false;addEventListener('scroll',()=>{if(t)return;t=true;requestAnimationFrame(()=>{const r=busto.parentElement.getBoundingClientRect();const k=(r.top+r.height/2-innerHeight/2)/innerHeight;busto.style.transform='translateY('+(k*-60).toFixed(1)+'px) rotate('+(k*-3).toFixed(2)+'deg)';t=false})},{passive:true})}
  const sig=document.querySelector('[data-slide="1"]');let pausa=false;
  const portada=document.querySelector('.portada-foto');
  if(portada){portada.addEventListener('mouseenter',()=>pausa=true);portada.addEventListener('mouseleave',()=>pausa=false)}
  if(sig&&!quieto)setInterval(()=>{if(!pausa&&!document.hidden)sig.click()},6500);
})();

/* Forzar reproducción del video del banner (Safari/modo ahorro) */
(()=>{const v=document.getElementById('hero-video');if(!v)return;v.muted=true;v.playsInline=true;const intenta=()=>{const p=v.play();if(p&&p.catch)p.catch(()=>{})};intenta();v.addEventListener('canplay',intenta,{once:true});['touchstart','scroll','click'].forEach(e=>addEventListener(e,intenta,{once:true,passive:true}))})();
