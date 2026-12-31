// One opponent and one firing lane. Run the same starts at each difficulty
// and measure actual projectiles, including the opening miss and burst delay.
window.checkDifficulty=()=>{
  const check=(ok,why)=>{if(!ok)throw Error('1v1 difficulty / '+why)};
  const before={...selection},dark=afterDark.value,seed=_seed,muted=_muted;
  const start=$('duel-difficulty'),change=$('pause-difficulty');
  const pick=(control,id)=>{
    control.value=id;control.dispatchEvent(new Event('change',{bubbles:true}));
    check(start.value===id&&change.value===id&&duelSkills[selection.difficulty]?.id===id,'sync '+id);
  };
  const rifles=[],bows=[];
  try{
    _muted=_inStep=true;
    releaseButtons();show('title');
    const click=s=>document.querySelector(s).click();
    click('[data-mode="6"]');
    check(!$('duel-control').hidden&&$('kit-open').hidden,'solo menu');
    check(Array.from(start.options,o=>o.text).join('|')==='Easy|Normal|Hard|Super Hard','levels');
    pick(start,'easy');click('[data-site="3"]');
    check(selection.site===METRO&&start.value==='easy','map keeps skill');
    click('[data-site="0"]');
    selection.area=2;setDeployment(false);
    _seed=71;reset();state='playing';
    const bot=allies[0];
    check(bot.duelSkill===duelSkills[0]&&bot.hp===player.hp&&bot.hp===100,'easy deploy');
    const gun=activeSpec(bot);
    const record=()=>JSON.stringify([score,battle.bout.round,player.x,player.z,player.hp,player.mag,
      bot.x,bot.z,bot.hp,bot.rounds,bot.cooldown,bot.shotAt,battle.ranking().map(s=>s.wins)]);
    show('paused');const prior=record();
    check(!$('pause-duel').hidden&&$('match-kit').hidden,'pause menu');
    pick(change,'super-hard');
    check(prior===record()&&bot.duelSkill===duelSkills[3]&&activeSpec(bot)===gun&&gun===activeSpec(player),'changed duel in place');
    state='playing';draw(STEP,1);
    check($('bout-end').textContent.includes('SUPER HARD'),'round card');
    bot.safeUntil=0;wound(bot,200,player);
    for(let i=0;i<550&&!battle.bout.round;i++){score+=STEP;elapsed+=STEP;battle.step(STEP)}
    check(battle.bout.round===1&&bot.duelSkill===duelSkills[3]&&bot.hp===100,'next round');
    const points=plan.scatter(1.4);
    let lane;
    for(const p of points){
      const q=points.find(q=>dist(p,q)>7&&dist(p,q)<8&&plan.sees(p,q,1.42,1.28)&&plan.clear(p,q,.32));
      if(q){lane=[p,q];break}
    }
    check(lane,'clear test lane');
    const [a,b]=lane,count=24;
    function trials(skill,primary){
      const spec=primaries[primary];
      let first=0,damage=0,kills=0,shots=0;
      for(let i=0;i<count;i++){
        _seed=781+i;reset();state='playing';
        check(bot.duelSkill===skill&&player.hp===100&&bot.hp===100&&activeSpec(bot)===activeSpec(player),'spawn fairness');
        // Keep the target still and the bot on its mark. Vary the initial
        // tracking phase. Leave sight, trigger, ballistics and damage live.
        score=elapsed=5+i*.43;
        equipPlayer(player,primary,0);
        Object.assign(bot,{x:a.x,z:a.z,yaw:angle(a,b),think:0,cooldown:0,moveTime:9,weapon:0,primary,rounds:spec.capacity});
        Object.assign(player,{x:b.x,z:b.z,yaw:angle(b,a)});
        rememberPose(player);rememberPose(bot);
        const begin=score;
        let shot=-1;
        // Compare a two-second rifle burst or the first fully drawn arrow.
        for(let n=0;n<(spec.arrow?420:240)&&player.hp>0;n++){
          const last=bot.shotAt,draw=bot.draw;
          if(spec.arrow&&shot>0&&score-last>.2)break;
          update(STEP);
          if(bot.shotAt!==last&&bot.shotAt>=begin){
            if(shot<0)shot=bot.shotAt-begin;
            else check(bot.shotAt-last+1e-6>=spec.interval,'gun speed');
            if(spec.arrow)check(draw===1&&shot>=BOW.pull&&bot.cooldown>=BOW.interval&&bot.quiver===BOW.capacity-1,'bow limits');
            shots++;
          }
        }
        check(shot>0,'first shot '+skill.id+' / '+i);
        first+=shot;damage+=100-player.hp;kills+=+(player.hp<=0);
      }
      return {id:skill.id,firstMS:Math.round(first*1000/count),damage:+(damage/count).toFixed(1),shots,kills};
    }
    for(const skill of duelSkills){
      show('title');pick(start,skill.id);
      const rifle=trials(skill,0),bow=trials(skill,BOW_SLOT),prev=rifles.at(-1);
      if(prev){
        check(rifle.firstMS<prev.firstMS&&rifle.damage>prev.damage,'rifle balance '+JSON.stringify([prev,rifle]));
        check(bow.firstMS<bows.at(-1).firstMS,'bow reaction');
      }
      rifles.push(rifle);bows.push(bow);
    }
    check(rifles[0].firstMS>2*rifles.at(-1).firstMS,'reaction range');
    check(bows[1].damage<bows[2].damage&&bows[2].damage<bows[3].damage,'bow accuracy '+JSON.stringify(bows));
    show('title');click('[data-mode="3"]');selection.area=0;reset();
    check($('duel-control').hidden&&!$('kit-open').hidden&&!allies.some(a=>a.duelSkill),'crossfire');
    show('paused');check($('pause-duel').hidden&&!$('match-kit').hidden,'crossfire pause');
    return {rifles,bows};
  }finally{
    Object.assign(selection,before);setDeployment(dark);_muted=muted;_inStep=false;
    releaseButtons();_seed=seed;reset();show('title');deploymentPanel.init();
  }
};
