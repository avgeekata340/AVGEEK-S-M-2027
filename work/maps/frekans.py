# Published radio frequencies of every field -> src/frekans.json.
# usage: frekans.py raw-dir src-dir   (raw-dir holds OurAirports freq.csv)
import sys,csv,json,pathlib,collections
raw,src=map(pathlib.Path,sys.argv[1:3])
kinds={'TWR':'twr','TOWER':'twr','Tower':'twr','Gokcen TWR':'twr','GND':'gnd','GROUND':'gnd','Gokcen GND':'gnd','ATIS':'atis','APP':'app','Approach':'app','APP/DEP':'app'}
table=collections.defaultdict(dict)
for r in csv.DictReader(open(raw/'freq.csv')):
 v=float(r['frequency_mhz'])
 if r['airport_ident'].startswith('LT') and r['type'] in kinds and 117.9<v<137:table[r['airport_ident']].setdefault(kinds[r['type']],v)
# Looked up where the table is silent or names another channel (web, 2026-12):
# Turkish AIP for Hatay; third-party listings for the rest.
for code,extra in dict(LTFM=dict(twr=131.1,gnd=121.75,atis=128.85),LTDB=dict(twr=120.8,gnd=121.75,atis=123.225),
  LTDA=dict(twr=128.525,gnd=121.7),LTCS=dict(twr=118.4,gnd=121.9),LTCB=dict(twr=120.0),LTCM=dict(twr=118.02),LTBZ=dict(twr=119.4)).items():
 table[code].update(extra)
fields=json.load(open(src/'meydanlar.json'))
codes=sorted({f['icao'] for f in fields}|{'LTAG','LTAF','LTDB','LTFG','LTAN'})
out={c:{k:table[c][k] for k in('twr','gnd','atis','app') if k in table[c]} for c in codes}
json.dump(out,open(src/'frekans.json','w'),separators=(',',':'))
print(len(out),'meydan',sum('twr' in v for v in out.values()),'kule frekansi belli; eksik:',[c for c,v in out.items() if 'twr' not in v and 'app' not in v])
