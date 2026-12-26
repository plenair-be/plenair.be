"""Houdt de site actueel.
  python ververs.py --kort   lichte controle, voor elk half uur: een deel van de dossiers per beurt
  python ververs.py          volledige ronde: alle lopende dossiers (kan een kwartier duren)
Alleen als er iets veranderd is, wordt de site opnieuw gebouwd. Mislukt er iets, dan blijft de vorige versie staan.
Wordt een beurt afgebroken (pc uit, afgemeld), dan zet de volgende beurt de oude gegevens terug en maakt ze het werk af."""
from pathlib import Path
import datetime as dt,hashlib,json,os,re,subprocess,sys,time,traceback
base=Path(__file__).resolve().parent
out=base.parent/'uit'
law,cache,europa,backup=base/'law',base/'cache',base/'ep',base/'vorige'
sys.path[:0]=[str(base),str(base/'libs')]
os.chdir(base)
short='--kort' in sys.argv
log=base/'ververs.log'
quiet=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0
env={**os.environ,'PYTHONPATH':str(base/'libs'),'PYTHONUTF8':'1'}
DATA=('data.js','laws.js','indexdata.js','commissies.json','samenvattingen.json','samenvattingen-fr.json','vragen-fr.json','dossiers.json','europa.json','snapshot.txt')
store=base/'stand.json'
state=json.loads(store.read_text(encoding='utf8')) if store.exists() else {}
state.setdefault('files',{})
import net
from opslag import put
now=dt.datetime.now().astimezone()
news=[];errors=[];checked=set()
# bezig.json bestaat alleen tijdens een beurt en noemt elk bronbestand dat al vervangen is. De oude inhoud staat in vorige/bron.
journal,hold=base/'bezig.json',backup/'bron'
touched={}
def replace(path,data):
 name=path.relative_to(base).as_posix()
 if name not in touched:
  old=path.exists()
  if old:put(hold/path.name,path.read_bytes())
  touched[name]=old;put(journal,json.dumps(touched))
 put(path,data)
def begin():
 """Geeft True als de vorige beurt afgebroken werd: dan eerst de gegevens van voor die beurt terug."""
 hold.mkdir(parents=True,exist_ok=True)
 for folder in (base,base/'ref',law,cache,europa,out,backup,hold):
  for p in folder.glob('*.tmp'):p.unlink(missing_ok=True)
 broken=journal.exists()
 if broken:
  touched.update(json.loads(journal.read_text(encoding='utf8')))
  restore()
 else:
  for n in DATA:put(backup/n,(base/n).read_bytes())
  put(journal,'{}')
 return broken
def restore():
 for n in DATA:
  if (backup/n).exists():put(base/n,(backup/n).read_bytes())
def rollback():
 """Alles terug zoals voor de beurt, ook de opgehaalde bronbestanden."""
 for name,old in touched.items():
  if old:put(base/name,(hold/Path(name).name).read_bytes())
  else:(base/name).unlink(missing_ok=True)
 restore()
def finish():
 journal.unlink(missing_ok=True)
 for p in hold.glob('*'):p.unlink()
def say(*a):
 line=dt.datetime.now().strftime('%d/%m %H:%M:%S ')+' '.join(map(str,a))
 if sys.stdout:print(line,flush=True)
 with log.open('a',encoding='utf8') as f:f.write(line+'\n')
def run(cmd,**more):
 r=subprocess.run(cmd,cwd=base,env={**env,**more},capture_output=True,text=True,encoding='utf8',errors='replace',creationflags=quiet,timeout=900)
 if r.returncode:raise RuntimeError(f'{Path(cmd[1]).name} mislukt: '+(r.stdout+r.stderr)[-900:])
 return r.stdout
def py(*a):return run([sys.executable.replace('pythonw.exe','python.exe'),*a])
def ballot(data):
 """Alleen de stemtabel telt: de rest van een webfiche verschilt bij elk bezoek."""
 from lxml import html
 return [' '.join(x.text_content().split()) for x in html.fromstring(data.decode('utf8','replace')).xpath('//*[@class="voting"]')]
