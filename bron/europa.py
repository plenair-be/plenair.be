"""Maakt europa.json uit de bewaarde antwoorden van het Europees Parlement (map ep, zie ep.py).
  python europa.py            bouwt europa.json opnieuw op
De korte Nederlandse titels staan in europa-titels.json, per stemnummer. Staat er geen, dan gebruiken we de officiële Nederlandse titel."""
from pathlib import Path
import collections,datetime as dt,json,re
import ep
from opslag import put
base=Path(__file__).resolve().parent
uit=base/'europa.json'
FRACTIES=['The Left','Greens/EFA','S&D','EPP','Renew','ECR','PfE','ESN','Non-attached']
GROEP={'PPE':'EPP','S&D':'S&D','Renew':'Renew','ECR':'ECR','PfE':'PfE','Verts/ALE':'Greens/EFA','The Left':'The Left','ESN':'ESN','NI':'Non-attached'}
# Belgische partij bij een nieuw lid: zoals het Europees Parlement ze schrijft, en zoals wij ze schrijven.
PARTIJ=[('n-va|nieuw-vlaamse','N-VA'),('vlaams belang','Vlaams Belang'),('vooruit','Vooruit'),('cd&v|christen-democratisch','cd&v'),('christlich','CSP'),('groen','Groen'),('ecolo','Ecolo'),('ptb|pvda|travail','PVDA-PTB'),
 ('parti socialiste','PS'),('mouvement réformateur','MR'),('engagés','Les Engagés'),('anders|open vld|vlaamse liberalen','Anders.'),('indépendant|onafhankelijk|independent','Onafhankelijke')]
# Twee bezwaren waar de bron geen procedure bij vermeldt.
LABEL={198175:'2026/2839(RPS)',198176:'2026/2821(RPS)'}
norm=lambda s:' '.join(s.replace('\xad','').replace('–','-').replace('−','-').split())
def titel(n):
 """De officiële korte titel, zonder de sterretjes die de procedure aanduiden."""
 return {t:re.sub(r'\s*\*+\s*[Il1]{0,3}\s*$','',s).strip() for t,s in n.items()}
def doc(v,punt):
 m=re.match(r'((?:RC-)?[ABC]\d+-\d+/\d{4})',norm(v['l'].get('en','')))
 if m:return m[1]
 for d in (punt or {}).get('d',[]):
  m=re.fullmatch(r'([ABC])-(\d+)-(\d{4})-(\d+)',d)
  if m:return f'{m[1]}{m[2]}-{m[4]}/{m[3]}'
 return ''
def amendement(v):
 """'55', '1=11' (dezelfde tekst twee keer ingediend) of '2-15, 17', met /2 voor een stuk dat apart in stemming kwam."""
 l=norm(v['l'].get('en',''));m=re.match(r'.*- am\.? ?(\d.*)$',l,re.I);deel=re.search(r'/(\d+)$',l)
 nrs=re.sub(r'/(?:\d+|rev).*$','',m[1],flags=re.I) if m else ''
 nrs=re.sub(r'\s*(?:CP|PC)[A-Z]*','',nrs);nrs=re.sub(r'(?<=\d)[A-Z]+','',nrs);nrs=re.sub(r'=\s*(?=\d)','=',nrs).strip(' =,')
 return nrs,int(deel[1]) if deel else 0
def zomertijd(d):
 """Van de laatste zondag van maart tot de laatste zondag van oktober."""
 zondag=lambda m:max(x for x in (dt.date(int(d[:4]),m,n) for n in range(25,32)) if x.weekday()==6)
 return zondag(3)<=dt.date.fromisoformat(d)<zondag(10)
def uurfout(d,stemmen):
 """Hoeveel uur de bron ernaast zit. In de zomertijd geeft ze stemmingen een uur te laat; de stemblokken op de agenda tonen het echte uur."""
 blok=[[dt.datetime.fromisoformat(t) for t in x[:2]] for x in ep.read('agenda-'+d) or [] if x[2]=='V' and x[1]];n=collections.Counter();minuut=dt.timedelta(minutes=1)
 for v in stemmen:
  t=dt.datetime.fromisoformat(v['t'])
  for u in (0,1):n[u]+=any(a-minuut<=t-dt.timedelta(hours=u)<=z+minuut for a,z in blok)
 return int(n[1]>n[0]) if n[0]!=n[1] else int(zomertijd(d))
