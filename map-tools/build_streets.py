"""Derive street art inputs from the same city extract without assigning a business to a nearby building."""
import json,gzip,math
from pathlib import Path
from shapely import Point, Polygon, LineString, STRtree
from collections import defaultdict,Counter
ROOT=Path(__file__).resolve().parents[1]
d=ROOT/'pixel-kolkata/dist/client/data'
n=json.loads((d/'network.json').read_text(encoding='utf8'))
profiles=json.loads((d/'structures.json').read_text(encoding='utf8'))
rows={k:(t,g) for k,t,g in map(json.loads,gzip.open(ROOT/'street-source.jsonl.gz','rt',encoding='utf8'))}
shop_types={'fast_food','cafe','marketplace','restaurant','pharmacy','food_court'}
shops={}
for k,(t,g) in rows.items():
    kind=t.get('shop',t.get('amenity'))
    if (not t.get('shop') and kind not in shop_types) or kind in ('mall','vacant','no','closed','storage_rental'):continue
    if not g:continue
    if len(g)==1:pt=Point(g[0])
    elif len(g)>=4 and g[0]==g[-1]:pt=Polygon(g).representative_point()
    else:continue
    if abs(pt.x)<12000 and abs(pt.y)<12000:shops[k]=(pt,kind)
data={'source':'street-source.jsonl.gz · '+profiles['meta']['snapshot'],'attribution':profiles['meta']['attribution'],
      'licence':profiles['meta']['licence'],'provider':profiles['meta']['source'],
      'method':'Rail spans use bridge-tagged subway ways on the five routes. Tunnel ways are excluded. A station building is used only where it contains the source stop. Canopy cross-sections, pier spacing, heights and trains are illustrative. Frontages use matching way IDs or a unique containing outline. See public-realm.json for named signs and mapped kiosks. Pedestrians and parked bikes are illustrative. No live vehicle locations.',
      'spans':[],'stops':[],'fronts':{},'shops':[],'roads':{}}
elevated={}
for line in n['lines']:
    ways={w:LineString(rows[w][1]) for w in line['ways']}
    run=None
    for a,b in zip(line['track'],line['track'][1:]):
        m=Point((a[0]+b[0])/2,(a[1]+b[1])/2)
        err,k=min((geom.distance(m),k) for k,geom in ways.items())
        assert err<.03
        t=rows[k][0]
        if t.get('bridge') not in ('yes','viaduct') or t.get('tunnel') not in (None,'no'):
            run=None
            continue
        if run is None:
            run={'line':line['name'],'color':line['color'],'ways':[],'points':[a]}
            data['spans'].append(run)
        if k not in run['ways']:run['ways'].append(k)
        run['points'].append(b)
    for key in line['stops']:
        s=n['stops'][key]
        pt=Point(s['x'],s['y'])
        paths=[LineString(u['points']) for u in data['spans'] if u['line']==line['name']]
        rail=min(paths,key=lambda path:path.distance(pt))
        if rail.distance(pt)>15:continue
        distance=rail.project(pt)
        a=rail.interpolate(max(0,distance-25))
        b=rail.interpolate(min(rail.length,distance+25))
        ang=math.atan2(b.y-a.y,b.x-a.x)
        elevated.setdefault(key,(pt,ang,line['color']))
