  // Keep the same geometry as the hit, even on the lip of a wheel or a
  // curved cylinder. Only the nearby full-detail model receives a decal.
  const equipmentHits=(()=>{
    const clipper=createDecalClipper(),a=new V(),b=new V(),c=new V(),face=new V(),point=new V();
    const stride=12,capacity=36*3*stride;
    const patches=Array.from({length:28},()=>({data:new Float32Array(capacity),end:0,visible:false}));
    const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(capacity*patches.length),stride);
    buffer.setUsage(T.DynamicDrawUsage);
    for(const [key,size,offset] of [['position',3,0],['normal',3,3],['uv',2,6],['color',4,8]])
      g.setAttribute(key,new T.InterleavedBufferAttribute(buffer,size,offset));
    const mesh=new T.Mesh(g,marks.material);
    mesh.name='Equipment marks';mesh.renderOrder=2;
    mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.visible=false;
    g.setDrawRange(0,0);scene.add(mesh);
    let next=0,dirty=false;
    function stamp(prop,type,light,start=0){
      const {high,points}=prop,tile=type==='wood'?3:type==='stone'?1:2;
      const w=(tile===3?.068:tile===1?.072:type==='metal'?.042:.027)*(.91+.17*rnd());
      const h=tile===3?w*1.26:w,d=w*.31;
      light*=tile===3?.62:type==='metal'?.86:tile===1?.9:.46;
      const patch=patches[next%patches.length],data=patch.data;
      u.crossVectors(normal,Math.abs(normal.y)>.8?X:Y).normalize();
      u.applyAxisAngle(normal,tile===3?.12*signed():tau*rnd());
      v.crossVectors(normal,u);
      const r=Math.hypot(w,h,d);
      // Start with the actual triangle so the centre survives the cap
      // on densely tessellated fittings. Thin shells can be struck inside.
      let k=0,back=false;
      for(let i=0;i<high.length&&k<capacity;i+=3){
        const j=(i+start)%high.length;
        a.fromArray(points,high[j]*3);b.fromArray(points,high[j+1]*3);c.fromArray(points,high[j+2]*3);
        if(Math.min(a.x,b.x,c.x)>at.x+r||Math.max(a.x,b.x,c.x)<at.x-r||
           Math.min(a.y,b.y,c.y)>at.y+r||Math.max(a.y,b.y,c.y)<at.y-r||
           Math.min(a.z,b.z,c.z)>at.z+r||Math.max(a.z,b.z,c.z)<at.z-r)continue;
        T.Triangle.getNormal(a,b,c,face);
        if(i===0)back=face.dot(normal)<0;
        if(back)face.negate();
        if(face.dot(normal)<.42)continue;
        const n=clipper.polygonAt(a,back?c:b,back?b:c,at,u,v,normal,w,h,d),poly=clipper.vertices;
        for(let i=2;i<n&&k<capacity;i++)for(let j=0;j<3;j++){
          const p=poly[j?i+j-2:0];
          point.copy(at).addScaledVector(u,p.x*w).addScaledVector(v,p.y*h).addScaledVector(normal,p.z*d);
          point.toArray(data,k);face.toArray(data,k+3);
          data[k+6]=(tile+.5+.47*p.x)*.2;data[k+7]=.5+.47*p.y;
          data[k+8]=data[k+9]=data[k+10]=light;
          data[k+11]=.98;k+=stride;
        }
      }
      if(k){patch.prop=prop;patch.end=k;next++;dirty=true}
    }
    function select(){
      if(!next)return;
      for(const p of patches){
        const visible=!!p.end&&p.prop.detail===2;
        if(p.visible!==visible){p.visible=visible;dirty=true}
      }
      if(!dirty)return;
      dirty=false;
      let k=0;
      for(const p of patches)if(p.visible){
        buffer.array.set(p.data.subarray(0,p.end),k);k+=p.end;
      }
      mesh.visible=k>0;g.setDrawRange(0,k/stride);
      if(k){buffer.clearUpdateRanges();buffer.addUpdateRange(0,k);buffer.needsUpdate=true}
    }
    // Punctures vent once per object. Keep their spray in the existing
    // particle pools, so a volley cannot create a draw per cylinder.
    const spent=new Set(),jets=Array.from({length:4},()=>({p:new V(),n:new V(),left:0}));
    let active=0;
    function rupture(prop,light){
      const name=prop.name,water=name==='water'||name==='hydrant';
      if(!water&&name!=='bottle'&&name!=='extinguisher'||spent.has(prop))return;
      spent.add(prop);
      const jet=jets[active%jets.length];
      active=Math.min(active+1,jets.length);
      jet.p.copy(at).addScaledVector(normal,.012);jet.n.copy(normal);
      jet.light=light;jet.water=water;jet.due=0;
      jet.left=jet.duration=name==='hydrant'?2.38:name==='water'?1.18:1.57;
      dischargeSound(jet.p,water);
    }
    function step(dt){
      for(let i=active-1;i>=0;i--){
        const jet=jets[i],{p,n,water,light}=jet;
        jet.left-=dt;
        if(jet.left<=0){jets[i]=jets[--active];jets[active]=jet;continue}
        jet.due-=dt;
        const k=jet.left/jet.duration;
        while(jet.due<=0){
          jet.due+=water?.018:.05;
          if(water){
            const q=chips[chipsAt++%chips.length];
            q.p.copy(p);q.v.copy(n).multiplyScalar((2.26+.46*rnd())*k+.39);
            q.v.x+=signed()*.12;q.v.z+=signed()*.12;q.v.y+=rnd()*.52;
            q.age=0;q.life=.62;q.size=.006+.006*rnd();q.drop=true;
            q.color.setHex(0xc4e7ff).multiplyScalar(light+.59);
            if(rnd()<.36){
              const mist=puff(p.x,p.y,p.z,q.v.x,q.v.y,q.v.z,.019,.087,.22,0xbedaec,.43*k);
              mist.tile=2;
            }
          }else{
            const speed=1.6+5.8*k;
            const b=puff(p.x,p.y,p.z,speed*n.x+signed()*.62,speed*n.y+.17+signed()*.43,
              speed*n.z+signed()*.62,.024,.09+.17*k,.31+.31*rnd(),0xb7bec1,.52*k);
            b.color.multiplyScalar(light);b.tile=2;
          }
        }
      }
    }
    function clear(){
      active=0;spent.clear();
      for(const p of patches){p.prop=null;p.end=0;p.visible=false}
      mesh.visible=false;next=0;dirty=false;g.setDrawRange(0,0);
    }
    return {stamp,select,clear,rupture,step};
  })();
