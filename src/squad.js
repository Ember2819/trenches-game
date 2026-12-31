// Two leads work the next opening. The support pair follow the actual route
// in, so a turn or a look over the shoulder doesn't spin four posts in place.
const {resetSquad,squadThink,squadCommand,squadClearShot,postReport,squadSafeShot}=(()=>{
  let anchor,track,trail,doors,entry,team,holding,contact,moveUntil,nextCheck;
  const pi=Math.PI,copy=a=>({x:a.x,z:a.z});
  const dot=(a,b,yaw)=>(a.x-b.x)*-Math.sin(yaw)-(a.z-b.z)*Math.cos(yaw);
  const across=(a,b,yaw)=>(a.x-b.x)*Math.cos(yaw)-(a.z-b.z)*Math.sin(yaw);
  const offset=(p,yaw,right,forward)=>({
    x:p.x+Math.cos(yaw)*right-Math.sin(yaw)*forward,
    z:p.z-Math.sin(yaw)*right-Math.cos(yaw)*forward
  });
  const live=a=>a.active&&a.hp>0;
  const available=a=>live(a)&&a.queue==null;
  function resetSquad(){
    team=allies.filter(a=>live(a)&&!a.human);
    const arriving=team.some(a=>a.queue!=null);
    const [x,z,yaw]=map.floors[level].spawn;
    anchor=arriving?{x,z,yaw}:{...copy(player),yaw:player.yaw};
    track=[anchor];trail={...copy(player),time:elapsed,moved:elapsed,speed:0,vx:0,vz:0};
    nextCheck=moveUntil=0;holding=false;entry=contact=null;
    // The blasted-out street entrance is the only opening without a lintel.
    doors=plan.boxes.filter(b=>Math.abs(b.y-2.51)<.01).map(b=>({
      x:(b.l+b.r)*.5,z:(b.f+b.b)*.5,yaw:b.r-b.l>b.b-b.f?0:pi*.5,swing:b.swing,visited:-100
    }));
    if(level===0&&theatre===DISTRICT)doors.push({x:0,z:13,yaw:0,visited:-100});
    for(const [role,a] of team.entries()){
      a.guard=true;a.pace=2.8;a.ready=.51;a.lookYaw=anchor.yaw;a.low=false;
      a.post=copy(a);a.flank=role%2?1:-1;
      a.watchAt=a.moveAgain=a.stepUntil=a.yieldAt=0;a.stepGoal=null;a.regroup=false;
    }
    if(arriving)assign();
  }

  // Finish crossing if the magazine runs out in the jamb.
  function committed(a){
    return !entry.point&&!a.guard&&dot(a,entry.door,entry.yaw)>-.42;
  }
  // If both leads are close, send the one opposite the player's shoulder.
  // The second holds outside until the first clears the jamb or gets pinned.
  function startEntry(door,yaw,marked=false){
    const pair=team.slice(0,2);
    const side=across(player,door,yaw);
    const nearSide=a=>Math.abs(side)>.25&&side*across(a,door,yaw)>0;
    const cost=a=>dist(a,door)+(nearSide(a) ? .94 : 0);
    const ready=pair.filter(a=>a.reload<0);
    const first=(ready.length?ready:pair).reduce((a,b)=>cost(b)<cost(a)?b:a);
    const split=pair.length<2||pair.some(a=>dot(a,door,yaw)>.45);
    entry={door,yaw,marked,first,split,start:elapsed,sent:elapsed,from:copy(player)};
    for(const a of pair){a.stepUntil=0;a.watchAt=0}
  }
  function doorway(){
    if(entry){
      const {door,yaw,marked,first,from}=entry;
      const depth=dot(player,door,yaw),age=elapsed-entry.start;
      const movedOn=depth>(marked ? .2 : 1.45)||Math.abs(across(player,door,yaw))>2.65;
      const recall=marked?age>5.6:!remaining||depth< -3.8;
      if(movedOn||recall||dot(player,from,yaw)<-1.25){
        door.visited=elapsed;entry=null;
      }else if(entry.split)return false;
      else if(!live(first)||dot(first,door,yaw)>.42||depth>-.4)entry.split=true;
      else if(first.reload>=0&&!committed(first)){
        // Let the ready partner go. If neither can, keep the interval
        // between them without extending the operator's mark.
        entry.sent=elapsed;
        const next=team.slice(0,2).find(a=>available(a)&&a.reload<0);
        if(!next)return false;
        entry.first=next;
      }else if(elapsed-entry.sent>(entry.point ? .68 : 1.35))entry.split=true;
      else return false;
      return true;
    }
    if(!remaining||trail.speed<.44)return false;
    let best=3.35,opening,yaw;
    for(const door of doors){
      const d=dist(player,door);
      if(elapsed-door.visited<5||d>=best)continue;
      const h=door.yaw+(Math.cos(anchor.yaw-door.yaw)<0?pi:0);
      if(Math.cos(h-anchor.yaw)<.74||Math.cos(h-player.yaw)<.57||
        dot(door,player,h)<.15||Math.abs(across(player,door,h))>1.24||
        -Math.sin(h)*trail.vx-Math.cos(h)*trail.vz<.39||!plan.clear(player,door,.25))continue;
      best=d;opening=door;yaw=h;
    }
    if(opening)startEntry(opening,yaw);
    return !!opening;
  }

  // A shoulder can brush a wall or step into a hinge's swing allowance.
  // Use nearby walking space for the formation, never the top of cover.
  function footing(recall){
    if(player.stair)return;
    if(plan.pass(player.x,player.z,.25))return player;
    if(recall&&player.ground&&player.y<.25){
      const p=plan.snap(copy(player));
      if(dist(player,p)<.57)return p;
    }
  }

  // A mark is a single short bound, never a path to a remote objective.
  // Snap to a visible opening, otherwise spread either side of the marked ray.
  function squadCommand(spot){
    const boarding=level===4&&landing>.72&&dist(player,exit)<7;
    if(order||boarding||
      !spot||!Number.isFinite(spot.x)||!Number.isFinite(spot.z)||
      !allies.some(available))return false;
    const origin=footing(true);
    if(!origin)return false;
    coordinate();
    if(!team.length)return false;
    const yaw=angle(player,spot),reach=Math.min(6,dist(player,spot));
    if(reach<.15)return false;
    // The view ray stops on a swinging panel. The mark is pulled back
    // from that surface, and the lintel may still be a leaf-width beyond.
    const hit=wardDoors.trace(player.x,1,player.z,-Math.sin(yaw),0,-Math.cos(yaw),reach+.7);
    const panel=hit<reach+.7&&hit>reach+.25;
    let door,d=4.55;
    for(const p of doors){
      const depth=dot(p,player,yaw);
      if(depth>.3&&depth<d&&(reach>=1.2&&depth<reach+.7||p.swing&&panel&&depth<hit+1.25)&&
        Math.abs(across(p,player,yaw))<1.1&&
        Math.abs(across(player,p,p.yaw))<2.3&&
        Math.abs(Math.cos(yaw-p.yaw))>.56&&plan.clear(origin,p,.25)){door=p;d=depth}
    }
    if(door)startEntry(door,door.yaw+(Math.cos(yaw-door.yaw)<0?pi:0),true);
    else{
      const distance=plan.trace(player.x,1,player.z,-Math.sin(yaw),0,-Math.cos(yaw),reach,.3);
      if(distance<1.2)return false;
      startEntry(offset(player,yaw,0,distance-.16),yaw,true);
      entry.point=true;
    }
    assign();
    for(const a of team)a.think=0;
    return true;
  }

  // Keep support at measured intervals on the player's recent route.
  function behind(distance){
    let last=anchor;
    for(const p of track){
      const d=dist(last,p);
      if(d>distance)return {...offset(last,angle(last,p),0,distance),yaw:angle(p,last)};
      distance-=d;last=p;
    }
    const p=offset(last,last.yaw,0,-distance);
    return plan.clear(last,p,.27)?{...p,yaw:last.yaw}:last;
  }
  // Give the operator space during a release. Once the floor is clear,
  // start covering on approach to a visible captive. A mark overrides it.
  function coveringRescue(){
    return level===3&&!entry&&(rescue.focus>0||!remaining&&civilians.some(c=>
      c.bound&&dist(c,player)<3.75&&plan.sees(player,c,chest(player),chest(c))));
  }
  // On a close mark the operator can occupy one of the two approaches.
  function occupied(a){
    return entry?.marked&&entry.door.swing&&dot(player,entry.door,entry.yaw)>-2.35&&
      across(player,entry.door,entry.yaw)*a.flank>.22;
  }
  function post(a,role,reserved,secure){
    const front=role<2,task=front&&entry;
    const wait=task&&!task.split&&a!==task.first;
    const center=task?task.door:front?anchor:behind(role===2?1.7:3.18);
    const yaw=task?task.yaw:center.yaw;
    let depth=front?(role===0?2.34:1.74):0;
    if(task)depth=wait?-1.07:a===task.first?2.36:1.93;
    const width=a.flank*(task?(wait?1.4:1.72):front?1.58:1.12);
    const clearOfCaptives=p=>!secure||civilians.every(c=>!c.bound||dist(c,p)>1.5);
    const fits=p=>dist(p,player)>1.06&&reserved.every(b=>dist(p,b)>1.02)&&
      clearOfCaptives(p)&&plan.pass(p.x,p.z,.34);
    if(onPass()&&battle.stage>=3&&!entry&&battle.convoy.inside(player)){
      // Cover the approaches from the sandbags. A mark or hold order
      // takes priority, and the operator can occupy any of these slots.
      const posts=map.floors[0].guardPosts;
      for(let i=0;i<posts.length;i++){
        const p=posts[(i+role)%posts.length];
        if(fits(p))return p;
      }
    }
    if(secure){
      const gap=dist(a,player);
      if(available(a)&&gap>1.24&&gap<(front?4.6:6.35)&&clearOfCaptives(a))return copy(a);
      if(front)depth=-.51;
    }
    // Keep a lane behind the operator for the second man. Rear guards
    // close enough to obstruct his turn take a short step back first.
    if(!front&&entry?.marked&&entry.door.swing&&available(a)&&
       dot(player,entry.door,entry.yaw)>-2.35&&Math.abs(across(player,entry.door,entry.yaw))>.22){
      const side=across(a,player,entry.yaw),along=dot(a,player,entry.yaw);
      if(Math.abs(side)<1.85&&along>-1.95&&along<0){
        for(const d of [-2.44,-2.16,-2.91]){
          const p=offset(player,entry.yaw,side,d);
          if(fits(p)&&plan.clear(a,p,.276))return p;
        }
      }
    }
    if(!front&&entry?.marked&&dist(player,entry.from)<.65&&available(a)&&fits(a))return copy(a);
    if(front&&!wait&&occupied(a)){
      // Turn around the end of the leaf to reach the far shoulder.
      // When the wall runs up to it, cover behind the first man.
      const gate=offset(center,yaw,a.flank*.53,1.49);
      for(const d of [depth+.45,depth]){
        const p=offset(center,yaw,a.flank*1.34,d);
        if(!inSights(p)&&fits(p)&&plan.clear(center,gate,.27)&&plan.clear(gate,p,.27))return p;
      }
      const p=offset(center,yaw,-a.flank*.49,.77);
      if(fits(p)&&plan.clear(center,p,.27))return p;
    }
    if(task?.point){
      // On an open mark, the second covers from the current position.
      // Shorten the bound along this bearing if the far shoulder is blocked.
      if(wait&&available(a)&&dist(a,player)<4&&fits(a))return copy(a);
      for(const d of [0,-.92,-1.82,-2.75]){
        for(const w of [1.56,1.04,.68]){
          const p=offset(center,yaw,a.flank*w,d);
          if(dot(p,task.from,yaw)>.64&&fits(p)&&plan.clear(center,p,.268))return p;
        }
      }
      if(available(a)&&fits(a))return copy(a);
      depth=0;
    }
    for(const [w,d] of [[1,1],[.72,1],[1,.65],[.54,.81],[.48,1.15],[.64,.45],[.35,.63],[1.24,.22],[.45,.24]]){
      const p=offset(center,yaw,width*w,depth*d);
      if(fits(p)&&plan.clear(center,p,.268))return p;
    }
    if(task&&!task.point&&!wait){
      // A wall can run right up to one side of the door.
      for(const [w,d] of [[.58,1.32],[.38,1.32],[.64,.57]]){
        const p=offset(center,yaw,a.flank*w,d);
        if(fits(p)&&plan.clear(center,p,.268))return p;
      }
    }
    if(!front&&fits(center))return center;
    if(!front&&available(a)&&dist(a,player)<3.8&&fits(a))return copy(a);
    // If a corner closes off a shoulder, try falling in behind the player.
    for(const d of [0,-1.34,-2.64,-3.85]){
      for(const w of [1.32,.74,0,-1.21]){
        const p=offset(anchor,anchor.yaw,a.flank*w,d);
        if(fits(p)&&plan.clear(anchor,p,.26))return p;
      }
    }
    if(available(a)&&dist(a,player)<4)return copy(a);
    return copy(anchor);
  }
  function assign(){
    const reserved=[],secure=coveringRescue();
    // After a reversal swap shoulders in place, without changing the pair.
    for(let i=0;i+1<team.length;i+=2){
      const a=team[i],b=team[i+1],yaw=i===0&&entry?entry.yaw:anchor.yaw;
      const gap=across(a,b,yaw);
      if(a.flank===b.flank||gap*a.flank<-.94){
        a.flank=gap<0?-1:1;b.flank=-a.flank;
      }
    }
    for(const [role,a] of team.entries()){
      a.post=post(a,role,reserved,secure);
      reserved.push(a.post);a.watchAt=0;
    }
  }
  function coordinate(){
    if(nextCheck>elapsed&&holding===order&&team.every(live))return;
    nextCheck=elapsed+.085;
    const dt=Math.max(.05,elapsed-trail.time);
    trail.vx=(player.x-trail.x)/dt;trail.vz=(player.z-trail.z)/dt;
    trail.speed=Math.hypot(trail.vx,trail.vz);
    if(trail.speed>.46)trail.moved=elapsed;
    trail.x=player.x;trail.z=player.z;trail.time=elapsed;
    let changed=holding!==order;
    if(changed){
      holding=order;entry=null;moveUntil=0;
      for(const a of team){a.watchAt=a.stepUntil=0}
    }
    if(!team.every(live)){team=team.filter(live);changed=true}
    if(holding||!team.length)return;
    if(player.stair)entry=null;
    // A vaulted obstacle or a flight of stairs isn't a walkable team post.
    const origin=footing(changed);
    if(!origin){trail.speed=0;return}
    const travel=dist(origin,anchor);
    if(travel>.6||changed||travel>.2&&team.some(a=>dist(a.post,player)<.92)){
      const heading=angle(anchor,origin);
      const facing=player.yaw+clamp(wrap(heading-player.yaw),-.84,.84)*.68;
      const yaw=travel>.2?anchor.yaw+clamp(wrap(facing-anchor.yaw),-.89,.89):anchor.yaw;
      anchor={...copy(origin),yaw};
      if(travel>2.5||travel>.52&&Math.cos(heading-track[0].yaw)<-.75)track=[];
      track.unshift(anchor);track.length=Math.min(12,track.length);
      changed=true;
    }
    if(doorway()||changed)assign();
    // Measure a peek from where the squad stopped. The last route sample
    // can already be half a stride behind the player.
    if(entry?.pause){
      if(dist(player,entry.pause)>.6)entry.pause=null;
    }else if(entry?.split&&trail.speed<.46&&team.every(a=>available(a)&&a.guard&&dist(a,a.post)<.74)){
      entry.pause=copy(player);
    }
  }

  // Each sector prefers an actual visible opening. With no opening, check
  // three rays in that sector and pick the longest usable line of sight.
  function watch(a,role){
    const side=a.flank,front=role<2;
    const yaw=entry?entry.yaw:anchor.yaw;
    if(entry&&front&&dot(a,entry.door,yaw)<-.3)return angle(a,entry.door);
    if(contact&&elapsed-contact.at<2.2&&front&&plan.sees(a,contact))return angle(a,contact);
    if(a.remember>2.6&&a.last)return angle(a,a.last);
    if(a.post?.guardYaw!=null&&!entry&&dist(a,a.post)<1.1)return a.post.guardYaw;
    const bias=front?(entry&&!entry.point ? .94 : .48):role===2?1.54:2.71;
    const base=yaw-side*bias;
    let best=0,look=base;
    for(const door of doors){
      const d=dist(a,door);
      if(d<1.1||d>10||door===entry?.door)continue;
      const heading=angle(a,door),delta=Math.abs(wrap(heading-base));
      const score=1.25-delta-.039*d-(elapsed-door.visited<7?.34:0);
      if(score>best&&delta<(role===1?.63:.89)&&plan.sees(a,door)){best=score;look=heading}
    }
    if(best)return look;
    for(const step of [0,-.54,.54]){
      const h=base+step;
      const range=plan.trace(a.x,1.4,a.z,-Math.sin(h),0,-Math.cos(h),10)-Math.abs(step)*1.3;
      if(range>best){best=range;look=h}
    }
    return look;
  }

  // Recheck on the actual firing tick too. Two operators can cross a lane
  // between decisions, and the player's shoulder can be clear of cover.
  function squadClearShot(a,b,from=a){
    const dx=b.x-from.x,dz=b.z-from.z,len=Math.hypot(dx,dz);
    function blocks(t){
      if(t===a||t!==player&&!available(t))return false;
      const x=t.x-from.x,z=t.z-from.z;
      const along=(dx*x+dz*z)/len;
      if(along<-.2||along>len+.2)return false;
      const side=(dx*z-dz*x)/len;
      const limit=.4+Math.min(.16,.019*along);
      if(Math.abs(side)<limit)return true;
      return t===player&&Math.abs(side+(dx*t.peekZ-dz*t.peekX)/len)<limit;
    }
    return len>.2&&!squad.some(blocks)&&!civilians.some(blocks);
  }
  // A burst wanders, and a miss goes on. Follow where the rounds are really
  // going, and a little way past the man they are meant for.
  function squadSafeShot(a,b){
    const from={x:a.x+(a.peekX||0),z:a.z+(a.peekZ||0)},x=b.x-from.x,z=b.z-from.z,d=Math.max(.3,Math.hypot(x,z));
    const s=a.driftX/1.25,dx=(x+s*z/d)/d,dz=(z-s*x/d)/d,l=Math.hypot(dx,dz);
    const past=d+plan.trace(b.x,1.3,b.z,dx/l,0,dz/l,4);
    return squadClearShot(a,b)&&squadClearShot(a,{x:from.x+dx*past,z:from.z+dz*past},from);
  }
  function lane(p){
    return across(p,player,player.yaw)-player.peekX*Math.cos(player.yaw)+player.peekZ*Math.sin(player.yaw);
  }
  function inSights(p){
    return dot(p,player,player.yaw)>.03&&Math.abs(lane(p))<.59&&plan.sees(player,p,player.y+1.42-.48*player.crouch);
  }
  // Stay on the near side of a raised sight. A mark can send the lead
  // across it, but wait for a break in fire even then. If already in the
  // muzzle line, keep going so the operator gets a clear shot again.
  function cutsFire(a,w){
    const firing=score-player.shotAt<.32;
    if(!firing&&(player.ads<.32||entry?.marked))return false;
    const side=lane(a),other=lane(w);
    if(side*other>=0)return firing&&inSights(w)&&!inSights(a);
    if(Math.abs(side)<.36&&inSights(a))return false;
    const t=side/(side-other);
    return inSights({x:mix(a.x,w.x,t),z:mix(a.z,w.z,t)});
  }
  function freeStep(a,p,radius=1){
    return dist(p,player)>radius&&plan.pass(p.x,p.z,.32)&&plan.clear(a,p,.267)&&
      !team.some(b=>b!==a&&available(b)&&dist(b,p)<.84);
  }
  // Give the camera and the muzzle priority, including during contact. A
  // committed step finishes even when it temporarily breaks line of sight.
  function yieldSpace(a){
    const yaw=player.yaw,side=Math.sign(lane(a))||a.flank;
    for(const s of [side,-side]){
      for(const [w,d] of [[1.02,0],[1.14,.65],[1.03,-.78],[.71,0],[.73,.64]]){
        const p=offset(a,yaw,s*w,d);
        if(!inSights(p)&&freeStep(a,p))return p;
      }
      // Between a hinge and a wall a short diagonal can clear the
      // muzzle on this side, before trying to cross to the other one.
      if(entry?.door.swing&&player.ads>.22&&inSights(a)&&dist(a,entry.door)<1.7){
        for(const d of [-.68,.68]){
          const p=offset(a,yaw,s*.25,d);
          if(!inSights(p)&&freeStep(a,p))return p;
        }
      }
    }
  }
  function firingPost(a,b,clear){
    const yaw=angle(a,b),side=Math.sign(across(a,player,yaw))||a.flank;
    if(clear&&!plan.sees(a,b,.84,chest(b)))return;
    for(const s of [side,-side]){
      for(const d of [.95,1.62]){
        const p=offset(a,yaw,s*d,.15);
        if(inSights(p)||dist(p,player)>5.5||!freeStep(a,p)||
          !plan.sees(p,b,1.42,chest(b))||!squadClearShot(a,b,p))continue;
        if(!clear||!plan.sees(p,b,.84,chest(b)))return p;
      }
    }
  }
  // Somebody has the range of this spot. Any other one nearby will do.
  function leaveLine(a,from){
    const yaw=angle(a,from);
    for(const d of [.95,1.6])for(const [s,back] of [[a.flank||1,.2],[-a.flank||-1,.2],[.7*(a.flank||1),-.8],[-.7*(a.flank||1),-.8],[0,-1]]){
      const p=offset(a,yaw,s*d,back*d);
      if(!plan.sees(from,p,1.44,1.18)&&!inSights(p)&&dist(p,player)<6&&freeStep(a,p))return p;
    }
  }
  function halt(a){
    a.path.length=0;a.guard=true;
  }

  // A stopped player may leave room for just one person to pass.
  // Allow a brief peek before changing the automatic entry.
  function tightEntry(a){
    return entry.door.swing&&trail.speed<.5&&
      (entry.marked||elapsed-trail.moved>.65&&(!contact||elapsed-contact.at>2.2))&&
      dot(a,entry.door,entry.yaw)<-.42&&dot(a.post,entry.door,entry.yaw)>0;
  }

  // Anticipate the next stride. Go round a stationary player and give way
  // to one walking through the door. Slow the second man in a tight file.
  function steer(a,entering){
    const w=a.path[0],length=dist(a,w),s=a.pace/Math.max(.1,length);
    const vx=(w.x-a.x)*s,vz=(w.z-a.z)*s;
    const x=a.x-player.x,z=a.z-player.z,dx=vx-trail.vx,dz=vz-trail.vz;
    const t=clamp(-(x*dx+z*dz)/(dx*dx+dz*dz+.01),0,Math.min(.4,1/s));
    const closest=Math.hypot(x+dx*t,z+dz*t);
    // Wait on our side if there isn't room to round the hinge.
    const jamb=entering&&elapsed>=a.stepUntil&&tightEntry(a);
    if(jamb&&t>0&&(closest<.55||closest<.83&&!plan.clear(a,w,.268))){
      if(entry.marked&&a===allies[0])entry.blocked=elapsed;
      halt(a);return;
    }
    if(!jamb&&closest<.83){
      // Once inside, cover from this side if the player blocks a return
      // to the post. Steering around them would push the lead forward again.
      if(entering&&!entry.point&&elapsed>=a.stepUntil&&trail.speed<.5&&
        dot(a,entry.door,entry.yaw)>.42&&dot(w,a,entry.yaw)<0&&dist(a,player)>.9&&!inSights(a)){
        a.post=copy(a);halt(a);return;
      }
      const yaw=trail.speed>.5?Math.atan2(-trail.vx,-trail.vz):entering?entry.yaw:angle(a,w);
      const ahead=dot(a,player,yaw),side=Math.sign(across(a,player,yaw))||a.flank;
      if(trail.speed>.5&&ahead<-.35)a.pace=Math.min(a.pace,.73*trail.speed);
      else{
        // Don't cut back across the operator to reach the opposite shoulder.
        for(const d of [1.07,.73,.59]){
          const p=offset(player,yaw,side*d,Math.max(-.34,ahead+.5));
          if(dist(a,p)>.18&&(!entering||dot(p,a,yaw)>.02)&&freeStep(a,p,entering?.57:.72)){
            a.path=[p];a.pace=Math.min(3.6,a.pace+.72);return;
          }
        }
        if(trail.speed<.5&&t>0&&closest<.64){halt(a);return}
        if(t>.1){a.pace=Math.min(a.pace,entering?2.3:1.55);return}
      }
    }
    const yaw=angle(a,w);
    for(const b of team){
      if(a===b||!available(b)||dist(a,b)>1.72)continue;
      const ahead=dot(b,a,yaw),side=across(a,b,yaw);
      if(ahead<.1||Math.abs(side)>.65||ahead>length+.5)continue;
      const next=b.path[0];
      if(next&&dot(next,b,yaw)>.55*dist(b,next))a.pace=Math.min(a.pace,Math.max(.85,b.pace+(ahead-1.04)*3));
      // Never let two walkers yield to each other at an intermediate turn.
      else if(ahead<.94&&a.path.length===1&&length<1.14&&b.guard&&dist(b,b.post)<.83){
        halt(a);return;
      }else{
        // Pass on the near side when a teammate is posted or coming the other way.
        const p=offset(b,yaw,(Math.sign(side)||a.flank)*.91,0);
        if(freeStep(a,p)&&!inSights(p)){
          a.path.unshift(p);return;
        }
      }
    }
  }
  // Follow the first man through the open side. Pass behind a stationary
  // operator before turning into the doorway, one clear leg at a time.
  function fileIn(a){
    const {door,yaw,split}=entry;
    if(!split||trail.speed>.5||!occupied(a)||dot(player,door,yaw)>-.45)return;
    const side=a.flank,gap=across(a,player,yaw)*side,ahead=dot(a,player,yaw);
    const gate=offset(door,yaw,-side*.5,.12);
    if(gap<-.48&&plan.clear(a,gate,.27))return gate;
    if(ahead>.46)return;
    const sameSide=gap>.48&&ahead>-.46;
    for(const d of [-.88,-.68]){
      const back=offset(player,yaw,side*(sameSide?.69:-.78),d);
      if(plan.clear(a,back,.268)&&dist(a,back)>.14)return back;
    }
  }
  function move(a,goal,entering,step){
    let cruise=false;
    // Don't drag posted support after every small shift of a raised sight.
    const peeking=entry?.pause&&player.ads>.32;
    if(!entering&&!step&&!peeking&&trail.speed>.46&&trail.speed<6&&!coveringRescue()){
      const p={x:goal.x+player.x-anchor.x+.32*trail.vx,z:goal.z+player.z-anchor.z+.32*trail.vz};
      if(dist(p,player)>1&&plan.pass(p.x,p.z,.33)&&plan.clear(goal,p,.27)){
        goal=p;cruise=true;
      }
    }
    const gap=dist(a,goal),distance=dist(a,player);
    // Leave a little slack once posted. A short side step and a doorway
    // need a tighter stop than an ordinary following position.
    const tolerance=step ? .19 : cruise ? .24 : entering ? .15 : a.guard ? .74 : .41;
    if(gap<tolerance){halt(a);return}
    // Keep the wide route when it's open. Only tuck in toward the jamb
    // when the direct path to that side of the room is blocked.
    const end=goal;
    const crossing=entering&&!entry.point&&!step&&dot(a,entry.door,entry.yaw)<-.17&&
      dot(goal,entry.door,entry.yaw)>0;
    const file=crossing&&fileIn(a);
    if(file)goal=file;
    else if(crossing&&!plan.clear(a,goal,.29)){
      const gate=offset(entry.door,entry.yaw,a.flank*.68,.17);
      if(plan.pass(gate.x,gate.z,.31)&&plan.clear(gate,goal,.27))goal=gate;
    }
    a.path=plan.clear(a,goal,.268)?[goal]:plan.route(a,goal);
    if(!a.path.length){halt(a);return}
    if(goal!==end&&!file)a.path.push(end);
    const speed=cruise?trail.speed+(gap-.32*trail.speed)*1.31:1.46+gap*.79;
    const pace=clamp(speed+.58*Math.max(0,distance-4),1.25,5.55);
    a.pace=step?2.55:Math.min(pace,a.guard?3.05:a.pace+1.28);
    // Finish a committed crossing briskly. The firing check below always
    // takes priority while someone is shooting.
    if(entering&&entry.marked&&entry.door.swing&&!step&&dot(a,entry.door,entry.yaw)<1.1&&
      Math.abs(lane(a))<.73&&dot(a,player,entry.yaw)>0)a.pace=Math.max(a.pace,4.55);
    a.guard=false;
    steer(a,entering);
    if(a.path.length&&cutsFire(a,a.path[0]))halt(a);
  }
  function squadThink(a,target){
    coordinate();
    const role=team.indexOf(a),front=role<2,distance=dist(a,player);
    const closeContact=target&&dist(a,target)<2.76;
    const entering=front&&entry,loading=a.reload>=0;
    if(target)contact={...copy(target),at:elapsed};
    const clear=!target||squadClearShot(a,target);
    if(!clear)a.cooldown=Math.max(a.cooldown,a.think+.01);
    if(distance>5.65)a.regroup=true;
    else if(distance<3.9||dist(a,a.post)<.52)a.regroup=false;

    // While one man improves his firing position the other covers. A lead
    // can keep moving on a distant threat instead of pinning the whole team.
    if(order)halt(a);
    else{
      // Wait low during a change. Keep following a moving operator out
      // of contact, and always make room for the operator's sight.
      const pause=loading&&(entering ? !committed(a) : !a.regroup&&(target||trail.speed<.5));
      if(distance<6&&elapsed>=a.stepUntil){
        const clearing=!pause&&(entering||distance>4)&&!inSights(a.post)&&dist(a,a.post)>.55&&!closeContact;
        const blocking=!clearing&&inSights(a)&&(leftDown||target||player.ads>.22&&elapsed>=a.yieldAt);
        let step;
        if(blocking||distance<.85&&trail.speed<.5&&(!entering||a.guard))step=yieldSpace(a);
        else if(target&&!a.regroup&&!entering&&elapsed>=moveUntil&&elapsed>=a.moveAgain&&
          (!front||trail.speed<.5)&&!loading){
          step=firingPost(a,target,clear);
          a.moveAgain=elapsed+1.82;
          if(step)moveUntil=elapsed+.98;
        }
        const from=!step&&!blocking&&elapsed>=a.moveAgain&&instinct.shotFrom(a);
        if(from){step=leaveLine(a,from);a.moveAgain=elapsed+1.4}
        if(step){
          if(blocking)a.yieldAt=elapsed+1.52;
          a.stepGoal=step;a.stepUntil=elapsed+dist(a,step)/2.55+.14;
          // If we've stepped out of a blocked doorway, cover from here
          // until the operator moves. A marked entry still takes priority.
          if(!entering){
            if(dist(step,player)<4.28)a.post=step;
          }else if(blocking||!entry.marked){
            if(inSights(a.post)||!blocking&&tightEntry(a))a.post=step;
          }
        }
      }
      const step=elapsed<a.stepUntil;
      const advance=entering||front&&trail.speed>.6||distance>4.2;
      const engage=target&&!loading&&!a.regroup&&(!advance||closeContact)&&clear;
      if(!step&&(pause||engage))halt(a);
      else move(a,step?a.stepGoal:a.post,entering,step);
    }

    const hot=contact&&elapsed-contact.at<2.2;
    if(!a.guard&&a.path.length){
      const heading=angle(a,a.path[0]);
      // Turn toward the route on a long catch-up run. Keep the gun trained
      // during a short lateral step or while working the near corner.
      if(target&&Math.cos(heading-angle(a,target))<-.28&&dist(a,a.path[0])>1.22&&
        elapsed>=a.stepUntil)a.target=null;
      // Brake before a pivot. Look through the turn a stride early.
      const forward=Math.cos(heading-a.yaw);
      if(elapsed>=a.stepUntil&&forward<.26)a.pace=Math.min(a.pace,2.37+1.18*forward);
      const [w,next]=a.path;
      if(next&&dist(a,w)<1.26)a.lookYaw=heading+.36*clamp(wrap(angle(w,next)-heading),-1.44,1.44);
      else a.lookYaw=heading-(distance<4.6&&!entry&&!next?a.flank*(front?.21:.43):0);
      a.watchAt=0;
    }else if(elapsed>=a.watchAt){
      a.lookYaw=watch(a,role);a.watchAt=elapsed+.66+role*.085;
    }
    a.ready=!remaining ? .21 : entry||hot ? .93 : front ? .72 : .53;
    const kneel=order?role%2===1:role===1&&entry||role===2&&hot;
    a.low=a.guard&&remaining>0&&(loading||!!kneel&&(!target||plan.sees(a,target,1.12,chest(target))));
  }
  // A short stop while the other lead passes is part of the move.
  // Report an obstruction only on a renewed stop at the operator.
  function postReport(a){
    if(order||!entry?.marked||a.reload>=0||a.target||team.indexOf(a)>1||elapsed-entry.start<1.3)return;
    if(a.guard&&elapsed-entry.blocked<.27&&tightEntry(a))return 'past';
    if(a.guard&&dist(a,a.post)<.53&&dot(a,entry.from,entry.yaw)>.76&&
       (entry.point||dot(a,entry.door,entry.yaw)>.42))return 'set';
  }
  return {resetSquad,squadThink,squadCommand,squadClearShot,squadSafeShot,postReport};
})();
