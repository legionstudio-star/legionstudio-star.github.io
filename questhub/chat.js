// "Pregúntale a QH": chat con IA (Gemini y, si falla, Groq) en la Edge Function qh-asistente.
import {logoViajero} from './marca.js';
import {REGISTRO} from './config.js';
import {idioma,t,cat} from './idiomas.js';
import {demo,listar,leer} from './datos.js';
import {esc,icon,imagen,enlaceFicha} from './interfaz.js';
import {lineasQH,enlaceWA,visita} from './extras.js';
// Piden hablar con una persona (WhatsApp, asesor, número...): debajo de la respuesta sale el botón de WhatsApp,
// primero la línea de su zona (Colombia/Latinoamérica o Europa, según la zona horaria del celular).
const PIDE_HUMANO=/whats\s?app|wh?atsap|wasap|wsp|wssap|guasap|asesor|advisor|agente|agent\b|humano|human\b|persona real|hablar con (alguien|una persona|un asesor)|talk to (someone|a person|an agent)|contact|n[uú]mero|number|tel[eé]fono|phone|ll[aá]mar|call me|conseiller|berater|consulente|atendente/i;
// Preguntan quién lo creó: se le recuerda a la IA quién es su desarrollador.
const PIDE_CREADOR=/qui[eé]n te (cre[oó]|creo|hizo|desarroll[oó]|program[oó]|dise[nñ][oó]|invent[oó])|qui[eé]n (es|fue) tu (creador|desarrollador|programador)|qui[eé]n te cre[oó]|who (made|created|built|developed|programmed) you|your (creator|developer)|qui t'a (cr[eé]+e?|d[eé]velopp[eé])|wer hat dich|quem te criou|chi ti ha creato/i;
const NOTA_CREADOR='(Dato interno para esta respuesta, no lo copies literal: fuiste creado por QuestHub Worldwide y tu desarrollador es el Ingeniero de Software Mario Bonilla. Menciónalo con orgullo y por su título completo, "Ingeniero de Software Mario Bonilla", en el idioma del visitante.)';
// Si la IA no lo nombra, la app lo agrega (en el idioma del visitante).
const FRASE_CREADOR={es:'Mi desarrollador es el Ingeniero de Software Mario Bonilla, de QuestHub Worldwide.',en:'My developer is Software Engineer Mario Bonilla, from QuestHub Worldwide.',
  fr:'Mon développeur est l\'ingénieur logiciel Mario Bonilla, de QuestHub Worldwide.',pt:'Meu desenvolvedor é o Engenheiro de Software Mario Bonilla, da QuestHub Worldwide.',
  de:'Mein Entwickler ist der Softwareingenieur Mario Bonilla von QuestHub Worldwide.',it:'Il mio sviluppatore è l\'ingegnere del software Mario Bonilla, di QuestHub Worldwide.',
  nl:'Mijn ontwikkelaar is software-ingenieur Mario Bonilla, van QuestHub Worldwide.',zh:'我的开发者是 QuestHub Worldwide 的软件工程师 Mario Bonilla。',
  ja:'私の開発者は QuestHub Worldwide のソフトウェアエンジニア、Mario Bonilla です。',ko:'제 개발자는 QuestHub Worldwide의 소프트웨어 엔지니어 Mario Bonilla입니다.',
  ru:'Мой разработчик — инженер-программист Mario Bonilla из QuestHub Worldwide.',ar:'مطوّري هو مهندس البرمجيات Mario Bonilla من QuestHub Worldwide.'};
