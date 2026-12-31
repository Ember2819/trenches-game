// A windthrow has a bowed spine, continuous flutes in the bark and a
// fractured heart. Grow the broken branch collars out of that same skin.
function splitTrunk(a,b,base,tip,shade,broken=1,knots=4){
  const axis=b.clone().sub(a),length=axis.length();axis.divideScalar(length);
  const side=pt(axis.z,0,-axis.x).normalize(),up=pt().crossVectors(axis,side);
  const cell=batch('timber',a.x,a.z),turn=rand(0,tau),bend=rand(-.39,.32);
  const sag=rand(-.22,.09),u0=roll(),v0=roll();
  const rows=base>.19?9:6,n=base>.19?16:11;
  const bark=Array.from({length:n},()=>rand(.9,1.07));
  const peel=Array.from({length:n},()=>rand(.68,1.18));
  const at=t=>a.clone().lerp(b,t).addScaledVector(up,sag*base*sin(PI*t))
    .addScaledVector(side,bend*base*sin(PI*t)*(.7+.4*sin(5*t)));
  const radial=angle=>side.clone().multiplyScalar(cos(angle)).addScaledVector(up,sin(angle));
  function add(p,u,v,k,wood=0){
    return vertex(cell,p.x,p.y,p.z,u,v,(.109+.29*wood)*k,(.099+.17*wood)*k,(.092+.064*wood)*k);
  }
  let previous;
  for(let j=0;j<=rows;j++){
    const t=j/rows,p=at(t),r=lerp(base,tip,t),end=j===rows?1:j===0?-1:0;
    const ring=[],edge=[];
    for(let i=0;i<=n;i++){
      const angle=turn+tau*i/n+.099*sin(t*3.91);
      const v=radial(angle);
      const rad=r*bark[i%n]*rand(.96,1.047)*(1+.061*cos(3*angle+6.3*t));
      const q=i===n?edge[0]:p.clone().addScaledVector(v,rad);
      if(i<n&&end)q.addScaledVector(axis,end*r*(rand(-.48,.36)+.26*sin(4*angle))*broken);
      const l=shade*(.29+.76*sat(.62+.69*v.y))*(.58+.42*sat(q.y*1.9));
      // Duplicate only the seam. A complete texture period runs around
      // each stem. The long axis carries the grain across the break.
      ring.push(add(q,u0+i/n,v0+q.clone().sub(a).dot(axis)*.522,l*peel[i%n]));
      edge.push(q);
      if(j&&i)quad(cell,previous[i-1],previous[i],ring[i],ring[i-1]);
    }
    previous=ring;
    if(end){
      const mid=p.clone().addScaledVector(axis,-end*r*.21*broken),core=add(mid,u0,v0,shade*.75,.88);
      let last,inner;
      for(let i=0;i<=n;i++){
        const k=i%n,angle=turn+tau*k/n;
        const q=edge[k],X=.4*cos(angle),Y=.4*sin(angle);
        const innerP=q.clone().lerp(mid,.19+rand(-.049,.06));
        const e=add(q,u0+X,v0+Y,shade*.43);
        const f=add(innerP,u0+.76*X,v0+.76*Y,shade*rand(.61,1.07),1);
        if(i){
          if(end>0){quad(cell,last,e,f,inner);cell.idx.push(core,inner,f)}
          else{quad(cell,e,last,inner,f);cell.idx.push(core,f,inner)}
          if(roll()<.35*broken){
            const tipP=innerP.clone().lerp(edge[k-1<0?n-1:k-1],.51)
              .addScaledVector(axis,end*r*rand(.32,1.15));
            const h=add(tipP,u0+.68*X,v0+.68*Y,shade*1.23,.89);
            cell.idx.push(h,last,e,h,e,f,h,f,inner,h,inner,last);
          }
        }
        last=e;inner=f;
      }
    }
  }
  // Broken forks sweep in the direction of fall. A few have torn away
  // to leave only the dark collar and a sliver of pale heartwood.
  for(let j=0;j<knots;j++){
    const t=rand(.09,.96),r=lerp(base,tip,t),v=radial(rand(-.22,3.44)),p=at(t);
    const q=p.clone().addScaledVector(v,r*1.06).addScaledVector(axis,r*.15);
    const crook=q.clone().addScaledVector(v,r*rand(.13,.58)).addScaledVector(axis,r*.37);
    const end=crook.clone().addScaledVector(v,r*rand(.05,.5)).addScaledVector(axis,r*rand(.14,.88));
    const thick=r*rand(.092,.21);
    pole(p.clone().addScaledVector(v,r*.70),q,thick*2,thick,shade*.62,6);
    pole(q,crook,thick*1.12,thick*.64,shade,5);
    pole(crook,end,thick*.65,thick*.43,shade*1.03,5);
    if(roll()<.48)pole(end,end.clone().addScaledVector(axis,thick*1.36),thick*.39,.001,shade*2.4,4);
  }
}
function snag(x,z,X,Z,r,stacked){
  const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
  const p=(t,v,y)=>pt(lerp(x,X,t)+dz*v,y,lerp(z,Z,t)-dx*v);
  const bark=rand(.55,.96);
  if(stacked){
    splitTrunk(p(-.057,r*.58,r*.71),p(.91,r*.91,r*.78),r*1.03,r*.93,bark*.98,.82,3);
    splitTrunk(p(.064,-r*.91,r*.81),p(1.027,-r*.58,r*.56),r*1.01,r*.91,bark*.65,.65,2);
    splitTrunk(p(.02,-r*.38,r*2.38),p(1,.49*r,r*2.15),r*1.11,r*.882,bark*.92,1.05,7);
  }else splitTrunk(p(0,0,r*.83),p(1,0,r*.61),r*1.065,r*.92,bark,.98,6);
  // Pile the churned dirt up around the bottom of the bole. Short
  // splinters and a few long cracks run beyond the collapsed ends.
  for(let j=0;j<25;j++){
    const t=rand(-.04,1.04),side=j%2?1:-1;
    const q=p(t,side*r*rand(.6,stacked?1.65:1.11),.021);
    const rad=rand(.043,.213);
    bankStone(q,pt(0,1,0),rad,rand(.39,.91));
    contact(q.x,q.z,.46,.45,.49);
  }
  for(const t of [0,1]){
    const sign=t?1:-1;
    for(let j=0;j<6;j++){
      const u=rand(-1.15,1.15)*r;
      pole(p(t,u,.019),p(t+sign*rand(.016,.138),u+rand(-.154,.154),.032),
           rand(.014,.043),.003,rand(.44,1.64),4,false,true);
    }
  }
}
// Keep each log's silhouette independent of details in earlier batches.
for(const log of logs){
  seed=(log[0]*716571+log[1]*2651027)|0;
  snag(...log);
}
seed=0x13bf9745;
