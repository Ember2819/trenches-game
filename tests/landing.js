// A guard on the roof could see and shoot through the deck while the
// operator paused on the switchback. Use the rendered lip as a reference.
window.checkLanding=()=>{
  const seed=_seed,muted=_muted,slot=nextRound;
  const check=(ok,label)=>{if(!ok)throw Error('Landing / '+label)};
  _muted=true;_seed=20;
  try{
    reset();enter(4,true);
    const p=player,guard=foes[0],x=7.14;
    const roof=scene.getObjectByName('Storey 5').children.filter(m=>!m.material.transparent&&m.material.depthWrite);
    function place(z){
      const y=floorY(x,z);
      check(wellAt(x,z)&&plan.fits(x,z,y,.245,1.72),'standing room on stairs');
      Object.assign(p,{x,y,z,yaw:0,pitch:.075,stair:true});
      rememberPose(p);cameraPose(p);
      const eye=camera.position;
      const dir=new THREE.Vector3(guard.x,headHeight(guard),guard.z).sub(eye);
      const ray=new THREE.Raycaster(eye,dir.clone().normalize(),camera.near,dir.length());
      return ray.intersectObjects(roof,false)[0]?.point;
    }
    function fire(tx,ty,tz){
      const hp=p.hp;
      launch(guard,guard.x,1.42,guard.z,tx-guard.x,ty-1.42,tz-guard.z,676,19);
      for(let i=0;i<4;i++)advanceRounds(STEP);
      return hp-p.hp;
    }
    // At night stand out against the dark roof. Even a bright source on
    // the operator's weapon must stay hidden below solid concrete.
    p.lamp=!!afterDark.value;
    const lip=place(12);
    check(lip&&Math.abs(lip.z-9)<.01,'roof lip hides the guard');
    think(guard);
    const acquired=guard.target===p;
    const exposed=plan.sees(camera.position,guard,camera.position.y,headHeight(guard));
    // Seed 20, first round. One tick starts over the roof at z=5.63
    // and ends above the lower treads at z=11.19, crossing concrete.
    const damage=fire(7.052,-.385,11.814);
    check(!damage,'round crossed the roof and dealt '+damage+' damage');
    check(!acquired&&!exposed,'sight through the roof');
    check(!place(9.4),'guard visible above the last steps');
    think(guard);
    check(guard.target===p&&plan.sees(camera.position,guard,camera.position.y,headHeight(guard)),'mutual sight above cover');
    const open=fire(p.x,chest(p),p.z);
    check(open>0,'unobstructed return fire on the stairs');
    // Waiting partway up must not let the queue walk straight through us.
    reset();enter(2,true);_seed=23;
    const ally=allies[0],actor=player,w=map.floors[2].down,xx=w.x+1.72*w.side;
    Object.assign(actor,{x:xx,z:10.1,y:floorY(xx,10.1),stair:true,yaw:0,pitch:.11});
    for(let tick=0;tick<512;tick++){
      elapsed+=STEP;
      for(const a of allies)if(a.queue!=null)climbWithSquad(a,STEP);
    }
    const gap=dist(ally,actor);
    check(ally.queue===0&&ally.z>actor.z&&gap>.8&&gap<1.16&&ally.walk<.05,'line held at the player');
    // A soldier already over the crest must intercept a shot even before
    // their final footstep releases them from the queue.
    Object.assign(ally,{x:xx,z:9.22,y:floorY(xx,9.22)});
    const hp=actor.hp,previous=ally.hp;
    const y0=chest(ally),slope=(chest(actor)-y0)/(actor.z-ally.z);
    launch(foes[0],xx,y0-slope*.7,ally.z-.7,0,slope,1,660,19);
    advanceRounds(STEP);
    check(ally.hp<previous&&actor.hp===hp,'cover by a climbing ally');
    return {lip:lip.z,damage,open,gap:+gap.toFixed(2),intercepted:previous-ally.hp};
  }finally{
    reset();_seed=seed;_muted=muted;nextRound=slot;
  }
};