def bouw():
 oud=json.loads(uit.read_text(encoding='utf8')) if uit.exists() else {'leden':[]}
 eigen=json.loads((base/'europa-titels.json').read_text(encoding='utf8'))
 dagen=sorted(d for d in ep.dagen() if ep.read('stem-'+d))
 lijsten={d:{x[0]:x for x in ep.read('leden-'+d) or []} for d in dagen}
 vandaag=lijsten[max(d for d in dagen if lijsten[d])]
 # ---- Belgische leden: de volgorde ligt vast, want de stemmen verwijzen ernaar. Nieuwe leden komen achteraan.
 leden=[x[:4] for x in oud['leden']];nr={x[0]:i for i,x in enumerate(leden)}
 for d in dagen:
  for x in lijsten[d].values():
   if x[2]=='BE' and x[0] not in nr:nr[x[0]]=len(leden);leden.append([x[0],x[1],partij(x[0]),GROEP.get(x[3],'Non-attached')])
 for x in leden:
  er=[d for d in dagen if x[0] in lijsten[d]]
  if x[0] in vandaag:x[3]=GROEP.get(vandaag[x[0]][3],'Non-attached')
  # sinds en tot: alleen als iemand in de loop van de getoonde periode aankwam of vertrok
  x+=[er[0] if er and er[0]!=dagen[0] else '','' if x[0] in vandaag else er[-1] if er else dagen[0]]
 # ---- Stemmingen
 plaatsen={};stemmen=[];bijproc=collections.defaultdict(list)
 def plaats(v):
  r={t:norm(v['r'].get(t,'')).replace(' - ',' – ') for t in ep.TALEN};k=tuple(r[t] or r['en'] for t in ep.TALEN)
  return plaatsen.setdefault(k,len(plaatsen))
 def belgen(v,d):
  s=['-' if x[0] in lijsten[d] else '.' for x in leden]
  for c in 'JNO':
   for p in v[c]:
    if p in nr:s[nr[p]]=c
  return ''.join(s)
 for d in dagen:
  punten={p['i']:p for p in ep.read('punt-'+d) or []};los=collections.defaultdict(list);groot=[];alle=ep.read('stem-'+d);uur=dt.timedelta(hours=uurfout(d,alle))
  for v in alle:
   v['t']=str(dt.datetime.fromisoformat(v['t'])-uur)
   (groot.append(v) if ep.hoofd(v) else [los[q].append(v) for q in v['p']])
  laatste={q:v['i'] for v in groot for q in v['p']}  # de wijzigingen horen bij de laatste hoofdstemming van dat punt
  for v in groot:
   punt=next((punten[q] for q in v['p'] if q in punten),None);t=titel(punt['n']) if punt else {}
   per={g:[0,0,0,0] for g in FRACTIES};stem=set()
   for i,c in enumerate('JNO'):
    for p in v[c]:
     stem.add(p)
     if p in lijsten[d]:per[GROEP.get(lijsten[d][p][3],'Non-attached')][i]+=1
   for p,x in lijsten[d].items():
    if p not in stem:per[GROEP.get(x[3],'Non-attached')][3]+=1
   procs=ep.procs_van(v,punten);info=[(p,ep.read('proc-'+p) or {}) for p in procs]
   p,x=next((q for q in info if q[1]),info[0] if info else ('',{}))
   label=x.get('l','') or ((re.search(r'\d{4}/\d{4}[A-Z]?\([A-Z]{3}\)',punt['l'].get('en','')) or [''])[0] if punt else '') or LABEL.get(v['i'],'')
   soort=ep.hoofd(v)
   if soort=='Besluit van het Parlement' and 'resolution' in v['l'].get('en','').lower():soort='Resolutie'
   delen=[]
   for q in v['p']:
    if laatste.get(q)!=v['i']:continue
    for y in los[q]:
     a,stuk=amendement(y);delen.append([plaats(y),a+(f'/{stuk}' if stuk else ''),*y['c'],int(y['o']=='ADOPTED'),belgen(y,d)])
   en=t.get('en','');nl=eigen.get(str(v['i'])) or t.get('nl') or en or v['l'].get('nl','')
   rij=[v['i'],v['t'],nl,en,doc(v,punt),label,x.get('t') or (re.search(r'\((\w+)\)',label) or ['',''])[1],soort,int(v['o']=='ADOPTED'),*v['c'],sum(n[3] for n in per.values()),belgen(v,d),[per[g] for g in FRACTIES],p,t.get('fr',''),t.get('de',''),delen]
   stemmen.append(rij)
   if p:bijproc[p].append(rij)
 stemmen.sort(key=lambda x:(x[1],x[0]))
 r={'stand':dagen[-1],'aantal':len(vandaag),'leden':leden,'fracties':FRACTIES,'grootte':[sum(GROEP.get(x[3])==g for x in vandaag.values()) for g in FRACTIES],'stemmingen':stemmen,'plaatsen':[list(k) for k in plaatsen]}
 wat,plek=werk(leden,dagen,bijproc);r.update(wat)
 r.update(procedures(bijproc,nr,lijsten,plek,r['organen']))
 r['zittingen']=[z[1:] for y in range(ep.START,dt.date.today().year+2) for z in ep.read(f'zittingen-{y}') or []]
 return r
