function fitPlaceholder(){
 if(page!=='overzicht')return;
 const field=$('query');
 field.placeholder=field.clientWidth<218?'Zoek in Plenair…':field.clientWidth<360?'Onderwerp, naam of nummer…':'Zoek op onderwerp, naam of dossiernummer…';
}
function initHome(){
 new ResizeObserver(fitPlaceholder).observe($('query'));
 const menu=$('hamburger'),nav=$('navigation');
 function toggle(on){
  menu.setAttribute('aria-expanded',on);
  menu.innerHTML=icon(on?'close':'menu')+(on?'Sluiten':'Menu');
  nav.classList.toggle('visible',on);
  if(!on)menuClose();
 }
 menu.onclick=()=>{toggle(!nav.classList.contains('visible'));if(nav.classList.contains('visible'))nav.querySelector('a').focus({preventScroll:true})};
 document.addEventListener('click',e=>{
  if(nav.classList.contains('visible')&&!e.composedPath().includes(menu)&&(!nav.contains(e.target)||e.target.closest('a')))toggle(false);
 });
 document.addEventListener('focusin',e=>{if(nav.classList.contains('visible')&&!e.target.closest('header'))toggle(false)});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('visible')){toggle(false);menu.focus()}
  if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest('input,select,textarea')&&!document.querySelector('.hero').hidden&&!$('search').hidden){
   e.preventDefault();toggle(false);$('query').focus();
  }
 });
 $('home').onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-clearsearch')){$('query').value='';update();$('query').focus();return}
  if(!b.dataset.section)return;
  const q=$('query').value;
  clear();page=b.dataset.section;
  if(b.dataset.member!=null)who=Number(b.dataset.member);
  else $('query').value=q;
  history.pushState(null,'',pageHash());
  render();goTop();
 };
}
function homePage(){
 if(!$('regering').querySelector('.regkop'))regering();
 $('layout').hidden=$('tools').hidden=true;
 selected=[];
 const q=$('query').value.trim(),input=$('query');
 document.querySelector('.intro h1').innerHTML='Wat speelt er in<br>het parlement<span>?</span>';
 document.querySelector('.intro p').textContent='Volg de Kamer, het Vlaams Parlement en de Belgen in het Europees Parlement.';
 fitPlaceholder();
 input.setAttribute('aria-label','Doorzoek vragen, stemmingen, wetgeving en parlementsleden');
 const home=$('home');
 if((history.state?.homeQuery||'')!==q)history.replaceState({homeQuery:q},'');
 if(q){home.innerHTML=homeSearch(q);return}
 const lijst=(kop,n,wat,items)=>'<div><h3><a href="#'+items[0][0]+'">'+kop+'</a> <span>'+num(n)+' '+wat+'</span></h3><ul>'+items.map(([h,t])=>'<li><a href="#'+h+'">'+t+'</a></li>').join('')+'</ul></div>';
 const los=(h,t,x)=>'<div><a href="#'+h+'">'+t+'</a><small>'+x+'</small></div>';
 const wijzer='<h2 class="vh">Wegwijzer</h2><div class="wijzer">'+
 lijst('Vragen',entries.length,'besprekingen',[['vragen','Alle vragen'],['politici','Wie stelt de vragen?'],['cijfers','Vragen in cijfers']])+
 lijst('Stemmingen',decisions.length,'beslissingen',[['stemmingen','Alle stemmingen'],['stemoverzicht','Wie stemde wat?'],['stemgedrag','Wie stemt met wie?']])+
 lijst('Wetgeving',dossiers.length,'dossiers',[['voorstellen','Alle dossiers'],['commissies','Per commissie'],['themas','Per thema'],['taken','Wie beslist wat?']])+
 lijst('Europa',euDossiers.length,'dossiers',[['europees','Overzicht'],['eu-wetten','Europese wetten'],['eu-leden','Belgische leden'],['eu-belgie','In onze wetten']])+
 lijst('Politici',electorate.length,'parlementsleden',[['leden','Zetels en profielen'],['ministers','Ministers'],['ranglijst','Ranglijst']])+
 los('week','Weekoverzicht','Stemmingen en vragen per week')+los('zittingen','Zittingen','Per commissie of per dag')+los('begroting','Begroting','Ontvangsten en uitgaven per jaar')+los('stemtest','Stemtest','Welke fractie stemt zoals jij?')+los('over','Over Plenair','Bronnen en werkwijze')+'</div>';
 const latest=busyWeek();
 // Per parlement de twee meest verdeelde plenaire stemmingen van de laatste week.
 const cards=[1,2].map(lev=>{const own=plenaryVotes(latest,lev).filter(r=>r.event[4].length).slice(0,2);return own.length?parlHead(lev)+'<div class="votepair">'+own.map(r=>weekVote(r,true)).join('')+'</div>':''}).join('');
 const fresh=dossiers.slice().sort((a,b)=>b.start.localeCompare(a.start)||b.no.localeCompare(a.no)).slice(0,4).map(r=>billRow(r,stageTag(stageOf(r)))).join('');
 home.innerHTML=wijzer+'<div class="homegrid"><section aria-labelledby="weekKop"><div class="heading"><h2 id="weekKop">De week in het parlement</h2><a href="#week" class="viewall">Week '+latest.n+' bekijken '+icon('arrow')+'</a></div><p class="freshline" data-fresh hidden></p>'+(cards||'<div class="box"><p>Geen plenaire stemmingen in de laatste week.</p></div>')+europaBlok()+'</section>'+
 '<aside aria-labelledby="nieuwKop"><div class="heading"><h2 id="nieuwKop">Net ingediend</h2><a href="#voorstellen" class="viewall">Alle wetgeving '+icon('arrow')+'</a></div><div class="box rows">'+fresh+'</div><div class="heading"><h2>Nieuwe Europese wetten</h2><a href="#eu-wetten" class="viewall">Alle Europese dossiers '+icon('arrow')+'</a></div><div class="box kortrij">'+euNieuw().slice(0,4).map(r=>euKort(r,date(euKlaar(r)))).join('')+'</div></aside></div><div class="onderste"><a class="callout" href="#stemtest"><small>Stemtest</small><b>Welke fractie stemt zoals jij?</b><span>Stem zelf over teksten waarover het parlement echt besliste.</span><i>Doe de test '+icon('arrow')+'</i></a><div class="box info"><h3>'+icon('gov')+'Over de gegevens</h3><p>Deze selectie is samengesteld op @@date@@. De laatste beschikbare datum verschilt per parlement en rubriek.</p><a class="more" href="#over-bronnen">Bronnen en werkwijze '+icon('arrow')+'</a></div></div>';
 paintFresh();
}
const searchTip='Tip: zet een woordgroep tussen “aanhalingstekens”, of zet een min voor een woord om het uit te sluiten.';
function homeSearch(q){
 const words=terms(q);
 const groups=[['leden','Parlementsleden',electorate.filter(r=>hit(r.search,words))],
 ['stemmingen','Stemmingen',decisions.filter(r=>matchesRecord(r,words)).sort((a,b)=>b.d.localeCompare(a.d))],
 ['voorstellen','Wetgeving',dossiers.filter(r=>matchesRecord(r,words)).sort((a,b)=>b.d.localeCompare(a.d))],
 ['eu-wetten','Europese dossiers',euDossiers.filter(r=>matchesRecord(r,words))],
 ['vragen','Vragen',entries.filter(r=>matchesRecord(r,words))]].filter(group=>group[2].length);
 const heading='<div class="heading resultshead"><h2 aria-live="polite">'+(groups.length?'Resultaten':'Geen resultaten')+' voor '+(q.includes('"')?esc(q):'“'+esc(q)+'”')+'</h2><button class="button" data-clearsearch>Wis zoekopdracht '+icon('close')+'</button></div>';
 if(!groups.length)return heading+'<p>Probeer een korter trefwoord, een familienaam of een dossiernummer. '+searchTip+'</p>';
 return heading+ookGezocht(words)+'<p class="note tip-line">'+searchTip+'</p><div class="found">'+groups.map(([key,title,rs])=>'<section class="box"><h3>'+title+' ('+num(rs.length)+')</h3>'+rs.slice(0,3).map(r=>{
  const member=key==='leden';
  const action=member?'data-section="leden" data-member="'+r.i+'"':'data-open="'+r.id+'"';
  const label=member?r.name:shortTitle(r);
  const meta=member?levels[r.lev]+' · '+r.party:levels[r.level]+' · '+r.type+' · '+date(r.d)+(r.event?' · '+r.event[3]:'');
  return '<button class="hit" '+action+'><small>'+esc(meta)+'</small><span>'+esc(label)+'</span></button>';
 }).join('')+'<button class="more" data-section="'+key+'">Bekijk '+(title==='Europese dossiers'?title:title.toLowerCase())+' '+icon('arrow')+'</button></section>').join('')+'</div>';
}
