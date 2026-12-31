"""Index the scenery pass against the actual rendered geometry. Run after extract_scenery."""
import json,gzip,hashlib
from pathlib import Path
from collections import Counter
from shapely import Polygon,Point,LineString,STRtree,union_all
from shapely.ops import polylabel

base=Path(__file__).resolve().parents[1]
d=base/'pixel-kolkata/dist/client/data'
read=lambda f:json.loads((d/f).read_bytes())
meta=read('structures.json')['meta']
assert hashlib.file_digest(open(base/'eastern-zone.osm.pbf','rb'),'sha256').hexdigest()==meta['sha256']
rows={i:(t,p) for i,t,p in map(json.loads,gzip.open(base/'scenery-source.jsonl.gz'))}
index={r[4]:r for r in json.load(gzip.open(d/'search.dat'))}
pinned={'w1158240745':'rose','w1158240716':'bamboo','w1158240742':'orchard','w1158422519':'tea',
        'w1158422529':'formal','w1158422522':'heliconia','w986869780':'rainforest',
        'w1158201995':'herb','w1158461756':'meadow','w469883540':'formal','w728977814':'formal',
        'w469886608':'formal','w190905006':'botanical','w162339433':'lake','w101966466':'river',
        'w52097541':'botanical','w35875337':'park','w122151349':'park','w377333573':'playground'}
def ring(p):return [[round(x,1),round(y,1)] for x,y in p.coords]
def pieces(g):
    if g.geom_type=='Polygon':yield g
    elif hasattr(g,'geoms'):
        for item in g.geoms:yield from pieces(item)
def pt(p):return [round(p.x,1),round(p.y,1)]
def label(t):return t.get('name:en') or t.get('name','')
# Keep all amenity associations deterministic. Never promote nearby unrelated storefronts.
sites={'n11256960241':'wholesale','r5403555':'greens','w156164648':'bazaar',
       'n14314508803':'bazaar','n7059472744':'barrow','n7059693010':'barrow','n12744896301':'barrow'}
facades={'r2117548':'produce','w192074448':'produce','w237743333':'produce','w360460499':'garlands','w359007548':'produce'}
fronts=read('public-realm.json')['fronts']
assert all(i in fronts for i in facades)
garden={};features=[];blocks=[];sport={};spaces={};roofs={}
for f in sorted(set(read('map.json')['files']+['wide.dat'])):
    for kind,i,h,p in json.load(gzip.open(d/f)):
        coords=list(zip(p[::2],p[1::2]))
        if kind in ('green','pitch'):
            if i not in rows:continue
            t=rows[i][0]
            if kind=='pitch':
                if t.get('sport') in ['soccer','tennis','basketball','cricket','badminton','volleyball']:
                    g=Polygon(coords).buffer(0)
                    if g.area>65 and g.area>.77*g.minimum_rotated_rectangle.area:sport[i]=[t['sport'],ring(g.minimum_rotated_rectangle.exterior)]
                continue
            style=pinned.get(i,t.get('leisure',''))
            if 'island' in label(t).lower():style='island'
            if style not in ('garden','park','playground','island') and i not in pinned:continue
            g=Polygon(coords).buffer(0)
            if g.is_empty:continue
            garden[i]=style
            if i in pinned or style in ('garden','playground','island') or (style=='park' and g.area>950 and g.area<28000):spaces[i]=g
        elif kind in ('avenue','street','lane','rail','path','water','canal','b'):
            if kind=='b' and i in rows:
                t=rows[i][0]
                if t.get('roof:shape') in ('gabled','hipped','pyramidal','dome','skillion') or t.get('building:material') or t.get('building:colour'):
                    roofs[i]=[t.get('roof:shape',''),t.get('building:material',''),t.get('building:colour','')]
            if kind in ('b','water') and len(coords)>=4:blocks.append((coords,kind))
            elif len(coords)>1:blocks.append((coords,kind))