def take(url,path,valid,same=None,headers={},slim=None,timeout=60):
 """Haalt één bestand op als het nieuw of veranderd is. Geeft True bij nieuws. slim verkleint het antwoord eerst."""
 key=path.name
 known=state['files'].setdefault(key,{})
 status,data,head=net.changed(url,path,known,headers,timeout)
 checked.add(key);known['check']=time.time()
 if status!=200:return False
 if slim:data=slim(data)
 if not valid(data):raise ValueError('onverwachte inhoud: '+url)
 for k,h in (('etag','ETag'),('mod','Last-Modified')):
  if head.get(h):known[k]=head[h]
 old=path.read_bytes() if path.exists() else None
 if old is not None and (same(old)==same(data) if same else old==data):return False
 replace(path,data)
 news.append(key);return True
class Offline(Exception):pass
def attempt(*a,**k):
 try:return take(*a,**k)
 except net.Refused:raise
 except Exception as e:
  errors.append(f'{a[1].name}: {e}')
  if len(errors)>2 and not checked:raise Offline
  return False
def oldest(paths,amount):
 """De bestanden die het langst niet nagekeken zijn, zodat alles om de beurt komt."""
 paths=sorted(paths,key=lambda p:state['files'].get(p.name,{}).get('check',0))
 return paths[:amount] if short else paths
def due(items,amount,running=True):
 """Uit (bestand, aantal uren) wat opnieuw aan de beurt is, wat het langst over tijd is eerst. Een volledige ronde neemt alles wat nog loopt."""
 seen=lambda p:state['files'].get(p.name,{}).get('check') or (p.stat().st_mtime if p.exists() else 0)
 order=sorted((seen(p)+hours*3600,p.name,p,hours) for p,hours in items)
 if short or not running:return [p for at,_,p,hours in order if at<=time.time()][:amount]
 return [p for at,_,p,hours in order if at<=time.time() or hours<WEEK]
