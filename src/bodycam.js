// The chest mount has weight. Footfall, stops and changes of direction move
// the camera relative to the pelvis. The shoulder and the sight follow it.
function mountCamera(p){
  Object.assign(p,{leadX:0,leadY:0,lean:0,leanV:0,peekX:0,peekZ:0,beltX:0,beltZ:0,lag:0,heave:0,checkDip:0,checkRoll:0,
    previousLift:null,lift:null,effort:0,sprint:0,wind:1,rest:0,spent:false,breathPhase:4.29,passAfter:-1,
    pitchPunch:0,rollPunch:0,yawPunch:0,pitchV:0,yawV:0,rollV:0});
}
function breathe(p,dt){
  // Ground actually covered, rather than a key press, drives exertion.
  const speed=coast.flying()?0:Math.hypot(p.x-p.previousX,p.z-p.previousZ)/dt;
  const climb=hanging(p)||p.stair&&p.y-p.previousY>dt*.55;
  const exert=climb?.89:p.ground?smoothStep(speed,1.22,5.36)*.5+.62*(1-(p.wind??1)):.62*(1-(p.wind??1));
  const distress=Math.max(0,1-p.hp*.01)*.49+.48*p.shock+.4*p.hit;
  const target=clamp(exert+distress,0,1);
  p.effort=damp(p.effort,target,target>p.effort?1.06:.295,dt);
  const before=p.breathPhase;
  p.breathPhase+=dt*(1.73+2.62*p.effort+.072*Math.sin(score*1.16));
  if(before<Math.PI*.5&&p.breathPhase>=Math.PI*.5)respiration.sound(p,true);
  if(before<Math.PI*1.5&&p.breathPhase>=Math.PI*1.5)respiration.sound(p,false);
  if(p.breathPhase>=Math.PI*2)p.breathPhase-=Math.PI*2;
}
const mountLift=p=>p.step-p.fold-.48*p.crouch;
function passingShot(side,amount){
  const p=player;
  if(!p.hp||downTime>=0)return;
  flyby(side,amount);
  const size=amount*(1-.62*p.ads);
  p.shock=Math.max(p.shock,.16+.45*amount);
  // The strap kicks away from the ear the shot passed. Only the camera
  // moves — neither aiming input nor the next projectile is redirected.
  p.rollV=clamp(p.rollV+size*side*1.14,-4.5,4.5);
  p.pitchV=clamp(p.pitchV-.54*size,-2.5,3.4);
  p.yawV=clamp(p.yawV+.47*size*side,-3,3);
}
function takeImpact(p,damage){
  const heading=p.attackYaw-p.yaw,side=Math.sin(heading),front=Math.cos(heading);
  const scale=clamp(damage*.052,.48,1.54),edge=side+.29*Math.sin(117*score+1.7);
  p.pitchV=clamp(p.pitchV+scale*(.82+1.28*front),-2.5,3.4);
  p.yawV=clamp(p.yawV-scale*edge*2.83,-3,3);
  p.rollV=clamp(p.rollV+scale*(3.87*edge-1.1*front),-4.5,4.5);
  p.heave=Math.min(.124,p.heave+.078*scale);
  p.ads*=.85;
}
function moveMount(p,dt){
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
  // E prioritises the context action when close to the civilians or aircraft.
  const side=rescue.engaged||coast.flying()?0:+(!task&&isHeld('leanRight'))-isHeld('leanLeft');
  const target=p.ground&&!p.mantle&&p.inspect<0&&!p.heal?side:0;
  p.leanV+=((target-p.lean)*421-p.leanV*36)*dt;
  p.lean+=p.leanV*dt;
  if(!target&&Math.abs(p.lean)<.00045){p.lean=p.leanV=0}
  const extent=.48-.086*p.crouch;
  let distance=p.lean*extent;
  if(distance){
    const height=p.y+1.15-.46*p.crouch;
    // Sweep the tilted upper body and keep the lens inside the room. Even
    // a thin door jamb between the origin and the end point blocks the lean.
    const f=plan.peekLimit(p.x,height,p.z,distance*cs,-distance*sn);
    distance*=f;
    if(f<1){p.lean*=f;p.leanV=0}
  }
  p.peekX=cs*distance;p.peekZ=-sn*distance;
  // The feet can snap up a step in a single tick. Keep its compensation
  // on exactly the same interpolation clock, including a crouched vault.
  p.previousLift=p.lift;
  p.lift=mountLift(p);
  p.beltX=damp(p.beltX,p.vx,7.8,dt);
  p.beltZ=damp(p.beltZ,p.vz,7.8,dt);
  p.lag=damp(p.lag,p.crouch,11,dt);
  // The mount moves with the shoulder that raises the rifle. Ease out if
  // the operator breaks off an inspection by going straight into the sight.
  const u=p.inspect,t=p.loading;
  const look=u<0?0:smoothStep(u,0,.16)*(1-smoothStep(u,.83,.98));
  const mag=p.reload<0?0:smoothStep(t,0,.35)*(1-smoothStep(p.reload,.82,.98));
  const slip=p.fumble&&mag?smoothStep(t,1.44,1.72)*(1-smoothStep(t,2.22,2.85)):0;
  const roll=look*(.024-.052*smoothStep(u,.47,.71))-.042*mag;
  const dip=look*(.056+.021*Math.sin(u*9))+.062*mag+.061*slip+.085*Math.min(1,p.heal*4);
  p.checkDip=damp(p.checkDip,dip,13+12*p.ads,dt);
  p.checkRoll=damp(p.checkRoll,roll,14+10*p.ads,dt);
  p.heave=damp(p.heave,0,8,dt);
  p.pitchV-=(p.pitchPunch*236+p.pitchV*19)*dt;p.pitchPunch+=p.pitchV*dt;
  p.yawV-=(p.yawPunch*245+p.yawV*18)*dt;p.yawPunch+=p.yawV*dt;
  p.rollV-=(p.rollPunch*194+p.rollV*15)*dt;p.rollPunch+=p.rollV*dt;
}
// The hands lead and the chest follows. From the hip a turn moves the
// muzzle at once and only part of it reaches the lens, which then catches
// up. Rounds still leave along the barrel, so nothing about the shot
// changes. Only the picture arrives late. Aiming squares the shoulders.
const LEAD_REACH=.125;
const leadSlack=p=>downTime>=0||evacuation||p.mantle?0:prefs.motion*(1-smoothStep(p.ads,.02,.8))*(1-.45*(p.sprint||0));
function turnLead(p,turn,nod,dt){
  const slack=leadSlack(p),ease=Math.exp(-dt*(slack?5.6:30));
  p.leadX=(p.leadX+turn*.58*slack)*ease;p.leadY=(p.leadY+nod*.44*slack)*ease;
  // Slow down towards the end of the arm's travel.
  const r=Math.hypot(p.leadX,p.leadY*1.4)/LEAD_REACH;
  if(r>.4){const k=1-Math.min(.5,(r-.4)*dt*19);p.leadX*=k;p.leadY*=k}
}
// Input the simulation has not seen yet moves the gun by the same share.
function leadView(p,turn=0,nod=0){
  const slack=leadSlack(p),x=(p.leadX||0)+turn*.58*slack,y=(p.leadY||0)+nod*.44*slack;
  if(!x&&!y)return;
  camera.rotation.y-=x;camera.rotation.x=clamp(camera.rotation.x-y,-1.52,1.52);
  // The view model has its own lens. Match the angle on screen.
  const k=Math.tan(weaponCam.fov*Math.PI/360)/Math.tan(camera.fov*Math.PI/360);
  weaponCam.rotation.y-=x*k;weaponCam.rotation.x-=y*k;
}
function cameraPose(p,alpha=1,yaw=p.yaw,pitch=p.pitch){
  const strength=prefs.motion,steady=strength*(1-.91*smoothStep(p.ads,0,.96));
  const t=mix(p.previousPhase,p.phase,alpha),sn=Math.sin(yaw),cs=Math.cos(yaw);
  // Boots strike at multiples of pi. The chest dips just after contact,
  // with a little more weight on the shoulder carrying the weapon.
  const load=Math.cos(t-.43),compression=2*load*load-1;
  const stride=p.walk*steady*(1+.42*(p.sprint||0))*(1-.33*p.crouch)*(1+.058*load);
  const sway=Math.sin(t-.24)*stride,heel=Math.max(0,compression)**4;
  const cycle=p.breathPhase??score*2.17;
  const breath=(Math.sin(cycle)+.23*Math.sin(2*cycle+.8))*(1+.65*(p.effort||0));
  const across=p.beltX*cs-p.beltZ*sn;
  const forward=-(p.beltZ*cs+p.beltX*sn);
  // Let the shoulders travel past the hips briefly on stops and reversals.
  const dx=p.vx-p.beltX,dz=p.vz-p.beltZ;
  const brake=clamp(dx*sn+dz*cs,-3,3),side=clamp(dx*cs-dz*sn,-3,3);
  const lean=p.lean,tilt=Math.abs(lean);
  const offset=(sway*.039+steady*(.003*breath-.004*across-.011*side))*(1-.66*tilt);
  const reach=steady*(.009*forward+.018*brake)+.012*stride*Math.sin(2*t-.41);
  const rising=clamp(p.vy,-5,4);
  const plant=p.mantle?.hand?p.climb:0;
  // Spectator poses arrive pre-smoothed and have no local step history.
  const lift=mountLift(p);
  const altitude=mix(p.previousY+(p.previousLift??lift),p.y+lift,alpha)+1.48-.102*tilt*tilt;
  const fall=(p.land+p.heave)*strength;
  // After the shoulder absorbs the initial hit, the flexible mounting
  // plate flexes in two axes. Use the decaying kick as a continuous clock
  // shared with the spectator feed, independent of frame rate.
  const snap=strength*p.kick*p.kick*(1-.68*p.ads)*activeSpec(p).impulse;
  const knocked=(1-p.kick)*9.8;
  const flex=snap*Math.sin(knocked);
  const whip=snap*Math.sin(knocked*1.41+.67);
  const stepSnap=heel*stride*(.51+.36*(p.sprint||0));
  const swing=steady*Math.sin(score*1.53+.8)*.0017;
  const settle=strength*clamp(p.land*4+p.heave,0,.75);
  camera.position.set(mix(p.previousX,p.x,alpha)+cs*offset-sn*reach+p.peekX,
    altitude-fall+.018*p.kick+.005*flex+steady*(.009*breath+.12*(p.crouch-p.lag))-(.034*compression+.009*heel)*stride-.003*stepSnap,
    mix(p.previousZ,p.z,alpha)-sn*offset-cs*reach+p.peekZ);
  const tiltBack=steady*(.008*brake-.004*forward+.0028*rising+.0036*breath);
  camera.rotation.set(
    clamp(pitch+p.recoil-.43*fall-.129*p.climb-.12*plant+(.008*Math.sin(2*t-.57)-.003*heel)*stride+tiltBack+
      strength*(p.pitchPunch+.014*p.shock-p.checkDip)+.009*flex-.004*stepSnap+.0018*steady*Math.sin(t*3+.21)*p.walk,-1.52,1.52),
    yaw+p.drift+(.0056*load+.0017*Math.sin(2*t))*stride+
      strength*p.yawPunch+steady*(-.0018*across+.004*lean)+.0047*whip+swing*p.walk,
    -.237*lean+p.rollKick-.057*p.climb-.023*sway+.009*whip+.0037*flex+
      stepSnap*load*.0056+settle*.012+1.33*swing+
      steady*(-.0065*across-.009*side-.004*clamp(p.swayX,-4,4))+
      strength*(p.rollPunch+p.checkRoll+.018*p.shock*Math.cos(25*score)),'YXZ');
  if(plant){
    const m=p.mantle,shift=.102*plant;
    camera.position.x-=shift*(Math.sin(m.yaw)+.47*Math.cos(m.yaw));
    camera.position.z-=shift*(Math.cos(m.yaw)-.47*Math.sin(m.yaw));
  }
}
