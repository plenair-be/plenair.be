'use strict';
let party='',who=-1,other=-1,sessionType='',financeLevel=0,year=+Object.keys(indexData.finance).at(-1);
const electorate=[],diary=new Map(),catalog=[];
const normalizeName=s=>norm(s).replace(/[^a-z0-9]/g,'');
const option=(value,label,checked=false)=>'<option value="'+esc(value)+'" '+(checked?'selected':'')+'>'+esc(label)+'</option>';
const uniqueValues=a=>[...new Set(a)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'nl'));
function partyName(x){return ({'VB':'Vlaams Belang','ONAFH':'Onafhankelijke'})[x]||x}
function resetExplore(){
 for(const id of ['stage','lawtheme','partyfilter'])$(id).value='';
 party='';who=other=-1;sessionType='';period='';committeeKey='';ministerKey='';sessionKey='';sessionDays=12;
}
function menuClose(){
 document.querySelectorAll('.folder button').forEach(b=>{b.setAttribute('aria-expanded','false');$(b.getAttribute('aria-controls')).hidden=true});
}
function initExplore(){
 document.querySelectorAll('.folder button').forEach(b=>{
  b.onclick=()=>{const el=$(b.getAttribute('aria-controls')),open=el.hidden;menuClose();el.hidden=!open;b.setAttribute('aria-expanded',open)};
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menuClose()});
 document.addEventListener('focusin',e=>{if(!e.target.closest('.folder'))menuClose()});
 document.addEventListener('click',e=>{if(!e.target.closest('.folder button'))menuClose()});
 const questions=new Map();
 for(const r of entries)for(const name of new Set(r.ask)){
  const key=r.level+normalizeName(name);
  if(!questions.has(key))questions.set(key,[]);
  questions.get(key).push(r);
 }
 indexData.members.forEach(([lev,name,frac,url,region],i)=>{
  const qs=questions.get(lev+normalizeName(name))||[];
  const member={i,lev,name,party:partyName(frac),url,region,qs,votes:[],bills:[]};
  member.search=norm([name,member.party,region,levels[lev],indexData.members[i][5]].join(' '));
  // Oudere dossierfiches vermelden Anders. nog onder de vroegere partijnaam.
  member.keys=new Set([name,name+member.party,name+frac,...(member.party==='Anders.'?[name+'Open Vld']:[])].map(normalizeName));
  if(lev===3)member.fractie=region;
  electorate.push(member);
 });
 for(const r of decisions.slice().sort((a,b)=>b.d.localeCompare(a.d))){
  const ballots=indexData.ballots[r.id];if(!ballots)continue;
  ballots.forEach((line,k)=>{for(let i=0;i<line.length;i++)if(line[i]!=='-')electorate[i].votes.push({r,k,choice:line[i]})});
 }
 catalog.push(...topics.map(t=>({...t})),
  {label:'Economie & consument',key:'money',color:'#a35d10',bg:'#fff0df',re:/economie|economisch|ondernem|consument|vennootschap|handels|product|krediet|markt|faillissement| octrooi/},
  {label:'Defensie & buitenland',key:'shield',color:'#285790',bg:'#e7effc',re:/defensie|militair|leger|verdrag|akkoord tussen|internationaal|buitenland|oorlog|consulair|wapen/},
  {label:'Digitaal & privacy',key:'gov',color:'#295b7b',bg:'#dff1fa',re:/gegevens|digitaal|digitale|computer|technolog|telecommunicatie|internet|cyber|privacy/},
  {label:'Bestuur & democratie',key:'gov',color:'#7d4909',bg:'#fff1d2',re:/bestuur|gemeente|provincie|verkiezing|grondwet|overheids|parlement|kieswet|politieke/},
  {label:'Andere onderwerpen',key:'work',color:'#445c80',bg:'#ebf0f6',re:null});
 for(const r of dossiers){
  r.labels=catalog.filter(t=>t.re?.test(norm(r.title)));
  if(!r.labels.length)r.labels=[catalog.at(-1)];
  const names=r.authors.split(' · ').map(s=>normalizeName(s));
  const members=electorate.filter(m=>m.lev===r.level&&names.some(n=>m.keys.has(n)));
  r.groups=uniqueValues(members.map(m=>m.party));
  if(/regering|gouvernement/i.test(r.authors))r.groups.push('Regering');
  for(const m of members)m.bills.push(r);
 }
 for(const r of decisions){const bill=lookup.get(r.id.slice(1).split('-')[0]);r.labels=bill.labels;r.groups=bill.groups}
 $('lawtheme').innerHTML=option('','Alle thema’s')+catalog.map((t,i)=>option(i,t.label)).join('');
 $('partyfilter').innerHTML=option('','Alle indieners')+uniqueValues(dossiers.flatMap(r=>r.groups)).map(g=>option(g,g)).join('');
 for(const k of ['lawtheme','stage','partyfilter'])$(k).onchange=update;

}
function extraMatch(r){
 return (!$('stage').value||page!=='voorstellen'||$('stage').value===stageOf(lookup.get(r.id)))&&(!$('lawtheme').value||r.labels.includes(catalog[+$('lawtheme').value]))&&(!$('partyfilter').value||r.groups.includes($('partyfilter').value));
}
function explorePage(){
 const special=['week','commissies','themas','leden','ranglijst','ministers','zittingen','begroting','jouw-begroting','stemgedrag','stemtest','stemoverzicht','europees','eu-wetten','eu-leden','eu-belgie','taken'].includes(page);
 $('explore').hidden=!special;$('extras').hidden=!['stemmingen','voorstellen'].includes(page)||$('filters').hidden;
 $('search').hidden=['begroting','jouw-begroting','week','stemgedrag','stemtest','ranglijst','over','europees','taken'].includes(page);
 document.body.classList.toggle('compact',special);
 
 if(!special)return false;
 $('layout').hidden=$('tools').hidden=true;
 const [heading,summary,placeholder]={
  commissies:['Commissies','Hier krijgen wetten vorm. Kies een commissie en zie waaraan ze werkt.','Zoek een commissie of onderwerp…'],
  week:['De week in het parlement','Wat werd er gestemd, voorgesteld en gevraagd?',''],
  themas:['Wetgeving per thema','Kies een thema om de bijbehorende voorstellen en ontwerpen te bekijken.','Zoek een thema of onderwerp…'],
  leden:['Parlementsleden','Klik op een zetel, bekijk wat het lid doet en vergelijk hoe leden stemmen.','Zoek op naam of fractie…'],
  ministers:['Ministers','Wie is waarvoor bevoegd, en welke vragen krijgen ze?','Zoek op naam, partij of bevoegdheid…'],
  zittingen:['Zittingen','Kies een commissie en zie per vergadering wat er werd besproken en beslist.','Commissie, datum of onderwerp…'],
  stemgedrag:['Wie stemt met wie?','Vergelijk hoe de fracties stemden in de plenaire vergadering.',''],
  stemoverzicht:['Wie stemde wat?','Alle stemmingen met naam op een rij, per fractie of per lid.','Zoek op onderwerp of nummer…'],
  europees:['Europees Parlement','Volg Europese wetten van voorstel tot Publicatieblad, en zie wat de Belgische leden doen.',''],
  'eu-wetten':['Europese wetten','Alles waarover het Europees Parlement sinds januari 2026 stemde, per dossier.','Zoek op titel, nummer of commissie…'],
  'eu-leden':['Belgen in het Europees Parlement','In welke commissies zitten ze, hoe stemmen ze en wanneer spraken ze?','Zoek op naam, partij of commissie…'],
  'eu-belgie':['Europa in onze wetten','Welke Belgische wetten en decreten voeren Europese regels uit of verwijzen ernaar?','Zoek op nummer of onderwerp…'],
  taken:['Wie beslist wat?','Waarover beslissen Europa, de federale overheid en Vlaanderen?',''],
  stemtest:['Stemtest','Welke fractie stemt zoals jij? Stem zelf over teksten waarover het parlement echt besliste.',''],
  ranglijst:['Ranglijst','Wie stelde de meeste vragen en stond op de meeste voorstellen?',''],
  'jouw-begroting':['Jouw begroting','Hoe zou jij de begroting oplossen? Verdeel het geld zelf.',''],
  begroting:['Begroting','Hoeveel geld komt er binnen en waar geven de overheden het aan uit?','']
 }[page];
 document.querySelector('.intro h1').innerHTML=heading.replace(/\?$/,'')+'<span>'+(heading.endsWith('?')?'?':'.')+'</span>';
 document.querySelector('.intro p').textContent=summary;
 $('query').placeholder=placeholder;$('query').setAttribute('aria-label',placeholder||heading);
 renderExplore();
 return true;
}
function renderExplore(){
 const body=$('explore');
 const q=norm($('query').value.trim());
 const buttons=page==='begroting'?['België','Federaal','Vlaams']:['leden','week','zittingen','stemgedrag'].includes(page)?levels:levels.slice(0,3);
 const selectedTab=page==='begroting'?financeLevel:level;
 if(page==='stemtest'){body.innerHTML='<div id="feature"></div>';quizPage();return}
 if(page==='jouw-begroting'){body.innerHTML='<div id="feature"></div>';eigenPagina();return}
 const vol={stemoverzicht:stemOverzicht,europees:europaPagina,'eu-wetten':euWetten,'eu-leden':euLeden,'eu-belgie':euBelgie,taken:takenPagina}[page];
 if(vol){body.innerHTML='<div id="feature"></div>';vol();wegwijs();return}
 body.innerHTML='<div class="explorebar"><div class="switch">'+buttons.map((x,i)=>'<button data-part="'+i+'" aria-pressed="'+(selectedTab===i)+'">'+x+'</button>').join('')+'</div><div id="pick"></div></div><div id="feature"></div>';
 if(page==='week')weekPage();
 if(page==='commissies')committeePage(q);
 if(page==='themas')themeGrid(q);
 if(page==='zittingen')sessions(q);
 if(page==='leden')membersPage(q);
 if(page==='ministers')ministerPage(q);
 if(page==='begroting')budget();
 if(page==='stemgedrag')togetherPage();
 if(page==='ranglijst')rankPage();
 wegwijs();
}
const none='<div class="box">Geen resultaten voor deze selectie. <button class="subtle" data-empty>Wis filters</button></div>';
const more=n=>n>limit?'<button class="button" id="load">Meer tonen</button>':'';
function themeGrid(q){
 const topics=catalog.map((t,i)=>[t,i,dossiers.filter(r=>(!level||level===r.level)&&r.labels.includes(t)&&hit(norm(t.label)+' '+r.text,queryTerms())).sort((a,b)=>b.d.localeCompare(a.d))]).filter(a=>a[2].length);
 $('pick').innerHTML='<span class="muted">Trefwoorden in titels · meerdere thema’s mogelijk</span>';
 $('feature').innerHTML=topics.length?'<h2 class="vh">Thema’s</h2><div class="tiles">'+topics.map(([t,i,rs])=>'<section class="box subject"><div class="row"><span class="tile" style="--fg:'+t.color+';--bg:'+t.bg+'">'+icon(t.key)+'</span><span class="muted">'+rs.length+(rs.length===1?' dossier':' dossiers')+'</span></div><h3>'+esc(t.label)+'</h3>'+rs.slice(0,2).map(r=>'<a href="#'+r.id+'" class="textlink" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a>').join('')+'<button class="more" data-catalog="'+i+'">Bekijk dossiers '+icon('arrow')+'</button></section>').join('')+'</div>':none;
}
const OTHER='Andere vergaderingen';
function buildDiary(){
 function day(level,type,d,name=''){
  if(type==='Commissie'&&(!name||name==='Commissievergadering'))name=OTHER;
  const key=level+type+normalizeName(name)+d;
  if(!diary.has(key))diary.set(key,{level,type,d,name,names:name?name.split(' / '):[],items:new Map(),votes:[],debatten:[],keywords:''});
  return diary.get(key);
 }
 for(const [id,time,plen,title,agenda,keys,documents] of indexData.meetings){
  const group=day(2,plen?'Plenair':'Commissie',time.slice(0,10),plen?'':title);
  const target='https://www.vlaamsparlement.be/nl/parlementair-werk/'+(plen?'plenaire-vergaderingen/':'commissies/commissievergaderingen/')+id;
  group.items.set(id,{title:'Vergadering van '+time.slice(11).replace(':','.')+' uur',agenda:agenda.map(agendaText),link:target,qs:keys.map(k=>lookup.get(k)).filter(Boolean),docs:documents.map(k=>lookup.get(k)).filter(Boolean)});
 }
 function fed(d,plen,number){
  const group=day(1,plen?'Plenair':'Commissie',d,plen?'':commissions[number]),no=String(number).padStart(3,'0');
  if(!group.items.has(no))group.items.set(no,{title:'Vergadering nr. '+number,link:'https://www.dekamer.be/doc/'+(plen?'PCRI/html/56/ip':'CCRI/html/56/ic')+no+'x.html',qs:[],docs:[],agenda:[]});
  return group.items.get(no);
 }
 for(const [n,d] of Object.entries(indexData.pldates))fed(d,true,n);
 for(const r of entries)if(r.level===1)fed(r.d,r.type==='Plenair',r.id.slice(1).split('-')[0]).qs.push(r);
 for(const [d,rij] of Object.entries(EU.agenda))day(3,'Plenair',d).debatten=rij.map(x=>euDebatPunt(d,x));
 // Een beslissing hoort bij de vergadering van dezelfde commissie op dezelfde dag.
 for(const r of decisions){
  const venue=r.type==='Commissie'?r.event[2]||'':'',own=venue.split(' / ').map(normalizeName);
  const met=venue&&[...diary.values()].find(g=>g.d===r.d&&g.level===r.level&&g.type===r.type&&g.names.some(n=>own.includes(normalizeName(n))));
  (met||day(r.level,r.type,r.d,venue)).votes.push(r);
 }
 for(const g of diary.values()){
  g.items=[...g.items.values()];g.qs=g.items.reduce((n,x)=>n+x.qs.length,0);
  g.keywords=norm([g.d,date(g.d),g.type,g.name,...g.votes.map(r=>r.text+' '+r.venues),...g.items.flatMap(x=>[x.title,...x.agenda,...x.qs.map(r=>r.text),...x.docs.map(r=>r.text+' '+r.venues)]),...g.debatten.map(x=>x.text)].join(' '));
 }
}
let period='',sessionView='commissie',sessionKey='',sessionDays=12;
const parlHead=(l,note='')=>'<div class="parl '+(l===2?'flemish':l===3?'europa':'')+'"><h2>'+parliamentName(l)+'</h2>'+(note?'<span class="muted">'+note+'</span>':'')+'</div>';
const parliamentName=l=>l===1?'Federale Kamer':l===3?'Europees Parlement':'Vlaams Parlement';
const groupName=g=>g.type==='Plenair'?'Plenaire vergadering':g.name;
const longDay=d=>{const s=new Date(d+'T12:00:00').toLocaleDateString('nl-BE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return s[0].toUpperCase()+s.slice(1)};
const countLine=(gs,days)=>{const q=total(gs,g=>g.qs),v=total(gs,g=>g.votes.length),m=total(gs,g=>g.items.length),b=total(gs,g=>g.debatten.length);return [days?plenty(days,'vergaderdag','vergaderdagen'):m?plenty(m,'vergadering','vergaderingen'):'',q?plenty(q,'vraagbespreking','vraagbesprekingen'):'',b?plenty(b,'debat','debatten'):'',v?plenty(v,'beslissing','beslissingen'):''].filter(Boolean).join(' · ')};
function sessionBody(g){
 if(g.level===3)return euZittingDag(g);
 return (g.votes.length?'<div class="meeting"><h4>Beslissingen</h4>'+g.votes.map(r=>'<a href="#'+r.id+'" class="textlink" data-open="'+r.id+'">'+resultLabel(r.event[3])+' '+esc(shortTitle(r))+'</a>').join('')+'</div>':'')+
 g.items.map(x=>'<div class="meeting"><h4>'+esc(x.title)+'</h4>'+external(x.link,'Officiële agenda of verslag')+(x.agenda.length?'<ul>'+x.agenda.map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'')+x.docs.concat(x.qs).map(r=>'<a href="#'+r.id+'" class="textlink" data-open="'+r.id+'">'+esc(shortTitle(r))+(r.ask?.length?'<small>'+esc(r.ask[0])+(new Set(r.ask).size>1?' en '+(new Set(r.ask).size-1)+(new Set(r.ask).size===2?' ander':' anderen'):'')+(r.to.length?' aan '+esc(r.to.join(', ')):'')+'</small>':'')+'</a>').join('')+'</div>').join('');
}
function committeeGroups(list){
 const groups=new Map();
 for(const g of list)for(const n of g.type==='Plenair'?['']:g.names){
  const key=g.level+g.type+normalizeName(n);
  if(!groups.has(key))groups.set(key,{key,level:g.level,type:g.type,name:n,days:[]});
  groups.get(key).days.push(g);
 }
 return [...groups.values()].sort((a,b)=>a.level-b.level||Number(b.type==='Plenair')-Number(a.type==='Plenair')||Number(a.name===OTHER)-Number(b.name===OTHER)||a.name.localeCompare(b.name));
}
// Waarover ging het die dag? Beslissingen eerst, dan de vragen met de meeste vraagstellers.
function dayTopics(g){
 if(g.level===3)return euDagThemas(g);
 const names=[...g.votes.map(r=>shortTitle(r)),...g.items.flatMap(x=>x.agenda),...hotList(g.items.flatMap(x=>x.qs)).slice(0,3).map(r=>shortTitle(r)),...g.items.flatMap(x=>x.docs).map(r=>shortTitle(r))];
 return [...new Set(names)].slice(0,3);
}
function topicLines(g){const [first,...rest]=dayTopics(g).map(esc);return '<strong>'+(first||'Vergadering zonder dossier of vraag in onze bronnen')+'</strong>'+(rest.length?'<small class="also">'+rest.join(' · ')+'</small>':'')}
function dayRow(g,name=''){
 const d=new Date(g.d+'T12:00:00'),f=o=>d.toLocaleDateString('nl-BE',o).replace('.',''),joint=name?g.names.filter(n=>n!==name):[];
 return '<details class="sitday"><summary><span class="when"><b>'+d.getDate()+'</b>'+f({month:'short'})+'<small>'+f({weekday:'short'})+'</small></span><span class="what">'+topicLines(g)+'<small class="tally">'+[countLine([g]).replace(/^1 vergadering · /,''),joint.length?'samen met '+esc(enSamen(joint)):''].filter(Boolean).join(' · ')+'</small></span></summary>'+sessionBody(g)+'</details>';
}
function sessions(q){
 if(!diary.size)buildDiary();
 const byDay=sessionView==='dag',words=queryTerms();
 const filtered=[...diary.values()].filter(g=>(!level||level===g.level)&&(!period||g.d.startsWith(period))&&hit(g.keywords,words)).sort((a,b)=>b.d.localeCompare(a.d)||a.level-b.level||Number(b.type==='Plenair')-Number(a.type==='Plenair')||a.name.localeCompare(b.name));
 const months=uniqueValues([...diary.values()].map(g=>g.d.slice(0,7))).reverse(),monthName=t=>{const s=new Date(t+'-01T12:00:00').toLocaleDateString('nl-BE',{month:'long',year:'numeric'});return s[0].toUpperCase()+s.slice(1)};
 $('pick').innerHTML='<div class="switch" role="group" aria-label="Indeling">'+[['commissie','Per commissie'],['dag','Per dag']].map(([k,l])=>'<button data-view="'+k+'" aria-pressed="'+(sessionView===k)+'">'+l+'</button>').join('')+'</div><select id="period" aria-label="Maand">'+option('','Alle maanden')+months.map(t=>option(t,monthName(t),period===t)).join('')+'</select>';
 $('period').onchange=e=>{period=e.target.value;update()};
 $('pick').querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{sessionView=b.dataset.view;update();document.querySelector('[data-view="'+sessionView+'"]').focus({preventScroll:true})});
 if(!filtered.length){$('feature').innerHTML=none;return}
 if(byDay){
  const days=new Map();
  for(const g of filtered){if(!days.has(g.d))days.set(g.d,[]);days.get(g.d).push(g)}
  $('feature').innerHTML='<div class="sitlist">'+[...days].slice(0,limit).map(([d,gs])=>'<section class="box dayblock"><h2>'+longDay(d)+'</h2>'+[1,2,3].map(l=>{const own=gs.filter(g=>g.level===l);return own.length?parlHead(l)+own.map(g=>'<details class="sitday"><summary><span class="what"><strong>'+esc(groupName(g))+'</strong><small>'+dayTopics(g).map(esc).join(' · ')+'</small><small>'+countLine([g])+'</small></span></summary>'+sessionBody(g)+'</details>').join(''):''}).join('')+'</section>').join('')+more(days.size)+'</div>';
  return;
 }
 const groups=committeeGroups(filtered);
 let g=groups.find(x=>x.key===sessionKey);
 if(!g){g=groups[0];sessionKey=g.key}
 let month='';
 const rows=g.days.slice(0,sessionDays).map(d=>{const m=d.d.slice(0,7),head=m!==month?'<h3 class="month">'+monthName(m)+'</h3>':'';month=m;return head+dayRow(d,g.name)}).join('');
 const parts=[1,2,3].map(l=>[l,groups.filter(x=>x.level===l)]).filter(x=>x[1].length);
 $('feature').innerHTML='<div class="sitgrid"><nav class="sitnav" aria-label="Kies een vergadering">'+parts.map(([l,gs])=>parlHead(l)+gs.map(x=>'<button data-sit="'+x.key+'" aria-current="'+(x===g)+'"><span>'+esc(groupName(x))+'</span><small>'+x.days.length+'</small></button>').join('')).join('')+'</nav>'+
 '<label class="sitselect">Kies een vergadering<select id="sitSelect">'+parts.map(([l,gs])=>'<optgroup label="'+parliamentName(l)+'">'+gs.map(x=>option(x.key,groupName(x),x===g)).join('')+'</optgroup>').join('')+'</select></label>'+
 '<section class="box sitmain" aria-live="polite"><span class="badge '+(g.level===2?'vl':g.level===3?'eu':'')+'">'+parliamentName(g.level)+'</span><h2>'+esc(groupName(g))+'</h2><p class="muted">'+countLine(g.days,new Set(g.days.map(d=>d.d)).size)+(q||period?' in deze selectie':'')+'</p>'+rows+(g.days.length>sessionDays?'<button class="button wide" id="olderDays">Toon oudere vergaderingen ('+(g.days.length-sessionDays)+')</button>':'')+(g.name===OTHER?'<p class="note">Bij deze vergaderingen vermeldt de bron geen commissienaam.</p>':'')+'</section></div>';
 const choose=key=>{sessionKey=key;sessionDays=12;history.pushState(null,'','#zittingen-'+key);renderExplore()};
 $('feature').querySelectorAll('[data-sit]').forEach(x=>x.onclick=()=>{choose(x.dataset.sit);document.querySelector('[data-sit="'+sessionKey+'"]').focus({preventScroll:true});const top=document.querySelector('.explorebar').getBoundingClientRect().top;if(top<0)scrollBy(0,top-16)});
 $('sitSelect').onchange=e=>{choose(e.target.value);$('sitSelect').focus({preventScroll:true})};
 if($('olderDays'))$('olderDays').onclick=()=>{const n=sessionDays;sessionDays+=20;renderExplore();document.querySelectorAll('.sitday>summary')[n]?.focus({preventScroll:true})};
}
function stat(label,value){return '<div class="stat"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>'}
const palette={'N-VA':'#f0b400','Vlaams Belang':'#5c4708','Vooruit':'#f0605a','cd&v':'#ed8024','CSP':'#b8520a','Groen':'#3fa352','Ecolo':'#1f6b30','PVDA':'#8e1020','PVDA-PTB':'#8e1020','PS':'#c4123f','MR':'#1f4fa8','Les Engagés':'#12a39d','Anders.':'#4a9ae8','Ecolo-Groen':'#2f8a40','DéFI':'#b83794','Team Fouad Ahidar':'#7a4fb5'};
const partyLabel=m=>'<span class="fraction"><i style="background:'+(palette[m.party]||'#75849b')+'"></i>'+esc(m.party)+'</span>';
const voteName=c=>({J:'Voor',N:'Tegen',O:'Onthouding'})[c];
const namedChoice=(c,t)=>'<strong class="status '+(c==='J'?'yes':c==='N'?'no':'')+'">'+(isReject(t)?sideNames(t)[c]:voteName(c))+'</strong>';
function membersPage(q){
 const current=electorate.filter(m=>(!level||m.lev===level)&&!m.tot);
 const groups=uniqueValues(current.map(m=>m.party));
 $('pick').innerHTML='<select id="fraction" aria-label="Fractie">'+option('','Alle fracties')+groups.map(g=>option(g,g,party===g)).join('')+'</select>';
 $('fraction').onchange=e=>{party=e.target.value;who=other=-1;update()};
 const filtered=current.filter(m=>(!party||m.party===party)&&hit(m.search,queryTerms()));
 if(who!==-1&&!filtered.includes(electorate[who]))who=other=-1;
 if(who!==-1){
  const m=electorate[who],c=electorate[other];
  const choices=electorate.filter(a=>a.lev===m.lev&&a!==m).sort((a,b)=>a.name.localeCompare(b.name,'nl'));
  const common=c?m.votes.flatMap(v=>{const x=c.votes.find(t=>t.r===v.r&&t.k===v.k);return x?[{...v,second:x.choice}]:[]}):m.votes;
  const panel=x=>'<section class="box memberpanel"><div class="row">'+partyLabel(x)+'<span class="muted">'+levels[x.lev]+'</span></div><h2>'+esc(x.name)+'</h2>'+(x.lev===3?stat('Europese fractie',EU_NAAM(x.fractie)):stat('Vraagbesprekingen',x.qs.length)+stat('Dossiers als indiener',volgtVan(x).length))+stat(x.lev===3?'Hoofdstemmingen':'Gekoppelde stemmen',tally(x.votes))+(x.lev===3?metFractie(x).n?stat('Zoals de Europese fractie',percent(metFractie(x))+' %'):'':x.party!==SOLO&&x.votes.length?stat('Anders dan de meeste fractiegenoten',tally(ownWay(x))):'')+(x.lev===3?stat('Toespraken in debatten',x.woord.length)+'<p class="note">Sinds januari 2026.</p>':'<p class="note">'+esc(x.region)+'</p>')+external(x.url,'Officieel profiel')+'</section>';
  const own=new Set(c?[]:m.lev===3?euAnders(m):ownWay(m));
  const polls=common.map(v=>'<a href="#'+v.r.id+'" class="voteRow" data-same="'+(v.choice===v.second)+'" data-own="'+own.has(v)+'" data-open="'+v.r.id+'"><div><small>'+date(v.r.d)+' · '+esc(v.r.no)+(v.r.event[4][v.k][0]?' · '+esc(v.r.event[4][v.k][0]):'')+(repeated(v.r)?' · herhaalde uitslag':'')+(own.has(v)?' · <b>anders dan de fractie</b>':'')+'</small><span class="kop">'+esc(shortTitle(v.r))+'</span></div>'+namedChoice(v.choice,v.r.event[4][v.k])+(c?namedChoice(v.second,v.r.event[4][v.k]):'')+'</a>').join('');
  $('feature').innerHTML='<div class="comparebar"><button class="subtle" data-return>← Alle leden</button><label>Vergelijk met<select id="compare">'+option('','Kies een tweede lid')+choices.map(x=>option(x.i,x.name+' · '+x.party,other===x.i)).join('')+'</select></label></div><div class="pair">'+panel(m)+(c?panel(c):'')+'</div>'+(c?'':m.lev===3?euProfiel(m):[['Ingediende dossiers',volgtVan(m)],...m.bills.some(apart)?[['Andere ingediende dossiers',m.bills.filter(apart)]]:[],['Gestelde vragen',m.qs]].map(([label,rs])=>'<details class="box session"><summary>'+label+' ('+rs.length+')</summary>'+rs.map(x=>'<a href="#'+x.id+'" class="textlink" data-open="'+x.id+'">'+date(x.d)+' · '+esc(shortTitle(x))+'</a>').join('')+'</details>').join(''))+'<div class="box"><h3>'+(c?'Dezelfde stem bij '+tally(common.filter(v=>v.second===v.choice))+' van '+tally(common)+' gezamenlijke stemmingen':'Naamstemmingen')+'</h3><p>'+(m.lev===3?'Alleen hoofdstemmingen met naam.':'Alleen gekoppelde plenaire stemmen in de selectie. De Vlaamse stemgroepen tellen apart. Geldt één stemming voor meerdere dossiers, dan tellen we ze één keer.')+' Een ontbrekende stem zegt niets over aanwezigheid.</p>'+(c?'<p class="note">Volgorde van de stemmen &nbsp; '+esc(m.name)+' · '+esc(c.name)+'</p><label class="difference"><input type="checkbox" id="different"> Alleen verschillende stemmen ('+tally(common.filter(v=>v.second!==v.choice))+')</label>':own.size?'<label class="difference"><input type="checkbox" id="onlyOwn"> '+(m.lev===3?'Alleen stemmen anders dan de meeste leden van de Europese fractie':'Alleen stemmen anders dan de meeste fractiegenoten')+' ('+tally(own)+')</label><p class="note">'+strayNote+'</p>':'')+(polls?'<div class="polls'+(common.length>25?' kort':'')+'" id="polls">'+polls+'</div>'+(common.length>25?'<button class="button wide" id="alleStemmen">Toon alle '+num(common.length)+' stemmingen</button>':''):'<p class="note">Geen gekoppelde stemmen gevonden.</p>')+'</div>';
  const alles=()=>{$('polls')?.classList.remove('kort');$('alleStemmen')?.remove()};
  if($('alleStemmen'))$('alleStemmen').onclick=()=>{const v=$('polls').children[20];alles();v.focus({preventScroll:true})};
  if($('different'))$('different').onchange=e=>{alles();document.querySelectorAll('.voteRow[data-same=true]').forEach(x=>x.hidden=e.target.checked)};
  if($('onlyOwn'))$('onlyOwn').onchange=e=>{alles();document.querySelectorAll('.voteRow[data-own=false]').forEach(x=>x.hidden=e.target.checked)};
  $('compare').onchange=e=>{other=e.target.value===''?-1:+e.target.value;renderExplore()};
  return;
 }
 if(!filtered.length){$('feature').innerHTML=none;return}
 const narrowed=!!(q||party);
 $('feature').innerHTML='<p class="muted explanation">Elke bol is één zetel. Klik erop en zie wie er zit, of kies een fractie. De fracties staan van links naar rechts; het is niet de echte zitplaats in de zaal.</p>'+[1,2,3].map(l=>{
  const own=current.filter(m=>m.lev===l).sort(partyOrder),hits=own.filter(m=>filtered.includes(m));
  if(!own.length||q&&!hits.length)return '';
  const active=hits.length>0&&hits.length<own.length,shown=(hits.length?hits:own).slice().sort((a,b)=>a.name.localeCompare(b.name,'nl'));
  const parties=[...own.reduce((m,x)=>m.set(x.party,(m.get(x.party)||0)+1),new Map())].sort((a,b)=>b[1]-a[1]||wingAt(a[0])-wingAt(b[0]));
  return parlHead(l,active?hits.length+' van '+own.length+(l===3?' Belgische zetels':' zetels'):own.length+(l===3?' Belgische zetels':' zetels'))+'<section class="box chamber"><div class="hallgrid">'+hall(own.map(m=>({m,fill:palette[m.party]||'#75849b',dim:active&&!hits.includes(m)})),(l===3?'Belgische zetels in het Europees Parlement':'Zetels in '+(l===1?'de Kamer':'het Vlaams Parlement'))+', gegroepeerd per fractie. Gebruik de pijltjestoetsen.','Klik op een zetel om te zien wie er zit.')+
  '<div class="partylist"><h3>Fracties</h3>'+parties.map(([p,n])=>'<button data-party="'+esc(p)+'" data-lev="'+l+'" aria-pressed="'+(party===p)+'"><i style="background:'+(palette[p]||'#75849b')+'"></i><span>'+esc(p)+'</span><b>'+n+'</b></button>').join('')+'</div></div>'+
  '<details class="names" '+(active&&narrowed?'open':'')+'><summary>'+(active?plenty(shown.length,'lid','leden')+' gevonden':'Alle '+own.length+' leden op naam')+'</summary><div class="namegrid">'+shown.map(m=>'<button data-who="'+m.i+'"><i style="background:'+(palette[m.party]||'#75849b')+'"></i><span>'+esc(m.name)+'<small>'+esc(m.party)+'</small></span></button>').join('')+'</div></details></section>';
 }).join('')+'<p class="note">Ledenlijst van @@ledenlijst@@. De aantallen gaan over de beschikbare selectie.</p>';
 // één treffer: meteen tonen
 if(q&&filtered.length===1)pickSeat(document.querySelector('[data-seat="'+filtered[0].i+'"]'));
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button)return;
 const d=button.dataset;
 if(d.part!=null){
  if(page==='begroting')financeLevel=+d.part;else level=+d.part;
  party='';who=other=-1;update();
 }
 if(d.empty!=null){clear();update()}
 if(d.return!=null){who=other=-1;history.pushState(null,'','#leden');renderExplore();goTop()}
 if(d.catalog!=null||d.budget!=null){
  const old=level,previous=$('query').value;
  clear();page='voorstellen';history.pushState(null,'','#voorstellen');
  if(d.budget!=null){level=financeLevel===2?2:1;$('query').value='begroting'}
  else{level=old;$('lawtheme').value=d.catalog;if(!norm(catalog[+d.catalog].label).includes(norm(previous.trim())))$('query').value=previous}
  render();goTop()
 }
});

