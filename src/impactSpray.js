// Two short cones on a character hit. The exit plume travels a little
// farther than the fibres coming back toward the muzzle. All particles
// and the mark use the same bounded pools as debris and impact scars.
const catchFace={kind:null,normal:new V()},corner=new V();
function sprayHit(x,y,z,dx,dy,dz,force=0){
  if(!dx&&!dy&&!dz)return;
  const shade=afterDark.value?.75:isAshline()?.68:clamp(daylight(),.22,1);
  const near=camera.position.distanceToSquared(at.set(x,y,z))<.24;
  // Keep contact with the local player's camera readable through the
  // wound vignette. The same impact is still visible on other screens.
  if(!near){
    const jet=puff(x,y,z,dx*3.21,.17+dy*3.21,dz*3.21,.061,.19,.206,0x891f12,.88);
    const back=puff(x-dx*.043,y,z-dz*.043,-dx*1.64,.16-dy*1.64,-dz*1.64,.047,.131,.171,0x8b2218,.84);
    const cloth=puff(x,y+.015,z,.49*signed(),.61,.49*signed(),.035,.135,.276,0x957767,.46);
    for(const q of [jet,back,cloth]){
      q.color.multiplyScalar(shade);q.tile=2;q.gas=true;
    }
    for(let j=0;j<9;j++){
      const q=chips[chipsAt++%chips.length],along=j<6?2.8+3.26*rnd():-1.26-1.84*rnd();
      q.p.copy(at);q.v.set(dx*along+signed()*1.57,dy*along+signed()*1.12+.54,dz*along+signed()*1.57);
      q.age=0;q.life=.187+rnd()*.18;q.size=.004+.009*rnd();q.drop=true;
      q.color.setHex(j%3?0x82180f:0xa42a17).multiplyScalar(shade);
    }
    if(force>.35)gush(x,y,z,dx,dy,dz,force,shade);
  }
  stain(x,y,z,dx,dy,dz,2.18+1.3*force,1+.75*force,shade);
  // What went through carries on in a fan. On a wall a metre behind, that
  // is a spatter as wide as the person who was standing there.
  for(let j=Math.round(force*9);j>0;j--){
    const k=.16+.62*rnd(),a=rnd()*tau;
    dir.set(dx+k*Math.cos(a),dy+k*Math.sin(a)*.8-.05,dz+k*Math.cos(a+2.1)).normalize();
    stain(x,y,z,dir.x,dir.y,dir.z,3.1,.34+.5*rnd(),shade);
  }
}
// A close hit empties into the air for a moment. Heavy drops travel with
// the round, the mist hangs where the head was.
function gush(x,y,z,dx,dy,dz,force,shade){
  for(let j=0;j<4;j++){
    const v=1.1+j*1.5,q=puff(x,y,z,dx*v+.5*signed(),.25+dy*v+.4*rnd(),dz*v+.5*signed(),
      .05+.03*j,.36*force,.3+.13*j,j&1?0x7a150d:0x5c0f0a,.72);
    q.color.multiplyScalar(shade);q.tile=2;q.gas=true;
  }
  for(let j=Math.round(20*force);j>0;j--){
    const q=chips[chipsAt++%chips.length],along=j%4?1.4+4.8*rnd():-.9-1.9*rnd();
    q.p.set(x,y,z);q.v.set(dx*along+signed()*1.9,dy*along+signed()*1.4+1.1,dz*along+signed()*1.9);
    q.age=0;q.life=.34+rnd()*.42;q.size=.006+.017*rnd()*rnd();q.drop=true;
    q.color.setHex(j%3?0x6d120b:0x921d12).multiplyScalar(shade);
  }
}
// Paint only a close, solid surface. Validate all four corners and
// shrink the footprint at a jamb, a window or a steep break in the mud.
function stain(x,y,z,dx,dy,dz,reach,size,shade,wide=false){
  const rough=isAshline(),lift=rough?.012:.003,slack=rough?.021:.006;
  const d=plan.shot(x,y,z,dx,dy,dz,reach,false,catchFace);
  if(!catchFace.kind||d<.014||d>=reach)return;
  const n=catchFace.normal;
  if(n.x*dx+n.y*dy+n.z*dz>-.29)return;
  centre.set(x+d*dx,y+d*dy,z+d*dz).addScaledVector(n,lift);
  u.crossVectors(Math.abs(n.y)>.85?X:Y,n).normalize().applyAxisAngle(n,rnd()*tau);
  v.crossVectors(n,u);
  const radius=(wide?1:.114+.12*Math.min(d,1.6))*(.83+.29*rnd())*size;
  u.multiplyScalar(radius);v.multiplyScalar(radius*(.64+.39*rnd()));
  for(let attempt=0;attempt<3;attempt++){
    let flush=true;
    for(let i=0;i<4;i++){
      corner.copy(centre).addScaledVector(u,i===1||i===2?1:-1).addScaledVector(v,i<2?-1:1).addScaledVector(n,.03);
      const gap=plan.shot(corner.x,corner.y,corner.z,-n.x,-n.y,-n.z,.09);
      if(Math.abs(gap-.03-lift)>slack){flush=false;break}
    }
    if(flush){
      const slot=holesAt++%maxMarks;
      mobile.delete(slot);
      marks.quad(slot,centre,u,v,pale.setScalar(shade*(wide?.62:1)),.94);
      for(let i=0;i<4;i++){
        marks.normal.setXYZ(4*slot+i,n.x,n.y,n.z);
        marks.uv.setXY(4*slot+i,(4+(i===1||i===2?.998:.002))*.2,i<2?0:1);
      }
      marks.upload(Math.min(maxMarks,holesAt),slot,slot+1);
      return;
    }
    u.multiplyScalar(.53);v.multiplyScalar(.53);
  }
}
// It keeps coming out after they stop moving, and lies in the low ground.
function puddle(x,z,size=1){
  const y=Math.max(0,plan.support(x,z,.5,.1))+.6,shade=afterDark.value?.62:.56;
  stain(x,y,z,0,-1,0,1.2,.5*size,shade,true);
  for(let j=0;j<4;j++){
    const a=j*1.7+rnd(),r=.17+.24*rnd();
    stain(x+r*Math.cos(a),y,z+r*Math.sin(a),0,-1,0,1.2,(.17+.16*rnd())*size,shade,true);
  }
}
