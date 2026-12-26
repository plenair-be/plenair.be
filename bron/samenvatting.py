"""Neemt de officiële samenvatting over uit het basisdocument (pdf) van elk dossier en bewaart die in samenvattingen.json.
  python samenvatting.py            alle dossiers zonder samenvatting
  python samenvatting.py --max 4    hoogstens vier per parlement (voor de automatische beurten)
  python samenvatting.py --frans    ook de Franse samenvatting van oudere federale dossiers (samenvattingen-fr.json)
Er wordt niets herschreven: het is de tekst van de indieners. Staat er geen samenvatting in het stuk, dan bewaren we een lege tekst."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json,re,sys,threading
import net
from opslag import put
base=Path(__file__).resolve().parent
store=base/'samenvattingen.json'
frans=base/'samenvattingen-fr.json'  # de stukken van de Kamer zijn tweetalig
LONG=1100  # langer knippen we af op het einde van een zin
STOP=re.compile(r'^\s*(?:(?:[IVX]+|\d+|[A-Z])\s*[.)]?\s*)?(?:MEMORIE VAN TOELICHTING|(?:ALGEMENE |ARTIKELSGEWIJZE )?TOELICHTING|DAMES EN HEREN|INLEIDING|SITUERING|EXPOSÉ|RÉSUMÉ|INHOUD|Inhoud\s*$|Blz\.|Algemene toelichting|Artikelsgewijze (?:toelichting|bespreking)|Memorie van toelichting)',re.M)
ARRET=re.compile(r'^\s*(?:(?:[IVX]+|\d+|[A-Z])\s*[.)]?\s*)?(?:EXPOSÉ|EXPOSE DES|DÉVELOPPEMENTS?|DEVELOPPEMENTS|MESDAMES|COMMENTAIRE|INTRODUCTION|CONTEXTE|SOMMAIRE|SAM[A-Z]{3,8}TTING|TABLE DES|Pages?\s*$|(?:Exposé|Commentaire) )',re.M)
# De Kamer schrijft de kop soms fout: SAMVENVATTING, SAMENATTING. Bij gebundelde dossiers staat er (I), (II) achter.
HEAD=re.compile(r'SAM[A-Z]{3,8}TTING(?:\s*\((I{1,3}|IV|V)\))?')
NOISE=re.compile(r'^(?:TER VERVANGING VAN|EN REMPLACEMENT DU)(?:[^a-z\n]*(?:\n|\Z))+|^.*\.{6,}.*$|^\s*\d{5}\s*$',re.M)
def dutch(t):
 """Soms staan de twee kolommen omgewisseld, en soms is het lettertype onleesbaar."""
 w=re.findall(r'[a-zà-ü]+',t.lower());letters=[c for c in t if c.isalpha()]
 nl=sum(x in ('het','een','van','wordt','dit','voor','met','en') for x in w);fr=sum(x in ('la','le','les','des','est','une','du','et','pour') for x in w)
 return nl>fr and sum(c.isascii() for c in letters)>.9*len(letters)
def french(t):
 w=re.findall(r'[a-zà-ü]+',t.lower());letters=[c for c in t if c.isalpha()]
 nl=sum(x in ('het','een','van','wordt','dit','voor','met','en') for x in w);fr=sum(x in ('la','le','les','des','est','une','du','et','pour') for x in w)
 return fr>nl and sum(c.isascii() or c in 'éèêëàâçîïôöûùüœÉÈÀÇÊ' for c in letters)>.97*len(letters)
def words(doc):
 """Alle woorden van het stuk, om te weten of een streepje op het einde van een regel bij het woord hoort."""
 t=' '.join(p.get_text() for p in list(doc)[:40]).lower().replace('\u00ad','')
 return set(re.findall(r'[a-zà-ü]+(?:-[a-zà-ü]+)*(?!-?\s*\n)',t))
def flow(t,vocabulary):
 """Regels aan elkaar, met de afbreekstreepjes weg."""
 def join(m):
  a,b=m[1],m[2]
  if b in ('en','of','et','ou'):return a+'- '+b
  return a+'-'+b if (a+'-'+b).lower() in vocabulary and (a+b).lower() not in vocabulary else a+b
 t=t.replace('\u00a0',' ')
 t=re.sub('\u00ad\\s*\n\\s*','',t).replace('\u00ad','')
 t=re.sub(r'([A-Za-zÀ-ü]+)-\s*\n\s*([a-zà-ü]+)',join,t)
 t=re.sub(r'([A-Za-zÀ-ü]+)-\s*\n\s*([A-ZÀ-Ü][a-zà-ü])',r'\1-\2',t)
 t=re.sub(r'\n\s*[•\uf0b7▪·-]\s+','\n– ',t)
 return re.sub(r'\s+([,.;:)])',r'\1',' '.join(t.split()))
def trim(t):
 t=t.strip(' –-')
 if len(t)<=LONG:return t
 cut=t[:LONG];end=max(cut.rfind('. '),cut.rfind('.) '))
 return cut[:end+1] if end>LONG*.45 else cut[:cut.rfind(' ')].rstrip(' ,;:–')+' …'
def chamber(doc,vocabulary,key):
 """Twee kolommen naast elkaar. Geeft (Nederlands, Frans)."""
 bundle=sorted(set(re.findall(r'\b(\d{4})/001\b',doc[0].get_text())))
 mine=['I','II','III','IV','V'][bundle.index(key[1:])] if key[1:] in bundle[:5] else 'I'
 for page in list(doc)[:10]:
  blocks=[b for b in page.get_text('blocks') if b[6]==0];middle=page.rect.width/2
  head=next((b for b in blocks if (m:=HEAD.fullmatch(b[4].strip())) and m[1] in (None,mine)),None)
  if not head:continue
  first=head[0]<middle;nl=fr=''
  for left in (first,not first):
   column=sorted((b for b in blocks if b[1]>head[1]+4 and b[1]<page.rect.height-75 and (b[2]<=middle+14 if left else b[0]>=middle-14)),key=lambda b:b[1])
   text=[]
   for b in column:
    if STOP.match(b[4]) or ARRET.match(b[4]):break
    text.append(b[4])
   found=flow(NOISE.sub('','\n'.join(text)),vocabulary)
   if len(found)>40 and dutch(found):nl=nl or found
   elif len(found)>40 and french(found):fr=fr or found
  if nl:return nl,fr
 return '',''
def flemish(doc,vocabulary):
 import pymupdf
 # zonder de kop- en voetregels van de bladzijden
 pages=[p.get_text(clip=pymupdf.Rect(0,63,p.rect.width,p.rect.height-62)) for p in list(doc)[:9]]
 for i,t in enumerate(pages):
  m=re.search(r'^\s*(?:Samenvatting|SAMENVATTING)\s*:?\s*$',t,re.M)
  if not m:continue
  body=t[m.end():]+'\n'+(pages[i+1] if i+1<len(pages) else '')
  end=STOP.search(body);found=flow(body[:end.start()] if end else body,vocabulary)
  if len(found)>40 and dutch(found):return found
 return ''
def read(data,level,key):
 import pymupdf
 doc=pymupdf.open(stream=data,filetype='pdf')
 nl,fr=chamber(doc,words(doc),key) if level==1 else (flemish(doc,words(doc)),'')
 return trim(nl),trim(fr)
def source(key,level):
 if level==1:return f'https://www.dekamer.be/FLWB/PDF/56/{key[1:]}/56{key}001.pdf'
 link=json.loads((base/'law'/f'vl{key[1:]}.json').read_bytes()).get('filewebpath')
 return link if link and link.startswith('https://docs.vlaamsparlement.be/') else None
def main():
 most=int(sys.argv[sys.argv.index('--max')+1]) if '--max' in sys.argv else None
 known,franse=[json.loads(p.read_text(encoding='utf8')) if p.exists() else {} for p in (store,frans)]
 oud='--frans' in sys.argv
 laws=json.loads((base/'laws.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
 guard=threading.Lock();notes=[]
 def one(level):
  # Nieuwste dossiers eerst.
  todo=[b[0] for b in sorted(laws,key=lambda b:b[5],reverse=True) if b[1]==level and (b[0] not in known or oud and level==1 and known[b[0]] and b[0] not in franse)][:most]
  for key in todo:
   try:
    link=source(key,level)
    if not link:known[key]='';continue
    status,data,_=net.get(link,timeout=120)
    if status!=200:notes.append(f'{key}: nog geen document');continue
    if not data.startswith(b'%PDF'):raise net.Refused('geen pdf: '+link)
    found,fr=read(data,level,key)
   except net.Refused as e:notes.append(str(e));return
   except Exception as e:notes.append(f'{key}: {e!r}'[:160]);continue
   with guard:
    if key not in known:
     known[key]=found
     put(store,json.dumps(dict(sorted(known.items())),ensure_ascii=False,indent=0))
    if level==1:
     franse[key]=fr
     put(frans,json.dumps(dict(sorted(franse.items())),ensure_ascii=False,indent=0))
 with ThreadPoolExecutor(2) as pool:list(pool.map(one,(1,2)))
 for level,name in ((1,'Kamer'),(2,'Vlaams Parlement')):
  own=[known.get(b[0]) for b in laws if b[1]==level];print(name,len(own),'dossiers, met samenvatting',sum(map(bool,own)),'zonder',own.count(''),'nog te doen',own.count(None))
 print('Franse samenvattingen',sum(map(bool,franse.values())),'van',len(franse))
 if notes:print(len(notes),'opmerkingen:',' | '.join(notes[:8]))
if __name__=='__main__':main()
