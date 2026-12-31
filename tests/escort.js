// Use the regular staggered decisions and fixed physics step. Freeze the
// shooters during the short sight-line drills so the lanes stay measurable.
window.checkEscort=()=>{
  const check=(ok,label)=>{if(!ok)throw Error('Escort / '+label)};
  const seed=_seed,muted=_muted,stepping=_inStep;
  const [a,b]=civilians,ally=allies[0],enemy=foes[0];
  const place=(t,x,z)=>{
    Object.assign(t,{x,z,active:true,yaw:0,think:0});rememberPose(t);
  };
  function start(floor=4,n=17){
    releaseButtons();_stepPressed.clear();_inStep=_muted=true;state='playing';_seed=n;
    reset();enter(floor);rescued=2;remaining=0;
    for(const t of foes)t.active=false;
    for(const c of civilians)c.bound=false;
    if(floor===4){
      for(const t of allies)t.active=false;
      place(player,-3,0);place(a,-3,-1.7);place(b,-1.8,1.46);
    }
  }
  function advance(ticks){
    for(let i=0;i<ticks;i++){
      score+=STEP;elapsed+=STEP;
      for(const c of civilians)updateAgent(c,STEP);
    }
  }
  // Run from the actual hostage spawns through both doorways, up the
  // switchback and on to the helicopter. No intervening regroup command.
  function hurry(n){
    start(3,n);
    Object.assign(player,{x:-10.3,z:8.4,yaw:.5});rememberPose(player);resetSquad();
    const p=player;
    let atStairs,nearest=Infinity,maxSpeed=0,lag=0;
    for(let i=0;i<2400&&nextObjective()!==exit;i++){
      if(i%6===0){
        const stair=stairGuide(p),d=dist(p,exit),well=map.floors[level].up;
        const w=stair||(well&&d<.36?{x:well.x,z:12*well.dir}:plan.route(p,exit).find(q=>dist(p,q)>.22)||exit);
        p.yaw=angle(p,w);_held.clear();
        if(well||stair||d>2.2){_held.set('KeyW','w')}
      }
      const prior=level;
      update(STEP);
      if(level!==prior){
        check(level===4&&civilians.every(c=>c.queue!=null),'entered the stair queue');
        for(const t of foes)t.active=false;
        remaining=0;order=true;
        continue;
      }
      for(const c of civilians){
        maxSpeed=Math.max(maxSpeed,Math.hypot(c.x-c.previousX,c.z-c.previousZ)/STEP);
        if(c.queue==null)check(plan.pass(c.x,c.z,.267),'crossed solid scenery');
      }
      if(level===3){
        if(p.stair&&!atStairs)atStairs=Math.max(dist(a,exit),dist(b,exit));
        if(!p.stair)lag=Math.max(lag,dist(p,a),dist(p,b));
        nearest=Math.min(nearest,dist(a,b));
      }
    }
    check(atStairs<5.3&&lag<6.4,'fell behind');
    // Two pairs of shoulders fit side by side in .58 m.
    check(nearest>.6&&maxSpeed<7.8,'pair spacing and continuous movement');
    check(level===4&&order&&nextObjective()===exit&&civilians.every(c=>c.queue==null),'ready to board on hold');
    return {atStairs,nearest,maxSpeed};
  }
  try{
    start();
    player.peekX=.42;a.x+=.42;rightDown=true;
    advance(84);
    const clearance=Math.abs(a.x-player.x-player.peekX);
    check(clearance>.6&&a.guard,'leaned sight line');
    rightDown=false;player.peekX=0;
    const posts=civilians.map(c=>({x:c.x,z:c.z}));
    for(let i=0;i<24;i++){player.yaw+=Math.PI/12;advance(15)}
    check(civilians.every((c,i)=>dist(c,posts[i])<.08),'orbited a stationary operator');

    start();
    place(a,-4.6,-1.4);place(ally,-4.6,2);place(enemy,-4.6,-6);ally.target=enemy;
    check(!squadClearShot(ally,enemy),'initial blocked shot');
    advance(120);
    check(squadClearShot(ally,enemy)&&a.guard,'clear an allied firing lane');

    start();
    place(player,3.2,1.9);place(a,3.96,3.3);place(b,1.25,2.46);place(enemy,4.9,-2.8);
    enemy.target=player;
    check(plan.sees(enemy,a,1.42,1.48),'exposed beside roof air handler');
    advance(140);
    check(!plan.sees(enemy,a,1.42,1.48)&&a.guard,'shelter behind air handler');
    enemy.active=false;advance(190);
    check(!a.low&&a.guard,'recover after contact');

    // Run straight at the first civilian during contact. Neither the
    // alarm nor a hold order for the armed team should pin the pair.
    start();
    order=true;player.shock=1;
    _held.set('KeyW','w');
    let nearest=Infinity;
    for(let i=0;i<315;i++){
      update(STEP);
      nearest=Math.min(nearest,dist(player,a),dist(player,b));
    }
    check(player.z< -7.4&&nearest>.72,'clear the path');
    check(civilians.every(c=>dist(c,player)<5.4),'follow during a hold');

    const first=hurry(1),second=hurry(3);
    for(const n of [6,8])hurry(n);
    check(JSON.stringify(first)===JSON.stringify(hurry(1)),'stale state on restart');
    return {clearance,nearest,first,second};
  }finally{
    releaseButtons();reset();_seed=seed;_muted=muted;_inStep=stepping;state='over';
  }
};
