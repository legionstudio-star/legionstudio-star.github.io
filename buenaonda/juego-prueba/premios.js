import { validarCodigo } from './datos.js';
import { t, nombre, traducir, cambiarIdioma } from './idioma.js';
const input=document.getElementById('codigo'), salida=document.getElementById('veredicto');
let revisado=false;
const clave='bo.guardianes.canjes.v1';
function canjes(){try{const x=JSON.parse(localStorage.getItem(clave)||'[]');return Array.isArray(x)?x:[];}catch{return [];}}
function revisar(){
  revisado=true;const valido=validarCodigo(input.value);salida.hidden=false;salida.className='veredicto'+(valido?'':' error');salida.replaceChildren();
  const h=document.createElement('h2');h.textContent=t(valido?'formatovalido':'invalido');salida.append(h);
  if(!valido)return;
  input.value=valido.codigo;const p=document.createElement('p');p.textContent=nombre(valido.premio);salida.append(p);
  const usado=canjes().includes(valido.codigo),boton=document.createElement('button');boton.className='boton suave';boton.textContent=t(usado?'yacanje':'localcanje');boton.disabled=usado;
  boton.addEventListener('click',()=>{
    try{const lista=canjes();if(!lista.includes(valido.codigo))lista.push(valido.codigo);localStorage.setItem(clave,JSON.stringify(lista));revisar();}
    catch {const aviso=document.createElement('p');aviso.className='nota';aviso.textContent=t('noguardado');salida.append(aviso);}
  });salida.append(boton);
}
document.getElementById('revisar').addEventListener('submit',e=>{e.preventDefault();revisar();});
document.querySelector('[data-idioma]').addEventListener('click',()=>{cambiarIdioma();if(revisado)revisar();});
traducir();const c=new URLSearchParams(location.search).get('c');if(c){input.value=c;revisar();}
