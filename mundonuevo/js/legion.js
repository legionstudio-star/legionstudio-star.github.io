/* Legión en el cuarto: conversa, abre módulos y arma pedidos. Solo envía lo que el huésped confirma. */
const LEGION=window.MN_LEGION||'';
const legion={mensajes:[],esperando:false,propuesta:null};
const bcat=(l,id)=>l.find(x=>x.id===id),ent=(n,a,b)=>Math.min(b,Math.max(a,Math.floor(+n)||0));
// Convierte lo que propone la IA en un pedido válido del catálogo. Si algo no cuadra, no se ofrece.
function revisarPropuesta(p){
 if(!p||!habitacion)return null;
 const manana=API.fecha(1),fechaOk=f=>/^\d{4}-\d{2}-\d{2}$/.test(f)&&f>=manana&&f<=API.fecha(60)?f:manana;
 if(p.tipo==='bar'){
  const items=(Array.isArray(p.items)?p.items:[]).filter(i=>bcat(MN.BAR,i?.id)&&ent(i.cant,0,50)>0).map(i=>({id:i.id,cant:ent(i.cant,1,50)}));if(!items.length)return null;
  const lugar=bcat(MN.LUGARES,p.lugar)?p.lugar:'cuarto';
  return {evento:'pedido.nuevo',datos:{items,lugar,nota:''},lineas:[...items.map(i=>`${i.cant} × ${nombre(MN.BAR,i.id)}`),nombre(MN.LUGARES,lugar)],total:items.reduce((s,i)=>s+bcat(MN.BAR,i.id).precio*i.cant,0)};
 }
 if(p.tipo==='comida'){
  const c=bcat(MN.COMIDAS,p.comida);if(!c)return null;const veg=ent(p.veg,0,20)+(c.carne?0:ent(p.carne,0,20)),carne=c.carne?ent(p.carne,0,20):0;if(!(veg+carne))return null;
  const fecha=API.proxima(c.id).fecha,previa=estado.comidas.find(x=>x.cuarto===habitacion.id&&x.fecha===fecha&&x.comida===c.id);if(previa?.estado==='servida')return null;
  const alergias=(Array.isArray(p.alergias)?p.alergias:[]).filter(a=>bcat(MN.ALERGIAS,a));
  return {evento:'comida.si',datos:{fecha,comida:c.id,veg,carne,alergias,nota:String(p.nota||'').slice(0,300)},lineas:[`${tr(c.nombre)}, ${dia(fecha)}, ${c.horario}`,[veg&&`${veg} ${t('veg')}`,carne&&`${carne} ${t('carne')}`].filter(Boolean).join(', '),alergias.map(a=>nombre(MN.ALERGIAS,a)).join(', '),p.nota?String(p.nota).slice(0,300):'',previa?.estado==='avisada'?t('legionCambia'):''],total:API.precioComida(c.id,veg,carne)};
 }
 if(p.tipo==='actividad'){
  const a=bcat(MN.ACTIVIDADES,p.id);if(!a||a.modo!=='reserva')return null;const personas=ent(p.personas,1,20),fecha=fechaOk(p.fecha),hora=a.horas.includes(p.hora)?p.hora:a.horas[0];
  return {evento:'actividad.nueva',datos:{actividad:a.id,fecha,hora,personas},lineas:[tr(a.nombre),`${dia(fecha)}, ${hora}`,gente(personas)],total:API.precioActividad(a.id,personas)};
 }
 if(p.tipo==='transporte'){
  const d=bcat(MN.TRANSPORTES,p.id);if(!d)return null;const personas=ent(p.personas,1,20),fecha=fechaOk(p.fecha),hora=/^([01]\d|2[0-3]):[0-5]\d$/.test(p.hora)?p.hora:'09:00';
  const moto=p.vehiculo==='moto'||/\bmoto|scooter/i.test(legion.mensajes.filter(m=>m.role==='user').at(-1)?.content||'');
  return {evento:'transporte.nuevo',datos:{destino:d.id,fecha,hora,personas,vehiculo:moto?'moto':'carro'},lineas:[`${t(moto?'moto':'carro')}, ${tr(d.nombre)}`,`${dia(fecha)}, ${hora}`,gente(personas),t(moto?'motoPrecio':'legionConductor')],total:moto?0:d.precio};
 }
 if(p.tipo==='ayuda'){const a=bcat(MN.AYUDAS,p.id);return a?{evento:'ayuda.nueva',datos:{ayuda:a.id},lineas:[tr(a.nombre)],total:0}:null;}
 return null;
}
function pintarLegion(){
 const p=legion.propuesta,ultimo=legion.mensajes.at(-1),sug=[1,2,3].map(n=>t('legionSug'+n));
 const html=`<div class="charla" aria-live="polite"><p class="dice">${t('legionHola')}</p>${legion.mensajes.map(m=>`<p class="${m.role==='user'?'digo':'dice'}">${esc(m.content)}</p>`).join('')}${legion.esperando?`<p class="dice pensando" aria-label="${t('legionPiensa')}"><i></i><i></i><i></i></p>`:''}
 ${p?`<div class="propuesta"><strong>${t('legionRevise')}</strong><ul>${p.lineas.filter(Boolean).map(l=>`<li>${esc(l)}</li>`).join('')}</ul>${p.total?`<b>${cop(p.total)}</b>`:''}<div class="acciones">${act('legion-si',t('legionConfirmar'),'prim')}${act('legion-no',t('legionNo'),'texto')}</div></div>`:''}
 ${ultimo?.abrir&&!legion.esperando?act('legion-abrir',t('legionVer')+' '+(ultimo.abrir==='cena'?nombre(MN.COMIDAS,'cena'):t(ultimo.abrir==='aves'?'quien':ultimo.abrir)),'sec'):''}</div>
 ${legion.mensajes.length?'':`<div class="sugeridas">${sug.map((s,i)=>act('legion-sug-'+(i+1),esc(s),'sec')).join('')}</div>`}
 <form id="form-legion"><input name="m" data-prueba="legion-texto" maxlength="600" autocomplete="off" enterkeyhint="send" aria-label="${t('legionEscriba')}" placeholder="${t('legionEscriba')}"><button class="prim" data-prueba="legion-enviar" aria-label="${t('legionEnviar')}">${ico('flecha',22)}</button></form>`;
 if(panel.open&&tipoPanel==='legion'){const v=contenido.querySelector('[name=m]')?.value||'';contenido.innerHTML=html;contenido.querySelector('[name=m]').value=v;$('#titulo-panel').textContent='Legión';}
 else abrir('legion','Legión',html);
 const ch=contenido.querySelector('.charla');ch.scrollTop=ch.scrollHeight;panel.scrollTop=panel.scrollHeight;
}
async function decirLegion(txt){
 txt=txt.trim().slice(0,600);if(!txt||legion.esperando)return;
 legion.mensajes.push({role:'user',content:txt});legion.propuesta=null;legion.esperando=true;pintarLegion();
 let m,ctl=new AbortController(),reloj=setTimeout(()=>ctl.abort(),35000);
 try{
  const r=await fetch(LEGION,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({mensajes:legion.mensajes.filter(x=>!x.falla).slice(-10).map(({role,content})=>({role,content})),cuarto:habitacion.id,idioma})});
  const j=await r.json().catch(()=>({}));if(r.status===429)m={role:'assistant',content:t('legionLimite'),falla:true};else if(!r.ok||!j.respuesta)throw 0;
  else{m={role:'assistant',content:j.respuesta,abrir:j.abrir};legion.propuesta=revisarPropuesta(j.pedido);}
 }catch{m={role:'assistant',content:t('legionFalla'),falla:true};}
 clearTimeout(reloj);legion.mensajes.push(m);legion.esperando=false;
 if(panel.open&&tipoPanel==='legion'){pintarLegion();if(!document.body.classList.contains('dedo'))contenido.querySelector('[name=m]').focus();}
}
contenido.addEventListener('submit',e=>{if(e.target.id!=='form-legion')return;e.preventDefault();e.stopImmediatePropagation();const i=e.target.m,v=i.value;if(legion.esperando)return;i.value='';decirLegion(v);},true);
document.addEventListener('click',e=>{
 const id=e.target.closest('button[data-prueba]')?.dataset.prueba;if(!id||!habitacion)return;
 if(id==='legion')pintarLegion();
 else if(id.startsWith('legion-sug-'))decirLegion(t('legionSug'+id.slice(11)));
 else if(id==='legion-no'){legion.propuesta=null;pintarLegion();}
 else if(id==='legion-si'&&legion.propuesta){const p=legion.propuesta;enviar(p.evento,habitacion.id,p.datos,()=>{legion.propuesta=null;legion.confirmado=Date.now();legion.mensajes.push({role:'assistant',content:t('legionListo'),abrir:'pedidos'});pintarLegion();});}
 else if(id==='legion-abrir'&&Date.now()-(legion.confirmado||0)>700){const m=legion.mensajes.at(-1)?.abrir;salir();setTimeout(()=>abrirModulo(m),260);}
});
