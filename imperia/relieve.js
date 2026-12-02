/* Bajorrelieve del emblema original. La luminosidad determina la altura de la malla. */
(() => {
  const intro=document.querySelector('#intro'), holder=intro.querySelector('.relieve');
  const canvas=holder.querySelector('canvas'), image=holder.querySelector('img');
  const skip=document.querySelector('#omitir'), repeat=document.querySelector('#ver-emblema');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let draw=null, frame=0, timer, finish, origin, opener;
  function compile(gl,type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Sombreador no disponible');
    return shader;
  }
  function prepare(){
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
    if(!gl)return;
    const vertex='attribute vec3 point;attribute vec2 coord;varying vec2 uv;uniform float angle;void main(){float c=cos(angle),s=sin(angle);vec3 p=vec3(point.x*c+point.z*s,point.y,-point.x*s+point.z*c);float f=1.0-p.z*.22;gl_Position=vec4(p.xy*.88,-p.z*.18,f);uv=coord;}';
    const fragment='precision mediump float;varying vec2 uv;uniform sampler2D art;uniform float sweep;void main(){vec3 t=texture2D(art,uv).rgb;float v=max(max(t.r,t.g),t.b);float shine=exp(-pow((uv.x+uv.y*.19-sweep)*7.0,2.0));gl_FragColor=vec4(t*(1.05+.62*shine),smoothstep(.018,.07,v));}';
    const program=gl.createProgram();gl.attachShader(program,compile(gl,gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
    const nx=101,ny=85,helper=document.createElement('canvas');helper.width=nx;helper.height=ny;
    const ctx=helper.getContext('2d');ctx.drawImage(image,0,0,nx,ny);const rgba=ctx.getImageData(0,0,nx,ny).data;
    const vertices=[],indices=[];
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const k=y*nx+x,u=x/(nx-1),v=y/(ny-1),brightness=(rgba[k*4]+rgba[k*4+1]+rgba[k*4+2])/765;
      vertices.push(2*u-1,1-2*v,Math.sqrt(brightness)*.135,u,v);
      if(x<nx-1&&y<ny-1)indices.push(k,k+1,k+nx,k+1,k+nx+1,k+nx);
    }
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    for(const [name,size,offset] of [['point',3,0],['coord',2,12]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,offset)}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    for(const dir of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,dir,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const angle=gl.getUniformLocation(program,'angle'),sweep=gl.getUniformLocation(program,'sweep');
    canvas.width=640;canvas.height=536;gl.viewport(0,0,640,536);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);
    draw=t=>{gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(angle,-.95*Math.pow(1-Math.min(t/1900,1),2)+.06*Math.sin(t/850));gl.uniform1f(sweep,t/1550-.15);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)};
  }
  function end(){
    clearTimeout(timer);cancelAnimationFrame(frame);intro.classList.add('salida');
    finish=setTimeout(()=>{intro.hidden=true;intro.setAttribute('aria-hidden','true');document.querySelectorAll('header,main,footer').forEach(el=>el.inert=false);if(opener)opener.focus({preventScroll:true});opener=null},reduced.matches?0:350);
  }
  function display(manual){
    clearTimeout(finish);clearTimeout(timer);cancelAnimationFrame(frame);opener=manual?repeat:null;
    intro.hidden=false;intro.classList.remove('salida');intro.setAttribute('aria-hidden','false');
    document.querySelectorAll('header,main,footer').forEach(el=>el.inert=true);
    if(manual)skip.focus({preventScroll:true});
    origin=performance.now();
    function tick(now){if(draw&&!reduced.matches){draw(now-origin);holder.classList.add('listo')}else holder.classList.remove('listo');frame=requestAnimationFrame(tick)}
    frame=requestAnimationFrame(tick);timer=setTimeout(end,manual?3700:1950);
  }
  image.decode().then(()=>{try{prepare()}catch{/* La imagen original sirve en equipos sin WebGL. */}}).catch(()=>{});
  skip.onclick=end;repeat.onclick=()=>display(true);
  document.addEventListener('keydown',e=>{if(!intro.hidden&&e.key==='Escape')end()});
  let seen=false;try{seen=!!sessionStorage.getItem('imperia.entrada');sessionStorage.setItem('imperia.entrada','1')}catch{}
  if(!seen&&!reduced.matches)display(false);
})();
