# Zet de gebouwde site online via FTP met versleuteling. Gebruikt upload.xml (zie upload-instellen.ps1).
#   -Alles   ook de pagina zelf; zonder -Alles alleen versie.js met het tijdstip van de laatste controle
param([switch]$Alles)
$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$doel=Import-Clixml "$PSScriptRoot\upload.xml"
$uit=Join-Path (Split-Path $PSScriptRoot) 'uit'
$basis='ftp://'+$doel.Server+'/'+$(if($doel.Map){$doel.Map+'/'})
function New-FtpCall($pad,$soort){
 $r=[Net.FtpWebRequest]::Create($basis+$pad)
 $r.Method=$soort;$r.Credentials=$doel.Login.GetNetworkCredential();$r.EnableSsl=$true;$r.UseBinary=$true;$r.Timeout=60000;$r.ReadWriteTimeout=120000
 $r
}
function Send-Page($bestand,$naam){
 # Eerst onder een tijdelijke naam, dan hernoemen: bezoekers zien nooit een half bestand.
 $r=New-FtpCall "$naam.nieuw" 'STOR'
 $inhoud=[IO.File]::ReadAllBytes($bestand);$r.ContentLength=$inhoud.Length
 $s=$r.GetRequestStream();try{$s.Write($inhoud,0,$inhoud.Length)}finally{$s.Close()}
 $r.GetResponse().Close()
 $n=New-FtpCall "$naam.nieuw" 'RENAME';$n.RenameTo=$naam
 try{$n.GetResponse().Close()}catch{
  # Sommige servers hernoemen niet over een bestaand bestand heen.
  (New-FtpCall $naam 'DELE').GetResponse().Close()
  $n=New-FtpCall "$naam.nieuw" 'RENAME';$n.RenameTo=$naam;$n.GetResponse().Close()
 }
}
if($Alles){
 # Eerst de beelden en de talen, dan de pagina die ernaar verwijst.
 foreach($n in 'favicon.ico','apple-touch-icon.png','deel.png','taal-fr.js','taal-de.js','taal-en.js'){if(Test-Path "$uit\$n"){Send-Page "$uit\$n" $n}}
 Send-Page "$uit\Plenair.html" 'index.html'
}
Send-Page "$uit\versie.js" 'versie.js'
"online gezet: $(if($Alles){'index.html, icoontjes en '})versie.js"
