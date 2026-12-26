from pathlib import Path
import collections,datetime as dt,json,re,unicodedata,xml.etree.ElementTree as ET
from lxml import html
from opslag import put
from verslag import day
base=Path(__file__).parent
ref=base/'ref'
law=base/'law'
def node(f,enc='utf8'):return html.fromstring(f.read_bytes().decode(enc,'replace'))
def txt(n):return ' '.join(n.text_content().split())
def norm(n):return ''.join(x for x in unicodedata.normalize('NFKD',n.lower()) if x.isalnum())
def read(f):return json.loads(f.read_bytes())
import geld
finance=geld.finance()
print('Eurostat',max(finance),finance[max(finance)][:3])
members=[]
for a in node(ref/'kamer.html','cp1252').xpath('//a[contains(@href,"cvview")]'):
 name=txt(a);family,first=name.rsplit(' ',1)
 party=txt(a.xpath('ancestor::tr/td[2]')[0])
 members.append([1,first+' '+family,party,'https://www.dekamer.be/kvvcr/'+a.get('href'),'',name])
paths={norm(txt(a)):a.get('href') for a in node(ref/'vlmembers').xpath('//a[contains(@href,"/nl/vlaamse-volksvertegenwoordigers-het-vlaams-parlement/")]')}
for person in ET.parse(ref/'vl.json').getroot():
 name=person.findtext('voornaam')+' '+person.findtext('naam')
 members.append([2,name,person.findtext('fractie/naam','Onafhankelijk'),'https://www.vlaamsparlement.be'+paths.get(norm(name),'/nl/vlaamse-volksvertegenwoordigers-in-het-Vlaams-Parlement'),person.findtext('kieskring','').replace('Kieskring ',''),name])
print(len(members),[m[1] for m in members if m[1].find('Ã')>=0 or (m[0]==2 and norm(m[1]) not in paths)])
byname={(m[0],norm(m[5])):i for i,m in enumerate(members)}
assert len(byname)==len(members)
laws=json.loads((base/'laws.js').read_text(encoding='utf8')[11:-2])
fed={}
pldates={}
for f in law.glob('ip???.html'):
 s=node(f,'cp1252')
 text=txt(s.find('body')).split('(function(){var f5')[0]
 date=day(text[:1400])
 if date:pldates[f.stem[2:]]=date
 for part in re.split(r'Naamstemming\s*-\s*Vote nominatif\s*:\s*',text,flags=re.I)[1:]:
  m=re.match(r'(\d+)\s+Ja\s+(\d+) Oui (.*?)Nee\s+(\d+) Non (.*?)Onthoudingen\s+(\d+) Abstentions\s*(.*)',part)
  if not m:continue
  groups=[[n.strip() for n in m[j].split(',') if n.strip()] if int(m[j-1]) else [] for j in (3,5,7)]
  if all(len(g)==int(m[2+2*j]) for j,g in enumerate(groups)):fed[f.stem[2:],m[1]]=groups
ballots={}
for key,level,kind,subject,no,start,authors,events,url,*more in laws:
 for index,e in enumerate(events):
  if e[1]!='Plenair' or not e[4]:continue
  if level==1:
   table=fed.get((e[5].split('/ip')[-1][:3],re.search(r'\d+',e[6])[0]))
   if not table:continue
   tables=[table]
  else:
   s=node(law/f'web{key[1:]}.html')
   tables=[[[txt(li.xpath('./a')[0]) if li.xpath('./a') else txt(li).split(' (')[0] for li in block.xpath('.//*[@class="voting--voted-'+cl+'"]//li')] for cl in ('yes','no','abstinence')] for block in s.xpath('//*[@class="voting"]')]
  if [list(map(len,t)) for t in tables]!=[x[1:] for x in e[4]]:continue
  groups=[]
  for t in tables:
   line=['-']*len(members)
   for j,names in enumerate(t):
    for name in names:
     mi=byname.get((level,norm(name)))
     if mi is not None:
      assert line[mi]=='-'
      line[mi]='JNO'[j]
   groups.append(''.join(line).strip('\n'))
  ballots['S'+key+'-'+str(index)]=groups
print('naamstemmingen',collections.Counter(k[1] for k in ballots))
meetings=[]
for f in sorted((base/'cache').glob('*.json')):
 for rec in read(f)['items']:
  v=rec['vergadering']
  if v.get('besloten-vergadering') or v.get('status')!='afgelopen':continue
  plen=v['type']=='Plenair'
  name='Plenaire vergadering' if plen else ' / '.join(c['titel'].removeprefix('Commissie voor ') for c in v['commissie']) or 'Commissievergadering'
  agenda=[re.sub('<[^>]+>','',a) for a in v.get('omschrijving-kort',[]) if a]
  keys=[('V' if plen else 'U')+str(j['id']) for j in v.get('journaallijn',[]) if j.get('vrageninterpellatie')]
  documents=list(dict.fromkeys('D'+str(p['id']) for l in [*v.get('journaallijn',[]),*[l for a in v.get('agenda-item',[]) for l in a['agenda-lijn']]] for p in l.get('parlementair-initiatief',[])))
  meetings.append([v['id'],(v.get('datumbegin') or v['datumagendering'])[:16],int(plen),name,agenda,keys,documents])
print('VL',len(meetings))
lijst=dt.date.fromtimestamp(min((ref/n).stat().st_mtime for n in ('kamer.html','vl.json')))
data=dict(ledenlijst=str(lijst),finance=finance,members=members,ballots=ballots,meetings=meetings,pldates=pldates)
put(base/'indexdata.js','const indexData='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+';\n')

