// Stand van een dossier, commissies en de uitleg bij wetgeving.
const stages=[
 ['ingediend','Ingediend','Nog niet besproken'],
 ['commissie','In commissie','Leden bespreken de tekst'],
 ['plenair','Naar de plenaire','Eindstemming moet nog komen'],
 ['aangenomen','Aangenomen','Goedgekeurd door het parlement'],
 ['gestopt','Verworpen of vervallen','De tekst gaat niet door']
];
const decided=e=>e[3]==='Aangenomen'||e[3]==='Verworpen';
function stageOf(r){
 const last=r.events.at(-1);
 if(!last)return 'ingediend';
 if(last[1]==='Plenair')return last[3]==='Aangenomen'?'aangenomen':['Verworpen','Zonder voorwerp'].includes(last[3])?'gestopt':'plenair';
 return last[3]==='Zonder voorwerp'?'gestopt':decided(last)?'plenair':'commissie';
}
const stageLabel=k=>stages.find(s=>s[0]===k)[1];
// Een resolutie is een vraag van de Kamer, een verklaring gaat over de Grondwet, een reglementswijziging over de Kamer zelf. Dat wordt nooit een wet.
const geenWet=r=>r.level===1&&!/^wets/i.test(r.kind);
// Enkel op de site omdat we het zelf uitkozen (gekozen.txt): telt niet mee in het weekoverzicht, de ranglijst en 'Wie stemt met wie'.
const apart=r=>!!meer[billId(r)]?.k,volgtVan=m=>m.bills.filter(r=>!apart(r));
const isDraft=r=>/^ontwerp|^wetsontwerp/i.test(r.kind);
function kindShort(r){
 if(r.level===1)return r.kind;
 return /programmadecreet/i.test(r.kind)?'Programmadecreet':isDraft(r)?'Ontwerp van decreet':'Voorstel van decreet';
}
// "Nahima Lanjri (cd&v)" of "de regering"
const official=r=>/regering|gouvernement/i.test(r.authors)?(r.level===1?'de regering':'de Vlaamse Regering'):/^chambre\/kamer$/i.test(r.authors)?'de Kamer zelf, die dit deel afsplitste':'';
// De Kamer schrijft de fractie achter de naam. Wie nog zetelt, krijgt de huidige fractie, een oud-lid die van toen.
function signer(r,s){
 const key=normalizeName(s),m=electorate.find(x=>x.lev===r.level&&x.keys.has(key));
 if(m)return {m,name:m.name,party:m.party};
 const p=r.level===1&&[...Object.keys(palette),'Open Vld'].find(p=>s.endsWith(' '+p));
 return {name:p?s.slice(0,-p.length-1):s,party:p||''};
}
function leadText(r){
 if(official(r))return official(r).split(',')[0];
 const names=r.authors.split(' · ').filter(Boolean);
 if(!names.length)return '';
 const first=signer(r,names[0]);
 return first.name+(first.party?' ('+first.party+')':'')+(names.length>1?' en '+(names.length-1)+(names.length===2?' ander':' anderen'):'');
}
const stageTag=k=>'<strong class="status '+({aangenomen:'yes',gestopt:'no'}[k]||'')+'">'+stageLabel(k)+'</strong>';
function tracker(r){
 const k=stageOf(r),venue=r.events.map(e=>e[1]);
 const at={ingediend:0,commissie:1,plenair:2,aangenomen:r.gazette?4:3,gestopt:venue.includes('Plenair')?3:2}[k];
 return '<ol class="tracker '+k+'" aria-label="Stand: '+stageLabel(k)+(r.gazette?', gepubliceerd in het Staatsblad':'')+'">'+['Ingediend','Commissie','Plenaire',...geenWet(r)?[]:['Staatsblad']].map((s,i)=>'<li class="'+(i<at?'done':i===at&&k!=='gestopt'?'now':'')+'">'+s+'</li>').join('')+'</ol>';
}
function billCard(r){
 const flag=saved.has(r.id),k=stageOf(lookup.get(r.id)),lead=leadText(r);
 return '<article class="bill"><div class="meta"><span class="badge '+(r.level===2?'vl':'')+'">'+levels[r.level]+'</span><b>'+kindShort(r)+'</b><em></em>'+esc(r.no.split(' ')[0])+'</div><h3><a href="#'+r.id+'" class="open" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a></h3><p class="lead">'+(lead?'Door '+esc(lead)+' · ':'')+date(r.start)+'</p><div class="billfoot">'+tracker(lookup.get(r.id))+stageTag(k)+'</div><button class="mark '+(flag?'marked':'')+'" aria-label="'+(flag?'Verwijder bladwijzer':'Bewaar dossier')+'" aria-pressed="'+flag+'" data-save="'+r.id+'">'+icon('bookmark')+'</button></article>';
}
function billRow(r,tag='',meta=''){
 return '<a href="#'+r.id+'" class="billrow" data-open="'+r.id+'"><span><small>'+esc(kindShort(r)+' · '+r.no.split(' ')[0])+'</small><strong>'+esc(shortTitle(r))+'</strong><small>'+esc(meta||(leadText(r)?'Door '+leadText(r):''))+'</small></span>'+tag+icon('arrow')+'</a>';
}
// Tabs: van parlementsleden (voorstel) of van de regering (ontwerp)
const kindPages={wetsvoorstellen:'Voorstel',wetsontwerpen:'Ontwerp'};
const kindName=(k,n=2)=>{const one=n===1;return !k?(one?'dossier':'dossiers'):(level===1?'wets':'')+(k==='Voorstel'?(one?'voorstel':'voorstellen'):(one?'ontwerp':'ontwerpen'))+(level===2?' van decreet':'')};
function kindTabs(list,now){
 const label=k=>{const t=level===0&&k?'wets'+kindName(k):kindName(k);return k?t[0].toUpperCase()+t.slice(1):'Alles'};
 const who=['Voorstellen en ontwerpen samen','Ingediend door parlementsleden','Ingediend door de regering'];
 return '<div class="kindtabs" role="group" aria-label="Soort tekst">'+['','Voorstel','Ontwerp'].map((k,i)=>'<button data-kind="'+k+'" aria-pressed="'+(now===k)+'"><span>'+label(k)+'</span><b>'+num(k?list.filter(r=>isDraft(r)===(k==='Ontwerp')).length:list.length)+'</b><small>'+who[i]+'</small></button>').join('')+'</div>'+(level===0?'<p class="note kindnote">De Vlaamse voorstellen en ontwerpen van decreet staan erbij.</p>':'')+(now!=='Ontwerp'&&list.some(geenWet)?'<p class="note kindnote">Bij de voorstellen staan ook enkele voorstellen van resolutie. Dat zijn geen wetten.</p>':'');
}
function stageStrip(list){
 const now=$('stage').value;
 return '<div class="strip" role="group" aria-label="Filter op stand">'+stages.map(([k,l,d])=>'<button data-stage="'+k+'" aria-pressed="'+(now===k)+'"><b>'+num(list.filter(r=>stageOf(lookup.get(r.id))===k).length)+'</b><span>'+l+'</span><small>'+d+'</small></button>').join('')+'</div>';
}
const lawHelp=()=>'<div class="box howto"><h3>Zo wordt een wet gemaakt</h3><ol>'+[
 ['Ingediend','Een <b>wetsvoorstel</b> komt van Kamerleden, een <b>wetsontwerp</b> van de regering. In het Vlaams Parlement heet een wet een <b>decreet</b>.'],
 ['Commissie','Een kleinere groep parlementsleden bespreekt de tekst, past hem eventueel aan en stemt een eerste keer.'],
 ['Plenaire','Alle parlementsleden samen stemmen over de definitieve tekst.'],
 ['In werking','Na bekrachtiging en publicatie in het Belgisch Staatsblad geldt de nieuwe wet of het decreet.']
].map(([a,b])=>'<li><strong>'+a+'</strong><span>'+b+'</span></li>').join('')+'</ol><a class="more" href="#commissies">Bekijk de commissies '+icon('arrow')+'</a></div><div class="box"><h3>Over de selectie</h3><p>Niet elk dossier is opgenomen. Nieuwe Vlaamse voorstellen verschijnen pas zodra ze op een agenda staan.</p><a class="more" href="#over-bronnen">Bronnen en werkwijze '+icon('arrow')+'</a></div>';

