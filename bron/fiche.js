// === Eigen pagina per dossier, stemming of vraag ===
// Links staat wat er op de pagina staat, rechts de delen. Een deel zonder gegevens verschijnt niet.
const fiche=$('fiche'),LAGEN=['home','explore','layout','tools','about'];
const extra=r=>meer[billId(r)]||{};
const menuPagina=()=>page!=='dossier'?page:current.level===3?current.law?'eu-wetten':'europees':!current.law?'vragen':current.event?'stemmingen':'voorstellen';
const ficheNaam=r=>r.eup?r.no:r.eu?'Stemming van '+date(r.d):r.law?r.no.split(' ')[0]:'Vraag van '+date(r.d);

/* ---------- Openen en terugkeren ---------- */
// De lijst waar je vandaan komt blijft klaarstaan: filters, opengeklapte dagen en de plek op de pagina.
let onder=null;
const kopEl=()=>document.querySelector('.intro h1'),zinEl=()=>document.querySelector('.intro p');
function bergOp(adres){
 onder={page,adres,y:scrollY,focus:document.activeElement,kop:kopEl().innerHTML,zin:zinEl().textContent,zoek:$('search').hidden,lagen:LAGEN.map(k=>$(k).hidden),naam:page==='over'?'Over Plenair':titles[page]};
}
function haalTerug(){
 const o=onder;ruimFicheOp();
 page=o.page;document.body.dataset.page=page;
 kopEl().innerHTML=o.kop;zinEl().textContent=o.zin;$('search').hidden=o.zoek;
 LAGEN.forEach((k,i)=>$(k).hidden=o.lagen[i]);
 if(page==='bewaard')render();else wegwijs();
 scrollTo(0,o.y);
 if(o.focus?.isConnected)o.focus.focus({preventScroll:true});
}
function ruimFicheOp(){
 onder=null;
 if(fiche.hidden)return;
 fiche.hidden=true;fiche.replaceChildren();$('merk').hidden=true;
}
function openFiche(id){
 const r=lookup.get(id);if(!r)return;
 const diep=page==='dossier'?history.state?.diep||0:0;
 if(page!=='dossier')bergOp(location.hash);
 if(location.hash!=='#'+id)history.pushState({...history.state,diep:diep+1},'','#'+id);
 current=r;toonFiche();
 kopEl().focus({preventScroll:true});
}
function toonFiche(stuk=''){
 const r=current;page='dossier';document.body.dataset.page=page;
 for(const k of LAGEN)$(k).hidden=true;
 $('search').hidden=true;
 const naam=shortTitle(r),zin=r.level===3?euZin(r):r.law?(naam===r.title?'':r.title):'';
 kopEl().innerHTML=esc(naam.replace(/\.$/,''))+(/[?!]$/.test(naam)?'':'<span>.</span>');
 zinEl().textContent=zin;
 $('merk').hidden=false;
 $('merk').innerHTML='<span class="badge '+(r.level===2?'vl':r.level===3?'eu':'')+'">'+icon('gov')+levels[r.level]+'</span><b>'+(r.level===3?euSoort(r.eu||r.stemmen[0].eu)[0]:r.law?esc(kindShort(r)):'Vraag')+'</b><span>'+(r.law?esc(r.level===3&&euDossier(r)?.no||r.no):r.type)+'</span>';
 fiche.innerHTML=r.level===3?euFiche(r):r.law?wetFiche(r):vraagFiche(r);
 fiche.hidden=false;
 wegwijs();
 if(!(stuk&&naarStuk(stuk)))scrollTo(0,0);
 volgPlek();
}
function naarStuk(id,focus=true){
 const el=$('stuk-'+id);if(!el)return false;
 const toc=fiche.querySelector('.fichetoc');if(toc&&!breed.matches)toc.open=false;
 el.scrollIntoView({block:'start'});
 if(focus)el.querySelector('h2,h3').focus({preventScroll:true});
 return true;
}
// Duidt in het zijmenu aan bij welk deel je bent.
let plekBezig=false;
function volgPlek(){
 if(page!=='dossier')return;
 const grens=breed.matches?90:130,stukken=[...fiche.querySelectorAll('.stuk')];
 const nu=scrollY+innerHeight>=document.documentElement.scrollHeight-4?stukken.filter(s=>s.getBoundingClientRect().top<innerHeight*.75).at(-1):stukken.filter(s=>s.getBoundingClientRect().top<=grens).at(-1)||stukken[0];
 const toc=fiche.querySelector('.fichetoc');if(!toc||!nu)return;
 toc.querySelectorAll('[data-stuk]').forEach(a=>{
  const aan=a.dataset.stuk===nu.id.slice(5);
  if(aan===a.hasAttribute('aria-current'))return;
  if(!aan){a.removeAttribute('aria-current');return}
  a.setAttribute('aria-current','true');
  const t=a.offsetTop-toc.offsetTop;if(t<toc.scrollTop+40||t>toc.scrollTop+toc.clientHeight-60)toc.scrollTop=t-toc.clientHeight/2;
 });
}
addEventListener('scroll',()=>{if(plekBezig||page!=='dossier')return;plekBezig=true;requestAnimationFrame(()=>{plekBezig=false;volgPlek()})},{passive:true});
breed.addEventListener('change',()=>{const toc=fiche.querySelector('.fichetoc');if(toc)toc.open=breed.matches});
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-stuk]');
 if(a&&!(e.ctrlKey||e.metaKey||e.shiftKey)){
  e.preventDefault();
  // Vervangt het adres in plaats van een stap toe te voegen: terug gaat zo in één keer naar de lijst.
  history.replaceState(history.state,'','#'+current.id+'/'+a.dataset.stuk);naarStuk(a.dataset.stuk);return;
 }
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='terug'){const n=history.state?.diep;if(n)history.go(-n);else location.hash=onder?onder.adres||'#overzicht':'#'+menuPagina()}
 if(b.dataset.toonmeer!=null){
  const lijst=b.previousElementSibling,eerste=lijst.querySelector('.extra');
  lijst.classList.add('alles');b.remove();
  if(eerste){eerste.tabIndex=-1;eerste.focus({preventScroll:true})}
 }
});

