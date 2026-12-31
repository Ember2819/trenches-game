function hud(status){
  const p=player,zone=$('zone'),g=sites[2],near=inside(p);
  const inTruck=stage===1||p.z>rear-.18&&p.z<rear+5.32&&Math.abs(p.x-truck)<1.42;
  const route=stage<2||inTruck?sites[0]:g;
  const wait=stage>=3&&!occupying,eta=Math.ceil((1-progress)*duration);
  const riding=stage===0;
  const oclock=to=>(Math.round(wrap(p.yaw-angle(p,to))*6/Math.PI)+12)%12||12;
  const final=stage===4&&near&&landing>.08&&!evacuation;
  const label=riding?(score<hit?'CONVOY 04':'CONTACT'):inTruck?'EXIT THE TRUCK':stage===2?'GREEN SMOKE':
    !near?(wait?'RETURN TO SMOKE':'REGROUP AT SMOKE'):final?"RAVEN 2  /  "+oclock(bird.root.position)+" O'CLOCK":'HOLD THE LZ';
  const detail=riding?(score<hit?'EN ROUTE':'BRACE'):inTruck&&stage<3?'REAR OPEN':stage===2?Math.ceil(dist(p,g))+' M':
    (wait?'PILOT HOLDING':pressure?'CONTACT':'ETA')+'   '+formatScore(eta);
  if(!riding&&(!way||wayAt<score||wasIn!==near)){
    way=inTruck?sites[0]:plan.route(p,route).find(q=>dist(q,p)>.93)||route;
    wayAt=score+.31;wasIn=near;
  }
  readout('location','BLACKPINE PASS    /    CONVOY AMBUSH');
  readout('zone-text',label);readout('zone-state',detail);
  readout('objective',label+'    /    '+detail);
  zone.hidden=status;
  zone.classList.toggle('alert',!!(pressure||wait||riding&&score>=hit));
  $('zone-line').style.transform='scaleX('+(riding?Math.min(1,score/release):stage===1?0:stage===2?
    clamp(1-dist(p,g)/dist(sites[0],g),0,1):progress)+')';
  if(!status)return;
  lan.status();
  $('stats').textContent='HEALTH '+p.hp+'   /   DRESSINGS '+p.med+'   /   SQUAD '+squad.filter(alive).length+'   '+(order?'HOLD':'FOLLOW');
  const clock=oclock(way||route);
  $('route').textContent=riding?'N  NIGHT VISION   /   L  LIGHT':
    near?'HELICOPTER  /  '+eta+' S   ·   '+remaining+' HOSTILE'+(remaining===1?'':'S'):
    (inTruck?'TAILGATE':'GREEN SMOKE')+'   /   '+clock+" O'CLOCK   /   "+Math.ceil(dist(p,way||route))+' M TO TURN';
}
function draw(p){
  const pin=$('bearing');
  pin.hidden=stage===0||evacuation>0||downTime>=0||inside(p)||p.ads>.66&&!statusOpen;
  if(pin.hidden)return;
  const to=way||(stage<2?sites[0]:sites[2]);
  const turn=wrap(p.yaw-angle(p,to));
  pin.style.transform='translate(-50%,-50%) rotate('+clamp(turn*180/Math.PI,-160,160).toFixed(1)+'deg)';
}
function report(won,left,right){
  left.previousElementSibling.textContent='LZ HELD';
  left.textContent=Math.round(progress*duration)+' / '+duration+' s';
  right.previousElementSibling.textContent='SQUAD';right.textContent=squad.filter(alive).length+'/'+crew;
  $('over-best').textContent=won&&!lan.live?($('over-best').textContent?'New best  ':'Fastest run  ')+formatScore(best):
    won?'Raven 2 airborne.':stage<2?'Convoy stopped':stage===2?'En route to the smoke':'Raven 2 was '+Math.ceil(duration*(1-progress))+' seconds out.';
}
