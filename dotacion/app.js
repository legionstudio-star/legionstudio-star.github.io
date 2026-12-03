const D = window.EMR_DATOS || {};
const CONFIG = Object.assign({
  marca: "Eme R Trece",
  whatsapp: "573222098719",
  telefonoVisible: "322 209 8719",
  correo: "emertrecesas@gmail.com",
  direccion: "Dirección por confirmar al agendar",
  horario: "Horario por confirmar al agendar"
}, D.config || {});

const iconos = {
  bag:'<path d="M4 8h16l1 13H3L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
  case:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V4h8v3M2 12c5 3 15 3 20 0M10 13v3h4v-3"/>',
  shop:'<path d="M3 10l2-6h14l2 6M4 13v8h16v-8M9 21v-6h5v6M3 10q0 6 4 2 2 4 5 0 3 4 5 0 4 4 4-2M8 4l-1 6m9-6 1 6"/>',
  spool:'<path d="m4 16 12-12 4 4L8 20zM3 15l6 6M15 3l6 6M8 13l3 3m0-6 3 3m0-6 3 3"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>', chevron:'<path d="m9 5 7 7-7 7"/>',
  pause:'<path d="M9 5v14M15 5v14"/>',play:'<path d="m8 5 11 7-11 7z"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="m5 5 14 14M19 5 5 19"/>',
  cross:'<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>',
  factory:'<path d="M2 21V10l7 3V8l7 4 1-9h4l1 18zM6 17h1m4 0h1m5 0h1"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
  whatsapp:'<path d="M20.5 3.7A10.2 10.2 0 0 0 4 15.8L2.5 22l6.2-1.6a10.1 10.1 0 0 0 11.8-16.7Z"/><path d="M8 6.8c-.8 0-1.6 1-1.3 2.5.6 3.6 4.4 7.3 8.3 8 1.3.2 2.4-.5 2.6-1.7l-3-1.6-1.2 1c-1.5-.6-3.2-2.1-4-3.6l1-1.2-1.5-3.4z" stroke-width="1.3"/>'
};
Object.assign(iconos, {
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',left:'<path d="m15 5-7 7 7 7"/>',
  zoom:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  shirt:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 3-8 3-8 0Z"/>',
  cap:'<path d="M3 15a8 8 0 0 1 16 0l3 3c-3 1-6 0-9-2H3zM11 7v8"/>',
  run:'<circle cx="15" cy="4" r="2"/><path d="m6 11 4-4 4 2 3 4h4m-9-4-3 6 5 2-1 5m-4-7-3 5H2"/>'
});
const icon = nombre => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconos[nombre]||iconos.shirt)+'</svg>';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const prendas = (Array.isArray(D.prendas) && D.prendas.length ? D.prendas : window.PRENDAS_BASE).map(p => {
  const q = Object.assign({descripcion:"",tela:"",gramaje:"",uso:"",cuidados:"",minimo:"",plazo:""}, p);
  for (const k of ["colores","tallas","tecnicas","ubicaciones"]) q[k] = Array.isArray(q[k]) ? q[k].filter(Boolean) : [];
  if (!q.colores.length) q.colores = ["Según muestra"];
  if (!q.tallas.length) q.tallas = ["Única"];
  if (!q.ref) q.ref = q.id;
  return q;
});
const porId = new Map(prendas.map(p => [p.id, p]));
const lineasData = Array.isArray(D.lineas) && D.lineas.length ? D.lineas : null;
const lineas = lineasData ? lineasData.map(l => l.nombre).filter(n => prendas.some(p => p.linea === n)) : [...new Set(prendas.map(p => p.linea))];
const iconosBase = ["case","case","shirt","factory","cross","run","cap","spool"];
const iconoLinea = lineas.map((n,i) => (lineasData && (lineasData.find(l => l.nombre === n) || {}).icono) || iconosBase[i % iconosBase.length]);
const fotoRuta = f => !f ? "img/corporativo-reunion.jpg" : (/[/.]/.test(f) ? f : "img/" + f + ".jpg");
const tonos = Object.assign({"Azul cielo":"#abcee5","Azul noche":"#24344e","Azul medio":"#5181b1","Azul médico":"#5086b6","Azul rey":"#2d59a0","Malva":"#aa84a4","Verde oliva":"#534e36","Negro":"#222325","Gris medio":"#848488","Gris oscuro":"#55595a","Caqui":"#827b61","Amarillo fluorescente":"#d8ed42","Gris grafito":"#5f5f64","Gris con rojo":"#8c5353","Café grisáceo":"#827366","Lavanda":"#c1b4d7","Blanco":"#fff","Arena":"#ddd0b6","Gris jaspe":"#ababaa"}, D.colores || {});
const kitsBase = [
  {nombre:"Oficina",foto:"corporativo-reunion",texto:"Blazer, camisa azul y pantalón de vestir.",ids:["cad001","cad008","cad004"]},
  {nombre:"Planta e industria",foto:"industrial-planta-produccion",texto:"Overol, chaleco de alta visibilidad, camisa en dril y gorra.",ids:["overol-enterizo","chaleco-de-alta-visibilidad","camisa-en-dril","gorra-6-cascos"]},
  {nombre:"Clínica y laboratorio",foto:"salud-bata-y-antifluido",texto:"Conjunto antifluido, bata blanca y tapabocas.",ids:["conjunto-antifluido-2","bata-de-laboratorio","tapabocas-antifluido"]},
  {nombre:"Eventos y marca",foto:"personalizado-gorra-camiseta",texto:"Polo, gorra de malla y chaqueta rompevientos.",ids:["camiseta-polo","gorra-con-malla","chaqueta-rompevientos"]}
];
const kits = (Array.isArray(D.kits) ? D.kits : kitsBase).map(k => Object.assign({}, k, {ids:(k.ids||[]).filter(id => porId.has(id))})).filter(k => k.ids.length);
const destacadasBase = ["cad001","cac001","conjunto-antifluido-3","overol-enterizo","camisa-oxford","camiseta-tipo-polo","gorra-6-cascos","chaqueta-rompevientos"];
const destacadas = (Array.isArray(D.destacadas) ? D.destacadas : destacadasBase).filter(id => porId.has(id));
const orden = [...destacadas.map(id => porId.get(id)), ...prendas.filter(p => !destacadas.includes(p.id))];
const normalizar = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const lineaVisible = linea => linea === "Personalizados" ? "Artículos personalizados" : linea;
const referenciaVisible = p => (p.ref === p.id ? "Ref. web " : "Ref. ") + p.ref;
const whatsapp = mensaje => "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(mensaje);
const sumar = cantidades => Object.values(cantidades).reduce((a,b) => a+b,0);
const unidades = n => n + (n === 1 ? " unidad" : " unidades");
const desglose = fila => Object.entries(fila.tallas).map(([t,n]) => t+" × "+n).join(", ");
const clave = "eme-r-trece-pedido-v2";
const vista = {linea:"",kit:null,limite:8,editando:null};
function recuperar(){
  try {
    const datos = JSON.parse(localStorage.getItem(clave)) || {};
    const filas = (Array.isArray(datos.filas) ? datos.filas : []).filter(f => {
      const p = porId.get(f?.id);
      return p && p.colores.includes(f.color) && f.tallas && Object.keys(f.tallas).length && Object.entries(f.tallas).every(([t,n]) => p.tallas.includes(t) && Number.isSafeInteger(n) && n>0) && (!f.logo || (p.tecnicas.includes(f.logo) && p.ubicaciones.includes(f.ubicacion)));
    });
    return {filas, contacto:datos.contacto || {}};
  } catch {return {filas:[],contacto:{}};}
}
const pedido = recuperar();
const formulario = $("#checkout");
const total = () => pedido.filas.reduce((n,f) => n+sumar(f.tallas),0);
function guardar(){
  $("#count").textContent = total();
  $(".cart-button").setAttribute("aria-label","Mi pedido, "+unidades(total()));
  try {localStorage.setItem(clave,JSON.stringify(pedido));} catch { /* El pedido sigue disponible en esta pestaña. */ }
}
function prepararFotos(){
  const fotos = [
    ["visita-toma-medidas","Toma de medidas","Sastre tomando medidas para una camisa"],
    ["taller-sastre","Trabajo de sastrería","Sastre trabajando en su taller"],
    ["taller-confeccion","Selección de hilos","Hilos dorados junto a una máquina de confección"]
  ];
  let actual=0, reloj, pausa=matchMedia("(prefers-reduced-motion: reduce)").matches;
  fotos.slice(1).forEach(([ruta,,alt]) => {
    const img=new Image(); img.src="img/"+ruta+".jpg";img.alt=alt;$("#slides").append(img);
  });
  function avanzar(paso){
    actual=(actual+paso+fotos.length)%fotos.length;
    $$("#slides img").forEach((img,i)=>{img.classList.toggle("active",i===actual);img.setAttribute("aria-hidden",i!==actual);});
    $("#slide-caption").textContent=fotos[actual][1];
  }
  function temporizar(){
    clearInterval(reloj);
    $("#play").innerHTML=icon(pausa?"play":"pause");
    $("#play").setAttribute("aria-label",pausa?"Reproducir fotos":"Pausar fotos");
    if (!pausa && !document.hidden && !$("#home").hidden) reloj=setInterval(()=>avanzar(1),7000);
  }
  $("#prev").onclick=()=>{avanzar(-1);temporizar();};
  $("#next").onclick=()=>{avanzar(1);temporizar();};
  $("#play").onclick=()=>{pausa=!pausa;temporizar();};
  document.addEventListener("visibilitychange",temporizar);
  window.addEventListener("hashchange",temporizar);
  avanzar(0);temporizar();
}
function tarjeta(p){
 const url="#/prenda/"+p.id;
 return `<article class="product"><div class="product-picture"><a href="${url}" aria-label="Ver ${p.nombre}"><img loading="lazy" src="${p.img}" alt="${p.nombre}"></a><button class="magnify" data-zoom="${p.id}" aria-label="Ampliar imagen de ${p.nombre}">${icon("zoom")}</button></div><p class="product-meta">${p.ref !== p.id ? referenciaVisible(p) : lineaVisible(p.linea)} · Cotizar</p><h3><a href="${url}">${p.nombre}</a></h3><a class="card-link" href="${url}" aria-label="Ver prenda: ${p.nombre}">Ver prenda ${icon("arrow")}</a></article>`;
}
function catalogo(){
 const q=normalizar($("#search").value);
 const kit=kits[vista.kit];
 const lista=orden.filter(p=>(!vista.linea || p.linea===vista.linea) && (!kit || kit.ids.includes(p.id)) && normalizar([p.nombre,p.ref,lineaVisible(p.linea),...p.colores].join(" ")).includes(q));
 $("#filters").innerHTML=["",...lineas].map((l,i)=>`<button class="filter" data-linea="${l}" aria-pressed="${l===vista.linea && !kit}">${icon(i?iconoLinea[i-1]:"grid")}${lineaVisible(l)||"Todas las prendas"}</button>`).join("");
 $("#result").textContent=(kit?kit.nombre+" · ":"") + (lista.length===1?"1 referencia":lista.length+" referencias");
 $("#clear").hidden=!q&&!vista.linea&&!kit;
 $("#products").innerHTML=lista.length?lista.slice(0,vista.limite).map(tarjeta).join(""):'<div class="empty"><strong>No encontramos esa prenda.</strong><p>Prueba otro nombre o limpia los filtros.</p></div>';
 $("#more").hidden=lista.length<=vista.limite;
 let accion=$("#kit-action");
 if(!accion){accion=document.createElement("div");accion.id="kit-action";$("#products").before(accion);}
 accion.hidden=!kit;
 accion.innerHTML=kit?`<div><strong>Kit de ${kit.nombre.toLowerCase()}</strong><p>Una unidad por referencia, en M o talla única. Puedes cambiar las tallas en Mi pedido.</p></div><button class="btn primary" data-add-kit>Agregar kit a mi pedido</button>`:"";
}
function verSeccion(id){
 const hash="#"+id;
 if(location.hash!==hash) location.hash=hash;
 else document.getElementById(id)?.scrollIntoView();
}
function cerrarDialogo(d){if(d.open)d.close();}
function abrir(d){if(!d.open)d.showModal();document.body.classList.add("lock");}
function abrirZoom(id){
 const p=porId.get(id);$("#zoom-title").textContent=p.nombre;$("#zoom-image").src=p.img;$("#zoom-image").alt=p.nombre;
 $(".zoom-stage").classList.remove("big");$("#zoom-toggle").textContent="Acercar imagen";abrir($("#zoom"));
}
function alternarZoom(){
 const ampliada=$(".zoom-stage").classList.toggle("big");
 $("#zoom-toggle").textContent=ampliada?"Ver imagen completa":"Acercar imagen";
 if(ampliada){const s=$(".zoom-stage");s.scrollLeft=(s.scrollWidth-s.clientWidth)/2;s.scrollTop=(s.scrollHeight-s.clientHeight)/2;}
}
function ficha(p){
 const f=pedido.filas[vista.editando];
 const edit=f?.id===p.id?f:null;
 const radios=(nombre,lista,actual,conColor=false)=>lista.map(v=>`<label><input type="radio" name="${nombre}" value="${v}" ${v===actual?"checked":""}>${conColor?'<i class="swatch" style="background:'+tonos[v]+'"></i>':""}${v}</label>`).join("");
 const valores=[["Tela sugerida",p.tela],["Gramaje aprox.",p.gramaje],["Colores en foto",p.colores.join(", ")],["Tallas",p.tallas.join(", ")],["Uso recomendado",p.uso],["Cuidados",p.cuidados],["Personalización",p.tecnicas.join(" o ")+" en "+p.ubicaciones.join(", ").toLowerCase()],["Pedido mínimo",p.minimo],["Tiempo de confección",p.plazo]];
 $("#detail").innerHTML=`<a class="back" href="#catalogo">${icon("left")} Volver al catálogo</a><div class="detail-layout"><button class="item-photo" data-zoom="${p.id}" aria-label="Ampliar foto de ${p.nombre}"><img src="${p.img}" alt="${p.nombre}"><span>${icon("zoom")} Ampliar foto</span></button>
 <div><p class="eyebrow">${lineaVisible(p.linea)}</p><p class="ref">${referenciaVisible(p)} · Cotizar</p><h1 class="detail-title" tabindex="-1">${p.nombre}</h1><p class="description">${p.descripcion}</p>
 <form id="product-form" novalidate><fieldset><legend>Color de la prenda</legend><div class="options">${radios("color",p.colores,edit?.color||p.colores[0],true)}</div></fieldset>
 <fieldset><legend>${p.tallas.length===1?"¿Cuántas unidades necesitas?":"¿Cuántas necesitas por talla?"}</legend><p class="hint">Escribe la cantidad que necesitas.</p><div class="sizes">${p.tallas.map(t=>`<label>${t}<input type="number" inputmode="numeric" min="0" step="1" data-size="${t}" aria-label="Cantidad talla ${t}" value="${edit?.tallas[t]??""}" placeholder="0"></label>`).join("")}</div></fieldset>
 <fieldset><legend>Logo de tu empresa (opcional)</legend><div class="options">${radios("tecnica",["Sin logo",...p.tecnicas],edit?.logo||"Sin logo")}</div><label id="ubicacion" class="field" ${edit?.logo?"":"hidden"}>Ubicación del logo<select name="ubicacion">${p.ubicaciones.map(v=>`<option ${v===edit?.ubicacion?"selected":""}>${v}</option>`).join("")}</select></label></fieldset>
 <p class="error" id="product-error" role="alert"></p><div class="detail-actions"><button class="btn primary" type="submit">${icon("bag")}${edit?"Guardar cambios":"Agregar a mi pedido"}</button></div></form>
 <a class="textbutton ask" href="${whatsapp("Hola, me interesa "+p.nombre+" ("+referenciaVisible(p)+"). ¿Me ayudan a cotizar?")}" target="_blank" rel="noopener">${icon("whatsapp")} Preguntar por esta prenda en WhatsApp</a>
 <details class="specs" open><summary>Ficha técnica</summary><p>Datos de referencia, confirmar con asesor.</p><dl>${valores.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></details>
 <div class="detail-visit"><h3>¿Dónde nos vemos?</h3><p class="hint">Un asesor te ayuda con las telas y las medidas.</p><div class="detail-actions"><button class="btn outline" data-visit="empresa">Que vengan a mi empresa</button><button class="btn outline" data-visit="tienda">Voy a la tienda</button></div></div></div></div>
 <section class="related"><h2>Prendas relacionadas</h2><div class="cards">${prendas.filter(o=>o.linea===p.linea&&o!==p).slice(0,4).map(tarjeta).join("")}</div></section>`;
 const form=$("#product-form");
 form.oninput=()=>{$("#product-error").textContent="";$("#ubicacion").hidden=form.elements.tecnica.value==="Sin logo";};
 form.onsubmit=e=>{
   e.preventDefault();
   const tallas={};
   for(const input of $$("[data-size]")){
     const n=Number(input.value);
     if(input.validity.badInput || !Number.isSafeInteger(n)||n<0){$("#product-error").textContent="Escribe una cantidad entera de cero en adelante.";input.focus();return;}
     if(n)tallas[input.dataset.size]=n;
   }
   if(!Object.keys(tallas).length){$("#product-error").textContent="Indica al menos una unidad para agregar la prenda.";form.querySelector("[data-size]").focus();return;}
   const logo=form.elements.tecnica.value==="Sin logo"?"":form.elements.tecnica.value;
   const fila={id:p.id,tallas,color:form.elements.color.value,logo,ubicacion:logo?form.elements.ubicacion.value:""};
   agregar(fila,edit ? vista.editando : -1);vista.editando=null;guardar();ficha(p);abrirPedido();
 };
 $(".item-photo").onpointermove=e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty("--x",((e.clientX-r.left)/r.width*100)+"%");e.currentTarget.style.setProperty("--y",((e.clientY-r.top)/r.height*100)+"%");};
}
function ruta(){
 menu(false);
 const esFicha=location.hash.startsWith("#/prenda/");
 $("#home").hidden=esFicha;$("#detail").hidden=!esFicha;
 if(esFicha){
   const p=porId.get(location.hash.slice(9));
   if(p){ficha(p);document.title=p.nombre+" | "+CONFIG.marca;$(".detail-title").focus({preventScroll:true});}
   else{$("#detail").innerHTML='<h1>Prenda no encontrada</h1><a class="btn outline" href="#catalogo">Volver al catálogo</a>';document.title="Prenda no encontrada | "+CONFIG.marca;}
   window.scrollTo(0,0);
 }else{
   vista.editando=null;document.title=CONFIG.marca+" | Dotaciones corporativas de alta confección";
   const destino=document.getElementById(location.hash.slice(1));
   if(destino)requestAnimationFrame(()=>destino.scrollIntoView());
 }
}
function agregar(fila, indiceAnterior=-1){
 const igual=pedido.filas.find((f,i)=>i!==indiceAnterior && f.id===fila.id && f.color===fila.color && f.logo===fila.logo && f.ubicacion===fila.ubicacion);
 if(!igual){
   if(indiceAnterior<0)pedido.filas.push(fila);
   else pedido.filas[indiceAnterior]=fila;
   return;
 }
 for(const [t,n] of Object.entries(fila.tallas))igual.tallas[t]=(igual.tallas[t]||0)+n;
 if(indiceAnterior>=0)pedido.filas.splice(indiceAnterior,1);
}
function pintarPedido(){
 $("#cart-items").innerHTML=pedido.filas.length?pedido.filas.map((f,i)=>{
   const p=porId.get(f.id);
   return `<div class="cart-row"><img src="${p.img}" alt=""><div><strong>${p.nombre}</strong><span>${f.color} · ${unidades(sumar(f.tallas))}</span><span>${desglose(f)}</span>${f.logo?`<span>${f.logo} en ${f.ubicacion.toLowerCase()}</span>`:""}<div class="row-actions"><button data-edit="${i}">Editar</button><button data-remove="${i}">Quitar</button></div></div></div>`;
 }).join(""):'<div class="empty-cart"><strong>Tu pedido está vacío.</strong><p>Elige prendas del catálogo o solicita una visita.</p><button class="btn outline" data-browse>Ver catálogo</button></div>';
 $("#cart-total").innerHTML=pedido.filas.length?`<div class="total"><span>Total de unidades</span><span>${total()}</span></div><button class="textbutton" data-browse>Seguir eligiendo prendas</button>`:"";
 actualizarCita();
}
function actualizarCita(){
 const visita=formulario.elements.visita.value;
 $("#schedule").hidden=!visita;
 $("#send").textContent=pedido.filas.length?"Enviar pedido por WhatsApp":"Solicitar visita por WhatsApp";
}
function guardarContacto(){
 pedido.contacto=Object.fromEntries(new FormData(formulario));guardar();actualizarCita();
}
function abrirPedido(visita){
 if(visita){formulario.elements.visita.value=visita;guardarContacto();}
 $("#checkout-error").textContent="";pintarPedido();abrir($("#cart"));$("#cart").scrollTop=0;
 if(visita)formulario.scrollIntoView({block:"start"});
}
function textoPedido(){
 const d=pedido.contacto;
 const texto=[pedido.filas.length?"Hola, Eme R Trece. Quiero cotizar esta dotación.":"Hola, Eme R Trece. Quiero coordinar una visita.","","Empresa: "+d.empresa.trim()];
 if(d.nombre?.trim())texto.push("Contacto: "+d.nombre.trim());
 if(pedido.filas.length){
   texto.push("","Prendas para cotizar");
   pedido.filas.forEach((f,i)=>{
     const p=porId.get(f.id);
     texto.push((i+1)+". "+p.nombre+" · "+referenciaVisible(p),"   Color: "+f.color+" · "+unidades(sumar(f.tallas)),"   Tallas: "+desglose(f),"   Logo: "+(f.logo?f.logo+" en "+f.ubicacion.toLowerCase():"Sin logo"));
   });
   texto.push("","Total de unidades: "+total());
 }
 if(d.visita)texto.push("","Visita: "+(d.visita==="empresa"?"Que vengan a mi empresa":"Voy a la tienda"));
 if(d.visita && d.fecha)texto.push("Fecha preferida: "+d.fecha.split("-").reverse().join("/"));
 return texto.join("\n");
}
function menu(abierto){
 $("#mobile-nav").hidden=!abierto;$(".nav-toggle").setAttribute("aria-expanded",abierto);$(".nav-toggle").setAttribute("aria-label",abierto?"Cerrar menú":"Abrir menú");$(".nav-toggle").innerHTML=icon(abierto?"x":"menu");
}
function iniciar(){
 $$("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon));
 $("#floating").href=whatsapp("Hola, Eme R Trece. Quiero asesoría para dotar a mi equipo.");
 $("#contact").innerHTML=`<a href="${$("#floating").href}" target="_blank" rel="noopener">WhatsApp · ${CONFIG.telefonoVisible}</a><a href="mailto:${CONFIG.correo}">${CONFIG.correo}</a>`;
 [CONFIG.direccion,CONFIG.horario].filter(Boolean).forEach(v=>{const el=document.createElement("span");el.textContent=v;$("#contact").append(el);});
 $("#kit-list").innerHTML=kits.map((k,i)=>`<article class="kit"><img loading="lazy" src="${fotoRuta(k.foto)}" alt=""><div class="kit-body"><h3 class="kit-title">${k.nombre}</h3><p>${k.texto}</p><button class="textbutton" data-kit="${i}">Ver prendas del kit ${icon("arrow")}</button></div></article>`).join("");
 $("#search").oninput=()=>{vista.limite=8;catalogo();};
 $("#more").onclick=()=>{const previo=vista.limite;vista.limite+=8;catalogo();$("#products").children[previo]?.querySelector("a")?.focus({preventScroll:true});};
 $("#clear").onclick=()=>{vista.linea="";vista.kit=null;vista.limite=8;$("#search").value="";catalogo();};
 $("#zoom-toggle").onclick=alternarZoom;$("#zoom-image").ondblclick=alternarZoom;
 let toque=0;$("#zoom-image").ontouchend=e=>{if(e.changedTouches.length!==1)return;const ahora=Date.now();if(ahora-toque<320){e.preventDefault();alternarZoom();toque=0;}else toque=ahora;};
 $(".nav-toggle").onclick=()=>menu($("#mobile-nav").hidden);
 $$("dialog").forEach(d=>{d.onclose=()=>document.body.classList.toggle("lock",!!$("dialog[open]"));d.onclick=e=>{if(e.target===d && e.clientX<d.getBoundingClientRect().left)d.close();};});
 document.addEventListener("click",e=>{
   const b=e.target.closest("button,a");if(!b)return;const d=b.dataset;
   if(b.closest("#mobile-nav"))menu(false);
   if("linea" in d){vista.linea=d.linea;vista.kit=null;vista.limite=8;catalogo();$("#filters").querySelector(`[data-linea="${d.linea}"]`)?.focus({preventScroll:true});}
   else if("kit" in d){vista.kit=Number(d.kit);vista.linea="";vista.limite=8;$("#search").value="";catalogo();verSeccion("catalogo");}
   else if("addKit" in d){const k=kits[vista.kit];if(!k)return;k.ids.forEach(id=>{const p=porId.get(id);agregar({id,tallas:{[p.tallas.includes("M")?"M":p.tallas[0]]:1},color:p.colores[0],logo:"",ubicacion:""});});guardar();abrirPedido();}
   else if("close" in d)cerrarDialogo(b.closest("dialog"));
   else if("zoom" in d)abrirZoom(d.zoom);
   else if("cart" in d || "visit" in d)abrirPedido(d.visit);
   else if("remove" in d){pedido.filas.splice(Number(d.remove),1);vista.editando=null;guardar();pintarPedido();if(!$("#detail").hidden)ficha(porId.get(location.hash.slice(9)));}
   else if("edit" in d){vista.editando=Number(d.edit);const url="#/prenda/"+pedido.filas[vista.editando].id;cerrarDialogo($("#cart"));if(location.hash===url)ruta();else location.hash=url;}
   else if("browse" in d){cerrarDialogo($("#cart"));verSeccion("catalogo");}
   else if(b.hash?.startsWith("#/prenda/")){vista.editando=null;}
 });
 for(const nombre of ["empresa","nombre","visita","fecha"])if(typeof pedido.contacto[nombre]==="string")formulario.elements[nombre].value=pedido.contacto[nombre];
 const hoy=new Date();formulario.elements.fecha.min=[hoy.getFullYear(),String(hoy.getMonth()+1).padStart(2,"0"),String(hoy.getDate()).padStart(2,"0")].join("-");
 formulario.oninput=()=>{guardarContacto();$("#checkout-error").textContent="";};
 formulario.onsubmit=e=>{
   e.preventDefault();guardarContacto();
   let campo,mensaje;
   if(!pedido.filas.length && !pedido.contacto.visita){campo=formulario.querySelector("[value=empresa]");mensaje="Elige dónde quieres la visita o agrega una prenda del catálogo.";}
   else if(!pedido.contacto.empresa.trim()){campo=formulario.elements.empresa;mensaje="Escribe el nombre de tu empresa para que podamos identificar tu solicitud.";}
   else if(pedido.contacto.visita && !formulario.elements.fecha.validity.valid){campo=formulario.elements.fecha;mensaje="Elige la fecha de hoy o una fecha futura.";}
   if(mensaje){$("#checkout-error").textContent=mensaje;campo.focus();return;}
   window.open(whatsapp(textoPedido()),"_blank","noopener,noreferrer");
   try{window.EMR_REGISTRAR&&window.EMR_REGISTRAR({empresa:pedido.contacto.empresa||"",contacto:pedido.contacto.nombre||"",visita:pedido.contacto.visita||"",fecha:pedido.contacto.fecha||"",items:pedido.filas.map(f=>({id:f.id,nombre:(porId.get(f.id)||{}).nombre||f.id,ref:(porId.get(f.id)||{}).ref||"",color:f.color,tallas:f.tallas,logo:f.logo||"",ubicacion:f.ubicacion||"",unidades:sumar(f.tallas)}))});}catch{}
 };
 window.addEventListener("hashchange",ruta);
 guardar();catalogo();ruta();prepararFotos();
}
iniciar();
