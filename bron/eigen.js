// === Jouw begroting: begin met een leeg blad en verdeel het geld zelf ===
// [sleutel, naam, uitleg, kleur, functie van Eurostat, deelposten]. Samen met de rente zijn dit alle uitgaven.
const eigenPosten=[
 ['pen','Pensioenen en ouderenzorg','Rustpensioenen, overlevingspensioenen en hulp aan ouderen.','#3f7fd0',9,[2,3]],
 ['gez','Gezondheid','Ziekenhuizen, artsen en geneesmiddelen.','#de4a52',6],
 ['ond','Onderwijs','Van kleuteronderwijs tot hoger onderwijs.','#ee9700',8],
 ['bes','Bestuur en buitenland','Parlementen, regeringen, belastingdiensten, ontwikkelingshulp en basisonderzoek.','#8a5cc9',0,[1,2,3,4,5,6,8,9]],
 ['zie','Ziekte en handicap','Uitkeringen bij ziekte of invaliditeit en steun voor mensen met een handicap.','#74a9e6',9,[1]],
 ['eco','Economie en werk','Steun aan bedrijven en jobs, energie, landbouw en onderzoek.','#16a49e',3,[1,2,3,4,6,7,8,9]],
 ['ver','Vervoer','Wegen, spoor, bus, tram en waterwegen.','#7fd0c4',3,[5]],
 ['kin','Gezinnen en kinderen','Onder meer kinderbijslag, moederschapsuitkeringen en kinderopvang.','#2a5a9e',9,[4]],
 ['vei','Politie, justitie en brandweer','Politie, brandweer, rechtbanken en gevangenissen.','#d0589f',2],
 ['arm','Armoede en andere steun','Onder meer leefloon, hulp bij de huur en opvang van asielzoekers.','#a9c8ee',9,[6,7,8,9]],
 ['def','Defensie','Het leger, militaire hulp aan het buitenland en civiele bescherming.','#8797ad',1],
 ['cul','Cultuur, sport en religie','Cultuur, sport, omroep en erediensten.','#d8bd1c',7],
 ['mil','Milieu','Afval, afvalwater, vervuiling en natuur.','#5fae3f',4],
 ['wer','Werkloosheid','Uitkeringen voor wie geen werk heeft.','#5b8f9f',9,[5]],
 ['won','Wonen en voorzieningen','Huisvesting, drinkwater en straatverlichting.','#a8714a',5]];
