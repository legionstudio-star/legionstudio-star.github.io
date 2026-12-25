// Comunidad en modo demostración (?demo=1): imita las funciones de Supabase con datos en memoria.
const FOTO={
  arrayan:'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=78',
  aljibe:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=78',
  senderos:'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=78',
  cafe:'https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=900&q=78',
  balcon:'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=78',
  jardin:'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=78',
  cartagena:'assets/cartagena.webp',casco:'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=78',salpicon:'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=78'
};
const hace=(min)=>new Date(Date.now()-min*60000).toISOString();
const dias=d=>new Date(Date.now()+d*864e5).toISOString();
const YO='d0000000-0000-4000-8000-000000000000';
const P=(n,o)=>({id:'d000000'+n+'-0000-4000-8000-00000000000'+n,...o});
const gente=[
  P(1,{nombre:'Ana G.',usuario:'ana.viaja',cara:'mochilera',pais:'AR',bio:'Fotografía de calle y café de origen. Busco plan para el Tayrona este fin de semana.',idiomas:['es','en'],intereses:['tours','restaurante'],zona:'Cartagena',cerca:2,instagram:'ana.viaja'}),
  P(2,{nombre:'Luc M.',usuario:'lucmartin',cara:'surf',pais:'FR',bio:'Surfista de Biarritz recorriendo el Caribe colombiano. Hablemos de olas y arepas.',idiomas:['fr','en','es'],intereses:['tours','bar'],zona:'Cartagena',cerca:5,instagram:'luc.surf'}),
  P(3,{nombre:'Kenji T.',usuario:'kenji.t',cara:'fotografa',pais:'JP',bio:'Primera vez en Colombia. Me encantan los mercados y la salsa.',idiomas:['ja','en'],intereses:['restaurante','bar'],zona:'Cartagena',cerca:10}),
  P(4,{nombre:'Sofía R.',usuario:'sofi.ruta',cara:'ciclista',pais:'MX',bio:'Nómada digital. Trabajo desde cafés con buen wifi y salgo en bici los domingos.',idiomas:['es','en'],intereses:['bar','alojamiento'],zona:'Medellín',cerca:null}),
  P(5,{nombre:'Mario B.',usuario:'mariobonilla',cara:'cafetero',pais:'CO',bio:'Desarrollador en Bogotá. Te ayudo con planes por la ciudad.',idiomas:['es','en'],intereses:['restaurante'],zona:'Bogotá',cerca:null}),
  P(6,{nombre:'Mario B.',usuario:'mariobonilla2',cara:'gorra',pais:'ES',bio:'De Valencia, de paso por Colombia un mes.',idiomas:['es'],intereses:['tours'],zona:'Cartagena',cerca:25}),
  P(7,{nombre:'Mario R.',usuario:'mario.ruta',cara:'montana',pais:'CL',bio:'Montañista. Próxima parada: Salento.',idiomas:['es'],intereses:['tours'],zona:'Salento',cerca:null})
];
const NEG={
  'QH-BOG-0001':{codigo:'QH-BOG-0001',nombre:'Casa Arrayán',categoria:'restaurante',ciudad:'Bogotá'},
  'QH-CTG-0002':{codigo:'QH-CTG-0002',nombre:'Patio del Aljibe',categoria:'hotel',ciudad:'Cartagena'},
  'QH-MED-0004':{codigo:'QH-MED-0004',nombre:'Café Mirador Once',categoria:'bar',ciudad:'Medellín'}
};
const S={
  yo:{id:YO,nombre:'Viajero Demo',usuario:'viajero.demo',cara:'vueltiao',pais:'CO',bio:'Probando la comunidad de QuestHub.',idiomas:['es','en'],intereses:['tours'],zona:'Cartagena',instagram:'questhub',
      activa:true,acepto:true,con_ubicacion:true},
  gente:Object.fromEntries(gente.map(p=>[p.id,p])),
  conex:[{id:'c1',de:gente[0].id,para:YO,estado:'aceptada'},{id:'c2',de:gente[2].id,para:YO,estado:'pendiente',mensaje:'Hola, ¿sabes de algún buen sitio de salsa en el centro?'},{id:'c3',de:YO,para:gente[3].id,estado:'pendiente'}],
  sigo:new Set([gente[1].id,'QH-CTG-0002']),
  seguidores:{'QH-CTG-0002':128,'QH-BOG-0001':86,'QH-MED-0004':41},
  megusta:{},mios:new Set(),
  comentarios:{},
  pubs:[
    {id:'p1',codigo:'QH-CTG-0002',tipo:'oferta',path:FOTO.aljibe,titulo:'Tercera noche gratis',texto:'Reserva dos noches en diciembre y la tercera va por la casa. Incluye desayuno en el patio.',antes:640000,ahora:420000,creado:hace(90),vence:dias(12)},
    {id:'p2',codigo:'QH-CTG-0002',tipo:'historia',path:FOTO.balcon,creado:hace(40),vence:dias(1)},
    {id:'p3',codigo:'QH-BOG-0001',tipo:'nota',path:FOTO.arrayan,texto:'Nuevo menú de temporada con productos de la sabana. Jueves de música en vivo desde las 8 p. m.',creado:hace(300),vence:dias(30)},
    {id:'p4',codigo:'QH-BOG-0001',tipo:'oferta',titulo:'Menú degustación para dos',texto:'Cinco tiempos con maridaje de bebidas sin alcohol.',antes:240000,ahora:189000,creado:hace(1500),vence:dias(5)},
    {id:'p5',codigo:'QH-MED-0004',tipo:'oferta',path:FOTO.cafe,titulo:'2x1 en café de especialidad',texto:'De lunes a miércoles, de 3 a 6 p. m.',antes:16000,ahora:8000,creado:hace(30),vence:dias(20)}
  ],
  posts:[
    {id:'h1',autor:gente[0].id,tipo:'historia',path:FOTO.cartagena,texto:'Atardecer en la muralla',creado:hace(55)},
    {id:'h2',autor:gente[1].id,tipo:'historia',path:FOTO.salpicon,creado:hace(120)},
    {id:'h3',autor:gente[2].id,tipo:'historia',path:FOTO.casco,texto:'Centro histórico',creado:hace(200)},
    {id:'x1',autor:gente[1].id,tipo:'post',path:FOTO.cartagena,texto:'Primer día en Cartagena. La ciudad amurallada de noche no tiene comparación.',creado:hace(180)},
    {id:'x2',autor:gente[0].id,tipo:'post',path:FOTO.senderos,texto:'Caminata en Santa Elena con niebla. Recomendado ir temprano.',creado:hace(1400)},
    {id:'x3',autor:YO,tipo:'post',path:FOTO.salpicon,texto:'Tarde de intercambio de idiomas con gente de cinco países.',creado:hace(2900)},
    {id:'x4',autor:gente[3].id,tipo:'post',path:FOTO.jardin,texto:'Mi oficina de hoy.',creado:hace(4000)}
  ],
  resenas:{
    'QH-CTG-0002':[
      {id:'r1',autor:gente[1].id,estrellas:5,texto:'El patio es precioso y el desayuno con frutas de temporada, increíble. El equipo habla inglés.',creado:hace(4000),respuesta:'Merci Luc, te esperamos de vuelta.',respuesta_fecha:hace(3000)},
      {id:'r2',autor:gente[0].id,estrellas:4,texto:'Muy bien ubicado. Las habitaciones del primer piso escuchan algo de la calle.',creado:hace(9000)}],
    'QH-BOG-0001':[{id:'r3',autor:gente[4].id,estrellas:5,texto:'Cocina de temporada de verdad. Pidan el ajiaco de autor.',creado:hace(7000)}],
    'QH-MED-0004':[]
  },
  mensajes:{c1:[{id:1,de:gente[0].id,texto:'Hola, ¿vas al Tayrona el sábado?',creado:hace(70)},{id:2,de:YO,texto:'Estoy mirando opciones. ¿Tú vas en bus?',creado:hace(65)},{id:3,de:gente[0].id,texto:'Sí, sale a las 6 a. m. de la terminal. Podemos ir juntos.',creado:hace(60)}]},
  bloqueados:new Set()
};
gente[0].activo=hace(2);gente[1].activo=hace(40);
S.megusta={p1:23,p3:11,p4:6,p5:9,x1:34,x2:18,x3:4,x4:12};
S.comentarios={p1:[{id:'k1',autor:gente[2].id,texto:'¿Aplica también en enero?',creado:hace(70)},{id:'k2',autor:'NEG:QH-CTG-0002',texto:'Por ahora solo diciembre, Kenji. En enero tendremos otra promoción.',creado:hace(60),negocio:true}],
  x1:[{id:'k3',autor:gente[0].id,texto:'Te recomiendo el Café del Mar para el atardecer.',creado:hace(150)}]};
