// === Wegwijs: tweede menurij, kruimelpad, tekstgrootte, inhoudstafel en springlinks ===
const groepVan=()=>[...document.querySelectorAll('#navigation .groep')].find(g=>g.dataset.p.split(' ').includes(menuPagina()));
function wegwijs(){
 const inFiche=page==='dossier',p=menuPagina(),groep=groepVan(),here=inFiche?'#'+p:pageHash(),sub=$('subnav');
 const links=groep?[...groep.querySelectorAll('.onder a')]:[];
 document.querySelectorAll('#navigation .groep').forEach(g=>g.classList.toggle('chosen',g===groep));
 sub.hidden=!links.length;
 const names=links.map(a=>[a.getAttribute('href'),a.textContent]);
 const html='<div class="wrap">'+names.map(([h,t])=>'<a href="'+h+'">'+t+'</a>').join('')+'</div>';
 // Alleen vervangen als de rij verandert, zodat de focus op de aangeklikte link blijft.
 if(sub.innerHTML!==html&&sub.dataset.g!==(groep?.dataset.p||'')){sub.innerHTML=html;sub.dataset.g=groep?.dataset.p||''}
 if(links.length)sub.setAttribute('aria-label',groep.firstElementChild.textContent);
 const exact=names.find(([h])=>h===here)||names.find(([h])=>h==='#'+p);
 document.querySelectorAll('#navigation a,#subnav a,.hulp a').forEach(a=>{
  const h=a.getAttribute('href'),own=a.matches('.onder a,#subnav a')?!!exact&&h===exact[0]:h==='#'+p&&!(a.parentElement.matches('.groep')&&exact&&exact[0]!==h);
  a.classList.toggle('active',own);
  if(own)a.setAttribute('aria-current',inFiche?'true':'page');else if(a.parentElement===groep)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
 });
 const path=[['#overzicht','Start']];
 if(groep&&links.length)path.push([groep.firstElementChild.getAttribute('href'),groep.firstElementChild.textContent]);
 if(exact&&exact[0]!==path.at(-1)[0])path.push(exact);
 if(!links.length&&p!=='overzicht')path.push(['#'+p,titles[p]||'Over Plenair']);
 const deep=inFiche?ficheNaam(current):page==='over'?(deel==='over-kort'||allesBij?'':$(deel).querySelector('h2').textContent):page==='leden'&&who!==-1?electorate[who].name:page==='ministers'&&ministerKey?document.querySelector('.ministerhead h2')?.textContent:page==='commissies'&&committeeKey?document.querySelector('#feature h2')?.textContent:'';
 if(deep)path.push(['',deep]);
 $('kruimel').innerHTML='<ol><li>Je bent hier: '+path.map(([h,t],i)=>i===path.length-1?'<span aria-current="page">'+esc(t)+'</span>':'<a href="'+h+'">'+esc(t)+'</a>').join('</li><li>')+'</li></ol>';
 document.title=V(inFiche?shortTitle(current):page==='overzicht'?'Vragen, stemmingen en wetgeving':deep||(exact&&exact[0]!=='#'+page?exact[1]:titles[page])||'Over Plenair')+' | Plenair.be';
}
function toonFilters(on){$('panel').hidden=$('filters').hidden=!on;$('filter').setAttribute('aria-expanded',String(on))}
const breed=matchMedia('(min-width:58.2em)');
breed.addEventListener('change',()=>{toonFilters(breed.matches);if(!$('layout').hidden)render()});
// Genummerde pagina's in plaats van eindeloos bijladen.
function bladen(total){
 const n=Math.ceil(total/perBlad);if(n<2)return '';
 const show=[...new Set([1,blad-2,blad-1,blad,blad+1,blad+2,n])].filter(x=>x>0&&x<=n);
 let last=0;
 return '<nav class="blad" aria-label="Pagina’s met resultaten"><button data-blad="'+(blad-1)+'" '+(blad===1?'disabled':'')+'>Vorige</button>'+show.map(x=>{const gap=x-last>1?'<span aria-hidden="true">…</span>':'';last=x;return gap+'<button data-blad="'+x+'" '+(Math.abs(x-blad)===2&&x!==1&&x!==n?'class="ver" ':'')+(x===blad?'aria-current="page" ':'')+'aria-label="Pagina '+num(x)+'">'+num(x)+'</button>'}).join('')+'<button data-blad="'+(blad+1)+'" '+(blad===n?'disabled':'')+'>Volgende</button></nav>';
}
function telling(total){
 if(!total)return '';
 return '<div class="telling"><span>'+num((blad-1)*perBlad+1)+' tot '+num(Math.min(total,blad*perBlad))+' van '+num(total)+'</span>'+(total>10?'<label>Per pagina <select id="perBlad">'+[10,25,50].map(x=>option(x,x,x===perBlad)).join('')+'</select></label>':'')+'</div>';
}
// Over Plenair: één deel tegelijk, of alles onder elkaar.
function toonDeel(){
 // Een fout melden kan op de kanalen uit de volgband. YouTube heeft geen privéberichten.
 if(!$('meldkanalen').children.length)$('meldkanalen').append(...[...document.querySelectorAll('.followband .socials a:not(.youtube)')].map(a=>a.cloneNode(true)));
 const delen=[...document.querySelectorAll('.overtekst>section')],at=Math.max(0,delen.findIndex(s=>s.id===deel));
 delen.forEach((s,i)=>s.hidden=!allesBij&&i!==at);
 document.querySelectorAll('.toc a').forEach((a,i)=>{if(i===at&&!allesBij)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
 const step=(i,word)=>delen[i]?'<a href="#'+delen[i].id+'"><small>'+word+'</small>'+esc(delen[i].querySelector('h2').textContent)+'</a>':'<span></span>';
 $('deelnav').innerHTML=step(at-1,'Vorige')+step(at+1,'Volgende');$('deelnav').hidden=allesBij;
 $('allesBij').textContent=allesBij?'Toon per deel':'Toon alles op één pagina';
}
function naarDeel(id,focus=true){
 const el=$(id);if(!el||!el.closest('#about'))return;
 deel=(el.closest('.overtekst>section')||el).id;toonDeel();wegwijs();
 if(el.tagName==='DETAILS')el.open=true;
 el.scrollIntoView({block:'start'});
 if(focus)(el.querySelector('h2,summary')||el).focus({preventScroll:true});
}
function tekst(n){
 document.documentElement.classList.remove('t2','t3');if(n>1)document.documentElement.classList.add('t'+n);
 document.querySelectorAll('[data-tekst]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tekst===n)));
}
{let n=1;try{n=+localStorage.getItem('plenair-tekst')||1;perBlad=+localStorage.getItem('plenair-aantal')||10}catch{}tekst(n)}
document.addEventListener('change',e=>{
 if(e.target.id!=='perBlad')return;
 const first=(blad-1)*perBlad;perBlad=+e.target.value;blad=Math.floor(first/perBlad)+1;
 try{localStorage.setItem('plenair-aantal',perBlad)}catch{}
 render();$('perBlad')?.focus();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.tekst){const n=+b.dataset.tekst;tekst(n);try{localStorage.setItem('plenair-tekst',n)}catch{}}
 if(b.dataset.blad){blad=+b.dataset.blad;render();$('title').scrollIntoView({block:'start'});$('title').querySelector('h2')?.focus({preventScroll:true})}
 if(b.id==='allesBij'){allesBij=!allesBij;toonDeel();wegwijs()}
 if(b.id==='allesOpen'){const on=b.getAttribute('aria-expanded')!=='true';document.querySelectorAll('#over-tellen details').forEach(d=>d.open=on);b.setAttribute('aria-expanded',String(on));b.textContent=on?'Alles sluiten':'Alles openen'}
 if(b.tagName!=='A'||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const h=b.getAttribute('href');
 if(h==='#main'||h==='#top'){e.preventDefault();if(h==='#top')scrollTo(0,0);else $('main').scrollIntoView({block:'start'});(h==='#top'?document.querySelector('.hulp button'):$('main')).focus({preventScroll:true})}
 // Een tweede klik op dezelfde inhoudslink verandert het adres niet: zelf springen.
 else if(h===location.hash&&/^#over-/.test(h))naarDeel(h.slice(1));
});