// 1v1. Nothing may leave a boarded-off section, on foot, over the top or down
// a barrel. Then the rules: one life, one gun for everybody, a new one each
// round, trades, the clock, and a bot that comes looking for you.
window.checkDuel=()=>{
  const seed=_seed,muted=_muted,before={...selection},dark=afterDark.value,prior=state;
  const check=(ok,why)=>{if(!ok)throw Error('1v1 / '+why)};
  const result={sections:0,walked:0,rounds:0,hunted:[]};
  function begin(n,s=7100+n){
    const at=sections[n],list=sectionsOf(at.site);
    chooseOperation(DUEL,at.site);selection.area=list.indexOf(n)+1;_seed=s;
    releaseButtons();reset();state='playing';
    draw(STEP,1);hud();
    check(section===at&&level===at.level&&mode===DUEL,at.name+' is not in play');
    return at;
  }
  const run=t=>{for(let i=0;i<Math.round(t/STEP)&&state==='playing';i++)update(STEP)};
  // Same clock and rules without anybody thinking or shooting.
  const wait=t=>{for(let i=0;i<Math.round(t/STEP)&&state==='playing';i++){score+=STEP;elapsed+=STEP;battle.step(STEP)}};
  const bot=()=>allies[0];
  try{
    _muted=_inStep=true;
    check(sectionsOf(DISTRICT).length===5&&sectionsOf(ASHLINE).length===4,'number of sections');
    check(sectionsOf(METRO).length===3&&sectionsOf(RIG).length===2,'new sections');
    for(let n=0;n<sections.length;n++){
      const s=begin(n),name=s.name,starts=s.starts.map(p=>plan.snap(point(p)));
      check(sections.every(o=>o.boards.visible===(o===s)),name+' shows the wrong boards');
      check(squad.filter(a=>a.hp>0).length===2&&!foes.some(a=>a.active)&&!civilians.some(a=>a.active),name+' is crowded');
      starts.forEach((p,i)=>{
        check(dist(p,point(s.starts[i]))<.7,name+' start '+i+' is blocked');
        for(const q of starts)if(q!==p){
          check(!plan.sees(p,q,1.6,1.3)&&dist(p,q)>6.5,name+' starts in sight '+i);
          const way=plan.route(p,q);
          check(way.length&&dist(way.at(-1),q)<.6,name+' starts are cut off');
        }
      });
      // Everything on this side of the boards, on the grid people walk.
      const ground=plan.scatter(.55),inside=(x,y,z)=>ground.some(p=>Math.hypot(p.x-x,p.z-z)<1)||
        ground.some(p=>Math.hypot(p.x-x,p.z-z)<2.4&&plan.trace(p.x,y+1.1,p.z,x-p.x,0,z-p.z,1)===1);
      const [w,e,f,b]=[Math.min(...ground.map(p=>p.x)),Math.max(...ground.map(p=>p.x)),Math.min(...ground.map(p=>p.z)),Math.max(...ground.map(p=>p.z))];
      const bounds=(x,z)=>x>w-1.3&&x<e+1.3&&z>f-1.3&&z<b+1.3;
      check(ground.length>45&&ground.length<900,name+' size '+ground.length);
      const heavy=ladder.reduce((a,b)=>a.pierce>b.pierce?a:b);
      for(const [cx,cz,long,axis,h] of s.gates){
        for(const y of [.12,.9,1.6,h-.12])for(const u of [-.42,0,.31])for(const side of [-1,1]){
          const x=cx+(axis==='x'?u*long:side*.34),z=cz+(axis==='x'?side*.34:u*long);
          const dx=axis==='x'?0:-side,dz=axis==='x'?-side:0,out={normal:new THREE.Vector3()};
          const d=plan.shot(x,y,z,dx,0,dz,3,false,out);
          check(d<.34,name+' boards let a shot through at '+[cx,cz,y]);
          for(const r of rounds)r.life=0;
          const r=launchKit(player,x,y,z,dx,0,dz,{...heavy,pellets:0});
          for(let i=0;i<12&&r.life>0;i++)advanceRounds(STEP);
          check(r.life<=0&&Math.hypot(r.x-x,r.z-z)<.5,name+' boards were shot through at '+[cx,cz,y]);
        }
        check(!plan.sees({x:cx+(axis==='x'?0:.5),z:cz+(axis==='x'?.5:0)},{x:cx-(axis==='x'?0:.5),z:cz-(axis==='x'?.5:0)},1.6,1.3),name+' boards can be seen through');
      }
      // Run and climb at every edge of it from all over.
      wait(4);
      const spots=plan.scatter(ground.length>200?2.2:1.2);
      for(const p of spots)for(let k=0;k<8;k++){
        resetOperatorPose(player);
        Object.assign(player,{x:p.x,z:p.z,y:0,yaw:k*Math.PI/4+.2,hp:100,mantle:null,sprint:+(k%4>0)});
        for(let i=0;i<150;i++){
          if(i%36===8)player.jumpBuffer=.12;
          stepPlayer(player,STEP,1,0);
        }
        result.walked++;
        check(bounds(player.x,player.z)&&inside(player.x,player.y,player.z)&&player.y<2.75&&(!player.ground||player.y<2.06),name+' was left from '+[p.x.toFixed(1),p.z.toFixed(1),k]+' to '+[player.x.toFixed(1),player.y.toFixed(1),player.z.toFixed(1)]);
      }
      result.sections++;
    }
    // One whole match against a bot that never fires.
    begin(5);
    const guns=[],spots=[];
    const strikeDown=(a,by)=>{a.safeUntil=0;wound(a,200,by)};
    for(let r=0,won=0;state==='playing';r++){
      const p=player,b=bot(),gun=activeSpec(p);
      check(battle.bout.round===r&&p.hp===100&&b.hp===100,'round '+r+' did not start fresh');
      check(gun===activeSpec(b)&&!guns.slice(-12).includes(gun)&&p.mag===gun.capacity,'round '+r+' gun');
      guns.push(gun);spots.push(section.starts.findIndex(q=>dist(p,point(q))<.9));
      check(r===0||spots[r]!==spots[r-1],'the corners did not change hands');
      // Feet and trigger wait for the count.
      const {x,z}=p;
      check(battle.held,'no countdown');
      stepPlayer(p,STEP,1,0);leftDown=true;p.cooldown=0;updatePlayer(STEP);
      check(Math.hypot(p.x-x,p.z-z)<.02&&p.mag===gun.capacity,'moved or fired before the count');
      wound(p,60,b);check(p.hp===100,'hurt before the count');
      draw(STEP,1);check(!$('bout').hidden,'no card');
      leftDown=false;wait(r?2.8:4);
      check(!battle.held,'still waiting');
      p.triggerGuard=false;p.swap=null;p.cooldown=0;
      if(r===1){
        // The knife is on the belt here too, and either key brings the gun back.
        const held=p.weapon,key=k=>{
          _stepPressed.add(k);
          for(let i=0;i<150;i++){score+=STEP;elapsed+=STEP;battle.step(STEP);updatePlayer(STEP);_stepPressed.clear()}
        };
        key('Digit3');check(p.knife===1&&!p.swap,'no knife in a 1v1');
        key('Digit1');check(!p.knife&&p.weapon===held&&!p.swap,'the wrong gun came back');
      }
      const wins=id=>battle.ranking().find(s=>s.id===id).wins,mine=()=>wins(0),his=()=>wins(1);
      if(r===2){
        // Both fall within a moment of each other.
        strikeDown(b,p);wait(.15);strikeDown(p,b);wait(.4);
        check(mine()===won,'a trade scored');
      }else if(r===3){
        // Nobody finds anybody. The healthier one takes it.
        wait(46);hud();draw(STEP,1);
        check(!$('bearing').hidden&&battle.clock<30,'no arrow late in the round');
        p.hp=70;wait(24);check(his()===1&&mine()===won&&battle.held,'time ran out for the wrong one');
      }else if(r===4){
        wait(70);check(battle.held&&mine()===won&&his()===1,'an even fight scored');
      }else{
        if(r===5){strikeDown(p,b);downTime=downTime<0?0:downTime}else strikeDown(b,p);
        wait(.4);
        if(r!==5)won++;
        check(mine()===won,'round '+r+' went to the wrong one');
      }
      wait(3.1);result.rounds++;
      if(won===7)check(state==='won'&&battle.winner===0,'seven rounds did not win it');
      check(r<14,'the match never ends');
    }
    check(new Set(guns.slice(0,ladder.length)).size===Math.min(ladder.length,guns.length),'a gun came round twice');
    check($('rank-rows').textContent.includes('◂')&&$('rank-head').textContent.includes('WON'),'final score');
    // A bot has to come and find somebody who hides.
    for(let n=0;n<sections.length;n++){
      const s=begin(n,8200+n);
      let t=0;
      const round=battle.bout.round;
      while(player.hp&&t<80&&battle.bout.round===round){run(1);t++}
      check(!player.hp,'nobody came in '+s.name+' within '+t);
      result.hunted.push(t);
    }
    chooseOperation(RESCUE,DISTRICT);reset();
    check(!section&&!sections.some(s=>s.boards.visible)&&plan===plans[0]&&remaining,'the full map is still boarded up');
    chooseOperation(CROSSFIRE,ASHLINE);reset();
    check(!section&&plan===plans[0]&&level===0,'crossfire is boarded up');
    return result;
  }finally{
    Object.assign(selection,before);_muted=muted;_inStep=false;_seed=seed;releaseButtons();
    setDeployment(dark);reset();state=prior;show('title');deploymentPanel.init();
  }
};
