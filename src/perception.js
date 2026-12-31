// Sample the same directional light that falls on a figure in the renderer.
// Use the simulation pose. Changing resolution, camera angle or the player's
// night vision must not change what other people in the room can see.
const siteExposureTint=new THREE.Color(),siteExposureAxis=new THREE.Vector3();
function figureExposure(a){
  const x=a.x+(a.peekX||0),y=chest(a),z=a.z+(a.peekZ||0);
  if(inArena())return map.floors[0].incident(x,y,z,siteExposureTint,siteExposureAxis);
  if(atSea())return coast.inside(x,z)?.14:.2;
  if(isAshline()||level===4||z>17.8)return .19;
  const {data,width:w,height:h}=radiance[level].room.image;
  const ix=clamp((x+15)/.3|0,0,w-1),iz=clamp((z+14.05)/.3|0,0,h-1);
  const iy=clamp((y+.15)/.3|0,0,13),step=3*w*h*14;
  let sum=0,k=3*(ix+w*(iz+h*iy));
  for(let i=0;i<6;i++,k+=step)
    sum+=.26*roomLinear[data[k]]+.66*roomLinear[data[k+1]]+.08*roomLinear[data[k+2]];
  return sum/6;
}
// Called only after the view cone and a clear sight line. A recent flash
// or a white lamp facing the observer can give a position away in darkness.
function nightContact(observer,b,d){
  if(d<4.2||!isSuppressed(b)&&score-b.shotAt<.52)return true;
  if(b.lamp&&b.sling<.2&&b.inspect<0&&b.reload<0&&!b.heal){
    const facing=((b.x-observer.x)*Math.sin(b.yaw)+(b.z-observer.z)*Math.cos(b.yaw))/d;
    if(facing>.6&&Math.abs(b.pitch)<.82)return true;
  }
  const light=smoothStep(figureExposure(b),.035,.32);
  const motion=2.1*b.walk+2.6*(b.sprint||0)-1.85*b.crouch;
  const attention=observer.target===b?5.2:observer.remember>0?2.3:0;
  const reach=(observer.kind==='ally'?8.9:6.8)+13*light+motion+attention;
  return d<reach;
}
