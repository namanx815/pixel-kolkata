"""Join public bridge ways to rendered roads, preserving every OSM identifier."""
import gzip,heapq,json,math,re
from collections import defaultdict,Counter
from pathlib import Path
from shapely import LineString,Polygon
root=Path(__file__).resolve().parents[1]
d=root/'pixel-kolkata/dist/client/data'
metadata=json.loads((d/'map.json').read_bytes())
tags=json.load(gzip.open(root/'crossings-source.json.gz'))
roads={}
names=defaultdict(list)
adj=defaultdict(list)
for f in metadata['files']+['wide.dat']:
    for layer,k,h,p in json.load(gzip.open(d/f)):
        if k=='r18133767' and layer=='water':
            river=Polygon(list(zip(p[::2],p[1::2]))).buffer(0)
        if layer not in ('lane','street','avenue') or not h or k not in tags:continue
        t=tags[k]
        if t.get('bridge') not in ('yes','viaduct') or t.get('tunnel','no')!='no':continue
        pts=list(zip(p[::2],p[1::2]))
        line=LineString(pts)
        if line.length<2 or pts[0]==pts[-1]:continue
        name=t.get('bridge:name:en') or t.get('bridge:name') or t.get('name:en') or t.get('name','')
        bn=t.get('bridge:name:bn',t.get('name:bn',''))
        one=t.get('oneway','yes' if t['highway'] in ('motorway','motorway_link') else '')
        sign=-1 if one=='-1' else 1 if one in ('yes','1','true') else 0
        lanes=t.get('lanes','')
        count=max(1,min(6,int(lanes))) if lanes.isdigit() else 1 if layer=='lane' or sign and layer=='street' else 2
        width=t.get('width','').removesuffix(' m')
        width=float(width) if re.fullmatch(r'[1-9]\d?(?:\.\d+)?',width) else 3.35*count+1.1
        if k=='w204283631':width,count=20,6
        level=max(1,min(3,int(t.get('layer','1'))))
        r=dict(width=round(max(3,min(width,24)),1),lanes=count,dir=sign,level=level,xy=p)
        roads[k]=r
        for u,v in [(pts[0],pts[-1]),(pts[-1],pts[0])]:adj[u].append((v,line.length,k))
        if name and name.lower() not in ('flyover','bridge') and re.search(r'flyover|setu|bridge|pool|pul$|sarani flyover',name,re.I):
            names[name].append((line.length,k,bn))
            r['name']=name
# Distance from a free abutment along connected bridge edges. Short OSM
# splits at intersections must never generate a dip down to the street.
queue=[(0,node) for node,edges in adj.items() if len(edges)==1]
heapq.heapify(queue)
dist={}
while queue:
    at,u=heapq.heappop(queue)
    if u in dist:continue
    dist[u]=at
    for v,length,k in adj[u]:
        if v not in dist:heapq.heappush(queue,(at+length,v))
special={
    'Howrah Bridge':('truss',['w204283631'],'হাওড়া সেতু','Rabindra Setu'),
    'Vidyasagar Setu':('cable',['w22828588','w52097406'],'বিদ্যাসাগর সেতু','Second Hooghly Bridge'),
    'Vivekananda Setu':('girder',['w52154091','w52154103'],'বিবেকানন্দ সেতু','Bally Bridge'),
    'Nivedita Setu':('extradosed',['w118249573','w118249575'],'নিবেদিতা সেতু','Second Vivekananda Bridge')
}
def geom(key):
    p=roads[key]['xy']
    return LineString(list(zip(p[::2],p[1::2])))
for k,r in roads.items():
    p=r['xy']
    r['approach']=[round(min(140,dist.get(tuple(pt),140)),2) for pt in (p[:2],p[-2:])]
    if r['dir']==0 and r['lanes']==1 and r['width']<4.6:r['width']=4.6
places=[]
for name,(style,ids,bn,alias) in special.items():
    midpoints=[]
    for k in ids:
        line=geom(k)
        water=line.intersection(river)
        assert water.length>250
        mid=water.interpolate(.5,normalized=True)
        midpoints.append(mid)
        roads[k].update(style=style,center=round(line.project(mid),2),name=name)
    x,y=[round(sum(getattr(pt,axis) for pt in midpoints)/len(midpoints)) for axis in ('x','y')]
    places.append([ids[0],name,bn,x,y,alias,'Bridge'])
for name,items in sorted(names.items()):
    if name in special or name=='Rabindra Setu':continue
    length,k,bn=max(items)
    if name=='Vidyasagar Flyover':
        k=max(row for row in items if 'style' not in roads[row[1]])[1]
    mid=geom(k).interpolate(.5,normalized=True)
    alias={'Acharya Jagadish Chandra Bose Flyover':'AJC Bose Road Flyover','Maa Flyover':'Ma Flyover Parama Flyover'}.get(name,'')
    places.append([k,name,bn,round(mid.x),round(mid.y),alias,'Flyover' if 'flyover' in name.lower() else 'Bridge'])
assert len(places)==len({p[0] for p in places})
assert all(abs(p[3])<12000 and abs(p[4])<12000 for p in places)
assert not (json.loads((d/'streets.json').read_bytes())['roads'].keys()-roads.keys())
data=dict(source=metadata['source'],snapshot=metadata['snapshot'],licence=metadata['licence'],attribution=metadata['attribution'],
          method='Drivable map ways with bridge=yes or viaduct, excluding tunnels, closed rings and sub-2 m fragments. IDs are OSM ways. Named search points use one representative span. Paired Hooghly crossings use the mean mid-water position. Deck height, ramps, lane widths where missing, pier placement and tower positions are illustrative. Vehicle flow is simulated.',
          references=['https://howrah.gov.in/tourist-place/howrah-bridge/','https://hrbc.org.in/uploads_pdf/68b030051a598_Vidyasagar_Setu.pdf','https://www.sbp.de/en/project/second-vivekananda-bridge-nivedita-setu-checking/','https://www.hrbc.org.in/overview'],
          roads=roads,places=places)
(d/'crossings.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('ways',len(roads),'named destinations',len(places),Counter(p[-1] for p in places))
for k,name,bn,x,y,alias,kind in places:
    if name in special or name in ('Maa Flyover','Gariahat Flyover','Acharya Jagadish Chandra Bose Flyover','Park Street Flyover'):
        print(name,f'{22.56-y/110740:.6f},{88.38+x/102840:.6f}',k)
