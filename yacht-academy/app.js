(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const two=n=>String(n).padStart(2,'0');
function read(key){try{return localStorage.getItem('qh-yacht-'+key)}catch{return null}}
function save(key,value){try{localStorage.setItem('qh-yacht-'+key,value)}catch{}}
let lang=Object.keys(UI).includes(read('lang'))?read('lang'):'fr';
let checks={};try{checks=JSON.parse(read('checks'))||{}}catch{}
const count=()=>PHOTOS.filter((_,i)=>checks[i+'-0']&&checks[i+'-1']).length;
const icon=(name)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${({arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',book:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zm9 1v14"/>',wa:'<path d="M21 11.5a9 9 0 0 1-13 8L3 21l1.4-4.8A9 9 0 1 1 21 11.5Z"/><path d="M8 7c0 4 4 8 8 9l1-2-3-2-1 1q-2-1-3-3l1-1-2-3Z"/>',play:'<path d="m9 5 10 7-10 7z"/>',pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>'})[name]}</svg>`;
const brand=()=>`<a class="brand" href="#home" aria-label="${esc(ACADEMY.name)}"><b>QH</b><small>QuestHub Worldwide</small></a>`;
const photo=(file,cls='')=>`<img class="${cls}" src="assets/${file}.webp" alt="">`;
const inline=s=>esc(s.replaceAll('{{academy}}',ACADEMY.name)).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
function md(src){
 let html='',list='';const close=()=>{if(list){html+=`</${list}>`;list=''}};
 for(const line of src.split('\n').map(s=>s.trim())){
 const kind=line.startsWith('- ')?'ul':/^\d+\.\s/.test(line)?'ol':'';
 if(kind){if(kind!==list){close();list=kind;html+=`<${kind}>`}html+=`<li>${inline(line.replace(/^(?:-|\d+\.)\s+/,''))}</li>`;continue}
 close();if(!line)continue;
 html+=line.startsWith('### ')?`<h3>${inline(line.slice(4))}</h3>`:`<p>${inline(line)}</p>`;
 }close();return html;
}
function fields(){return GUIDE[lang][0][1].split('\n').map(x=>x.slice(x.indexOf(':')+1).trim())}
function moduleSources(){
 const g=GUIDE[lang].map(x=>x[1]);const sections=g[2].split(/(?=^### )/m);const jobs=g[3].split(/(?=^### Dockwalking)/m);
 return [g[1],sections.slice(0,2).join(''),sections.slice(2).join(''),jobs[0],jobs[1],...g.slice(4,8)];
}
function progress(){
 const t=UI[lang],n=count();
 return `<div class="progress"><div><b>${t.progress}</b><span>${n} / 9 ${t.modules}</span></div><progress aria-label="${t.progress}" value="${n}" max="9"></progress></div>`;
}
const jump=(href,text,secondary=false)=>`<a class="button${secondary?' secondary':''}" href="#${href}">${esc(text)} ${icon('arrow')}</a>`;
function home(){
 const t=UI[lang],f=fields(),next=PHOTOS.findIndex((_,i)=>!(checks[i+'-0']&&checks[i+'-1']));
 return `<section class="hero">${photo('superyate-azul','heroimg')}<div class="herotext"><p class="kicker">${esc(ACADEMY.name)}</p><h1>${esc(f[0])}</h1><p class="lead">${esc(f[1])}</p><div class="actions">${jump('module/'+Math.max(0,next),count()?t.resume:f[2])}<a class="quiet" href="#guide">${icon('book')}${t.view}</a></div></div><span class="location">${icon('pin')}${t.place}</span></section>
 <section class="paper" id="course"><div class="wrap"><div class="sectiontitle"><h2>${t.program}</h2>${progress()}</div><div class="cards">${PHOTOS.map((file,i)=>`<a class="coursecard" href="#module/${i}">${photo(file)}<div class="cardbody"><small>${t.module} ${two(i+1)}</small><h3>${esc(t.titles[i])}</h3><span>${t.start} ${icon('arrow')}</span></div></a>`).join('')}</div></div></section>
 <section class="pricing wrap" id="plans"><h2>${t.choose}</h2><div class="plans">${t.products.map((p,i)=>`<article><h3>${p}</h3><p>${t.detail[i]}</p><b>${t.pending}</b></article>`).join('')}</div></section>`;
}
function modulePage(i){
 const t=UI[lang],source=moduleSources()[i],items=source.split('\n').filter(x=>x.startsWith('### ')).map(x=>x.slice(4));
 return `<section class="modulehead wrap"><a class="back" href="#course">← ${t.back}</a><p class="kicker">${t.module} ${two(i+1)} / 09</p><h1>${esc(t.titles[i])}</h1></section><div class="lessonlayout wrap"><div><div class="poster">${photo(PHOTOS[i])}<div><span class="play">${icon('play')}</span><b>${t.video}</b><span>${t.soon}</span></div></div><article class="reading">${md(source)}</article><fieldset class="checklist"><legend>${t.check}</legend>${[t.read,t.tasks[i]].map((s,k)=>`<label><input type="checkbox" data-check="${i}-${k}" ${checks[i+'-'+k]?'checked':''}>${s}</label>`).join('')}</fieldset><div class="paging">${i?jump('module/'+(i-1),'← '+t.prev,true):''}${jump(i<8?'module/'+(i+1):'course',i<8?t.next:t.finish)}</div></div><aside>${progress()}${items.length?`<h3>${t.lessons}</h3>${items.map((s,j)=>`<button class="toclink" data-jump="${j}">${esc(s)}</button>`).join('')}`:''}<a class="quiet" href="#guide">${icon('book')}${t.guide}</a></aside></div>`;
}
function guide(index){
 const t=UI[lang],g=GUIDE[lang],f=fields();const guidePics=['portada-superyates-puerto',...PHOTOS.slice(0,2),'tripulante-amarrando',PHOTOS[5],PHOTOS[6],PHOTOS[7],PHOTOS[8],'puerto-atardecer'];
 return `<div class="guidewrap wrap"><header class="guidetitle"><p class="kicker">${esc(ACADEMY.name)}</p><h1>${t.guide}</h1></header><div class="guidelayout"><nav class="toc" aria-label="${t.all}"><h2>${t.all}</h2>${g.map(([title],i)=>`<a href="#guide/${i}" ${index===i?'aria-current="page"':''}><small>${two(i+1)}</small>${esc(title)}</a>`).join('')}</nav><article class="guidepage"><div class="guidephoto">${photo(guidePics[index])}<span>${t.chapter} ${two(index+1)} / 09</span></div><div class="guidecopy"><h2>${esc(index?g[index][0]:f[0])}</h2>${index?md(g[index][1]):`<p>${esc(f[1])}</p>${jump('guide/1',f[2])}`}<div class="guidepaging"><a href="#guide">${t.all}</a>${index>0?`<a href="#guide/${index-1}">← ${t.prev}</a>`:''}${index<8?`<a href="#guide/${index+1}">${t.next} →</a>`:''}</div></div></article></div></div>`;
}
function render(){
 let [route,num]=location.hash.slice(1).split('/');const t=UI[lang];const i=/^[0-8]$/.test(num)?Number(num):0;
 document.documentElement.lang=lang;document.title=ACADEMY.name+(route==='module'?' · '+t.titles[i]:route==='guide'?' · '+t.guide:'');
 $('#mast').innerHTML=`<div class="navinner">${brand()}<nav><a href="#course">${t.course}</a><a href="#guide">${t.guide}</a><a href="#plans">${t.offers}</a></nav><div class="langs" role="group" aria-label="${t.language}">${Object.keys(UI).map(l=>`<button lang="${l}" aria-pressed="${l===lang}" data-lang="${l}">${l.toUpperCase()}</button>`).join('')}</div></div>`;
 $('#main').innerHTML=route==='module'?modulePage(i):route==='guide'?guide(i):home();
 $('#foot').innerHTML=`<div class="wrap">${brand()}<a href="https://qhworldwide.com">qhworldwide.com ↗</a></div>`;
 $('#contact').innerHTML=`<div id="notice" role="status" hidden>${t.wa}</div>${/^\d{7,15}$/.test(ACADEMY.whatsapp)?`<a class="wa" aria-label="WhatsApp" href="https://wa.me/${ACADEMY.whatsapp}">${icon('wa')}</a>`:`<button class="wa" aria-label="WhatsApp" aria-controls="notice" aria-expanded="false">${icon('wa')}</button>`}`;
 if(['plans','course'].includes(route))$('#'+route).scrollIntoView();else if(route==='guide'&&num!==undefined&&innerWidth<=740)$('.guidepage').scrollIntoView();else window.scrollTo(0,0);
}
document.addEventListener('click',e=>{const langButton=e.target.closest('[data-lang]');if(langButton){lang=langButton.dataset.lang;save('lang',lang);render();return}
 const toc=e.target.closest('[data-jump]');if(toc)document.querySelectorAll('.reading h3')[Number(toc.dataset.jump)]?.scrollIntoView();
 if(e.target.closest('button.wa')){const n=$('#notice');n.hidden=!n.hidden;$('.wa').setAttribute('aria-expanded',String(!n.hidden))}
});
document.addEventListener('change',e=>{if(!e.target.matches('[data-check]'))return;checks[e.target.dataset.check]=e.target.checked;save('checks',JSON.stringify(checks));$('.progress').outerHTML=progress()});
window.addEventListener('hashchange',render);render();
})();
