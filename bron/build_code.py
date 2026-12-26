"""Welke versie van de opmaak is laatst met de hand gebouwd? ververs.py wacht zolang iemand eraan werkt."""
from pathlib import Path
import hashlib
from opslag import put
base=Path(__file__).resolve().parent
CODE=('index.html','site.css','explore.css','home.css','week.css','schoon.css','app.js','parliament.js','explore.js','koppen.js','wetgeving.js','week.js','zetels.js','begroting.js','geldkaart.js','eigen.js','geld.css','geld.py','ministers.js','home.js','live.js','dossier.js','gedrag.js','stemtest.js','stellingen.js','wegwijs.js','wegwijs.css','stemhal.js','stemhal.css','eu.js','europa.js','europa.css','fiche.js','fiche.css','winter.js','winter.css','talen.js','talen.txt','gekozen.txt','titels.txt','zoekwoorden.txt','eurovoc.txt','europa-titels.json','icoon.svg','brand.png','build.py','dossiers.py','europa.py','ep.py','laws.py','indexdata.py','sources.py','kamer_vragen.py','verslag.py','kamer_commissies.py','samenvatting.py')
mark=base/'vorige'/'opmaak.txt'
files=lambda:[base/n for n in CODE if (base/n).exists()]
def current():return hashlib.sha1(b''.join(p.read_bytes() for p in files())).hexdigest()
def approved():return mark.read_text().strip() if mark.exists() else ''
def approve():mark.parent.mkdir(exist_ok=True);put(mark,current())
def changed_at():return max(p.stat().st_mtime for p in files())
