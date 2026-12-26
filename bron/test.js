// Controle van de gebouwde site: node parlement/site/bron/test.js [map voor schermbeelden] [namen van proeven]
const path=require('path'),fs=require('fs'),zlib=require('zlib'),puppeteer=require('puppeteer-core'),quit=require('./sluiten');
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const proef=!!process.env.PLENAIR_PROEF; // korte proef van een nieuwe versie, vóór ze de vorige vervangt
const url='file:///'+path.resolve(__dirname,proef?'../uit/proef.html':'../uit/Plenair.html').replaceAll('\\','/');
const shots=process.argv[2];
const ok=(v,m)=>{if(!v)throw new Error(m)};
const sleep=n=>new Promise(r=>setTimeout(r,n));
const PATIENCE=90000; // op een drukke pc start een pagina soms traag
async function open(browser,hash,w=1400,h=1000,dark=false,taal=''){
 const ctx=await browser.createBrowserContext(),p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(PATIENCE);p.on('pageerror',e=>errors.push(e.message));
 await p.setViewport({width:w,height:h});
 await p.emulateMediaFeatures([{name:'prefers-color-scheme',value:dark?'dark':'light'}]);
 if(taal)await p.evaluateOnNewDocument(t=>{try{localStorage.setItem('plenair-taal',t)}catch{}},taal);
 await p.goto(url+hash);await Promise.race([p.waitForFunction(()=>!document.getElementById('loading')),(async()=>{while(!errors.length&&!p.isClosed())await sleep(100);throw new Error('start niet: '+errors[0])})()]);
 p.done=async()=>{ok(!errors.length,'JS-fout: '+errors.join(' | '));await ctx.close()};
 p.shot=async n=>{if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,n+'.png')})}};
 p.text=s=>p.$eval(s,e=>e.innerText);
 p.go=async(h,ms=200)=>{await p.evaluate(h=>{location.hash=h},h);await sleep(ms)};
 p.staat=()=>p.evaluate(()=>({hash:location.hash,fiche:!document.getElementById('fiche').hidden,kop:document.querySelector('.intro h1').textContent,y:Math.round(scrollY),focus:document.activeElement?.dataset?.open||document.activeElement?.tagName,page:document.body.dataset.page}));
 return p;
}
// De gegevens rechtstreeks uit de gebouwde pagina, om de cijfers los van de sitecode na te rekenen.
const blok=id=>JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL(url),'utf8').match(new RegExp('id="'+id+'">([^<]+)<'))[1],'base64')));
let stock,stockEU;
const data=()=>stock??=blok('payload'),europa=()=>stockEU??=blok('payload-europa');
// Dossiers die enkel op de site staan door gekozen.txt: ze tellen niet mee in het weekoverzicht, de ranglijst en 'Wie stemt met wie'.
const apart=id=>!!data()[5][id]?.k;
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const party=m=>({VB:'Vlaams Belang',ONAFH:'Onafhankelijke'})[m[2]]||m[2];
// Wat de meeste stemmende leden van elke fractie deden. Bij een gelijke stand is er geen standpunt.
function stands(count){
 const at={};
 for(const [p,x] of Object.entries(count)){const s=Object.entries(x).sort((a,b)=>b[1]-a[1]);if(s[0][1]>s[1][1])at[p]=s[0][0]}
 return at;
}
// Standpunt van elke fractie per plenaire stemming met namen. Bij Europa: van elke Belgische partij.
function blocs(lev){
 if(lev===3)return europa().stemmingen.map(x=>{
  const count={},E=europa();[...x[13]].forEach((c,i)=>{if('JNO'.includes(c)&&E.leden[i][2]!=='Onafhankelijke')(count[E.leden[i][2]]??={J:0,N:0,O:0})[c]++});
  return {key:'E'+x[0],id:'E'+x[0],vote:'E'+x[0],d:x[1].slice(0,10),at:stands(count),count,line:x[13]};
 });
 const [,laws,index]=data(),out=[];
 for(const [key,l,,,,,,events] of laws)if(l===lev)events.forEach((e,i)=>{
  const id='S'+key+'-'+i,line=index.ballots[id]?.[0];
  if(e[1]!=='Plenair'||!['Aangenomen','Verworpen'].includes(e[3])||!line)return;
  const count={};
  index.members.forEach((m,n)=>{if(m[0]===lev&&line[n]!=='-'&&party(m)!=='Onafhankelijke')(count[party(m)]??={J:0,N:0,O:0})[line[n]]++});
  out.push({key,id,vote:e[5]?e[5]+' '+e[6].match(/\d+/)[0]:id,d:e[0],flip:e[4][0]?.[0]==='Voorstel tot verwerping',at:stands(count),count,line});
 });
 return out;
}
// Eén stemming kan voor meerdere dossiers gelden: die telt één keer.
const single=votes=>[...new Map(votes.map(v=>[v.vote,v])).values()];
// Getallen naast een balk of label horen op één regel.
const broken=p=>p.$$eval('.row>b:not(.topic b),.stat>b,.topic .row strong,.minister>b,.partylist b,.eutegel>b',l=>l.filter(e=>e.offsetWidth&&e.getBoundingClientRect().height>parseFloat(getComputedStyle(e).fontSize)*1.95).map(e=>e.textContent).slice(0,4));
// Tekst die nooit op een pagina mag staan.
const KAPOT=/undefined|NaN|\[object|Infinity/;
const PAGINAS=['overzicht','week','vragen','politici','cijfers','stemmingen','stemoverzicht','stemgedrag','stemtest','voorstellen','commissies','themas','taken','europees','eu-wetten','eu-leden','eu-belgie','zittingen','leden','ministers','ranglijst','begroting','jouw-begroting','over'];
// De Europese wet met het langste verloop: daar staat van alles iets op de pagina.
const euWet=()=>europa().procs.filter(p=>p[2]==='COD').sort((a,b)=>b[7].length-a[7].length||(a[0]<b[0]?-1:1))[0];
// Van elke soort één pagina: federaal dossier, Vlaams dossier, stemming, vraag, Europees dossier, Europese stemming.
const voorbeelden=()=>{const [rows,laws,index]=data(),E=europa();return [laws.find(l=>l[1]===1)[0],laws.find(l=>l[1]===2)[0],Object.keys(index.ballots).at(-1),rows[0][0],rows.find(r=>'VU'.includes(r[0][0]))[0],'W'+E.procs[0][0],'E'+E.stemmingen.at(-1)[0]]};
const tests={
 async cijfers(){
  const [,laws,index]=data(),days=Object.values(index.pldates).sort(),old=new Date(new Date(days.at(-1))-12096e5).toISOString().slice(0,10);
  const all=laws.filter(l=>l[1]===1).flatMap(l=>l[7].filter(e=>e[1]==='Plenair'&&['Aangenomen','Verworpen'].includes(e[3])).map(e=>[l[4],...e])),none=all.filter(e=>!e[5].length);
  console.log('plenaire beslissingen',all.length,'zonder cijfers',none.map(e=>e[0]+' '+e[1]).join(', ')||'geen');
  ok(all.length>120&&none.filter(e=>e[1]<old).length<3,'stemcijfers ontbreken');ok(all.every(e=>days.includes(e[1])||e[1]>days.at(-1)||e[1]<days[0]),'beslissing op een dag zonder zitting');
  // Europa: de fracties samen geven het totaal, en elke Belg heeft hoogstens één stem
  const E=europa(),fout=E.stemmingen.filter(x=>[0,1,2].some(i=>x[14].reduce((n,g)=>n+g[i],0)!==x[9+i])||x[13].length!==E.leden.length||[...x[13]].filter(c=>c!=='.').length>22);
  console.log('Europese stemmingen',E.stemmingen.length,'dossiers',E.procs.length);ok(!fout.length,'Europese totalen: '+fout.slice(0,4).map(x=>x[0]));
  // Meer voor dan tegen en toch verworpen kan: soms is een meerderheid van alle 720 leden nodig.
  ok(E.stemmingen.every(x=>x[8]?x[9]>x[10]:x[9]<=x[10]||x[9]<361),'Europese uitslag past niet bij de cijfers');
 },
 async proef(b){
  const lees=async(p,h,min)=>{await p.go(h,110);const t=await p.text('#main');ok(t.length>min&&!KAPOT.test(t),'pagina '+h+' '+(t.match(KAPOT)||[t.length])[0])};
  await Promise.all(['','fr','de','en'].map(async(taal,i)=>{
   const p=await open(b,'#overzicht',i%2?390:1400,1000,i>1,taal);
   ok((await p.evaluate(()=>document.documentElement.lang)).startsWith(taal||'nl'),'taal '+taal);
   ok((await p.$eval('#navigation a[href="#stemmingen"]',e=>e.textContent)==='Stemmingen')===!taal,'menu in het '+(taal||'nl'));
   for(const h of taal?['week','stemmingen','voorstellen','europees','zittingen']:PAGINAS)await lees(p,h,400);
   for(const h of voorbeelden())await lees(p,h,250);
   await p.done()}))},
 async actueel(b){
  // Eén server met twee versies: eerst dezelfde bouw, daarna een nieuwere.
  const http=require('http'),dir=path.resolve(__dirname,'../uit');let bouw=null,asked=0;
  const html=fs.readFileSync(path.join(dir,'Plenair.html'),'utf8'),own=html.match(/const build='(\w+)'/)[1];
  const srv=http.createServer((q,r)=>{if(q.url.startsWith('/versie.js')){asked++;r.end('plenairVersie('+JSON.stringify({bouw:bouw||own,controle:new Date().toISOString()})+')')}else r.end(bouw?html.replace("const build='"+own,"const build='"+bouw):html)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const site='http://127.0.0.1:'+srv.address().port+'/';
  const ctx=await b.createBrowserContext(),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(PATIENCE);p.on('pageerror',e=>errors.push(e.message));p.text=s=>p.$eval(s,e=>e.innerText);
  await p.evaluateOnNewDocument(()=>{window.klok=0;const n=Date.now;Date.now=()=>n()+window.klok;const s=window.setInterval;window.setInterval=(f,t)=>s(f,t>=30e3?150:t)});
  const ready=()=>p.waitForFunction(()=>!document.getElementById('loading')&&document.querySelector('[data-fresh]:not([hidden])'));
  const now=()=>p.evaluate(()=>[!document.getElementById('newdata').hidden,window.proefmerk||'',scrollY]);
  try{
   await p.setViewport({width:1200,height:800});await p.goto(site+'#leden');await ready();ok(/Laatst nagekeken vandaag om \d\d:\d\d/.test(await p.text('footer')),'tijdstip');
   await p.evaluate(()=>{window.proefmerk='oud'});await p.type('#query','a');await sleep(200);
   bouw='abcdefabcdef';await p.evaluate(()=>{window.klok=6*60e3});await p.waitForFunction(()=>!document.getElementById('newdata').hidden);
   await sleep(700);ok((await now())[1]==='oud','niet herladen tijdens zoeken');if(shots){fs.mkdirSync(shots,{recursive:true});await p.screenshot({path:path.join(shots,'melding.png')})};
   await p.evaluate(()=>{const q=document.getElementById('query');q.value='';q.dispatchEvent(new Event('input'));q.blur();scrollTo(0,300)});await sleep(100);
   await p.waitForFunction(()=>!window.proefmerk);await ready();await sleep(300);const s=await now();ok(!s[0]&&s[2]===300&&(await p.evaluate(()=>location.hash))==='#leden','zelfde plek '+s);
   // Blijft de server een oude pagina geven, dan mag de site niet blijven herladen.
   await p.evaluate(()=>{window.proefmerk='een'});const real=bouw;bouw='000000000000';srv.removeAllListeners('request');srv.on('request',(q,r)=>{if(q.url.startsWith('/versie.js'))r.end('plenairVersie('+JSON.stringify({bouw,controle:'2026-12-22T10:00:00+01:00'})+')');else r.end(html)});
   await p.evaluate(()=>{window.klok=12*60e3});await p.waitForFunction(()=>!window.proefmerk);await ready();await p.evaluate(()=>{window.proefmerk='twee';window.klok=30*60e3});await sleep(1500);ok((await now())[1]==='twee','herlaadt niet in een lus');
   ok(!errors.length,errors.join());
  }finally{await ctx.close();srv.closeAllConnections();srv.close()}},
 async winter(b){
  // Op 25 december ligt er sneeuw, op 1 maart niet meer.
  const op=async(datum,rustig)=>{const c=await b.createBrowserContext(),p=await c.newPage();const fout=[];p.on('pageerror',e=>fout.push(e.message));
   if(rustig)await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
   await p.evaluateOnNewDocument(d=>{const E=Date,nu=new E(d).getTime();window.Date=class extends E{constructor(...a){a.length?super(...a):super(nu)}static now(){return nu}}},datum);
   await p.setViewport({width:1280,height:900});await p.goto(url+'#overzicht');await p.waitForSelector('#regering .regkop',{timeout:60000});await sleep(300);
   const kijk=()=>p.evaluate(()=>{const v=s=>[...document.querySelectorAll(s)].filter(x=>x.getClientRects().length);return {klas:document.documentElement.classList.contains('winter'),vlok:v('.sneeuw i').length,kap:v('.kap').length,knop:v('#sneeuwknop').length,stand:document.getElementById('sneeuwknop')?.getAttribute('aria-pressed'),beweegt:v('.sneeuw i').length?getComputedStyle(document.querySelector('.sneeuw i')).animationName:'',breed:document.documentElement.scrollWidth}});
   return {c,p,kijk,fout}};
  for(const d of ['2026-12-01T09:00:00','2026-12-25T18:00:00','2027-02-28T22:00:00']){const {c,kijk,fout}=await op(d),x=await kijk();ok(x.klas&&x.vlok>9&&x.kap===1&&x.knop===1&&x.breed<=1280,d+': '+JSON.stringify(x));ok(!fout.length,fout);await c.close()}
  for(const d of ['2027-03-01T08:00:00','2026-11-30T20:00:00','2026-07-10T12:00:00']){const {c,kijk,fout}=await op(d),x=await kijk();ok(!x.klas&&!x.vlok&&!x.kap&&!x.knop,d+' nog winter: '+JSON.stringify(x));ok(!fout.length,fout);await c.close()}
  {const {c,p,kijk}=await op('2026-12-25T18:00:00');await p.click('#sneeuwknop');let x=await kijk();ok(!x.vlok&&x.stand==='false','sneeuw blijft vallen: '+JSON.stringify(x));await p.reload();await p.waitForSelector('#sneeuwknop',{timeout:60000});await sleep(300);x=await kijk();ok(!x.vlok&&x.stand==='false','voorkeur niet bewaard');await p.click('#sneeuwknop');x=await kijk();ok(x.vlok>9&&x.stand==='true','sneeuw komt niet terug');
   const zetel=await p.evaluate(()=>{const q=[...document.querySelectorAll('.regzetels path')].map(x=>{const r=x.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,x]}).sort((a,b)=>a[1]-b[1])[0];return document.elementFromPoint(q[0],q[1])===q[2]});ok(zetel,'sneeuw ligt over een klikbare zetel');
   await p.evaluate(()=>{location.hash='week'});await sleep(400);x=await kijk();ok(!x.vlok&&!x.knop,'sneeuw op een andere pagina');await c.close()}
  {const {c,kijk}=await op('2026-12-25T18:00:00',true),x=await kijk();ok(x.beweegt==='none'&&!x.knop,'beweegt toch: '+JSON.stringify(x));await c.close()}
 },
 async breedtes1(b){const p=await open(b,'#week');for(const pg of [...PAGINAS,'leden-1sofiemerckx','ministers-1anneliesverlinden','leden-3'+plain(europa().leden[0][1]),...voorbeelden()]){await p.evaluate(h=>{location.hash=h},pg);for(const w of [320,375,430,620,730]){await p.setViewport({width:w,height:850});await sleep(45);const s=await p.evaluate(()=>document.documentElement.scrollWidth);ok(s<=w,pg+' te breed op '+w+': '+s);const cut=await broken(p);ok(!cut.length,pg+' op '+w+': getal breekt '+cut)}}await p.done()},
 async breedtes2(b){
  const p=await open(b,'#week');
  for(const pg of [...PAGINAS,...voorbeelden()]){await p.evaluate(h=>{location.hash=h},pg);for(const w of [821,900,1024,1111,1240,1366,1920]){await p.setViewport({width:w,height:850});await sleep(45);const s=await p.evaluate(()=>document.documentElement.scrollWidth);ok(s<=w,pg+' te breed op '+w+': '+s)}}
  // het menu mag het logo en zichzelf nergens raken, in geen enkele taal
  await p.done();
  for(const taal of ['','fr','de','en']){const q=await open(b,'#week',1400,850,false,taal);for(const w of [932,960,1024,1111,1200,1280,1400,1920]){await q.setViewport({width:w,height:850});await sleep(60);const g=await q.evaluate(()=>{const r=[...document.querySelectorAll('#navigation .groep>a')].filter(a=>a.offsetWidth).map(a=>a.getBoundingClientRect()),logo=document.getElementById('brand').getBoundingClientRect();if(!r.length)return null;let min=r[0].left-logo.right;r.slice(1).forEach((x,i)=>{min=Math.min(min,x.left-r[i].right)});return [Math.round(min),Math.round(innerWidth-r.at(-1).right),new Set(r.map(x=>Math.round(x.top))).size]});ok(!g||g[0]>=0&&g[1]>=0&&g[2]===1,'menu past niet op '+w+' '+taal+': '+g)}await q.done()}},
 async week(b){
  const p=await open(b,'#week-2026-w51',1400,1500);
  const t=await p.text('#feature');ok(t.includes('Week 51')&&t.includes('Financiewet'),'weekinhoud');await p.shot('week-licht');
  await p.click('#moreVotes');ok((await p.$$('.weekvote')).length>30,'alle stemmingen');ok((await p.text('#feature')).includes('97 voor verwerping'),'verwerping');
  await p.click('#prevWeek');ok((await p.text('.weekhead')).includes('Week 50'),'vorige week');ok((await p.evaluate(()=>location.hash))==='#week-2026-w50','hash');
  await p.click('#nextWeek');
  await p.click('[data-tab="wetgeving"]');ok((await p.text('#feature')).includes('Alcoholslot verplicht'),'nieuwe voorstellen');await p.shot('week-wetgeving');
  await p.click('[data-tab="commissies"]');ok((await p.text('#feature')).includes('financieel parket'),'commissiewerk');await p.shot('week-commissies');
  await p.click('[data-tab="vragen"]');ok((await p.text('#feature')).includes('Wie kreeg de meeste vragen'),'vragen');await p.shot('week-vragen');
  await p.click('[data-part="2"]');ok(!(await p.text('#feature')).includes('56K'),'niveau');
  // week met jaarwissel
  ok(await p.evaluate(()=>document.querySelectorAll('#weekSelect option').length)>50,'weken');await p.done()},
 async maker(b){
  const p=await open(b,'#week-2026-w51',1400,1500,true);await p.click('#maker');await p.waitForSelector('#previews canvas');
  const n=(await p.$$('#previews canvas')).length;ok(n>=4,'beelden '+n);
  const cap=()=>p.$eval('#caption',e=>e.value);ok((await cap()).includes('78 voor, 65 tegen'),'bijschrift');
  await p.$eval('[data-kop]',e=>{e.value='Eigen kop';e.dispatchEvent(new Event('input'))});await sleep(400);ok((await cap()).includes('Eigen kop'),'eigen kop');await p.shot('maker-donker');
  await p.click('[data-pick]');ok(!(await cap()).includes('Eigen kop'),'uitvinken');
  await p.click('[data-post="2"]');ok((await cap()).includes('Vlaams Parlement'),'Vlaams');await p.done()},
 async detail(b){
  const p=await open(b,'#stemmingen',1300,1500);await p.type('#query','abortuswet');await sleep(300);
  await p.click('#list .open');await sleep(150);const t=await p.text('#fiche');ok((await p.$$('#fiche .hall circle')).length>130,'halfrond');ok(t.includes('97 voor verwerping'),'verwerping');ok(t.includes('Sofie Merckx (PVDA-PTB)'),'indiener met fractie');await p.shot('detail');
  await p.$eval('#fiche .hall',e=>e.scrollIntoView({block:'start'}));await p.click('#fiche .hall circle.seatN');const voter=await p.text('#fiche .seatcard strong');ok((await p.text('#fiche .seatcard')).includes('Tegen verwerping'),'stem per zetel');
  await p.click('#fiche .stemhal [data-chip="PS"]');const lit=await p.$$eval('#fiche .hall circle:not(.dim)',l=>[l.length,l.every(x=>x.dataset.p==='PS')]);ok(lit[0]>10&&lit[1],'fractie oplichten');await p.shot('detail-zetel');
  // elke indeling telt evenveel leden als de namenlijst
  const n=await p.$$eval('#fiche .hall circle',l=>l.length);for(const k of await p.$$eval('#fiche .stemhal [data-indeling]',l=>l.map(e=>e.dataset.indeling))){await p.click('#fiche .stemhal [data-indeling="'+k+'"]');await sleep(60);const som=await p.$$eval('#fiche .stemhal .gtel span',l=>l.reduce((n,e)=>n+parseInt(e.textContent),0));ok(k==='stem'||som===n,'indeling '+k+' '+som+' van '+n)}
  await p.click('#fiche .stemhal [data-indeling="stem"]');await p.click('#fiche .hall circle.seatN');
  await p.click('#fiche .seatcard button');await sleep(200);let s=await p.staat();ok(!s.fiche&&(await p.text('#feature h2'))===voter,'profiel via zetel');await p.goBack();await sleep(300);s=await p.staat();ok(s.fiche&&/^#SK0042/.test(s.hash),'terug naar de stemming '+s.hash);
  await p.$eval('#terug',e=>e.click()).catch(()=>{});await p.go('stemmingen');await p.type('#query','1943');await sleep(300);ok((await p.text('#list')).includes('138 voor'),'1943');await p.done()},
 async terugkeer(b){
  // van een lijst naar een dossier en terug: filter, plek en focus blijven
  const p=await open(b,'#voorstellen',1280,900);await p.evaluate(()=>scrollTo(0,1500));await sleep(120);
  const id=await p.evaluate(()=>{const a=[...document.querySelectorAll('[data-open]')].find(a=>{const r=a.getBoundingClientRect();return r.top>150&&r.bottom<800});a.focus();a.click();return a.dataset.open});await sleep(150);
  let s=await p.staat();ok(s.fiche&&s.hash==='#'+id&&s.y===0&&s.page==='dossier'&&s.focus==='H1','openen '+JSON.stringify(s));
  await p.click('#terug');await sleep(300);s=await p.staat();ok(!s.fiche&&s.hash==='#voorstellen'&&Math.abs(s.y-1500)<5&&s.focus===id,'terug '+JSON.stringify(s));
  // via een verwant dossier: één stap terug, en de knop gaat naar de lijst
  await p.evaluate(()=>document.querySelector('[data-open]').click());await sleep(150);const tweede=await p.evaluate(()=>{const a=document.querySelector('#fiche [data-open]');a?.click();return a?.dataset.open});await sleep(150);
  if(tweede){await p.goBack();await sleep(250);s=await p.staat();ok(s.fiche&&s.hash!=='#'+tweede,'een stap terug '+JSON.stringify(s));await p.goForward();await sleep(250)}
  await p.click('#terug');await sleep(350);s=await p.staat();ok(!s.fiche&&s.hash==='#voorstellen','terug naar de lijst '+JSON.stringify(s));await p.done();
  // rechtstreeks naar een deel, en het zijmenu zonder extra stap in de geschiedenis
  const q=await open(b,'#K1914/debat',1280,900);await sleep(200);const top=await q.$eval('#stuk-debat',e=>e.getBoundingClientRect().top);ok(top>=0&&top<60,'deel '+top);ok(!(await q.$('#terug')),'geen terugknop bij een directe link');ok((await q.$eval('.fichetoc [aria-current]',e=>e.dataset.stuk))==='debat','zijmenu');
  await q.go('stemmingen');const n=await q.evaluate(()=>history.length);await q.evaluate(()=>document.querySelector('[data-open^=SK]').click());await sleep(120);await q.evaluate(()=>{const l=[...document.querySelectorAll('.fichetoc a')];l[3].click();l[5].click()});await sleep(200);
  ok((await q.evaluate(()=>history.length))===n+1,'geschiedenis');await q.goBack();await sleep(250);s=await q.staat();ok(s.hash==='#stemmingen'&&!s.fiche,'terug na zijmenu '+JSON.stringify(s));
  await q.go('K1914');await q.click('.saveDetail');ok((await q.text('#amount'))==='1','bewaard');await q.go('bewaard');ok(await q.$('#layout [data-open=K1914]'),'in Bewaard');await q.evaluate(()=>document.querySelector('#layout [data-open=K1914]').click());await sleep(120);await q.click('.saveDetail');await q.click('#terug');await sleep(300);ok(!(await q.$('#layout [data-open=K1914]')),'weer weg uit Bewaard');
  await q.go('bestaatniet');s=await q.staat();ok(!s.fiche&&s.page==='overzicht','onbekend adres');await q.done();
  // gsm: het inhoudsmenu klapt dicht na een keuze
  const g=await open(b,'#K1914',390,850);ok(!(await g.$eval('.fichetoc',e=>e.open)),'dicht op gsm');await g.click('.fichetoc summary');await g.click('.fichetoc [data-stuk=documenten]');await sleep(250);const r=await g.evaluate(()=>[document.querySelector('.fichetoc').open,Math.round(document.getElementById('stuk-documenten').getBoundingClientRect().top)]);ok(!r[0]&&r[1]>=40&&r[1]<130,'sprong op gsm '+r);await g.done()},
 async reces(b){
  // Eén nieuw voorstel in een week zonder vergadering: de startweek blijft de laatste week met stemmingen.
  const ctx=await b.createBrowserContext(),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(PATIENCE);p.on('pageerror',e=>errors.push(e.message));p.text=s=>p.$eval(s,e=>e.innerText);
  await p.evaluateOnNewDocument(()=>{const j=Response.prototype.json;Response.prototype.json=async function(){const d=await j.call(this);if(Array.isArray(d)&&d[2]?.ballots){const x=structuredClone(d[1].find(r=>r[1]===1&&!r[7].length));x[0]='K9999';x[4]='56K9999';x[5]='2031-07-23';d[1].push(x)}return d}});
  await p.goto(url+'#overzicht');await p.waitForFunction(()=>!document.getElementById('loading'));
  ok((await p.$$('#home .weekvote')).length>1,'stemmingen op start');ok((await p.text('#home .box.rows')).includes('56K9999'),'net ingediend');
  await p.evaluate(()=>{location.hash='week'});await sleep(250);const first=await p.text('.weekhead h2');ok((await p.$$('#feature .weekvote')).length>1,'startweek '+first);
  ok(first.includes('2026'),'startweek '+first);await p.select('#weekSelect','2031-w30');ok((await p.text('.weekhead h2')).includes('juli 2031'),'recesweek');await p.click('[data-tab="wetgeving"]');ok((await p.text('#feature')).includes('56K9999'),'voorstel in recesweek');
  ok(!errors.length,errors.join());await ctx.close()},
 async vragen(b){
  const p=await open(b,'#vragen');ok((await p.text('#list')).includes('dec 2026'),'recente vragen');await p.click('[data-level="1"]');ok((await p.text('#list')).includes('17 dec 2026'),'federaal tot 17/12');
  await p.type('#query','F-35');await sleep(300);ok((await p.text('#list')).includes('Christophe Lacroix'),'zoeken');await p.click('article .mark');await p.evaluate(()=>{location.hash='bewaard'});await sleep(200);ok((await p.$$('article')).length===1,'bewaard');
  await p.evaluate(()=>{location.hash='overzicht'});await sleep(200);ok(/Week \d+ bekijken/.test(await p.text('#home')),'start');await p.shot('start-licht');await p.done()},
 async wetgeving(b){
  const p=await open(b,'#voorstellen',1400,1500);const n=await p.$$eval('.strip b',l=>l.map(e=>+e.textContent));ok(n.length===5&&n.reduce((a,b)=>a+b)===parseInt((await p.text('#title h2')).replace(/\D/g,'')),'som standen '+n);console.log('standen',n.join(' '));await p.shot('wetgeving');
  await p.click('[data-stage="commissie"]');ok(parseInt(await p.text('#title h2'))===n[1],'filter stand');ok((await p.$$eval('.bill .status',l=>l.every(e=>e.textContent==='In commissie'))),'label stand');
  await p.click('[data-stage="commissie"]');const k=await p.$$eval('.kindtabs b',l=>l.map(e=>+e.textContent));ok(k[0]===k[1]+k[2]&&k[0]>=375,'tabs '+k);
  await p.click('[data-kind="Voorstel"]');ok((await p.evaluate(()=>location.hash))==='#wetsvoorstellen','adres tab');ok((await p.$$eval('.kindtabs [aria-pressed=true]',l=>l.map(e=>e.dataset.kind).join()))==='Voorstel','gemarkeerde tab');ok((await p.$$eval('.bill .meta b',l=>l.every(e=>/voorstel/i.test(e.textContent)))),'alleen voorstellen');ok(parseInt(await p.text('#title h2'))===k[1],'aantal');ok((await p.$$eval('.strip b',l=>l.reduce((n,e)=>n+ +e.textContent,0)))===k[1],'standen binnen tab');await p.shot('wetsvoorstellen');
  await p.go('wetsontwerpen',250);ok((await p.$$eval('.bill .meta b',l=>l.every(e=>/ontwerp|programmadecreet/i.test(e.textContent)))),'alleen ontwerpen');await p.click('[data-level="2"]');ok((await p.text('.kindtabs')).includes('Ontwerpen van decreet'),'Vlaamse namen');await p.shot('ontwerpen-vlaams');
  const eerste=await p.$eval('.bill .open',e=>e.dataset.open);await p.click('.bill .open');await sleep(150);await p.shot('dossier');await p.click('#terug');await sleep(300);ok((await p.evaluate(()=>location.hash))==='#wetsontwerpen'&&(await p.$eval('.bill .open',e=>e.dataset.open))===eerste&&(await p.$eval('[data-level="2"]',e=>e.getAttribute('aria-pressed')))==='true','adres en filter na het dossier');
  await p.go('commissies',250);ok((await p.$$('.committee')).length>10,'commissies');await p.shot('commissies');
  await p.click('.committee');ok((await p.text('#feature')).toLowerCase().includes('nu in behandeling'),'commissie');await p.shot('commissie');await p.done()},
 async zittingen(b){
  const p=await open(b,'#zittingen',1400,1300);
  const heads=await p.$$eval('.sitnav .parl h2',l=>l.map(e=>e.textContent));ok(heads.join()==='Federale Kamer,Vlaams Parlement,Europees Parlement','volgorde '+heads);
  const nav=await p.$$eval('.sitnav button span',l=>l.map(e=>e.textContent));ok(nav.length>20&&nav[0]==='Plenaire vergadering','keuzelijst '+nav.length);await p.shot('zittingen');
  // elke vergaderdag moet via de lijst bereikbaar zijn, gezamenlijke dagen bij elke commissie
  await p.click('[data-sit="1Commissiejustitie"]');ok((await p.text('.sitmain h2'))==='Justitie','justitie');ok((await p.evaluate(()=>location.hash))==='#zittingen-1Commissiejustitie','adres');ok((await p.$$('.sitday')).length>0,'dagen');
  await p.click('.sitday:nth-of-type(2) summary');await p.shot('zittingen-open');
  const n=await p.$$('.sitday');await p.click('#olderDays');ok((await p.$$('.sitday')).length===n.length+20,'oudere');
  await p.click('.sitday summary');const open_=await p.$$eval('.sitday',l=>l.filter(e=>e.open).length);await p.click('.sitday .textlink');await sleep(150);ok((await p.staat()).fiche,'dossier');await p.click('#terug');await sleep(300);const s=await p.staat();ok(!s.fiche&&s.hash==='#zittingen-1Commissiejustitie'&&(await p.$$eval('.sitday',l=>l.filter(e=>e.open).length))===open_,'terug met open dagen '+JSON.stringify(s));
  await p.type('#query','gevangenis');await sleep(300);ok((await p.text('.sitmain')).includes('in deze selectie'),'zoeken');await p.$eval('#query',e=>{e.value='';e.dispatchEvent(new Event('input'))});await sleep(300);
  // Europa: elke zittingsdag met stemmingen
  const E=europa(),dagen=new Set(E.stemmingen.map(x=>x[1].slice(0,10)));const eu=await p.$$eval('.sitnav button',l=>l.map(e=>e.dataset.sit).filter(x=>x?.[0]==='3'));ok(eu.length>0,'Europees in de keuzelijst');await p.click('[data-sit="'+eu[0]+'"]');await sleep(100);ok((await p.text('.sitmain')).includes('Europees Parlement')||(await p.$$('.sitday')).length>0,'Europese zittingsdagen');for(let i=0;i<9&&await p.$('#olderDays');i++)await p.click('#olderDays');ok((await p.$$('.sitday')).length>=dagen.size,'alle Europese dagen '+dagen.size);
  await p.click('[data-view="dag"]');ok((await p.$$('.dayblock')).length===10,'per dag');await p.shot('zittingen-dag');
  await p.goBack();await sleep(200);await p.go('commissies-1justitie',250);ok((await p.text('#feature h2'))==='Justitie','directe link');await p.click('[data-sessions]');await sleep(200);ok((await p.text('.sitmain h2'))==='Justitie','doorklik');await p.done()},
 async leden(b){
  const p=await open(b,'#leden',1400,1500);
  const n=await p.$$eval('.chamber',l=>l.map(e=>e.querySelectorAll('circle').length));ok(n.join()==='150,124,22','zetels '+n);
  // elke zetel een ander lid, en geen overlappende bollen
  const chk=await p.$$eval('.chamber',l=>l.map(e=>{const c=[...e.querySelectorAll('circle')],q=c.map(x=>[x.cx.baseVal.value,x.cy.baseVal.value]);let min=99;q.forEach((a,i)=>q.slice(i+1).forEach(b=>min=Math.min(min,Math.hypot(a[0]-b[0],a[1]-b[1]))));return [new Set(c.map(x=>x.dataset.seat)).size,min,2*c[0].r.baseVal.value]}));ok(chk.map(x=>x[0]).join()==='150,124,22','unieke leden');console.log('kleinste afstand tussen zetels',chk.map(x=>x[1].toFixed(1)+' bij '+x[2].toFixed(1)).join(', '));ok(chk.every(x=>x[1]>=x[2]-.01),'zetels overlappen');
  await p.hover('.chamber circle:nth-child(60)');await p.shot('leden');await p.click('.chamber circle:nth-child(60)');const name=await p.text('.seatcard strong');ok((await p.$eval('.chamber circle:nth-child(60)',e=>e.getAttribute('aria-label'))).startsWith(name),'juiste naam');
  await p.keyboard.press('Tab');await p.$eval('.chamber circle.on',e=>e.focus());await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');ok((await p.text('.seatcard strong'))!==name,'toetsenbord');
  await p.click('[data-party="Vooruit"][data-lev="1"]');ok((await p.$$('.chamber:first-of-type circle:not(.dim)')).length>0,'fractie');const lit=await p.$$eval('.chamber',l=>[...l[0].querySelectorAll('circle:not(.dim)')].map(c=>c.dataset.p));ok(lit.length===13&&lit.every(x=>x==='Vooruit'),'fractie '+lit.length);await p.shot('leden-fractie');await p.click('[data-party="Vooruit"][data-lev="1"]');ok(!(await p.$$('.chamber circle.dim')).length,'fractie uit');
  await p.type('#query','Marijke Dillen');await sleep(300);ok((await p.text('.seatcard strong'))==='Marijke Dillen','zoeken');await p.click('.seatcard button');await sleep(100);ok((await p.evaluate(()=>location.hash))==='#leden-1marijkedillen','adres lid');ok((await p.text('.voteRow')).includes('Voor verwerping'),'stem bij verwerping');await p.shot('lid');
  await p.goBack();await sleep(200);ok((await p.$$('.chamber')).length===3,'terug');
  await p.go('week-2026-w51',250);await p.click('[data-tab="vragen"]');await p.click('[data-find="Annelies Verlinden"]');await sleep(150);ok((await p.text('#list')).includes('Haren'),'minister');await p.shot('minister');
  await p.click('#list .open');await sleep(150);const link=await p.$('#fiche .namelink');ok(link,'naam in de vraag');await p.shot('vraagfiche');await link.click();await sleep(150);ok((await p.evaluate(()=>location.hash)).startsWith('#leden-1'),'naam naar profiel');await p.done()},
 async ledenmobiel(b){const p=await open(b,'#leden',390,1700,true);const box=await p.$eval('.chamber circle:nth-child(80)',e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2+4,r.y+r.height/2]});await p.mouse.click(...box);ok((await p.text('.seatcard strong')).length>3,'tikken naast bol');await p.shot('mobiel-leden');await p.setViewport({width:1400,height:1300});await sleep(80);await p.shot('leden-donker');await p.done()},
 async begroting(b){
  const p=await open(b,'#begroting',1400,1500);
  const nums=async()=>p.evaluate(()=>{const f=t=>+t.replace(/[^\d,]/g,'').replace(',','.');return {vlak:[...document.querySelectorAll('.vlak')].reduce((n,e)=>n+parseFloat(e.style.width)*parseFloat(e.style.height)/100,0),tel:document.querySelectorAll('.vlak').length===document.querySelectorAll('.moneylist i').length,share:[...document.querySelectorAll('.moneylist b')].reduce((n,e)=>n+f(e.textContent),0),eur:[...document.querySelectorAll('.moneylist small')].reduce((n,e)=>n+f(e.textContent),0),bal:[...document.querySelectorAll('.balrow b')].map(e=>f(e.textContent)),gap:f(document.querySelector('.balfig strong').textContent)}});
  const check=(n,sum,what)=>{ok(n.tel&&Math.abs(n.vlak-100)<.01,'vlakken '+what+' '+n.vlak);ok(Math.abs(n.share-100)<.4,'aandelen '+what+' '+n.share);ok(Math.abs(n.eur-sum)<.4,'bedragen '+what+' '+n.eur);ok(Math.abs(Math.abs(n.bal[0]-n.bal[1])-n.gap)<.11,'saldo '+what)};
  check(await nums(),335.3,'België');await p.shot('begroting');
  await p.click('[data-money="9"]');ok((await p.text('.coincard')).includes('126,5 mld'),'post');await p.shot('begroting-post');
  const deel=await p.evaluate(()=>({n:document.querySelectorAll('.vlak').length,som:[...document.querySelectorAll('.moneylist small')].reduce((n,e)=>n+ +e.textContent.replace(/[^\d,]/g,'').replace(',','.'),0),knop:document.querySelector('.kaartpad button').textContent}));
  ok(deel.n===8&&Math.abs(deel.som-126.5)<.4&&deel.knop==='← Alle uitgaven','deelposten '+JSON.stringify(deel));await p.click('.kaartpad button');ok((await p.$$('button.vlak')).length===10,'terug naar alles');
  await p.select('#eenheid','honderd');ok(Math.abs((await nums()).eur-100)<.06,'per 100 euro');
  await p.select('#eenheid','hoofd');const hoofd=(await nums()).eur;ok(hoofd>2300&&hoofd<2420,'per inwoner '+hoofd);await p.select('#eenheid','mld');
  ok(await p.$$eval('.vlak>span',l=>l.every(s=>s.className==='leeg'||s.scrollHeight<=s.clientHeight+1)),'tekst past niet in een vlak');
  const box=await p.$eval('[data-chart="saldo"]',e=>{e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
  await p.mouse.move(box[0]+box[2]*.8,box[1]+box[3]/2);ok(/Tekort € [\d,]+ mld/.test(await p.text('#read-saldo')),'aflezen');const y=(await p.text('#read-saldo')).slice(0,4);await p.shot('begroting-grafieken');
  ok(await p.$eval('.yearmark',e=>Math.abs(e.getBBox().height-212)<1),'jaarmarkering');await p.mouse.click(box[0]+box[2]*.8,box[1]+box[3]/2);ok((await p.text('#feature h2')).endsWith(y),'jaar kiezen');
  await p.click('[data-part="1"]');await p.select('#fy','2024');check(await nums(),172.2,'federaal');await p.shot('begroting-federaal');
  await p.evaluate(()=>{HTMLAnchorElement.prototype.click=function(){(window.png??={})[this.download]=this.href}});await p.click('#moneyPng');
  await p.click('[data-part="2"]');check(await nums(),67.1,'Vlaams uit');await p.shot('begroting-vlaams');await p.click('#moneyPng');
  await p.click('[data-side="ontvangsten"]');check(await nums(),62.2,'Vlaams in');await p.shot('begroting-vlaams-in');await p.click('#moneyPng');await p.click('[data-part="0"]');await p.select('#fy','2025');check(await nums(),315.4,'België in');await p.click('#moneyPng');await p.click('[data-side="uitgaven"]');ok((await p.text('.kaartbalk')).includes('Verdeling van 2024'),'jaar van de verdeling');
  const png=await p.evaluate(()=>window.png);ok(Object.keys(png).length===4,'posts '+Object.keys(png));if(shots)for(const [n,d] of Object.entries(png))fs.writeFileSync(path.join(shots,n),Buffer.from(d.split(',')[1],'base64'));
  // elk jaar moet tekenen
  for(const l of ['0','1']){await p.click('[data-part="'+l+'"]');for(let j=1995;j<2026;j++){await p.select('#fy',String(j));ok((await p.$$('.vlak')).length>7,'jaar '+j);ok(!/NaN|undefined/.test(await p.$eval('#feature',e=>e.innerHTML)),'NaN '+j)}}await p.done()},
 async eigen(b){
  const p=await open(b,'#jouw-begroting',1300,1400),f=t=>+t.replace(/[^\d,]/g,'').replace(',','.');
  const stand=()=>p.evaluate(()=>[...document.querySelectorAll('.ebtotaal dd')].map(e=>+e.textContent.replace(/[^\d,]/g,'').replace(',','.')));
  let [inc,uit,over]=await stand();ok(uit<20&&Math.abs(inc-uit-over)<.11,'leeg blad '+[inc,uit,over]);ok((await p.$$('.ebhal .open')).length>90,'lege bollen');await p.shot('eigen-leeg');
  const g=data()[2].finance['2024'][0];await p.click('[data-ebecht]');[inc,uit,over]=await stand();
  ok(Math.abs(inc-g[0]/1000)<.06&&Math.abs(uit-g[1]/1000)<.06&&Math.abs(over+g[2]/1000)<.06,'echte begroting '+[inc,uit,over]);ok((await p.$$('.ebhal .leen')).length===Math.round(-100*g[2]/g[0]),'geleende bollen');ok(/4,4% van het bbp/.test(await p.text('#ebstand')),'bbp');await p.shot('eigen-echt');
  await p.$eval('#eb-def',e=>{e.value=10;e.dispatchEvent(new Event('input',{bubbles:true}))});const na=await stand();ok(Math.abs(na[1]-uit-(10-g[3][1]/1000))<.11,'schuiven');
  await p.click('[data-eb="pen"] [data-ebstap="-1"]');ok(f(await p.text('[data-eb="pen"] output'))===70.8,'knop min '+await p.text('[data-eb="pen"] output'));await p.focus('#eb-gez');await p.keyboard.press('ArrowRight');ok(f(await p.text('[data-eb="gez"] output'))===49.7,'pijltjes');
  await p.click('.ebin summary');await p.$eval('#eb-t2',e=>{e.value=45;e.dispatchEvent(new Event('input',{bubbles:true}))});ok((await stand())[0]>inc,'meer ontvangsten');ok((await p.$$('.ebanders>div')).length===4,'verschillen');
  const eind=await stand();await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.kopie=t}}});HTMLAnchorElement.prototype.click=function(){(window.png??={})[this.download]=this.href}});
  await p.click('[data-eblink]');await sleep(50);const link=await p.evaluate(()=>window.kopie);ok(/#jouw-begroting\/0\.[\da-z.-]+$/.test(link),'link '+link);await p.click('[data-ebpng]');ok(await p.evaluate(()=>window.png?.['Plenair-mijn-begroting.png']?.length>50000),'beeld');
  await p.reload();await p.waitForFunction(()=>!document.getElementById('loading'));ok(String(await stand())===String(eind),'bewaard');
  await p.click('[data-ebleeg]');ok((await stand())[1]<20,'opnieuw leeg');await p.go('jouw-begroting/'+link.split('/').at(-1));ok(String(await stand())===String(eind)&&await p.$('.ebgedeeld'),'gedeelde link '+await stand());
  for(const fout of ['0.zzzzzz.','1.a.b','<b>','0.---------------------.','2.zz.'])await p.go('jouw-begroting/'+encodeURIComponent(fout));
  await p.click('[data-ebniv="2"]');await p.click('[data-ebecht]');ok(String(await stand())==='62.2,67.1,4.9','Vlaams '+await stand());await p.done();
  const m=await open(b,'#jouw-begroting',390,900,true);await m.evaluate(()=>scrollTo(0,1800));await sleep(120);ok(await m.$eval('.ebbalk',e=>Math.abs(e.getBoundingClientRect().top)<2),'balk plakt');await m.shot('mobiel-eigen');await m.done()},
 async begrotingmobiel(b){const p=await open(b,'#begroting',390,2600,true);await p.shot('mobiel-begroting');await p.setViewport({width:1400,height:1900});await sleep(80);await p.shot('begroting-donker');await p.done()},
 async ministers(b){
  const p=await open(b,'#ministers',1400,1500);ok((await p.$$eval('.parl h2',l=>l.map(e=>e.textContent).join()))==='Federale regering,Vlaamse Regering','volgorde');
  const n=await p.$$eval('.minister',l=>l.map(e=>+e.querySelector('b').textContent.replace(/\D/g,'')));ok(n.length===24&&n.every(x=>x>100),'ministers '+n);console.log('vragen per minister',n.join(' '));ok((await p.$$eval('.gov',l=>l.map(g=>[...g.querySelectorAll('.minlist')].map(x=>x.children.length).join('+')).join()))==='1+5+9,1+3+5','rangen');const tops=await p.$$eval('.gov',l=>l.map(e=>Math.round(e.getBoundingClientRect().top)));ok(tops[0]===tops[1],'regeringen naast elkaar');await p.shot('ministers');
  await p.click('[data-minister="1anneliesverlinden"]');ok((await p.text('.ministerhead')).includes('Justitie'),'detail');ok((await p.evaluate(()=>location.hash))==='#ministers-1anneliesverlinden','adres');await p.shot('minister-detail');
  ok((await p.$$('.sitnav [data-minister][aria-current]')).length===15,'keuzelijst');await p.click('.sitnav [data-minister="1janjambon"]');ok((await p.text('.ministerhead .rank'))==='Vice-eersteminister','rang');await p.goBack();await sleep(200);await p.click('.mindetail .textlink');await sleep(150);ok((await p.staat()).fiche,'vraag');ok(await p.$('#fiche [data-minister]'),'minister in de vraag');await p.click('#terug');await p.waitForFunction(()=>location.hash==='#ministers-1anneliesverlinden').catch(()=>ok(false,'adres terug'));
  const count=await p.text('.bignum b');await p.click('[data-find]');ok((await p.text('#title h2')).startsWith(count),'zelfde aantal bij Vragen: '+count+' / '+await p.text('#title h2'));await p.click('[data-remove="target"]');ok(!(await p.$('[data-remove="target"]')),'filter wissen');
  await p.goBack();await sleep(250);ok((await p.text('.ministerhead h2'))==='Annelies Verlinden','terug');await p.click('.mindetail .namelink');ok((await p.evaluate(()=>location.hash)).startsWith('#leden-1'),'vraagsteller');
  await p.go('ministers',250);await p.type('#query','energie');await sleep(300);ok((await p.$$('.minister')).length===2,'zoeken');await p.go('stemmingen');await p.go('ministers',250);await p.click('[data-part="2"]');await sleep(150);ok((await p.$$('.minister')).length===9,'alleen Vlaams');await p.shot('ministers-vlaams');await p.done()},
 async ministersmobiel(b){const p=await open(b,'#ministers-2melissadepraetere',390,2300,true);await p.shot('mobiel-minister');await p.evaluate(()=>{location.hash='ministers'});await sleep(250);await p.shot('mobiel-ministers');await p.setViewport({width:390,height:800,isMobile:true,hasTouch:true});await sleep(100);await p.click('#toFlemish');await sleep(500);const y=await p.$eval('.gov:nth-child(2)',e=>e.getBoundingClientRect().top);ok(y>=0&&y<250,'sprong naar Vlaams '+y);await p.evaluate(()=>scrollTo(0,0));await p.setViewport({width:1130,height:900});await sleep(100);await p.shot('menu-smal');await p.done()},
 async socials(b){for(const [w,dark] of [[1400,false],[390,true]]){const p=await open(b,'#overzicht',w,1000,dark);for(const s of ['.followband .socials a','.herofollow a']){const l=await p.$$eval(s,a=>a.map(x=>x.href));ok(l.length===4&&l.every(x=>/plenair|61596847297787/.test(x)),'socials '+s)}
  await p.shot('start-'+w);await p.evaluate(()=>scrollTo(0,99999));await sleep(150);await p.shot('socials-'+w);await p.done()}},
 async fout(b){
  // Een fout melden: via de socials die een privébericht aannemen, te vinden vanaf elk dossier en onderaan elke pagina.
  for(const [taal,kop] of [['','Een fout melden'],['fr','Signaler une erreur'],['de','Einen Fehler melden'],['en','Report a mistake']]){
   const p=await open(b,'#K1590',taal==='de'?390:1200,900,false,taal);ok(await p.$('footer a[href="#over-fout"]'),'link in de voettekst '+taal);ok(await p.$$eval('footer a[href="https://github.com/plenair-be/plenair.be"],#over-kort a[href="https://github.com/plenair-be/plenair.be"]',l=>l.length)===2,'links naar de broncode '+taal);
   await p.click('.meldfout a');await sleep(350);ok((await p.staat()).hash==='#over-fout','link vanaf een dossier '+taal);
   ok((await p.text('#over-fout h2')).trim()===kop,'kop '+taal+': '+await p.text('#over-fout h2'));
   const l=await p.$$eval('#meldkanalen a',a=>a.filter(x=>x.getClientRects().length).map(x=>[x.className,x.href,x.innerText.trim()]));
   ok(l.map(x=>x[0]).join()==='instagram,facebook,tiktok'&&l.every(x=>/plenair|61596847297787/.test(x[1])&&x[2]),'kanalen '+taal+': '+JSON.stringify(l));
   await p.go('over-privacy');await p.go('over-fout');ok(await p.$$eval('#meldkanalen a',a=>a.length)===3,'kanalen dubbel '+taal);if(!taal)await p.shot('fout-melden');await p.done()}
  const p=await open(b,'#overzicht',1200,900);for(const id of voorbeelden()){await p.go(id);ok(await p.$('.meldfout a[href="#over-fout"]'),'geen meldlink op '+id)}await p.done()},
 async snelheid(b){const p=await open(b,'#overzicht');const ms=await p.evaluate(L=>{const out={};for(const h of L){const t=performance.now();history.replaceState(null,'','#'+h);dispatchEvent(new HashChangeEvent('hashchange'));document.body.offsetHeight;out[h]=Math.round(performance.now()-t)}return out},[...PAGINAS,...voorbeelden()]);console.log('ms per pagina',JSON.stringify(ms));ok(Object.values(ms).every(x=>x<1500),'traag');await p.done()},
 async mobiel2(b){for(const h of ['overzicht','voorstellen','commissies','zittingen','wetsvoorstellen']){const p=await open(b,'#'+h,390,1700,h==='voorstellen');await p.shot('mobiel-'+h);await p.done()}},
 async breedtes3(b){
  const p=await open(b,'#stemgedrag');const fits=async(what,ws=[320,375,430,620,730,821,1024,1240])=>{for(const w of ws){await p.setViewport({width:w,height:850});await sleep(50);const s=await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('#fiche:not([hidden]) :is(.stappen li,.kern dd,.box>h3,.gtel)')].map(e=>e.scrollWidth-e.clientWidth)]);ok(s[0]<=w&&s.slice(1).every(x=>x<=1),what+' te breed op '+w+': '+s[0]+' '+s.slice(1).filter(x=>x>1));const cut=await broken(p);ok(!cut.length,what+' op '+w+': getal breekt '+cut)}};
  await p.click('.together .pairrow:last-of-type .barrow');await p.$$eval('.together details',l=>l.forEach(d=>d.open=true));await fits('stemgedrag');
  await p.go('ranglijst');await fits('ranglijst');
  await p.go('stemtest');await fits('stemtest');await p.click('[data-quiz="1"]');await fits('stelling');for(let i=0;i<12;i++)await p.click('[data-say="J"]');await fits('uitslag');
  for(const h of ['K1590','D2045200','K1613','K1243','W'+euWet()[0],'E183244',...voorbeelden()]){await p.go(h);await p.$$eval('#fiche details',l=>l.forEach(d=>d.open=true));await p.$$eval('#fiche [data-rest],#fiche [data-toonmeer],#trajectAlles',l=>l.forEach(e=>e.click()));await fits(h,[320,390,730,1240])}
  await p.done()},
 async stemgedrag(b){
  const p=await open(b,'#stemgedrag',1400,1500);ok((await p.$$eval('.together h2',l=>l.map(e=>e.textContent).join()))==='Federale Kamer,Vlaams Parlement,Europees Parlement','volgorde');
  await p.$$eval('.together details',l=>l.forEach(d=>d.open=true));await p.shot('stemgedrag');
  for(const lev of [1,2,3]){
   const all=blocs(lev).filter(v=>!apart(v.key)),votes=single(all),box='.together:nth-child('+lev+') ',pair=(a,z)=>{const both=votes.filter(v=>v.at[a]&&v.at[z]);return [both.length,both.filter(v=>v.at[a]===v.at[z]).length]};
   ok((await p.text(box+'.parl')).includes(votes.length+' stemmingen'),'aantal stemmingen '+votes.length+' '+await p.text(box+'.parl'));
   const t=await p.$eval(box+'.matrix',t=>[[...t.querySelectorAll('thead th')].map(e=>e.textContent),[...t.querySelectorAll('tbody tr')].map(r=>[...r.querySelectorAll('td')].map(e=>e.textContent))]);
   ok(t[0].length>6,'fracties '+t[0]);t[0].forEach((a,i)=>t[0].forEach((z,j)=>{const [n,same]=pair(a,z);ok(i===j||!n?t[1][i][j]==='–':+t[1][i][j]===Math.round(100*same/n),lev+' '+a+' en '+z+': '+t[1][i][j]+' maar '+same+'/'+n)}));
   const one=votes.filter(v=>new Set(Object.values(v.at)).size===1).length;ok((await p.text(box)).includes('Bij '+one+' van de '+votes.length+' stemmingen'),'unaniem '+one);
   // alle verschillen tussen twee fracties
   await p.click(box+'[data-me="Vlaams Belang"]');await p.click(box+'.pairrow:last-of-type .barrow');const z=await p.$eval(box+'[aria-expanded=true]',e=>e.dataset.with),[n,same]=pair('Vlaams Belang',z);
   if(await p.$(box+'[data-allpairs]'))await p.click(box+'[data-allpairs]');const ids=await p.$$eval(box+'.differ .voteRow',l=>l.map(e=>e.dataset.open));ok(ids.length===n-same&&ids.every(id=>{const v=all.find(x=>x.id===id);return v.at[z]!==v.at['Vlaams Belang']}),'verschillen met '+z+' '+ids.length+'/'+(n-same));
  }
  await p.click('[data-part="2"]');ok((await p.$$('.together')).length===1,'alleen Vlaams');await p.click('.pairrow .barrow');await p.click('.differ .voteRow');await sleep(150);ok((await p.staat()).fiche,'stemming openen');await p.click('#terug');await sleep(300);ok((await p.$$('.differ .voteRow')).length>0,'lijst staat nog open');await p.done()},
 async afwijkers(b){
  // leden die anders stemden dan hun fractie: op de pagina van de stemming en in het profiel
  const p=await open(b,'#stemmingen',1300,1200),[,,index]=data();const all=[1,2].flatMap(blocs).map(v=>({...v,who:index.members.filter((m,i)=>{const c=v.count[party(m)];return m[0]===(v.key[0]==='K'?1:2)&&v.line[i]!=='-'&&c&&v.at[party(m)]&&c.J+c.N+c.O>2&&v.line[i]!==v.at[party(m)]}).map(m=>m[1])}));
  const some=all.filter(v=>v.who.length);ok(some.length>20,'stemmingen met afwijkers '+some.length);
  const seen=await p.evaluate(async ids=>{const out={};for(const id of ids){location.hash=id;await new Promise(r=>setTimeout(r,30));out[id]=[...(document.querySelector('#stuk-stemming .stemdeel')?.querySelectorAll('.rebels .namelink')||[])].map(e=>e.textContent)}return out},all.map(v=>v.id));
  for(const v of all)ok(seen[v.id].slice().sort().join()===v.who.slice().sort().join(),v.id+' '+seen[v.id]+' maar '+v.who);
  const per={};some.forEach(v=>v.who.forEach(n=>(per[v.key[0]+n]??=[]).push(v)));const order=Object.entries(per).sort((a,b)=>b[1].length-a[1].length),double=order.find(([,l])=>single(l).length<l.length);console.log('afwijkende stemmen',some.reduce((n,v)=>n+v.who.length,0),'meest',order[0][0],order[0][1].length,'met herhaalde uitslag',double?.[0]);
  for(const [who,list] of [double,order[0]].filter(Boolean)){
   await p.evaluate(h=>{location.hash=h},'leden-'+(who[0]==='K'?1:2)+plain(who.slice(1)));await p.waitForFunction(n=>document.querySelector('.memberpanel h2')?.textContent===n,{},who.slice(1));
   ok((await p.text('.memberpanel')).replace(/\s+/g,' ').includes('Anders dan de meeste fractiegenoten '+single(list).length),'aantal in profiel van '+who);await p.click('#onlyOwn');ok((await p.$$eval('.voteRow:not([hidden])',l=>l.length))===list.length,'filter in profiel van '+who)}
  await p.shot('lid-afwijkend');await p.done()},
 async stemtest(b){
  const p=await open(b,'#stemtest',1200,1400),flip={J:'N',N:'J',O:'O'},says='JNJJNNJ-NJNJ';await p.shot('stemtest-start');
  for(const lev of [1,2]){
   const votes=blocs(lev);await p.click('[data-quiz="'+lev+'"]');ok((await p.text('.quiz .row .muted'))==='Stelling 1 van 12','eerste stelling');if(lev===1)await p.shot('stemtest-vraag');
   for(const c of says)await p.click('[data-say="'+c+'"]');
   await p.click('[data-quizback]');ok((await p.text('.quiz .row .muted'))==='Stelling 12 van 12'&&(await p.$eval('.answer[aria-pressed=true]',e=>e.dataset.say))===says[11],'terug uit de uitslag');await p.click('[data-say="'+says[11]+'"]');
   const items=await p.$$eval('.quizitem',l=>l.map(e=>[e.querySelector('.more').dataset.open,Object.fromEntries(['J','N','O'].map(c=>[c,[...e.querySelectorAll('.side'+c+' .chip')].map(x=>x.textContent)]))])),want={};
   ok(items.length===12,'stellingen '+items.length);
   items.forEach(([id,sides],i)=>{const v=votes.find(x=>x.id===id);ok(v&&!votes.some(x=>x.key===v.key&&x.d>v.d),'laatste stemming '+id);
    for(const [who,c] of Object.entries(v.at)){const own=v.flip?flip[c]:c;ok(sides[own].includes(who),id+': '+who+' '+own);if(says[i]!=='-'){const x=want[who]??=[0,0];x[1]++;x[0]+=own===says[i]?1:own==='O'?.5:0}}
    ok(Object.values(sides).flat().length===Object.keys(v.at).length,'fracties bij '+id)});
   const got=await p.$$eval('.matchrow',l=>l.flatMap(r=>[...r.querySelectorAll('.chip')].map(c=>[c.textContent,+r.querySelector('b').textContent.replace(/\D/g,'')])));
   ok(got.length===Object.keys(want).length,'fracties in uitslag');for(const [who,score] of got)ok(score===Math.round(100*want[who][0]/want[who][1]),who+' '+score+' maar '+want[who]);
   ok(got.every((x,i)=>!i||got[i-1][1]>=x[1]),'volgorde uitslag');if(lev===1)await p.shot('stemtest-uitslag');console.log('uitslag',lev,got.map(x=>x.join(' ')).join(' · '));
   if(lev===2){await p.click('.quizitem .more');await sleep(150);ok((await p.staat()).fiche,'dossier openen');await p.click('#terug');await sleep(300);ok((await p.$$('.matchrow')).length>3,'uitslag blijft staan')}
  }
  // te weinig antwoorden, en opnieuw beginnen
  await p.click('.quizresult [data-quiz="2"]');for(let i=0;i<12;i++)await p.click('[data-say="'+(i<3?'J':'-')+'"]');ok((await p.text('.quizresult')).includes('Beantwoord er minstens vijf'),'te weinig antwoorden');ok(!(await p.$('.matchrow')),'geen uitslag');
  for(let i=0;i<13;i++)await p.click('[data-quizback]');ok(await p.$('.quizstart'),'terug tot het begin');await p.done()},
 async gekozen(b){
  // Elk dossier uit gekozen.txt heeft een pagina, met een eigen kop in vier talen. Een resolutie heeft drie stappen en geen Staatsblad.
  const [,laws]=data(),ids=fs.readFileSync(path.join(__dirname,'gekozen.txt'),'utf8').split(/\r?\n/).filter(x=>/^\d{4}$/.test(x)).map(x=>'K'+x),mis=ids.filter(k=>!laws.some(l=>l[0]===k));
  ok(ids.length&&!mis.length,'geen pagina: '+mis);
  await Promise.all(['','fr','de','en'].map(async taal=>{const p=await open(b,'#overzicht',1300,1200,false,taal),koppen=new Set();
   for(const k of ids){await p.go(k,40);const l=laws.find(l=>l[0]===k),wet=/^Wets/.test(l[2]),s=await p.staat();ok(s.fiche&&s.hash==='#'+k,k+' opent niet');
    ok((await p.$$('#fiche .stappen li')).length===(wet?4:3),k+' stappen');ok(!!(await p.$('#stuk-geenwet'))===!wet,k+' uitleg');ok(wet||!(await p.$('#stuk-staatsblad')),k+' Staatsblad');ok(s.kop.length<100,k+' lange kop '+s.kop);koppen.add(s.kop)}
   ok(koppen.size===ids.length,'dubbele koppen '+taal);await p.done()}));
  const p=await open(b,'#week-2026-w51');for(const t of ['stemmingen','wetgeving']){await p.click('[data-tab="'+t+'"]');const fout=await p.$$eval('#feature [data-open]',l=>l.map(e=>e.dataset.open));ok(!fout.some(x=>apart(x.replace(/^S/,'').split('-')[0])),'gekozen dossier in de week')}
  await p.done()},
 async ranglijst(b){
  const p=await open(b,'#ranglijst',1300,1500),[rows,laws,index]=data();await p.shot('ranglijst');
  for(const kind of ['vragen','voorstellen']){
   await p.click('[data-rank="'+kind+'"]');await sleep(60);
   for(const lev of [1,2]){
    const who=index.members.filter(m=>m[0]===lev),names=who.map(m=>plain(m[1])),frac=new Set(['','openvld',...who.flatMap(m=>[plain(m[2]),plain(party(m))])]);
    const count=names.map(n=>kind==='vragen'?rows.filter(r=>('VU'.includes(r[0][0])?2:1)===lev&&r[3].some(a=>plain(a)===n)).length:laws.filter(l=>l[1]===lev&&!apart(l[0])&&l[6].split(' · ').some(a=>plain(a).startsWith(n)&&frac.has(plain(a).slice(n.length)))).length);
    const got=await p.$$eval('.gov:nth-child('+lev+') .ranks li',l=>l.map(e=>[e.querySelector('.row span').childNodes[2].textContent.trim(),+e.querySelector('b').textContent.replace(/\D/g,''),+e.querySelector('em').textContent]));
    ok(got.length===10,'tien per lijst');const sorted=count.slice().sort((a,b)=>b-a);
    got.forEach(([n,c,rank],i)=>{ok(c===count[names.indexOf(plain(n))]&&c===sorted[i]&&rank===sorted.indexOf(c)+1,kind+' '+n+' '+c+' maar '+count[names.indexOf(plain(n))])});
   }
  }
  await p.click('#load');ok((await p.$$('.ranks li')).length===50,'meer tonen');const n=await p.$eval('.ranks b',e=>+e.textContent.replace(/\D/g,''));await p.click('.ranks .barrow');await sleep(150);ok((await p.text('.memberpanel')).replace(/\s+/g,' ').includes('Dossiers als indiener '+n),'zelfde aantal in profiel');await p.done()},
 async zoektaal(b){
  const p=await open(b,'#overzicht',1300,1100),count=async()=>{const m=(await p.text('#title h2')).replace(/\D/g,'');return +m};
  for(let i=0;i<4;i++){const word=await p.$$eval('[data-try]',(l,i)=>l[i].dataset.try,i);await p.$$eval('[data-try]',(l,i)=>l[i].click(),i);await sleep(120);const h=await p.text('.resultshead h2');ok(/^Resultaten voor/.test(h)&&!/[“”"]{2}/.test(h),'suggestie '+word+': '+h);await p.click('[data-clearsearch]')}
  await p.evaluate(()=>{location.hash='vragen'});await sleep(200);
  const ask=async q=>{await p.$eval('#query',(e,q)=>{e.value=q;e.dispatchEvent(new Event('input'))},q);await sleep(200);return count()};
  const all=await ask('pensioen'),both=await ask('pensioen ambtenaren'),not=await ask('pensioen -ambtenaren');ok(all===both+not&&both>0&&not>0,'uitsluiten '+[all,both,not]);
  const loose=await ask('lijn de'),exact=await ask('"de lijn"'),curly=await ask('“De Lijn”');ok(exact===curly&&exact>0&&exact<loose,'woordgroep '+[loose,exact,curly]);ok((await ask('"de lijn" -"de lijn"'))===0,'niets over');ok((await p.text('#list')).includes('Tip:'),'tip bij geen resultaten');ok((await ask('-'))===(await ask('')),'los minteken');await p.done()},
 async fiche(b){
  const p=await open(b,'#K1590',1200,1500),[,laws,,,texts]=data();const law=laws.find(l=>l[0]==='K1590');
  ok((await p.text('.intro h1'))==='Ruimere openingsuren en geen verplichte rustdag voor winkels.','korte kop '+await p.text('.intro h1'));await p.shot('fiche');
  await p.click('#fiche [data-rest]');ok((await p.$eval('.gist p',e=>e.textContent))===texts.K1590,'volledige samenvatting');
  ok((await p.$$('#fiche .docs a')).length===law[9].length,'documenten');ok((await p.$$eval('#fiche .docs a',l=>l.every(a=>/^https:\/\/www\.dekamer\.be\/FLWB\/PDF\/56\/1590\/56K1590\d{3}\.pdf$/.test(a.href)))),'adres documenten');ok((await p.text('#fiche')).includes('Belgisch Staatsblad'),'Staatsblad');
  // het hele traject staat op volgorde, van indiening tot Staatsblad
  const pad=await p.$$eval('.traject>li',l=>l.map(e=>[e.querySelector('time').getAttribute('datetime'),e.querySelector('b').textContent]));ok(pad.length>5&&pad.every((x,i)=>!i||pad[i-1][0]<=x[0])&&/ingediend/.test(pad[0][1])&&/Staatsblad/.test(pad.at(-1)[1]),'traject '+pad.map(x=>x.join(' ')).join(' | '));
  ok((await p.$$eval('.stappen li',l=>l.map(e=>e.className).join()))==='done,done,done,done','stappen');
  await p.click('#fiche [data-word="openingstijd van een winkel"]');await sleep(200);let s=await p.staat();ok(!s.fiche&&s.hash==='#voorstellen','trefwoord zoekt');ok((await p.$$eval('#list .open',l=>l.map(e=>e.dataset.open))).includes('K1590'),'dossier in resultaten');await p.goBack();await sleep(300);s=await p.staat();ok(s.fiche&&s.hash==='#K1590','terug naar het dossier');
  // elke link in het zijmenu heeft zijn deel, en elk deel staat in het zijmenu
  for(const h of ['K1590','D2045200',...voorbeelden()]){await p.go(h,120);const [a,z]=await p.evaluate(()=>[[...document.querySelectorAll('.fichetoc [data-stuk]')].map(e=>'stuk-'+e.dataset.stuk),[...document.querySelectorAll('#fiche .stuk')].map(e=>e.id)]);ok(a.length>2&&a.join()===z.join(),'zijmenu bij '+h)}
  // een stemming, een vraag en Europa als beeld
  await p.evaluate(()=>{window.beelden={};HTMLAnchorElement.prototype.click=function(){window.beelden[this.download]=this.href}});
  for(const id of ['SK0042-','SD2045200-','SK1590-']){const k=Object.keys(data()[2].ballots).filter(x=>x.startsWith(id)).at(-1);await p.go(k);await p.click('#png')}
  for(const h of voorbeelden()){await p.go(h);await p.click('#png')}
  const png=await p.evaluate(()=>window.beelden);ok(Object.keys(png).length>=9,'beelden '+Object.keys(png));for(const [n,d] of Object.entries(png)){const raw=Buffer.from(d.split(',')[1],'base64');ok(raw.readUInt32BE(16)===1080&&raw.readUInt32BE(20)===1350,'formaat '+n);if(shots)fs.writeFileSync(path.join(shots,n),raw)}
  await p.done()},
 // Elke pagina van een dossier, stemming of vraag moet openen, zonder lege of kapotte delen.
 async allefiches(b){const [,laws,,,texts]=data();await nalopen(b,laws.map(l=>l[0]),'dossiers');const n=laws.filter(l=>texts[l[0]]).length;console.log('met samenvatting',n);ok(n>laws.length*.6,'samenvattingen')},
 async allestemmingen(b){const [rows,laws]=data();await nalopen(b,laws.flatMap(l=>l[7].map((e,i)=>/^(Aangenomen|Verworpen)$/.test(e[3])?'S'+l[0]+'-'+i:0)).filter(Boolean).concat(rows.filter((x,i)=>i%60===0).map(x=>x[0])),'stemmingen en vragen')},
 async alleeuropa(b){const E=europa();await nalopen(b,E.procs.map(p=>'W'+p[0]).concat(E.stemmingen.map(x=>'E'+x[0])),'Europese pagina’s')},
 async menus(b){
  const p=await open(b,'#week',1400,900);
  // elke link in het menu en in de tweede rij opent de juiste pagina en wordt aangeduid
  const groepen=await p.$$eval('#navigation .groep:not(.smal)',l=>l.map(g=>[g.querySelector('a').getAttribute('href'),[...g.querySelectorAll('.onder a')].map(a=>a.getAttribute('href'))]));ok(groepen.length>=9,'menugroepen '+groepen.length);
  for(const [top,onder] of groepen){
   await p.evaluate(h=>document.querySelector('#navigation .groep>a[href="'+h+'"]').click(),top);await sleep(120);ok((await p.evaluate(()=>location.hash)).startsWith(top),'menu '+top);ok(await p.$eval('#navigation .groep.chosen>a',(e,h)=>e.getAttribute('href')===h,top),'aangeduid '+top);
   for(const h of onder){await p.click('#subnav a[href="'+h+'"]');await sleep(120);const s=await p.evaluate(()=>[location.hash,document.querySelector('#subnav [aria-current=page]')?.getAttribute('href'),document.querySelectorAll('#subnav [aria-current]').length]);ok(s[0].startsWith(h)&&s[1]===h&&s[2]===1,'tweede rij '+h+' '+s);ok((await p.text('#main')).length>200,'inhoud '+h)}
  }
  // het kruimelpad gaat een niveau hoger
  await p.go('K1590');ok((await p.$$eval('#kruimel li',l=>l.length))>=3,'kruimelpad');await p.click('#kruimel li:nth-child(2) a');await sleep(200);ok(!(await p.staat()).fiche,'kruimelpad werkt');
  await p.setViewport({width:390,height:850});await sleep(80);await p.click('#hamburger');const lefts=await p.$$eval('#navigation .groep>a',l=>l.filter(e=>e.offsetWidth).map(e=>Math.round(e.getBoundingClientRect().left)));ok(lefts.length>=9&&new Set(lefts).size<=2,'gsm-menu uitgelijnd '+lefts);await p.shot('menu-gsm');await p.click('#navigation a[href="#stemtest"]');await sleep(200);ok(!(await p.$eval('#navigation',e=>e.checkVisibility()))&&(await p.evaluate(()=>location.hash))==='#stemtest','menu sluit');await p.done()},
 async icoon(b){
  const p=await open(b,'#over',900,700);const own=await p.$$eval('link[rel=icon],link[rel=apple-touch-icon]',l=>l.map(e=>e.getAttribute('href')));ok(own.length===3,'icoonlinks '+own.length);
  const size=await p.evaluate(src=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.drawImage(i,0,0,32,32);const d=x.getImageData(0,0,32,32).data;let gold=0,clear=0;for(let k=0;k<d.length;k+=4){if(d[k]>200&&d[k+1]>120&&d[k+2]<60&&d[k+3]>200)gold++;if(d[k+3]<20)clear++}r([gold,clear])};i.onerror=()=>r(null);i.src=src}),own.find(h=>h.startsWith('data:')));ok(size&&size[0]>40&&size[1]>8,'icoon tekent met doorzichtige hoeken '+size);
  const dir=path.resolve(__dirname,'../uit'),ico=fs.readFileSync(path.join(dir,'favicon.ico'));ok(ico.readUInt32LE(0)===0x10000&&ico.readUInt16LE(4)>=2,'favicon.ico');for(const [n,w,h] of [['apple-touch-icon.png',180,180],['deel.png',1200,630]]){const raw=fs.readFileSync(path.join(dir,n));ok(raw.readUInt32BE(16)===w&&raw.readUInt32BE(20)===h,n)}await p.done()},
 async start(b){const p=await open(b,'#overzicht',1400,1700,true);await p.shot('start-donker');await p.done()},
 async mobiel(b){const p=await open(b,'#week',390,2600);await p.shot('mobiel');await p.click('#hamburger');const t=await p.text('#navigation');ok(['Week','Vragen','Stemmingen','Wetgeving','Europa','Zittingen','Politici','Begroting'].every(w=>t.includes(w)),'menu '+t.slice(0,80));await p.done()},
 async talenbreed(b){
  // elke taal op gsm en computer, ook met de grootste letters
  await Promise.all(['fr','de','en'].map(async taal=>{for(const maat of [1,3]){
   const p=await open(b,'#overzicht',390,850,false,taal);if(maat>1)await p.evaluate(n=>document.querySelector('[data-tekst="'+n+'"]').click(),maat);
   for(const h of [...PAGINAS,'over-fout',...voorbeelden()]){await p.evaluate(h=>{location.hash=h},h);for(const w of [390,1280]){await p.setViewport({width:w,height:850});await sleep(45);const s=await p.evaluate(()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('.button,.status,.badge,.stappen li,.tracker li,.strip button,.kindtabs button,.switch button')].filter(e=>e.offsetWidth&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline').map(e=>e.textContent.trim().slice(0,30))]);ok(s[0]<=w,taal+' '+h+' te breed op '+w+': '+s[0]+' (letters '+maat+')');ok(!s[1].length,taal+' '+h+' op '+w+' past niet: '+s[1].slice(0,3)+' (letters '+maat+')')}}
   await p.done()}}))},
 async europa(b){
  const p=await open(b,'#europees',1400,1500),E=europa(),getal=s=>+s.replace(/\D/g,'');await p.shot('europa');
  const tegel=await p.$$eval('.eutegel',l=>l.map(e=>[e.hash,+e.querySelector('b').textContent.replace(/\D/g,'')])),aantal=Object.fromEntries(tegel),zittend=E.leden.filter(l=>!l[5]);
  ok(aantal['#eu-wetten']===E.procs.length&&aantal['#eu-leden']===zittend.length&&aantal['#stemmingen-europees']===E.stemmingen.length,'tegels '+JSON.stringify(aantal));ok(zittend.length===22,'22 Belgen');
  // dossiers: elke groep en elke stand telt juist
  await p.go('eu-wetten');const n=await p.$$eval('[data-eugroep]',l=>l.map(e=>+e.querySelector('b').textContent));ok(n.reduce((a,b)=>a+b)===E.procs.length,'groepen '+n);
  for(const g of await p.$$eval('[data-eugroep]',l=>l.map(e=>e.dataset.eugroep))){await p.click('[data-eugroep="'+g+'"]');const s=await p.$$eval('.strip [data-eukeuze]',l=>l.map(e=>[e.dataset.eukeuze,+e.querySelector('b').textContent])),som=getal(await p.text('#euKop'));ok(!s.length||s.reduce((n,x)=>n+x[1],0)===som,'standen van '+g+' '+s);if(s.length){await p.click('.strip [data-eukeuze="'+s[0][0]+'"]');ok(getal(await p.text('#euKop'))===s[0][1],'filter '+s[0])}}
  await p.click('[data-eugroep="wet"]');const wet=euWet();await p.type('#query',wet[1].split('(')[0]);await sleep(300);ok((await p.$$eval('#feature .billrow',l=>l.map(e=>e.dataset.open))).join()==='W'+wet[0],'zoeken op nummer '+wet[1]);
  // leden: het cijfer ‘zoals de fractie’ nagerekend
  await p.go('eu-leden');await p.shot('europa-leden');const rij=await p.$$eval('.eutabel tbody tr:not(.groeprij)',l=>l.map(e=>[e.querySelector('th').innerText.split('\n')[0].trim(),...[...e.querySelectorAll('td')].map(x=>x.textContent)]));ok(rij.length===22,'rijen '+rij.length);
  zittend.forEach(l=>{const i=E.leden.indexOf(l),r=rij.find(x=>x[0].startsWith(l[1]));ok(r,'in de tabel: '+l[1]);const st=E.stemmingen.filter(x=>'JNO'.includes(x[13][i]));ok(getal(r[2])===st.length,l[1]+' stemmen '+r[2]+' maar '+st.length);
   if(l[3]==='Non-attached')return ok(r[3]==='–','geen fractie '+l[1]);const g=E.fracties.indexOf(l[3]),lijn=st.map(x=>[x[13][i],Object.entries(stands({f:{J:x[14][g][0],N:x[14][g][1],O:x[14][g][2]}}))[0]?.[1]]).filter(x=>x[1]);ok(getal(r[3])===Math.round(100*lijn.filter(x=>x[0]===x[1]).length/lijn.length),l[1]+' fractielijn '+r[3])});
  // het dossier: som van de Belgen, en de link naar een lid en terug
  const mee=E.procs.find(q=>q[8].some(m=>zittend.some(l=>l[0]===m[1])))||wet;await p.go('W'+mee[0]);const x=E.stemmingen.filter(x=>x[15]===mee[0]).sort((a,b)=>a[1].localeCompare(b[1])||a[0]-b[0]).at(-1),telt=[...x[13]].filter(c=>c!=='.').length;ok((await p.text('.kern')).includes('De '+telt+' Belgen'),'Belgen in de kern');await p.shot('europa-dossier');ok((await p.$$('#fiche .hall circle')).length===[...x[13]].filter(c=>'JNO'.includes(c)).length,'zetels');
  await p.click('#fiche .namelink');await sleep(200);ok((await p.evaluate(()=>location.hash)).startsWith('#leden-3'),'profiel');ok((await p.text('#feature')).includes('Commissies en functies'),'functies');await p.goBack();await sleep(300);ok((await p.staat()).hash==='#W'+mee[0],'terug naar het dossier');
  await p.go('eu-belgie');ok((await p.text('#feature')).length>1500&&!KAPOT.test(await p.text('#feature')),'Europa in onze wetten');await p.done()},
 async talen(b){
  // Woorden uit het menu en van de knoppen die in geen enkele andere taal mogen blijven staan.
  const NL=/\b(Stemmingen|Aangenomen|Verworpen|Bekijk|Toon alle|Voorstellen en ontwerpen|Zittingen|Vergadering van|stemmingen|vragen|onthoudingen?|Ingediend|Plenaire vergadering|Volgende|Vorige|Meer over|Je bent hier)\b/;
  const zicht=p=>p.evaluate(()=>{const uit=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const e=n.parentElement;return !e.closest('script,style,template,[lang=nl],.taalkeuze')&&e.checkVisibility()&&n.data.trim()?1:2}});while(w.nextNode())uit.push(w.currentNode.data.trim());return uit});
  const menu={fr:'Votes',de:'Abstimmungen',en:'Votes'};
  for(const taal of ['fr','de','en']){
   const p=await open(b,'#overzicht',1300,1000,false,taal);ok((await p.evaluate(()=>document.documentElement.lang)).startsWith(taal),'taal van de pagina');ok((await p.$eval('#navigation a[href="#stemmingen"]',e=>e.textContent))===menu[taal],'menu '+taal);
   for(const h of [...PAGINAS,'over-bronnen','over-tellen','over-beperkingen','over-fout',...voorbeelden(),'K1590','W'+euWet()[0]]){await p.go(h,140);const fout=(await zicht(p)).filter(t=>NL.test(t));ok(!fout.length,taal+' '+h+': '+fout.slice(0,3).join(' | '));ok(!NL.test(await p.title()),taal+' titel van '+h+': '+await p.title())}
   await p.shot('taal-'+taal);await p.done()}
  // kiezen met de knop, op dezelfde plek blijven, en terug naar het Nederlands
  const p=await open(b,'#voorstellen',1300,900);await p.evaluate(()=>scrollTo(0,900));await sleep(100);
  const wissel=async t=>{await Promise.all([p.waitForNavigation(),p.evaluate(t=>document.querySelector('[data-taal='+t+']').click(),t)]);await p.waitForFunction(()=>!document.getElementById('loading')&&!document.documentElement.classList.contains('wacht'));await sleep(200)};
  await wissel('fr');let s=await p.staat();ok(s.hash==='#voorstellen'&&Math.abs(s.y-900)<80&&/Législation|Propositions/.test(s.kop),'naar het Frans '+JSON.stringify(s));ok((await p.$eval('[data-taal=fr]',e=>e.getAttribute('aria-pressed')))==='true','knop FR');
  await wissel('nl');s=await p.staat();ok(!/Législation|Propositions/.test(s.kop)&&(await p.evaluate(()=>document.documentElement.lang)).startsWith('nl'),'terug naar het Nederlands '+s.kop);await p.done();
  // een taal via het adres, en een taalbestand dat ontbreekt
  const ctx=await b.createBrowserContext(),q=await ctx.newPage();q.setDefaultTimeout(PATIENCE);await q.goto(url+'?taal=de#week');await q.waitForFunction(()=>!document.getElementById('loading'));ok((await q.evaluate(()=>document.documentElement.lang)).startsWith('de'),'taal via het adres');await ctx.close();
  const c2=await b.createBrowserContext(),z=await c2.newPage(),errs=[];z.setDefaultTimeout(PATIENCE);z.on('pageerror',e=>errs.push(e.message));await z.setRequestInterception(true);z.on('request',r=>/taal-fr\.js/.test(r.url())?r.abort():r.continue());await z.evaluateOnNewDocument(()=>{try{localStorage.setItem('plenair-taal','fr')}catch{}});await z.goto(url+'#week');await z.waitForFunction(()=>!document.getElementById('loading'));ok((await z.evaluate(()=>[document.documentElement.lang.slice(0,2),getComputedStyle(document.body).visibility,document.querySelector('#navigation a[href="#stemmingen"]').textContent].join()))==='nl,visible,Stemmingen','zonder taalbestand gewoon Nederlands');ok(!errs.length,errs.join());await c2.close()},
 async taalcijfers(b){
  // dezelfde aantallen in elke taal: een vertaling mag geen filter of telling veranderen
  const tel=async taal=>{const p=await open(b,'#overzicht',1300,1000,false,taal),uit={};for(const h of PAGINAS.filter(h=>h!=='over')){await p.go(h,140);uit[h]=await p.evaluate(()=>['.open','.billrow','.committee','.minister','.sitday','.voteRow','circle','.eulijst li','table tr','.strip b','.kindtabs b','.minister b','.eutegel b'].map(s=>{const l=[...document.querySelectorAll('#main '+s)].filter(e=>e.checkVisibility());return / b$/.test(s)?l.map(e=>e.textContent.replace(/\D/g,'')).join('.'):l.length}).join(' '))}await p.done();return uit};
  const [nl,...rest]=await Promise.all(['','fr','de','en'].map(tel));rest.forEach((r,i)=>{for(const h in nl)ok(r[h]===nl[h],['fr','de','en'][i]+' '+h+': '+r[h]+' maar '+nl[h])})},
 async taalzoeken(b){
  const Z={fr:['pension','prisons','l’avortement','énergie nucléaire','intelligence artificielle','Demir'],de:['Rente','Gefängnisse','künstliche Intelligenz','Wärmepumpen','Demir'],en:['pension','prisons','abortion','artificial intelligence','Demir']};
  await Promise.all(Object.entries(Z).map(async([taal,vragen])=>{
   const p=await open(b,'#overzicht',1200,900,false,taal),uit=[];
   for(const q of vragen){await p.evaluate(async q=>{location.hash='#overzicht';const i=document.getElementById('query');i.value=q;i.form.requestSubmit()},q);await sleep(350);const n=(await p.$$('.found section')).length;uit.push(q+' '+n);ok(n>0,taal+': niets gevonden voor '+q)}
   // een trefwoord aanklikken, ook met een apostrof, vindt minstens het dossier zelf
   for(const id of ['K1590','K1914']){await p.go(id,300);const n=(await p.$$('#fiche .words button')).length;for(let i=0;i<n;i++){const w=await p.$$eval('#fiche .words button',(l,i)=>l[i].textContent,i);await p.$$eval('#fiche .words button',(l,i)=>l[i].click(),i);await sleep(220);const lijst=await p.$$eval('#list .open',l=>l.length);ok(lijst>0,taal+' trefwoord '+w+' vindt niets');await p.goBack();await sleep(260)}}
   console.log('zoeken',taal,uit.join(', '));await p.done()}))},
 async afdruk(b){
  // op papier: geen menu en knoppen, wel de volledige tekst
  const p=await open(b,'#K1590',1200,900);await p.emulateMediaType('print');await sleep(100);const weg=await p.$$eval('.hulp,header nav,#subnav,#search,.fichetoc,#terug,.followband,#hamburger',l=>l.filter(e=>e.checkVisibility()).map(e=>e.id||e.className));ok(!weg.length,'nog zichtbaar op papier: '+weg);ok((await p.text('#fiche')).includes('Ingediend door'),'tekst op papier');
  {const q=await open(b,'#K1590',1200,900,true);const stand=()=>q.evaluate(()=>document.documentElement.classList.contains('dark'));ok(await stand(),'begint niet donker');
   const gezien=await q.evaluate(()=>{const l=[];addEventListener('beforeprint',()=>l.push(document.documentElement.classList.contains('dark')));window.gezienDruk=l;return 1});await q.pdf({format:'A4'});await sleep(150);
   const l=await q.evaluate(()=>window.gezienDruk);ok(l.length&&!l.includes(true),'donker op papier: '+l);ok(await stand(),'na het afdrukken niet terug donker');await q.done()}if(shots){fs.mkdirSync(shots,{recursive:true});await p.pdf({path:path.join(shots,'afdruk.pdf'),format:'A4'})}await p.done()},
};
// Opent alle pagina's na elkaar op gsm-breedte en zoekt lege of kapotte delen. In vier tabbladen tegelijk.
async function nalopen(b,ids,wat){
 const delen=[0,1,2,3].map(k=>ids.filter((x,i)=>i%4===k)),bad=(await Promise.all(delen.map(async deel=>{
  const p=await open(b,'#overzicht',390,900);
  const uit=await p.evaluate(async ids=>{const out=[];for(const id of ids){
   location.hash=id;await new Promise(r=>addEventListener('hashchange',r,{once:true}));
   const f=document.getElementById('fiche'),t=f.textContent,h=document.querySelector('.intro h1').textContent,leeg=[...f.querySelectorAll('.box>h3')].find(x=>!x.nextElementSibling),dubbel=[...document.querySelectorAll('[id]')].map(e=>e.id).find((x,i,a)=>a.indexOf(x)!==i);
   const fout=f.hidden||!t?'leeg':t.match(/undefined|NaN|\[object|Infinity/)?.[0]||(h.length<4||h.length>190?'kop '+h.length:'')||(leeg?'leeg deel '+leeg.textContent:'')||(dubbel?'dubbel id '+dubbel:'')||(document.documentElement.scrollWidth>391?'te breed '+document.documentElement.scrollWidth:'');
   if(fout)out.push(id+' '+fout)}return out},deel);
  await p.done();return uit}))).flat();
 console.log(wat,ids.length,'nagelopen');ok(!bad.length,bad.length+' met een fout: '+bad.slice(0,5).join(' | '));
}
(async()=>{
 const browser=await puppeteer.launch({executablePath:EDGE,headless:'new',timeout:PATIENCE});let bad=0;
 const only=proef?['proef']:process.argv.slice(3);
 const list=Object.entries(tests).filter(([n])=>only.length?only.includes(n):n!=='proef');
 try{await Promise.all([0,1,2].map(async()=>{while(list.length){const [n,f]=list.shift(),t=Date.now(),took=()=>((Date.now()-t)/1e3).toFixed(1)+' s';try{await f(browser);console.log('OK  ',n,took())}catch(e){bad++;console.log('FOUT',n,took(),e.message)}}}))}finally{await quit(browser)}
 process.exit(bad?1:0);
})();
