// Maakt de weekposts als PNG met bijschrift.
// Gebruik (vanuit de projectmap): node parlement/site/bron/weekpost.js 2026-w51 [doelmap]
const fs=require('fs'),path=require('path'),puppeteer=require('puppeteer-core'),quit=require('./sluiten');
const [,,week,target]=process.argv;
if(!/^\d{4}-w\d\d$/.test(week||'')){console.error('Geef een week op, bijvoorbeeld 2026-w51');process.exit(1)}
const EDGE='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const site=path.resolve(__dirname,'../uit/Plenair.html'),out=path.resolve(target||path.join(__dirname,'../../week',week,'post'));
(async()=>{
 const browser=await puppeteer.launch({executablePath:EDGE,headless:'new',timeout:90000});
 try{
  const page=await browser.newPage();page.setDefaultTimeout(90000); // op een drukke pc start een pagina soms traag
  await page.goto('file:///'+site.replaceAll('\\','/')+'#week-'+week);
  await page.waitForFunction(()=>window.plenairWeek&&!document.getElementById('loading'));
  await page.evaluate(()=>document.fonts.ready);
  fs.mkdirSync(out,{recursive:true});
  for(const [lev,name] of [[1,'Kamer'],[2,'Vlaams']]){
   const res=await page.evaluate((w,l)=>window.plenairWeek(w,l),week,lev);
   if(!res)throw new Error('Geen gegevens voor '+week);
   for(const [file,data] of res.slides)fs.writeFileSync(path.join(out,file),Buffer.from(data.split(',')[1],'base64'));
   fs.writeFileSync(path.join(out,name+'-bijschrift.txt'),res.caption);
   console.log(name,res.slides.length,'beelden');
  }
  // Met een post.json erbij komt er ook één uploadklare carrousel: Kamer en Vlaams Parlement samen.
  const file=path.join(__dirname,'../../week',week,'post.json');
  if(fs.existsSync(file)){
   const plan=JSON.parse(fs.readFileSync(file,'utf8')),dir=path.join(out,'upload');fs.mkdirSync(dir,{recursive:true});
   const slides=await page.evaluate((w,p)=>window.plenairStory(w,p),week,plan.beelden);
   slides.forEach((d,i)=>fs.writeFileSync(path.join(dir,'Plenair-'+week+'-'+String(i+1).padStart(2,'0')+'.png'),Buffer.from(d.split(',')[1],'base64')));
   fs.writeFileSync(path.join(dir,'bijschrift.txt'),plan.bijschrift.join('\n\n'));
   console.log('Upload',slides.length,'beelden');
  }
  console.log(out);
 }finally{await quit(browser)}
 process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
