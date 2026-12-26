// === Zetels: regeringsteller op de startpagina en stemmingen per partij, fractie, familie, regering of lid ===
const kleurVan=p=>palette[p]||'#75849b';
const licht=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b>.3};
// In de Kamer vormen Ecolo en Groen samen één fractie. Deze drie leden zijn van Ecolo.
const ECOLO=new Set(['Claire Hugon Lecharlier','Rajae Maouane','Sarah Schlitz'].map(normalizeName));
const partijVan=m=>m.party==='Ecolo-Groen'?(ECOLO.has(normalizeName(m.name))?'Ecolo':'Groen'):m.party;
// Politieke familie = de fractie van de partij in het Europees Parlement, zittingsperiode 2024-2029.
const families=[['Links','The Left','#8e1020',['PVDA','PVDA-PTB']],['Groenen','Groenen/EVA','#2f8a40',['Groen','Ecolo-Groen']],['Sociaaldemocraten','S&D','#e0475a',['PS','Vooruit']],['Christendemocraten','EVP','#ed8024',['cd&v']],['Liberalen en centrum','Renew Europe','#2f78d0',['MR','Anders.','Les Engagés']],['Conservatieven en hervormers','ECR','#f0b400',['N-VA']],['Patriotten','Patriotten voor Europa','#5c4708',['Vlaams Belang']],['Geen Europese fractie','','#75849b',[]]];
const familieVan=p=>families.find(f=>f[3].includes(p))||families.at(-1);
const coalitie=lev=>{const c=new Map();for(const m of ministers)if(m.lev===lev)c.set(m.party,(c.get(m.party)||0)+1);return c};
const REG='Regeringspartijen',NIET='Andere partijen';
const indelingen={
 stem:{naam:'Stem'},
 partij:{naam:'Partij',groep:m=>partijVan(m),kleur:g=>kleurVan(g),plaats:g=>wingAt(g==='Ecolo'?'Ecolo-Groen':g)},
 fractie:{naam:'Fractie',groep:m=>m.party,kleur:g=>kleurVan(g),plaats:g=>wingAt(g)},
 familie:{naam:'Politieke familie',groep:m=>m.lev===3?EU_FRACTIE[m.fractie]||'Geen Europese fractie':familieVan(m.party)[0],kleur:g=>families.find(f=>f[0]===g)[2],plaats:g=>families.findIndex(f=>f[0]===g),extra:g=>families.find(f=>f[0]===g)[1]},
 regering:{naam:'Regering',groep:m=>coalitie(m.lev).has(m.party)?REG:NIET,kleur:g=>g===REG?'#17498f':'#c79a3a',plaats:g=>g===REG?0:1}
};
let indeling='stem';
const TEKEN={J:'M-1.8 .1L-.5 1.4L1.9-1.4',N:'M-1.35-1.35L1.35 1.35M1.35-1.35L-1.35 1.35',O:'M-1.7 0H1.7'};
function voteHall(r,k=0){
 const line=indexData.ballots[r.id]?.[k];
 return line?'<div class="stemhal" data-stem="'+r.id+'" data-k="'+k+'">'+stemHal(r,k)+'</div>':'';
}
function stemHal(r,k){
 const line=indexData.ballots[r.id][k],names=sideNames(r.event[4][k]),lev=r.level;
 const kan=Object.keys(indelingen).filter(x=>(x!=='regering'||lev!==3&&r.d>=governments[lev].since)&&(x!=='fractie'||lev===1));
 const mode=kan.includes(indeling)?indeling:'stem',I=indelingen[mode];
 const leden=electorate.filter(m=>line[m.i]&&line[m.i]!=='-');
 const plaats=m=>I.plaats?I.plaats(I.groep(m)):wingAt(m.party);
 const list=leden.sort((a,b)=>plaats(a)-plaats(b)||(I.groep&&I.groep(a)!==I.groep(b)?I.groep(a).localeCompare(I.groep(b)):0)||(mode==='regering'?wingAt(a.party)-wingAt(b.party):0)||'JON'.indexOf(line[a.i])-'JON'.indexOf(line[b.i])||a.name.localeCompare(b.name,'nl')).map(m=>{const g=I.groep?.(m);return {m,g:g||'',cls:(g?'groepszetel ':'')+'seat'+line[m.i],keuze:line[m.i],fill:g?I.kleur(g):'',note:names[line[m.i]]}});
 const knoppen='<div class="kleurkeuze"><span id="kleurLabel">Toon volgens</span><div class="switch" role="group" aria-labelledby="kleurLabel">'+kan.map(x=>'<button type="button" data-indeling="'+x+'" aria-pressed="'+(x===mode)+'">'+(lev===3&&x==='familie'?'Europese fractie':indelingen[x].naam)+'</button>').join('')+'</div></div>';
 const perFractie=new Map();for(const x of list.slice().sort((a,b)=>a.m.name.localeCompare(b.m.name,'nl')))(perFractie.get(x.m.party)||perFractie.set(x.m.party,[]).get(x.m.party)).push(x.m);
 const zoek='<label class="lidkeuze">Zoek een lid <select data-lid><option value="">Kies een naam</option>'+[...perFractie].sort((a,b)=>wingAt(a[0])-wingAt(b[0])).map(([p,ms])=>'<optgroup label="'+esc(p)+'">'+ms.map(m=>option(m.i,m.name)).join('')+'</optgroup>').join('')+'</select></label>';
 const soort=c=>'<li class="teken'+c+'"><svg viewBox="-4 -4 8 8" aria-hidden="true"><circle class="seat'+c+'" r="3.9"/><path d="'+TEKEN[c]+'"/></svg>'+names[c]+'</li>';
 const sleutel='<ul class="tekensleutel" aria-label="Betekenis van de tekens">'+['J','N','O'].map(soort).join('')+'</ul>';
 let onder;
 if(mode==='stem')onder=partySides(r,k,true);
 else{
  const gs=new Map();for(const x of list){const t=gs.get(x.g)||{J:0,N:0,O:0,n:0,p:new Set()};t[x.keuze]++;t.n++;t.p.add(x.m.party);gs.set(x.g,t)}
  onder='<ul class="groeplijst">'+[...gs].map(([g,t])=>{
   const leden=mode==='familie'||mode==='regering'?[...t.p].sort((a,b)=>wingAt(a)-wingAt(b)).join(', '):'',extra=I.extra?.(g);
   return '<li><button type="button" data-groep="'+esc(g)+'" aria-pressed="false"><span class="gnaam"><i style="background:'+I.kleur(g)+'"></i><b>'+esc(g)+'</b>'+(extra?' <small>'+esc(extra)+'</small>':'')+'</span><span class="gtel">'+['J','N','O'].filter(c=>t[c]).map(c=>'<span class="tel'+c+'">'+t[c]+' '+names[c].toLowerCase()+'</span>').join('')+'</span><span class="balk" aria-hidden="true">'+['J','N','O'].map(c=>t[c]?'<i class="balk'+c+'" style="flex:'+t[c]+'"></i>':'').join('')+'</span>'+(leden?'<small class="gleden">'+esc(leden)+'</small>':'')+'</button></li>';
  }).join('')+'</ul>';
 }
 const uitleg={familie:lev===3?'':'Politieke familie = de fractie waarin de partij in het Europees Parlement zit. We plaatsen partijen niet zelf op een links-rechtsschaal. <a href="#over-zetels">Meer uitleg</a>',regering:'Regeringspartijen zijn partijen met een minister in de '+(governments[lev]?.name||'').replace('Federale','federale')+' van vandaag.',partij:lev===1?'Ecolo en Groen zijn twee partijen, maar vormen in de Kamer samen één fractie.':''}[mode];
 const omgekeerd=isReject(r.event[4][k])?'<p class="omgekeerd"><strong>Let op:</strong> dit was een stemming om de tekst te verwerpen. Wie ‘voor verwerping’ stemde, wilde de tekst tegenhouden.</p>':'';
 return omgekeerd+knoppen+zoek+hall(list,'Stem per lid, volgens '+I.naam.toLowerCase(),'Klik op een zetel of kies een naam om te zien wie zo stemde.')+sleutel+onder+(uitleg?'<p class="note">'+uitleg+'</p>':'');
}
document.addEventListener('change',e=>{
 if(e.target.dataset?.lid==null||!e.target.value)return;
 const box=e.target.closest('.stemhal'),c=box.querySelector('circle[data-seat="'+e.target.value+'"]');
 if(c){box.querySelectorAll('circle.dim').forEach(x=>x.classList.remove('dim'));box.querySelectorAll('[data-groep],[data-chip]').forEach(x=>x.setAttribute('aria-pressed','false'));pickSeat(c);showTip(c)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-indeling],[data-groep]');if(!b)return;
 const box=b.closest('.stemhal');
 if(b.dataset.indeling){
  indeling=b.dataset.indeling;box.innerHTML=stemHal(lookup.get(box.dataset.stem),+box.dataset.k);
  box.querySelector('[data-indeling="'+indeling+'"]').focus({preventScroll:true});return;
 }
 const on=b.getAttribute('aria-pressed')!=='true';
 box.querySelectorAll('[data-groep]').forEach(x=>x.setAttribute('aria-pressed',String(on&&x===b)));
 box.querySelectorAll('.hall [data-g]').forEach(x=>x.classList.toggle('dim',on&&x.dataset.g!==b.dataset.groep));
});

