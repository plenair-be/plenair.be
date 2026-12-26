// Houdt een geopende pagina actueel. versie.js staat naast de site en zegt welke versie de nieuwste is.
// Een scriptbestand werkt ook als de site lokaal geopend is, zonder server.
const build='@@bouw@@',CHECK=5*60e3,QUIET=90e3;
let lastCheck=0,lastUse=Date.now(),checkedAt=null,offered='';
const remember={get(k){try{return sessionStorage.getItem(k)}catch{return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}},drop(k){try{sessionStorage.removeItem(k)}catch{}}};
function freshText(){
 if(!checkedAt)return '';
 const day=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate()),back=Math.round((day(new Date())-day(checkedAt))/864e5);
 const time=checkedAt.toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'});
 return 'Laatst nagekeken '+(back<=0?'vandaag':back===1?'gisteren':'op '+dates.format(checkedAt).replace('.',''))+' om '+time;
}
function paintFresh(){const t=freshText();document.querySelectorAll('[data-fresh]').forEach(e=>{e.textContent=t;e.hidden=!t})}
// Niet herladen als de lezer bezig is: open dossierpagina, zoekopdracht, filter of weekpost in de maak.
const occupied=()=>page==='dossier'&&!document.hidden||page==='stemtest'&&quiz||page==='eu-wetten'&&euKeuze||$('query').value.trim()||$('tags').children.length&&!$('tools').hidden||['type','start','end','sort','kind','decision','numbers','venue','stage','lawtheme','partyfilter'].some(k=>$(k).value)||blad>1||document.querySelector('#previews')||document.activeElement?.closest('input,select,textarea');
const onthoudPlek=()=>remember.set('plenair-plek',JSON.stringify([location.hash,scrollY]));
function reloadNow(){
 remember.set('plenair-bouw',offered);onthoudPlek();
 location.reload();
}
function consider(){
 if(!offered)return;
 // Al eens herladen voor deze versie en toch nog de oude: de nieuwe pagina is nog niet overal beschikbaar.
 if(remember.get('plenair-bouw')===offered)return;
 if(!occupied()&&(document.hidden||Date.now()-lastUse>QUIET))reloadNow();
 else $('newdata').hidden=false;
}
window.plenairVersie=v=>{
 const t=new Date(v.controle);if(!isNaN(t))checkedAt=t;
 paintFresh();
 if(v.bouw&&v.bouw!==build){offered=v.bouw;consider()}
};
function checkVersion(){
 lastCheck=Date.now();
 const s=document.createElement('script');
 s.src='versie.js?t='+lastCheck;s.onload=s.onerror=()=>s.remove();
 document.head.append(s);
}
function initLive(){
 for(const k of ['pointerdown','keydown','wheel','touchmove'])addEventListener(k,()=>lastUse=Date.now(),{passive:true});
 $('newdata').onclick=reloadNow;
 document.addEventListener('visibilitychange',()=>{if(Date.now()-lastCheck>60e3)checkVersion();else consider()});
 setInterval(()=>{if(Date.now()-lastCheck>=CHECK)checkVersion();else consider()},30e3);
 // Na het herladen terug naar dezelfde plek op de pagina.
 const spot=remember.get('plenair-plek');remember.drop('plenair-plek');
 if(spot){const [hash,y]=JSON.parse(spot);if(hash===location.hash)scrollTo(0,y)}
 checkVersion();
}