S.duenio=new Set(['QH-MED-0004']);

const yo=()=>S.yo, persona=id=>id===YO?S.yo:S.gente[id];
const con=id=>S.conex.find(c=>(c.de===id&&c.para===YO)||(c.para===id&&c.de===YO));
function tarjeta(p){
  if(!p)return null;
  const c=con(p.id);
  return {...p,cara:p.cara,activo:c?.estado==='aceptada'?p.activo||null:null,conexion:c?{id:c.id,estado:c.estado,mia:c.de===YO}:null,instagram:c?.estado==='aceptada'||p.id===YO?p.instagram:null,
    historias:S.posts.filter(h=>h.autor===p.id&&h.tipo==='historia').length,
    conexiones:S.conex.filter(x=>x.estado==='aceptada'&&(x.de===p.id||x.para===p.id)).length+ (p.id===YO?0:3),yo:p.id===YO};
}
const autor=id=>{
  if(String(id).startsWith('NEG:')){const n=NEG[id.slice(4)];return {id:null,nombre:n.nombre,usuario:null,cara:null};}
  const p=persona(id);return p&&{id:p.id,nombre:p.nombre,usuario:p.usuario,cara:p.cara,pais:p.pais};
};
const social=id=>({megusta:(S.megusta[id]||0)+(S.mios.has(id)?1:0),mio:S.mios.has(id),comentarios:(S.comentarios[id]||[]).length});
const pubJson=p=>({id:p.id,tipo:p.tipo,path:p.path||null,titulo:p.titulo||null,texto:p.texto||null,antes:p.antes||null,ahora:p.ahora||null,creado:p.creado,vence:p.vence});
const visibles=()=>gente.filter(p=>!S.bloqueados.has(p.id));
const plano=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function resenas(codigo){
  const lista=S.resenas[codigo]||[], prom=lista.length?Math.round(lista.reduce((a,r)=>a+r.estrellas,0)/lista.length*10)/10:null;
  const por={};lista.forEach(r=>por[r.estrellas]=(por[r.estrellas]||0)+1);
  const mia=lista.find(r=>r.autor===YO);
  return {promedio:prom,total:lista.length,por_estrella:por,seguidores:(S.seguidores[codigo]||0)+(S.sigo.has(codigo)?1:0),sigo:S.sigo.has(codigo),soy_duenio:S.duenio.has(codigo),
    mia:mia?{id:mia.id,estrellas:mia.estrellas,texto:mia.texto}:null,
    lista:lista.map(r=>({...r,mio:r.autor===YO,autor:autor(r.autor)})).sort((a,b)=>b.creado.localeCompare(a.creado))};
}
// Cupones: uno de otro viajero para probar cómo lo recibe el dueño (código CAFE2345).
const CUPONES=[{pub:'p5',de:'otro',codigo:'CAFE2345',usado:null}];
const cuponJson=c=>{const p=S.pubs.find(x=>x.id===c.pub)||{};return {codigo:c.codigo,titulo:p.titulo,antes:p.antes,ahora:p.ahora,creado:p.creado,vence:p.vence,usado:c.usado,vencido:false,negocio:NEG[p.codigo]};};
let n=100;const nuevoId=()=>'n'+(++n);
const err=c=>{throw new Error(c);};