def partij(i):
 """De Belgische partij van een nieuw lid, uit zijn lidmaatschap bij het Europees Parlement."""
 for soort,o,rol,_ in (ep.read(f'lid-{i}') or {}).get('m',[]):
  if soort!='NATIONAL_POLITICAL_GROUP':continue
  x=ep.read('orgaan-'+o) or {};n=' '.join([*x.get('n',{}).values(),*x.get('k',{}).values(),str(x.get('c',''))]).lower()
  for p,naam in PARTIJ:
   if re.search(p,n):return naam
 return 'Onafhankelijke'
# ---- Het verloop van elke procedure, teruggebracht tot de stappen die een lezer iets zeggen.
STAP={'REFERRAL':'ref','COMMITTEE_TABLING_REPORT':'pr','COMMITTEE_ADOPTING_OPINION':'op','COMMITTEE_ADOPTING_REPORT':'cr','PLENARY_DEBATE':'de','PLENARY_AMEND':'pa','PLENARY_REFER_COMMITTEE_INTERINSTITUTIONAL_NEGOTIATIONS':'pn',
 'PLENARY_ENDORSE_COMMITTEE_INTERINSTITUTIONAL_NEGOTIATIONS':'pe','INTERINSTITUTIONAL_NEGOTIATION':'tr','COMMITTEE_APPROVE_PROVISIONAL_AGREEMENT':'ag','PLENARY_ADOPT_POSITION':'pp','PLENARY_DECISION':'pd','SIGNATURE':'si','PUBLICATION_OFFICIAL_JOURNAL':'oj','PROCEDURE_LAPSED_OR_WITHDRAWN':'la',
 'PLENARY_AMEND_PROPOSAL':'pa','PLENARY_REFER_COMMITTEE_RECONSIDERATION':'rc','PLENARY_AMEND_COUNCIL_POSITION':'p2','PLENARY_APPROVE_COUNCIL_POSITION':'pc','PLENARY_ADOPT_JOINT_TEXT':'pj'}
