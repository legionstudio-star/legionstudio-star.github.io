// ===== Módulo: Mi plan (qué tiene contratado, vencimiento, cómo funciona y cómo mejorar) =====
UM.COMO_FUNCIONA = {
  bici: [
    ['Control de bicicletas', 'Escanee el marco al entrar y valide la tarjeta o el documento autorizado al salir.', 'M3 8h4V4M17 4h4v4M21 16v4h-4M7 20H3v-4'],
  ],
  parqueadero: [
    ['Entrada del visitante', 'Portería escribe la placa y el apartamento. El sistema guarda la hora y el cupo.', 'M5 17h14M7 17l1.5-5h7L17 17M8 21v-2M16 21v-2'],
    ['Salida y cobro', 'Al salir, el sistema calcula el valor según las tarifas y entrega el recibo.', 'M3 7h18v10H3zM7 12h.01M12 12h4'],
    ['Residentes no pagan', 'Las placas registradas de residentes entran sin cobro.', 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z'],
    ['Caja y cierre de turno', 'Cada turno cierra su caja con lo recaudado. Nada se pierde entre turnos.', 'M4 7h16v12H4zM8 7V5h8v2M9 13h6'],
    ['Reportes', 'La administración ve el recaudo por día, por mes y por vigilante.', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ],
  porteria: [
    ['Visitantes', 'Registro de quién entra, a qué apartamento y quién autorizó. Salida con un toque.', 'M16 21v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8'],
    ['Correspondencia', 'Paquetes y recibos con su apartamento. Se marca cuando el residente los recoge.', 'M3 7l9 6 9-6M3 7h18v12H3z'],
    ['Minuta digital', 'Las novedades del turno quedan escritas con hora y responsable. Sin cuadernos.', 'M6 3h9l5 5v13H6zM9 13h6M9 17h6'],
  ],
  administracion: [
    ['Cuotas y cartera', 'Genere las cuotas del mes, registre pagos y vea quién debe. Paz y salvo al instante.', 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
    ['Zonas comunes', 'Reservas del salón, BBQ y demás, con reglas y estado de pago.', 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6'],
    ['PQRS', 'Peticiones, quejas y reclamos con plazo legal y seguimiento.', 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
    ['Comunicados y proveedores', 'Avisos a la comunidad y control de proveedores, contratos y facturas.', 'M3 11l18-8v18L3 13zM7 12v6'],
  ],
  integral: [
    ['Citofonía digital', 'Portería llama al celular del residente con audio y video. Él autoriza o niega con un toque.', 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z'],
    ['Asambleas', 'Convocatoria, asistencia con coeficientes, quórum y votaciones.', 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
    ['Mantenimiento', 'Plan de mantenimiento de equipos con fechas y alertas de vencidos.', 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z'],
    ['Informe al consejo', 'Un informe del mes listo para imprimir con todo lo que pasó en el conjunto.', 'M6 3h9l5 5v13H6zM9 9h2M9 13h6M9 17h6'],
  ],
};

UM.modulo({
  id: 'miplan', nombre: 'Mi plan', grupo: 'Inicio', roles: ['admin', 'supervisor'],
  icono: 'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z',
  render(el) {
    const plan = UM.planActual();
    const idx = UM.PLANES.findIndex((p) => p.id === plan.id);
    const sig = plan.id === 'bici' ? UM.PLANES.find(p => p.id === 'porteria') : UM.PLANES[idx + 1];
    const sus = UM.suscripcion || null;
    const modulos = UM.modulosDelPlan(plan.id);
    const incluidos = UM.PLANES.filter(p => p.modulos.every(id => modulos.includes(id)));
    const conj = UM.conjunto.nombre || 'el conjunto';

    let bloqueSus = '';
    if (sus && sus.vence) {
      const d = UM.diasPara ? UM.diasPara(sus.vence) : null;
      const cls = d === null ? '' : d < 0 ? 'mp-rojo' : d <= 7 ? 'mp-ocre' : 'mp-ok';
      const txt = d === null ? '' : d < 0 ? `Venció hace ${-d} ${-d === 1 ? 'día' : 'días'}. Tiene ${Math.max(0, 10 + d)} días de gracia antes de que se bloquee el acceso.`
        : d === 0 ? 'Vence hoy.' : `Faltan ${d} ${d === 1 ? 'día' : 'días'} para el próximo pago.`;
      const pago = { mensual: 'Mensual', trimestral: 'Trimestral', anual: 'Anual' }[sus.pago] || sus.pago;
      bloqueSus = `<div class="panel mp-sus ${cls}">
        <div><span class="mp-et">Forma de pago</span><b>${UM.esc(pago || '-')}</b></div>
        <div><span class="mp-et">Vence</span><b>${UM.fechaCorta ? UM.fechaCorta(sus.vence) : UM.esc(sus.vence)}</b></div>
        ${sus.valor ? `<div><span class="mp-et">Valor mensual</span><b>${UM.pesos(sus.valor)}</b></div>` : ''}
        <p class="mp-aviso">${UM.esc(txt)}</p>
        <a class="btn ${d !== null && d <= 7 ? 'oro' : 'claro'}" target="_blank" rel="noopener" href="${UM.soporteWa(`Hola, somos ${conj}. Queremos información para pagar la suscripción de UMBRAL (${plan.nombre}).`)}">Pagar o renovar por WhatsApp</a>
      </div>`;
    }

    const tarjetas = incluidos.flatMap((p) => (UM.COMO_FUNCIONA[p.id] || []).map((t) => ({ plan: p, t })));
    el.innerHTML = `
      <div class="mp-cabeza">
        <div class="mp-plan"><span class="mp-et">Su plan</span><h2>${UM.esc(plan.nombre)}</h2><p>${UM.esc(plan.lema)}</p>
          <div class="mp-niveles">${UM.PLANES.map(p => `<span class="${incluidos.includes(p) ? 'on' : ''}">${UM.esc(p.corto || p.nombre)}</span>`).join('')}</div></div>
        ${bloqueSus}
      </div>
      <div class="panel"><h2>Lo que incluye</h2>
        <div class="mp-mods">${UM.modulosDelPlan(plan.id).map((id) => UM.MOD[id]).filter((m) => m && !['tablero', 'miplan'].includes(m.id))
          .map((m) => `<a class="mp-mod" href="#/${m.id}">${UM.icono(m.icono)}<span>${UM.esc(m.nombre)}</span></a>`).join('')}</div></div>
      <div class="panel"><h2>Cómo funciona su plan</h2>
        <div class="mp-como">${tarjetas.map(({ t }) => `<div class="mp-card">${UM.icono(t[2])}<b>${UM.esc(t[0])}</b><p>${UM.esc(t[1])}</p></div>`).join('')}</div>
        <p class="nota" style="margin-top:12px">¿Prefiere verlo? En <a href="#/tutoriales">Videos tutoriales</a> hay un video de cada parte, para usted y para sus vigilantes.</p></div>
      ${sig ? `<div class="panel mp-sig"><span class="mp-et">Siguiente nivel</span><h2>${UM.esc(sig.nombre)}</h2><p>${UM.esc(sig.lema)}</p>
        <div class="mp-como">${(UM.COMO_FUNCIONA[sig.id] || []).map((t) => `<div class="mp-card">${UM.icono(t[2])}<b>${UM.esc(t[0])}</b><p>${UM.esc(t[1])}</p></div>`).join('')}</div>
        <a class="btn oro" target="_blank" rel="noopener" href="${UM.soporteWa(`Hola, somos ${conj} y tenemos ${plan.nombre}. Queremos mejorar al plan ${sig.nombre}.`)}">Quiero mejorar mi plan</a></div>`
      : `<div class="panel mp-sig"><h2>Tiene el plan más completo</h2><p>Su conjunto cuenta con todos los módulos de UMBRAL. Cualquier duda, el chat de ayuda está abajo a la derecha.</p></div>`}`;
  },
});