export async function demoApi(nombre,a={}){
  await new Promise(r=>setTimeout(r,120));
  const Y=yo();
  switch(nombre){
    case 'qh_comunidad_yo':return {...tarjeta(Y),activa:Y.activa,acepto:Y.acepto,con_ubicacion:Y.con_ubicacion,
      pendientes:S.conex.filter(c=>c.para===YO&&c.estado==='pendiente').length,sin_leer:1};
    case 'qh_comunidad_guardar':{
      const p=a.p||{};
      if(p.usuario!==undefined){const u=String(p.usuario).replace(/^@/,'').toLowerCase();
        if(!/^[a-z0-9._]{3,24}$/.test(u))err('USUARIO');if(gente.some(g=>g.usuario===u))err('USUARIO_TOMADO');Y.usuario=u;}
      if(p.activa&&!Y.acepto&&!p.acepto)err('REGLAS');
      for(const k of ['bio','zona','instagram'])if(k in p)Y[k]=p[k];
      if('idiomas' in p)Y.idiomas=p.idiomas;if('activa' in p)Y.activa=p.activa;if(p.acepto)Y.acepto=true;if('lat' in p)Y.con_ubicacion=p.lat!=null;
      return demoApi('qh_comunidad_yo');}
    case 'qh_usuario_libre':{const u=String(a.p_usuario||'').replace(/^@/,'').toLowerCase();const v=/^[a-z0-9._]{3,24}$/.test(u);return {valido:v,libre:v&&!gente.some(g=>g.usuario===u)};}
    case 'qh_historias_ver':{
      const grupos=new Map();
      for(const h of S.posts.filter(h=>h.tipo==='historia'&&!S.bloqueados.has(h.autor)).sort((x,y)=>x.creado.localeCompare(y.creado))){
        if(!grupos.has(h.autor))grupos.set(h.autor,[]);grupos.get(h.autor).push({id:h.id,path:h.path,texto:h.texto,creado:h.creado,vistas:h.autor===YO?14:null});}
      return [...grupos].map(([id,items])=>({autor:tarjeta(persona(id)),items})).sort((x,y)=>(y.autor.yo-x.autor.yo));}
    case 'qh_mis_historias':return S.posts.filter(h=>h.autor===YO).map(h=>({...h,vistas:7}));
    case 'qh_historia_crear':case 'qh_post_crear':{const h={id:nuevoId(),autor:YO,tipo:nombre==='qh_post_crear'?'post':'historia',path:a.p_path,texto:a.p_texto,creado:new Date().toISOString()};S.posts.push(h);return {id:h.id};}
    case 'qh_historia_borrar':S.posts=S.posts.filter(h=>h.id!==a.p_id);return {ok:true};
    case 'qh_historia_vista':case 'qh_publicacion_vista':return null;
    case 'qh_feed':{
      const pubs=S.pubs.filter(p=>p.tipo!=='historia').map(p=>({clase:'pub',sigo:S.sigo.has(p.codigo),negocio:NEG[p.codigo],...pubJson(p),...social(p.id)}));
      const posts=S.posts.filter(h=>h.tipo==='post'&&!S.bloqueados.has(h.autor)).map(h=>({clase:'post',id:h.id,path:h.path,texto:h.texto,creado:h.creado,sigo:S.sigo.has(h.autor),autor:autor(h.autor),...social(h.id)}));
      return [...pubs,...posts].sort((x,y)=>y.creado.localeCompare(x.creado));}
    case 'qh_comunidad_cerca':return visibles().map(tarjeta).sort((x,y)=>(x.cerca??999)-(y.cerca??999));
    case 'qh_comunidad_buscar':{
      const q=String(a.p_q||'').trim(),arroba=q.startsWith('@'),u=q.replace(/^@+/,'').toLowerCase(),pal=plano(q.replace(/^@+/,'')).split(/\s+/).filter(Boolean);
      return visibles().filter(p=>(u.length>=2&&p.usuario.startsWith(u))||(!arroba&&pal.length&&pal.every(w=>plano(p.nombre+' '+(p.id.endsWith('5')||p.id.endsWith('6')?'Bonilla':'')).includes(w))))
        .map(p=>({...tarjeta(p),comunes:p.id.endsWith('5')?2:0})).sort((x,y)=>(y.usuario===u)-(x.usuario===u)||(y.comunes-x.comunes));}
    case 'qh_comunidad_ver':{const p=persona(a.p_id);if(!p||S.bloqueados.has(p.id))err('NO_EXISTE');return tarjeta(p);}
    case 'qh_comunidad_por_usuario':{const u=String(a.p_usuario).replace(/^@/,'');const p=u===Y.usuario?Y:gente.find(g=>g.usuario===u);if(!p)err('NO_EXISTE');return tarjeta(p);}
    case 'qh_persona_posts':{const id=a.p_id;return {seguidores:id===YO?12:48+(S.sigo.has(id)?1:0),siguiendo:id===YO?S.sigo.size:31,sigo:S.sigo.has(id),
      posts:S.posts.filter(h=>h.autor===id&&h.tipo==='post').sort((x,y)=>y.creado.localeCompare(x.creado)).map(h=>({id:h.id,path:h.path,texto:h.texto,creado:h.creado,...social(h.id)}))};}
    case 'qh_seguir':{const k=a.p_negocio||a.p_persona;a.p_seguir?S.sigo.add(k):S.sigo.delete(k);
      return {sigo:a.p_seguir,seguidores:a.p_negocio?(S.seguidores[k]||0)+(a.p_seguir?1:0):48+(a.p_seguir?1:0)};}
    case 'qh_siguiendo':return {negocios:Object.values(NEG).filter(n=>S.sigo.has(n.codigo)),personas:gente.filter(g=>S.sigo.has(g.id)).map(tarjeta)};
    case 'qh_conexion_pedir':S.conex.push({id:nuevoId(),de:YO,para:a.p_para,estado:'pendiente',mensaje:a.p_mensaje});return {ok:true};
    case 'qh_conexion_responder':{const c=S.conex.find(c=>c.id===a.p_id);if(c)c.estado=a.p_aceptar?'aceptada':'rechazada';return {ok:true};}
    case 'qh_conexion_quitar':S.conex=S.conex.filter(c=>c.id!==a.p_id);return {ok:true};
    case 'qh_conexiones_mias':{
      const otro=c=>persona(c.de===YO?c.para:c.de);
      return {recibidas:S.conex.filter(c=>c.para===YO&&c.estado==='pendiente').map(c=>({...tarjeta(otro(c)),mensaje:c.mensaje,creado:hace(30)})),
        enviadas:S.conex.filter(c=>c.de===YO&&c.estado==='pendiente').map(c=>tarjeta(otro(c))),
        amigos:S.conex.filter(c=>c.estado==='aceptada').map(c=>{const m=(S.mensajes[c.id]||[]).at(-1);return {...tarjeta(otro(c)),ultimo:m?{texto:m.texto,creado:m.creado,mio:m.de===YO}:null,sin_leer:m&&m.de!==YO&&!m.leido?1:0};})};}
    case 'qh_mensajes_leer':{const l=S.mensajes[a.p_conexion]||[];l.forEach(m=>{if(m.de!==YO)m.leido=true;});return l.filter(m=>m.id>(a.p_desde||0)).map(m=>({id:m.id,texto:m.texto,creado:m.creado,mio:m.de===YO,leido:true}));}
    case 'qh_mensaje_enviar':{const l=S.mensajes[a.p_conexion]||=[];const m={id:(l.at(-1)?.id||0)+1,de:YO,texto:a.p_texto,creado:new Date().toISOString()};l.push(m);return {id:m.id};}
    case 'qh_megusta':a.p_si?S.mios.add(a.p_id):S.mios.delete(a.p_id);return social(a.p_id);
    case 'qh_comentarios_ver':return (S.comentarios[a.p_id]||[]).map(c=>({...c,mio:c.autor===YO,negocio:!!c.negocio,autor:autor(c.autor)}));
    case 'qh_comentar':{const c={id:nuevoId(),autor:YO,texto:a.p_texto,creado:new Date().toISOString()};(S.comentarios[a.p_id]||=[]).push(c);return {...c,mio:true,negocio:false,autor:autor(YO)};}
    case 'qh_comentario_borrar':for(const k in S.comentarios)S.comentarios[k]=S.comentarios[k].filter(c=>c.id!==a.p_id);return {ok:true};
    case 'qh_negocio_publicaciones':return S.pubs.filter(p=>p.codigo===a.p_codigo).sort((x,y)=>(y.tipo==='historia')-(x.tipo==='historia')||y.creado.localeCompare(x.creado)).map(p=>({...pubJson(p),...social(p.id)}));
    case 'qh_publico_novedades':return S.pubs.filter(p=>p.tipo!=='historia').sort((x,y)=>y.creado.localeCompare(x.creado)).map(p=>({...pubJson(p),negocio:NEG[p.codigo]}));
    case 'qh_resenas_ver':if(!NEG[a.p_codigo])return {promedio:null,total:0,por_estrella:{},seguidores:0,sigo:false,soy_duenio:false,mia:null,lista:[]};return resenas(a.p_codigo);
    case 'qh_resena_guardar':{if(S.duenio.has(a.p_codigo))err('PROPIO');const l=S.resenas[a.p_codigo]||=[];const r=l.find(x=>x.autor===YO);
      if(r)Object.assign(r,{estrellas:a.p_estrellas,texto:a.p_texto,editado:new Date().toISOString()});else l.push({id:nuevoId(),autor:YO,estrellas:a.p_estrellas,texto:a.p_texto,creado:new Date().toISOString()});return resenas(a.p_codigo);}
    case 'qh_resena_borrar':S.resenas[a.p_codigo]=(S.resenas[a.p_codigo]||[]).filter(r=>r.autor!==YO);return resenas(a.p_codigo);
    case 'qh_resena_responder':{for(const k in S.resenas){const r=S.resenas[k].find(x=>x.id===a.p_id);if(r){r.respuesta=a.p_texto;r.respuesta_fecha=new Date().toISOString();return resenas(k);}}err('NO_EXISTE');}
    case 'qh_cupon_tomar':{const p=S.pubs.find(x=>x.id===a.p_publicacion&&x.tipo==='oferta');if(!p)err('TERMINO');if(S.duenio.has(p.codigo))err('PROPIO');
      let c=CUPONES.find(x=>x.pub===p.id&&x.de===YO);if(!c)CUPONES.unshift(c={pub:p.id,de:YO,codigo:'QHDEM'+(222+CUPONES.length),usado:null});return cuponJson(c);}
    case 'qh_mis_cupones':return CUPONES.filter(c=>c.de===YO).map(cuponJson);
    case 'qh_cupon_cobrar':{const c=CUPONES.find(x=>x.codigo===String(a.p_codigo).toUpperCase().replace(/[^A-Z0-9]/g,'')&&S.duenio.has(S.pubs.find(p=>p.id===x.pub)?.codigo));if(!c)err('NO_EXISTE');
      if(a.p_usar){if(c.usado)err('YA_USADO');c.usado=new Date().toISOString();}return {...cuponJson(c),cliente:'Kenji'};}
    case 'qh_cupones_negocio':{const l=CUPONES.filter(c=>S.pubs.find(p=>p.id===c.pub)?.codigo===a.p_codigo);return {pedidos:l.length,usados:l.filter(c=>c.usado).length};}
    case 'qh_mis_negocios':return [...S.duenio].map(c=>({...NEG[c],estado:'publicado',activas:S.pubs.filter(p=>p.codigo===c).length}));
    case 'qh_negocio_mis_publicaciones':return S.pubs.filter(p=>p.codigo===a.p_codigo).map(p=>({...pubJson(p),vistas:37,...social(p.id)}));
    case 'qh_negocio_publicar':{const p=a.p;const v=p.tipo==='historia'?dias(1):p.tipo==='nota'?dias(30):(p.vence?new Date(p.vence+'T23:59:59').toISOString():dias(7));
      const r={id:nuevoId(),codigo:a.p_codigo,tipo:p.tipo,path:p.path||null,titulo:p.titulo,texto:p.texto,antes:Number(p.antes)||null,ahora:Number(p.ahora)||null,creado:new Date().toISOString(),vence:v};S.pubs.push(r);return pubJson(r);}
    case 'qh_negocio_publicacion_borrar':S.pubs=S.pubs.filter(p=>p.id!==a.p_id);return {ok:true};
    case 'qh_notificaciones':{
      const nueva=f=>!S.notifVistas||f>S.notifVistas;
      const l=[
        {tipo:'solicitud',fecha:hace(30),quien:autor(gente[2].id)},
        {tipo:'megusta_post',fecha:hace(48),quien:autor(gente[1].id),objeto:'post',ref:'x3',foto:FOTO.salpicon},
        {tipo:'comentario_post',fecha:hace(95),quien:autor(gente[0].id),objeto:'post',ref:'x3',texto:'Qué buen plan, ¿cuándo es el próximo?',foto:FOTO.salpicon},
        {tipo:'seguidor',fecha:hace(240),quien:autor(gente[3].id)},
        {tipo:'resena',fecha:hace(1600),quien:autor(gente[1].id),objeto:'negocio',ref:'QH-MED-0004',texto:'5|Gran café y vista'},
        {tipo:'seguidor_negocio',fecha:hace(3000),quien:autor(gente[0].id),objeto:'negocio',ref:'QH-MED-0004',texto:'Café Mirador Once'},
        {tipo:'aceptada',fecha:hace(5000),quien:autor(gente[0].id)}
      ].map(x=>({...x,nueva:nueva(x.fecha)}));
      return {lista:l,sin_ver:l.filter(x=>x.nueva).length,mensajes:1};}
    case 'qh_notificaciones_vistas':S.notifVistas=new Date().toISOString();return {ok:true};
    case 'qh_post_editar':{const h=S.posts.find(x=>x.id===a.p_id&&x.autor===YO);if(!h)err('NO_EXISTE');h.texto=a.p_texto;return {id:h.id,texto:h.texto};}
    case 'qh_negocio_publicacion_editar':{const r=S.pubs.find(x=>x.id===a.p_id);if(!r)err('NO_EXISTE');Object.assign(r,{titulo:a.p.titulo??r.titulo,texto:a.p.texto??r.texto,antes:a.p.antes?+a.p.antes:r.antes,ahora:a.p.ahora?+a.p.ahora:r.ahora});return pubJson(r);}
    case 'qh_bloquear':S.bloqueados.add(a.p_id);return {ok:true};
    case 'qh_reportar':return {ok:true};
  }
  err('fallo');
}