// Regeringsteller: elke zetel is een blokje van het logo.
let regLev=1,regPartij='',regLid=-1;
function blokjes(n,rijen){
 const R0=142,R1=284,dik=(R1-R0)/rijen,out=[],stralen=Array.from({length:rijen},(_,i)=>R0+dik*(i+.5)),som=stralen.reduce((a,b)=>a+b,0);let rest=n;
 stralen.forEach((r,i)=>{
  const aantal=i===rijen-1?rest:Math.round(n*r/som);rest-=aantal;
  for(let j=0;j<aantal;j++){
   const a0=Math.PI*(1-j/aantal),a1=Math.PI*(1-(j+1)/aantal),a=r-dik/2+2.2,b=r+dik/2-2.2,p=(s,h)=>{const d=2.2/s,k=h===a0?h-d:h+d;return (300+s*Math.cos(k)).toFixed(1)+' '+(300-s*Math.sin(k)).toFixed(1)};
   out.push([(a0+a1)/2,'M'+p(b,a0)+'A'+b.toFixed(1)+' '+b.toFixed(1)+' 0 0 1 '+p(b,a1)+'L'+p(a,a1)+'A'+a.toFixed(1)+' '+a.toFixed(1)+' 0 0 0 '+p(a,a0)+'Z']);
  }
 });
 return out.sort((x,y)=>y[0]-x[0]);
}
function regering(){
 const el=$('regering'),g=governments[regLev],co=coalitie(regLev),leden=electorate.filter(m=>m.lev===regLev).sort(partyOrder),n=leden.length,mee=leden.filter(m=>co.has(m.party)).length,nodig=Math.floor(n/2)+1;
 const tel=new Map();for(const m of leden)tel.set(m.party,(tel.get(m.party)||0)+1);
 const inReg=[...tel].filter(([p])=>co.has(p)).sort((a,b)=>b[1]-a[1]),niet=[...tel].filter(([p])=>!co.has(p)).sort((a,b)=>b[1]-a[1]);
 const pos=blokjes(n,n>140?6:5),alleAndere=regPartij===NIET;
 const seat=(m,i)=>{
  const mijn=co.has(m.party),gekozen=!regPartij||regPartij===m.party||alleAndere&&!mijn;
  const kleur=regPartij?gekozen:mijn;
  return '<path data-regzetel="'+m.i+'" d="'+pos[i][1]+'" class="'+(kleur?'':'leeg')+(m.i===regLid?' lid':'')+'"'+(kleur?' style="fill:'+kleurVan(m.party)+'"':'')+'><title>'+esc(m.name+', '+m.party)+'</title></path>';
 };
 const wie=p=>ministers.filter(m=>m.lev===regLev&&m.party===p),lid=electorate[regLid];
 let tekst;
 if(!regPartij)tekst='<strong>'+mee+' van de '+n+' zetels</strong><span>'+g.name+' met '+inReg.length+' partijen. '+(mee>=nodig?'Dat is een meerderheid: daarvoor zijn '+nodig+' zetels nodig.':'Voor een meerderheid zijn '+nodig+' zetels nodig.')+'</span>';
 else if(alleAndere)tekst='<strong>'+(n-mee)+' zetels zitten niet in de regering</strong><span>'+niet.map(([p,k])=>esc(p)+' '+k).join(', ')+'.</span>';
 else{
  const ms=wie(regPartij),top=ms.find(m=>rankOf(m)===0);
  tekst='<strong>'+(lid?esc(lid.name)+', '+esc(regPartij):esc(regPartij)+': '+plenty(tel.get(regPartij),'zetel','zetels'))+'</strong><span>'+(lid?esc(regPartij)+' heeft '+plenty(tel.get(regPartij),'zetel','zetels')+'. ':'')+(ms.length?plenty(ms.length,'minister','ministers')+(top?', onder wie '+(regLev===1?'eerste minister ':'minister-president ')+esc(top.name):'')+'.':'Zit niet in deze regering.')+'</span>'+(lid?'<button type="button" class="reglink" data-who="'+lid.i+'">Bekijk het profiel</button>':'');
 }
 const knop=(p,k,kleur)=>'<button type="button" data-regpartij="'+esc(p)+'" aria-pressed="'+(regPartij===p)+'"><i style="background:'+kleur+'"></i>'+esc(p)+' <b>'+k+'</b></button>';
 el.innerHTML='<div class="regkop"><h2>Wie vormt de regering?</h2><div class="switch" role="group" aria-label="Kies een regering"><button type="button" data-reglev="1" aria-pressed="'+(regLev===1)+'">Federaal</button><button type="button" data-reglev="2" aria-pressed="'+(regLev===2)+'">Vlaams</button></div></div>'+
 '<svg viewBox="10 10 580 332" role="img" aria-label="'+esc(g.name+': '+mee+' van de '+n+' zetels. '+inReg.map(([p,k])=>p+' '+k).join(', ')+'.')+'"><g class="regzetels">'+leden.map(seat).join('')+'</g><g class="desk"><rect x="222" y="272" width="156" height="21" rx="3"/><rect x="243" y="301" width="114" height="38" rx="3"/><path d="M289 272C287 244 298 231 318 222"/><circle cx="323" cy="217" r="14"/></g>'+sneeuwkap()+'</svg>'+
 '<div class="regtekst" aria-live="polite">'+tekst+'</div><div class="regpartijen" role="group" aria-label="Kies een partij">'+inReg.map(([p,k])=>knop(p,k,kleurVan(p))).join('')+knop(NIET,n-mee,'var(--leeg)')+'</div>'+
 '<p class="regnoot">'+(g.note?g.note+' ':'')+'<a href="#ministers">Alle ministers</a></p>';
}
$('regering').addEventListener('click',e=>{
 const b=e.target.closest('[data-reglev],[data-regpartij],[data-regzetel]');if(!b)return;
 const d=b.dataset;
 if(d.reglev){regLev=+d.reglev;regPartij='';regLid=-1}
 else if(d.regpartij){regPartij=regPartij===d.regpartij?'':d.regpartij;regLid=-1}
 else{const m=electorate[+d.regzetel];if(regLid===m.i){regLid=-1;regPartij=''}else{regLid=m.i;regPartij=m.party}}
 regering();
 const terug=d.reglev?'[data-reglev="'+d.reglev+'"]':d.regpartij?'[data-regpartij="'+CSS.escape(d.regpartij)+'"]':'';
 if(terug)$('regering').querySelector(terug)?.focus({preventScroll:true});
});