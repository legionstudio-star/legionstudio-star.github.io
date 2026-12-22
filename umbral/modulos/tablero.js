// ===== Módulo: Tablero (resumen que se adapta al plan) =====
UM.modulo({
  id: 'tablero', nombre: 'Tablero', grupo: 'Inicio',
  icono: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  render(el) {
    const plan = UM.planActual();
    const tiene = (id) => UM.modulosDelPlan(plan.id).includes(id) && UM.MOD[id];
    const parq = UM.DB.list('parq');
    const items = tiene('parqueadero') ? [
      { l: 'Vehículos adentro', v: parq.filter((x) => !x.salida).length, s: 'parqueadero de visitantes' },
      { l: 'Recaudo parqueadero hoy', v: UM.pesos(parq.filter((x) => x.salida && UM.mismoDia(x.salida)).reduce((s, x) => s + (x.valor || 0), 0)), cls: 'oro' },
    ] : [];
    if (tiene('bicicletas')) items.push({ l: 'Bicicletas adentro', v: UM.DB.list('bicicletas').filter(b => b.adentro).length });
    if (tiene('visitantes')) items.push({ l: 'Visitantes adentro', v: UM.DB.list('visitantes').filter((x) => !x.salida).length });
    if (tiene('correspondencia')) items.push({ l: 'Paquetes por entregar', v: UM.DB.list('paquetes').filter((x) => !x.entregado).length });
    if (tiene('cartera')) {
      const cuotas = UM.DB.list('cuotas');
      const saldo = cuotas.reduce((s, c) => s + Math.max(0, (c.valor || 0) - (c.pagado || 0)), 0);
      items.push({ l: 'Cartera por cobrar', v: UM.pesos(saldo), cls: saldo ? 'alerta' : '' });
    }
    if (tiene('pqrs')) items.push({ l: 'PQRS abiertas', v: UM.DB.list('pqrs').filter((x) => x.estado !== 'Cerrada').length });
    if (tiene('reservas')) items.push({ l: 'Reservas de hoy', v: UM.DB.list('reservas').filter((x) => x.fecha === UM.hoy() && x.estado !== 'Cancelada').length });
    if (tiene('mantenimiento')) items.push({ l: 'Mantenimientos vencidos', v: UM.DB.list('mantenimientos').filter((x) => x.proxima && x.proxima < UM.hoy()).length });

    const accesos = UM.modulosVisibles().filter((m) => m.id !== 'tablero');
    const act = UM.DB.list('bitacora').slice(0, 8);
    el.innerHTML = `
      ${UM.cifras(items)}
      <div class="fila">
        <div class="panel"><h2>Accesos rápidos</h2>
          <div class="accesos">${accesos.map((m) => `<a class="acceso" href="#/${m.id}">${UM.icono(m.icono)}<span>${UM.esc(m.nombre)}</span></a>`).join('')}</div></div>
        <div class="panel"><h2>Actividad reciente</h2>
          <div class="lista">${act.map((a) => `<div class="item"><div class="info"><b>${UM.esc(a.accion)}</b><small>${UM.esc(a.detalle)} · ${UM.esc(a.usuario)} · ${UM.fechaHora(a.creado)}</small></div></div>`).join('') || '<p class="nota">Sin actividad todavía.</p>'}</div></div>
      </div>`;
  },
});
