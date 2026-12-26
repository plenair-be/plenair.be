# Eenmalig: bewaart de FTP-gegevens van je hosting, zodat elke nieuwe versie vanzelf online komt.
# Het wachtwoord wordt door Windows versleuteld en is alleen met jouw account op deze pc leesbaar.
# Stoppen met uploaden: verwijder upload.xml.
$server=Read-Host 'FTP-server (staat bij je hosting, bv. ftp.plenair.be)'
$map=Read-Host 'Map van de website (meestal public_html, of domains/plenair.be/public_html)'
$login=Read-Host 'FTP-gebruikersnaam'
$geheim=Read-Host 'FTP-wachtwoord' -AsSecureString
[pscustomobject]@{Server=$server.Trim() -replace '^\w+://','';Map=$map.Trim().Trim('/');Login=(New-Object System.Management.Automation.PSCredential($login.Trim(),$geheim))}|Export-Clixml "$PSScriptRoot\upload.xml"
'Bewaard. De site wordt nu voor het eerst geplaatst...'
& "$PSScriptRoot\upload.ps1" -Alles
