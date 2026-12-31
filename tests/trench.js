// Ashline at close quarters: how fast people move, the rifle butt, what
// blood does to the lens, and a whole night alone against twelve of them.
window.checkTrench=()=>{
  const save={...selection},muted=_muted,seed=_seed,dark=afterDark.value;
  const assert=(ok,label)=>{if(!ok)throw Error('Trench / '+label)};
  const release=()=>{leftDown=rightDown=false;_held.clear();_stepPressed.clear();_stepClicks.clear()};
  const tick=()=>{update(STEP);_stepPressed.clear();_stepClicks.clear()};
  function start(n,s=7){
    release();_seed=s;chooseOperation(n,ASHLINE);selection.primary=0;selection.bots=false;reset();state='playing';
  }
  const empty=()=>{for(const a of foes)a.active=false,a.hp=0};

  // The trenches are slower than the city, walking and running.
  function pace(site){
    release();_seed=7;chooseOperation(site?BREAKTHROUGH:RESCUE,site);reset();state='playing';
    for(const a of actors)a.active=false,a.hp=0;
    remaining=3;
    const top=[];
    for(const shift of [false,true]){
      let best=0;
      for(let i=0;i<150;i++){
        _held.set('KeyW','w');if(shift)_held.set('ShiftLeft','ShiftLeft');
        const {x,z}=player;tick();
        best=Math.max(best,Math.hypot(player.x-x,player.z-z)/STEP);
      }
      release();top.push(best);
      Object.assign(player,{x:map.floors[0].spawn[0],z:map.floors[0].spawn[1],vx:0,vz:0});
    }
    return top;
  }

  function melee(){
    start(BREAKTHROUGH);
    const a=foes[0];
    for(const b of actors)if(b!==a)b.active=false,b.hp=0;
    const meet=(d,turn=0)=>{
      Object.assign(player,{x:0,z:17.4,yaw:turn,pitch:0,vx:0,vz:0,strikeAt:-9,struck:true});
      Object.assign(a,{x:0,z:17.4-d,hp:100,active:true,death:0});
      rememberPose(player);rememberPose(a);
      swing(player);
      const early=a.hp;
      for(let i=0;i<30;i++){score+=STEP;if(!player.struck)swingStep(player)}
      assert(early===100,'the butt landed before it moved');
      return a.hp;
    };
    lens.blood.value=0;
    assert(meet(1.4)<=0,'rifle butt did not kill');
    const wet=lens.blood.value;
    assert(wet>.2,'nothing reached the lens');
    assert(meet(2.6)===100,'rifle butt reached too far');
    assert(meet(1.4,Math.PI)===100,'rifle butt landed behind');
    return +wet.toFixed(2);
  }

  // Shot at arm's length, then back on your feet with a clean lens.
  function respawn(){
    start(CROSSFIRE);
    lens.blood.value=1;wound(player,300,allies[0]);draw(.016,1);
    assert(!player.hp&&lens.blood.value>.8,'no blood while down');
    let n=0;
    while(!(player.hp>0)&&n++<900)tick();
    draw(.016,1);
    assert(player.hp===100&&lens.blood.value===0,'blood survived the respawn');
    return +(n*STEP).toFixed(1);
  }

  // Walk the cuts, look at whatever shows itself, and shoot it or not.
  // Half of the way is under the ground.
  const tour=[[7,16.5],[9,18.5],[12.1,15.6],[14.2,12.4],[16.5,8],[14.2,2.8],[8.6,2.6],[0,.2],[-8.6,-2.6],[-5.6,-7],[0,-9.86],[0,-16.4],[-7,-16.5],[-12.1,-15.6],[-16.5,-8],[-14.2,-2.8],[-12.7,2.4],[-10.8,7],[0,9.86],[0,17]];
  function night(s,armed){
    start(ALONE,s);
    assert(mode===ALONE&&isAshline()&&remaining===12&&squad.filter(a=>a.hp>0).length===1,'not alone');
    for(const a of foes)if(a.active&&a.hp>0)
      assert(dist(a,player)>=14.5&&!plan.sees(player,a,1.6,1.35),'someone waits in view of the start');
    const seen=new Map();
    let goal=0,path=[],age=0,scares=0,calm=true,first=0,close=99;
    for(let i=0;i<120*420&&state==='playing';i++){
      const p=player;
      let foe=null,best=16;
      for(const a of foes)if(a.active&&a.hp>0&&!a.death){
        const d=dist(p,a);
        if(d<best&&plan.sees(p,a,headHeight(p),chest(a))){best=d;foe=a}
      }
      if(foe){first||=score;close=Math.min(close,best);if(!seen.has(foe))seen.set(foe,score)}
      for(const a of [...seen.keys()])if(!(a.hp>0))seen.delete(a);
      release();
      if(foe&&armed){
        const turn=wrap(angle(p,foe)-p.yaw);
        p.yaw+=clamp(turn,-.045,.045);
        p.pitch=damp(p.pitch,Math.atan2(chest(foe)-headHeight(p),best),12,STEP);
        if(score-seen.get(foe)>.5&&Math.abs(turn)<.09&&p.mag)leftDown=i%14<7;
        if(best<1.7&&!p.mag)_stepPressed.add('g');
      }else{
        if(!path.length||age>4){
          let [x,z]=tour[goal%tour.length];
          if(dist(p,{x,z})<1.2)[x,z]=tour[++goal%tour.length];
          path=plan.route(p,{x,z});age=0;
        }
        age+=STEP;
        while(path.length&&dist(p,path[0])<.4)path.shift();
        if(path[0]){
          const turn=wrap(angle(p,path[0])-p.yaw);
          p.yaw+=clamp(turn,-.03,.03);
          if(Math.abs(turn)<.5&&i%900>160)_held.set('KeyW','w');
        }
      }
      if(p.reload<0&&p.mag<8&&!foe)_stepPressed.add('r');
      if(p.hp<50&&!foe)_held.set('KeyH','h');
      if(p.fear>.98&&calm){scares++;calm=false}else if(p.fear<.8)calm=true;
      tick();
      assert(foes.every(a=>!a.active||Number.isFinite(a.x+a.z+a.yaw)),'lost somebody');
    }
    release();
    return {state,left:remaining,time:Math.round(score),first:+first.toFixed(1),close:+close.toFixed(1),scares,hp:Math.max(0,Math.round(player.hp))};
  }
  try{
    _muted=_inStep=true;
    const trench=pace(ASHLINE),city=pace(DISTRICT);
    assert(trench[1]>3.3&&trench[1]<3.6&&trench[0]<2.7&&trench[0]>2.2,'pace in the trenches '+trench);
    assert(city[1]>3.9&&city[1]<4.3&&city[0]<3.2&&city[0]>2.8,'pace in the city '+city);
    const wet=melee(),back=respawn();
    const nights=[night(3,true),night(9,true),night(21,false)];
    assert(nights.some(n=>n.state==='won'&&!n.left),'nobody walked out '+JSON.stringify(nights));
    assert(nights[2].state==='over','twelve of them could not finish a man who never fired');
    assert(nights.every(n=>n.first>4&&n.close<4&&n.scares),'no surprises '+JSON.stringify(nights));
    assert(!/scream|gurgle|dread/.test(Object.keys(clips).join()),'voices are back');
    return {pace:[...trench,...city].map(v=>+v.toFixed(2)),wet,back,nights};
  }finally{
    release();Object.assign(selection,save);_seed=seed;_muted=muted;_inStep=false;
    setDeployment(dark);reset();show('title');deploymentPanel.init();
  }
};
