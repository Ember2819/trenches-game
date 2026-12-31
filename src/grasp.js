// Fingers that feel what they hold. Each one closes joint by joint around a
// set of boxes, and a link that touches stops everything behind it while the
// rest carries on. Every joint turns about the axis it has in a fist.
const grasp=(()=>{
  const xAxis=new V(1,0,0);
  const fist=gloveData.poses.fist.j,loose=gloveData.poses.open.j,pin=gloveData.pivot;
  const chain=n=>[1,2,3].map(k=>gloveData.names.indexOf(n+k));
  // The bend each joint may reach, against its bend in a bare fist, and the
  // thickness of leather between the bone and the thing in the hand.
  const digits=[['index',[1.12,1.42,1.5],[10.7,9.9,9.1],[1.5,12.4,-190.2]],['middle',[1.12,1.42,1.5],[10.6,10,9.6],[1.5,13.5,-205.6]],
    ['ring',[1.12,1.42,1.5],[9.8,9.5,8.9],[.8,19.8,-194.6]],['pinky',[1.12,1.42,1.5],[9.7,8.6,8],[-.6,20.6,-166.9]]].map(([n,most,r,tip])=>{
    const j=chain(n),a=j.map(i=>new V(...fist[i])),turn=a.map(v=>v.length());
    return {n,j,most,r,axis:a.map((v,k)=>v.divideScalar(turn[k])),turn,tip:new V(...tip)};
  });
  // The tip runs on along the last bone.
  for(const f of digits){const p=pin[f.j[2]],q=pin[f.j[1]],d=new V(p[0]-q[0],p[1]-q[1],p[2]-q[2]).normalize();f.tip.set(p[0]+d.x*17,p[1]+d.y*17+1,p[2]+d.z*17)}
  const cup=[['ring',2,-.07],['pinky',3,-.14]];
  const links=digits.map(f=>f.j.map((i,k)=>{const a=pin[i],b=k<2?pin[f.j[k+1]]:f.tip.toArray();return new V(b[0]-a[0],b[1]-a[1],b[2]-a[2])}));
  const q=new Q(),base=new Q(),p=new V(),e=new V(),s=new V(),swing=[new Q(),new Q(),new Q()],spots=[new V(),new V(),new V(),new V()];
  function reach(f,c,k0=0){
    const n=digits.indexOf(f),meta=cup.find(m=>m[0]===f.n),grip=Math.max(0,Math.min(1,c[0]));
    base.identity();p.set(...pin[f.j[0]]);
    if(meta){const m=pin[meta[1]];base.setFromAxisAngle(xAxis,meta[2]*grip);p.set(p.x-m[0],p.y-m[1],p.z-m[2]).applyQuaternion(base).add(s.set(...m))}
    spots[0].copy(p);q.copy(base);
    for(let k=0;k<3;k++){
      q.multiply(swing[k].setFromAxisAngle(f.axis[k],f.turn[k]*c[k]));
      p.add(e.copy(links[n][k]).applyQuaternion(q));spots[k+1].copy(p);
    }
  }
  // How far the nearest solid is from the leather of link k. Negative is inside.
  function room(f,k,solids){
    const a=spots[k],b=spots[k+1];let least=99;
    for(let i=k?0:1;i<4;i++){
      const t=i/3,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
      for(const o of solids){
        const m=o.m,dx=x-m[12],dy=y-m[13],dz=z-m[14];
        const u=Math.abs(m[0]*dx+m[1]*dy+m[2]*dz)-o.x,v=Math.abs(m[4]*dx+m[5]*dy+m[6]*dz)-o.y,w=Math.abs(m[8]*dx+m[9]*dy+m[10]*dz)-o.z;
        const d=u>0||v>0||w>0?Math.hypot(Math.max(u,0),Math.max(v,0),Math.max(w,0)):Math.max(u,v,w);
        if(d-f.r[k]<least)least=d-f.r[k];
      }
    }
    return least;
  }
  const SOFT=-1,LESS=-.28,START=.12;
  const touching=(f,solids,k=0)=>{for(;k<3;k++)if(room(f,k,solids)<SOFT)return true;return false};
  // From straight fingers to as closed as 'want' allows.
  function close(solids,want,out){
    digits.forEach((f,n)=>{
      const c=out[n],stop=[false,false,false];
      c.fill(START);reach(f,c);
      // Already in the way: lean back until it clears.
      for(let i=0;i<5&&touching(f,solids);i++){for(let k=0;k<3;k++)c[k]-=.08;reach(f,c)}
      for(let by=.16;by>.03;by/=2){
        stop.fill(false);
        for(let i=0;i<12&&!(stop[0]&&stop[1]&&stop[2]);i++)for(let k=0;k<3;k++){
          if(stop[k])continue;
          if(c[k]+by>f.most[k]*want){stop[k]=true;continue}
          c[k]+=by;reach(f,c);
          if(touching(f,solids,k)){c[k]-=by;for(let h=0;h<=k;h++)stop[h]=true;reach(f,c)}
        }
      }
    });
    return out;
  }
  // Give way to whatever is there now, and no further than needed.
  function clear(solids,c){
    digits.forEach((f,n)=>{
      const a=c[n];
      for(let i=0;i<14;i++){
        reach(f,a);
        let hit=-1;for(let k=0;k<3;k++)if(room(f,k,solids)<SOFT-.6){hit=k;break}
        if(hit<0)break;
        for(let k=0;k<=hit;k++)a[k]=Math.max(LESS,a[k]-.075);
      }
    });
    return c;
  }
  function wear(glove,c){
    for(const [n,i,a] of cup)glove.local[i].setFromAxisAngle(xAxis,a*Math.max(0,Math.min(1,c[digits.findIndex(f=>f.n===n)][0])));
    digits.forEach((f,n)=>f.j.forEach((i,k)=>glove.local[i].setFromAxisAngle(f.axis[k],f.turn[k]*c[n][k])));
  }
  // The thumb goes from held open, past it if need be, to wrapped over.
  const thumbs=chain('thumb'),mixed=(a,b,w)=>new Q().slerpQuaternions(...[a,b].map(r=>{const v=new V(...r),l=v.length();return new Q().setFromAxisAngle(v.divideScalar(l||1),l)}),w);
  const apart=thumbs.map(i=>mixed(loose[i],loose[i],0)),wrapped=thumbs.map(i=>mixed(fist[i],gloveData.poses.pGrip.j[i],.15));
  const thumb={n:'thumb',r:[12.4,11.6,12.4]},thumbLinks=[[29,13,-28],[61.5,18.5,-67.5],[75.4,23,-90.9],[84.5,26.6,-108]].map(p=>new V(...p));
  // Past open it is laid back, behind the plane the handles swing in.
  const back=new Q();
  const bent=(k,h,o)=>{o.copy(apart[k]).slerp(wrapped[k],Math.max(h,-.3));return k||h>0?o:o.premultiply(back.setFromAxisAngle(xAxis,.95*h))};
  function thumbAt(h){
    q.identity();spots[0].copy(p.copy(thumbLinks[0]));
    for(let k=0;k<3;k++){q.multiply(bent(k,h,swing[k]));p.add(e.subVectors(thumbLinks[k+1],thumbLinks[k]).applyQuaternion(q));spots[k+1].copy(p)}
  }
  function clearThumb(solids,h){
    for(let i=0;i<20;i++){thumbAt(h);if(room(thumb,1,solids)>=SOFT-.6&&room(thumb,2,solids)>=SOFT-.6)break;h-=.1}
    return Math.max(-.8,h);
  }
  const wearThumb=(glove,h)=>thumbs.forEach((i,k)=>bent(k,h,glove.local[i]));
  // The palm does not give way. How far something has to be lifted off it:
  // its height every 8 mm, from the little finger's side and the knuckles.
  const heel=[[-102,18,22,22,20,19,17,15,15,15,15,15],[-94,19,23,23,22,20,17,16,15,16,16,16],[-86,20,22,23,22,20,17,16,16,17,19,18],[-78,20,24,25,24,21,18,17,18,20,22,22],
    [-70,17,24,25,25,22,20,19,19,22,27,27],[-62,17,24,26,26,26,23,23,26,29,32,32],[-54,17,25,27,27,26,25,27,31,32,34,35],[-46,12,21,27,28,28,28,29,32,34,35,35],
    [-38,0,21,27,29,30,30,31,33,35,35,35],[-30,0,21,27,29,30,30,32,34,35,35,33],[-18,0,20,24,28,29,30,30,30,30,29,28],[-8,0,18,22,26,27,28,29,28,27,24,19],[2,0,18,21,26,27,28,28,28,27,23,19],[12,0,8,18,21,23,24,24,24,21,16,5],[30,0,0,12,17,18,19,19,18,16,9,0],[50,0,0,11,16,18,19,19,18,16,11,2]];
  function lift(solids){
    let up=0;
    for(const [z,...row] of heel)for(let i=0;i<row.length;i++){
      const x=8*i-44;
      for(const o of solids){
        const m=o.m;
        for(let n=0;n<4;n++){
          const dx=x-m[12],dy=row[i]-up-m[13],dz=z-m[14];
          const d=Math.max(Math.abs(m[0]*dx+m[1]*dy+m[2]*dz)-o.x,Math.abs(m[4]*dx+m[5]*dy+m[6]*dz)-o.y,Math.abs(m[8]*dx+m[9]*dy+m[10]*dz)-o.z);
          if(d>=-1.5)break;up+=1-d-1.5;
        }
      }
    }
    return up;
  }
  const blank=()=>digits.map(()=>[0,0,0]);
  // A box fixed to something that moves: half sizes, and where its middle is.
  const solid=(x,y,z,at=[0,0,0])=>({x,y,z,at:new V(...at),m:new Float64Array(16)});
  const lay=(o,matrix)=>{o.m.set(matrix.elements);const m=o.m,{x,y,z}=o.at;m[12]+=m[0]*x+m[4]*y+m[8]*z;m[13]+=m[1]*x+m[5]*y+m[9]*z;m[14]+=m[2]*x+m[6]*y+m[10]*z;return o};
  return {close,clear,wear,clearThumb,wearThumb,lift,blank,solid,lay,digits,reach,spots,room};
})();
