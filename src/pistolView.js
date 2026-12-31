// Separate two-handed stance for the sidearm. The gloves use the same cuts,
// materials, watch and cuffs as the carbine. The palm and fingers are fitted
// to the smaller, less raked grip instead of scaling a rifle grasp.
function makePistolRig(kind=0){
  const heavy=kind===1,milled=kind>1;
  const pistol=heavy?makeEagle():milled?assemblePrimary(primaries.length+kind-2):makeSidearm(),{root,mag,well}=pistol;
  rig.add(root);
  const rounds=mag.getObjectByName('rounds'),axis=mag.userData.axis,wheeled=!!pistol.wheeled,tail=pistol.tail||0;
  const center=wheeled?new V(0,-16,0):axis.clone().multiplyScalar(heavy?-60:tail?-20:-51);
  ejected.prepare(mag,center,heavy?.067:wheeled?.02:tail?.088:.063,heavy?.012:wheeled?.018:.015);
  // Evaluate the moving port at the actual release instant, even if one
  // frame spans the entire rearward stroke of the slide.
  // The machine pistol has to be shut again before the next round is due.
  const backAt=heavy?.023:tail?.013:.016;
  const strokeAt=age=>ease(.002,backAt,age)*(1-ease(heavy?.038:tail?.021:.026,heavy?.081:tail?.047:.057,age));
  const releaseAt=heavy?.021:tail?.011:.014,port=pistol.port.clone();
  port.z+=pistol.stroke*strokeAt(releaseAt);
  // Paths are smooth curves through [time, x, y, z, pitch, yaw, roll]. The
  // wrists never quite stop, so no pose is held like a photograph.
  const curve=glide;
  /*@@include(pistolShows.js)*/
  // The gun comes up to the eye and tips over to shed the magazine, sinks
  // towards the chest while the other hand is at the belt, then turns its
  // well out to meet the next one.
  const belt=[.73,96,-2,-302,.24,.4,-.16];
  const start=[0,80,13,-332,.2,.46,-.27],meet=[[.97,87,14,-306,.33,.52,-.44],[1.17,78,27,-304,.37,.63,-.6],[1.33,76,29,-302,.37,.65,-.63],[1.43,79,35,-303,.41,.61,-.55]];
  const after=[[1.62,87,28,-316,.3,.52,-.36],[1.95,82,14,-336,.2,.42,-.25]];
  // Two of them are let go by the slide, with the port turned to the eye.
  const thrown=[[1.58,72,8,-300,.33,.44,-.12],[1.76,52,-8,-286,.36,.26,.24],[1.88,50,-10,-276,.38,.24,.3],[1.95,54,-16,-292,.3,.28,.22],[2.18,78,4,-326,.21,.38,-.1],[2.5,82,12,-336,.19,.42,-.22]];
  // Wound up and whipped over, so that an empty one is thrown clear.
  const flick=[start,[.16,98,36,-300,.42,.34,.08],[.3,64,14,-294,.15,.84,-.9],[.39,69,21,-297,.24,.74,-.68],[.54,91,14,-304,.25,.48,-.34],belt,...meet];
  const loading=curve(wheeled?[
    // Open, muzzle to the sky, then down again so the rounds fall in.
    [0,   78,13,-334,.22,.42,-.25],
    [.17, 76,24,-326,.34,.44,-.47],
    [.36, 66,-14,-300,.92,.34,-.30],
    [.47, 65,-9,-296,1.04,.32,-.26],
    [.60, 68,-8,-300,.76,.40,-.32],
    [.86, 60,-12,-302,-.12,.62,-.34],
    [1.12,54,-14,-302,-.36,.80,-.32],
    [1.33,54,-14,-306,-.37,.80,-.32],
    [1.44,60,6,-298,-.02,.66,-.52],
    [1.555,62,22,-292,.24,.62,-.82],
    [1.645,92,18,-312,.26,.34,.24],
    [1.74,90,20,-326,.25,.44,-.12],
    [1.95,82,16,-334,.21,.42,-.25]
  ]:[start,[.2,85,30,-302,.3,.6,-.52],[.32,80,35,-296,.34,.67,-.64],[.42,83,29,-298,.29,.6,-.52],[.56,92,14,-304,.25,.48,-.32],belt,...meet,...after]);
  const emptied=wheeled?loading:curve([...flick,...after]),slung=wheeled?loading:curve([...flick,...thrown]);
  // A missed insertion leaves from the reach to the belt and returns to it.
  // Bring the well round to the eye before trying again.
  const missing=curve([
    belt,
    [.97, 86,12,-307,.32,.5,-.43],
    [1.13,83,18,-312,.28,.5,-.46],
    [1.33,95, 3,-298,.43,.60,-.26],
    [1.56,90,-5,-282,.49,.66,-.15],
    [1.89,...belt.slice(1)]
  ]);
  // A contact pushes the wrists off line and they settle within two swings.
  const knock=(t,at,rate=41,decay=15)=>t>at?Math.exp(decay*(at-t))*sin(rate*(t-at)):0;
  const pulse=(a,b,x)=>ease(a,(a+b)/2,x)-ease((a+b)/2,b,x);
  // The muzzle trails a turn of the shoulders and swings past when it stops.
  const trail=[{x:0,v:0,to:0},{x:0,v:0,to:0}];
  // The palm follows its own path below the well. It joins the magazine
  // where the fingers can close on it without passing through the grip. Both
  // turn with the forearm on the way to the belt, which spares the wrist.
  const palm=new T.Object3D(),clear=heavy?112:94,away=heavy?389:370;
  function lower(o,travel,slip,aside=0){
    const free=ease(116,away,travel);
    o.position.copy(well).addScaledVector(axis,travel);
    o.position.x-=77*free+26*slip+aside;
    o.position.z+=68*free;
    o.rotation.set(-.1*free,-.28*free,-.42*free-.21*slip);
  }
  // The web of the firing hand sits lower and further forward on the
  // deep frame. Keep the spare and support palm in magazine space.
  // Both hands are placed against a frame of their own, which stays behind
  // when the gun is spun on the trigger finger.
  const bind=new T.Object3D(),still=new Float64Array(8);
  const handOffset=heavy?new V(0,-4.6,-6.4):new V(),p=new V(),turnOver=new T.Quaternion();
  const finger=new V(0,wheeled?-44:heavy?-46:-42,-70);
  const support=heavy?['Support glove','Left sleeve root','Wristwatch'].map(name=>rig.getObjectByName(name)):null;
  const sideways=new V(1,0,0);
  /*@@include(crane.js)*/
  let last=-1,released=false,missed=false;
  function clearReload(){last=-1;released=missed=false;crane?.reset()}
  function reset(){
    clearReload();
    for(const a of trail)a.x=a.v=0;
  }
  function move(dt,s,age,shove,climb,cant,drift,heave){
    const {walk,phase,kick,crouch,time:t}=s;
    // The arms take a moment to start and stop. Both ends are unchanged.
    const ads=ease(0,1,s.ads),sprint=ease(0,1,s.sprint||0);
    const timing=secondarySpec(s).timing,rt=s.reload<0?-1:s.loading/timing;
    const check=look,shot=Math.max(0,showing)*SHOWS[primaries.length+kind].length;
    // The crane keeps the clock it was choreographed on.
    const inspect=wheeled?shot/2.96:Math.max(0,showing);
    const kept=s.inspect>=0?1:ease(0,CHECK_RETURN,cancel),intact=ease(.35,.95,kept);
    const [cupped,over,drawn,parted]=check?routine.hold(shot):still;
    const sling=s.sling||0;
    if(rt<last||rt<0)clearReload();
    // Choreograph both reloads on the M17 timeline. The magazine,
    // slide stop and hands then hit the same scaled audio cues.
    const duration=reloadLength(s)/timing;
    const retry=s.fumble&&rt>=1.89;
    const ct=retry?rt-1.16:rt;
    const miss=s.fumble&&rt>=.7&&rt<1.89;
    // Cradle the heel of the grip in the other palm to read this side,
    // then lift that hand over the slide for the check.
    const cup=check*cupped;
    // From an empty magazine two of them are racked, and the hand goes
    // straight from the baseplate to the slide.
    const hauled=!wheeled&&slingshot(s)&&rt>=0,settled=hauled&&!miss&&(!s.fumble||retry);
    const seize=settled?ease(1.5,1.74,ct)-ease(1.96,2.2,ct):0,tug=settled?ease(1.77,1.86,ct)-ease(1.96,2.1,ct):0;
    const taking=ease(.02,.37,rt)-(hauled?settled?ease(1.5,1.74,ct):0:ease(duration-.53,duration-.13,rt));
    const grab=clamp(cup+taking);
    const load=ease(0,.31,rt)-ease(duration-.46,duration,rt);
    const slip=miss?ease(.93,1.14,rt)-ease(1.17,1.68,rt):0;
    const hip=1-ads,raised=hip*(1-load)*(1-check);
    // Weight drops onto each heel faster than the arms lift it again.
    const beat=2*phase-.36;
    const stride=sin(phase)*walk*(1+.6*sprint),step=cos(beat+.34*sin(beat))*walk*(1+.5*sprint);
    const idle=1-.86*ads;
    const [across,along]=trail;
    across.to=swayX;along.to=swayY;
    for(let left=Math.min(dt,.1);left>0;left-=.004){
      const h=Math.min(.004,left);
      for(const a of trail){a.v+=(441*(a.to-a.x)-20.5*a.v)*h;a.x+=a.v*h}
    }
    const turnX=across.x,turnY=along.x;
    const pitchUp=climb*.78+kick*(.031+hip*.011);
    const idlePitch=(.0028*sin(t*2.65)+step*.011-turnY*.012)*idle;
    const lean=1-.7*ads;
    const slideTravel=strokeAt(age);
    const empty=rt<0?!s.mag:s.empty;
    const lock=empty&&!wheeled&&age>=backAt?(miss?1:1-(hauled?ease(1.885,1.91,ct):ease(1.645,1.678,ct))):0;
    const press=age<.16?1-ease(.049,.16,age):0;
    const pinch=settled?seize:empty||wheeled?0:check*over;
    const pull=empty||wheeled?0:clamp(drawn*3);
    const rack=empty||wheeled?0:check*drawn;
    const travelOut=Math.max(slideTravel,lock*(1+.05*tug),rack);
    let lead=null;
    if(heavy||milled){
      const latchPress=ease(.208,.303,rt)-ease(.352,.46,rt);
      const handled=wheeled?crane.move(age,rt,check,inspect):null;
      pistol.update(travelOut,press,lock,wheeled?ease(.05,.11,rt)-ease(.17,.24,rt):latchPress,age<.2?1-ease(.004,.014,age):0,rack,crane?.state);
      lead=handled;
      if(pistol.dial)pistol.dial.rotation.x=.62*(1-Math.abs((s.selectArc??(s.auto===false?1:0))-(check&&routine.dial?routine.dial(shot):0))*1.9);
    }else pistol.update(travelOut,press);
    // The hands feel the magazine strike home, the slide run forward and a
    // baseplate that catches the lip of the well.
    const seat=miss?0:wheeled?.8*knock(ct,1.32)-1.1*knock(ct,.466,38,17)+.5*knock(ct,.23):knock(ct,1.35)+.38*knock(ct,1.452);
    const slam=((s.empty||wheeled)&&!miss?knock(ct,hauled?1.89:1.655,47,17):0)*load;
    const strike=miss?knock(rt,1.143,36,12):0;
    const drop=rt<0?0:knock(rt,.304,38,17);
    // Every contact in an inspection goes through the wrists.
    let jar=0;
    if(check)for(const [at,,,,nod=0] of SHOWS[primaries.length+kind].cues)if(nod)jar+=check*nod*knock(shot,at,44,16);
    const [cx,cy,cz,cPitch,cYaw,cRoll]=routine.gun(shot);
    const [lx,ly,lz,lPitch,lYaw,lRoll]=(miss&&rt>=.73?missing:hauled?slung:s.empty?emptied:loading)(ct);
    // Come up under the line of sight, then press out to full reach.
    const rise=4*ads*hip,draw=sling*Math.max(0,.3-sling);
    const yaw=(heavy?.192:.084)*raised+lYaw*load+check*cYaw+drift*lean+idle*(.013*stride-.011*turnX)+.49*sprint+.23*sling+
      .05*strike*load;
    const pitch=(heavy?.151:.105)*raised+lPitch*load+check*(cPitch+.035*pull)-.27*sprint+pitchUp+idlePitch-.36*sling+1.3*draw-
      .35*lowReady-.035*rise+.12*jar+(.062*seat+.075*strike-.034*drop)*load-.071*slam;
    const roll=(heavy?-.122:-.044)*raised+lRoll*load+check*cRoll+.86*cant+(.034*stride+.027*turnX)*idle-
      .46*sprint-.36*sling-.46*lowReady-.04*rise-(.136*slip+.10*strike+.07*drop)*load;
    const near=Math.max(s.near||0,s.friendlyTuck||0)*raised;
    // Draw both hands back together and tip the bore below a nearby face.
    const tuck=(s.friendlyTuck||0)*raised*(1-sprint)*(1-sling)*(1-lowReady**3);
    const plant=s.mantle?.hand?s.climb:0;
    root.rotation.set(pitch-.135*plant-.22*tuck,yaw-.26*plant,roll-.38*plant,'YXZ');
    const x=(heavy?88:73)*raised+load*(lx+13*slip+9*strike)+check*cx+
      idle*(7.4*stride+1.9*sin(1.8*t)+swayX*5.1)+drift*41*lean+117*sling;
    // The draw carries past the line and settles back onto it.
    const y=-pistol.rear.y*(1-check)-(heavy?87:109)*raised+load*(ly+15*seat-13*slip+14*strike+4*drop)+check*cy+26*jar+
      idle*(6.8*step+1.7*sin(2.41*t)-swayY*4)+heave+4*crouch*hip-
      9*sprint-365*sling+600*draw-203*lowReady-16*near-39*tuck;
    const z=mix(mix(heavy?-350+12*ads:-410+65*ads,lz,load),cz,check)+12*rise+idle*4.2*step+5*check*pull-9*slam+
      shove+6*kick+72*sprint+92*sling+92*near+40*tuck;
    // Recoil pivots about the web of the hand. The slide can move back
    // without breaking either palm's contact with the grip.
    p.set(0,-52,0).applyQuaternion(root.quaternion);
    root.position.set(x-p.x+116*plant,y-52-p.y-53*plant,z-p.z+47*plant);
    shoulder.apply(root.position,root.quaternion);
    const safe=clamp(Math.max(sprint,sling*2,load,check,lowReady,plant)*1.33);
    // A partial magazine drops into the waiting hand, goes down to the belt
    // and is exchanged for the fullest spare there. An empty one falls free
    // while the hand sweeps out of its way.
    const fall=clamp((rt-.306)/.158);
    let travel=clear*fall*fall,reach=clear,aside=0;
    if(miss&&rt>=.8){
      // It comes up off line, and the shove stops dead on the lip.
      travel=away-220*ease(.8,1.07,rt)-(heavy?45:26)*clamp((rt-1.07)/.073)**2+22*strike;
      reach=travel+246*ease(1.17,1.68,rt);
    }else if(retry||ct>=.8){
      const home=clamp((ct-1.12)/.232);
      const aligned=heavy?116:96;
      travel=reach=ct<1.12?away-(away-aligned)*ease(.8,1.1,ct):aligned*(1-home**1.7);
    }else if(s.empty){
      if(rt>=.5)travel=away;
      reach=clear+(away-clear)*ease(.06,.62,rt);
      aside=66*pulse(.02,.78,rt);
    }else if(fall===1){
      travel=reach=clear+(away-clear)*ease(.476,.8,rt)+11*knock(rt,.464,34,16);
    }
    // R during an inspection starts from the palm already under the grip.
    const share=rt<0||!grab?0:clamp(taking/grab);
    const release=s.empty&&rt>=.321&&rt<.73&&!wheeled;
    const fumbled=miss&&rt>=1.166;
    if(!wheeled){
    lower(mag,Math.max(0,travel),slip);
    mag.visible=!release&&!fumbled;
    rounds.visible=rt>=0?(rt>.727||s.mag>0):(rack>.04||heavy&&slideTravel>.42)&&s.mag>0;
    }
    if(release&&!released){released=true;ejected.lose(mag,center)}
    if(fumbled&&!missed){missed=true;ejected.lose(mag,center)}
    const out=check&&routine.mag?routine.mag(shot):null;
    // A magazine in the hand goes back before the reload takes it out again.
    const inHand=out&&rt<.3;
    if(inHand){
      lower(mag,out[0]*intact,0);
      mag.position.x+=out[1]*intact;mag.position.y+=out[2]*intact;mag.position.z+=out[3]*intact;
      mag.rotation.x+=out[4]*intact;mag.rotation.y+=out[5]*intact;mag.rotation.z+=out[6]*intact;
      if(out[0]*intact>9)rounds.visible=s.mag>0;
    }
    // Once the lips are in the well the grasp turns under the baseplate and
    // the heel of the hand drives it home.
    const under=miss?0:clamp((ct-1.03)/.31),turn=.34*pulse(1.04,1.33,ct);
    lower(palm,Math.max(0,reach)*share,slip,(aside-(miss?0:34*turn))*share);
    // A long stick is held by its foot, well below the grip.
    if(inHand){const w=rt<0?1:intact;palm.position.lerp(mag.position,w);palm.quaternion.slerp(mag.quaternion,w)}
    const foot=inHand?ease(20,110,out[0])*intact:0;
    if(tail)palm.position.addScaledVector(p.copy(axis).applyQuaternion(palm.quaternion),tail*Math.max(share,foot));
    const opening=ease(.017,.18,rt)-(s.empty?ease(.60,.79,rt):ease(.405,.474,rt))+
      (miss?ease(1.152,1.215,rt)-ease(1.50,1.84,rt):turn)+
      (hauled?0:ease(duration-.48,duration-.36,rt)-ease(duration-.35,duration-.09,rt));
    // Leave the grip sideways. The fingers stay straight until the palm lies
    // against the slide, then close over the top of it.
    const cross=ease(0,.15,pinch)*(1-ease(.76,1,pinch)),part=check*4*over*(1-over)*.5;
    const open=clamp(opening+cross+part+sling*.64+2.36*cup*(1-cup));
    bind.quaternion.copy(root.quaternion);
    bind.position.copy(handOffset).applyQuaternion(root.quaternion).add(root.position);
    if(heavy)palm.position.sub(handOffset);
    let loose=0;
    if(check&&routine.spin){
      const [angle,open]=routine.spin(shot);
      loose=open*check;
      // Broken off half way round, it carries on to the nearest whole turn.
      const whole=2*PI*Math.round(angle/(2*PI)),at=whole+(angle-whole)*kept;
      p.copy(finger).applyQuaternion(root.quaternion);root.position.add(p);
      root.quaternion.multiply(turnOver.setFromAxisAngle(sideways,at));
      root.position.sub(p.copy(finger).applyQuaternion(root.quaternion));
    }
    arms.sidearm({weapon:bind,mag:palm,lead,grab:wheeled&&rt>=0?0:grab,open:wheeled&&rt>=0?0:open,pinch,rack:(heavy?pistol.stroke/46:1)*(settled?1+.07*tug:rack),press,safe,travel:7+84*Math.max(share*(1-under),foot),slip,loose,
      handOff:ease(.05,.42,sling)+.6*part+1.5*check*parted,retry:0,jolt:shove*.55+kick*7});
    // The Eagle has a fixed rib. Put the fingers on the carrier behind
    // the port and bring the watch and cuff along through the same arc.
    if(heavy&&pinch){
      p.set(-2.4,13.6,124).multiplyScalar(pinch).applyQuaternion(root.quaternion);
      for(const o of support)o.position.add(p);
    }
    last=rt;
  }
  return {root,move,reset,pistol,releaseAt,port};
}
