// Op een drukke pc sluit Edge soms pas na minuten. Daar wachten we niet op: na tien seconden stoppen we onze eigen browser en ruimen we zijn tijdelijke profiel op.
const fs=require('fs'),{execFileSync}=require('child_process');
module.exports=async browser=>{
 const proc=browser.process(),pid=proc?.pid,profile=proc?.spawnargs.find(a=>a.startsWith('--user-data-dir='))?.slice(16);
 const closed=await Promise.race([browser.close().then(()=>true,()=>false),new Promise(r=>setTimeout(r,10000))]);
 if(closed||!pid)return;
 try{execFileSync('taskkill',['/pid',String(pid),'/T','/F'],{stdio:'ignore',windowsHide:true,timeout:20000})}catch{}
 if(/puppeteer_dev_/.test(profile))try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:12,retryDelay:300})}catch{}
};
