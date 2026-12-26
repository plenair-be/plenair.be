"""Gegevens van het Europees Parlement: welke bestanden er nodig zijn en hoe we ze verkleinen.
Bron: de Open Data API van het Europees Parlement (CC BY 4.0), https://data.europarl.europa.eu.
Elk antwoord bevat 24 talen. We bewaren alleen wat de site gebruikt, in het Nederlands, Frans, Duits en Engels.
  python ep.py --haal              haalt alles op wat nog ontbreekt (de eerste keer duurt dat een half uur)
  python ep.py --haal proc- lid-   alleen bestanden die zo beginnen"""
from pathlib import Path
import datetime as dt,json,re,sys
base=Path(__file__).resolve().parent
map_=base/'ep'
API='https://data.europarl.europa.eu/api/v2/'
JSON='format=application%2Fld%2Bjson'
TALEN=('nl','fr','de','en')
START=2026
EEUWIG=24*3650
pack=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
last=lambda s:str(s).rstrip('/').split('/')[-1]
def words(v):
 """De vier talen uit een veld dat in 24 talen bestaat. De bron schrijft ij vaak als één teken: dan vindt niemand het woord terug."""
 if isinstance(v,list):v=v[0] if v else {}
 if isinstance(v,str):return {'nl':v}
 return {t:' '.join(v[t].replace('\u0133','ij').replace('\u0132','IJ').split()) for t in TALEN if v.get(t)} if isinstance(v,dict) else {}
def items(b):return json.loads(b)['data']
as_list=lambda v:v if isinstance(v,list) else [v] if v else []
people=lambda v:sorted(int(last(p)) for p in as_list(v))
vroegst=lambda v:min(as_list(v) or [''])  # een enkele keer geeft de bron meer dan één uur
def slim_zittingen(b):
 """[id, datum, plaats] van elke zittingsdag."""
 return pack(sorted([x['activity_id'],x['activity_date'],last(as_list(x.get('hasLocality') or [''])[0])] for x in items(b) if re.fullmatch(r'MTG-PL-\d{4}-\d\d-\d\d',x.get('activity_id',''))))
def slim_leden(b):
 """[nummer, naam, land, fractie] van iedereen met een mandaat op die dag."""
 return pack(sorted([int(x['identifier']),x['givenName']+' '+x['familyName'],x.get('api:country-of-representation',''),x.get('api:political-group','')] for x in items(b)))
def slim_stem(b):
 """Elke stemming met naam van één dag. J, N, O zijn de stemmen; j, n, a wat iemand achteraf liet verbeteren."""
 out=[]
 for x in items(b):
  if not str(x.get('decision_method','')).endswith('ROLLCALL'):continue
  out.append({'i':int(x['notation_votingId']),'t':vroegst(x.get('activity_start_date') or x['activity_date'])[:19].replace('T',' '),'o':last(x.get('decision_outcome','')),
   'c':[x.get('number_of_votes_favor',0),x.get('number_of_votes_against',0),x.get('number_of_votes_abstention',0)],
   'J':people(x.get('had_voter_favor')),'N':people(x.get('had_voter_against')),'O':people(x.get('had_voter_abstention')),
   'j':people(x.get('had_voter_intended_favor')),'n':people(x.get('had_voter_intended_against')),'a':people(x.get('had_voter_intended_abstention')),
   'r':words(x.get('referenceText')),'l':words(x.get('activity_label')),'p':[last(p) for p in as_list(x.get('inverse_consists_of')) if isinstance(p,str)]})
 return pack(sorted(out,key=lambda x:(x['t'],x['i'])))
def slim_punt(b):
 """Elk punt waarover gestemd werd: titel, omschrijving, documenten, procedures en de stemmingen die erbij horen."""
 out=[]
 for x in items(b):
  proc=[last(p['id']) for p in as_list(x.get('inverse_consists_of')) if isinstance(p,dict) and '/proc/' in p.get('id','')]
  label={t:re.sub(r'<[^>]+>','',(re.findall(r'<label>(.*?)</label>',s,re.S) or [''])[0]).strip() for t,s in words(x.get('structuredLabel')).items()}
  out.append({'i':last(x['id']),'n':words(x.get('activity_label')),'l':{t:s for t,s in label.items() if s},'d':[last(d) for d in as_list(x.get('based_on_a_realization_of'))],'p':proc,'s':[last(d) for d in as_list(x.get('consists_of')) if isinstance(d,str)]})
 return pack(sorted(out,key=lambda x:x['i']))
