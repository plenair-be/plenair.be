// === Video per stemming, stemoverzicht en bevoegdheden ===
// ---- Video per stemming. Alleen een link als de vergadering vaststaat, anders alle vergaderingen van die dag.
const perDossier=new Map();
function videosVan(r,ev=r.event){
 if(!ev)return [];
 if(r.level===3)return [{href:euVideo(r.eu[1],-60,240),naam:'Video van deze stemming',tip:'De video start een minuut voor de stemming van '+r.eu[1].slice(11,16).replace(':','.')+' uur.'}];
 if(r.level===1){
  if(ev[1]!=='Plenair')return [];
  let nr=ev[5]?.match(/ip(\d+)x/)?.[1];
  if(!nr){const dag=Object.entries(indexData.pldates).filter(([,d])=>d===ev[0]&&true);if(dag.length===1)nr=dag[0][0]}
  return nr?[{href:'https://www.dekamer.be/media/index.html?language=nl&sid=56P'+String(+nr).padStart(3,'0'),naam:'Video van deze vergadering',tip:'De video toont de hele vergadering. Zoek in de inhoudstafel naast de video naar dossier '+Number(billId(r).slice(1))+' of naar ‘Stemmingen’.'}]:[];
 }
 if(!perDossier.size)for(const m of indexData.meetings)for(const k of m[6])(perDossier.get(k)||perDossier.set(k,[]).get(k)).push(m);
 const plen=ev[1]==='Plenair',dag=m=>m[1].slice(0,10)===ev[0]&&!!m[2]===plen;
 let ms=(perDossier.get(billId(r))||[]).filter(dag);
 if(!plen&&ms.length>1){const zalen=(ev[2]||'').split(' / ').map(normalizeName),x=ms.filter(m=>zalen.some(z=>z&&normalizeName(m[3]).includes(z)));if(x.length)ms=x}
 if(!ms.length&&plen)ms=indexData.meetings.filter(dag);
 // Een stemming na middernacht hoort bij de vergadering die de dag voordien begon.
 let nacht=false;
 if(!ms.length&&plen){const g=new Date(ev[0]+'T12:00:00Z');g.setUTCDate(g.getUTCDate()-1);const v=g.toISOString().slice(0,10);ms=(perDossier.get(billId(r))||[]).filter(m=>m[2]&&m[1].slice(0,10)===v).slice(-1);nacht=ms.length>0}
 return ms.slice(0,4).map(m=>{
  const yt=m[5].map(q=>lookup.get(q)?.video).find(Boolean),uur=m[1].slice(11,16).replace(':','.');
  return {href:yt?'https://www.youtube.com/watch?v='+yt:'https://www.vlaamsparlement.be/nl/parlementair-werk/'+(plen?'plenaire-vergaderingen/':'commissies/commissievergaderingen/')+m[0],naam:(ms.length>1?'Vergadering van '+uur+' uur':'Video van deze vergadering'),tip:nacht?'De stemming viel op '+date(ev[0])+'. De vergadering begon de dag voordien.':ms.length>1?'Dit dossier kwam die dag in meerdere vergaderingen aan bod. De bron zegt niet in welke er gestemd werd.':yt?'De video toont de hele vergadering.':'Op de pagina van de vergadering staat de knop ‘Bekijk video’.'};
 });
}
const veilig=h=>h.replaceAll('&','&amp;');
function videoBlok(r,ev){
 const vs=videosVan(r,ev);if(!vs.length)return '';
 return '<div class="videoblok">'+vs.map(v=>'<a class="button video" target="_blank" rel="noopener noreferrer" href="'+veilig(v.href)+'">'+icon('play')+esc(v.naam)+'</a>').join('')+'<p>'+esc(vs[0].tip)+'</p></div>';
}
function videoLink(r){
 const vs=videosVan(r);if(!vs.length)return '';
 return vs.length===1?'<a class="videolink" target="_blank" rel="noopener noreferrer" href="'+veilig(vs[0].href)+'" aria-label="Video: '+esc(shortTitle(r))+'">'+icon('play')+'Video</a>':'<a class="videolink" href="#'+r.id+'" data-open="'+r.id+'" aria-label="Video’s: '+esc(shortTitle(r))+'">'+icon('play')+'Video’s</a>';
}
// ---- Korte uitleg bij het gekozen niveau
const NIVEAU={1:'<b>Federaal:</b> de Kamer stemt over wetten voor heel België, zoals justitie, defensie, pensioenen en sociale zekerheid. Ze is ook bevoegd voor alles wat niet aan een ander niveau is toegewezen.',2:'<b>Vlaams:</b> het Vlaams Parlement stemt over decreten, zoals onderwijs, welzijn, wonen, omgeving en mobiliteit. Die bevoegdheden staan in de Grondwet en in de bijzondere wet van 8 augustus 1980 (BWHI).',3:'<b>Europees:</b> het Europees Parlement beslist samen met de Raad over EU-wetten en de EU-begroting en controleert de Commissie. Het telt 720 zetels, waarvan 22 voor België. Je ziet hier de hoofdstemmingen met naam sinds januari 2026.'};
const niveauUitleg=l=>l&&NIVEAU[l]?'<p class="niveau n'+l+'">'+NIVEAU[l]+' <a href="#taken">Wie beslist wat?</a>'+(l===3?' <a href="#europees">Meer over het Europees Parlement</a>':'')+'</p>':'';
// ---- Wie stemde wat?
let ovLev=1,ovWijze='fractie',ovBlad=1,ovFractie='',ovVraag='';
const TEKENWOORD={J:'voor',N:'tegen',O:'onthouding'};
const tekenSvg=c=>'<svg viewBox="-4 -4 8 8" class="tk" aria-hidden="true"><circle class="seat'+c+'" r="3.9"/><path d="'+TEKEN[c]+'"/></svg>';
function stemOverzicht(){
 const q=$('query').value.trim(),words=queryTerms();if(q!==ovVraag){ovVraag=q;ovBlad=1}
 const all=decisions.filter(r=>r.level===ovLev&&r.type==='Plenair'&&indexData.ballots[r.id]&&matchesRecord(r,words)).sort((a,b)=>b.d.localeCompare(a.d)||b.id.localeCompare(a.id));
 const smal=!breed.matches,per=ovWijze==='fractie'?10:smal?5:10,n=Math.max(1,Math.ceil(all.length/per));ovBlad=Math.min(ovBlad,n);
 const rs=all.slice((ovBlad-1)*per,ovBlad*per),ps=partiesOf(ovLev).concat(electorate.some(m=>m.lev===ovLev&&m.party===SOLO)?[SOLO]:[]);
 const knop=(k,v,t,on)=>'<button type="button" data-ov'+k+'="'+v+'" aria-pressed="'+on+'">'+t+'</button>';
 const kop='<div class="ovbalk"><div class="switch" role="group" aria-label="Parlement">'+[1,2,3].map(l=>knop('lev',l,levels[l],ovLev===l)).join('')+'</div><div class="switch" role="group" aria-label="Weergave">'+knop('wijze','fractie',ovLev===3?'Per partij':'Per fractie',ovWijze==='fractie')+knop('wijze','lid','Per lid',ovWijze==='lid')+'</div>'+(ovWijze==='lid'?'<label class="ovfractie">Toon <select id="ovFractie">'+option('','Alle leden')+ps.map(p=>option(p,p,p===ovFractie)).join('')+'</select></label>':'')+'</div>'+niveauUitleg(ovLev);
 const nav='<nav class="blad" aria-label="Pagina’s met stemmingen"><button data-ovblad="'+(ovBlad-1)+'" '+(ovBlad===1?'disabled':'')+'>Nieuwere</button><span>Pagina '+ovBlad+' van '+n+'</span><button data-ovblad="'+(ovBlad+1)+'" '+(ovBlad===n?'disabled':'')+'>Oudere</button></nav>';
 const sleutel='<ul class="tekensleutel" aria-label="Betekenis van de tekens">'+['J','N','O'].map(c=>'<li>'+tekenSvg(c)+TEKENWOORD[c][0].toUpperCase()+TEKENWOORD[c].slice(1)+'</li>').join('')+'<li><span class="geen">·</span>Geen stem in de bron</li></ul>';
 const telt='<div class="heading"><h2 tabindex="-1" id="ovKop">'+num(all.length)+' stemmingen met naam</h2><span class="muted">'+(all.length?num((ovBlad-1)*per+1)+' tot '+num(Math.min(all.length,ovBlad*per))+' van '+num(all.length):'')+'</span></div>';
 const weg=r=>isReject(r.event[4][0])?'<small class="tegenstem">Stemming om de tekst te verwerpen</small>':'';
 const titel=r=>'<a class="open2" href="#'+r.id+'" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a>';
 let tabel='';
 if(!all.length)tabel='<div class="box">Geen stemmingen gevonden voor deze zoekopdracht.</div>';
 else if(ovWijze==='fractie'){
  tabel='<div class="ovkader"><table class="ovtabel"><caption class="vh">Stem per '+(ovLev===3?'partij':'fractie')+', nieuwste eerst</caption><thead><tr><th scope="col">Stemming</th>'+ps.map(p=>'<th scope="col" class="draai"><span>'+esc(p)+'</span></th>').join('')+'<th scope="col">Video</th></tr></thead><tbody>'+rs.map(r=>{
   const by=new Map((byParty(r)||[]).map(x=>[x.p,x]));
   return '<tr><th scope="row"><small>'+date(r.d)+' '+resultLabel(r.event[3])+'</small>'+titel(r)+weg(r)+'</th>'+ps.map(p=>{
    const x=by.get(p);if(!x)return '<td data-l="'+esc(p)+'" class="leegcel"><span class="geen" aria-hidden="true">·</span><span class="vh">geen stem</span></td>';
    const c=['J','N','O'].sort((a,b)=>x[b]-x[a])[0],deel=x[c]!==x.n;
    return '<td data-l="'+esc(p)+'">'+tekenSvg(c)+'<span class="vh">'+TEKENWOORD[c]+'</span>'+(deel?'<small>'+x[c]+'/'+x.n+'</small>':'')+'</td>';
   }).join('')+'<td class="vid">'+videoLink(r)+'</td></tr>';
  }).join('')+'</tbody></table></div><p class="note">Het teken toont wat de meeste stemmende leden deden. Staat er bijvoorbeeld 12/13 bij, dan stemden 12 van de 13 leden zo. Open een stemming voor alle namen.</p>';
 }else{
  const groepen=ps.filter(p=>!ovFractie||p===ovFractie).map(p=>[p,electorate.filter(m=>m.lev===ovLev&&m.party===p).sort((a,b)=>a.name.localeCompare(b.name,'nl'))]);
  tabel='<ol class="ovlijst">'+rs.map(r=>'<li><span><small>'+date(r.d)+' '+resultLabel(r.event[3])+'</small>'+titel(r)+weg(r)+'</span>'+videoLink(r)+'</li>').join('')+'</ol>'+sleutel+'<div class="ovkader"><table class="ovtabel perlid"><caption class="vh">Stem per lid. De nummers verwijzen naar de lijst hierboven.</caption><thead><tr><th scope="col">Lid</th>'+rs.map((r,i)=>'<th scope="col"><span aria-hidden="true">'+(i+1)+'</span><span class="vh">'+esc(shortTitle(r))+'</span></th>').join('')+'</tr></thead>'+groepen.map(([p,ms])=>'<tbody><tr class="groeprij"><th colspan="'+(rs.length+1)+'" scope="rowgroup">'+dot(p)+esc(p)+' <small>'+ms.length+'</small></th></tr>'+ms.map(m=>'<tr><th scope="row"><button class="namelink" data-who="'+m.i+'">'+esc(m.name)+'</button></th>'+rs.map(r=>{const c=indexData.ballots[r.id][0][m.i];return '<td>'+('JNO'.includes(c||'-')?tekenSvg(c)+'<span class="vh">'+TEKENWOORD[c]+'</span>':'<span class="geen" aria-hidden="true">·</span><span class="vh">geen stem</span>')+'</td>'}).join('')+'</tr>').join('')+'</tbody>').join('')+'</table></div><p class="note">Een ontbrekende stem betekent niet dat iemand afwezig was. De leden zijn die van de huidige ledenlijst.</p>';
 }
 $('feature').innerHTML=kop+telt+(ovWijze==='fractie'&&all.length?sleutel:'')+tabel+(n>1?nav:'');
 if($('ovFractie'))$('ovFractie').onchange=e=>{ovFractie=e.target.value;stemOverzicht();$('ovFractie').focus()};
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ovlev],[data-ovwijze],[data-ovblad],[data-naarstem]');if(!b)return;const d=b.dataset;
 if(d.ovlev){ovLev=+d.ovlev;ovBlad=1;ovFractie=''}if(d.ovwijze){ovWijze=d.ovwijze;ovBlad=1}if(d.ovblad)ovBlad=+d.ovblad;
 stemOverzicht();
 if(d.ovblad){$('ovKop').scrollIntoView({block:'start'});$('ovKop').focus({preventScroll:true})}
 else document.querySelector(d.ovlev?'[data-ovlev="'+ovLev+'"]':'[data-ovwijze="'+ovWijze+'"]')?.focus({preventScroll:true});
});
// ---- Wie beslist wat?
function takenPagina(){
 const a=(h,t)=>'<a href="'+veilig(h)+'" target="_blank" rel="noopener noreferrer">'+t+'</a>',CDX='https://codex.vlaanderen.be/Zoeken/Document.aspx?DID=1004736&param=inhoud&AID=',EUR='https://eur-lex.europa.eu/legal-content/NL/TXT/?uri=celex:';
 const F='Federaal',V='Vlaams',E='Europees';
 const vb=[['Douanerechten en handelsakkoorden',E,'Exclusief voor de EU'],['Vangstquota voor vissers',E,'Exclusief voor de EU'],['Justitie en strafrecht',F,'Vlaanderen is wel bevoegd voor onder meer de justitiehuizen'],['Pensioenen en werkloosheidsuitkering',F,'Sociale zekerheid'],['Leger en asiel',F,'Voor asiel binnen Europese regels'],['Onderwijs',V,'Behalve de leerplicht, de minimumvoorwaarden voor diploma’s en de pensioenen van leraars'],['Kinderbijslag (Groeipakket)',V,'Sinds de zesde staatshervorming'],['Wonen en ruimtelijke ordening',V,''],['Trein','Federaal','De Europese Unie legt gemeenschappelijke spoorregels op'],['Bus en tram van De Lijn',V,''],['Klimaat en energie','Alle drie','De EU legt doelen vast. Kernenergie is federaal, het gewestelijk energiebeleid Vlaams']];
 const kleur={[F]:'f',[V]:'v',[E]:'e'};
 $('feature').innerHTML='<div class="takengrid">'+
 '<section class="box n3"><h2>Europees</h2><p class="wie">Europees Parlement, met de Raad</p><p>De EU mag alleen optreden waar de lidstaten haar in de verdragen bevoegd maakten. Dat is het beginsel van bevoegdheidstoedeling.</p><h3>Bijvoorbeeld</h3><ul><li>Handel, douane en mededinging op de interne markt</li><li>De euro, voor landen die hem gebruiken</li><li>Samen met de lidstaten: landbouw, milieu, vervoer, energie en consumenten</li></ul><h3>Waar staat dat?</h3><p>'+a(EUR+'12016M005','Artikel 5 VEU')+', '+a(EUR+'12016E003','artikel 3')+' en '+a(EUR+'12016E004','artikel 4 VWEU')+'. De taken van het Parlement staan in '+a(EUR+'12016M014','artikel 14 VEU')+'.</p><a class="more" href="#europees">Europees Parlement '+icon('arrow')+'</a></section>'+
 '<section class="box n1"><h2>Federaal</h2><p class="wie">De Kamer stemt over wetten</p><p>De federale overheid is bevoegd voor wat haar uitdrukkelijk is voorbehouden en voor alles wat niet aan een ander niveau is toegewezen: de restbevoegdheid.</p><h3>Bijvoorbeeld</h3><ul><li>Justitie, politie en defensie</li><li>Pensioenen en het grootste deel van de sociale zekerheid</li><li>Federale belastingen, asiel en buitenlandse zaken</li></ul><h3>Waar staat dat?</h3><p>In de Grondwet. Volgens artikel 35 gaat de restbevoegdheid ooit naar de deelstaten, maar dat artikel is nog niet uitgevoerd. Lees de '+a('https://www.dekamer.be/kvvcr/pdf_sections/pri/fiche/nl_05_00.pdf','uitleg van de Kamer (pdf)')+'.</p><a class="more" href="#stemmingen-federaal">Federale stemmingen '+icon('arrow')+'</a></section>'+
 '<section class="box n2"><h2>Vlaams</h2><p class="wie">Het Vlaams Parlement stemt over decreten</p><p>Het Vlaams Parlement heeft de bevoegdheden van twee deelstaten: de Vlaamse Gemeenschap en het Vlaamse Gewest.</p><h3>Bijvoorbeeld</h3><ul><li><b>Gemeenschap:</b> cultuur, onderwijs, welzijn en delen van de gezondheidszorg</li><li><b>Gewest:</b> wonen, ruimtelijke ordening, leefmilieu, landbouw, openbaar vervoer en lokale besturen</li></ul><h3>Waar staat dat?</h3><p><b>Gemeenschap:</b> artikelen 127 tot 129 van de Grondwet, en onder meer '+a(CDX+'1019943','artikel 4')+' en 5 BWHI. <b>Gewest:</b> artikel 39 van de Grondwet en onder meer '+a(CDX+'1019945','artikel 6 BWHI')+'.</p><a class="more" href="#stemmingen-vlaams">Vlaamse stemmingen '+icon('arrow')+'</a></section></div>'+
 '<section class="box bwhi"><h2>Wat is de BWHI?</h2><p>De <b>bijzondere wet van 8 augustus 1980 tot hervorming der instellingen</b> somt op waarvoor de gemeenschappen en de gewesten bevoegd zijn. ‘Bijzonder’ betekent dat er een extra sterke meerderheid nodig is om ze te wijzigen: een meerderheid in elke taalgroep van Kamer en Senaat, en in totaal twee derde van de stemmen (artikel 4 van de Grondwet).</p><p>Een federale wet staat niet boven een decreet. Elk niveau is in principe als enige bevoegd voor zijn domein. Gaat een parlement zijn boekje te buiten, dan kan het Grondwettelijk Hof de wet of het decreet vernietigen. Europees recht heeft wel voorrang.</p></section>'+
 '<section class="box prose voorbeelden"><h2>Wie beslist over …?</h2><table class="bronnen"><caption class="vh">Voorbeelden per onderwerp</caption><thead><tr><th scope="col">Onderwerp</th><th scope="col">Vooral bevoegd</th><th scope="col">Goed om te weten</th></tr></thead><tbody>'+vb.map(([o,w,n])=>'<tr><th scope="row">'+o+'</th><td><span class="wiebadge '+(kleur[w]||'')+'">'+w+'</span></td><td>'+n+'</td></tr>').join('')+'</tbody></table><p class="note">Vereenvoudigd overzicht. Veel domeinen zijn verdeeld over meerdere niveaus. Voor Brussel en Wallonië zijn andere deelstaten bevoegd. Bron voor de bevoegdheidsverdeling: '+a('https://www.vlaanderen.be/intern/beleid-en-regelgeving/regelgeving/bevoegdheidsverdeling-vlaams-federaal','Vlaanderen.be')+'.</p></section>';
}