// Stemgedrag: wie stemt met wie, leden die anders stemden dan hun fractie, en de ranglijst.
// Standpunt van een fractie: wat de meeste van haar stemmende leden deden. Bij een gelijke stand is er geen standpunt.
const SOLO='Onafhankelijke',stances=new Map(),named={};
function stance(r){
 if(!stances.has(r.id)){
  const m=new Map();
  for(const x of byParty(r)||[]){
   if(x.p===SOLO)continue;
   const [a,b]=['J','N','O'].map(c=>[x[c],c]).sort((p,q)=>q[0]-p[0]);
   if(a[0]>b[0])m.set(x.p,{c:a[1],n:x.n});
  }
  stances.set(r.id,m);
 }
 return stances.get(r.id);
}
// Soms geldt één stemming voor meerdere dossiers. Bij het tellen is dat één stemming.
const repeated=r=>/gold ook/.test(r.event[6]||''),pressed=r=>r.event[5]?r.event[5]+' '+r.event[6].split(' ')[1]:r.id;
const once=rs=>[...new Map(rs.slice().sort((a,b)=>repeated(b)-repeated(a)).map(r=>[pressed(r),r])).values()];
const tally=vs=>new Set([...vs].map(v=>v.k+' '+pressed(v.r))).size;
// Plenaire stemmingen met een bruikbare namenlijst, nieuwste eerst.
const namedVotes=lev=>named[lev]??=once(decisions.filter(r=>r.level===lev&&r.type==='Plenair'&&indexData.ballots[r.id]&&!apart(r))).sort((a,b)=>b.d.localeCompare(a.d));
const seatsOf=(lev,p)=>electorate.filter(m=>m.lev===lev&&m.party===p).length;
const partiesOf=lev=>uniqueValues(electorate.filter(m=>m.lev===lev&&m.party!==SOLO).map(m=>m.party)).sort((a,b)=>wingAt(a)-wingAt(b));
function alike(lev,p,q){
 const both=namedVotes(lev).filter(r=>stance(r).has(p)&&stance(r).has(q)),other=both.filter(r=>stance(r).get(p).c!==stance(r).get(q).c);
 return {p:q,n:both.length,same:both.length-other.length,other};
}
const percent=x=>x.n?Math.round(100*x.same/x.n):0;
const dot=p=>'<i class="dot" style="background:'+(palette[p]||'#75849b')+'"></i>';
const said=(r,c)=>{const n=sideNames(r.event[4][0])[c];return '<strong class="status '+(c==='J'?'yes':c==='N'?'no':'')+'">'+n+'</strong>'};
let pairs={},allPairs=false;
function togetherPage(){
 const parts=[1,2,3].filter(l=>!level||l===level);
 $('pick').innerHTML='<span class="muted">'+(level===3?'Kies een partij en vergelijk':'Kies een fractie en vergelijk')+'</span>';
 $('feature').innerHTML='<div class="govs'+(parts.length===1?' single':'')+'">'+parts.map(l=>{
  const votes=namedVotes(l),parties=partiesOf(l),pair=pairs[l]??={me:parties.slice().sort((a,b)=>seatsOf(l,b)-seatsOf(l,a))[0],other:''};
  const list=parties.filter(p=>p!==pair.me).map(p=>alike(l,pair.me,p)).filter(x=>x.n).sort((a,b)=>b.same/b.n-a.same/a.n||wingAt(a.p)-wingAt(b.p));
  const united=votes.filter(r=>new Set([...stance(r).values()].map(x=>x.c)).size===1).length;
  return '<section class="box gov together"><div class="parl '+(l===2?'flemish':l===3?'europa':'')+'"><h2>'+parliamentName(l)+'</h2><span class="muted">'+plenty(votes.length,'stemming','stemmingen')+' sinds '+date(votes.at(-1).d)+'</span></div>'+
  '<div class="partypick" role="group" aria-label="'+(l===3?'Kies een partij':'Kies een fractie')+'">'+parties.map(p=>'<button data-me="'+esc(p)+'" data-lev="'+l+'" aria-pressed="'+(p===pair.me)+'">'+dot(p)+esc(p)+'</button>').join('')+'</div>'+
  '<h3>Zo vaak stemde '+esc(pair.me)+' hetzelfde als</h3>'+list.map(x=>{
   const open=pair.other===x.p,shown=allPairs?x.other:x.other.slice(0,6);
   return '<div class="pairrow"><button class="barrow" data-with="'+esc(x.p)+'" data-lev="'+l+'" aria-expanded="'+open+'"><span class="row"><span>'+dot(x.p)+esc(x.p)+'</span><b>'+percent(x)+' %</b></span><span class="track"><span class="fill" style="width:'+percent(x)+'%;background:'+(palette[x.p]||'#75849b')+'"></span></span><small>'+x.same+' van '+x.n+' stemmingen'+(x.other.length?' · <u>'+(open?'verberg':'toon')+' de verschillen</u>':'')+'</small></button>'+
   (open?'<div class="differ"><h4>'+(x.other.length?'Hier stemden ze anders ('+x.other.length+')':'Ze stemden telkens hetzelfde')+'</h4>'+shown.map(r=>'<a href="#'+r.id+'" class="voteRow" data-open="'+r.id+'"><div><small>'+date(r.d)+' · '+esc(r.no.split(' ')[0])+'</small>'+esc(shortTitle(r))+'</div><span><small>'+esc(pair.me)+'</small>'+said(r,stance(r).get(pair.me).c)+'</span><span><small>'+esc(x.p)+'</small>'+said(r,stance(r).get(x.p).c)+'</span></a>').join('')+(x.other.length>shown.length?'<button class="button wide" data-allpairs>Toon alle '+x.other.length+'</button>':'')+'</div>':'')+'</div>';
  }).join('')+
  '<p class="note">Bij '+united+' van de '+votes.length+' stemmingen namen alle '+(l===3?'partijen':'fracties')+' hetzelfde standpunt in.</p>'+
  '<details class="names"><summary>'+(l===3?'Alle partijen naast elkaar':'Alle fracties naast elkaar')+'</summary><div class="matrixbox" tabindex="0" role="region" aria-label="'+(l===3?'Tabel met alle partijen':'Tabel met alle fracties')+'"><table class="matrix"><thead><tr><td></td>'+parties.map(p=>'<th scope="col"><span>'+esc(p)+'</span></th>').join('')+'</tr></thead><tbody>'+parties.map(p=>'<tr><th scope="row">'+dot(p)+esc(p)+'</th>'+parties.map(q=>{if(p===q)return '<td class="self">–</td>';const v=percent(alike(l,p,q));return '<td style="--v:'+Math.round(v*.75)+'%">'+v+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div><p class="note">Percentage van de stemmingen waarbij beide '+(l===3?'partijen':'fracties')+' hetzelfde standpunt innamen.</p></details></section>';
 }).join('')+'</div><div class="box howcount"><h3>Zo tellen we</h3><p>Het standpunt van een fractie is wat de meeste van haar stemmende leden deden. We tellen alleen plenaire stemmingen over een volledige tekst, met een bruikbare namenlijst. Amendementen en moties tellen niet mee. Geldt één stemming voor meerdere dossiers, dan tellen we ze één keer. Bij het Europees Parlement vergelijken we de Belgische partijen. Voor een onthouding geldt hetzelfde als voor een ja of een nee: alleen twee keer hetzelfde is hetzelfde.</p><p>Samen stemmen zegt niet waarom. Regeringspartijen steunen doorgaans elkaars teksten. Een fractie kan ook tegen stemmen omdat een tekst voor haar niet ver genoeg gaat.</p></div>';
}
// Leden die anders stemden dan de meeste fractiegenoten. Pas vanaf drie stemmende leden in de fractie.
const strayed=new Map();
function rebels(r){
 if(!strayed.has(r.id)){
  const line=indexData.ballots[r.id]?.[0],s=stance(r);
  strayed.set(r.id,!line?[]:electorate.filter(m=>{const p=s.get(m.party);return 'JNO'.includes(line[m.i]||'-')&&p&&p.n>2&&p.c!==line[m.i]}).map(m=>({m,c:line[m.i],group:s.get(m.party).c})));
 }
 return strayed.get(r.id);
}
const strayNote='Dat kan een bewuste keuze zijn, maar ook een vergissing of een stemafspraak met een afwezig lid.';
function rebelBox(r){
 const list=rebels(r),names=sideNames(r.event[4][0]);
 return list.length?'<div class="rebels"><h4>Anders dan de meeste fractiegenoten</h4><ul>'+list.map(x=>'<li>'+memberLink(r.level,x.m.name)+' '+partyLabel(x.m)+' <span class="muted">'+names[x.c].toLowerCase()+'</span></li>').join('')+'</ul><p class="muted">'+strayNote+'</p></div>':'';
}
const ownWay=m=>m.party===SOLO?[]:m.votes.filter(v=>v.k===0&&rebels(v.r).some(x=>x.m===m));

/* ---------- Ranglijst ---------- */
let rankBy='vragen';
function rankPage(){
 const kinds={vragen:['Vragen',m=>m.qs.length,'vraagbespreking','vraagbesprekingen'],voorstellen:['Voorstellen',m=>volgtVan(m).length,'dossier','dossiers']};
 const [,count,one,many]=kinds[rankBy],parts=[1,2].filter(l=>!level||l===level);
 $('pick').innerHTML='<div class="switch" role="group" aria-label="Rangschik op">'+Object.entries(kinds).map(([k,x])=>'<button data-rank="'+k+'" aria-pressed="'+(k===rankBy)+'">'+x[0]+'</button>').join('')+'</div>';
 $('feature').innerHTML='<div class="govs'+(parts.length===1?' single':'')+'">'+parts.map(l=>{
  const all=electorate.filter(m=>m.lev===l).map(m=>[m,count(m)]).sort((a,b)=>b[1]-a[1]||a[0].name.localeCompare(b[0].name,'nl')),top=all[0][1]||1,sum=all.reduce((n,x)=>n+x[1],0);
  const since=rankBy==='vragen'?entries.filter(r=>r.level===l).at(-1).d:'';
  return '<section class="box gov"><div class="parl '+(l===2?'flemish':'')+'"><h2>'+parliamentName(l)+'</h2><span class="muted">'+(since?'sinds '+date(since):'als indiener of mede-indiener')+'</span></div><ol class="ranks">'+all.slice(0,limit).map(([m,n])=>'<li><button class="barrow" data-who="'+m.i+'"><span class="row"><span><em>'+(all.findIndex(x=>x[1]===n)+1)+'</em>'+dot(m.party)+esc(m.name)+'&ensp;<small>'+esc(m.party)+'</small></span><b title="'+(n===1?one:many)+'">'+num(n)+'</b></span><span class="track"><span class="fill" style="width:'+n/top*100+'%"></span></span></button></li>').join('')+'</ol><p class="note">Gemiddeld '+num(Math.round(sum/all.length*10)/10)+' '+many+' per lid.</p></section>';
 }).join('')+'</div>'+(limit<150?'<button class="button" id="load">Meer tonen</button>':'')+'<p class="note">'+(rankBy==='vragen'?'We tellen mondelinge vragen in de plenaire vergadering en in de commissies, één keer per bespreking. Schriftelijke vragen staan er niet bij.':'We tellen de wetgevende dossiers in onze selectie. Die is niet volledig. Dossiers die we zelf uitkozen, tellen niet mee.')+' Een hoog aantal zegt niets over de kwaliteit. Wie later instapte of minister was, staat vanzelf lager. Het gaat om de huidige leden.</p>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,back=s=>document.querySelector(s)?.focus({preventScroll:true});
 if(d.me){pairs[d.lev]={me:d.me,other:''};renderExplore();back('[data-me="'+CSS.escape(d.me)+'"][data-lev="'+d.lev+'"]')}
 if(d.with){const p=pairs[d.lev];p.other=p.other===d.with?'':d.with;allPairs=false;renderExplore();back('[data-with="'+CSS.escape(d.with)+'"][data-lev="'+d.lev+'"]')}
 if(d.allpairs!=null){allPairs=true;renderExplore()}
 if(d.rank){rankBy=d.rank;limit=10;renderExplore();back('[data-rank="'+d.rank+'"]')}
});