const RENTE='#5d6f88';
let eigen={niv:0,v:{},t:{}},eigenDeel=false;
try{const e=JSON.parse(localStorage.getItem('plenair-begroting'));if(e&&[0,2].includes(e.niv)&&e.v&&e.t)eigen=e}catch{}
const rond1=x=>Math.round(x*10)/10;
// Alles in miljard euro. 'nu' is het bedrag van vandaag, v het bedrag van de bezoeker (leeg = nog niet ingevuld).
function eigenBasis(){
 if(eigen.niv===2){
  const maak=(l,s)=>l.map(([label,color,text,v],i)=>({k:s+i,label,color,text,nu:v/1000}));
  return {jaar:2026,vast:0,uit:maak(flemish.uitgaven,'v'),in:maak(flemish.ontvangsten,'t'),wie:'Vlaamse overheid'};
 }
 const jaar=mapYears('uitgaven',0).filter(y=>mapYears('ontvangsten',0).includes(y)).at(-1),g=indexData.finance[jaar][0],inw=indexData.finance[jaar][3];
 return {jaar:+jaar,wie:'Alle Belgische overheden',vast:g[4][0][6]/1000,inwoners:inw[0],bbp:inw[1]/1000,
  uit:eigenPosten.map(([k,label,text,color,f,nr])=>({k,label,text,color,nu:(nr?nr.reduce((n,x)=>n+g[4][f][x-1],0):g[3][f])/1000})),
  in:inkomsten.map(([label,color,text],i)=>({k:'t'+i,label,color,text,nu:g[5][i]/1000}))};
}
// Wie exact het bedrag van vandaag kiest, rekent met het niet-afgeronde cijfer.
const kies=(x,v)=>v==null?null:Math.abs(v-rond1(x.nu))<.05?x.nu:v;
function eigenSom(){
 const b=eigenBasis(),uit=b.uit.map(x=>({...x,v:kies(x,eigen.v[x.k])})),ont=b.in.map(x=>({...x,v:kies(x,eigen.t[x.k])??x.nu}));
 const som=(l,k)=>l.reduce((n,x)=>n+(x[k]||0),0),inc=som(ont,'v'),cost=b.vast+som(uit,'v'),nuIn=som(b.in,'nu'),nuUit=b.vast+som(b.uit,'nu');
 return {...b,uit,in:ont,inc,cost,saldo:inc-cost,nuIn,nuUit,nuSaldo:nuIn-nuUit,gekozen:uit.filter(x=>x.v!=null).length};
}
const mld=x=>euro(x*1000),plusmin=x=>(x>0?'+ ':'− ')+mld(Math.abs(x));
const gelijk=s=>Math.abs(s.saldo)<.05;
function eigenHal(s){
 const plek=seats(100),delen=[...(s.vast?[{label:'Rente op de schuld',color:RENTE,v:s.vast}]:[]),...s.uit.filter(x=>x.v>0)];
 let k=0,tot=0;const kleur=plek.map((_,n)=>{const p=(n+.5)*s.inc/100;while(k<delen.length&&tot+delen[k].v<=p)tot+=delen[k++].v;return delen[k]});
 // Wat je leent, past niet meer in het halfrond en komt er in een rand omheen.
 const extra=s.saldo<-.05?Math.max(1,Math.round(-100*s.saldo/s.inc)):0,rand=Math.min(extra,46);
 const buiten=Array.from({length:rand},(_,n)=>{const a=Math.PI*(1-(n+.5)/46);return '<circle class="leen" cx="'+(Math.cos(a)*117).toFixed(1)+'" cy="'+(-Math.sin(a)*117).toFixed(1)+'" r="3.4"/>'}).join('');
 const [klein,groot]=gelijk(s)?['Je begroting is','in evenwicht']:s.saldo>0?['Nog te verdelen',mld(s.saldo)]:['Je leent',mld(-s.saldo)];
 return '<div class="ebkern"><span>'+klein+'</span><b class="'+(s.saldo<-.05?'minus':'')+'">'+groot+'</b></div><div class="ebhal"><svg viewBox="-123 -123 246 130" role="img" aria-label="'+esc(klein+' '+groot)+'">'+plek.map(([x,y],n)=>'<circle cx="'+(x*100).toFixed(1)+'" cy="'+(-y*100).toFixed(1)+'" r="'+(kleur[n]?5:4.4)+'"'+(kleur[n]?' style="fill:'+kleur[n].color+'"':' class="open"')+'>'+(kleur[n]?'<title>'+esc(kleur[n].label)+'</title>':'')+'</circle>').join('')+buiten+'</svg></div>';
}
function eigenStand(s){
 const p=s.bbp?-100*s.saldo/s.bbp:0;
 return eigenHal(s)+'<p class="ebsleutel">1 bol = '+mld(s.inc/100)+(s.saldo<-.05?' · rode bollen zijn geleend':'')+'</p><dl class="ebtotaal"><div><dt>Ontvangsten</dt><dd>'+mld(s.inc)+'</dd></div><div><dt>Uitgaven</dt><dd>'+mld(s.cost)+'</dd></div><div class="ebsaldo"><dt>'+(s.saldo<-.05?'Tekort':'Nog over')+'</dt><dd class="'+(s.saldo<-.05?'minus':'')+'">'+mld(Math.abs(s.saldo))+'</dd></div></dl>'+
 (s.bbp&&s.saldo<-.05?'<p class="note">Je tekort is '+pct(p)+' van het bbp. '+(p>3?'Dat is boven de Europese grens van 3%.':'Dat is binnen de Europese grens van 3%.')+'</p>':'')+
 '<p class="note">'+(s.nuSaldo<0?'Het echte tekort in '+s.jaar+': '+mld(-s.nuSaldo):'')+'</p>';
}
const eigenBalk=s=>'<span>'+(gelijk(s)?'Precies in evenwicht':s.saldo>0?'Nog te verdelen':'Je leent')+'</span><b class="'+(s.saldo<-.05?'minus':'')+'">'+(gelijk(s)?mld(s.cost):mld(Math.abs(s.saldo)))+'</b><i><u style="width:'+Math.min(100,100*s.cost/s.inc)+'%"></u></i>';
const eigenNu=x=>{const v=x.v;return v==null?'':Math.abs(v-x.nu)<.001?'evenveel':plusmin(v-x.nu)};
function eigenRij(x,soort){
 const v=x.v??0,top=rond1(rond1(x.nu)*2),id='eb-'+x.k;
 return '<div class="ebrij" data-eb="'+x.k+'"><div class="ebkop"><i style="background:'+x.color+'"></i><label for="'+id+'">'+esc(x.label)+'</label><output for="'+id+'">'+mld(v)+'</output></div>'+
 '<div class="ebschuif"><button data-ebstap="-1" aria-label="Minder"><span aria-hidden="true">−</span></button><div><input type="range" id="'+id+'" min="0" max="'+top+'" step="0.1" value="'+rond1(v)+'" style="--vol:'+100*v/top+'%;--kleur:'+x.color+'" aria-valuetext="'+V(mld(v))+'"></div><button data-ebstap="1" aria-label="Meer"><span aria-hidden="true">+</span></button></div>'+
 '<div class="ebvoet"><button class="ebnu" data-ebnu>'+'Nu '+mld(x.nu)+'</button><span class="ebverschil">'+eigenNu(x)+'</span></div><p>'+esc(x.text)+'</p></div>';
}
function eigenResultaat(s){
 const anders=[...s.uit.filter(x=>x.v!=null),...s.in].map(x=>({...x,d:x.v-x.nu})).filter(x=>Math.abs(x.d)>.05).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,8),top=Math.abs(anders[0]?.d||1);
 return '<h2>Jouw keuzes naast die van nu</h2><p class="muted">Je vulde '+s.gekozen+' van de '+s.uit.length+' domeinen in.</p>'+(anders.length?'<div class="ebanders">'+anders.map(x=>'<div class="'+(x.d<0?'min':'plus')+'"><span>'+esc(x.label)+(x.k[0]==='t'&&/^t\d/.test(x.k)?' <small>ontvangsten</small>':'')+'</span><i><u style="width:'+50*Math.abs(x.d)/top+'%;background:'+x.color+'"></u></i><b>'+plusmin(x.d)+'</b></div>').join('')+'</div>':'<p>'+(s.gekozen?'Tot nu toe kies je hetzelfde als vandaag.':'Verschuif een domein en je ziet hier wat jij anders doet.')+'</p>')+
 '<div class="actions"><button class="button primary" data-ebpng>'+icon('download')+'Download als post</button><button class="button" data-eblink>'+icon('link')+'Kopieer de link</button></div><p class="note" id="ebmelding" role="status"></p>';
}
function eigenPagina(){
 const s=eigenSom(),vl=eigen.niv===2;
 $('feature').innerHTML=(eigenDeel?'<p class="box ebgedeeld">Je bekijkt een gedeelde begroting. Pas ze gerust aan of begin zelf met een leeg blad.</p>':'')+
 '<div class="explorebar"><div class="switch" role="group" aria-label="Welke begroting?"><button data-ebniv="0" aria-pressed="'+!vl+'">België</button><button data-ebniv="2" aria-pressed="'+vl+'">Vlaams</button></div><div class="ebstart"><button class="button" data-ebleeg>Leeg blad</button><button class="button" data-ebecht>Begin met de echte begroting</button></div></div>'+
 '<p class="muted explanation">'+(vl?'De Vlaamse begroting, volgens de raming van 2026.':'Federaal, gewesten, gemeenschappen, lokale besturen en sociale zekerheid samen, met de cijfers van '+s.jaar+'.')+' Verschuif de balken. De streep in het midden is het bedrag van nu.</p>'+
 '<div class="ebbalk" id="ebbalk" aria-hidden="true">'+eigenBalk(s)+'</div><div class="ebgrid"><aside class="box ebstand" id="ebstand">'+eigenStand(s)+'</aside><div><section class="box eblijst"><h2>Waar geef je geld aan uit?</h2>'+
 (s.vast?'<div class="ebvast"><i style="background:'+RENTE+'"></i><div><b>Rente op de schuld</b><p>Deze uitgave ligt vast. De schuld bestaat al, dus de rente moet betaald worden.</p></div><strong>'+mld(s.vast)+'</strong></div>':'')+s.uit.map(x=>eigenRij(x,'v')).join('')+'</section>'+
 '<details class="box eblijst ebin"'+(s.in.some(x=>Math.abs(x.v-x.nu)>.05)?' open':'')+'><summary><h2>Wil je meer of minder ontvangen?</h2><span>De ontvangsten staan op de bedragen van nu. Pas ze hier aan.</span></summary>'+s.in.map(x=>eigenRij(x,'t')).join('')+'</details>'+
 '<section class="box ebresultaat" id="ebresultaat">'+eigenResultaat(s)+'</section></div></div>'+
 '<p class="note">Dit is een rekenoefening. In het echt liggen veel uitgaven vast in wetten en contracten, en een andere belasting verandert ook wat mensen kopen en verdienen. Dat rekenen we niet mee. Je keuzes blijven in deze browser. '+(vl?external('https://www.vlaanderen.be/departement-financien-en-begroting/begroting/in-cijfers/uitgaven','Departement Financiën en Begroting'):external(euLink('gov_10a_exp'),'Eurostat · uitgaven naar functie')+' &nbsp; '+external(euLink('gov_10a_main'),'Eurostat · ontvangsten'))+'</p>';
 wegwijs();
}
// Tijdens het schuiven alleen de cijfers vernieuwen, zodat de schuif vast blijft.
function eigenVernieuw(k){
 const s=eigenSom(),x=[...s.uit,...s.in].find(x=>x.k===k),rij=document.querySelector('[data-eb="'+k+'"]');
 if(x&&rij){const v=x.v??0,inp=rij.querySelector('input');rij.querySelector('output').innerHTML=mld(v);rij.querySelector('.ebverschil').innerHTML=eigenNu(x);inp.style.setProperty('--vol',100*v/inp.max+'%');inp.setAttribute('aria-valuetext',V(mld(v)));if(Math.abs(inp.value-rond1(v))>.01)inp.value=rond1(v)}
 $('ebstand').innerHTML=eigenStand(s);$('ebbalk').innerHTML=eigenBalk(s);$('ebresultaat').innerHTML=eigenResultaat(s);
 eigenBewaar();
}
function eigenBewaar(){try{localStorage.setItem('plenair-begroting',JSON.stringify(eigen))}catch{}}
function eigenZet(k,v){
 const s=eigenBasis(),x=[...s.uit,...s.in].find(x=>x.k===k);if(!x)return;
 const w=Math.max(0,Math.min(rond1(rond1(x.nu)*2),rond1(v)));
 if(s.in.includes(x)){if(Math.abs(w-rond1(x.nu))<.05)delete eigen.t[k];else eigen.t[k]=w}else eigen.v[k]=w;
 eigenVernieuw(k);
}
// De link bevat alleen de bedragen, in tienden van een miljard: 0.<uitgaven>.<ontvangsten>
function eigenCode(){
 const b=eigenBasis(),zet=(l,o)=>l.map(x=>o[x.k]==null?'':Math.round(o[x.k]*10).toString(36)).join('-').replace(/-+$/,'');
 return [eigen.niv,zet(b.uit,eigen.v),zet(b.in,eigen.t)].join('.');
}
function eigenLaad(code){
 const m=code.match(/^([02])\.([0-9a-z-]*)\.([0-9a-z-]*)$/);if(!m)return;
 const oud=eigen;eigen={niv:+m[1],v:{},t:{}};
 const b=eigenBasis();
 [[b.uit,m[2],eigen.v],[b.in,m[3],eigen.t]].forEach(([l,s,o])=>s.split('-').forEach((c,i)=>{const n=parseInt(c,36)/10;if(c&&l[i]&&n>=0)o[l[i].k]=Math.min(n,rond1(rond1(l[i].nu)*2))}));
 eigenDeel=true;history.replaceState(history.state,'','#jouw-begroting');
}
function eigenPoster(){
 const s=eigenSom(),vl=eigen.niv===2,vlak=gelijk(s)?'Mijn begroting is in evenwicht':s.saldo>0?'Ik heb nog '+mld(s.saldo)+' over':'Ik leen '+mld(-s.saldo);
 const {c,text,klaar}=geldDoek(vlak,s.wie+' · '+s.jaar,'plenair.be · Bron  '+(vl?'Departement Financiën en Begroting':'Eurostat'));
 text('Mijn begroting',1002,122,40,'#ffb02e',700,'right',440);
 const delen=[...(s.vast?[{label:'Rente op de schuld',color:RENTE,v:s.vast}]:[]),...s.uit.filter(x=>x.v>0)];let k=0,tot=0;
 const bol=(x,y,r,vul,rand)=>{c.beginPath();c.arc(x,y,r,0,7);if(vul){c.fillStyle=vul;c.fill()}if(rand){c.strokeStyle=rand;c.lineWidth=3;c.stroke()}};
 seats(100).forEach(([x,y],n)=>{const p=(n+.5)*s.inc/100;while(k<delen.length&&tot+delen[k].v<=p)tot+=delen[k++].v;bol(540+x*350,740-y*350,delen[k]?17:14,delen[k]?.color,delen[k]?'':'#52698a')});
 const leen=s.saldo<-.05?Math.min(46,Math.max(1,Math.round(-100*s.saldo/s.inc))):0;for(let n=0;n<leen;n++){const a=Math.PI*(1-(n+.5)/46);bol(540+Math.cos(a)*408,740-Math.sin(a)*408,12,'#ff6b78')}
 text('Uitgaven',540,660,28,'#d7e6fb',400,'center',300);text(mld(s.cost),540,718,54,'#fff',700,'center',310);
 const rijen=[...delen].sort((a,b)=>b.v-a.v),laatste=rijen.slice(0,16);
 // Alle namen even groot: zo groot als de langste toelaat.
 const naam=x=>V(KORT[x.label]||x.label);let maat=27;for(;maat>18;maat--){c.font='400 '+maat+'px Bahnschrift, Arial, sans-serif';if(laatste.every(x=>c.measureText(naam(x)).width<276))break}
 laatste.forEach((x,i)=>{const X=78+(i%2)*474,Y=812+Math.floor(i/2)*52;bol(X+12,Y-9,11,x.color);text(naam(x),X+34,Y,maat,'#fff',400,'left',276);text(mld(x.v),X+450,Y,maat,'#fff',700,'right',140)});
 if(!rijen.length)text('Nog leeg',540,900,40,'#d7e6fb',400,'center');
 klaar('Plenair-mijn-begroting.png');
}
document.addEventListener('input',e=>{const r=e.target.closest?.('.ebrij');if(r)eigenZet(r.dataset.eb,+e.target.value)});
document.addEventListener('click',async e=>{
 if(page!=='jouw-begroting')return;
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,rij=b.closest('.ebrij');
 if(rij){
  const s=eigenSom(),x=[...s.uit,...s.in].find(x=>x.k===rij.dataset.eb);
  if(d.ebnu!=null)eigenZet(x.k,x.nu);
  if(d.ebstap){const stap=x.nu>=15?1:x.nu>=4?.5:.1;eigenZet(x.k,rond1(x.v??0)+d.ebstap*stap)}
  return;
 }
 const opnieuw=sel=>{eigenBewaar();eigenPagina();document.querySelector(sel)?.focus({preventScroll:true})};
 if(d.ebniv!=null){eigen={niv:+d.ebniv,v:{},t:{}};eigenDeel=false;opnieuw('[data-ebniv="'+d.ebniv+'"]')}
 if(d.ebleeg!=null){eigen={niv:eigen.niv,v:{},t:{}};eigenDeel=false;opnieuw('[data-ebleeg]')}
 if(d.ebecht!=null){eigen.v=Object.fromEntries(eigenBasis().uit.map(x=>[x.k,rond1(x.nu)]));eigen.t={};eigenDeel=false;opnieuw('[data-ebecht]')}
 if(d.ebpng!=null)eigenPoster();
 if(d.eblink!=null){
  const link=(location.protocol==='file:'?'https://plenair.be/':location.origin+location.pathname)+'#jouw-begroting/'+eigenCode();
  try{await navigator.clipboard.writeText(link);$('ebmelding').textContent='De link is gekopieerd. Wie hem opent, ziet jouw begroting.'}catch{window.prompt(V('Kopieer de link'),link)}
 }
});
