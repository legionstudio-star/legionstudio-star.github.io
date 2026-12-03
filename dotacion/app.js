const CONFIG = {
  marca: "VESTRA",
  descriptor: "Dotación profesional",
  logo: "", // Ruta opcional al logo completo, incluido el nombre.
  whatsapp: "573000000000",
  direccion: "Dirección por confirmar",
  horario: "Horario por confirmar",
  mapa: "", // Enlace al mapa del punto de atención.
  moneda: "COP",
  idioma: "es-CO"
};

const sectores = [
  {id:"salud", nombre:"Salud", foto:"salud-equipo-enfermeria"},
  {id:"industria", nombre:"Industria y construcción", foto:"industrial-chaleco-naranja"},
  {id:"oficina", nombre:"Corporativo", foto:"corporativo-reunion"},
  {id:"cocina", nombre:"Gastronomía y hotelería", foto:"gastro-chefs"},
  {id:"servicios", nombre:"Aseo y seguridad", foto:"industrial-traje-proteccion"}
];
const tallas = ["XS","S","M","L","XL","XXL","XXXL"];
const colores = {Marino:"#213450",Petróleo:"#286068",Gris:"#83898a",Blanco:"#f5f4ef",Negro:"#252626",Verde:"#386653",Azul:"#6391b8",Arena:"#c6b493",Naranja:"#e47932",Amarillo:"#e1e147",Vino:"#79303b"};
// Cada referencia tiene un identificador estable para conservar las cotizaciones.
function prenda(id, sector, nombre, foto, tela, paleta, minimo, precio, descripcion) {
  return {id, sector, nombre, foto, tela, colores:paleta.split(","), minimo, precio, descripcion};
}
const prendas = [
  prenda("s1","salud","Conjunto clínico antifluido","salud-antifluido-verde","Microfibra antifluido","Verde,Marino,Petróleo",6,89000,"Blusa en V y pantalón con cintura ajustable. Bolsillos laterales para los elementos del turno."),
  prenda("i1","industria","Overol de trabajo en drill","industrial-reflectivos-casco","Drill de algodón","Verde,Marino,Gris",6,118000,"Enterizo de manga larga con cierre frontal cubierto y bolsillos de herramienta."),
  prenda("o1","oficina","Camisa Oxford empresarial","corporativo-camisa","Oxford algodón mezcla","Blanco,Azul,Marino",6,74000,"Cuello estructurado y puño ajustable. El frente liso deja espacio para el bordado de la empresa."),
  prenda("g1","cocina","Chaqueta de chef cruzada","gastro-chaqueta-chef","Gabardina de cocina","Blanco,Negro",6,86000,"Frente cruzado de doble botonadura y manga larga para cocina y servicio."),
  prenda("a1","servicios","Casaca de servicios generales","industrial-bodega","Antifluido liviano","Azul,Gris,Marino",6,58000,"Cuello en V y bolsillos amplios para recorridos de aseo y mantenimiento."),
  prenda("s2","salud","Bata de consulta","salud-bata-medico","Gabardina liviana","Blanco,Azul",6,63000,"Bata de manga larga con solapa, cierre de botones y tres bolsillos."),
  prenda("i2","industria","Chaleco de alta visibilidad","industrial-chaleco-naranja","Malla con cinta reflectiva","Naranja,Amarillo",12,39000,"Chaleco liviano con cierre frontal. El asesor confirma la ficha de la cinta y la certificación requerida por SST."),
  prenda("o2","oficina","Polo de atención al cliente","corporativo-polo","Piqué de algodón mezcla","Marino,Gris,Blanco",12,47000,"Cuello tejido, manga corta y tapeta de botones para personal de atención."),
  prenda("g2","cocina","Delantal de cocina con peto","hoteleria-equipo","Lona de algodón","Negro,Arena,Marino",12,42000,"Peto completo con bolsillo delantero y tiras ajustables en cuello y cintura."),
  prenda("a2","servicios","Pantalón operativo multibolsillo","industrial-mineria","Drill de alto gramaje","Marino,Negro,Gris",6,71000,"Pierna recta, pasadores anchos y bolsillos de carga para personal operativo."),
  prenda("s3","salud","Pantalón clínico recto","salud-bata-scrubs","Microfibra elástica","Marino,Verde,Gris",6,48000,"Pretina elástica con cordón y bolsillos de parche para turnos largos."),
  prenda("i3","industria","Camisa de brigada en jean","industrial-planta-operario","Denim de algodón","Azul,Marino",6,69000,"Camisa de trabajo con dos bolsillos de tapa y costuras reforzadas."),
  prenda("o3","oficina","Polo de recepción","corporativo-polo-blanca","Piqué suave","Blanco,Arena,Negro",12,49000,"Polo de corte recto con aberturas laterales y cuello acanalado."),
  prenda("g3","cocina","Filipina de cocina","gastro-cocina","Sarga liviana","Blanco,Gris,Negro",6,66000,"Manga corta y cuello bajo para equipos de preparación y cocina caliente."),
  prenda("a3","servicios","Bata para limpieza técnica","laboratorio-traje","Tela de barrera reutilizable","Blanco,Gris",6,null,"Cobertura de manga larga. La selección del material depende del protocolo de limpieza de tu sede."),
  prenda("s4","salud","Gorro quirúrgico ajustable","salud-cirugia","Popelina de algodón","Marino,Azul,Verde",12,19000,"Gorro de tela con amarre posterior. La talla corresponde al ajuste del contorno."),
  prenda("i4","industria","Chaqueta de cuadrilla","industrial-altura-epp","Drill con bandas reflectivas","Marino,Naranja",6,null,"Chaqueta de manga larga para equipos de obra. Las bandas se definen según la ficha solicitada."),
  prenda("o4","oficina","Chaqueta corporativa bordable","tienda-perchero","Softshell liviano","Marino,Gris,Negro",6,null,"Cuello alto y cierre frontal con espacio para el logo del equipo comercial."),
  prenda("g4","cocina","Camiseta para servicio de mesa","producto-camiseta","Jersey de algodón","Negro,Blanco,Vino",12,32000,"Cuello redondo con refuerzo en hombros para personal de salón y eventos."),
  prenda("a4","servicios","Camisa de vigilancia","corporativo-camisa","Oxford de trabajo","Azul,Blanco,Gris",6,null,"Manga larga con bolsillos delanteros y espacio para distintivos autorizados de la empresa."),
  prenda("s5","salud","Chaqueta de ronda clínica","salud-bata-y-antifluido","Antifluido forrado","Marino,Petróleo,Blanco",6,null,"Capa ligera para rondas y cambios de turno. El forro y los acabados se cotizan por lote."),
  prenda("i5","industria","Pantalón de obra reforzado","industrial-construccion","Drill rígido","Arena,Verde,Marino",6,67000,"Pantalón con refuerzo en rodillas y bolsillos de acceso lateral."),
  prenda("o5","oficina","Camiseta para activaciones","personalizado-gorra-camiseta","Algodón peinado","Negro,Blanco,Azul",12,35000,"Frente amplio para estampar la identidad de tu empresa en eventos y jornadas de campo."),
  prenda("g5","cocina","Delantal corto de servicio","gastro-chefs","Gabardina teñida","Negro,Arena,Vino",12,33000,"Delantal a la cintura con bolsillo dividido para comandas y utensilios."),
  prenda("a5","servicios","Camiseta de mantenimiento","industrial-planta-produccion","Punto de secado rápido","Azul,Marino,Gris",12,37000,"Camiseta liviana de manga corta para tareas de mantenimiento en interiores.")
];
const kits = [
  {nombre:"Kit enfermería", foto:"salud-odontologia", ids:["s1","s4"]},
  {nombre:"Kit planta", foto:"industrial-cuadrilla-chalecos", ids:["i1","i2"]},
  {nombre:"Kit oficina", foto:"corporativo-polo", ids:["o1","o2"]},
  {nombre:"Kit cocina", foto:"gastro-cocina", ids:["g1","g2"]},
  {nombre:"Kit servicios", foto:"industrial-planta-produccion", ids:["a1","a2"]}
];
const colecciones = [
  ["Industria y construcción","industrial-reflectivos-casco","Cuadrilla con overoles verdes y bandas reflectivas en obra"],
  ["Salud","salud-bata-y-antifluido","Uniformes clínicos y bata de consulta"],
  ["Gastronomía y hotelería","gastro-chaqueta-chef","Chef con chaqueta blanca durante el servicio"],
  ["Corporativo","corporativo-reunion","Equipo de oficina reunido en una mesa de trabajo"]
];
const detallesFoto = {
  s1:["salud-antifluido-gris","Antifluido en consulta"],s2:["salud-bata-doctora","Bata de consulta en uso"],
  i4:["industrial-electricista","Dotación en trabajo de campo"],o1:["corporativo-equipo-oficina","Camisas en un equipo de oficina"],
  o2:["tienda-prenda","Presentación de prendas en tienda"],o4:["taller-hilos","Hilos para personalizar la dotación"],
  g3:["taller-maquina","Detalle de la máquina de confección"],i3:["taller-textil","Producción en el taller textil"]
};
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
const icon = nombre => '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconos[nombre]+'</svg>';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const porId = id => prendas.find(p => p.id === id);
const sectorDe = id => sectores.find(s => s.id === id).nombre;
const foto = nombre => "img/"+nombre+".jpg";
const dinero = n => new Intl.NumberFormat(CONFIG.idioma,{style:"currency",currency:CONFIG.moneda,maximumFractionDigits:0}).format(n);
const precioDe = p => p.precio ? "Desde "+dinero(p.precio) : "Cotizar";
const unidades = cantidades => Object.values(cantidades).reduce((s,n) => s+n,0);
const normalizar = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const whatsapp = mensaje => "https://wa.me/"+CONFIG.whatsapp+"?text="+encodeURIComponent(mensaje);
const escapar = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const simbolo = '<svg viewBox="0 0 44 44" aria-hidden="true" fill="currentColor"><path d="M1 6h11.5l11 23-6 10zM22 18l7-12h13L24 38l-6-12z"/></svg>';
const productoDialog = $("#product-dialog"), carritoDialog = $("#cart-dialog"), formulario = $("#checkout");
const clave = "vestra-cotizacion-v1";
let filtro = "todos", limite = 8, referencia, editando = -1, volverAlCarrito = false;
let avisoTimer;
function aviso(texto){
  clearTimeout(avisoTimer);$("#toast").textContent=texto;
  avisoTimer=setTimeout(()=>$("#toast").textContent="",3200);
}
function leerPedido(){
  const vacio={lineas:[],datos:{}};
  try {
    const estado=JSON.parse(localStorage.getItem(clave));
    if(!estado || !Array.isArray(estado.lineas)) return vacio;
    const lineas=estado.lineas.filter(l=>{
      const p=porId(l?.id);
      return p && p.colores.includes(l.color) && l.tallas && Object.keys(l.tallas).every(t=>tallas.includes(t) && Number.isSafeInteger(l.tallas[t]) && l.tallas[t]>=0)
        && unidades(l.tallas)>=p.minimo && ["","Bordado","Estampado"].includes(l.tecnica) && (!l.tecnica || ["Pecho","Espalda","Manga"].includes(l.ubicacion));
    });
    return {lineas,datos:estado.datos && typeof estado.datos==="object" ? estado.datos : {}};
  } catch {return vacio;}
}
const pedido=leerPedido();
function guardar(){
  try {localStorage.setItem(clave,JSON.stringify(pedido));}
  catch {aviso("El navegador solo conservará este pedido durante la sesión.");}
  $("#count").textContent=pedido.lineas.reduce((s,l)=>s+unidades(l.tallas),0);
}
function prepararMarca(){
  document.title=CONFIG.marca+" · "+CONFIG.descriptor;
  $$("[data-brand]").forEach(a=>{
    a.setAttribute("aria-label",CONFIG.marca+" · Inicio");
    a.innerHTML=CONFIG.logo?'<img class="custom-logo" src="'+escapar(CONFIG.logo)+'" alt="'+escapar(CONFIG.marca)+'">':simbolo+'<span><svg class="wordmark" viewBox="0 0 130 34" role="img" aria-label="'+escapar(CONFIG.marca)+'"><text x="0" y="28" font-family="Arial, sans-serif" font-weight="bold" font-size="32" letter-spacing="-1.5" textLength="129" lengthAdjust="spacingAndGlyphs">'+escapar(CONFIG.marca)+'</text></svg><small>'+escapar(CONFIG.descriptor)+'</small></span>';
  });
  $("#address").textContent=CONFIG.direccion;$("#hours").textContent=CONFIG.horario;
  $("#map").innerHTML=icon("pin")+(CONFIG.mapa?'<a href="'+escapar(CONFIG.mapa)+'" target="_blank" rel="noopener">Ver ubicación en el mapa</a>':"Mapa de la tienda por confirmar");
  $("#whatsapp").href=whatsapp("Hola, "+CONFIG.marca+". Quiero asesoría para la dotación de mi empresa.");
  $$("[data-icon]").forEach(el=>{el.outerHTML=icon(el.dataset.icon);});
}
function prepararBanner(){
  let actual=0, intervalo;
  const movimiento=matchMedia("(prefers-reduced-motion: reduce)");
  let pausa=movimiento.matches;
  $("#slides").innerHTML=colecciones.map(([nombre,img,alt],i)=>`<img class="hero-slide" src="${foto(img)}" alt="${alt}" ${i===0?'fetchpriority="high"':''}>`).join("");
  function mostrar(){
    $$(".hero-slide").forEach((img,i)=>{img.classList.toggle("active",i===actual);img.setAttribute("aria-hidden",i!==actual);});
    $("#slide-name").textContent=colecciones[actual][0];
    $("#slide-number").textContent="Colección "+String(actual+1).padStart(2,"0")+" / 04";
  }
  function avanzar(){actual=(actual+1)%colecciones.length;mostrar();}
  function reloj(){
    clearInterval(intervalo);
    if(!pausa && !document.hidden) intervalo=setInterval(avanzar,8000);
    $("#play").innerHTML=icon(pausa?"play":"pause");$("#play").setAttribute("aria-label",pausa?"Reproducir presentación":"Pausar presentación");
  }
  $("#next").onclick=()=>{avanzar();reloj();};$("#play").onclick=()=>{pausa=!pausa;reloj();};
  movimiento.addEventListener("change",()=>{pausa=movimiento.matches;reloj();});
  document.addEventListener("visibilitychange",reloj);mostrar();reloj();
}
function elegirSector(id, navegar=false){
  filtro=id;limite=8;
  if(navegar) $("#search").value="";
  pintarCatalogo();
  if(navegar) location.hash="catalogo";
}
function pintarCatalogo(){
  const busqueda=normalizar($("#search").value);
  const lista=prendas.filter(p=>(filtro==="todos" || p.sector===filtro) && normalizar([p.nombre,p.tela,p.descripcion,sectorDe(p.sector),...p.colores].join(" ")).includes(busqueda));
  $$("#filters button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.filter===filtro));
  $("#results").textContent=lista.length+" "+(lista.length===1?"referencia":"referencias");
  $("#products").innerHTML=lista.slice(0,limite).map(p=>`<article class="product-card">
    <button data-product="${p.id}" aria-label="Configurar ${p.nombre}"><img src="${foto(p.foto)}" alt="" loading="lazy"></button>
    <div class="product-info"><span class="product-sector">${sectorDe(p.sector)}</span><h3>${p.nombre}</h3><span class="product-spec">${p.tela}<br>Mínimo ${p.minimo} unidades</span>
    <div class="dots" aria-label="Colores: ${p.colores.join(", ")}">${p.colores.map(c=>`<span class="dot" title="${c}" style="--swatch:${colores[c]}"></span>`).join("")}</div>
    <div class="product-base"><b>${precioDe(p)}</b><button class="iconbtn" data-product="${p.id}" aria-label="Elegir tallas de ${p.nombre}">${icon("plus")}</button></div></div></article>`).join("") || '<div class="empty">Prueba con otra prenda o tela. <button class="linkbtn" data-reset>Restablecer filtros</button></div>';
  $("#more").hidden=limite>=lista.length;
}
function prepararCatalogo(){
  $("#sector-list").innerHTML=sectores.map(s=>`<button class="sector-card" data-sector="${s.id}"><img src="${foto(s.foto)}" alt="" loading="lazy"><span>${s.nombre}${icon("chevron")}</span></button>`).join("");
  $("#filters").innerHTML=[{id:"todos",nombre:"Todos"},...sectores].map(s=>`<button data-filter="${s.id}">${s.nombre}</button>`).join("");
  $("#kit-list").innerHTML=kits.map((k,i)=>`<article class="kit-card"><img src="${foto(k.foto)}" alt="" loading="lazy"><div><h3>${k.nombre}</h3><p>${k.ids.map(id=>{const p=porId(id);return p.minimo+" × "+p.nombre;}).join("<br>")}</p><button data-kit="${i}">${icon("plus")} Agregar kit</button></div></article>`).join("");
  $("#search").oninput=()=>{limite=8;pintarCatalogo();};$("#more").onclick=()=>{const prev=limite;limite+=8;pintarCatalogo();$("#products").children[prev]?.querySelector("button")?.focus();};pintarCatalogo();
}

function abrir(dialogo){
  if(!dialogo.open) dialogo.showModal();
  document.body.classList.add("lock");dialogo.scrollTop=0;
}
function limpiarBloqueo(){document.body.classList.toggle("lock",!!document.querySelector("dialog[open]"));}
function agregarLinea(linea,indiceAnterior=-1){
  const igual=pedido.lineas.find((l,i)=>i!==indiceAnterior && l.id===linea.id && l.color===linea.color && l.tecnica===linea.tecnica && l.ubicacion===linea.ubicacion);
  if(!igual){
    if(indiceAnterior<0) pedido.lineas.push(linea);
    else pedido.lineas[indiceAnterior]=linea;
    return;
  }
  for(const [t,n] of Object.entries(linea.tallas)) igual.tallas[t]=(igual.tallas[t]||0)+n;
  if(indiceAnterior>=0) pedido.lineas.splice(indiceAnterior,1);
}
function abrirProducto(id,index=-1){
  referencia=porId(id);editando=index;volverAlCarrito=carritoDialog.open;
  if(volverAlCarrito) carritoDialog.close();
  const p=referencia, linea=pedido.lineas[index];
  const opciones=(items,seleccion)=>items.map(i=>`<option ${i===seleccion?"selected":""}>${i}</option>`).join("");
  const detalle=detallesFoto[id];
  productoDialog.innerHTML=`<form id="product-form" class="modal-grid"><div class="modal-visual"><img src="${foto(p.foto)}" alt="Fotografía de referencia del sector">${detalle?'<button class="gallery-switch" type="button">Ver otra foto</button>':""}</div><div class="modal-main">
    <div class="modal-head"><div><p class="kicker">${sectorDe(p.sector)}</p><h2 id="product-title">${p.nombre}</h2></div><button type="button" data-close class="iconbtn close" aria-label="Cerrar ficha">${icon("x")}</button></div>
    <p>${p.descripcion}</p><p>${p.tela} · <b class="price-info">${precioDe(p)}${p.precio?" por unidad":""}</b></p>
    <fieldset><legend>Color</legend><div class="swatches">${p.colores.map((c,i)=>`<label><input type="radio" name="color" value="${c}" ${(linea?linea.color===c:i===0)?"checked":""}><span class="dot" style="--swatch:${colores[c]}"></span>${c}</label>`).join("")}</div></fieldset>
    <fieldset><legend>Unidades por talla</legend><p class="product-spec">Pedido mínimo de ${p.minimo} unidades de este color.</p><div class="sizes">${tallas.map(t=>`<label>${t}<input type="number" inputmode="numeric" min="0" step="1" name="talla-${t}" placeholder="0" value="${linea?.tallas[t]||""}"></label>`).join("")}</div></fieldset>
    <fieldset><legend>Personalización</legend><label class="logo-check"><input type="checkbox" name="logo" ${linea?.tecnica?"checked":""}> Incluir el logo de mi empresa</label>
    <div class="logo-settings" ${linea?.tecnica?"":"hidden"}><label>Acabado<select name="tecnica">${opciones(["Bordado","Estampado"],linea?.tecnica)}</select></label><label>Ubicación<select name="ubicacion">${opciones(["Pecho","Espalda","Manga"],linea?.ubicacion)}</select></label></div></fieldset>
    <p class="error" role="alert" id="product-error"></p><div class="modal-foot"><b id="units"></b><button class="btn primary">${icon("bag")}${index<0?"Agregar a cotización":"Guardar cambios"}</button></div></div></form>`;
  const form=$("#product-form");
  if(detalle){
    let segunda=false;
    $(".gallery-switch").onclick=e=>{
      segunda=!segunda;const img=$(".modal-visual img");img.src=foto(segunda?detalle[0]:p.foto);img.alt=segunda?detalle[1]:"Fotografía de referencia del sector";
      e.currentTarget.textContent=segunda?"Volver a la referencia":"Ver otra foto";
    };
  }
  function cantidades(){return Object.fromEntries(tallas.map(t=>[t,Number(form.elements["talla-"+t].value)]).filter(([,n])=>n>0));}
  function actualizar(){ $("#units").textContent=unidades(cantidades())+" unidades";$(".logo-settings").hidden=!form.elements.logo.checked;$("#product-error").textContent="";}
  form.oninput=actualizar;actualizar();
  form.onsubmit=e=>{
    e.preventDefault();const cant=cantidades();
    if(unidades(cant)<p.minimo || !Number.isSafeInteger(unidades(cant))){$("#product-error").textContent="Distribuye al menos "+p.minimo+" unidades entre las tallas con cantidades enteras válidas.";form.elements["talla-M"].focus();return;}
    const nueva={id,color:form.elements.color.value,tallas:cant,tecnica:"",ubicacion:""};
    if(form.elements.logo.checked){nueva.tecnica=form.elements.tecnica.value;nueva.ubicacion=form.elements.ubicacion.value;}
    agregarLinea(nueva,editando);guardar();volverAlCarrito=false;productoDialog.close();abrirCarrito();
  };
  abrir(productoDialog);
}
function resumen(){
  let total=0,cantidad=0,pendientes=0,logos=false;
  for(const l of pedido.lineas){
    const p=porId(l.id),n=unidades(l.tallas);cantidad+=n;
    if(p.precio) total+=n*p.precio;else pendientes+=n;
    if(l.tecnica) logos=true;
  }
  return {total,cantidad,pendientes,logos};
}
const desglose = l => tallas.filter(t=>l.tallas[t]).map(t=>t+" × "+l.tallas[t]).join(", ");
function pintarCarrito(){
  $("#cart-items").innerHTML=pedido.lineas.map((l,i)=>{
    const p=porId(l.id);return `<article class="cart-row"><div class="cart-head"><img src="${foto(p.foto)}" alt=""><div><h3>${p.nombre}</h3><p>${l.color} · ${unidades(l.tallas)} unidades</p><p>${desglose(l)}</p><p>${l.tecnica?l.tecnica+" en "+l.ubicacion.toLowerCase():"Sin logo"}</p><b>${p.precio?dinero(p.precio*unidades(l.tallas)):"Por cotizar"}</b><div class="cart-actions"><button data-edit="${i}">Editar</button><button data-remove="${i}">Quitar</button></div></div></div></article>`;
  }).join("") || '<div class="empty"><p>Puedes agendar una visita directamente o elegir prendas para tu cotización.</p><button class="linkbtn" data-browse>Explorar catálogo</button></div>';
  const r=resumen();
  $("#totals").innerHTML=r.cantidad?`<div class="total-row">Unidades totales <b>${r.cantidad}</b></div><div class="total-row">Total estimado <b>${r.cantidad===r.pendientes?"Por cotizar":dinero(r.total)}</b></div>${r.pendientes?'<p class="product-spec">'+r.pendientes+' unidades con precio por confirmar.</p>':""}${r.logos?'<p class="product-spec">Personalización por cotizar aparte.</p>':""}`:"";
  $("#send-label").textContent=r.cantidad?"Enviar pedido por WhatsApp":"Solicitar visita por WhatsApp";
}
function fechaLocal(){
  const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
function abrirCarrito(visita){
  pintarCarrito();formulario.elements.fecha.min=fechaLocal();abrir(carritoDialog);
  if(visita){formulario.elements.visita.value=visita;guardarDatos();$("#appointment input:checked").focus({preventScroll:true});$("#appointment").scrollIntoView({block:"nearest",behavior:"instant"});}
}
function guardarDatos(){pedido.datos=Object.fromEntries(new FormData(formulario));guardar();}
function mensajePedido(d){
  const r=resumen(),visita=d.visita==="tienda"?"Voy a la tienda":"Que vengan a mi empresa";
  const partes=["Hola, "+CONFIG.marca+". "+(r.cantidad?"Quiero cotizar la dotación de mi empresa.":"Quiero agendar una asesoría de dotación."),"",
    "Empresa: "+d.empresa.trim(),...(d.nit?.trim()?["NIT: "+d.nit.trim()]:[]),"Contacto: "+d.nombre.trim(),"Cargo: "+d.cargo.trim(),"Ciudad: "+d.ciudad.trim()];
  if(r.cantidad){
    partes.push("","PEDIDO");
    pedido.lineas.forEach((l,i)=>{
      const p=porId(l.id);partes.push((i+1)+". "+p.nombre+" | "+l.color+" | "+unidades(l.tallas)+" unidades","   Tallas: "+desglose(l),"   Logo: "+(l.tecnica?l.tecnica+" en "+l.ubicacion.toLowerCase():"Sin personalización"),"   Estimado: "+(p.precio?dinero(p.precio*unidades(l.tallas)):"Por cotizar"));
    });
    partes.push("","Unidades totales: "+r.cantidad,"Total estimado: "+(r.cantidad===r.pendientes?"Por cotizar":dinero(r.total)+" COP"));
    if(r.pendientes) partes.push("Unidades con precio pendiente: "+r.pendientes);
    if(r.logos) partes.push("Personalización por cotizar aparte.");
  }
  partes.push("","VISITA",visita,"Fecha preferida: "+d.fecha.split("-").reverse().join("/"));
  return partes.join("\n");
}
function eventos(){
  const toggle=$(".menu-toggle"),menu=$("#menu");
  function alternarMenu(abierto){menu.classList.toggle("open",abierto);toggle.setAttribute("aria-expanded",abierto);toggle.setAttribute("aria-label",abierto?"Cerrar menú":"Abrir menú");toggle.innerHTML=icon(abierto?"x":"menu");}
  toggle.onclick=()=>alternarMenu(!menu.classList.contains("open"));
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && menu.classList.contains("open")){alternarMenu(false);toggle.focus();}});
  document.addEventListener("click",e=>{
    const b=e.target.closest("button,a");if(!b) return;
    if(b!==toggle && menu.classList.contains("open")) alternarMenu(false);
    if(b.hasAttribute("data-close")) b.closest("dialog").close();
    else if(b.hasAttribute("data-cart")) abrirCarrito();
    else if(b.dataset.visit) abrirCarrito(b.dataset.visit);
    else if(b.dataset.sector) elegirSector(b.dataset.sector,true);
    else if(b.dataset.filter) elegirSector(b.dataset.filter);
    else if(b.hasAttribute("data-all")||b.hasAttribute("data-reset")) elegirSector("todos",true);
    else if(b.dataset.product) abrirProducto(b.dataset.product);
    else if(b.hasAttribute("data-kit")){
      const k=kits[Number(b.dataset.kit)];
      k.ids.forEach(id=>{const p=porId(id);agregarLinea({id,color:p.colores[0],tallas:{M:p.minimo},tecnica:"",ubicacion:""});});
      guardar();abrirCarrito();
    } else if(b.hasAttribute("data-edit")){
      const i=Number(b.dataset.edit);abrirProducto(pedido.lineas[i].id,i);
    } else if(b.hasAttribute("data-remove")){
      const i=Number(b.dataset.remove);pedido.lineas.splice(i,1);guardar();pintarCarrito();(carritoDialog.querySelector("[data-edit]")||carritoDialog.querySelector("[data-browse]")).focus();
    } else if(b.hasAttribute("data-browse")){carritoDialog.close();elegirSector("todos",true);}
  });
  [productoDialog,carritoDialog].forEach(d=>{
    d.addEventListener("click",e=>{if(e.target!==d) return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();});
    d.addEventListener("close",()=>{if(d===productoDialog && volverAlCarrito){volverAlCarrito=false;abrirCarrito();}limpiarBloqueo();});
  });
  for(const [k,v] of Object.entries(pedido.datos)){if(["empresa","nit","nombre","cargo","ciudad","fecha","visita"].includes(k) && typeof v==="string") formulario.elements[k].value=v;}
  formulario.oninput=guardarDatos;
  formulario.onsubmit=e=>{
    e.preventDefault();formulario.elements.fecha.min=fechaLocal();
    for(const k of ["empresa","nombre","cargo","ciudad"]) formulario.elements[k].value=formulario.elements[k].value.trim();
    if(!formulario.reportValidity()) return;
    guardarDatos();window.open(whatsapp(mensajePedido(pedido.datos)),"_blank","noopener,noreferrer");
  };
}
function prepararProceso(){
  const fotos=[["visita-reunion-cierre","Reunión para definir el pedido empresarial"],["visita-acuerdo","Revisión de muestras con el asesor"],["taller-confeccion","Confección de las prendas en el taller"],["taller-empaque","Organización y empaque de la dotación"]];
  $$(".process li").forEach((li,i)=>{
    const titulo=li.querySelector("strong");const b=document.createElement("button");
    b.className="paso";b.textContent=titulo.textContent;b.setAttribute("aria-label","Ver foto de la etapa "+(i+1)+". "+b.textContent);b.setAttribute("aria-pressed","false");
    titulo.replaceWith(b);b.onclick=()=>{
      $$(".paso").forEach(p=>p.setAttribute("aria-pressed",p===b));
      const img=$(".process-photo img");img.src=foto(fotos[i][0]);img.alt=fotos[i][1];
    };
  });
}
prepararMarca();prepararBanner();prepararCatalogo();prepararProceso();eventos();guardar();
