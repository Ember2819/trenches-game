// Sample the operator's route on the two staggered decision clocks. Looking
// around while stopped shouldn't spin the pair around the camera.
const escortThink=(()=>{
  let origin,trail,alarm;
  const free=a=>a.active&&a.hp>0&&!a.bound&&a.queue==null;
  const offset=(p,right,back)=>({
    x:p.x+p.cos*right+p.sin*back,z:p.z-p.sin*right+p.cos*back
  });
  function track(){
    // enter() replaces the origins even on a restart of the same floor.
    if(origin!==civilians[0].origin){
      origin=civilians[0].origin;trail=[];alarm=-1;
    }
    const p=player,last=trail[0];
    let at=p;
    if(p.stair){
      const f=map.floors[level];
      at=wellAt(p.x,p.z)===f.up?exit:point(f.spawn);
    }else if(!plan.pass(p.x,p.z,.27)){
      // Wait at the last walkable point during a vault.
      if(last)return;
      at=plan.snap({x:p.x,z:p.z});
    }
    const gap=last?dist(last,at):0;
    if(last&&gap<.35)return;
    const yaw=last?angle(last,at):p.yaw,cos=Math.cos(yaw),sin=Math.sin(yaw);
    if(gap>2.6)trail.length=0;
    const [a,b]=civilians;
    if(free(a)&&free(b)){
      // Swap shoulders in place on a reversal.
      const side=(a.x-b.x)*cos-(a.z-b.z)*sin;
      if(side*a.side<-.94){a.side*=-1;b.side*=-1}
    }
    trail.unshift({x:at.x,z:at.z,cos,sin});
    if(trail.length>12)trail.pop();
  }
  function behind(back){
    let p=trail[0];
    for(let i=1;i<trail.length;i++){
      const d=dist(p,trail[i]);
      if(back<=d)break;
      back-=d;p=trail[i];
    }
    const b=offset(p,0,back);
    if(plan.pass(b.x,b.z,.29)&&plan.clear(p,b,.267))return {...p,...b};
    return p;
  }
  // The camera ray includes lean. Only a teammate actually engaging a
  // target reserves a lane, and it ends just beyond that target.
  function lanes(){
    const p=player,sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
    const lines=[{x:p.x+p.peekX,z:p.z+p.peekZ,dx:-sin,dz:-cos,len:8}];
    for(const t of allies)if(free(t)&&t.target?.hp){
      const b=t.target,d=Math.max(.01,dist(t,b));
      lines.push({x:t.x,z:t.z,dx:(b.x-t.x)/d,dz:(b.z-t.z)/d,len:d+.2});
    }
    return lines;
  }
  function inLane(a,lines,from){
    for(const l of lines){
      const x=a.x-l.x,z=a.z-l.z,along=x*l.dx+z*l.dz;
      if(along>-.14&&along<l.len&&Math.abs(x*l.dz-z*l.dx)<.64&&plan.sees(l,a))return l;
      if(from){
        // Both endpoints may be safe while the step between crosses fire.
        const u=from.x-l.x,v=from.z-l.z,side=u*l.dz-v*l.dx;
        if(side*(x*l.dz-z*l.dx)>=0)continue;
        const fraction=side/(side-(x*l.dz-z*l.dx));
        const hit=mix(u*l.dx+v*l.dz,along,fraction);
        if(hit>0&&hit<l.len&&plan.sees(l,from))return l;
      }
    }
  }
  function crowd(a,b){
    const other=civilians[1-a.i];
    let cost=Math.max(0,1.26-dist(player,b))*7;
    if(free(other))cost+=Math.max(0,1.22-dist(other.path.at(-1)||other,b))*4;
    for(const t of allies)if(free(t)){
      cost+=Math.max(0,.93-dist(t,b))*3;
      if(t.path.length)cost+=Math.max(0,.86-dist(t.path.at(-1),b))*2;
    }
    return cost;
  }
  const spread=[[.82,0],[.43,0],[0,0],[1.41,0],[-.78,0],[.87,.87],[0,.92],[-.87,.87]];
  const around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  function escortPoint(a,center,lines,threat,blocked,settle){
    // Don't leave a good spot for another exposed one. Wait out fire
    // within a few strides of the operator, but move on as they advance.
    let best=settle?2.35:Infinity,goal=settle?a:center;
    function consider(b,penalty,from=center){
      if(!plan.pass(b.x,b.z,.31)||dist(player,b)<.98)return;
      const gap=dist(a,b);
      if(from===a&&dist(player,b)>4||settle&&gap>2.65)return;
      let cost=penalty+.31*gap+crowd(a,b);
      if(cost>=best||!plan.clear(from,b,.267))return;
      const dx=b.x-a.x,dz=b.z-a.z,x=player.x-a.x,z=player.z-a.z;
      const t=clamp((x*dx+z*dz)/(gap*gap+.01),0,1);
      if(t>0&&Math.hypot(x-t*dx,z-t*dz)<.91)cost+=3;
      if(inLane(b,lines,blocked?null:a))cost+=7;
      if(threat&&plan.sees(threat,b,1.42,1.48))cost+=2.5;
      if(from!==a&&!plan.clear(a,b,.267))cost+=.78;
      if(cost<best){best=cost;goal=b}
    }
    // A short step off a gun line also works when the formation posts
    // are behind a wall. Prefer the near edge of the lane.
    if(blocked||settle){
      const l=blocked||lines[0];
      const side=Math.sign((a.z-l.z)*l.dx-(a.x-l.x)*l.dz)||a.side;
      for(const w of [1,-1,1.65,-1.65]){
        consider({x:a.x-l.dz*side*w,z:a.z+l.dx*side*w},Math.abs(w)*.15,a);
      }
    }
    for(const [w,d] of spread)consider(offset(center,w*a.side,d),Math.abs(w-.82)*.56+d*.63);
    // Backed up against furniture or a wall, an operator may have room
    // only at one elbow. Try the sides before closing to their footprint.
    if(best>1.6&&!settle){
      const p=trail[0];
      for(const [x,z] of around){
        const d=x&&z?1.05:1.41;
        consider({x:p.x+x*d,z:p.z+z*d},1.23,p);
      }
    }
    return goal;
  }
  // Anticipate a collision with the operator or the back of another
  // runner. Never stop both walkers at the same corner.
  function steer(a,pace,lines){
    const p=player,w=a.path[0],length=Math.max(.01,dist(a,w));
    const dx=(w.x-a.x)/length,dz=(w.z-a.z)/length;
    const tx=dx*pace-p.vx,tz=dz*pace-p.vz,x=a.x-p.x,z=a.z-p.z;
    const t=clamp(-(x*tx+z*tz)/(tx*tx+tz*tz+.01),0,Math.min(.42,length/pace));
    if(t>0&&Math.hypot(x+t*tx,z+t*tz)<.91){
      const side=Math.sign(z*tx-x*tz)||a.side;
      const speed=Math.max(.01,Math.hypot(tx,tz));
      for(const width of [1.24,.91,-1.14]){
        const b={x:p.x-tz*side*width/speed,z:p.z+tx*side*width/speed};
        if(!inLane(b,lines)&&dist(a,b)>.2&&plan.pass(b.x,b.z,.31)&&plan.clear(a,b,.267)){
          a.path=[b];return Math.max(pace,3.15);
        }
      }
    }
    function follow(b,spacing){
      if(!free(b)||!b.path.length||dist(a,b)>1.75)return;
      const x=b.x-a.x,z=b.z-a.z,along=x*dx+z*dz;
      const next=b.path[0];
      if(along>.12&&Math.abs(x*dz-z*dx)<.7&&(next.x-b.x)*dx+(next.z-b.z)*dz>0)
        pace=Math.min(pace,Math.max(1.35,b.pace+(along-spacing)*3));
    }
    follow(civilians[1-a.i],1.12);
    for(const t of allies)follow(t,.84);
    return pace;
  }
  return function escortThink(a){
    track();
    const p=player,anchor=trail[0],gap=dist(a,p),lines=lanes();
    const speed=p.stair||!p.ground?0:Math.min(5.35,Math.hypot(p.x-p.previousX,p.z-p.previousZ)/STEP);
    const still=speed<.46;
    const threat=foes.find(t=>free(t)&&t.target?.hp&&dist(t,a)<16&&plan.sees(t,a,1.42,1.48));
    if(threat||p.shock>.16||score-p.shotAt<.42||lines.length>1)alarm=elapsed+.86;
    const hot=elapsed<alarm;
    const blocked=(!a.guard||rightDown||leftDown||p.ads>.25||hot)&&inLane(a,lines);
    const settle=still&&!p.stair&&!blocked&&gap<3.78&&gap>1.14&&plan.clear(a,anchor,.267)&&crowd(a,a)<.48;
    function halt(){
      a.guard=true;a.path.length=0;a.low=hot;
      a.lookYaw=angle(a,threat||p);a.pace=0;
    }
    if(settle&&!threat){halt();return}
    // Stagger fore/aft as well as sideways. When a doorway takes away
    // the shoulders the two naturally fall into single file.
    const back=(p.stair?.44:1.99)+1.19*a.i-speed*.19;
    const center=behind(back);
    const goal=escortPoint(a,center,lines,threat,blocked,settle);
    const d=dist(a,goal);
    if(d<(blocked?.15:a.guard&&still?.65:.32)){halt();return}
    if(plan.clear(a,goal,.267))a.path=[goal];
    else a.path=plan.route(a,goal);
    if(!a.path.length){halt();return}
    const pace=clamp(Math.max(1.18,speed*.62)+d*1.61+Math.max(0,gap-4)*.7,1.22,5.88);
    a.pace=steer(a,blocked?Math.max(3.24,pace):Math.min(pace,a.pace+2.34),lines);
    a.guard=a.low=false;a.lookYaw=null;
  };
})();