# Only intersect streets and roofs in the vicinity of a target. Buffer actual paths before planting.
widths={'avenue':12,'street':9,'lane':6,'path':4,'water':4,'rail':5,'canal':7,'b':2}
import numpy as np
from shapely import box
a=np.array([[min(x for x,y in p),min(y for x,y in p),max(x for x,y in p),max(y for x,y in p)] for p,k in blocks])
idx=STRtree(box(*a.T))
cache={}
def near(g):
    for j in sorted(idx.query(g.buffer(14).envelope)):
        p,k=blocks[j]
        if j not in cache:
            obj=Polygon(p).buffer(0) if k in ('b','water') and len(p)>=4 else LineString(p)
            cache[j]=obj.buffer(widths[k],quad_segs=2)
        if cache[j].intersects(g):yield cache[j]
for i in sorted(spaces):
    g=spaces[i];style=garden[i]
    inset=g.buffer(-2.0,quad_segs=2)
    if inset.is_empty:continue
    free=inset.difference(union_all(list(near(g))))
    if free.is_empty:continue
    chunk=max(pieces(free),key=lambda x:x.area,default=None)
    if chunk is None or chunk.area<35:continue
    if style in ('playground','island') or (style=='park' and i not in pinned):
        anchor=polylabel(chunk,1)
        if chunk.boundary.distance(anchor)>4.2:features.append([i,style if style!='park' else 'bed',*pt(anchor)])
    elif style not in ('lake','river','botanical','park') and g.area<170000:
        for part in sorted(pieces(free),key=lambda p:-p.area)[:42]:
            if part.area<52:continue
            outline=part.simplify(.85)
            if outline.geom_type!='Polygon':continue
            # Store boundaries rather than sampled decorative points to keep the index small.
            features.append([i,'lawn',style,[ring(outline.exterior)]+[ring(h) for h in outline.interiors]])
for i,(t,p) in rows.items():
    if not p or max(map(abs,p[0]))>=12000:continue
    if t.get('natural')=='tree' and len(p)==1:features.append([i,'tree',*p[0]])
    if len(p)>1:
        k='hedge' if t.get('barrier')=='hedge' else 'row' if t.get('natural')=='tree_row' else 'flowers' if t.get('landuse')=='flowerbed' else ''
        if k:features.append([i,k,'',p])
# Preserve the retail outline and market courtyards. A point by itself
# does not establish a boundary, so use it only for a single small display.
markets={'n11256960241': [rows['w211860847'][1]],'w156164648':[rows['w156164648'][1]]}
with gzip.open(base/'facilities-source.jsonl.gz') as raw:
    markets['r5403555']=next(row[2] for row in map(json.loads,raw) if len(row)==3 and row[0]=='r5403555')
for i,style in sites.items():
    if i in rows and len(rows[i][1])==1:x,y=rows[i][1][0]
    else:x,y=index[i][2:4]
    if style=='barrow':assert rows[i][0]['shop'] in ('greengrocer','vegetable')
    if i in markets:
        rings=markets[i]
        domain=Polygon(rings[0],rings[1:]).buffer(0)
        if not domain.contains(Point(x,y)):x,y=pt(polylabel(domain,1))
        features.append([i,'marketGround',style,rings])
    features.append([i,style,x,y])
clock=rows['w377331085']
assert clock[0]['tower:type']=='clock' and Polygon(clock[1]).covers(Point(*index['w377331085'][2:4]))
info={k:meta[k] for k in ('snapshot','sha256','source','attribution','licence')}
info['method']='OSM IDs retain their original feature type. Tower, parks, pitches, hedges, tree rows and tagged trees use mapped geometry. Garden plantings, play equipment, vendor arrangements and colours are illustrative. Lawn beds use inner boundaries after subtracting streets, paths, water and buildings. Stalls illustrate activity at mapped produce shops or documented markets, never the current position or identity of a vendor. Heights and design details use source-informed estimates.'
out=dict(meta=info,gardens=dict(sorted(garden.items())),features=features,sport=dict(sorted(sport.items())),facades=facades,roofs=dict(sorted(roofs.items())),clock=clock[1])
(d/'scenery.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(garden),'parks/gardens/playgrounds',len(sport),'sports',len(roofs),'roof & facade tags',Counter(a[1] for a in features))
