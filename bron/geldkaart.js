// === Geldkaart: elk vlak is even groot als het bedrag. Klik op een vlak voor de deelposten. ===
// Deelposten van Eurostat per functie: [naam, nummers]. Kleine restposten staan samen.
const deelposten=[
 [['Rente op de schuld',[7]],['Bestuur, belastingen en buitenland',[1]],['Algemene diensten',[3]],['Basisonderzoek',[4]],['Ontwikkelingshulp',[2]],['Geld voor andere overheden',[8]],['Overige',[5,6,9]]],
 [['Leger',[1]],['Militaire hulp aan het buitenland',[3]],['Civiele bescherming',[2]],['Overige',[4,5,6,7,8,9]]],
 [['Politie',[1]],['Brandweer',[2]],['Rechtbanken',[3]],['Gevangenissen',[4]],['Overige',[5,6,7,8,9]]],
 [['Werk en steun aan bedrijven',[1]],['Vervoer',[5]],['Onderzoek',[8]],['Landbouw en visserij',[2]],['Energie',[3]],['Post en telecom',[6]],['Industrie en bouw',[4]],['Handel, toerisme en overige',[7,9]]],
 [['Afval',[1]],['Afvalwater',[2]],['Strijd tegen vervuiling',[3]],['Natuur en landschap',[4]],['Overige',[5,6,7,8,9]]],
 [['Huisvesting',[1]],['Inrichting van buurten',[2]],['Drinkwater',[3]],['Straatverlichting',[4]],['Overige',[5,6,7,8,9]]],
 [['Ziekenhuizen',[3]],['Zorg buiten het ziekenhuis',[2]],['Geneesmiddelen en hulpmiddelen',[1]],['Preventie',[4]],['Overige',[5,6,7,8,9]]],
 [['Cultuur',[2]],['Sport en recreatie',[1]],['Omroep en uitgeverijen',[3]],['Erediensten en levensbeschouwing',[4]],['Overige',[5,6,7,8,9]]],
 [['Kleuter- en lager onderwijs',[1]],['Secundair onderwijs',[2]],['Hoger onderwijs',[4]],['Onderwijs buiten deze niveaus',[3,5]],['Leerlingenvervoer en andere diensten',[6]],['Overige',[7,8,9]]],
 [['Pensioenen en ouderenzorg',[2]],['Ziekte en handicap',[1]],['Gezinnen en kinderen',[4]],['Nabestaanden',[3]],['Armoede en uitsluiting',[7]],['Werkloosheid',[5]],['Hulp bij het wonen',[6]],['Overige',[8,9]]]];
// Ontvangsten volgens Eurostat, in de volgorde van geld.py
const inkomsten=[
 ['Sociale bijdragen','#3f7fd0','Bijdragen van werkgevers, werknemers en zelfstandigen voor de sociale zekerheid.'],
 ['Belasting op inkomen','#ee9700','Vooral de personenbelasting op lonen, pensioenen en andere inkomens.'],
 ['Btw','#16a49e','Belasting op wat je koopt.'],
 ['Winst van bedrijven','#8a5cc9','Vooral de vennootschapsbelasting.'],
 ['Accijnzen','#de4a52','Belasting op onder meer brandstof, tabak en alcohol.'],
 ['Grond en gebouwen','#a8714a','Vooral de onroerende voorheffing.'],
 ['Andere belastingen','#d0589f','Onder meer registratiebelasting, erfbelasting, verkeersbelasting en belasting op verzekeringen.'],
 ['Andere ontvangsten','#8797ad','Onder meer inschrijvingsgeld, tickets, dividenden en geld van de Europese Unie.']];