# Point index restricts comparisons to outlines which actually contain a candidate.
points={**{k:v[0] for k,v in shops.items()},**{k:v[0] for k,v in elevated.items()}}
keys=list(points)
index=STRtree(list(points.values()))
hits=defaultdict(list)
occupied={(math.floor(p.x/120),math.floor(p.y/120)) for p in points.values()}
info=json.loads((d/'map.json').read_text(encoding='utf8'))
for file in info['files']+['wide.dat']:
    for layer,key,h,pts in json.load(gzip.open(d/file)):
        if layer in ('lane','street','avenue') and h and key in rows and key!='w325369042':
            t,g=rows[key]
            if t.get('bridge') in ('yes','viaduct','cantilever','suspension','movable') and not t.get('tunnel') and LineString(g).length>18:
                data['roads'][key]=t.get('layer','1')
        if layer!='b':continue
        if key in shops:data['fronts'][key]=[key,shops[key][1]]
        # A coarse grid avoids constructing the full city's polygons in memory.
        if not any((i,j) in occupied for i in range(min(pts[::2])//120,max(pts[::2])//120+1)
                   for j in range(min(pts[1::2])//120,max(pts[1::2])//120+1)):continue
        poly=Polygon(list(zip(pts[::2],pts[1::2])))
        if not poly.is_valid:continue
        for i in index.query(poly,predicate='contains'):
            hits[keys[i]].append((key,poly))
for key,(pt,ang,color) in elevated.items():
    options=hits[key]
    candidates=[(id,p) for id,p in options if profiles['buildings'].get(id,{}).get('use')=='station' or id==key]
    footprint=None
    if len(candidates)==1:
        footprint,p=candidates[0]
    elif len(options)==1 and options[0][1].area>1300:
        id,p=options[0]
        # Single containing long polygon is an inferred station envelope.
        # Record this separately from a tagged station building.
        along=LineString([(pt.x+i*math.cos(ang),pt.y+i*math.sin(ang)) for i in [-110,110]])
        if p.intersection(along).length>85:footprint=id
    length,width=98,18
    if footprint:
        u,v=zip(*[((x-pt.x)*math.cos(ang)+(y-pt.y)*math.sin(ang),-(x-pt.x)*math.sin(ang)+(y-pt.y)*math.cos(ang)) for x,y in p.exterior.coords])
        length=max(54,min(172,2*min(-min(u),max(u))))
        width=max(12,min(26,2*min(-min(v),max(v))))
    s=n['stops'][key]
    association='tagged' if candidates and footprint else 'inferred' if footprint else 'point'
    data['stops'].append([key,s['name'],s['x'],s['y'],round(ang,6),round(length,1),round(width,1),color,footprint,association])
    print(s['name'],footprint,round(length),round(width),[(a,round(p.area)) for a,p in options][:3])
for key,(pt,kind) in shops.items():
    if key in data['fronts']:continue
    if len(hits[key])==1:
        id,poly=hits[key][0]
        if poly.area<1800 and id not in profiles['buildings']:
            data['fronts'].setdefault(id,[key,kind])
    if not hits[key] and key.startswith('n'):data['shops'].append([key,kind,int(pt.x),int(pt.y)])
print('elevated',len(data['spans']),len(data['stops']),'mapped roofs',sum(bool(row[8]) for row in data['stops']),'road bridges',len(data['roads']),'shop front contexts',len(data['fronts']),'freestanding POI',len(data['shops']))
# The passenger graph follows one rail. The illustrated two-track deck must
# enter the middle of the platform, not the side of the canopy. Preserve the
# original graph and taper only the drawn centreline near each station.
for span in data['spans']:
    line=LineString(span['points'])
    route=next(l for l in n['lines'] if l['name']==span['line'])
    trace=LineString(route['track'])
    start=trace.project(Point(line.coords[0]))
    end=trace.project(Point(line.coords[-1]))
    assert abs(end-start-line.length)<.05
    span.update(start=round(start,3),end=round(end,3),
                portalIn=start>1,portalOut=end+1<trace.length)
    stops=[]
    samples={0,line.length}
    distance=0
    for a,b in zip(span['points'],span['points'][1:]):
        distance+=math.dist(a,b)
        samples.add(min(distance,line.length))
    for key,name,x,y,angle,length,width,color,outline,association in data['stops']:
        point=Point(x,y)
        if color!=span['color'] or line.distance(point)>15:continue
        distance=line.project(point)
        stops.append((distance,x,y,angle,length*.5))
        for sign in [-1,1]:
            for i in range(0,81,10):
                samples.add(max(0,min(line.length,distance+sign*(length*.5+i))))
    drawing=[]
    for d0 in sorted(samples):
        pt=line.interpolate(d0)
        x,y=pt.x,pt.y
        for d1,cx,cy,a,half in stops:
            offset=d0-d1
            ratio=max(0,min(1,(half+80-abs(offset))/80))
            if not ratio:continue
            ratio=ratio*ratio*(3-2*ratio)
            x+=(cx+math.cos(a)*offset-x)*ratio
            y+=(cy+math.sin(a)*offset-y)*ratio
        item=[round(x,2),round(y,2)]
        if not drawing or math.dist(item,drawing[-1])>.2:drawing.append(item)
    span['deck']=drawing
    # The railway system map identifies Tollygunge as surface level.
    # Jessore Road is at grade just before the airport tunnel.
    deck=LineString(drawing)
    surface=[]
    for key,name,x,y,angle,length,width,color,outline,association in data['stops']:
        if key not in ('n5421536497','n13088491871') or deck.distance(Point(x,y))>1:continue
        at=deck.project(Point(x,y))
        surface.append([0 if span['portalIn'] else round(at-length/2-16,2),
                        round(deck.length if span['portalOut'] else at+length/2+16,2)])
    span['surface']=surface
data['method']+=' Portal boundaries use bridge to tunnel changes on the route. Surface stops are documented separately. Vertical profiles, ramps and simulated timing are illustrative.'
data['surfaceSources']={
    'n5421536497':'https://rb.indianrailways.gov.in/uploads/directorate/civil_engg/pdf/2022/Metro%20Kolkata%20Zonal%20Rly%20System%20Map%20-%202022.pdf',
    'n13088491871':'https://timesofindia.indiatimes.com/city/kolkata/airport-hub-six-more-stations-all-set-to-redefine-kols-metro-commute-experience/amp_articleshow/123416753.cms'}
data['method']+=' Original rail geometry is retained in points. The illustrated double-track deck centres on platforms and tapers back to the mapped guide rail over 80 metres.'
(d/'streets.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
