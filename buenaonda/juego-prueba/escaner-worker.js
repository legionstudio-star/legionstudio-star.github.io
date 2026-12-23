importScripts('vendor/jsqr.js');
onmessage=({data:{b,w,h}})=>{let q=null;try{q=jsQR(new Uint8ClampedArray(b),w,h,{inversionAttempts:'dontInvert'});}catch{/* Cuadro ilegible. */}postMessage(q?q.data:'');};
