// Winter: sneeuw op de startpagina. De klas .winter staat op <html> van december tot en met februari (zie index.html).
function sneeuwkap(){
 // Een laagje sneeuw langs de bovenrand van het halfrond, dikker bovenaan, met een golvende onderkant.
 const n=90,van=.19*Math.PI,tot=.81*Math.PI,boven=[],onder=[];
 for(let i=0;i<=n;i++){
  const h=van+(tot-van)*i/n,dik=Math.pow(Math.sin(Math.PI*i/n),.55),p=r=>(300+r*Math.cos(h)).toFixed(1)+' '+(300-r*Math.sin(h)).toFixed(1);
  boven.push(p(281.5+dik*(8.5+1.6*Math.sin(i*.52)+1.1*Math.sin(i*.21+2))));
  onder.push(p(281.5-dik*(4.2+3.2*Math.sin(i*.74+1)+2.2*Math.sin(i*1.31))));
 }
 return '<g class="kap"><path d="M'+boven.join('L')+'L'+onder.reverse().join('L')+'Z"/><path d="M217 275C217 266 228 262 242 263S268 257 288 260 322 256 340 260 383 262 383 275C383 281 375 281 372 278S361 286 355 280 339 277 334 280 324 290 317 282 300 277 293 280 281 285 275 280 257 278 251 281 240 288 234 280 217 283 217 275Z"/><path d="M309.6 214C309 204.5 315 200.5 323 200.5S337 204.5 336.4 214C334 217 331.5 211.5 327.5 213.5S321 216.5 317.5 213 311.5 216.5 309.6 214Z"/></g>';
}
{
 const winter=document.documentElement.classList.contains('winter'),hero=document.querySelector('.hero');
 if(winter&&hero){
  const vak=document.createElement('div'),knop=document.createElement('button'),boom=(x,y,h)=>'<path d="M'+x+' '+(y-h)+'l'+h*.17+' '+h*.32+'h-'+h*.07+'l'+h*.14+' '+h*.27+'h-'+h*.08+'l'+h*.16+' '+h*.3+'h-'+h*.27+'v'+h*.11+'h-'+h*.1+'v-'+h*.11+'h-'+h*.27+'l'+h*.16+'-'+h*.3+'h-'+h*.08+'l'+h*.14+'-'+h*.27+'h-'+h*.07+'z"/>';
  vak.className='sneeuw';vak.setAttribute('aria-hidden','true');
  let z=7;const kans=()=>(z=(z*16807)%2147483647)/2147483647,aantal=innerWidth<700?16:34;
  vak.innerHTML='<svg class="bos l" viewBox="0 0 190 90">'+boom(28,86,62)+boom(66,88,82)+boom(104,87,50)+boom(140,89,34)+'</svg><svg class="bos m" viewBox="0 0 150 90">'+boom(30,88,44)+boom(68,89,74)+boom(108,88,56)+'</svg>'+Array.from({length:aantal},(_,i)=>{
   const ster=i%6===0,x=(i+kans())/aantal*100,rand=[1.5,51.5,97,3.2,53.5,95.5][i/6%6|0],d=ster?14+kans()*8:3+kans()*5.5,t=(ster?24:17)+kans()*14;
   return '<i'+(ster?' class="ster'+(rand>50&&rand<60?' midden':'')+'"':'')+' style="--x:'+(ster?rand:x).toFixed(1)+'%;--d:'+d.toFixed(1)+'px;--o:'+(ster?.45+kans()*.3:.7+kans()*.3).toFixed(2)+';--y:'+(kans()*92).toFixed(0)+'%;--t:'+t.toFixed(1)+'s;--w:-'+(kans()*t).toFixed(1)+'s;--z:'+(3.5+kans()*3).toFixed(1)+'s"></i>';
  }).join('');
  hero.prepend(vak);
  knop.type='button';knop.id='sneeuwknop';knop.textContent='Sneeuw';
  const zet=aan=>{vak.classList.toggle('weg',!aan);knop.setAttribute('aria-pressed',String(aan))};
  let aan=true;try{aan=localStorage.getItem('plenair-sneeuw')!=='uit'}catch{}
  zet(aan);knop.onclick=()=>{aan=!aan;zet(aan);try{localStorage.setItem('plenair-sneeuw',aan?'aan':'uit')}catch{}};
  document.querySelector('.herofollow')?.append(knop);
  // Buiten beeld staat de sneeuw stil: dat spaart de batterij.
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>vak.classList.toggle('rust',!e.isIntersecting)).observe(hero);
 }
}