/* ---------- Opbouw ---------- */
// delen: [id, titel, [[id, titel, aantal of 0, inhoud], …]]
function ficheBlad(r,kaart,delen){
 delen=delen.map(([id,t,subs])=>[id,t,subs.filter(s=>s&&s[3])]).filter(d=>d[2].length);
 const link=(id,t,n)=>'<a href="#'+r.id+'/'+id+'" data-stuk="'+id+'"><span>'+t+'</span>'+(n?'<small>'+(n>0?num(n):n)+'</small>':'')+'</a>';
 return (history.state?.diep?'<button type="button" class="button" id="terug">'+icon('back')+(onder?'<span>Terug naar</span> <span>'+esc(onder.naam)+'</span>':'<span>Terug</span>')+'</button>':'')+kaart+
 '<div class="fichegrid"><nav aria-label="Op deze pagina"><details class="toc fichetoc"'+(breed.matches?' open':'')+'><summary>Op deze pagina</summary><ol>'+delen.map(([id,t,subs])=>'<li>'+link(id,t)+'<ul>'+subs.map(s=>'<li>'+link(s[0],s[1],s[2])+'</li>').join('')+'</ul></li>').join('')+'</ol></details></nav>'+
 '<div class="ficheinhoud">'+delen.map(([id,t,subs])=>'<section class="deel stuk" id="stuk-'+id+'"><h2 tabindex="-1">'+t+'</h2>'+subs.map(s=>'<section class="box stuk" id="stuk-'+s[0]+'"><h3 tabindex="-1"><span>'+s[1]+'</span>'+(s[2]?' <small>'+(s[2]>0?num(s[2]):s[2])+'</small>':'')+'</h3>'+s[3]+'</section>').join('')+'</section>').join('')+'<p class="meldfout"><a href="#over-fout">Fout gezien? Meld het ons</a></p></div></div>';
}
const kern=rijen=>'<dl class="kern">'+rijen.filter(x=>x&&x[1]).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
function ficheActies(r,bron){
 const aan=saved.has(r.id);
 return '<div class="actions"><button class="button saveDetail" data-save="'+r.id+'" aria-pressed="'+aan+'">'+icon('bookmark')+'<span>'+(aan?'Bewaard':'Bewaar')+'</span></button><button class="button" id="copy">'+icon('link')+'<span>'+(location.protocol==='file:'?'Kopieer bronlink':'Kopieer link')+'</span></button><button class="button" id="png">'+icon('download')+'<span>Afbeelding downloaden</span></button>'+(bron||'')+'</div><p class="muted" id="feedback" aria-live="polite"></p>';
}
// Lijst met de eerste zoveel rijen; de knop toont de rest.
const uitklap=(rijen,max,klas,wat)=>'<ul class="'+klas+'">'+rijen.map((x,i)=>'<li'+(i>=max?' class="extra"':'')+'>'+x+'</li>').join('')+'</ul>'+(rijen.length>max?'<button type="button" class="button wide" data-toonmeer>Toon alle '+(wat==='sprekers'?'':num(rijen.length)+' ')+wat+'</button>':'');
const fractieTekst=p=>p?' <span class="muted heel">('+esc(p)+')</span>':'';
// '2026-12-17T04:10' wordt '4.10 uur'.
const klok=t=>Number(t.slice(11,13))+'.'+t.slice(14,16)+' uur';
// Lange opsommingen klappen open in de zin zelf. Eén extra naam tonen we gewoon.
const opsomming=(s,max,wat='anderen')=>s.length>max+1?s.slice(0,max).join(', ')+'<details class="inlijn"><summary>en '+(s.length-max)+' '+wat+'</summary>, '+s.slice(max).join(', ')+'</details>':s.join(', ');
const namenlijst=(lev,list,max=5)=>opsomming(list.map(([n,p])=>memberLink(lev,n,fractieTekst(p))),max);
const wieSprak=ds=>new Set(ds.flatMap(d=>d[4].map(s=>s[0]))).size;
const internLink=(id,t)=>'<a href="#'+id+'" data-open="'+id+'">'+t+'</a>';

/* ---------- Dossier: voorstel of ontwerp, met of zonder gekozen stemming ---------- */
const stemmingenVan=(b,soort)=>decisions.filter(d=>d.level!==3&&billId(d)===b.id&&d.type===soort).sort((a,c)=>c.d.localeCompare(a.d)||Number(c.id.split('-')[1])-Number(a.id.split('-')[1]));
const cijferzin=t=>t[1]+' voor, '+t[2]+' tegen, '+t[3]+(t[3]===1?' onthouding':' onthoudingen');
function indieners(r,max=6){
 if(official(r))return esc(official(r));
 return namenlijst(r.level,r.authors.split(' · ').filter(Boolean).map(s=>{const a=signer(r,s);return [a.name,a.party]}),max);
}
const commissiesVan=b=>[...new Set(b.events.filter(e=>e[1]==='Commissie'&&e[2]).flatMap(e=>e[2].split(' / ')))];
const commissieLink=(lev,n)=>'<a href="#commissies-'+lev+normalizeName(n)+'">'+esc(n)+'</a>';
// Vier stappen met hun datum, van indiening tot Staatsblad. Een resolutie heeft er drie.
function stappen(b){
 const k=stageOf(b),van=s=>b.events.filter(e=>e[1]===s),laatste=a=>a.filter(decided).at(-1)||a.at(-1),comm=laatste(van('Commissie')),plen=laatste(van('Plenair'));
 const at={ingediend:0,commissie:1,plenair:2,aangenomen:b.gazette?4:3,gestopt:plen?3:2}[k];
 const wanneer=[b.start,comm?.[0],plen&&(decided(plen)||k!=='plenair')?plen[0]:'',b.gazette?.[0]];
 return '<ol class="stappen '+k+'">'+['Ingediend','Commissie','Plenaire vergadering',...geenWet(b)?[]:['Staatsblad']].map((s,i)=>{
  const klaar=i<at,nu=i===at&&k!=='gestopt',tekst=wanneer[i]?date(wanneer[i]):klaar?'niet in de bron':k==='gestopt'?'gaat niet door':'nog niet';
  return '<li class="'+(klaar?'done':nu?'now':'')+'"'+(nu?' aria-current="step"':'')+'><b>'+s+'</b><small>'+tekst+'</small></li>';
 }).join('')+'</ol>';
}
// Wat is dit voor tekst? Alleen bij wat geen wet wordt.
const uitlegGeenWet=b=>!geenWet(b)?['',0,'']:/verklaring/i.test(b.kind)?['Wat is een verklaring tot herziening?',0,'<p>De Grondwet kan pas veranderen als de Kamer, de Senaat en de regering eerst verklaren welke artikels herzien mogen worden. Daarna volgen verkiezingen. Pas het nieuwe parlement kan de tekst aanpassen.</p>']:
 /reglement/i.test(b.kind)?['Wat is het Reglement?',0,'<p>Het Reglement bevat de werkregels van de Kamer zelf. Het is geen wet: alleen de Kamer beslist erover.</p>']:['Wat is een resolutie?',0,'<p>Een resolutie is een vraag of een standpunt van de Kamer, geen wet. Neemt de Kamer ze aan, dan gaat de tekst naar de regering. Die is niet verplicht om hem uit te voeren.</p>'];
