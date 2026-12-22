// ===== Módulo: Guía de inicio (primera vez del administrador) =====
// Paso a paso que se adapta al plan. Se abre sola la primera vez que entra Administración.

UM.urlResidente = (unidadId) => {
  const u = new URL('residente.html', location.href);
  u.search = '?u=' + encodeURIComponent(unidadId) + '&' + UM.citoParams();
  return u.toString();
};
UM.qr = (texto, tam = 160) => `https://api.qrserver.com/v1/create-qr-code/?size=${tam}x${tam}&margin=4&data=${encodeURIComponent(texto)}`;

// Carga la señalización de la citofonía solo cuando hace falta (para ver los celulares conectados)
UM.cargarCitofonia = () => UM._citoCarga || (UM._citoCarga = new Promise((ok, mal) => {
  const s1 = document.createElement('script');
  s1.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s1.onload = () => { const s2 = document.createElement('script'); s2.src = 'umbral.js?v=11'; s2.onload = ok; s2.onerror = mal; document.head.appendChild(s2); };
  s1.onerror = mal;
  document.head.appendChild(s1);
}));
UM.conectados = new Set();
UM.escucharConectados = async (cb) => {
  await UM.cargarCitofonia();
  if (!UM._canalAdmin) {
    UM._canalAdmin = umbralCanal('admin-' + UM.uid(), {
      onPresence(estado) {
        UM.conectados = new Set(Object.keys(estado).filter((k) => /^T\d+-/.test(k)));
        UM._cbConectados && UM._cbConectados();
      },
    });
  }
  UM._cbConectados = cb;
  cb();
};

