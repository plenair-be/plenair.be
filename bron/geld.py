"""Begrotingscijfers van Eurostat: ontvangsten, uitgaven tot op de deelposten, schuld, bevolking en bbp.
  python geld.py --haal   haalt de zes bestanden op (ververs.py doet dat zelf een keer per week)
indexdata.py zet ze met finance() in de site. geldig() houdt een onvolledig antwoord tegen voor het een goed bestand vervangt."""
from pathlib import Path
import json
ref=Path(__file__).resolve().parent/'ref'
API='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
HOOFD=('TR','TE','B9','D2REC','D5REC','D91REC','D61REC','D211REC','D51A_C1REC','D51B_C2REC')
ACCIJNS=('D214A','D2122C','D29A')
keuze=lambda k,l:''.join(f'&{k}={x}' for x in l)
BRON={
 'eu.json':'gov_10a_main?lang=en&geo=BE&unit=MIO_EUR&sector=S13&sector=S1311&sinceTimePeriod=1995'+keuze('na_item',HOOFD),
 'expense.json':'gov_10a_exp?lang=en&geo=BE&unit=MIO_EUR&sector=S13&sector=S1311&na_item=TE&sinceTimePeriod=1995',
 'tax.json':'gov_10a_taxag?lang=en&geo=BE&unit=MIO_EUR&sector=S13&sector=S1311&sinceTimePeriod=1995'+keuze('na_item',ACCIJNS),
 'debt.json':'gov_10dd_edpt1?lang=en&unit=PC_GDP&sector=S13&na_item=B9&na_item=GD&geo=BE&geo=EU27_2020&sinceTimePeriod=1995',
 'volk.json':'demo_gind?lang=en&geo=BE&indic_de=JAN&sinceTimePeriod=1995',
 'bbp.json':'nama_10_gdp?lang=en&geo=BE&unit=CP_MEUR&na_item=B1GQ&sinceTimePeriod=1995'}
def at(s,**params):
 idx=0
 for k,n in zip(s['id'],s['size']):
  place=s['dimension'][k]['category']['index']
  if n>1 and params[k] not in place:return None
  idx=idx*n+(place[params[k]] if n>1 else 0)
 return s['value'].get(str(idx))
def finance(other={}):
 """Per jaar: [alle overheden, federaal, [saldo en schuld in % van het bbp, België en EU], [inwoners, bbp]].
 Een overheid is [ontvangsten, uitgaven, saldo, 10 functies, deelposten per functie, 8 soorten ontvangsten]."""
 eu,exp,tax,debt,volk,bbp=[other.get(n) or json.loads((ref/n).read_bytes()) for n in BRON]
 out={}
 for y in sorted(int(y) for y in eu['dimension']['time']['category']['index']):
  if y<1995:continue
  t=str(y);groups=[]
  if None in [at(eu,time=t,sector=s,na_item=k) for s in ('S13','S1311') for k in HOOFD[:3]]:continue
  for sector in ('S13','S1311'):
   main=lambda k:at(eu,time=t,sector=sector,na_item=k) or 0
   more=lambda k:at(tax,time=t,sector=sector,na_item=k)
   cost=lambda k:at(exp,time=t,sector=sector,cofog99=k)
   inc,total,bal=main('TR'),main('TE'),main('B9')
   assert abs(inc-total-bal)<.3,(y,sector)
   parts=[cost(f'GF{i:02}') for i in range(1,11)];subs=[]
   if None in parts:parts=[]
   else:
    assert abs(sum(parts)-cost('TOTAL'))<1,(y,sector)
    subs=[[cost(f'GF{i:02}{n:02}') or 0 for n in range(1,10)] for i in range(1,11)]
    subs=[s if abs(sum(s)-p)<1.5 else [] for s,p in zip(subs,parts)]
   # Het laatste jaar staat soms al in de ene tabel en nog niet in de andere: dan geen verdeling van de ontvangsten.
   land,known=more('D29A'),[]
   if land is not None:known=[main('D61REC'),main('D51A_C1REC'),main('D211REC'),main('D51B_C2REC'),(more('D214A') or 0)+(more('D2122C') or 0),land]
   taxes=main('D2REC')+main('D5REC')+main('D91REC')
   if known:known+=[taxes-sum(known[1:]),inc-taxes-known[0]]
   groups.append([inc,total,bal,parts,subs,[round(v,1) for v in known]])
  groups.append([at(debt,time=t,na_item=k,geo=g) for k in ('B9','GD') for g in ('BE','EU27_2020')])
  groups.append([at(volk,time=t),at(bbp,time=t)])
  out[y]=groups
 return out
def geldig(name,data):
 """Klopt alles nog samen met de andere bestanden, zijn alle jaren er en is er een recente verdeling?"""
 try:
  new=json.loads(data);r=finance({name:new});last=max(r)
  full=[y for y in r if r[y][0][3]]
  return min(r)==1995 and len(r)==last-1994 and len(r)>=len(finance()) and max(full)>=last-1 and all(min(g[5])>=0 and len(g[4])==10 and all(g[4]) for g in r[max(full)][:2]) and r[last][3][0]>1e7 and r[last][3][1]>5e5 and None not in r[last][2]
 except Exception:return False
if __name__=='__main__':
 import sys
 if '--haal' in sys.argv:
  import urllib.request,time
  for n,q in BRON.items():
   d=urllib.request.urlopen(API+q,timeout=60).read();json.loads(d);(ref/n).write_bytes(d);print(n,len(d));time.sleep(1)
 r=finance();y=max(r);z=max(k for k in r if r[k][0][3])
 print(len(r),'jaren t/m',y,'| verdeling uitgaven t/m',z,'| geldig',all(geldig(n,(ref/n).read_bytes()) for n in BRON))
 for l in (0,1):print(['alle overheden','federaal'][l],r[y][l][:3],'ontvangsten',r[y][l][5],'som',round(sum(r[y][l][5]),1));print('  deelposten vanaf',min(k for k in r if r[k][l][4] and all(r[k][l][4])),'negatief',[(k,i+1,n+1,v) for k in r for i,x in enumerate(r[k][l][4]) for n,v in enumerate(x) if v<0 and k>2014][:6])
 print(r[y][2:],r[z][3])
