from sources import base,files,gekozen,EERSTE
from lxml import html
from opslag import put
from verslag import day
import re, json, collections, datetime
def plain(t):return ' '.join(t.text_content().replace('\xad','').split())
def iso(d):return '-'.join(d.split('/')[::-1])
def doc(f,encoding='cp1252'):return html.fromstring(f.read_bytes().decode(encoding,'replace'))
# Soorten documenten, van tekst tot eindresultaat. Wat hier niet staat (kaft, erratum), laten we weg.
DOCS=['Tekst','Advies van de Raad van State','Advies','Amendementen','Verslag','Tekst van de commissie','Aangenomen tekst','Hoorzitting']
def sort_of(name,level):
 n=name.lower()
 if level==1:return {'amendement':3,'advies van de raad van state':1,'advies':2,'opmerkingen van het rekenhof':2,'verslag':4,'verslag (verwijzend)':4,'artikelen bij 1e stemming aangenomen':5,'aangenomen tekst':6}.get(n)
 if n.startswith('amendement'):return 3
 if n.startswith('advies van de raad van state'):return 1
 if n.startswith('advies'):return 2
 if n=='verslag':return 4
 if n.startswith('verslag van de hoorzitting'):return 7
 if n.startswith(('tekst aangenomen door de commissie','in eerste lezing door de commissie')):return 5
 if n.startswith('tekst aangenomen door de plenaire'):return 6
bills=[]
totals={}
today=datetime.date.today().isoformat()
meetings=set()  # dagen met een plenair verslag
def subject_of(above):
 """Het dossier waarover gestemd werd: de dichtste kop erboven. Geeft (nummer, gaat het over de verwerping)."""
 item=None  # het agendapunt: de Franse kop staat onder de Nederlandse, met hetzelfde nummer
 for line in map(plain,reversed(above)):
  if re.match(r'^(\d+ )?(Stemming over|Vote sur|Bijgevolg|En conséquence|Het amendement|Amendement|De Kamer)',line,re.I):return
  header=re.match(r'^\d+ (?:Geheel van het )?(?:Wets(?:voorstel|ontwerp)|Ontwerp van financiewet|Voorstel van (?:resolutie|verklaring)).+?\((\d{1,4})/\d',line,re.I)
  # De Kamer stemt soms over de verwerping: ja betekent dan nee tegen het voorstel.
  reject=re.match(r'^\d+ Voorstel tot verwerping .+? van het (?:wets(?:voorstel|ontwerp)|voorstel van (?:resolutie|verklaring)).+?\((\d{1,4})/\d',line,re.I)
  if header or reject:return int((header or reject)[1]),bool(reject)
  point=re.match(r'^(\d+) [A-Z]',line)
  if point:
   if item and point[1]!=item:return
   item=point[1]
for f in sorted(files.glob('ip???.html')):
 s=doc(f)
 date=day(plain(s.find('body'))[:1400])
 if not date:continue
 if int(f.stem[2:])>=EERSTE:meetings.add(date)
 results={};inside=set();above=collections.deque(maxlen=400)
 for t in s.iter('table','p','h1','h2','h3'):
  if t.tag=='table':
   m=re.search(r'Stemming\s*/\s*vote\s*(\d+)\)\s*Ja\s*(\d+)\s*Oui\s*Nee\s*(\d+)\s*Non\s*Onthoudingen\s*(\d+)\s*Abstentions\s*Totaal\s*(\d+)',plain(t),re.I)
   if not m:continue
   if not t.xpath('.//table'):inside.update(t.iter('p'))
   nr,y,n,a,total=map(int,m.groups())
   if y+n+a!=total:continue
   results[nr]=[y,n,a];again=False
  else:
   # 'Mag de uitslag van de vorige stemming ook gelden voor deze stemming? (Ja)': dan staat alleen het nummer er nog eens.
   m=t not in inside and re.fullmatch(r'\s*\(?Stemming\s*/\s*vote\s*(\d+)\)\s*',t.text_content(),re.I)
   if not m or int(m[1]) not in results:above.append(t);continue
   nr=int(m[1]);again=True
  found=subject_of(above)
  if found:totals[found[0],date]=[*results[nr],f.stem[2:],nr,found[1],again]
