// === Talen: Nederlands, Frans, Duits en Engels ===
// De code bouwt elke pagina in het Nederlands. Bij een andere taal vervangt dit blok de teksten nog voor de browser tekent.
// In het Nederlands doet het niets. De vertalingen staan in talen.txt en titels.txt. De build maakt er taal-fr.js, taal-de.js en taal-en.js van.
const TALEN=['nl','fr','de','en'],taalNr=Math.max(0,TALEN.indexOf(document.documentElement.dataset.taal)),taal=TALEN[taalNr];
const MAANDEN={
 nl:['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'],
 fr:['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],
 de:['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'],
 en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']};
const MAANDLANG={
 nl:['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'],
 fr:['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
 de:['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],
 en:['January','February','March','April','May','June','July','August','September','October','November','December']};
const DAGEN={
 nl:['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'],
 fr:['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],
 de:['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],
 en:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']};
const DAGKORT={nl:['zo','ma','di','wo','do','vr','za'],fr:['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'],de:['So','Mo','Di','Mi','Do','Fr','Sa'],en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat']};
const hoofdletter=s=>s&&s[0].toUpperCase()+s.slice(1);
// Een getal zoals 1.482 of 3,5 in de schrijfwijze van de taal.
const getalIn=s=>taal==='fr'?s.replace(/\.(?=\d{3})/g,'\u202f'):taal==='en'?s.replace(/\.(?=\d{3})/g,'\u0001').replace(/,/g,'.').replace(/\u0001/g,','):s;
const dag1=d=>taal==='de'?d+'.':taal==='fr'&&+d===1?'1er':d;
const kortDatum=(d,m,j)=>[dag1(d),MAANDEN[taal][m],j].filter(Boolean).join(' ');
const uurIn=(u,m,los)=>taal==='fr'?u+'h'+m:taal==='de'?u+'.'+m+(los?'':' Uhr'):u+':'+m;
const MK=MAANDEN.nl.join('|'),ML=MAANDLANG.nl.join('|'),DG=DAGEN.nl.join('|');
// Datums, uren en getallen worden eerst uit de zin gehaald, zodat één vertaling voor alle waarden geldt.
const WAARDE=new RegExp([
 '\\b('+DG+') (\\d{1,2}) ('+ML+')(?: (\\d{4}))?',      // donderdag 17 december 2026
 '\\b(\\d{1,2})–(\\d{1,2}) ('+MK+') (\\d{4})',            // 14–20 dec 2026
 '\\b(\\d{1,2}) ('+MK+')(?: (\\d{4}))?–(\\d{1,2}) ('+MK+') (\\d{4})', // 29 dec 2025–4 jan 2026
 '\\b(\\d{1,2}) ('+MK+') (\\d{4})',                       // 17 dec 2026
 '\\b(\\d{1,2}) ('+ML+')(?: (\\d{4}))?',                  // 17 december 2026
 '\\b('+ML+') (\\d{4})\\b',                               // december 2026
 '\\b(\\d{1,2})\\.(\\d{2}) uur',                          // 4.10 uur
 '\\bvan (\\d{1,2})\\.(\\d{2}) tot (\\d{1,2})\\.(\\d{2}) uur', // van 9.01 tot 10.08 uur
 '\\d+(?:[.,]\\d+)*'].join('|'),'gi');
const mk=m=>MAANDEN.nl.indexOf(m.toLowerCase()),ml=m=>MAANDLANG.nl.indexOf(m.toLowerCase());
function waarde(g){
 const [heel,wd,d1,m1,j1,a2,b2,m2,j2,a3,m3,j3,b3,n3,k3,d4,m4,j4,d5,m5,j5,m6,j6,u7,v7,u8,v8,x8,y8]=g;
 if(wd){const w=DAGEN[taal][DAGEN.nl.indexOf(wd.toLowerCase())],t=w+(taal==='de'?', ':' ')+dag1(d1)+' '+MAANDLANG[taal][ml(m1)]+(j1?' '+j1:'');return ['d',wd[0]!==wd[0].toLowerCase()?hoofdletter(t):t]}
 if(m2)return ['d',taal==='de'?a2+'.–'+kortDatum(b2,mk(m2),j2):a2+'–'+kortDatum(b2,mk(m2),j2)];
 if(m3)return ['d',kortDatum(a3,mk(m3),j3)+' – '+kortDatum(b3,mk(n3),k3)];
 if(m4)return ['d',kortDatum(d4,mk(m4),j4)];
 if(m5)return ['d',dag1(d5)+' '+MAANDLANG[taal][ml(m5)]+(j5?' '+j5:'')];
 if(m6){const t=MAANDLANG[taal][ml(m6)]+' '+j6;return ['d',m6[0]!==m6[0].toLowerCase()?hoofdletter(t):t]}
 if(u7)return ['d',uurIn(u7,v7)];
 if(u8)return ['d',{fr:'de ',de:'von ',en:'from '}[taal]+uurIn(u8,v8,true)+{fr:' à ',de:' bis ',en:' to '}[taal]+uurIn(x8,y8)];
 return ['n',getalIn(heel)];
}
const VAK=0xE000,VAKKEN=/[\uE000-\uE0FF]/g,vakNr=c=>c.charCodeAt(0)-VAK;
// 'Nog 3 van 12' wordt 'Nog ␀ van ␁' met de waarden apart. Van elke waarde: soort, vertaling en de Nederlandse tekst.
function ontleed(s){
 const w=[],kaal=s.replace(WAARDE,(...g)=>{w.push([...waarde(g),g[0]]);return String.fromCharCode(VAK+w.length-1)});
 return {kaal,w,sleutel:kaal.replace(VAKKEN,c=>'{'+w[vakNr(c)][0]+'}'),n:w.filter(x=>x[0]==='n').map(x=>x[1]),d:w.filter(x=>x[0]==='d').map(x=>x[1])};
}
const heel=new Map(),woordpatronen=new Map(),losse=[],titelsIn=new Map(),blokken=new Map(),bronTekst=new Set(),eigenTekst=new Set();
const schoon=s=>s.replace(/\s+/g,' ').trim(),letterlijk=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
// De vertaling invullen: {n} {d} {x} {t} {p} op volgorde, of {n2} voor de tweede van die soort.
function vul(doel,per){
 const teller={};
 return doel.replace(/\{([ndxtp])(\d?)\}/g,(m,k,i)=>{const a=per[k]||[],n=i?+i-1:teller[k]=(teller[k]??-1)+1;return a[n]??''});
}
// Zoeken in een andere taal: 'Rente' of 'prison' vindt ook wat onder 'pensioen' of 'gevangenis' staat.
const zoekwoorden=new Map(),woordgroepen=[];
function laadZoekwoorden(lijst){
 for(const [nl,vert] of lijst)for(const v of vert.split(',').map(norm)){
  zoekwoorden.set(v,[...new Set([...zoekwoorden.get(v)||[],...nl.split(',').map(norm)])]);
  if(v.includes(' '))woordgroepen.push(new RegExp('(^|\\s)(-?)('+letterlijk(v)+'(?:e?[sn]|e)?)(?=\\s|$)'));
 }
 woordgroepen.sort((a,b)=>b.source.length-a.source.length);
}
// Ook in het enkelvoud of meervoud: 'prisons', 'Steuern'.
function inHetNederlands(w){
 const vormen=[w,w+'s',w+'e',w+'n',w+'en'];
 for(const n of [1,2])if(w.length-n>3&&/^(s|e|n|x|es|en|er|se)$/.test(w.slice(-n)))vormen.push(w.slice(0,-n));
 const v=vormen.find(v=>zoekwoorden.has(v)),a=v?zoekwoorden.get(v).filter(x=>x!==w):[];return a.length?a:null;
}
const ookGezocht=words=>{const l=[...new Set(words.filter(t=>!t.not).flatMap(t=>t.ook||[]))];return l.length?'<p class="note">Ook gezocht in het Nederlands: '+esc(l.join(', '))+'.</p>':''};
function laadWoorden(woorden,titels){
 if(!taalNr)return;
 const rij=(a,b)=>a.forEach((s,i)=>heel.set(s,b[i]));rij(MAANDEN.nl,MAANDEN[taal]);rij(DAGKORT.nl,DAGKORT[taal]);
 for(const [nl,uit] of woorden){
  if(/<\d/.test(nl)){blokken.set(nl,uit);continue}
  if(!/\{[xtp]\}/.test(nl)){heel.set(nl,uit);continue}
  const soorten=[],bron='^'+nl.split(/(\{[ndxtp]\})/).map(d=>{const k=d.match(/^\{([ndxtp])\}$/)?.[1];if(!k)return letterlijk(d);soorten.push(k);return k==='n'||k==='d'?'([\uE000-\uE0FF])':'(.+?)'}).join('')+'$';
  const p={re:new RegExp(bron,'s'),soorten,uit},eerste=nl.match(/^[^\s{]+(?=\s)/)?.[0];
  if(eerste)(woordpatronen.get(eerste)||woordpatronen.set(eerste,[]).get(eerste)).push(p);else losse.push(p);
 }
 for(const [nl,uit] of titels)titelsIn.set(nl,uit);
}
// 'Aangenomen' staat ook als 'aangenomen' in de lijst, en 'Bron:' als 'Bron'.
function vind(s){
 const v=heel.get(s);if(v!=null)return v;
 const klein=s[0].toLowerCase()+s.slice(1);
 if(klein!==s&&heel.has(klein))return hoofdletter(heel.get(klein));
 const m=s.match(/^(.+)([.:,;])$/s),w=m&&(heel.get(m[1])??(heel.has(m[1][0].toLowerCase()+m[1].slice(1))?hoofdletter(heel.get(m[1][0].toLowerCase()+m[1].slice(1))):null));
 return w==null||/[.!?]$/.test(w)?null:w+(taal==='fr'&&/[:;]/.test(m[2])?'\u00a0':'')+m[2];
}
// Eén stuk tekst vertalen. Geeft null als er geen vertaling is: dan blijft de tekst zoals de bron hem schrijft.
function vertaal(tekst,diep=0){
 const s=schoon(tekst);if(!s||!taalNr)return null;
 // Een los puntje aan het begin of einde hoort bij de opmaak.
 const rand=s.match(/^(· )?(.+?)( ·)?$/s);if(rand&&(rand[1]||rand[3])){const v=vertaal(rand[2],diep);return v==null?null:(rand[1]||'')+v+(rand[3]||'')}
 const vast=vind(s)??titelsIn.get(s);if(vast!=null)return vast;
 const o=ontleed(s),terug=t=>t.replace(VAKKEN,c=>o.w[vakNr(c)][1]);
 // Alleen cijfers: het procentteken en het euroteken staan in elke taal op hun eigen plaats.
 if(!/\p{L}/u.test(o.kaal)){const t=terug(o.kaal);return !o.w.length?null:taal==='en'?t.replace(/^€ (\S+)$/,'€$1'):t.replace(/(\d)%/g,'$1\u202f%').replace(/^€ (\S+)$/,'$1\u00a0€')}
 const direct=vind(o.sleutel);if(direct!=null)return vul(direct,o);
 if(bronTekst.has(s)||eigenTekst.has(s)){
  // Twee commissies samen of twee agendapunten: alleen vertalen als elk deel gekend is.
  const v=s.includes(' / ')?s.split(' / ').map(vind):[null];return v.every(Boolean)?v.join(' / '):null;
 }
 if(diep>4)return null;
 const past=lijst=>{for(const p of lijst){
  const m=o.kaal.match(p.re);if(!m)continue;
  const w={n:[],d:[],x:[],t:[],p:[]};
  // De Nederlandse tekst van elk stuk, met zijn eigen datums en getallen terug op hun plaats.
  const stuk=p.soorten.map((k,i)=>[k,'nd'.includes(k)?o.w[vakNr(m[i+1])]:m[i+1].replace(VAKKEN,c=>o.w[vakNr(c)][2])]);
  if(stuk.some(([k,s])=>'nd'.includes(k)?s[0]!==k:k==='p'&&!uitBron(s)))continue;
  for(const [k,s] of stuk){
   if('nd'.includes(k)){w[k].push(s[1]);continue}
   const v=k==='t'?vertaal(s,diep+1):titelsIn.get(s);if(k==='t'&&v==null)mis(s);
   w[k].push(v??s);
  }
  return vul(p.uit,w);
 }return null};
 const eigen=past(woordpatronen.get(o.kaal.match(/^\S+/)[0])||[]);if(eigen!=null)return eigen;
 // Een opsomming met punten of schuine strepen ertussen: elk deel apart.
 for(const los of [' · ',' / ']){
  const punt=s.split(los);if(punt.length<2)continue;
  let raak=false;const uit=punt.map(d=>{const v=vertaal(d,diep+1);if(v!=null)raak=true;else mis(d);return v??d});return raak?uit.join(los):null;
 }
 // 'Vlaams Belang 31, PVDA 9.': een rij namen met een getal.
 const rij=o.kaal.replace(/\.$/,'').split(', ');
 if(rij.length>1&&rij.every(d=>/^[^\uE000-\uE0FF]+ [\uE000-\uE0FF]$/.test(d)))return terug(rij.map(d=>(vertaal(d.slice(0,-2),diep+1)??d.slice(0,-2))+d.slice(-2)).join(', '))+(o.kaal.endsWith('.')?'.':'');
 return past(losse);
}
// ---- De pagina bijwerken
const OVER='script,style,noscript,textarea,kbd,code,canvas,[lang]:not(html):not([data-auto])',gezet=new WeakMap(),gemist=new Map();
if(taalNr){window.__gemist=gemist;if(window.__blokken)window.__bron=bronTekst}
const INLINE=new Set(['A','B','STRONG','EM','I','SMALL','SPAN','BUTTON','KBD','U','TIME','BR']);
// Namen, partijen en titels uit een bron, ook als er meerdere in één tekst staan: 'An Peeters, Partij'.
const kent=t=>bronTekst.has(t)||eigenTekst.has(t)||bronTekst.has(t.replace(/^[,;:.\s]+|[,;:.\s]+$/g,'')),uitBron=t=>kent(t)||t.split(/ · |, | \(|\)|\/| \+ |^\(/).every(d=>!/\p{Ll}{2}/u.test(d)||kent(d));
function mis(s,el){const t=schoon(s);if(/\p{Ll}{2}/u.test(t)&&!uitBron(t))gemist.set(t,[ontleed(t).sleutel,el?el.tagName+'.'+(el.className?.baseVal??el.className??''):gemist.get(t)?.[1]||''])}
function tekstknoop(n){
 const s=n.data;if(!/\S/.test(s)||gezet.get(n)===s)return;
 const el=n.parentElement;if(!el||el.closest(OVER))return;
 if(el.dataset.auto!=null){el.removeAttribute('lang');delete el.dataset.auto}
 const v=vertaal(s);
 if(v!=null)eigenTekst.add(schoon(v));
 if(v==null){
  // Tekst uit een Nederlandstalige bron: zeg dat ook aan de browser en aan een schermlezer.
  if(bronTekst.has(schoon(s))){if(el.childNodes.length===1){el.lang='nl';el.dataset.auto=''}}else mis(s,el);
  return;
 }
 if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.setAttribute('value',schoon(s));
 const nieuw=s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0];
 gezet.set(n,nieuw);if(nieuw!==s)n.data=nieuw;
}
const KENMERKEN=['aria-label','placeholder','title','alt','data-l','label'];
function kenmerken(el){
 for(const k of KENMERKEN){
  const s=el.getAttribute(k);if(!s||(gezet.get(el)||{})[k]===s||el.closest(OVER))continue;
  const v=vertaal(s);if(v==null){mis(s,{tagName:'@'+k,className:''});continue}
  gezet.set(el,{...gezet.get(el),[k]:v});if(v!==s)el.setAttribute(k,v);
 }
}
// Een zin met links of vette woorden erin vertalen we als geheel: de woordvolgorde verschilt per taal.
function blokSleutel(el){
 if(el.childNodes.length<2||!el.firstElementChild)return null;
 const delen=[];let nl='',los=false;
 for(const k of el.childNodes){
  if(k.nodeType===3){nl+=k.data;if(/\p{L}/u.test(k.data))los=true}
  else if(k.nodeType===1){if(!INLINE.has(k.tagName)||delen.length>9)return null;nl+='\u0001'+String.fromCharCode(0xE100+delen.length)+schoon(k.textContent)+'\u0001'+String.fromCharCode(0xE120+delen.length);delen.push(k)}
 }
 if(!los||!delen.length)return null;
 const o=ontleed(schoon(nl));
 return {o,delen,sleutel:o.sleutel.replace(/\u0001([\uE100-\uE1FF])/g,(m,c)=>{const n=c.charCodeAt(0)-0xE100;return n>=32?'</'+(n-32)+'>':'<'+n+'>'})};
}
function blok(el){
 if(el.closest(OVER))return;
 const b=blokSleutel(el);if(!b)return;
 const doel=blokken.get(b.sleutel);
 if(doel==null){if(window.__blokken)window.__blokken.set(b.sleutel,el.tagName+'.'+el.className);return}
 const nieuw=vul(doel,b.o).split(/(<\d>.*?<\/\d>)/s).filter(Boolean).map(d=>{
  const m=d.match(/^<(\d)>(.*?)<\/\d>$/s);
  if(!m){const t=document.createTextNode(d);gezet.set(t,d);return t}
  const k=b.delen[+m[1]],w=document.createTreeWalker(k,NodeFilter.SHOW_TEXT);let t=w.nextNode();
  while(t&&!/\S/.test(t.data))t=w.nextNode();
  if(t&&m[2]!=='='){t.data=m[2];gezet.set(t,m[2]);let r;while((r=w.nextNode()))if(/\S/.test(r.data)){r.data='';gezet.set(r,'')}}
  return k;
 });
 el.replaceChildren(...nieuw);
}
function vertaalBoom(wortel){
 if(wortel.nodeType===3){tekstknoop(wortel);return}
 if(wortel.nodeType!==1||wortel.closest(OVER))return;
 const alles=[wortel,...wortel.querySelectorAll('*')];
 for(const el of alles)if(el.namespaceURI==='http://www.w3.org/1999/xhtml')blok(el);
 for(const el of alles)kenmerken(el);
 const w=document.createTreeWalker(wortel,NodeFilter.SHOW_TEXT),lijst=[];let n;while((n=w.nextNode()))lijst.push(n);
 lijst.forEach(tekstknoop);
}
const kijker=taalNr?new MutationObserver(verwerk):null;
function verwerk(records){
 const nieuw=new Set(),ouders=new Set();
 for(const r of records){
  if(r.type==='childList'){r.addedNodes.forEach(n=>nieuw.add(n));if(r.addedNodes.length)ouders.add(r.target)}
  else if(r.type==='characterData')tekstknoop(r.target);
  else kenmerken(r.target);
 }
 for(const n of ouders)if(n.isConnected&&n!==document.body)blok(n);
 for(const n of nieuw)if(n.isConnected)vertaalBoom(n);
 kijker.takeRecords(); // onze eigen wijzigingen tellen niet mee
}
// Teksten die uit een bron komen, vertalen we niet. Bestaat er een Franse titel in de bron, dan gebruiken we die.
function kenBron(){
 if(!taalNr)return;
 const bron=(...a)=>a.forEach(s=>s&&bronTekst.add(schoon(String(s)))),eigen=s=>s&&eigenTekst.add(schoon(s));
 for(const r of entries){r.titles.forEach(t=>(t===r.nl[r.titles.indexOf(t)]?bron:eigen)(t));r.ask.forEach(t=>bron(t));r.to.forEach(t=>bron(t));r.parties.forEach(t=>bron(t,partyName(t)))}
 for(const r of dossiers){
  const kort=shortTitle(r),fr=taal==='fr'&&meer[r.id]?.f,eigenKort=titelsIn.get(kort);
  bron(r.title,kort,kort.replace(/\.$/,''),r.no,...r.words);r.events.forEach(e=>String(e[2]||'').split(' / ').forEach(n=>bron(n)));
  if(fr){titelsIn.set(r.title,fr);if(!eigenKort)titelsIn.set(kort,fr)}
  const in_=eigenKort||fr;if(in_){r.text+=' '+norm(in_);titelsIn.set(kort.replace(/\.$/,''),in_)}
 }
 for(const d of decisions)if(d.level!==3){const b=lookup.get(billId(d)),t=titelsIn.get(shortTitle(b));if(t)d.text+=' '+norm(t);d.titles.forEach(t=>bron(t))}
 for(const m of electorate)bron(m.name,m.party,m.region);
 for(const m of indexData.meetings){bron(m[3]);m[4].forEach(a=>bron(agendaText(a)))}
 Object.values(commissions).forEach(n=>bron(n));
 for(const d of diary.values())bron(d.name);
 for(const x of EU.stemmingen)[x[2],x[3],x[16],x[17]].forEach(eigen);
 for(const p of EU.procs)p[3].forEach(eigen);
 for(const a of [EU.plaatsen,EU.debatten,Object.values(EU.organen)])for(const v of a){v.forEach(eigen);eigen(euKort1(v[taalNr]||v[3]))}
 Object.values(EU.mensen).forEach(m=>{eigen(m[0]);eigen(landNaam(m[1]))});
 for(const l of EU.leden)bron(l[1],l[2]);
 // Verslaggevers, sprekers en ministers uit de dossierfiches: alleen korte teksten, dus namen en partijen.
 const namen=o=>{if(typeof o==='string'){if(o.length<60)bron(o)}else if(o&&typeof o==='object')Object.values(o).forEach(namen)};
 Object.values(meer).forEach(m=>{['r','m','d','c'].forEach(k=>namen(m[k]));for(const v of m.v||[]){const n=String(v[2]).match(/^amendement nr\. \d+ van (.+?)( cs)?(?= op | tot |$)/);if(n)bron(n[1])}});
 for(const r of dossiers)if(!official(r))r.authors.split(' · ').forEach(a=>{const s=signer(r,a);bron(s.name,s.party)});
}
function startTalen(){
 if(!kijker)return;
 kenBron();vertaalBoom(document.body);
 kijker.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:KENMERKEN});
 document.documentElement.classList.remove('wacht');
}
// Voor teksten buiten de pagina zelf: de titel van het tabblad en de afbeelding die je downloadt.
const V=s=>{const v=vertaal(s);if(v==null)return s;eigenTekst.add(schoon(v));return v};
// 'Justitie en Mobiliteit': twee namen die zelf ook een 'en' kunnen hebben.
const enSamen=a=>{if(!taalNr)return a.join(' en ');const t=a.map(V).join(' '+V('en')+' ');eigenTekst.add(schoon(t));return t};
document.querySelectorAll('[data-taal]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.taal===taal)));
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-taal]');if(!b)return;
 if(b.dataset.taal===taal)return;
 try{localStorage.setItem('plenair-taal',b.dataset.taal)}catch{}
 onthoudPlek();
 const u=new URL(location.href);
 // Staat de taal in het adres, of mag de browser niets onthouden, dan gaat de keuze via het adres.
 let bewaard=false;try{bewaard=localStorage.getItem('plenair-taal')===b.dataset.taal}catch{}
 if(bewaard)u.searchParams.delete('taal');else u.searchParams.set('taal',b.dataset.taal);
 if(u.href!==location.href)history.replaceState(history.state,'',u);
 location.reload();
});
