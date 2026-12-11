// Esquema en español. Las claves se mantienen estables al traducir la interfaz.
const campo = (id, label, type = 'text', props = {}) => ({id, label, type, ...props});
const obligatorio = (id, label, type, props) => campo(id, label, type, {...props, required: true});
const opciones = (id, label, values, required = false) => campo(id, label, 'select', {values, required});
const varios = (id, label, values, required = false) => campo(id, label, 'multi', {values, required});
const numero = (id, label, min = 0, max, required = false) => campo(id, label, 'number', {min, max, required});
const siNo = (id, label) => opciones(id, label, ['Sí','No']);
const texto = (id, label) => campo(id, label, 'textarea');
export const DIAS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
export const ESTADOS = ['borrador','registrado','verificado','publicado','descartado'];
export const TXT = {
  es: {
    pasos: ['Tipo de negocio','El negocio','Dueño y contacto','Ubicación','Horarios','Oferta y catálogo','Pagos y condiciones','Fotos y redes','Documentos privados','Acuerdo y firma','Revisar registro'],
    ayudas: ['Elige la actividad principal del negocio.','Así aparecerá en Quest Hub.','Datos para coordinar la preinscripción.','Indica dónde encontrar el negocio.','Define cuándo atienden al público.','Describe lo que podrá encontrar el visitante.','Indica cómo puede pagar el visitante.','Elige la imagen que presentará el negocio.','Agrega los soportes que el dueño quiera compartir.','Revisa el acuerdo junto con el dueño.','Confirma los datos con el dueño antes de terminar.'],
    entrar:'Entrar a mi registro', nuevo:'Registrar negocio', guardar:'Guardar borrador', continuar:'Continuar', volver:'Volver', opcional:'opcional',
    acuerdo:'La preinscripción es gratis. Quest Hub publicará el negocio al lanzar el marketplace. Antes de publicarlo, confirmaremos contigo las condiciones comerciales. Puedes retirarte cuando quieras.',
    privacidad:'Autorizo a QuestHub Worldwide a recolectar y usar mis datos de identificación y contacto, la firma y los soportes que decida entregar para verificar el negocio, gestionar esta preinscripción y contactarme sobre su publicación. Autorizo mostrar al público la información comercial y las fotos del negocio una vez confirmadas las condiciones. La firma, los documentos del representante y las notas internas son de acceso restringido. Puedo conocer, actualizar y rectificar mis datos, pedir prueba de esta autorización, consultar el uso que se les ha dado y solicitar la revocación o supresión cuando proceda. Puedo presentar mi solicitud al agente de Quest Hub que recibe esta ficha y presentar una queja ante la Superintendencia de Industria y Comercio conforme a la Ley 1581 de 2012.',
    autorizo:'Autorizo el tratamiento de mis datos personales según la Ley 1581 de 2012.',
    whatsapp:'Acepto recibir comunicaciones por WhatsApp.', privado:'Solo se abren mediante un enlace temporal solicitado por un agente.',
    categorias: {
      restaurante:'Restaurante / comida', bar:'Bar / discoteca / café', hotel:'Hotel / hostal', alojamiento:'Alojamiento tipo Airbnb',
      tours:'Tours y experiencias', transporte:'Transporte y logística', renta:'Renta de moto / carro', estetica:'Estética, spa y cirugía',
      salud:'Salud y bienestar', seguridad:'Seguridad y asistencia personal', traduccion:'Traducción / asistencia bilingüe',
      asesoria:'Asesoría empresarial / entrada al mercado', digital:'Soluciones digitales e IA', tienda:'Tienda / comercio', otro:'Otro'
    }
  }
};
export const T = TXT.es;
export const CATEGORIAS = T.categorias;
export const COBERTURA = ['traduccion','transporte','digital'];
export const FOTOS = {logo:'Logo',fachada:'Fachada',interior:'Interior',productos:'Productos o servicios',equipo:'Equipo'};
export const DOCS = {rut:'RUT',camara:'Cámara de Comercio',cedula:'Cédula del representante',rnt:'RNT',sanitario:'Registro o concepto sanitario',licencias:'Licencias especiales'};
export const campos = {
  negocio: [obligatorio('nombre_comercial','Nombre comercial'),campo('razon_social','Razón social'),opciones('persona','Tipo de titular',['Persona natural','Persona jurídica'],true),obligatorio('identificacion','NIT o cédula del titular','text',{inputmode:'numeric'}),numero('inicio','Año de inicio',1800,new Date().getFullYear()),numero('sedes','Número de sedes',1),obligatorio('corta','Descripción corta','textarea',{maxLength:160}),texto('larga','Descripción larga'),texto('especial','¿Qué lo hace especial?'),texto('ingles','Descripción en inglés'),campo('traducir','La traduce QuestHub después','check')],
  contacto:[obligatorio('nombre','Nombre del dueño o representante'),obligatorio('cedula','Cédula del representante','text',{inputmode:'numeric'}),obligatorio('cargo','Cargo'),obligatorio('whatsapp','Celular con WhatsApp','tel'),obligatorio('correo','Correo electrónico','email'),campo('otro','El contacto operativo es otra persona','check'),...['nombre','celular','cargo'].map((k,i)=>obligatorio('operativo_'+k,['Nombre del contacto operativo','Celular del contacto operativo','Cargo del contacto operativo'][i],i===1?'tel':'text',{when:d=>d.contacto.otro})),campo('local','Teléfono del local','tel'),varios('idiomas','Idiomas del personal',['Español','Inglés','Francés','Portugués','Otro']),campo('otro_idioma','Otro idioma','text',{when:d=>d.contacto.idiomas?.includes('Otro'),required:true})],
  ubicacion:[obligatorio('pais','País'),obligatorio('departamento','Departamento'),obligatorio('ciudad','Ciudad base'),obligatorio('direccion','Dirección','text',{when:d=>!d.ubicacion.cobertura}),campo('complemento','Local, piso o complemento','text',{when:d=>!d.ubicacion.cobertura}),campo('barrio','Barrio o zona','text',{when:d=>!d.ubicacion.cobertura}),campo('nacional','Todo el país','check',{when:d=>d.ubicacion.cobertura}),obligatorio('ciudades','Ciudades que cubre','text',{when:d=>d.ubicacion.cobertura&&!d.ubicacion.nacional}),campo('domicilio','Atiende a domicilio','check',{when:d=>d.ubicacion.cobertura}),campo('maps','Enlace de Google Maps','url'),texto('referencias','Referencias para llegar'),{...opciones('parqueadero','Parqueadero',['Sí','No','Cercano']),when:d=>!d.ubicacion.cobertura},{...siNo('accesible','Accesible en silla de ruedas'),when:d=>!d.ubicacion.cobertura}],
  pagos:[varios('medios','Medios de pago',['Efectivo','Tarjeta','Nequi','Daviplata','Transferencia','PSE','QR','Dólares','Otro'],true),obligatorio('otro','Otro medio','text',{when:d=>d.pagos.medios?.includes('Otro')}),siNo('factura','Emite factura electrónica'),siNo('extranjeros','Acepta pagos de extranjeros'),texto('beneficio','Beneficio para clientes Quest Hub')],
  redes:[campo('instagram','Instagram'),campo('facebook','Facebook'),campo('tiktok','TikTok'),campo('web','Sitio web','url'),campo('maps','Google Maps','url'),numero('calificacion','Calificación en Google',0,5,false)].map(f=>f.id==='calificacion'?{...f,step:0.1}:f),
  acuerdo:[obligatorio('firmante','Nombre de quien firma'),opciones('interes','Interés del negocio',['Alto','Medio','Bajo']),texto('siguiente','Siguiente paso'),campo('fecha_seguimiento','Próxima fecha','date')]
};
const amenidades = varios('amenidades','Amenidades',['Wifi','Piscina','Aire acondicionado','Parqueadero','Gimnasio','Lavandería','Traslado al aeropuerto']);
const comida = [varios('cocinas','Tipos de cocina',['Colombiana','Internacional','Italiana','Asiática','Mexicana','Vegetariana','Café y repostería','Otra']),opciones('rango','Precio por persona',['$ · hasta 25.000 COP','$$ · 25.001 a 50.000 COP','$$$ · 50.001 a 100.000 COP','$$$$ · más de 100.000 COP']),varios('servicios','Modalidades',['Servicio en mesa','Para llevar','Domicilio propio']),varios('plataformas','Plataformas',['Rappi','iFood','DiDi Food','Otra']),campo('otra_plataforma','Otra plataforma'),numero('preparacion','Preparación promedio (minutos)'),varios('opciones','Opciones y ambiente',['Vegetarianas','Veganas','Sin gluten','Admite mascotas','Reservas','Música en vivo','Menú en inglés']),numero('mesas','Capacidad de mesas')];
const bienestar = [texto('servicios','Servicios, precios desde (COP) y profesionales'),opciones('habilitacion','Habilitación de la Secretaría de Salud',['Sí','No','En trámite'])];
const generales = [texto('servicios','Servicios y precios desde (COP)')];
export const OFERTA = {
  restaurante:comida, bar:comida,
  hotel:[campo('rnt','Registro Nacional de Turismo (RNT)'),numero('estrellas','Estrellas',0,5),numero('habitaciones','Número de habitaciones',1),campo('tipos','Tipos de habitación'),numero('capacidad','Capacidad de huéspedes',1),numero('noche','Precio por noche desde (COP)'),campo('entrada','Hora de check-in','time'),campo('salida','Hora de check-out','time'),siNo('desayuno','Desayuno incluido'),amenidades,texto('cancelacion','Política de cancelación'),texto('mascotas','Política de mascotas'),campo('anuncio','Enlace de Booking o Airbnb','url')],
  alojamiento:[opciones('propiedad','Tipo de propiedad',['Apartamento','Casa','Finca','Habitación','Otra']),...['Habitaciones','Camas','Baños','Huéspedes máximos','Precio por noche (COP)','Precio por mes (COP)','Estancia mínima (noches)'].map((v,i)=>numero(['habitaciones','camas','banos','huespedes','noche','mes','minimo'][i],v)),amenidades,texto('normas','Normas de la casa'),campo('rnt','RNT'),campo('anuncio','Enlace del anuncio actual','url'),siNo('fotos360','Tiene fotos 360 para recorrido virtual')],
  tours:[campo('nombre','Nombre del tour'),campo('duracion','Duración'),campo('encuentro','Punto de encuentro'),texto('incluye','Qué incluye'),texto('excluye','Qué no incluye'),campo('idiomas','Idiomas del guía'),numero('minimo','Cupos mínimos',1),numero('maximo','Cupos máximos',1),numero('precio','Precio por persona (COP)'),opciones('dificultad','Dificultad',['Baja','Media','Alta']),campo('edades','Edades permitidas'),campo('licencia','RNT o tarjeta profesional del guía'),varios('dias','Días de operación',DIAS)],
  transporte:[texto('vehiculos','Tipos de vehículos y capacidad'),varios('servicios','Servicios',['Aeropuerto','Por horas','Intermunicipal','Carga']),texto('tarifas','Tarifas base (COP)'),siNo('bilingue','Conductor bilingüe'),siNo('habilitacion','Habilitación al día'),siNo('soat','SOAT al día')],
  renta:[texto('flota','Flota por vehículo (tipo, marca, modelo, año y COP por día)'),texto('requisitos','Requisitos de licencia, edad mínima y pasaporte'),numero('deposito','Depósito (COP)'),siNo('seguro','Seguro incluido'),siNo('domicilio','Entrega a domicilio')],
  estetica:bienestar,salud:bienestar,seguridad:[campo('servicio','Tipo de servicio'),siNo('licencia','Licencia de la Supervigilancia')],
  traduccion:[campo('idiomas','Idiomas'),siNo('oficial','Traducción oficial'),varios('modalidad','Interpretación',['Presencial','Virtual']),numero('hora','Tarifa por hora (COP)'),numero('pagina','Tarifa por página (COP)')],
  asesoria:generales,digital:generales,tienda:generales,otro:generales
};
export function datosNuevos(){
  return {tipo:{},negocio:{},contacto:{whatsapp:'+57 ',idiomas:['Español']},ubicacion:{pais:'Colombia'},horarios:{dias:DIAS.map(()=>({modo:'Horario',abre:'09:00',cierra:'18:00'})),festivos:'Igual'},oferta:{},catalogo:{secciones:[],items:[]},pagos:{},fotos:{archivos:[],portada:''},redes:{},documentos:[],acuerdo:{}};
}