print('Kamer, stemtabellen',len(totals),'waarvan herhaald',sum(v[6] for v in totals.values()))
chosen=set(gekozen())
for f in sorted(files.glob('56K????.html')):
 s=doc(f)
 rows=[plain(x) for x in s.xpath('//tr')]
 text=plain(s)
 title=re.search(r'Parlementair Document 56K(\d{4}) (.+?) Volledige Fiche',text)
 kind=re.search(r'Document type \d+ (WETSVOORSTEL|WETSONTWERP|VOORSTEL VAN RESOLUTIE|VOORSTEL VAN VERKLARING|VOORSTEL REGLEMENT)',text)
 start=re.search(r'Indieningsdatum (\d\d/\d\d/\d{4})',text)
 if not title or not kind or not start:continue
 # Een resolutie, een verklaring of een wijziging van het Reglement is geen wet: enkel die uit gekozen.txt krijgen een pagina.
 if not kind[1].startswith('WETS') and title[1] not in chosen:continue
 k=kind[1].capitalize().replace('Voorstel reglement','Voorstel reglementswijziging')
 number=title[1]
 subject=re.sub('^(Wets(ontwerp|voorstel)|Voorstel van (resolutie|verklaring)|Resolutie) ','',title[2],flags=re.I)
 authors=next((x[10:] for x in rows[:next((i for i,x in enumerate(rows) if x.startswith('Subdocumenten')),len(rows))] if x.startswith('Auteur(s) ')),'')
 authors=re.sub(r' \((?:AUTEUR|COAUTEUR)\)\s*',' · ',authors.replace(', ',' ')).strip(' ·')
 ev=[];loc=''
 for x in rows:
  if re.match(r'(?:\d+\. )?(COMMISSIE KAMER|PLENAIRE VERGADERING KAMER)',x):  # zonder nummer als er maar één is
   loc='Plenair' if 'PLENAIRE' in x else 'Commissie'
   name='' if loc=='Plenair' else re.sub(r' \(.+','',x.split('COMMISSIE KAMER')[-1]).strip().capitalize()
  if not loc or not x.startswith('Kalender '):continue
  for d,status in re.findall(r'(\d\d/\d\d/\d{4}) (.+?)(?= \d\d/\d\d/\d{4}|$)',x):
   label=status.split(' (')[0].capitalize()
   if label not in ['In bespreking','Aangenomen','Verworpen','Zonder voorwerp']:continue
   event=[iso(d),loc,name,label,[],None]
   if loc=='Plenair' and label in ('Aangenomen','Verworpen'):
    fits=lambda v:bool(v) and (v[0]>v[1])==((label=='Aangenomen')!=v[5])
    val=totals.get((int(number),event[0]))
    if not val and event[0] not in meetings and min(meetings)<event[0]<max(meetings):
     # Een tikfout in de fiche: op die dag vergaderde de Kamer niet. Dan geldt de dag van het verslag.
     days=[t for n,t in totals if n==int(number)]
     if len(days)==1 and fits(totals[int(number),days[0]]):print('datum verbeterd','56K'+number,event[0],'->',days[0]);event[0]=days[0];val=totals[int(number),days[0]]
    if fits(val):
     event[4]=[['Voorstel tot verwerping' if val[5] else '',*val[:3]]];event[5]=f'https://www.dekamer.be/doc/PCRI/html/56/ip{val[3]}x.html';event.append('Naamstemming '+str(val[4])+(' (gold ook voor dit dossier)' if val[6] else ''))
   if event not in ev:ev.append(event)
  loc=''
 docs=[[1,0,iso(start[1])]]
 for x in rows:
  # Soms staat 'aangenomen tekst' bij een tekst die alleen de commissie goedkeurde: dat volgt uit de datum van de stemming.
  m=re.match(r'(\d{3}) \[\d+ Kb\] (\d\d/\d\d/\d{4}) (.+?)(?= Datum | Auteur|$)',x)
  if m and (n:=sort_of(m[3],1)) is not None and int(m[1]) not in [d[0] for d in docs]:docs.append([int(m[1]),n,iso(m[2])])
 passed=max((e[0] for e in ev if e[1]=='Plenair' and e[3]=='Aangenomen'),default='9999')
 final=max((d[0] for d in docs if d[1]==6 and d[2]>=passed),default=0)
 for d in docs:
  if d[1]==6 and d[0]!=final:d[1]=5
 # Bij enkele fiches staan de datum van de wet en die van het Staatsblad omgewisseld: de publicatie is altijd de laatste.
 paper=[iso(x) for x in re.findall(r'(?:Datum wet|Staatsblad datum) (\d\d/\d\d/\d{4})',text)] if 'Staatsblad datum' in text else []
 printed=max(paper,default='')
 if printed>today:printed=min(paper)[:4]+printed[4:];print('jaar verbeterd','56K'+number,max(paper),'->',printed)  # een publicatie in de toekomst is een tikfout
 words=re.search(r'Eurovoc descriptoren (.+?)(?= Vrije trefwoorden| [A-Z][a-z]+ |$)',text)
 words=[w.strip().lower() for w in words[1].split('|')] if words else []
 bills.append(['K'+number,1,k,subject,'56K'+number,iso(start[1]),authors,ev,'https://www.dekamer.be/flwb/html/56/N/56K'+number+'.html',docs,[w for w in dict.fromkeys(words) if w][:8],[printed,None] if printed and printed<=today else None])
