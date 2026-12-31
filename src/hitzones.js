  // Trace only the skinned layers. A rifle, flash or loose magazine passing
  // in front of the carrier shouldn't turn a miss into a wound.
  const hitZones=(()=>{
    const shared=new WeakMap();
    // Partition once in the bind pose. Each triangle belongs to one cell, and
    // the radius includes all three corners, even across a cell boundary.
    function prepare(g){
      if(shared.has(g))return shared.get(g);
      const attr=g.attributes,p=attr.position.array,ids=attr.skinIndex.array,weights=attr.skinWeight.array;
      const cells=new Map(),index=g.index.array;
      // Cosmetic webbing follows the last collision surface in the same draw.
      const end=g.userData.hitVertices??Infinity;
      for(let i=0;i<index.length;i+=3){
        if(index[i]>=end)break;
        const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
        // Nine cells per metre, keyed by the triangle's centroid.
        const x=Math.round((p[a]+p[b]+p[c])*3),y=Math.round((p[a+1]+p[b+1]+p[c+1])*3);
        const z=Math.round((p[a+2]+p[b+2]+p[c+2])*3),key=x*1024+y*32+z;
        if(!cells.has(key))cells.set(key,{x:x/9,y:y/9,z:z/9,r:0,bones:new Set(),list:[]});
        const cell=cells.get(key);
        for(let j=i;j<i+3;j++){
          const v=index[j],k=v*3;
          cell.list.push(v);
          cell.r=Math.max(cell.r,(p[k]-cell.x)**2+(p[k+1]-cell.y)**2+(p[k+2]-cell.z)**2);
          for(let h=v*4;h<v*4+4;h++)if(weights[h])cell.bones.add(16*ids[h]);
        }
      }
      for(const cell of cells.values()){
        cell.r=Math.sqrt(cell.r)+(g.userData.morphReach||0);
        cell.bones=Array.from(cell.bones);cell.list=new Uint16Array(cell.list);
      }
      const layer={p,ids,weights,cells:Array.from(cells.values())};
      shared.set(g,layer);return layer;
    }

    // Work in shot space, where the round runs along +Z through (0,0).
    // The packs use 8-bit joint IDs, 8-bit weights and 16-bit indices.
    const m=new Float64Array(256*16),q=new Float32Array(65536*3),seen=new Uint32Array(65536);
    const view=new T.Matrix4(),joint=new T.Matrix4(),projected=new T.Matrix4();
    const u=new V(),v=new V(),dir=new V(),origin=new V(),up=new V(0,1,0);
    let sweep=0;
    function overlaps({x,y,z,r,bones},limit){
      // Each vertex is a weighted average of rigid transforms. The union's
      // bounds therefore enclose every blend, including the bent joints.
      // Each set bit rules out rejection by one of the six bounding planes.
      let mask=0;
      for(let i=0;i<bones.length;i++){
        const j=bones[i];
        const x0=m[j]*x+m[j+4]*y+m[j+8]*z+m[j+12];
        const y0=m[j+1]*x+m[j+5]*y+m[j+9]*z+m[j+13];
        const z0=m[j+2]*x+m[j+6]*y+m[j+10]*z+m[j+14];
        if(x0>=-r)mask|=1;if(x0<=r)mask|=2;
        if(y0>=-r)mask|=4;if(y0<=r)mask|=8;
        if(z0>=-r)mask|=16;if(z0<=limit+r)mask|=32;
        if(mask===63)return true;
      }
      return false;
    }
    function surface({p,ids,weights,cells},bones,chin,hit){
      sweep++;
      for(const cell of cells){
        if(!overlaps(cell,hit.distance))continue;
        const list=cell.list;
        // Only skin vertices the swept segment could touch, once per layer.
        for(let i=0;i<list.length;i++){
          const id=list[i];
          if(seen[id]===sweep)continue;
          seen[id]=sweep;
          const k=id*3,x=p[k],y=p[k+1],z=p[k+2];
          let a=0,b=0,c=0;
          for(let h=id*4;h<id*4+4;h++){
            const w=weights[h];if(!w)continue;
            const j=16*ids[h];
            a+=w*(m[j]*x+m[j+4]*y+m[j+8]*z+m[j+12]);
            b+=w*(m[j+1]*x+m[j+5]*y+m[j+9]*z+m[j+13]);
            c+=w*(m[j+2]*x+m[j+6]*y+m[j+10]*z+m[j+14]);
          }
          // X and Y only enter ratios of signed areas, so their common
          // weight scale cancels. Depth is needed in metres.
          q[k]=a;q[k+1]=b;q[k+2]=c/255;
        }
        for(let i=0;i<list.length;i+=3){
          const a=list[i]*3,b=list[i+1]*3,c=list[i+2]*3;
          const ax=q[a],bx=q[b],cx=q[c];
          if(ax>0&&bx>0&&cx>0||ax<0&&bx<0&&cx<0)continue;
          // Signed areas against the origin give barycentric weights on
          // the front face. Interpolate the first surface before cover.
          const ay=q[a+1],by=q[b+1],cy=q[c+1];
          const wa=by*cx-bx*cy,wb=cy*ax-cx*ay,wc=ay*bx-ax*by;
          if(wa<0||wb<0||wc<0)continue;
          const t=(wa*q[a+2]+wb*q[b+2]+wc*q[c+2])/(wa+wb+wc);
          if(!(t>=0&&t<hit.distance))continue;
          const id=wa>=wb&&wa>=wc?list[i]:wb>=wc?list[i+1]:list[i+2];
          let k=4*id;
          for(let h=k+1;h<4*id+4;h++)if(weights[h]>weights[k])k=h;
          const name=bones[ids[k]].name;
          hit.distance=t;hit.bone=name;
          // Some neck vertices also follow the skull. Keep them below
          // the jaw in bind coordinates even as the head dips or turns.
          hit.head=(name==='Head'||name==='headfront')&&
            wa*(p[a+1]-chin)+wb*(p[b+1]-chin)+wc*(p[c+1]-chin)>=0;
          hit.legs=/Leg|Foot|Toe/.test(name);
        }
      }
    }
    return (root,body,mesh,joints)=>{
      // Keep full detail for collision across changes in render distance.
      const layers=body.children.filter(o=>o.isSkinnedMesh).map(o=>prepare(o.geometry));
      const {bones,boneInverses}=mesh.skeleton,chin=joints.Head.abs.y-.01;
      const hit={distance:0,head:false,legs:false,bone:null};
      return (s,r,limit)=>{
        // Carry the last solved pose with the current physics position and
        // facing between frames, without advancing animation from a shot.
        const yaw=root.rotation.y-s.yaw;
        origin.set(r.x-s.x,r.y-s.y,r.z-s.z).applyAxisAngle(up,yaw).add(root.position);
        dir.set(r.dx,r.dy,r.dz).applyAxisAngle(up,yaw);
        // Gravity can change the length of a round's direction vector.
        const scale=dir.length(),reach=limit*scale;
        dir.divideScalar(scale);
        u.set(0,1,0);if(Math.abs(dir.y)>.95)u.set(1,0,0);
        u.cross(dir).normalize();v.crossVectors(dir,u);
        view.set(u.x,u.y,u.z,-u.dot(origin),v.x,v.y,v.z,-v.dot(origin),dir.x,dir.y,dir.z,-dir.dot(origin),0,0,0,1);
        bones[0].updateWorldMatrix(true,true);
        for(let i=0;i<bones.length;i++){
          joint.multiplyMatrices(bones[i].matrixWorld,boneInverses[i]);
          projected.multiplyMatrices(view,joint).toArray(m,16*i);
        }
        hit.distance=reach;hit.head=hit.legs=false;hit.bone=null;
        for(const layer of layers)surface(layer,bones,chin,hit);
        hit.distance=hit.distance<reach?hit.distance/scale:limit;
        return hit;
      };
    };
  })();
