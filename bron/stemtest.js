// Stemtest: stem zelf over teksten waarover het parlement besliste, en vergelijk met de fracties.
// [dossier, stelling, toelichting]. De stellingen zijn van ons en volgen de tekst waarover gestemd werd.
@@stellingen.js@@
let quiz=null;
const flip={J:'N',N:'J',O:'O'};
// Standpunt over de tekst zelf. Bij een voorstel tot verwerping is een ja-stem een stem tegen de tekst.
const onText=(r,p)=>{const c=stance(r).get(p)?.c;return c&&isReject(r.event[4][0])?flip[c]:c};
const quizList=lev=>statements[lev].map(([key,text,info])=>({key,text,info,r:namedVotes(lev).find(r=>billId(r)===key)})).filter(x=>x.r);
const listing=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' en '+a.at(-1);
function quizResult(lev,list,answers){
 const used=list.map((x,i)=>[x.r,answers[i]]).filter(x=>'JN'.includes(x[1]||'-')),groups=new Map();
 for(const p of partiesOf(lev)){
  const line=used.map(([r])=>onText(r,p)||'-').join('');
  if(!/[JNO]/.test(line))continue;
  if(!groups.has(line)){
   const x={parties:[],same:0,none:0,other:0};
   used.forEach(([,a],i)=>{const c=line[i];if(c==='-')return;x[c===a?'same':c==='O'?'none':'other']++});
   x.score=Math.round(100*(x.same+x.none/2)/(x.same+x.none+x.other));
   groups.set(line,x);
  }
  groups.get(line).parties.push(p);
 }
 return {answered:used.length,groups:[...groups.values()].sort((a,b)=>b.score-a.score||b.same-a.same)};
}
const camps=(r,lev)=>'<div class="sides">'+['J','N','O'].map(c=>{const ps=partiesOf(lev).filter(p=>onText(r,p)===c);return ps.length?'<div class="side'+c+'"><b>'+voteName(c)+'</b><span>'+ps.map(p=>'<i class="chip">'+dot(p)+esc(p)+'</i>').join('')+'</span></div>':''}).join('')+'</div>';
function quizStart(){
 return '<div class="quizstart"><div class="govs">'+[1,2].map(l=>'<section class="box gov"><div class="parl '+(l===2?'flemish':'')+'"><h2>'+parliamentName(l)+'</h2><span class="muted">'+quizList(l).length+' stellingen</span></div><p>'+(l===1?'Over werk en ziekte, pensioenen, migratie, gevangenissen en abortus.':'Over kinderopvang, onderwijs, wonen, klimaat en wapenhandel.')+'</p><button class="button primary wide" data-quiz="'+l+'">Start de test '+icon('arrow')+'</button></section>').join('')+'</div>'+
 '<div class="box howto"><h3>Zo werkt het</h3><ol><li><strong>Stem zelf</strong><span>Je krijgt teksten waarover het parlement echt stemde. Kies voor, tegen of sla over.</span></li><li><strong>Vergelijk</strong><span>Je ziet welke fracties het vaakst dezelfde keuze maakten.</span></li><li><strong>Kijk na</strong><span>Per stelling zie je wie hoe stemde, met een link naar het dossier.</span></li></ol></div>'+quizNote()+'</div>';
}
const quizNote=()=>'<p class="note">Dit is geen stemadvies. We vergelijken je antwoorden alleen met stemmingen uit het verleden. Een fractie kan ook tegen stemmen omdat een tekst voor haar niet ver genoeg gaat, of voor stemmen omdat ze in de regering zit. De meeste teksten komen van de regering, dus de regeringsfracties stemden bijna overal voor. We kozen en schreven de stellingen zelf, bij stemmingen waar de fracties verdeeld waren. Je antwoorden blijven in je browser en worden nergens bewaard.</p>';
function quizPage(focus){
 const box=$('feature');
 const {lev,at,answers}=quiz||{},list=quiz?quizList(lev):[],x=list[at];
 if(!quiz)box.innerHTML=quizStart();
 else if(x){
  const given=answers[at],pick=(c,label,cls)=>'<button class="answer '+cls+'" data-say="'+c+'" aria-pressed="'+(given===c)+'">'+label+'</button>';
  box.innerHTML='<section class="box quiz"><div class="row"><span class="badge '+(lev===2?'vl':'')+'">'+parliamentName(lev)+'</span><span class="muted">Stelling '+(at+1)+' van '+list.length+'</span></div><span class="track" aria-hidden="true"><span class="fill" style="width:'+100*(at+1)/list.length+'%"></span></span>'+
  '<h2 id="ask" tabindex="-1">'+esc(x.text)+'</h2><p>'+esc(x.info)+'</p><div class="answers" role="group" aria-labelledby="ask">'+pick('J','Voor','pro')+pick('N','Tegen','con')+pick('-','Sla over','')+'</div>'+
  '<div class="quizfoot"><button class="subtle" data-quizback>← '+(at?'Vorige stelling':'Terug')+'</button>'+(at>4?'<button class="subtle" data-quizend>Toon mijn resultaat</button>':'')+'</div></section>';
 }else{
  const {answered,groups}=quizResult(lev,list,answers),best=groups.filter(g=>g.score===groups[0].score).flatMap(g=>g.parties);
  box.innerHTML='<section class="box quizresult"><span class="badge '+(lev===2?'vl':'')+'">'+parliamentName(lev)+'</span>'+
  (answered<5?'<h2 id="ask" tabindex="-1">Je beantwoordde '+plenty(answered,'stelling','stellingen')+'</h2><p>Beantwoord er minstens vijf voor een zinvolle vergelijking.</p>':
  '<h2 id="ask" tabindex="-1">Je stemde het vaakst zoals '+esc(listing(best))+'</h2><p class="muted">Op basis van '+answered+' beantwoorde stellingen. Een onthouding telt voor de helft.</p>'+
  groups.map(g=>'<div class="matchrow"><div class="row"><span>'+g.parties.map(p=>'<i class="chip">'+dot(p)+esc(p)+'</i>').join('')+'</span><b>'+g.score+' %</b></div><span class="track"><span class="fill" style="width:'+g.score+'%"></span></span><small>'+[g.same+' keer hetzelfde',g.none?plenty(g.none,'onthouding','onthoudingen'):'',g.other?g.other+' keer anders':''].filter(Boolean).join(' · ')+'</small></div>').join('')+
  (groups.some(g=>g.parties.length>2)?'<p class="note">Fracties op één lijn maakten bij al jouw stellingen dezelfde keuze.</p>':''))+
  '<div class="actions"><button class="button primary" data-quiz="'+(3-lev)+'">Doe de test voor '+(lev===1?'het Vlaams Parlement':'de Kamer')+'</button><button class="button" data-quiz="'+lev+'">Opnieuw beginnen</button><button class="button" data-quizback>Vorige stelling</button></div></section>'+
  (answered?'<section class="box quizlist"><h3>Zo stemden de fracties</h3>'+list.map((x,i)=>'<div class="quizitem"><p class="yours">Jij: <strong class="status '+({J:'yes',N:'no'}[answers[i]]||'')+'">'+({J:'Voor',N:'Tegen'}[answers[i]]||'Overgeslagen')+'</strong></p><h4>'+esc(x.text)+'</h4>'+camps(x.r,lev)+(isReject(x.r.event[4][0])?'<p class="note">De Kamer stemde hier over het voorstel tot verwerping. We hebben de stemmen omgedraaid: wie de verwerping steunde, staat bij tegen.</p>':'')+'<a href="#'+x.r.id+'" class="more" data-open="'+x.r.id+'">'+esc(shortTitle(x.r))+' · '+date(x.r.d)+icon('arrow')+'</a></div>').join('')+'</section>':'')+quizNote();
 }
 if(focus){($('ask')||box.querySelector('[data-quiz]')).focus({preventScroll:true});const top=document.querySelector('.hero').getBoundingClientRect().bottom;if(top<-40||top>innerHeight*.6)goTop()}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.quiz){quiz={lev:+d.quiz,at:0,answers:[]};quizPage(true)}
 if(d.say){quiz.answers[quiz.at++]=d.say;quizPage(true)}
 if(d.quizback!=null){if(quiz.at)quiz.at--;else quiz=null;quizPage(true)}
 if(d.quizend!=null){quiz.at=quizList(quiz.lev).length;quizPage(true)}
});
