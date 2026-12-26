// === Europees Parlement: dossiers, stemmingen, Belgische leden en Belgische wetten met een Europese bron ===
// Officiële titels bestaan in vier talen. In de gegevens is de volgorde altijd nl, fr, de, en.
const T4=a=>a[taalNr]||a[3]||a[0]||'';
const euDossiers=[],BELGEN=EU.leden.filter(m=>!m[5]).length;
const EU_FRACTIE={'The Left':'Links','Greens/EFA':'Groenen','S&D':'Sociaaldemocraten',EPP:'Christendemocraten',Renew:'Liberalen en centrum',ECR:'Conservatieven en hervormers',PfE:'Patriotten'};
const EU_NAAM=g=>({EPP:'EVP',PfE:'Patriotten voor Europa','Greens/EFA':'Groenen/EVA',Renew:'Renew Europe',ESN:'Europa van Soevereine Naties','Non-attached':'Niet-ingeschrevenen',NI:'Niet-ingeschrevenen'})[g]||g;
// Soort procedure: wat het is, en wat de stem van het Parlement waard is.
const EU_SOORT={COD:['Wetgeving','Het Parlement beslist hier samen met de Raad, waarin de regeringen van de lidstaten zitten.'],CNS:['Raadpleging','Het Parlement geeft advies. De Raad beslist.'],APP:['Goedkeuring','De Raad beslist, maar alleen als het Parlement instemt.'],NLE:['Akkoord of besluit van de Raad','Het Parlement geeft goedkeuring of advies. De Raad beslist.'],BUD:['Begroting','Het Parlement en de Raad stellen samen de EU-begroting vast.'],DEC:['Kwijting','Controle achteraf: is het EU-geld correct besteed?'],DEA:['Toezicht','Het Parlement controleert regels die de Commissie uitwerkt.'],RPS:['Toezicht','Het Parlement controleert regels die de Commissie uitwerkt.'],REG:['Eigen werking','Dit gaat over de interne regels van het Parlement.'],ACI:['Akkoord tussen instellingen','Afspraken tussen het Parlement, de Raad en de Commissie over hun samenwerking.'],INL:['Vraag om een wet','Het Parlement vraagt de Commissie om een wetsvoorstel. Dit is zelf nog geen wet.'],INI:['Eigen initiatief','Een verslag waarmee het Parlement zelf een standpunt inneemt. Dit is geen wet.']};
const euSoort=x=>/^Motie van wantrouwen/.test(x[2])?['Toezicht','Bij een aangenomen motie van wantrouwen moet de voltallige Commissie aftreden.']:EU_SOORT[x[6]]||['Resolutie','Een standpunt van het Parlement. Dit is geen wet.'];
const euTijd=(ts,sec)=>{const t=new Date(ts.replace(' ','T')+'Z');t.setUTCSeconds(t.getUTCSeconds()+sec);const s=t.toISOString();return s.slice(0,10).replaceAll('-','')+'-'+s.slice(11,19)};
const TAAL=taal.toUpperCase();
const euVideo=(ts,van,tot)=>'https://www.europarl.europa.eu/plenary/'+taal+'/vod.html?mode=unit&vodLanguage='+TAAL+'&playerStartTime='+euTijd(ts,van)+'&playerEndTime='+euTijd(ts,tot);
const DOCEO='https://www.europarl.europa.eu/doceo/document/';
const euDoc=ref=>{const m=ref.match(/^(RC-)?([ABC])(\d+)-(\d+)\/(\d{4})$/);return m?DOCEO+(m[1]?'RC-':m[2]+'-')+m[3]+'-'+m[5]+'-'+m[4]+'_'+TAAL+'.html':''};
const euStuk=id=>DOCEO+id+(/^(TA|A|B|RC|C)-/.test(id)&&!/-AM-/.test(id)?'_'+TAAL+'.html':'_'+TAAL+'.pdf');
const oeil=label=>'https://oeil.europarl.europa.eu/oeil/'+taal+'/procedure-file?reference='+encodeURI(label);
const eurlex=label=>{const m=label.match(/^(\d{4})\/(\d{4})[A-Z]?\(/);return m?'https://eur-lex.europa.eu/procedure/'+TAAL+'/'+m[1]+'_'+Number(m[2]):''};
// Hoe ver staat een dossier? De sleutels komen uit europa.py.
const EU_STAND={commissie:['In commissie','Er is nog geen eindstemming'],onderhandeling:['In onderhandeling','Parlement en Raad zoeken een akkoord'],raad:['Klaar in het Parlement','De Raad beslist nog'],wet:['Definitief','Ondertekend of gepubliceerd'],klaar:['Aangenomen',''],gestopt:['Niet aangenomen','Verworpen of ingetrokken']};
const euStandTag=k=>'<strong class="status '+({wet:'yes',klaar:'yes',gestopt:'no'}[k]||'')+'">'+EU_STAND[k][0]+'</strong>';
const EU_GROEP={wet:['Wetten','Parlement en Raad beslissen samen',['COD']],akkoord:['Akkoorden en besluiten','De Raad beslist, het Parlement keurt goed of geeft advies',['NLE','APP','CNS','CNC']],geld:['Begroting','Geld verdelen en de uitgaven controleren',['BUD','DEC']],standpunt:['Resoluties en verslagen','Een standpunt van het Parlement, geen wet',[]]};
const euGroepVan=t=>Object.keys(EU_GROEP).find(k=>EU_GROEP[k][2].includes(t))||'standpunt';
const euCommissie=c=>EU.organen[c]?T4(EU.organen[c]):c;
// In een kolom met de kop Commissies is het woord zelf overbodig.
const euKort1=n=>{const k=(n||'').replace([/^Commissie /,/^Commission (?:de l[’']|de la |du |des |de )/,/^Ausschuss für /,/^Committee on (?:the )?/][taalNr],'');return hoofdletter(k)};
const euCommissieKort=c=>euKort1(euCommissie(c));
const euNamen=(cs,max=3)=>opsomming(cs.map(c=>esc(euCommissie(c))),max,'andere');
const landen=new Intl.DisplayNames([taal],{type:'region'}),landNaam=c=>{try{return landen.of({EL:'GR',UK:'GB'}[c]||c)}catch{return c}};
const euLid=new Map(),belgenTel=r=>{const t={J:0,N:0,O:0,'-':0};for(const c of r.eu[13])if(t[c]!=null)t[c]++;return t};
const zittend=()=>electorate.filter(m=>m.lev===3&&!m.tot);
// Een collega uit een ander land krijgt zijn land en fractie, een Belg een link naar zijn profiel.
function euWie(i,extra=''){
 const m=euLid.get(i);if(m)return memberLink(3,m.name)+' '+partyLabel(m)+extra;
 const x=EU.mensen[i];return x?esc(x[0])+' <span class="muted">('+esc(landNaam(x[1]))+', '+esc(V(EU_NAAM(x[2])))+')</span>'+extra:'';
}
function initEuropa(){
 const eerste=electorate.length-EU.leden.length,voor='-'.repeat(eerste),perProc=new Map(),nieuwst=(a,b)=>b.eu[1].localeCompare(a.eu[1])||b.eu[0]-a.eu[0];
 EU.leden.forEach((l,i)=>{const m=electorate[eerste+i];m.nr=l[0];m.eu=i;m.sinds=l[4];m.tot=l[5];m.woord=[];euLid.set(l[0],m)});
 for(const w of EU.woord)electorate[eerste+w[0]].woord.unshift(w);
 for(const x of EU.stemmingen){
  const d=x[1].slice(0,10),s=euSoort(x),verwerp=x[7]===REJECT,uitslag=verwerp?(x[8]?'Verworpen':'Niet verworpen'):x[8]?'Aangenomen':'Verworpen',titel=[x[2],x[16],x[17],x[3]][taalNr]||x[3]||x[2];
  const ev=[d,'Plenair',s[0],uitslag,[[x[7],x[9],x[10],x[11]]],null,null];
  const r={id:'E'+x[0],level:3,kind:'Europees',no:x[4]||x[5]||'Stemming '+x[0],start:d,authors:'',events:[ev],event:ev,link:'https://howtheyvote.eu/votes/'+x[0],docs:[],words:[],gazette:null,title:titel,titles:[titel],ask:[],to:[],parties:[],topics:[],d,type:'Plenair',law:true,eu:x,groups:[]};
  r.text=norm([titel,x[2],x[3],x[4],x[5],s[0],'europees parlement'].join(' '));r.venues='plenair';
  r.labels=catalog.filter(t=>t.re?.test(norm(x[2])));if(!r.labels.length)r.labels=[catalog.at(-1)];
  indexData.ballots[r.id]=[voor+x[13].replaceAll('.','-')];decisions.push(r);lookup.set(r.id,r);
  [...x[13]].forEach((c,i)=>{if('JNO'.includes(c))electorate[eerste+i].votes.unshift({r,k:0,choice:c})});
  if(x[15])(perProc.get(x[15])||perProc.set(x[15],[]).get(x[15])).push(r);
  weekBij(d).eu.push(r);
 }
 for(const p of EU.procs){
  const stemmen=(perProc.get(p[0])||[]).sort(nieuwst),top=stemmen[0];if(!top)continue;
  const r={id:'W'+p[0],level:3,kind:'Europees',no:p[1],start:p[7][0]?.[0]||top.d,authors:'',events:[],link:oeil(p[1]),docs:[],words:[],gazette:null,title:top.title,titles:[top.title],ask:[],to:[],parties:[],topics:[],d:top.d,type:'Plenair',law:true,eup:p,stemmen,stand:p[4],groep:euGroepVan(p[2]),groups:[],labels:top.labels};
  r.text=norm([top.text,p[1],T4(p[3]),p[3][0],...p[5],...p[5].map(euCommissie),...p[8].map(m=>euLid.get(m[1])?.name||EU.mensen[m[1]]?.[0]||'')].join(' '));r.venues='plenair';
  euDossiers.push(r);lookup.set(r.id,r);
 }
 euDossiers.sort((a,b)=>nieuwst(a.stemmen[0],b.stemmen[0]));
 try{for(const id of JSON.parse(localStorage.getItem('plenair')||'[]'))if(/^[EW]\d/.test(id)&&lookup.has(id))saved.add(id)}catch{}
}
const euDossier=r=>r.eup?r:lookup.get('W'+r.eu[15]);
// Zoals de meeste stemmende leden van de eigen Europese fractie, of net niet.
const fractieLijn=t=>{const m=Math.max(t[0],t[1],t[2]);return m&&[t[0],t[1],t[2]].filter(v=>v===m).length===1?'JNO'[[t[0],t[1],t[2]].indexOf(m)]:''};
function metFractie(m){
 if(m.lijn)return m.lijn;
 const g=EU.fracties.indexOf(m.fractie),met=m.fractie==='Non-attached'?[]:m.votes.map(v=>[v,fractieLijn(v.r.eu[14][g])]).filter(x=>x[1]),other=met.filter(([v,l])=>l!==v.choice).map(x=>x[0]);
 return m.lijn={n:met.length,same:met.length-other.length,other};
}
const euAnders=m=>metFractie(m).other;
// De officiële titel van het dossier, als die anders is dan de korte titel erboven.
const euZin=r=>{const p=euDossier(r)?.eup,t=p?T4(p[3]):'';return t&&t!==r.title?t:''};
const euPlek=i=>electorate[electorate.length-EU.leden.length+i];

/* ---------- Pagina van een dossier, met of zonder gekozen stemming ---------- */
function euFiche(r){
 const W=euDossier(r),p=W?.eup,stemmen=W?W.stemmen:[r],h=r.eu?r:stemmen[0],x=h.eu,s=euSoort(x),names=sideNames(h.event[4][0]);
 const leden=electorate.filter(m=>m.lev===3),per=c=>leden.filter(m=>x[13][m.eu]===c),weg=per('-'),aantal=[...x[13]].filter(c=>c!=='.').length;
 const grp=EU.fracties.map((g,i)=>[g,x[14][i]]).filter(([,t])=>t[0]+t[1]+t[2]+t[3]);
 const lijn=new Map(grp.map(([g,t])=>[g,fractieLijn(t)])),anders=leden.filter(m=>'JNO'.includes(x[13][m.eu]||'-')&&m.fractie!=='Non-attached'&&lijn.get(m.fractie)&&lijn.get(m.fractie)!==x[13][m.eu]);
 const doc=euDoc(x[4]),label=p?.[1]||x[5],bron=label?oeil(label):'',later=r.eu&&stemmen[0]!==r?stemmen[0]:null;
 const telling=['J','N','O'].map(c=>[per(c).length,telwoord(per(c).length,names[c].toLowerCase())]).filter(a=>a[0]).map(a=>'<span class="heel"><b>'+a[0]+'</b> '+a[1]+'</span>').concat(weg.length?'<span class="heel"><b>'+weg.length+'</b> niet gestemd</span>':[]).join(', ');
 const verslag=p?p[8].filter(m=>m[0]==='R'):[],mee=p?p[8].filter(m=>euLid.has(m[1])):[],debatten=p?p[7].filter(s=>s[1]==='de'&&s[3]!=null):[],delen=x[18];
 const sprekers=new Set(debatten.flatMap(d=>euSprekers(d[3])).map(w=>w[0])).size;
 const kaart='<section class="box fichekaart" aria-label="Stand van het dossier">'+(p?euStappen(W):'')+'<div class="standgrid"><div><h2 class="uitslag">'+resultLabel(h.event[3])+' <span>door het Europees Parlement</span></h2><p class="muted">'+date(h.d)+' om '+klok(x[1])+'</p>'+breakdown(h.event)+'<p class="muted">'+(x[12]===1?'Eén lid stemde':num(x[12])+' leden stemden')+' niet.</p>'+(later?'<p>'+internLink(later.id,'Laatste stemming in dit dossier: '+later.event[3].toLowerCase()+' op '+date(later.d))+'</p>':'')+'</div>'+
 kern([['Soort','<b>'+s[0]+'.</b> '+s[1]],['De '+aantal+' Belgen',telling],[p?.[5].length?(p[5].length>1?'Commissies':'Commissie'):'',p?euNamen(p[5]):''],[verslag.length?(verslag.length>1?'Verslaggevers':'Verslaggever'):'',opsomming(verslag.map(m=>euWie(m[1])),3)],[x[4]?'Document':'',doc?external(doc,x[4]):esc(x[4])],[bron?'Procedure':'',bron?external(bron,label):'']])+'</div>'+ficheActies(r)+'</section>';
 const thema=euDossiers.filter(d=>d!==W&&d.labels.some(l=>h.labels.includes(l)&&l.re)).slice(0,5),belgisch=euInBelgie(W,h);
 return ficheBlad(r,kaart,[
  ['kort','In het kort',[
   ['voorentegen','Zo stemden de Belgische partijen',0,(/^Bezwaar/.test(x[2])?'<p class="omgekeerd"><strong>Let op:</strong> wie voor stemde, steunde het bezwaar en wilde de regel tegenhouden.</p>':'')+partySides(h)+(weg.length?'<p class="nietgestemd"><b>Niet gestemd:</b> '+weg.map(m=>'<span class="heel">'+memberLink(3,m.name)+' ('+esc(m.party)+')</span>').join(', ')+'. <span>Dat zegt niets over de reden.</span></p>':'')],
   ['betekenis','Wat betekent dit?',0,euBetekenis(h,s,p)],
   ['traject','Het hele traject',0,p?euTraject(W,r):'']]],
  ['beslissing','De stemming',[
   ['stemming','De Belgische zetels',0,voteHall(h)+(anders.length?'<div class="rebels"><h4>Anders dan de meeste leden van hun Europese fractie</h4><ul>'+anders.map(m=>'<li>'+memberLink(3,m.name)+' '+partyLabel(m)+' <span class="muted">'+names[x[13][m.eu]].toLowerCase()+', de fractie '+esc(EU_NAAM(m.fractie))+' vooral '+names[lijn.get(m.fractie)].toLowerCase()+'</span></li>').join('')+'</ul></div>':'')],
   ['fracties','Alle Europese fracties',grp.length,'<ul class="groeplijst vast">'+grp.map(([g,t])=>'<li><div><span class="gnaam"><b>'+esc(EU_NAAM(g))+'</b>'+(EU_FRACTIE[g]?' <small>'+EU_FRACTIE[g]+'</small>':'')+'</span><span class="gtel">'+['J','N','O'].map((c,i)=>t[i]?'<span class="tel'+c+'">'+t[i]+' '+telwoord(t[i],names[c].toLowerCase())+'</span>':'').join('')+'</span><span class="balk" aria-hidden="true">'+['J','N','O'].map((c,i)=>t[i]?'<i class="balk'+c+'" style="flex:'+t[i]+'"></i>':'').join('')+'</span></div></li>').join('')+'</ul>'],
   ['wijzigingen','Stemmingen over wijzigingen en onderdelen',delen.length,delen.length?euWijzigingen(delen):''],
   ['video','Video',0,videoBlok(h,h.event)],
   ['stemmingen','Alle stemmingen over de hele tekst',stemmen.length>1?stemmen.length:0,stemmen.length>1?euRijen(stemmen,h):'']]],
  ['bespreking','Wie werkte eraan?',[
   ['belgen','Belgen die meewerkten',new Set(mee.map(m=>m[1])).size,mee.length?euMeewerkers(mee):''],
   ['commissie','Commissies en verslaggevers',0,p?euCommissies(p):''],
   ['debat',debatten.length>1?'Plenaire debatten':'Plenair debat',sprekers&&plenty(sprekers,'Belgische spreker','Belgische sprekers'),debatten.map(d=>euDebat(d)).join('')]]],
  ['nadien','Verder en bronnen',[
   ['belgisch','In de Belgische parlementen',0,belgisch],
   ['documenten','Documenten',0,p?euDocumenten(p,x):''],
   ['verwant','Andere dossiers over dit thema',thema.length,thema.length?'<div class="rows">'+thema.map(euRij).join('')+'</div>':''],
   ['bronnen','Bronnen',0,'<ul class="linklijst">'+(doc?'<li>'+external(doc,'Tekst bij het Europees Parlement')+' <span class="muted">'+esc(x[4])+'</span></li>':'')+(bron?'<li>'+external(bron,'Procedurefiche van het Europees Parlement')+'</li>':'')+(label&&['COD','CNS','NLE','APP'].includes(p?.[2])?'<li>'+external(eurlex(label),'Zelfde procedure op EUR-Lex')+'</li>':'')+'<li>'+external(h.link,'Alle stemmen op HowTheyVote.eu')+'</li></ul><p class="note">Gegevens: Europees Parlement, Open Data (CC BY 4.0). <a href="#over-europa">Hoe we tellen en vertalen</a></p>']]]
 ]);
}
const euRijen=(rs,nu)=>'<div class="rows">'+rs.map(d=>d===nu?'<div class="billrow dit" aria-current="true"><span><small>'+date(d.d)+' om '+klok(d.eu[1])+' · <b>deze stemming</b></small><strong>'+esc(d.eu[7])+'</strong><small>'+cijferzin(d.event[4][0])+'</small></span>'+resultLabel(d.event[3])+'</div>':'<a href="#'+d.id+'" class="billrow" data-open="'+d.id+'"><span><small>'+date(d.d)+' om '+klok(d.eu[1])+'</small><strong>'+esc(d.eu[7])+'</strong><small>'+cijferzin(d.event[4][0])+'</small></span>'+resultLabel(d.event[3])+icon('arrow')+'</a>').join('')+'</div>';
const euRij=r=>'<a href="#'+r.id+'" class="billrow" data-open="'+r.id+'"><span><small>'+euSoort(r.stemmen[0].eu)[0]+' · '+esc(r.no)+'</small><strong>'+esc(r.title)+'</strong><small>Laatste stemming op '+date(r.d)+(r.eup[5].length?' · '+esc(euCommissie(r.eup[5][0])):'')+'</small></span>'+euStandTag(r.stand)+icon('arrow')+'</a>';
function euBetekenis(r,s,p){
 const t=r.event[4][0],goed=r.event[3]==='Aangenomen',stand=p?.[4];
 const na=isReject(t)?(t[1]>t[2]?'Het Parlement hield de tekst tegen.':'Er was geen meerderheid om de tekst te verwerpen. De behandeling gaat dus verder.'):
 s[0]==='Wetgeving'?(!goed?'Zonder het Parlement kan deze tekst geen wet worden.':stand==='wet'?'Parlement en Raad werden het eens. Een verordening geldt rechtstreeks in België. Een richtlijn zetten onze parlementen eerst om.':stand==='onderhandeling'?'Het Parlement weet wat het wil. Nu onderhandelt het met de Raad over een gezamenlijke tekst. Daarna volgt een nieuwe stemming.':'Het Parlement is klaar. De tekst is pas wet als ook de Raad hem goedkeurt.'):
 {Begroting:'Parlement en Raad moeten het eens zijn over de begroting.',Resolutie:'Een resolutie verplicht niemand. Ze laat zien waar het Parlement politiek staat.','Eigen initiatief':'Zo’n verslag verplicht niemand. Het laat zien waar het Parlement politiek staat.',Raadpleging:'De Raad beslist, maar moet eerst dit advies afwachten.'}[s[0]]||'';
 return '<p class="groot"><b>'+s[0]+'.</b> '+s[1]+'</p>'+(na?'<p>'+na+'</p>':'')+'<p><a href="#europees">Meer over het Europees Parlement</a> · <a href="#taken">Wie beslist wat?</a></p>';
}
// Balk met de grote stappen. Welke stappen er zijn, hangt af van de soort procedure.
function euStappen(W){
 const p=W.eup,soort=p[2],k=W.stand,van=t=>p[7].filter(s=>s[1]===t),eerst=(...ts)=>p[7].find(s=>ts.includes(s[1]))?.[0],laatst=(...ts)=>p[7].filter(s=>ts.includes(s[1])).at(-1)?.[0];
 const goed=W.stemmen.filter(r=>r.event[3]==='Aangenomen'),plen=eerst('pa','pn','pe','pp','pd','pc')||goed.at(-1)?.d||W.d,comm=laatst('cr')||laatst('tp'),jaar=p[1].slice(0,4);
 const wet=soort==='COD',raad=['NLE','APP','CNS','CNC'].includes(soort),geld=soort==='BUD';
 let rij;
 if(wet)rij=[['Voorstel',jaar],['Commissie',comm&&comm<=plen?date(comm):'zonder verslag'],['Plenaire vergadering',date(plen)],['Akkoord met de Raad',k==='onderhandeling'?(van('tr').length?plenty(van('tr')[0][3].length,'ronde','rondes'):'nog niet'):['raad','wet'].includes(k)?date(laatst('pp','pc','pj','p2')||goed[0]?.d||W.d):'nog niet'],['Wet',k==='wet'?date(laatst('oj')||laatst('si')):k==='raad'?'wacht op de Raad':'nog niet']];
 else if(raad)rij=[['Voorstel',jaar],['Commissie',comm&&comm<=W.d?date(comm):'zonder verslag'],['Plenaire vergadering',date(laatst('pd')||W.d)],['Raad',k==='wet'?date(laatst('oj')||laatst('si')):k==='gestopt'?'gaat niet door':'beslist nadien']];
 else if(geld)rij=[['Voorstel',jaar],['Commissie',comm?date(comm):'zonder verslag'],['Plenaire vergadering',date(W.d)],['Definitief',k==='wet'?date(laatst('oj')||laatst('si')):'nog niet in de bron']];
 else{if(!comm)return '';rij=[['Commissie',date(comm)],['Plenaire vergadering',date(W.d)]]}
 const at=wet?{commissie:1,onderhandeling:3,raad:4,wet:5,gestopt:2}[k]:raad||geld?{commissie:1,onderhandeling:2,raad:3,wet:4,klaar:3,gestopt:2}[k]:k==='gestopt'?1:2;
 return '<ol class="stappen '+({wet:'aangenomen',klaar:'aangenomen',gestopt:'gestopt'}[k]||'')+' s'+rij.length+'">'+rij.map(([b,t],i)=>{const klaar=i<at,nu=i===at&&k!=='gestopt';return '<li class="'+(klaar?'done':nu?'now':'')+'"'+(nu?' aria-current="step"':'')+'><b>'+b+'</b><small>'+(k==='gestopt'&&i>=at?'gaat niet door':t)+'</small></li>'}).join('')+'</ol>';
}
// Beslissingen van het Parlement waar een aangenomen tekst bij hoort.
const EU_TEKST={pa:['Eerste standpunt van het Parlement'],pp:['Eindstandpunt van het Parlement'],pd:['Beslissing van het Parlement'],p2:['Het Parlement wijzigt de tekst van de Raad','Tweede lezing'],pc:['Het Parlement keurt de tekst van de Raad goed','Tweede lezing'],pj:['Het Parlement keurt de gezamenlijke tekst goed','Derde lezing']};
function euTraject(W,r){
 const p=W.eup,rij=[],zet=(d,orde,fase,kop,uitleg='',link='',klein=false)=>{const v={d,orde,fase,kop,uitleg,link,klein,dagen:[d]};rij.push(v);return v};
 const pdf=(id,t)=>id?external(euStuk(id),t):'',ta=new Map();
 // Een stemming om te verwerpen of om te mogen onderhandelen is niet de beslissing over de tekst zelf.
 const perDag=new Set(W.stemmen.filter(v=>v.eu[7]!==REJECT&&!/^(Verzoek|Start) /.test(v.eu[7])).map(v=>v.d)),start=new Set(W.stemmen.filter(v=>/^Start /.test(v.eu[7])).map(v=>v.d));
 for(const s of p[7]){
  const [d,t,stuk,extra,laatst]=s;
  if(t==='ref')zet(d,1,'commissie','Verwezen naar de commissie',euNamen(p[5]));
  else if(t==='pr')zet(d,2,'commissie','Eerste versie van het verslag','',pdf(stuk,'Lees de pdf'),true);
  else if(t==='ca')zet(d,2.5,'commissie','Wijzigingen voorgesteld in de commissie',extra>1?extra+' documenten, laatst op '+date(laatst):'','',true);
  else if(t==='op'){const [c,id]=stuk.split('|');zet(d,3,'commissie','Advies van een andere commissie',esc(euCommissie(c)),/-A[DL]-/.test(id||'')?pdf(id,'Lees de pdf'):'',true)}
  else if(t==='cr')zet(d,4,'commissie','Goedgekeurd in de commissie',euNamen(p[5])).goed=true;
  else if(t==='tp')zet(d,5,'commissie','Verslag van de commissie klaar','',pdf(stuk,'Lees het verslag'),true);
  else if(t==='de'){const n=extra!=null?new Set(euSprekers(extra).map(w=>w[0])).size:0;zet(d,6,'plenair','Debat in de plenaire vergadering',n?plenty(n,'Belgische spreker','Belgische sprekers'):'',n?'<a class="source" href="#'+r.id+'/debat" data-stuk="debat"><span>Welke Belgen spraken er?</span></a>':'')}
  else if(t==='rc')zet(d,7.5,'plenair','Teruggestuurd naar de commissie');
  else if(t==='pn'||t==='pe'){if(!start.has(d))zet(d,7.4,'plenair','Groen licht om met de Raad te onderhandelen',perDag.has(d)?'':'Zonder aparte stemming')}
  else if(EU_TEKST[t]){if(perDag.has(d))ta.set(d,stuk);else zet(d,7.2,'plenair',EU_TEKST[t][0],EU_TEKST[t][1]||'',pdf(stuk,'Lees de aangenomen tekst')).goed=true}
  else if(t==='tr')zet(d,8,'raad','Onderhandelingen met de Raad en de Commissie',plenty(extra.length,'ronde','rondes')+(extra.length>1?', laatst op '+date(extra.at(-1)):''));
  else if(t==='ag')zet(d,8.5,'commissie','De commissie steunt het akkoord met de Raad');
  else if(t==='si')zet(d,9,'na','Ondertekend door het Parlement en de Raad').goed=true;
  else if(t==='oj')zet(d,10,'na','Gepubliceerd in het Publicatieblad van de EU','',eurlex(p[1])?external(eurlex(p[1]),'Lees de tekst op EUR-Lex'):'').goed=true;
  else if(t==='la')zet(d,11,'na','Vervallen of ingetrokken').slecht=true;
 }
 W.stemmen.forEach((v,i)=>{
  const e=v.event,goed=e[3]==='Aangenomen'||e[3]==='Niet verworpen',id=ta.get(v.d);
  const y=zet(v.d,7.1-i/1000,'plenair',e[3]+': '+esc(v.eu[7][0].toLowerCase()+v.eu[7].slice(1)),cijferzin(e[4][0]),(v!==r?'<a class="source" href="#'+v.id+'" data-open="'+v.id+'"><span>Bekijk deze stemming</span></a>':'')+(id&&goed&&e[3]==='Aangenomen'?pdf(id,'Lees de aangenomen tekst'):''));
  y[goed?'goed':'slecht']=true;if(e[3]==='Aangenomen')ta.delete(v.d);
 });
 return trajectLijst(rij);
}
// Eén stemming kan over meerdere amendementen gaan; '1=11' betekent dat twee fracties dezelfde tekst indienden.
function euWijziging(a){
 const [n,deel]=a.split('/'),nrs=n.replaceAll('=',' = ').replace(/(\d)-(\d)/g,'$1 tot $2');
 return (n?(/[-,=]/.test(n)?'Amendementen ':'Amendement ')+nrs:'Apart gestemd')+(deel?', deel '+deel:'');
}
const euWijzigingen=ds=>'<p class="muted">Voor of na de hoofdstemming stemde het Parlement ook apart over deze punten.</p>'+uitklap(ds.map(([k,a,j,n,o,goed,b])=>{
 const t={J:0,N:0,O:0};for(const c of b)if(t[c]!=null)t[c]++;
 return '<div><b>'+esc(T4(EU.plaatsen[k])||'Hele tekst')+'</b><small>'+euWijziging(a)+' · '+cijferzin(['',j,n,o])+'</small><small class="belgen">Belgen: '+[['J','voor'],['N','tegen'],['O',t.O===1?'onthouding':'onthoudingen']].filter(([c])=>t[c]).map(([c,w])=>'<b class="tel'+c+'">'+t[c]+' '+w+'</b>').join(', ')+'</small></div>'+resultLabel(goed?'Aangenomen':'Verworpen');
}),6,'stukken','stemmingen');
const EU_ROL={R:'verslaggever',S:'schaduwverslaggever',O:'verslaggever voor het advies',T:'schaduwverslaggever voor het advies'};
const euMeewerkers=mee=>'<ul class="stukken">'+[...mee.reduce((m,x)=>m.set(x[1],(m.get(x[1])||[]).concat([x])),new Map())].map(([i,xs])=>'<li><div>'+euWie(i)+xs.map(x=>'<small>'+hoofdletter(EU_ROL[x[0]])+(x[2]?' · '+esc(euCommissie(x[2])):'')+'</small>').join('')+'</div></li>').join('')+'</ul><p class="note">Een verslaggever schrijft het standpunt van het Parlement uit. Een schaduwverslaggever volgt het dossier voor een andere fractie.</p>';
function euCommissies(p){
 const verslag=p[8].filter(m=>m[0]==='R'),adv=p[8].filter(m=>m[0]==='O'),cs=[...new Set([...p[6],...adv.map(m=>m[2])])].filter(c=>c&&!p[5].includes(c));
 if(!p[5].length&&!verslag.length)return '';
 return '<ul class="stukken"><li><div><b>'+(p[5].length?euNamen(p[5],5):'Bevoegde commissie')+'</b><small>'+(p[5].length>1?'Leiden het dossier samen':'Leidt het dossier')+'</small>'+(verslag.length?'<small class="wie"><span>'+(verslag.length>1?'Verslaggevers':'Verslaggever')+':</span> '+verslag.map(m=>euWie(m[1])).join(', ')+'</small>':'')+'</div></li>'+
 cs.map(c=>{const m=adv.filter(a=>a[2]===c);return '<li><div><b>'+esc(euCommissie(c))+'</b><small>Mocht advies geven</small>'+(m.length?'<small class="wie"><span>Verslaggever:</span> '+m.map(a=>euWie(a[1])).join(', ')+'</small>':'')+'</div></li>'}).join('')+'</ul>';
}
const euSprekers=k=>EU.woord.filter(w=>w[3]===k);
const duur=s=>s?(s<60?s+' seconden':Math.floor(s/60)+' min. '+String(s%60).padStart(2,'0')):'';
const woordRij=(w,kop,klein)=>'<div><b>'+kop+'</b><small>'+klein+(w[2]?' · '+duur(w[2]):'')+'</small></div><a class="videolink" target="_blank" rel="noopener noreferrer" href="'+veilig(euVideo(w[1],-5,Math.max(w[2],30)+5))+'">'+icon('play')+'Video</a>';
function euDebat([d,,,k]){
 const ws=euSprekers(k).filter(w=>w[1].slice(0,10)===d);
 return '<div class="debat"><p class="by">'+date(d)+' · '+esc(T4(EU.debatten[k]))+'</p>'+(ws.length?uitklap(ws.map(w=>{const m=euPlek(w[0]);return woordRij(w,memberLink(3,m.name)+' '+partyLabel(m),'om '+klok(w[1]))}),8,'stukken','toespraken'):'<p>Er sprak geen Belgisch lid.</p>')+'</div>';
}
function euDocumenten(p,x){
 const uit=[],zet=(id,kop,d)=>{if(id&&!uit.some(u=>u[0]===id))uit.push([id,kop,d])};
 for(const [d,t,stuk] of p[7]){
  if(t==='tp')zet(stuk,'Verslag van de commissie',d);
  if(EU_TEKST[t]&&/^TA-/.test(stuk))zet(stuk,'Aangenomen tekst',d);
  if(t==='pr')zet(stuk,'Eerste versie van het verslag',d);
  if(t==='op'){const [c,id]=stuk.split('|');if(/-A[DL]-/.test(id||''))zet(id,'Advies van '+euCommissie(c),d)}
 }
 const am=p[9].flatMap(([id,rs])=>rs.map(([a,b])=>[id+'-AM-'+String(a).padStart(3,'0')+'-'+String(b).padStart(3,'0'),a===b?String(a):a+' tot '+b]));
 if(!uit.length&&!am.length)return '';
 return (uit.length?uitklap(uit.reverse().map(([id,kop,d])=>'<div><b>'+esc(kop)+'</b><small>'+date(d)+' · '+esc(id)+'</small></div>'+external(euStuk(id),'Lees de tekst')),6,'stukken','documenten'):'')+(am.length?'<h4>Amendementen voor de plenaire vergadering</h4><p class="nrs">'+am.map(([id,t])=>'<a target="_blank" rel="noopener noreferrer" href="'+euStuk(id)+'">'+t+'</a>').join('')+'</p>':'')+'<p class="muted">Documenten van het Europees Parlement, in het Nederlands als die versie bestaat.</p>';
}
// Vragen en wetten in de Kamer en het Vlaams Parlement over hetzelfde onderwerp.
const euCelex=new Map();
function euInBelgie(W,h){
 const nl=h.eu[2],regels=W?euRegels({id:'',title:W.eup[3][0]}):[],cel=new Set(regels.map(x=>x.celex));
 const zelfde=cel.size?dossiers.filter(d=>belgischeRegels(d).some(x=>cel.has(x.celex))):[];
 const vragen=[1,2].flatMap(l=>gelijkaardig(nl,'vragen',l,new Set(),.42,4)).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,5);
 return (zelfde.length?'<h4>Wetgeving over dezelfde Europese regel</h4><div class="rows">'+zelfde.slice(0,5).map(d=>billRow(d,stageTag(stageOf(d)),levels[d.level])).join('')+'</div>':'')+
 (vragen.length?'<h4>Vragen over dit onderwerp</h4>'+vragenLijst(vragen)+'<p class="note">Gezocht met de woorden uit de titel.</p>':'');
}
const belgischeRegels=d=>{if(!euCelex.has(d.id))euCelex.set(d.id,euRegels(d));return euCelex.get(d.id)};

/* ---------- Overzicht ---------- */
// '1 onthouding', '5 onthoudingen'.
const telwoord=(n,w)=>n>1&&w==='onthouding'?w+'en':w;
const euStemRij=r=>{const t=belgenTel(r),n=sideNames(r.event[4][0]);return '<li><div><small>'+date(r.d)+' · '+euSoort(r.eu)[0]+' '+resultLabel(r.event[3])+'</small><a class="open2" href="#'+r.id+'" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a><span class="belgen">Belgen: '+['J','N','O'].filter(c=>t[c]).map(c=>'<b class="tel'+c+'">'+t[c]+' '+telwoord(t[c],n[c].toLowerCase())+'</b>').join(', ')+'</span></div>'+videoLink(r)+'</li>'};
const euStemmen=()=>decisions.filter(r=>r.eu).sort((a,b)=>b.eu[1].localeCompare(a.eu[1]));
const verdeeldheid=r=>{const t=belgenTel(r);return Math.abs(t.J-t.N)};
const euHerkomst=()=>'<p class="note">Bron: '+external('https://data.europarl.europa.eu/','Europees Parlement, Open Data')+' (CC BY 4.0), stand van '+date(EU.stand)+'. <a href="#over-europa">Hoe we tellen en vertalen</a></p>';
// De dag waarop een Europese wet ondertekend of gepubliceerd werd.
const euKlaar=r=>r.eup[7].filter(s=>['si','oj'].includes(s[1])).at(-1)?.[0]||'';
const euNieuw=()=>euDossiers.filter(r=>r.groep==='wet'&&r.stand==='wet').sort((a,b)=>euKlaar(b).localeCompare(euKlaar(a)));
function europaPagina(){
 const st=euStemmen(),verdeeld=st.filter(r=>{const t=belgenTel(r);return t.J+t.N+t.O>=16}).sort((a,b)=>verdeeldheid(a)-verdeeldheid(b)||b.d.localeCompare(a.d)).slice(0,5);
 const bezig=euDossiers.filter(r=>r.groep==='wet'&&r.stand==='onderhandeling'),nieuw=euNieuw();
 const vandaag=new Date().toISOString().slice(0,10),volgende=EU.zittingen.filter(z=>z[0]>vandaag).slice(0,8),regels=europeseRegels();
 const tegel=(h,n,t,u)=>'<a class="box eutegel" href="#'+h+'"><b>'+n+'</b><strong>'+t+'</strong><span>'+u+'</span>'+icon('arrow')+'</a>';
 $('feature').innerHTML='<div class="eutegels">'+tegel('eu-wetten',num(euDossiers.length),'Europese dossiers','Volg een wet van voorstel tot Publicatieblad')+tegel('eu-leden',BELGEN,'Belgische leden','Commissies, stemgedrag en toespraken')+tegel('stemmingen-europees',num(st.length),'Stemmingen','Hoofdstemmingen met naam sinds januari 2026')+tegel('eu-belgie',num(regels.length),'Europese regels in onze wetten','Welke Belgische teksten eruit volgen')+'</div>'+
 '<div class="eukolom"><section class="box"><h2>Laatste stemmingen</h2><ul class="eulijst">'+st.slice(0,5).map(euStemRij).join('')+'</ul><a class="more" href="#stemmingen-europees">Alle Europese stemmingen '+icon('arrow')+'</a></section><section class="box"><h2>Waar de Belgen verdeeld waren</h2><ul class="eulijst">'+verdeeld.map(euStemRij).join('')+'</ul><a class="more" href="#stemoverzicht-europees">Wie stemde wat? '+icon('arrow')+'</a></section></div>'+
 '<div class="eukolom"><section class="box"><h2>Nieuwe Europese wetten</h2><p class="muted">Net ondertekend of gepubliceerd</p><div class="kortrij">'+nieuw.slice(0,5).map(r=>euKort(r,date(euKlaar(r)))).join('')+'</div><a class="more" href="#eu-wetten">Alle Europese dossiers '+icon('arrow')+'</a></section><section class="box"><h2>Nu in onderhandeling</h2><p class="muted">Het Parlement zoekt een akkoord met de Raad</p><div class="kortrij">'+bezig.slice(0,5).map(r=>euKort(r,'sinds '+date((r.eup[7].filter(s=>['pn','pe'].includes(s[1])).at(-1)||[r.d])[0]))).join('')+'</div><button class="more" data-eustand="onderhandeling">Alle '+bezig.length+' onderhandelingen '+icon('arrow')+'</button></section></div>'+
 (volgende.length?'<section class="box eudagen"><h2>Volgende zittingsdagen</h2><ul>'+volgende.map(([d,p])=>'<li><b>'+longDay(d)+'</b>'+(EU_PLAATS[p]?' '+EU_PLAATS[p]:'')+'</li>').join('')+'</ul></section>':'')+
 '<section class="box taken4" aria-labelledby="epDoet"><h2 id="epDoet">Wat doet het Europees Parlement?</h2><p>Het vertegenwoordigt de burgers van de 27 EU-landen. Kiezers kiezen de 720 leden om de vijf jaar rechtstreeks. België heeft 22 zetels.</p><dl class="feiten"><div><dt>Wetten maken</dt><dd>Samen met de Raad, op voorstel van de Europese Commissie. Een verordening geldt rechtstreeks in België. Een richtlijn zetten onze parlementen eerst om.</dd></div><div><dt>Begroting</dt><dd>Samen met de Raad stelt het de EU-begroting vast. Achteraf controleert het de uitgaven.</dd></div><div><dt>Controle</dt><dd>Het houdt toezicht op de Commissie en kan haar met een motie van wantrouwen doen aftreden.</dd></div><div><dt>Akkoorden</dt><dd>Veel internationale akkoorden en elke nieuwe lidstaat hebben zijn goedkeuring nodig.</dd></div></dl><p class="note">Veel stemmingen gaan over een resolutie. Dat is een politiek standpunt, geen wet. Bij elke stemming staat welke soort het is. <a href="#taken">Wie beslist wat in België?</a></p></section>'+euHerkomst();
}
const EU_PLAATS={FRA_SXB:'in Straatsburg',BEL_BRU:'in Brussel'};
const euKort=(r,t)=>'<a href="#'+r.id+'" class="kort" data-open="'+r.id+'"><strong>'+esc(r.title)+'</strong><small>'+t+'</small></a>';
// Startpagina: de laatste Europese week, met de twee stemmingen waar de Belgen het meest verdeeld waren.
function europaBlok(){
 const st=euStemmen();if(!st.length)return '';
 const van=weekOf(st[0].d).start;
 return parlHead(3,'<a href="#europees" class="viewall">Meer over Europa '+icon('arrow')+'</a>')+'<div class="votepair">'+st.filter(r=>r.d>=van).sort((a,b)=>verdeeldheid(a)-verdeeldheid(b)).slice(0,2).map(r=>weekVote(r,true)).join('')+'</div>';
}
// Weekoverzicht: Europa als derde parlement.
function europaWeek(w,vol=false){
 const rs=w.eu.slice().sort((a,b)=>verdeeldheid(a)-verdeeldheid(b)||b.d.localeCompare(a.d)),debatten=vol?Object.entries(EU.agenda).filter(([d])=>d>=w.start&&d<=w.end).sort().flatMap(([d,rij])=>rij.map(x=>({d,...euDebatPunt(d,x)}))).filter(x=>x.wie.length):[];
 if(!rs.length&&!debatten.length)return '';
 const n=allVotes?rs.length:Math.min(vol?6:4,rs.length);
 return parlHead(3,(n<rs.length?n+' van '+rs.length+' stemmingen':plenty(rs.length,'stemming','stemmingen'))+', meest verdeelde Belgen eerst')+'<div class="cols">'+rs.slice(0,n).map(r=>weekVote(r)).join('')+'</div>'+
 (vol&&rs.length>6?'<button class="button wide" id="moreVotes">'+(allVotes?'Toon minder':'Toon alle '+rs.length+' stemmingen')+'</button>':'')+
 (debatten.length?'<section class="box eudebatten"><h3>Belgen in de debatten van deze week</h3>'+uitklap(debatten.sort((a,b)=>b.wie.length-a.wie.length).map(x=>debatRij(x,date(x.d)+' · ')),8,'stukken','debatten')+'</section>':'');
}
// ---- Zittingen: één dag van het Europees Parlement
const uurKort=t=>Number(t.slice(0,2))+'.'+t.slice(3,5);
function euDebatPunt(d,[van,tot,k,p]){
 const wie=euSprekers(k).filter(w=>w[1].slice(0,10)===d&&w[1].slice(11,16)>=van&&(!tot||w[1].slice(11,16)<=tot));
 return {dag:d,van,tot,k,dossier:lookup.get('W'+p),wie,text:norm(EU.debatten[k].join(' ')+' '+wie.map(w=>euPlek(w[0]).name).join(' '))};
}
function debatRij(x,voor=''){
 const t=esc(T4(EU.debatten[x.k])),leden=[...new Set(x.wie.map(w=>w[0]))].map(euPlek);
 return '<div><b>'+(x.dossier?internLink(x.dossier.id,t):t)+'</b><small>'+voor+(x.tot?'van '+uurKort(x.van)+' tot '+uurKort(x.tot)+' uur':'om '+uurKort(x.van)+' uur')+'</small><small class="wie">'+(leden.length?'<span>'+(leden.length>1?'Belgische sprekers':'Belgische spreker')+':</span> '+opsomming(leden.map(m=>'<span class="heel">'+memberLink(3,m.name)+' ('+esc(m.party)+')</span>'),6):'Geen Belgische spreker')+'</small></div><a class="videolink" target="_blank" rel="noopener noreferrer" href="'+veilig(euVideo(x.dag+' '+x.van+':00',0,x.tot?(Number(x.tot.slice(0,2))-Number(x.van.slice(0,2)))*3600+(Number(x.tot.slice(3,5))-Number(x.van.slice(3,5)))*60:3600))+'">'+icon('play')+'Video</a>';
}
function euZittingDag(g){
 return (g.votes.length?'<div class="meeting"><h4>'+plenty(g.votes.length,'stemming','stemmingen')+'</h4>'+g.votes.slice().sort((a,b)=>a.eu[1].localeCompare(b.eu[1])).map(r=>'<a href="#'+r.id+'" class="textlink" data-open="'+r.id+'">'+resultLabel(r.event[3])+' '+esc(r.title)+'</a>').join('')+'</div>':'')+
 (g.debatten.length?'<div class="meeting"><h4>'+plenty(g.debatten.length,'debat','debatten')+'</h4><ul class="stukken">'+g.debatten.map(x=>'<li>'+debatRij(x)+'</li>').join('')+'</ul></div>':'')+
 '<p class="dagbron">'+external(DOCEO+'PV-10-'+g.d+'-TOC_'+TAAL+'.html','Notulen van deze dag')+' '+external(DOCEO+'CRE-10-'+g.d+'-TOC_'+TAAL+'.html','Volledig verslag')+'</p>';
}
const euDagThemas=g=>{const st=g.votes.slice().sort((a,b)=>verdeeldheid(a)-verdeeldheid(b)).slice(0,1).map(r=>r.title);return [...new Set(st.concat(g.debatten.slice().sort((a,b)=>b.wie.length-a.wie.length).map(x=>T4(EU.debatten[x.k]))))].slice(0,3)};
// Kaart in de lijst met bewaarde dossiers
function euKaart(r){
 const flag=saved.has(r.id);
 return '<article class="bill"><div class="meta"><span class="badge eu">'+levels[3]+'</span><b>'+euSoort(r.stemmen[0].eu)[0]+'</b><em></em>'+esc(r.no)+'</div><h3><a href="#'+r.id+'" class="open" data-open="'+r.id+'">'+esc(r.title)+'</a></h3><p class="lead">Laatste stemming op '+date(r.d)+'</p><div class="billfoot">'+euStandTag(r.stand)+'</div><button class="mark '+(flag?'marked':'')+'" aria-label="'+(flag?'Verwijder bladwijzer':'Bewaar dossier')+'" aria-pressed="'+flag+'" data-save="'+r.id+'">'+icon('bookmark')+'</button></article>';
}

/* ---------- Europese wetten en andere dossiers ---------- */
let euGroep='wet',euKeuze='',euVraag='';
function euWetten(){
 const q=$('query').value.trim(),all=euDossiers.filter(r=>matchesRecord(r,queryTerms())),van=k=>all.filter(r=>r.groep===k);
 // Zoek je iets dat in een andere groep zit, dan tonen we die groep.
 if(q!==euVraag){euVraag=q;limit=10;euKeuze='';if(!van(euGroep).length)euGroep=Object.keys(EU_GROEP).find(k=>van(k).length)||euGroep}
 const lijst=van(euGroep),standen=Object.keys(EU_STAND).filter(k=>euDossiers.some(r=>r.groep===euGroep&&r.stand===k)),gekozen=lijst.filter(r=>!euKeuze||r.stand===euKeuze);
 $('feature').innerHTML='<div class="kindtabs vier" role="group" aria-label="Soort dossier">'+Object.entries(EU_GROEP).map(([k,[n,u]])=>'<button data-eugroep="'+k+'" aria-pressed="'+(k===euGroep)+'"><span>'+n+'</span><b>'+num(van(k).length)+'</b><small>'+u+'</small></button>').join('')+'</div>'+
 (standen.length>1?'<div class="strip s'+standen.length+'" role="group" aria-label="Filter op stand">'+standen.map(k=>'<button data-eukeuze="'+k+'" aria-pressed="'+(euKeuze===k)+'"><b>'+num(lijst.filter(r=>r.stand===k).length)+'</b><span>'+EU_STAND[k][0]+'</span>'+(EU_STAND[k][1]?'<small>'+EU_STAND[k][1]+'</small>':'')+'</button>').join('')+'</div>':'')+
 '<div class="heading"><h2 tabindex="-1" id="euKop">'+plenty(gekozen.length,'dossier','dossiers')+'</h2>'+(euKeuze?'<button class="subtle" data-eukeuze="'+euKeuze+'">Toon alles</button>':'<span class="muted">Laatste stemming eerst</span>')+'</div>'+
 (gekozen.length?'<div class="box rows">'+gekozen.slice(0,limit).map(euRij).join('')+'</div>'+more(gekozen.length):'<div class="box">Geen dossiers gevonden voor deze zoekopdracht.</div>')+
 '<p class="note">Je vindt hier elk dossier waarover het Europees Parlement sinds januari 2026 een hoofdstemming met naam hield. Voorstellen die nog niet in de plenaire vergadering kwamen, staan er niet bij.</p>'+euHerkomst();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-eugroep],[data-eukeuze],[data-eustand]');if(!b)return;const d=b.dataset;
 if(d.eustand){clear();page='eu-wetten';euGroep='wet';euVraag='';euKeuze=d.eustand;history.pushState(null,'','#eu-wetten');render();goTop();return}
 if(d.eugroep){euGroep=d.eugroep;euKeuze=''}
 if(d.eukeuze)euKeuze=euKeuze===d.eukeuze?'':d.eukeuze;
 limit=10;renderExplore();
 (document.querySelector(d.eugroep?'[data-eugroep="'+d.eugroep+'"]':'.strip [data-eukeuze="'+d.eukeuze+'"]')||$('euKop'))?.focus({preventScroll:true});
});

/* ---------- Belgische leden ---------- */
const EU_FUNCTIE={CHAIR:'voorzitter',CHAIR_VICE:'ondervoorzitter',CHAIR_CO:'covoorzitter',MEMBER:'lid',MEMBER_SUBSTITUTE:'plaatsvervanger',TREASURER:'penningmeester',MEMBER_BUREAU:'lid van het bestuur',PRESIDENT:'voorzitter',PRESIDENT_VICE:'ondervoorzitter',QUAESTOR:'quaestor'};
const euMandaten=(m,...ks)=>(EU.mandaten[m.nr]||[]).filter(x=>ks.includes(x[0]));
function euLeden(){
 const words=queryTerms(),leden=zittend().sort(partyOrder),gezocht=leden.filter(m=>hit(m.search+' '+norm(euMandaten(m,'c').map(x=>euCommissie(x[1])).join(' ')),words)),groepen=EU.fracties.map((g,i)=>[g,EU.grootte[i]]).sort((a,b)=>b[1]-a[1]),top=groepen[0][1];
 const cel=(l,v)=>'<td data-l="'+l+'">'+v+'</td>',pct=m=>{const l=metFractie(m);return l.n?percent(l)+' %':'–'};
 $('feature').innerHTML='<section class="box chamber"><div class="hallgrid">'+hall(leden.map(m=>({m,fill:kleurVan(m.party),dim:words.length&&!gezocht.includes(m)})),'Belgische leden van het Europees Parlement, per partij. Gebruik de pijltjestoetsen.','Klik op een zetel om te zien wie er zit.')+'<div class="partylist stil"><h3>Per partij</h3>'+[...leden.reduce((m,x)=>m.set(x.party,(m.get(x.party)||0)+1),new Map())].sort((a,b)=>b[1]-a[1]||wingAt(a[0])-wingAt(b[0])).map(([p,n])=>'<div><i style="background:'+kleurVan(p)+'"></i><span>'+esc(p)+'</span><b>'+n+'</b></div>').join('')+'</div></div></section>'+
 '<div class="heading"><h2>'+(words.length?plenty(gezocht.length,'lid','leden')+' gevonden':'Wat doen ze?')+'</h2><span class="muted">per Europese fractie</span></div>'+
 (gezocht.length?'<div class="ovkader"><table class="eutabel"><caption class="vh">De Belgische leden per Europese fractie</caption><thead><tr><th scope="col">Lid</th><th scope="col">Commissies</th><th scope="col">Stemmen</th><th scope="col">Zoals de fractie</th><th scope="col">Toespraken</th></tr></thead>'+
 groepen.map(([g,n])=>{const ms=gezocht.filter(m=>m.fractie===g);return ms.length?'<tbody><tr class="groeprij"><th colspan="5" scope="rowgroup"><span class="groepkop"><b>'+esc(EU_NAAM(g))+'</b>'+(EU_FRACTIE[g]?'<small>'+EU_FRACTIE[g]+'</small>':'')+'<small>'+ms.length+' van de '+n+' leden</small></span></th></tr>'+ms.map(m=>'<tr><th scope="row"><button class="namelink" data-who="'+m.i+'">'+esc(m.name)+'</button>'+partyLabel(m)+euMandaten(m,'p').map(x=>'<small>'+EU_FUNCTIE[x[2]]+' van het Parlement</small>').join('')+'</th>'+
 cel('Commissies',euMandaten(m,'c').map(x=>'<span class="cie">'+esc(euCommissieKort(x[1]))+(x[2]==='MEMBER'?'':' <small>'+(EU_FUNCTIE[x[2]]||'lid')+'</small>')+'</span>').join('')||'–')+cel('Stemmen',num(m.votes.length))+cel('Zoals de fractie',pct(m))+cel('Toespraken',num(m.woord.length))+'</tr>').join('')+'</tbody>':''}).join('')+'</table></div>':'<div class="box">Geen leden gevonden voor deze zoekopdracht.</div>')+
 '<p class="note">Stemmen: hoofdstemmingen met naam sinds januari 2026. ‘Zoals de fractie’ is het deel van die stemmen waarbij het lid hetzelfde koos als de meeste stemmende leden van zijn Europese fractie. Toespraken: beurten in plenaire debatten. Een hoog of laag cijfer zegt niets over de kwaliteit van het werk.</p>'+
 '<section class="box"><h2>Zo groot is elke fractie</h2><p class="muted">'+num(EU.aantal)+' leden op '+date(EU.stand)+'. De Belgen zitten verspreid over '+groepen.filter(([g])=>leden.some(m=>m.fractie===g)).length+' fracties.</p><div class="fractiebalken">'+groepen.map(([g,n])=>{const b=leden.filter(m=>m.fractie===g).length;return '<div class="barrow"><span class="row"><span>'+esc(EU_NAAM(g))+(EU_FRACTIE[g]?' <small>'+EU_FRACTIE[g]+'</small>':'')+'</span><span>'+(b?'<small>'+plenty(b,'Belg','Belgen')+'</small> ':'')+'<b>'+n+'</b></span></span><span class="track"><span class="fill" style="width:'+n/top*100+'%"></span></span></div>'}).join('')+'</div></section>'+euHerkomst();
}
// Extra delen op het profiel van een Europarlementslid.
function euProfiel(m){
 const soort=(k,kop)=>{const xs=euMandaten(m,k);return xs.length?'<h4>'+kop+'</h4><ul class="mandaten">'+xs.map(x=>'<li>'+(k==='p'?'Europees Parlement':esc(euCommissie(x[1])))+' <small>'+(EU_FUNCTIE[x[2]]||'lid')+(x[3]?' sinds '+date(x[3]):'')+'</small></li>').join('')+'</ul>':''};
 const werk=euDossiers.map(r=>[r,r.eup[8].filter(x=>x[1]===m.nr)]).filter(x=>x[1].length),mandaten=soort('p','In het Parlement')+soort('c','Commissies')+soort('d','Delegaties')+soort('f','In de fractie');
 return '<div class="euprofiel">'+(mandaten?'<section class="box"><h3>Commissies en functies</h3>'+mandaten+'</section>':'')+
 '<section class="box"><h3>Aan het woord in plenaire debatten ('+m.woord.length+')</h3>'+(m.woord.length?uitklap(m.woord.map(w=>woordRij(w,esc(T4(EU.debatten[w[3]])),date(w[1].slice(0,10))+' om '+klok(w[1]))),5,'stukken','toespraken'):'<p class="note">Geen toespraken gevonden sinds januari 2026.</p>')+'</section></div>'+
 (werk.length?'<section class="box"><h3>Werkte mee aan '+plenty(werk.length,'dossier','dossiers')+'</h3>'+uitklap(werk.map(([r,xs])=>'<a href="#'+r.id+'" class="billrow" data-open="'+r.id+'"><span><small>'+hoofdletter([...new Set(xs.map(x=>EU_ROL[x[0]]))].join(', '))+'</small><strong>'+esc(r.title)+'</strong><small>'+esc(r.no)+'</small></span>'+euStandTag(r.stand)+icon('arrow')+'</a>'),6,'rows rijlijst','dossiers')+'</section>':'');
}

/* ---------- Belgische wetten met een Europese bron ---------- */
// Waarover gaat de regel? In gewone woorden, in de volgorde nl, fr, de, en. Een nieuwe regel zonder omschrijving toont enkel zijn nummer.
const EU_REGEL={
 '32023L1791':['energie-efficiëntie','efficacité énergétique','Energieeffizienz','energy efficiency'],
 '32019L1937':['bescherming van klokkenluiders','protection des lanceurs d’alerte','Schutz von Hinweisgebern','protection of whistleblowers'],
 '32016R0679':['bescherming van persoonsgegevens (AVG)','protection des données (RGPD)','Datenschutz (DSGVO)','data protection (GDPR)'],
 '32014L0059':['herstel en afwikkeling van banken','redressement et résolution des banques','Sanierung und Abwicklung von Banken','recovery and resolution of banks'],
 '32003L0087':['handel in uitstootrechten','échange de quotas d’émission','Emissionshandel','emissions trading'],
 '32011L0016':['samenwerking tussen belastingdiensten','coopération entre administrations fiscales','Zusammenarbeit der Steuerbehörden','cooperation between tax authorities'],
 '32009L0065':['beleggingsfondsen (icbe’s)','fonds d’investissement (OPCVM)','Investmentfonds (OGAW)','investment funds (UCITS)'],
 '32024L1711':['opzet van de elektriciteitsmarkt','organisation du marché de l’électricité','Gestaltung des Strommarkts','electricity market design'],
 '32018L2001':['hernieuwbare energie','énergies renouvelables','erneuerbare Energien','renewable energy'],
 '32023L2661':['slimme vervoerssystemen (herziening)','systèmes de transport intelligents (révision)','intelligente Verkehrssysteme (Überarbeitung)','intelligent transport systems (revision)'],
 '32010L0040':['slimme vervoerssystemen','systèmes de transport intelligents','intelligente Verkehrssysteme','intelligent transport systems'],
 '32023L0970':['loontransparantie en gelijk loon','transparence et égalité des rémunérations','Lohntransparenz und gleiches Entgelt','pay transparency and equal pay'],
 '32023L0977':['informatie delen tussen politiediensten','échange d’informations entre services de police','Informationsaustausch zwischen Polizeibehörden','information exchange between police services'],
 '32006F0960':['informatie delen tussen politiediensten (vorige regels)','échange d’informations entre services de police (anciennes règles)','Informationsaustausch zwischen Polizeibehörden (frühere Regeln)','information exchange between police services (previous rules)'],
 '32023L1544':['elektronisch bewijsmateriaal','preuves électroniques','elektronische Beweismittel','electronic evidence'],
 '32023R2411':['bescherming van ambachtelijke en industriële streekproducten','protection des produits artisanaux et industriels régionaux','Schutz regionaler handwerklicher und industrieller Erzeugnisse','protection of regional craft and industrial products'],
 '32025R2518':['handhaving van de privacyregels (AVG)','application des règles de protection des données (RGPD)','Durchsetzung der Datenschutzregeln (DSGVO)','enforcement of data protection rules (GDPR)'],
 '32019L0997':['Europees noodreisdocument','titre de voyage provisoire de l’UE','EU-Rückkehrausweis','EU emergency travel document'],
 '32023L0958':['uitstootrechten in de luchtvaart','quotas d’émission dans l’aviation','Emissionshandel im Luftverkehr','emissions trading in aviation'],
 '32023L0959':['handel in uitstootrechten (herziening)','échange de quotas d’émission (révision)','Emissionshandel (Überarbeitung)','emissions trading (revision)'],
 '32024L2853':['aansprakelijkheid voor gebrekkige producten','responsabilité du fait des produits défectueux','Haftung für fehlerhafte Produkte','liability for defective products'],
 '31985L0374':['aansprakelijkheid voor gebrekkige producten (vorige regels)','responsabilité du fait des produits défectueux (anciennes règles)','Haftung für fehlerhafte Produkte (frühere Regeln)','liability for defective products (previous rules)'],
 '32024L1346':['opvang van asielzoekers','accueil des demandeurs d’asile','Aufnahme von Asylsuchenden','reception of asylum seekers'],
 '32025R0040':['verpakkingen en verpakkingsafval','emballages et déchets d’emballages','Verpackungen und Verpackungsabfälle','packaging and packaging waste'],
 '31994L0062':['verpakkingen en verpakkingsafval (vorige regels)','emballages et déchets d’emballages (anciennes règles)','Verpackungen und Verpackungsabfälle (frühere Regeln)','packaging and packaging waste (previous rules)'],
 '32022L2381':['vrouwen en mannen in raden van bestuur','femmes et hommes dans les conseils d’administration','Frauen und Männer in Verwaltungsräten','women and men on company boards'],
 '32024L1799':['recht op reparatie','droit à la réparation','Recht auf Reparatur','right to repair'],
 '32017R2394':['samenwerking voor consumentenbescherming','coopération pour la protection des consommateurs','Zusammenarbeit beim Verbraucherschutz','consumer protection cooperation'],
 '32019L0771':['verkoop van goederen aan consumenten','vente de biens aux consommateurs','Warenverkauf an Verbraucher','sale of goods to consumers'],
 '32023R1542':['batterijen','batteries','Batterien','batteries'],
 '32024R1157':['vervoer van afval','transferts de déchets','Verbringung von Abfällen','shipments of waste'],
 '31995L0046':['bescherming van persoonsgegevens (voor de AVG)','protection des données (avant le RGPD)','Datenschutz (vor der DSGVO)','data protection (before the GDPR)'],
 '32024R1787':['methaanuitstoot in de energiesector','émissions de méthane dans le secteur de l’énergie','Methanemissionen im Energiesektor','methane emissions in the energy sector'],
 '32019R0942':['Europees agentschap van energieregulatoren (ACER)','Agence européenne des régulateurs de l’énergie (ACER)','EU-Agentur der Energieregulierungsbehörden (ACER)','EU agency of energy regulators (ACER)'],
 '32025L0516':['btw in het digitale tijdperk','TVA à l’ère numérique','Mehrwertsteuer im digitalen Zeitalter','VAT in the digital age'],
 '32017L2455':['btw bij verkoop op afstand','TVA sur les ventes à distance','Mehrwertsteuer bei Fernverkäufen','VAT on distance sales'],
 '32025L0872':['aangifte van de minimumbelasting voor multinationals','déclaration de l’impôt minimum des multinationales','Meldung der Mindeststeuer für Konzerne','reporting of the minimum tax for multinationals'],
 '32022L2523':['minimumbelasting voor multinationals','impôt minimum des multinationales','Mindeststeuer für Konzerne','minimum tax for multinationals'],
 '32024R0900':['politieke reclame','publicité à caractère politique','politische Werbung','political advertising'],
 '32024R1083':['mediavrijheid','liberté des médias','Medienfreiheit','media freedom'],
 '32010L0013':['tv en videodiensten','télévision et services vidéo','Fernsehen und Videodienste','television and video services'],
 '32024R1689':['artificiële intelligentie','intelligence artificielle','künstliche Intelligenz','artificial intelligence'],
 '32024L1619':['toezicht op banken (herziening)','surveillance des banques (révision)','Bankenaufsicht (Überarbeitung)','banking supervision (revision)'],
 '32013L0036':['toezicht op banken','surveillance des banques','Bankenaufsicht','banking supervision'],
 '32023L2864':['één Europees toegangspunt voor bedrijfsinformatie','point d’accès européen unique aux informations des entreprises','zentrales europäisches Zugangsportal für Unternehmensdaten','single European access point for company information'],
 '32024L2994':['risico’s bij de afwikkeling van derivaten','risques liés à la compensation des produits dérivés','Risiken beim Clearing von Derivaten','risks in derivatives clearing'],
 '32024L0927':['beheerders van beleggingsfondsen (herziening)','gestionnaires de fonds d’investissement (révision)','Verwalter von Investmentfonds (Überarbeitung)','investment fund managers (revision)'],
 '32011L0061':['beheerders van alternatieve beleggingsfondsen','gestionnaires de fonds d’investissement alternatifs','Verwalter alternativer Investmentfonds','alternative investment fund managers'],
 '32023L2225':['consumentenkrediet','crédit à la consommation','Verbraucherkredite','consumer credit'],
 '32008L0048':['consumentenkrediet (vorige regels)','crédit à la consommation (anciennes règles)','Verbraucherkredite (frühere Regeln)','consumer credit (previous rules)'],
 '32023L2673':['financiële diensten op afstand','services financiers à distance','Finanzdienstleistungen im Fernabsatz','financial services at a distance'],
 '32011L0083':['consumentenrechten','droits des consommateurs','Verbraucherrechte','consumer rights'],
 '32002L0065':['financiële diensten op afstand (vorige regels)','services financiers à distance (anciennes règles)','Finanzdienstleistungen im Fernabsatz (frühere Regeln)','financial services at a distance (previous rules)'],
 '32024L0825':['bescherming tegen misleidende groene claims','protection contre les allégations écologiques trompeuses','Schutz vor irreführenden Umweltaussagen','protection against misleading green claims'],
 '32005L0029':['oneerlijke handelspraktijken','pratiques commerciales déloyales','unlautere Geschäftspraktiken','unfair commercial practices'],
 '32024L1226':['straffen voor het schenden van EU-sancties','sanctions pénales en cas de violation des sanctions de l’UE','Strafen für Verstöße gegen EU-Sanktionen','penalties for violating EU sanctions'],
 '32018L1673':['strafrechtelijke aanpak van witwassen','lutte pénale contre le blanchiment','strafrechtliche Bekämpfung der Geldwäsche','combating money laundering by criminal law'],
 '32024L1785':['uitstoot van de industrie (herziening)','émissions industrielles (révision)','Industrieemissionen (Überarbeitung)','industrial emissions (revision)'],
 '32010L0075':['uitstoot van de industrie','émissions industrielles','Industrieemissionen','industrial emissions'],
 '31999L0031':['storten van afval','mise en décharge des déchets','Abfalldeponien','landfill of waste'],
 '32024R1244':['milieugegevens van de industrie','données environnementales de l’industrie','Umweltdaten der Industrie','environmental data from industry'],
 '32006R0166':['register van vervuilende stoffen','registre des polluants','Schadstoffregister','pollutant register'],
 '32026L0470':['minder duurzaamheidsverslagen voor bedrijven','moins de rapports de durabilité pour les entreprises','weniger Nachhaltigkeitsberichte für Unternehmen','less sustainability reporting for companies'],
 '32006L0043':['controle van jaarrekeningen','contrôle légal des comptes','Abschlussprüfung','statutory audits'],
 '32024L1788':['markt voor gas en waterstof','marché du gaz et de l’hydrogène','Gas- und Wasserstoffmarkt','gas and hydrogen market'],
 '32009L0073':['markt voor aardgas (vorige regels)','marché du gaz naturel (anciennes règles)','Erdgasmarkt (frühere Regeln)','natural gas market (previous rules)'],
 '32024R1309':['aanleg van gigabitnetwerken','déploiement des réseaux gigabit','Ausbau von Gigabitnetzen','roll-out of gigabit networks'],
 '32015R2120':['open internet','internet ouvert','offenes Internet','open internet'],
 '32014L0061':['kosten van breedbandnetwerken (vorige regels)','coût des réseaux à haut débit (anciennes règles)','Kosten von Breitbandnetzen (frühere Regeln)','cost of broadband networks (previous rules)'],
 '31999L0062':['tol voor vrachtwagens','péages pour les poids lourds','Maut für Lastkraftwagen','road charges for lorries'],
 '32023L2226':['belastingen: gegevens over cryptomunten','fiscalité : données sur les cryptoactifs','Steuern: Daten zu Kryptowerten','taxation: data on crypto-assets'],
 '32024L1499':['organen voor gelijke behandeling','organismes pour l’égalité de traitement','Gleichbehandlungsstellen','equality bodies'],
 '32023R0955':['Sociaal Klimaatfonds','Fonds social pour le climat','Klima-Sozialfonds','Social Climate Fund'],
 '32019L0904':['wegwerpplastic','plastiques à usage unique','Einwegkunststoffe','single-use plastics'],
 '32008L0101':['uitstootrechten in de luchtvaart (invoering)','quotas d’émission dans l’aviation (instauration)','Emissionshandel im Luftverkehr (Einführung)','emissions trading in aviation (introduction)']
};
let regelLijst=null;
function europeseRegels(){
 if(regelLijst)return regelLijst;
 const m=new Map();
 for(const d of dossiers)for(const x of belgischeRegels(d)){if(!m.has(x.celex))m.set(x.celex,{...x,wetten:[],eu:[]});m.get(x.celex).wetten.push(d)}
 for(const r of euDossiers)for(const x of euRegels({id:'',title:r.eup[3][0]}))m.get(x.celex)?.eu.push(r);
 for(const x of m.values()){x.wetten.sort((a,b)=>b.d.localeCompare(a.d));x.text=norm(x.naam+' '+(EU_REGEL[x.celex]||[]).join(' ')+' '+x.wetten.map(d=>d.text).join(' '))}
 return regelLijst=[...m.values()].sort((a,b)=>b.wetten.length-a.wetten.length||b.wetten[0].d.localeCompare(a.wetten[0].d));
}
function euBelgie(){
 const all=europeseRegels().filter(x=>hit(x.text,queryTerms())),wetten=new Set(all.flatMap(x=>x.wetten.map(d=>d.id))).size;
 $('feature').innerHTML='<section class="box uitlegbox"><h2>Van Brussel naar ons parlement</h2><div class="tweeluik"><p><b>Een richtlijn</b> legt een doel vast. Elk land kiest zelf hoe het dat bereikt en zet de richtlijn om in eigen wetten. In België doen de Kamer en de deelstaatparlementen dat, elk voor hun bevoegdheden.</p><p><b>Een verordening</b> geldt meteen in heel de EU. Toch is er soms een Belgische wet nodig, bijvoorbeeld om te bepalen wie controleert en wie boetes oplegt.</p></div></section>'+
 '<div class="heading"><h2>'+plenty(all.length,'Europese regel','Europese regels')+'</h2><span class="muted">in '+plenty(wetten,'Belgisch dossier','Belgische dossiers')+'</span></div>'+
 (all.length?'<div class="regels">'+all.slice(0,limit).map(x=>'<section class="box regel"><div class="kopregel"><h3>'+(euOnderwerp(x)?'<span lang="'+taal+'">'+esc(hoofdletter(euOnderwerp(x)))+'</span> <small>'+esc(x.naam)+'</small>':esc(x.naam))+'</h3>'+external(euRegelAdres(x),'Lees op EUR-Lex')+'</div><div class="rows">'+x.wetten.slice(0,4).map(d=>billRow(d,stageTag(stageOf(d)),levels[d.level]+' · '+date(d.d))).join('')+'</div>'+(x.wetten.length>4?'<p class="muted">En nog '+plenty(x.wetten.length-4,'dossier','dossiers')+'.</p>':'')+(x.eu.length?'<p class="wijzigt"><b>Europa past deze regel aan:</b> '+x.eu.map(r=>internLink(r.id,esc(r.title))).join(', ')+'</p>':'')+'</section>').join('')+'</div>'+more(all.length):'<div class="box">Geen Europese regels gevonden voor deze zoekopdracht.</div>')+
 '<p class="note">We zoeken de nummers van richtlijnen, verordeningen en kaderbesluiten in de titel en de samenvatting van elk dossier. Staat de Europese regel enkel in de tekst zelf, dan missen we hem.</p>';
}
