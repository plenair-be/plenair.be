'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/ß/g,'ss');
const num=n=>n.toLocaleString('nl-NL');
const dates=new Intl.DateTimeFormat('nl-BE',{day:'numeric',month:'short',year:'numeric'});
const date=s=>dates.format(new Date(s+'T12:00:00')).replace('.','');
const paths={
menu:'M3 5H21M3 12H21M3 19H21',
chat:'M5 3H19Q22 3 22 6V15Q22 18 19 18H10L4 22V18Q2 18 2 15V6Q2 3 5 3ZM7 8H17M7 13H14',
vote:'M8 8L11 11L17 4M6 9L3 15V21H21V15L18 9M3 15H21',
doc:'M5 2H14L20 8V22H5ZM14 2V8H20M9 12H16M9 16H15',
calendar:'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15H9M14 15H15',
grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
group:'M13 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0M2 21V19Q2 14 9 14T16 19V21M17 5Q22 8 17 11M18 15Q22 16 22 21',
bookmark:'M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17L5 22Z',
search:'M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5M16 16L22 22',
arrow:'M3 12H21M14 5L21 12L14 19',back:'M21 12H3M10 5L3 12L10 19',close:'M5 5L19 19M19 5L5 19',
sliders:'M3 6H7M11 6H21M3 18H14M18 18H21M11 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0M18 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0',
chart:'M2 18L9 11L13 15L22 5M15 5H22V12',user:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21V19Q4 14 12 14T20 19V21',
gov:'M2 8L12 3L22 8ZM5 11V17M10 11V17M14 11V17M19 11V17M2 21H22',
school:'M2 9L12 4L22 9L12 14ZM6 12V17L12 20L18 17V12M22 9V16',
train:'M5 14V6Q5 3 12 3T19 6V14Q19 18 15 18H9Q5 18 5 14ZM5 11H19M8 15H9M15 15H16M8 18L5 21M16 18L19 21',
health:'M12 21L3 12C-2 4 8 0 12 7C16 0 26 4 21 12ZM5 12H9L11 9L13 15L15 12H19',
money:'M19 6A8 9 0 1 0 19 18M3 10H15M3 14H14',energy:'M14 2L4 14H11L10 22L20 10H13Z',
home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',shield:'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6Z',
work:'M3 7H21V20H3ZM8 7V4H16V7M3 12Q12 16 21 12M12 13V15',
leaf:'M21 3C14 6 3 2 4 14S24 23 21 3ZM3 22L15 10',
out:'M6 18L19 5M8 5H19V16',download:'M12 3V16M6 10L12 16L18 10M3 16V21H21V16',
play:'M6 3L21 12L6 21Z',link:'M9 15L15 9M9 9L7 9L3 13Q-1 20 7 21L12 17M15 15H17L21 11Q25 4 17 3L12 7'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i));
const sheet=$('styleguide');
function brand(){
 const b=$('brand'); b.getContext('2d').drawImage(sheet,document.documentElement.classList.contains("dark")?384:0,0,384,80,0,0,384,80);
}
if(!sheet.complete)sheet.onload=brand;
const topics=[
 ['Mobiliteit','train','#2960ae','#e6effc','mobiliteit|verkeer|trein|spoor|nmbs|infrabel|de lijn|buslijn|openbaar vervoer|fiets|rijbewijs|luchthaven|autoweg'],
 ['Gezondheid','health','#c34360','#ffeaee','gezondheid|gezondheidszorg|ziekenhuis|ziekenhuizen|huisarts|tandarts|\\barts|geneesmiddel|medisch|zorgverlener|patient|ziekte|vaccin|apothe'],
 ['Onderwijs','school','#916009','#fff0d0','onderwijs|school|scholen|student|leerling|leerkracht|leraar|leraren|universiteit'],
 ['Energie','energy','#087c74','#def5f0','energie|elektriciteit|aardgas|zonnepan|windmolen|kerncentrale|stroomprijs|warmtepomp'],
 ['Werk & pensioenen','work','#7546b6','#f0e9fb','werkgelegenheid|arbeid|werkloos|werkzoek|werkgever|werknemer|pensioen|werkvloer|werklozen'],
 ['Begroting & belastingen','money','#167565','#def5ed','begroting|belasting|fiscale|fiscaliteit|btw|accijn|overheidsschuld'],
 ['Wonen','home','#b75720','#ffebda','huurprijs|huisvesting|woning|woonbeleid|huurmarkt|sociale huur'],
 ['Klimaat & milieu','leaf','#417b33','#e9f4dc','klimaat|milieu|uitstoot|co2|natuurgebied|stikstof|pfas|vervuiling|luchtkwaliteit|waterkwaliteit|afval'],
 ['Justitie & veiligheid','shield','#37579d','#e7edff','justitie|veiligheid|\\bpolitie\\b|gevangen|rechtbank|gerechtelijk|parket|criminaliteit|misdrijf|strafrecht|geweld'],
 ['Asiel & migratie','gov','#81583e','#f8ece0','asiel|migratie|fedasil|vluchteling|vreemdelingen|verblijfsrecht']
].map(([label,key,color,bg,pattern])=>({label,key,color,bg,pattern,re:new RegExp(pattern)}));
const levels=['Alle','Federaal','Vlaams','Europees'];
const entries=rows.map(([id,d,nl,ask,to,refs,parties,video])=>{
 const titles=PAKKET?.[2]?.[id]||nl; // de Kamer geeft elke vraag ook een Franse titel
 const level='VU'.includes(id[0])?2:1, type='VP'.includes(id[0])?'Plenair':'Commissie';
 const subject=norm(nl.join(' '));
 return {id,d,nl,titles,ask,to,refs,parties,video,level,type,get topics(){return this.matches??=topics.filter(t=>t.re.test(subject))},
 text:subject+' '+(titles===nl?'':norm(titles.join(' '))+' ')+norm([levels[level],type,ask,to,parties,level===1?refs:refs.map(r=>r[0])].flat().join(' '))};
});
const lookup=new Map(entries.concat(dossiers,decisions).map(r=>[r.id,r]));
let blad=1,perBlad=10,deel='over-kort',allesBij=false,saved=new Set(),page='overzicht',level=0,topic=null,person='',target='',limit=10,selected=[],current=null,expanded=false;
try{saved=new Set(JSON.parse(localStorage.getItem('plenair')||'[]').filter(id=>lookup.has(id)))}catch{}
const coverage=[1,2].map(n=>{const set=entries.filter(r=>r.level===n);return '<div class="stat"><span>'+levels[n]+'</span><b>t/m '+date(set[0].d)+'</b></div>'}).join('');
const sourceBox='<div class="box"><h3>'+icon('gov')+'Gegevens per parlement</h3>'+coverage+'<a class="more" href="#over-bronnen">Bronnen en werkwijze '+icon('arrow')+'</a></div>';
$('coverage').innerHTML=coverage+'<p>Bronnen geraadpleegd op @@date@@.</p>';
const badge=r=>'<div class="meta"><span class="badge '+(r.level===2?'vl':r.level===3?'eu':'')+'">'+icon('gov')+levels[r.level]+'</span>'+r.type+'<em></em>'+date(r.d)+'</div>';
function headline(r){
 const wanted=queryTerms().filter(t=>!t.not);
 const possible=r.titles.filter((t,i)=>{const nl=norm(r.nl[i]);return hit(t===r.nl[i]?nl:norm(t)+' '+nl,wanted)&&(!topic||topic.re.test(nl))});
 return (possible.length?possible:r.titles).reduce((a,b)=>a.length<=b.length?a:b);
}
function card(r){
 if(r.law)return lawCard(r);
 const flag=saved.has(r.id),multi=r.titles.length>1;
 const chosen=headline(r),pos=r.titles.indexOf(chosen);
 const name=r.level===2?r.refs[pos][1][0]||r.ask[0]:r.ask[0];
 const party=r.parties[r.ask.indexOf(name)];
 const count=new Set(r.ask).size-1;
 return '<article>'+badge(r)+'<h3><a href="#'+r.id+'" class="open" data-open="'+r.id+'">'+esc(chosen)+'</a></h3>'+
 '<div class="by">'+icon('user')+'<b>'+esc(name)+'</b>'+(party?'<small>'+esc(party)+'</small>':'')+(count?' + '+count:'')+icon('arrow')+esc(r.to[0])+(r.to.length>1?' + '+(r.to.length-1):'')+(multi?' &nbsp; · &nbsp; '+r.titles.length+' onderwerpen':'')+'</div>'+
 '<button class="mark '+(flag?'marked':'')+'" aria-label="'+(flag?'Verwijder bladwijzer':'Bewaar bespreking')+'" aria-pressed="'+flag+'" data-save="'+r.id+'">'+icon('bookmark')+'</button></article>';
}
function ranking(items){
 const counts=new Map(topics.map(t=>[t,0]));
 for(const r of items)for(const t of r.topics)counts.set(t,counts.get(t)+1);
 return [...counts].filter(a=>a[1]).sort((a,b)=>b[1]-a[1]);
}
function themes(items,full=false){
 const counts=ranking(items);
 if(!counts.length)return '';
 return '<div class="box"><h3>'+icon('chart')+'Veelbesproken thema’s</h3><p>Besprekingen per thema in je selectie</p>'+
 counts.slice(0,expanded||full?topics.length:5).map(([t,n])=>'<button class="topic" data-topic="'+topics.indexOf(t)+'" style="--fg:'+t.color+';--bg:'+t.bg+'"><span class="tile">'+icon(t.key)+'</span><div><div class="row"><b>'+t.label+'</b><strong>'+num(n)+'</strong></div><span class="track"><span class="fill" style="width:'+n/counts[0][1]*100+'%"></span></span></div></button>').join('')+
 (full?'<p class="note">Geteld met trefwoorden in de titels. Eén bespreking kan bij meerdere thema’s horen. Klik op een thema voor de vragen.</p><button class="button primary" style="margin-top:20px" id="chartPng">'+icon('download')+'Download themaoverzicht</button>':counts.length>5?'<button class="more" id="expand">'+(expanded?'Minder thema’s':'Alle thema’s bekijken')+icon('arrow')+'</button>':'')+'</div>';
}
const titles={dossier:'Dossier',overzicht:'Start',commissies:'Commissies',week:'Weekoverzicht',themas:'Thema’s',leden:'Parlementsleden',ministers:'Ministers',begroting:'Begroting','jouw-begroting':'Jouw begroting',zittingen:'Zittingen',stemmingen:'Stemmingen',stemgedrag:'Wie stemt met wie?',stemtest:'Stemtest',stemoverzicht:'Wie stemde wat?',europees:'Europees Parlement','eu-wetten':'Europese wetten','eu-leden':'Belgische leden','eu-belgie':'Europa in onze wetten',taken:'Wie beslist wat?',ranglijst:'Ranglijst',voorstellen:'Wetsvoorstellen',vragen:'Recente vragen',bewaard:'Bewaard',politici:'Vraagstellers',cijfers:'In cijfers'};
function people(){
 const names=new Map();
 for(const r of selected)for(const n of new Set(r.ask))names.set(n,(names.get(n)||0)+1);
 return [...names].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
function charts(){
 const stats=(key,values)=>values.map(([k,label])=>'<div class="stat"><span>'+label+'</span><b>'+num(selected.filter(r=>r[key]===k).length)+'</b></div>').join('');
 return '<div class="box"><h3>'+icon('gov')+'Besprekingen</h3>'+stats('level',[[1,'Federale Kamer'],[2,'Vlaams Parlement']])+stats('type',[['Plenair','Plenair'],['Commissie','Commissie']])+'<p class="note">Elke bespreking telt één keer per indeling. De dekkingsperiode verschilt per parlement.</p><button class="more" id="results">Bekijk deze vragen '+icon('arrow')+'</button></div>'+themes(selected,true);
}
function render(){
 clearTimeout(inputTimer);
 if(page==='dossier'){toonFiche();return}
 ruimFicheOp();
 document.body.dataset.page=page;
 $('home').hidden=page!=='overzicht';
 if(page!=='overzicht')$('home').replaceChildren();
 $('amount').textContent=saved.size||'';
 const about=page==='over';
 $('about').hidden=!about;$('layout').hidden=$('tools').hidden=about;
 if(about){document.querySelector('.intro h1').innerHTML='Over Plenair<span>.</span>';document.querySelector('.intro p').textContent='Waar de gegevens vandaan komen, hoe we tellen en wat er ontbreekt.';toonDeel()}
 if(explorePage()||about){wegwijs();return}
 wegwijs();
 if(page==='overzicht'){homePage();return}
 configure();
 $('levels').innerHTML=(['stemmingen','bewaard'].includes(page)?levels:levels.slice(0,3)).map((x,i)=>'<button data-level="'+i+'" aria-pressed="'+(level===i)+'">'+x+'</button>').join('');
 const q=$('query').value.trim(),words=queryTerms();
 const conditions={query:q,person,target:target&&'Aan '+target,topic:topic?.label,type:$('type').value,start:$('start').value?'Vanaf '+date($('start').value):'',end:$('end').value?'Tot '+date($('end').value):'',sort:$('sort').value?'Oudste eerst':''};
 $('tags').innerHTML=Object.entries(conditions).filter(([k,v])=>v).map(([k,v])=>'<button data-remove="'+k+'" aria-label="Wis '+esc(v)+'">'+esc(v)+icon('close')+'</button>').join('');
 $('filterNum').textContent=['start','end','sort','type'].filter(k=>conditions[k]).length+(['stemmingen','voorstellen'].includes(page)?['kind','decision','numbers','lawtheme','partyfilter'].filter(k=>$(k).value&&!(k==='kind'&&page==='voorstellen')).length:0)||'';
 selected=lawSelection(conditions,words);
 if(conditions.sort)selected.reverse();
 const dir=page==='politici',stats=page==='cijfers',names=dir?people():[];
 const amount=dir?names.length:selected.length;
 let strip='';
 if(page==='voorstellen'){const keep=$('stage').value,kind=$('kind').value;$('stage').value='';strip=stageStrip(lawSelection(conditions,words));$('kind').value='';strip=kindTabs(lawSelection(conditions,words),kind)+strip;$('stage').value=keep;$('kind').value=kind}
 if(!stats)blad=Math.max(1,Math.min(blad,Math.ceil(amount/perBlad)));
 $('title').innerHTML=(['stemmingen','voorstellen','vragen'].includes(page)?niveauUitleg(level):'')+strip+'<div class="heading"><h2 tabindex="-1">'+num(amount)+' '+(dir?'politici':page==='stemmingen'?(amount===1?'beslissing':'beslissingen'):page==='voorstellen'?kindName($('kind').value,amount)+($('stage').value?' · '+stageLabel($('stage').value).toLowerCase():''):page==='bewaard'?'bewaard':amount===1?'bespreking':'besprekingen')+'</h2>'+(page==='voorstellen'&&$('stage').value?'<button class="subtle" data-stage="'+$('stage').value+'">Toon alles</button>':'')+(stats?'':telling(amount))+'</div>'+ookGezocht(words);
 $('melding').textContent=$('title').querySelector('h2').textContent;
 $('side').innerHTML=(dir?'<div class="box"><h3>Wie stelt de vraag?</h3><p>Per naam tellen we het aantal besprekingen waarin die persoon een vraag stelde. Kies een naam voor de vragen. Zoektermen filteren de volledige bespreking, inclusief mede-indieners en ministers.</p></div>':'')+(!stats&&!topic?themes(selected):'')+sourceBox;
 if(['stemmingen','voorstellen'].includes(page))$('side').innerHTML=lawSide();
 if(page==='bewaard')$('side').innerHTML='';
 if(!selected.length){
 const noSaved=page==='bewaard'&&!saved.size;
 $('list').innerHTML='<div class="box"><h3>'+(noSaved?'Nog niets bewaard':conditions.start&&conditions.end&&$('start').value>$('end').value?'De einddatum ligt voor de begindatum':'Geen resultaten')+'</h3><p>'+(noSaved?'Gebruik het bladwijzericoon bij een vraag om die hier terug te vinden.':'Probeer een andere zoekterm of een ruimere periode. '+searchTip)+'</p><button class="more" data-reset>Wis selectie '+icon('arrow')+'</button></div>';return;
 }
 const list=dir?names:selected;
 $('list').innerHTML=stats?charts():list.slice((blad-1)*perBlad,blad*perBlad).map(r=>dir?'<button class="person" data-person="'+esc(r[0])+'"><span class="initials">'+esc(r[0].split(' ').map(x=>x[0]).filter((x,i,a)=>i===0||i===a.length-1).join(''))+'</span><b>'+esc(r[0])+'</b><span class="muted">'+r[1]+'</span>'+icon('arrow')+'</button>':card(r)).join('')+(stats?'':bladen(list.length));
}
function url(r,i=0){
 if(r.level===2)return 'https://www.vlaamsparlement.be/nl/parlementaire-documenten/vragen-en-interpellaties/'+r.refs[i][0];
 const plen=r.type==='Plenair';
 return 'https://www.dekamer.be/doc/'+(plen?'PCRI/html/56/ip':'CCRI/html/56/ic')+r.id.slice(1).split('-')[0].padStart(3,'0')+'x.html';
}
function external(href,text){return '<a class="source" target="_blank" rel="noopener noreferrer" href="'+href+'">'+'<span>'+esc(text)+'</span>'+icon('out')+'</a>'}
function saveControl(button,id){
 const marked=saved.has(id);
 button.setAttribute('aria-pressed',String(marked));
 button.innerHTML=icon('bookmark')+'<span>'+(marked?'Bewaard':'Bewaar')+'</span>';
}
function poster(r){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
 const c=canvas.getContext('2d'),navy='#011736',gold='#ee9700';
 // Een kopregel in hoofdletters: eerst elk deel vertalen.
 const kopregel=(...d)=>d.filter(Boolean).map(V).join('   /   ').toUpperCase();
 function block(text,y,size,height,color='#fff',weight=700){
 text=text.includes('   /   ')?text:V(text);let lines=[];
 for(;size>=22;size-=2){
  c.font=weight+' '+size+'px Bahnschrift, Arial, sans-serif';lines=[''];
  for(const word of text.split(/\s+/)){
   const str=(lines.at(-1)+' '+word).trim();
   if(c.measureText(str).width>916&&lines.at(-1))lines.push(word);
   else lines[lines.length-1]=str;
  }
  if(lines.length*size*1.17<=height)break;
 }
 c.fillStyle=color;c.textBaseline='top';
 lines.forEach((s,i)=>c.fillText(s,78,y+i*size*1.17,920));
 }
 c.fillStyle=navy;c.fillRect(0,0,1080,1350);
 c.drawImage(sheet,384,0,384,80,74,60,384,80);
 c.fillStyle=gold;c.fillRect(78,187,90,9);
 if(r?.law)return lawPoster(r,c,canvas,block,kopregel);
 if(!r){
  const top=ranking(selected).slice(0,5);
  const dates=selected.map(x=>x.d).sort();
  const label=level===1?'Federale Kamer':level===2?'Vlaams Parlement':'Kamer en Vlaams Parlement';
  block(kopregel(label,$('type').value),241,32,55,gold);
  block('Veelbesproken thema’s',315,74,96);
  block(num(selected.length)+(selected.length===1?' bespreking':' besprekingen')+'  ·  '+date(dates[0])+' – '+date(dates.at(-1)),427,36,55,'#d7e6fb',400);
  if($('query').value.trim())block('Zoekopdracht “'+$('query').value.trim()+'”',485,29,77,'#d7e6fb',400);
  top.forEach(([t,n],i)=>{
   const y=590+i*106;
   block(t.label,y,40,58);
   c.textAlign='right';c.fillStyle='#fff';c.fillText(num(n),998,y);c.textAlign='left';
   c.fillStyle='#314460';c.fillRect(78,y+58,920,12);
   c.fillStyle=gold;c.fillRect(78,y+58,920*n/top[0][1],12);
  });
  block('Trefwoorden in titels van besprekingen. Meerdere thema’s per bespreking mogelijk.',1126,26,72,'#d7e6fb',400);
  const sources=[1,2].map(n=>{const ds=selected.filter(x=>x.level===n).map(x=>x.d).sort();return ds.length?(n===1?'Kamer / Partijgedrag België (CC BY 4.0)':'Vlaams Parlement')+' t/m '+date(ds.at(-1)):''}).filter(Boolean);
  sources.forEach((s,i)=>block(s,1221+i*42,25,40,'#d7e6fb',400));
  const link=document.createElement('a');link.href=canvas.toDataURL();link.download='Plenair-themas.png';link.click();return;
 }
 block(kopregel(r.level===2?'Vlaams Parlement':'Federale Kamer',r.type,date(r.d)),243,30,50,gold);
 block(headline(r),335,80,470);
 const multi=r.titles.length>1;
 block(kopregel(multi?'Vraagstellers in deze bespreking':'Vraag van'),850,28,40,gold);
 block([...new Set(r.ask)].join(', '),910,46,145);
 block('Aan '+r.to.join(', '),1070,36,95,'#d7e6fb',400);
 c.fillStyle='#324663';c.fillRect(78,1190,924,2);
 block(r.level===2?'Bron  Vlaams Parlement  ·  Fiche '+r.refs[r.titles.indexOf(headline(r))][0]:'Bron  dekamer.be  ·  '+r.type+' '+r.id.slice(1).split('-')[0]+'  ·  Partijgedrag België (CC BY 4.0)',1238,27,85,'#d7e6fb',400);
 const a=document.createElement('a');a.href=canvas.toDataURL();a.download='Plenair-'+r.id+'.png';a.click();
}
const goTop=()=>{$('main').scrollIntoView({block:'start'});$('main').focus({preventScroll:true})};
function clear(){resetExplore();toonFilters(breed.matches);person=target='';topic=null;level=0;limit=10;blad=1;deel='over-kort';for(const k of ['query','kind','decision','numbers','venue','type','start','end','sort'])$(k).value=''}
function update(){limit=10;blad=1;render()}
function overview(){
 if(page!=='vragen'){page='vragen';history.replaceState(null,'','#vragen')}
 update();goTop();
}
// Geeft false als de focus al op de juiste plaats staat.
function route(e){
 const [hash,stuk='']=location.hash.slice(1).split('/'),r=lookup.get(hash);
 if(hash==='main'||hash==='top')return false;
 if(page==='dossier'){
  // Terug naar de lijst: je filters, opengeklapte dagen en plek op de pagina staan er nog.
  if(onder&&location.hash===onder.adres){haalTerug();return false}
  if(r&&r===current){if(!stuk||!naarStuk(stuk))scrollTo(0,0);return false}
 }
 if(/^over-./.test(hash)){if(page!=='over'){page='over';clear();render()}naarDeel(hash);return}
 if(r){if(page!=='dossier'&&e?.oldURL)bergOp(new URL(e.oldURL).hash);current=r;toonFiche(stuk);return !stuk}
 if(page==='dossier')page='overzicht';
 const wk=hash.match(/^week-(\d{4}-w\d\d)$/);
 if(wk&&weeks.has(wk[1])){weekId=wk[1];page='week';clear();render();window.scrollTo(0,0);return}
 if(Object.hasOwn(kindPages,hash)){page='voorstellen';clear();$('kind').value=kindPages[hash];render();window.scrollTo(0,0);return}
 const niv=hash.match(/^(stemmingen|stemoverzicht)-(federaal|vlaams|europees)$/);
 if(niv){page=niv[1];clear();const l=['','federaal','vlaams','europees'].indexOf(niv[2]);if(page==='stemmingen')level=l;else{ovLev=l;ovBlad=1;ovFractie=''}render();window.scrollTo(0,0);return}
 const part=hash.match(/^(zittingen|commissies|leden|ministers)-(.+)$/);
 if(part){page=part[1];clear();if(page==='zittingen'){sessionView='commissie';sessionKey=part[2]}else if(page==='ministers')ministerKey=part[2];else if(page==='leden')who=electorate.findIndex(m=>memberKey(m)===part[2]);else committeeKey=part[2];render();window.scrollTo(0,0);return}
 if(hash==='jouw-begroting'&&stuk)eigenLaad(stuk);
 page=Object.hasOwn(titles,hash)||hash==='over'?hash:'overzicht';clear();if(page==='overzicht'&&history.state?.homeQuery)$('query').value=history.state.homeQuery;render();window.scrollTo(0,0);
}
window.addEventListener('hashchange',e=>{if(route(e)!==false&&!/^#over-/.test(location.hash)&&!document.activeElement?.closest('#subnav,#navigation'))kopEl().focus({preventScroll:true})});
function pageHash(){
 if(page==='dossier')return '#'+current.id;
 if(page==='week')return '#week-'+weekId;
 if(page==='stemmingen'&&level)return '#stemmingen-'+levels[level].toLowerCase();
 if(page==='zittingen'&&sessionView==='commissie'&&sessionKey)return '#zittingen-'+sessionKey;
 if(page==='commissies'&&committeeKey)return '#commissies-'+committeeKey;
 if(page==='ministers'&&ministerKey)return '#ministers-'+ministerKey;
 if(page==='leden'&&who!==-1)return '#leden-'+memberKey(electorate[who]);
 if(page==='voorstellen')return '#'+(Object.keys(kindPages).find(k=>kindPages[k]===$('kind').value)||page);
 return '#'+page;
}
$('search').onsubmit=e=>{e.preventDefault();if(page==='overzicht'&&!$('query').value.trim()){$('query').focus();return}update();goTop()};
let inputTimer;
$('query').oninput=()=>{
 clearTimeout(inputTimer);
 inputTimer=setTimeout(update,95);
};
for(const k of ['start','end','sort','type'])$(k).onchange=update;
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;
 const d=b.dataset;
 if(b.tagName==='A'&&b.hash==='#'+page&&!b.target){e.preventDefault();clear();render();history.replaceState(history.state,'',pageHash());window.scrollTo(0,0);return}
 if(d.level!=null){level=+d.level;update()}
 if(d.topic!=null){topic=topics[+d.topic];if(page==='bewaard'){update();goTop()}else overview()}
 if(d.person){person=d.person;overview()}
 if(d.open){if(b.tagName==='A'){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault()}openFiche(d.open);return}
 if(d.remove){if(d.remove==='topic')topic=null;else if(d.remove==='person')person='';else if(d.remove==='target')target='';else $(d.remove).value='';update()}
 if(d.reset!=null){clear();if(page==='bewaard')overview();else update()}
 if(d.save){
  if(saved.has(d.save))saved.delete(d.save);else saved.add(d.save);
  try{localStorage.setItem('plenair',JSON.stringify([...saved]))}catch{$('toast').textContent='Alleen bewaard voor deze sessie';$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,3200)}
  if(page==='dossier'){
   saveControl(b,d.save);
   $('amount').textContent=saved.size||'';
   document.querySelectorAll('article .mark').forEach(mark=>{
    if(mark.dataset.save===d.save){
     mark.classList.toggle('marked',saved.has(d.save));
     mark.setAttribute('aria-pressed',String(saved.has(d.save)));
     mark.setAttribute('aria-label',saved.has(d.save)?'Verwijder bladwijzer':'Bewaar');
    }
   });
  }else render();
 }
 if(b.id==='filter'){toonFilters($('filters').hidden);render()}
 if(b.id==='load'){limit+=15;render()}
 if(b.id==='expand'){expanded=!expanded;render()}
 if(b.id==='results')overview();
 if(b.id==='png')poster(current);
 if(b.id==='chartPng')poster(null);
 if(b.id==='copy'){
  const value=location.protocol==='file:'?(current.law?current.link:current.level===2?current.titles.map((_,i)=>url(current,i)).join('\n'):url(current)):location.href;
  try{await navigator.clipboard.writeText(value);$('feedback').textContent='Gekopieerd naar je klembord.'}catch{window.prompt(V('Kopieer de link'),value)}
 }
});
@@ministers.js@@

@@wegwijs.js@@

@@stemhal.js@@
@@eu.js@@
@@europa.js@@
@@fiche.js@@
@@winter.js@@

if(PAKKET){laadWoorden(PAKKET[0],PAKKET[1]);laadZoekwoorden(PAKKET[4])}
initLaw();initExplore();initWeek();initEuropa();initHome();route();startTalen();initLive();


