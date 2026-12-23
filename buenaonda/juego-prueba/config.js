// Edita aquí los premios, las estaciones y el ritmo del juego. No necesita compilar.
export const CONFIG = {
  urlPublica: 'https://legionestudio.com/buenaonda/juego-prueba/',
  duracion: 60,
  jefeEn: 38,
  recorrido: { inicio: 90, porZona: 45 }, // segundos del modo Recorre el hostal
  puntosPremio: 3000,
  probabilidadDorada: 0.05,
  maxObjetivos: 18,
  premios: {
    1: { es: 'Una bebida de bienvenida', en: 'A welcome drink', motivo: 'dorada' },
    2: { es: 'Postre de la cena compartida', en: 'Dessert at the shared dinner', motivo: 'puntaje' },
    4: { es: 'Sorpresa del equipo ganador', en: 'Winning team surprise', motivo: 'grupo' },
    3: { es: '10% en tu próxima noche', en: '10% off your next night', motivo: 'sellos' },
  },
  estaciones: {
    hamacas: { es: 'Las hamacas', en: 'The hammocks', pista: ['Respira, apunta y cuida el Caribe.', 'Breathe, aim and care for the Caribbean.'], enemigos: ['bolsa','zancudo','botella'], animales: ['mono','guacamaya','colibri'] },
    cocina: { es: 'La cocina', en: 'The kitchen', pista: ['Aquí la buena onda se comparte.', 'Good vibes are made to be shared.'], enemigos: ['lata','pitillo','tapa'], animales: ['iguana','guacamaya','cangrejo'] },
    jardin: { es: 'El jardín', en: 'The garden', pista: ['Entre las hojas vive la aventura.', 'Adventure lives among the leaves.'], enemigos: ['zancudo','bolsa','tapa'], animales: ['colibri','iguana','mono'] },
    lobby: { es: 'El lobby', en: 'The lobby', pista: ['Tu próxima aventura empieza aquí.', 'Your next adventure starts here.'], enemigos: ['botella','lata','bolsa'], animales: ['guacamaya','flamenco','mono'] },
    entrada: { es: 'La entrada', en: 'The entrance', pista: ['Entra como viajero. Sal como guardián.', 'Arrive a traveller. Leave a guardian.'], enemigos: ['pitillo','tapa','zancudo'], animales: ['flamenco','iguana','colibri'] },
    rio: { es: 'El río', en: 'The river', pista: ['Protege el agua que nos conecta.', 'Protect the water that connects us.'], enemigos: ['botella','bolsa','lata'], animales: ['tortuga','pez','cangrejo'] },
  },
};
export const FAUNA = {
  guacamaya: ['Guacamaya', 'Macaw'], tortuga: ['Tortuga marina', 'Sea turtle'],
  cangrejo: ['Cangrejo', 'Crab'], iguana: ['Iguana', 'Iguana'], mono: ['Mono aullador', 'Howler monkey'],
  flamenco: ['Flamenco', 'Flamingo'], pez: ['Pez loro', 'Parrotfish'], colibri: ['Colibrí', 'Hummingbird'],
};
export const PODERES = {
  coco: ['Coco explosivo', 'Explosive coconut'], rafaga: ['Ráfaga tropical', 'Tropical burst'],
  escudo: ['Escudo de palma', 'Palm shield'], ola: ['Ola gigante', 'Giant wave'],
  reloj: ['Reloj de arena', 'Hourglass'], aliada: ['Guacamaya aliada', 'Macaw ally'],
};
export const BASURA = {
  botella:['Botella','Bottle'], bolsa:['Bolsa','Bag'], pitillo:['Pitillo','Straw'],
  tapa:['Tapa','Bottle cap'], lata:['Lata','Can'], zancudo:['Zancudo','Mosquito'], jefe:['Rey del Plástico','Plastic King'],
};
