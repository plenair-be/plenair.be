const decisions=[],dossiers=[];
for(const [id,level,kind,subject,no,start,authors,events,link,docs=[],words=[],gazette=null] of laws){
 const title=/^(?:Ontwerp|Voorstel) /.test(subject)?subject:kind+' '+subject;
 const record={id,level,kind,no,start,authors,events,link,docs,words,gazette,title,titles:[title],ask:[],to:[],parties:[],topics:[],d:events.at(-1)?.[0]||start,type:events.at(-1)?.[1]||'Ingediend',law:true};
 dossiers.push(record);
 for(const [index,event] of events.entries()){
  if(['Aangenomen','Verworpen'].includes(event[3]))decisions.push({...record,id:'S'+id+'-'+index,d:event[0],type:event[1],event});
 }
}
function setMode(dark){
 document.documentElement.classList.toggle('dark',dark);
 const b=$('theme');b.setAttribute('aria-pressed',String(dark));
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>':'<path d="M20.9 13A9 9 0 1 1 11 3a7 7 0 0 0 9.9 10Z"/>')+'</svg>'+'<span>Donker<span class="vh"> scherm</span></span>';
 if(sheet.complete)brand();
}
function initLaw(){
 let dark=window.matchMedia('(prefers-color-scheme: dark)').matches;
 try{const pref=localStorage.getItem('plenair-mode');if(pref)dark=pref==='dark'}catch{}
 setMode(dark);
 // Op papier altijd licht: anders komen er lichte letters op wit papier.
{const h=document.documentElement;let donker=false;
addEventListener('beforeprint',()=>{donker=h.classList.contains('dark');h.classList.remove('dark')});
addEventListener('afterprint',()=>{if(donker)h.classList.add('dark');donker=false})}
$('theme').onclick=()=>{const v=!document.documentElement.classList.contains('dark');setMode(v);try{localStorage.setItem('plenair-mode',v?'dark':'light')}catch{}};
 for(const r of dossiers.concat(decisions)){
  r.text=norm([koppen[billId(r)]||'',r.title,r.no,r.authors,levels[r.level],r.event?.[3]||'',r.words.join(' | '),...taalNr?[titelsIn.get(koppen[billId(r)]),meer[billId(r)]?.f,...r.words.map(vind)]:[]].join(' '));
  r.venues=norm((r.event?[r.event]:r.events).map(e=>e[1]+' '+e[2]).join(' '));
 }
 $('venue').onchange=()=>{$('type').value=$('venue').value;update()};
 for(const id of ['kind','decision','numbers'])$(id).onchange=update;
}
function configure(){
 const votes=page==='stemmingen',bills=page==='voorstellen',law=votes||bills;
 $('lawOptions').hidden=!law||$('filters').hidden;
 $('decision').parentElement.hidden=$('numbers').parentElement.hidden=!votes;
 $('type').parentElement.hidden=law;$('kindLabel').hidden=bills;$('venue').value=$('type').value;
 const head=document.querySelector('.intro h1');
 head.innerHTML=(votes?'Stemmingen':bills?'Wetsvoorstellen en ontwerpen':page==='bewaard'?'Bewaard':page==='politici'?'Vraagstellers':page==='cijfers'?'Vragen in cijfers':'Vragen')+'<span>.</span>';
 document.querySelector('.intro p').textContent=votes?'Volg de uitslagen in commissie en plenaire vergadering.':bills?'Van idee tot wet: volg elk voorstel en ontwerp, stap voor stap.':page==='bewaard'?'Vragen, dossiers en stemmingen die je hier hebt bewaard.':'Doorzoek vragen uit de Kamer en het Vlaams Parlement.';
 $('query').placeholder=law?'Zoek op naam of nummer…':'Zoek op onderwerp of naam…';
 $('query').setAttribute('aria-label',$('query').placeholder);
}
function matchesRecord(r,words){
 return hit(r.law&&words.some(t=>[t.w,...t.ook||[]].some(w=>w==='commissie'||w==='plenair'))?r.text+' '+r.venues:r.text,words);
}
function lawSelection(conditions,words){
 const source=page==='voorstellen'?dossiers:page==='stemmingen'?decisions:page==='bewaard'?[...saved].map(id=>lookup.get(id)):entries;
 const list=[];
 for(let r of source){
  if(level&&r.level!==level||person&&!r.ask.includes(person)||target&&!r.to.includes(target)||topic&&!r.topics.includes(topic)||!matchesRecord(r,words))continue;
  if(r.law){
   if($('kind').value&&!r.kind.toLowerCase().includes($('kind').value.toLowerCase()))continue;
   if(r.event&&$('numbers').value&&Boolean(r.event[4].length)!==($('numbers').value==='yes'))continue;
   if(r.event&&$('decision').value&&r.event[3]!==$('decision').value)continue;
   if(!r.event&&!r.eup){
    const stages=r.events.filter(e=>(!conditions.type||conditions.type===e[1])&&(!conditions.start||e[0]>=$('start').value)&&(!conditions.end||e[0]<=$('end').value));
    if(stages.length){const step=stages.at(-1);r={...r,d:step[0],type:step[1],step}}
    else if(conditions.type)continue;
    else r={...r,d:r.start,type:'Ingediend'};
   }
  }
  if(conditions.type&&conditions.type!==r.type||conditions.start&&r.d<$('start').value||conditions.end&&r.d>$('end').value)continue;
  if(['voorstellen','stemmingen'].includes(page)&&!extraMatch(r))continue;
  list.push(r);
 }
 return list.sort((a,b)=>b.d.localeCompare(a.d)||Number(b.type==='Plenair')-Number(a.type==='Plenair')||Number(!!b.event?.[4].length)-Number(!!a.event?.[4].length));
}
function resultLabel(label){
 return '<strong class="status '+(label==='Aangenomen'?'yes':label==='Verworpen'?'no':'')+'">'+esc(label)+'</strong>';
}
function breakdown(e){
 if(!e?.[4].length)return '';
 return e[4].map(([label,y,n,a])=>{const x=label===REJECT;return '<div class="tally">'+(label?'<small>'+esc(label)+'</small>':'')+'<div class="segments" aria-hidden="true"><i style="flex:'+y+'"></i><i style="flex:'+n+'"></i><i style="flex:'+a+'"></i></div><div class="legend"><span>'+y+(x?' voor verwerping':' voor')+'</span><span>'+n+(x?' tegen verwerping':' tegen')+'</span><span>'+a+' onthouding'+(a===1?'':'en')+'</span></div></div>'}).join('');
}
function lawCard(r){
 if(r.eup)return euKaart(r);
 if(!r.event)return billCard(r);
 const flag=saved.has(r.id),e=r.event||r.step;
 return '<article>'+badge(r)+'<h3><a href="#'+r.id+'" class="open" data-open="'+r.id+'">'+esc(shortTitle(r))+'</a></h3>'+(shortTitle(r)===r.title?'':'<p class="official">'+esc(r.title)+'</p>')+'<div class="by">'+resultLabel(e?.[3]||'Ingediend')+'<span>'+esc(r.no)+'</span>'+(e?.[2]?'<span> · '+esc(e[2])+'</span>':'')+'</div>'+(r.event?breakdown(e)+(videoLink(r)):'')+'<button class="mark '+(flag?'marked':'')+'" aria-label="Bladwijzer" aria-pressed="'+flag+'" data-save="'+r.id+'">'+icon('bookmark')+'</button></article>';
}
function lawSide(){
 const votes=page==='stemmingen';
 if(!votes)return lawHelp();
 const count=(label,n)=>'<div class="stat"><span>'+label+'</span><b>'+num(n)+'</b></div>';
 return '<div class="box"><h3>'+icon('chart')+'In deze selectie</h3>'+(votes?['Aangenomen','Verworpen'].map(k=>count(k,selected.filter(r=>r.event[3]===k).length)).join('')+count('Met stemcijfers',selected.filter(r=>r.event[4].length).length):count('Voorstellen',selected.filter(r=>/voorstel/i.test(r.kind)).length)+count('Ontwerpen',selected.filter(r=>/ontwerp/i.test(r.kind)).length))+'<p class="note">'+(votes?'Elke vermelde beslissing telt één keer. Sommige bronnen vermelden enkel de uitslag.':'Elk dossier telt één keer. De datum hoort bij de laatste stap binnen je filters.')+'</p></div><div class="box"><h3>'+icon('gov')+'Over de selectie</h3><p>Kamer en Vlaams Parlement: een selectie van stemmingen over wetgeving. Europees Parlement: de hoofdstemmingen met naam sinds januari 2026. Een goedkeuring in commissie is nog geen plenaire goedkeuring.</p><a class="more" href="#over-bronnen">Bronnen en werkwijze '+icon('arrow')+'</a></div>';
}
// Een stemming met namenlijst krijgt het halfrond uit de weekposts, anders een gewoon tekstbeeld.
function votePoster(r){
 if(!r.event||r.level===3||r.type!=='Plenair'||!indexData.ballots[r.id])return null;
 const lead=leadText(r);
 try{return weekSlides(weekOf(r.d).id,r.level,{soort:'stemming',id:r.id,dag:date(r.d),titel:shortTitle(r),uitleg:kindShort(r)+' '+r.no+(lead?' van '+lead:'')+'.',bron:(r.level===1?'dekamer.be':'vlaamsparlement.be')+'  ·  '+r.no.split(' ')[0]})[0]}catch{return null}
}
function lawPoster(r,c,canvas,block,kopregel){
 const drawn=taalNr?null:votePoster(r); // de uitgebreide stempost bestaat alleen in het Nederlands
 if(drawn){const a=document.createElement('a');a.href=drawn.toDataURL();a.download='Plenair-'+r.id+'.png';a.click();return}
 const e=r.event||r.step||r.stemmen?.[0].event||(r.type==='Ingediend'?null:r.events.at(-1));
 block(kopregel(parliamentName(r.level),r.type,date(r.d)),243,29,55,'#ee9700');
 block(shortTitle(r),330,68,438);
 block(e?.[3]||'Ingediend',807,56,82,'#ee9700');
 if(e?.[4].length){
  e[4].forEach(([name,y,n,a],i)=>{
   const top=899+i*135;
   if(name)block(name,top,27,40,'#d7e6fb');
   block(y+' voor  ·  '+n+' tegen  ·  '+a+' onthouding'+(a===1?'':'en'),top+38,39,58);
   let pos=78;
   [y,n,a].forEach((value,j)=>{const w=920*value/(y+n+a);c.fillStyle=['#40d5ab','#ff767f','#91a7c7'][j];c.fillRect(pos,top+94,w,13);pos+=w});
  });
 }else{
  if(e?.[2]&&e[1]==='Commissie')block('Commissie · '+e[2],926,35,114);
  if(e&&['Aangenomen','Verworpen'].includes(e[3]))block('Geen stemcijfers opgenomen.',1065,32,55,'#d7e6fb',400);
 }
 c.fillStyle='#324663';c.fillRect(78,1190,924,2);
 block('Bron  '+(r.level===1?'dekamer.be':r.level===3?'Europees Parlement':'Vlaams Parlement')+'  ·  '+r.no,1240,31,66,'#d7e6fb',400);
 const a=document.createElement('a');a.href=canvas.toDataURL();a.download='Plenair-'+r.id+'.png';a.click();
}
