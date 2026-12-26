"""Datum van een Kamerverslag. De voorlopige versie schrijft 17-12-2026, de definitieve 'Donderdag 17 december 2026'."""
import re
MONTHS='januari februari maart april mei juni juli augustus september oktober november december'.split()
def day(text):
 m=re.search(r'\b(\d\d)-(\d\d)-(20\d\d)\b',text)
 if m:return '-'.join(m.groups()[::-1])
 m=re.search(r'\b(\d{1,2}) ('+'|'.join(MONTHS)+r') (20\d\d)\b',text,re.I)
 return f'{m[3]}-{MONTHS.index(m[2].lower())+1:02}-{int(m[1]):02}' if m else None
