// Ministers: samenstelling volgens belgium.be en vlaanderen.be, geraadpleegd op 21 december 2026.
// [parlement, naam, partij, korte bevoegdheid, volledige titel]
let ministerKey='';
const governments={1:{name:'Federale regering',since:'2025-02-03',link:'https://www.belgium.be/nl/over_belgie/overheid/federale_overheid/federale_regering/samenstelling_regering',note:'De koning aanvaardde op 12 december 2026 het ontslag van deze regering. De ministers blijven aan in lopende zaken.'},
 2:{name:'Vlaamse Regering',since:'2024-09-30',link:'https://www.vlaanderen.be/vlaamse-regering',note:''}};
const ministers=[
 [1,'Bart De Wever','N-VA','Eerste minister','Eerste minister'],
 [1,'David Clarinval','MR','Werk, Economie en Landbouw','Vice-eersteminister en minister van Werk, Economie en Landbouw'],
 [1,'Maxime Prévot','Les Engagés','Buitenlandse Zaken','Vice-eersteminister en minister van Buitenlandse Zaken, Europese Zaken en Ontwikkelingssamenwerking'],
 [1,'Frank Vandenbroucke','Vooruit','Sociale Zaken en Volksgezondheid','Vice-eersteminister en minister van Sociale Zaken en Volksgezondheid, belast met Armoedebestrijding'],
 [1,'Vincent Van Peteghem','cd&v','Begroting','Vice-eersteminister en minister van Begroting, belast met Administratieve Vereenvoudiging'],
 [1,'Jan Jambon','N-VA','Financiën en Pensioenen','Vice-eersteminister en minister van Financiën en Pensioenen, belast met de Nationale Loterij en de Federale Culturele Instellingen'],
 [1,'Annelies Verlinden','cd&v','Justitie','Minister van Justitie, belast met Noordzee'],
 [1,'Bernard Quintin','MR','Veiligheid en Binnenlandse Zaken','Minister van Veiligheid en Binnenlandse Zaken, belast met Beliris'],
 [1,'Theo Francken','N-VA','Defensie','Minister van Defensie, belast met Buitenlandse Handel'],
 [1,'Jean-Luc Crucke','Les Engagés','Mobiliteit en Klimaat','Minister van Mobiliteit, Klimaat en Ecologische Transitie, belast met Duurzame Ontwikkeling'],
 [1,'Vanessa Matz','Les Engagés','Overheid en Digitalisering','Minister van Modernisering van de Overheid, belast met Overheidsbedrijven, Ambtenarenzaken, het Gebouwenbeheer van de Staat, Digitalisering en Wetenschapsbeleid'],
 [1,'Rob Beenders','Vooruit','Consumenten en Gelijke Kansen','Minister van Consumentenbescherming, Sociale Fraudebestrijding, Personen met een handicap en Gelijke Kansen'],
 [1,'Anneleen Van Bossuyt','N-VA','Asiel en Migratie','Minister van Asiel en Migratie, en Maatschappelijke Integratie, belast met Grootstedenbeleid'],
 [1,'Mathieu Bihet','MR','Energie','Minister van Energie'],
 [1,'Eléonore Simonet','MR','Middenstand en kmo’s','Minister van Middenstand, Zelfstandigen en KMO’s'],
 [2,'Matthias Diependaele','N-VA','Minister-president, Economie','Minister-president van de Vlaamse Regering en Vlaams minister van Economie, Innovatie en Industrie, Buitenlandse Zaken, Digitalisering en Facilitair Management'],
 [2,'Melissa Depraetere','Vooruit','Wonen, Energie en Klimaat','Viceminister-president en Vlaams minister van Wonen, Energie en Klimaat, Toerisme en Jeugd','Hans Bonte (Vooruit) verving Melissa Depraetere van 21 januari tot 29 juni 2026. De vragen aan Bonte tellen hier niet mee.'],
 [2,'Hilde Crevits','cd&v','Binnenland en Inburgering','Viceminister-president en Vlaams minister van Binnenland, Steden- en Plattelandsbeleid, Samenleven, Integratie en Inburgering, Bestuurszaken, Sociale Economie en Zeevisserij'],
 [2,'Ben Weyts','N-VA','Begroting en Dierenwelzijn','Viceminister-president en Vlaams minister van Begroting en Financiën, Vlaamse Rand, Onroerend Erfgoed en Dierenwelzijn'],
 [2,'Zuhal Demir','N-VA','Onderwijs, Justitie en Werk','Vlaams minister van Onderwijs, Justitie en Werk'],
 [2,'Caroline Gennez','Vooruit','Welzijn en Cultuur','Vlaams minister van Welzijn en Armoedebestrijding, Cultuur en Gelijke Kansen'],
 [2,'Jo Brouns','cd&v','Omgeving en Landbouw','Vlaams minister van Omgeving en Landbouw'],
 [2,'Annick De Ridder','N-VA','Mobiliteit en Sport','Vlaams minister van Mobiliteit, Openbare Werken, Havens en Sport'],
 [2,'Cieltje Van Achter','N-VA','Brussel en Media','Vlaams minister van Brussel en Media']
].map(([lev,name,party,short,title,note])=>({key:lev+normalizeName(name),lev,name,party,short,title,note,search:norm([name,party,title,levels[lev]].join(' ')),
 get qs(){return this.list??=entries.filter(r=>r.level===lev&&r.d>=governments[lev].since&&r.to.includes(name))}}));
