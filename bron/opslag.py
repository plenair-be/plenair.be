"""Veilig schrijven: een bestand wordt in één keer vervangen. Een beurt die halverwege stopt, laat zo nooit een half bestand na."""
import os,time
def put(path,data):
 temp=path.with_name(path.name+'.tmp')
 temp.write_bytes(data.encode('utf8') if isinstance(data,str) else data)
 for i in range(20):
  try:os.replace(temp,path);return
  except PermissionError:  # even in gebruik door een ander programma
   if i==19:raise
   time.sleep(.25)