UM.modulo({
  id: 'guia', nombre: 'Guía de inicio', grupo: 'Inicio', soloAdmin: true,
  icono: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z',
  render(el) {
    const plan = UM.planActual();
    const tiene = (id) => UM.modulosDelPlan(plan.id).includes(id);
    const pasos = [
      { id: 'bienvenida', t: 'Bienvenida' },
      { id: 'conjunto', t: 'Datos del conjunto' },
      { id: 'aptos', t: 'Torres y apartamentos' },
      { id: 'personal', t: 'Claves del personal' },
      tiene('parqueadero') && { id: 'tarifas', t: 'Tarifas de parqueadero' },
      tiene('cartera') && { id: 'cuota', t: 'Cuota de administración' },
      tiene('citofonia') && { id: 'celulares', t: 'Conectar los celulares' },
      tiene('citofonia') && { id: 'prueba', t: 'Probar la citofonía' },
      { id: 'listo', t: 'Listo' },
    ].filter(Boolean);
    let i = Math.min(UM.DB.conf('guia_paso', 0), pasos.length - 1);
    const irA = UM.DB.conf('guia_ir', null);
    if (irA) { const n = pasos.findIndex((p) => p.id === irA); if (n >= 0) i = n; UM.DB.setConf('guia_ir', null); }
    const hechos = UM.DB.conf('guia_hechos', {});

    el.innerHTML = `<div class="guia"><ol class="guia-pasos" id="gp"></ol><div class="panel guia-cuerpo" id="gc"></div></div>`;
    const ir = (n) => { i = Math.max(0, Math.min(pasos.length - 1, n)); UM.DB.setConf('guia_paso', i); pintar(); window.scrollTo(0, 0); };
    const marcar = (id) => { hechos[id] = true; UM.DB.setConf('guia_hechos', hechos); };
    const nav = (siguiente = 'Siguiente') => `<div class="guia-nav">${i > 0 ? '<button class="btn claro" data-ir="-1">Atrás</button>' : '<span></span>'}<button class="btn oro" data-ir="1">${siguiente}</button></div>`;

    const pintar = () => {
      UM.$('#gp', el).innerHTML = pasos.map((p, n) => `<li class="${n === i ? 'act' : ''} ${hechos[p.id] ? 'ok' : ''}" data-n="${n}"><span>${hechos[p.id] ? UM.icono('M20 6 9 17l-5-5') : n + 1}</span>${UM.esc(p.t)}</li>`).join('');
      UM.$$('#gp li', el).forEach((li) => li.onclick = () => ir(+li.dataset.n));
      const c = UM.$('#gc', el);
      const p = pasos[i];
      const k = UM.conjunto;
      const vistas = {
        bienvenida: () => `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Bienvenido a ${UM.esc(plan.nombre)}</h2>
          <p>Esta guía deja el sistema listo en unos 10 minutos. Puedes volver a abrirla cuando quieras desde el menú, en <b>Guía de inicio</b>.</p>
          <div class="guia-incluye">${UM.modulosDelPlan(plan.id).map((m) => UM.MOD[m]).filter((m) => m && m.id !== 'guia').map((m) => `<span>${UM.icono(m.icono)}${UM.esc(m.nombre)}</span>`).join('')}</div>
          ${nav('Empezar')}`,
        conjunto: () => `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Datos del conjunto</h2><p>Salen en los recibos, los paz y salvo y el informe al consejo.</p>
          <form id="f" class="guia-form">
            <label>Nombre<input name="nombre" value="${UM.esc(k.nombre)}" required></label>
            <label>NIT<input name="nit" value="${UM.esc(k.nit || '')}"></label>
            <label>Dirección<input name="direccion" value="${UM.esc(k.direccion || '')}"></label>
            <label>Nombre del administrador<input name="admin" value="${UM.esc(UM.DB.conf('conjunto', {}).admin || UM.usuario.nombre)}"></label>
          </form>${nav('Guardar y seguir')}`,
        aptos: () => {
          const u = UM.unidades();
          const torres = new Set(u.map((x) => x.torre)).size;
          return `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Torres y apartamentos</h2>
          <p>Hoy hay <b>${u.length} apartamentos en ${torres} torres</b>. Si tu conjunto es distinto, créalo aquí. Los números quedan como piso + apartamento (101, 102… 201…).</p>
          <form id="f" class="guia-form tres">
            <label>Torres o bloques<input name="torres" type="number" min="1" max="40" value="${torres}"></label>
            <label>Pisos por torre<input name="pisos" type="number" min="1" max="40" value="${Math.max(...u.map((x) => +String(x.apto).slice(0, -2)))}"></label>
            <label>Apartamentos por piso<input name="porPiso" type="number" min="1" max="20" value="${Math.max(...u.map((x) => +String(x.apto).slice(-2)))}"></label>
          </form>
          <p class="nota">Si cambias los números se vuelve a crear el censo con nombres de ejemplo. Los nombres reales se cargan después en <b>Residentes y unidades</b>.</p>
          <div class="guia-nav"><button class="btn claro" data-ir="-1">Atrás</button><span class="acciones"><button class="btn claro" id="mantener">Dejar como está</button><button class="btn oro" id="crear">Crear apartamentos</button></span></div>`;
        },
        personal: () => `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Claves del personal</h2>
          <p>Cada cargo entra con su clave. El portero solo ve portería; el supervisor además ve reportes y ajustes; la administración ve todo.</p>
          <form id="f" class="guia-form tres">${Object.entries(UM.ROLES).map(([r, v]) => `<label>${v.nombre}<input name="${r}" value="${UM.esc((UM.DB.conf('claves', {})[r]) || v.clave)}" required minlength="4"></label>`).join('')}</form>
          <p class="nota">Anótalas y entrégaselas a cada persona. Todo lo que hace cada uno queda en la bitácora con su nombre.</p>${nav('Guardar y seguir')}`,
        tarifas: () => {
          const t = UM.tarifas();
          return `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Tarifas del parqueadero de visitantes</h2><p>Según el reglamento del conjunto. Después puedes afinarlas en Parqueadero, en la pestaña Tarifas y cupos.</p>
          <form id="f" class="guia-form tres">
            <label>Carro: valor hora<input name="ch" type="number" value="${t.Carro.hora}"></label><label>Carro: tarifa plena 24 h<input name="cp" type="number" value="${t.Carro.plena}"></label><label>Carro: minutos de gracia<input name="cg" type="number" value="${t.Carro.gratisMin}"></label>
            <label>Moto: valor hora<input name="mh" type="number" value="${t.Moto.hora}"></label><label>Moto: tarifa plena 24 h<input name="mp" type="number" value="${t.Moto.plena}"></label><label>Moto: minutos de gracia<input name="mg" type="number" value="${t.Moto.gratisMin}"></label>
          </form>${nav('Guardar y seguir')}`;
        },
        cuota: () => `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Cuota de administración</h2>
          <p>En <b>Cartera y pagos</b> se configura el presupuesto mensual, y el sistema reparte la cuota de cada apartamento según su coeficiente. También se definen el descuento por pronto pago y el interés de mora.</p>
          <p><a class="btn claro" href="#/cartera" target="_self">Abrir Cartera y pagos en otra pestaña del menú</a></p>
          <p class="nota">Puedes hacerlo ahora o al terminar la guía.</p>${nav()}`,
        celulares: () => `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Conectar los celulares de los apartamentos</h2>
          <div class="guia-como">
            <div><b>1</b><p>Cada apartamento tiene <b>su propio enlace y su propio QR</b>. Envíaselo al residente por WhatsApp o imprime la hoja de QR.</p></div>
            <div><b>2</b><p>El residente lo abre en el celular (Chrome en Android, Safari en iPhone) y toca <b>Activar el timbre</b>. Si pregunta por micrófono y notificaciones: <b>Permitir</b>.</p></div>
            <div><b>3</b><p>Ese apartamento aparece aquí abajo como <b>conectado</b>, y en portería con el punto verde. Ya puede recibir citofonía.</p></div>
          </div>
          ${/^(localhost|127\.)/.test(location.hostname) ? '<p class="aviso">Estás abriendo el sistema desde este computador (localhost): los enlaces solo funcionarán en los celulares cuando el sistema esté publicado en internet con HTTPS.</p>' : ''}
          <p class="nota">Mientras sale la app de Play Store y App Store, el residente debe dejar la pantalla abierta o en segundo plano. Consejo para iPhone: en Safari, Compartir y luego Agregar a inicio.</p>
          <div class="barra-herr" style="margin:14px 0"><select id="ft"><option value="">Todas las torres</option>${[...new Set(UM.unidades().map((u) => u.torre))].map((t) => `<option value="${t}">Torre ${t}</option>`).join('')}</select>
            <input id="fb" placeholder="Buscar apartamento o residente"><button class="btn claro" id="hoja">${UM.icono('M6 9V3h12v6M6 18H4v-6h16v6h-2M8 14h8v7H8z')} Imprimir hoja de QR</button></div>
          <p class="conectados" id="cn">Buscando celulares conectados…</p>
          <div id="lu" class="guia-unidades"></div>${nav()}`,
        prueba: () => `<p class="guia-paso">Paso ${i + 1} de ${pasos.length}</p><h2>Probar la citofonía</h2>
          <ol class="guia-lista">
            <li>Con al menos un celular conectado (paso anterior), abre <b>Citofonía</b> en el menú. Es la pantalla de la portería.</li>
            <li>Escoge la torre y el apartamento: el punto verde indica que el celular está conectado.</li>
            <li>Escribe el nombre del visitante, el motivo y toca <b>Llamar</b>. El celular timbra y vibra.</li>
            <li>El residente contesta, ve el video de la portería, habla y toca <b>Autorizar ingreso</b> o <b>No autorizar</b>.</li>
            <li>La portería ve la respuesta al instante y queda guardada en la minuta de citofonía.</li>
          </ol>
          <p><a class="btn" href="#/citofonia">Abrir la citofonía ahora</a></p>${nav('Terminé la prueba')}`,
        listo: () => `<p class="guia-paso">Último paso</p><h2>El sistema quedó listo</h2>
          <p>Lo que sigue en el día a día:</p>
          <ul class="guia-lista"><li>Entrégale al portero su clave para trabajar en ${UM.modulosDelPlan(plan.id).map(id => UM.MOD[id]).filter(m => m?.grupo === 'Portería').map(m => UM.esc(m.nombre)).join(', ')}.</li>
          ${tiene('unidades') ? '<li>Carga los nombres y celulares reales en Residentes y unidades.</li>' : ''}
          ${tiene('cartera') ? '<li>Genera las cuotas del mes en Cartera y pagos.</li>' : ''}
          ${tiene('informe') ? '<li>A fin de mes, imprime el Informe al consejo.</li>' : ''}</ul>
          <div class="guia-nav"><button class="btn claro" data-ir="-1">Atrás</button><button class="btn oro" id="fin">Ir al tablero</button></div>`,
      };
      c.innerHTML = vistas[p.id]();
      UM.$$('[data-ir]', c).forEach((b) => b.onclick = () => {
        const d = +b.dataset.ir;
        if (d > 0 && !guardar(p.id)) return;
        ir(i + d);
      });
      if (p.id === 'aptos') {
        UM.$('#mantener', c).onclick = () => { marcar('aptos'); ir(i + 1); };
        UM.$('#crear', c).onclick = () => {
          const f = UM.$('#f', c);
          const T = +f.torres.value, P = +f.pisos.value, A = +f.porPiso.value;
          if (!(T > 0 && P > 0 && A > 0)) return UM.toast('Revisa los números', 'error');
          UM.confirmar(`Se crearán ${T * P * A} apartamentos y se reemplaza el censo actual. ¿Continuar?`, () => {
            UM.DB.setConf('semilla_base', false);
            Object.assign(UM.conjunto, { torres: T, pisos: P, aptosPiso: A });
            UM.DB.setConf('conjunto', { ...UM.DB.conf('conjunto', {}), torres: T, pisos: P, aptosPiso: A });
            UM.semillaBase();
            UM.log('Censo creado', `${T * P * A} apartamentos`);
            marcar('aptos'); UM.toast(`${T * P * A} apartamentos creados`); ir(i + 1);
          });
        };
      }
      if (p.id === 'celulares') {
        const lista = () => {
          const t = UM.$('#ft', c).value;
          const us = UM.buscar(UM.unidades().filter((u) => !t || String(u.torre) === t), UM.$('#fb', c).value, ['id', 'residente', 'apto']);
          const cn = UM.conectados;
          UM.$('#cn', c).innerHTML = `<span class="punto-v ${cn.size ? 'on' : ''}"></span> <b>${cn.size}</b> ${cn.size === 1 ? 'celular conectado' : 'celulares conectados'} ahora${cn.size ? ': ' + [...cn].sort().join(', ') : ''}`;
          UM.$('#lu', c).innerHTML = us.slice(0, 80).map((u) => {
            const url = UM.urlResidente(u.id);
            const msj = `Hola ${u.residente}, este es el enlace de la citofonía digital de ${UM.conjunto.nombre} para tu apartamento ${u.id}. Ábrelo en tu celular y toca "Activar el timbre": ${url}`;
            const cel = String(u.celular || '').replace(/\D/g, '');
            return `<div class="guia-u ${cn.has(u.id) ? 'on' : ''}">
              <img src="${UM.qr(url, 120)}" alt="QR ${u.id}" loading="lazy" width="84" height="84">
              <div class="info"><b>${u.id}</b><small>${UM.esc(u.residente)}</small>${cn.has(u.id) ? UM.etiqueta('Conectado', 'verde') : UM.etiqueta('Sin conectar')}</div>
              <div class="acc">
                <a class="btn chico verde" target="_blank" rel="noopener" href="https://wa.me/${cel.length === 10 ? '57' + cel : ''}?text=${encodeURIComponent(msj)}">${UM.icono('M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.6z')} WhatsApp</a>
                <button class="btn chico claro" data-cp="${UM.esc(url)}">Copiar enlace</button>
                <a class="btn chico claro" target="_blank" rel="noopener" href="${UM.esc(url)}">Abrir</a>
              </div></div>`;
          }).join('') + (us.length > 80 ? `<p class="nota">Mostrando 80 de ${us.length}. Usa el filtro de torre.</p>` : '');
          UM.$$('[data-cp]', c).forEach((b) => b.onclick = async () => {
            try { await navigator.clipboard.writeText(b.dataset.cp); UM.toast('Enlace copiado'); } catch (e) { prompt('Copia el enlace', b.dataset.cp); }
          });
        };
        UM.$('#ft', c).onchange = lista; UM.$('#fb', c).oninput = lista;
        UM.$('#hoja', c).onclick = () => {
          const t = UM.$('#ft', c).value;
          const us = UM.unidades().filter((u) => !t || String(u.torre) === t);
          UM.imprimir('QR de citofonía', `${UM.encabezadoImpresion()}<h2 class="c">Citofonía digital · un QR por apartamento</h2>
            <p class="c" style="font-size:11px">Escanea el QR de tu apartamento con la cámara del celular y toca "Activar el timbre".</p>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px">${us.map((u) => `<div style="border:1px dashed #999;border-radius:8px;padding:8px;text-align:center;page-break-inside:avoid">
              <img src="${UM.qr(UM.urlResidente(u.id), 200)}" width="130" height="130"><div style="font-weight:bold;font-size:15px">${u.id}</div><div style="font-size:10px">${UM.esc(UM.conjunto.nombre)}</div></div>`).join('')}</div>`);
        };
        lista();
        UM.escucharConectados(() => { if (UM.$('#lu', c)) lista(); }).catch(() => { UM.$('#cn', c).textContent = 'Sin conexión a internet: no se puede ver qué celulares están conectados.'; });
        marcar('celulares');
      }
      if (p.id === 'listo') UM.$('#fin', c).onclick = () => { marcar('listo'); UM.DB.setConf('guia_ok', true); UM.log('Guía de inicio terminada'); location.hash = '#/tablero'; };
    };

    const guardar = (id) => {
      const f = UM.$('#gc #f', el);
      if (f && !f.reportValidity()) return false;
      if (id === 'conjunto') {
        const d = { nombre: f.nombre.value.trim(), nit: f.nit.value.trim(), direccion: f.direccion.value.trim(), admin: f.admin.value.trim() };
        UM.DB.setConf('conjunto', { ...UM.DB.conf('conjunto', {}), ...d });
        Object.assign(UM.conjunto, d);
        UM.$$('.top .conj').forEach((e) => e.textContent = d.nombre);
        UM.log('Datos del conjunto', d.nombre);
      } else if (id === 'personal') {
        const cl = {}; Object.keys(UM.ROLES).forEach((r) => cl[r] = f[r].value.trim());
        UM.DB.setConf('claves', cl); UM.log('Claves del personal actualizadas');
      } else if (id === 'tarifas') {
        const tt = UM.DB.conf('tarifas', {});
        tt.Carro = { ...UM.tarifas().Carro, hora: +f.ch.value, plena: +f.cp.value, gratisMin: +f.cg.value };
        tt.Moto = { ...UM.tarifas().Moto, hora: +f.mh.value, plena: +f.mp.value, gratisMin: +f.mg.value };
        UM.DB.setConf('tarifas', tt); UM.log('Tarifas de parqueadero', 'desde la guía');
      }
      marcar(id);
      return true;
    };
    pintar();
  },
});
