// The butterfly knife: drawing, flipping, cutting and putting it away, with
// the blade, the hand and both hinges checked on every frame between.
window.checkBlade=()=>{
  const save={...selection},muted=_muted,seed=_seed,V=THREE.Vector3;
  const assert=(ok,label)=>{if(!ok)throw Error('Knife / '+label)};
  const release=()=>{leftDown=rightDown=false;_held.clear();_stepPressed.clear();_stepClicks.clear()};
  const tick=()=>{update(STEP);_stepPressed.clear();_stepClicks.clear()};
  const wait=(s,done)=>{let n=0;for(;n*STEP<s&&!done?.();n++)tick();return n*STEP};
  const press=k=>_stepPressed.add(k);
  function start(mode=RESCUE,site=DISTRICT){
    release();_seed=9;chooseOperation(mode,site);selection.primary=0;selection.secondary=0;selection.bots=false;
    reset();state='playing';player.cooldown=0;
    for(const a of actors)a.active=false,a.hp=0;
    remaining=3;
  }
  const drawn=()=>{press('Digit3');const t=wait(2,()=>player.knife&&!player.swap);assert(player.knife,'never drawn');return t};
  function stand(d,turn,data={}){
    const a=foes[0];
    Object.assign(player,{x:0,z:17.4,yaw:0,pitch:0,vx:0,vz:0,walk:0,cutAt:-9,cutDue:false,cooldown:0});
    Object.assign(a,{x:0,z:17.4-d,y:0,yaw:turn,hp:100,active:true,death:0,target:null,alert:false,remember:0,think:99,safeUntil:0,path:[]},data);
    rememberPose(player);rememberPose(a);
    return a;
  }
  _muted=true;_inStep=true;
  try{
    start();
    const mag=player.mag,ready=drawn();
    assert(ready>.4&&ready<1.3,'draw time '+ready);
    // No gun answers while it is out.
    leftDown=true;wait(.4);release();
    assert(!shots&&player.mag===mag,'the rifle fired');
    assert(player.cutAt>0,'no cut');
    press('r');rightDown=true;tick();assert(player.reload<0,'reloaded with a knife in hand');release();
    assert(player.ads<.02,'aimed a knife');
    // Held down, the cuts take turns.
    wait(1.5);leftDown=true;
    const order=[];let last=player.cutAt;
    wait(1.6,()=>{if(player.cutAt!==last){last=player.cutAt;order.push(player.cutKind)}return false});release();
    assert(order.slice(0,4).join()==='0,1,2,0','combination '+order);

    // A good cut or a thrust at arm's length. From behind even a big man drops.
    wait(1);
    let a=stand(1.35,Math.PI,{alert:true,remember:9});
    leftDown=true;tick();release();wait(.3);
    const slashed=a.hp;
    assert(player.gore>.5,'clean blade');
    a=stand(1.35,Math.PI,{alert:true,remember:9});
    rightDown=true;tick();release();wait(.3);
    assert(a.hp<=0,'a thrust left '+a.hp);
    a=stand(1.35,0,{alert:true,remember:9,hp:200});
    leftDown=true;tick();release();wait(.3);
    assert(a.hp<=0,'a cut from behind left '+a.hp);
    a=stand(4,0);leftDown=true;tick();release();wait(.3);
    assert(a.hp===100,'cut at four metres');
    // Somebody two steps off is stepped up to, also when he is on the move.
    for(const d of [1.2,1.8,2.4,2.8])for(const side of [0,1.6]){
      a=stand(d,Math.PI,{alert:true,remember:9,hp:500});player.yaw=.2;
      leftDown=true;tick();release();
      wait(.3,()=>{a.x+=side*STEP;return false});
      assert(a.hp<500,'missed at '+d+' m, moving '+side);
      assert(dist(player,a)>.7,'ran into him from '+d);
    }
    a=stand(1.35,0);player.yaw=Math.PI;leftDown=true;tick();release();wait(.3);
    assert(a.hp===100,'cut behind the wearer');
    a.active=false;a.hp=0;player.yaw=0;

    // Every frame of every movement is finite, in front of the lens, and
    // the blade never turns further than its stops.
    const {tracks}=rifle.knife,p={w:new V(),q:new THREE.Quaternion(),v:new Float64Array(7),kp:new V(),kq:new THREE.Quaternion()};
    let frames=0,fastest=0;
    for(const [name,track] of [['draw',tracks.draw],['away',tracks.away],['stab',tracks.stab],['show',tracks.show],...tracks.cuts.map((c,i)=>['cut '+i,c])]){
      const prior=new V(),at=new V();
      for(let t=0;t<=track.length+1e-9;t+=1/240){
        track.sample(Math.min(t,track.length),p);frames++;
        assert([...p.v,...p.w,...p.q.toArray(),...p.kp,...p.kq.toArray()].every(Number.isFinite),name+' at '+t.toFixed(2));
        assert(p.v[0]>-.02&&p.v[0]<1.02&&p.v[1]>-.02&&p.v[1]<1.02,name+' hinge '+t.toFixed(2)+' '+[p.v[0],p.v[1]]);
        at.copy(p.kp).applyQuaternion(p.q).add(p.w);
        assert(at.z<-120,name+' reaches the lens at '+t.toFixed(2));
        if(t)fastest=Math.max(fastest,at.distanceTo(prior)*240/1000);
        prior.copy(at);
      }
    }
    assert(fastest<14,'the hand teleports: '+fastest);
    // The flip can be interrupted and always ends open in the fist.
    press('f');tick();assert(player.inspect>=0,'no flip');
    wait(1.3);leftDown=true;tick();release();
    assert(player.inspect<0&&score-player.cutAt<.1,'a cut waits for the flip');
    wait(1);press('f');tick();const flip=wait(8,()=>player.inspect<0);
    assert(Math.abs(flip-KNIFE.show)<.2,'flip lasts '+flip);

    // Away again, straight to the pistol, then back to the rifle.
    press('Digit2');wait(2,()=>!player.swap&&!player.knife);
    assert(!player.knife&&player.weapon===1,'pistol after the knife');
    drawn();press('Digit3');wait(2,()=>!player.swap&&!player.knife);
    assert(!player.knife&&player.weapon===1,'returns what it replaced');
    press('Digit1');wait(2,()=>!player.swap&&!player.weapon);
    assert(!player.weapon&&player.mag===mag,'rifle after the knife');

    // Other hands hold the same knife. A new life starts with a gun.
    const mate=allies[0];
    Object.assign(mate,{knife:1,cutAt:score,cutKind:1,active:true,hp:100});
    mate.model.root.visible=true;mate.model.update(1/60,{...mate,time:score});
    assert(mate.model.root.getObjectByName('Butterfly knife'),'nobody else can hold it');
    mate.knife=0;mate.model.update(1/60,{...mate,time:score});
    assert(!mate.model.root.getObjectByName('Butterfly knife'),'it stays in the hand');
    start(CROSSFIRE,ASHLINE);drawn();player.gore=1;
    wound(player,300,allies[0]);wait(9,()=>player.hp>0);
    assert(player.hp>0&&!player.knife&&!player.gore,'the knife survived its owner');
    start(GUN_RUN,ASHLINE);press('Digit3');wait(1.6);
    assert(player.knife===1,'no knife on the ladder');
    press('Digit1');wait(1.6);assert(!player.knife,'the ladder gun did not come back');
    // Three finishes share their hinges.
    for(let i=0;i<knives.length;i++){rifle.wearKnife(i);assert(rifle.knife.root.name==='Butterfly knife','finish '+i)}
    rifle.wearKnife(save.knife||0);
    return {ready:+ready.toFixed(2),slashed,frames,fastest:+fastest.toFixed(1)};
  }finally{
    release();Object.assign(selection,save);chooseOperation(save.mode,save.site);reset();state='over';_muted=muted;_inStep=false;_seed=seed;
  }
};