ROL={'RAPPORTEUR':'R','RAPPORTEUR_CO':'R','RAPPORTEUR_SHADOW':'S','RAPPORTEUR_OPINION':'O','RAPPORTEUR_SHADOW_OPINION':'T'}
WETTEN=('COD','CNS','APP','SYN','CNC')
def verloop(x,plek):
 """[datum, soort stap, commissie of document, extra] op volgorde. Bij een debat is extra de plaats in de lijst debatten."""
 rij=[];tri=[];ca=[];am=[];gezien=set();onbekend=set()
 for d,t,fase,stuk,i in x.get('s',[]):
  if t=='INTERINSTITUTIONAL_NEGOTIATION':
   if d not in tri:tri.append(d)
  elif t=='COMMITTEE_TABLING_AMENDMENT':ca.append(d)
  elif t=='TABLING_PLENARY':
   m=re.fullmatch(r'(.+)-AM-(\d+)-(\d+)',stuk)
   if m:am.append((d,m[1],int(m[2]),int(m[3])))
   elif stuk[:1]=='A' and ('tp',stuk) not in gezien:gezien.add(('tp',stuk));rij.append([d,'tp',stuk])
  elif t in STAP:
   wie=stuk
   if t=='COMMITTEE_ADOPTING_OPINION':wie=(re.search(r'-DEC-ADCP-([A-Z]+)-',i) or ['',''])[1]+('|'+stuk if stuk else '')
   if (d,STAP[t],wie) in gezien:continue
   gezien.add((d,STAP[t],wie));rij.append([d,STAP[t],wie]+([plek[i[7:]]] if t=='PLENARY_DEBATE' and i[7:] in plek else []))
  elif t not in ('PLENARY_VOTE','PLENARY_VOTE_RESULTS','COMMITTEE_TABLING_OPINION'):onbekend.add(t)
 if tri:rij.append([tri[0],'tr','',tri])
 if ca:rij.append([ca[0],'ca','',len(ca),ca[-1]])
 # Bij gelijke datum: verwijzing, verslag, advies, goedkeuring in de commissie, plenaire, Raad.
 orde='ref pr ca op cr tp de rc pa pn pe tr ag p2 pc pj pp pd si oj la'.split()
 rij.sort(key=lambda r:(r[0],orde.index(r[1])))
 stukken=collections.defaultdict(set)
 for d,stuk,a,b in am:stukken[stuk].add((a,b))
 return rij,[[k,sorted(map(list,v))] for k,v in sorted(stukken.items())],onbekend
def stand(x,rij,stemmen):
 """Hoe ver staat het? wet, raad (Parlement klaar, Raad nog niet), onderhandeling, commissie, gestopt of klaar."""
 soort=x.get('t','');keuzes=[r[1] for r in rij];laatste=stemmen[-1]
 weg=[s for s in stemmen if s[7]=='Voorstel tot verwerping' and s[8] or s[7] in ('Voorstel van de Commissie','Voorlopig akkoord met de Raad','Ontwerp van de Raad','Gezamenlijke tekst met de Raad') and not s[8]]
 if 'si' in keuzes or 'oj' in keuzes:return 'wet'
 if 'la' in keuzes:return 'gestopt'
 if soort in WETTEN or soort=='NLE':
  if weg and weg[-1][1]>=max([s[1] for s in stemmen if s[8] and s[7]!='Voorstel tot verwerping'],default=''):return 'gestopt'
  # wat gebeurde het laatst: groen licht om te onderhandelen, of een beslissing over de hele tekst?
  af=max([r[0] for r in rij if r[1] in ('pp','pd','p2','pc','pj')]+[s[1][:10] for s in stemmen if s[8] and s[7] in ('Voorlopig akkoord met de Raad','Ontwerp van de Raad','Gezamenlijke tekst met de Raad')],default='')
  open_=max([r[0] for r in rij if r[1] in ('pn','pe')]+[r[3][-1] for r in rij if r[1]=='tr']+[s[1][:10] for s in stemmen if s[8] and s[7]=='Start van onderhandelingen met de Raad'],default='')
  if af and af>=open_:return 'raad'
  if open_:return 'onderhandeling'
  if any(s[8] and s[7]=='Voorstel van de Commissie' for s in stemmen):return 'raad'
  return 'commissie'
 return 'klaar' if any(s[8] for s in stemmen if s[7]!='Voorstel tot verwerping') else 'gestopt'
