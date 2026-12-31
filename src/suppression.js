/*@@include(fogPoints.js)*/
// Map fixtures, once per match. The host resolves the same bullet segment
// used for glazing. Obscuration only changes perception, never ballistics,
// player movement, radio range, route planning or the result of a shot.
const suppression=(()=>{
  const T=THREE,cache=new WeakMap(),placement=new T.Matrix4();
  const charged=new T.Color(0xffffff),spent=new T.Color(0x776e68);
  let bottles,mist,units=[],until=-1,available=0;
  /*@@include(fogBottle.js)*/
  /*@@include(fogCloud.js)*/
  function reset(){
    units=[];available=0;until=-1;
    if(mist)mist.cloud.visible=false;
    if(bottles)bottles.visible=false;
    if(level||!fieldSites.includes(theatre)||mode===DUEL||mode===RESCUE||mode===ALONE)return;
    const floor=map.floors[0];
    if(!cache.has(floor))cache.set(floor,suppressionSites(floor,plan,theatre));
    units=cache.get(floor);
    if(!units.length)return;
    bottles??=makeBottles();mist??=makeCloud();
    bottles.visible=true;bottles.count=available=units.length;
    for(let i=0;i<units.length;i++){
      const b=units[i];b.at=-1;
      placement.makeRotationY(Math.atan2(b.nx,b.nz)).setPosition(b.x,b.y,b.z);
      bottles.setMatrixAt(i,placement);bottles.setColorAt(i,charged);
    }
    bottles.instanceColor.needsUpdate=bottles.instanceMatrix.needsUpdate=true;
    bottles.computeBoundingSphere();
  }
  function release(i,at){
    const b=units[i];
    if(!b||b.at>=0||!Number.isFinite(at))return;
    b.at=at;available--;
    until=Math.max(until,at+5.8);
    bottles.setColorAt(i,spent);bottles.instanceColor.needsUpdate=true;
    if(score-at<.72){
      fieldEffects.purge(b);
      dischargeSound(b,false);
    }
  }
  function hit(r,stop){
    if(!available||stop<=0||lan.guest)return;
    const flat=r.dx*r.dx+r.dz*r.dz;
    for(let i=0;i<units.length;i++){
      const b=units[i];
      if(b.at>=0)continue;
      const x=b.x-r.x,z=b.z-r.z;
      const into=x*r.dx+z*r.dz,off=x*x+z*z-.129*.129;
      const delta=into*into-flat*off;
      if(delta<0||flat<1e-9&&off>0)continue;
      const root=Math.sqrt(delta),vy=r.dy||1e-10;
      const a=(b.y-.365-r.y)/vy,c=(b.y+.367-r.y)/vy;
      if(Math.max(0,Math.min(a,c),flat?(into-root)/flat:0)>
          Math.min(stop,Math.max(a,c),flat?(into+root)/flat:stop))continue;
      release(i,score);
      if(lan.live)lan.doAction(12,i,Math.round(score*100));
    }
  }
  function obscures(a,b){
    if(score>=until)return false;
    const x=a.x+(a.peekX||0),z=a.z+(a.peekZ||0);
    const dx=b.x+(b.peekX||0)-x,dz=b.z+(b.peekZ||0)-z;
    const d2=dx*dx+dz*dz;
    if(d2<1.32)return false;
    const y=(a.y||0)+1.44-.32*(a.crouch||0),dy=chest(b)-y;
    for(const u of units){
      const t=score-u.at;
      if(u.at<0||t<.21||t>5.25)continue;
      const k=clamp(((u.cx-x)*dx+(u.cz-z)*dz)/d2,0,1);
      const r=(1.06+.31*Math.min(1,t*.31))*smoothStep(t,0,.46)*(1-smoothStep(t,4.38,5.55));
      const h=y+dy*k-(1.08+.33*Math.min(1,t*.27));
      if((x+k*dx-u.cx)**2+(z+k*dz-u.cz)**2+h*h<r*r)return true;
    }
    return false;
  }
  // Teach the symbol when someone actually looks at the cylinder. Check
  // at HUD cadence and trace only the one inside the centre of the view.
  function hint(p){
    if(!available||!p.hp||p.drone||p.sprint>.4||p.inspect>=0||p.reload>=0)return '';
    const x=p.x+p.peekX,z=p.z+p.peekZ,y=p.y+1.48-.48*p.crouch;
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    for(const b of units){
      if(b.at>=0)continue;
      const dx=b.x-x,dz=b.z-z,along=-sn*dx-cs*dz;
      if(along<.39||along>13||Math.abs(cs*dx-sn*dz)>.24+.028*along)continue;
      if(Math.abs(y+Math.tan(p.pitch)*along-b.y)>.39+.02*along)continue;
      if(plan.sees(p,b,y,b.y))return 'SHOOT CANISTER  /  FOG';
    }
    return '';
  }
  function draw(){
    if(!mist)return;
    if(score>=until){mist.cloud.visible=false;return}
    let count=0;
    for(const b of units){
      const t=score-b.at;
      if(b.at<0||t<=0||t>5.8)continue;
      for(let j=-2;j<=2;j++)mist.layer.setXYZW(count++,b.cx,b.cz,.378*j,t);
    }
    mist.cloud.visible=!!count;
    mist.cloud.geometry.instanceCount=count;
    if(count)mist.layer.needsUpdate=true;
  }
  return {reset,draw,hint,hit,obscures,release,get units(){return units}};
})();
