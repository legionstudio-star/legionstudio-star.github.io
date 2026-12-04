import {T,CATEGORIAS} from './campos.js';
export const base=new URL('./',import.meta.url);
export const app=document.querySelector('#app');
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const urlSegura=v=>{try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}};
const rutas={
  arrow:'M4 12h15m-6-6 6 6-6 6',back:'M20 12H5m6-6-6 6 6 6',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',plus:'M12 4v16M4 12h16',check:'m4 12 5 5L20 6',panel:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',salir:'M9 4H4v16h5 M10 12h11m-5-5 5 5-5 5',save:'M4 3h13l3 3v15H4z M8 3v6h8V3 M8 21v-7h8v7',foto:'M2 7h5l2-3h6l2 3h5v14H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',wifi:'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-5 4h2',
  restaurante:'M4 2v6a3 3 0 0 0 6 0V2 M7 2v20 M17 14h3V2q-6 4-5 12h2v8',bar:'M3 4h18l-9 10z M12 14v6m-5 1h10',hotel:'M3 19V9h18v10 M6 9V4h12v5M3 15h18 M7 9v3m9-3v3',alojamiento:'m2 11 10-9 10 9 M5 10v11h14V10 M10 21v-7h4v7',
  tours:'m2 19 7-13 4 7 3-5 6 11z M7 10l2 2 2-2',transporte:'M2 5h12v12H2z M14 9h4l4 5v3h-8 M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',renta:'m4 10 2-6h12l2 6 M3 10h18v8H3z M5 18v3m14-3v3 M6 14h2m8 0h2',
  estetica:'M12 20Q2 18 3 9q6 0 9 7 3-7 9-7 1 9-9 11z M8 10l4-7 4 7',salud:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',seguridad:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z m-4 10 3 3 5-6',traduccion:'M2 4h13v10H8l-4 4v-4H2z M17 9h5v10h-3v3l-4-3H9v-3',asesoria:'M3 7h18v14H3z M8 7V4h8v3 M3 12q9 4 18 0',digital:'M6 6h12v12H6z M9 2v4m6-4v4m-6 12v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',tienda:'M3 10l2-6h14l2 6q-2 4-5 0-2 4-4 0-2 4-4 0-3 4-5 0z M5 13v8h14v-8',otro:'M3 6h18v14H3z M7 6V3h10v3 M9 13h6m-3-3v6'
};
export const icon=(name)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${rutas[name]||rutas.pin}"/></svg>`;
export const btn=(label,action,classes='',ico='')=>`<button type="button" data-act="${esc(action)}" class="${classes}">${ico?icon(ico):''}${esc(label)}</button>`;
export function marco(content,s,panel=false){
  app.innerHTML=`<header><div class="bar"><a class="brand" href="${base.href}${location.search}"><span class="logo-hueco"></span><span>QuestHub App<small>${s?.rol==='propio'||document.querySelector('#entrar-propio')||new URLSearchParams(location.search).has('propio')?'Registra tu negocio':'Registro de aliados'}</small></span></a><div class="nav"><span class="linea" id="red"></span>${s?.rol==='propio'?'':s&&!s.debe_cambiar?`<a class="navbtn" aria-label="${panel?'Inicio':'Panel de negocios'}" href="${panel?base:base+'panel/'}">${icon(panel?'back':'panel')}</a>${btn('','salir','navbtn','salir').replace('type="button"','aria-label="Cerrar sesión" type="button"')}`:''}</div></div></header><main>${content}</main><div id="mensaje" role="alert"></div>`;colocarLogo();
  pintarRed();
}
export function pintarRed(){const el=document.querySelector('#red');if(el){el.textContent=navigator.onLine?'En línea':'Sin señal';el.classList.toggle('offline',!navigator.onLine);}}
let timer;
export function aviso(msg){const n=document.querySelector('#mensaje');if(!n)return;n.textContent=msg;n.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('show'),6500);}
export function dialogo(title,html){const d=document.createElement('dialog');d.innerHTML=`<h2>${esc(title)}</h2>${html}<form method="dialog"><button>Cerrar</button></form>`;document.body.append(d);d.showModal();d.onclose=()=>d.remove();return d;}
export function confirmar(pregunta){
  const d=document.createElement('dialog');
  d.innerHTML=`<h2>${esc(pregunta)}</h2><form method="dialog" class="actions"><button value="cancelar" autofocus>Cancelar</button><button class="primary" value="confirmar">Confirmar</button></form>`;
  document.body.append(d);d.showModal();
  return new Promise(ok=>{d.onclose=()=>{const confirmado=d.returnValue==='confirmar';d.remove();ok(confirmado);};});
}
export const fecha=v=>v?new Date(v).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'}):'';
export function control(f,value,group){
  const path=esc(group+'.'+f.id),id='f-'+path.replaceAll('.','-'),name=esc(f.label),opt=f.required?'':` <small>(${T.opcional})</small>`;
  const attr=`id="${id}" data-path="${path}" ${f.required?'required':''}`;
  if(f.type==='check')return `<label class="check"><input type="checkbox" ${attr} ${value?'checked':''}>${name}</label>`;
  if(f.type==='multi')return `<fieldset data-multi="${path}" ${f.required?'data-required':''}><legend>${name}${opt}</legend><div class="chips">${f.values.map(v=>`<label><input type="checkbox" data-choice="${path}" value="${esc(v)}" ${value?.includes(v)?'checked':''}><span>${esc(v)}</span></label>`).join('')}</div></fieldset>`;
  let input;
  if(f.type==='select')input=`<select ${attr}><option value="">Selecciona</option>${f.values.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
  else if(f.type==='textarea')input=`<textarea rows="3" ${attr} ${f.maxLength?'maxlength="'+f.maxLength+'"':''}>${esc(value)}</textarea>`;
  else input=`<input ${attr} type="${f.type}" value="${esc(value)}" ${f.inputmode||['tel','email','number','url'].includes(f.type)?'inputmode="'+(f.inputmode||({number:f.step?'decimal':'numeric'}[f.type])||f.type)+'"':''} ${f.min!=null?'min="'+f.min+'"':''} ${f.max!=null?'max="'+f.max+'"':''} ${f.step?'step="'+f.step+'"':''}>`;
  return `<div class="field"><label for="${id}">${name}${opt}</label>${input}</div>`;
}
export const nombreCategoria=k=>CATEGORIAS[k]||k||'Sin categoría';
export const estado=v=>`<span class="estado e-${esc(v)}">${esc(v||'borrador')}</span>`;
export function camposHTML(list,grupo,d,obj=d[grupo]||{}){return list.filter(f=>!f.when||f.when(d)).map(f=>control(f,obj[f.id],grupo)).join('');}
export const hero=(title,subtitle,eyebrow='Cuaderno de campo')=>`<section class="hero"><div class="heroText"><div class="kicker">${icon('pin')}${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div></section>`;


// Logo flotante: un solo elemento que se mueve entre pantallas para que el giro no se reinicie.
let logoQH=null;
function colocarLogo(){const h=document.querySelector('.logo-hueco');if(!h||!window.QHIntro)return;if(!logoQH){logoQH=document.createElement('div');logoQH.className='qh-logo3d';logoQH.id='qhLogo';window.QHIntro.logoEsquina(logoQH,new URL('assets/marca/',base).href);}h.replaceWith(logoQH);}
