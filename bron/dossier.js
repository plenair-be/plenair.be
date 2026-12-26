// Zoektaal, en onderdelen van de dossierpagina: samenvatting, onderwerpen en documenten.
// Losse woorden, "een exacte woordgroep" en -woord om iets uit te sluiten.
function terms(q){
 let s=norm(q).replace(/[“”„«»]/g,'"');
 if(taalNr&&!s.includes('"')){
  if(taal==='fr')s=s.replace(/(^|\s)(?:l|d|qu)'(?=\w)/g,'$1');
  for(const g of woordgroepen)s=s.replace(g,'$1$2"$3"');
 }
 return [...s.matchAll(/(-?)"([^"]+)"?|\S+/g)].map(m=>{
  const not=m[0].length>1&&m[0][0]==='-',w=(m[2]??(not?m[0].slice(1):m[0])).replaceAll('"','').trim();
  // In een andere taal zoekt het Nederlandse woord mee. Een kort woord als 'war' moet dan los staan: anders vindt het ook 'warmte'.
  const ook=w&&zoekwoorden.size?inHetNederlands(w):null;
  return {w,not,ook,los:ook&&w.length<6?new RegExp('(^|[^a-z0-9])'+letterlijk(w)+'(?![a-z0-9])'):null};
 }).filter(t=>t.w&&t.w!=='-');
}
const raak=(text,t)=>(t.los?t.los.test(text):text.includes(t.w))||!!t.ook&&t.ook.some(w=>text.includes(w));
const hit=(text,list)=>list.every(t=>raak(text,t)!==t.not);
let askedFor='',askedTerms=[];
function queryTerms(){
 const v=$('query').value;
 if(v!==askedFor){askedFor=v;askedTerms=terms(v)}
 return askedTerms;
}
const billOf=r=>lookup.get(billId(r));
// De samenvatting staat in het officiële document en is geschreven door wie de tekst indiende. We passen niets aan.
function gist(r){
 const bill=billOf(r),eigen=PAKKET?.[3]?.[bill.id],t=eigen||summaries[bill.id];
 if(!t)return '';
 let cut=t.length;
 if(t.length>470){const s=t.slice(0,430);cut=Math.max(s.lastIndexOf('. '),s.lastIndexOf('; '))+1;if(cut<160)cut=s.lastIndexOf(' ')}
 return '<div class="gist"><p'+(taalNr?' lang="'+(eigen?taal:'nl')+'"':'')+'>'+esc(t.slice(0,cut))+(cut<t.length?'<span hidden>'+esc(t.slice(cut))+'</span>':'')+'</p>'+(cut<t.length?'<button class="namelink" data-rest>Lees meer</button>':'')+'<small>Uit de samenvatting van '+(isDraft(bill)?'de regering':'de indieners')+' in het officiële document van '+date(bill.start)+'. De tekst kan daarna gewijzigd zijn.</small>'+(taalNr&&!eigen?'<small class="enkelnl">Deze samenvatting bestaat alleen in het Nederlands.</small>':'')+'</div>';
}
const wordChips=r=>r.words.length?'<div class="words" role="group" aria-label="Zoek dossiers over hetzelfde onderwerp">'+r.words.map(w=>'<button data-word="'+esc(w)+'">'+esc(w)+'</button>').join('')+'</div>':'';
const docKinds=[['Oorspronkelijke tekst','Oorspronkelijke tekst'],['Advies van de Raad van State','Adviezen van de Raad van State'],['Advies','Adviezen'],['Amendement','Amendementen'],['Verslag','Verslagen'],['Tekst van de commissie','Teksten van de commissie'],['Aangenomen tekst','Aangenomen teksten'],['Hoorzitting','Hoorzittingen']];
function docUrl(r,nr){
 if(r.level===2)return 'https://docs.vlaamsparlement.be/files/pfile?id='+nr;
 const n=billId(r).slice(1);
 return 'https://www.dekamer.be/FLWB/PDF/56/'+n+'/56K'+n+String(nr).padStart(3,'0')+'.pdf';
}
function docList(r){
 if(!r.docs.length)return '';
 return '<dl class="docs">'+[0,1,2,7,3,4,5,6].map(k=>{
  const own=r.docs.filter(d=>d[1]===k);if(!own.length)return '';
  const links=own.map(d=>'<a target="_blank" rel="noopener noreferrer" href="'+docUrl(r,d[0])+'" aria-label="'+docKinds[k][0]+' van '+date(d[2])+', pdf">'+date(d[2])+'</a>');
  return '<div><dt>'+docKinds[k][own.length>1?1:0]+'</dt><dd>'+links.slice(0,links.length>5?3:5).join('')+(links.length>5?'<details><summary>nog '+(links.length-3)+'</summary>'+links.slice(3).join('')+'</details>':'')+'</dd></div>';
 }).join('')+'</dl><p class="muted">Pdf’s van '+(r.level===1?'de Kamer':'het Vlaams Parlement')+', op datum.</p>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.rest!=null){b.previousElementSibling.querySelector('span').hidden=false;b.remove()}
 if(b.dataset.word){
  const w=V(b.dataset.word),lev=current.level;
  clear();page='voorstellen';level=lev;$('query').value=/\s/.test(w)?'"'+w+'"':w;
  history.pushState(null,'','#voorstellen');render();goTop();
 }
 if(b.dataset.try){$('query').value=taalNr?b.textContent.trim():b.dataset.try;update();goTop()}
});
