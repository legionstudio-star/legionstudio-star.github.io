// Solo navegación visual. Los periodos de nómina y las consultas viven en la página.
(() => {
  const barra = document.querySelector(".top");
  const enlaces = [...document.querySelectorAll(".pestanas a")];
  const secciones = enlaces.map(enlace => document.querySelector(enlace.hash));
  const resumen = document.getElementById("resumen");
  let pendiente = false;

  function actualizarBarra() {
    const borde = barra.getBoundingClientRect().bottom;
    const rectangulo = resumen.getBoundingClientRect();
    const avance = Math.min(1, Math.max(0, (borde - rectangulo.top) / rectangulo.height));
    resumen.style.setProperty("--escala-titulo", String(1 - avance * .30));
    barra.classList.toggle("compacta", rectangulo.bottom <= borde);
    let indice = 0;
    secciones.forEach((seccion, posicion) => {
      if (seccion.getBoundingClientRect().top <= borde + 45) indice = posicion;
    });
    enlaces.forEach((enlace, posicion) => {
      if (posicion === indice) enlace.setAttribute("aria-current", "location");
      else enlace.removeAttribute("aria-current");
    });
    pendiente = false;
  }

  function solicitarActualizacion() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(actualizarBarra);
  }

  window.addEventListener("scroll", solicitarActualizacion, {passive: true});
  window.addEventListener("resize", solicitarActualizacion);
  actualizarBarra();
})();
