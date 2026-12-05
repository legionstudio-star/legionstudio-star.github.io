// ===== UMBRAL · núcleo de citofonía (nivel 1: llamada por la app, WebRTC) =====
// Señalización: Supabase Realtime (broadcast + presence), sin tablas.
// Medios: WebRTC directo; STUN público y TURN configurable (coturn propio en producción).

const UMBRAL = {
  SB_URL: 'https://cbvzwwhdfxwlujmninov.supabase.co',
  SB_KEY: 'sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9',
  CONJUNTO: 'demo', // llega en el enlace (?c=<id>&n=<nombre>) y queda guardado en el celular
  CONJUNTO_NOMBRE: 'Conjunto Mirador del Parque',
  TIMBRE_SEG: 45,                       // tiempo que timbra antes de "no contestó" (aquí entrará el nivel 2)
  ICE: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    // Producción: TURN propio (coturn). Ej.:
    // { urls: 'turn:turn.umbral.co:3478', username: 'u', credential: 'c' },
  ],
};

(() => {
  const q = new URLSearchParams(location.search);
  if (q.get('c')) { localStorage.setItem('umbral_cito_c', q.get('c')); localStorage.setItem('umbral_cito_n', q.get('n') || ''); }
  UMBRAL.CONJUNTO = localStorage.getItem('umbral_cito_c') || UMBRAL.CONJUNTO;
  UMBRAL.CONJUNTO_NOMBRE = localStorage.getItem('umbral_cito_n') || UMBRAL.CONJUNTO_NOMBRE;
})();

// Apartamentos: los del sistema UMBRAL (mismo navegador) o, si no hay, los de la demo
UMBRAL.APTOS = (() => {
  try {
    const u = JSON.parse(localStorage.getItem('umbral_' + UMBRAL.CONJUNTO + '_unidades') || '[]');
    if (u.length) return u.map((x) => ({ id: x.id, torre: x.torre, apto: x.apto, nombre: x.residente }));
  } catch (e) {}
  const l = [];
  for (let t = 1; t <= 3; t++) for (let p = 1; p <= 5; p++) for (let a = 1; a <= 4; a++)
    l.push({ id: `T${t}-${p}0${a}`, torre: t, apto: `${p}0${a}` });
  return l;
})();
UMBRAL.TORRES = [...new Set(UMBRAL.APTOS.map((a) => a.torre))];

function umbralCanal(identidad, handlers) {
  const sb = supabase.createClient(UMBRAL.SB_URL, UMBRAL.SB_KEY);
  const ch = sb.channel('umbral-' + UMBRAL.CONJUNTO, {
    config: { broadcast: { self: false }, presence: { key: identidad } },
  });
  ch.on('broadcast', { event: 'sig' }, ({ payload }) => {
    if (payload.to === identidad || payload.to === '*') handlers.onSig && handlers.onSig(payload);
  });
  ch.on('presence', { event: 'sync' }, () => handlers.onPresence && handlers.onPresence(ch.presenceState()));
  ch.subscribe(async (st) => {
    if (st === 'SUBSCRIBED') {
      await ch.track({ id: identidad, desde: Date.now() });
      handlers.onReady && handlers.onReady();
    }
    handlers.onEstado && handlers.onEstado(st);
  });
  return {
    enviar: (to, tipo, datos = {}) =>
      ch.send({ type: 'broadcast', event: 'sig', payload: { to, from: identidad, tipo, ...datos } }),
    canal: ch,
  };
}

// Conexión WebRTC con ICE en cola (los candidatos pueden llegar antes que la descripción remota)
function umbralPeer(enviarIce, onRemoto) {
  const pc = new RTCPeerConnection({ iceServers: UMBRAL.ICE, iceTransportPolicy: UMBRAL.SOLO_RELAY ? 'relay' : 'all' });
  const cola = [];
  pc.onicecandidate = (e) => e.candidate && enviarIce(e.candidate.toJSON());
  pc.ontrack = (e) => onRemoto(e.streams[0]);
  return {
    pc,
    async remota(desc) {
      await pc.setRemoteDescription(desc);
      while (cola.length) await pc.addIceCandidate(cola.shift()).catch(() => {});
    },
    async ice(c) {
      if (pc.remoteDescription) await pc.addIceCandidate(c).catch(() => {});
      else cola.push(c);
    },
    cerrar() { try { pc.close(); } catch (e) {} },
  };
}

async function umbralMedios(video) {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: video ? { facingMode: 'user', width: { ideal: 640 } } : false,
    });
  } catch (e) {
    // Sin cámara: intenta solo audio
    if (video) return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    throw e;
  }
}

// Timbre sintético (sin archivos de audio)
function umbralTimbre() {
  let ctx = null, timer = null;
  const beep = () => {
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.25].forEach((d) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.35, t + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2);
      o.connect(g).connect(ctx.destination); o.start(t + d); o.stop(t + d + 0.22);
    });
    navigator.vibrate && navigator.vibrate([300, 150, 300]);
  };
  return {
    desbloquear() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); },
    sonar() { this.parar(); beep(); timer = setInterval(beep, 1800); },
    parar() { clearInterval(timer); timer = null; navigator.vibrate && navigator.vibrate(0); },
  };
}

// Avisos con la app cerrada (Web Push): función umbral-push en Supabase
UMBRAL.PUSH_URL = UMBRAL.SB_URL + '/functions/v1/umbral-push';
// Servidores para que la llamada conecte con datos 4G: STUN + TURN propio (clave temporal de 12 h)
UMBRAL.SOLO_RELAY = new URLSearchParams(location.search).has('relay'); // prueba: obliga a pasar por el TURN
async function umbralCargarIce() {
  try {
    const r = await fetch(UMBRAL.PUSH_URL + '?ice=1&c=' + encodeURIComponent(UMBRAL.CONJUNTO), { headers: { apikey: UMBRAL.SB_KEY } });
    const d = await r.json();
    if (d.iceServers && d.iceServers.length) UMBRAL.ICE = d.iceServers;
  } catch (e) {}
}
UMBRAL.ICE_LISTO = umbralCargarIce();
setInterval(umbralCargarIce, 6 * 3600 * 1000);

async function umbralAvisar(apto, datos) {
  try {
    await fetch(UMBRAL.PUSH_URL, { method: 'POST', headers: { apikey: UMBRAL.SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ c: UMBRAL.CONJUNTO, apto, ...datos }) });
  } catch (e) {}
}
async function umbralSuscribir(apto) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return 'sin-soporte';
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission !== 'granted') return 'negado';
  const reg = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const r = await fetch(UMBRAL.PUSH_URL, { headers: { apikey: UMBRAL.SB_KEY } });
  const { publica } = await r.json();
  const b64 = (s) => { const p = '='.repeat((4 - s.length % 4) % 4); const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...raw].map((c) => c.charCodeAt(0))); };
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publica) });
  await fetch(UMBRAL.SB_URL + '/rest/v1/rpc/um_push_registrar', { method: 'POST', headers: { apikey: UMBRAL.SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_conjunto: UMBRAL.CONJUNTO, p_apto: apto, p_sub: sub.toJSON() }) });
  return 'ok';
}

const umbralHora = (t = Date.now()) =>
  new Date(t).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
const umbralId = () => Math.random().toString(36).slice(2, 10);
