// Cupones: el viajero pide el de una oferta y lo muestra en el local; el dueño lo revisa y lo marca como usado.
// El QR lleva a #/cupones/cobrar/<código>: sirve la cámara normal del celular, sin lector propio.
import {esc,icon,dialogo,dinero} from './interfaz.js';
import {demo} from './datos.js';
import {usuario,asegurarSesion,paginaCuenta} from './cuenta.js';
import {api,pedirSesion,cargarQR,fechaCorta,aviso} from './comunidad.js';
import {tq} from './cupones-textos.js';

const error=e=>tq({NO_EXISTE:'noExiste',YA_USADO:'yaUsado',PROPIO:'propio',LIMITE:'limite',TERMINO:'termino'}[e?.message]||'error');
const separado=c=>String(c).replace(/^(.{4})(.{4})$/,'$1 $2');
// Copia en el dispositivo, por cuenta: en el local puede no haber señal.
// Sin señal la sesión no alcanza a abrirse: el dueño de la copia se lee de la sesión guardada.
const idCuenta=()=>{
  if(demo||usuario())return demo?'demo':usuario().id;
  try{for(const k of Object.keys(localStorage))if(/^sb-.+-auth-token$/.test(k))return JSON.parse(localStorage.getItem(k))?.user?.id||'';}catch{}
  return '';
};
const clave=()=>'qh.cupones.'+idCuenta();
const guardar=l=>{try{localStorage.setItem(clave(),JSON.stringify(l));}catch{}};
const copia=()=>{if(!idCuenta())return null;try{const l=JSON.parse(localStorage.getItem(clave()));return Array.isArray(l)?l:null;}catch{return null;}};
// La copia guardada pudo vencer después: la fecha manda.
const vencido=c=>!c.usado&&(c.vencido||new Date(c.vence)<=new Date());
const estado=c=>c.usado?tq('usadoEl',{f:fechaCorta(c.usado)}):vencido(c)?tq('vencido'):tq('vence',{f:fechaCorta(c.vence)});
const precio=c=>c.ahora||c.antes?`<p class="precio-oferta">${c.antes?`<s>${esc(dinero(c.antes).split(' (')[0])}</s>`:''}${c.ahora?`<b>${esc(dinero(c.ahora))}</b>`:''}</p>`:'';

async function mostrarCupon(c){
  const d=dialogo(c.negocio?.nombre||tq('titulo'),`<div class="qr-tarjeta"><div class="qr-cuerpo"><b>${esc(c.titulo)}</b><div class="qr-codigo"></div><strong class="cupon-codigo" dir="ltr">${esc(separado(c.codigo))}</strong><small>${esc(estado(c))}</small></div><p>${esc(tq('muestra'))}</p></div>`,'hoja');
  const caja=d.querySelector('.qr-codigo');
  try{await cargarQR();const q=qrcode(0,'M');q.addData(location.origin+location.pathname+'#/cupones/cobrar/'+c.codigo);q.make();
    caja.innerHTML=q.createSvgTag({cellSize:6,margin:2,scalable:true});caja.querySelector('svg')?.setAttribute('aria-label','QR '+c.codigo);}
  catch{caja.remove();}
}
// Botón "Quiero el cupón" de cualquier oferta (ficha o comunidad).
document.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-cupon]');if(!b||b.disabled)return;
  e.preventDefault();b.disabled=true;
  try{
    if(!(await pedirSesion()))return;
    const c=await api('qh_cupon_tomar',{p_publicacion:b.dataset.cupon});
    guardar([c,...(copia()||[]).filter(x=>x.codigo!==c.codigo)]);
    if(b.isConnected)mostrarCupon(c);
  }catch(er){aviso(error(er));}finally{b.disabled=false;}
});

