// What a round has to pay for a metre of each material, against a metre of
// partition. Fittings are hollow: a monitor or a locker is mostly air. The
// ground, tiled floors, banks of earth and the boards that close off a 1v1
// never let one out again.
const toll={wall:1,mass:1.15,solid:.5,door:.5,bodywork:1,timber:1,Pines:1.3,sack:1.8};
const skins=new Set(['solid','door','bodywork']);
const crossed={kind:null,normal:new THREE.Vector3()};
// Follow a ray both ways through the drawn faces. Going forward it meets the
// near side of everything in its path, and coming back it meets the far side.
function faces(x,y,z,dx,dy,dz,reach,into,list){
  let t=0;
  for(let n=0;n<32&&t<reach;n++){
    t+=data.cover.cast(x+dx*t,y+dy*t,z+dz*t,dx,dy,dz,reach-t,false,crossed);
    if(t>=reach)break;
    list.push({at:into?t:reach-t,into,kind:crossed.kind,prop:crossed.prop,offset:crossed.offset,normal:crossed.normal.clone()});
    t+=.00002;
  }
}
// The stairwell, pillars and outside walls hold the building up. They are
// drawn as linings with a void behind, so take their thickness from the plan.
const masses=boxes.filter(b=>{
  const w=Math.min(b.r-b.l,b.b-b.f),h=b.h-b.y;
  return b.gate||w>=.35&&(h>2.5||w<.45);
});
function structure(x,y,z,dx,dy,dz,reach,spans){
  const ix=1/(dx||1e-12),iy=1/(dy||1e-12),iz=1/(dz||1e-12);
  for(const b of masses){
    const x1=(b.l-x)*ix,x2=(b.r-x)*ix,y1=(b.y-y)*iy,y2=(b.h-y)*iy,z1=(b.f-z)*iz,z2=(b.b-z)*iz;
    const a=Math.max(0,Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2));
    const e=Math.min(Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2));
    if(a<Math.min(e,reach))spans.push({a,b:e,kind:b.gate?'boards':'mass',normal:null});
  }
}
function leaves(x,y,z,dx,dy,dz,reach,spans){
  if(!data.doors)return;
  for(let t=0,n=0;n<3;n++){
    const a=t+data.doors.trace(x+dx*t,y+dy*t,z+dz*t,dx,dy,dz,reach-t);
    if(a>=reach)return;
    const back=data.doors.trace(x+dx*(a+.4),y+dy*(a+.4),z+dz*(a+.4),-dx,-dy,-dz,.4);
    if(back>=.4)return;
    t=a+.4-back+.0001;
    spans.push({a,b:t,kind:'door',normal:null});
  }
}
// The way out for a round that has just struck something at x, y, z. Returns
// how far it travels inside, or nothing if it stays there.
const passage={through:0,cost:0,kind:null,normal:new THREE.Vector3()};
function pierce(x,y,z,dx,dy,dz,power){
  if(!data.cover||!(power>0))return null;
  const reach=3,lip=.0004,list=[],spans=[],open=new Map();
  x-=dx*lip;y-=dy*lip;z-=dz*lip;
  faces(x,y,z,dx,dy,dz,reach,true,list);
  faces(x+dx*reach,y+dy*reach,z+dz*reach,-dx,-dy,-dz,reach,false,list);
  list.sort((a,b)=>a.at-b.at||b.into-a.into);
  // Pair each way out with the latest way in through the same material.
  for(const f of list){
    if(!open.has(f.kind))open.set(f.kind,[]);
    const held=open.get(f.kind);
    if(f.into){held.push(f);continue}
    const from=held.pop();
    // Ceilings and the roof deck are poured, not built up out of block.
    if(from)spans.push(held.last={a:from.at,b:f.at,kind:f.kind,prop:f.prop,offset:f.offset,normal:f.normal,slab:f.kind==='wall'&&Math.abs(from.normal.y)>.7});
    // Where two walls meet, the end of one lies buried in the other. A second
    // way out means the round was still inside at the first.
    else if(held.last&&!skins.has(f.kind)&&f.at-held.last.b<.4){held.last.b=f.at;held.last.normal=f.normal}
  }
  // The same from the front: a buried end, or trim standing off the plaster.
  const held=open.get('wall');
  for(let i=held?held.length-1:-1;i>=0;i--){
    const into=held[i].at,s=spans.find(s=>s.kind==='wall'&&s.a>=into&&s.a<=into+.25);
    if(s){s.a=into;held.splice(i,1)}
  }
  leaves(x,y,z,dx,dy,dz,reach,spans);
  structure(x,y,z,dx,dy,dz,reach,spans);
  // Whatever touches is one obstacle. Pay the harder rate where two overlap.
  let at=0,cost=0,out=null;
  for(;;){
    let rate=0,next=Infinity;
    for(const s of spans){
      if(s.a<=at+.002&&s.b>at+.000001){rate=Math.max(rate,(toll[s.kind]??Infinity)*(s.slab?1.7:1));next=Math.min(next,s.b)}
      else if(s.a>at)next=Math.min(next,s.a);
    }
    if(!rate)break;
    cost+=rate*(next-at);at=next;
    if(cost>power*2)return null;
  }
  for(const s of spans)if(Math.abs(s.b-at)<.000001)out=s;
  // A face with nothing behind it is a sheet if it is a fitting, and
  // otherwise the surface of something solid.
  for(const [kind,held] of open)for(const f of held){
    if(f.at>at+.002)continue;
    if(!skins.has(kind))return null;
    cost+=.004;out??=f;
  }
  if(!out)return null;
  // Nobody has to stand square to a partition to shoot through it. That is
  // no help lengthwise, in at the face and out at the end.
  const first=list.find(f=>f.into&&f.at<.002)?.normal;
  if(first&&out.normal&&Math.abs(first.dot(out.normal))>.9)cost*=.3+.7*Math.abs(first.x*dx+first.y*dy+first.z*dz);
  if(cost>=power)return null;
  passage.through=Math.max(.002,at)-lip+.0001;passage.cost=cost;
  passage.prop=out.prop;passage.offset=out.offset;
  passage.kind=out.kind==='door'?null:out.kind;
  if(out.normal)passage.normal.copy(out.normal);
  if(out.normal&&out.into)passage.normal.negate();
  return passage;
}
// Does anything thin enough to shoot through stand in this line?
function yields(x,y,z,dx,dy,dz,power){
  const t=shot(x,y,z,dx,dy,dz,56);
  return t<56&&!!pierce(x+dx*t,y+dy*t,z+dz*t,dx,dy,dz,power);
}
