// MUNDO NUEVO · datos reales tomados de su web, sus QR y su motor de reservas (30-dic-2026).
// Textos en [español, inglés, francés]. Lo marcado "EJEMPLO" se confirma con ellos.
(function(){
const t=(es,en,fr)=>({es,en,fr});
const CUARTOS=[
 ['colibri','c7k2','Colibrí',t('Suite','Suite','Suite'),t('Sobre el edificio principal, con terraza y vista a los jardines.','Above the main building, with a terrace over the gardens.','Au-dessus du bâtiment principal, avec terrasse sur les jardins.'),650000],
 ['angelita','a4m9','Angelita',t('Suite','Suite','Suite'),t('Pequeña y luminosa, con terraza frente a los jardines.','Small and bright, with a terrace facing the gardens.','Petite et lumineuse, avec terrasse face aux jardins.'),650000],
 ['guacamaya','g3w8','Guacamaya',t('Suite','Suite','Suite'),t('Amplia, con vestidor y baño abierto a la naturaleza.','Spacious, with a dressing room and a bathroom open to nature.','Spacieuse, avec dressing et salle de bain ouverte sur la nature.'),1100000],
 ['armadillo','r6t1','Armadillo',t('Suite','Suite','Suite'),t('Entrada privada y vista a la Sierra.','Private entrance and Sierra views.','Entrée privée et vue sur la Sierra.'),1100000],
 ['caracoli','k8p5','Caracolí',t('Suite','Suite','Suite'),t('Ducha abierta a la naturaleza y vista a la selva.','Shower open to nature and jungle views.','Douche ouverte sur la nature et vue sur la jungle.'),650000],
 ['coral','x2d7','Coral',t('Suite','Suite','Suite'),t('En la antigua finca, con vista a los jardines.','In the old farmhouse, overlooking the gardens.','Dans l’ancienne finca, avec vue sur les jardins.'),650000],
 ['mantis','m5q3','Mantis',t('Habitación','Room','Chambre'),t('La Sierra se ve desde la ducha.','The Sierra seen from the shower.','La Sierra se voit depuis la douche.'),420000],
 ['oropendula','o9h4','Oropéndola',t('Habitación','Room','Chambre'),t('Muy bella vista a la Sierra desde la ducha.','A beautiful Sierra view from the shower.','Très belle vue sur la Sierra depuis la douche.'),650000],
 ['pluma','p1v6','Pluma',t('Habitación','Room','Chambre'),t('En la esquina sur, con vista a la Sierra y los jardines.','On the south corner, overlooking the Sierra and the gardens.','À l’angle sud, avec vue sur la Sierra et les jardins.'),650000],
 ['moringa','n4b8','Moringa',t('Suite','Suite','Suite'),t('Cuarto y ducha abiertos a la selva.','Bedroom and shower open to the jungle.','Chambre et douche ouvertes sur la jungle.'),650000],
 ['zehura','z7c2','Zehura',t('Habitación','Room','Chambre'),t('La más fresca en los días de calor.','The coolest on warm days.','La plus fraîche en saison chaude.'),420000],
 ['chicharra','h3s9','Chicharra',t('Habitación','Room','Chambre'),t('En el corazón de la antigua finca.','In the heart of the old farmhouse.','Au cœur de l’ancienne finca.'),420000],
 ['jaguar','j8n5','Casa Jaguar',t('Casa de lujo','Luxury house','Maison de luxe'),t('Vista a las montañas de la Sierra Nevada.','Views of the Sierra Nevada mountains.','Vue sur les montagnes de la Sierra Nevada.'),1300000],
 ['flor','f2l6','Casa Flor',t('Casa de lujo','Luxury house','Maison de luxe'),t('Dos cuartos, dos baños y salón frente a la Sierra.','Two bedrooms, two bathrooms and a lounge facing the Sierra.','Deux chambres, deux salles de bain et un salon face à la Sierra.'),1700000],
 ['mariposa','i6y1','Casa Mariposa',t('Casa de lujo','Luxury house','Maison de luxe'),t('Abierta a la Sierra, la más cercana a la piscina.','Open to the Sierra, the closest to the pool.','Ouverte sur la Sierra, la plus proche de la piscine.'),1500000],
 ['mundo-alto','u5g3','Mundo Alto',t('Casa','House','Maison'),t('Finca restaurada, a 8 minutos a pie del lodge.','A restored farmhouse, an 8-minute walk from the lodge.','Une ferme restaurée, à 8 minutes à pied du lodge.'),4700000],
 ['tucan','t9e4','Tucán',t('Dormitorio','Dorm','Dortoir'),t('Sobre el comedor, con casillero en cada cama.','Above the dining room, with a locker for each bed.','Au-dessus de la salle à manger, casier pour chaque lit.'),120000],
 ['candelaria','d1r7','Candelaria',t('Dormitorio','Dorm','Dortoir'),t('Cuatro camas en la antigua finca, con casilleros.','Four beds in the old farmhouse, with lockers.','Quatre lits dans l’ancienne finca, avec casiers.'),170000],
].map(([id,k,nombre,tipo,frase,tarifa])=>({id,k,nombre,tipo,frase,tarifa}));
// Tarifa por noche, capacidad y número de cuarto tomados de su motor de reservas (noche del 18-ene-2027).
// Los cuartos que ese día no salían en el motor quedan sin tarifa publicada: 'tarifa' ahí es solo un EJEMPLO para la cuenta.
const MOTOR={candelaria:[170000,4,28341],tucan:[120000,7,125494],oropendula:[1100000,4,28350],coral:[1100000,3,31415],mantis:[420000,2,671736],pluma:[650000,2,125495],armadillo:[1200000,4,264321],guacamaya:[650000,2,64676],mariposa:[1500000,3,172821],flor:[1700000,5,572075],jaguar:[1300000,4,572077],'mundo-alto':[4700000,10,259470]};
const FOTOS={angelita:6,armadillo:6,candelaria:3,caracoli:5,chicharra:2,colibri:3,coral:7,flor:6,guacamaya:2,jaguar:5,mantis:3,mariposa:6,moringa:4,oropendula:5,pluma:6,tucan:3,zehura:4,'mundo-alto':6};
for(const c of CUARTOS){const m=MOTOR[c.id];c.fotos=FOTOS[c.id];c.cupo=m?m[1]:2;c.publicada=!!m;c.motor=m?m[2]:null;c.porCama=c.id==='tucan'||c.id==='candelaria';if(m)c.tarifa=m[0];}
const MOTOR_URL='https://hotels.cloudbeds.com/reservation/1Fny8Z';

const COMIDAS=[ // precios: motor de reservas, el dato más reciente. corte = hora límite para avisar: EJEMPLO
 {id:'desayuno',nombre:t('Desayuno','Breakfast','Petit déjeuner'),horario:'7:30–9:00',abre:7.5,cierra:9,veg:28000,carne:null,corte:20,diaAntes:true},
 {id:'almuerzo',nombre:t('Almuerzo','Lunch','Déjeuner'),horario:'13:00',abre:13,cierra:14.5,veg:40000,carne:50000,corte:10},
 {id:'cena',nombre:t('Cena','Dinner','Dîner'),horario:'19:00',abre:19,cierra:21,veg:50000,carne:60000,corte:15},
];
const MENU={ // platos que ellos mismos listan en su QR de cocina; el menú de cada día es EJEMPLO
 desayuno:t('Desayuno de la finca con café de Mundo Nuevo','Farm breakfast with Mundo Nuevo coffee','Petit déjeuner de la ferme et café de Mundo Nuevo'),
 almuerzo:t('Tabulé de coliflor con papas de la casa','Cauliflower tabbouleh with house potatoes','Taboulé de chou-fleur et pommes de terre maison'),
 cena:t('Crema de espinaca con ñoquis y mousse de plátano','Spinach cream with gnocchi and banana mousse','Crème d’épinards aux gnocchis et mousse de banane'),
};
const ALERGIAS=[['vegano',t('Vegano','Vegan','Végétalien')],['gluten',t('Sin gluten','Gluten-free','Sans gluten')],['lactosa',t('Sin lactosa','Lactose-free','Sans lactose')],['nueces',t('Sin nueces','No nuts','Sans fruits à coque')],['mani',t('Sin maní','No peanuts','Sans arachides')],['huevo',t('Sin huevo','No egg','Sans œuf')]].map(([id,nombre])=>({id,nombre}));

const BAR=[ // carta del bar de la piscina
 ['pina','coctel',t('Piña colada','Piña colada','Piña colada'),25000],['mojito','coctel',t('Mojito','Mojito','Mojito'),25000],['cuba','coctel',t('Cuba libre','Cuba libre','Cuba libre'),25000],['especial','coctel',t('Mundo Nuevo Especial de jengibre','Mundo Nuevo Ginger Special','Mundo Nuevo Spécial gingembre'),25000],['gin','coctel',t('Gin tonic','Gin and tonic','Gin tonic'),25000],['ron','coctel',t('Shot de ron','Rum shot','Shot de rhum'),15000],
 ['aguila','cerveza',t('Águila','Águila beer','Bière Águila'),7000],['club','cerveza',t('Club Colombia','Club Colombia beer','Bière Club Colombia'),9000],['michelada','cerveza',t('Michelada','Michelada','Michelada'),10000],['kombucha','cerveza',t('Kombucha','Kombucha','Kombucha'),15000],
 ['copa','vino',t('Copa de vino','Glass of wine','Verre de vin'),20000],['botella','vino',t('Botella de vino','Bottle of wine','Bouteille de vin'),80000],
 ['jugo','suave',t('Jugo de fruta del día','Fruit juice of the day','Jus de fruit du jour'),10000],['coco','suave',t('Limonada de coco','Coconut lemonade','Limonade de coco'),20000],['cafe','suave',t('Café de la finca o té','Farm coffee or tea','Café de la ferme ou thé'),6000],['agua','suave',t('Agua o Coca-Cola','Water or Coke','Eau ou Coca'),7000],
 ['queso','picar',t('Plato de queso y aceitunas','Cheese and olive plate','Assiette de fromage et olives'),25000],['pinaplato','picar',t('Plato de piña','Pineapple plate','Assiette d’ananas'),25000],['tostada','picar',t('Tostada con queso','Cheese toast','Toast au fromage'),25000],['pistachos','picar',t('Pistachos','Pistachios','Pistaches'),15000],
].map(([id,grupo,nombre,precio])=>({id,grupo,nombre,precio}));
const GRUPOS_BAR=[['coctel',t('Cócteles','Cocktails','Cocktails')],['cerveza',t('Cervezas y kombucha','Beers and kombucha','Bières et kombucha')],['vino',t('Vinos','Wines','Vins')],['suave',t('Sin alcohol','Alcohol-free','Sans alcool')],['picar',t('Para picar','Snacks','À grignoter')]].map(([id,nombre])=>({id,nombre}));
const LUGARES=[['piscina',t('Piscina','Pool','Piscine')],['terraza',t('Comedor','Dining room','Salle à manger')],['punta',t('La Punta','La Punta','La Punta')],['cuarto',t('Mi cuarto','My room','Ma chambre')]].map(([id,nombre])=>({id,nombre}));

// precio: por persona, o {solo, grupo}. modo: 'libre' (solo informar) o 'reserva'
const ACTIVIDADES=[
 {id:'atardecer',modo:'libre',nombre:t('Atardecer en La Punta','Sunset at La Punta','Coucher de soleil à La Punta'),cuando:'17:30',dura:'1 h',precio:0,texto:t('La Sierra a un lado y el mar Caribe al otro, desde nuestra pequeña ciudad perdida.','The Sierra on one side and the Caribbean on the other, from our own little lost city.','La Sierra d’un côté et la mer des Caraïbes de l’autre, depuis notre petite cité perdue.')},
 {id:'aves',modo:'reserva',nombre:t('Observación de aves','Birdwatching','Observation des oiseaux'),cuando:'6:00',horas:['6:00'],dura:'2 h',precio:{solo:100000,grupo:80000},texto:t('Más de 170 especies viven en la reserva. Al menos 20 lo esperan antes del desayuno.','More than 170 species live in the reserve. At least 20 await you before breakfast.','Plus de 170 espèces vivent dans la réserve. Au moins 20 vous attendent avant le petit déjeuner.')},
 {id:'masaje',modo:'reserva',nombre:t('Masaje con Melissa','Massage with Melissa','Massage avec Melissa'),cuando:t('Con reserva','By request','Sur réservation'),horas:['10:00','11:30','15:00','16:30'],dura:'1–2 h',precio:180000,desde:true,texto:t('Intuitivo, aromaterapia, piedras calientes o chakras, con la música de la naturaleza.','Intuitive, aromatherapy, hot stones or chakras, to the music of nature.','Intuitif, aromathérapie, pierres chaudes ou chakras, au son de la nature.')},
 {id:'caminata',modo:'reserva',nombre:t('Caminata, cacao y cascada con Bryan','Walk, cacao and waterfall with Bryan','Balade, cacao et cascade avec Bryan'),cuando:'8:30',horas:['8:30'],dura:'3–5 h',precio:{solo:120000,grupo:100000},texto:t('Un recorrido por el bosque, una finca de cacao y una cascada. Guía en español.','Through the forest to a cacao farm and a waterfall. Spanish-speaking guide.','À travers la forêt, une ferme de cacao et une cascade. Guide en espagnol.')},
 {id:'facial',modo:'reserva',nombre:t('Limpieza facial con Melissa','Facial with Melissa','Soin du visage avec Melissa'),cuando:t('Con reserva','By request','Sur réservation'),horas:['10:00','11:30','15:00','16:30'],dura:'1 h',precio:140000,texto:t('Exfoliación, vapor, hidratación y masaje del rostro.','Exfoliation, steam, hydration and face massage.','Exfoliation, vapeur, hydratation et massage du visage.')},
 {id:'mirador',modo:'libre',nombre:t('Caminata al mirador 360°','Walk to the 360° viewpoint','Balade au mirador 360°'),cuando:t('Todo el día','All day','Toute la journée'),dura:'2 h 30',precio:0,texto:t('45 minutos por un sendero señalizado, con vista a Minca, Bonda, Tayrona y Santa Marta.','45 minutes along a marked trail, with views of Minca, Bonda, Tayrona and Santa Marta.','45 minutes sur un sentier fléché, avec vue sur Minca, Bonda, Tayrona et Santa Marta.')},
 {id:'cascada',modo:'libre',nombre:t('Cascada Escondida','Cascada Escondida','Cascada Escondida'),cuando:t('Todo el día','All day','Toute la journée'),dura:'4 h',precio:10000,enSitio:true,texto:t('Una cascada pequeña y bien guardada, a una hora a pie.','A small, well-kept waterfall secret, an hour’s walk away.','Une petite cascade bien cachée, à une heure de marche.')},
 {id:'piscina',modo:'libre',nombre:t('Piscina infinita','Infinity pool','Piscine à débordement'),cuando:'7:00–19:00',dura:'',precio:0,texto:t('Agua templada frente a la Sierra Nevada, solo para huéspedes.','Warm water facing the Sierra Nevada, for guests only.','Eau chauffée face à la Sierra Nevada, réservée aux hôtes.')},
];
const TRANSPORTES=[['minca','Minca',100000],['santamarta','Santa Marta',160000],['aeropuerto',t('Aeropuerto','Airport','Aéroport'),180000],['tayrona','Tayrona',260000],['palomino','Palomino',330000]].map(([id,n,precio])=>({id,nombre:typeof n==='string'?t(n,n,n):n,precio})); // 4x4, tarifa de día, sujeta a cambios
const AYUDAS=[['limpieza',t('Limpiar mi cuarto','Clean my room','Faire ma chambre')],['toallas',t('Toallas','Towels','Serviettes')],['lavanderia',t('Lavandería ($30.000 por carga)','Laundry (COP 30,000 per load)','Blanchisserie (30.000 COP par machine)')],['hablar',t('Que alguien venga','Have someone come','Que quelqu’un vienne')]].map(([id,nombre])=>({id,nombre}));
const ASEO=[['cama',t('Cama y mosquitero','Bed and mosquito net','Lit et moustiquaire')],['bano',t('Baño y ducha','Bathroom and shower','Salle de bain et douche')],['toallas',t('Toallas limpias','Clean towels','Serviettes propres')],['piso',t('Piso y polvo','Floors and dusting','Sols et poussière')],['terraza',t('Terraza y hamaca','Terrace and hammock','Terrasse et hamac')],['basura',t('Basura y reciclaje','Trash and recycling','Poubelles et recyclage')]].map(([id,nombre])=>({id,nombre}));
// Nómina de Colombia. Salario mínimo y auxilio por año: decretos 1469 y 1470 de 2025 (2026) y 1985 y 1986 de 2026 (2027).
const NOMINA={2026:{minimo:1750905,auxilio:249095},2027:{minimo:1927746,auxilio:294254},salud:.04,pension:.04,horasMes:210};
const CARGOS=[['cocina',t('Cocina','Kitchen','Cuisine')],['aseo',t('Aseo','Housekeeping','Ménage')],['recepcion',t('Recepción','Reception','Réception')],['jardin',t('Jardín y finca','Garden and farm','Jardin et ferme')],['bar',t('Bar','Bar','Bar')],['mantenimiento',t('Mantenimiento','Maintenance','Entretien')]].map(([id,nombre])=>({id,nombre}));
// suma: +1 paga, -1 descuenta. base: entra en salud y pensión. factor: se multiplica por el valor de la hora.
const NOVEDADES=[
 {id:'extra',suma:1,base:true,unidad:'horas',factor:1.25,nombre:t('Horas extra de día','Daytime overtime','Heures sup. de jour')},
 {id:'extranoche',suma:1,base:true,unidad:'horas',factor:1.75,nombre:t('Horas extra de noche','Night overtime','Heures sup. de nuit')},
 {id:'bono',suma:1,base:true,unidad:'valor',nombre:t('Bonificación','Bonus','Prime')},
 {id:'propina',suma:1,base:false,unidad:'valor',nombre:t('Propinas','Tips','Pourboires')},
 {id:'ausencia',suma:-1,unidad:'dias',nombre:t('Días no trabajados','Days not worked','Jours non travaillés')},
 {id:'anticipo',suma:-1,unidad:'valor',nombre:t('Anticipo ya entregado','Advance already paid','Avance déjà versée')},
];
const MEDIOS=[['transferencia',t('Transferencia','Bank transfer','Virement')],['nequi',t('Nequi','Nequi','Nequi')],['efectivo',t('Efectivo','Cash','Espèces')]].map(([id,nombre])=>({id,nombre}));
const LEYENDA=t('Un gran incendio consumía el bosque. Un colibrí iba y volvía con unas gotas de agua en el pico. «Así no lo apagarás», le dijeron. «Puede ser», respondió, «pero yo hago mi parte».','A great fire was sweeping through the forest. A hummingbird flew back and forth with a few drops of water in its beak. “You won’t put it out like that,” they said. “Perhaps,” it answered, “but I am doing my part.”','Un grand incendie ravageait la forêt. Un colibri allait et venait, quelques gouttes d’eau dans le bec. « Tu ne l’éteindras pas ainsi », lui dit-on. « Peut-être, répondit-il, mais je fais ma part. »');
window.MN={ASEO,NOMINA,CARGOS,NOVEDADES,MEDIOS,MOTOR_URL,CUARTOS,COMIDAS,MENU,ALERGIAS,BAR,GRUPOS_BAR,LUGARES,ACTIVIDADES,TRANSPORTES,AYUDAS,LEYENDA,IVA:.19,RECARGO_TARJETA:.04};
})();
