// Look away from a person in the street. The guard should turn only
// after audible contact and should still need to see the person to fire.
window.checkHearing=()=>{
  const before={state,seed:_seed,step:_inStep,muted:_muted,night:afterDark.value};
  function expect(ok,why){if(!ok)throw Error('Hearing / '+why)}
  function trial(act,z,shouldHear){
    state='playing';releaseButtons();_stepPressed.clear();_muted=true;_seed=29;_inStep=true;reset();
    for(const a of actors)a.active=false;
    const p=player,g=foes[0],crouch=act==='crouch';
    Object.assign(g,{x:0,z,yaw:0,active:true,origin:{x:0,z},cooldown:12,think:0});
    resetDefenders();
    Object.assign(g,{yaw:0,path:[],lookYaw:0});
    Object.assign(g.defense,{settled:true,post:{x:0,z},watch:{x:0,z:z-1},alternate:null});
    Object.assign(p,{x:0,z:22,yaw:0,y:0,step:0,phase:Math.PI-.04,duck:crouch,crouch:+crouch,vx:0,vz:0});
    expect(plan.fits(g.x,g.z,0,.29,1.75)&&plan.sees(g,p,1.35,.79),'street setup');
    if(act==='jump')_stepPressed.add('Space');
    else _held.set('KeyW','w');
    let heard,turned,spotted;
    for(let i=0;i<252;i++){
      if(i===8)releaseButtons();
      elapsed+=STEP;score+=STEP;rememberPose(p);updatePlayer(STEP);_stepPressed.clear();
      if(!heard&&g.defense.turnUntil){
        heard=elapsed;
        expect(!g.target&&!g.last&&!g.alert&&!g.path.length,'sound reports a target');
        if(act==='jump')expect(heard>.62,'midair contact');
      }
      updateAgent(g,STEP);
      if(!turned&&Math.abs(g.yaw)>.25)turned=elapsed;
      if(!spotted&&g.target)spotted=elapsed;
    }
    if(!shouldHear){expect(!heard&&!turned&&!spotted,'unexpected '+act+' response');return}
    expect(heard>0&&turned-heard>.13&&spotted>turned,act+' reaction sequence');
    return Math.round((turned-heard)*1000);
  }
  try{
    setDeployment(false);
    trial('crouch',18.1,false);
    trial('walk',15,false);
    const walk=trial('walk',18.1,true),landing=trial('jump',18.1,true);
    reset();enter(1);
    for(const a of actors)a.active=false;
    const g=foes[0],p=player,d=wardDoors.leaves[0];
    Object.assign(g,{active:true,x:5.85,z:-.51,origin:{x:5.85,z:-.51},path:[]});
    Object.assign(p,{x:3.685,z:-.51,yaw:-Math.PI/2,y:0,crouch:0,peekX:0,peekZ:0});
    resetDefenders();
    expect(!plan.sees(g,p)&&!g.defense.turnUntil,'threshold setup');
    wardDoors.step(STEP);wardDoors.push(p,p.x+.04,p.z,.266);
    expect(d.a!==0&&g.defense.turnUntil>elapsed&&!g.target,'nearby panel');
    const yaw=g.defense.listenYaw;
    p.x=-8;p.z=-10;elapsed+=.69;
    defenderThink(g,null);
    expect(g.lookYaw===yaw&&!g.target&&!g.last,'tracking unseen movement');
    return {turnDelayMs:{walk,landing}};
  }finally{
    releaseButtons();_stepPressed.clear();setDeployment(before.night);reset();
    state=before.state;_seed=before.seed;_muted=before.muted;_inStep=before.step;
  }
};
