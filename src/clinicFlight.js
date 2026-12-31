// The pilot backs over the avenue and yaws the open door toward the
// hospital, then accelerates along the block. All times are seconds from
// boarding, independent of frame rate and of the frozen mission clock.
const blastTime=6.82,clearTime=10.96;
let clinic=null,ruined=false,radiant=0,flightError=0;
// Guests simulate the walk and the flight locally. Correct lost time
// gradually after a delayed frame, without seeking over a sound cue or
// playing it twice. Leave ordinary network jitter alone.
function syncFlight(hostTime){
  if(!Number.isFinite(hostTime)||hostTime<0||hostTime>boarding+clearTime+.1)return;
  const gap=hostTime-evacuation;
  flightError=Math.abs(gap)>.05?gap:0;
}
function depart(c,out){
  c=Math.min(c,clearTime-1.78);
  // Integrate the initial accelerations and ease off as we clear the lip.
  const up=Math.max(0,c-2.05),back=Math.max(0,c-3.4);
  out.y=.83*c*c-1.018*up*up;
  out.z=1.63*c*c-2.71*back*back;
  out.x=3*smoothStep(c,.4,4.2)-wing*.535*Math.max(0,c-4)**2;
  const target=Math.atan2(exit.x+out.x,Math.max(1,exit.z+out.z-5));
  out.yaw=wing*half*smoothStep(c,.08,3.22)+target*smoothStep(c,2.65,4.2);
  out.cos=Math.cos(out.yaw);out.sin=Math.sin(out.yaw);
  return out;
}
// The flash bounces from the roofs and street back onto the model.
// Scope this to the colour pass. Stored light values survive context
// resets, pausing and an immediate switch to a different mission.
const bounceSky=new THREE.Color(),bounceStreet=new THREE.Color();
function lightClinic(on){
  if(!on){
    hemi.color.copy(bounceSky);hemi.groundColor.copy(bounceStreet);
    return;
  }
  bounceSky.copy(hemi.color);bounceStreet.copy(hemi.groundColor);
  clinic.flames.illuminate();
  const power=radiant/hemi.intensity;
  hemi.color.r+=power*.82;hemi.color.g+=power*.28;hemi.color.b+=power*.071;
  hemi.groundColor.r+=power*2.35;hemi.groundColor.g+=power*.71;hemi.groundColor.b+=power*.142;
}
function clearClinic(){
  if(!clinic)return;
  clinic.root.visible=false;
  clinic.flames.reset();
  if(ruined&&level===4){
    map.storeys[4].visible=true;
    map.floors[4].scenery.root.visible=true;
  }
  radiant=0;ruined=false;
}
// Only the exterior is needed on the way out. Views borrow the street
// buffers. Their draw ranges and transforms are independent of collision,
// batch culling and the stair landings used in a new deployment.
function prepareClinic(){
  if(clinic)return;
  const T=THREE,root=new T.Group(),flames=clinicLight();
  root.name='Al Noor / departure';root.visible=false;
  root.userData.locationRoot=true;
  const levels=Array.from({length:5},(_,i)=>{
    const g=new T.Group();g.name='Hospital / '+i;
    root.add(g);
    return g;
  });
  for(const {floor,mesh,start,length} of map.frontage){
    if(mesh.material.transparent)continue;
    const src=mesh.geometry,geo=new T.BufferGeometry();
    for(const name in src.attributes)geo.setAttribute(name,src.attributes[name]);
    geo.setIndex(src.index);geo.setDrawRange(start,length);
    geo.boundingSphere=src.boundingSphere;
    const copy=new T.Mesh(geo,flames.surface(mesh));
    copy.matrixAutoUpdate=false;
    levels[floor].add(copy);
  }
  for(const m of map.storeys[4].children){
    if(m.material.transparent||m.name==='unlit')continue;
    const copy=new T.Mesh(m.geometry,flames.surface(m));
    copy.matrixAutoUpdate=false;
    levels[4].add(copy);
  }
  const effects=clinicEffects(root);
  // Link the effects while the squad boards. Late compilation would
  // otherwise hit the frame on which the first window blows out.
  const old=renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  try{renderer.compile(root,camera,scene)}
  finally{renderer.setRenderTarget(old)}
  scene.add(root);
  clinic={root,levels,effects,flames};
}
function failStructure(t){
  const {levels}=clinic;
  // The fire vents first. A short uplift separates the top slab before
  // the fractured upper floors settle onto the street-level columns.
  const falls=fallTimes;
  levels[0].position.y=-15.28;
  for(let k=1;k<=4;k++){
    const g=levels[k],u=Math.max(0,t-falls[k]),s=k%2?1:-1;
    const distance=dropHeights[k],hit=Math.sqrt(distance/4.9);
    const down=Math.min(4.9*u*u,distance);
    const tilt=down/distance,ring=Math.max(0,u-hit);
    const rebound=.17*Math.sin(17*ring)*Math.exp(-5*ring);
    const heave=k===4?.52*Math.sin(Math.PI*clamp(u/.61,0,1)):0;
    // Rotate about the centre of each deck, not about the street origin.
    const pivot=k===4?0:k*3.82;
    g.rotation.set((.031*k+.034*s)*tilt,.038*s*tilt,-(.13+.022*s)*tilt);
    g.position.set(0,-pivot,0).applyQuaternion(g.quaternion);
    g.position.x+=.42*s*tilt;
    g.position.y+=pivot-(k===4?0:15.28)+heave-down+rebound;
    g.position.z+=(k*.33+.5*s)*tilt;
  }
  if(!ruined&&t>=falls[4]){
    ruined=true;
    map.storeys[4].visible=false;
    map.floors[4].scenery.root.visible=false;
  }
  levels[4].visible=ruined;
}
const fallTimes=[0,.81,.65,.45,.37],dropHeights=[0,2.64,5.06,7.34,9.83];
const glance={pitch:0,kick:0,yaw:0,roll:0};
function clinicView(u,lean,motion){
  if(u<=1.78)return null;
  const t=u-blastTime;
  // The deck occludes the entire street until we cross the parapet.
  if(!clinic.root.visible&&u>4.25){
    clinic.root.visible=true;
    failStructure(-1);
  }
  if(t>=0)failStructure(t);
  // Two displaced pressure fronts. Keep a little orange bounce from the
  // fires after the brief, much brighter detonation.
  const fire=(v,decay)=>v<0?0:Math.exp(-decay*v);
  radiant=fire(t,6.5)+.92*fire(t-.31,4.92)+.48*fire(t-.83,5.8)
    +smoothStep(t,0,.72)*(.128+.035*Math.sin(15*t)+.017*Math.cos(23*t));
  clinic.effects(t,radiant);
  clinic.flames.time=t;
  const {x,y,z}=camera.position;
  const lookAt=1.4+2.27*smoothStep(t,.24,2.08);
  glance.pitch=-Math.atan2(y+lookAt,Math.max(14,Math.hypot(x,z-6)));
  const shock=motion*(fire(t-.077,5.6)+.82*fire(t-.391,4.7)+.37*fire(t-.94,6.9));
  glance.kick=shock*(.024*Math.cos(t*46)-.013*Math.sin(t*87));
  glance.yaw=.014*shock*Math.sin(56*t);
  glance.roll=.019*shock*Math.cos(38*t)+motion*wing*(.055*Math.sin(Math.PI*lean)-.039*smoothStep(u,6,10));
  return glance;
}
// The flash catches different passengers at different angles. Those
// facing forward turn the opposite way to look out the same open door.
function passengerReaction({a,seat},u){
  const delay=(a.i%3)*.051+(a.kind==='hostage'?.041:0);
  const t=u-blastTime-delay;
  const first=smoothStep(t,.085,.21)*(1-smoothStep(t,.23,.57));
  const second=smoothStep(t,.37,.49)*(1-smoothStep(t,.62,1.39));
  a.flinchSeat=(.64*first+second)*(a.kind==='hostage'?.98:.81);
  const watch=smoothStep(t,-1.75,-.48)*(1-smoothStep(t,.04,.38));
  const glance=smoothStep(t,.81,1.63)*(1-smoothStep(t,2.64,3.91));
  a.turnSeat=-wing*seat.z*(.38*watch+.59*glance)*(.87+.092*seat.x*wing);
}
// Sound travels from the facade to the moving aircraft. Use threshold
// crossings in simulation time so pause, spectator and slow frames never
// retrigger the shock. The same distance separates the flash and recoil.
function blastSound(from,to){
  const event=t=>from<blastTime+t&&to>=blastTime+t;
  if(event(.077)){
    play('shell',1.03,1.04,0,undefined,-.19,0,6800);
    play('glass0',.32,.76,0,undefined,.34,.038,6800);
  }
  if(event(.391)){
    play('shell',1.21,.72,0,undefined,.086,0,4700);
    play('concussion',.75,.69,0,undefined,.135,.004);
    play('cabMetal',.53,.91,0,undefined,-.63,.033,4400,.42);
    play('treeline',.93,.61,0,undefined,-.41,.096,2600);
  }
  if(event(.94)){
    play('shell',.63,.83,0,undefined,.395,0,2050);
    play('glass1',.25,.58,0,undefined,-.27,0,3300);
    play('treeline',.64,.48,0,undefined,.46,.17,1750);
  }
  if(event(1.91)){
    play('treeline',.47,.4,.04,undefined,-.32,0,1290);
    play('clod1',.29,.53,0,undefined,.26,.11,2450);
  }
}
/*@@include(clinicLight.js)*/
/*@@include(clinicEffects.js)*/
