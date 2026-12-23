// Lee los QR de las estaciones mientras se juega, sin frenar la partida.
export class Escaner{
  constructor(video,alLeer){this.video=video;this.alLeer=alLeer;this.libre=true;this.vivo=true;this.preparar();}
  async preparar(){
    try{if('BarcodeDetector'in window&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code'))this.nativo=new BarcodeDetector({formats:['qr_code']});}catch{/* Se usa jsQR. */}
    if(!this.nativo&&this.vivo){this.worker=new Worker('escaner-worker.js');this.worker.onmessage=e=>{this.libre=true;if(e.data)this.leido(e.data);};this.lienzo=document.createElement('canvas');}
    if(this.vivo)this.reloj=setInterval(()=>this.mirar(),350);
  }
  leido(x){if(this.vivo)this.alLeer(x);}
  async mirar(){
    const v=this.video;if(!this.libre||v.readyState<2||!v.videoWidth||document.hidden)return;this.libre=false;
    if(this.nativo){try{const r=await this.nativo.detect(v);if(r[0])this.leido(r[0].rawValue);}catch{/* Siguiente cuadro. */}this.libre=true;return;}
    const k=Math.min(1,560/Math.max(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*k),h=Math.round(v.videoHeight*k);this.lienzo.width=w;this.lienzo.height=h;
    const c=this.lienzo.getContext('2d',{willReadFrequently:true});c.drawImage(v,0,0,w,h);const b=c.getImageData(0,0,w,h).data.buffer;this.worker.postMessage({b,w,h},[b]);
  }
  cerrar(){this.vivo=false;clearInterval(this.reloj);this.worker?.terminate();}
}
