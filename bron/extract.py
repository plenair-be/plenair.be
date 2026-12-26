from sources import files
from opslag import put
import pymupdf,re
for path in files.glob('*.url.txt'):
 key=path.name.split('.')[0]
 doc=pymupdf.open(files/(key+'.pdf'))
 s=' '.join((' '.join(x.get_text() for x in list(doc)[-12:])).split()).replace('- ','')
 put(files/(key+'.text'),s)
 matches=re.findall(r'.{0,85}(?:aangenomen|verworpen).{0,48}',s)
 if matches:print(key,matches[-1][:130])

