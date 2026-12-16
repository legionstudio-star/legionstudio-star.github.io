const WHATSAPP = '';

(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const portada = $('#pelicula');
  const botonVideo = $('#reproducir');
  const idioma = $('#idioma');
  const movilidad = matchMedia('(prefers-reduced-motion: reduce)');
  const movil = matchMedia('(max-width: 700px)');
  const fotos = ['cabana-3', 'terraza', 'cabana-2'];
  const etiquetas = {
    es: {
      idioma: 'Idioma', lugar: 'La Guajira, Colombia', titulo: 'Quédate en Palomino.', bajada: 'Cabañas a tres minutos de la playa.',
      volver: 'Volver a la carta', reservar: 'Reservar por WhatsApp', habitaciones: 'Las cabañas',
      descHab: 'La Suite Jardín y la Suite Piscina tienen un dormitorio con cama king. La madera, la luz y los tejidos marcan el ritmo de cada habitación.',
      vida: 'El día en HÁKU', terraza: 'Piscina y bar', descTerraza: 'La piscina está en la terraza, a unos pasos del bar.',
      restaurante: 'A la mesa', descMesa: 'Desayuno americano por la mañana. Al caer la noche, el restaurante se ilumina bajo el bambú.',
      visita: 'Tu estancia', extras: 'Se aceptan mascotas y hay servicio de masajes.', entrada: 'Entrada', salida: 'Salida',
      opiniones: '76 opiniones', personal: 'Personal', ubicacion: 'Ubicación', limpieza: 'Limpieza',
      canal: 'Las reservas se abren en Booking.com.', pausa: 'Pausar video', play: 'Reproducir video',
      anterior: 'Foto anterior', siguiente: 'Foto siguiente', fotos: ['Dormitorio abierto a la terraza', 'Terraza de una cabaña', 'Detalle del dormitorio']
    },
    en: {
      idioma: 'Language', lugar: 'La Guajira, Colombia', titulo: 'Stay in Palomino.', bajada: 'Cabins three minutes from the beach.',
      volver: 'Back to the menu', reservar: 'Book via WhatsApp', habitaciones: 'The cabins',
      descHab: 'The Garden Suite and Pool Suite each have one bedroom with a king-size bed. Natural wood and soft fabrics catch the light throughout the day.',
      vida: 'A day at HÁKU', terraza: 'Pool and bar', descTerraza: 'The pool is up on the terrace, just a few steps from the bar.',
      restaurante: 'At the table', descMesa: 'An American breakfast in the morning. At nightfall, the restaurant lights up beneath its bamboo roof.',
      visita: 'Your stay', extras: 'Pets are welcome and massages are available.', entrada: 'Check-in', salida: 'Check-out',
      opiniones: '76 reviews', personal: 'Staff', ubicacion: 'Location', limpieza: 'Cleanliness',
      canal: 'Reservations open on Booking.com.', pausa: 'Pause video', play: 'Play video',
      anterior: 'Previous photo', siguiente: 'Next photo', fotos: ['Bedroom opening onto the terrace', 'Cabin terrace', 'A closer look at the bedroom']
    },
    fr: {
      idioma: 'Langue', lugar: 'La Guajira, Colombie', titulo: 'Séjournez à Palomino.', bajada: 'Des cabanes à trois minutes de la plage.',
      volver: 'Retour à la carte', reservar: 'Réserver sur WhatsApp', habitaciones: 'Les cabanes',
      descHab: 'La Suite Jardin et la Suite Piscine disposent chacune d’une chambre avec un lit king size. Au fil du jour, la lumière effleure le bois et les étoffes.',
      vida: 'Une journée à HÁKU', terraza: 'Piscine et bar', descTerraza: 'La piscine se trouve sur la terrasse, à quelques pas du bar.',
      restaurante: 'À table', descMesa: 'Le matin, un petit déjeuner américain. À la tombée du jour, le restaurant s’illumine sous son toit de bambou.',
      visita: 'Votre séjour', extras: 'Les animaux sont les bienvenus. Un service de massage est proposé.', entrada: 'Arrivée', salida: 'Départ',
      opiniones: '76 avis', personal: 'Personnel', ubicacion: 'Situation', limpieza: 'Propreté',
      canal: 'Les réservations s’ouvrent sur Booking.com.', pausa: 'Mettre la vidéo en pause', play: 'Lire la vidéo',
      anterior: 'Photo précédente', siguiente: 'Photo suivante', fotos: ['Chambre ouverte sur la terrasse', 'Terrasse d’une cabane', 'Détail de la chambre']
    },
    de: {
      idioma: 'Sprache', lugar: 'La Guajira, Kolumbien', titulo: 'Bleib in Palomino.', bajada: 'Bungalows, drei Minuten vom Strand entfernt.',
      volver: 'Zurück zur Karte', reservar: 'Per WhatsApp buchen', habitaciones: 'Die Bungalows',
      descHab: 'Die Garten-Suite und die Pool-Suite haben jeweils ein Schlafzimmer mit Kingsize-Bett. Tageslicht fällt auf warme Holztöne und feine Stoffe.',
      vida: 'Ein Tag im HÁKU', terraza: 'Pool und Bar', descTerraza: 'Der Pool liegt auf der Terrasse, nur ein paar Schritte von der Bar entfernt.',
      restaurante: 'Zu Tisch', descMesa: 'Morgens gibt es amerikanisches Frühstück. Bei Einbruch der Dunkelheit gehen unter dem Bambusdach des Restaurants die Lichter an.',
      visita: 'Dein Aufenthalt', extras: 'Haustiere sind willkommen. Massagen werden ebenfalls angeboten.', entrada: 'Anreise', salida: 'Abreise',
      opiniones: '76 Bewertungen', personal: 'Personal', ubicacion: 'Lage', limpieza: 'Sauberkeit',
      canal: 'Die Buchung öffnet sich auf Booking.com.', pausa: 'Video pausieren', play: 'Video abspielen',
      anterior: 'Vorheriges Foto', siguiente: 'Nächstes Foto', fotos: ['Schlafzimmer mit Zugang zur Terrasse', 'Terrasse eines Bungalows', 'Ein Blick ins Schlafzimmer']
    }
  };
  let lang = 'es';
  try {
    const guardado = (localStorage.getItem('haku.lang') || 'es').toLowerCase().split('-')[0];
    if (Object.hasOwn(etiquetas, guardado)) lang = guardado;
  } catch { /* El sitio también funciona con almacenamiento bloqueado. */ }
  let foto = 0;
  let pausado = false;

  function mostrarFoto() {
    const pie = etiquetas[lang].fotos[foto];
    $('#foto-cabana').src = '../media/fotos/' + fotos[foto] + '.webp';
    $('#foto-cabana').alt = pie;
    $('#pie-foto').textContent = pie;
  }
  function estadoVideo() {
    const clave = portada.paused ? 'play' : 'pausa';
    botonVideo.setAttribute('aria-label', etiquetas[lang][clave]);
    botonVideo.querySelector('use').setAttribute('href', '#' + clave);
  }
  function traducir() {
    const t = etiquetas[lang];
    document.documentElement.lang = lang;
    idioma.value = lang;
    idioma.setAttribute('aria-label', t.idioma);
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t[el.dataset.t]; });
    document.querySelectorAll('[data-nota]').forEach(el => {
      el.textContent = new Intl.NumberFormat(lang).format(Number(el.dataset.nota));
    });
    for (const clave of ['anterior', 'siguiente']) $('#' + clave).setAttribute('aria-label', t[clave]);
    mostrarFoto();
    estadoVideo();
  }
  function prepararVideo() {
    portada.classList.remove('listo');
    portada.pause();
    portada.replaceChildren();
    botonVideo.hidden = movilidad.matches;
    if (!movilidad.matches) {
      const ruta = '../media/video/banner-' + (movil.matches ? 'v' : 'h');
      for (const extension of ['mp4','webm']) {
        const fuente = document.createElement('source');
        fuente.type = 'video/' + extension;
        fuente.src = ruta + '.' + extension;
        portada.append(fuente);
      }
    }
    portada.load();
    if (!movilidad.matches && !pausado) portada.play().catch(estadoVideo);
  }
  portada.addEventListener('loadeddata', () => portada.classList.add('listo'));
  portada.addEventListener('play', estadoVideo);
  portada.addEventListener('pause', estadoVideo);
  botonVideo.addEventListener('click', () => {
    pausado = !portada.paused;
    if (pausado) portada.pause();
    else portada.play().catch(estadoVideo);
  });
  movil.addEventListener('change', prepararVideo);
  movilidad.addEventListener('change', prepararVideo);
  idioma.addEventListener('change', () => {
    lang = idioma.value;
    try { localStorage.setItem('haku.lang', lang); } catch { /* Preferencia solo para esta visita. */ }
    traducir();
  });
  for (const [id, paso] of [['anterior', -1], ['siguiente', 1]]) {
    $('#' + id).addEventListener('click', () => {
      foto = (foto + paso + fotos.length) % fotos.length;
      mostrarFoto();
    });
  }
  const mesa = new URL('../mesa/', location.href);
  if (document.referrer) {
    const anterior = new URL(document.referrer);
    if (anterior.origin === mesa.origin && anterior.pathname.startsWith(mesa.pathname)) {
      $('#regreso').href = anterior.href;
    }
  }
  const telefono = WHATSAPP.replace(/\D/g, '');
  if (telefono) {
    document.querySelectorAll('[data-reserva]').forEach(el => { el.href = 'https://wa.me/' + telefono; });
    $('#canal').hidden = true;
  } else {
    const booking = { es: 'Reservar en Booking', en: 'Book on Booking.com', fr: 'Réserver sur Booking', de: 'Auf Booking buchen' };
    for (const k in etiquetas) if (booking[k]) etiquetas[k].reservar = booking[k];
  }
  HakuLogo.mini($('#insignia'));
  traducir();
  prepararVideo();
})();
