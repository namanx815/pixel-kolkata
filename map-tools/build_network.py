"""Trace one representative passenger track through each published Kolkata Metro stop sequence."""
from collections import defaultdict
import gzip, heapq, json, math
from pathlib import Path

DATA = Path(__file__).resolve().parents[1]/"pixel-kolkata/dist/client/data"
def load(key):
    return json.load(gzip.open(DATA/(key+".dat"),"rt",encoding="utf8"))
ways, raw = load("metro")
rows = {r[3]:r for r in raw}
names = {r[4]:r[5] for r in load("search") if r[5]}
names.update(n10036655361="দক্ষিণেশ্বর", n11703389776="কবি সুভাষ", n13088491874="দমদম ক্যান্টনমেন্ট", n13088491840="জয় হিন্দ বিমানবন্দর")
bn = {r[0]:r[5] for r in load("search") if r[5] and r[1]=="station"}
# Source geometry IDs rather than indices. Validate the ordered stops manually on snapshot changes.
lines = [
    ("Blue","নীল","#2066c2",128,"n10036655361 n8475640176 n5421551283 n5421537963 n5421548359 n5421546974 n5421546940 n5421546475 n5421545390 n5421528426 n5421543316 n5421545051 n5421528503 n5421543288 n5421542551 n5421541284 n5421540159 n5421539684 n5421538365 n5421536497 n5421533468 w469357608 w535333554 n5421533465 n5421533466"),
    ("Green","সবুজ","#00875e",129,"n11699268225 n11699268224 n11699268223 n11703282685 n9884790401 n7976140072 n7976140069 n7976140066 n7976140063 n7976140060 n7976140059 n7976140073"),
    ("Purple","বেগুনি","#8937b2",130,"n10296539478 n10296539469 n10296539474 n9321292345 n9321290815 n10296539476 n11699268226"),
    ("Orange","কমলা","#e66019",131,"n11703389776 n11447425096 n11447425095 n11447425092 n11447425091 n13088485707 n13088485704 n13088485701 n13088458999"),
    ("Yellow","হলুদ","#f4bf06",132,"n5421551283 n13088491874 n13088491871 n13088491840")
]
official = "https://mtp.indianrailways.gov.in/offerings/schemes-and-services/preview/"
out = dict(asOf="2026-12-30",source="metro.dat · © OpenStreetMap contributors · ODbL 1.0",
           scope="Representative tracks between listed passenger stops. Network diagram, not service status.",
           lines=[],stops={},excluded=[])
edges=[]
graph=defaultdict(set)
for way,pts in ways:
    for a,b in zip(pts,pts[1:]):
        a,b=tuple(a),tuple(b)
        if a==b:continue
        graph[a].add(b)
        graph[b].add(a)
        edges.append((a,b,way))
components={}
for start in graph:
    if start in components:continue
    q=[start]
    while q:
        a=q.pop()
        if a not in components:
            components[a]=start
            q.extend(graph[a])
groups=defaultdict(list)
for a,b,way in edges:
    groups[components[a]].append((a,b,way))

def snap(p,edge):
    a,b,_=edge
    dx,dy=b[0]-a[0],b[1]-a[1]
    t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)))
    pt=(round(a[0]+dx*t,2),round(a[1]+dy*t,2))
    return math.dist(p,pt),pt,edge

def trace(g,a,b):
    queue=[(0,a)]
    cost={a:0}
    prev={}
    while queue:
        d,u=heapq.heappop(queue)
        if u==b:break
        if d!=cost[u]:continue
        for v,way in g[u].items():
            nd=d+math.dist(u,v)
            if nd<cost.get(v,math.inf):
                cost[v]=nd
                prev[v]=(u,way)
                heapq.heappush(queue,(nd,v))
    pts,used=[b],set()
    while pts[-1]!=a:
        v,w=prev[pts[-1]]
        pts.append(v)
        used.add(w)
    return pts[::-1],used

for name,local,color,ref,sequence in lines:
    ids=sequence.split()
    pts=[rows[k][1:3] for k in ids]
    options=[]
    for group in groups.values():
        if len(group)<len(ids):continue
        snaps=[min(snap(p,e) for e in group) for p in pts]
        options.append((max(d for d,_,_ in snaps),sum(d for d,_,_ in snaps),snaps,group))
    error,_,snaps,group=min(options)
    assert error<26, (name,error)
    # Both Noapara tracks pass the stop node. The closest one by itself
    # takes the airport service north into a crossover before turning back.
    # Select the platform track with a direct path to the other terminal.
    starts=[snaps[0]]
    if name=="Yellow":
        starts=[s for e in group if (s:=snap(pts[0],e))[0]<12]
    g=defaultdict(dict)
    splits=defaultdict(set)
    for d,p,e in snaps+starts:splits[e].add(p)
    for e in group:
        a,b,w=e
        nodes=sorted({a,b}|splits[e],key=lambda p:math.dist(a,p))
        for u,v in zip(nodes,nodes[1:]):
            g[u][v]=g[v][u]=w
    # Pick a continuous track. Snapping independently to both directions
    # makes the path reverse at crossovers and visit depots.
    track,used=min((trace(g,s[1],snaps[-1][1]) for s in starts),
                   key=lambda result:sum(map(math.dist,result[0],result[0][1:])))
    assert all((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>0
               for a,b,c in zip(track,track[1:],track[2:])), (name,'reversal')
    traced=[(a,b,i) for i,(a,b) in enumerate(zip(track,track[1:]))]
    snaps=[min(snap(pt,e) for e in traced) for pt in pts]
    error=max(d for d,_,_ in snaps)
    order=[e[2] for _,_,e in snaps]
    assert order==sorted(order) and error<42, (name,error,order)
    for k,(d,p,e) in zip(ids,snaps):
        source,x,y,_=rows[k]
        display={"Jai Hind":"Jai Hind Bimanbandar","Majerhat":"Majherhat","Dakshineshwar":"Dakshineswar"}.get(source,source.split(" (")[0])
        station=out["stops"].setdefault(k,dict(id=k,x=x,y=y,name=display,alias=source,
            bn=names.get(k,bn.get(source,"")),lines=[],platforms=[]))
        station["lines"].append(name)
        station["platforms"].append(p)
    out["lines"].append(dict(name=name,bn=local,color=color,source=official+str(ref),stops=ids,track=track,ways=sorted(used)))
    print(name,len(ids),"stops",len(used),"ways",round(sum(math.dist(a,b) for a,b in zip(track,track[1:]))/1000,2),"km",round(error,1),"m max station offset")
out["transfers"]=[["n5421545051","n11703282685"],["n5421551283"]]
out["excluded"]=sorted(set(rows)-out["stops"].keys())
assert len(out["stops"])==56
(DATA/"network.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")),encoding="utf8")