/* ---------- Commissies ---------- */
let committeeKey='';
const committees=new Map();
function buildCommittees(){
 const get=(lev,name)=>{const key=lev+normalizeName(name);if(!committees.has(key))committees.set(key,{key,level:lev,name,bills:new Map(),meetings:[],last:''});return committees.get(key)};
 for(const r of dossiers)for(const e of r.events)if(e[1]==='Commissie'&&e[2])for(const n of e[2].split(' / ')){
  const c=get(r.level,n),old=c.bills.get(r.id);
  if(!old||e[0]>old.e[0]||e[0]===old.e[0]&&decided(e))c.bills.set(r.id,{r,e});
  if(e[0]>c.last)c.last=e[0];
 }
 if(!diary.size)buildDiary();
 for(const g of diary.values())if(g.type==='Commissie')for(const n of g.names){
  if(n===OTHER)continue;
  const c=get(g.level,n);if(g.items.length)c.meetings.push(g);
  if(g.d>c.last)c.last=g.d;
 }
 for(const c of committees.values()){
  c.meetings.sort((a,b)=>b.d.localeCompare(a.d));
  c.list=[...c.bills.values()].sort((a,b)=>b.e[0].localeCompare(a.e[0]));
  c.busy=c.list.filter(x=>stageOf(x.r)==='commissie');c.done=c.list.filter(x=>x.e[3]==='Aangenomen');
  c.search=norm(c.name+' '+levels[c.level]+' '+c.list.map(x=>x.r.text).join(' '));
 }
}
const agendaText=a=>{const t=document.createElement('textarea');t.innerHTML=a;return t.value.trim()};
function committeePage(q){
 if(!committees.size)buildCommittees();
 const c=committees.get(committeeKey);
 if(c&&(!level||level===c.level)){
  $('pick').innerHTML='<button class="button" id="allCommittees">'+icon('back')+'Alle commissies</button>';
  $('allCommittees').onclick=()=>{committeeKey='';history.pushState(null,'','#commissies');renderExplore();goTop()};
  const group=(title,list,empty)=>'<div class="heading"><h2>'+title+'</h2><span class="muted">'+list.length+'</span></div><div class="box rows">'+(list.slice(0,limit).map(x=>billRow(x.r,'<strong class="status '+(x.e[3]==='Aangenomen'||x.e[3]!=='Verworpen'&&stageOf(x.r)==='aangenomen'?'yes':x.e[3]==='Verworpen'?'no':'')+'">'+(decided(x.e)?x.e[3]:({aangenomen:'Aangenomen in plenaire',gestopt:'Vervallen'}[stageOf(x.r)]||'Besproken'))+'</strong>',date(x.e[0])+(leadText(x.r)?' · door '+leadText(x.r):''))).join('')||'<p>'+empty+'</p>')+'</div>';
  $('feature').innerHTML='<div class="heading"><h2>'+esc(c.name)+'</h2><span class="badge '+(c.level===2?'vl':'')+'">'+levels[c.level]+'</span></div><div class="split"><div>'+group('Nu in behandeling',c.busy,'Geen lopende dossiers gevonden.')+group('Al behandeld',c.list.filter(x=>!c.busy.includes(x)),'Nog geen beslissingen gevonden.')+more(Math.max(c.busy.length,c.list.length-c.busy.length))+'</div><div>'+
  (c.meetings.length?'<div class="box"><h3>Laatste vergaderingen</h3>'+c.meetings.slice(0,6).map(g=>'<div class="sitting"><b>'+date(g.d)+'</b>'+g.items.map(m=>(m.agenda.length?'<ul>'+m.agenda.slice(0,3).map(a=>'<li>'+esc(a)+'</li>').join('')+'</ul>':'')+(m.qs.length?'<small>'+plenty(m.qs.length,'vraagbespreking','vraagbesprekingen')+' · </small>':'')+external(m.link,c.level===1?'Verslag':'Agenda')).join('<br>')+'</div>').join('')+'<button class="more" data-sessions="'+c.level+'Commissie'+normalizeName(c.name)+'">Alle zittingen van deze commissie '+icon('arrow')+'</button></div>':'')+'</div></div>';
  return;
 }
 const list=[...committees.values()].filter(c=>(!level||c.level===level)&&hit(c.search,queryTerms())).sort((a,b)=>b.busy.length-a.busy.length||b.last.localeCompare(a.last));
 $('pick').innerHTML='<span class="muted">Meeste lopende dossiers eerst</span>';
 $('feature').innerHTML=list.length?[1,2].map(l=>{const own=list.filter(c=>c.level===l);return own.length?parlHead(l,plenty(own.length,'commissie','commissies'))+'<div class="tiles">'+own.map(c=>'<button class="box committee" data-committee="'+c.key+'"><h3>'+esc(c.name)+'</h3><span class="pairs"><span><b>'+c.busy.length+'</b> in behandeling</span><span><b>'+c.done.length+'</b> goedgekeurd</span></span><small class="muted">Laatste activiteit '+date(c.last)+'</small></button>').join('')+'</div>':''}).join(''):none;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.kind!=null){$('kind').value=b.dataset.kind;update();history.replaceState(history.state,'',pageHash());document.querySelector('[data-kind="'+b.dataset.kind+'"]').focus({preventScroll:true})}
 if(b.dataset.stage){$('stage').value=$('stage').value===b.dataset.stage?'':b.dataset.stage;update()}
 if(b.dataset.sessions){const key=b.dataset.sessions;clear();page='zittingen';sessionView='commissie';sessionKey=key;history.pushState(null,'','#zittingen-'+key);render();goTop()}
 if(b.dataset.committee){committeeKey=b.dataset.committee;limit=10;history.pushState(null,'','#commissies-'+committeeKey);renderExplore();goTop()}
});
