// Begroting: balans, geldkaart met deelposten, grafieken per jaar en een deelbaar beeld.
const euro=x=>'€ '+(x/1000).toLocaleString('nl-BE',{minimumFractionDigits:1,maximumFractionDigits:1})+' mld.';
const pct=x=>x==null?'geen cijfer':x.toLocaleString('nl-BE',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const euLink=code=>'https://ec.europa.eu/eurostat/databrowser/view/'+code+'/default/table?lang=en';
let moneyKey=-1,moneySide='uitgaven';
const yearCharts=new Map();
// Eurostat, uitgaven naar functie (COFOG 01 tot 10)
const functions=[
 ['Algemeen bestuur','#8a5cc9','Parlementen, regeringen, belastingdiensten, buitenlandse zaken en de rente op de overheidsschuld.'],
 ['Defensie','#8797ad','Het leger, militaire hulp aan het buitenland en civiele bescherming.'],
 ['Politie, justitie en brandweer','#d0589f','Politie, brandweer, rechtbanken en gevangenissen. Officieel: openbare orde en veiligheid.'],
 ['Economische zaken','#16a49e','Vervoer, energie, landbouw, werkgelegenheid en steun aan bedrijven.'],
 ['Milieu','#5fae3f','Afval, afvalwater, vervuiling en natuur.'],
 ['Huisvesting en voorzieningen','#a8714a','Huisvesting, drinkwater en straatverlichting.'],
 ['Gezondheid','#de4a52','Ziekenhuizen, artsen en geneesmiddelen.'],
 ['Cultuur, sport en religie','#d8bd1c','Cultuur, sport, omroep en erediensten.'],
 ['Onderwijs','#ee9700','Van kleuteronderwijs tot hoger onderwijs.'],
 ['Sociale bescherming','#3f7fd0','Onder meer pensioenen, ziekte en invaliditeit, gezinnen en werkloosheid.']];
// Departement Financiën en Begroting, begrotingsaanpassing 2026, in miljoen euro (geraadpleegd 21 december 2026)
const flemish={
 uitgaven:[
  ['Onderwijs','#ee9700','Beleidsdomein Onderwijs en Vorming.',20217.363],
  ['Welzijn, gezondheid en gezin','#de4a52','Beleidsdomein Welzijn, Volksgezondheid en Gezin.',17768.858],
  ['Bestuur, buitenland en justitie','#8a5cc9','Beleidsdomein Kanselarij, Bestuur, Buitenlandse Zaken en Justitie.',6305.88],
  ['Mobiliteit en openbare werken','#3f7fd0','Beleidsdomein Mobiliteit en Openbare Werken.',6274.071],
  ['Werk, economie en landbouw','#16a49e','Beleidsdomein Werk, Economie, Wetenschap, Innovatie, Landbouw en Sociale Economie.',5986.959],
  ['Financiën en begroting','#8797ad','Beleidsdomein Financiën en Begroting.',5350.466],
  ['Omgeving','#5fae3f','Beleidsdomein Omgeving.',3345.709],
  ['Cultuur, jeugd, sport en media','#d8bd1c','Beleidsdomein Cultuur, Jeugd, Sport en Media.',1689.764],
  ['Hogere entiteiten','#a8714a','Zo staat deze post in de officiële begroting.',174.974]],
 ontvangsten:[
  ['Federale dotaties','#3f7fd0','Belastinggeld dat de federale overheid int en via de Bijzondere Financieringswet doorgeeft.',34824.295],
  ['Vlaamse personenbelasting','#ee9700','De gewestelijke opcentiemen op de personenbelasting.',10790.29],
  ['Gewestbelastingen','#de4a52','Onder meer de onroerende voorheffing, registratiebelasting, erfbelasting en verkeersbelasting.',8233.58],
  ['Geconsolideerde rechtspersonen','#16a49e','Ontvangsten van instellingen die meetellen in de Vlaamse begroting.',5959.887],
  ['Overige ontvangsten','#8797ad','Andere algemene en toegewezen ontvangsten.',2407.381]]
};
@@geldkaart.js@@
function budgetData(){
 const vl=financeLevel===2,uit=moneySide==='uitgaven';
 if(vl){
  const src=flemish[moneySide],som=src.reduce((n,x)=>n+x[3],0);
  return {vl,uit,som,name:'Vlaamse overheid',y:2026,partYear:2026,inc:62215.433,cost:67114.044,items:src.map(([label,color,text,v],i)=>({i,label,color,text,v,share:100*v/som})).sort((a,b)=>b.v-a.v)};
 }
 // Van het laatste jaar is de verdeling soms nog niet gepubliceerd: dan die van het jaar ervoor.
 const g=indexData.finance[year][financeLevel],partYear=mapYears(moneySide).filter(y=>+y<=year).at(-1)||mapYears(moneySide)[0],items=geldItems(partYear,financeLevel,moneySide),som=items.reduce((n,x)=>n+x.v,0);
 return {vl,uit,som,name:financeLevel?'Federale overheid':'Alle Belgische overheden',y:year,partYear:+partYear,inc:g[0],cost:g[1],items:items.map(x=>({...x,share:100*x.v/som})).sort((a,b)=>b.v-a.v)};
}
const coinTitle=b=>b.uit?'Waar gaat het geld naartoe?':'Waar komt het geld vandaan?';
function coinCard(b){
 const x=b.items.find(t=>t.i===moneyKey);
 if(!x)return '';
 let trend='';
 if(!b.vl){
  const [a,z]=[mapYears(moneySide)[0],b.partYear],deel=y=>{const l=geldItems(y,financeLevel,moneySide);return 100*(l.find(t=>t.i===x.i)?.v||0)/l.reduce((n,t)=>n+t.v,0)};
  if(+a<z)trend='<p class="trend">In '+a+' was dat '+pct(deel(a))+(b.uit?' van de uitgaven, in ':' van de ontvangsten, in ')+z+' '+pct(deel(z))+'.</p>';
 }
 return '<div class="coincard"><div class="coinhead"><i style="background:'+x.color+'"></i><strong>'+esc(x.label)+'</strong><b>'+euro(x.v)+'</b></div><p>'+esc(x.text)+'</p>'+(b.vl?'':'<p>Dat is € '+num(Math.round(perHoofd(x.v,b.partYear)/12))+' per inwoner per maand.</p>')+trend+'</div>';
}
function balance(b){
 const diff=b.inc-b.cost,top=Math.max(b.inc,b.cost),short=diff<0,base=100*Math.min(b.inc,b.cost)/top;
 const bar=(label,v,cls,extra)=>'<div class="balrow"><div><span>'+label+'</span><b>'+euro(v)+'</b></div><div class="balbar"><i class="'+cls+'" style="width:'+base+'%"></i>'+(extra?'<i class="'+(short?'gap':'spare')+'" style="width:'+(100-base)+'%"></i>':'')+'</div></div>';
 const days=b.y%4===0?366:365;
 return '<section class="box balance"><div class="balfig"><small>'+(b.vl?'Geraamd verschil':short?'Tekort':'Overschot')+'</small><strong class="'+(short?'minus':'plus')+'">'+euro(Math.abs(diff))+'</strong><p>'+(short?'Tegenover elke 100 euro uitgaven '+(b.vl?'staat':'stond')+' '+(100*b.inc/b.cost).toLocaleString('nl-BE',{maximumFractionDigits:1})+' euro ontvangsten.'+(b.vl?'':' Het tekort was gemiddeld '+num(Math.round(-diff/days))+' miljoen euro per dag.'):'Er kwam meer binnen dan er werd uitgegeven.')+'</p></div><div class="balrows">'+bar('Ontvangsten',b.inc,'in',!short)+bar('Uitgaven',b.cost,'out',short)+'</div></section>';
}
// Lijnen of staven per jaar. Aanwijzen toont de waarden, klikken kiest het jaar.
function timeChart(id,{series,bars,fmt,label}){
 const years=Object.keys(indexData.finance),small=innerWidth<700,W=small?340:560,H=small?210:250,L=36,R=8,T=12,B=26;
 const all=series.flatMap(s=>s.v).filter(v=>v!=null),lo0=Math.min(0,...all),hi0=Math.max(0,...all);
 const span=hi0-lo0,step=[.5,1,2,5,10,20,25,50,100,200].find(s=>span/s<=5),hi=Math.ceil(hi0/step)*step,lo=Math.floor(lo0/step)*step;
 const cell=(W-L-R)/years.length,x=i=>L+cell*(i+.5),y=v=>T+(H-T-B)*(hi-v)/(hi-lo);
 let g='';
 for(let v=lo;v<=hi+1e-9;v+=step)g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'" class="'+(Math.abs(v)<1e-9?'zero':'grid')+'"/><text x="'+(L-7)+'" y="'+(y(v)+4)+'" text-anchor="end">'+num(+v.toFixed(1))+'</text>';
 years.forEach((yr,i)=>{if(yr%(small?10:5)===0||i===years.length-1&&yr%5===0)g+='<text x="'+(i===years.length-1?W-R:x(i))+'" y="'+(H-6)+'" text-anchor="'+(i===years.length-1?'end':'middle')+'">'+yr+'</text>'});
 const at=years.indexOf(String(year));
 g+='<rect class="yearmark" x="'+(x(at)-cell/2)+'" y="'+T+'" width="'+cell+'" height="'+(H-T-B)+'"/>';
 if(bars)series[0].v.forEach((v,i)=>{g+='<rect class="'+(v<0?'minus':'plus')+(i===at?' now':'')+'" x="'+(x(i)-cell*.36)+'" width="'+cell*.72+'" y="'+y(Math.max(v,0))+'" height="'+Math.max(1,Math.abs(y(v)-y(0)))+'" rx="2"/>'});
 else for(const s of series){
  let d='',pen=false;s.v.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1);pen=true});
  g+='<path d="'+d+'" style="stroke:'+s.c+'"/>';if(s.v[at]!=null)g+='<circle cx="'+x(at)+'" cy="'+y(s.v[at])+'" r="4.5" style="fill:'+s.c+'"/>';
 }
 const read=i=>'<b>'+years[i]+'</b>'+series.map(s=>'<span>'+(bars?'':'<i style="background:'+s.c+'"></i>')+(typeof s.n==='function'?s.n(s.v[i]):s.n)+' <b>'+(s.v[i]==null?'geen cijfer':fmt(bars?Math.abs(s.v[i]):s.v[i]))+'</b></span>').join('');
 yearCharts.set(id,{years,read,at,L,R,W});
 return '<div class="readout" id="read-'+id+'">'+read(at)+'</div><svg class="chart" data-chart="'+id+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(label)+'">'+g+'</svg>';
}
function budget(){
 const money=indexData.finance,years=Object.keys(money),b=budgetData(),all=financeLevel===0;
 if(b.vl&&moneyUnit==='hoofd')moneyUnit='mld';
 if(!b.items.some(x=>x.i===moneyKey))moneyKey=-1;
 $('pick').innerHTML=b.vl?'<strong>Begrotingsaanpassing 2026</strong>':'<label>Rekeningjaar<select id="fy">'+years.slice().reverse().map(y=>option(y,y,+y===year)).join('')+'</select></label>';
 if(!b.vl)$('fy').onchange=e=>{year=+e.target.value;renderExplore();$('fy').focus()};
 const sub=b.vl?'Raming van de Vlaamse Regering. Het verschil is geen officieel begrotingssaldo.':all?'Federaal, gewesten, gemeenschappen, lokale besturen en sociale zekerheid samen. Geld dat overheden aan elkaar geven, telt niet dubbel.':'De centrale overheid volgens Eurostat, zonder de aparte socialezekerheidsfondsen.';
 const zoom=b.items.find(x=>x.i===moneyKey&&x.subs),lijst=zoom?kaartDelen(b):b.items;
 const source=b.vl?external('https://www.vlaanderen.be/departement-financien-en-begroting/begroting/in-cijfers/'+moneySide,'Departement Financiën en Begroting'):b.uit?external(euLink('gov_10a_exp'),'Eurostat · uitgaven naar functie'):external(euLink('gov_10a_main'),'Eurostat · ontvangsten')+' &nbsp; '+external(euLink('gov_10a_taxag'),'Eurostat · belastingen');
 const related=dossiers.filter(r=>r.level===(b.vl?2:1)&&/begroting|financiewet|programmadecreet/.test(norm(r.title))).sort((a,c)=>c.d.localeCompare(a.d));
 const col=(k,l,f=1)=>years.map(y=>money[y][l][k]==null?null:money[y][l][k]*f);
 $('feature').innerHTML='<div class="heading"><h2>'+b.name+' · '+b.y+'</h2></div><p class="muted explanation">'+sub+'</p>'+balance(b)+
 '<a class="callout eigenlink" href="#jouw-begroting"><small>Zelf proberen</small><b>Hoe zou jij de begroting oplossen?</b><span>Begin met een leeg blad en verdeel het geld zelf.</span><i>Maak je eigen begroting '+icon('arrow')+'</i></a>'+
 '<section class="box money"><div class="heading"><h2>'+coinTitle(b)+'</h2><div class="switch" role="group" aria-label="Uitgaven of ontvangsten">'+['uitgaven','ontvangsten'].map(k=>'<button data-side="'+k+'" aria-pressed="'+(k===moneySide)+'">'+(k==='uitgaven'?'Uitgaven':'Ontvangsten')+'</button>').join('')+'</div></div>'+
 '<div class="kaartbalk"><p class="muted">'+(zoom?'De percentages tonen het aandeel binnen deze post.':b.partYear!==b.y?'Verdeling van '+b.partYear+'. Voor '+b.y+' is die nog niet beschikbaar.':'Hoe groter het vlak, hoe meer geld.')+'</p><label>Toon<select id="eenheid">'+[['mld','miljard euro'],...(b.vl?[]:[['hoofd','per inwoner per maand']]),['honderd','op elke 100 euro']].map(([k,l])=>option(k,l,k===moneyUnit)).join('')+'</select></label></div>'+
 (zoom?'<div class="kaartpad"><button class="button" data-money="'+zoom.i+'">← '+(b.uit?'Alle uitgaven':'Alle ontvangsten')+'</button><h3>'+esc(zoom.label)+'</h3></div>':'')+
 geldkaart(b)+'<div aria-live="polite">'+(coinCard(b)||'<p class="muted kaarttip">'+(b.uit&&!b.vl&&b.items[0].subs?'Klik op een vlak om de deelposten te zien.':'Klik op een vlak voor meer uitleg.')+'</p>')+'</div>'+
 '<div class="moneylist">'+lijst.map(x=>zoom?'<div class="post"><i style="background:'+x.color+'"></i><span>'+esc(x.label)+'<small>'+bedrag(x.v,b)+'</small></span><b>'+pct(x.share)+'</b></div>':'<button data-money="'+x.i+'" aria-pressed="'+(x.i===moneyKey)+'"><i style="background:'+x.color+'"></i><span>'+esc(x.label)+'<small>'+bedrag(x.v,b)+'</small></span><b>'+pct(x.share)+'</b></button>').join('')+'</div><div class="moneyfoot"><p class="note">'+source+'</p><button class="button" id="moneyPng">'+icon('download')+'Download als post</button></div></section>'+
 (b.vl?'':'<div class="chartgrid"><section class="box"><h3>Ontvangsten en uitgaven</h3><p class="muted">In miljard euro, zonder correctie voor inflatie</p>'+timeChart('geld',{series:[{n:'Ontvangsten',c:'#3f7fd0',v:col(0,financeLevel,.001)},{n:'Uitgaven',c:'#ee9700',v:col(1,financeLevel,.001)}],fmt:v=>euro(v*1000),label:'Ontvangsten en uitgaven per jaar'})+'</section>'+
 '<section class="box"><h3>Tekort of overschot</h3><p class="muted">In miljard euro. Onder nul is een tekort.</p>'+timeChart('saldo',{bars:true,series:[{n:v=>v<0?'Tekort':'Overschot',v:col(2,financeLevel,.001)}],fmt:v=>euro(v*1000),label:'Tekort of overschot per jaar'})+'</section>'+
 (all?'<section class="box"><h3>Schuld tegenover de EU</h3><p class="muted">In procent van wat het land in een jaar verdient (bbp)</p>'+timeChart('schuld',{series:[{n:'België',c:'#ee9700',v:col(2,2)},{n:'EU-27',c:'#3f7fd0',v:col(3,2)}],fmt:pct,label:'Overheidsschuld in procent van het bbp'})+'</section><section class="box"><h3>Saldo tegenover de EU</h3><p class="muted">In procent van het bbp. Onder nul is een tekort.</p>'+timeChart('eu',{series:[{n:'België',c:'#ee9700',v:col(0,2)},{n:'EU-27',c:'#3f7fd0',v:col(1,2)}],fmt:pct,label:'Begrotingssaldo in procent van het bbp'})+'</section>':'')+'</div><p class="note">Klik in een grafiek om een jaar te kiezen. '+external(euLink('gov_10a_main'),'Eurostat · jaarrekeningen')+(all?' &nbsp; '+external(euLink('gov_10dd_edpt1'),'Eurostat · schuld en saldo'):'')+'</p>')+
 '<section class="box rows budgetbills"><h3>Recente begrotingsdossiers</h3><p class="muted">'+(b.vl?'Vlaams Parlement':'Federale Kamer')+(b.vl?'':', los van het gekozen jaar')+'</p>'+related.slice(0,4).map(r=>billRow(r,stageTag(stageOf(r)))).join('')+'<button class="more" data-budget>Zoek op begroting '+icon('arrow')+'</button></section>';
 $('moneyPng').onclick=budgetPoster;$('eenheid').onchange=e=>{moneyUnit=e.target.value;renderExplore();$('eenheid').focus()};pasKaart();
}
// Eén opzet voor alle beelden van de begroting: logo, titel en bron.
function geldDoek(titel,onder,bron){
 const doek=document.createElement('canvas');doek.width=1080;doek.height=1350;const c=doek.getContext('2d');
 const text=(s,x,y,size,color='#fff',weight=700,align='left',max=924)=>{s=V(s);do{c.font=weight+' '+size+'px Bahnschrift, Arial, sans-serif';size--}while(c.measureText(s).width>max&&size>18);c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,x,y)};
 c.fillStyle='#011736';c.fillRect(0,0,1080,1350);c.drawImage(sheet,384,0,384,80,74,56,384,80);c.fillStyle='#ee9700';c.fillRect(78,172,90,9);
 text(titel,78,252,62);text(onder,78,302,32,'#d7e6fb',400);
 c.fillStyle='#324663';c.fillRect(78,1254,924,2);text(bron,78,1298,25,'#d7e6fb',400);
 return {doek,c,text,klaar:naam=>{const a=document.createElement('a');a.href=doek.toDataURL();a.download=naam;a.click()}};
}
function budgetPoster(){
 const b=budgetData(),delen=kaartDelen(b),zoom=delen[0]?.sub&&b.items.find(x=>x.i===moneyKey);
 const eenheid={mld:'',hoofd:'per inwoner per maand',honderd:'op elke 100 euro'}[moneyUnit];
 const {c,text,klaar}=geldDoek(zoom?zoom.label:coinTitle(b),[b.name,b.partYear+(b.vl?' (raming)':''),eenheid].filter(Boolean).map(V).join(' · '),b.vl?'Bron  Departement Financiën en Begroting · begrotingsaanpassing 2026':b.uit?'Bron  Eurostat · uitgaven naar functie':'Bron  Eurostat · ontvangsten en belastingen');
 const klein=[],pos=vlakken(delen.map(x=>x.v),0,0,924,760);
 delen.forEach((x,k)=>{
  const [l,t,w,h]=pos[k],X=78+l+3,Y=340+t+3,B=Math.max(2,w-6),H=Math.max(2,h-6),kleur=letterkleur(x.color),ruim=B-28;
  c.beginPath();c.roundRect(X,Y,B,H,Math.min(12,B/4,H/4));c.fillStyle=x.color;c.fill();
  // De naam over hoogstens drie regels, zo groot als het vlak toelaat.
  const naam=V(x.kort).split(' '),geld=bedrag(x.v,b);let regels,size=Math.min(44,Math.sqrt(w*h)/6.2);
  for(;size>=20;size-=1){
   c.font='700 '+size+'px Bahnschrift, Arial, sans-serif';regels=[''];
   for(const d of naam){const s=(regels.at(-1)+' '+d).trim();if(regels.at(-1)&&c.measureText(s).width>ruim)regels.push(d);else regels[regels.length-1]=s}
   if(regels.every(r=>c.measureText(r).width<=ruim)&&c.measureText(V(geld)).width<=ruim&&(regels.length+1)*size*1.18+20<=H)break;
  }
  if(size<20){klein.push(x);return}
  regels.forEach((r,n)=>{c.fillStyle=kleur;c.textAlign='left';c.font='700 '+size+'px Bahnschrift, Arial, sans-serif';c.fillText(r,X+14,Y+12+size*(1+n*1.14))});
  c.font='400 '+size+'px Bahnschrift, Arial, sans-serif';c.fillText(V(geld),X+14,Y+14+size*(1+regels.length*1.14));
 });
 klein.slice(0,8).forEach((x,k)=>{const X=78+(k%2)*470,Y=1142+Math.floor(k/2)*(klein.length>6?31:38);c.beginPath();c.arc(X+10,Y-9,10,0,7);c.fillStyle=x.color;c.fill();text(x.kort,X+30,Y,26,'#fff',400,'left',280);text(bedrag(x.v,b),X+440,Y,26,'#fff',700,'right',150)});
 klaar('Plenair-begroting-'+['belgie','federaal','vlaams'][financeLevel]+'-'+b.partYear+'-'+moneySide+(zoom?'-'+moneyKey:'')+'.png');
}
const chartYear=(svg,e)=>{const m=yearCharts.get(svg.dataset.chart),r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*m.W/r.width;return Math.max(0,Math.min(m.years.length-1,Math.floor((x-m.L)/((m.W-m.L-m.R)/m.years.length))))};
let readChart='';
document.addEventListener('pointermove',e=>{
 const svg=e.target.closest?.('.chart'),id=svg?.dataset.chart||'';
 if(readChart&&readChart!==id&&$('read-'+readChart)){const m=yearCharts.get(readChart);$('read-'+readChart).innerHTML=m.read(m.at)}
 readChart=id;if(svg)$('read-'+id).innerHTML=yearCharts.get(id).read(chartYear(svg,e));
});
document.addEventListener('click',e=>{
 if(page!=='begroting')return;
 const svg=e.target.closest('.chart');
 if(svg){year=+yearCharts.get(svg.dataset.chart).years[chartYear(svg,e)];renderExplore();return}
 const b=e.target.closest('button'),key=b?.dataset.money!=null?+b.dataset.money:null;
 // Vanuit de lijst terug naar boven, zodat je de kaart ziet veranderen.
 if(key!=null){moneyKey=moneyKey===key?-1:key;renderExplore();const k=document.querySelector('[data-money="'+key+'"]');k.focus({preventScroll:true});const top=document.querySelector('.money').getBoundingClientRect().top;if(top<-60||top>innerHeight*.7)document.querySelector('.money').scrollIntoView({block:'start'})}
 if(b?.dataset.side){moneySide=b.dataset.side;moneyKey=-1;renderExplore();document.querySelector('[data-side="'+moneySide+'"]').focus({preventScroll:true})}
 if(b?.dataset.part!=null)moneyKey=-1;
});
