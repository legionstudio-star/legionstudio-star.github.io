import {demo,solicitar} from './datos.js';
import {t,idioma} from './idiomas.js';
import {dialogo,esc,icon} from './interfaz.js';
import {visita} from './extras.js';
import {datosPerfil} from './cuenta.js';
const reservables=new Set(['restaurante','bar','hotel','alojamiento','tours','transporte','renta','estetica','salud']);
export const accionSolicitud=f=>reservables.has(f.categoria)?'reserva':'info';
export function abrirSolicitud(f) {
  const yo=datosPerfil();
  let paisYo='';try{if(yo?.pais&&yo.pais!=='ZZ')paisYo=new Intl.DisplayNames([document.documentElement.lang||'es'],{type:'region'}).of(yo.pais);}catch{}
  visita('solicitud_abierta',f.codigo);
  const grupo=['restaurante','bar','hotel','alojamiento','tours','transporte'].includes(f.categoria);
  const hoy=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date());
  const d=dialogo(t(accionSolicitud(f)),`<p class="destino">${icon('pin')}${esc(f.nombre)} · ${esc(f.ciudad)}</p><form class="form-solicitud">
  <label>${t('nombre')}<input name="nombre" autocomplete="name" required maxlength="120" value="${esc(yo?.nombre||'')}"></label>
  <label>${t('contacto')}<input name="contacto" autocomplete="off" required maxlength="180" value="${esc(yo?.whatsapp||yo?.email||'')}"></label>
  <label>${t('pais')}<input name="pais" autocomplete="country-name" maxlength="90" value="${esc(paisYo)}"></label>
  <div class="par"><label>${t('fecha')}<input type="date" name="fecha" min="${hoy}" ${reservables.has(f.categoria)?'required':''}></label>
  ${grupo?`<label>${t('personas')}<input type="number" name="personas" min="1" step="1" value="1" required></label>`:''}</div>
  <label>${t('mensaje')} <small>(${t('opcional')})</small><textarea name="mensaje" rows="2" maxlength="1800"></textarea></label>
  <label class="consentir"><input type="checkbox" required><span>${t('autorizar')}</span></label>
  <p role="alert" class="error" hidden></p><button class="primario" type="submit">${t('enviar')} ${icon('arrow')}</button></form>`,'hoja');
  const form=d.querySelector('form'), error=form.querySelector('[role=alert]'), enviar=form.querySelector('[type=submit]');
  form.onsubmit=async e=>{
    e.preventDefault();if(enviar.disabled)return;
    const datos=new FormData(form),valor=k=>String(datos.get(k)||'').trim();
    const contacto=valor('contacto');
    error.hidden=true;
    if(!valor('nombre')||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto)||/^\+?[\d\s().-]+$/.test(contacto)&&/^\d{7,15}$/.test(contacto.replace(/\D/g,'')))){
      error.textContent=t('DATOS');error.hidden=false;form.elements.contacto.focus();return;
    }
    enviar.disabled=true;enviar.textContent=t('enviando');
    try{
      const respuesta=await solicitar({p_codigo:f.codigo,p_nombre:valor('nombre'),p_contacto:contacto,p_fecha:valor('fecha')||null,
        p_personas:grupo?Number(valor('personas')):null,p_mensaje:valor('mensaje'),p_idioma:idioma,p_pais:valor('pais')});
      if(!respuesta?.ok||respuesta.numero==null)throw new Error('fallo');
      if(!d.open)return;
      d.querySelector('.dialog-head h2').textContent=t('exito');d.querySelector('.destino').remove();
      form.outerHTML=`<div class="exito">${icon('check')}<strong>#${esc(respuesta.numero)}</strong><p>${t(demo?'simulado':'asesor')}</p><button class="primario" data-fin>${t('cerrar')}</button></div>`;
      d.querySelector('[data-fin]').onclick=()=>d.close();d.querySelector('[data-fin]').focus();
    }catch(err){
      error.textContent=t(['LIMITE','DATOS','FECHA','PERSONAS','NO_EXISTE'].includes(err.message)?err.message:'fallo');error.hidden=false;
      enviar.disabled=false;enviar.textContent=t('enviar');
    }
  };
}

