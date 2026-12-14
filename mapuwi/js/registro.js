import {$,campos,campo,opciones,formulario,hoy,e,fallo,icono} from './comun.js';
import {t,traducido} from './i18n.js';

async function comprimir(archivo) {
  const url=URL.createObjectURL(archivo);
  try {
    const imagen=new Image();imagen.src=url;await imagen.decode();
    let escala=Math.min(1,1000/Math.max(imagen.width,imagen.height));
    const canvas=document.createElement('canvas');
    for(let intento=0;intento<7;intento++){
      canvas.width=Math.max(1,Math.round(imagen.width*escala));canvas.height=Math.max(1,Math.round(imagen.height*escala));
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(imagen,0,0,canvas.width,canvas.height);
      const datos=canvas.toDataURL('image/jpeg',0.6);
      if(datos.length<399000)return datos;
      escala*=0.78;
    }
    throw fallo('fotoError');
  } catch { throw fallo('fotoError'); } finally {URL.revokeObjectURL(url);}
}
export function registro(reserva,finalizar) {
  const partes=reserva.nombre.trim().split(/\s+/);
  const personas=[{nombres:partes.shift(),apellidos:partes.join(' '),correo:reserva.correo,pais_residencia:reserva.pais}];
  let indice=0,etapa='datos',hora=reserva.hora_llegada||'',acepta=false,firma='',archivoPendiente=null;
  function conservar(){
    const datos=$('#persona');if(datos){
      Object.assign(personas[indice],Object.fromEntries(campos.map(k=>[k,datos.elements[k].value])));
      archivoPendiente=datos.elements.foto.files[0]||archivoPendiente;
    }
    const f=$('#firmar'); if(f){hora=f.elements.hora.value;acepta=f.elements.acepta.checked;}
  }
  function pintar(){
    const cont=$('#registro');if(!cont)return;
    const persona=personas[indice];
    if(etapa==='datos'){
      const tipos=['CC','CE','TI','RC','PA','PEP','PPT','DNI'];
      const tipo=k=>({fecha_nacimiento:'date',telefono:'tel',correo:'email'}[k]||'text');
      const atributos=k=>k==='fecha_nacimiento'?`max="${hoy()}"`:k==='numero_documento'?'minlength="4" maxlength="120"':k==='nombres'?'minlength="2" maxlength="120"':'maxlength="120"';
      cont.innerHTML=`<span class="paso">${t('paso')} 1 / 2</span><h2>${t('documentos')}</h2><form id="persona" class="pila">
        <h3>${t(indice?'acompanante':'titular')}${indice?' '+indice:''}</h3><div class="campos">${campos.map(k=>k==='tipo_documento'?opciones(k,t(k),tipos,persona[k]):campo(k,t(k),persona[k],tipo(k),'required '+atributos(k))).join('')}</div>
        <label>${t('foto')}<input name="foto" type="file" accept="image/*" capture="environment" ${persona.foto_documento||archivoPendiente?'':'required'}></label>
        ${persona.foto_documento||archivoPendiente?`<small>${t('fotoLista')}</small>`:''}
        <div class="acciones">${indice?`<button type="button" id="anterior">${t('volver')}</button><button type="button" id="quitar">${t('quitar')}</button>`:''}
        ${indice===personas.length-1 && personas.length<Math.min(12,reserva.villa?.capacidad||12)?`<button name="accion" value="agregar">${t('agregar')}</button>`:''}
        <button class="primario" type="submit" name="accion" value="continuar">${t('siguiente')} ${icono('flecha')}</button></div></form>`;
      formulario('#persona',async(_datos,_form,b)=>{
        conservar();
        if(archivoPendiente){persona.foto_documento=await comprimir(archivoPendiente);archivoPendiente=null;}
        if(b?.value==='agregar'){personas.push({});indice++;}
        else if(indice+1<personas.length)indice++;
        else if(personas.length<Math.min(12,Number(reserva.cupos)||1)){personas.push({});indice++;}
        else etapa='firma';
        pintar();cont.scrollIntoView({block:'start'});
      });
      if(indice){
        $('#anterior').onclick=async()=>{conservar();if(archivoPendiente){persona.foto_documento=await comprimir(archivoPendiente).catch(()=>persona.foto_documento);archivoPendiente=null;}indice--;pintar();};
        $('#quitar').onclick=()=>{personas.splice(indice,1);archivoPendiente=null;indice--;pintar();};
      }
      return;
    }
    cont.innerHTML=`<span class="paso">${t('paso')} 2 / 2</span><h2>${t('normas')}</h2><p class="texto-largo">${e(traducido(reserva.guia,'normas'))}</p>
      <form id="firmar" class="pila">${campo('hora',t('horaLlegada'),hora,'time','required')}
      <label class="check"><input name="acepta" type="checkbox" required ${acepta?'checked':''}>${t('aceptar')}</label>
      <label id="indicacion">${t('firma')}</label><canvas id="firma" width="660" height="230" aria-labelledby="indicacion" tabindex="0"></canvas>
      <div class="acciones"><button id="borrar" type="button">${t('borrar')}</button><button id="editar" type="button">${t('editar')}</button>
      <button class="primario" type="submit">${t('registrar')}</button></div></form>`;
    const canvas=$('#firma'),ctx=canvas.getContext('2d');ctx.lineWidth=2.5;ctx.lineCap='round';ctx.strokeStyle='#221e1c';
    if(firma){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0);img.src=firma;}
    let origen=null;
    function punto(ev){const r=canvas.getBoundingClientRect();return [(ev.clientX-r.left)*canvas.width/r.width,(ev.clientY-r.top)*canvas.height/r.height];}
    function trazar(destino){ctx.beginPath();ctx.moveTo(...origen);ctx.lineTo(...destino);ctx.stroke();origen=destino;firma=canvas.toDataURL();}
    canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);origen=punto(ev);};
    canvas.onpointermove=ev=>{if(origen)trazar(punto(ev));};
    canvas.onpointerup=canvas.onpointercancel=()=>{origen=null;};
    let cursor=[60,115];
    canvas.onkeydown=ev=>{const paso={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[ev.key];if(paso){ev.preventDefault();origen=cursor;cursor=cursor.map((v,i)=>Math.max(1,Math.min(i?229:659,v+paso[i])));trazar(cursor);origen=null;}};
    $('#borrar').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);firma='';};
    $('#editar').onclick=()=>{conservar();etapa='datos';pintar();};
    formulario('#firmar',async(datos)=>{
      if(!firma)throw fallo('faltaFirma');
      await finalizar({p_huespedes:personas,p_hora_llegada:datos.hora,p_firma:firma});
    });
  }
  return {pintar,conservar};
}
