"""Verzamelt per dossier alles voor de dossierpagina, uit bestanden die al in law/ staan. Schrijft dossiers.json.
Kamer: verslaggevers, indieners van amendementen, debat met sprekers, stemmingen over amendementen, gekoppelde dossiers, Franse titel.
Vlaams Parlement: verslaggevers, ministers, vergaderingen met tijdstip en video, sprekers, verwante dossiers.
Velden per dossier (wat ontbreekt, staat er niet in):
  r   verslaggevers [naam, fractie, commissie]
  m   bevoegde ministers [naam]
  d   debatten in de plenaire: Kamer [verslag, datum, punt, artikelen, sprekers, samen besproken dossiers], Vlaams [vergadering, tijd, video, seconden na het begin, sprekers]
      spreker = [naam, fractie of '', keren aan het woord, eerste plaats in het verslag, woorden]
  v   stemmingen over amendementen en artikelen [verslag, nummer, wat, voor, tegen, onthouding, aangenomen, per fractie]
  t   extra uitleg per document [nummer, indieners, lezing, aantal amendementen]
  c   commissievergaderingen (Vlaams) [vergadering, tijd, commissie, voorzitter, video, verslag, soort]
  s   tijdstip van de plenaire stemming (Vlaams) [vergadering, tijd, video, seconden na het begin]
  g   gekoppelde dossiers [id]
  o   andere stappen [datum, soort]
  w   datum van de wet of de afkondiging
  f   Franse titel
  k   1 als het dossier enkel op de site staat omdat we het zelf uitkozen (gekozen.txt). Het telt dan niet mee in het weekoverzicht, de ranglijst en 'Wie stemt met wie'"""
