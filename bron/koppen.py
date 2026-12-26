"""Wat moet nog met de hand geschreven worden?  python koppen.py [aantal]
1. Dossiers zonder korte kop in koppen.js: toont de officiële titel en de samenvatting. Zonder kop gebruikt de site de officiële titel.
2. Korte koppen zonder vertaling in titels.txt. Zonder vertaling toont de site de Franse titel van de Kamer of anders de Nederlandse.
3. Europese stemmingen zonder korte Nederlandse titel in europa-titels.json. Zonder titel gebruikt de site de officiële titel."""
import json,re,sys
from pathlib import Path
base=Path(__file__).resolve().parent
lees=lambda n:(base/n).read_text(encoding='utf8').replace('\r','')
hoeveel=int(sys.argv[1]) if len(sys.argv)>1 else 40
laws=json.loads(lees('laws.js').split('=',1)[1].strip().rstrip(';'))
gist=json.loads(lees('samenvattingen.json'))
have={k:t.replace('\\"','"') for k,t in re.findall(r'^ ([KD]\d+):"((?:[^"\\]|\\.)*)"',lees('koppen.js'),re.M)}
todo=sorted((b for b in laws if b[0] not in have),key=lambda b:b[5],reverse=True)
print(len(todo),'van',len(laws),'dossiers zonder korte kop')
for b in todo[:hoeveel]:
 print('\n'+b[0],b[5],b[2],'·',b[4],'\n  '+b[3])
 if gist.get(b[0]):print('  > '+gist[b[0]][:600])
vertaald={x.split('\n')[0].strip() for x in re.split(r'\n\s*\n',lees('titels.txt').strip())}
kaal=[(k,t) for k,t in have.items() if t not in vertaald]
print('\n'+str(len(kaal)),'korte koppen zonder vertaling in titels.txt')
for k,t in kaal[:hoeveel]:print('  '+k,t)
eigen,europa=json.loads(lees('europa-titels.json')),json.loads(lees('europa.json'))
nieuw=[x for x in reversed(europa['stemmingen']) if str(x[0]) not in eigen]
print('\n'+str(len(nieuw)),'van',len(europa['stemmingen']),'Europese stemmingen zonder korte Nederlandse titel in europa-titels.json')
for x in nieuw[:hoeveel]:print('  "'+str(x[0])+'":',x[1][:10],x[2],'/',x[3])