function wetFiche(r){
 const b=billOf(r),x=extra(b),plenair=stemmingenVan(b,'Plenair'),comm=stemmingenVan(b,'Commissie'),hoofd=r.event?r:plenair[0]||comm[0],stand=stageOf(b),kleur=[hoofd,...plenair].find(d=>d&&indexData.ballots[d.id]);
 const e=hoofd?.event,cs=commissiesVan(b),leeg=stand==='gestopt'&&b.events.filter(e=>e[3]==='Zonder voorwerp').at(-1),later=e&&e!==plenair[0]?.event&&plenair[0];
 const uitslag=e?'<h2 class="uitslag">'+resultLabel(e[3])+' <span>'+(e[1]==='Plenair'?'in de plenaire vergadering':'in de commissie')+'</span></h2><p class="muted">'+date(e[0])+(e[2]?' · '+esc(e[2]):'')+'</p>'+(e[4].length?breakdown(e):'<p class="muted">De bron vermeldt geen stemcijfers.</p>')+(isReject(e[4][0])?'<p class="muted">Dit was een stemming om de tekst te verwerpen.</p>':'')+(later?'<p>'+internLink(later.id,'Daarna in de plenaire vergadering: '+later.event[3].toLowerCase()+' op '+date(later.d))+'</p>':''):
  leeg?'<h2 class="uitslag">'+resultLabel('Vervallen')+'</h2><p>Zonder voorwerp verklaard op '+date(leeg[0])+'. De tekst gaat niet door.</p>':'<h2 class="uitslag">'+stageTag(stand)+'</h2><p>'+stages.find(s=>s[0]===stand)[2]+'.</p>'+(stand==='commissie'?'<p class="muted">Er is nog niet over de tekst gestemd.</p>':'');
 const kaart='<section class="box fichekaart" aria-label="Stand van het dossier">'+stappen(b)+'<div class="standgrid"><div>'+uitslag+'</div>'+
 kern([['Ingediend door',indieners(b)],[b.level===2?'Bevoegde minister':'',b.level===2&&x.m?opsomming(x.m.map(n=>ministerLink(2,n)),4):''],[cs.length>1?'Commissies':'Commissie',opsomming(cs.map(n=>commissieLink(b.level,n)),3,'andere')],[(x.r||[]).length>1?'Verslaggevers':'Verslaggever',x.r?namenlijst(b.level,[...new Map(x.r.map(v=>[v[0],v])).values()],4):''],['Dossiernummer',esc(b.no)]])+'</div>'+
 ficheActies(r,external(b.link,b.level===1?'Fiche bij de Kamer':'Fiche bij het Vlaams Parlement'))+'</section>';
 const amend=b.docs.filter(d=>d[1]===3),raad=b.docs.filter(d=>d[1]===1||d[1]===2||d[1]===7),eu=euRegels(b),fam=verwanteDossiers(b),vragen=vragenOver(b),debatten=x.d||[],stemAm=amendStemmen(x);
 const vergaderingen=commissieDeel(b,x);
 return ficheBlad(r,kaart,[
  ['kort','In het kort',[
   ['samenvatting','Waarover gaat het?',0,gist(b)+wordChips(b)],
   ['voorentegen','Voor en tegen',0,kleur?(isReject(kleur.event[4][0])?'<p class="omgekeerd"><strong>Let op:</strong> wie ‘voor verwerping’ stemde, wilde de tekst tegenhouden.</p>':'')+partySides(kleur)+'<p class="note"><span>Plenaire stemming van '+date(kleur.d)+(kleur.event[4].length>1?', over de '+esc(kleur.event[4][0][0].toLowerCase()):'')+'.</span> <a href="#'+r.id+'/stemming" data-stuk="stemming">Bekijk de zetels en alle namen</a></p>':''],
   ['traject','Het hele traject',0,traject(b,x)]]],
  ['beslissing','Beslissing',[
   ['stemming',plenair.length>1?'Plenaire stemmingen':'Plenaire stemming',plenair.length>1?plenair.length:0,plenair.slice().sort((a,c)=>Number(c===hoofd)-Number(a===hoofd)).map((d,i)=>stemDeel(d,b,x,!i)).join('')],
   ['commissiestemming',comm.length>1?'Commissiestemmingen':'Commissiestemming',comm.length>1?comm.length:0,comm.length<3?comm.map(d=>stemDeel(d,b,x,true)).join(''):commissieStemmen(b,comm)],
   ['amendementstemming','Stemmingen over amendementen',stemAm.length,stemAm.length?amendLijst(stemAm):'']]],
  ['bespreking','Bespreking',[
   ['commissie',vergaderingen[0]===1?'Commissievergadering':'Commissievergaderingen',vergaderingen[0]>1?vergaderingen[0]:0,vergaderingen[1]],
   ['debat',debatten.length>1?'Plenaire debatten':'Plenair debat',wieSprak(debatten)&&plenty(wieSprak(debatten),'spreker','sprekers'),b.level===2?(debatten.length?vlaamsDebat(debatten):''):debatten.map(d=>debat(b,d)).join('')],
   ['amendementen','Amendementen',amend.length,amend.length?amendDeel(b,x,amend):''],
   ['advies','Adviezen en hoorzittingen',raad.length,raad.length?'<ul class="stukken">'+raad.map(d=>'<li><div><b>'+docKinds[d[1]][0]+'</b><small>'+date(d[2])+'</small></div>'+external(docUrl(b,d[0]),'Lees de pdf')+'</li>').join('')+'</ul>':'']]],
  ['nadien','Nadien en bronnen',[
   ['geenwet',...uitlegGeenWet(b)],
   ['staatsblad','Belgisch Staatsblad',0,geenWet(b)?'':b.gazette?staatsblad(b,x):stand==='aangenomen'?'<p>De tekst is aangenomen. Onze bron vermeldt nog geen publicatie. Een nieuwe wet of een nieuw decreet geldt normaal pas na publicatie.</p>':''],
   ['europa','Europese regels',eu.length,eu.length?euRegelDeel(eu):''],
   ['documenten','Documenten',b.docs.length,docList(b)],
   ['verwant','Verwante dossiers',fam.length,fam.length?'<div class="rows">'+fam.map(f=>f.r?billRow(f.r,stageTag(stageOf(f.r)),f.reden+(leadText(f.r)?' · door '+leadText(f.r):'')):'<p>'+external('https://www.dekamer.be/flwb/html/56/N/'+f.id+'.html','Gekoppeld dossier '+f.id)+'</p>').join('')+'</div>':''],
   ['vragen','Vragen over dit onderwerp',vragen.length,vragen.length?vragenLijst(vragen)+'<p class="note">Gezocht met de woorden uit de titel en de trefwoorden van dit dossier.</p>':''],
   ['bronnen','Bronnen',0,'<p>Plenair.be bundelt hier wat de dossierfiche, de verslagen en de stemtabellen over dit dossier vermelden. De bron heeft altijd voorrang.</p><p>'+external(b.link,b.level===1?'Dossierfiche van de Kamer':'Fiche van het Vlaams Parlement')+'</p><p><a href="#over-tellen">Hoe tellen we?</a></p>']]]
 ]);
}
// Eén stemming over de hele tekst: cijfers, zetels, namen, video en verslag.
function stemDeel(d,b,x,open){
 const e=d.event,namen=indexData.ballots[d.id],kop=date(e[0])+' '+resultLabel(e[3])+(e[1]==='Commissie'&&e[2]?' <span class="muted">'+esc(e[2])+'</span>':'');
 const inhoud=(e[4].length?breakdown(e):'<p class="muted">De bron vermeldt geen stemcijfers.</p>')+(namen?voteHall(d)+rebelBox(d)+stemNamen(d):e[1]==='Plenair'&&e[4].length?'<p class="muted">Geen namen: de lijst in het verslag komt niet overeen met de totalen.</p>':'')+
 (e[1]==='Plenair'&&b.level===2&&x.s&&x.s[2]&&x.s[1].slice(0,10)===e[0]?videoMoment(x.s,'De stemming'):e[1]==='Plenair'?videoBlok(d,e):'')+(e[5]?'<p>'+external(e[5],e[1]==='Plenair'?(e[6]?e[6]+' in het verslag':'Lees het verslag'):'Verslag van de commissie (pdf)')+'</p>':'');
 return open?'<div class="stemdeel"><p class="by">'+kop+'</p>'+inhoud+'</div>':'<details class="stemdeel"><summary>'+kop+(e[4][0]?' <small>'+cijferzin(e[4][0])+'</small>':'')+'</summary>'+inhoud+'</details>';
}
function commissieStemmen(b,comm){
 return uitklap(comm.map(d=>{
  const e=d.event;
  return '<div><b>'+date(e[0])+'</b>'+(e[2]?'<small>'+e[2].split(' / ').map(n=>commissieLink(b.level,n)).join(', ')+'</small>':'')+e[4].map(t=>'<small>'+(t[0]?esc(t[0])+': ':'')+cijferzin(t)+'</small>').join('')+'</div><span class="knoppen">'+(e[5]?external(e[5],'Verslag (pdf)'):'')+resultLabel(e[3])+'</span>';
 }),5,'stukken','stemmingen');
}
function stemNamen(r){
 const lijsten=indexData.ballots[r.id];
 return '<details class="names"><summary>Hoe stemden de leden?</summary><p>Leden uit de ledenlijst van @@ledenlijst@@ die we aan het stemverslag konden koppelen, met hun fractie van vandaag.</p>'+lijsten.map((line,k)=>(lijsten.length>1?'<h4>'+esc(r.event[4][k][0]||'Plenaire stemming')+'</h4>':'')+['J','N','O'].map(c=>{
  const list=electorate.filter(m=>line[m.i]===c);
  return list.length?'<details><summary>'+sideNames(r.event[4][k])[c]+' ('+list.length+')</summary><div class="naamkolom">'+list.map(m=>'<div class="stat"><button class="namelink" data-who="'+m.i+'">'+esc(m.name)+'</button>'+partyLabel(m)+'</div>').join('')+'</div></details>':'';
 }).join('')).join('')+'</details>';
}
// De opname begint soms een kwartier vroeger dan de vergadering. We springen daarom naar een moment voor het punt en zeggen hoe laat het begon.
const ytLink=(yt,sec)=>'https://www.youtube.com/watch?v='+yt+(sec>60?'&amp;t='+sec+'s':'');
const videoMoment=([,tijd,yt,sec],wat)=>'<div class="videoblok"><a class="button video" target="_blank" rel="noopener noreferrer" href="'+ytLink(yt,sec)+'">'+icon('play')+'<span>Video van deze vergadering</span></a><p>'+wat+' begon om '+klok(tijd)+'. De video springt naar een moment daarvoor: spoel zo nodig nog wat vooruit.</p></div>';

