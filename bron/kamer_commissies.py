"""Zoekt bij elke commissievergadering van de Kamer de naam van de commissie en bewaart die in commissies.json.
Verslagen die al in law/ staan worden lokaal gelezen. Van de andere wordt alleen het begin opgehaald."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import html,json,re,sys
import net
from opslag import put
from kamer_fetch import files
base=Path(__file__).resolve().parent
store=base/'commissies.json'
HEAD=re.compile(r"\b((?:Verenigde |Bijzondere |Tijdelijke |Gemengde )?(?:Sub)?commissies? (?:voor|van|belast|inzake).{3,320}?)\s+(?:Sous-)?(?:Commissions?|Comité) (?:de |d['’]|du |des |pour |réunie|spéciale|temporaire|mixte|chargée)",re.I)
def plain(raw):
 t=raw.decode('cp1252','replace')
 t=re.sub(r'<(style|script|xml)\b.*?</\1>|<!--.*?-->',' ',t,flags=re.S|re.I)
 t=re.sub(r'<(?:style|script|!--).*$|<[^>]*$','',t,flags=re.S|re.I)
 return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',t)).replace('\xad','').split())
def name(raw):
 m=HEAD.search(plain(raw)[:4000])
 return m and m[1].strip(' ,;')
def fetch(n):
 local=files/f'ic{n:03}.html'
 if local.exists():return name(local.read_bytes())
 if '--lokaal' in sys.argv:return None
 def begin(f):
  data=b''
  while len(data)<900_000 and (part:=f.read(32768)):
   data+=part
   if net.rejected(data) or name(data):break
  return data
 try:return name(net.get(f'https://www.dekamer.be/doc/CCRI/html/56/ic{n:03}x.html',read=begin)[1])
 except OSError:return None
def tidy(t):
 """'Commissie voor Justitie' wordt 'Justitie'. Gezamenlijke vergaderingen krijgen ' / ' tussen de namen."""
 t=re.sub(r'\s+Réunion commune.*$','',t)
 parts=re.split(r'\s*,?\s*(?:\ben\s+)?(?:\bvan\s+)?(?:\bde\s+)?\b(?:verenigde\s+)?commissies?\s+(?:voor|van)\s+(?:de\s+|het\s+)?',t,flags=re.I)
 return ' / '.join(x[0].upper()+x[1:].lower() for x in (p.strip(' ,;') for p in parts) if x)
def main():
 known=json.loads(store.read_text(encoding='utf8')) if store.exists() else {}
 rows=json.loads((base/'data.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
 need={int(r[0][1:].split('-')[0]) for r in rows if r[0][0]=='C'}|{int(p.stem[2:]) for p in files.glob('ic???.html')}
 todo=sorted(n for n in need if str(n) not in known)
 with ThreadPoolExecutor(4) as pool:
  for n,v in zip(todo,pool.map(fetch,todo)):
   if v:known[str(n)]=tidy(v)
 put(store,json.dumps(dict(sorted(known.items(),key=lambda x:int(x[0]))),ensure_ascii=False,indent=0))
 print(len(known),'commissievergaderingen met naam, zonder naam:',[n for n in sorted(need) if str(n) not in known])
if __name__=='__main__':main()
