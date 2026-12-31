// Under Ashline: the galleries, the blankets, the one way up and who is
// waiting there, the men who are not dead, and what goes on in the walls.
window.checkUnder=()=>{
  const save={...selection},muted=_muted,seed=_seed,dark=afterDark.value,floor=map.floors[0];
  const assert=(ok,label)=>{if(!ok)throw Error('Under / '+label)};
  const release=()=>{leftDown=rightDown=false;_held.clear();_stepPressed.clear();_stepClicks.clear()};
  const tick=()=>{update(STEP);_stepPressed.clear();_stepClicks.clear()};
  const run=(t,each)=>{for(let i=0;i<t/STEP;i++){if(each?.(i*STEP))return i*STEP;tick()}return null};
  const empty=()=>{for(const a of foes){a.active=false;a.hp=0;a.death=1;a.stalk=null;a.model.root.visible=false}};
  function start(n,s=7){
    release();_seed=s;chooseOperation(n,ASHLINE);selection.primary=0;selection.bots=false;reset();state='playing';
  }
  const put=(x,z,yaw=0)=>{Object.assign(player,{x,z,y:0,yaw,pitch:0,vx:0,vz:0,vy:0,ladder:null,mantle:null,hp:100});rememberPose(player)};

  // Every room can be walked to, from either end.
  function reach(){
    start(ALONE);
    const F=map.floors[0];
    const goals=[...F.deep.map(([x,z])=>({x,z})),...F.ambush.map(([x,z])=>({x,z})),...F.ladders.map(l=>({x:l.x-.55*l.nx,z:l.z}))];
    let far=0;
    for(const g of goals)for(const s of [{x:0,z:17.7},{x:0,z:-17}]){
      const path=plan.route(s,g),end=path.at(-1);
      assert(end&&dist(end,g)<.6,'no way to '+g.x.toFixed(1)+' '+g.z.toFixed(1));
      let sum=0,at=s;for(const w of path){sum+=dist(at,w);at=w}far=Math.max(far,sum);
    }
    // The same without setting foot outside.
    const area=sections.find(s=>s.name==='Galleries');
    for(const side of [1,-1]){
      const gates=area.gates.map(([x,z,...g])=>gateBox([side*x,side*z,...g]));
      const only=floorPlan(Object.create(F,{walls:{value:F.walls.concat(gates)},within:{value:area.mid.map(v=>side*v)}}));
      const list=[...F.deep,...F.ambush].filter(([x,z])=>side*(x+z)>0&&!(side>0?z<4&&x<14:z>-4&&x>-14)),from={x:side*16.5,z:side*3};
      for(const [x,z] of list){
        for(const [a,b] of [[from,{x,z}],[{x,z},from]]){
          const end=only.route(a,b).at(-1);
          assert(end&&dist(end,b)<.6,'a gallery is cut in two between '+[a.x,a.z,b.x,b.z]);
        }
      }
    }
    for(const [x,z] of F.deep)assert(F.under(x,z)>0,'a deep corner is outside');
    assert(!F.under(0,17.7)&&!F.under(0,0),'the open trench counts as underground');
    for(const s of [...F.claws,...F.shutters,...F.coats]){
      assert(plan.fits(s.x+.75*s.nx,s.z+.75*s.nz,0,.25,1.5),'nobody can stand by '+s.x+' '+s.z);
      const d=plan.trace(s.x+.75*s.nx,1.1,s.z+.75*s.nz,-s.nx,0,-s.nz,2);
      assert(d>.45&&d<1.05,'the wall is not where '+s.x+' '+s.z+' says '+d);
    }
    return {places:goals.length,longest:+far.toFixed(1)};
  }

  function terrain(){
    start(BREAKTHROUGH);empty();
    const f=map.floors[0];
    let samples=0,walked=0;
    // Look straight down from above the hill, then from eye height
    // everywhere a player can stand, including the crawl passages.
    for(let i=-52;i<=52;i++)for(let j=-52;j<=52;j++){
      const x=.4*i,z=.4*j;
      if(plan.fits(x,z,0,.245,1.24)){
        assert(plan.shot(x,1,z,0,-1,0,2)<1.11,'gap under boots at '+[x,z]);
        if(f.under(x,z)>.45)assert(plan.shot(x,1,z,0,1,0,2)<1.55,'roof at '+[x,z]);
        samples++;
      }else if(plan.support(x,z,3,0)===f.surfaceAt&&plan.fits(x,z,2.75,.12,1)){
        assert(plan.shot(x,4,z,0,-1,0,5)<4.1,'missing crest at '+[x,z]);
        samples++;
      }
    }
    for(const [l,z,r,t] of [...f.cuts,...f.tunnels,...f.crawls]){
      const across=r-l>t-z,x=across?l+.42:(l+r)/2,b=across?(z+t)/2:t-.42;
      const low=t-z>3&&r-l<1.2;
      const p=low?{x,z:b}:plan.snap({x,z:b});
      spawnMovement(player);put(p.x,p.z,across?-Math.PI/2:0);player.crouch=+low;player.duck=low;
      for(let i=0;i<Math.min(800,60*Math.max(r-l,t-z));i++){
        stepPlayer(player,STEP,1,0);
        if(player.ladder)break;
        assert(plan.fits(player.x,player.z,player.y,.245,1.72-player.crouch*.48),'trapped at '+[player.x,player.z]);
        assert(player.ground&&player.y>=0,'fell through '+[player.x,player.z]);
      }
      walked++;
    }
    for(const m of f.mouths){
      const {x,z,nx,nz}=m;
      spawnMovement(player);put(x+.55*nx,z+.55*nz,Math.atan2(nx,nz));player.duck=false;player.crouch=0;
      for(let i=0;i<84;i++)stepPlayer(player,STEP,1,0);
      assert((player.x-x)*nx+(player.z-z)*nz<-.4,'blocked mouth '+[x,z]);
    }
    for(const k of [-1,1]){
      assert(plan.shot(k*18.55,.5,k*17,0,0,k,3)<1.35,'hole in shaft');
      assert(plan.shot(k*1.16,1.2,k*15.394,k,0,0,3)<1,'gap beside gallery');
      assert(!f.under(k*16.5,k*7,f.surfaceAt),'wind muffled above gallery');
    }
    assert(f.bed(0,16.4)>.08&&f.bed(0,13.3)<0,'duckboard or puddle height');
    const shader={uniforms:{},vertexShader:'',fragmentShader:''};
    scene.getObjectByName('Standing water').material.onBeforeCompile(shader,renderer);
    const clock=shader.uniforms.ashTime,then=clock.value;
    outdoors.update(.05);
    assert(clock.value>then,'standing water has no live clock');
    const net=scene.getObjectByName('Netting').geometry.attributes.position;
    for(let i=0;i<net.count;i++)assert(net.getY(i)>1.6,'camouflage net in passage');
    const v=f.veils[0],mesh=scene.getObjectByName('Veil'),positions=mesh.geometry.attributes.position.array;
    f.resetVeils();const rest=positions.slice();
    put(v.x,v.z);camera.position.set(v.x,1.3,v.z);f.updateVeils(.1);
    assert(rest.some((n,i)=>n!==positions[i]),'blanket stuck shut');
    assert(f.rails.every(m=>m.visible),'missing ladder');
    start(CROSSFIRE);
    assert(f.rails.every(m=>!m.visible)&&!ladderBy(player),'ladder left in versus');
    assert(rest.every((n,i)=>n===positions[i]),'old blanket pose');
    start(ALONE);
    assert(f.rails.every(m=>m.visible),'no ladder after versus');
    return {samples,walked};
  }

  function blankets(){
    start(ALONE);
    for(const v of map.floors[0].veils){
      const [dx,dz]=v.axis==='z'?[1,0]:[0,1],a={x:v.x-dx,z:v.z-dz},b={x:v.x+dx,z:v.z+dz};
      assert(!plan.sees(a,b,1.45,1.35),'a look goes through a blanket');
      assert(plan.shot(a.x,1.3,a.z,dx,0,dz,2)>1.99,'a round stops in a blanket');
      assert(plan.route(a,b).length&&dist(plan.route(a,b).at(-1),b)<.5,'a blanket blocks the way');
    }
    return map.floors[0].veils.length;
  }

  // Up, on both sides, and nowhere near the top without a ladder.
  function ladder(){
    const times=[];
    for(const k of [0,1]){
      start(ALONE);empty();
      const l=map.floors[0].ladders[k];
      put(l.x-.62*l.nx,l.z,Math.atan2(-l.nx,-l.nz));
      for(const a of foes)a.active=false;
      let peak=0;
      const t=run(9,()=>{_held.set('KeyW','w');empty();due();peak=Math.max(peak,player.y);return player.y>2.6&&!hanging(player)&&player.ground});
      release();
      assert(t!==null,'the ladder does not get to the top, only '+peak.toFixed(2)+' at '+player.x.toFixed(2));
      assert(Math.abs(player.x)>19.3,'left standing over the shaft');
      times.push(+t.toFixed(1));
      // Lets go half way.
      put(l.x-.62*l.nx,l.z,Math.atan2(-l.nx,-l.nz));
      run(1.4,()=>{_held.set('KeyW','w');due()});release();
      assert(player.ladder&&player.y>.3,'not on the ladder');
      _stepPressed.add('Space');tick();run(1,()=>due());
      assert(!player.ladder&&player.y<.05,'did not let go');
    }
    return times;
  }
  // Nobody else turns up during a drill.
  function due(){for(const a of foes)if(a.active&&a.hp>0&&!a.staged){a.active=false;a.hp=0;a.death=1;a.stalk=null}remaining=12}

  // Stand up there and he finds you. Keep low and it takes longer.
  function sniper(){
    const wait=[];
    for(const low of [false,true]){
      start(ALONE);empty();
      const l=map.floors[0].ladders[0];
      put(20.2,l.z);player.y=floorY(20.2,l.z)+2.75;player.lamp=false;player.duck=low;rememberPose(player);
      const hp=player.hp;
      const t=run(26,()=>{due();return player.hp<hp});
      assert(player.y>2.4,'fell off the top');
      assert(t!==null,'nobody shot at them in 26 seconds');
      wait.push(+t.toFixed(1));
    }
    assert(wait[0]>4,'no time to look round');
    start(ALONE);empty();put(20.2,16.9);run(9,()=>due());
    assert(player.hp===100,'shot in the shaft');
    return wait;
  }

  // One of the dead. He stays down until somebody has gone past.
  function dead(){
    const r={};
    start(ALONE);empty();
    let a=foes[0];
    const lay=()=>{empty();put(0,17.2,0);a.staged=true;return stalkers.stage(a,'feign',{x:0,z:13.6},0)};
    let ok=false;for(let i=0;i<12&&!ok;i++)ok=lay();
    assert(ok,'nowhere to lie');
    assert(a.hp>0&&a.death===1,'he is standing');
    draw(.016,1);
    run(3,()=>due());
    assert(a.death===1,'got up with nobody there');
    // Walk past him without looking round.
    const t=run(12,s=>{due();const z=17.2-1.5*s;player.x=.5;player.z=Math.max(11.2,z);player.yaw=0;rememberPose(player);return a.death===0});
    assert(t!==null,'never got up');
    assert(dist(player,a)<1.6,'got up too soon, at '+dist(player,a).toFixed(2));
    r.past=+(13.6-player.z).toFixed(2);
    const hp=player.hp,k=run(4,()=>{due();return player.hp<hp});
    assert(k!==null,'he never reached them');r.blow=+k.toFixed(2);
    // When he is one of the last he does not wait for ever.
    start(ALONE);empty();a=foes[2];a.staged=true;
    for(let i=0;i<12;i++){empty();put(0,-16.4,0);if(stalkers.stage(a,'feign',{x:0,z:13.6},0))break}
    assert(run(40,()=>{due();remaining=2;player.hp=100;return a.death===0})!==null,'the last one never gets up');
    // A round into him while he is down.
    start(ALONE);empty();a=foes[1];a.staged=true;
    ok=false;for(let i=0;i<12&&!ok;i++){empty();put(0,17.2,0);ok=stalkers.stage(a,'feign',{x:0,z:14.6},0)}
    player.pitch=-.42;rememberPose(player);
    for(let i=0;i<4;i++)draw(.016,1);
    const round={source:player,x:0,y:1.4,z:17,dx:0,dy:0,dz:0};
    let struck=0;
    for(let i=0;i<60&&!struck;i++){
      const tx=(random()-.5)*.8,tz=14.6+(random()-.5)*2,dx=tx,dy=.16-1.4,dz=tz-17,n=Math.hypot(dx,dy,dz);
      const hit=a.model.intersect(a,{...round,dx:dx/n,dy:dy/n,dz:dz/n},6);if(hit?.bone)struck=i+1;
    }
    assert(struck,'a man on the ground cannot be hit');
    const left=remaining;wound(a,200,player);
    assert(!a.hp&&remaining===left-1,'killing him did not count');
    r.struck=struck;
    return r;
  }

  // In front of a lantern, until it is not lit any more.
  function omen(){
    const r=[];
    for(let k=0;k<4;k++){
      start(ALONE,11+k);empty();
      const a=foes[0];a.staged=true;put(0,17.2,0);
      assert(stalkers.stage(a,'omen',{x:0,z:9.9},0),'no lantern to stand by');
      const s=a.stalk,l=map.floors[0].lamps[s.lamp];
      assert(dist(a,{x:l.at[0],z:l.at[2]})<1.2,'not by the lantern');
      run(3,()=>due());
      assert(s.state==='omen'&&l.want===1,'moved before he was seen');
      // Find somewhere to watch him from.
      let p=null;
      for(let j=0;j<24&&!p;j++)for(const d of [6,5,4.2]){
        const q={x:a.x+d*Math.cos(j*.262),z:a.z+d*Math.sin(j*.262)};
        if(plan.fits(q.x,q.z,0,.3,1.7)&&plan.sees(q,a,1.45,1.4)&&plan.route(q,a).length){p=q;break}
      }
      if(!p){r.push('hidden '+a.x.toFixed(1)+' '+a.z.toFixed(1));continue}
      put(p.x,p.z,angle(p,a));
      const t=run(6,()=>{due();return l.want===0});
      assert(t!==null&&t>.9,'the lantern did not go out, or went at once: '+t);
      const end=run(3,()=>{due();return a.stalk.state!=='omen'});
      assert(end!==null,'he is still standing there');
      r.push(a.stalk.state+' '+t.toFixed(1));
    }
    return r;
  }

  // Over the bank, down behind them, on both feet.
  function above(){
    const r=[];
    for(let k=0;k<4;k++){
      start(ALONE,31+k);empty();
      const spot=[[0,17],[-10.8,4.9],[5.5,2],[12.7,1.8]][k];
      put(...spot,k);
      assert(stalkers.above(),'nowhere to come down at '+spot);
      const a=foes.find(f=>f.active&&f.hp>0);a.staged=true;
      assert(a.y>2.6,'did not start on the bank');
      const t=run(3,()=>{due();return a.stalk.state==='rush'});
      assert(t!==null&&!a.y,'did not land');
      assert(plan.fits(a.x,a.z,0,.2,1.7),'landed in the bank');
      r.push(+dist(a,player).toFixed(1));
    }
    // Shot on the way down. He keeps falling.
    start(ALONE,35);empty();put(0,17);stalkers.above();
    const a=foes.find(f=>f.active&&f.hp>0);a.staged=true;run(.8,()=>due());
    wound(a,300,player);run(1.6,()=>{});
    assert(a.y===0,'a body hangs in the air at '+a.y);
    return r;
  }

  // Each thing that can happen, made to happen, and over within a few seconds.
  function scares(){
    const seen=[],F=map.floors[0];
    const places={claw:F.claws[0],pound:F.shutters[0],phone:{x:-1.98,z:3.2,nx:0,nz:0}};
    for(const kind of frights.names){
      start(ALONE,3);empty();
      const c=places[kind],p=c?{x:c.x+.85*c.nx,z:c.z+.85*c.nz}:kind==='rat'?{x:0,z:17.2}:{x:16.6,z:9.6};
      put(p.x,p.z,kind==='rat'?0:Math.PI);player.lamp=true;player.walk=kind==='steps'?1:0;
      frights.force(kind);
      let began=false;
      for(let i=0;i<9*20;i++){
        due();score+=.05;player.time=score;if(kind==='steps'){player.walk=1;player.phase+=.4}
        frights.draw(.05);
        const s=frights.active;began||=s.last===kind;
      }
      assert(began,kind+' never happened');
      const s=frights.active;
      assert(!s.claw&&!s.rat&&!s.shade,kind+' never stopped');
      seen.push(kind);
    }
    assert(F.lamps.every(l=>Number.isFinite(l.level)),'a lantern lost its flame');
    // Nothing of the kind while people play each other.
    start(CROSSFIRE);put(F.claws[0].x-.85,F.claws[0].z,0);
    for(let i=0;i<900;i++){score+=.05;frights.draw(.05)}
    assert(!frights.active.last,'a scare in a match');
    // And on their own they leave a good while between them.
    start(ALONE,3);empty();put(16.6,9.6,0);player.lamp=true;
    let n=0,last='';
    for(let i=0;i<180*20;i++){due();score+=.05;player.time=score;frights.draw(.05);const s=frights.active;if(s.next!==last){last=s.next;n++}}
    assert(n>=5&&n<=14,n+' scares in three minutes');
    return {kinds:seen.length,inThreeMinutes:n};
  }

  try{
    _muted=true;_inStep=true;
    const out={},wrong=[];
    for(const part of [reach,terrain,blankets,ladder,sniper,dead,omen,above,scares]){
      try{out[part.name]=part()}catch(e){wrong.push(e.message)}
    }
    if(wrong.length)throw Error(wrong.join(' | ')+' '+JSON.stringify(out));
    return out;
  }finally{
    release();for(const a of foes)a.staged=false;
    Object.assign(selection,save);_muted=muted;_seed=seed;afterDark.value=dark;_inStep=false;
  }
};
