// Weekoverzicht: vragen en stemmingen van maandag tot en met zondag, met fractiestemmen en weekposts.
const weeks=new Map();
let weekId='',weekTab='stemmingen',allVotes=false,makerOpen=false,postLevel=1;
const picks=new Map(),ownTitles=new Map();
const REJECT='Voorstel tot verwerping';
const isReject=t=>t?.[0]===REJECT;
const billId=r=>r.id.replace(/^S/,'').split('-')[0];
// 'Wetsontwerp tot wijziging van…' wordt 'Wijziging van…'; de soort staat er al bij.
function plainTitle(t){
 const s=t.replace(/^(?:Wetsontwerp|Wetsvoorstel|(?:Ontwerp|Voorstel) van (?:bijzonder )?decreet)\s+(?:houdende|betreffende|tot|over|inzake)\s+/,'').replace(/\.$/,'');
 return s[0].toUpperCase()+s.slice(1);
}
function shortTitle(r){
 if(r.level===3)return r.title;
 if(!r.law)return headline(r);
 const known=koppen[billId(r)];
 if(known)return known;
 const m=r.title.match(/\bwat betreft (.+?)\.?$/)||r.title.match(/\bmet het oog op ((?:de|het) .+?)\.?$/)||r.title.match(/\bwat (.+?) betreft\.?$/);
 return m&&m[1].length>9&&m[1].length<130?m[1][0].toUpperCase()+m[1].slice(1):plainTitle(r.title);
}
function weekOf(d){
 const t=new Date(d+'T00:00:00Z'),day=t.getUTCDay()||7;
 const iso=x=>x.toISOString().slice(0,10),shift=n=>{const x=new Date(t);x.setUTCDate(t.getUTCDate()+n);return x};
 const thursday=shift(4-day),y=thursday.getUTCFullYear();
 const n=Math.ceil(((thursday-Date.UTC(y,0,1))/864e5+1)/7);
 return {id:y+'-w'+String(n).padStart(2,'0'),n,y,start:iso(shift(1-day)),end:iso(shift(7-day))};
}
const busyWeek=()=>{const all=[...weeks.values()].sort((a,b)=>b.id.localeCompare(a.id));return all.find(w=>plenaryVotes(w).length)||all[0]};
function weekBij(d){const w=weekOf(d);if(!weeks.has(w.id))weeks.set(w.id,{...w,qs:[],votes:[],bills:[],eu:[],comm:new Map()});return weeks.get(w.id)}
function initWeek(){
 const eigen=dossiers.filter(r=>!apart(r));
 for(const r of entries.concat(decisions.filter(r=>!apart(r))))weekBij(r.d)[r.law?'votes':'qs'].push(r);
 // Ook in het reces komen er voorstellen bij: die krijgen hun eigen week, maar de laatste week met stemmingen blijft de startweek.
 const latest=[...weeks.values()].reduce((a,w)=>w.end>a?w.end:a,'');
 for(const r of eigen)if(r.start>latest)weekBij(r.start);
 weekId=busyWeek().id;
 for(const r of eigen){
  weeks.get(weekOf(r.start).id)?.bills.push(r);
  for(const e of r.events)if(e[1]==='Commissie'){
   const c=weeks.get(weekOf(e[0]).id)?.comm,old=c?.get(r.id);
   if(c&&(!old||decided(e)||!decided(old.e)&&e[0]>=old.e[0]))c.set(r.id,{r,e});
  }
 }
 try{for(const [k,v] of JSON.parse(localStorage.getItem('plenair-koppen')||'[]'))ownTitles.set(k,v)}catch{}
}
const questionCount=r=>r.level===1?r.refs.split(',').length:r.refs.length;
const total=(rs,f)=>rs.reduce((n,r)=>n+f(r),0);
function tallyUp(rs,f){
 const m=new Map();
 for(const r of rs)for(const k of new Set(f(r)))if(k)m.set(k,(m.get(k)||0)+questionCount(r));
 return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
function range(w,long=false){
 const a=new Date(w.start+'T12:00:00'),b=new Date(w.end+'T12:00:00');
 const month=(d,l=long)=>d.toLocaleDateString('nl-BE',{month:l?'long':'short'}).replace('.','');
 const same=a.getMonth()===b.getMonth();
 return a.getDate()+(same?'':' '+month(a)+(a.getFullYear()!==b.getFullYear()?' '+a.getFullYear():''))+(long?' tot en met ':'–')+b.getDate()+' '+month(b)+' '+b.getFullYear();
}
// Hoe kleiner de marge tussen voor en tegen, hoe verdeelder de stemming.
const margin=r=>{const t=r.event[4][0];return t?Math.abs(t[1]-t[2])/(t[1]+t[2]+t[3]):2};
const plenaryVotes=(w,lev)=>w.votes.filter(r=>r.type==='Plenair'&&(!lev||r.level===lev)).sort((a,b)=>margin(a)-margin(b)||b.d.localeCompare(a.d));
const wing=['PVDA','PVDA-PTB','Ecolo-Groen','Ecolo','Groen','PS','Vooruit','Team Fouad Ahidar','DéFI','Les Engagés','CSP','cd&v','Anders.','MR','N-VA','Vlaams Belang','Onafhankelijke'];
const wingAt=p=>{const i=wing.indexOf(p);return i<0?wing.length:i};
function byParty(r,k=0){
 const line=indexData.ballots[r.id]?.[k];
 if(!line)return null;
 const m=new Map();
 for(let i=0;i<line.length;i++){
  if(line[i]==='-')continue;
  const p=electorate[i].party;
  if(!m.has(p))m.set(p,{p,J:0,N:0,O:0,n:0});
  const x=m.get(p);x[line[i]]++;x.n++;
 }
 return [...m.values()].sort((a,b)=>wingAt(a.p)-wingAt(b.p));
}
const sideNames=t=>isReject(t)?{J:'Voor verwerping',N:'Tegen verwerping',O:'Onthouding'}:{J:'Voor',N:'Tegen',O:'Onthouding'};
const onSide=(parties,c)=>parties.filter(x=>x[c]).sort((a,b)=>b[c]-a[c]);
const partShare=(x,c)=>x[c]===x.n?'':' ('+x[c]+' van '+x.n+')';
function partySides(r,k=0,pick=false){
 const parties=byParty(r,k);
 if(!parties)return '';
 const names=sideNames(r.event[4][k]);
 return '<div class="sides">'+['J','N','O'].map(c=>{
  const list=onSide(parties,c);
  return list.length?'<div class="side'+c+'"><b>'+names[c]+'</b><span>'+list.map(x=>(pick?'<button class="chip" data-chip="'+esc(x.p)+'" aria-pressed="false">':'<i class="chip">')+'<i style="background:'+(palette[x.p]||'#75849b')+'"></i>'+esc(x.p)+(partShare(x,c)?'<small>'+x[c]+' van '+x.n+'</small>':'')+(pick?'</button>':'</i>')).join('')+'</span></div>':'';
 }).join('')+'</div>';
}
// Zetels in een halfrond, van links naar rechts gesorteerd.
function seats(n,rows=n>90?6:n<40?2:4){
 const laag=rows===2?.64:.46,radii=Array.from({length:rows},(_,i)=>laag+(1-laag)*i/(rows-1)),sum=radii.reduce((a,b)=>a+b,0),out=[];
 let left=n;
 radii.forEach((r,i)=>{
  const count=i===rows-1?left:Math.round(n*r/sum);left-=count;
  for(let j=0;j<count;j++){const a=Math.PI*(1-(count>1?j/(count-1):.5));out.push([Math.cos(a)*r,Math.sin(a)*r,a])}
 });
 return out.sort((a,b)=>b[2]-a[2]);
}
function seatChoices(r,k=0){return (byParty(r,k)||[]).flatMap(x=>['J','O','N'].flatMap(c=>Array(x[c]).fill(c)))}
function weekVote(r,compact=false){
 const top='<div class="topline"><div class="meta">'+date(r.d)+'</div>'+resultLabel(r.event[3])+'</div>'; // het parlement staat al in de kop erboven
 if(compact)return '<article class="weekvote">'+top+'<h3><a href="#'+r.id+'" class="open" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a></h3>'+breakdown({...r.event,4:r.event[4].slice(0,1)})+videoLink(r)+'</article>';
 return '<article class="weekvote">'+top+'<h3><a href="#'+r.id+'" class="open" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a></h3>'+(r.event[4].length?breakdown(r.event)+partySides(r)+(indexData.ballots[r.id]?'':'<p class="note muted">Geen verdeling per fractie: de namenlijst in het verslag komt niet overeen met de totalen.</p>')+videoLink(r):'<p class="muted">De bron vermeldt geen bruikbare stemcijfers.</p>')+'</article>';
}
const bars=(list,max=5,attr='')=>{const top=list[0]?.[1]||1;return list.slice(0,max).map(([k,n])=>(attr?'<button class="barrow" '+attr+'="'+esc(k)+'">':'<div class="barrow">')+'<span class="row"><span>'+esc(k)+'</span><b>'+num(n)+'</b></span><span class="track"><span class="fill" style="width:'+n/top*100+'%"></span></span>'+(attr?'</button>':'</div>')).join('')};
function weekPage(){
 const ids=[...weeks.keys()].sort(),w=weeks.get(weekId),at=ids.indexOf(weekId);
 $('pick').innerHTML='<button class="button" id="prevWeek" aria-label="Vorige week" '+(at<1?'disabled':'')+'>'+icon('back')+'</button><select id="weekSelect" aria-label="Week">'+ids.slice().reverse().map(id=>{const x=weeks.get(id);return option(id,'Week '+x.n+' · '+range(x),id===weekId)}).join('')+'</select><button class="button" id="nextWeek" aria-label="Volgende week" '+(at===ids.length-1?'disabled':'')+'>'+icon('arrow')+'</button>';
 $('weekSelect').onchange=e=>goWeek(e.target.value);
 $('prevWeek').onclick=()=>goWeek(ids[at-1]);$('nextWeek').onclick=()=>goWeek(ids[at+1]);
 const here=r=>!level||r.level===level;
 const qs=w.qs.filter(here),votes=plenaryVotes(w,level),eu=!level||level===3?w.eu:[],bills=newBills(w,level),comm=commItems(w,level);
 const tabs=[['stemmingen',votes.length+eu.length,'Stemmingen','in de plenaire'],['wetgeving',bills.length,'Nieuwe voorstellen','ingediend deze week'],['commissies',comm.length,'In commissie','dossiers besproken'],['vragen',total(qs,questionCount),'Vragen','aan ministers']];
 $('feature').innerHTML='<div class="heading weekhead"><h2>Week '+w.n+' <span class="muted">'+range(w,true)+'</span></h2>'+(level===3||taalNr?'':'<button class="button primary" id="maker" aria-expanded="'+makerOpen+'" aria-controls="makerBox">'+icon('download')+'Maak weekpost</button>')+'</div>'+
 '<div id="makerBox" '+(makerOpen?'':'hidden')+'></div>'+
 (level===3?europaWeek(w,true)||emptyBox('Geen Europese stemmingen in deze week.'):'<div class="strip four" role="group" aria-label="Kies een onderdeel">'+tabs.map(([k,n,l,d])=>'<button data-tab="'+k+'" aria-pressed="'+(weekTab===k)+'"><b>'+num(n)+'</b><span>'+l+'</span><small>'+d+'</small></button>').join('')+'</div>'+
 ({stemmingen:()=>weekVotes(votes,eu.length?w:null),wetgeving:()=>weekBills(bills),commissies:()=>weekComm(w,comm),vragen:()=>weekQuestions(qs)})[weekTab]());
 $('feature').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{weekTab=b.dataset.tab;renderExplore();document.querySelector('[data-tab="'+weekTab+'"]').focus({preventScroll:true})});
 if($('moreVotes'))$('moreVotes').onclick=()=>{allVotes=!allVotes;renderExplore()};
 if($('maker'))$('maker').onclick=()=>{makerOpen=!makerOpen;if(level&&level<3)postLevel=level;$('makerBox').hidden=!makerOpen;$('maker').setAttribute('aria-expanded',makerOpen);if(makerOpen)makerPanel()};
 if(makerOpen)makerPanel();
}
const emptyBox=t=>'<div class="box"><p>'+t+'</p></div>';
const perParliament=(list,lev,draw,note=()=>'')=>[1,2].map(l=>{const own=list.filter(x=>lev(x)===l);return own.length?parlHead(l,note(own))+draw(own,l):''}).join('');
function weekVotes(votes,w){
 if(!votes.length&&!w)return emptyBox('Geen plenaire beslissingen in deze week.');
 const max=level?6:4,hidden=[1,2].some(l=>votes.filter(r=>r.level===l).length>max)||w?.eu.length>4,all=votes.length+(w?.eu.length||0);
 return perParliament(votes,r=>r.level,own=>'<div class="cols">'+(allVotes?own:own.slice(0,max)).map(r=>weekVote(r)).join('')+'</div>',own=>(allVotes||own.length<=max?plenty(own.length,'beslissing','beslissingen'):max+' van '+own.length+' beslissingen')+', meest verdeelde eerst')+(w?europaWeek(w):'')+(hidden?'<button class="button wide" id="moreVotes">'+(allVotes?'Toon minder':'Toon alle '+all+' beslissingen')+'</button>':'');
}
function newBills(w,lev){return w.bills.filter(r=>!lev||r.level===lev).sort((a,b)=>Number(isDraft(b))-Number(isDraft(a))||b.start.localeCompare(a.start)||b.no.localeCompare(a.no))}
function commItems(w,lev){return [...w.comm.values()].filter(x=>!lev||x.r.level===lev).sort((a,b)=>Number(decided(b.e))-Number(decided(a.e))||a.e[2].localeCompare(b.e[2])||b.e[0].localeCompare(a.e[0]))}
function weekBills(bills){
 return bills.length?perParliament(bills,r=>r.level,own=>'<div class="box rows">'+own.map(r=>billRow(r,stageTag(stageOf(r)))).join('')+'</div>',own=>billCount(own,own[0].level))+'<p class="note">Resoluties en benoemingen staan er niet bij. Vlaamse voorstellen verschijnen pas zodra ze op een agenda staan.</p>':emptyBox('Geen nieuwe voorstellen of ontwerpen gevonden. Vlaamse voorstellen verschijnen pas zodra ze op een agenda staan.');
}
const commTag=e=>'<strong class="status '+(e[3]==='Aangenomen'?'yes':e[3]==='Verworpen'?'no':'')+'">'+({Aangenomen:'Goedgekeurd',Verworpen:'Verworpen','Zonder voorwerp':'Vervallen'}[e[3]]||'Besproken')+'</strong>';
function weekComm(w,items){
 const groups=new Map();
 const group=(lev,name)=>{const k=lev+normalizeName(name);if(!groups.has(k))groups.set(k,{lev,name,items:[],meetings:[]});return groups.get(k)};
 for(const x of items)group(x.r.level,x.e[2]||'Commissie').items.push(x);
 if(!diary.size)buildDiary();
 for(const g of [...diary.values()].sort((a,b)=>a.d.localeCompare(b.d)))if(g.type==='Commissie'&&g.name!==OTHER&&(!level||g.level===level)&&g.d>=w.start&&g.d<=w.end&&(g.qs||g.items.some(x=>x.agenda.length)))group(g.level,g.name).meetings.push([g.d,g.items.flatMap(x=>x.agenda),g.qs]);
 const list=[...groups.values()].sort((a,b)=>a.lev-b.lev||b.items.length-a.items.length);
 return list.length?'<p class="muted explanation">Een goedkeuring in commissie is nog geen wet. De plenaire vergadering beslist daarna.</p>'+perParliament(list,g=>g.lev,own=>'<div class="flow">'+own.map(g=>'<section class="box commweek"><h3>'+esc(g.name)+'</h3>'+g.items.map(x=>billRow(x.r,commTag(x.e),date(x.e[0]))).join('')+g.meetings.map(([t,a,n])=>'<div class="sitting"><b>'+date(t.slice(0,10))+'</b>'+(a.length?'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+(n?'<small>'+n+(n===1?' vraagbespreking':' vraagbesprekingen')+'</small>':'')+'</div>').join('')+'</section>').join('')+'</div>',own=>plenty(own.length,'commissie','commissies')):emptyBox('Geen commissiewerk gevonden in deze week.');
}
function weekQuestions(qs){
 if(!qs.length)return emptyBox('Geen vragen gevonden in deze week.');
 return perParliament(qs,r=>r.level,own=>{
  const parties=new Map();
  for(const r of own)r.ask.forEach((n,i)=>{const p=partyName(r.parties[i]||'');if(p)parties.set(p,(parties.get(p)||0)+1)});
  return '<div class="split weekqs"><div class="box asked"><h3>Meest gestelde vragen</h3><p class="note">Het cijfer is het aantal vraagstellers.</p>'+hotList(own).slice(0,8).map(r=>'<a href="#'+r.id+'" class="askrow" data-open="'+r.id+'"><b>'+new Set(r.ask).size+'</b><span><strong>'+esc(shortTitle(r))+'</strong><small>aan '+esc(r.to.join(', '))+' · '+date(r.d)+'</small></span>'+icon('arrow')+'</a>').join('')+'</div><div><div class="box"><h3>Wie kreeg de meeste vragen?</h3>'+bars(tallyUp(own,r=>r.to),5,'data-lev="'+own[0].level+'" data-find')+'</div><div class="box"><h3>Vraagstellers per fractie</h3>'+bars([...parties].sort((a,b)=>b[1]-a[1]),12)+'<p class="note">Elke vraagsteller telt één keer per bespreking. Grote fracties hebben meer leden.</p></div></div></div>';
 },own=>plenty(total(own,questionCount),'vraag','vragen'));
}
function goWeek(id){
 if(!weeks.has(id))return;
 weekId=id;allVotes=false;history.replaceState(null,'','#week-'+id);renderExplore();
}

/* ---------- Weekposts ---------- */
const postTitle=r=>ownTitles.get(r.id)||shortTitle(r);
function pickSet(w,lev){
 const key=w.id+lev;
 if(!picks.has(key))picks.set(key,new Set(plenaryVotes(w,lev).filter(r=>r.event[4].length).slice(0,6).map(r=>r.id)));
 return picks.get(key);
}
function moreSet(w,lev,kind){
 const key=w.id+lev+kind;
 if(!picks.has(key)){const l=kind==='b'?newBills(w,lev):commItems(w,lev).map(x=>x.r);picks.set(key,new Set(l.length<3?[]:l.slice(0,kind==='b'?12:10).map(r=>r.id)))} // één of twee teksten: te leeg beeld, zelf aan te vinken
 return picks.get(key);
}
const chosenBills=(id,lev)=>{const w=weeks.get(id),s=moreSet(w,lev,'b');return newBills(w,lev).filter(r=>s.has(r.id))};
const chosenComm=(id,lev)=>{const w=weeks.get(id),s=moreSet(w,lev,'c');return commItems(w,lev).filter(x=>s.has(x.r.id))};
const plenty=(n,a,b)=>num(n)+' '+(n===1?a:b);
function billCount(list,lev){
 const a=list.filter(isDraft).length,b=list.length-a,out=[];
 if(b)out.push(lev===1?plenty(b,'wetsvoorstel','wetsvoorstellen'):plenty(b,'voorstel van decreet','voorstellen van decreet'));
 if(a)out.push(lev===1?plenty(a,'wetsontwerp','wetsontwerpen'):plenty(a,'ontwerp van decreet','ontwerpen van decreet'));
 return out.join(' en ');
}
function makerPanel(){
 const w=weeks.get(weekId);if(level&&level<3)postLevel=level;
 const chosen=pickSet(w,postLevel),votes=plenaryVotes(w,postLevel).filter(r=>r.event[4].length);
 const sets={v:chosen,b:moreSet(w,postLevel,'b'),c:moreSet(w,postLevel,'c')};
 const pick=(k,title,rows)=>rows.length?'<details class="pickset" '+(k==='v'?'open':'')+'><summary>'+title+' <span class="muted">'+rows.length+' beschikbaar</span></summary><div class="picklist">'+rows.map(([r,side])=>'<div><input type="checkbox" aria-label="Kies '+esc(postTitle(r))+'" data-set="'+k+'" data-pick="'+r.id+'" '+(sets[k].has(r.id)?'checked':'')+'><input type="text" aria-label="Kop" data-kop="'+r.id+'" value="'+esc(postTitle(r))+'" maxlength="110"><span class="muted">'+side+'</span></div>').join('')+'</div></details>':'';
 $('makerBox').innerHTML='<div class="box maker"><div class="heading"><h3>Weekpost van week '+w.n+'</h3>'+(level&&level<3?'':'<div class="switch">'+[1,2].map(n=>'<button data-post="'+n+'" aria-pressed="'+(postLevel===n)+'">'+(n===1?'Kamer':'Vlaams')+'</button>').join('')+'</div>')+'</div>'+
 '<p>Kies wat in de post komt. Je kunt elke kop aanpassen.</p>'+
 pick('v','Stemmingen',votes.map(r=>[r,r.event[4][0].slice(1).join('–')]))+pick('b','Nieuwe voorstellen',newBills(w,postLevel).map(r=>[r,kindShort(r)]))+pick('c','In de commissie',commItems(w,postLevel).map(x=>[x.r,decided(x.e)?x.e[3]:'Besproken']))+
 '<div id="previews" class="previews"></div><label for="caption">Bijschrift</label><textarea id="caption" rows="9"></textarea><div class="actions"><button class="button primary" id="saveAll">'+icon('download')+'Download alle beelden</button><button class="button" id="copyCaption">'+icon('link')+'Kopieer bijschrift</button><span class="muted" id="makerNote" aria-live="polite"></span></div></div>';
 const box=$('makerBox');
 box.querySelectorAll('[data-post]').forEach(b=>b.onclick=()=>{postLevel=+b.dataset.post;makerPanel()});
 box.querySelectorAll('[data-pick]').forEach(b=>b.onchange=()=>{const s=sets[b.dataset.set];b.checked?s.add(b.dataset.pick):s.delete(b.dataset.pick);drawPreviews()});
 let wait;
 box.querySelectorAll('[data-kop]').forEach(b=>b.oninput=()=>{
  const v=b.value.trim();v?ownTitles.set(b.dataset.kop,v):ownTitles.delete(b.dataset.kop);
  try{localStorage.setItem('plenair-koppen',JSON.stringify([...ownTitles]))}catch{}
  clearTimeout(wait);wait=setTimeout(drawPreviews,250);
 });
 $('saveAll').onclick=async()=>{
  const list=weekSlides(weekId,postLevel);
  for(const [i,c] of list.entries()){
   const a=document.createElement('a');a.href=c.toDataURL();a.download=slideName(weekId,postLevel,i);a.click();
   await new Promise(r=>setTimeout(r,250));
  }
  $('makerNote').textContent=list.length+' beelden gedownload.';
 };
 $('copyCaption').onclick=async()=>{try{await navigator.clipboard.writeText($('caption').value);$('makerNote').textContent='Bijschrift gekopieerd.'}catch{$('caption').select();$('makerNote').textContent='Kopieer de geselecteerde tekst.'}};
 drawPreviews();
}
const slideName=(id,lev,i)=>'Plenair-'+id+'-'+(lev===1?'Kamer':'Vlaams')+'-'+(i+1)+'.png';
function drawPreviews(){
 const list=weekSlides(weekId,postLevel);
 $('previews').replaceChildren(...list.map((c,i)=>{c.setAttribute('role','img');c.setAttribute('aria-label','Beeld '+(i+1)+' van '+list.length);return c}));
 $('caption').value=weekCaption(weekId,postLevel);
}
const chosenVotes=(id,lev)=>{const w=weeks.get(id),set=pickSet(w,lev);return plenaryVotes(w,lev).filter(r=>set.has(r.id))};
function resultText(t){
 const [,y,n,a]=t;
 return isReject(t)?y+' stemmen voor de verwerping, '+n+' ertegen en '+a+(a===1?' onthouding':' onthoudingen'):y+' voor, '+n+' tegen, '+a+(a===1?' onthouding':' onthoudingen');
}
function weekCaption(id,lev){
 const w=weeks.get(id),votes=chosenVotes(id,lev),qs=w.qs.filter(r=>r.level===lev),place=lev===1?'Kamer':'Vlaams Parlement';
 const out=[],top=votes[0],asked=tallyUp(qs,r=>r.to)[0];
 out.push(top?'Hoe verdeeld was '+(lev===1?'de Kamer':'het Vlaams Parlement')+' deze week?':'De week in '+(lev===1?'de Kamer':'het Vlaams Parlement')+'.');
 const bills=chosenBills(id,lev),comm=chosenComm(id,lev),swipe=[votes.length>1?plenty(votes.length-1,'andere stemming','andere stemmingen'):'',bills.length?'de nieuwe voorstellen':'',comm.length?'het werk in de commissies':'',qs.length?'de vragen':''].filter(Boolean);
 if(top)out.push(postTitle(top)+': '+resultText(top.event[4][0])+(top.event[4].length>1?' ('+top.event[4][0][0].toLowerCase()+')':'')+'.');
 if(lev===1&&w.bills.some(r=>r.level===lev))out.push('Er kwamen ook '+billCount(newBills(w,lev),lev)+' bij.');
 if(asked)out.push('Van '+range(w,true)+' stelden de parlementsleden '+num(total(qs,questionCount))+' mondelinge vragen. '+asked[0]+' kreeg er het meest: '+num(asked[1])+'.');
 if(swipe.length)out.push('Swipe voor '+(swipe.length>1?swipe.slice(0,-1).join(', ')+' en '+swipe.at(-1):swipe[0])+'.');
 const refs=votes.map(r=>r.no.split(' ')[0]).join(', ');
 out.push('Bron: '+(lev===1?'dekamer.be, Partijgedrag België (CC BY 4.0)':'vlaamsparlement.be')+(refs?' · '+(lev===1?'dossiers ':'stukken ')+refs:''));
 out.push('#PlenairBE '+(lev===1?'#DeKamer #BelgischePolitiek':'#VlaamsParlement #VlaamsePolitiek')+' #Stemming #Weekoverzicht');
 return out.join('\n\n');
}
function weekSlides(id,lev,plan){
 const w=weeks.get(id),dark=true,votes=chosenVotes(id,lev),qs=w.qs.filter(r=>r.level===lev);
 const C=dark?{bg:'#011736',head:'#011736',ink:'#fff',soft:'#b9cbe6',line:'#2b4468',track:'#223b5e',foot:'#06244a',J:'#40d5ab',N:'#ff767f',O:'#91a7c7'}:{bg:'#fff',head:'#fff',ink:'#011736',soft:'#4d607b',line:'#d3dce8',track:'#e3e9f1',foot:'#eef2f8',J:'#0d8a68',N:'#cf3547',O:'#64799a'};
 const gold='#ee9700',X=62,W=956,pages=[];
 const font=(s,b=700)=>b+' '+s+'px Bahnschrift, "Segoe UI", Arial, sans-serif';
 function lines(c,text,size,width,max,weight=700){
  for(;size>=22;size-=2){
   c.font=font(size,weight);const out=[''];
   for(const word of text.split(/\s+/)){const s=(out.at(-1)+' '+word).trim();if(c.measureText(s).width>width&&out.at(-1))out.push(word);else out[out.length-1]=s}
   if(out.length<=max&&out.every(l=>c.measureText(l).width<=width))return [out,size];
  }
  const cut=text.split(/\s+/);c.font=font(22,weight);
  while(cut.length>1&&c.measureText(cut.join(' ')+'…').width>width*max*.94)cut.pop();
  const out=[''];for(const word of (cut.join(' ')+'…').split(' ')){const s=(out.at(-1)+' '+word).trim();if(c.measureText(s).width>width&&out.at(-1))out.push(word);else out[out.length-1]=s}
  return [out.slice(0,max),22];
 }
 const write=(c,s,x,y,size,color=C.ink,weight=700,align='left')=>{c.font=font(size,weight);c.fillStyle=color;c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y);c.textAlign='left'};
 function wrap(c,text,x,y,size,width,max,color=C.ink,weight=700){const [ls,s]=lines(c,text,size,width,max,weight);ls.forEach((l,i)=>write(c,l,x,y+i*s*1.18,s,color,weight));return ls.length*s*1.18}
 function pill(c,x,y,wd,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,wd,h,r);c.fill()}
 function arcs(c,cx,cy,r,color){ // het halfrond uit het logo
  c.strokeStyle=color;c.lineCap='butt';
  for(const [k,width,n] of [[1,.2,7],[.7,.2,5]]){c.lineWidth=r*width;for(let i=0;i<n;i++){const step=Math.PI/n;c.beginPath();c.arc(cx,cy,r*k,Math.PI+i*step+.035/k,Math.PI+(i+1)*step-.035/k);c.stroke()}}
 }
 function page(title,big=false,source=''){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  const c=canvas.getContext('2d'),h=big?390:300;
  c.fillStyle=C.bg;c.fillRect(0,0,1080,1350);c.fillStyle=C.head;c.fillRect(0,0,1080,h);
  c.save();c.beginPath();c.rect(0,0,1080,h);c.clip();arcs(c,890,h+14,big?290:235,dark?'#0a2a57':'#e4eaf3');c.restore();
  c.drawImage(sheet,dark?384:0,0,384,80,X-4,44,307,64);
  c.fillStyle=C.line;c.fillRect(0,h,1080,2);
  c.fillStyle=gold;c.fillRect(X,big?160:144,44,6);
  write(c,plan?.dag?'STEMMING VAN '+plan.dag.toUpperCase():'WEEK '+w.n+'  ·  '+range(w).toUpperCase(),X+62,big?149:133,27,C.soft,600);
  wrap(c,title,X,big?200:182,big?82:64,big?900:880,big?2:1);
  c.fillStyle=C.foot;c.fillRect(0,1264,1080,86);
  write(c,source?'Bron · '+source:lev===1?'Bron · dekamer.be / Partijgedrag België (CC BY 4.0)':'Bron · vlaamsparlement.be',X,1294,25,C.soft,400);
  pages.push(canvas);return c;
 }
 function bar(c,t,y,h=22){
  let x=X;const sum=t[1]+t[2]+t[3];
  c.save();c.beginPath();c.roundRect(X,y,W,h,h/2);c.clip();c.fillStyle=C.track;c.fillRect(X,y,W,h);
  ['J','N','O'].forEach((k,i)=>{const d=W*t[i+1]/sum;c.fillStyle=C[k];c.fillRect(x,y,Math.max(0,d-(x+d<X+W-1?4:0)),h);x+=d});c.restore();
 }
 function counts(c,t,y,size=31){
  let x=X;const label=isReject(t)?['voor verwerping','tegen verwerping']:['voor','tegen'];
  [['J',label[0]],['N',label[1]],['O',t[3]===1?'onthouding':'onthoudingen']].forEach(([k,l],i)=>{
   c.fillStyle=C[k];c.beginPath();c.arc(x+8,y+size/2,8,0,7);c.fill();x+=27;
   write(c,String(t[i+1]),x,y,size);x+=c.measureText(String(t[i+1])).width+9;write(c,l,x,y+2,size-3,C.ink,400);x+=c.measureText(l).width+38;
  });
 }
 function fractionText(r){
  const parties=byParty(r);if(!parties)return [];
  const t=r.event[4][0],names=sideNames(t),out=[];
  for(const c of ['N','O']){const l=onSide(parties,c);if(l.length)out.push([names[c]+': ',l.map(x=>(({'Vlaams Belang':'VB','Onafhankelijke':'onafh.'})[x.p]||x.p)+partShare(x,c)).join(', '),c])}
  if(!out.length)out.push(['','Geen tegenstemmen en geen onthoudingen','J']);
  return out;
 }
 const probe=document.createElement('canvas').getContext('2d');
 // Uitgekozen beeld voor de gecombineerde weekpost (parlement/week/<week>/post.json).
 if(plan){
  const find=k=>{const r=w.votes.find(v=>v.id===k||v.type==='Plenair'&&billId(v)===k&&v.event[4].length);if(!r)throw new Error('Stemming niet gevonden: '+k);return r};
  // Stemt het parlement over een verwerping, dan is 'voor verwerping' een stem tegen de tekst.
  const tally=r=>{const t=r.event[4][0];return isReject(t)?[t[2],t[1],t[3]]:t.slice(1)};
  const ok=x=>x.id?find(x.id).event[3]==='Aangenomen':x.telling[0]>x.telling[1];
  const nums=x=>x.id?tally(find(x.id)):x.telling;
  const mark=(c,x,y,r,yes)=>{c.fillStyle=yes?C.J:C.N;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.strokeStyle=dark?'#011736':'#fff';c.lineWidth=r*.24;c.lineCap=c.lineJoin='round';c.beginPath();if(yes){c.moveTo(x-r*.42,y+r*.04);c.lineTo(x-r*.1,y+r*.36);c.lineTo(x+r*.44,y-r*.32)}else{c.moveTo(x-r*.33,y-r*.33);c.lineTo(x+r*.33,y+r*.33);c.moveTo(x+r*.33,y-r*.33);c.lineTo(x-r*.33,y+r*.33)}c.stroke()};
  const place=lev===1?'Kamer':'Vlaams Parlement';
  if(plan.soort==='cover'){
   const c=page(plan.titel,true,plan.bron);
   const step=776/plan.rijen.length;
   plan.rijen.forEach((x,i)=>{const y=426+i*step,h=step-20,m=y+h/2,vote=x.id||x.telling,n=vote&&nums(x);
    pill(c,X,y,W,h,24,'#0a2a57');
    if(vote)mark(c,X+72,m,38,ok(x));else{c.fillStyle=gold;c.beginPath();c.arc(X+72,m,38,0,7);c.fill();write(c,'!',X+72,m-27,54,'#011736',700,'center')}
    wrap(c,x.kop,X+140,m-48,46,W-165,1);write(c,x.waar+(vote?'  ·  '+n[0]+' voor, '+n[1]+' tegen':''),X+140,m+12,30,C.soft,400)});
   write(c,'Swipe voor het hele overzicht  →',X,1212,32,gold,600);
  }
  if(plan.soort==='stemming'){
   const r=find(plan.id),t=tally(r),c=page(plan.titel,true,plan.bron),yes=ok(plan),flip=isReject(r.event[4][0]);
   mark(c,X+24,444,24,yes);write(c,(yes?'Goedgekeurd':'Verworpen')+' in '+(lev===1?'de Kamer':'het Vlaams Parlement'),X+64,427,34,yes?C.J:C.N,600);
   const h=wrap(c,plan.uitleg,X,492,33,W,3,C.ink,400);
   const parties=byParty(r)||[],own=k=>flip?({J:'N',N:'J',O:'O'})[k]:k,seatsIn=parties.flatMap(x=>['J','O','N'].flatMap(k=>Array(x[own(k)]).fill(k)));
   const groups=['J','N','O'].filter(k=>seatsIn.includes(k)).length,top=492+h+30,R=groups>2?335:355,cy=top+R+12;
   seats(seatsIn.length).forEach(([x,y],i)=>{c.fillStyle=C[seatsIn[i]];c.beginPath();c.arc(540+x*R,cy-y*R,R/27,0,7);c.fill()});
   write(c,t[0]+' – '+t[1],540,cy-64,70,C.ink,700,'center');
   counts(c,['',...t],cy+34,32);
   let y=cy+88;
   for(const [k,label] of [['J','Voor'],['N','Tegen'],['O','Onthouding']]){
    const l=onSide(parties,own(k));if(!l.length)continue;
    const s=label+': '+l.map(x=>(({'Vlaams Belang':'VB','Onafhankelijke':'onafh.'})[x.p]||x.p)+partShare(x,own(k))).join(', '),[ls,size]=lines(c,s,27,W,2,400);
    ls.forEach((q,i)=>{write(c,q,X,y,size,C.soft,400);if(!i)write(c,label+':',X,y,size,C[k],400);y+=size*1.2});y+=5;
   }
   const foot=[flip?'Formeel stemde de Kamer over het voorstel om de tekst te verwerpen.':'',r.event[4][1]?'Gemeenschapsmateries. Voor het Vlaams Gewest: '+r.event[4][1].slice(1).join(' – ')+'.':''].filter(Boolean)[0];
   if(foot){write(c,foot,X,Math.max(y+2,1222),23,C.soft,400);y=Math.max(y+2,1222)+26}
   if(y>1262)throw new Error('Beeld te vol: '+plan.titel+' '+y);
  }
  if(plan.soort==='lijst'){
   const c=page(plan.titel),n=plan.rijen.length;let x=X;
   for(const [k,l] of [['J','voor'],['N','tegen'],['O','onthouding']]){c.fillStyle=C[k];c.beginPath();c.arc(x+9,344,9,0,7);c.fill();write(c,l,x+28,330,27,C.soft,400);x+=c.measureText(l).width+66}
   const step=Math.min(200,(1244-384)/n),off=(step-112)/2;
   plan.rijen.forEach((q,i)=>{const y=384+i*step+off,known=q.id||q.telling,yes=known?ok(q):false;if(yes===!!q.verworpen)throw new Error('Uitslag klopt niet: '+q.kop);
    if(i){c.fillStyle=C.line;c.fillRect(X,y-off,W,2)}
    const inset=plan.tekens?54:0;if(inset)mark(c,X+19,y+20,19,yes);
    if(known){const t=nums(q);let z=X+W;[2,1,0].forEach(j=>{write(c,String(t[j]),z,y-2,40,C['JNO'[j]],700,'right');z-=104});bar(c,['',...t],y+90,16)}else write(c,'Verworpen',X+W,y+2,34,C.N,700,'right');
    wrap(c,q.kop,X+inset,y,38,W-320-inset,1);wrap(c,q.uitleg,X+inset,y+47,28,W-inset,1,C.soft,400)});
  }
  if(plan.soort==='vragen'){
   const c=page('Wat vroegen ze in de Kamer?');write(c,'De titels van de vragen met de meeste vraagstellers',X,326,29,C.soft,400);
   const list=hotList(qs).slice(0,5);
   list.forEach((r,i)=>{const y=398+i*168;pill(c,X,y+4,100,100,22,dark?'#12315c':'#e6edf7');write(c,String(new Set(r.ask).size),X+50,y+26,58,gold,700,'center');
    const h=wrap(c,shortTitle(r),X+130,y+8,40,W-130,1);wrap(c,'aan '+r.to.join(', '),X+130,y+h+14,30,W-130,1,C.soft,400);if(i<list.length-1){c.fillStyle=C.line;c.fillRect(X,y+140,W,2)}});
  }
  if(plan.soort==='nieuw'||plan.soort==='commissie'){
   const c=page(plan.titel),all=plan.soort==='nieuw'?newBills(w,lev):commItems(w,lev).map(x=>x.r);write(c,plan.onder||'',X,326,28,C.soft,400);
   plan.ids.forEach((k,i)=>{const r=all.find(v=>v.id===k);if(!r)throw new Error('Voorstel niet gevonden: '+k);const y=392+i*143;
    c.fillStyle=gold;c.beginPath();c.roundRect(X,y+4,6,82,3);c.fill();
    const h=wrap(c,plan.koppen?.[k]||postTitle(r),X+28,y,38,W-28,1);wrap(c,kindShort(r)+'  ·  door '+leadText(r),X+28,y+h+8,28,W-28,1,C.soft,400);if(i<plan.ids.length-1){c.fillStyle=C.line;c.fillRect(X,y+114,W,2)}});
  }
  if(plan.soort==='punten'){
   const c=page(plan.titel,true,plan.bron),n=plan.punten.length,step=(1250-420)/n;
   plan.punten.forEach(([label,s],i)=>{const y=420+i*step;if(i){c.fillStyle=C.line;c.fillRect(X,y,W,2)}
    write(c,label,X,y+30,31,gold,600);wrap(c,s,X,y+76,40,W,2)});
  }
  if(plan.soort==='slot'){
   const c=page('Dat was week '+w.n);arcs(c,540,840,250,dark?'#fff':'#011736');c.fillStyle=gold;c.fillRect(450,800,180,18);c.fillRect(474,826,132,34);
   const [ls,s]=lines(c,plan.titel,64,800,2);ls.forEach((l,i)=>write(c,l,540,380+i*s*1.16,s,C.ink,700,'center'));
   write(c,plan.tekst,540,930,36,C.soft,400,'center');pill(c,270,1000,540,104,52,gold);write(c,'Volg Plenair.be',540,1030,46,'#011736',700,'center');
   write(c,plan.extra||'',540,1156,30,C.soft,400,'center');
  }
  return pages;
 }
 // 1. Voorblad met de meest verdeelde stemming
 {
  const c=page('De week in '+(lev===1?'de Kamer':'het Vlaams Parlement'),true),top=votes[0];
  const facts=[[plenaryVotes(w,lev).length,'stemmingen'],lev===1?[newBills(w,lev).length,'nieuwe wetteksten']:[new Set(qs.flatMap(r=>r.ask)).size,'vraagstellers'],[total(qs,questionCount),'vragen']];
  facts.forEach(([n,l],i)=>{const x=X+i*330;write(c,num(n),x,428,76,i===0?gold:C.ink);write(c,l,x,512,30,C.soft,400)});
  c.fillStyle=C.line;c.fillRect(X,580,W,2);
  if(top){
   write(c,'MEEST VERDEELDE STEMMING',X,612,26,gold,600);
   wrap(c,postTitle(top),X,652,48,W,2);
   const choices=seatChoices(top);
   if(choices.length){const cx=540,cy=1138,R=335;seats(choices.length).forEach(([x,y],i)=>{c.fillStyle=C[choices[i]];c.beginPath();c.arc(cx+x*R,cy-y*R,11.5,0,7);c.fill()});
    write(c,top.event[4][0].slice(1,3).join(' – '),cx,1062,74,C.ink,700,'center')}
   else bar(c,top.event[4][0],900,40);
   counts(c,top.event[4][0],1194,32);
  }else if(qs.length){write(c,'MEEST BESPROKEN',X,622,26,gold,600);wrap(c,shortTitle(hotList(qs)[0]),X,672,64,W,5)}
 }
 // 2. Stemmingen, zoveel als er per beeld passen
 const blocks=votes.map(r=>{
  const title=lines(probe,postTitle(r),41,W,2),sides=fractionText(r).map(([a,b,k])=>[a,lines(probe,a+b,26,W,2,400),k]);
  const h=36+title[0].length*title[1]*1.18+14+74+(r.event[4].length>1?32:0)+sides.reduce((s,x)=>s+x[1][0].length*x[1][1]*1.22+4,0);
  return {r,title,sides,h};
 });
 const room=1264-300-56;let group=[],used=0;const sets=[];
 for(const b of blocks){if(group.length&&used+b.h>room){sets.push(group);group=[];used=0}group.push(b);used+=b.h+30}
 if(group.length)sets.push(group);
 sets.forEach((set,i)=>{
  const c=page('Hoe stemde '+(lev===1?'de Kamer':'het parlement')+'?'),free=room-set.reduce((s,b)=>s+b.h,0),gap=Math.min(84,Math.max(26,free/Math.max(1,set.length-1||1)));
  let y=332;
  set.forEach((b,j)=>{
   const {r}=b;
   write(c,date(r.d)+'  ·  '+(lev===1?'':'stuk ')+r.no.split(' ')[0],X,y,25,C.soft,400);
   const res=r.event[3];write(c,(res==='Aangenomen'?'✓ ':'✕ ')+res,X+W,y,26,res==='Aangenomen'?C.J:C.N,600,'right');
   y+=36;b.title[0].forEach(l=>{write(c,l,X,y,b.title[1]);y+=b.title[1]*1.18});y+=14;
   const [t,second]=r.event[4];bar(c,t,y,20);counts(c,t,y+30,29);y+=74;
   if(second){write(c,'Gemeenschapsmateries. Voor het Vlaams Gewest: '+second.slice(1).join(' – '),X,y-4,24,C.soft,400);y+=32}
   b.sides.forEach(([a,[ls,size],k])=>{ls.forEach((l,n)=>{write(c,l,X,y,size,C.soft,400);if(n===0&&a)write(c,a,X,y,size,C[k],400);y+=size*1.22});y+=4});
   if(j<set.length-1){y+=gap/2;c.fillStyle=C.line;c.fillRect(X,y,W,2);y+=gap/2}
  });
 });
 // 3. Nieuwe voorstellen en commissiewerk: lijsten, eerlijk verdeeld over de beelden
 function listPages(title,sub,items){
  const blocks=items.map(x=>{const t=lines(probe,x.title,34,x.tag?W-215:W,2);return {...x,t,h:32+t[0].length*t[1]*1.18+34}});
  const space=1264-300-100,sum=blocks.reduce((s,x)=>s+x.h+34,0),want=Math.max(1,Math.ceil(sum/space)),sets=[[]];let used=0;
  for(const x of blocks){if(sets.at(-1).length&&(used+x.h>space||sets.length<want&&used+x.h/2>sum/want)){sets.push([]);used=0}sets.at(-1).push(x);used+=x.h+34}
  for(const set of sets){
   const c=page(title);write(c,sub,X,326,28,C.soft,400);let y=386;
   const gap=Math.min(96,Math.max(34,(space-set.reduce((s,x)=>s+x.h,0))/set.length));
   set.forEach((x,i)=>{
    write(c,x.kicker,X,y,24,gold,600);if(x.tag)write(c,x.tag,X+W,y+30,26,x.color||C.soft,600,'right');y+=32;
    x.t[0].forEach(l=>{write(c,l,X,y,x.t[1]);y+=x.t[1]*1.18});wrap(c,x.meta,X,y+3,25,W,1,C.soft,400);y+=34;
    if(i<set.length-1){c.fillStyle=C.line;c.fillRect(X,y+gap/2,W,2);y+=gap}
   });
  }
 }
 const bills=chosenBills(id,lev),comm=chosenComm(id,lev);
 if(bills.length)listPages('Net ingediend',lev===1?'Nieuwe wetsvoorstellen en wetsontwerpen':'Nieuwe voorstellen en ontwerpen van decreet',bills.map(r=>({kicker:kindShort(r)+'  ·  '+r.no.split(' ')[0],title:postTitle(r),meta:leadText(r)?'Door '+leadText(r):date(r.start)})));
 if(comm.length)listPages('In de commissie','Hier wordt een tekst besproken vóór de eindstemming',comm.map(({r,e})=>({kicker:e[2]||'Commissie',title:postTitle(r),meta:kindShort(r)+'  ·  '+r.no.split(' ')[0]+(leadText(r)?'  ·  door '+leadText(r):''),tag:({Aangenomen:'✓ Goedgekeurd',Verworpen:'✕ Verworpen','Zonder voorwerp':'Vervallen'})[e[3]]||'Besproken',color:e[3]==='Aangenomen'?C.J:e[3]==='Verworpen'?C.N:C.soft})));
 // 4. Vragen
 const hot=hotList(qs).slice(0,5);
 // Weinig besprekingen: toon dan elke vraag apart, met de vraagsteller.
 const single=lev===2&&hot.length<3?hot.flatMap(r=>r.titles.map((t,i)=>{const n=r.refs[i][1][0],p=r.parties[r.ask.indexOf(n)];return [t,n+(p?' ('+p+')':'')]})).slice(0,5):[];
 if(single.length){
  const c=page('Wat vroegen ze?');write(c,'De vragen aan '+hot.flatMap(r=>r.to).filter((x,i,a)=>a.indexOf(x)===i).join(' en '),X,326,29,C.soft,400);
  let y=398;single.forEach(([t,n],i)=>{y+=wrap(c,t,X,y,33,W,3)+8;write(c,n,X,y,28,gold,600);y+=62;if(i<single.length-1){c.fillStyle=C.line;c.fillRect(X,y,W,2)}y+=32});
 }else if(hot.length){
  const c=page('Wat vroegen ze?');write(c,'Onderwerpen met de meeste vraagstellers',X,326,29,C.soft,400);
  hot.forEach((r,i)=>{
   const y=392+i*172,n=new Set(r.ask).size;
   pill(c,X,y+4,100,100,22,dark?'#12315c':'#e6edf7');write(c,String(n),X+50,y+26,58,gold,700,'center');
   const h=wrap(c,shortTitle(r),X+130,y,36,W-130,2);
   wrap(c,'aan '+r.to.join(', '),X+130,y+h+6,27,W-130,1,C.soft,400);
   if(i<hot.length-1){c.fillStyle=C.line;c.fillRect(X,y+146,W,2)}
  });
 }
 const asked=tallyUp(qs,r=>r.to).slice(0,6);
 if(asked.length>2){
  const c=page('Wie kreeg de vragen?');write(c,'Aantal mondelinge vragen per minister',X,326,29,C.soft,400);
  asked.forEach(([name,n],i)=>{const y=398+i*138;write(c,name,X,y,38);write(c,num(n),X+W,y,42,gold,700,'right');pill(c,X,y+58,W,20,10,C.track);pill(c,X,y+58,Math.max(20,W*n/asked[0][1]),20,10,gold)});
  write(c,'Samengevoegde vragen tellen elk mee.',X,1218,24,C.soft,400);
 }
 numberPages(pages,()=>C.ink);
 return pages;
}
function numberPages(pages,ink){
 pages.forEach((p,i)=>{const c=p.getContext('2d'),s=(i+1)+' / '+pages.length;c.font='700 27px Bahnschrift, "Segoe UI", Arial, sans-serif';c.textBaseline='top';c.textAlign='right';c.fillStyle=ink(i);c.fillText(s,1018,1294);c.fillStyle='#ee9700';c.fillRect(1018-c.measureText(s).width-50,1306,34,5);c.textAlign='left'});
}
// Eén carrousel voor Kamer en Vlaams Parlement samen, volgens een lijst van beelden.
window.plenairStory=(id,plan)=>{const pages=plan.map(b=>weekSlides(id,b.lev,b)[0]);numberPages(pages,()=>'#fff');return pages.map(c=>c.toDataURL())};
function hotList(qs){return qs.slice().sort((a,b)=>new Set(b.ask).size-new Set(a.ask).size||Number(b.type==='Plenair')-Number(a.type==='Plenair'))}
// Voor weekpost.js: alle beelden en het bijschrift in één keer.
window.plenairWeek=(id,lev)=>{const w=weeks.get(id);if(!w)return null;return {slides:weekSlides(id,lev).map((c,i)=>[slideName(id,lev,i),c.toDataURL()]),caption:weekCaption(id,lev)}};
