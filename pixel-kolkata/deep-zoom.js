import OSD from 'openseadragon';

// OSD uses image-width units on both axes. The projected origin sits halfway
// across a padded square, so worker indices can stay signed and metre-based.
const world=65536, maxScale=12, top=5, size=512;
const extent=world*maxScale;
const source=new OSD.TileSource({width:extent,height:extent,tileSize:size,tileOverlap:0,minLevel:0,maxLevel:top});
let vp,width,height,camera;
const grids=[];

const point=(x,y)=>new OSD.Point(x,y);
function sync(view,[cx,cy]){
  if(camera&&camera.u===view.u&&camera.v===view.v&&camera.z===view.z&&
     camera.cx===cx&&camera.cy===cy&&width===innerWidth&&height===innerHeight)return vp;
  camera={u:view.u,v:view.v,z:view.z,cx,cy};
  grids.length=0;
  if(!vp||width!==innerWidth||height!==innerHeight){
    width=innerWidth;height=innerHeight;
    vp=new OSD.Viewport({containerSize:point(width,height),contentSize:point(extent,extent),
      degrees:0,flipped:false,animationTime:.16,springStiffness:5,maxZoomPixelRatio:1});
  }
  const z=view.z;
  vp.zoomTo(z*world/width,null,true);
  vp.panTo(point(.5+(view.u+(width/2-cx)/z)/world,.5+(view.v+(height/2-cy)/z)/world),true);
  vp.update();
  return vp;
}
export function adjust(view,center,dx,dy,zoom,x,y){
  const viewport=sync(view,center);
  camera=null;
  if(dx||dy)viewport.panBy(viewport.deltaPointsFromPixels(point(-dx,-dy),true),true);
  if(zoom!==view.z)viewport.zoomTo(zoom*world/width,viewport.pointFromPixel(point(x,y),true),true);
  viewport.update();
  const p=viewport.pointFromPixel(point(...center),true);
  view.u=(p.x-.5)*world;view.v=(p.y-.5)*world;view.z=zoom;
}
export function visibleTiles(view,center){
  const viewport=sync(view,center);
  const level=Math.max(0,Math.min(top,Math.ceil(top+Math.log2(view.z/maxScale)-.32)));
  const z=maxScale*source.getLevelScale(level);
  const bounds=viewport.getBoundsNoRotate(true);
  const first=source.getTileAtPoint(level,point(bounds.x,bounds.y));
  const last=source.getTileAtPoint(level,point(bounds.x+bounds.width,bounds.y+bounds.height));
  const half=source.getNumTiles(level).x/2;
  return {z,level,left:first.x-half,right:last.x-half,up:first.y-half,down:last.y-half,half};
}
export function tileBox(level,i,j){
  // Every interior tile on this unrotated square level uses the same
  // transform. Project the origin once and reuse it for cached neighbours.
  if(!grids[level]){
    const half=source.getNumTiles(level).x/2;
    const box=source.getTileBounds(level,half,half);
    const p=vp.pixelFromPoint(point(box.x,box.y),true);
    const q=vp.pixelFromPoint(point(box.x+box.width,box.y+box.height),true);
    grids[level]=[p.x,p.y,q.x-p.x];
  }
  const [x,y,step]=grids[level];
  return [x+i*step,y+j*step,step];
}
export function prepareDraw(view,center){sync(view,center)}
export function zoomSpring(start){
  return new OSD.Spring({initial:start,exponential:true,animationTime:.17,springStiffness:5});
}
export const engineVersion=OSD.version.versionStr;