for f in sorted(files.glob('vl*.json')):
 p=json.loads(f.read_bytes())
 i=p['id']
 k=p['objecttype']['naam']
 authors=[' '.join((person.get('voornaam','')+' '+person['naam']).split()) for g in p['contacttype'] if g['beschrijving']=='Indiener' for person in g['contact']]
 if not authors and k.startswith('Ontwerp'):authors=['de Vlaamse Regering']  # een ontwerp van decreet komt altijd van de regering
 ep=[];start=None
 web=files/f'web{i}.html'
 counts=[]
 if web.exists():
  for block in doc(web,'utf8').xpath('//*[@class="voting"]'):
   label=' '.join(plain(x) for x in block.xpath('./h3'))
   nums=[]
   for cls in ('yes','no','abstinence'):
    nodes=block.xpath('.//*[@class="voting--voted-'+cls+'"]/p')
    if len(nodes)==1 and (m:=re.match(r'(\d+) ',plain(nodes[0]))):nums.append(int(m[1]))
   if len(nums)==3 and sum(nums)>0:counts.append([label,*nums])
 for a in p['procedureverloop']:
  status=a.get('status','')
  d=a['datum'][:10]
  if status=='ingediend':start=d
  if status not in [w+' in '+z for z in ('commissie','plenaire vergadering') for w in ('aangenomen','verworpen','in behandeling')]:continue
  loc='Commissie' if status.endswith('commissie') else 'Plenair'
  label=status.split(' in ')[0].capitalize()
  name=' / '.join(c['titel'].removeprefix('Commissie voor ') for c in a['commissie'])
  event=[d,loc,name,label,counts if loc=='Plenair' and label!='In behandeling' else [],None]
  if event not in ep:ep.append(event)
 if not start:continue
 docs=[]
 for d in p['parlementair-initiatief']:
  n=0 if d.get('volgnr')=='1' else sort_of(d['objecttype']['naam'],2);link=re.fullmatch(r'https://docs\.vlaamsparlement\.be/files/pfile\?id=(\d+)',d.get('filewebpath') or '')
  if n is not None and link:docs.append([int(link[1]),n,start if n==0 else (d.get('bodh-datum') or '')[:10]])
 # Publicatie in het Belgisch Staatsblad: dan is het decreet rond.
 paper=[x for x in p.get('staatsblad') or [] if x.get('publicatieDatum')]
 themes=p.get('thema') or []
 bills.append(['D'+str(i),2,k,p.get('onderwerp') or p['titel'],p['nummer']+' ('+p['zittingsjaar']+')',start,' · '.join(authors),ep,'https://www.vlaamsparlement.be/nl/parlementaire-documenten/parlementaire-initiatieven/'+str(i),docs,themes if len(themes)<5 else [],[paper[0]['publicatieDatum'][:10],paper[0].get('referentieNr')] if paper else None])
for bill in bills:
 bill[7].sort(key=lambda x:(x[0],x[1],x[3] in ('Aangenomen','Verworpen')))
 path=files/(bill[0]+'.text')
 candidates=[e for e in bill[7] if e[1]=='Commissie' and e[3] in ('Aangenomen','Verworpen')]
 if path.exists() and len(candidates)==1:
  e=candidates[0]
  matches=list(re.finditer(r'(aangenomen|verworpen) met (\d+)(?: tegen (\d+))? stem(?:men)?(?: tegen (\d+))?(?: (?:bij|en) (\d+) onthouding(?:en)?)?\.',path.read_text(encoding='utf8')))
  if not matches:continue
  m=matches[-1]
  if m[1].capitalize()!=e[3]:continue
  before=m.string[m.start()-600:m.start()]
  if bill[1]==1 and not re.search(r'wets(?:ontwerp|voorstel)[^.]{0,135}$',before,re.I):continue
  if bill[1]==2 and 'decreet' not in before:continue
  y,n,a=int(m[2]),int(m[3] or m[4] or 0),int(m[5] or 0)
  if e[3]=='Verworpen':y,n=n,y
  e[4]=[['',y,n,a]]
  e[5]=(files/(bill[0]+'.url.txt')).read_text()
  e.append('Commissieverslag (pdf)')
print('Dossiers',collections.Counter(b[1] for b in bills))
print('Resultaten',collections.Counter((b[1],v[1],bool(v[4])) for b in bills for v in b[7] if v[3] in ('Aangenomen','Verworpen')))
print('Documenten',collections.Counter((b[1],DOCS[d[1]]) for b in bills for d in b[9]),'trefwoorden',sum(bool(b[10]) for b in bills),'staatsblad',sum(bool(b[11]) for b in bills))
put(base/'laws.js','const laws='+json.dumps(bills,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+';\n')

