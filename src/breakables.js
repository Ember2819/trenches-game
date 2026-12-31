// Called by furnish() inside the map builder. Reuse its turned glassware and
// ceramics, right down to the handles. Draw these last in the existing solid
// batches so the static shadow pass can leave out the detachable pieces.
function fragileFittings(group,batches,basis,quad,walls,origin){
  const V=THREE.Vector3,items=[],shelves=[],loose=[];
  function world(x,y,z,[X,Z,a]){
    return new V(x,y,z).applyAxisAngle(up,a).add(offset.set(X,0,Z));
  }
  const up=new V(0,1,0),offset=new V();
  function shelf(u,y,w,d){
    const base=origin(),a=world(u-w/2,y,0,base),b=world(u+w/2,y,d,base);
    shelves.push({l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),f:Math.min(a.z,b.z),b:Math.max(a.z,b.z),h:y,y:y-.028});
  }
  function vessel(x,y,z,h,color,draw,kind='glass'){
    const base=origin(),p=world(x,y+h/2,z,base);
    const item={p,kind,h,color,ranges:[],radius:h/2+.065};
    items.push(item);loose.push({base,item,draw});
  }
  function pane(kind,[x,y,z],w,h,roll=0,yaw=0,pitch=0){
    const base=origin(),p=world(x,y,z,base);
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,base[2]+yaw,roll,'YXZ'));
    const u=new V(1,0,0).applyQuaternion(q),v=new V(0,1,0).applyQuaternion(q),n=new V().crossVectors(u,v);
    items.push({p,kind,u,v,n,w:w/2,h:h/2,radius:Math.hypot(w,h)/2+.11});
  }
  function finish(i){
    group.userData.fragile={level:i,items,shelves};
    // Include the desk overhang and keyboard in debris collisions. Leave
    // the original gameplay solids and bullet stops untouched.
    for(const b of walls)if(b.h===.99&&b.d===.88)
      shelves.push({l:b.x-b.w/2-.095,r:b.x+b.w/2+.095,f:b.z-.53,b:b.z+.53,y:.869,h:.991});
    for(const b of walls)if(b.y===1.095&&b.w===.83&&b.d===.101){
      pane('screen',[b.x,b.y+b.h/2,b.z+b.d/2],.74,.41);
      shelves.push({l:b.x-.31,r:b.x+.31,f:b.z+.192,b:b.z+.388,y:.99,h:1.022});
      // A few stations still have power. Dim rows of a ward register.
      if(i>1&&b.x>0)continue;
      const line=(x,y,w,h,c,d=.004)=>{
        const X=b.x+x,Y=b.y+b.h/2+y,Z=b.z+b.d/2+d;
        quad('unlit',c,[X,Y,Z],[X+w,Y,Z],[X+w,Y+h,Z],[X,Y+h,Z]);
      };
      const pale=0x8ea99d,dim=0x48615c;
      line(-.367,-.202,.734,.404,0x142627,.0015);
      line(-.34,.116,.68,.06,0x334e4b,.0025);
      line(-.313,.139,.038,.013,pale);line(-.3,.126,.013,.038,pale);
      line(-.248,.14,.074,.012,pale);line(-.166,.14,.053,.012,pale);
      for(let k=0;k<4;k++)line(.253+.015*k,.137,.009,.009+k*.005,pale);
      for(let k=0;k<8;k++){
        const y=.081-k*.033,c=k===2?0xb28b55:0x5c746e;
        line(-.32,y,.022,.012,c);line(-.267,y,.036+.009*(k*3%5),.008,c);
        line(-.16,y,.025+.021*(k*7%6),.008,c);line(.046,y,.039,.008,c);
        line(.141,y,.023,.008,c);line(.174,y,.021,.008,c);
        line(.25,y,.021+.015*(k*3%4),.008,c);
      }
      line(-.34,-.186,.68,.003,dim);
    }
    for(const {base,item,draw} of loose){
      const starts=batches.solid.map(b=>b.count);
      basis(...base,draw);
      batches.solid.forEach((b,j)=>{
        const start=starts[j]||0;
        if(b.count>start)item.ranges.push({j,start,end:b.count});
      });
    }
  }
  return {vessel,pane,shelf,finish};
}

