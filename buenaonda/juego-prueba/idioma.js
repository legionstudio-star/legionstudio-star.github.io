import { datos, guardar } from './datos.js';
export const textos = {
  titulo:['Guardianes de Buena Onda','Guardians of Buena Onda'], salva:['Salva el Caribe','Save the Caribbean'],
  intro:['Un minuto. Un Caribe más limpio.','One minute. A cleaner Caribbean.'],
  invitacion:['Apunta a la basura. Fotografía la vida. Deja tu huella de buena onda.','Aim at litter. Photograph wildlife. Leave a little good behind.'],
  jugar:['Jugar · 60 segundos','Play · 60 seconds'], otra:['Volver a jugar','Play again'],
  estacion:['Tu estación','Your station'], record:['Tu récord','Your best'], puntos:['Puntos','Points'], tiempo:['Segundos','Seconds'],
  album:['Álbum de fauna','Wildlife album'], pasaporte:['Pasaporte del Caribe','Caribbean passport'], premios:['Mis premios','My rewards'],
  como:['Cómo ser un guardián','Be a guardian'], regla1:['Mueve el celular o arrastra para apuntar.','Move your phone or drag to aim.'],
  regla2:['Dispara a la basura y a los poderes con círculo dorado. Encadena aciertos.','Shoot litter and power-ups with golden circles. Keep your streak going.'],
  regla3:['Fotografía animales: apunta 1 s o toca la cámara.','Photograph animals: aim for 1 sec or tap the camera.'],
  cuidado:['Juega quieto, en un lugar seguro. Mira a tu alrededor antes de girar.','Stay in a safe spot. Check your surroundings before turning.'],
  camara:['Usar cámara trasera','Use rear camera'], sonido:['Sonidos','Sound effects'], musica:['Ritmo tropical','Tropical beat'],
  sincamara:['Sin cámara: playa ilustrada.','No camera: illustrated beach.'], sinmovimiento:['Arrastra para mirar alrededor.','Drag to look around.'],
  conmovimiento:['Mueve el celular para apuntar.','Move your phone to aim.'], cargando:['Preparando el Caribe…','Getting the Caribbean ready…'],
  volver:['Volver','Back'], cerrar:['Cerrar','Close'], pausa:['Pausa','Pause'], continuar:['Continuar','Resume'], salir:['Terminar y volver','End and return'],
  pausado:['Un respiro tropical','A tropical breather'], pausatexto:['El tiempo se detuvo. Tu Caribe te espera.','Time has stopped. Your Caribbean is waiting.'],
  disparar:['Disparar','Shoot'], foto:['Fotografiar','Photograph'], centrar:['Centrar mira','Recenter aim'],
  centro:['Mira centrada','Aim recentered'], combo:['Racha','Streak'], oleada:['Oleada','Wave'],
  jefe:['El Rey del Plástico','The Plastic King'], jefeaviso:['¡El Rey del Plástico llegó!','The Plastic King is here!'],
  doble:['¡DOBLE!','DOUBLE!'], triple:['¡TRIPLE!','TRIPLE!'], cinco:['¡OLA BUENA ONDA!','GOOD VIBES WAVE!'], diez:['¡CARIBE LIMPIO!','CLEAN CARIBBEAN!'],
  fallo:['Apunta con calma','Take your aim'], aliado:['¡Es un aliado! −75','That is an ally! −75'],
  escape:['La basura se escapó −25','Litter got away −25'], bloqueado:['La palma te protegió','The palm protected you'],
  fotohecha:['¡Foto para tu álbum!','A photo for your album!'], repetida:['Ya fotografiaste a este amigo','You photographed this friend already'],
  sinfoto:['Busca un animal en la mira','Find an animal in your sights'],
  dorada:['¡Tortuga dorada! Fotografía el premio.','Golden turtle! Photograph your reward.'],
  victoria:['El Caribe respira','The Caribbean breathes'], resultado:['Así dejaste tu huella','You made a difference'],
  derrotados:['Basuras limpiadas','Litter cleared'], fotos:['Fotos de fauna','Wildlife photos'], mejorracha:['Mejor racha','Best streak'],
  sellonuevo:['Sello de estación conseguido','Station stamp earned'], sellosayuda:['Termina una partida en cada estación. Con los 6 sellos, consigue un premio.','Finish a round at each station. Collect all 6 stamps for a reward.'],
  albumpista:['Ocho amigos por conocer. Encuéntralos en las distintas estaciones.','Eight friends to discover. Find them at the different stations.'],
  bloqueada:['Por descubrir','Undiscovered'], recibido:['En tu álbum','In your album'],
  vacio:['Tus premios aparecerán aquí. Busca la tortuga dorada, alcanza {n} puntos o reúne los 6 sellos.','Your rewards will appear here. Find the golden turtle, score {n} points or collect all 6 stamps.'],
  canjear:['Muéstrale el código a Alan en recepción. Sujeto a disponibilidad del hostal.','Show your code to Alan at reception. Subject to hostel availability.'],
  guardado:['El progreso se guarda solo en este navegador.','Progress is saved only in this browser.'],
  noguardado:['Este navegador no permite guardar. Toma una captura de tus premios antes de salir.','This browser cannot save. Take a screenshot of your rewards before leaving.'],
  mapa:['Busca el siguiente QR en el hostal.','Find the next QR at the hostel.'],
  buscar:['Busca objetivos alrededor','Look around for targets'], atras:['Detrás de ti','Behind you'],
  permiso:['Puedes jugar sin permisos. Si no aceptas, arrastra sobre la playa.','You can play without permissions. If you decline, drag over the beach.'],
  error:['No pudimos cargar el juego. Comprueba tu conexión y vuelve a intentar.','The game could not load. Check your connection and try again.'],
  sinwebgl:['Este navegador no pudo iniciar los gráficos. Prueba Safari o Chrome actualizado.','This browser could not start the graphics. Try an up-to-date Safari or Chrome.'],
  manual:['Apuntar arrastrando','Aim by dragging'], sensores:['Apuntar moviendo el celular','Aim by moving your phone'],
  reloj:['+10 segundos','+10 seconds'], escudo:['Escudo · {n} cargas','Shield · {n} charges'],
  reyfuera:['¡Rey del Plástico derrotado!','Plastic King defeated!'], doradapremio:['¡Premio dorado conseguido!','Golden reward earned!'],
  footer:['Hecho para Buena Onda, Palomino.','Made for Buena Onda, Palomino.'],
  validar:['Revisar código','Check code'], recepcion:['Premios · Recepción','Rewards · Reception'],
  codigo:['Código del premio','Reward code'], formatovalido:['Formato válido','Valid format'], invalido:['Código incorrecto. Revisa los 8 dígitos.','Incorrect code. Check all 8 digits.'],
  aviso:['Este control verifica el dígito del código. Alan debe confirmar el premio y registrar el canje en recepción.','This checks the code’s check digit. Alan must confirm the reward and record redemption at reception.'],
  localcanje:['Marcar canje en este navegador','Mark redeemed in this browser'], yacanje:['Marcado como canjeado aquí','Marked as redeemed here'],
  sololocal:['El registro es local: no se sincroniza con otros celulares.','This record is local: it does not sync with other phones.'],
  consecutivo:['aciertos','hits'], tutorial:['Basura: dispara / Fauna: fotografía','Litter: shoot / Wildlife: photograph'],
};
export function lang() { return datos.idioma; }
export function t(k, vars={}) { let s=(textos[k]||[k,k])[lang()==='en'?1:0]; for(const [n,v] of Object.entries(vars)) s=s.replaceAll(`{${n}}`,v); return s; }
export function nombre(obj) { return Array.isArray(obj) ? obj[lang()==='en'?1:0] : obj[lang()]; }
export function traducir() {
  document.documentElement.lang=lang();
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  document.querySelectorAll('[data-label]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.label)));
  document.querySelectorAll('[data-idioma]').forEach(el=>{el.textContent=lang()==='es'?'EN':'ES';el.setAttribute('aria-label',lang()==='es'?'Switch to English':'Cambiar a español');});
}
export function cambiarIdioma() { datos.idioma=lang()==='es'?'en':'es'; guardar(); traducir(); }
