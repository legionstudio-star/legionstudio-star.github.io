// Android: pantalla completa y giro automático. iPhone no lo permite: se pide girar el celular.
export function pantallaCompleta(){try{return Promise.resolve(document.documentElement.requestFullscreen?.({navigationUI:'hide'})).catch(()=>{});}catch{return Promise.resolve();}}
export function horizontal(){try{screen.orientation?.lock?.('landscape').catch(()=>{});}catch{/* iPhone. */}}
export function soltarPantalla(){try{screen.orientation?.unlock?.();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}catch{/* Nada que soltar. */}}
