"""Blender 5.3 background build. Geometry is in local metres. Heights and details are illustrative."""
import sys
import bpy
import bmesh
import math
import gzip
import json
import random
from math import sin, cos, pi, hypot, atan2
from pathlib import Path
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from collections import defaultdict

ROOT=Path(__file__).resolve().parent.parent
ASSETS=ROOT/'pixel-kolkata'/'dist'/'client'
DATA=ASSETS/'data'
MODEL_DIR=ASSETS/'models'
MODEL_DIR.mkdir(exist_ok=True)
TAU=2*pi
palette={
    'ivory':'fff1cf','shade':'ddc6a2','trim':'fffbe8','gilt':'dfa347','glass':'35566d','ink':'222c45',
    'slate':'425066','road':'707782','stone':'dbc09e','path':'f7dfb0','grass':'86bc5d','lime':'b0d464',
    'earth':'906847','edge':'434b52','teal':'35acbc','aqua':'8ce0d5','cream':'f6d79c','brick':'ba5038',
    'red':'d86842','orange':'eb854c','leaf':'378354','forest':'23624c','canopy':'69a847','gold':'ffbf18',
    'rose':'d6887b','ash':'92aeb2','roof':'e7c994','pink':'e87485','blue':'257ea0','white':'ffffff','lantern':'ffe197','iron':'293d46'
}
def linear(s):
    return tuple(((int(s[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)

def begin(title):
    global group
    group=title

def face(points,color):
    vs,fs,cs=parts[group]
    fs.append(tuple(range(len(vs),len(vs)+len(points))))
    vs.extend(points)
    cs.append(color)

def prism(ring,z,h,color,cap=None):
    high=[(x,y,z+h) for x,y in ring]
    low=[(x,y,z) for x,y in ring]
    face(low[::-1],color)
    face(high,cap or color)
    for i in range(len(ring)):
        face([low[i-1],low[i],high[i],high[i-1]],color)

def box(x,y,z,w,d,h,color,angle=0,cap=None):
    a,b=cos(angle),sin(angle)
    ring=[(x+i*a-j*b,y+i*b+j*a) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
    prism(ring,z,h,color,cap)

def lathe(x,y,z,profile,color,n=16):
    previous=None
    for height,radius in profile:
        ring=[(x+radius*cos(i*TAU/n),y+radius*sin(i*TAU/n),z+height) for i in range(n)]
        if previous is None:
            face(ring[::-1],color)
        else:
            for i in range(n):
                face([previous[i-1],previous[i],ring[i],ring[i-1]],color)
        previous=ring
    face(ring,color)

def cylinder(x,y,z,r,h,color,n=16):
    lathe(x,y,z,[(0,r),(h,r)],color,n)

def profile_mesh(ring,holes,z,h,wall,top):
    points=[]
    polys=[]
    for contour in [ring]+holes:
        path=list(dict.fromkeys(contour))
        if len(path)<3:continue
        if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(path,path[1:]+path[:1]))<0:path.reverse()
        polys.append(list(range(len(points),len(points)+len(path))))
        points.extend(Vector(p) for p in path)
    if not polys:return
    vs,_,triangles,_,_,inside=delaunay_2d_cdt(points,[],polys,0,.001)
    edges={}
    for tri,cover in zip(triangles,inside):
        if set(cover)!={0}:continue
        face([(*vs[i],z+h) for i in tri],top)
        face([(*vs[i],z) for i in reversed(tri)],wall)
        for a,b in zip(tri,tri[1:]+tri[:1]):
            if (b,a) in edges:del edges[b,a]
            else:edges[a,b]=True
    for a,b in edges:
        face([(*vs[a],z),(*vs[b],z),(*vs[b],z+h),(*vs[a],z+h)],wall)

def arch(x,y,z,r,h,side,angle=0):
    # Semicircular fanlights and a raised ivory surround.
    def pt(a,b,c):
        return (x+a*cos(angle)-b*sin(angle),y+a*sin(angle)+b*cos(angle),z+c)
    base=h-r
    border=[(-r,0),(r,0)]+[(r*cos(i*pi/10),base+r*sin(i*pi/10)) for i in range(11)]
    face([pt(a,side*.06,c) for a,c in border][::(-side)],'glass')
    for i in range(10):
        def arch_pt(k,rad):return pt(rad*cos(k*pi/10),side*.16,base+rad*sin(k*pi/10))
        face([arch_pt(i,r),arch_pt(i,r*1.18),arch_pt(i+1,r*1.18),arch_pt(i+1,r)][::(-side)],'trim')
    for off in (-r*1.08,0,r*1.08):
        px,py,_=pt(off,side*.11,0)
        box(px,py,z,.15*r,.25*r,base,'shade' if off==0 else 'trim',angle)
    px,py,_=pt(0,side*.13,0)
    box(px,py,z+base,2.28*r,.3*r,.17*r,'trim',angle)
    box(px,py,z,2.4*r,.44*r,.19*r,'shade',angle)

def dome(x,y,z,r,hero=False):
    n=40 if hero else 16
    cylinder(x,y,z,r*1.07,r*.12,'shade',n)
    cylinder(x,y,z+r*.12,r*.95,r*.76,'ivory',n)
    count=20 if hero else 8
    for i in range(count):
        a=TAU*i/count
        window_width=r*.19 if hero else r*.38
        box(x+cos(a)*r*.96,y+sin(a)*r*.96,z+r*.26,window_width,r*.05,r*.49,'glass',a+pi/2)
        a+=pi/count
        cylinder(x+cos(a)*r,y+sin(a)*r,z+r*.17,r*.047 if hero else r*.085,r*.66,'trim',8)
    lathe(x,y,z,[(r*.83,r*1.03),(r*.91,r*1.12),(r*.99,r*1.12),(r*1.05,r*.96)],'trim',n)
    lathe(x,y,z,[(r*(1.03+h),r*w) for h,w in [(0,.96),(.18,.95),(.4,.88),(.61,.75),(.79,.57),(.94,.31),(1.01,.13)]],'ivory',n)
    if hero:
        for j in range(16):
            a=TAU*j/16
            rib=[(x+cos(a)*r*w,y+sin(a)*r*w,z+r*(1.03+h)) for h,w in [(0,.966),(.18,.959),(.4,.893),(.61,.765),(.79,.585),(.94,.325),(1.01,.13)]]
            for p,q in zip(rib,rib[1:]):
                face([p,q,(q[0]-.24*sin(a),q[1]+.24*cos(a),q[2]),(p[0]-.24*sin(a),p[1]+.24*cos(a),p[2])],'shade')
        cylinder(x,y,z+r*2.02,2.8,1.1,'trim',24)
        cylinder(x,y,z+r*2.02+1.1,1.7,3.6,'glass',16)
        for i in range(8):cylinder(x+1.94*cos(i*pi/4),y+1.94*sin(i*pi/4),z+r*2.02+1.1,.23,3.7,'trim',8)
        lathe(x,y,z+r*2.02+4.7,[(0,2.5),(.6,2.5),(1.8,1.5),(2.4,.5)],'ivory')
        base=z+r*2.02+7.1
        cylinder(x,y,base,.45,1.4,'ink',10)
        lathe(x,y,base+1,[(0,.9),(1.5,.44),(2.1,.66),(2.6,.24),(3.05,.38),(3.5,.16)],'ink',10)
        for side in [-1,1]:
            face([(x,y,base+2.6),(x+side*2.8,y+.35,base+5.2),(x+side*1.9,y+.2,base+2.8),(x,y,base+2.1)],'ink')
        box(x+1.7,y-.6,base+3.35,3.2,.24,.24,'ink')
    else:
        lathe(x,y,z+r*2,[(0,r*.18),(.22*r,.15*r),(.61*r,.025*r)],'gilt',8)

def victoria():
    begin('Victoria Memorial | OSM way 36165294 | stylized architecture')
    for y in (-23,23):
        box(0,y,.2,98,19,19,'ivory')
        for z,w,h,color in [(.25,1.8,1.4,'shade'),(2,1,.65,'trim'),(9.4,.85,.68,'shade'),(17.8,1,.48,'shade'),(18.6,2,.95,'trim'),(19.55,.5,1,'ivory')]:
            box(0,y,z,98+w,19+w,h,color)
        side=1 if y>0 else -1
        for x in range(-42,43,5):
            if abs(x)<15:continue
            arch(x,side*32.5,2.75,1.45,5.5,side)
            arch(x,side*32.5,10.5,1.58,6.3,side)
            for z in [2.7,10.3]:
                box(x+2.4,side*32.83,z,.64,.78,7,'trim')
        for x in (-46,46):
            box(x,y,18.8,11,13,4.4,'ivory')
            box(x,y,22.8,12.4,14.5,.9,'trim')
            dome(x,y,23.7,5.7)
        box(0,side*32,1.5,29,12,21,'ivory')
        arch(0,side*38,3,4.3,14.6,side)
        for x in (-11,-7,7,11):
            cylinder(x,side*38.7,2,1.18,17,'trim')
            for z in (2,3,18,19):box(x,side*38.7,z,3,3,.7,'shade')
        box(0,side*34,19.6,32,13,.9,'trim')
        box(0,side*34,20.5,31,12,2.4,'ivory')
        for x in range(-13,14,2):box(x,side*39.4,22.9,.9,.9,1.2,'trim')
        for i in range(12):
            box(0,side*(40+i*.85),.21,25+i*.43,1,2.52-i*.2,'ivory')
        for x in [-14,14]:
            cylinder(x,side*33,22.1,2.1,2.1,'trim')
            dome(x,side*33,24,2.2)
    box(0,0,.21,37,49,23,'ivory')
    for sx in (-1,1):
        for y in range(-12,14,4):
            arch(sx*18.5,y,3,1.18,13,-sx,pi/2)
        for y in [-15,15]:
            dome(sx*16.7,y,23.2,4.55)
        for i in range(-6,7):
            arch(sx*49,i*1.4+23,4,.52,8,-sx,pi/2)
    box(0,0,22.8,39,39,2,'trim')
    cylinder(0,0,24.7,18.4,3,'ivory',32)
    dome(0,0,27.7,15.7,True)

def facade(ring,h,wall,hero=False,interior=False):
    # Build narrow relief on both sides of the actual contour, facing out.
    sign=1 if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(ring,ring[1:]+ring[:1]))>0 else -1
    if interior:sign=-sign
    for (x,y),(xx,yy) in zip(ring,ring[1:]+ring[:1]):
        length=hypot(xx-x,yy-y)
        if length<3:continue
        a=atan2(yy-y,xx-x)
        story=5 if hero else 4.2
        levels=3 if hero else max(1,round(h/story))
        rise=h/levels
        def block(t,offset,z,w,d,height,c):
            box(x+t*(xx-x)+sign*offset*sin(a),y+t*(yy-y)-sign*offset*cos(a),z,w,d,height,c,a)
        block(.5,0,h-.7,length+.5,1,1,'trim')
        block(.5,0,h+.3,length,.6,.62,wall)
        count=max(1,int(length/(4.9 if hero else 4.15)))
        for k in range(levels):
            z=.4+k*rise
            block(.5,.08,z,length,.52,.26,'shade' if not hero else 'cream')
            for j in range(count):
                t=(j+.5)/count
                if hero and length>55:
                    arch(x+t*(xx-x),y+t*(yy-y),z+.61,1.15,rise*.68,-sign,a)
                    block(j/count,.28,z,.75,.64,rise,'red')
                else:
                    block(t,.12,z+.83,1.85,.3,rise*.54,'glass')
                    block(t,.29,z+.65,2.22,.5,.25,'trim')
                    if k%2==0:block(t,.32,z+.9,.17,.14,rise*.5,'shade')
        # The long face overlooking the tank has a six-column portico.
        # The other long edge backs onto the north side of the block.
        if hero and length>150 and y+yy<sum(pt[1] for pt in ring)*2/len(ring):
            def pos(along,outward):
                return (x+(.5+along/length)*(xx-x)+sign*outward*sin(a),
                        y+(.5+along/length)*(yy-y)-sign*outward*cos(a))
            outer=3.25
            for i in range(6):
                u=-16.25+6.5*i
                block(.5+u/length,outer,.2,2.25,1.8,6.3,'brick')
                block(.5+u/length,outer,5.75,2.42,2.02,.74,'cream')
                bx,by=pos(u,outer)
                lathe(bx,by,6.6,[(0,1.03),(.43,1.03),(.68,.86),(.88,.77),(10.25,.63),
                                  (10.42,.86),(10.6,.72),(11.24,1.04),(11.46,1.04)],'ivory',16)
                block(.5+u/length,outer,18.02,2.34,2.32,.52,'cream')
            block(.5,2,6.35,39,5,.55,'trim')
            block(.5,2,18.45,39,5,.76,'brick')
            block(.5,2,19.2,40,5.3,.57,'cream')
            # Solid triangular gable instead of stacked ledges.
            v=[(*pos(u,t),z) for t in (0,4.5) for u,z in ((-19,19.75),(19,19.75),(0,25.1))]
            face(v[:3],'brick');face(v[3:][::-1],'brick')
            for j in range(3):
                k=(j+1)%3
                face([v[j],v[k],v[k+3],v[j+3]],'cream')
            for side in [-1,1]:
                for i in range(24):
                    u=side*(i+.5)*.805
                    block(.5+u/length,4.58,25.08-abs(u)*.28,1.02,.58,.44,'trim')
            # Silhouette of Minerva flanked by smaller rooftop figures.
            for offset in (0,-23,23,-67,67):
                bx,by=pos(offset,4 if offset==0 else .2)
                z=25.2 if offset==0 else 19.9
                height=1 if not offset else .75
                block(.5+offset/length,4 if not offset else .2,z,2.6,1.85,.6,'cream')
                lathe(bx,by,z+.58,[(a*height,b*height) for a,b in [(0,.81),(1.9,.49),(2.7,.72),(2.95,.27),(3.3,.42),(3.68,.4),(3.95,.05)]],'ivory',10)
            for u in (-80,-42,42,80):
                block(.5+u/length,.35,6.42,7.8,1.21,12.5,'red')
                for j in (-2,0,2):
                    bx,by=pos(u+j,1.03)
                    cylinder(bx,by,6.9,.47,11.6,'cream',12)
                block(.5+u/length,.3,18.54,8.5,2,1,'trim')
                block(.5+u/length,.3,19.54,7.3,1.69,1.74,'brick')
                block(.5+u/length,.3,21.21,7.8,1.85,.49,'cream')

def tree(x,y,size):
    cylinder(x,y,.2,.33*size,4*size,'earth',6)
    for j,(dx,dy) in enumerate([(0,0),(-1.7,.7),(1.35,-1)]):
        color=rng.choice(['forest','leaf','canopy','leaf'])
        radius=size*(3.8 if j==0 else 2.5)
        lathe(x+dx*size,y+dy*size,2.4*size,[(0,radius*.5),(radius*.6,radius),(radius*1.3,radius*.78),(radius*1.8,radius*.27)],color,7)

def inside(x,y,ring):
    odd=False
    for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:odd=not odd
    return odd

def clip(poly,w,d):
    for axis,bound in [(0,w),(1,d),(0,-w),(1,-d)]:
        result=[]
        for a,b in zip(poly[-1:]+poly,poly):
            first=(a[axis]-bound)*bound<=0
            second=(b[axis]-bound)*bound<=0
            if first!=second:
                t=(bound-a[axis])/(b[axis]-a[axis])
                result.append(tuple(a[i]+t*(b[i]-a[i]) for i in (0,1)))
            if second:result.append(b)
        poly=result
    return poly

def street_segment(a,b,w,d,width,is_path):
    x,y=a
    dx,dy=b[0]-x,b[1]-y
    lo,hi=0,1
    for coord,delta,edge in [(x,dx,w-width/2),(y,dy,d-width/2)]:
        if abs(delta)<.00001:
            if abs(coord)>edge:return
            continue
        m,n=sorted([(-edge-coord)/delta,(edge-coord)/delta])
        lo=max(lo,m)
        hi=min(hi,n)
    distance=hypot(dx,dy)*(hi-lo)
    if distance<=.3:return
    angle=atan2(dy,dx)
    px=x+dx*(hi+lo)/2
    py=y+dy*(hi+lo)/2
    # Stagger adjoining surfaces slightly to keep overlapping path joints distinct.
    surface=.132 + .00095*(len(routes)%29)
    box(px,py,.089,distance+1.2,width,surface-.089,'path' if is_path else 'road',angle)
    if not is_path and width>=8:
        for i in range(4,int(distance),10):
            offset=i-distance/2
            box(px+cos(angle)*offset,py+sin(angle)*offset,surface+.002,4,.28,.012,'cream',angle)
        for i in range(8,int(distance)-3,32):
            offset=i-distance/2
            cx=px+cos(angle)*offset-2.2*sin(angle)
            cy=py+sin(angle)*offset+2.2*cos(angle)
            paint=rng.choice(['gold','gold','white','red','blue'])
            box(cx,cy,.28,4.9,2,.98,paint,angle)
            box(cx,cy,1.25,2.85,1.7,.66,'glass',angle)
            box(cx,cy,1.9,2.55,1.69,.16,paint,angle)
    routes.append((px,py,distance/2,width/2,cos(angle),sin(angle)))

def setup_site(code):
    monument=code=='victoria'
    cx,cy,angle,w,d=(-3852,1666,.195,205,188) if monument else (-3215,-1377,.32,265,280)
    def transform(values):
        pts=[]
        for x,y in zip(values[::2],values[1::2]):
            a,b=x-cx,cy-y
            pts.append((a*cos(angle)-b*sin(angle),a*sin(angle)+b*cos(angle)))
        if len(pts)>1 and pts[0]==pts[-1]:pts.pop()
        return pts
    begin('Cutaway | landscape')
    box(0,0,-9,w*2,d*2,7,'edge')
    box(0,0,-2,w*2,d*2,1.6,'earth')
    box(0,0,-.4,w*2,d*2,.4,'grass' if monument else 'stone')
    waterways=[]
    building_sites=[]
    holes=json.loads((DATA/'courtyards.json').read_text())
    for kind,key,height,points in rows:
        if min(points[::2])>cx+540 or max(points[::2])<cx-540 or min(points[1::2])>cy+540 or max(points[1::2])<cy-540:continue
        ring=transform(points)
        if kind in ['water','green']:
            if kind=='green' and monument:continue
            poly=clip(ring,w,d)
            if len(poly)<3:continue
            if kind=='water':
                waterways.append(poly)
                profile_mesh(poly,[],.01,.06,'aqua','teal')
                for a,b in zip(poly,poly[1:]+poly[:1]):
                    dx,dy=b[0]-a[0],b[1]-a[1]
                    box((a[0]+b[0])/2,(a[1]+b[1])/2,.071,hypot(dx,dy)+.5,1.15,rng.uniform(.106,.129),'aqua',atan2(dy,dx))
            else:profile_mesh(poly,[],.01,.03,'grass','grass')
        if kind in ['lane','avenue','street','path']:
            for a,b in zip(ring,ring[1:]):
                street_segment(a,b,w,d,{'lane':5,'avenue':12,'street':9,'path':3.4}[kind],kind=='path')
        if kind=='b' and not monument and all(abs(x)<w and abs(y)<d for x,y in ring):
            building_sites.append((key,ring,[transform(h) for h in holes.get(key,[])],height))
    if monument:
        victoria()
    else:
        for key,ring,courts,height in building_sites:
            hero=key=='r5408972'
            wall='brick' if hero else rng.choice(['cream','ash','rose','ivory','shade'])
            h=19 if hero else abs(height) or rng.choice([10,13,16,18,22,26])
            # Keep the small service blocks below the Writers’ Building cornice.
            if key in {'w363681624','w363681626','w363681645','w363681653'}:h=6
            begin(('Writers’ Building' if hero else 'Building')+' | OSM '+key)
            profile_mesh(ring,courts,.17,h,wall,'brick' if hero else 'roof')
            facade(ring,h,wall,hero)
            if hero:
                for court in courts:
                    # Windows face into each open courtyard.
                    facade(court,h,'brick',True,interior=True)
            if not hero:
                for _ in range(5):
                    x,y=(rng.uniform(min(axis)+3,max(axis)-3) for axis in zip(*ring))
                    if all(inside(x+a,y+b,ring) and not any(inside(x+a,y+b,c) for c in courts)
                           for a in (-3,3) for b in (-3,3)):
                        box(x,y,h+.18,4.8,4.6,1.6,wall,cap='trim')
                        if rng.random()<.65:cylinder(x,y,h+1.78,1.2,1.9,'slate',10)
                        break
            if key=='w363681621':
                x=sum(a for a,b in ring)/len(ring)
                y=sum(b for a,b in ring)/len(ring)
                box(x,y,h,9,9,9,'ivory')
                lathe(x,y,h+9,[(0,5),(12,1.5),(19,.1)],'trim',8)
    begin('Trees and garden details | illustrative')
    for i in range(1900 if monument else 950):
        x,y=rng.uniform(-w+4,w-4),rng.uniform(-d+4,d-4)
        if monument and (abs(x)<63 and abs(y)<51 or abs(x)<15):continue
        if any(inside(x,y,ring) for _,ring,_,_ in building_sites):continue
        if any(inside(x,y,ring) for ring in waterways):
            if rng.random()<.45:box(x,y,.08,rng.uniform(1,5),.44,.02,'aqua')
            continue
        if any(abs((x-a)*u+(y-b)*v)<length+1 and abs((y-b)*u-(x-a)*v)<width+1 for a,b,length,width,u,v in routes):continue
        if rng.random()<.39:tree(x,y,rng.uniform(.75,1.75))
        elif monument:box(x,y,.025,2.1,1.1,.055,'lime')
    # Shared-mesh path lamps, kept in metres for the instanced WebGL pass.
    lights=[]
    for a,b,length,width,u,v in routes:
        if length<8:continue
        for offset in range(10,int(length*2)-4,28):
            x=a+(offset-length)*u-(width+.8)*v
            y=b+(offset-length)*v+(width+.8)*u
            if abs(x)>w-1 or abs(y)>d-1 or (monument and abs(x)<60 and abs(y)<48):continue
            if any(inside(x,y,ring) for ring in waterways) or any(inside(x,y,ring) for _,ring,_,_ in building_sites):continue
            if any(hypot(x-i,y-j)<16 for i,j in lights):continue
            if any(abs((x-i)*cs+(y-j)*sn)<ln and abs((y-j)*cs-(x-i)*sn)<wd for i,j,ln,wd,cs,sn in routes):continue
            lights.append((x,y))
    (MODEL_DIR/(code+'-lights.json')).write_text(json.dumps([[round(x,2),round(-y,2)] for x,y in lights]))
    return w,d,lights

def assemble():
    mats={}
    for name,color in palette.items():
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=linear(color)
        mat.use_nodes=True
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=linear(color)
        shader.inputs['Roughness'].default_value={'gilt':.25,'iron':.45,'teal':.2,'glass':.17,'ivory':.52,'trim':.47,'slate':.62}.get(name,.82)
        shader.inputs['Metallic'].default_value={'gilt':.86,'iron':.74,'slate':.22,'glass':.12}.get(name,0)
        if name in ('lantern','glass'):
            shader.inputs['Emission Color'].default_value=linear('ffd085')
            shader.inputs['Emission Strength'].default_value=3.8 if name=='lantern' else .015
        mat.use_backface_culling=False
        mats[name]=mat
    for name,(verts,faces,colors) in parts.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        keys=list(dict.fromkeys(colors))
        for key in keys:mesh.materials.append(mats[key])
        for f,c in zip(mesh.polygons,colors):f.material_index=keys.index(c)
        mesh.validate()
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj['geometry_note']='Stylized architecture. Decorative details and heights are estimates.'
        if 'OSM ' in name:obj['map_source']=name.split('OSM ')[-1]

    return mats

def light_instances(lights,mats):
    # Blender linked objects share a single set of lamp vertices.
    begin('Garden lamp')
    cylinder(0,0,.08,.18,.43,'iron',8)
    cylinder(0,0,.45,.074,3.05,'iron',8)
    cylinder(0,0,3.52,.27,.13,'iron',8)
    lathe(0,0,3.65,[(0,.2),(.46,.32),(.55,.26)],'lantern',8)
    lathe(0,0,4.2,[(0,.38),(.24,.08),(.32,.03)],'iron',8)
    vs,fs,cs=parts['Garden lamp']
    mesh=bpy.data.meshes.new('Reused garden lamp')
    mesh.from_pydata(vs,[],fs)
    mesh.materials.append(mats['iron'])
    mesh.materials.append(mats['lantern'])
    for poly,key in zip(mesh.polygons,cs):poly.material_index=int(key=='lantern')
    for i,(x,y) in enumerate(lights):
        obj=bpy.data.objects.new('Path light %03d'%i,mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.location=(x,y,0)

def render(code,w,d,lights,mats):
    scene=bpy.context.scene
    scene['map_data']='© OpenStreetMap contributors | https://www.openstreetmap.org/copyright'
    scene['scope']='Illustrative city model. Map snapshot 2026-12-28. Heights and materials are artistic.'
    scene.unit_settings.system='METRIC'
    camera=bpy.data.objects.new('Isometric',bpy.data.cameras.new('Isometric'))
    scene.collection.objects.link(camera)
    target=Vector((0,0,18 if code=='victoria' else 6))
    camera.location=(410,-410,target.z+410*math.sqrt(2/3))
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.clip_end=3000
    camera.data.ortho_scale=235 if code=='victoria' else 795
    scene.camera=camera
    sun=bpy.data.objects.new('Afternoon light',bpy.data.lights.new('Afternoon light','SUN'))
    scene.collection.objects.link(sun)
    sun.rotation_euler=Vector((.08,1,-.89)).to_track_quat('-Z','Y').to_euler()
    sun.data.energy=3.4
    sun.data.angle=.13
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.66,.8,1,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.64
    scene.view_settings.view_transform='AgX'
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1280
    scene.render.resolution_y=900
    scene.render.resolution_percentage=100
    scene.render.filepath='//'+code+'-3d.png'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.shading.color_type='MATERIAL'
    dest=ROOT/(code+'-3d')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.export_scene.gltf(filepath=str(dest)+'.glb',export_format='GLB',export_cameras=False,export_lights=False,export_extras=True)
    binary=Path(str(dest)+'.glb').read_bytes()
    assert binary[:4]==b'glTF'
    (MODEL_DIR/(code+'.dat')).write_bytes(gzip.compress(binary,compresslevel=5,mtime=0))
    print(code,len(binary),'bytes',len(parts),'mesh groups',flush=True)
    light_instances(lights,mats)
    water=mats['teal'].node_tree
    coords=water.nodes.new('ShaderNodeTexCoord')
    waves=water.nodes.new('ShaderNodeTexNoise')
    waves.inputs['Scale'].default_value=1.8
    waves.inputs['Detail'].default_value=2
    bump=water.nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value=.065
    bump.inputs['Strength'].default_value=.36
    water.links.new(coords.outputs['Object'],waves.inputs['Vector'])
    water.links.new(waves.outputs['Fac'],bump.inputs['Height'])
    water.links.new(bump.outputs['Normal'],water.nodes.get('Principled BSDF').inputs['Normal'])
    bpy.ops.wm.save_as_mainfile(filepath=str(dest)+'.blend',compress=True)
    bpy.ops.render.render(write_still=True)
    (MODEL_DIR/(code+'-3d.png')).write_bytes(Path(str(dest)+'.png').read_bytes())

rows=[]
for key in ['wide','-2_0','-3_0','-2_-1','-2_-2','-3_-1','-3_-2','-2_1','-3_1']:
    with gzip.open(DATA/(key+'.dat')) as f:rows.extend(json.load(f))
for code in ['victoria','bbd-bagh']:
    if '--' in sys.argv and code not in sys.argv[sys.argv.index('--')+1:]:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts=defaultdict(lambda:([],[],[]))
    routes=[]
    rng=random.Random(1388)
    width,depth,lights=setup_site(code)
    mats=assemble()
    render(code,width,depth,lights,mats)
