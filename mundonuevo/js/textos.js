// Cada fila reúne la misma cadena en español, inglés y francés.
const TEXTOS = Object.fromEntries(`
estancia|Mi estancia|My stay|Mon séjour
huesped|Guía de su estancia|Your stay guide|Votre guide de séjour
hoy|Cocina y bar|Kitchen and bar|Cuisine et bar
casa|Administración|Office|Administration
placa|Placas de habitación|Room plaques|Plaques de chambre
idioma|Idioma|Language|Langue
cerrar|Cerrar|Close|Fermer
recibido|Recibido|Received|Reçu
listo|Listo|Ready|Prêt
servida|Servido|Served|Servi
vista|Confirmada por la cocina|Confirmed by the kitchen|Confirmé par la cuisine
recibir|Recibido|Got it|Bien reçu
esNueva|Nueva|New|Nouveau
cancelado|Cancelado|Cancelled|Annulé
modificado|Modificado|Updated|Modifié
demo|Demostración con datos de ejemplo|Demo with sample data|Démonstration avec des données d’exemple
reiniciar|Reiniciar demostración|Reset demonstration|Réinitialiser la démonstration
seguro|Se reemplazarán los pedidos y cambios de esta demostración por los datos de ejemplo.|Orders and changes in this demonstration will be replaced with sample data.|Les commandes et les modifications de cette démonstration seront remplacées par les données fictives.
volver|Volver|Back|Retour
sinRed|Sin conexión, reintentando|Offline, reconnecting|Hors ligne, reconnexion en cours
fallo|No se pudo guardar. Sus datos siguen aquí. Vuelva a intentarlo.|Couldn’t save. Your entries are still here. Please try again.|Enregistrement impossible. Vos réponses sont conservées. Veuillez réessayer.
guardado|Guardado|Saved|Enregistré
enviado|Solicitud recibida|Request received|Demande reçue
seleccione|Elija su habitación|Choose your room|Choisissez votre chambre
bienvenida|Le damos la bienvenida|Welcome to your stay|Bienvenue chez vous
vertierra|Sierra Nevada de Santa Marta|Sierra Nevada de Santa Marta|Sierra Nevada de Santa Marta
mesa|La mesa|At the table|À table
cenaTitulo|¿Cenan con nosotros?|Joining us for dinner?|Vous dînez avec nous ?
reservarMesa|Reservar mi cena|Reserve dinner|Réserver mon dîner
miReserva|Ver mi reserva|View my reservation|Voir ma réservation
otras|Otras comidas|Other meals|Autres repas
elegir|Elegir una comida|Choose a meal|Choisir un repas
avisar|Avise antes de las|Please book by|Réservez avant
hoyDia|Hoy|Today|Aujourd’hui
manana|Mañana|Tomorrow|Demain
pasado|Pasado mañana|Day after tomorrow|Après-demain
anterior|la víspera|the day before|la veille
mismo|el mismo día|on the day|le jour même
veg|Vegetariano|Vegetarian|Végétarien
carne|Con carne|With meat|Avec viande
alergias|Alergias y preferencias|Allergies and preferences|Allergies et préférences
nota|Nota para el equipo|Note for the team|Un mot pour l’équipe
opcional|Opcional|Optional|Facultatif
confirmar|Confirmar|Confirm|Confirmer
cancelar|Cancelar|Cancel|Annuler
sinCena|Hoy no cenamos|We’ll skip dinner today|Ce soir, nous ne dînons pas ici
sinCenaFutura|Esta vez no cenamos|We’ll skip this dinner|Nous passons notre tour
cancelarComida|Cancelar reserva|Cancel reservation|Annuler la réservation
declinada|Entendido. Puede volver a reservar hasta la hora límite.|Of course. You can still book before the cutoff.|Bien sûr. Vous pouvez encore réserver avant l’heure limite.
suma|Total|Total|Total
cerrado|El plazo para esta comida ha terminado. Si necesita un cambio, contacte al equipo.|The booking deadline has passed. Please contact the team for any changes.|Le délai de réservation est passé. Pour toute modification, contactez l’équipe.
horaPasada|Elija una fecha y una hora futuras según la hora de Minca.|Please choose a future date and time in Minca.|Choisissez une date et une heure à venir, à l’heure de Minca.
racionesVeg|Vegetarianas|Vegetarian|Végétariennes
minimo|Seleccione al menos una persona.|Select at least one person.|Sélectionnez au moins une personne.
sinItems|Elija algo de la carta.|Please choose something from the menu.|Choisissez un article à la carte.
descubrir|Durante su estancia|During your stay|Pendant votre séjour
bar|Bar de la piscina|Pool bar|Bar de la piscine
barBreve|Carta y pedidos|Menu and orders|Carte et commandes
vivir|Vivir la Sierra|Explore the Sierra|Découvrir la Sierra
vivirBreve|Paseos y experiencias|Walks and experiences|Balades et découvertes
transporte|Moto o carro|Motorbike or car|Moto ou voiture
transBreve|Traslados desde la finca|Transfers from the lodge|Trajets depuis le lodge
ayuda|Aseo y toallas|Cleaning and towels|Ménage et serviettes
ayudaBreve|Estamos a su disposición|Contact the team|Contacter l’équipe
cuenta|Mi cuenta|My bill|Ma note
pedidos|Mis pedidos|My requests|Mes demandes
lugar|¿Dónde lo llevamos?|Where shall we bring it?|Où souhaitez-vous être servi ?
enviar|Enviar pedido|Place order|Commander
solicitar|Enviar solicitud|Send request|Envoyer la demande
personas|Personas|Guests|Personnes
fecha|Fecha|Date|Date
hora|Hora|Time|Heure
destino|Destino|Destination|Destination
desde|Desde|From|À partir de
alla|Se paga en el lugar|Pay on site|À régler sur place
libre|Acceso libre|Free access|Accès libre
reservar|Reservar|Book|Réserver
conductor|Tarifa diurna por vehículo, sujeta a cambios. Se paga al conductor.|Daytime rate per vehicle, subject to change. Pay the driver directly.|Tarif de jour par véhicule, susceptible de changer. Règlement auprès du chauffeur.
vacio|Todavía no tiene pedidos.|You have no requests yet.|Vous n’avez pas encore de demandes.
pendiente|Por confirmar|Awaiting confirmation|En attente de confirmation
noches|noches de alojamiento|nights’ accommodation|nuits d’hébergement
residente|Vivo en Colombia|I live in Colombia|Je réside en Colombie
tarjeta|Pago con tarjeta|I’m paying by card|Je paie par carte
iva|IVA del alojamiento (19 %)|Accommodation VAT (19%)|TVA sur l’hébergement (19 %)
recargo|Recargo por tarjeta (4 %)|Card fee (4%)|Frais de carte (4 %)
estimado|Total estimado|Estimated total|Total estimé
estimadoNota|Recepción confirmará el valor final de su estancia.|Reception will confirm the final amount for your stay.|La réception vous confirmera le montant final de votre séjour.
leyenda|La leyenda del colibrí|The hummingbird legend|La légende du colibri
parte|«Yo hago mi parte».|“I am doing my part.”|« Je fais ma part. »
leer|Leer la leyenda|Read the legend|Lire la légende
cocina|Comidas|Meals|Repas
servicio|Cocina|Kitchen|Cuisine
cola|Por atender|To attend to|À traiter
sinCola|Todo al día.|All caught up.|Tout est à jour.
sinMesas|Sin reservas para este servicio.|No bookings for this service.|Aucune réservation pour ce service.
editarMenu|Editar menú|Edit menu|Modifier le menu
guardar|Guardar menú|Save menu|Enregistrer le menu
min|min|min|min
esperando|en espera|waiting|d’attente
nuevo|Nueva solicitud|New request|Nouvelle demande
deshacer|Deshacer|Undo|Annuler l’action
sonido|Aviso sonoro|Sound alerts|Alertes sonores
activo|Activado|On|Activées
inactivo|Desactivado|Off|Désactivées
jornada|El día en la finca|A day at the lodge|La journée au lodge
ventas|Ventas del día|Today’s sales|Ventes du jour
comidas|Comidas|Meals|Repas
barVenta|Bar|Bar|Bar
actividades|Actividades|Activities|Activités
cubiertos|Cubiertos servidos|Covers served|Couverts servis
promedio|Espera media en el bar|Average bar wait|Attente moyenne au bar
favorito|Favorito del bar|Bar favourite|Le favori du bar
pendientes|Solicitudes pendientes|Open requests|Demandes en attente
sinDato|Sin datos|No data yet|Aucune donnée
mensaje|Mensaje para Phil y Valérie|Message for Phil and Valérie|Message pour Phil et Valérie
soloVista|Vista previa de WhatsApp. No se envía ningún mensaje.|WhatsApp preview. No message is sent.|Aperçu WhatsApp. Aucun message n’est envoyé.
saludo|Hola, Phil y Valérie.|Hello Phil and Valérie,|Bonjour Phil et Valérie,
placas|Las placas de la finca|The lodge plaques|Les plaques du lodge
cuarto|Habitación|Room|Chambre
imprimir|Imprimir esta placa|Print this plaque|Imprimer cette plaque
imprimirTodo|Imprimir las 18 placas|Print all 18 plaques|Imprimer les 18 plaques
instruccion|Escanee o acerque su teléfono.|Scan or tap your phone.|Scannez ou approchez votre téléphone.
impresion|Imprima a tamaño real en papel de 100 × 100 mm.|Print at actual size on 100 × 100 mm paper.|Imprimez à taille réelle sur du papier de 100 × 100 mm.
primera|Anterior|Previous|Précédente
siguiente|Siguiente|Next|Suivante
restar|Quitar uno|Remove one|Retirer une unité
sumar|Añadir uno|Add one|Ajouter une unité
local|Minca, Colombia|Minca, Colombia|Minca, Colombie
verMenu|Menú del día|Today’s menu|Menu du jour
seleccion|Elegir habitación|Choose room|Choisir la chambre
quien|¿Quién canta?|Who’s singing?|Qui chante ?
quienBreve|Deje que su teléfono escuche la Sierra|Let your phone listen to the Sierra|Laissez votre téléphone écouter la Sierra
escuchar|Escuchar|Listen|Écouter
acerque|Cuando oiga un ave, toque el disco y apunte el teléfono hacia ella.|When you hear a bird, tap the disc and point your phone towards it.|Quand vous entendez un oiseau, touchez le disque et orientez le téléphone vers lui.
privado|Se analizan diez segundos de sonido. La grabación no se guarda.|Ten seconds of sound are analysed. The recording is not kept.|Dix secondes de son sont analysées. L’enregistrement n’est pas conservé.
preparando|Un momento|One moment|Un instant
oyendo|Escuchando|Listening|À l’écoute
pensando|Reconociendo el canto|Recognising the song|Identification du chant
silencio|Quédese quieto y en silencio.|Stay still and quiet.|Restez immobile et silencieux.
album|Mi álbum de la Sierra|My Sierra album|Mon album de la Sierra
descubiertas|aves descubiertas|birds discovered|oiseaux découverts
jugar|Adivine el canto|Guess the song|Devinez le chant
jugarBreve|Cinco cantos, tres fotos|Five songs, three photos|Cinq chants, trois photos
tourAves|Observación de aves con guía|Guided birdwatching|Observation des oiseaux avec guide
tourHora|Todas las mañanas, 6:00|Every morning, 6:00|Tous les matins, 6 h
creditos|Fotos, cantos y créditos|Photos, songs and credits|Photos, chants et crédits
escuchamos|Escuchamos|We heard|Nous avons entendu
suEleccion|Su elección|Your choice|Votre choix
enAlbum|En su álbum|In your album|Dans votre album
guardarAve|Guardar en mi álbum|Add to my album|Ajouter à mon album
verAlbum|Ver mi álbum|View my album|Voir mon album
oirCanto|Oír su canto|Hear its song|Écouter son chant
otraVez|Escuchar otra vez|Listen again|Écouter à nouveau
puede|Puede ser una de estas|It may be one of these|C’est peut-être l’un d’eux
puedeAyuda|No estamos seguros. Compare las fotos y elija la que vio.|We’re not certain. Compare the photos and choose the one you saw.|Nous n’en sommes pas certains. Comparez les photos et choisissez celui que vous avez vu.
ninguna|Ninguna, escuchar otra vez|None of these, listen again|Aucun, écouter à nouveau
nadaTitulo|No alcanzamos a reconocerla|We couldn’t recognise it|Nous n’avons pas pu l’identifier
nadaTexto|Acérquese un poco, evite el viento y la música, y vuelva a intentarlo.|Move a little closer, avoid wind and music, and try again.|Approchez-vous un peu, évitez le vent et la musique, puis réessayez.
errAve|No pudimos escuchar|We couldn’t listen|Écoute impossible
err_permiso|El micrófono está bloqueado. Permítalo en los ajustes del navegador e inténtelo de nuevo.|The microphone is blocked. Allow it in your browser settings and try again.|Le micro est bloqué. Autorisez-le dans les réglages du navigateur et réessayez.
err_sinmicro|Este teléfono o navegador no permite usar el micrófono aquí. Pruebe con Safari o Chrome.|This phone or browser can’t use the microphone here. Try Safari or Chrome.|Ce téléphone ou navigateur ne permet pas d’utiliser le micro ici. Essayez Safari ou Chrome.
err_red|No hay buena señal en este momento. Mientras vuelve, puede jugar con cantos grabados.|The signal is weak right now. In the meantime, you can play with recorded songs.|Le réseau est faible pour le moment. En attendant, jouez avec des chants enregistrés.
err_ocupado|Hay varios huéspedes escuchando a la vez. Espere un momento.|Several guests are listening at once. Please wait a moment.|Plusieurs hôtes écoutent en même temps. Patientez un instant.
porDescubrir|Por descubrir|Yet to discover|À découvrir
ronda|Canto|Song|Chant
punto|punto|point|point
puntos|puntos|points|points
cual|¿Cuál de las tres canta?|Which of the three is singing?|Lequel des trois chante ?
fotoN|Foto|Photo|Photo
acerto|¡Muy buen oído!|What a good ear!|Quelle oreille !
casi|Era otra|It was another one|C’était un autre
grabados|Son grabaciones reales de aves que viven en la reserva.|These are real recordings of birds that live in the reserve.|Ce sont de vrais enregistrements d’oiseaux vivant dans la réserve.
verPuntaje|Ver mi puntaje|See my score|Voir mon score
finAlto|La Sierra ya le habla|The Sierra speaks to you|La Sierra vous parle déjà
finMedio|Va afinando el oído|Your ear is getting sharper|Votre oreille s’affine
finBajo|Mañana, al amanecer, cantarán de nuevo|They will sing again at dawn|Ils chanteront à nouveau à l’aube
jugarOtra|Jugar otra vez|Play again|Rejouer
ahoraReal|Escuchar aves reales|Listen to real birds|Écouter de vrais oiseaux
cantoFallo|No se pudo reproducir el canto.|The song couldn’t be played.|Impossible de lire le chant.
credFotos|Fotos: fichas de fauna de Mundo Nuevo. Cantos: autores en iNaturalist, recortados a ocho segundos.|Photos: Mundo Nuevo wildlife pages. Songs: iNaturalist authors, trimmed to eight seconds.|Photos : fiches faune de Mundo Nuevo. Chants : auteurs sur iNaturalist, raccourcis à huit secondes.
credModelo|Reconocimiento con Perch, de Google (licencia Apache 2.0). Puede equivocarse.|Recognition by Google’s Perch (Apache 2.0 licence). It can make mistakes.|Reconnaissance par Perch de Google (licence Apache 2.0). Des erreurs sont possibles.
fuente|Ver fuente|Source|Voir la source
avesHoy|Aves escuchadas hoy|Birds heard today|Oiseaux entendus aujourd’hui
ningunaAun|Ninguna aún|None yet|Aucun pour l’instant
persona|persona|guest|personne
personasMin|personas|guests|personnes
vegUna|vegetariana|vegetarian|végétarienne
vegVarias|vegetarianas|vegetarian|végétariennes
conCarne|con carne|with meat|avec viande
hola_amanecer|Buenos días desde la Sierra|Good morning from the Sierra|Bonjour depuis la Sierra
hola_dia|Buen día en la Sierra|Good day in the Sierra|Belle journée dans la Sierra
hola_tarde|Está cayendo la tarde en la Sierra|Evening is falling on the Sierra|Le soir tombe sur la Sierra
hola_noche|Buenas noches desde la Sierra|Good night from the Sierra|Bonne nuit depuis la Sierra
tocarPlaca|Tocar la placa de su puerta|Touch your door plaque|Toucher la plaque de votre porte
cambiarCielo|Cambiar la hora|Change the hour|Changer l’heure
oirSierra|Oír la Sierra|Hear the Sierra|Écouter la Sierra
callarSierra|Silencio|Quiet|Silence
quienTexto|Más de 170 aves viven aquí. Deje que su teléfono le diga cuál está cantando.|More than 170 birds live here. Let your phone tell you which one is singing.|Plus de 170 oiseaux vivent ici. Laissez votre téléphone vous dire lequel chante.
escucharAve|Escuchar un ave|Listen to a bird|Écouter un oiseau
verCarta|Pedir algo fresco|Order something cool|Commander à boire
verPaseos|Ver los paseos|See the walks|Voir les balades
darGota|Llevar una gota|Carry one drop|Porter une goutte
otraGota|Volver a empezar|Start again|Recommencer
gota0|La selva se está quemando. Ayude al colibrí.|The forest is burning. Help the hummingbird.|La forêt brûle. Aidez le colibri.
gota1|Una gota. Parece muy poco.|One drop. It seems so little.|Une goutte. Cela semble si peu.
gota2|Dos gotas. Él no se detiene.|Two drops. It does not stop.|Deux gouttes. Il ne s’arrête pas.
gota3|Tres gotas. El humo se abre.|Three drops. The smoke is clearing.|Trois gouttes. La fumée se dissipe.
gota4|Cuatro gotas. Ya asoma el verde.|Four drops. Green is showing again.|Quatre gouttes. Le vert réapparaît.
gota5|Volvió la selva. Gracias por hacer su parte.|The forest is back. Thank you for doing your part.|La forêt est revenue. Merci d’avoir fait votre part.
menu|Todos los módulos|All modules|Tous les modules
menuTitulo|Todo Mundo Nuevo, en un solo lugar|All of Mundo Nuevo, in one place|Tout Mundo Nuevo, au même endroit
paso1|La puerta|The door|La porte
paso2|El huésped|The guest|Le voyageur
paso3|La cocina|The kitchen|La cuisine
paso4|Los dueños|The owners|Les propriétaires
frase1|El huésped acerca su teléfono a la placa y se abre la página de su cuarto. No descarga nada.|Guests hold their phone to the plaque and their room’s page opens. Nothing to download.|Le voyageur approche son téléphone de la plaque et la page de sa chambre s’ouvre. Rien à télécharger.
frase2|Desde su cuarto, la piscina o el mirador pide lo que quiere, en su idioma.|From the room, the pool or the viewpoint, guests ask for what they want in their own language.|Depuis sa chambre, la piscine ou le mirador, il demande ce qu’il veut, dans sa langue.
frase3|Todo llega a una sola pantalla. Nadie anota en papel ni sube a preguntar.|Everything arrives on one screen. No paper notes, no walking up to ask.|Tout arrive sur un seul écran. Plus de papier, plus d’allers-retours.
frase4|Al final del día ven cuánto se vendió y qué quedó pendiente.|At the end of the day you see what was sold and what is still pending.|En fin de journée, vous voyez les ventes et ce qui reste à faire.
exPlaca|Placas listas para imprimir, una por cada puerta|Plaques ready to print, one for each door|Plaques prêtes à imprimer, une par porte
exCena|Avisa cuántos comen, qué prefieren y sus alergias|Says how many will eat, preferences and allergies|Indique le nombre de repas, les préférences et les allergies
exBar|Pide a la piscina, al comedor o a su cuarto|Orders to the pool, dining room or bedroom|Commande à la piscine, à table ou en chambre
exVivir|Reserva aves, masajes, caminatas y cascadas|Books birdwatching, massages, walks and waterfalls|Réserve oiseaux, massages, balades et cascades
exTransporte|Pide el 4×4 y ve la tarifa antes|Requests the 4×4 and sees the price first|Demande le 4×4 et voit le tarif avant
exAyuda|Toallas, limpieza, lavandería o una persona|Towels, cleaning, laundry or a person|Serviettes, ménage, blanchisserie ou une personne
exAves|El teléfono escucha un ave y dice cuál puede ser|The phone listens to a bird and suggests which one it is|Le téléphone écoute un oiseau et propose son nom
exCuenta|Ve su consumo cuando quiera, sin sorpresas|Sees what was consumed at any time, no surprises|Voit ses consommations à tout moment, sans surprise
exLegion|Pregunta o pide escribiendo, en cualquier idioma|Asks or orders by typing, in any language|Pose ses questions ou commande par écrit, dans sa langue
exCocina|Cuántos comen hoy y mañana, alergias y pedidos en orden|Meals for today and tomorrow, allergies and requests in order|Repas du jour et du lendemain, allergies et demandes dans l’ordre
exCasa|Ventas, favoritos y pendientes en una mirada|Sales, favourites and pending requests at a glance|Ventes, favoris et demandes en attente d’un coup d’œil
menuCocina|Cocina y pedidos|Kitchen and requests|Cuisine et demandes
menuDuenos|Resumen del día|Summary of the day|Résumé du jour
menuPlacas|Placas para imprimir|Plaques to print|Plaques à imprimer
entrar|Entrar a|Enter|Entrer dans
verTodas|Ver las 18 habitaciones|See all 18 rooms|Voir les 18 chambres
menuCuarto|Habitación para la demostración|Room for this demonstration|Chambre pour la démonstration
legion|Legión, su anfitrión|Legión, your host|Legión, votre hôte
legionCorto|Legión|Legión|Legión
legionBoton|Pregúntele a Legión|Ask Legión|Demander à Legión
legionHola|Hola, soy Legión. Puedo tomar su pedido, reservar un paseo o contarle de la Sierra. ¿Qué se le antoja?|Hello, I’m Legión. I can take your order, book a walk or tell you about the Sierra. What would you like?|Bonjour, je suis Legión. Je peux prendre votre commande, réserver une balade ou vous parler de la Sierra. Que souhaitez-vous ?
legionSug1|Dos mojitos a la piscina, por favor|Two mojitos to the pool, please|Deux mojitos à la piscine, s’il vous plaît
legionSug2|¿Qué puedo hacer mañana temprano?|What can I do early tomorrow?|Que puis-je faire demain matin ?
legionSug3|Cenamos dos, uno sin gluten|Dinner for two, one gluten-free|Dîner pour deux, dont un sans gluten
legionEscriba|Escriba en su idioma|Write in your language|Écrivez dans votre langue
legionEnviar|Enviar|Send|Envoyer
legionPiensa|Legión está escribiendo|Legión is typing|Legión écrit
legionRevise|Revise su pedido|Check your order|Vérifiez votre demande
legionConfirmar|Confirmar|Confirm|Confirmer
legionNo|No, gracias|No, thanks|Non, merci
legionCambia|Reemplaza la reserva que ya tenía|Replaces your existing reservation|Remplace votre réservation actuelle
legionConductor|Se paga directamente al conductor|Paid directly to the driver|À régler directement au chauffeur
legionListo|Listo, ya le llegó al equipo. Puede seguirlo en sus pedidos.|Done, the team has it. You can follow it in your requests.|C’est fait, l’équipe l’a reçu. Suivez-le dans vos demandes.
legionVer|Abrir:|Open:|Ouvrir :
legionLimite|Son muchos mensajes seguidos. Intente en un rato o pida ayuda a una persona del lodge.|That’s a lot of messages. Try again shortly or ask someone at the lodge.|Cela fait beaucoup de messages. Réessayez bientôt ou demandez à l’équipe.
legionFalla|No pude responder. Intente de nuevo o use los botones de la página.|I couldn’t reply. Try again or use the buttons on the page.|Je n’ai pas pu répondre. Réessayez ou utilisez les boutons de la page.
recepcion|Recepción|Reception|Réception
aseo|Aseo|Housekeeping|Ménage
admin|Administración|Office|Administration
inicio|Inicio|Home|Accueil
queNecesita|¿Qué necesita?|What do you need?|De quoi avez-vous besoin ?
comer|Comer|Eat|Manger
motoCarro|Moto o carro|Motorbike or car|Moto ou voiture
aseoToallas|Aseo y toallas|Cleaning and towels|Ménage et serviettes
escribirRecepcion|Escribir a recepción|Message reception|Écrire à la réception
miEstadia|Mi estadía|My stay|Mon séjour
fotosReservar|Fotos y reservar|Photos and booking|Photos et réservation
duerma|Duerma sobre las nubes|Sleep above the clouds|Dormez au-dessus des nuages
duermaTexto|Vea cada habitación y reserve directo con la casa.|See every room and book directly with the lodge.|Découvrez chaque chambre et réservez directement auprès du lodge.
entrada|Llegada|Check-in|Arrivée
salida|Salida|Check-out|Départ
nochesN|noches|nights|nuits
nocheN|noche|night|nuit
hasta|Hasta|Up to|Jusqu’à
porNoche|por noche|per night|par nuit
porCama|por cama y noche|per bed per night|par lit et par nuit
segunFechas|Precio según sus fechas|Price depends on your dates|Prix selon vos dates
todas|Todas|All|Toutes
suites|Suites|Suites|Suites
cuartos|Habitaciones|Rooms|Chambres
casas|Casas|Houses|Maisons
dormis|Dormitorios|Dorms|Dortoirs
verFotos|Ver fotos y reservar|See photos and book|Voir les photos et réserver
otrasHab|Ver todas las habitaciones|See all rooms|Voir toutes les chambres
suNombre|Su nombre|Your first name|Votre prénom
pedirHab|Reservar directo|Book direct|Réserver en direct
sinComision|Reserva con la casa, sin intermediarios. No paga nada ahora.|You book with the lodge, no middlemen. Nothing to pay now.|Vous réservez auprès du lodge, sans intermédiaire. Rien à payer maintenant.
tarifaRef|Tarifa de referencia de enero de 2027. La casa confirma el valor final.|January 2027 reference rate. The lodge confirms the final price.|Tarif indicatif de janvier 2027. Le lodge confirme le prix final.
confirmaValor|La casa le confirma el valor.|The lodge will confirm the price.|Le lodge vous confirmera le prix.
motorOficial|Ver en su página oficial de reservas|See on the official booking page|Voir sur la page officielle de réservation
ocupadaFechas|Esas noches ya están reservadas. Pruebe otras fechas.|Those nights are already booked. Try other dates.|Ces nuits sont déjà réservées. Essayez d’autres dates.
libreFechas|Disponible esas noches|Available for those nights|Disponible ces nuits-là
salidaMal|La salida debe ser después de la llegada.|Check-out must be after check-in.|Le départ doit être après l’arrivée.
noCaben|Esta habitación recibe hasta|This room sleeps up to|Cette chambre accueille jusqu’à
suSolicitud|Su reserva|Your booking|Votre réservation
res_nueva|Esperando a recepción|Waiting for reception|En attente de la réception
res_confirmada|Confirmada|Confirmed|Confirmée
res_rechazada|Sin cupo|Not available|Complet
res_encasa|En la casa|In house|Sur place
res_salio|Ya salió|Checked out|Parti
fotoDe|Foto|Photo|Photo
foto_ant|Foto anterior|Previous photo|Photo précédente
foto_sig|Foto siguiente|Next photo|Photo suivante
vehiculo|¿Cómo quiere ir?|How do you want to travel?|Comment voulez-vous y aller ?
moto|Moto|Motorbike|Moto
carro|Carro 4×4|4×4 car|Voiture 4×4
motoPrecio|Recepción le confirma el precio y la hora de la moto.|Reception will confirm the motorbike price and time.|La réception vous confirmera le prix et l’heure de la moto.
pedirRecepcion|Pedir a recepción|Ask reception|Demander à la réception
llegoRecepcion|Listo, recepción ya lo vio llegar. Le responden aquí.|Done, reception has it. They will reply here.|C’est fait, la réception l’a reçu. La réponse arrivera ici.
contesto|Recepción respondió|Reception replied|La réception a répondu
ver|Ver|View|Voir
escribaMensaje|Escriba su mensaje|Write your message|Écrivez votre message
hablaRecepcion|Escriba y le responden aquí mismo.|Write and they will answer right here.|Écrivez, on vous répondra ici.
enviarMensaje|Enviar|Send|Envoyer
usted|Usted|You|Vous
responder|Responder|Reply|Répondre
respuestaPara|Responder a|Reply to|Répondre à
precioConfirmado|Precio (si aplica)|Price (if any)|Prix (le cas échéant)
rapida1|Listo, confirmado.|Done, confirmed.|C’est confirmé.
rapida2|Ya va en camino, llega en 20 minutos.|On its way, arriving in 20 minutes.|C’est en route, arrivée dans 20 minutes.
rapida3|A esa hora no hay. ¿Le sirve una hora después?|Not available then. Would an hour later work?|Pas disponible à cette heure. Une heure plus tard vous convient ?
confirmarRes|Confirmar|Confirm|Confirmer
sinCupo|No hay cupo|Not available|Complet
chocaRes|Esa habitación ya está ocupada esas noches.|That room is already taken for those nights.|Cette chambre est déjà prise ces nuits-là.
leganHoy|Llegan hoy|Arriving today|Arrivées du jour
salenHoy|Salen hoy|Leaving today|Départs du jour
enCasa|En la casa|In house|Sur place
nadieLlega|Hoy no llega nadie.|No arrivals today.|Aucune arrivée aujourd’hui.
nadieSale|Hoy no sale nadie.|No departures today.|Aucun départ aujourd’hui.
registrarLlegada|Ya llegó|Checked in|Arrivé
registrarSalida|Ya salió|Checked out|Parti
hastaEl|hasta el|until|jusqu’au
directa|Directa|Direct|Directe
otroCanal|Booking u otro|Booking or other|Booking ou autre
as_sucia|Por limpiar|To clean|À nettoyer
as_limpiando|Limpiando|Cleaning|En cours
as_limpia|Lista|Ready|Prête
as_dano|Con daño|Needs repair|À réparer
llegaHoy|Llega hoy|Arrives today|Arrive aujourd’hui
ocupada|Ocupada|Occupied|Occupée
vacia|Vacía|Empty|Vide
quienLimpia|¿Quién la limpia?|Who is cleaning?|Qui s’en occupe ?
elijaPersona|Elija una persona|Choose someone|Choisissez une personne
listaAseo|Revise antes de entregar|Check before handing over|À vérifier avant de rendre la chambre
empezar|Empezar a limpiar|Start cleaning|Commencer
dejarLista|Habitación lista|Room ready|Chambre prête
marcarSucia|Marcar por limpiar|Mark to clean|À nettoyer
reportarDano|Reportar un daño|Report a problem|Signaler un problème
queDano|¿Qué hay que arreglar?|What needs fixing?|Que faut-il réparer ?
danoArreglado|Ya se arregló|It’s fixed|C’est réparé
faltaRevisar|Marque todo lo revisado para entregarla.|Tick everything you checked to hand it over.|Cochez tout ce qui est vérifié pour la rendre.
pedidosAseo|Piden los huéspedes|Guest requests|Demandes des hôtes
hola_duenos|Hola, Phil y Valérie|Hello, Phil and Valérie|Bonjour, Phil et Valérie
resumen|Hoy|Today|Aujourd’hui
reservas|Reservas|Bookings|Réservations
nomina|Nómina|Payroll|Paie
vendidoHoy|Vendido hoy en comidas, bar y actividades|Sold today in meals, bar and activities|Vendu aujourd’hui : repas, bar et activités
ocupadasNoche|Habitaciones ocupadas|Occupied rooms|Chambres occupées
de|de|of|sur
porHacer|Falta por atender|Still to do|Reste à faire
directasTit|Reservas directas|Direct bookings|Réservations directes
ahorro|Comisión que se queda en la casa|Commission kept by the lodge|Commission économisée
ahorroNota|Calculado con una comisión de ejemplo del 15 %.|Worked out with a sample 15% commission.|Calculé avec une commission d’exemple de 15 %.
porPagar|Nómina por pagar|Payroll to pay|Paie à régler
nuevaReserva|Nueva reserva|New booking|Nouvelle réservation
canal|¿Por dónde llegó?|Where did it come from?|Par quel canal ?
crearReserva|Guardar reserva|Save booking|Enregistrer
calAntes|Semana anterior|Previous week|Semaine précédente
calDespues|Semana siguiente|Next week|Semaine suivante
porConfirmarRes|Por confirmar|To confirm|À confirmer
habitacion|Habitación|Room|Chambre
quincena|Quincena|Pay period|Quinzaine
totalPagar|Total por pagar|Total to pay|Total à payer
yaPagado|Ya pagado|Already paid|Déjà payé
pagada|Pagada|Paid|Payée
sinPagar|Por pagar|To pay|À payer
agregarPersona|Agregar persona|Add person|Ajouter une personne
editarPersona|Editar datos|Edit details|Modifier
nombreP|Nombre|Name|Nom
cargo|Trabajo|Role|Poste
salarioMes|Salario al mes|Monthly salary|Salaire mensuel
auxilioP|Recibe auxilio de transporte|Gets transport allowance|Reçoit l’aide au transport
activoP|Trabaja actualmente|Currently working|En poste
guardarP|Guardar|Save|Enregistrer
basico|Sueldo|Base pay|Salaire de base
diasN|días|days|jours
auxTransporte|Auxilio de transporte|Transport allowance|Aide au transport
saludD|Salud (4 %)|Health (4%)|Santé (4 %)
pensionD|Pensión (4 %)|Pension (4%)|Retraite (4 %)
netoPagar|Recibe|Take-home|Net à payer
agregarNovedad|Agregar novedad|Add an item|Ajouter un élément
tipoNov|¿Qué pasó?|What happened?|De quoi s’agit-il ?
cantHoras|¿Cuántas horas?|How many hours?|Combien d’heures ?
cantDias|¿Cuántos días?|How many days?|Combien de jours ?
cantValor|¿Cuánto dinero?|How much money?|Quel montant ?
agregar|Agregar|Add|Ajouter
quitar|Quitar|Remove|Retirer
medio|¿Cómo le pagó?|How did you pay?|Moyen de paiement
marcarPagada|Marcar como pagada|Mark as paid|Marquer comme payée
anularPago|Anular el pago|Undo payment|Annuler le paiement
soloRegistro|Aquí queda el registro. El dinero lo envía usted.|This keeps the record. You send the money yourself.|Ceci garde la trace. Vous envoyez l’argent vous-même.
comprobante|Imprimir comprobante|Print payslip|Imprimer le bulletin
comprobanteTit|Comprobante de pago|Payslip|Bulletin de paie
paraContador|Descargar para el contador|Download for the accountant|Télécharger pour le comptable
notaNomina|Con los valores legales de Colombia. Pida a su contador que la revise antes de pagar.|Uses Colombia’s legal rates. Have your accountant check it before paying.|Avec les taux légaux colombiens. Faites vérifier par votre comptable avant de payer.
minimoLegal|El salario no puede ser menor al mínimo legal:|Salary cannot be below the legal minimum:|Le salaire ne peut être inférieur au minimum légal :
pagadoCon|Pagado con|Paid by|Payé par
datoMal|Revise el valor.|Check the amount.|Vérifiez la valeur.
paso5|La recepción|Reception|La réception
paso6|El aseo|Housekeeping|Le ménage
menuGuia|Toque una pantalla para abrirla|Tap a screen to open it|Touchez un écran pour l’ouvrir
gHuesped|Lo que ve el huésped|What the guest sees|Ce que voit l’hôte
gHuespedTx|Toca la placa de su puerta y pide desde el celular.|They tap the plaque on their door and order from their phone.|Il touche la plaque de sa porte et commande depuis son téléphone.
gEquipo|Lo que ve el equipo|What the team sees|Ce que voit l’équipe
gEquipoTx|Cada pedido le llega solo a quien lo atiende.|Each request reaches only the person who handles it.|Chaque demande arrive à la bonne personne.
gDuenos|Lo que ven ustedes|What you see|Ce que vous voyez
gDuenosTx|Toda la casa, desde cualquier lugar.|The whole lodge, from anywhere.|Tout le lodge, où que vous soyez.
gPublico|Quien todavía no es huésped|Future guests|Les futurs hôtes
gPublicoTx|Ve las fotos y reserva directo, sin comisión de Booking.|They see the photos and book direct, with no Booking commission.|Ils voient les photos et réservent en direct, sans commission Booking.
mAdmin|Ventas del día|Today’s sales|Ventes du jour
enviado2|Respuesta enviada|Reply sent|Réponse envoyée
mHabitaciones|Todas las habitaciones|All rooms|Toutes les chambres
fotosDe|Fotos de|Photos of|Photos de
`.trim().split('\n').map(fila => {
  const [id, es, en, fr] = fila.split('|');
  return [id, {es, en, fr}];
}));