/* ---------- Het hele traject ---------- */
const FASE={start:'Tekst',commissie:'Commissie',plenair:'Plenair',raad:'Raad',na:'Nadien'};
function traject(b,x){
 const rij=[],zet=(d,orde,fase,kop,uitleg='',link='',klein=false)=>{const v={d,orde,fase,kop,uitleg,link,klein,dagen:[d]};rij.push(v);return v};
 const pdf=(d,t)=>external(docUrl(b,d[0]),t),tekst=b.docs.find(d=>d[1]===0),info=new Map((x.t||[]).map(t=>[t[0],t]));
 zet(b.start,0,'start',kindShort(b)+' ingediend',leadText(b)?'Door '+esc(leadText(b)):'',tekst?pdf(tekst,'Lees de tekst'):'');
 for(const d of b.docs){
  const t=info.get(d[0]),wie=t?.[1].length?'Van '+esc(t[1][0][0])+(t[1].length>1?' en '+(t[1].length-1)+(t[1].length===2?' ander':' anderen'):''):t?.[3]?plenty(t[3],'amendement','amendementen'):'';
  const soort={1:[1,'start','Advies van de Raad van State'],2:[1,'start','Advies'],7:[2,'commissie','Hoorzitting'],3:[3,t?.[2]==='na het verslag'?'plenair':'commissie','Amendementen'],4:[5,'commissie','Verslag van de commissie'],5:[5,'commissie','Tekst van de commissie'],6:[8,'plenair','Aangenomen tekst']}[d[1]];
  if(soort)zet(d[2],...soort,d[1]===3?wie:'',pdf(d,'Lees de pdf'),![1,2,7].includes(d[1]));
 }
 let open=null;
 for(const e of b.events){
  const plen=e[1]==='Plenair',zaal=esc(e[2]||''),t=e[4][0];
  if(decided(e)||e[3]==='Zonder voorwerp'){
   const kop=e[3]==='Zonder voorwerp'?'Zonder voorwerp verklaard':(e[3]==='Aangenomen'?(plen?'Aangenomen in de plenaire vergadering':'Goedgekeurd in de commissie'):'Verworpen in de '+(plen?'plenaire vergadering':'commissie'));
   const v=zet(e[0],plen?7:4,plen?'plenair':'commissie',kop,[zaal,t?cijferzin(t):''].filter(Boolean).join(' · '),e[5]?external(e[5],plen?'Lees het verslag':e[6]||'Lees het verslag'):'');
   v.goed=e[3]==='Aangenomen';v.slecht=e[3]==='Verworpen';open=null;continue;
  }
  if(!plen&&b.events.some(o=>o!==e&&decided(o)&&o[0]===e[0]&&o[1]===e[1]&&o[2]===e[2]))continue;
  if(plen)open=null;
  else if(open){if(!open.dagen.includes(e[0]))open.dagen.push(e[0]);e[2].split(' / ').forEach(n=>n&&open.zalen.add(n));continue}
  const d=plen?(x.d||[]).find(d=>d[1].slice(0,10)===e[0]):null;
  const v=zet(e[0],plen?6:3.5,plen?'plenair':'commissie',plen?'Debat in de plenaire vergadering':'Besproken in de commissie',plen?(d&&wieSprak([d])?plenty(wieSprak([d]),'spreker','sprekers'):''):zaal,d?.[4].length?'<a class="source" href="#'+b.id+'/debat" data-stuk="debat"><span>Wie sprak er?</span></a>':'');
  if(!plen){v.zalen=new Set(e[2].split(' / ').filter(Boolean));open=v}
 }
 const per=new Map();for(const v of x.v||[])per.set(v[0],(per.get(v[0])||0)+1);
 for(const [nr,n] of per){const d=indexData.pldates[nr];if(d)zet(d,6.5,'plenair','Stemmingen over amendementen',plenty(n,'amendement','amendementen')+', '+((x.v||[]).filter(v=>v[0]===nr&&v[6]).length||'geen enkel')+' aangenomen','<a class="source" href="#'+b.id+'/amendementstemming" data-stuk="amendementstemming"><span>Bekijk de uitslagen</span></a>')}
 for(const [d,t] of x.o||[])zet(d,2,/^Bekrachtigd/.test(t)?'na':/plenaire|Spoed|Urgentie/.test(t)?'plenair':'commissie',t);
 if(x.w)zet(x.w,9,'na','Ondertekend door de Koning','Dit is de wet van '+date(x.w));
 if(b.gazette)zet(b.gazette[0],10,'na','Gepubliceerd in het Belgisch Staatsblad','',staatsbladLink(b)).goed=true;
 for(const v of rij)if(v.zalen)v.uitleg=v.zalen.size>2?v.zalen.size+' commissies':esc(enSamen([...v.zalen]));
 return trajectLijst(rij);
}
// De stappen op volgorde. Kleine tussenstappen blijven verborgen als de lijst lang is.
function trajectLijst(rij){
 rij.sort((p,q)=>p.d.localeCompare(q.d)||p.orde-q.orde);
 const klein=rij.filter(v=>v.klein).length,verberg=rij.length>9&&klein>2;
 const dagen=v=>v.dagen.length>1?plenty(v.dagen.length,'vergaderdag','vergaderdagen')+', laatst op '+date(v.dagen.at(-1)):'';
 return '<ol class="traject'+(verberg?' kort':'')+'">'+rij.map(v=>'<li class="f-'+v.fase+(v.klein?' klein':'')+(v.goed?' goed':v.slecht?' slecht':'')+'"><time datetime="'+v.d+'">'+date(v.d)+'</time><div><span class="fase">'+FASE[v.fase]+'</span><b>'+v.kop+'</b>'+([v.uitleg,dagen(v)].filter(Boolean).map(t=>'<small>'+t+'</small>').join(''))+v.link+'</div></li>').join('')+'</ol>'+(verberg?'<button type="button" class="button wide" id="trajectAlles" aria-expanded="false">Toon ook de tussenstappen en documenten</button>':'');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('#trajectAlles');if(!b)return;
 const kort=b.previousElementSibling.classList.toggle('kort');b.setAttribute('aria-expanded',String(!kort));
 b.textContent=kort?'Toon ook de tussenstappen en documenten':'Toon alleen de hoofdstappen';
});

