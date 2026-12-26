// Klikbare halfronden: elke zetel is een lid. Gebruikt bij Parlementsleden en bij stemmingen.
const memberKey=m=>m.lev+normalizeName(m.name);
const memberIndex=new Map();
function findMember(lev,name){
 if(!memberIndex.size)for(const m of electorate)for(const k of m.keys)memberIndex.set(m.lev+k,m);
 return memberIndex.get(lev+normalizeName(name));
}
// Naam met link naar het profiel; wie niet (meer) in de ledenlijst staat, blijft gewone tekst.
const memberLink=(lev,name,extra='')=>{const m=findMember(lev,name);return m?'<button class="namelink" data-who="'+m.i+'">'+esc(name)+'</button>'+extra:esc(name)+extra};
function openMember(i){
 if(page!=='leden')clear();
 page='leden';who=i;other=-1;
 history.pushState(null,'','#leden-'+memberKey(electorate[i]));
 render();goTop();
}
// list: [{m,cls,fill,note,dim}] van links naar rechts
function hall(list,label,hint){
 const klein=list.length<40,f=klein?94:100,pos=seats(list.length),r=list.length>90?3.9:klein?8.4:4.6;
 return '<div class="hallbox"><div class="hall"><svg viewBox="-106 -106 212 '+(klein?118:112)+'" role="group" aria-label="'+esc(label)+'">'+pos.map(([x,y],n)=>{
  const s=list[n];
  return '<circle data-seat="'+s.m.i+'" data-p="'+esc(s.m.party)+'" data-g="'+esc(s.g||'')+'" role="button" tabindex="'+(n?-1:0)+'" aria-label="'+esc(s.m.name+', '+s.m.party+(s.note?', '+s.note:''))+'" data-note="'+esc(s.note||'')+'" class="'+(s.cls||'')+(s.dim?' dim':'')+'"'+(s.fill?' style="fill:'+s.fill+'"':'')+' cx="'+(x*f).toFixed(1)+'" cy="'+(-y*f).toFixed(1)+'" r="'+r+'"/>';
 }).join('')+(list[0]?.keuze?'<g class="tekens" aria-hidden="true">'+pos.map(([x,y],n)=>'<path data-p="'+esc(list[n].m.party)+'" data-g="'+esc(list[n].g)+'" transform="translate('+(x*f).toFixed(1)+' '+(-y*f).toFixed(1)+')'+(klein?' scale(2.1)':'')+'" d="'+TEKEN[list[n].keuze]+'"'+(list[n].fill?' style="stroke:'+(licht(list[n].fill)?'#011736':'#fff')+'"':'')+'/>').join('')+'</g>':'')+'</svg><span class="tip" hidden></span></div><div class="seatcard" aria-live="polite"><p class="muted">'+hint+'</p></div></div>';
}
const partyOrder=(a,b)=>wingAt(a.party)-wingAt(b.party)||a.name.localeCompare(b.name,'nl');
function pickSeat(c){
 const box=c.closest('.hallbox'),m=electorate[+c.dataset.seat],note=c.dataset.note;
 box.querySelectorAll('circle.on').forEach(x=>x.classList.remove('on'));
 box.querySelectorAll('circle[tabindex="0"]').forEach(x=>x.setAttribute('tabindex','-1'));
 c.classList.add('on');c.setAttribute('tabindex','0');
 const n=(v,one,many)=>'<span><b>'+num(v)+'</b> '+(v===1?one:many)+'</span>';
 box.querySelector('.seatcard').innerHTML='<div class="who"><strong>'+esc(m.name)+'</strong>'+partyLabel(m)+(m.region?'<small class="muted">'+esc(m.lev===3?'Fractie '+EU_NAAM(m.region):m.region)+'</small>':'')+'</div>'+(note?'<span class="voted '+[...c.classList].find(x=>/^seat[JNO]$/.test(x))+'">'+esc(note)+'</span>':'<div class="pairs">'+(m.lev===3?'':n(m.qs.length,'vraagbespreking','vraagbesprekingen')+n(m.bills.length,'dossier','dossiers'))+n(tally(m.votes),'stem','stemmen')+'</div>')+'<button class="button" data-who="'+m.i+'">Bekijk profiel '+icon('arrow')+'</button>';
}
// Dichtstbijzijnde zetel: zo hoef je op gsm niet precies op het bolletje te tikken.
function nearSeat(svg,e){
 const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 let best=null,d=svg.querySelectorAll('circle').length<40?12:7;
 for(const c of svg.querySelectorAll('circle')){const x=Math.hypot(c.cx.baseVal.value-at.x,c.cy.baseVal.value-at.y);if(x<d){d=x;best=c}}
 return best;
}
function showTip(c){
 document.querySelectorAll('.tip').forEach(t=>t.hidden=true);
 if(!c)return;
 const wrap=c.closest('.hall'),tip=wrap.querySelector('.tip'),a=c.getBoundingClientRect(),w=wrap.getBoundingClientRect();
 tip.textContent=c.getAttribute('aria-label');tip.hidden=false;
 const half=tip.offsetWidth/2,x=a.left+a.width/2-w.left;
 tip.style.left=Math.max(half,Math.min(w.width-half,x))+'px';tip.style.top=a.top-w.top-8+'px';
}
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const svg=e.target.closest?.('.hall svg');showTip(svg&&nearSeat(svg,e))});
document.addEventListener('focusin',e=>{const c=e.target.closest?.('.hall circle');showTip(c&&c.matches(':focus-visible')?c:null)});
document.addEventListener('keydown',e=>{
 const c=e.target.closest?.('.hall circle');if(!c)return;
 const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
 if(step){e.preventDefault();const to=step>0?c.nextElementSibling:c.previousElementSibling;if(to?.matches('circle')){c.setAttribute('tabindex','-1');to.setAttribute('tabindex','0');to.focus()}}
 if(e.key==='Enter'||e.key===' '){e.preventDefault();pickSeat(c)}
});
document.addEventListener('click',e=>{
 const svg=e.target.closest('.hall svg');
 if(svg){const c=nearSeat(svg,e);if(c)pickSeat(c);return}
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.who!=null)openMember(+d.who);
 // fractie oplichten in het halfrond van een stemming
 if(d.chip!=null){
  const on=b.getAttribute('aria-pressed')!=='true';
  const zaal=b.closest('.stemhal');
  zaal.querySelectorAll('[data-chip]').forEach(x=>x.setAttribute('aria-pressed',on&&x.dataset.chip===d.chip));
  zaal.querySelectorAll('.hall [data-p]').forEach(x=>x.classList.toggle('dim',on&&x.dataset.p!==d.chip));
 }
 if(d.party!=null){
  party=party===d.party?'':d.party;const lev=d.lev;update();
  document.querySelector('[data-party="'+CSS.escape(d.party)+'"][data-lev="'+lev+'"]')?.focus({preventScroll:true});
 }
 // minister in het weekoverzicht: de vragen van die week
 if(d.find!=null){
  const w=page==='week'?weeks.get(weekId):null;
  clear();level=+d.lev;target=d.find;
  if(w){$('start').value=w.start;$('end').value=w.end}
  if(d.from)$('start').value=d.from;
  page='vragen';history.pushState(null,'','#vragen');render();goTop();
 }
});