# Organen waar de bron zelf geen naam bij geeft. De Engelse naam staat zo op de procedurefiche van het Parlement (OEIL).
EXTRA={'BUDE':['Bemiddelingscomité voor de begroting','Comité de conciliation budgétaire','Vermittlungsausschuss für den Haushalt','Budgetary Conciliation Committee'],
 'LEGI':['Delegatie van het Parlement in het bemiddelingscomité','Délégation du Parlement au comité de conciliation','Delegation des Parlaments im Vermittlungsausschuss','EP Delegation to the Conciliation Committee'],
 'DROI':['Subcommissie mensenrechten','Sous-commission des droits de l’homme','Unterausschuss für Menschenrechte','Subcommittee on Human Rights']}
def orgaan(o,organen):
 """Code van een commissie, delegatie of fractie. De naam in vier talen komt in de lijst organen."""
 g=ep.read('orgaan-'+o) or {};c=g.get('c') or o
 if g.get('n') and c not in organen:organen[c]=[g['n'].get(t) or g['n'].get('en','') for t in ep.TALEN]
 elif c in EXTRA:organen.setdefault(c,EXTRA[c])
 return c
def goede_datums(bijproc):
 """Aangenomen teksten krijgen een volgnummer. Valt een datum buiten die van de buren, dan is ze fout in de bron."""
 ta=sorted({(s[3],s[0],p) for p in bijproc for s in (ep.read('proc-'+p) or {}).get('s',[]) if s[1].startswith('PLENARY') and re.fullmatch(r'TA-10-\d{4}-\d{4}',s[3])});beter={}
 for i,(t,d,p) in enumerate(ta):
  buur=[x[1] for x in ta[max(0,i-3):i]+ta[i+1:i+4] if x[0][:10]==t[:10]]
  if len(buur)<4 or min(buur)<=d<=max(buur):continue
  dag=[s[1][:10] for s in bijproc[p] if min(buur)<=s[1][:10]<=max(buur)]
  beter[(p,t)]=dag[-1] if dag else min(buur,key=lambda x:abs((dt.date.fromisoformat(x)-dt.date.fromisoformat(d)).days));print('datum verbeterd:',t,d,'->',beter[(p,t)])
 return beter
def procedures(bijproc,nr,lijsten,plek,organen):
 mensen={};alle={i:x for d in sorted(lijsten) for i,x in lijsten[d].items()};uit=[];vreemd=collections.Counter();beter=goede_datums(bijproc)
 for p,stemmen in bijproc.items():
  x=ep.read('proc-'+p)
  if not x:continue
  x['s']=[[beter.get((p,s[3]),s[0]),*s[1:]] for s in x['s']]
  lead=[orgaan(m[2],organen) for m in x['m'] if m[0]=='COMMITTEE_LEAD'];adv=[orgaan(m[2],organen) for m in x['m'] if m[0].startswith('COMMITTEE_OPINION')]
  rij,am,onbekend=verloop(x,plek);vreemd.update(onbekend)
  mee={}
  for rol,wie,orgaan_,groep,sinds in sorted(x['m'],key=lambda m:m[4]):
   if rol not in ROL or not wie.isdigit():continue
   i=int(wie);r=ROL[rol]
   # schaduwrapporteurs van andere landen laten we weg: de lijst wordt te lang
   if r in 'ST' and i not in nr:continue
   if i not in alle:continue
   mee[(r,i,orgaan_ if r in 'OT' else '')]=1
   if i not in nr:mensen[str(i)]=[alle[i][1],alle[i][2],GROEP.get(alle[i][3],'Non-attached')]
  uit.append([p,x['l'],x['t'],[x['n'].get(t,'') for t in ep.TALEN],stand(x,rij,sorted(stemmen,key=lambda s:s[1])),lead,sorted(set(adv)-set(lead)),rij,[list(k) for k in mee],am])
 if vreemd:print('onbekende stappen:',dict(vreemd))
 return {'procs':uit,'mensen':mensen}