const findMinister=(lev,name)=>ministers.find(m=>m.lev===lev&&m.name===name);
const ministerLink=(lev,name)=>{const m=findMinister(lev,name);return m?'<button class="namelink" data-minister="'+m.key+'">'+esc(name)+'</button>':esc(name)};
const face=m=>'<i class="face" style="background:color-mix(in srgb,'+(palette[m.party]||'#75849b')+' 58%,#000)" aria-hidden="true">'+esc(m.name.split(' ').map(x=>x[0]).join(''))+'</i>';
const askedBy=r=>{const n=new Set(r.ask).size-1;return esc(r.ask[0])+(n?' en '+n+(n===1?' ander':' anderen'):'')};
function monthBars(m){
 const count=new Map();for(const r of m.qs)count.set(r.d.slice(0,7),(count.get(r.d.slice(0,7))||0)+1);
 const last=entries.filter(r=>r.level===m.lev)[0].d.slice(0,7),months=[];
 for(let [y,n]=last.split('-').map(Number),i=0;i<12;i++,n--){if(!n){n=12;y--}months.unshift(y+'-'+String(n).padStart(2,'0'))}
 const top=Math.max(1,...months.map(t=>count.get(t)||0)),label=(t,o)=>new Date(t+'-01T12:00:00').toLocaleDateString('nl-BE',o).replace('.','');
 return '<div class="months">'+months.map(t=>{const n=count.get(t)||0;return '<div title="'+label(t,{month:'long',year:'numeric'})+': '+n+'"><b>'+n+'</b><i style="height:'+Math.round(90*n/top)+'px"></i><small>'+label(t,{month:'short'})+'</small></div>'}).join('')+'</div>';
}
// Rang volgens de officiële titel: 0 = leider, 1 = vice, 2 = minister.
const rankOf=m=>/^(Eerste|Minister-president)/.test(m.title)?0:/^Vice/.test(m.title)?1:2;
const rankNames={1:['Eerste minister','Vice-eersteministers','Ministers'],2:['Minister-president','Viceminister-presidenten','Ministers']};
const rankTitle=m=>['Eerste minister','Vice-eersteminister','Minister'][rankOf(m)];
const rankTag=m=>'<span class="rank r'+rankOf(m)+'">'+(m.lev===2?['Minister-president','Viceminister-president','Minister'][rankOf(m)]:rankTitle(m))+'</span>';
const byRank=(lev,list)=>[0,1,2].map(k=>[k,rankNames[lev][k],list.filter(m=>m.lev===lev&&rankOf(m)===k)]).filter(x=>x[2].length);
function ministerPage(q){
 const m=ministers.find(x=>x.key===ministerKey);
 if(m&&(!level||level===m.lev)&&!q)return ministerDetail(m);
 $('pick').innerHTML='<span class="muted">Getal = aantal vraagbesprekingen</span>';
 const shown=ministers.filter(x=>(!level||x.lev===level)&&hit(x.search,queryTerms()));
 const parts=[1,2].filter(l=>shown.some(x=>x.lev===l));
 if(parts.length===2)$('pick').innerHTML+='<button class="button jump" id="toFlemish">Naar Vlaamse Regering '+icon('arrow')+'</button>';
 $('feature').innerHTML=parts.length?'<div class="govs'+(parts.length===1?' single':'')+'">'+parts.map(l=>{
  const g=governments[l];
  return '<section class="box gov"><div class="parl '+(l===2?'flemish':'')+'"><h2>'+g.name+'</h2><span class="muted">'+plenty(shown.filter(x=>x.lev===l).length,'minister','ministers')+'</span></div>'+(g.note?'<p class="status-note">'+g.note+'</p>':'')+
  byRank(l,shown).map(([k,name,own])=>'<h3 class="rankhead">'+name+(k===1?'<small>één per regeringspartij</small>':'')+'</h3><div class="minlist r'+k+'">'+own.map(x=>'<button class="minister" data-minister="'+x.key+'">'+face(x)+'<span class="who"><strong>'+esc(x.name)+'</strong><span>'+esc(k?x.short:x.short.replace('Minister-president, ','').replace('Eerste minister','Leidt de federale regering'))+'</span><small>'+esc(x.party)+'</small></span><b title="vraagbesprekingen">'+num(x.qs.length)+'</b></button>').join('')+'</div>').join('')+'</section>';
 }).join('')+'</div><p class="note">Geteld sinds de start van elke regering. Een minister met veel bevoegdheden krijgt vaak meer vragen. Samenstelling: '+external(governments[1].link,'Belgium.be')+' &nbsp; '+external(governments[2].link,'Vlaanderen.be')+'</p>':none;
 if($('toFlemish'))$('toFlemish').onclick=()=>document.querySelectorAll('.gov')[1].scrollIntoView();
}
function ministerDetail(m){
 $('pick').innerHTML='<button class="button" id="allMinisters">'+icon('back')+'Alle ministers</button>';
 $('allMinisters').onclick=()=>{ministerKey='';history.pushState(null,'','#ministers');renderExplore();goTop()};
 const ask=new Map();for(const r of m.qs)for(const n of new Set(r.ask))ask.set(n,(ask.get(n)||0)+1);
 const askers=[...ask].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,10),top=askers[0]?.[1]||1,subjects=ranking(m.qs).slice(0,5);
 const g=governments[m.lev],other=3-m.lev,groups=byRank(m.lev,ministers),count=Math.max(5,limit-5);
 $('feature').innerHTML='<div class="sitgrid mingrid"><nav class="sitnav" aria-label="Kies een minister"><div class="parl '+(m.lev===2?'flemish':'')+'"><h2>'+g.name+'</h2></div>'+groups.map(([k,name,own])=>'<h3 class="rankhead">'+name+'</h3>'+own.map(x=>'<button data-minister="'+x.key+'" aria-current="'+(x===m)+'"><span>'+esc(x.name)+'<em>'+esc(x.short.replace('Minister-president, ',''))+'</em></span><small>'+num(x.qs.length)+'</small></button>').join('')).join('')+'<button class="more" data-minister="'+ministers.find(x=>x.lev===other).key+'">'+governments[other].name+' '+icon('arrow')+'</button></nav>'+
 '<label class="sitselect">Kies een minister<select id="minSelect">'+[1,2].map(l=>byRank(l,ministers).map(([k,name,own])=>'<optgroup label="'+(l===1?'Federaal':'Vlaams')+' · '+name+'">'+own.map(x=>option(x.key,x.name,x===m)).join('')+'</optgroup>').join('')).join('')+'</select></label>'+
 '<div class="mindetail"><section class="box ministerhead">'+face(m)+'<div><span class="badge '+(m.lev===2?'vl':'')+'">'+g.name+'</span> '+rankTag(m)+'<h2>'+esc(m.name)+'</h2><p>'+esc(m.title)+'</p>'+partyLabel(m)+'</div><div class="bignum"><b>'+num(m.qs.length)+'</b><span>vraagbesprekingen<br>sinds '+date(g.since)+'</span></div></section>'+(m.note?'<p class="status-note">'+esc(m.note)+'</p>':'')+
 '<section class="box"><h3>Laatste vragen</h3>'+m.qs.slice(0,count).map(r=>'<a href="#'+r.id+'" class="textlink" data-open="'+r.id+'">'+esc(shortTitle(r))+'<small>'+date(r.d)+' · '+askedBy(r)+'</small></a>').join('')+'<div class="minmore">'+(m.qs.length>count?'<button class="button" id="load">Meer tonen</button>':'')+'<button class="button" data-find="'+esc(m.name)+'" data-lev="'+m.lev+'" data-from="'+g.since+'">Alle '+num(m.qs.length)+' vragen doorzoeken</button></div></section>'+
 '<div class="duo"><div><section class="box"><h3>Vragen per maand</h3>'+monthBars(m)+'</section>'+(subjects.length?'<section class="box"><h3>Waarover gaat het?</h3>'+bars(subjects.map(([t,n])=>[t.label,n]),5)+'<p class="note">Geteld met trefwoorden in de titels. Eén bespreking kan bij meerdere thema’s horen.</p></section>':'')+'</div>'+
 '<section class="box"><h3>Wie vraagt het meest?</h3>'+askers.map(([n,c])=>{const p=findMember(m.lev,n);return '<div class="barrow"><span class="row"><span>'+memberLink(m.lev,n)+(p?' <small class="muted">'+esc(p.party)+'</small>':'')+'</span><b>'+num(c)+'</b></span><span class="track"><span class="fill" style="width:'+c/top*100+'%"></span></span></div>'}).join('')+'</section></div></div></div>';
 $('minSelect').onchange=e=>openMinister(e.target.value);
}
function openMinister(key){
 const inside=page==='ministers'&&!!document.querySelector('.mingrid');
 clear();page='ministers';ministerKey=key;history.pushState(null,'','#ministers-'+key);render();
 if(!inside)return goTop();
 document.querySelector('.sitnav [data-minister="'+key+'"]')?.focus({preventScroll:true});
 const y=document.querySelector('.explorebar').getBoundingClientRect().top;if(y<0)scrollBy(0,y-16);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-minister]');if(b)openMinister(b.dataset.minister)});
