// Clearing a later floor should let the player revisit any landing they
// actually reached. Stepping into a rehearsal must never set a record.
window.checkPractice=()=>{
  const prev=_seed,muted=_muted,original=best,screen=state;
  const test=(ok,name)=>{if(!ok)throw Error('After action / '+name)};
  const assignments=()=>foes.filter(a=>a.active).map(a=>[a.origin.x,a.origin.z,a.defense.tempo]).flat().join();
  const floorButtons=[...$('floors').children];
  try{
    _muted=true;_seed=1117;best=300;
    for(let i=0;i<5;i++){
      reset();state='playing';
      const posts=[assignments()];
      for(let j=1;j<=4;j++){
        for(let t=0;t<31*j;t++)random();
        enter(j);posts.push(assignments());
      }
      player.hp=0;player.attackYaw=-Math.PI/2;
      finish(false,'Test');
      test(!$('last-hit').hidden,'missing hit');
      floorButtons[i].click();
      test(logbook.selected()===i&&$('last-hit').hidden===(i!==4),'floor selection or hit from wrong floor');
      reset(i);state='playing';
      test(level===i&&practice,'selected entry');
      test(score===0&&player.hp===100&&player.mag===30&&player.med===2,'fresh equipment');
      test(!i||player.stair&&allies.every(a=>a.queue!=null),'arrive via stairs');
      if(i===4)test(rescued===2&&civilians.every(a=>a.active&&!a.bound&&a.queue>=4),'hostages on roof');
      if(i===3)test(civilians.every(a=>a.active&&a.bound),'hostages bound');
      for(let tick=0;tick<240;tick++)update(STEP);
      test(player.hp===100,'operator can orient before moving');
      test(posts[i]===assignments(),'different assignments from original mission');
      finish(true,'Practice');
      test(best===300&&$('last-hit').hidden,'record or old hit leaked into practice');
      test(floorButtons.every((b,n)=>b.disabled===(i!==n)),'only reached floors');
      reset(i);test(posts[i]===assignments(),'repeat assignment');
    }
    reset();test(!practice&&level===0,'normal deployment');
    return {entries:5,health:player.hp,best};
  }finally{
    best=original;_seed=prev;reset();_seed=prev;_muted=muted;show(screen);
  }
};