# ---- Wat de Belgische leden doen: commissies, delegaties en toespraken.
ORGAAN={'COMMITTEE_PARLIAMENTARY_STANDING':'c','COMMITTEE_PARLIAMENTARY_SUB':'c','COMMITTEE_PARLIAMENTARY_SPECIAL':'c','COMMITTEE_PARLIAMENTARY_TEMPORARY':'c','COMMITTEE_PARLIAMENTARY_JOINT':'d','DELEGATION_PARLIAMENTARY':'d','DELEGATION_PARLIAMENTARY_ASSEMBLY':'d','DELEGATION_JOINT_COMMITTEE':'d','EU_POLITICAL_GROUP':'f','EU_INSTITUTION':'p'}
# Wat achter de titel van een debat staat, zegt niets extra.
ACHTER=re.compile(r'\s*\((?:debat|débat|Aussprache|debate|gecombineerde behandeling|discussion commune|gemeinsame Aussprache|joint debate|vervolg van het debat|suite du débat|Fortsetzung der Aussprache|continuation of debate|korte presentatie|brève présentation|kurze Darstellung|short presentation)\)\s*$',re.I)
def werk(leden,dagen,bijproc):
 """Geeft de gegevens terug, en per agendapunt de plaats in de lijst debatten."""
 organen={};mandaten={};debatten=[];waar={};woord=[];plek={};agenda={};nr={x[0]:i for i,x in enumerate(leden)}
 for x in leden:
  lijst=[]
  for soort,o,rol,sinds in (ep.read(f'lid-{x[0]}') or {}).get('m',[]):
   k=ORGAAN.get(soort)
   if not k or k in 'fp' and rol in ('MEMBER','MEMBER_PARLIAMENT'):continue
   if k!='p' and not (ep.read('orgaan-'+o) or {}).get('n'):continue
   lijst.append([k,orgaan(o,organen) if k!='p' else '',rol,sinds])
  mandaten[str(x[0])]=sorted(lijst,key=lambda m:('pfcd'.index(m[0]),m[2]=='MEMBER_SUBSTITUTE',m[1]))
 def debat(t):
  k=tuple(re.sub(r'\s*\*+\s*I{0,3}(?=\s*$)','',ACHTER.sub('',t.get(q) or t.get('en') or t.get('nl') or '')).strip() for q in ep.TALEN)
  if k not in waar:waar[k]=len(debatten);debatten.append(list(k))
  return waar[k]
 # De agenda geeft alle debatten, ook die waarin geen Belg sprak.
 for d in dagen:
  rij=[]
  for a,z,soort,punt,naam,proc in ep.read('agenda-'+d) or []:
   if soort!='D' or not naam:continue
   plek[punt]=debat(naam);rij.append([a[11:16],z[11:16],plek[punt],next((p for p in proc if p in bijproc),'')])
  if rij:agenda[d]=rij
 for p in sorted(ep.map_.glob('woord-*.json')):
  b=json.loads(p.read_text(encoding='utf8'))
  for a,z,wie,t,n,punt in b['s']:
   if wie not in nr:continue
   k=plek[punt] if punt in plek else debat(b['t'][t])
   if punt:plek[punt]=k
   sec=round((dt.datetime.fromisoformat(z)-dt.datetime.fromisoformat(a)).total_seconds()) if z else 0
   woord.append([nr[wie],a.replace('T',' '),sec if 0<sec<3600 else 0,k])
 woord.sort(key=lambda w:w[1])
 return {'organen':organen,'mandaten':mandaten,'debatten':debatten,'woord':woord,'agenda':agenda},plek
if __name__=='__main__':
 import sys
 r=bouw();b=json.dumps(r,ensure_ascii=False,separators=(',',':'))
 put(uit,b)
 import gzip
 print(len(r['stemmingen']),'hoofdstemmingen,',sum(len(x[18]) for x in r['stemmingen']),'wijzigingen,',len(r['plaatsen']),'plaatsen,',len(b)//1024,'KB,',len(gzip.compress(b.encode()))//1024,'KB verpakt')