def slim_agenda(b):
 """Debatten en stemblokken van één dag: [begin, einde, D of V, punt op de agenda, titel, procedures]. Hier klopt het uur altijd.
 Na een hernummering staan er soms twee uren bij elk punt. De juiste reeks is die waarin de debatten samen het langst duren."""
 def reeks(kies):
  out=[]
  for x in items(b):
   soort={'PLENARY_DEBATE':'D','PLENARY_VOTE':'V'}.get(last(x.get('had_activity_type','')));punt=x.get('activity_id','')[7:]
   if not soort or not x.get('activity_start_date') or soort=='V' and not re.search(r'ITM-\d+$',punt):continue
   proc=[last(p) for p in as_list(x.get('inverse_consists_of')) if isinstance(p,str) and '/proc/' in p]
   titel={t:re.sub(r'^\d+(?:\.\d+)*\.\s*','',s) for t,s in words(x.get('activity_label')).items()} if soort=='D' else {}
   out.append([kies(as_list(x['activity_start_date']))[:19],kies(as_list(x.get('activity_end_date')) or [''])[:19],soort,punt,titel,proc])
  return sorted(out,key=lambda x:(x[0],x[3]))
 tijd=dt.datetime.fromisoformat
 return pack(max((reeks(min),reeks(max)),key=lambda r:sum((tijd(x[1])-tijd(x[0])).total_seconds() for x in r if x[2]=='D' and x[1])))
def slim_proc(b):
 """Het verloop van één procedure: titel, soort, stappen met datum en document, en wie eraan meewerkte."""
 x=items(b)[0];stap=set();mee=set()
 for e in as_list(x.get('consists_of')):
  if not isinstance(e,dict) or not e.get('activity_date'):continue
  doc=as_list(e.get('decided_on_a_realization_of')) or as_list(e.get('based_on_a_realization_of'))
  stap.add((e['activity_date'],last(e.get('had_activity_type','')),last(e.get('occured_at_stage','')),last(doc[0]) if doc else '',e.get('activity_id','')))
 for p in as_list(x.get('had_participation')):
  if not isinstance(p,dict):continue
  who=as_list(p.get('had_participant_person'));body=as_list(p.get('had_participant_organization')) or as_list(p.get('participation_in_name_of'))
  mee.add((last(p.get('participation_role','')),last(who[0]) if who else '',last(body[0]) if body else '',last(p.get('politicalGroup','')),p.get('activity_date','')))
 plan=sorted({(e['activity_date'],last(e.get('had_activity_type',''))) for e in as_list(x.get('was_scheduled_in')) if isinstance(e,dict) and e.get('activity_date')})
 return pack({'i':x['process_id'],'n':words(x.get('process_title')),'l':x.get('label',''),'t':last(x.get('process_type','')),'f':last(x.get('current_stage','')),'s':sorted(stap),'m':sorted(mee),'d':sorted(last(d) for d in as_list(x.get('created_a_realization_of'))),'g':plan})
def slim_lid(b):
 """Lidmaatschappen die nu lopen: [soort, orgaan, rol, sinds]."""
 x=items(b)[0];out=[]
 for m in as_list(x.get('hasMembership')):
  when=m.get('memberDuring') or {}
  if when.get('endDate'):continue
  out.append([last(m.get('membershipClassification','')),last(m.get('organization','')),last(m.get('role','')),when.get('startDate','')])
 return pack({'i':int(x['identifier']),'n':x['givenName']+' '+x['familyName'],'m':sorted(out)})
def slim_orgaan(b):
 x=items(b)[0]
 return pack({'i':last(x['id']),'n':words(x.get('prefLabel')) or words(x.get('altLabel')),'k':words(x.get('altLabel')),'c':x.get('label','') if isinstance(x.get('label'),str) else ''})