function createBreakables(scene){
  const T=THREE,V=T.Vector3,stores=[];
  let seed=0;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const signed=()=>2*rand()-1;
  for(const group of scene.children){
    const store=group.userData.fragile;
    if(!store)continue;
    stores[store.level]=store;
    const solid=group.children.filter(m=>m.name==='solid');
    for(const item of store.items)if(item.ranges)for(const r of item.ranges){
      const m=solid[r.j],g=m.geometry;
      r.index=g.index;r.position=g.attributes.position;
      r.saved=g.index.array.slice(r.start,r.end);
      if(m.userData.fixedCount===undefined){
        m.userData.fixedCount=r.start;
        m.onBeforeShadow=()=>g.setDrawRange(0,m.userData.fixedCount);
        m.onAfterShadow=()=>g.setDrawRange(0,Infinity);
      }
    }
  }
  function setIntact(item,visible){
    item.broken=!visible;
    if(item.ranges)for(const {start,end,index,saved} of item.ranges){
      if(visible)index.array.set(saved,start);
      else index.array.fill(saved[0],start,end);
      index.addUpdateRange(start,end-start);index.needsUpdate=true;
    }
  }

  // One dynamic draw for glass splinters, pieces of crockery and permanent
  // fractures. The two ranges grow away from a shared boundary, so the
  // draw contains no unused slots. Only the first range moves each tick.
  const shards=Array.from({length:80},()=>({p:new V(),v:new V(),q:new T.Quaternion(),axis:new V(),color:new T.Color()}));
  const paneCount=Math.max(0,...stores.map(s=>s.items.filter(b=>b.n).length));
  const first=shards.length*12,stride=9;
  // Each pane has at most 160 triangles, including the punched centre.
  const buffer=new T.InterleavedBuffer(new Float32Array((first+paneCount*480)*stride),stride).setUsage(T.DynamicDrawUsage);
  const g=new T.BufferGeometry();
  for(const [i,name] of ['position','normal','color'].entries())g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,3,i*3));
  const mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,specular:0x4f5b60,shininess:34}));
  mesh.name='Broken glass';mesh.receiveShadow=true;mesh.matrixAutoUpdate=mesh.frustumCulled=mesh.visible=false;
  g.setDrawRange(0,0);scene.add(mesh);
  let items=[],cells,moving=0,next=0,tail=first,cursor=0;
  // Follow each shard into neighbouring cells. Include the actual treads
  // and slab around the stair opening, as for spent cases.
  const empty=[];
  function contacts(level,shelves){
    const grid=new Map();
    const stairs=map.floors[level].rayOnly.map(({x,y,z,w,h,d})=>
      ({l:x-w/2,r:x+w/2,f:z-d/2,b:z+d/2,y,h:y+h}));
    for(const b of plans[level].boxes.concat(shelves,stairs)){
      for(let x=Math.floor(b.l/2);x<=Math.floor(b.r/2);x++)
        for(let z=Math.floor(b.f/2);z<=Math.floor(b.b/2);z++){
          const key=x+64*z;
          if(!grid.has(key))grid.set(key,[]);
          grid.get(key).push(b);
        }
    }
    return grid;
  }
  function upload(end,low){
    const start=first-Math.min(next,shards.length)*12;
    low??=start;
    // Merge the moving span with any fractures or earlier steps still
    // waiting for a draw. Sleeping shards stay in the draw range.
    if(buffer.updateRanges.length){
      const r=buffer.updateRanges[0],limit=Math.max(r.start+r.count,end*stride);
      r.start=Math.min(r.start,low*stride);r.count=limit-r.start;
    }else buffer.addUpdateRange(low*stride,(end-low)*stride);
    buffer.needsUpdate=true;
    g.setDrawRange(start,tail-start);
    mesh.visible=true;
  }
  function vertex(p,n,c,k){
    const data=buffer.array,i=cursor++*stride;
    data[i]=p.x;data[i+1]=p.y;data[i+2]=p.z;
    data[i+3]=n.x;data[i+4]=n.y;data[i+5]=n.z;
    data[i+6]=c.r*k;data[i+7]=c.g*k;data[i+8]=c.b*k;
  }
  const A=new V(),B=new V(),C=new V(),D=new V(),N=new V(),E=new V(),color=new T.Color();
  function tri(a,b,c,tint,k=1){
    N.subVectors(b,a).cross(E.subVectors(c,a)).normalize();
    // The loose facets already receive room, flash and rifle light. Roll
    // off their pale diffuse paint for the open night iris so a glint can
    // stand out from the glass. Leave the dark backing and map batches alone.
    if(afterDark.value)k/=Math.max(1,.45+2.6*k*Math.max(tint.r,tint.g,tint.b));
    vertex(a,N,tint,k);vertex(b,N,tint,k);vertex(c,N,tint,k);
  }
  // Broken glass follows the actual hit point in the plane of the glass,
  // including slightly tilted picture frames and bedside monitors.
  function fracture(b,x,y){
    const {p,u,v,n,w,h,kind}=b,picture=kind==='picture',mirror=kind==='mirror';
    const depth=kind==='screen'?.005:0;
    cursor=tail;
    function corner(target,a,c,z){
      return target.copy(p).addScaledVector(n,z+depth)
        .addScaledVector(u,clamp(a,-w,w)).addScaledVector(v,clamp(c,-h,h));
    }
    function quad(ink){
      color.setHex(ink);tri(A,B,C,color);tri(C,D,A,color);
    }
    if(!picture){
      corner(A,-w,-h,0);corner(B,w,-h,0);corner(C,w,h,0);corner(D,-w,h,0);
      quad(mirror?0x48504f:kind==='film'?0x454a43:0x11171a);
      // A little silvering clings to the channel around a broken mirror.
      if(mirror)for(const s of [-1,1]){
        corner(A,s*w,-h,.001);corner(B,s*w,h,.001);corner(C,s*w*.74,h*.5*s,.001);
        if(s>0)tri(A,B,C,color.setHex(0x899e9e));else tri(B,A,C,color.setHex(0xa8b9b6));
        corner(A,-w,h*s,.001);corner(B,w,h*s,.001);corner(C,-w*.68*s,h*.64*s,.001);
        if(s>0)tri(B,A,C,color.setHex(0x788f91));else tri(A,B,C,color.setHex(0x99aeac));
      }
    }
    function stroke(a,c,d,e,width,ink){
      const k=width/(Math.hypot(d-a,e-c)||1),du=(c-e)*k,dv=(d-a)*k;
      corner(A,a+du,c+dv,.002);corner(B,a-du,c-dv,.002);
      corner(C,d-du*.53,e-dv*.53,.002);corner(D,d+du*.53,e+dv*.53,.002);
      quad(ink);
    }
    // A ragged central plug, an incomplete ring of crushed glass and
    // long, tapering cracks which end at the bezel.
    let lastX,lastY,holeX,holeY;
    for(let j=0;j<11;j++){
      let a=x,c=y;
      const theta=(j+.12+rand()*.76)*Math.PI*2/11,dx=Math.cos(theta),dy=Math.sin(theta);
      const rim=Math.min(((dx<0?-w:w)-x)/dx,((dy<0?-h:h)-y)/dy);
      const length=rim*(j%3===0?.28+.58*rand():1);
      const ink=picture&&j%2?0x302c29:rand()<.5?0xb8cece:0x778c8d;
      const ring=.032+.03*rand(),cut=.009+.009*rand();
      if(j){
        if(j%4)stroke(lastX,lastY,x+ring*dx,y+ring*dy,.0018,ink);
        corner(A,x,y,.004);corner(B,holeX,holeY,.004);corner(C,x+cut*dx,y+cut*dy,.004);
        tri(A,B,C,color.setHex(0x0c1013));
      }
      lastX=x+ring*dx;lastY=y+ring*dy;holeX=x+cut*dx;holeY=y+cut*dy;
      for(let m=1;m<=4;m++){
        const t=length*(m/4)**1.6,offset=m===4?0:signed()*t*.18;
        const d=x+dx*t-dy*offset,e=y+dy*t+dx*offset;
        stroke(a,c,d,e,.0039-.00053*m,ink);
        if(m===2)stroke(d,e,d+(dx-dy)*t*.57,e+(dy+dx)*t*.57,.0015,ink);
        a=d;c=e;
      }
      const r=.021+rand()*.019;
      corner(A,x,y,.003);corner(B,x+r*dx,y+r*dy,.003);corner(C,x-.009*dy,y+.009*dx,.003);
      tri(A,B,C,color.setHex(j%3?0xd0d8cd:0x6f7773));
    }
    tail=cursor;
  }
  const turn=new T.Quaternion(),face=new T.Quaternion(),Y=new V(0,1,0);
  // Keep the centre of the broad face at the pivot as the outline varies.
  // Reuse the rotated corners for both ground contact and the draw.
  function orient(s){
    const {q,w,h,t,tip,heel}=s;
    A.set(-w-tip*.5,0,-heel).applyQuaternion(q);
    B.set(tip,0,h).applyQuaternion(q);
    C.set(w-tip*.5,0,heel-h).applyQuaternion(q);
    D.set(0,t,0).applyQuaternion(q);
  }
  function draw(s,i){
    const {p,color:c}=s;
    cursor=first-(i+1)*12;
    A.add(p);B.add(p);C.add(p);D.add(p);
    tri(A,C,B,c,.7);tri(A,B,D,c,1);tri(B,C,D,c,1.62);tri(C,A,D,c,.83);
  }
  const ray=new T.Ray(),at=new V(),direction=ray.direction,normal=new V();
  function shatter(b,t){
    const pane=!!b.n,ceramic=b.kind==='ceramic',door=b.kind==='door',open=door||b.kind==='window',back=pane&&direction.dot(b.n)>0;
    let u,v;
    at.copy(direction).multiplyScalar(t).add(ray.origin);
    if(lan.live&&!lan.guest){
      const index=door?-1-wardDoors.leaves.findIndex(d=>d.pane===b):items.indexOf(b);
      lan.smash(index,at,direction);
    }
    setIntact(b,false);
    if(open){
      normal.copy(b.n).multiplyScalar(back?1:-1);
    }else if(pane){
      E.subVectors(at,b.p);
      u=E.dot(b.u);v=E.dot(b.v);
      fracture(b,u,v);
      normal.copy(b.n).multiplyScalar(back?-1:1);
    }
    const material=back&&!open?'plastic':ceramic?'ceramic':'glass';
    if(typeof propImpact==='function')propImpact(material,at,pane?1:b.h>.1?.76:.52);
    if(pane)face.setFromUnitVectors(Y,normal);
    const count=pane?24:b.h>.1?16:10;
    for(let j=0;j<count;j++){
      const i=next++%shards.length,s=shards[i];
      if(!s.active)moving++;
      s.active=true;s.tone=j%6===0?material:null;
      s.p.copy(pane?at:b.p);
      s.v.set(signed()*1.6,signed()*1.65+.56,signed()*1.6);
      if(pane){
        // Carry the tangential impulse through a glancing hit. A backed
        // pane sheds chips towards the room, a door window breaks through.
        s.v.addScaledVector(direction,open?1.35:.87);
        s.v.addScaledVector(normal,.4+rand()*1.4-normal.dot(s.v));
      }else{
        s.p.y+=signed()*b.h*.37;
        s.v.addScaledVector(direction,.35+rand()*1.1);
      }
      s.axis.set(signed(),signed(),signed()).normalize();
      if(open){
        // The whole insert comes out. Scatter some pieces across its face
        // and keep the rest near the shot, even at the edge of the opening.
        const spread=(1+j%6)/6;
        s.p.x+=spread*(b.p.x-at.x+normal.z*s.axis.x*(door?.16:b.w*.91));
        s.p.z+=spread*(b.p.z-at.z-normal.x*s.axis.x*(door?.16:b.w*.91));
        s.p.y+=spread*(b.p.y-at.y+s.axis.y*(door?.24:b.h*.91));
        s.p.addScaledVector(normal,.028);
      }else if(pane){
        // Lift splinters from the crushed ring, clipped to the bezel.
        s.p.addScaledVector(b.u,clamp(u+.05*s.axis.x,-b.w,b.w)-u)
          .addScaledVector(b.v,clamp(v+.05*s.axis.y,-b.h,b.h)-v)
          .addScaledVector(normal,.014+.004*s.axis.z);
      }
      s.q.setFromAxisAngle(pane?Y:s.axis,rand()*6.28);
      if(pane)s.q.premultiply(face);
      s.spin=12+rand()*34;
      s.h=(.009+.031*rand()**1.6)*(pane?1.2:b.h<.1?.65:1);
      s.w=s.h*(ceramic?.72:.29+rand()*.42);s.t=ceramic?.005:.0025;
      s.tip=s.w*s.axis.x*.76;s.heel=s.h*(.5+s.axis.z*.41);
      const ink=pane?(back&&!open?0x373935:j%3?0xaccccc:0x526e71):b.h>.2&&j%4===2?0x5b7c94:b.color;
      s.color.setHex(j%5?ink:0xe5ece0).multiplyScalar(.72+rand()*1.24);
      orient(s);
      if(!pane)s.p.y=Math.max(s.p.y,b.p.y-b.h*.5+.002-Math.min(A.y,B.y,C.y,D.y));
      draw(s,i);
    }
    upload(tail);
  }
  const delta=new V(),contact=new V();
  // The caller has already clipped this segment to the first actor or solid.
  // Test panes analytically and small irregular objects against their real
  // triangles only after a cheap closest-point rejection.
  function hit(r,stop){
    if(stop<=0)return;
    ray.origin.set(r.x,r.y,r.z);
    direction.set(r.dx,r.dy,r.dz);
    wardDoors.glass(r,stop,shatter);
    const inv=1/direction.lengthSq();
    for(const b of items){
      if(b.broken)continue;
      delta.subVectors(b.p,ray.origin);
      const near=clamp(delta.dot(direction)*inv,0,stop);
      if(E.copy(delta).addScaledVector(direction,-near).lengthSq()>b.radius*b.radius)continue;
      if(b.n){
        const dot=direction.dot(b.n);
        if(Math.abs(dot)<1e-7)continue;
        const t=(delta.dot(b.n)-(dot>0&&b.kind==='screen'?.101:0))/dot;
        // The artwork vertices are float32 while the pane is analytical.
        if(t<0||t>stop+4e-6)continue;
        delta.addScaledVector(direction,-t);
        if(Math.abs(delta.dot(b.u))<=b.w&&Math.abs(delta.dot(b.v))<=b.h)shatter(b,t);
      }else{
        let t=Infinity;
        for(const {position,index,start,end} of b.ranges)for(let k=start;k<end;k+=3){
          A.fromBufferAttribute(position,index.array[k]);
          B.fromBufferAttribute(position,index.array[k+1]);
          C.fromBufferAttribute(position,index.array[k+2]);
          if(ray.intersectTriangle(A,B,C,false,contact))
            t=Math.min(t,contact.sub(ray.origin).dot(direction)*inv);
        }
        if(t<=stop)shatter(b,t);
      }
    }
  }
  function update(dt){
    if(!moving)return;
    let low=first,high=0;
    for(let i=0;i<shards.length;i++){
      const s=shards[i];
      if(!s.active)continue;
      const {p,v,q}=s,x=p.x,y=p.y,z=p.z;
      v.y-=9.81*dt;p.addScaledVector(v,dt);
      q.premultiply(turn.setFromAxisAngle(s.axis,s.spin*dt));
      orient(s);
      const well=wellAt(p.x,p.z);
      let floor=well&&well.from!==level?-3.82:0;
      const boxes=cells.get(Math.floor(p.x/2)+64*Math.floor(p.z/2))||empty;
      for(let j=0;j<boxes.length;j++){
        const b=boxes[j];
        if(p.x<b.l||p.x>b.r||p.z<b.f||p.z>b.b||Math.max(y,p.y)<b.y)continue;
        if(y>=b.h){floor=Math.max(floor,b.h);continue}
        if(x<=b.l){p.x=b.l-.002;v.x*=-.32}
        else if(x>=b.r){p.x=b.r+.002;v.x*=-.32}
        else if(z<=b.f){p.z=b.f-.002;v.z*=-.32}
        else if(z>=b.b){p.z=b.b+.002;v.z*=-.32}
        else if(y<=b.y){p.y=b.y-.002;v.y*=-.26}
      }
      const contactY=floor+.002-Math.min(A.y,B.y,C.y,D.y);
      if(p.y<contactY){
        p.y=contactY;
        if(s.tone&&v.y<-2.4&&typeof propImpact==='function')propImpact(s.tone,p,Math.min(.29,-v.y*.039));
        if(v.y<=0){
          s.tone=null;v.y*=-.29;v.x*=.49;v.z*=.49;s.spin*=-.48;
          if(v.y<.18){
            // Keep the yaw from the last bounce when laying the face flat.
            q.set(0,q.y,0,q.w).normalize();
            orient(s);p.y=floor+.002;s.active=false;moving--;
          }
        }
      }
      draw(s,i);
      if(!high)high=cursor;
      low=cursor-12;
    }
    upload(high,low);
  }
  function reset(level){
    for(const b of items)if(b.broken)setIntact(b,true);
    const store=level<0?map.floors[0].glazing:stores[level];
    items=store?.items||[];
    if(store)cells=store.cells??=contacts(Math.max(0,level),store.shelves);
    for(const s of shards)s.active=false;
    buffer.clearUpdateRanges();g.setDrawRange(0,0);
    mesh.visible=false;moving=next=0;tail=first;seed=3461+level;
  }
  function receive(index,x,y,z,dx,dy,dz){
    const door=index<0?wardDoors.leaves[-index-1]:null;
    const b=door?door.pane:items[index];
    if(!b||b.broken)return;
    ray.origin.set(x,y,z);direction.set(dx,dy,dz).normalize();
    if(door){
      b.n.set(door.fx,0,door.fz);b.p.set(x,y,z);
      wardDoors.receive(door,door.a,door.omega);
    }
    shatter(b,0);
  }
  return {reset,update,hit,receive};
}
