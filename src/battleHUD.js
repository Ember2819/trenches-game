// Keep the centre of the lens free. A small strip anchors the next radio
// post to the lower edge. Tab adds the route around the nearest obstacle.
let lastPath=null,renew=0;
const DROP_HEAD='OPERATOR      UPLOADS    K    D';
const WON_HEAD='OPERATOR           WON   K    D';
function board(places=ranking()){
  const won=s=>mode===DUEL||mode===DEAD_DROP?String(mode===DUEL?s.wins:s.uploads).padStart(2)+'   ':'';
  return places.map((s,i)=>(i+1)+'  '+s.name.padEnd(16,' ')+'   '+won(s)+String(s.kills).padStart(2)+'   '+String(s.deaths).padStart(2)+(s.id===local()?'  ◂':'')).join('\n');
}
function hud(status){
  if(atSea())return coast.hud(status);
  if(onPass())return convoy.hud(status);
  const p=player;
  readout('location',locations[theatre].name.toUpperCase()+'   /   '+modes[mode].label.toUpperCase());
  const zone=$('zone'),bar=$('zone-line');
  zone.hidden=status;
  if(mode===DUEL)return boutHud(p,status);
  if(mode===DEAD_DROP)return drop.hud(p,status);
  if(isVersus()){
    const s=stats[local()],places=ranking(),top=places[0],at=places.indexOf(s)+1;
    const line=mode===GUN_RUN?activeSpec(p).name+'  /  '+(s.kills%2)+' OF 2':
      'RANK '+at+'  /  '+places.length;
    readout('zone-text',overtime?'OVERTIME':line);
    readout('zone-state',s.kills+' / '+target());
    bar.style.transform='scaleX('+Math.min(1,s.kills/target())+')';
    const leader=places[1]?.kills===top.kills?'TIED AT ':top.id===local()?'YOU LEAD WITH ':top.name.toUpperCase()+' LEADS WITH ';
    readout('objective','FIRST TO '+target()+'  /  '+leader+top.kills);
    zone.classList.toggle('alert',false);
    if(status){
      $('status').classList.add('ranking');
      $('stats').textContent='OPERATOR            K    D';
      $('route').textContent=board();
      $('team-health').textContent='HEALTH '+p.hp+'    /    DRESSINGS '+p.med;
    }
    return;
  }
  if(mode===ALONE){
    // No bar, no arrow, no count until it is asked for.
    zone.hidden=true;
    readout('objective',remaining+' LEFT');
    if(status){
      lan.status();
      $('stats').textContent='HEALTH '+p.hp+'   /   DRESSINGS '+p.med;
      $('route').textContent=remaining+' OF '+stalkers.total+' STILL ALIVE';
    }
    return;
  }
  const guarding=mode===HOLDOUT,site=here().toUpperCase(),pct=Math.round(progress*100);
  const insideZone=inside(p);
  let label,hint;
  if(guarding){
    label=delay?'WAVE '+(stage+1)+' IN '+Math.max(1,Math.ceil(delay-score))+'s':'WAVE '+stage+' / '+finalWave;
    hint=pressure?(occupying?'CONTESTED':'LOSING SIGNAL'):delay?'REGROUP':remaining+' HOSTILE'+(remaining===1?'':'S');
  }else{
    label=String.fromCharCode(65+stage)+'  /  '+site;
    hint=pressure&&occupying?'CONTESTED':occupying?'CAPTURING':pressure?'CLEAR POST':'CAPTURE';
  }
  if((!insideZone||!lastPath)&&(score>=renew||!lastPath||lastPath.site!==goal||renew-score>1)){
    const way=plan.route(p,goal).find(pt=>dist(pt,p)>.8)||goal;
    lastPath={site:goal,way};renew=score+.38;
  }
  const way=insideZone?goal:lastPath.way;
  const angleTo=wrap(p.yaw-angle(p,way));
  const clock=(Math.round(angleTo*6/Math.PI)+12)%12||12;
  readout('zone-text',label);
  readout('zone-state',guarding?pct+'%  /  '+hint:occupying||progress>0?hint+'  '+pct+'%':hint+'  '+Math.ceil(dist(p,goal))+' M');
  bar.style.transform='scaleX('+(pct*.01)+')';
  zone.classList.toggle('alert',pressure>0&&(guarding||occupying>0));
  readout('objective',(guarding?'DEFEND ':'TAKE ')+site+'  /  '+label+'  /  '+pct+'%');
  if(status){
    lan.status();
    $('stats').textContent='HEALTH '+p.hp+'   /   DRESSINGS '+p.med+'   /   SQUAD '+squad.filter(alive).length+'  '+(order?'HOLD':'FOLLOW');
    $('route').textContent=insideZone?hint+'   /   '+pct+'%':site+'  /  '+clock+" O'CLOCK  /  "+Math.ceil(dist(p,way))+' M TO NEXT TURN';
  }
}
function draw(p){
  if(atSea())return;
  if(onPass())return convoy.draw(p);
  const feed=$('combat-feed'),banner=$('respawn');
  if(!feed.hidden&&score>=feedUntil)feed.hidden=true;
  if(mode===DUEL)return drawBout();
  if(isVersus()){
    if(mode===DEAD_DROP)drop.draw(p);
    const wait=stats[local()].returnAt;
    banner.hidden=!(downTime>.7&&wait>0);
    if(!banner.hidden){
      const text='REDEPLOYING   /   '+Math.max(1,Math.ceil(wait-score))+(personalKit(mode)?'    ·    K  LOADOUT':'');
      if(banner.textContent!==text)banner.textContent=text;
    }
    return;
  }
  if(mode===ALONE){if(!$('bearing').hidden)$('bearing').hidden=true;return}
  relay.update(score,progress,pressure>0,mode===HOLDOUT||occupying>0);
  const pin=$('bearing');
  const hide=downTime>=0||inside(p)||p.ads>.66&&!statusOpen;
  if(pin.hidden!==hide)pin.hidden=hide;
  if(hide)return;
  const target=lastPath?.site===goal?lastPath.way:goal;
  const turn=wrap(p.yaw-angle(p,target));
  const angleTo=clamp(turn*180/Math.PI,-160,160);
  pin.style.transform='translate(-50%,-50%) rotate('+angleTo.toFixed(1)+'deg)';
}
function report(won){
  $('after-type').textContent=locations[theatre].name.toUpperCase()+'  /  '+modes[mode].label.toUpperCase();
  $('practice').hidden=true;$('floors').hidden=true;
  const right=$('end-team'),left=$('end-rescue');
  $('rank-result').hidden=!isVersus();
  $('route-result').hidden=isVersus();
  $('rank-head').textContent=mode===DUEL?WON_HEAD:mode===DEAD_DROP?DROP_HEAD:'OPERATOR            K    D';
  if(onPass())return convoy.report(won,left,right);
  if(atSea()){
    left.previousElementSibling.textContent='CREW  /  '+(civilians.length-1)+' REQUIRED';left.textContent=rescued+'/'+civilians.length;
    right.previousElementSibling.textContent='SQUAD';right.textContent=squad.filter(alive).length+'/'+crew;
    $('over-best').textContent=won&&!lan.live?($('over-best').textContent?'New best  ':'Fastest run  ')+formatScore(best):'';
    return;
  }
  if(isVersus()){
    const places=ranking(),me=stats[local()],rank=places.indexOf(me);
    const lines=board(places).split('\n'),rows=$('rank-rows');
    // Preserve plain text for names, including punctuation in callsigns.
    const mine=document.createElement('span');
    mine.className='own-place';mine.textContent=lines[rank];
    rows.replaceChildren();
    for(let i=0;i<lines.length;i++){
      if(i)rows.append('\n');
      rows.append(i===rank?mine:lines[i]);
    }
    left.previousElementSibling.textContent=mode===DEAD_DROP?'UPLOADS':'DEATHS';left.textContent=mode===DEAD_DROP?me.uploads:me.deaths;
    right.previousElementSibling.textContent='RANK';right.textContent=(rank+1)+' / '+places.length;
    const detail=$('over-best');
    if(mode===DEAD_DROP)detail.textContent=drop.recap();
    else if(mode===GUN_RUN)detail.textContent=ladder.map(spec=>spec.name).join(' → ');
    else if(mode===DUEL)detail.textContent='First to '+target()+' rounds  /  '+section.name+(bout.skill?'  /  '+bout.skill.name+' bot':'');
    else detail.textContent='First to '+target()+' eliminations';
  }else{
    if(mode===ALONE){
      left.previousElementSibling.textContent='LEFT';left.textContent=remaining+'/'+stalkers.total;
      right.previousElementSibling.textContent='HEALTH';right.textContent=player.hp;
      $('over-best').textContent=won&&!lan.live?($('over-best').textContent?'New best  ':'Fastest  ')+formatScore(best):'';
      return;
    }
    left.previousElementSibling.textContent=mode===HOLDOUT?'WAVES':'POSTS';
    left.textContent=mode===HOLDOUT?Math.max(0,stage-(!won&&!delay?1:0))+'/5':stage+'/3';
    right.previousElementSibling.textContent='SQUAD';right.textContent=squad.filter(alive).length+'/'+crew;
    $('over-best').textContent=won&&!lan.live?($('over-best').textContent?'New best  ':'Fastest run  ')+formatScore(best):
      mode===HOLDOUT?'Signal remaining  /  '+Math.round(progress*100)+'%':won?'All transmitters online.':'Last objective  /  '+here();
  }
}