export async function paginaCupones(main,[vista,codigo]=[],vigente=()=>true){
  main.innerHTML='<div class="esqueleto"><div class="hueso grande"></div></div>';
  let u=demo,falla=null;
  if(!u)try{u=await asegurarSesion();}catch(e){falla=e;}
  if(!vigente())return;
  if(!u&&vista!=='cobrar'&&copia())return lista(main,vigente,true);
  if(falla)throw falla;
  if(!u){
    sessionStorage.setItem('qh.volver',location.hash);
    main.innerHTML=`<section class="lectura"><h1>${esc(tq(vista==='cobrar'?'cobrar':'titulo'))}</h1><h2 class="registrar-entra">${esc(tq('entra'))}</h2><div id="cupon-login"></div></section>`;
    return paginaCuenta(main.querySelector('#cupon-login'));
  }
  return vista==='cobrar'?cobrar(main,codigo):lista(main,vigente);
}
async function lista(main,vigente,sinRed=false){
  let l=sinRed?copia():null;
  if(!l)try{l=await api('qh_mis_cupones');guardar(l);}catch(e){l=copia();sinRed=true;if(!l)throw e;}
  if(!vigente())return;
  main.innerHTML=`<section class="lectura cupones"><h1>${esc(tq('titulo'))}</h1>${sinRed?`<p class="aviso" role="status">${esc(tq('sinRed'))}</p>`:''}
    ${l.length?`<p>${esc(tq('intro'))}</p><ul class="lista-cupones">${l.map((c,i)=>{const fin=c.usado||vencido(c);return `<li class="cupon ${fin?'cupon-fin':''}"><div><small>${esc([c.negocio?.nombre,c.negocio?.ciudad].filter(Boolean).join(' · '))}</small><h2>${esc(c.titulo)}</h2>${precio(c)}<small>${esc(estado(c))}</small></div>${fin?'':`<button type="button" class="primario" data-ver-cupon="${i}">${icon('qr')}${esc(tq('ver'))}</button>`}</li>`;}).join('')}</ul>`:
      `<div class="vacio">${icon('ticket')}<h2 class="t3">${esc(tq('vacio'))}</h2><p>${esc(tq('vacioTexto'))}</p></div>`}</section>`;
  main.querySelectorAll('[data-ver-cupon]').forEach(b=>b.onclick=()=>mostrarCupon(l[b.dataset.verCupon]));
}
function cobrar(main,codigo){
  main.innerHTML=`<section class="lectura cupones"><h1>${esc(tq('cobrar'))}</h1><p>${esc(tq('cobrarTexto'))}</p>
    <form class="form-solicitud form-cupon"><label>${esc(tq('codigo'))}<input name="codigo" dir="ltr" maxlength="12" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD 2345"></label><button class="primario">${esc(tq('revisar'))}</button></form>
    <div class="cupon-revisado" aria-live="polite"></div></section>`;
  const f=main.querySelector('form'),sale=main.querySelector('.cupon-revisado'),campo=f.elements.codigo;
  let pedido=0;
  const falla=e=>{sale.innerHTML=`<p class="error" role="alert">${esc(error(e))}</p>`;};
  const pintar=c=>{
    const sirve=!c.usado&&!vencido(c);
    sale.innerHTML=`<div class="cupon ${sirve?'cupon-ok':'cupon-fin'}"><div><span class="etq-tipo">${icon(sirve?'ok':'reloj')}${esc(sirve?tq('valido'):estado(c))}</span><h2>${esc(c.titulo)}</h2>${precio(c)}<small>${esc([c.negocio?.nombre,c.cliente?tq('cliente',{n:c.cliente}):''].filter(Boolean).join(' · '))}</small>${sirve?`<small>${esc(estado(c))}</small>`:''}</div>${sirve?`<button type="button" class="primario">${icon('ok')}${esc(tq('usar'))}</button>`:''}</div>`;
    const b=sale.querySelector('button');
    if(b)b.onclick=async()=>{b.disabled=true;
      try{pintar(await api('qh_cupon_cobrar',{p_codigo:c.codigo,p_usar:true}));aviso(tq('recibido'));campo.value='';}
      // Si falló la red no se sabe si quedó marcado: se vuelve a revisar antes de tocar otra vez.
      catch(e){if(['YA_USADO','TERMINO','NO_EXISTE'].includes(e?.message))falla(e);else{b.disabled=false;aviso(error(e));}}};
  };
  f.onsubmit=async e=>{
    e?.preventDefault();const n=++pedido,b=f.querySelector('button');b.disabled=true;sale.innerHTML='';
    try{const c=await api('qh_cupon_cobrar',{p_codigo:campo.value,p_usar:false});if(n===pedido)pintar(c);}
    catch(er){if(n===pedido)falla(er);}finally{b.disabled=false;}
  };
  if(codigo){campo.value=separado(decodeURIComponent(codigo).slice(0,12));f.onsubmit();}
}
