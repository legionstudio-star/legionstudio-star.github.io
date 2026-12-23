// Todo lo que se puede ajustar del juego está aquí. Tiempos en segundos, daño en puntos de vida.
export const ARMAS={
  fusil:{n:'AR Lobo',tipo:'Fusil de asalto',auto:true,cad:.088,carg:30,rec:2,dano:26,cab:1.5,zoom:1.6,largo:.8,retro:.028,sube:.0065,boca:.24,giro:0,mano:[.36,.62],mano2:[.74,.36],mira:.02},
  subfusil:{n:'SMG Víbora',tipo:'Subfusil',auto:true,cad:.067,carg:32,rec:1.6,dano:19,cab:1.4,zoom:1.35,largo:.6,retro:.02,sube:.0048,boca:.2,giro:0,mano:[.43,.5],mano2:[.8,.34],mira:.02},
  escopeta:{n:'Escopeta Toro',tipo:'Corta distancia',auto:false,cad:.72,carg:8,rec:2.4,dano:92,cab:1.2,zoom:1.25,largo:.74,retro:.09,sube:.03,boca:.15,giro:1,mano:[.2,.45],mano2:[.8,.3],mira:.03,corto:true},
  francotirador:{n:'Sniper Cóndor',tipo:'Precisión',auto:false,cad:1.2,carg:5,rec:2.7,dano:98,cab:2,zoom:4,largo:1.1,retro:.1,sube:.034,boca:.33,giro:1,mano:[.3,.62],mano2:[.62,.45],mira:.02,mirilla:true},
  pistola:{n:'Pistola Puma',tipo:'Secundaria',auto:false,cad:.15,carg:15,rec:1.25,dano:34,cab:1.6,zoom:1.3,largo:.23,retro:.035,sube:.014,boca:.14,giro:1,mano:[.2,.7],mano2:[.22,.85],mira:.012},
};
export const UNIFORMES={rojo:['Rojo','#d3322b'],azul:['Azul','#2f62c9'],verde:['Verde','#3f8f45'],amarillo:['Amarillo','#e9c02c'],naranja:['Naranja','#e8791f'],rosado:['Rosado','#d6579b'],negro:['Negro','#22252a'],blanco:['Blanco','#eceae4']};
export const MODOS={
  royale:{n:'Battle Royale',d:'Una sola vida. El gas avanza. Gana el último en pie.',vivoUna:true},
  equipos:{n:'Duelo por equipos',d:'Dos escuadras. Reapareces a los 5 segundos.'},
  libre:{n:'Todos contra todos',d:'Cada quien por su cuenta. Gana el que más bajas haga.'},
  horda:{n:'Supervivencia',d:'Juntos contra oleadas de soldados cada vez más duras.'},
};
export const EQUIPOS={alfa:'Alfa',bravo:'Bravo'};
export const RACHAS={uav:{n:'UAV',en:3},aereo:{n:'Ataque aéreo',en:5},furia:{n:'Modo furia',en:7}};
export const CAJAS={escudo:'Escudo',botiquin:'Botiquín',chaleco:'Chaleco completo',municion:'Munición máxima',doble:'Daño doble · 15 s'};
export const REGLAS={vida:100,chaleco:50,chalecoMax:150,reaparece:5,inmune:3,escudo:150,escudoDura:10,escudosMax:2,huida:2.5,huidaEspera:11,gasEn:60,gasPaso:30,botsRoyale:20};
