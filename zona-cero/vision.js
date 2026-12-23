// Puente entre la cámara y el detector. Las cajas van de 0 a 1 dentro de un cuadrado centrado en la mira.
export class Vision{
  constructor(video){this.video=video;this.cajas=[];this.en=-9e9;this.lado=1;this.lista=false;this.activa=false;this.ms=0;this.centroY=.48;this.lienzo=document.createElement('canvas');this.lienzo.width=this.lienzo.height=320;this.c=this.lienzo.getContext('2d');}
  iniciar(){
    if(this.w)return this.promesa;this.w=new Worker('vision-worker.js');
    this.promesa=new Promise(ok=>{this.w.onmessage=({data:m})=>{
      if(m.tipo==='lista'){this.lista=true;ok(true);this.mirar();}
      if(m.tipo==='error'){console.warn('Detector:',m.e);this.fallo=true;ok(false);}
      if(m.tipo==='cajas'){this.cajas=m.cajas;this.lado=m.lado;this.en=m.en;this.ms=this.ms*.8+m.ms*.2;this.ocupada=false;this.mirar();}
    };this.w.onerror=()=>{this.fallo=true;ok(false);};});
    this.w.postMessage({tipo:'iniciar'});return this.promesa;
  }
  escala(){const v=this.video;return Math.max(innerWidth/v.videoWidth,innerHeight/v.videoHeight);} // object-fit: cover
  mirar(){
    if(!this.activa||!this.lista||this.ocupada)return;const v=this.video;
    if(v.readyState<2||!v.videoWidth){setTimeout(()=>this.mirar(),120);return;}
    this.ocupada=true;requestAnimationFrame(async()=>{
      // Se analiza solo el centro: a más zoom, recorte más pequeño y más alcance.
      const z=this.zoom||1,lado=Math.min(v.videoWidth,v.videoHeight)*.9/Math.max(1,z*.75),cx=v.videoWidth/2,cy=v.videoHeight/2+(this.centroY-.5)*innerHeight/(this.escala()*z);
      try{this.c.drawImage(v,cx-lado/2,cy-lado/2,lado,lado,0,0,320,320);const bm=await createImageBitmap(this.lienzo);this.w.postMessage({tipo:'cuadro',bm,lado,en:performance.now()},[bm]);}
      catch{this.ocupada=false;setTimeout(()=>this.mirar(),200);}
    });
  }
  encender(si){this.activa=si;if(si)this.mirar();else this.cajas=[];}
  get fresca(){return performance.now()-this.en<450;}
  // Persona bajo la mira. cerca: 0 lejos, 1 encima.
  enMira(ayuda=.05){
    if(!this.fresca)return null;let m=null;
    for(const k of this.cajas){const px=ayuda*k.w+.012,py=.02;if(.5>k.x-px&&.5<k.x+k.w+px&&.5>k.y-py&&.5<k.y+k.h+py&&(!m||k.h>m.h))m=k;}
    if(!m)return null;const alto=m.h/m.w>1.5?.17:.34,dy=(.5-m.y)/m.h,dx=Math.abs(.5-(m.x+m.w/2))/m.w;
    return{caja:m,cab:dy<alto&&dx<.24,cerca:Math.min(1,m.h*this.lado/this.video.videoHeight*1.35)};
  }
  enPantalla(k){const e=this.escala()*(this.zoom||1);return{x:innerWidth/2+(k.x+k.w/2-.5)*this.lado*e,y:innerHeight*this.centroY+(k.y-.5)*this.lado*e,h:k.h*this.lado*e};}
}
