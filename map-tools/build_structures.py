"""Match tagged buildings and campus-contained structures to existing map IDs. Requires Shapely 2."""
from collections import Counter,defaultdict
import gzip,json,math
from pathlib import Path
from shapely import Polygon,STRtree,Point,affinity,box
from shapely.ops import polylabel

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'pixel-kolkata/dist/client/data'
def load(name):
    return json.load(gzip.open(DATA/name,'rt',encoding='utf8'))
def use(t):
    for tag in ('amenity','healthcare','shop','tourism','building'):
        v=t.get(tag)
        if v in ('hospital','clinic','fuel','mall','hotel','cinema','museum','school','office','warehouse','industrial','apartments'): return v
        if v in ('college','university'):return 'school'
        if v in ('retail','supermarket','marketplace','department_store'):return 'retail'
        if v in ('commercial','public'):return 'office'
        if v in ('train_station','transportation'):return 'station'
    return None
def xy(p):
    return [round(p.x,1),round(p.y,1)]
def interior(poly):
    # Fit a smaller, oriented rectangle entirely inside the actual roof for decorative equipment.
    center=polylabel(poly,tolerance=.7)
    ring=list(poly.minimum_rotated_rectangle.exterior.coords)
    a,b=max(zip(ring,ring[1:]),key=lambda side:math.dist(*side))
    angle=math.atan2(b[1]-a[1],b[0]-a[0])
    w=math.dist(a,b)*.72
    h=poly.minimum_rotated_rectangle.area/math.dist(a,b)*.54
    while min(w,h)>1.5:
        rect=box(center.x-w/2,center.y-h/2,center.x+w/2,center.y+h/2)
        rect=affinity.rotate(rect,angle,origin=center,use_radians=True)
        if poly.covers(rect):
            return [*xy(center),round(angle,5),round(w,2),round(h,2)]
        w*=.88
        h*=.88
    return None

tagged,sites,pois,parts={},[],[],[]
with gzip.open(ROOT/'facilities-source.jsonl.gz','rt',encoding='utf8') as src:
    meta=json.loads(next(src))
    for key,t,rings in map(json.loads,src):
        kind=use(t)
        poly=Point(rings[0][0]) if key.startswith('n') else Polygon(rings[0],rings[1:])
        if not poly.is_valid or poly.is_empty: continue
        if t.get('building:part') and not key.startswith('n'):
            try: height=float(t['height']) if 'height' in t else float(t["building:levels"])*3.3
            except (KeyError,ValueError):continue
            if 0<height<=160:parts.append((key,poly,height))
            continue
        c=poly.representative_point()
        if abs(c.x)>=12000 or abs(c.y)>=12000:continue
        if kind in ('hospital','fuel','mall','clinic') and (kind=='fuel' or t.get('name') or t.get('name:en')):
            label=polylabel(poly,tolerance=.6) if poly.geom_type=='Polygon' else c
            pois.append([key,kind,t.get('name:en',t.get('name',t.get('brand',''))),*xy(label),t.get('name:bn','')])
        if key.startswith('n'):continue
        if t.get('building') not in (None,'no','demolished'):
            tagged[key]=(kind,t,poly)
        elif kind in ('hospital','school','mall','fuel'):
            sites.append((key,kind,poly))
site_tree=STRtree([p for _,_,p in sites])
part_tree=STRtree([p for _,p,_ in parts])
buildings={}
inferred=Counter()
info=json.loads((DATA/'map.json').read_text(encoding='utf8'))
for file in info['files']+['wide.dat']:
    for layer,key,height,pts in load(file):
        if layer!='b':continue
        kind,t,survey=tagged.get(key,(None,{},None))
        # Most features have no input role. Only test containment near a known campus.
        x,y=pts[:2]
        near=site_tree.query(Point(x,y)) if not kind else []
        nearby_parts=part_tree.query(box(min(pts[::2]),min(pts[1::2]),max(pts[::2]),max(pts[1::2]))) if parts else []
        if not kind and not len(near) and not len(nearby_parts):continue
        poly=Polygon(list(zip(pts[::2],pts[1::2])))
        if not poly.is_valid or poly.area<12: continue
        if survey is not None and not survey.exterior.equals(poly.exterior): continue
        campus=None
        if not kind:
            matches=[sites[i] for i in near if sites[i][2].covers(poly) and sites[i][2].area>poly.area*1.03]
            if len(matches)==1:
                campus,style,_=matches[0]
                if style!='fuel' or t.get('building')=='roof':
                    kind=style
                    inferred[kind]+=1
        levels=[]
        for i in nearby_parts:
            pid,section,z=parts[i]
            if poly.covers(section) and section.area<poly.area*.97 and section.area>9 and not section.interiors:
                levels.append([pid,round(z,1),[int(n) for xy in section.exterior.coords for n in xy]])
        if not kind and not levels:continue
        obj={'use':kind or 'building'}
        if height:obj['height']=min(160,abs(height))
        if kind in ('hospital','clinic','mall','fuel'):
            u,v=zip(*[((x+y)/math.sqrt(2),(y-x)/math.sqrt(8)) for x,y in poly.exterior.coords])
            obj['viewBounds']=[round(x,2) for x in (min(u),min(v),max(u),max(v))]
        if campus:obj['within']=campus
        if kind in ('hospital','clinic','mall','fuel','station','cinema','museum','hotel') and not poly.interiors:
            fit=interior(poly)
            if fit:obj['inset']=fit
        if levels:obj['parts']=levels
        if kind=='fuel' and t.get('brand'):obj['brand']=t['brand']
        if t.get('building:levels','').isdigit():obj['levels']=int(t['building:levels'])
        buildings[key]=obj

# The two Quest Mall ways have the same name and one is fully nested. Draw
# the curved outline as part of the parent illustration. Keep both source IDs.
outer,inner='w637085324','w249208796'
if outer in buildings and inner in buildings:
    _,a,base=tagged[outer]
    _,b,section=tagged[inner]
    assert a['name']==b['name'] and base.covers(section)
    buildings[inner]['drawWith']=outer
    buildings[outer]['upperIllustration']=[inner,[int(n) for p in section.exterior.coords for n in p]]
    buildings[outer]['note']='Nested same-name outlines. Tiering is illustrative. No mapped vertical separation.'
for flag,kind,name,x,y,lang in pois:
    if flag in buildings and 'inset' in buildings[flag]:
        assert tagged[flag][2].covers(Point(x,y))

meta.update(source=info['source'],attribution=info['attribution'],licence=info['licence'],
    method='Keyed to existing outline IDs. Within denotes a campus containment inference, not the function of that wing. Only fuel-tagged buildings and mapped roofs on fuel sites receive a canopy. Standalone points never create a building. Inset is a calculated interior rectangle for decorative roof details. Untagged heights, facades, roof details and internal volumes are illustrative.',
    references={'w637085324':'https://www.concat.in/portfolio/quest-mall/','w359501868':'https://www.telegraphindia.com/entertainment/all-about-acropolis/cid/201275'})
print("Buildings",len(buildings),Counter(v['use'] for v in buildings.values()),"campus",inferred,"parts",sum(len(v.get("parts",[])) for v in buildings.values()))
print("Points",Counter(p[1] for p in pois))
for k in ['w120180056','w359501868','w637085324','w143600756','w150612583','w1356008737','w237486315','w359765138']:
    print(k,buildings.get(k))
    assert k in buildings
(DATA/'structures.json').write_text(json.dumps(dict(meta=meta,buildings=buildings,places=pois),separators=(',',':'),ensure_ascii=False),encoding='utf8')