def bills():return json.loads((base/'laws.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
WEEK=168
def rhythm(level):
 """Elk dossier met het aantal uren tot de volgende controle: 4 als het de laatste drie weken bewoog, 12 als het stilligt, een week als het af is.
 Stilliggen is niet af: de helft van de aangenomen teksten staat pas na meer dan drie weken in het Staatsblad."""
 since=(dt.date.today()-dt.timedelta(days=21)).isoformat()
 for key,lev,kind,subject,no,start,authors,events,url,docs,words,paper in bills():
  if lev!=level:continue
  last=events[-1] if events else [start,'','','']
  done=paper or last[3]=='Zonder voorwerp' or last[1]=='Plenair' and last[3]=='Verworpen'
  yield key[1:],4 if last[0]>=since else WEEK if done else 12
def flemish():
 is_json=lambda field:lambda b:field in json.loads(b)
 accept={'Accept':'application/json'}
 today=dt.date.today();this=today.year*12+today.month-1
 for n in range(this,2024*12+7,-1):
  y,m=divmod(n,12)
  for t in ('plen','comm'):
   p=cache/f'{y}-{m+1:02}-{t}.json'
   if p.exists() and this-n>(0 if short and today.day>10 else 1):continue
   attempt(f'https://ws.vlpar.be/e/opendata/verg/volledig/zoek?year={y}&month={m+1}&type={t}',p,is_json('items'),headers=accept)
 import sources
 ids=list(dict.fromkeys(str(p['id']) for v,p in sources.agendas()))
 todo=[law/f'vl{i}.json' for i in ids if not (law/f'vl{i}.json').exists()][:40]
 todo+=due([(law/f'vl{i}.json',hours) for i,hours in rhythm(2) if law/f'vl{i}.json' not in todo],8)
 for p in todo:
  i=p.stem[2:]
  attempt(f'https://ws.vlpar.be/e/opendata/pi/{i}',p,is_json('procedureverloop'),headers=accept)
  if p.exists() and re.search(rb'(aangenomen|verworpen) in plenaire vergadering',p.read_bytes()):
   attempt(f'https://www.vlaamsparlement.be/nl/parlementaire-documenten/parlementaire-initiatieven/{i}',law/f'web{i}.html',lambda b:len(b)>5000,ballot)
def chamber():
 from sources import EERSTE
 report=lambda b:len(b)>5000
 number=lambda kind:sorted(int(p.stem[2:]) for p in law.glob(kind+'???.html'))
 def reports(kind,nums):
  folder='PCRI' if kind=='ip' else 'CCRI'
  return [n for n in nums if attempt(f'https://www.dekamer.be/doc/{folder}/html/56/{kind}{n:03}x.html',law/f'{kind}{n:03}.html',report)]
 have=number('ip');top=have[-1]
 # Nieuwe plenaire verslagen, en de laatste twee opnieuw: die verschijnen eerst voorlopig.
 # De definitieve versie volgt na enkele maanden, soms met verbeterde stemcijfers. Daarom komen de oudere elke week eens terug.
 older=due([(law/f'ip{n:03}.html',WEEK) for n in have[:-2]],1)
 fresh=reports('ip',range(top+1,top+(3 if short else 9)))+reports('ip',have[-2:]+[int(p.stem[2:]) for p in older])
 have=set(number('ic'));top=max(have)
 gaps=[law/f'ic{n:03}.html' for n in range(max(474,top-60),top+13) if n not in have]
 reports('ic',[int(p.stem[2:]) for p in oldest(gaps,6)])
 card=lambda n:law/f'56K{n:04}.html'
 fiche=lambda p:attempt(f'https://www.dekamer.be/flwb/html/56/N/{p.name}',p,lambda b:b'56K' in b and len(b)>2000)
 known=[int(p.stem[3:]) for p in law.glob('56K????.html')]
 # Dossiers waarover in een nieuw verslag gestemd werd eerst, dan nieuwe nummers, dan de lopende dossiers.
 named=[]
 if fresh:
  from lxml import html
  for n in fresh:
   if n<EERSTE:continue
   for p in html.fromstring((law/f'ip{n:03}.html').read_bytes().decode('cp1252','replace')).xpath('//p'):
    line=' '.join(p.text_content().split())
    if re.search('wetsvoorstel|wetsontwerp',line,re.I):named+=[int(x) for x in re.findall(r'\((\d{1,4})/\d[^)]*\)',line) if 0<int(x)<max(known)+60]
 named=list(dict.fromkeys(named))
 new=[card(n) for n in range(max(known)+1,max(known)+16) if n not in named]
 rest=[(card(int(i)),hours) for i,hours in rhythm(1) if int(i) not in named]
 for p in [*map(card,named),*oldest(new,3),*due(rest,12)]:fiche(p)
def europe():
 """Europees Parlement. ep.py weet welke bestanden nodig zijn en hoe vaak ze veranderen.
 Een nieuwe zittingsdag of stemming maakt weer andere bestanden nodig, dus kijken we tot drie keer.
 Antwoordt de bron traag of fout, dan stoppen we op tijd: een beurt mag nooit op Europa blijven wachten."""
 import ep
 europa.mkdir(exist_ok=True)
 left,done,failed,stop=12 if short else 300,set(),len(errors),time.time()+(240 if short else 2400)
 def whole(b,p):
  # Een antwoord dat plots veel korter is, is meestal een storing bij de bron. Twee keer hetzelfde korte antwoord klopt wel.
  if not p.exists() or len(b)>=p.stat().st_size*.6:return True
  known,mark=state['files'][p.name],hashlib.sha1(b).hexdigest()
  if known.get('kort')==mark:return True
  known['kort']=mark;return False
 for _ in range(3):
  need={europa/(name+'.json'):(url,slim,hours) for name,url,slim,hours in ep.wanted()}
  todo=due([(p,x[2]) for p,x in need.items() if p not in done],left,False)
  if not todo:break
  for p in todo:
   if len(errors)-failed>2 or time.time()>stop:return
   url,slim,hours=need[p];before=len(errors)
   attempt(url,p,lambda b:whole(b,p),headers={'Accept':'application/ld+json'},slim=slim,timeout=60 if short else 180)
   if len(errors)>before:state['files'].setdefault(p.name,{})['check']=time.time()-hours*3600+2*3600  # over twee uur opnieuw
   done.add(p);left-=1
  if left<1:break
def money():
 """Begrotingscijfers van Eurostat, een keer per week. Het hoofdbestand komt laatst: een nieuw jaar telt pas als de andere cijfers er ook zijn."""
 import geld
 week=due([(geld.ref/n,WEEK) for n in geld.BRON],9,False)
 for n in ('volk.json','bbp.json','debt.json','tax.json','expense.json','eu.json'):
  p=geld.ref/n
  if p not in week:continue
  before=len(errors)
  attempt(geld.API+geld.BRON[n],p,lambda b:geld.geldig(n,b),lambda b:[json.loads(b)[k] for k in ('value','dimension')])
  if len(errors)>before:state['files'].setdefault(n,{})['check']=time.time()-(WEEK-24)*3600  # morgen opnieuw
def european():
 e=json.loads((base/'europa.json').read_text(encoding='utf8'))
 return {'Europese stemmingen':len(e['stemmingen']),'Europese dossiers':len(e['procs']),'Europese debatten':len(e['debatten']),'Belgische leden':len(e['leden'])}
def rebuild_europe():
 """Europa apart verwerken: loopt daar iets mis, dan gaan de Kamer en het Vlaams Parlement gewoon door."""
 before=european()
 try:
  py('europa.py');after=european()
  lost=missing(before,after)
  if lost:raise RuntimeError(f'te veel gegevens verdwenen: {lost}')
 except Exception as e:
  for name,old in touched.items():
   if not name.startswith('ep/'):continue
   if old:put(base/name,(hold/Path(name).name).read_bytes())
   else:(base/name).unlink(missing_ok=True)
   state['files'].pop(Path(name).name,None)
  put(base/'europa.json',(backup/'europa.json').read_bytes())
  state['pauze-europa']=time.time()+6*3600
  say('let op: Europa blijft zoals het was, volgende poging over 6 uur:',str(e)[-400:])
def missing(before,after):
 """Gegevens verdwijnen zelden: een duidelijke daling wijst op een fout in de bron of de verwerking."""
 return {k:(before[k],after[k]) for k in after if after[k]<before[k]-max(2,before[k]*.01)}
def counts():
 read=lambda n:json.loads((base/n).read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
 rows,laws,index=read('data.js'),read('laws.js'),read('indexdata.js')
 r={'vragen '+k:sum(x[0][0]==k for x in rows) for k in 'PCVU'}
 extra=lambda n:len(json.loads((base/n).read_text(encoding='utf8')))
 r.update({'dossierpagina’s':extra('dossiers.json'),'Franse vragen':extra('vragen-fr.json'),**european()})
 r.update(dossiers=len(laws),beslissingen=sum(e[3] in ('Aangenomen','Verworpen') for b in laws for e in b[7]),stemmingen=len(index['ballots']),leden=len(index['members']),zittingen=len(index['meetings']),begrotingsjaren=len(index['finance']))
 return r
def digest():return hashlib.sha1(b''.join((base/n).read_bytes() for n in DATA[:-1])).hexdigest()
def rebuild(broken=False):
 """Verwerkt de nieuwe bestanden en controleert het resultaat. Geeft True als de site veranderde."""
 before,mark=counts(),digest()
 eu=[n for n in news if (europa/n).exists()]
 if broken or len(eu)<len(news):
  py('laws.py');py('sources.py','reports');py('samenvatting.py',*(['--max','4'] if short else []))
  if any(not (law/(p.name.split('.')[0]+'.text')).exists() for p in law.glob('*.url.txt')):py('extract.py');py('laws.py')
  py('indexdata.py');py('build.py','--data')
  py('kamer_commissies.py',*(['--lokaal'] if short else []))
  py('dossiers.py')
 if broken or eu:rebuild_europe()
 if digest()==mark:return False
 after=counts();lost=missing(before,after)
 if lost:raise RuntimeError(f'te veel gegevens verdwenen: {lost}')
 say('verschil',{k:after[k]-before[k] for k in after if after[k]!=before[k]} or 'inhoud van bestaande dossiers')
 return True
def publish():
 """Zet de site online als upload.xml bestaat (zie upload-instellen.ps1)."""
 if not (base/'upload.xml').exists():return
 cmd=['powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',str(base/'upload.ps1')]
 if not state.get('online'):cmd.append('-Alles')
 say(run(cmd).strip());state['online']=True
def main():
 say('start',"korte controle" if short else 'volledige ronde')
 if editing():say('de opmaak is in bewerking en nog niet gebouwd: deze beurt wacht');return 0
 broken=begin()
 if broken:say('de vorige beurt werd afgebroken: die wordt nu afgewerkt')
 memory=json.dumps(state)
 for part,pause,name in ((flemish,'pauze-vlaams','het Vlaams Parlement'),(chamber,'pause','de Kamer'),(europe,'pauze-europa','het Europees Parlement'),(money,'pauze-geld','Eurostat')):
  if time.time()<state.get(pause,0):say(name,'weigerde eerder: even niet bevragen');continue
  try:part();state.pop(pause,None)
  except net.Refused as e:
   state[pause]=time.time()+6*3600;errors.append(f'geweigerd ({e}), volgende poging over 6 uur')
  except Offline:say('geen verbinding');break
 say(len(checked),'bestanden nagekeken, nieuw of veranderd:',', '.join(news) or 'niets')
 for e in errors[:6]:say('let op:',e)
 if len(errors)>6:say('let op: nog',len(errors)-6,'fouten')
 changed=False
 if news or broken:
  try:
   changed=rebuild(broken)
   if changed:
    py('build.py','--html','--proef')
    run(['node','test.js'],PLENAIR_PROEF='1')
    py('build.py','--html')
    state['online']=False  # tot de nieuwe versie ook echt online staat
  except Exception:
   rollback();finish()
   state.clear();state.update(json.loads(memory))
   put(store,json.dumps(state))
   raise
 put(store,json.dumps(state));finish()
 # Alleen melden dat er gecontroleerd is als de Kamer en het Vlaams Parlement ook antwoordden. Bij Europa staat de datum van de gegevens zelf op de pagina.
 if len(errors)<=len(checked) and not {'pause','pauze-vlaams'}&set(state):py('build.py','--versie')
 say('site vernieuwd' if changed else 'site ongewijzigd')
 try:publish();put(store,json.dumps(state))
 except Exception as e:state['online']=False;put(store,json.dumps(state));say('uploaden mislukt:',str(e)[-400:]);return 1
 return 0
def editing():
 """Wie aan de opmaak werkt, bouwt daarna zelf. Tot dan wachten we, maar nooit langer dan drie uur."""
 from build_code import current,approved,changed_at
 return current()!=approved() and time.time()-changed_at()<3*3600
lock=base/'ververs.lock'
def claim():
 """Een slot van Windows zelf: het komt vanzelf vrij als het proces stopt, ook bij afsluiten."""
 f=os.open(lock,os.O_RDWR|os.O_CREAT)
 try:
  if os.name=='nt':
   import msvcrt
   os.lseek(f,4096,0);msvcrt.locking(f,msvcrt.LK_NBLCK,1)
  else:
   import fcntl
   fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB)
 except OSError:os.close(f);return None
 os.lseek(f,0,0);os.write(f,f'{os.getpid():<8}'.encode());return f
if __name__=='__main__':
 if '--taak' in sys.argv and not 7<=now.hour<23:sys.exit()
 if log.exists() and log.stat().st_size>400_000:log.write_text(log.read_text(encoding='utf8')[-150_000:],encoding='utf8')
 held=claim()
 if held is None:say('er loopt al een controle');sys.exit()
 code=1
 try:code=main()
 except Exception as e:
  say('MISLUKT, vorige versie blijft staan:',e)
  with log.open('a',encoding='utf8') as f:traceback.print_exc(file=f)
 finally:os.close(held);lock.unlink(missing_ok=True)
 sys.exit(code)
