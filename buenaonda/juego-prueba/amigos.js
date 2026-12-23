import { Sala,codigoSala } from './sala.js';
import { MotorRed } from './motor-red.js';
import { tr } from './textos-red.js';
import { pantallaCompleta,horizontal,soltarPantalla } from './pantalla.js';
import { t } from './idioma.js';
import { persistente,premioGrupo,cerrarPartida } from './datos.js';
const $=id=>document.getElementById(id);
const nodo=(tag,texto,clase)=>{const n=document.createElement(tag);if(texto!==undefined)n.textContent=texto;if(clase)n.className=clase;return n;};
export function instalarAmigos({obtenerMotor,obtenerAudio,pedirCamara,pedirSensores,volver,estacion,refrescar}){
  let sala=null,stream=null,sensores=false,entrando=false,ronda='',evento=0,iniciando=false,finalMostrado='',formaIntento=null;
  const ganados=new Map();
  const panel=nodo('dialog',undefined,'panel panel-amigos');panel.id='amigos';
  panel.innerHTML=`<div class="panel-interior"><button id="amigos-cerrar" class="cerrar boton-icono" aria-label="Volver">×</button>
    <p class="subtitulo">Buena Onda · Palomino</p><h2 data-red="titulo"></h2>
    <div id="amigos-form"><p data-red="intro"></p><label class="campo"><span data-red="nombre"></span><input id="amigos-nombre" maxlength="20" autocomplete="nickname"></label>
    <div class="campos-sala"><label class="campo"><span data-red="modo"></span><select id="amigos-modo"><option value="coop" data-red="coop"></option><option value="libre" data-red="libre"></option><option value="equipos" data-red="equipos"></option></select></label>
    <label class="campo"><span data-red="duracion"></span><select id="amigos-duracion"><option value="60">60 s</option><option value="90">90 s</option><option value="120">120 s</option></select></label></div>
    <button id="amigos-crear" class="boton principal" data-red="crear"></button><div class="separador-sala"></div>
    <label class="campo"><span data-red="codigo"></span><input id="amigos-codigo" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" pattern="[A-Za-z]{4}"></label>
    <button id="amigos-unir" class="boton suave" data-red="unirse"></button><p class="nota" data-red="qrAyuda"></p></div>
    <div id="amigos-lobby" hidden><div class="sala-cabecera"><div><small data-red="sala"></small><strong id="sala-codigo"></strong><p id="sala-resumen"></p></div><div id="sala-qr" role="img"></div></div>
    <p id="sala-reglas"></p><label class="campo"><span data-red="copiar"></span><input id="sala-url" readonly></label><button id="sala-copiar" class="boton suave" data-red="copiar"></button><p id="sala-local" class="nota" hidden data-red="local"></p>
    <div id="sala-jugadores"></div><button id="sala-equilibrar" class="boton suave" data-red="equilibrar"></button>
    <div id="sala-ajustes" class="campos-sala"><label class="campo"><span data-red="modo"></span><select id="sala-modo"><option value="coop" data-red="coop"></option><option value="libre" data-red="libre"></option><option value="equipos" data-red="equipos"></option></select></label><label class="campo"><span data-red="duracion"></span><select id="sala-duracion"><option value="60">60 s</option><option value="90">90 s</option><option value="120">120 s</option></select></label></div>
    <p class="nota" data-red="instrucciones"></p><button id="sala-empezar" class="boton principal" data-red="empezar"></button><p id="sala-espera" class="nota"></p><button id="sala-salir" class="boton texto" data-red="salir"></button></div>
    <p id="amigos-estado" class="aviso" role="status"></p><div id="amigos-error" hidden><button id="amigos-reintentar" class="boton suave" data-red="reintentar"></button><button id="amigos-solo" class="boton principal" data-red="solo"></button></div></div>`;
  document.body.append(panel);
  const marcador=nodo('div',undefined,'red-marcador');marcador.id='red-marcador';marcador.hidden=true;
  marcador.innerHTML='<div id="red-resumen"></div><ol id="red-tabla"></ol>';$('partida').append(marcador);
  const overlay=nodo('div');overlay.id='red-ambiente';overlay.setAttribute('aria-hidden','true');$('mundo').after(overlay);
  const cuenta=nodo('div');cuenta.id='red-cuenta';cuenta.hidden=true;cuenta.setAttribute('role','status');$('partida').append(cuenta);
  const herramientas=nodo('div');herramientas.id='red-herramientas';herramientas.hidden=true;
  herramientas.innerHTML='<p id="red-vida" role="status"></p><div id="red-poderes" class="red-poderes"></div><small id="red-cargas"></small>';
  $('partida').append(herramientas);
  const fin=nodo('dialog',undefined,'panel resultado final-red');fin.id='final-red';
  fin.innerHTML='<div class="panel-interior"><div class="confeti-red" aria-hidden="true"></div><p class="subtitulo">Buena Onda · Palomino</p><h2 data-red="final"></h2><p id="red-ganador"></p><div id="red-podio"></div><p id="red-mvp"></p><ol id="red-final-tabla"></ol><div id="red-premio"></div><button id="red-revancha" class="boton principal" data-red="revancha"></button><p id="red-espera-revancha" class="nota" data-red="esperaRevancha"></p><button id="red-salir-final" class="boton suave" data-red="salir"></button></div>';
  document.body.append(fin);
  const boton=$('jugar-amigos');
  function traducir(){document.querySelectorAll('[data-red]').forEach(n=>n.textContent=tr(n.dataset.red));$('amigos-cerrar').ariaLabel=tr('cerrar');$('red-tabla').ariaLabel=tr('tabla');}
  function estado(texto){$('amigos-estado').textContent=texto;}
  function abrir(){traducir();if(!panel.open)panel.showModal();}
  function fallo(causa){
    estado(tr(causa==='codigo'?'codigoError':causa in {llena:1,encurso:1,inexistente:1,ocupada:1}?causa:'conexion'));
    $('amigos-error').hidden=false;$('sala-empezar').disabled=true;fin.close();abrir();
    if(obtenerMotor()?.red){obtenerMotor().disparando=false;obtenerMotor().estado='pausado';}
  }
  // Entre rondas la cámara duerme sin cerrarse: la revancha no vuelve a pedir permiso.
  function dormirCamara(si){stream?.getVideoTracks().forEach(t=>t.enabled=!si);}
  function liberar(){stream?.getTracks().forEach(t=>t.stop());stream=null;}
  async function salir(){
    const anterior=sala;sala=null;entrando=false;ronda='';finalMostrado='';iniciando=false;liberar();
    if(obtenerMotor())obtenerMotor().red=null;
    marcador.hidden=true;herramientas.hidden=true;cuenta.hidden=true;overlay.className='';panel.close();fin.close();$('amigos-lobby').hidden=true;$('amigos-form').hidden=false;$('amigos-error').hidden=true;
    document.querySelector('#pausa [data-t="pausatexto"]').textContent=t('pausatexto');volver();await anterior?.salir();
  }
  async function entrar(crear){
    if(entrando)return;
    if(!obtenerMotor()){estado(tr('cargando'));return;}
    const nombre=$('amigos-nombre').value.trim();if(!nombre){estado(tr('nombreFalta'));$('amigos-nombre').focus();return;}
    const codigo=crear?codigoSala():$('amigos-codigo').value.trim().toUpperCase();
    if(!/^[A-Z]{4}$/.test(codigo)){estado(tr('codigoError'));return;}
    entrando=true;$('amigos-error').hidden=true;estado(tr('conectando'));$('amigos-crear').disabled=$('amigos-unir').disabled=true;
    // Solicitudes de permisos dentro del gesto del usuario, antes de esperar la red.
    const sensoresPromesa=pedirSensores(),camaraPromesa=pedirCamara();obtenerAudio().iniciar($('usar-sonido').checked,$('usar-musica').checked,document.documentElement.lang);pantallaCompleta();
    formaIntento={crear};const nueva=new Sala({cambio:actualizar,error:fallo});sala=nueva;
    try{
      const permisos=await Promise.all([sensoresPromesa,camaraPromesa]);
      if(sala!==nueva){permisos[1]?.getTracks().forEach(t=>t.stop());return;}
      [sensores,stream]=permisos;
      await nueva.entrar({codigo,nombre,crear,modo:$('amigos-modo').value,duracion:Number($('amigos-duracion').value),estacion});
      if(sala!==nueva)return;
      estado('');$('amigos-form').hidden=true;$('amigos-lobby').hidden=false;actualizar(nueva.estado);dibujarQR(codigo);
    }catch(e){if(sala===nueva){await nueva.salir();sala=null;liberar();fallo(e.message);}}
    finally{entrando=false;$('amigos-crear').disabled=$('amigos-unir').disabled=false;}
  }
  async function dibujarQR(codigo){
    const url=new URL('index.html',location.href);url.searchParams.set('sala',codigo);$('sala-url').value=url.href;
    $('sala-local').hidden=!['localhost','127.0.0.1'].includes(url.hostname);$('sala-qr').replaceChildren();$('sala-qr').ariaLabel=tr('sala')+' '+codigo;
    try{
      if(!window.qrcode)await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='vendor/qrcode-1.4.4.js';script.onload=resolve;script.onerror=reject;document.head.append(script);});
      if(sala?.codigo!==codigo)return;const qr=window.qrcode(0,'M');qr.addData(url.href);qr.make();$('sala-qr').innerHTML=qr.createSvgTag({cellSize:3,margin:12,scalable:true});
    }catch{estado(tr('sinQR'));}
  }
  async function iniciar(s){
    if(iniciando||ronda===s.partida)return;iniciando=true;const actual=sala;
    ronda=s.partida;evento=0;finalMostrado='';panel.close();fin.close();$('pausa').close();
    $('inicio').hidden=true;$('partida').hidden=false;document.body.classList.add('jugando');
    const motor=obtenerMotor();motor.red=null;dormirCamara(false);horizontal();motor.redimensionar();await motor.iniciar({estacion:s.estacion,stream,sensores});
    if(sala!==actual||ronda!==s.partida){motor.abandonar();iniciando=false;return;}
    motor.red=new MotorRed(motor,sala,hud);motor.alTerminar=()=>{};marcador.hidden=false;herramientas.hidden=false;
    document.querySelector('#pausa [data-t="pausatexto"]').textContent=tr('pausa');iniciando=false;actualizar(sala.estado);
  }
  function actualizar(s){
    if(!sala)return;traducir();const host=sala.anfitrion;
    if(s.fase==='lobby'){
      if(ronda){obtenerMotor().red=null;obtenerMotor().stream=null;obtenerMotor().abandonar();dormirCamara(true);ronda='';$('partida').hidden=true;$('inicio').hidden=false;document.body.classList.remove('jugando');marcador.hidden=true;herramientas.hidden=true;cuenta.hidden=true;fin.close();abrir();}
      $('sala-codigo').textContent=sala.codigo;$('sala-resumen').textContent=tr(s.modo)+' · '+s.duracion+' s';
      $('sala-reglas').textContent=tr(s.modo==='coop'?'reglasCoop':s.modo==='libre'?'reglasLibre':'reglasEquipos');
      $('sala-modo').value=s.modo;$('sala-duracion').value=String(s.duracion);
      $('sala-ajustes').hidden=!host;$('sala-equilibrar').hidden=!host||s.modo!=='equipos';$('sala-empezar').hidden=!host;
      const miembros=s.jugadores.filter(p=>p.conectado);$('sala-empezar').disabled=miembros.length<2;
      $('sala-espera').textContent=miembros.length<2?tr('faltan'):host?'':tr('espera');
      const firma=JSON.stringify([s.jugadores,s.host,s.modo,document.documentElement.lang]);
      if($('sala-jugadores').dataset.firma!==firma){
        $('sala-jugadores').dataset.firma=firma;$('sala-jugadores').replaceChildren();
        for(const p of miembros){
          const fila=nodo('div',undefined,'jugador-sala '+p.equipo);const avatar=nodo('b',p.nombre.slice(0,1),'avatar-sala');avatar.style.background=s.modo==='equipos'?(p.equipo==='selva'?'#1f4d3a':'#f4b43a'):p.color;
          const info=nodo('div');info.append(nodo('strong',p.nombre+(p.id===sala.id?' · '+tr('tu'):'')),nodo('small',p.id===s.host?tr('host'):s.modo==='equipos'?tr(p.equipo):''));fila.append(avatar,info);
          if(s.modo==='equipos'&&host){const select=nodo('select');select.ariaLabel=p.nombre+' · '+tr('equipos');for(const e of ['selva','sol']){const o=nodo('option',tr(e));o.value=e;select.append(o);}select.value=p.equipo;select.onchange=()=>sala.equipo(p.id,select.value);fila.append(select);}
          $('sala-jugadores').append(fila);
        }
      }
    }else if(s.fase==='jugando'){
      if(ronda!==s.partida){iniciar(s);return;}
      const motor=obtenerMotor();
      for(const e of s.eventos)if(e.n>evento){
        evento=e.n;const p=s.jugadores.find(p=>p.id===e.de),q=s.jugadores.find(p=>p.id===e.a);if(!p)continue;
        let texto='';
        if(e.tipo==='combo')texto=tr('feedCombo',{nombre:p.nombre,combo:tr(e.nivel===2?'doble':e.nivel===3?'triple':'racha',{n:e.nivel})});
        if(e.tipo==='jefe')texto=tr('feedJefe',{nombre:s.modo==='equipos'?tr(e.equipo):s.modo==='coop'?tr('grupo'):p.nombre});
        if(e.tipo==='poder'||e.tipo==='sabotaje')texto=tr('feedPoder',{nombre:p.nombre,poder:tr(e.poder)})+(q?' · '+q.nombre:'');
        if(e.tipo==='revivir')texto=tr('feedRevivir',{nombre:p.nombre,otro:q?.nombre||''});
        if(['caido','regreso','anfitrion'].includes(e.tipo))texto=tr(e.tipo==='caido'?'feedCaido':e.tipo==='regreso'?'feedRegreso':'feedHost',{nombre:p.nombre});
        if(texto)motor.aviso(texto);if(e.tipo==='poder'){motor.pop(tr(e.poder));motor.vibrar('poder');}if(e.tipo==='jefe'){motor.pop(tr('feedJefe',{nombre:p.nombre}));motor.efecto(null,undefined,true);}
      }
      actualizarTabla(s);selecciones(s);
    }else if(s.fase==='final')mostrarFinal(s);
  }
  function actualizarTabla(s){
    const equipo=e=>s.jugadores.filter(p=>p.equipo===e).reduce((n,p)=>n+p.puntos,0);
    $('red-resumen').textContent=s.modo==='equipos'?`${tr('selva')} ${equipo('selva')}  /  ${tr('sol')} ${equipo('sol')}`:s.modo==='coop'?tr('grupo')+' '+s.jugadores.reduce((n,p)=>n+p.puntos,0):tr('tabla');
    const orden=[...s.jugadores].sort((a,b)=>b.puntos-a.puntos||a.orden-b.orden);$('red-tabla').replaceChildren(...orden.map((p,i)=>{const n=nodo('li',`${i+1}. ${p.nombre} ${p.puntos}`);n.classList.toggle('soy-yo',p.id===sala.id);return n;}));
  }
  // Un toque = un poder. El objetivo se elige solo: el rival que va ganando o el compañero caído.
  function blanco(s,p,poder){
    if(poder==='escudo')return p;
    const otros=s.jugadores.filter(q=>q.conectado&&q.id!==p.id);
    if(poder==='revivir')return otros.find(q=>q.vida===0&&(s.modo==='coop'||q.equipo===p.equipo));
    return otros.filter(q=>q.vida>0&&(s.modo==='libre'||q.equipo!==p.equipo)).sort((a,b)=>poder==='cangrejo'?b.combo-a.combo:b.puntos-a.puntos)[0];
  }
  function selecciones(s){
    const caja=$('red-poderes'),modo=s.modo+document.documentElement.lang;
    if(caja.dataset.modo===modo)return;caja.dataset.modo=modo;
    const poderes=s.modo==='coop'?['escudo','revivir']:s.modo==='equipos'?['lluvia','cangrejo','niebla','escudo','revivir']:['lluvia','cangrejo','niebla'];
    caja.replaceChildren(...poderes.map(k=>{const b=nodo('button',tr(k+'Corto'));b.type='button';b.dataset.poder=k;b.ariaLabel=tr(k);b.onclick=()=>{
      const yo=sala?.estado?.jugadores.find(p=>p.id===sala.id),q=yo&&blanco(sala.estado,yo,k);
      if(!q){obtenerMotor().aviso(tr('sinObjetivo'));return;}sala.accion('poder',{poder:k,a:q.id});};return b;}));
  }
  function hud(tiempo,p){
    if(!sala)return;
    cuenta.hidden=tiempo>=0;cuenta.textContent=tiempo<0?String(Math.min(3,Math.ceil(-tiempo))):'';
    overlay.classList.toggle('lluvia',p.lluvia>tiempo);overlay.classList.toggle('niebla',p.niebla>tiempo);
    $('red-vida').textContent=p.vida>0?`${tr('vida')} ${p.vida}/5`:tr(sala.estado.modo==='libre'?'agotadoLibre':'agotado',{n:Math.max(0,Math.ceil(8-(tiempo-p.caido)))});
    $('red-vida').classList.toggle('sin-energia',p.vida===0);$('red-cargas').textContent=tr('carga',{n:p.cargas});
    const libre=p.cargas>0&&p.vida>0&&tiempo>=0&&tiempo-p.ultimoPoder>=3;
    for(const b of $('red-poderes').children){const no=!libre||!blanco(sala.estado,p,b.dataset.poder);if(b.disabled!==no)b.disabled=no;}
  }
  function mostrarFinal(s){
    $('red-revancha').hidden=!sala.anfitrion;$('red-espera-revancha').hidden=sala.anfitrion;
    if(finalMostrado===s.partida)return;finalMostrado=s.partida;
    const m=obtenerMotor();m.estado='final';m.disparando=false;dormirCamara(true);$('pausa').close();cuenta.hidden=true;overlay.className='';
    const r=s.resultados;if(!r)return;
    const jugador=id=>s.jugadores.find(p=>p.id===id),yo=jugador(sala.id);
    const ganador=r.ganador==='todos'?tr('grupo'):s.modo==='equipos'?tr(r.ganador):jugador(r.ganador)?.nombre;
    $('red-ganador').textContent=r.ganador?tr('ganador',{nombre:ganador}):tr(s.modo==='coop'?'derrota':'empate');
    $('red-podio').replaceChildren(...r.orden.slice(0,3).map((id,i)=>{const p=jugador(id),a=nodo('article',undefined,'puesto puesto-'+(i+1));a.append(nodo('b',String(i+1)+'°'),nodo('strong',p.nombre),nodo('span',String(p.puntos)));return a;}));
    $('red-mvp').textContent=s.modo==='equipos'?`${tr('mvp')} ${tr('selva')}: ${jugador(r.mvp.selva)?.nombre||'—'} · ${tr('mvp')} ${tr('sol')}: ${jugador(r.mvp.sol)?.nombre||'—'}`:`MVP: ${jugador(r.orden[0])?.nombre||'—'}`;
    $('red-final-tabla').replaceChildren(...r.orden.map(id=>{const p=jugador(id);return nodo('li',p.nombre+' · '+p.puntos+(!p.conectado?' · '+tr('fuera'):''));}));
    $('red-premio').replaceChildren();
    if(yo){cerrarPartida({puntos:yo.puntos,estacion:s.estacion,dorada:false});}
    if(r.ganadores.includes(sala.id)){
      let premio=ganados.get(s.partida);if(!premio){premio=premioGrupo();if(premio)ganados.set(s.partida,premio);}
      if(!premio)$('red-premio').append(nodo('p',tr('yaPremio'),'nota'));else{
      const tarjeta=nodo('article',undefined,'premio-ficha');const a=nodo('a',t('validar'));a.href='premios.html?c='+encodeURIComponent(premio.codigo);
      tarjeta.append(nodo('h3',tr('premio')),nodo('strong',premio.codigo,'codigo'),nodo('p',tr('canjear')),a,nodo('p',tr(persistente?'guardado':'noGuardado'),'nota'));$('red-premio').append(tarjeta);}
    }else $('red-premio').append(nodo('p',tr('sinPremio'),'nota'));
    const confeti=fin.querySelector('.confeti-red');confeti.replaceChildren();
    for(let i=0;i<22;i++){const papel=nodo('i');papel.style.setProperty('--i',i);papel.style.left=(i*31%100)+'%';papel.style.background=['#1f4d3a','#f4b43a','#c4532f'][i%3];confeti.append(papel);}
    obtenerAudio().reanudar();obtenerAudio().efecto('victoria');m.vibrar('combo');refrescar();fin.showModal();fin.scrollTop=0;
  }
  boton.onclick=()=>{estado('');abrir();};$('amigos-crear').onclick=()=>entrar(true);$('amigos-unir').onclick=()=>entrar(false);
  $('amigos-codigo').addEventListener('input',()=>{$('amigos-codigo').value=$('amigos-codigo').value.toUpperCase();});
  $('amigos-cerrar').onclick=()=>salir();panel.addEventListener('cancel',e=>{e.preventDefault();salir();});
  $('sala-salir').onclick=$('red-salir-final').onclick=()=>salir();fin.addEventListener('cancel',e=>e.preventDefault());
  $('amigos-solo').onclick=async()=>{await salir();$('jugar').click();};
  $('amigos-reintentar').onclick=async()=>{await salir();abrir();await entrar(formaIntento?.crear??false);};
  $('sala-equilibrar').onclick=()=>sala?.equilibrar();$('sala-empezar').onclick=()=>{if(!sala?.empezar())estado(tr('ambos'));};
  for(const id of ['sala-modo','sala-duracion'])$(id).onchange=()=>sala?.configurar($('sala-modo').value,Number($('sala-duracion').value));
  $('sala-copiar').onclick=async()=>{try{await navigator.clipboard.writeText($('sala-url').value);estado(tr('copiado'));}catch{$('sala-url').select();estado(tr('copiaManual'));}};
  $('red-revancha').onclick=()=>sala?.revancha();
  $('abandonar').addEventListener('click',()=>{if(sala)salir();});
  document.querySelector('[data-idioma]').addEventListener('click',()=>{traducir();if(sala)actualizar(sala.estado);});
  window.addEventListener('pagehide',()=>sala?.salir());
  traducir();const codigo=new URLSearchParams(location.search).get('sala');if(codigo){$('amigos-codigo').value=codigo.toUpperCase().slice(0,4);abrir();}
}