/* ---------- Commissie, debat en amendementen ---------- */
function commissieDeel(b,x){
 const verslag=(x.r||[]).length?'<div class="by"><b>'+(x.r.length>1?'Verslaggevers':'Verslaggever')+'</b> <span>'+namenlijst(b.level,[...new Map(x.r.map(v=>[v[0],v])).values()])+'</span></div>':'';
 if(b.level===2&&x.c?.length){
  const lijst=x.c.slice().sort((p,q)=>q[1].localeCompare(p[1])).map(([id,tijd,naam,voorzitter,yt,pdf,soort])=>'<div><b>'+date(tijd.slice(0,10))+' om '+klok(tijd)+'</b><small>'+commissieLink(2,naam)+(voorzitter?' · voorzitter '+memberLink(2,voorzitter):'')+'</small>'+(soort?'<small>'+esc(soort)+'</small>':'')+'</div><span class="knoppen">'+(yt?'<a class="videolink" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+yt+'">'+icon('play')+'Video</a>':'')+external(pdf?'https://docs.vlaamsparlement.be/files/pfile?id='+pdf:'https://www.vlaamsparlement.be/nl/parlementair-werk/commissies/commissievergaderingen/'+id,pdf?'Verslag (pdf)':'Agenda')+'</span>');
  return [x.c.length,verslag+uitklap(lijst,5,'stukken','vergaderingen')];
 }
 const dagen=new Map();
 for(const e of b.events)if(e[1]==='Commissie'){const k=e[0]+'|'+e[2];if(!dagen.has(k)||decided(e)||e[3]==='Zonder voorwerp')dagen.set(k,e)}
 if(!dagen.size&&!verslag)return [0,''];
 const stukken=b.docs.filter(d=>d[1]===4);
 const lijst=[...dagen.values()].reverse().map(e=>'<div><b>'+date(e[0])+'</b><small>'+(e[2]?commissieLink(b.level,e[2].split(' / ')[0])+(e[2].includes(' / ')?' en '+e[2].split(' / ').slice(1).map(n=>commissieLink(b.level,n)).join(', '):''):'')+'</small></div><span class="knoppen">'+(decided(e)||e[3]==='Zonder voorwerp'?resultLabel(e[3]):'<strong class="status">Besproken</strong>')+'</span>');
 return [dagen.size,verslag+(lijst.length?uitklap(lijst,5,'stukken','vergaderdagen'):'')+(stukken.length?'<p><b>'+(stukken.length>1?'Verslagen':'Verslag')+'</b> '+stukken.map(d=>external(docUrl(b,d[0]),date(d[2]))).join(' ')+'</p>':'')];
}
// Het Vlaams Parlement geeft de sprekers voor het hele dossier, niet per vergadering.
function vlaamsDebat(ds){
 const wie=ds.at(-1)[4];
 return uitklap(ds.slice().reverse().map(([id,uur,yt,sec])=>'<div><b>'+date(uur.slice(0,10))+' om '+klok(uur)+'</b><small>Plenaire vergadering</small></div><span class="knoppen">'+(yt?'<a class="videolink" target="_blank" rel="noopener noreferrer" href="'+ytLink(yt,sec)+'">'+icon('play')+'Video</a>':'')+external('https://www.vlaamsparlement.be/nl/parlementair-werk/plenaire-vergaderingen/'+id,'Vergadering en verslag')+'</span>'),5,'stukken','vergaderingen')+
 (ds.some(d=>d[2])?'<p class="note">De video springt naar een moment voor dit agendapunt: spoel zo nodig nog wat vooruit.</p>':'')+
 (wie.length?'<h4>Sprekers</h4>'+uitklap(wie.map(s=>spreker(2,s)),12,'sprekers los','sprekers'):'');
}
function debat(b,d){
 const [nr,tijd,punt,artikelen,sprekers,samen]=d;
 const andere=(samen||[]).map(k=>lookup.get(k)).filter(Boolean);
 const samenTekst=andere.length?'<p class="muted">Samen besproken met '+andere.map(r=>internLink(r.id,esc(shortTitle(r)))).join(', ')+'.</p>':'';
 const url='https://www.dekamer.be/doc/PCRI/html/56/ip'+nr+'x.html',top=Math.max(...sprekers.map(s=>s[4]),1),som=sprekers.reduce((n,s)=>n+s[4],0);
 const lijst=sprekers.map(s=>'<div class="spreker"><span>'+spreker(1,s)+'</span><small>'+plenty(s[2],'keer','keer')+' aan het woord</small><span class="track" aria-hidden="true"><span class="fill" style="width:'+Math.max(2,100*s[4]/top)+'%"></span></span><a class="lees" target="_blank" rel="noopener noreferrer" href="'+url+'#:~:text='+s[3]+'" aria-label="Lees '+esc(s[0])+' in het verslag">'+icon('out')+'</a></div>');
 return '<div class="debat"><p class="by">'+date(tijd)+' · vergadering '+Number(nr)+' · agendapunt '+Number(punt)+(artikelen?' · '+plenty(artikelen,'artikel','artikelen'):'')+'</p>'+samenTekst+
 (sprekers.length?'<p class="muted">De balk toont hoeveel woorden iemand sprak. Samen ongeveer '+num(Math.round(som/100)*100||som)+' woorden.</p>'+uitklap(lijst,8,'sprekers','sprekers'):'<p>Niemand vroeg het woord.</p>')+
 '<p>'+external(url+(sprekers.length?'#:~:text='+sprekers[0][3]:''),'Lees het debat in het verslag')+'</p>'+videoBlok({level:1,id:'S'+b.id+'-0'},[tijd,'Plenair','','',[],url,''])+'</div>';
}
function spreker(lev,s){
 const min=s[1]==='Minister',vs=s[1]==='Verslaggever',m=!min&&findMember(lev,s[0]);
 const p=min||vs?(m?m.party:''):s[1];
 return (min?ministerLink(lev,s[0]):memberLink(lev,s[0]))+(min||vs?' <small class="rol">'+(min?'minister':'verslaggever')+'</small>':'')+(p?' '+partyLabel({party:p}):'');
}
function amendDeel(b,x,docs){
 const info=new Map((x.t||[]).map(t=>[t[0],t]));
 const lijst=docs.slice().reverse().map(d=>{
  const t=info.get(d[0]);
  return '<div><b>'+date(d[2])+(t?.[2]?' <span class="muted">'+t[2]+'</span>':'')+'</b>'+(t?.[3]?'<small>'+plenty(t[3],'amendement','amendementen')+'</small>':'')+(t?.[1].length?'<small>'+namenlijst(b.level,t[1],4)+'</small>':'')+'</div>'+external(docUrl(b,d[0]),'Lees de pdf');
 });
 return '<p class="muted">Een amendement is een voorstel om de tekst te wijzigen. Eén document kan er meerdere bevatten.</p>'+uitklap(lijst,5,'stukken','documenten');
}
// Amendementen met dezelfde uitslag werden samen gestemd: die staan op één rij.
function amendStemmen(x){
 const per=new Map();
 for(const v of x.v||[]){
  const k=v[0]+'-'+v[1],m=v[2].match(/^amendement nr\. (\d+) van (.+?)( cs)?(?= op | tot |$)/);
  if(!per.has(k))per.set(k,{v,wie:new Map(),los:[]});
  const y=per.get(k);
  if(m){const w=m[2]+(m[3]?' en anderen':'');if(!y.wie.has(w))y.wie.set(w,[]);y.wie.get(w).push(+m[1])}else y.los.push(v[2]);
 }
 return [...per.values()];
}
function nummers(ns){
 ns=[...new Set(ns)].sort((a,b)=>a-b);const out=[];
 for(let i=0;i<ns.length;){let j=i;while(ns[j+1]===ns[j]+1)j++;out.push(j-i>1?ns[i]+' tot '+ns[j]:ns.slice(i,j+1).join(', '));i=j+1}
 return (ns.length>1?'Nrs. ':'Nr. ')+out.join(', ');
}
function amendLijst(list){
 const fracties=(v,i)=>v[7].filter(p=>p[i]>0&&p[i]>=Math.max(p[1],p[2],p[3])).sort((a,b)=>b[i]-a[i]).map(p=>'<span class="fraction"><i style="background:'+kleurVan(p[0])+'"></i>'+esc(p[0])+'</span>').join('');
 return '<p class="muted">Voor de eindstemming stemt de Kamer over de ingediende wijzigingen. Soms geldt één stemming voor meerdere amendementen.</p>'+uitklap(list.map(({v,wie,los})=>'<div><b>'+[...[...wie].map(([w,ns])=>nummers(ns)+' <span class="muted">van '+esc(w)+'</span>'),...los.map(esc)].join('<br>')+'</b><small>'+cijferzin(['',v[3],v[4],v[5]])+'</small>'+(fracties(v,1)?'<small class="steun"><span>Voor:</span> '+fracties(v,1)+'</small>':'')+'</div><span class="knoppen">'+resultLabel(v[6]?'Aangenomen':'Verworpen')+'</span>'),6,'stukken','stemmingen');
}
const staatsbladLink=b=>external(b.gazette[1]?'https://www.ejustice.just.fgov.be/cgi/api2.pl?lg=nl&amp;pd='+b.gazette[0]+'&amp;numac='+b.gazette[1]:'https://www.ejustice.just.fgov.be/cgi/summary.pl?language=nl&amp;sum_date='+b.gazette[0],b.gazette[1]?'Lees de tekst in het Staatsblad':'Staatsblad van die dag');
const staatsblad=(b,x)=>'<p>'+(x.w?'De wet van '+date(x.w)+' verscheen':'De tekst verscheen')+' op '+date(b.gazette[0])+' in het Belgisch Staatsblad. In de tekst staat vanaf wanneer hij geldt.</p><p>'+staatsbladLink(b)+'</p>';

/* ---------- Europese regels waar een Belgische tekst naar verwijst ---------- */
function euRegels(b){
 const uit=new Map(),re=/\b(Richtlijn|Verordening|Kaderbesluit)(?:en)?\s+(?:\((EU|EG|EEG|Euratom)(?:,\s*Euratom)?\)\s*)?(nr\.?\s*)?(\d{2,4})\/(\d{1,4})(?:\/(EU|EG|EEG|JBZ|Euratom))?/gi;
 for(const m of (b.title+' '+(summaries[b.id]||'')).matchAll(re)){
  let jaar=m[3]?m[5]:m[4],nr=m[3]?m[4]:m[5];
  // Tot 2014 stond het nummer van een verordening voor het jaartal.
  if(!m[3]&&!m[6]&&/^verordening$/i.test(m[1])&&+m[5]>1957&&+m[5]<2015)[jaar,nr]=[m[5],m[4]];
  if(jaar.length===2)jaar='19'+jaar;
  if(+jaar<1957||+jaar>2100)continue;
  const soort=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase(),celex='3'+jaar+{Richtlijn:'L',Verordening:'R',Kaderbesluit:'F'}[soort]+nr.padStart(4,'0');
  if(!EU_BIJZAAK.has(celex)&&!uit.has(celex))uit.set(celex,{celex,soort,naam:euRegelNaam(soort,m[0].replace(/^\S+\s+/,'').replace(/\s+/g,' '))});
 }
 return [...uit.values()];
}
// Staat enkel als gewijzigde tekst in de titel van de AI-verordening.
const EU_BIJZAAK=new Set(['32008R0300','32014L0090']);
const EU_REGELSOORT={Richtlijn:['Richtlijn','Directive','Richtlinie','Directive'],Verordening:['Verordening','Règlement','Verordnung','Regulation'],Kaderbesluit:['Kaderbesluit','Décision-cadre','Rahmenbeschluss','Framework Decision']};
const EU_AFKORTING={EU:['EU','UE','EU','EU'],EG:['EG','CE','EG','EC'],EEG:['EEG','CEE','EWG','EEC'],JBZ:['JBZ','JAI','JI','JHA']};
const euRegelNaam=(soort,rest)=>EU_REGELSOORT[soort][taalNr]+' '+rest.replace(/\b(EU|EEG|EG|JBZ)\b/g,c=>EU_AFKORTING[c][taalNr]).replace(/(^|\) )nr\.?\s*/,(m,v)=>v+['nr. ','n° ','Nr. ','No '][taalNr]);
const euRegelAdres=x=>'https://eur-lex.europa.eu/legal-content/'+taal.toUpperCase()+'/TXT/?uri=celex:'+x.celex;
const euOnderwerp=x=>EU_REGEL[x.celex]?T4(EU_REGEL[x.celex]):'';
const euRegelLink=x=>external(euRegelAdres(x),x.naam)+(euOnderwerp(x)?' <span class="muted" lang="'+taal+'">'+euOnderwerp(x)+'</span>':'');
function euRegelDeel(list){
 const s=new Set(list.map(x=>x.soort));
 return '<p>De tekst verwijst naar Europese regels.'+(s.has('Richtlijn')?' Een richtlijn moet elk land omzetten in eigen wetten.':'')+(s.has('Verordening')?' Een verordening geldt rechtstreeks. Soms is toch een wet nodig om ze uit te voeren.':'')+'</p><ul class="linklijst">'+list.map(x=>'<li>'+euRegelLink(x)+'</li>').join('')+'</ul><p><a href="#europees">Meer over het Europees Parlement</a></p>';
}

/* ---------- Verwant: zelfde trefwoorden, zeldzame woorden wegen zwaarder ---------- */
const STOP=new Set('wijziging wijzigen gewijzigd betreffende betreft houdende diverse bepalingen bepaling artikel artikelen decreet decreten wetten wetsvoorstel wetsontwerp voorstel ontwerp federale federaal vlaamse vlaams belgische belgie regering minister tussen verschillende inzake sommige bepaalde welke worden wordt hebben omtrent binnen waarbij alsook kader gebied vanaf nieuwe zoals eerste tweede wetboek programmadecreet koninklijk besluit besluiten juli augustus september oktober november december januari februari maart april stand zaken gevolgen aanpak beleid vraag vragen situatie toekomst rapport impact betrekking tegen hervorming hervormingen maatregelen maatregel ontwikkeling bescherming onderzoek uitwerking gebruik verslag probleem problematiek problemen personen strijd organisatie opvolging evaluatie invoering werking verdere mogelijke aangekondigde vlaanderen'.split(' '));
const woorden=s=>[...new Set(norm(s).split(/[^a-z0-9]+/).filter(w=>w.length>4&&!STOP.has(w)&&!/^\d+$/.test(w)))];
const gewichten={};
function gewicht(soort){
 if(gewichten[soort])return gewichten[soort];
 const lijst=soort==='vragen'?entries:dossiers,m=new Map();
 for(const r of lijst){r.woorden=woorden((r.nl||r.titles).concat(r.words||[]).join(' '));for(const w of r.woorden)m.set(w,(m.get(w)||0)+1)}
 return gewichten[soort]={lijst,m};
}
// Vergelijkt twee teksten op hun woorden: 0 is niets gemeen, 1 is gelijk. Minstens twee woorden moeten kloppen.
function gelijkaardig(tekst,soort,lev,niet,grens,max){
 const {lijst,m}=gewicht(soort),w=x=>Math.log(lijst.length/m.get(x)),zoek=new Set(woorden(tekst).filter(x=>m.has(x))),uit=[];
 const maat=ws=>Math.sqrt(ws.reduce((n,x)=>n+w(x)**2,0)),eigen=maat([...zoek]);
 for(const r of lijst){
  if(r.level!==lev||niet.has(r.id))continue;
  const samen=r.woorden.filter(x=>zoek.has(x));if(samen.length<2)continue;
  r.maat??=maat(r.woorden);
  const s=samen.reduce((n,x)=>n+w(x)**2,0)/eigen/r.maat;
  if(s>=grens)uit.push([s,r]);
 }
 return uit.sort((a,b)=>b[0]-a[0]||b[1].d.localeCompare(a[1].d)).slice(0,max).map(x=>x[1]);
}
function verwanteDossiers(b){
 const gekoppeld=(extra(b).g||[]).map(id=>({id,r:lookup.get(id),reden:'Gekoppeld dossier'})),niet=new Set([b.id,...gekoppeld.map(x=>x.id)]);
 return gekoppeld.concat(gelijkaardig(b.title+' '+b.words.join(' '),'dossiers',b.level,niet,.3,4).map(r=>({id:r.id,r,reden:'Zelfde onderwerp'})));
}
const vragenOver=b=>gelijkaardig(shortTitle(b)+' '+b.title+' '+b.words.join(' '),'vragen',b.level,new Set(),.3,5);
const vragenLijst=rs=>'<div class="rows">'+rs.map(r=>'<a href="#'+r.id+'" class="textlink" data-open="'+r.id+'">'+esc(shortTitle(r))+'<small>'+date(r.d)+' · '+askedBy(r)+' aan '+esc(r.to.join(', '))+'</small></a>').join('')+'</div>';

/* ---------- Vraag ---------- */
function vraagFiche(r){
 const vl=r.level===2,plen=r.type==='Plenair',nr=vl?'':r.id.slice(1).split('-')[0],zaal=!vl&&!plen?commissions[nr]||'':'',kop=headline(r);
 const vragers=r.ask.map((n,i)=>[n,partyName(r.parties[i]||'')]),eerste=r.ask[0],m=findMember(r.level,eerste),min=r.to[0];
 const video=r.video?external('https://www.youtube.com/watch?v='+r.video,'Bekijk de volledige vergadering'):plen&&!vl?external('https://www.dekamer.be/media/index.html?language=nl&amp;sid=56P'+nr.padStart(3,'0'),'Bekijk de volledige vergadering'):'';
 const kaart='<section class="box fichekaart" aria-label="Over deze vraag"><div class="standgrid"><div><h2 class="uitslag"><span>'+(r.ask.length>1?'Vragen van':'Vraag van')+'</span></h2><div class="groot">'+namenlijst(r.level,vragers,6)+'</div><h2 class="uitslag"><span>Gericht aan</span></h2><div class="groot">'+r.to.map(n=>ministerLink(r.level,n)).join(', ')+'</div></div>'+
 kern([['Datum',longDay(r.d)],['Vergadering',plen?'Plenaire vergadering':zaal?commissieLink(1,zaal):'Commissie'],[!vl&&r.refs?'Nummer':'',!vl&&r.refs?esc(r.refs.split(',').map(q=>q.replace(/^Q/,'')).join(', ')):''],['Officiële bron',vl?external(url(r,r.titles.indexOf(kop)),'Vraagfiche van het Vlaams Parlement'):external(url(r),'Vergaderverslag van de Kamer')],['Video',video]])+'</div>'+ficheActies(r)+'</section>';
 const zelfde=gelijkaardig(r.nl.join(' '),'vragen',r.level,new Set([r.id]),.36,6),wet=gelijkaardig(r.nl.join(' '),'dossiers',r.level,new Set(),.3,4);
 const van=(m?.qs||[]).filter(q=>q!==r).slice(0,5),aan=findMinister(r.level,min),anderen=(aan?.qs||[]).filter(q=>q!==r).slice(0,5);
 return ficheBlad(r,kaart,[
  ['vraag','De vraag',[
   ['onderwerpen',r.titles.length>1?'Samen besproken':'Onderwerp',r.titles.length>1?r.titles.length:0,r.titles.length>1?'<ol class="onderwerpen">'+r.titles.map((t,i)=>'<li>'+esc(t)+(vl?'<br>'+external(url(r,i),r.refs[i][1].join(', ')+' · vraagfiche'):'')+'</li>').join('')+'</ol>':'<p class="groot">'+esc(kop)+'</p><p class="muted">Het antwoord van de minister staat in het officiële verslag.</p>']]],
  ['verder','Verder lezen',[
   ['zelfde','Vragen over hetzelfde onderwerp',zelfde.length,zelfde.length?vragenLijst(zelfde):''],
   ['wetgeving','Wetgeving over dit onderwerp',wet.length,wet.length?'<div class="rows">'+wet.map(w=>billRow(w,stageTag(stageOf(w)))).join('')+'</div>':''],
   ['vanlid','Andere vragen van '+esc(eerste),0,van.length?vragenLijst(van)+'<p>'+'<button class="button" data-who="'+m.i+'">Bekijk het profiel '+icon('arrow')+'</button></p>':''],
   ['aanminister','Andere vragen aan '+esc(min||''),0,anderen.length?vragenLijst(anderen)+'<p><button class="button" data-minister="'+aan.key+'">Alle vragen aan deze minister '+icon('arrow')+'</button></p>':'']]]
 ]);
}

