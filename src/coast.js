// The bow is towards +Z. All rounds, even those fired on the move, travel
// in the same inertial frame as the ship. Only the pilot owns seat positions.
// Directional swells in metre units. The sea mesh, foam and skiff hulls
// follow the same surface, including on a client interpolating a boat seat.
const swellBands=[[.063,.43,.117,2.09],[.034,.812,-.249,2.89],[.029,.198,.328,1.94]];
function swell(x,z,t){
  let h=0;
  for(const [a,k,l,w] of swellBands)h+=a*Math.sin(k*x+l*z+w*t);
  return h;
}
const coast=(()=>{
  const T=THREE,sea=-4.15,ropeAt=23,landAt=25.1;
  const PI2=Math.PI/2;
  const stations=[0,-1,1,-2,2],gap=.79;
  const posts=[
    [[-4.9,12.1],[-2.8,11.6]], [[7.13,8.7],[7.9,11]],
    [[-8.3,3],[-7.4,-1.6]], [[.2,1.2],[2.94,-1.4]], [[4,-6.5],[7.9,-5.8]],
    [[-4.4,-9.6],[-2.1,-10.3]], [[4.2,-12.5],[1,-15]],
    [[-5,-17.4],[-2.7,-18]], [[5.2,-20.5],[3.47,-17.79]], [[-.15,-24.8],[-4,-23.5]]
  ];
  const hostages=[[-5.65,-13.4],[5.55,-24.6],[3.08,-13.46],[-5.7,-23.46],[-4.15,-17.66],[6.31,-10.48]];
  const minimum=hostages.length-1;
  const deck={spawn:[0,22.5,0],exit:[0,-10],bounds:[-9.6,9.6,-28,28],walls:[],rayOnly:[],emitters:[],posts,hostages};
  const shore=[
    [[6,309],[10,292],[-2,281],[7,258],[2,239],[10,232]],
    [[7,165],[1,155],[11,143],[-2,129],[7,112],[1,103]]
  ];
  const skiffs=[
    {x:23,z:313,v:6.2},{x:20,z:269,v:5.4},
    {x:22,z:245,v:6.7},{x:25,z:197,v:5.2}
  ];
  function run(b,t){
    const turn=.61*t+b.z;
    const stop=clamp(t-21,0,4);
    const x=b.x+1.32*Math.sin(.61*Math.min(t,25)+b.z),z=b.z-(Math.min(t,21)+stop-stop*stop/8)*b.v;
    return {x,z,y:sea+swell(x,z,t),yaw:-.81*Math.cos(turn)*(1-stop*.25)/b.v};
  }
  function aircraft(t){
    const slow=clamp(t-18,0,5),cross=smoothStep(t,14.9,22.85),hover=t-ropeAt,away=Math.max(0,t-landAt);
    const swing=1-smoothStep(t,21,23);
    return {x:mix(34+2.2*Math.sin(t*.74),0,cross)+away*away*1.3,
      z:330-15*Math.min(t,18)-slow*(15-1.5*slow)+2.23*cross+.77*away*away,
      yaw:-PI2*smoothStep(t,17.7,22.32),
      y:mix(5.12+.88*Math.cos(t*.9)+.46*Math.sin(1.68*t),7.65,cross)+
        .067*Math.sin(t*4.68)*swing+.06*Math.sin(hover*3.1)+.72*away*away};
  }
  let stage,landed,track,previousTrack,visual,world,route,prepare,rearm,cityCast,pirates,clinic,crew,raid;
  const inbound=()=>atSea()&&!landed;
  const riding=a=>atSea()&&(landed?!!a.onboard:a.kind==='ally'||a===player);
  const flying=()=>atSea()&&(!landed||!!player?.onboard);
  function uniform(shader,id){
    // Reuse both civilian scans. Preserve cuffs, faces and the depth
    // stored in the fabric while changing the cut and colour of the shirt.
    shader.uniforms.oilskin={value:id};
    shader.vertexShader='varying vec3 clothAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclothAt=position;');
    shader.fragmentShader='varying vec3 clothAt; uniform float oilskin;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float y=clothAt.y,x=abs(clothAt.x);
      if(y>.16&&y<1.396+.092*smoothstep(.09,.16,x)&&(x<.265||y>.93)){
        float style=mod(oilskin,3.);
        vec3 c=diffuseColor.rgb;
        float shade=.08+1.52*dot(c,vec3(.26,.64,.10));
        vec3 dye=style<.5?vec3(.16,.32,.55):style<1.5?vec3(1.,.181,.018):vec3(.14,.18,.22);
        if(style>1.5&&y>.944)dye=vec3(.91,.98,1.);
        if(style<.5&&y>.95&&x<.235)dye=vec3(.94,1.,.054);
        if(style<1.5&&(abs(y-1.04)<.026||abs(y-1.13)<.024||abs(y-.4)<.025))dye=vec3(.86);
        diffuseColor.rgb=dye*shade;
      }
    `);
  }
  const inside=(x,z)=>atSea()&&z< -9&&z> -26.5&&Math.abs(x)<7.5;
  // Give the cotton shirts and denim separate dyes. Leave the face,
  // cuffs and scarf in the original scan, including their baked shade.
  function shirt(g,id){
    const p=g.attributes.position,c=g.attributes.color;
    const dye=[[.48,.96,1.91],[2.2,.55,.44],[1.98,2.25,2.02],[.42,.51,.59],[1.72,1.13,.51]][id%5];
    const rgb=new Float32Array(3*p.count);
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),value=c.getX(i);
      const tint=y>1.44||y<.17?[1,1,1]:y<1.01?[.46,.78,1.43]:dye;
      for(let j=0;j<3;j++)rgb[i*3+j]=value*tint[j];
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    return g;
  }
  function use(){
    if(!atSea()&&!world)return;
    if(!world){
      world=createCoast(deck,shore,skiffs,sea,run,stations,gap);
      route=floorPlan(deck);
      cityCast=foes.slice();
      clinic=civilians.slice();
      pirates=Array.from({length:posts.length+2},(_,i)=>coast.make(i));
      crew=hostages.map((_,i)=>coast.make(i,true));
      fitShadowShapes();
      // Link the two uniform programs and helmet material during deployment.
      // Their first visible frame otherwise lands in the bank over the bow.
      const previous=renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      for(const a of crew.slice(0,2))renderer.compile(a.model.root,camera,scene);
      renderer.setRenderTarget(previous);
    }
    world.root.visible=atSea();
    if(!atSea()){
      air.reset();
      for(const a of allies){a.onboard=a.ashore=false;a.model.root.rotation.set(0,0,0,'XYZ')}
    }
    if(atSea()){
      plans[0]=route;map.floors[0]=deck;
      scene.fog.color.setHex(afterDark.value?0x304563:0xc1d5dc);
      scene.fog.near=afterDark.value?14:22;scene.fog.far=afterDark.value?114:148;
      world.light(afterDark.value);
    }
    // Restoring the original pool keeps all the other modes' actor indices
    // and their random streams intact.
    const next=atSea()?pirates:cityCast;
    if(foes[0]!==next[0]){
      for(const a of [...foes,...civilians])a.active=a.model.root.visible=false;
      civilians.splice(0,civilians.length,...(atSea()?crew:clinic));
      actors.splice(allies.length,actors.length-allies.length,...next,...civilians);
      foes.splice(0,foes.length,...next);
    }
  }
  function begin(set,stock){
    air.reset();raid=0;
    for(const a of actors){a.onboard=a.onLadder=false;a.ashore=false}
    prepare=set;rearm=stock;stage=-1;landed=false;previousTrack=track=0;
    for(const [i,a] of squad.entries()){
      a.station=i;a.yaw=1.21;a.pitch=-.34;a.crouch=.53;a.walk=0;
      carry(a,0);rememberPose(a);
      if(i)a.model.resetPose(a);
    }
    change(0);
    logbook.arrive(0,deploymentSeed);
    showNote('PORT DOOR  /  ENGAGE BEACH AND SKIFFS'+(afterDark.value?'   ·   N  NIGHT VISION':''),3.2);
  }
  function change(next){
    stage=next;
    const aboard=stage===2;
    remaining=aboard?posts.length:8;
    for(const a of foes){
      const i=a.i;
      if(i>=remaining){a.hp=0;a.active=a.model.root.visible=false;continue}
      const at=aboard?posts[i]:null,boat=!aboard&&i>=6;
      const p=aboard?point(at[Math.floor(sampleSeed(deploymentSeed+71*i)*at.length)]):
        boat?run(skiffs[2*stage+i-6],track):point(shore[stage][i]);
      prepare(a,p,angle(p,player),aboard?76:46);
      a.y=aboard?0:boat?p.y+.35:world.sand(p.x,p.z);
      a.cooldown=.25+.7*random();a.primary=3;a.rounds=24;a.aim=.68;
      a.crouch=boat?.38:0;
      rememberPose(a);a.model.resetPose(a);
    }
    if(!aboard)return;
    for(const a of civilians){
      const p=point(hostages[a.i]);
      prepare(a,p,[1.48,-1,0,1.32,-1.5,-1.5][a.i],100);
      a.bound=true;a.side=a.i?1:-1;a.model.resetPose(a);
    }
    // A shot at the bow on approach must count towards the same clearance.
    resetDefenders();
    showNote('FREIGHTER AHEAD  /  COVER THE BOW',2.7);
  }
  function carry(a,t){
    const h=aircraft(t),slide=smoothStep(t,ropeAt-.62,ropeAt+.13),drop=smoothStep(t,ropeAt,landAt);
    const x=-1.48-.75*slide,z=stations[a.station]*gap;
    a.x=h.x+x*Math.cos(h.yaw)+z*Math.sin(h.yaw);
    a.z=h.z+z*Math.cos(h.yaw)-x*Math.sin(h.yaw);
    a.y=(h.y+.864)*(1-drop);
    a.crouch=.53;a.walk=0;
  }
  function position(t){
    for(const a of squad)if(a.active!==false){
      carry(a,t);
      if(a!==player)a.time=t;
    }
    if(stage<2)for(let j=0;j<2;j++){
      const a=foes[j+6],p=run(skiffs[stage*2+j],t);
      a.x=p.x;a.z=p.z;a.y=p.y+.35;
    }
  }
  function touch(){
    landed=true;
    logbook.arrive(0,deploymentSeed);
    ejected.clear();boot(1.12);radio();
    showNote('ON DECK  /  CLEAR SHIP  ·  HOLD E TO FREE CREW',3.6);
    player.landImpulse=.106;
    rearm(player);
    if(lan.guest)return;
    for(const a of foes){a.target=null;a.think=0;a.burst=0}
    for(const a of squad){
      if(!a.hp)continue;
      a.lifeId=(a.lifeId||0)+1;
      a.path=[];a.target=null;a.lookYaw=null;a.netPose=null;a.think=.15;
      if(a!==player&&!a.human){a.rounds=24;a.reload=-1}
    }
    resetSquad();
  }
  function step(dt){
    if(landed)return air.step(dt);
    // Guests coast between authoritative timestamps. Absorb small packet
    // jitter gradually, so a delayed world cannot pull the cabin backwards.
    const last=previousTrack=track;
    track=lan.guest?Math.min(landAt-.0001,track+dt*clamp(1+6*(score-track-dt),.6,1.4)):Math.min(landAt,score);
    if(!lan.guest){
      if(!stage&&track>=10.1)change(1);
      if(stage===1&&track>=18.9)change(2);
    }
    position(track);
    // The rig rotates under the open door. Mouse deltas are still independent.
    const swivel=t=>smoothStep(t,18,22.8);
    player.yaw+=aircraft(track).yaw-aircraft(last).yaw;
    player.pitch+=.24*(swivel(track)-swivel(last));
    if(last<22.55&&track>=22.55){strapSound(1.15,-.28);showNote('ROPES OUT',1.4)}
    if(track>=landAt)touch();
  }
  function receive(data){
    const [s,on,wave,flight]=data;raid=wave;
    if(Math.abs(score-track)>.48)previousTrack=track=Math.min(landAt,score);
    if(s!==stage){change(s);position(track)}
    if(!landed&&on){position(landAt);touch()}
    if(flight)air.receive(flight);
  }
  function aim(a,dt){
    const enemy=a.kind==='enemy';
    a.time=track;a.hit=damp(a.hit,0,10,dt);
    if(!a.hp){a.death=Math.min(1,a.death+dt/1.14);return}
    if(a.human){
      lan.poseTick(a,dt);carry(a,track);return;
    }
    if(a.bound)return;
    a.cooldown-=dt;a.think-=dt;
    if(a.reload>=0){
      a.reload+=dt/2.52;
      if(a.reload>=1){a.reload=-1;a.rounds=24}
    }
    if(a.think<=0||!a.target?.hp&&a.target){
      a.think=.14+random()*.09;
      let pick=null,best=52;
      for(const b of enemy?squad:foes){
        if(!b.hp||b.active===false)continue;
        const d=dist(a,b);
        if(d>48||!enemy&&stage<2&&(a.x-b.x<.47*d||d>35))continue;
        if(!enemy&&stage===2)continue;
        const cost=d+(enemy?Math.abs(b.station-(a.i%5))*1.18:0)+(b===a.target?-4:0);
        if(cost>=best||!plan.sees(a,b,a.y+1.42-a.crouch*.32,chest(b)))continue;
        best=cost;pick=b;
      }
      if(a.target!==pick){
        a.burst=0;a.target=pick;
        a.cooldown=Math.max(a.cooldown,enemy?.38+.26*random():.93+.7*random());
      }
    }
    const b=a.target,turn=b?angle(a,b):enemy?a.yaw:1.22+aircraft(track).yaw;
    const rate=enemy?6:3.4;
    a.yaw+=clamp(wrap(turn-a.yaw)*11,-rate,rate)*dt;
    const h=a.y+1.42-.32*a.crouch;
    a.pitch=damp(a.pitch,b?Math.atan2(chest(b)-h,dist(a,b)):enemy?0:-.26,10,dt);
    a.aim=damp(a.aim,b?1:.61,9,dt);
    if(!b||a.cooldown>0||a.reload>=0||a.hit>.35||Math.abs(wrap(turn-a.yaw))>.21||!plan.sees(a,b,h,chest(b)))return;
    // Lead the aircraft, with an error shared by the whole burst.
    if(!a.burst){
      a.burst=enemy?2+(random()*2|0):2;
      a.driftX=(random()-.5)*(enemy?4.6:1.76);a.driftY=(random()-.5)*(enemy?5.23:1.68);
      a.driftZ=(random()-.5)*(enemy?7.85:1.35);
    }
    const flight=dist(a,b)/728,from=aircraft(track),to=aircraft(track+flight);
    const dx=b.x-a.x+a.driftX+(random()-.5)*1.1+(enemy?to.x-from.x:0);
    const dz=b.z-a.z+a.driftZ+(random()-.5)*1.3+(enemy?to.z-from.z:0);
    const dy=chest(b)-h+a.driftY+(random()-.5)*1.26;
    // A gunner never fires down the line of the other four stations.
    if(!enemy&&-dx<.53*Math.hypot(dx,dz))return;
    const r=launch(a,a.x,h,a.z,dx,dy,dz,728,enemy?6:20,.12);
    a.shotAt=score;a.cooldown=--a.burst?.103:(enemy?.97:1.32)+random()*.58;
    if(--a.rounds<=0){a.reload=0;a.burst=0}
    if(lan.observing(a))rifle.fire(a.weapon,a.primary,a.secondary);else a.model.fire();
    discharge(a);fireLight(a);tracer(a,r);if(lan.live)lan.shot(a,r);
  }
  /*@@include(coastFlight.js)*/
  /*@@include(coastCrew.js)*/
  function finishStep(dt){
    if(air.secure)return;
    if(score>=missionTime())return finish(false,'The rescue window closed.');
    if(!landed)return;
    if(player.hp)interact(dt);
    if(!raid&&(remaining<=2||rescued||squad.some(a=>a.hp&&a.z<-9)))reinforce();
    if(!remaining&&civilians.every(a=>!a.hp||!a.bound)&&squad.some(a=>a.hp&&(a===player||a.human)))air.call();
  }
  const seat={};
  function stance(yaw,human){
    const outward=bird.root.rotation.y+PI2;
    // The gunners can cover their whole arc from one planted stance.
    // A human can turn into the cabin and needs to pivot beyond it.
    if(!human)return outward;
    const delta=wrap(yaw-outward);
    return yaw-.87*Math.sin(delta);
  }
  function mount(root,a){
    if(landed)return air.mount(root,a);
    carry(Object.assign(seat,{station:a.station}),visual);
    root.position.set(seat.x,seat.y,seat.z);
  }
  function sight(p){
    if(landed)return air.sight(p);
    camera.position.set(p.x,p.y+1.48-.48*.53,p.z);
  }
  function draw(dt,alpha,p){
    const t=visual=landed?score-(1-alpha)*STEP:mix(previousTrack,track,alpha);
    if(!landed&&p.hp&&p.station!=null){
      carry(Object.assign(seat,{station:p.station}),t);
      camera.position.set(seat.x,seat.y+1.48-.48*.53,seat.z);
    }
    if(air.secure)return air.draw(dt,alpha,p);
    bird.root.visible=t<34;
    if(bird.root.visible){
      const h=aircraft(t);
      bird.root.position.set(h.x,h.y,h.z);bird.root.rotation.y=h.yaw;bird.update(dt,0);
    }
    world.update(t,bird.root.position,stage);
  }
  // The deckhouse has a solid roof. A body wholly inside it can only
  // be seen from outside through one of the four sides' actual openings.
  // Project a generous box onto each opening, including a raised weapon.
  function throughHatch(eye,a,r){
    for(const {across,at,l,r:right} of deck.hatches){
      const v=across?'z':'x',u=across?'x':'z';
      if((eye[v]-at)*(a[v]-at)>0)continue;
      const d=Math.abs(eye[v]-a[v]),to=Math.abs(eye[v]-at);
      const near=to/(d+r),far=to/(d-r);
      if((1-far)*eye.y>2.52)continue;
      const x=mix(eye[u],a[u],near),y=mix(eye[u],a[u],far);
      if(Math.min(x,y)-r*far<=right&&Math.max(x,y)+r*far>=l)return true;
    }
    return false;
  }
  // Project the full body onto the end faces of containers and bulkheads.
  // At rope height these can hide a pirate's boots but leave his rifle in
  // view. Only skip the skeleton if the whole projection is inside steel.
  function hidden(eye,a){
    if(a.onboard||a.onLadder||Math.abs(a.y)>.12||a.z>28||stage!==2)return false;
    if(!flying()&&eye.y<2.29)return plan.hidden(eye,a);
    if(inbound()&&a.hp&&eye.z>-8.8){
      const span=a.bound?.77:1.21;
      if(Math.abs(a.x)+span<7.5&&a.z+span< -9&&a.z-span> -26.5&&!throughHatch(eye,a,span))return true;
    }
    // Check the projection of an entire body and rifle on the solid
    // deckhouse roof. Keep every visible sliver by the open hatches.
    if(eye.y>3.34&&inside(a.x,a.z)){
      const pad=a.hp?1.18:1.74;
      const u=(eye.y-3.19)/(eye.y+.05),v=(eye.y-3.19)/(eye.y-2.15);
      const under=t=>Math.abs(mix(eye.x,a.x,t))+pad*t<7.73&&Math.abs(mix(eye.z,a.z,t)+17.75)+pad*t<8.99;
      if(under(u)&&under(v))return true;
    }
    if(a.kind==='ally'||a.z>15)return false;
    const dx=a.x-eye.x,dz=eye.z-a.z,dy=1-eye.y,r=a.hp?1.08:1.65;
    if(dz<=r)return false;
    const ex=r*(dz+Math.abs(dx))/(dz-r),ey=(dz+Math.abs(dy)*r)/(dz-r);
    for(const face of deck.screens){
      if(face.z<=a.z+r||eye.z<=face.z)continue;
      const t=(eye.z-face.z)/dz,x=eye.x+dx*t,y=eye.y+dy*t;
      if(x-ex*t>face.l&&x+ex*t<face.r&&y-ey*t>face.y&&y+ey*t<face.top)return true;
    }
    return false;
  }
  function hud(status){
    if(air.secure)return air.hud(status);
    const flying=!landed;
    readout('location',flying?'CAPE SIRA   /   AIRBORNE':'M/V SUNBIRD   /   '+(inside(player.x,player.z)?'DECKHOUSE':'MAIN DECK'));
    readout('objective',flying?(stage<2?'ENGAGE SHORE AND SKIFFS':'BOARDING')+'  /  '+Math.ceil(landAt-track)+' S':
      remaining+' PIRATE'+(remaining===1?'':'S')+'  /  CREW '+rescued+' / '+civilians.filter(a=>a.hp).length+'  ·  SAVE '+minimum+'+');
    if(!status)return;
    lan.status();
    readout('stats','HEALTH '+player.hp+'   /   DRESSINGS '+player.med+'   /   SQUAD '+squad.filter(a=>a.hp).length+'  '+(order?'HOLD':'FOLLOW'));
    if(flying)return readout('route','AUTOMATIC DESCENT  /  KEEP FIRING');
    const target=foes.filter(a=>a.hp).sort((a,b)=>dist(a,player)-dist(b,player))[0]||civilians.find(a=>a.bound);
    if(!target)return readout('route','ALL CLEAR');
    const way=plan.route(player,target).find(p=>dist(p,player)>.68)||target;
    const clock=(Math.round(wrap(player.yaw-angle(player,way))*6/Math.PI)+12)%12||12;
    readout('route',(remaining?'SWEEP':'CREW')+'  /  '+clock+" O'CLOCK  /  "+Math.ceil(dist(way,player))+' M TO NEXT TURN');
  }
  return {use,mount,sight,stance,relief,headwear:(...args)=>world.headwear(...args),crop:volume=>world.crop(volume),shirt,uniform,agent,casualty,riding,inbound,air,get secure(){return atSea()&&air.secure},begin,step,aim,finishStep,draw,hud,receive,inside,hidden,flying,aircraft,run,skiffs,deck,
    pack:()=>[stage,+landed,raid,air.pack()],get track(){return track},get stage(){return stage},get landAt(){return landAt}};
})();
/*@@include(coastWorld.js)*/