def slim_woord(b):
 """Toespraken in plenaire debatten: [begin, einde, lid, plaats van de titel in de lijst, nummer, punt op de agenda]."""
 out={};titels=[]
 for x in items(b):
  who=as_list((as_list(x.get('had_participation')) or [{}])[0].get('had_participant_person'))
  if not x.get('activity_start_date') or not who:continue
  t=words(x.get('activity_label'))
  if t not in titels:titels.append(t)
  out[x['activity_id']]=[vroegst(x['activity_start_date'])[:19],vroegst(x.get('activity_end_date'))[:19],int(last(who[0])),titels.index(t),last(x['activity_id']).split('-')[-1],next((last(p)[7:] for p in as_list(x.get('inverse_consists_of')) if isinstance(p,str) and '-PVCRE-ITM-' in p),'')]
 return pack({'t':titels,'s':sorted(out.values())})
def read(name):
 p=map_/(name+'.json')
 return json.loads(p.read_text(encoding='utf8')) if p.exists() else None

# De omschrijving in de bron zegt of een stemming over de hele tekst gaat. Dit zijn de hoofdstemmingen, met onze naam ervoor.
SOORT=[(r'(joint )?motions? for (a )?resolutions?\b.*','Resolutie'),(r'provisional agreement\b.*','Voorlopig akkoord met de Raad'),
 (r'commission proposal( to the council)?( and amendments?)?( \(as a whole\))?','Voorstel van de Commissie'),(r'((proposal|motion) for )?rejection( of .*)?|proposal to reject\b.*','Voorstel tot verwerping'),
 (r'draft council (decision|regulation|directive|recommendation|position)\b.*|draft decision','Ontwerp van de Raad'),
 (r'decision to enter into interinstitutional negotiations','Start van onderhandelingen met de Raad'),(r'proposal for a decision\b.*','Besluit van het Parlement'),
 (r'joint text\b.*','Gezamenlijke tekst met de Raad'),(r'request for an? urgent (decision|procedure)','Verzoek om een spoedprocedure')]
def hoofd(v):
 """De naam van de hoofdstemming, of niets als het om een wijziging of een onderdeel gaat."""
 r=' '.join(v['r'].get('en','').lower().split())
 return next((naam for p,naam in SOORT if re.fullmatch(p,r)),'')
def procs_van(v,punten):
 """De procedures bij een stemming: uit de koppeling, of anders uit het nummer in de omschrijving."""
 uit=[]
 for q in v['p']:
  p=punten.get(q)
  if not p:continue
  uit+=p['p'] or [m[0]+'-'+m[1] for m in re.findall(r'\b(\d{4})/(\d{4})[A-Z]?\([A-Z]{3}\)',p['l'].get('en',''))]
 return list(dict.fromkeys(uit))
def dagen(today=None):
 """Zittingsdagen tot vandaag, nieuwste eerst."""
 today=today or dt.date.today()
 return sorted({z[1] for y in range(START,today.year+1) for z in read(f'zittingen-{y}') or [] if z[1]<=today.isoformat()},reverse=True)
def belgen():
 """Nummers van alle Belgische leden die in de bewaarde ledenlijsten voorkomen."""
 return sorted({x[0] for p in map_.glob('leden-*.json') for x in json.loads(p.read_text(encoding='utf8')) if x[2]=='BE'})
