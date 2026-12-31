// During spectating the downed player stays with the squad lead, even
// when the camera switches to another seat. Listen from that seat.
function soundListener(){
  return lan.watching?allies.find(lan.observing)??player:player;
}
// Match the camera mount through a lean or vault. Leave out the stride
// oscillation so a stationary sound doesn't bob across a sill on every step.
function earHeight(p=soundListener()){
  return p.y+1.48-.48*p.crouch-.102*(p.lean||0)**2-(p.fold||0);
}
function stereo(a){
  const p=soundListener(),x=a.x-p.x-(p.peekX||0),z=a.z-p.z-(p.peekZ||0);
  return .82*(Math.cos(p.yaw)*x-Math.sin(p.yaw)*z)/Math.max(.5,Math.hypot(x,z));
}
function streetExposure(x,z){
  return smoothStep(z,9.6+3.5*smoothStep(Math.abs(x),2.3,5.4),15.6);
}
// A sight ray passes through door glazing even when intact. If it
// cleared the solids, weigh the remaining aperture of each crossed leaf.
// Room probes instead need the distance to the nearest reflecting face.
function soundTrace(x,y,z,dx,dy,dz,limit,path){
  let hit=plan.trace(x,y,z,dx,dy,dz,limit);
  if(path&&hit<limit){path.wall=1;return hit}
  if(isAshline()||inArena()){
    if(path)path.wall=0;
    return hit;
  }
  const leaves=wardDoors.leaves,flat2=dx*dx+dz*dz;
  let loss=0;
  for(let i=0;i<leaves.length;i++){
    const d=leaves[i],X=d.x-x,Z=d.z-z;
    if(Math.abs(X)>Math.abs(dx)*limit+1.6||Math.abs(Z)>Math.abs(dz)*limit+1.6)continue;
    // A 38 mm gap remains between each pivot and its jamb. Seal it in
    // world space even when the moving leaf is parallel to the ray.
    const pivot=(X*dz-Z*dx)**2<.04**2*flat2;
    const t=pivot?(X*dx+Z*dz)/flat2:(X*d.fx+Z*d.fz)/(dx*d.fx+dz*d.fz||1e-12);
    if(t<=0||t>=limit||y+dy*t<.027||y+dy*t>2.447)continue;
    const u=(dx*t-X)*d.dx+(dz*t-Z)*d.dz;
    if(!pivot&&(u<0||u>=d.w+.32))continue;
    // The original trace already checked the whole cut-out. A broken
    // pane admits more detail than a hairline seam between moving tips.
    let shade=1;
    if(u>d.w)shade-=smoothStep(u-d.w,.025,.32);
    else if(!pivot&&d.pane.broken)shade=.24;
    if(!path){
      if(shade>.5)hit=Math.min(hit,t);
    }else if(shade>loss){
      hit=t;loss=shade;
      if(loss===1)break;
    }
  }
  if(path)path.wall=loss;
  return hit;
}
// Only doors within reach of the room probes can change a cached return.
const roomAngles=[],roomGlass=[];
function roomDoorsChanged(x,z){
  let changed=false;
  const leaves=wardDoors.leaves;
  for(let i=0;i<leaves.length;i++){
    const d=leaves[i],last=roomAngles[i];
    // Quantize motion but always sample the final resting angle.
    if(d.pane.broken===roomGlass[i]&&(d.a===last||d.omega&&Math.abs(d.a-last)<.05))continue;
    const dx=Math.abs(d.x-x),dz=Math.abs(d.z-z);
    if(Math.max(dx,dz)>9.6||Math.min(dx,dz)>2.5)continue;
    roomAngles[i]=d.a;roomGlass[i]=d.pane.broken;changed=true;
  }
  return changed;
}
// Two shallow oblique paths soften the change in street noise when
// just a slice of the window is visible past a jamb.
function windowLeak(x,y,z,dx,dz,depth,clear){
  if(depth>=8||depth<0)return 0;
  const side=Math.min(.92,.24+.46*depth),reach=depth+.26;
  let amount=clear>depth?.56:0;
  if(soundTrace(x,y,z,dx*reach+dz*side,0,dz*reach-dx*side,1)===1)amount+=.22;
  if(soundTrace(x,y,z,dx*reach-dz*side,0,dz*reach+dx*side,1)===1)amount+=.22;
  return amount*(1-depth/8);
}
const roomField={x:Infinity,z:0,y:0,level:-1,open:0,air:0,near:0,side:0,street:0};
// At head height a standing listener can see over a low parapet. The
// shoulder still catches a short return from the revetment. Interleave
// the two rings of probes to pick up the angled sides of a dugout.
// A doorway into the hill lets no weather in, however far back it goes.
const sheltered=(x,z,y)=>map.floors[0].under?.(x,z,y)||0;
function probeWoods(r,x,y,z){
  let near=0,dx=0,dz=0;
  for(let i=0;i<8;i++){
    const u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4);
    const d=plan.trace(x,y-(i%2?.46:0),z,u,0,v,6);
    const weight=Math.max(1-smoothStep(d,.32,6),sheltered(x+u*(d-.1),z+v*(d-.1),y)?.72:0);
    near+=weight;dx+=u*weight;dz+=v*weight;
  }
  r.dx=dx*.48;r.dz=dz*.48;
  const roof=plan.trace(x,y,z,0,1,0,3);
  r.near=Math.min(1,near/8+.31*(1-roof/3));
  r.air=r.open=1-.92*smoothStep(r.near,.08,.74);
  r.windowX=r.windowZ=0;
}
function listenRoom(){
  const p=soundListener(),r=roomField,x=p.x+(p.peekX||0),z=p.z+(p.peekZ||0),y=earHeight(p);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),woods=isAshline();
  if((!woods&&!inArena()&&roomDoorsChanged(x,z))||r.woods!==woods||r.plan!==plan||r.level!==level||
      Math.abs(x-r.x)+Math.abs(z-r.z)+Math.abs(y-r.y)>.2){
    r.woods=woods;r.plan=plan;r.level=level;r.x=x;r.z=z;r.y=y;
    if(woods)probeWoods(r,x,y,z);
    else probeBuilding(r,p,x,y,z);
  }
  r.side=(c*r.dx-s*r.dz)*.39;
  r.street=clamp(.65*(c*r.windowX-s*r.windowZ)*(1-r.open),-.62,.62);
  return r;
}
function probeBuilding(r,p,x,y,z){
  // Both flights share the same Z range. Only the top flight opens onto
  // the roof. The return side is below a solid slab behind a fire door.
  r.open=inMetro()?0:isRig()||onPass()?map.floors[0].exposure(x,y,z):atSea()?+!coast.inside(x,z):level===4?(p.stair?smoothStep(p.y,-1.91,-.04):1):
    level===0?streetExposure(x,z):0;
  const east=soundTrace(x,y,z,1,0,0,8),west=soundTrace(x,y,z,-1,0,0,8);
  const south=soundTrace(x,y,z,0,0,1,8),north=soundTrace(x,y,z,0,0,-1,8);
  r.dx=1/(1+east)-1/(1+west);
  r.dz=1/(1+south)-1/(1+north);
  r.near=1-(east+west+south+north)/32;
  if(inArena()){
    r.windowX=r.windowZ=0;
    r.air=r.open;
    return;
  }
  r.windowX=r.open===1?0:windowLeak(x,y,z,1,0,14-x,east)-windowLeak(x,y,z,-1,0,14+x,west);
  r.windowZ=r.open===1?0:z>13?1:windowLeak(x,y,z,0,1,13-z,south)-windowLeak(x,y,z,0,-1,13+z,north);
  r.air=Math.max(r.open,.68*Math.max(Math.abs(r.windowX),Math.abs(r.windowZ)));
}
// Use one path for the report and its mechanical layers. An event holds
// its emission point even if the character moves on before it reaches us.
function soundPath(x,y,z,rearHz=10500){
  const p=soundListener(),ox=p.x+(p.peekX||0),oz=p.z+(p.peekZ||0),oy=earHeight(p);
  const dx=x-ox,dz=z-oz,dy=y-oy,d=Math.hypot(dx,dy,dz);
  // Store absolute elevation through a stair handoff. Stop slightly
  // short of the source so an impact on a visible face stays clear.
  const path={x,y:y+3.82*level,z,d,wall:0,delay:0,pan:0,rear:0,rearHz};
  const hit=soundTrace(ox,oy,oz,dx,dy,dz,.998,path);
  let wall=path.wall;
  if(wall>.3){
    const height=oy+hit*dy,flat=Math.hypot(dx,dz);
    // Keep both endpoints fixed. Raising the ear can put it through
    // the slab. A bend is only as clear as the narrower of its legs.
    const u=clamp(hit+.2/Math.max(.5,flat),.14,.86);
    function around(side,rise){
      const bx=dx*u+dz*side,by=dy*u+rise,bz=dz*u-dx*side;
      soundTrace(ox,oy,oz,bx,by,bz,1,path);
      const first=path.wall;
      if(first===1)return 0;
      soundTrace(ox+bx,oy+by,oz+bz,dx-bx,dy-by,dz-bz,.998,path);
      return 1-Math.max(first,path.wall);
    }
    let over=0;
    if(wall===1){
      over=.56*around(0,.56);
      if(over<.36)over=Math.max(over,.36*around(0,1));
    }
    if(over)wall-=over;
    else if(!isAshline()&&height<=.001&&height>=-.16&&oy*y<0)wall=1.2;
    else if(flat>.5&&flat<15){
      for(let i=0;i<2;i++){
        if(i&&wall<=.62)break;
        const offset=(i?1.08:.38)/flat;
        const right=around(offset,0),left=around(-offset,0);
        let loss=1-(i?.38:.7)*Math.max(right,left);
        // Resolve the first few centimetres past a jamb with one of
        // the spare wide probes, keeping the same worst-case ray count.
        if(!i&&Math.abs(right-left)===1)loss=.4-.2*around((right-left)*offset*.5,0);
        if(loss>=wall)continue;
        // Pull at most six degrees towards the clearer opening.
        const bend=(right-left)*Math.min(.1,.42*offset/u)*Math.min(1,5*(wall-loss));
        path.x=x+dz*bend;path.z=z-dx*bend;
        wall=loss;
      }
    }
  }
  path.wall=wall;path.delay=d/345+.005*wall;
  placeSound(path,ox,oy,oz,Math.cos(p.yaw),Math.sin(p.yaw));
  return path;
}
function placeSound(path,ox,oy,oz,c,s){
  const dx=path.x-ox,dz=path.z-oz,dy=path.y-(oy+3.82*level);
  // A shoe directly below the head should cross the centre smoothly.
  const length=Math.max(.5,Math.hypot(dx,dy*.86,dz));
  path.pan=.82*(c*dx-s*dz)/length*(1-.36*path.wall);
  path.rear=clamp((s*dx+c*dz)/length,0,1);
}
// Keep delayed pumps, incoming reports and planted feet in world space
// during a turn. Only the ear projection changes, with no new ray tests.
const worldVoices=[];
let nextVoiceEnd=Infinity;
function updateBearings(now){
  const p=soundListener(),x=p.x+(p.peekX||0),z=p.z+(p.peekZ||0),y=earHeight(p);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  let count=0;
  nextVoiceEnd=Infinity;
  for(const v of worldVoices){
    if(v.until<=now||v.path.stopped)continue;
    worldVoices[count++]=v;
    nextVoiceEnd=Math.min(nextVoiceEnd,v.until);
    const path=v.path;
    if(path.speaker)fieldVoices.follow(v,now);
    placeSound(path,x,y,z,c,s);
    if(Math.abs(v.side-path.pan)>.009){
      v.side=path.pan;
      v.pan.setTargetAtTime(v.side,now,.014);
    }
    if(v.tone&&Math.abs(v.rear-path.rear)>.025){
      v.rear=path.rear;
      v.tone.setTargetAtTime(v.hz/(1+v.hz*v.rear/path.rearHz),now,.022);
    }
  }
  worldVoices.length=count;
}
// The ride starts after the last passenger has cleared the doorway.
function rideTime(){return evacuation-(typeof flight==='undefined'?0:flight.boarding)}
const districtRand=soundRandom(957),generatorSite={x:-21,z:29};
// Damaged hanging tubes in furnish.js, from reception to the apartments.
const fixtures=[{x:-.8,z:10.35},{x:.4,z:10.1},{x:1,z:9.9},{x:-.4,z:8.9}];
let nextDetail=4,districtSound;
/*@@include(audioArena.js)*/
function resetDistrictAudio(){
  arenaSound.reset();
  districtSound?.stop();districtSound=null;
  beds.generator?.src.stop();delete beds.generator;
  nextDetail=3.9+districtRand()*1.7;
  roomField.level=-1;
}
function nightDistrict(now,active,room){
  if(!active&&districtSound){districtSound.stop();districtSound=null}
  if(!beds.generator&&active&&bank.generator)startBed('generator');
  const motor=beds.generator;
  if(!motor)return;
  // A fixed source across the road when exposed. Inside, the opening
  // becomes the apparent source and the walls absorb its upper harmonics.
  const air=room.air,load=Math.sin(.71*score)+.62*Math.sin(.38*score);
  const pan=room.street*1.25+room.open*.68*stereo(generatorSite);
  motor.volume.setTargetAtTime(active?(.21+.79*air)*(.92+.13*load):0,now,active?.18:.05);
  motor.cutoff.setTargetAtTime(255+3300*air*air,now,.12);
  motor.pan.setTargetAtTime(clamp(pan,-.79,.79),now,.1);
  motor.pitch.setTargetAtTime(1+.012*load,now,.38);
  // One occasional, short occurrence. Schedule on the round clock so
  // pauses cannot queue sounds and a dropped frame cannot cause a burst.
  if(!active||score<nextDetail||now<radioUntil||now-tailTime<.6)return;
  nextDetail=score+5+districtRand()*9;
  const lamp=fixtures[level],d=lamp?dist(player,lamp):Infinity;
  const take=districtRand()*2|0;
  if(d<7&&room.open<.6){
    const path=soundPath(lamp.x,2.98,lamp.z);
    districtSound=play('arc'+take,.68*(1-.76*path.wall)/(1+.24*d),.97+.06*districtRand(),
      0,undefined,path,path.delay,7400/(1+.11*d+7*path.wall));
  }else if(air>.19){
    const side=room.street+room.open*(districtRand()-.5)*1.3;
    districtSound=play('settling'+take,.47*air,.72+.43*districtRand(),0,undefined,side,0,810+2900*air);
  }
}
const woodRand=soundRandom(3931);
let lastWoodDetail;
function woodland(now,active,room,night){
  if(!beds.canopy&&bank.canopy)startBed('canopy');
  const wind=beds.canopy;
  if(!wind)return;
  // Slow, overlapping fronts across a much shorter loop of air and leaves.
  // The wind is brightest in a clearing, softer on the lee side of a bank.
  const deep=sheltered(player.x,player.z,player.y),air=room.air*(1-.95*deep),t=score-.1*player.x;
  const gust=.5+.33*Math.sin(.43*t+1.3*Math.sin(.13*t))+.17*Math.sin(1.07*t+2*Math.sin(.23*t));
  const gain=(night?.68:1)*(.48+.52*air)*(.57+.76*gust)*(1-.62*deep);
  wind.volume.setTargetAtTime(active?gain:0,now,active?.27:.06);
  wind.cutoff.setTargetAtTime(630+(night?1720:4300)*(.15+.85*air)*(.47+.88*gust),now,.23);
  wind.pitch.setTargetAtTime((night?.76:.91)+.16*gust,now,.55);
  wind.pan.setTargetAtTime(-.14*Math.cos(player.yaw+.18)*gust-.48*room.side,now,.17);
  if(!active&&districtSound){districtSound.stop();districtSound=null}
  if(!active||deep>.4||score<nextDetail||now<radioUntil||fieldVoices.busy(now)||now-tailTime<1.6)return;
  nextDetail=score+7+woodRand()*12;
  // A suspended branch at night, corvids in daylight. Occasional low
  // rolls beyond the trees or runoff in the ditch interrupt either.
  const call=night?'limb':'rook';
  let key=woodRand()<.5?call:woodRand()<room.near?'drip':'roll';
  if(key===lastWoodDetail)key=key===call?(woodRand()<.5?'drip':'roll'):call;
  lastWoodDetail=key;
  const a=woodRand()*Math.PI*2,d=key==='drip'?3:key==='roll'?32:17;
  const path=soundPath(player.x+d*Math.cos(a),key==='drip'?.24:6,player.z+d*Math.sin(a),4700);
  districtSound=play(key,(.72+.34*woodRand())*(1-.61*path.wall),.79+.36*woodRand(),
    0,undefined,path,path.delay,5200/(1+.048*d+5*path.wall));
}
function placeBeds(now,live,active){
  const room=listenRoom(),rotor=beds.rotor;
  const night=afterDark.value;
  const cityMap=!room.woods&&!inArena();
  if(cityMap&&(beds.squall||beds.vent||beds.canopy||beds.passWind||beds.diesel||beds.wreck)&&bank.ambience)startBed('ambience');
  if(!cityMap&&(beds.ambience||beds.generator)||!room.woods&&beds.canopy){
    if(!cityMap)arenaSound.release('ambience',now);
    if(!room.woods)arenaSound.release('canopy',now);
    resetDistrictAudio();
  }
  arenaSound.mix(now,live,active,room);
  const city=beds.ambience;
  if(city){
    // Keep the low city rumble at a window but reserve the brightest band
    // for movement in the room. The street and roof get the full spectrum.
    const gain=(.95+1.52*room.air*(.75+.25*room.open))*(night?.5:1)*(rideTime()>.58?.47:1);
    city.volume.setTargetAtTime(live?gain:.26,now,.18);
    city.cutoff.setTargetAtTime(460+(night?3160:5950)*room.air*(.45+.55*room.open),now,.12);
    city.pan.setTargetAtTime(room.street,now,.1);
  }
  if(room.woods)woodland(now,active,room,night);
  else if(cityMap&&night&&!atSea())nightDistrict(now,active,room);
  else if(beds.generator)resetDistrictAudio();
  const roof=live&&(level===4&&!room.woods||onPass()&&landing>0||atSea()&&(score<34||coast.secure));
  if(rotor&&(roof||rotor.active)){
    rotor.active=roof;
    const aboard=coast.flying()||rideTime()>.58,aircraft=bird.root.position;
    const range=roof&&!aboard?Math.hypot(dist(player,aircraft),aircraft.y+2.4-earHeight()):0;
    const drive=coast.secure?coast.air.power:coast.flying()?.89+.11*Math.sin(score*1.3):aboard?smoothStep(rideTime(),1.45,3):0;
    const gain=coast.secure&&aboard?1.27+drive*.8:coast.flying()?1.92:aboard?1.01+.33*drive:(atSea()?1.78:.34+.84*landing)/(1+.085*range);
    rotor.volume.setTargetAtTime(roof?gain*(.51+.49*room.open):0,now,.17);
    rotor.cutoff.setTargetAtTime(coast.flying()?11800:aboard?1260+1360*drive:14500/(1+.18*range+9*(1-room.open)),now,.2);
    rotor.pan.setTargetAtTime(roof&&!aboard?.7*stereo(aircraft)*Math.min(1,range/7):0,now,.12);
    rotor.pitch.setTargetAtTime(coast.secure?.94+.14*drive:aboard?.976+.075*drive:1+.047*landing*(1-landing)*4,now,.31);
  }
}
