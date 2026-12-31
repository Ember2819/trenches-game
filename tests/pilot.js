// Inserted into a disposable HTML copy by the regression runner. Drive the
// same input and simulation as a player with precise aiming and map knowledge.
let pilotTicks=0,focusTarget,aimTime=0,bandage=false;
function drive(){
  if(pilotTicks++%6!==0)return;
  const p=player;
  const targets=foes.filter(a=>a.active&&a.hp).sort((a,b)=>dist(p,a)-dist(p,b));
  // A desk can hide the chest while the shoulders remain visible. Check
  // the higher line from the same muzzle height before walking into view.
  const chestOpen=a=>plan.sees(p,a,p.y+1.43,chest(a));
  const seen=a=>chestOpen(a)||plan.sees(p,a,p.y+1.40,chest(a)+.20);
  const visible=!p.stair&&(focusTarget?.hp&&targets.includes(focusTarget)&&seen(focusTarget)?focusTarget:targets.find(seen));
  if(focusTarget!==visible){aimTime=0;focusTarget=visible}
  aimTime+=.05;
  const goal=visible||targets[0]||civilians.find(a=>a.active&&a.bound)||exit;
  const well=map.floors[level].up;
  const climb=stairGuide(p)||(goal===exit&&well&&dist(p,exit)<.36?{x:well.x,z:well.dir*12}:null);
  const w=climb||plan.route(p,goal).find(w=>dist(w,p)>.22)||goal;
  _held.clear();leftDown=rightDown=false;
  if(visible&&!bandage){
    const height=chest(visible)+(chestOpen(visible)?.07:.24);
    p.yaw=angle(p,visible)-p.drift;p.pitch=Math.atan2(height-1.46-p.y,dist(p,visible))-p.recoil;
    // Keep some room to finish a reload when a defender closes in.
    if(p.reload>=0&&dist(p,visible)<7.5)_held.set('KeyS','s');
    else if(aimTime>1.15&&p.reload<0&&dist(p,visible)>1.2)_held.set('KeyW','w');
    rightDown=true;leftDown=aimTime>.41;
  }else{
    p.yaw=angle(p,w);p.pitch=-.05;
    if(climb||!task&&dist(p,goal)>(goal===exit&&level===4?2.2:.36))_held.set('KeyW','w');
  }
  if(p.med&&p.hp<54&&!visible&&p.reload<0)bandage=true;
  if(bandage){
    _held.set('KeyH','h');
    if((visible&&aimTime>.5)||p.hp>=54||!p.med)bandage=false;
  }
  if(!bandage&&(p.mag===0||!visible&&p.mag<9)&&p.reload<0)_stepPressed.add('r');
  // Finish a tactical reload behind cover. Avoid walking into
  // the next room halfway through a swap.
  if(!visible&&!p.stair&&(p.reload>=0||_stepPressed.has('r')))_held.delete('KeyW');
  if(task)_held.set('KeyE','e');
}
window.inspectGame=src=>eval(src);
window.samples=[];
let last,lastRefresh;
window.runFast=(seed,limit=42000)=>{
  _seed=seed;reset();state='playing';_muted=true;
  _inStep=true;_held.clear();_stepPressed.clear();
  pilotTicks=aimTime=0;focusTarget=null;bandage=false;
  const route=[];
  while(pilotTicks<limit&&state==='playing'){
    if(route.at(-1)!==level)route.push(level);
    drive();update(STEP);_stepPressed.clear();_stepClicks.clear();
  }
  _held.clear();leftDown=rightDown=_inStep=false;
  return {seed,state,route,hp:player.hp,shots,kills,rescued,seconds:Math.round(score)};
};
renderer.setAnimationLoop(stamp=>{
  const now=performance.now(),live=state==='playing';
  if(live&&last)samples.push([now-last,level,target.viewport.w,renderer.info.render.calls,renderer.info.render.triangles,score,stamp-lastRefresh]);
  last=live?now:0;
  lastRefresh=stamp;
  frame(stamp);
});