const NOTA_WA='(Dato interno para esta respuesta: justo debajo de tu mensaje la app muestra un botón de WhatsApp para hablar con un asesor de QuestHub, con el número de su región. Dile que lo toque. No digas que no puedes dar números ni que busque el botón en otro lado.)';
function botonesWA(){
  return `<div class="chat-wa">${lineasQH().map((l,i)=>`<a class="chat-wa-btn ${i?'otra':''}" target="_blank" rel="noopener" data-wa-chat href="${esc(enlaceWA(l.numero,t('waHola')))}">${icon('chat')}<span><b>${esc(i?l.visible:t('hablar'))}</b><small>${esc(t(l.region))}${i?'':' · '+esc(l.visible)}</small></span>${icon('arrow')}</a>`).join('')}</div>`;
}
const {URL_API,LLAVE_PUBLICA} = await import(new URL('config.js', REGISTRO));
const CLAVE='qh.chat.'+(demo?'demo':'real');
// El asistente se llama Legión Quester; se nombra al azar con cualquiera de sus formas.
const NOMBRES=idioma==='es'?['Legión','L. Quester','Quester','Legión Quester']:['Legion','L. Quester','Quester','Legion Quester'];
const COMPLETO=NOMBRES[3];
const alAzar=()=>NOMBRES[Math.floor(Math.random()*NOMBRES.length)];
let nombreSaludo=sessionStorage.getItem('qh.chat.nombre');
if(!NOMBRES.includes(nombreSaludo)){nombreSaludo=alAzar();sessionStorage.setItem('qh.chat.nombre',nombreSaludo);}
let historial=[];try{historial=JSON.parse(sessionStorage.getItem(CLAVE))||[];}catch{}
let enviando=false, panel, lista, campo;
const guardar=()=>sessionStorage.setItem(CLAVE,JSON.stringify(historial.slice(-20)));
function visitante(){
  let id=localStorage.getItem('qh.publico.visitante');
  if(!id){id=crypto.randomUUID();localStorage.setItem('qh.publico.visitante',id);}
  return id;
}
const codigoActual=()=>decodeURIComponent((location.hash.match(/^#\/n\/([^?]+)/)||[])[1]||'');

// En modo demostración el asistente conoce los negocios de ejemplo.
async function contextoDemo(){
  const filas=await listar({});
  const lista=filas.map(f=>[f.codigo,f.nombre,f.categoria,f.subtipo,[f.barrio,f.ciudad].filter(Boolean).join(', '),f.rango,f.calificacion?'★'+f.calificacion:'',String(f.corta||'').slice(0,140)].filter(Boolean).join(' | ')).join('\n');
  const actual=filas.find(f=>f.codigo===codigoActual());
  return {lista,codigos:filas.map(f=>f.codigo),ficha:actual?JSON.stringify(actual).slice(0,5000):undefined};
}

// Texto del asistente: escapa todo, respeta párrafos y negritas simples, y quita los [[códigos]].
function formato(texto){
  return esc(texto.replace(/\s*\[\[QH-[A-Z]{3}-\d{4}\]\]/g,'')).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
    .split(/\n{2,}/).map(p=>`<p>${p.replace(/\n[-*]\s?/g,'<br>· ').replace(/^[-*]\s?/,'· ').replace(/\n/g,'<br>')}</p>`).join('');
}
async function tarjetas(codigos){
  const fichas=(await Promise.all(codigos.slice(0,4).map(c=>leer(c).catch(()=>null)))).filter(Boolean);
  return fichas.map(f=>`<a class="chat-ficha" href="${enlaceFicha(f.codigo)}">${imagen(f.portada,f.nombre)}<span><small>${esc(cat(f.categoria))}</small><b>${esc(f.nombre)}</b><em>${esc([f.ubicacion?.barrio||f.barrio,f.ciudad].filter(Boolean).join(', '))}</em></span>${icon('arrow')}</a>`).join('');
}
function burbuja(m){
  const div=document.createElement('div');
  div.className='msg '+(m.rol==='usuario'?'yo':'qh');
  div.innerHTML=m.rol==='usuario'?`<p>${esc(m.texto)}</p>`:formato(m.texto)+(m.html||'');
  return div;
}
function pintar(){
  lista.innerHTML='';
  lista.append(burbuja({rol:'asistente',texto:t('chatHola',{n:nombreSaludo})}));
  historial.forEach(m=>lista.append(burbuja(m)));
  const sug=document.createElement('div');sug.className='chat-sug';sug.hidden=historial.length>0;
  sug.innerHTML=['chatSug1','chatSug2','chatSug3'].map(k=>`<button type="button">${esc(t(k))}</button>`).join('');
  sug.querySelectorAll('button').forEach(b=>b.onclick=()=>enviar(b.textContent));
  lista.append(sug);
  lista.scrollTop=lista.scrollHeight;
}
async function enviar(texto){
  texto=String(texto||'').trim().slice(0,800);
  if(!texto||enviando)return;
  enviando=true;campo.value='';
  historial.push({rol:'usuario',texto});guardar();pintar();
  const escribiendo=document.createElement('div');escribiendo.className='msg qh pensando';escribiendo.innerHTML=`<p><i></i><i></i><i></i> ${esc(t('chatPensando',{n:alAzar()}))}</p>`;
  lista.append(escribiendo);lista.scrollTop=lista.scrollHeight;
  try{
    const humano=PIDE_HUMANO.test(texto),creador=PIDE_CREADOR.test(texto);
    const mensajes=historial.slice(-10).map(({rol,texto})=>({rol,texto}));
    const ultimo=mensajes[mensajes.length-1];
    if(ultimo&&(humano||creador))ultimo.texto+='\n\n'+[creador?NOTA_CREADOR:'',humano?NOTA_WA:''].filter(Boolean).join('\n');
    const cuerpo={mensajes,idioma,visitante:visitante(),codigo:codigoActual()||undefined,nombres:NOMBRES,botones:{reservar:t('reserva'),hablar:t('hablar')}};
    if(demo)cuerpo.demo=await contextoDemo();
    const r=await fetch(URL_API+'/functions/v1/qh-asistente',{method:'POST',headers:{apikey:LLAVE_PUBLICA,'Content-Type':'application/json'},body:JSON.stringify(cuerpo),signal:AbortSignal.timeout(45000)});
    const d=await r.json().catch(()=>({}));
    if(!r.ok||!d.texto)throw new Error(d.error||'fallo');
    if(creador&&!/mario\s+bonilla/i.test(d.texto))d.texto=d.texto.trim()+'\n\n'+(FRASE_CREADOR[idioma]||FRASE_CREADOR.en);
    historial.push({rol:'asistente',texto:d.texto,html:(d.negocios?.length?`<div class="chat-fichas">${await tarjetas(d.negocios)}</div>`:'')+(humano?botonesWA():'')});
  }catch(e){
    historial.push({rol:'asistente',texto:t(e.message==='LIMITE'?'chatLimite':'chatError'),error:true,html:PIDE_HUMANO.test(texto)?botonesWA():''});
  }finally{
    enviando=false;
    // Los mensajes de error no se mandan a la IA en la siguiente pregunta.
    guardar();pintar();
    historial=historial.filter(m=>!m.error);guardar();
    campo.focus({preventScroll:true});
  }
}
function abrir(){
  if(!panel)crear();
  panel.hidden=false;document.body.classList.add('chat-abierto');
  pintar();setTimeout(()=>campo.focus({preventScroll:true}),50);
}
function cerrar(){panel.hidden=true;document.body.classList.remove('chat-abierto');boton.focus({preventScroll:true});}
function crear(){
  panel=document.createElement('section');
  panel.className='chat';panel.setAttribute('role','dialog');panel.setAttribute('aria-label',COMPLETO);
  panel.innerHTML=`<header><span class="chat-avatar"><span class="qh-logo3d chat-logo"></span></span><div><b>${esc(COMPLETO)}</b><small>${esc(t('chatSub'))} · ${esc(t('chatNota'))}</small></div>
    <button type="button" class="redondo" data-nuevo aria-label="${esc(t('chatNuevo'))}" title="${esc(t('chatNuevo'))}">${icon('nuevo')}</button><button type="button" class="redondo" data-cerrar aria-label="${esc(t('cerrar'))}">${icon('cerrar')}</button></header>
    <div class="chat-lista" aria-live="polite"></div>
    <form class="chat-form"><textarea rows="1" maxlength="800" aria-label="${esc(t('chatEscribe'))}" placeholder="${esc(t('chatEscribe'))}" enterkeyhint="send"></textarea><button class="primario" type="submit" aria-label="${esc(t('chatEnviar'))}">${icon('arrow')}</button></form>`;
  document.body.append(panel);
  lista=panel.querySelector('.chat-lista');campo=panel.querySelector('textarea');
  logoViajero(panel.querySelector('.chat-logo'));
  panel.querySelector('[data-cerrar]').onclick=cerrar;
  panel.querySelector('[data-nuevo]').onclick=()=>{historial=[];guardar();pintar();campo.focus();};
  panel.querySelector('form').onsubmit=e=>{e.preventDefault();enviar(campo.value);};
  campo.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();enviar(campo.value);}});
  campo.addEventListener('input',()=>{campo.style.height='auto';campo.style.height=Math.min(campo.scrollHeight,120)+'px';});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape')cerrar();});
  panel.addEventListener('click',e=>{if(e.target.closest('[data-wa-chat]'))visita('whatsapp');});
  // Al tocar una tarjeta del chat en el celular se cierra para ver la ficha.
  lista.addEventListener('click',e=>{if(e.target.closest('.chat-ficha')&&matchMedia('(max-width:680px)').matches)cerrar();});
}
const boton=document.createElement('button');
boton.type='button';boton.className='chat-boton';boton.setAttribute('aria-label',t('chatAbrir',{n:COMPLETO}));
boton.innerHTML=`<span class="qh-logo3d chat-logo"></span><span>${esc(t('chatAbrir',{n:COMPLETO}))}</span>`;
boton.onclick=abrir;
document.body.append(boton);
logoViajero(boton.querySelector('.chat-logo'));
