"""Leest de mondelinge vragen uit de Kamerverslagen in law/ (ip###.html plenair, ic###.html commissie)."""
from pathlib import Path
import collections,re
from lxml import html
from verslag import day
files=Path(__file__).resolve().parent/'law'
LINE=re.compile(r'^(?:\d+\s+)?(?:(-)|(?:Vraag|Interpellatie|Dringende interpellatie) van)\s*(.+?) aan (.+?) over [“"„](.+)[”"]\s*\((5\d{7}[PCI])\)')
# Dezelfde regel staat er ook in het Frans, met hetzelfde nummer.
LIGNE=re.compile(r'^(?:\d+\s+)?(?:-|(?:Question|Interpellation|Interpellation urgente) de)\s*.+? à .+? sur [“"„«]\s*(.+?)\s*[”"»]\s*\((5\d{7}[PCI])\)')
FRANS={}
def text(n):return ' '.join(n.text_content().replace('\xad','').split())
def meeting(path):
 """Geeft (datum, groepen). Een groep is een lijst (vraagsteller, minister, onderwerp, nummer)."""
 s=html.fromstring(path.read_bytes().decode('cp1252','replace'))
 for x in list(s.iter('style','script')):x.drop_tree()
 found=day(text(s)[:1600])
 if not found:return None,[]
 groups=[];seen=set();fresh=True
 for p in s.iter('p','h1','h2','h3'):
  line=text(p)
  if re.match(r'^(?:\d+\s+)?Samengevoegde (?:vragen|interpellaties)|^(?:\d+\s+)?(?:Actualiteitsdebat|Gedachtewisseling)',line):fresh=True;continue
  if f:=LIGNE.match(line):FRANS.setdefault(f[2],f[1].strip())
  m=LINE.match(line)
  if not m:continue
  dash,ask,to,subject,no=m.groups()
  if no.endswith('I'):continue  # interpellaties staan niet in de vragenindex
  if no in seen:continue
  seen.add(no)
  if not dash or fresh or not groups:groups.append([])
  fresh=not dash
  groups[-1].append((ask.strip(),re.sub(r'\s*\(.*$','',to).strip(),subject.strip(),no))
 return found,groups
def rows(have=(),frans=None):
 """Rijen in het formaat van data.js, voor vergaderingen die niet in `have` zitten. `frans` krijgt de Franse titels."""
 uniq=lambda xs:list(dict.fromkeys(xs))
 names=collections.defaultdict(collections.Counter)
 plain=lambda s:re.sub(r'[\W_]','',s).lower()
 fix=lambda s:names[plain(s)].most_common(1)[0][0]  # afbreekstreepjes uit het verslag
 out=[]
 for path in sorted(files.glob('i[pc]???.html')):
  code=('P' if path.stem[1]=='p' else 'C')+path.stem[2:].lstrip('0')
  if code in have:continue
  date,groups=meeting(path)
  for i,g in enumerate(groups):
   if frans is not None:
    fr={x[2]:FRANS.get(x[3]) for x in reversed(g)}
    if all(fr.values()):frans[f'{code}-{i}']=[fr[t] for t in uniq(x[2] for x in g)]
   out.append([f'{code}-{i}',date,uniq(x[2] for x in g),uniq(x[0] for x in g),uniq(x[1] for x in g),','.join(f'Q{x[3]}' for x in g),[],None])
 for r in out:
  for n in r[3]+r[4]:names[plain(n)][n]+=1
 for r in out:r[3],r[4]=uniq(map(fix,r[3])),uniq(map(fix,r[4]))
 return out
if __name__=='__main__':
 r=rows();print(len(r),collections.Counter(x[0][0] for x in r))
