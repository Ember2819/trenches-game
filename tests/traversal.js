// Replay movement with the game's key bindings and fixed timestep, without AI or drawing.
window.checkTraversal=()=>{
  const savedSeed=_seed,muted=_muted,stepping=_inStep,prior=state;
  let ticks=0,label;
  function check(ok,why){
    if(!ok)throw Error('Traversal / '+label+' / tick '+ticks+' / '+why);
  }
  function start(name,i,x,z,yaw=0,y=0){
    label=name;releaseButtons();_stepPressed.clear();_seed=2;
    reset();if(i)enter(i);
    Object.assign(player,{x,y,z,yaw,mag:29});
    rememberPose(player);
    check(plan.fits(x,z,y,.245,1.72),'blocked setup');
  }
  function drive(n,keys=[],press=[]){
    _held.clear();
    for(const key of keys)_held.set(key,key);
    for(const key of press)_stepPressed.add(key);
    for(let j=0;j<n;j++){
      const p=player;
      ticks++;score+=STEP;rememberPose(p);
      updatePlayer(STEP);_stepPressed.clear();
      check(plan.fits(p.x,p.z,p.y,.245,1.72-.48*p.crouch),'body intersects cover');
      if(p.stair)check(p.y>=floorY(p.x,p.z)-.01,'below ramp');
      if(Math.abs(p.lean)>.1){
        cameraPose(p);
        const c=camera.position;
        check(plan.trace(p.x,c.y,p.z,c.x-p.x,0,c.z-p.z,1)===1,'lean through wall');
      }
    }
  }
  _inStep=_muted=true;state='playing';
  try{
    // Just below the lip on ascent or descent. A reload prevents a mantle.
    for(const [name,i,x,z,yaw,reloading] of [
      ['barrier foot',0,3.9,18.865,0,true],
      ['gurney',1,8.5,2.51,0,false],
      ['gurney during reload',1,8.5,2.08,0,true],
      ['window sill',2,5.6,-12.25,0,false],
      ['sofa',3,-2.59,-1.4,0,true],
      ['parapet',4,0,12.25,Math.PI,false]
    ]){
      start(name,i,x,z,yaw);
      drive(180,['w'],reloading?['r','Space']:['Space']);
      const stop=player.z;
      drive(120,['s']);
      check(player.ground&&(player.z-stop)*Math.cos(yaw)>.6,'cannot back away');
    }
    // The sofa back overlaps the doorway by part of a boot. Asking to
    // stand under the lintel must still allow movement into the room.
    start('low doorway',3,-7.7,7.5);
    drive(105,['w'],['Space']);drive(55,['w'],['Space']);
    drive(10,['a'],['c']);drive(24,['w']);
    drive(80,[],['c']);drive(100,['w']);
    check(player.z<5,'wedged under lintel');

    for(const [x,z,climb] of [[-10.44,16.1,true],[-5.8,15.3,false],[6,15.3,false]]){
      start('shop front '+x,0,x,z);
      drive(102,['w'],climb?['Space']:[]);
      drive(138,['w'],climb?[]:['c']);
      cameraPose(player);
      const c=camera.position;
      check(c.z>14.015||c.y>1.08,'lens inside sill');
      check(!climb||player.z-.245>=14.365||player.y+1.72<=2.997,'body inside awning');
    }
    start('street boundary',0,-13.72,20,0,.32);
    drive(85,['q']);cameraPose(player);
    check(camera.position.x> -13.96,'lean outside map');

    for(let i=0;i<4;i++){
      const w=map.floors[i].up,yaw=w.dir>0?Math.PI:0;
      const ahead=['w'];
      start('locked flight '+i,i,w.x,8.18*w.dir,yaw);
      if(i===3){remaining=0;rescued=1}
      for(let n=0;n<2;n++)drive(90,ahead,['Space']);
      check(level===i&&!player.stair&&player.z*w.dir<8.69,'passed locked stairs');
      start('open flight '+i,i,w.x,8.18*w.dir,yaw);
      remaining=0;rescued=2;
      drive(16,ahead);drive(200,ahead,['Space']);
      check(player.stair&&player.z*w.dir>11.5,'missed landing');
      drive(99,[w.dir*w.side<0?'d':'a','q']);
      drive(230,['s','e']);
      check(level===i+1&&!player.stair&&player.ground&&player.y===0,'missed upper floor');
    }
    return {ticks};
  }finally{
    releaseButtons();_stepPressed.clear();reset();
    _seed=savedSeed;_muted=muted;_inStep=stepping;state=prior;
  }
};
