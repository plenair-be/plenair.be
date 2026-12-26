# Automatisch verversen aan- of uitzetten op deze pc.
#   automatisch.ps1            aan, elk half uur tussen 7 en 23 uur
#   automatisch.ps1 -Minuten 60
#   automatisch.ps1 -Uit       uit
#   automatisch.ps1 -Status    laatste en volgende beurt tonen
param([ValidateRange(15,720)][int]$Minuten=30,[switch]$Uit,[switch]$Status)
$naam='Plenair site verversen'
if($Status){
 $t=Get-ScheduledTask -TaskName $naam -ErrorAction SilentlyContinue
 if(-not $t){'Automatisch verversen staat uit.';return}
 if($t.State -eq 'Disabled'){'Automatisch verversen is gepauzeerd. Weer aanzetten: automatisch.ps1';return}
 $i=$t|Get-ScheduledTaskInfo
 $uitslag=switch($i.LastTaskResult){0{'goed'}1{'mislukt, zie hieronder'}267009{'loopt nu'}1073807364{'afgebroken door afmelden of afsluiten'}default{"code $_"}}
 $vorige=if($i.LastTaskResult -eq 267011){'nog geen'}else{$i.LastRunTime.ToString('dd/MM/yyyy HH:mm')+" ($uitslag)"}
 "Staat aan. Vorige beurt: $vorige. Volgende: $(if($i.NextRunTime){$i.NextRunTime.ToString('dd/MM/yyyy HH:mm')}else{'onbekend'})."
 Get-Content "$PSScriptRoot\ververs.log" -Encoding utf8 -Tail 8 -ErrorAction SilentlyContinue
 return
}
if($Uit){Unregister-ScheduledTask -TaskName $naam -Confirm:$false;'Automatisch verversen staat uit.';return}
$python=(Get-Command python -ErrorAction Stop).Source -replace 'python\.exe$','pythonw.exe'
if(-not (Test-Path $python)){throw "pythonw.exe niet gevonden: $python"}
$actie=New-ScheduledTaskAction -Execute $python -Argument '-X utf8 ververs.py --kort --taak' -WorkingDirectory $PSScriptRoot
# Doorlopend herhalen. Een dagelijkse reeks vanaf 7 uur begon niet als de pc op dat moment uit stond, en dan viel de hele dag weg.
$elk=New-ScheduledTaskTrigger -Once -At ([datetime]::Today) -RepetitionInterval (New-TimeSpan -Minutes $Minuten)
# En kort na het aanmelden, zodat de site 's morgens meteen bij is.
$aan=New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME";$aan.Delay='PT2M'
$regels=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 25)
Register-ScheduledTask -TaskName $naam -Action $actie -Trigger $elk,$aan -Settings $regels -Description 'Kijkt of de Kamer, het Vlaams Parlement en het Europees Parlement iets nieuws publiceerden en bouwt de Plenair-site dan opnieuw. Uitzetten: automatisch.ps1 -Uit' -Force|Out-Null
"Automatisch verversen staat aan: elke $Minuten minuten tussen 7 en 23 uur, als deze pc aanstaat."