const KORT={'Politie, justitie en brandweer':'Veiligheid','Huisvesting en voorzieningen':'Wonen','Cultuur, sport en religie':'Cultuur en sport','Bestuur, rente en overdrachten':'Bestuur en rente','Welzijn, gezondheid en gezin':'Welzijn en zorg','Bestuur, buitenland en justitie':'Bestuur','Mobiliteit en openbare werken':'Mobiliteit','Werk, economie en landbouw':'Economie','Cultuur, jeugd, sport en media':'Cultuur en sport','Geconsolideerde rechtspersonen':'Instellingen'};
let moneyUnit='mld';
// Zwarte of witte letters: wat op deze kleur het best leesbaar is.
const helder=h=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const letterkleur=h=>(helder(h)+.05)/(.0085+.05)>1.05/(helder(h)+.05)?'#011736':'#ffffff';
const meng=(h,d,n)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*(1-n)+parseInt(d.slice(i,i+2),16)*n).toString(16).padStart(2,'0')).join('');
// Vlakken zo vierkant mogelijk naast elkaar leggen, van groot naar klein.
function vlakken(values,x,y,w,h){
 values=values.map(v=>Math.max(v,1e-4)); // een post van nul krijgt een onzichtbaar streepje
 const out=[],sum=values.reduce((a,b)=>a+b,0);let i=0,scale=w*h/sum;
 while(i<values.length){
  const side=Math.min(w,h),worst=row=>{const s=row.reduce((a,b)=>a+b,0);return Math.max(side*side*Math.max(...row)/(s*s),s*s/(side*side*Math.min(...row)))};
  let row=[values[i]*scale],n=i+1;
  while(n<values.length&&worst([...row,values[n]*scale])<=worst(row))row.push(values[n++]*scale);
  const thick=row.reduce((a,b)=>a+b,0)/side;let at=0;
  for(const a of row){const len=a/thick;out.push(w>=h?[x,y+at,thick,len]:[x+at,y,len,thick]);at+=len}
  // Door afronding kan er onder nul overblijven: dan is een laatste piepklein vlak een streepje.
  if(w>=h){x+=thick;w=Math.max(1e-6,w-thick)}else{y+=thick;h=Math.max(1e-6,h-thick)}
  i=n;
 }
 return out;
}
const mapYears=(side,l=financeLevel)=>Object.keys(indexData.finance).filter(y=>indexData.finance[y][l][side==='uitgaven'?3:5].length);
function geldItems(y,l,side){
 const g=indexData.finance[y][l];
 if(side==='ontvangsten')return inkomsten.map(([label,color,text],i)=>({i,label,color,text,v:g[5][i]})).filter(x=>x.v>0);
 return g[3].map((v,i)=>({i,v,color:functions[i][1],label:!i&&l?'Bestuur, rente en overdrachten':functions[i][0],text:!i&&l?'Parlement, regering en belastingdienst, maar ook geld dat naar andere overheden gaat en de rente op de overheidsschuld. Eurostat noemt dit algemeen bestuur.':functions[i][2],
  subs:g[4][i]?.length?deelposten[i].map(([label,nr])=>({label,v:nr.reduce((n,k)=>n+g[4][i][k-1],0)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v):null}));
}
const perHoofd=(v,y)=>v*1e6/indexData.finance[y][3][0];
// Een bedrag in de gekozen eenheid. v staat in miljoen euro.
const bedrag=(v,b)=>moneyUnit==='hoofd'&&!b.vl?'€ '+num(Math.round(perHoofd(v,b.partYear)/12)):moneyUnit==='honderd'?'€ '+(100*v/b.som).toLocaleString('nl-BE',{minimumFractionDigits:2,maximumFractionDigits:2}):euro(v);
function kaartDelen(b){
 const x=b.items.find(t=>t.i===moneyKey);
 if(!x?.subs)return b.items.map(t=>({...t,kort:KORT[t.label]||t.label}));
 return x.subs.map((t,k)=>({...t,i:x.i,sub:true,kort:t.label,color:k%2?meng(x.color,helder(x.color)>.3?'#011736':'#ffffff',Math.min(.34,.1+.05*k)):meng(x.color,'#011736',Math.min(.22,.03*k)),share:100*t.v/x.v}));
}
function geldkaart(b){
 const delen=kaartDelen(b),smal=innerWidth<700,W=smal?350:1100,H=smal?560:500,zoom=delen[0]?.sub;
 const pos=vlakken(delen.map(x=>x.v),0,0,W,H);
 return '<div class="geldkaart'+(zoom?' dieper':'')+'" style="aspect-ratio:'+W+'/'+H+'" role="group" aria-label="'+esc(coinTitle(b))+'">'+delen.map((x,k)=>{
  const [l,t,w,h]=pos[k],tag=zoom?'div':'button',st='left:'+100*l/W+'%;top:'+100*t/H+'%;width:'+100*w/W+'%;height:'+100*h/H+'%';
  return '<'+tag+' class="vlak" style="'+st+'" title="'+esc(x.label)+'"'+(zoom?'':' data-money="'+x.i+'" aria-pressed="'+(x.i===moneyKey)+'"')+'><span style="background:'+x.color+';color:'+letterkleur(x.color)+'"><b>'+esc(x.kort)+'</b><strong>'+bedrag(x.v,b)+'</strong><small>'+pct(x.share)+'</small>'+(x.subs&&x.share>8?'<span class="binnen">'+x.subs.slice(0,5).map(d=>'<span><span>'+esc(d.label)+'</span><span>'+bedrag(d.v,b)+'</span></span>').join('')+'</span>':'')+'</span></'+tag+'>';
 }).join('')+'</div>';
}
// Past de tekst niet in een vlak, dan vallen eerst de deelposten weg, dan het percentage, het bedrag en de naam. In de lijst eronder staat alles.
function pasKaart(){
 for(const s of document.querySelectorAll('.vlak>span')){
  const past=()=>s.scrollHeight<=s.clientHeight+1&&[...s.children].every(k=>!k.offsetWidth||k.scrollWidth<=k.clientWidth+1&&k.offsetLeft+k.offsetWidth<=s.clientWidth-4);
  s.className='leeg';const B=s.offsetWidth,H=s.offsetHeight;if(B<36||H<24)continue;
  for(const c of [...(B>250&&H>170?['groot','groot drie']:[]),...(B>165&&H>170?['drie']:[]),'zonder3','zonder2','zonder1','leeg']){s.className=c;if(past())break}
 }
}
addEventListener('resize',()=>{if(page==='begroting')pasKaart()});