KLAAR={'SIGNATURE','PROCEDURE_LAPSED_OR_WITHDRAWN'}
def wanted(today=None):
 """Alle bestanden die de site nodig heeft, op volgorde: (naam, adres, verkleiner, uren tot de volgende controle)."""
 today=today or dt.date.today();age=lambda d:(today-dt.date.fromisoformat(d)).days
 # Vanaf november kijken we ook of de kalender van volgend jaar er al is.
 for y in range(START,today.year+1+(today.month>10)):yield f'zittingen-{y}',f'{API}meetings?year={y}&{JSON}&offset=0&limit=200',slim_zittingen,12 if y>=today.year else 24*30
 dag=dagen(today)
 for d in dag:
  # De uitslagen verschijnen in de uren na de stemming; correcties van leden volgen tot enkele weken later.
  old=age(d);hours=2 if old<3 else 12 if old<10 else 24*7 if old<45 else EEUWIG
  yield f'leden-{d}',f'{API}meps/show-current?mandate-date={d}&{JSON}&offset=0&limit=1000',slim_leden,EEUWIG if old>2 else 12
  yield f'stem-{d}',f'{API}meetings/MTG-PL-{d}/decisions?vote-method=ROLL_CALL_EV&json-layout=framed&{JSON}&offset=0&limit=1000',slim_stem,hours
  yield f'punt-{d}',f'{API}meetings/MTG-PL-{d}/vote-results?{JSON}&offset=0&limit=1000',slim_punt,hours
  yield f'agenda-{d}',f'{API}meetings/MTG-PL-{d}/activities?{JSON}&offset=0&limit=300',slim_agenda,hours
 gezien={}
 for d in dag:
  punten={p['i']:p for p in read(f'punt-{d}') or []}
  for v in read(f'stem-{d}') or []:
   if hoofd(v):
    for p in procs_van(v,punten):gezien.setdefault(p,d)
 ids=belgen();organen={}
 for i in ids:
  yield f'lid-{i}',f'{API}meps/{i}?{JSON}',slim_lid,24*5
  for soort,o,rol,_ in (read(f'lid-{i}') or {}).get('m',[]):
   if o.isdigit() and soort!='INTERGROUPS':organen[o]=1
 for o in sorted(organen):yield 'orgaan-'+o,f'{API}corporate-bodies/{o}?{JSON}',slim_orgaan,24*180
 for y in range(START,today.year+1):
  for m in range(1,13):
   eerste=dt.date(y,m,1);eind=(eerste+dt.timedelta(days=32)).replace(day=1)-dt.timedelta(days=1);inmaand=[d for d in dag if d[:7]==f'{y}-{m:02}']
   if not inmaand or not ids:continue
   old=age(inmaand[0])
   yield f'woord-{y}-{m:02}',f'{API}speeches?person-id={"%2C".join(map(str,ids))}&activity-type=PLENARY_DEBATE_SPEECH&sitting-date={eerste}&sitting-date-end={eind}&{JSON}&offset=0&limit=1000',slim_woord,6 if old<4 else 24 if old<20 else 24*60
 for p,d in gezien.items():
  x=read('proc-'+p) or {};soort=x.get('t','');stil=bool(KLAAR&{s[1] for s in x.get('s',[])}) or soort in ('INI','RSP','DEC','INL','REG','IMM')
  yield 'proc-'+p,f'{API}procedures/{p}?{JSON}',slim_proc,(24*7 if age(d)<30 else 24*120) if stil else 48 if age(d)<60 else 24*10
 # De namen van de commissies die bij een procedure horen.
 codes=sorted({m[2] for p in gezien for m in (read('proc-'+p) or {}).get('m',[]) if re.fullmatch('[A-Z]{3,5}',m[2])})
 for o in codes:yield 'orgaan-'+o,f'{API}corporate-bodies/{o}?{JSON}',slim_orgaan,24*180
if __name__=='__main__':
 sys.path.insert(0,str(base))
 import net,time
 map_.mkdir(exist_ok=True);seen=set();n=0;t0=time.time();only=sys.argv[2:]
 again=True
 while again:
  again=False
  for name,url,slim,_ in wanted():
   if name in seen or (map_/(name+'.json')).exists() or only and not any(name.startswith(o) for o in only):continue
   seen.add(name)
   try:status,data,head=net.get(url,{'Accept':'application/ld+json'},timeout=180)
   except net.Refused as e:print('geweigerd',e);raise SystemExit(1)
   except Exception as e:print(name,'fout',e,flush=True);continue
   if status!=200 or not data:print(name,status,'leeg',flush=True);continue
   try:small=slim(data)
   except Exception as e:print(name,'onverwacht antwoord',repr(e)[:120],flush=True);continue
   (map_/(name+'.json')).write_bytes(small);n+=1;again=True
   if n%25==1:print(f'{time.time()-t0:.0f} s',n,name,len(data)//1024,'KB ->',len(small)//1024,'KB',flush=True)
 print('klaar',n,'bestanden in',round(time.time()-t0),'s')