from sources import base,files,gekozen,EERSTE
from lxml import html
from opslag import put
from verslag import day
import collections,datetime as dt,json,re,unicodedata
def plain(t):return ' '.join(t.text_content().replace('\xad','').split())
def norm(n):return ''.join(x for x in unicodedata.normalize('NFKD',n.lower()) if x.isalnum())
def iso(d):return '-'.join(d.split('/')[::-1])
def doc(f):return html.fromstring(f.read_bytes().decode('cp1252','replace'))
def load(n):return json.loads((base/n).read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
laws,index=load('laws.js'),load('indexdata.js')
known={b[0] for b in laws}
info=collections.defaultdict(dict)
def add(key,field,value):
 if key in known and value not in (None,'',[],{}):info[key].setdefault(field,[]).append(value)
# Fractie zoals op de site; oud-leden houden de fractie uit het verslag.
SHORT={'VB':'Vlaams Belang','ONAFH':'Onafhankelijke','INDEP':'Onafhankelijke','Open Vld':'Anders.','CD&V':'cd&v'}
party={(m[0],norm(m[5])):SHORT.get(m[2],m[2]) for m in index['members']}
party.update({(m[0],norm(m[1])):SHORT.get(m[2],m[2]) for m in index['members']})
MINISTER=re.compile(r"^(?:de )?(?:eerste minister|minister|staatssecretaris)\s+",re.I)
SPEECH=re.compile(r"^(\d\d)\.(\d\d+)\s+(.{3,75}?)\s*(?:\(([^)]{1,22})\))?\s*(?:,\s*((?:premier |première |vice-|vice)?(?:rapport|minist|secr|staatss|eerste|voorz|prés)[^:]{0,60}))?\s*(?:\([^)]{1,22}\))?\s*:(?:\s|$)",re.I)
LAWLINE=re.compile(r"^(?:\d+\s+|-\s*)?(?:Geheel van (?:het|de) )?(?:Wets(?:voorstel|ontwerp)|(?:Ontwerp|Voorstel) van (?:bijzondere )?(?:wet|financiewet))|^(?:\d+\s+|-\s*)?(?:Voorstel|Ontwerp) tot",re.I)
FRLINE=re.compile(r"^(?:\d+\s+|-\s*)?((?:Projet|Proposition) de (?:loi|résolution|déclaration).+)$",re.I)
numbers=lambda x:list(dict.fromkeys(int(n) for n in re.findall(r'\((\d{1,4})/\d[^)]*\)',x) if 0<int(n)<4000))
def person(name):
 name=re.sub(r'\s+',' ',name).strip(' ,');minister=bool(MINISTER.match(name))
 return MINISTER.sub('',name),minister
def names_of(part):
 return [[n.strip() for n in part[j].split(',') if n.strip()] if int(part[j-1]) else [] for j in (3,5,7)]
def rollcalls(text):
 """Per stemming hoeveel leden van elke fractie voor, tegen of niet stemden: [['N-VA',22,0,0],…]."""
 out={}
 for part in re.split(r'Naamstemming\s*-\s*Vote nominatif\s*:\s*',text,flags=re.I)[1:]:
  m=re.match(r'(\d+)\s+Ja\s+(\d+) Oui (.*?)Nee\s+(\d+) Non (.*?)Onthoudingen\s+(\d+) Abstentions\s*(.*)',part)
  if not m:continue
  groups=names_of(m)
  if any(len(g)!=int(m[2+2*j]) for j,g in enumerate(groups)):continue
  sides=collections.defaultdict(lambda:[0,0,0])
  for j,g in enumerate(groups):
   for n in g:
    p=party.get((1,norm(n)))
    if p:sides[p][j]+=1
  out[int(m[1])]=[[p,*v] for p,v in sides.items()]
 return out
AMEND=re.compile(r'^Stemming over (?:het |de )?(?:sub)?(amendement(?:en)?|artikel(?:en)?|voorstel tot verwerping)(.*)$',re.I)
french={}
volgt=set()  # dossiers die ook zonder gekozen.txt op de site staan
for f in sorted(files.glob('ip???.html')):
 s=doc(f);body=s.find('body');text=plain(body).split('(function(){var f5')[0];date=day(text[:1400]);rep=f.stem[2:]
 if not date:continue
 rolls=rollcalls(text)
 item=None;point='';talk=None;counted={};results={};inside=set();pending=None;head=False;arts=0;votes=0
 def close():
  """Schrijft het debat over het vorige agendapunt weg."""
  global item,talk
  if item and talk:
   for n in item:add(f'K{n:04}','d',[rep,date,point,arts,[[*k,*v] for k,v in talk.items()],[f'K{x:04}' for x in item if x!=n]])
  talk=None
 for t in s.iter('p','table','h1','h2','h3'):
  line=plain(t)
  if not line:continue
  if t.tag=='p' and int(rep)>=EERSTE and re.search('wetsvoorstel|wetsontwerp',line,re.I):volgt.update(numbers(line))
  if t.tag=='table':
   m=re.search(r'Stemming\s*/\s*vote\s*(\d+)\)\s*Ja\s*(\d+)\s*Oui\s*Nee\s*(\d+)\s*Non\s*Onthoudingen\s*(\d+)\s*Abstentions\s*Totaal\s*(\d+)',line,re.I)
   if m:
    if not t.xpath('.//table'):inside.update(t.iter('p'))
    nr,y,n,a,total=map(int,m.groups())
    if y+n+a==total:results[nr]=[y,n,a]
    if pending:pending[1]=nr
   continue
  if t in inside:continue
  kind=t.get('class') or ''
  if kind.startswith('Titre1'):close();item=None;continue
  m=FRLINE.match(line)
  if m and kind.startswith('Titre') and len(ns:=numbers(line))==1:
   title=re.sub(r'\s*\(\d{1,4}/\d[^)]*\).*$','',m[1]).strip()
   if len(title)>20:french[ns[0]]=title
   continue
  if kind.startswith('Titre2') and not kind.endswith('FR') or re.match(r'^\d+ (?:Wets(?:voorstel|ontwerp)|Voorstel van (?:resolutie|verklaring)|Aangehouden amend)',line):
   if re.match(r'^\d+ ',line):
    close();item=numbers(line);point=line.split(' ',1)[0].zfill(2);arts=0
    # Bij de stemmingen op het einde komt hetzelfde dossier terug: dat is geen debat.
    if re.match(r'^\d+ (?:Aangehouden|Geheel|Amendement)',line,re.I):talk=None
    else:talk={}
   elif line.startswith('-') and item is not None:item+=[n for n in numbers(line) if n not in item]
   pending=None;continue
  m=re.match(r'^Het (?:wetsontwerp|wetsvoorstel|ontwerp|voorstel) telt (\d+) artikel',line)
  if m:arts=int(m[1]);continue
  if item and (m:=AMEND.match(line)):
   # 'Stemming over amendement nr. 13 van Sofie Merckx cs op artikel 16. (1912/5)'
   ns=[n for n in numbers(line) if n in item] or item
   pending=[ns[0],None,re.sub(r'\s*\(\d{1,4}/\d[^)]*\)\.?$','',line)[len('Stemming over '):].strip(' .')];continue
  if pending:
   m=re.fullmatch(r'\(?Stemming\s*/\s*vote\s*(\d+)\)',line,re.I)
   if m:pending[1]=int(m[1]);continue
   m=re.match(r"^Bijgevolg (?:is|zijn|wordt|worden) (?:het|de|voorstel).*?(aangenomen|verworpen)",line,re.I)
   if m:
    if pending[1] in results:
     nr=pending[1];add(f'K{pending[0]:04}','v',[rep,nr,pending[2],*results[nr],int(m[1].lower()=='aangenomen'),rolls.get(nr,[])])
    pending=None;continue
  if talk is None:continue
  m=SPEECH.match(line)
  if m:
   if m[1]!=point:continue
   who,minister=person(m[3]);role=(m[5] or '').lower()
   if minister or role.startswith(('minist','secr','premier','vice','eerste','staatss','première')):group='Minister'
   elif role.startswith('rapport'):group='Verslaggever'
   else:group=SHORT.get(m[4],m[4]) if m[4] else party.get((1,norm(who)),'')
   key=(who,group);v=talk.setdefault(key,[0,f'{m[1]}.{m[2]}',0]);v[0]+=1;now=v;now[2]+=len(line.split())
   head=now
  elif re.match(r'^(De voorzitter|De voorzitster|Le président|La présidente|Voorzitter)\b',line):head=None
  elif head and not kind.startswith('Titre'):head[2]+=len(line.split())
 close()
def readable(x):
 """'Patrick, Prévot PS (AUTEUR)' wordt ['Patrick Prévot','PS']."""
 x=' '.join(re.sub(r'\s*\((?:CO)?AUTEUR\)\s*$','',x).split())
 if re.search(r'regering|gouvernement',x,re.I):return ['de regering','']
 first,_,rest=x.partition(', ')
 for p in sorted({*party.values(),'VB','cd&v','CD&V','Open Vld','ONAFH','INDEP','PVDA-PTB','Ecolo-Groen','Les Engagés'},key=len,reverse=True):
  if rest.endswith(' '+p):return [first+' '+rest[:-len(p)-1],SHORT.get(p,p)]
 return [(first+' '+rest).strip(),'']
READING=((r'TWEEDE LEZING','tweede lezing'),(r'EERSTE LEZING','eerste lezing'),(r'NA VERSLAG','na het verslag'))
for f in sorted(files.glob('56K????.html')):
 key='K'+f.stem[3:]
 if key not in known:continue
 s=doc(f);rows=[plain(x) for x in s.xpath('//tr')];seen=set();now=None
 for x in rows:
  m=re.match(r'^(\d{3}) \[\d+ Kb\] (\d\d/\d\d/\d{4}) (.+?)(?= Datum | Auteur|$)',x)
  if m:
   now=int(m[1])
   if now in seen:now=None;continue
   seen.add(now);people=[];reading='';continue
  if re.match(r'^(Hoofddocumenten|Gekoppeld|(?:\d+\. )?(?:COMMISSIE|PLENAIRE) )',x):now=None
  if now is None:continue
  names=re.findall(r'([^()]+? \((?:CO)?AUTEUR\))',x.removeprefix('Auteur(s) ')) if 'AUTEUR)' in x else []
  read=next((r for p,r in READING if re.match(p,x)),'')
  if not names and not read:continue
  spot=next((e for e in info[key].get('t',[]) if e[0]==now),None)
  if not spot:spot=[now,[],'',0];add(key,'t',spot)
  spot[1]+=[p for p in (readable(n.strip()) for n in names) if p not in spot[1]];spot[2]=spot[2] or read
 group=''
 for x in rows:
  m=re.match(r'^(?:\d+\. )?COMMISSIE KAMER (.+?)(?: \(|$)',x)
  if m:group=m[1].capitalize()
  elif re.match(r'^(?:\d+\. )?PLENAIRE VERG',x):group=''
  if group and x.startswith('Rapporteur ') and len(x)>12:
   rest=x[11:]
   for p in re.findall(r"([^,]+?), (.+?) (VB|N-VA|PS|PVDA-PTB|Ecolo-Groen|Les Engagés|MR|cd&v|CD&V|Vooruit|Anders\.|Open Vld|DéFI|ONAFH|INDEP)(?= |$)",rest):
    v=[' '.join(f'{p[1]} {p[0]}'.split()),SHORT.get(p[2],p[2]),group]
    if v not in info[key].get('r',[]):add(key,'r',v)
 for n in dict.fromkeys(re.findall(r'56K(\d{4})\d{3}',' '.join(x for x in rows if x.startswith('Gekoppeld')))):
  if 'K'+n!=key:add(key,'g','K'+n if 'K'+n in known else '56K'+n)
 law=next((iso(m[1]) for x in rows if (m:=re.match(r'^Datum wet (\d\d/\d\d/\d{4})$',x))),None)
 if law and key in known:info[key]['w']=law
 for x in rows:
  for d,r in re.findall(r'(\d\d/\d\d/\d{4}) STEM\. URGENTIE ===> (AANGENOMEN|VERWORPEN)',x):
   v=[iso(d),'Urgentie '+('goedgekeurd' if r=='AANGENOMEN' else 'afgewezen')]
   if v not in info[key].get('o',[]):add(key,'o',v)
 if int(key[1:]) in french:info[key]['f']=french[int(key[1:])]
def moment(x):return dt.datetime.strptime(x,'%Y-%m-%dT%H:%M:%S%z') if x else None
def offset(line,meeting):
 """Seconden tussen het begin van de vergadering en het agendapunt. De opname begint soms een kwartier vroeger dan de vergadering:
 wie in de video zoveel seconden vooruitspringt, komt dus bij of voor het agendapunt uit, nooit erna."""
 a,b=moment(meeting.get('datumbegin')),moment(line)
 return max(0,int((b-a).total_seconds())) if a and b else 0
def full(c):return ' '.join((c.get('voornaam','')+' '+c['naam']).split())
SMALL={'advies Raad van State gevraagd':'Advies van de Raad van State gevraagd','advies Raad van State gevraagd over amendementen':'Advies van de Raad van State gevraagd over amendementen','advies Raad van State gevraagd over amendement':'Advies van de Raad van State gevraagd over een amendement','bekrachtigd en afgekondigd':'Bekrachtigd en afgekondigd door de Vlaamse Regering','tweede lezing in commissie gevraagd':'Tweede lezing gevraagd in de commissie','tweede lezing in plenaire vergadering gevraagd':'Tweede lezing gevraagd in de plenaire vergadering','voorstel spoedbehandeling in plenaire vergadering':'Spoedbehandeling voorgesteld','verzoek behandeling in plenaire verworpen':'Verzoek om behandeling in de plenaire vergadering verworpen','ingetrokken':'Ingetrokken','verdaagd':'Verdaagd'}
for f in sorted(files.glob('vl*.json')):
 key='D'+f.stem[2:]
 if key not in known:continue
 p=json.loads(f.read_bytes())
 def people(source,what):
  return [c for g in source.get('contacttype') or [] if g['beschrijving']==what for c in g['contact']]
 for c in people(p,'Verslaggever'):add(key,'r',[full(c),SHORT.get(n:=(c.get('fractie') or {}).get('naam',''),n),((c.get('commissie') or {}).get('titel') or '').removeprefix('Commissie voor ')])
 for c in people(p,'Bevoegde minister'):add(key,'m',full(c))
 for d in p['parlementair-initiatief']:
  link=re.search(r'id=(\d+)$',d.get('filewebpath') or '')
  who=[[full(c),SHORT.get(n:=(c.get('fractie') or {}).get('naam',''),n)] for c in people(d,'Indiener')] if d.get('volgnr')!='1' else []
  many=len(d.get('amendement') or [])
  if link and (who or many):add(key,'t',[int(link[1]),who,'',many])
 seen=set()
 for a in p['procedureverloop']:
  v=a.get('vergadering');status=a.get('status','')
  if status in SMALL:add(key,'o',[a['datum'][:10],SMALL[status]])
  if not v or v['id'] in seen or v.get('type')!='Commissie' or v.get('besloten-vergadering') or v.get('status')!='afgelopen':continue
  seen.add(v['id']);chair=v.get('voorzitter')
  sort=' / '.join(dict.fromkeys(x['agenda-lijn-type']['naam'] for x in a.get('agendalijn') or [] if x.get('agenda-lijn-type')))
  add(key,'c',[v['id'],(v.get('datumbegin') or v['datumagendering'])[:16],' / '.join(c['titel'].removeprefix('Commissie voor ') for c in v.get('commissie') or []),full(chair) if chair else '',v.get('video-youtube-id') or '',(re.search(r'id=(\d+)$',(v.get('commissiehandelingen') or {}).get('pdffilewebpath') or '') or ['',''])[1],sort])
 for l in p.get('journaallijn') or []:
  v=l.get('vergadering') or {}
  if v.get('type')!='Plenair':continue
  own=next((x for x in l.get('parlementair-initiatief') or [] if x['id']==p['id']),{})
  who=[[full(c),SHORT.get(n:=(c.get('fractie') or {}).get('naam',''),n) if c.get('fractie') else 'Minister',0,'',0] for c in people(own,'Spreker')]
  vote=(p.get('journaallijn-stemmingen') or {}).get('journaalLijn') or {}
  if l['id']!=vote.get('id'):add(key,'d',[v['id'],l['datum'][:16],v.get('video-youtube-id') or '',offset(l['datum'],v),who])
 vote=(p.get('journaallijn-stemmingen') or {}).get('journaalLijn')
 if vote:v=vote['vergadering'];info[key]['s']=[v['id'],vote['datum'][:16],v.get('video-youtube-id') or '',offset(vote['datum'],v)]
 for g in p.get('samenhang') or []:
  for x in g.get('parlementair-initiatief') or []:
   if 'D'+str(x['id']) in known and 'D'+str(x['id'])!=key:add(key,'g','D'+str(x['id']))
# De sprekerslijst van het Vlaams Parlement geldt voor het hele dossier: toon ze één keer, bij het debat en niet bij een latere stemming.
for key,x in info.items():
 if key[0]=='D' and len(x.get('d',[]))>1:
  x['d']=[d for i,d in enumerate(x['d']) if not i or d[4]!=x['d'][i-1][4] or d[0]!=x['d'][i-1][0]]
for b in laws:
 if b[0][1:] in gekozen() and (not b[2].startswith('Wets') or int(b[0][1:])<1870 and int(b[0][1:]) not in volgt):info[b[0]]['k']=1
info={k:v for k,v in sorted(info.items()) if v}
count=lambda f:sum(f in v for v in info.values())
print('Dossierpagina\'s',len(info),{f:count(f) for f in 'rmdvtcsgowfk'},'stemmingen over amendementen',sum(len(v.get('v',[])) for v in info.values()),'sprekers',sum(len(d[4]) for v in info.values() for d in v.get('d',[])))
if __name__=='__main__':put(base/'dossiers.json',json.dumps(info,ensure_ascii=False,separators=(',',':')))
