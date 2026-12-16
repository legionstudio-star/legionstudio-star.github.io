// HÁKU · utilidades comunes
const URL_RPC='https://cbvzwwhdfxwlujmninov.supabase.co/rest/v1/rpc/hk_', CLAVE='sb_publishable_o-pcQCGPXSuvRdxovVmSIA_F9qyR1-9';
async function rpc(n,d={}){
  let r;
  try{r=await fetch(URL_RPC+n,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',apikey:CLAVE,Authorization:'Bearer '+CLAVE},body:JSON.stringify(d)});}
  catch(e){throw new Error('Sin conexión. Revisa el internet.');}
  const j=await r.json().catch(()=>null);
  if(!r.ok||j?.error)throw new Error((j?.message||j?.error||'Error').replace(/^.*?: /,''));
  return j;
}
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const millones=n=>n>=1e6?'$'+(n/1e6).toFixed(1).replace('.',',')+' M':peso(n);
const hoy=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date());
const hora=t=>new Date(t||Date.now()).toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'});
const minutos=t=>Math.max(0,Math.floor((Date.now()-new Date(t))/60000));
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.setAttribute('role','status');document.body.appendChild(e);}e.textContent=t;e.classList.add('si');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('si'),3600);}
const ICON={mas:'M12 5v14M5 12h14',menos:'M5 12h14',atras:'M15 5l-7 7 7 7',cerrar:'M6 6l12 12M18 6 6 18',campana:'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',cuenta:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',chat:'M4 5h16v11H9l-5 4z',check:'M5 12l5 5L20 7',wifi:'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',plato:'M4 13a8 8 0 0 1 16 0zM2 13h20M12 5V3',copa:'M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v6M8 21h8',toalla:'M6 3h12v18H6zM6 8h12',llave:'M14 7a4 4 0 1 1-3.5 6L4 19.5V22h3v-2h2v-2h2l1.5-1.5',alerta:'M12 3 2 20h20zM12 10v4M12 17h.01',sol:'M12 4V2M12 22v-2M4 12H2M22 12h-2M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',salida:'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11',enviar:'M3 20 21 12 3 4l2 8z',camara:'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',sonido:'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',casa:'M3 12 12 4l9 8M5 10v10h14V10',caja:'M3 7h18v13H3zM3 11h18M8 15h3',grafica:'M4 20V10M10 20V4M16 20v-7M22 20H2',reloj:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',flecha:'M5 12h14M13 6l6 6-6 6',persona:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',estrella:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',bolsa:'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2'};
const icono=(n,cls='icono')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[n]||ICON.mas}"/></svg>`;
// Sonido (requiere un toque previo del usuario)
let audio=null;
function activarSonido(){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();}catch(e){}}
function timbre(veces=2){if(!audio)return;for(let i=0;i<veces;i++){const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.28;o.type='sine';o.frequency.setValueAtTime(i%2?1046:784,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.26);}}
// PIN del equipo, guardado en este equipo
function pedirPin(alListo,base='../',clave='haku.pin',titulo='Equipo HÁKU',sub='Escribe el PIN del equipo'){
  let pin=localStorage.getItem(clave);
  const caja=document.createElement('div');caja.id='pin';caja.innerHTML=`<div class="caja"><img src="${base}media/logo-blanco.png" alt="HÁKU"><h2>${titulo}</h2><p>${sub}</p><div class="puntos">${'<i></i>'.repeat(4)}</div><div class="teclas">${[1,2,3,4,5,6,7,8,9,'',0,'←'].map(k=>k===''?'<span></span>':`<button data-k="${k}">${k}</button>`).join('')}</div><div class="err" role="alert"></div></div>`;
  document.body.appendChild(caja);let v='';
  const pintar=()=>$$('.puntos i',caja).forEach((p,i)=>p.classList.toggle('on',i<v.length));
  async function probar(p){try{await alListo(p);localStorage.setItem(clave,p);caja.hidden=true;}catch(e){v='';pintar();$('.err',caja).textContent=e.message;caja.querySelector('.caja').classList.add('sacudir');setTimeout(()=>caja.querySelector('.caja').classList.remove('sacudir'),400);localStorage.removeItem(clave);caja.hidden=false;}}
  caja.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;activarSonido();const k=b.dataset.k;if(k==='←')v=v.slice(0,-1);else if(v.length<4)v+=k;pintar();if(v.length===4)probar(v);});
  if(pin){caja.hidden=true;probar(pin);}
  return ()=>localStorage.getItem(clave);
}
