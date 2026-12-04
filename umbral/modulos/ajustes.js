(() => {
  const {db,lista,vista,panel,tabla,campo,opciones,herramientas,descargar,no,dia} = UM.gestion;
  function identidad() {
    const conf=db.conf('conjunto',{});
    for(const k of ['nombre','nit','direccion']) if(typeof conf[k]==='string') UM.conjunto[k]=conf[k];
  }
  window.addEventListener('DOMContentLoaded',identidad);
  const admin=()=>UM.usuario?.rol==='admin';
  function datos() {
    const pref=db.pref();
    return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(pref)).map(k=>[k.slice(pref.length),JSON.parse(localStorage.getItem(k))]));
  }
  function validar(archivo) {
    if(archivo.version!==1 || archivo.conjunto!==UM.conjunto.id || !Array.isArray(archivo.datos?.unidades)) throw Error();
    for(const [k,val] of Object.entries(archivo.datos)) {
      if(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) || ['constructor','prototype'].includes(k)) throw Error();
      if(!k.startsWith('conf_') && (!Array.isArray(val) || val.some(x=>!x || typeof x.id!=='string') || new Set(val.map(x=>x.id)).size!==val.length)) throw Error();
    }
    if(archivo.datos.conf_plan && !UM.PLANES.some(p=>p.id===archivo.datos.conf_plan)) throw Error();
    return archivo.datos;
  }
  function sustituir(nuevos) {
    if(!admin()) return no('Requiere Administración.');
    const pref=db.pref();
    Object.keys(localStorage).filter(k=>k.startsWith(pref)).forEach(k=>localStorage.removeItem(k));
    for(const [k,v] of Object.entries(nuevos)) localStorage.setItem(pref+k,JSON.stringify(v));
    sessionStorage.removeItem('umbral_sesion');
    setTimeout(()=>location.reload(),100);
  }
  UM.modulo({id:'ajustes',nombre:'Ajustes',grupo:'Sistema',icono:'M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-9 0v6',
    semilla(){UM.log('Habilitación de ajustes','Conjunto Mirador del Parque');},
    render(el){vista(el,v=>{
      const c=UM.conjunto;
      function editar(){v.form('Datos del conjunto',[campo('nombre','Nombre','text',c.nombre),campo('nit','NIT','text',c.nit),campo('direccion','Dirección','text',c.direccion)],d=>{
        if(!admin()) return no('Requiere Administración.');
        db.setConf('conjunto',{...db.conf('conjunto',{}),...d}); identidad(); UM.$('.top .conj').textContent=c.nombre; UM.log('Actualizó datos del conjunto');
      });}
      function clave(){v.form('Cambiar clave',[opciones('rol','Cargo',Object.entries(UM.ROLES).map(([v,r])=>({v,l:r.nombre}))),campo('clave','Nueva clave','password'),campo('repetir','Confirmar clave','password')],d=>{
        if(!admin() || d.clave.length<4 || d.clave!==d.repetir) return no('Las claves deben coincidir y tener al menos cuatro caracteres.');
        db.setConf('claves',{...db.conf('claves',{}),[d.rol]:d.clave}); UM.log('Cambió clave de cargo',UM.ROLES[d.rol].nombre);
      });}
      function restaurar(){
        const input=document.createElement('input'); input.type='file'; input.accept='application/json,.json';
        input.onchange=async()=>{try{
          const nuevo=validar(JSON.parse(await input.files[0].text()));
          v.confirmar('¿Reemplazar los datos de este conjunto con el respaldo seleccionado?',()=>sustituir(nuevo));
        }catch{no('Archivo inválido o de otro conjunto.');}}; input.click();
      }
      function borrar(){v.confirmar('¿Borrar definitivamente los datos y ajustes de este conjunto en este navegador? Descarga el respaldo si quieres conservarlos.',()=>{
        const nuevos={unidades:[],conf_semilla_base:true};
        Object.keys(UM.MOD).forEach(id=>nuevos['conf_semilla_'+id]=true);
        sustituir(nuevos);
      });}
      const exportar=()=>descargar('umbral-'+dia()+'.json',JSON.stringify({version:1,conjunto:c.id,datos:datos()},null,2),'application/json');
      const q=v.estado.q||'';
      return panel(c.nombre,`<p>${UM.esc(c.nit)} · ${UM.esc(c.direccion)}</p>`+(admin()?herramientas(v.boton('Editar conjunto',editar),v.boton('Cambiar clave',clave)):''))+
        (admin()?panel('Respaldo del conjunto',herramientas(v.boton('Descargar JSON',exportar),v.boton('Restaurar respaldo',restaurar),v.boton('Borrar datos de la demo',borrar,'rojo'))):'')+
        panel('Bitácora',v.filtro('q','Buscar en la bitácora',q)+tabla([['Fecha',x=>UM.fechaHora(x.creado)],['Usuario','usuario'],['Acción','accion'],['Detalle','detalle']],UM.buscar(lista('bitacora'),q,['usuario','accion','detalle','rol'])));
    });}
  });
})();
