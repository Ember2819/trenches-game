// Run in the same disposable game as checkMechanics. Keep the collision
// plan, controller, agent clock and weapon logic, isolate the friendly team.
window.checkSquad=()=>{
  function check(ok,label){if(!ok)throw Error('Squad '+label)}
  function start(floor=0){
    _seed=17;state='playing';_muted=_inStep=true;
    releaseButtons();_stepPressed.clear();reset();
    if(floor)enter(floor);
    for(const a of foes)a.active=false;
  }
  function advance(ticks,observe){
    for(let i=0;i<ticks;i++){
      update(STEP);_stepPressed.clear();_stepClicks.clear();
      if(observe)observe();
    }
  }
  const places=()=>allies.map(a=>({x:a.x,z:a.z}));
  const stayed=posts=>allies.every((a,i)=>dist(a,posts[i])<.08);
  const leads=allies.slice(0,2),support=allies.slice(2);
  start();
  const initial=places();
  for(let n=0;n<24;n++){player.yaw=Math.PI*n/12;advance(20)}
  check(stayed(initial),'camera sweep moved posts');

  // Walk up to the breach and stop short. Both shoulders should clear in
  // sequence before the support pair leave the street.
  start();
  const crossed=[];
  let nearest=Infinity;
  function observe(){
    for(const a of allies){
      if(a.z<12.9&&crossed[a.i]==null)crossed[a.i]=elapsed;
      nearest=Math.min(nearest,dist(player,a));
      check(plan.pass(a.x,a.z,.267),'crossed solid geometry');
    }
  }
  _held.set('KeyW','w');advance(256,observe);_held.clear();advance(360,observe);
  check(crossed.length===2&&Math.abs(crossed[0]-crossed[1])>.25,'entry interval');
  check(leads.every(a=>a.z<12)&&leads[0].x*leads[1].x<0,'split inside');
  check(support.every(a=>a.z>player.z)&&nearest>.83,'cover the approach');
  const posts=places();advance(240);
  check(stayed(posts)&&allies.every(a=>a.guard),'settle after entry');

  // A short peek shouldn't pull either rear guard off a settled doorway.
  // When the player commits through the opening they should follow again.
  rightDown=true;advance(36);
  for(const key of ['a','d','a','d']){
    _held.set(key,key);
    advance(34,()=>check(stayed(posts),'abandoned cover during a peek'));
    _held.clear();
  }
  _held.set('KeyW','w');advance(125);_held.clear();
  check(support.every(a=>a.z<posts[a.i].z-.45),'support followed the advance');

  // The player takes the inside shoulder beside debris in the medical wing.
  // The lead used to pace between the wall and the player indefinitely.
  start();enter(1);
  for(const a of foes)a.active=false;
  player.yaw=angle(player,{x:11.77,z:-2.14});
  _held.set('KeyW','w');advance(282);_held.clear();
  player.yaw=0;advance(300);
  const inside=places();
  check(leads.every(a=>a.z> -3.22&&dist(a,player)>.9)&&
    (leads[0].x-player.x)*(leads[1].x-player.x)<0,'cover both sides inside');
  advance(240,()=>check(stayed(inside)&&allies.every(a=>a.guard),'paced beside the debris'));

  // Suppress the right side of the reception doorway. Only the opposite
  // lead should go through until the gun lifts. The rest keep their sectors.
  start();
  Object.assign(player,{x:2.63,z:2.55});
  const stack=[[.99,1.4],[3.31,1.4],[1.19,4],[3.11,4]];
  for(const [i,[x,z]] of stack.entries())Object.assign(allies[i],{x,z});
  resetSquad();
  _held.set('KeyW','w');advance(111);_held.clear();
  leftDown=rightDown=true;
  advance(220,()=>{
    for(const a of leads)if(a.z<player.z){
      const lane=dist(player,a)*Math.sin(player.yaw-angle(player,a));
      check(Math.abs(lane)>.4,'crossed a burst in the doorway');
    }
  });
  check(leads[0].z< -2&&leads[1].z> -2,'one lead covered the burst');
  leftDown=false;advance(300);
  check(leads.every(a=>a.z< -2&&a.guard),'resume the entry after fire lifts');

  function stage(floor,yaw,positions){
    start(floor);
    for(const [i,[x,z]] of positions.entries())Object.assign(squad[i],{x,z,yaw});
    resetSquad();
  }
  // Interrupt the first lead on approach. His partner can take point,
  // but if both are empty the interval starts when they can move again.
  const breach=[[0,15.7],[-1.38,14.5],[1.38,14.9],[-1.1,17.4],[1.1,17.4]];
  const change=a=>Object.assign(a,{rounds:0,reload:0});
  for(const both of [false,true]){
    stage(0,0,breach);
    check(squadCommand({x:0,z:9}),'mark the breach');
    advance(15);
    const loading=both?leads:[leads[0]],times=[];
    loading.forEach(change);
    function trackEntry(){
      for(const a of leads){
        if(a.reload>=0)check(!a.rounds&&a.z>13,'entered during a change');
        if(a.z<12.9&&times[a.i]==null)times[a.i]=elapsed;
      }
    }
    advance(130,trackEntry);
    check(loading.every(a=>a.guard&&a.crouch>.8),'wait low outside');
    check(both||leads[1].z<12.9,'ready partner took point');
    advance(465,trackEntry);
    check(Math.abs(times[0]-times[1])>.25&&leads.every(a=>a.rounds===24&&a.guard&&a.z<12)&&
      support.every(a=>a.z>player.z),'resume in sequence with rear cover');
  }

  // Already in the opening, finish the step instead of stopping in it.
  stage(0,0,breach);
  squadCommand({x:0,z:9});advance(50);
  check(Math.abs(leads[0].z-13)<.4,'reached the jamb');
  change(leads[0]);advance(120);
  check(leads[0].reload>=0&&leads[0].z<12,'clear the jamb while reloading');

  // A hold still fixes the posts, including the rear pair.
  start();
  const heldReload=places();
  change(support[0]);_stepPressed.add('v');advance(120);
  check(order&&stayed(heldReload)&&support[0].crouch>.8,'reload low on hold');

  // Stand on the right of the narrow reception doors. The second man
  // should cover from outside, then go behind us on an explicit order.
  for(const mark of [false,true]){
    stage(0,0,[[-2.22,2],[-3.4,.86],[-1.48,.86],[-3.4,2.15],[-1.48,3.14]]);
    _held.set('KeyW','w');advance(97);_held.clear();rightDown=true;
    if(mark){cameraPose(player);_stepClicks.add(1);leftDown=true}
    let behind=false;
    advance(510,()=>{
      for(const a of allies)check(plan.pass(a.x,a.z,.267)&&dist(player,a)>.6,'squeezed through hinge or player');
      if(elapsed>2.6)leftDown=false;
      if(mark&&score-player.shotAt<.32)for(const a of leads){
        if(a.z<player.z)check(Math.abs(a.x-player.x)>.4,'marked pair crossed a burst');
      }
      if(leads[1].z>player.z+.6&&leads[1].x<player.x)behind=true;
    });
    check(leads[0].z< -3&&support.every(a=>a.z>player.z),'one through, rear pair cover');
    check(mark?behind&&shots>0&&leads[1].z< -3:leads[1].z> -2,'respect occupied shoulder');
    const settled=places();
    advance(90,()=>check(stayed(settled)&&allies.every(a=>a.guard),'paced around hinge'));
  }

  // The outside team can itself block the second lead's path behind
  // the player. Check the opposite hinge, then a tighter angled turn
  // around the player with the weapon already shouldered.
  for(const aimed of [false,true]){
    if(aimed)stage(1,Math.PI/2,[[8,-.24],[6.86,.26],[6.86,-1.34],[9.14,-.06],[9.14,-1.34]]);
    else stage(0,Math.PI,[[1.72,-6],[2.9,-4.86],[1.3,-4.86],[2.9,-7.14],[.98,-7.14]]);
    rightDown=aimed;
    _held.set('KeyW','w');advance(aimed?167:97);_held.clear();
    rightDown=true;cameraPose(player);_stepClicks.add(1);
    advance(576,()=>{
      for(const a of allies){
        check(dist(a,player)>.51,'turned through operator');
        for(const b of allies)if(a.i>b.i)check(dist(a,b)>.51,'overlap on entry');
      }
    });
    const inside=a=>aimed?a.x<4.4:a.z> -2;
    check(leads.every(a=>inside(a)&&a.guard),'second lead stayed outside');
    check(support.every(a=>!inside(a)),'lost rear coverage on a mark');
  }

  // A hit on a closed panel pulls the mark back inside the
  // minimum range for a move on open ground.
  stage(1,Math.PI/2,[[8,-.94],[6.86,.24],[6.86,-1.68],[9.14,-.08],[9.14,-1.68]]);
  _held.set('KeyW','w');advance(97);_held.clear();
  player.pitch=-.26;cameraPose(player);_stepClicks.add(1);advance(540);
  check(leads.every(a=>a.x<3.6&&a.guard)&&support.every(a=>a.x>4),'through the double doors');

  // Stop against the side of the desk after passing through the east
  // doors. The player fits a little closer to cover than a squad post.
  stage(0,Math.PI/2,[[9,5],[7.86,5.96],[7.86,4.04],[10.14,5.96],[10.14,4.04]]);
  const waiting=places();
  _stepPressed.add('v');rightDown=true;_held.set('KeyW','w');advance(600);_held.clear();
  check(order&&stayed(waiting)&&!plan.pass(player.x,player.z,.25),'held across the threshold');
  _stepPressed.add('v');advance(540);
  check(!order&&allies.every(a=>a.guard&&dist(a,player)<4.25),'regroup against cover');

  // The inside wall in residential leaves very little room to sidestep.
  // Keep the sight clear without pulling either lead back out of the room.
  stage(3,Math.PI,[[.92,1.37],[1.24,3.02],[-.04,2.51],[1.88,.23],[-.04,.23]]);
  rightDown=true;_held.set('KeyW','w');advance(181);_held.clear();advance(380);
  advance(180,()=>check(leads.every(a=>a.guard&&a.z>5.37&&Math.abs(a.x-player.x)>.55),
    'kept residential sight line'));

  // An order travels no farther than a short bound and releases by itself.
  start();
  const mark={x:0,z:-50};
  check(!squadCommand(player)&&squadCommand(mark),'mark a distant point');
  mark.x=100;
  advance(380);
  check(leads.every(a=>a.z<17.5&&dist(a,player)<6.6)&&support.every(a=>a.z>22),'bounded pair');
  advance(590);
  check(allies.every(a=>a.guard&&dist(a,player)<3.7),'automatic recall');
  const recalled=places();
  cameraPose(player);_stepClicks.add(1);advance(50);
  check(leads.some(a=>dist(a,recalled[a.i])>.5),'middle click dispatches lead');
  _stepPressed.add('v');advance(2);
  const held=places();
  check(order&&!squadCommand({x:0,z:14}),'hold takes priority');
  _held.set('KeyW','w');advance(300);_held.clear();
  check(stayed(held),'hold while leader walks');
  _stepPressed.add('v');advance(420);
  check(!order&&allies.every(a=>dist(player,a)<5),'regroup after hold');

  // Aiming at a stationary teammate should clear the lane once and settle.
  start();
  player.yaw=angle(player,leads[0]);rightDown=true;
  advance(150);
  const gap=dist(player,leads[0])*Math.abs(Math.sin(player.yaw-angle(player,leads[0])));
  check(gap>.57&&leads[0].guard,'move off sight line');
  const shifted=places();advance(240);
  check(stayed(shifted),'retain the clear sight line');

  // The automated last step to a captive should not drag the team
  // through the rescue or pull the rear guard away from the door.
  start();enter(3);remaining=0;
  for(const a of foes)a.active=false;
  Object.assign(player,{x:-10.39,z:7.57});
  player.yaw=angle(player,civilians[0]);
  const perimeter=[[-8.2,6.85],[-12.5,7.1],[-8.9,4.21],[-10.3,4.55]];
  for(const [i,[x,z]] of perimeter.entries())Object.assign(allies[i],{x,z});
  resetSquad();advance(12);
  const cover=places();
  _held.set('KeyE','e');advance(230);_held.clear();
  check(rescued===1&&stayed(cover),'hold the perimeter during release');

  // A survivor can take over the lead. Losing everyone leaves solo play.
  start();
  for(const a of allies.slice(0,3))a.hp=0;
  check(squadCommand({x:0,z:16}),'last operator accepts');
  advance(400);
  check(allies[3].z<18,'last operator advances');
  allies[3].hp=0;
  check(!squadCommand({x:0,z:16}),'empty squad declines');
  advance(30);check(state==='playing','solo play continues');

  // The shooter has a live sight picture. Someone steps into the line
  // between think ticks. No round may be spent until the lane clears.
  start();
  const [a,mate]=allies,b=foes[0];
  Object.assign(a,{x:0,z:20,yaw:0,target:b,think:.2,cooldown:0});
  Object.assign(b,{x:0,z:14,active:true});
  elapsed=3;
  const ammo=a.rounds;
  Object.assign(mate,{x:0,z:18});
  updateAgent(a,STEP);
  check(a.rounds===ammo&&!squadClearShot(a,b),'hold fire across teammate');
  mate.x=1.5;
  const c=civilians[0];
  Object.assign(c,{x:0,z:16,active:true,bound:true});
  check(!squadClearShot(a,b),'hostage in lane');
  c.active=false;
  Object.assign(player,{x:.67,z:17,peekX:-.48});
  check(!squadClearShot(a,b),'lean into lane');
  player.peekX=0;
  check(squadClearShot(a,b),'clear lane');
  updateAgent(a,STEP);
  check(a.rounds===ammo-1,'resume fire');
  reset();_inStep=false;state='over';
  return {crossed,nearest};
};
