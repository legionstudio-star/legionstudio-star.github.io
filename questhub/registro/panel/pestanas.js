export function pestanas(activa) {
  const nav=document.createElement('nav');
  nav.className='actions pestanas-panel';
  nav.setAttribute('aria-label','Secciones del panel');
  for(const [nombre,ruta] of [['Negocios','./'],['Solicitudes','solicitudes.html'],['Usuarios','usuarios.html'],['Estadísticas','estadisticas.html']]){
    const a=document.createElement('a');
    a.href=ruta;a.className='button';a.textContent=nombre;
    if(activa===nombre){a.classList.add('primary');a.setAttribute('aria-current','page');}
    nav.append(a);
  }
  return nav;
}
if(document.body.dataset.page==='panel'){
  // El panel existente vuelve a dibujar el contenido al iniciar sesión o navegar.
  const instalar=()=>{
    const panel=document.querySelector('main > .panel');
    if(panel&&!panel.querySelector('.pestanas-panel'))panel.querySelector('.titulo')?.after(pestanas('Negocios'));
  };
  instalar();
  new MutationObserver(instalar).observe(document.querySelector('#app'),{childList:true,subtree:true});
}

