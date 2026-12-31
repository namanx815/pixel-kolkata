"""Build a separate public-realm index without changing the original map or transport layers."""
import gzip,json,math,re
from collections import Counter,defaultdict
from pathlib import Path
from shapely import LineString,Polygon,Point,STRtree
base=Path(__file__).resolve().parents[1]
d=base/'pixel-kolkata/dist/client/data'
street=json.loads((d/'streets.json').read_bytes())
records=list(map(json.loads,gzip.open(base/'public-realm-source.jsonl.gz')))
shop_rows={i:(t,p) for i,t,p in map(json.loads,gzip.open(base/'street-source.jsonl.gz'))}
shops={i:t for i,(t,p) in shop_rows.items()}
def name(t):return (t.get('name:en') or t.get('name') or t.get('name:bn') or '').strip()
def point(p):return [round(p.x,1),round(p.y,1)]
def local(p):return max(abs(p.x),abs(p.y))<12000
def shape(p):return Point(p[0]) if len(p)==1 else Polygon(p).representative_point() if len(p)>=4 and p[0]==p[-1] else LineString(p).interpolate(.5,normalized=True)
def clean(t):
    n=name(t)
    return n if n and len(n)<=65 and not re.search(r'[@<>]|\d{6}|https?:|www\.',n) else ''
def sign(i,kind):
    t=shops[i];return [i,kind,clean(t),t.get('name:bn','')]
# Existing front links are exact IDs or unique containing buildings. No point is snapped to a neighbouring roof.
fronts={k:sign(i,kind) for k,(i,kind) in street['fronts'].items()}
stalls=[]
for i,kind,x,y in street['shops']:
    if kind=='kiosk' or re.search(r'\b(stall|kiosk)\b',clean(shops[i]),re.I):
        stalls.append([i,kind,x,y,clean(shops[i]),shops[i].get('name:bn','')])
tags={i:t for i,k,t,p in records if k=='artery'}
roads={};excluded=set(json.loads((d/'crossings.json').read_bytes())['roads'])
for f in json.loads((d/'map.json').read_bytes())['files']+['wide.dat']:
    for kind,i,flag,xy in json.load(gzip.open(d/f)):
        if kind in ('street','avenue','lane') and i not in excluded and not flag and len(xy)>3:
            roads[i]=(kind,LineString(list(zip(xy[::2],xy[1::2]))))
road_ids=list(roads)
tree=STRtree([g for k,g in roads.values()])
items=[];islands=[];light=[];directory=[]
special={'w584818793':'minar','w469678553':'lascar','n6083926871':'cenotaph','n5295797821':'obelisk','n9819170927':'arch'}
for i,k,t,p in records:
    if k=='artery' or not p:continue
    pt=shape(p)
    if not local(pt):continue
    if k=='island':
        if len(p)>=2:islands.append([i,p])
        continue
    if i in special:k=special[i]
    elif k in ('artwork','monument','memorial'):
        if t.get('artwork_type')=='statue' or t.get('memorial') in ('statue','bust') or 'statue' in name(t).lower():k='statue'
        else:continue
    elif k not in ('street_lamp','traffic_signals','bus_stop','crossing','fountain','bench','bollard','jersey_barrier'):continue
    if k=='fountain' and len(p)>2 and LineString(p).length>115:continue
    if k=='street_lamp':light.append(pt)
    item=[i,k,*point(pt)]
    if k in ('traffic_signals','crossing'):
        road=road_ids[tree.nearest(pt)];kind,line=roads[road]
        if line.distance(pt)>2.5:continue
        if k=='crossing' and t.get('crossing') in ('unmarked','no','informal'):continue
        at=line.project(pt)
        a=line.interpolate(max(0,at-3));b=line.interpolate(min(line.length,at+3))
        if a.distance(b)<.1:continue
        item.extend([road,round(math.atan2(b.y-a.y,b.x-a.x),4),{'avenue':13,'street':9,'lane':5}[kind]])
    if k in ('statue','fountain',*special.values()) and clean(t):
        item.append(clean(t))
        directory.append([clean(t),k,*point(pt),i,t.get('name:bn',''),'monument memorial'])
    items.append(item)
# Fill gaps in the existing search index without replacing its curated names and aliases.
indexed={r[4] for r in json.load(gzip.open(d/'search.dat'))}
indexed.update(r[4] for r in json.loads((d/'extras.json').read_bytes())['pois'])
for i,k,label,bn in list(fronts.values())+[[i,k,n,bn] for i,k,x,y,n,bn in stalls]:
    if label and i not in indexed and shop_rows[i][1]:
        directory.append([label,k,*point(shape(shop_rows[i][1])),i,bn,''])
        indexed.add(i)
# Infer only the central strip of opposing named parallel carriageways, away from junctions.
paired=[i for i,t in tags.items() if i in roads and roads[i][0]=='avenue' and t.get('oneway')=='yes' and name(t) and roads[i][1].length>=26]
geoms=[roads[i][1] for i in paired]
lanes=STRtree(geoms)
def heading(line,d):
    a=line.interpolate(max(0,d-2));b=line.interpolate(min(line.length,d+2))
    return math.atan2(b.y-a.y,b.x-a.x)
dividers=[]
for ix,g in enumerate(geoms):
    i=paired[ix]
    for jx in lanes.query(g,predicate='dwithin',distance=25):
        if ix>=jx:continue
        j=paired[jx];h=geoms[jx]
        if name(tags[i])!=name(tags[j]):continue
        path=[]
        def save():
            if len(path)>=3:dividers.append([i,j,path.copy()])
            path.clear()
        for dist in range(7,int(g.length)-6,5):
            p=g.interpolate(dist);u=h.project(p);q=h.interpolate(u)
            if not (6<u<h.length-6 and 9<p.distance(q)<25 and math.cos(heading(g,dist)-heading(h,u))<-.96):
                save();continue
            mid=Point((p.x+q.x)/2,(p.y+q.y)/2)
            if any(road_ids[k] not in (i,j) for k in tree.query(mid,predicate='dwithin',distance=7)):
                save();continue
            path.append(point(mid))
        save()
lit=[i for i,t in tags.items() if i in roads and t.get('lit')=='yes']
meta=dict(source=street['provider'],snapshot=street['source'].split(' · ')[-1],attribution=street['attribution'],licence=street['licence'],
    method='Point assets retain OSM locations. Way markers use a point on the feature. Signals are offset to the kerb. Additional poles along lit=yes ways are illustrative. Divider lines interpolate opposing, same-name one-way avenues away from junctions. Island geometry is mapped. Business signs use source IDs or unique containing outlines. The exact storefront edge, monument shapes, colours and heights are estimates. No current opening status is implied.')
data=dict(meta=meta,fronts=fronts,stalls=stalls,items=items,lit=lit,dividers=dividers,islands=islands,directory=directory)
(d/'public-realm.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(Counter(row[1] for row in items))
print(len(lit),'lit ways',len(dividers),'divider runs',len(islands),'islands',len(stalls),'stalls',len(fronts),'fronts',sum(bool(a[2]) for a in fronts.values()),'named')
