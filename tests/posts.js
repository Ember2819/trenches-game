// Every site must work alongside all choices in the other rooms, including
// when the leaves of a nearby door swing towards a defender.
window.checkPosts=()=>{
  const seed=_seed,muted=_muted;
  const check=(ok,name)=>{if(!ok)throw Error('Posts / '+level+' / '+name)};
  let total=0,pairs=0;
  try{
    _muted=true;_seed=1;reset();
    const shapes=new Set();
    for(const [i,floor] of map.floors.entries()){
      enter(i);
      const entry=point(floor.spawn),assigned=[],first=()=>foes.filter(a=>a.active).map(a=>[a.x,a.z]);
      const before=JSON.stringify(first());
      for(let k=0;k<30;k++)random();
      enter(i);
      check(before===JSON.stringify(first()),'posts changed mid-deployment');
      const egress=point(floor.exit);
      for(const [id,sites] of floor.posts.entries()){
        const selected=foes[id].origin;
        check(sites.some(x=>dist(point(x),selected)<.01),'unlisted assignment');
        const choice=sites.map(point);
        for(const p of choice){
          total++;
          check(plan.pass(p.x,p.z,.42)&&!wellAt(p.x,p.z),'post obstructed');
          check(plan.route(p,entry).length&&dist(p,egress)>1.7,'no way in');
          check(dist(p,entry)>4.9,'too close to spawn');
          if(i<4&&!plan.sees(choice[0],entry))check(!plan.sees(p,entry),'new line to landing');
          if(i===4&&foes[id].variant===3){
            // The guard at the tanks already covers the last flight.
            for(const x of [6.85,7.26,7.64])for(let j=110;j>=80;j--){
              const z=j/10;
              check(!plan.sees(p,{x,z},1.52,floorY(x,z)+1.63),'second weapon covers roof stairs');
            }
          }
          for(const d of wardDoors.leaves){
            const along=(p.x-d.x)*d.ux+(p.z-d.z)*d.uz;
            check(along<-.12||dist(p,d)>d.w+.46,'in door swing');
          }
          for(const c of floor.hostages)check(dist(p,point(c))>1.55,'crowds a hostage');
          for(const q of assigned){check(dist(p,q)>3.5,'two posts overlap');pairs++}
        }
        assigned.push(...choice);
      }
    }
    // Check both choices of shoulder at the hostage room door, starting
    // from every guard position. The guard must be able to get there.
    enter(3);
    const sentry=foes.find(a=>a.active&&a.defense.protect);
    check(sentry,'missing hostage guard');
    Object.assign(player,{x:0,z:-1});
    for(const site of map.floors[3].posts[sentry.i])for(const side of [-1,1]){
      const start=point(site);
      Object.assign(sentry,start,{path:[],origin:start,remember:0,last:null});
      resetDefenders();sentry.defense.side=side;
      hearShot(player);elapsed+=1;defenderThink(sentry,null);
      const goal=sentry.path.at(-1);
      check(sentry.defense.mode==='door'&&goal&&dist(goal,start)<2.3,'guard cannot reach doorway');
    }
    for(let i=1;i<=12;i++){
      _seed=i;reset();
      shapes.add(foes.filter(a=>a.active).map(a=>a.x+','+a.z).join('/'));
    }
    check(shapes.size>=9,'too many repeated starts');
    return {sites:total,pairs,starts:shapes.size};
  }finally{
    _seed=seed;reset();_seed=seed;_muted=muted;
  }
};
