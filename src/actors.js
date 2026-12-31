// Articulated figures. A single indexed draw per rigid segment, with shared cloth,
// metal and patch textures. The rest axis for each limb points down the Y axis.
function createActors() {
  const T = THREE, V = T.Vector3, pi = Math.PI, tau = pi * 2;
  // Keep the action RNG at the same offset as the old 1024 × 512 atlas painter.
  let seed = 2680684837;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function painted(w,h,paint) {
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    paint(c.getContext('2d'));
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
    return t;
  }
  const atlas=new T.Texture(combatCloth[4]);
  atlas.colorSpace=T.SRGBColorSpace;atlas.needsUpdate=true;
  const cloth=new T.MeshLambertMaterial({map:atlas,vertexColors:true});
  const metal=new T.MeshPhongMaterial({map:atlas,vertexColors:true,specular:0x31302f,shininess:16});

  const shadowTex=painted(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#000b');g.addColorStop(.5,'#0006');g.addColorStop(1,'#0000');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const groundGeo=new T.PlaneGeometry(1,1);
  const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.85});
  function shadow(root,w,h) {
    const m=new T.Mesh(groundGeo,shadowMat); m.rotation.x=-pi*.5;
    m.position.y=.018; m.scale.set(w,h,1); root.add(m);return m;
  }
  const white=0xffffff, black=0x171a1b;
  const colors=new Map();
  const vec=new V(),spot=new V(),euler=new T.Euler(), rot=new T.Quaternion();

  // Project each sleeve or trouser leg once. A fitted strip inherits the
  // garment's skin weights so it can flex with the limb underneath.
  const sleeves=new Map();
  function sleeve(arm,fore,pelvis,side,part){
    const armId=boneOrder.indexOf((side===1?'Right':'Left')+part);
    if(sleeves.has(armId))return sleeves.get(armId);
    const g=characterModels[0].geometry,{position,normal,skinIndex,skinWeight}=g.attributes;
    const axis=new V().subVectors(fore,arm).normalize();
    const edge=new V().crossVectors(axis,new V(0,0,side)).normalize(),depth=new V().crossVectors(axis,edge);
    const local=new V(),verts=new Array(position.count),points=[],triangles=[];
    for(let k=0;k<position.count;k++){
      if(skinIndex.array[4*k]!==armId)continue;
      const x=-position.getX(k)-pelvis.x,y=position.getY(k)-pelvis.y,z=-position.getZ(k)-pelvis.z;
      local.set(x-arm.x,y-arm.y,z-arm.z);
      const along=local.dot(axis),u=local.dot(edge),v=local.dot(depth);
      const w={};
      for(let j=0;j<4;j++){
        const id=skinIndex.array[4*k+j],value=skinWeight.array[4*k+j];
        if(value)w[id]=(w[id]||0)+value;
      }
      const point={x:x-.003*normal.getX(k),y:y+.003*normal.getY(k),z:z-.003*normal.getZ(k),u,v,along,h:0,w};
      verts[k]=point;points.push(point);
    }
    const index=g.index.array;
    for(let t=0;t<index.length;t+=3){
      const a=verts[index[t]],b=verts[index[t+1]],c=verts[index[t+2]];
      if(a&&b&&c)triangles.push([a,b,c]);
    }
    const strip={points,triangles};
    sleeves.set(armId,strip);
    return strip;
  }

  // Area-weighted vertex normals for the indexed, packed float positions
  // on clothing. Accumulate in triangle order before smoothing the UV seams.
  function garmentNormals(g){
    const p=g.attributes.position.array,ids=g.index.array,n=new Float32Array(p.length);
    for(let i=0;i<ids.length;i+=3){
      const a=ids[i]*3,b=ids[i+1]*3,c=ids[i+2]*3;
      const ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2];
      const vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      n[a]+=x;n[a+1]+=y;n[a+2]+=z;
      n[b]+=x;n[b+1]+=y;n[b+2]+=z;
      n[c]+=x;n[c+1]+=y;n[c+2]+=z;
    }
    for(let i=0;i<n.length;i+=3)vec.fromArray(n,i).normalize().toArray(n,i);
    g.setAttribute('normal',new T.BufferAttribute(n,3));
  }

  function batch(wearable=false){
    const p=[],id=[],uv=[],color=[],bones=[],fine=[],seams=[],blend=[],distantHands=[];
    const rings=[],gloves=[];
    let tint,texture,bone=0,anchor=null,lids;
    function ink(c,t){
      if(!colors.has(c)) colors.set(c,new T.Color(c));
      tint=colors.get(c);texture=t;
    }
    function vertex(x,y,z,f,u,v){
      if(anchor){spot.set(x,y,z).applyMatrix4(anchor);x=spot.x;y=spot.y;z=spot.z}
      p.push(x,y,z); bones.push(bone); color.push(tint.r*f,tint.g*f,tint.b*f);
      // The tape and tinted lens share the last square of the kit atlas.
      const lower=wearable&&texture>=7;
      uv.push((((lower?7:texture)%4)*256+5+246*u)/1024,
        1-((lower?256+(texture-7)*128:(texture>>2)*256)+5+(lower?118:246)*(1-v))/512);
    }
    function quad(a,b,c,d,col,t=0,f=1){
      const i=p.length/3;ink(col,t);
      vertex(...a,f*.85,0,0);vertex(...b,f*.85,1,0);
      vertex(...c,f,1,1);vertex(...d,f,0,1);
      id.push(i,i+1,i+2,i+2,i+3,i);
    }
    // Horizontal cross-sections [height, half width, half depth, depth shift,
    // brightness, side shift]. Optional rounded-square exponent for hard goods.
    function form(x,y,z,rows,n,col,t=0,rx=0,ry=0,rz=0,power=1,fold=0){
      ink(col,t);
      if(rx.isQuaternion)rot.copy(rx);else rot.setFromEuler(euler.set(rx,ry,rz));
      const first=p.length/3, steps=n+1, low=rows[0][0],height=rows.at(-1)[0]-low;
      if(wearable&&n>=9)rings.push([first,n,rows.length,2]);
      for(let j=0;j<rows.length;j++){
        const [h,w,d,dz=0,f=1,dx=0]=rows[j];
        if(wearable)seams.push(first+j*steps,first+j*steps+n);
        const phase=(j%2)*.096*fold;
        for(let i=0;i<=n;i++){
          const a=i/n*tau+phase,s=Math.sin(a),c=Math.cos(a);
          const ripple=1+Math.sin(5*a+j*4.7)*.047*fold;
          const off=fold*.005*Math.cos(3*a+j);
          vec.set(dx+w*Math.sign(s)*Math.abs(s)**power*ripple,h+off,
            dz+d*Math.sign(c)*Math.abs(c)**power*ripple).applyQuaternion(rot);
          // Project the cloth across a broad pouch face. Mapping by angle
          // alone stretches a few texels over the middle of its rounded lid.
          const across=wearable&&power<.72?.5+.48*Math.sign(s)*Math.abs(s)**power:i/n;
          vertex(x+vec.x,y+vec.y,z+vec.z,f*(1+off*17),across,(h-low)/height);
          if(i<n && j){
            const q=first+j*steps+i;
            id.push(q-steps,q-steps+1,q,q,q-steps+1,q+1);
          }
        }
      }
      // Separate caps keep the broad faces of visors, packs and boots flat.
      const placed=anchor;anchor=null;
      for(const top of [false,true]){
        const k=first+(top?rows.length-1:0)*steps, b=p.length/3;
        for(let i=0;i<n;i++){
          const q=(k+i)*3;
          vertex(p[q],p[q+1],p[q+2],top?1:.6,.5+.5*Math.sin(i/n*tau),.5+.5*Math.cos(i/n*tau));
        }
        for(let i=1;i<n-1;i++){
          if(top) id.push(b,b+i,b+i+1);
          else id.push(b,b+i+1,b+i);
        }
      }
      anchor=placed;
    }
    function box(x,y,z,w,h,d,col,t=0,rx=0,ry=0,rz=0){
      rot.setFromEuler(euler.set(rx,ry,rz));
      const vs=[];
      for(let k=0;k<8;k++){
        vec.set((k&1?.5:-.5)*w,(k&2?.5:-.5)*h,(k&4?.5:-.5)*d).applyQuaternion(rot);
        vs.push([x+vec.x,y+vec.y,z+vec.z]);
      }
      quad(vs[4],vs[5],vs[7],vs[6],col,t);
      quad(vs[1],vs[0],vs[2],vs[3],col,t);
      quad(vs[0],vs[4],vs[6],vs[2],col,t,.84);
      quad(vs[5],vs[1],vs[3],vs[7],col,t,.84);
      quad(vs[6],vs[7],vs[3],vs[2],col,t,1.13);
      quad(vs[0],vs[1],vs[5],vs[4],col,t,.52);
    }
    function tube(a,b,r,col,t=0,n=6){
      const q=new V(...b).sub(new V(...a)),len=q.length();
      const rX=Math.atan2(q.z,q.y), rZ=-Math.asin(q.x/len);
      form(...a,[[0,r,r],[len,r,r]],n,col,t,rX,0,rZ);
    }
    // Rounded, tapered segment for fingers, straps, pouches and rolled cloth.
    function seg(a,b,r0,r1,col,t=2,n=7,flat=1,f=1){
      const d=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length();
      // At arm's length a fingertip is only a few pixels across.
      if(wearable)n=Math.max(5,n-2);
      form(...a,[[-r0*.62,r0*.6*flat,r0*.6,0,.8*f],[-r0*.1,r0*flat,r0,0,f],[len+r1*.1,r1*flat,r1,0,f],
        [len+r1*.62,r1*.6*flat,r1*.6,0,.9*f]],n,col,t,new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize()));
    }
    function sweep(points,radii,n,col,t=2,flat=1,light=()=>1){
      ink(col,t);
      const first=p.length/3,m=points.length,dir=new V(),u=new V(),w=new V();
      if(wearable&&n>=6)rings.push([first,n,m,0]);
      for(let j=0;j<m;j++){
        const a=points[Math.max(0,j-1)],b=points[Math.min(m-1,j+1)];
        dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        u.set(points[j][0],0,points[j][2]+.0001).normalize();
        u.addScaledVector(dir,-u.dot(dir)).normalize();w.crossVectors(dir,u);
        for(let i=0;i<=n;i++){
          const q=i/n*tau,r=radii[j]*(1+.09*Math.sin(3*q+j*1.9)),c=Math.cos(q)*r*flat,k=Math.sin(q)*r;
          vertex(points[j][0]+u.x*c+w.x*k,points[j][1]+u.y*c+w.y*k,points[j][2]+u.z*c+w.z*k,
            light(j,i)*(.86+.14*Math.sin(q*3+j)),.3+.22*(j%2),i/n);
          if(i<n&&j){const q=first+j*(n+1)+i,l=q-n-1;id.push(l,l+1,q,q,l+1,q+1)}
        }
      }
    }
    // Smooth double-sided cloth. bones names the joint carrying each row.
    function sheet(rows,joints,col,t,shade=()=>1){
      ink(col,t);
      const n=rows[0].length;
      for(const back of [0,1]){
        const first=p.length/3;
        if(wearable&&n>=9)rings.push([first,n-1,rows.length,0]);
        rows.forEach((row,j)=>row.forEach((q,i)=>{
          bone=joints[j];vertex(...q,shade(j,i)*(back?.55:1),i/(n-1)*1.6%1,j/(rows.length-1));
          if(i&&j){const k=first+j*n+i,l=k-n;back?id.push(l-1,k-1,l,l,k-1,k):id.push(l-1,l,k-1,l,k,k-1)}
        }));
      }
    }
    // Bone and placement for everything that follows.
    function on(index,matrix=null){bone=index;anchor=matrix}
    function sew(first,end,{ids,mix}){
      for(let k=first;k<end;k++)blend.push([k,ids,mix]);
    }
    function trim(paint){const from=id.length;paint();fine.push([from,id.length])}
    // One-sided curved panel. Its winding follows the given outward side.
    function panel(rows,out,col,t,shade=()=>1){
      ink(col,t);
      const first=p.length/3,n=rows[0].length,m=rows.length,j=m>>1,i=n>>1;
      e1.fromArray(rows[j][i]).sub(vec.fromArray(rows[j-1][i]));
      e2.fromArray(rows[j][i]).sub(vec.fromArray(rows[j][i-1]));
      const flip=e2.cross(e1).dot(vec.fromArray(out))>0;
      rows.forEach((row,j)=>row.forEach((q,i)=>{
        vertex(...q,shade(j,i),i/(n-1),1-j/(m-1));
        if(i&&j){const k=first+j*n+i,l=k-n;flip?id.push(l-1,l,k-1,l,k,k-1):id.push(l-1,k-1,l,l,k-1,k)}
      }));
    }
    // The eye inlay and its closed pose share the kit's existing draw.
    function eyes(depth,look,pelvis,tones){
      const first=p.length/3,{points,ids,closed,globe}=eyePair(depth,look);
      for(const [x,y,z,tone] of points){
        // Catch lights survive the shade under a helmet. The lower iris
        // sees more sky than the portion tucked behind the upper lid.
        const light=tone===8?2.9:tone===1?.78+.88*smooth(.002,-.004,y-look.y[+(x>0)]):1;
        ink(tones[tone],0);vertex(-x-pelvis.x,y-pelvis.y,-z-pelvis.z,light,.5,.5);
      }
      for(const k of ids)id.push(first+k);
      lids={start:first*3,count:points.length*3,closed,globe};
    }
    // Cut a ribbon out of the sleeve's actual topology. Interpolate the skin
    // weights at the cut so it hugs the bicep while the shoulder rolls.
    function band(arm,fore,pelvis,side,station,col,part='Arm',fabric=7,width=.0185){
      const {points,triangles}=sleeve(arm,fore,pelvis,side,part);
      for(const q of points)q.h=q.along-station+.083*q.u-.054*q.v;
      function cut(poly,limit){
        const out=[];
        if(!poly.length)return out;
        let a=poly.at(-1);
        for(const b of poly){
          if((a.h>limit)!==(b.h>limit)){
            const t=(limit-a.h)/(b.h-a.h),w={};
            for(const j in a.w)w[j]=(1-t)*a.w[j];
            for(const j in b.w)w[j]=(w[j]||0)+t*b.w[j];
            out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,
              u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t,h:limit,w});
          }
          if(limit>0?b.h<=limit:b.h>=limit)out.push(b);
          a=b;
        }
        return out;
      }
      anchor=null;ink(col,fabric);
      for(const tri of triangles){
        const a=tri[0].h,b=tri[1].h,c=tri[2].h;
        if(Math.min(a,b,c)>width||Math.max(a,b,c)<-width)continue;
        const poly=cut(cut(tri,width),-width);
        if(poly.length<3)continue;
        const first=p.length/3;
        for(const q of poly){
          const joints=Object.keys(q.w).sort((a,b)=>q.w[b]-q.w[a]).slice(0,4);
          const sum=joints.reduce((s,j)=>s+q.w[j],0),mix=joints.map(j=>Math.round(q.w[j]*255/sum));
          mix[0]+=255-mix.reduce((s,v)=>s+v,0);
          blend.push([p.length/3,joints,mix]);
          vertex(q.x,q.y,q.z,.96-.1*q.h/width,.5+Math.atan2(q.v,q.u)/tau,.5-.5*q.h/width);
        }
        for(let k=2;k<poly.length;k++)id.push(first,first+k-1,first+k);
      }
    }
    // Both detail levels use the same skinned vertices. Reverse winding on
    // the mirrored support hand before the garment normals are baked.
    function glove({xyz,near,far,surface,count},joints,right,fabric,armor){
      const start=p.length/3;
      const emit=(indices,to)=>{
        for(let i=0;i<indices.length;i+=3){
          to.push(start+indices[i],start+indices[i+(right?1:2)],start+indices[i+(right?2:1)]);
        }
      };
      for(let i=0;i<count;i++){
        const k=i*10,offset=k+(right?4:7);
        const a=surface[offset],b=surface[offset+1],c=surface[offset+2];
        if(a||b||c)blend.push([start+i,joints,[255-a-b-c,a,b,c]]);
        ink(surface[k+3]?armor:fabric,2);
        vertex(xyz[3*i]/50000,xyz[3*i+1]/50000,xyz[3*i+2]/50000,
          surface[k+2]/146,surface[k]/255,surface[k+1]/255);
      }
      trim(()=>emit(near,id));
      gloves.push(fine.at(-1));
      emit(far,distantHands);
    }
    function skinned(pelvis,outfit,extras,stitch){
      // Preserve the baked occlusion on the original indexed vertices.
      // The squad bake predates the eyelids. The extra field gear carries
      // its own edge and contact shading.
      const baked=outfit<4&&lids?lids.start/3:p.length/3;
      if(extras)extras();
      const solid=p.length/3;
      if(stitch)trim(stitch);
      const g=new T.BufferGeometry(),far=new T.BufferGeometry(),n=p.length/3;
      g.userData.hitVertices=solid;far.casterVertices=solid;
      g.setIndex(id);
      const at=new Float32Array(n*3),weights=new Uint8Array(n*4),index=new Uint8Array(n*4);
      for(let i=0;i<n;i++){
        at[3*i]=-(p[3*i]+pelvis.x);at[3*i+1]=p[3*i+1]+pelvis.y;at[3*i+2]=-(p[3*i+2]+pelvis.z);
        index[4*i]=bones[i];weights[4*i]=255;
      }
      for(const [v,ids,mix] of blend)for(let j=0;j<4;j++){
        index[v*4+j]=ids[j]||0;weights[v*4+j]=mix[j]||0;
      }
      const shade=garmentShade(outfit,true,n)||garmentShade(outfit,true,baked);
      if(shade)for(let i=0;i<shade.length;i++){
        const ambient=1-.84*shade[i]/255;
        color[3*i]*=ambient;color[3*i+1]*=ambient;color[3*i+2]*=ambient;
      }
      g.setAttribute('position',new T.BufferAttribute(at,3));
      g.setAttribute('color',new T.Float32BufferAttribute(color,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('skinIndex',new T.BufferAttribute(index,4));
      g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
      garmentNormals(g);
      // UVs wrap on the front of a pouch. Average just the seam, leaving
      // the deliberately hard edges at the ends of each volume alone.
      const normal=g.attributes.normal;
      for(let k=0;k<seams.length;k+=2){
        const a=seams[k],b=seams[k+1];
        vec.fromBufferAttribute(normal,a).add(spot.fromBufferAttribute(normal,b)).normalize();
        normal.setXYZ(a,vec.x,vec.y,vec.z);normal.setXYZ(b,vec.x,vec.y,vec.z);
      }
      for(const [k,v] of Object.entries(g.attributes))far.setAttribute(k,v);
      // Use the reduced gloves while the face and equipment still resolve.
      // Both index lists refer to the same skinned, articulated hands.
      function simplify(runs){
        const full=g.index.array,omitted=runs.reduce((n,[a,b])=>n+(b-a),0);
        const list=new full.constructor(full.length-omitted+distantHands.length);
        let start=0,out=0;
        for(const [a,b] of runs){
          list.set(full.subarray(start,a),out);out+=a-start;start=b;
        }
        list.set(full.subarray(start),out);
        list.set(distantHands,full.length-omitted);
        return list;
      }
      const middle=skinGeometry(g).setIndex(new T.BufferAttribute(simplify(gloves),1));
      const coarse=simplify(fine);
      far.setIndex(new T.BufferAttribute(coarse,1));
      // At 85 px/m a pouch spans about seven pixels. Collapse pairs of
      // columns on the walls and both hard caps together. Keep the last
      // column at the UV seam and four sides on the narrow scarf rolls.
      const skip=new Uint8Array(solid);
      for(const [first,width,rows,caps] of rings){
        if(first>=solid)break;
        let k=first;
        for(let row=0;row<rows+caps;row++){
          for(let i=1;i<width;i+=width===6?3:2)skip[k+i]=1;
          k+=width+(row<rows);
        }
      }
      const reduced=new coarse.constructor(coarse.length);
      let size=0;
      for(let i=0;i<coarse.length;i+=3){
        const x=coarse[i],y=coarse[i+1],z=coarse[i+2];
        const a=x-skip[x],b=y-skip[y],c=z-skip[z];
        if(a===b||b===c||a===c)continue;
        reduced[size++]=a;reduced[size++]=b;reduced[size++]=c;
      }
      const low=skinGeometry(far).setIndex(new T.BufferAttribute(reduced.slice(0,size),1));
      return {near:g,middle,far:low,shadow:far,lids};
    }
    function finish(parent,mat=cloth){
      const g=new T.BufferGeometry();
      g.setIndex(id);
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(color,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
      // The finished mesh owns typed copies. The helicopter's animation
      // shares a closure with its builders, so release their staging arrays.
      p.length=id.length=uv.length=color.length=bones.length=0;
      const m=new T.Mesh(g,mat);
      m.receiveShadow=true; parent.add(m); return m;
    }
    return {get count(){return p.length/3},form,box,tube,quad,finish,seg,sweep,sheet,on,sew,trim,band,skinned,glove,panel,eyes};
  }

  const flashTex=painted(128,128,c=>{
    c.translate(64,64);
    const g=c.createRadialGradient(0,0,1,0,0,63);
    g.addColorStop(0,'#fff');g.addColorStop(.14,'#ffffdc');g.addColorStop(.29,'#ffcb60cc');
    g.addColorStop(.63,'#ed811942');g.addColorStop(1,'#e1760000');
    c.fillStyle=g;
    for(let i=0;i<10;i++){
      c.beginPath();c.moveTo(0,-10);c.lineTo(30+rnd()*34,-6+rnd()*12);c.lineTo(0,14);c.fill();c.rotate(.63);
    }
    c.globalAlpha=.43;c.fillRect(-64,-64,128,128);
  });
  const flashMat=new T.SpriteMaterial({map:flashTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  // Solve in actor coordinates. Each imported rig has different bone rolls,
  // lengths and rest rotations, so keep the bind orientations for retargeting.
  const Quat=T.Quaternion, identity=new Quat(), tempQ=new Quat(), footQ=new Quat();
  const along=new V(),normal=new V(),knee=new V(),end=new V(),handTarget=new V(),actual=new V();
  function poseJoint(joint,rotation,parent=identity) {
    // Only the final orientation needs Three's quaternion-to-Euler sync.
    tempQ.copy(parent).invert().premultiply(joint.inverseParent).multiply(rotation);
    joint.bone.quaternion.multiplyQuaternions(tempQ,joint.rotation);
  }
  // A two-bone limb. root follows a moving clavicle or pelvis, base carries that
  // parent's rotation, and hinge is the way the joint folds in the bind pose.
  function link(first,second,last,hinge,twist,wristTwist=false){
    const ab=second.pos.clone().sub(first.pos),bc=last.pos.clone().sub(second.pos);
    return {first,second,last,upperRotation:new Quat(),lowerRotation:new Quat(),root:first.pos.clone(),base:new Quat(),
      l1:ab.length(),l2:bc.length(),u:ab.normalize(),v:bc.normalize(),hinge,twist,wristTwist};
  }
  const folded=new V(),spinQ=new Quat();
  // Turn a segment about its own axis so the joint folds the way cloth and pads expect.
  function alignHinge(q,axis,chain){
    folded.copy(chain.hinge).applyQuaternion(q).addScaledVector(axis,-folded.dot(axis));
    const size=folded.length();
    if(size<.05)return;
    folded.divideScalar(size);
    const c=folded.dot(normal),s=axis.x*(folded.y*normal.z-folded.z*normal.y)+axis.y*(folded.z*normal.x-folded.x*normal.z)+axis.z*(folded.x*normal.y-folded.y*normal.x);
    q.premultiply(spinQ.setFromAxisAngle(axis,Math.atan2(s,c)*chain.twist));
  }
  function solve(chain,target,x,y,z) {
    const {first,second,upperRotation,lowerRotation,l1,l2,u,v}=chain;
    const a=chain.root, length=Math.max(.00001,along.subVectors(target,a).length());
    along.multiplyScalar(1/length);
    const d=Math.min(l1+l2-.0002,Math.max(Math.abs(l1-l2)+.001,length));
    const t=(l1*l1-l2*l2+d*d)/(2*d),reach=Math.sqrt(Math.max(0,l1*l1-t*t));
    normal.set(x,y,z);normal.addScaledVector(along,-normal.dot(along)).normalize();
    knee.copy(a).addScaledVector(along,t).addScaledVector(normal,reach);
    actual.copy(a).addScaledVector(along,d);
    upperRotation.setFromUnitVectors(u,along.subVectors(knee,a).normalize());
    alignHinge(upperRotation,along,chain);
    lowerRotation.setFromUnitVectors(v,along.subVectors(actual,knee).normalize());
    alignHinge(lowerRotation,along,chain);
    poseJoint(first,upperRotation,chain.base);
    // placeHand adds the wrist twist before writing an armed forearm.
    if(!chain.wristTwist)poseJoint(second,lowerRotation,upperRotation);
  }
  // ---- Opposing force wardrobe -------------------------------------------------
  // The clothing painter and skinned accessories share the same palette.
  // After editing the palette or the skinned gear, run python tools/bake-outfits.py.
  const looks=[
    {jacket:0x68664a,trousers:0x695944,vest:0x786647,boots:0x5d4530,glove:0x403a2e,wrap:'net',ink:0x3c3831,cloth:0xb6af9d},
    {jacket:0x474947,trousers:0x545047,vest:0x303436,boots:0x2b2927,glove:0x25282a,wrap:'mask',cloth:0x2d2e30},
    {jacket:0x826e50,trousers:0x4d5043,vest:0x594432,boots:0x6a4c30,glove:0x54402c,wrap:'cap',cloth:0x5e6146,camo:[0x54432e,0x988260]},
    {jacket:0x5b5f42,trousers:0x595843,vest:0x484b35,boots:0x3a3027,glove:0x34352b,wrap:'net',ink:0x92372d,cloth:0xb9a591,camo:[0x2f3a25,0x4a3828]}
  ];
  const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const outfits=[],shapes=new Map();
  let boneOrder=[],holding=null,tailor;
  // The two scans use immutable topology, UVs and skinning across all dyes.
  function skinGeometry(base){
    const g=new T.BufferGeometry();
    g.setIndex(base.index);
    for(const [name,a] of Object.entries(base.attributes))g.setAttribute(name,a);
    return g;
  }
  // Keep the original index key if a depth-only simplification exists.
  // Otherwise the new distant silhouette is cheaper for both passes.
  function kitShadow(near,middle,far,original){
    if(casterShapes.get(casterKey(original))?.before===original.index.count)far.shadowGeometry=original;
    near.shadowGeometry=middle.shadowGeometry=far.shadowGeometry||far;
  }
  // Signed regions in bind space. The person faces +Z here.
  const gloveLine=(u,y)=>(u-.452)*.62-(y-.972)*.78;
  function vestMask(x,y,z){
    const u=Math.abs(x),side=1-smooth(.182,.205,u);
    const body=smooth(1.045,1.06,y)*(1-smooth(1.292,1.312,y))*side;
    const strap=smooth(1.28,1.3,y)*smooth(.052,.064,u)*(1-smooth(.112,.126,u));
    const bib=smooth(1.05,1.07,y)*(1-smooth(1.335,1.35,y))*(1-smooth(.092,.106,u));
    return Math.max(body,strap,bib);
  }
  function eyeSlot(x,y,z){
    const u=Math.abs(x);
    return z>.005&&u<.071&&y>1.619+.09*u*u/.07&&y<1.676-1.3*u*u;
  }
  // Parts of the scanned UV islands run right up to unpainted texels.
  // Accumulate inward directions only on open edges in the face and neck.
  // A small inset keeps the pupils, brows and lip line in place while
  // preventing black lines when seen across the cheek at a grazing angle.
  function portraitUV(g){
    const {position:p,uv}=g.attributes,index=g.index.array,edges=new Map();
    const inset=uv.clone();
    for(let i=0;i<index.length;i+=3){
      const k=index[i];
      if(p.getY(k)<1.405||p.getY(k)>1.725||Math.abs(p.getX(k))>.135)continue;
      for(let j=0;j<3;j++){
        const a=index[i+j],b=index[i+(j+1)%3];
        if(!edges.delete(b*65536+a))edges.set(a*65536+b,index[i+(j+2)%3]);
      }
    }
    for(const [key,c] of edges){
      const a=key>>>16,b=key&65535;
      const dx=uv.getX(b)-uv.getX(a),dy=uv.getY(b)-uv.getY(a);
      const area=dx*(uv.getY(c)-uv.getY(a))-dy*(uv.getX(c)-uv.getX(a));
      const scale=Math.sign(area)*Math.min(.045,.00094/Math.hypot(dx,dy));
      for(const j of [a,b]){
        if(p.getY(j)>1.677||p.getY(j)<1.455||Math.abs(p.getX(j))>.09)continue;
        inset.setXY(j,bound01(inset.getX(j)-dy*scale,0,1),bound01(inset.getY(j)+dx*scale,0,1));
      }
    }
    return inset;
  }
  // Build the shared body once, then fit just the face for each style of wrap.
  function tailorBody(mesh,joints){
    // Reuse the base image to distinguish bare forearms at the sleeve cuff.
    const N=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=N;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.drawImage(mesh.material.map.image,0,0,N,N);
    const source=c.getImageData(0,0,N,N).data;
    // Tailor the silhouette: loose sleeves, bloused trousers, boot shafts, a
    // padded vest and gathered face cloth. Skin weights remain untouched.
    const from=mesh.geometry,p=from.attributes.position.clone(),{normal:n,uv}=from.attributes;
    const hands=['LeftHand','RightHand'].map(name=>{const j=joints[name].abs;return new V(-j.x,j.y,-j.z)});
    const v=new V();
    // The scan stores signed 16-bit coordinates at 1/16000 m. Each rounded
    // half-millimetre coordinate fits in 14 bits, so one number keys a seam.
    const groups=new Map(),seam=new Uint16Array(p.count),face=[];
    const sum=new Float64Array(3*p.count);
    for(let k=0;k<p.count;k++){
      const key=(Math.round(p.getX(k)*2e3)*16384+Math.round(p.getY(k)*2e3))*16384+Math.round(p.getZ(k)*2e3);
      let slot=groups.get(key);
      if(slot===undefined){slot=groups.size;groups.set(key,slot)}
      seam[k]=slot;
      sum[slot*3]+=n.getX(k);sum[slot*3+1]+=n.getY(k);sum[slot*3+2]+=n.getZ(k);
    }
    const count=groups.size,m=new V();
    function normalize(values){
      for(let j=0;j<3*count;j+=3)m.fromArray(values,j).normalize().toArray(values,j);
    }
    normalize(sum);
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),y=p.getY(k),z=p.getZ(k),u=Math.abs(x),wrist=gloveLine(u,y);
      m.fromArray(sum,seam[k]*3);
      v.set(x,y,z);
      if(y>1.44&&u<.125){
        face.push(k);
        continue;
      }else if(wrist>-.018&&u>.33){
        const w=hands[x>0?0:1];
        // The sculpted glove takes over from the wrist forward.
        v.sub(w).multiplyScalar(wrist>.02?.3:.92).add(w);
      }else if(u>.2&&y>.93){
        const px=(Math.min(N-1,uv.getY(k)*N|0)*N+Math.min(N-1,uv.getX(k)*N|0))*4;
        const skin=source[px]>source[px+2]*1.33;
        const along=smooth(-.05,-.1,wrist),ripple=Math.sin((u-y)*78+z*24)*.0043+Math.sin((u+y)*41+z*60)*.0027;
        const elbow=1-smooth(.012,.155,Math.abs(y-1.15));
        v.addScaledVector(m,(skin?.0035+along*.014:.006)+ripple*(.62+.55*elbow)+.003*elbow);
      }else if(y<.285){
        const cx=Math.sign(x)*(.157-.052*(y-.149)),cz=-.007+.08*(y-.149);
        if(y>.1){
          const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz)||1,target=.05+.055*(y-.1)+.012*Math.max(0,dz)/r;
          const s=smooth(.1,.135,y)*.92;
          v.x=cx+dx/r*(r+(target-r)*s);v.z=cz+dz/r*(r+(target-r)*s);
        }else v.addScaledVector(m,.0025);
      }else if(y<.95){
        const blouse=smooth(.275,.32,y)*(1-smooth(.33,.46,y)),ripple=Math.sin(y*92+4*Math.atan2(z,x-Math.sign(x)*.14))*.0042*smooth(.8,.5,y);
        v.addScaledVector(m,.0055+.0175*blouse+ripple);
        if(blouse>0)v.y-=.011*blouse;
      }else{
        const vest=vestMask(x,y,z);
        v.addScaledVector(m,.004+.0155*vest);
      }
      p.setXYZ(k,v.x,v.y,v.z);
    }
    const smoothNormals=new Float64Array(3*count),portrait=portraitUV(from);
    return wrap=>{
      const geometry=skinGeometry(from),position=p.clone();
      geometry.setAttribute('uv',portrait);
      for(const k of face){
        const x=p.getX(k),y=p.getY(k),z=p.getZ(k),u=Math.abs(x);
        v.set(x,y,z);m.fromArray(sum,seam[k]*3);
        if(wrap!=='cap'){
          const crown=Math.min(1,Math.max(0,(y-1.67)*12));
          v.x*=1-.075*crown;v.z=v.z*(1-.08*crown);v.y-=.012*crown;
          const open=eyeSlot(x,y,z)?0:1;
          // Bridge over the lips and beard: a tensioned wrap has no mouth.
          const cheek=smooth(1.489,1.525,y)*(1-smooth(1.597,1.623,y))*smooth(.017,.068,z);
          const fold=Math.sin(y*113+Math.atan2(x,z)*2);
          const plane=.113+.19*(y-1.51)-5*u*u+(wrap==='net'?.0035:.0012)*fold;
          v.addScaledVector(m,open*(wrap==='net'?.0085+.0032*fold:.0035));
          v.z+=cheek*(plane-v.z)*.96;
        }else if(y>1.68){
          const under=smooth(1.68,1.72,y);
          v.x*=1-.12*under;v.z*=1-.11*under;v.y-=.007*under;
        }
        position.setXYZ(k,v.x,v.y,v.z);
      }
      // Recompute smooth normals across seams after tailoring.
      geometry.setAttribute('position',position);
      garmentNormals(geometry);
      const fresh=geometry.attributes.normal;
      smoothNormals.fill(0);
      for(let k=0;k<p.count;k++){
        const j=seam[k]*3;
        smoothNormals[j]+=fresh.getX(k);smoothNormals[j+1]+=fresh.getY(k);smoothNormals[j+2]+=fresh.getZ(k);
      }
      normalize(smoothNormals);
      for(let k=0;k<p.count;k++){
        const j=seam[k]*3;
        fresh.setXYZ(k,smoothNormals[j],smoothNormals[j+1],smoothNormals[j+2]);
      }
      return geometry;
    };
  }
  // Front of a face at a point in bind space, from the triangles around it.
  function faceDepth({attributes:{position:p},index},x0,x1,y0,y1){
    const near=[],ids=index.array;
    for(let k=0;k<ids.length;k+=3){
      const a=ids[k],b=ids[k+1],c=ids[k+2];
      const ax=p.getX(a),bx=p.getX(b),cx=p.getX(c),ay=p.getY(a),by=p.getY(b),cy=p.getY(c),az=p.getZ(a);
      if(az<.03||Math.max(ax,bx,cx)<x0||Math.min(ax,bx,cx)>x1||Math.max(ay,by,cy)<y0||Math.min(ay,by,cy)>y1)continue;
      const d=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(d>1e-9)near.push([ax,ay,az,bx-ax,by-ay,p.getZ(b)-az,cx-ax,cy-ay,p.getZ(c)-az,d]);
    }
    return (x,y,limit=1)=>{
      let z=0;
      for(const [ax,ay,az,bx,by,bz,cx,cy,cz,d] of near){
        const v=((x-ax)*cy-(y-ay)*cx)/d,w=(bx*(y-ay)-by*(x-ax))/d,q=az+v*bz+w*cz;
        if(v>-.01&&w>-.01&&v+w<1.01&&q<limit)z=Math.max(z,q);
      }
      return z;
    };
  }
  // The scans only hold about fifteen texels across an eye. Lay a moist
  // globe, iris and two lids over each one. The lids overlap the iris, and
  // no two eyes share quite the same opening or line of sight.
  // Tones: pupil, iris, limbus, white, shaded white, lashes, lid, waterline, glint.
  function eyePair(depth,{x,y,wide=.0148,open=1,gaze=[0,0],droop=0,bag=.0015,limit}){
    const points=[],ids=[],closed=[],columns=8;
    let globe;
    for(const side of [-1,1]){
      const cx=side>0?x[1]:x[0],cy=side>0?y[1]:y[0],lift=open*(1+side*droop);
      // Inner corner first. It sits a little lower than the outer one.
      const span=u=>side*wide*(u*(u<0?.96:1.05)),tilt=u=>.0011*u;
      const high=u=>.0050*lift*(1-Math.abs(u)**2.3)*(1-.13*u)+tilt(u);
      const low=u=>-.0047*(.55+.45*open)*(1-Math.abs(u)**2.1)*(1+.16*u)+tilt(u);
      const at=(a,b,proud)=>[cx+a,cy+b,depth(cx+a,cy+b,limit)+.0008+.0021*Math.max(0,1-(a/wide)**2)*Math.max(0,1-(b/.009)**2)+proud];
      const put=(a,b,proud,tone)=>points.push([...at(a,b,proud),tone])-1;
      const tri=(a,b,c)=>side>0?ids.push(a,b,c):ids.push(a,c,b);
      const strip=(rows)=>{for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++){
        const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i-1],d=rows[j][i];tri(a,c,b);tri(b,c,d);
      }};
      const along=(edge,offset,proud,tone)=>Array.from({length:columns+1},(_,i)=>{
        const u=i/columns*2-1;return put(span(u),edge(u)+offset*(1-.55*u*u),proud,tone(i));
      });
      // The lid shades the top of the globe, and both corners turn away.
      strip([along(high,.0003,0,()=>4),along(u=>.4*high(u)+.6*low(u),0,0,i=>i%columns<2||i>columns-2?4:3),along(low,-.0003,0,i=>i<2?7:i>columns-2?4:3)]);
      // A sagging lid and the lower rim both crop the edge of the iris.
      const ix=gaze[0],iy=.0002+gaze[1];
      const disc=(r0,r1,t0,t1,proud,n)=>{
        const rings=[r0,r1].map((r,j)=>Array.from({length:n+1},(_,i)=>{
          const q=i/n*tau,a=ix+r*Math.sin(q),u=Math.max(-1,Math.min(1,side*a/wide));
          return put(a,Math.max(low(u),Math.min(high(u),iy+r*Math.cos(q))),proud,j?t1:t0);
        }));
        for(let i=0;i<n;i++){
          const [a,b,c,d]=[rings[0][i],rings[0][i+1],rings[1][i],rings[1][i+1]];
          if(r0)ids.push(a,b,c,b,d,c);else ids.push(a,d,c);
        }
      };
      disc(.0021,.0051,1,1,.0003,11);disc(.0051,.0060,1,2,.0003,11);disc(0,.0023,0,0,.0006,8);
      // Reflection of the nearest opening, off centre on the cornea.
      const g=[[-.0020,.0011],[-.0011,.0008],[-.0009,.0020],[-.0017,.0023]].map(([a,b])=>put(ix+a,iy+b,.0009,8));
      ids.push(g[0],g[1],g[2],g[0],g[2],g[3]);
      globe??=points.length*3;
      // The upper lid travels farther. At full closure both margins meet
      // on the same arc, high over the iris and tucked in at the corners.
      const brow=along(high,.0037,-.0005,()=>6),fold=along(high,.0007,.0013,()=>6),lash=along(high,-.0003,.0011,()=>5);
      const rim=along(low,.0001,.0006,()=>7);
      strip([brow,fold,lash]);
      strip([rim,along(low,-bag,-.0002,()=>6)]);
      for(let k=0;k<=columns;k++){
        const b=points[lash[k]],c=points[rim[k]],u=k/columns*2-1;
        const h=blend(b[1],c[1],.81),z=Math.max(b[2],c[2])+.0012-.0021*u**4;
        // Triples of position offset, closed height and depth in bind space.
        closed.push(3*fold[k]+1,h+.001-.0005*u*u,z+.0005,3*lash[k]+1,h,z,3*rim[k]+1,h,z);
      }
    }
    return {points,ids,closed:new Float32Array(closed),globe};
  }
  // Make one private position buffer on the first visible blink. Keep the
  // kit that hit tests captured immutable, including its full-detail eyes.
  function blink(piece,shut){
    if(shut===piece.shut)return;
    const {start,count,closed,globe}=piece.lids;
    if(!piece.rest){
      piece.rest=piece.near.attributes.position;
      const position=piece.rest.clone().setUsage(T.DynamicDrawUsage);
      for(const level of ['near','middle']){
        const original=piece[level],g=skinGeometry(original),pack=original.pack;
        g.shadowGeometry=original.shadowGeometry;
        g.setAttribute('position',position);
        if(pack){
          g.pack=skinGeometry(g).setIndex(pack.index);
          g.pack.shadowGeometry=pack.shadowGeometry;
        }
        if(piece.mesh.geometry===original)piece.mesh.geometry=g;
        else if(pack&&piece.mesh.geometry===pack)piece.mesh.geometry=g.pack;
        piece[level]=g;
      }
    }
    const p=piece.near.attributes.position,from=piece.rest.array;
    for(let k=0;k<closed.length;k+=3){
      const j=start+closed[k];
      p.array[j]=blend(from[j],closed[k+1],shut);
      p.array[j+1]=blend(from[j+1],closed[k+2],shut);
    }
    // Tuck the globes behind the skin at full closure so no white shows
    // at grazing angles. Restore them as soon as the lids part.
    if(shut===1||piece.shut===1){
      const recess=shut===1?.006:0;
      for(let j=start+2;j<start+globe;j+=3){
        p.array[j]=from[j]-recess;
        p.array[j+count/2]=from[j+count/2]-recess;
      }
    }
    p.clearUpdateRanges();p.updateRanges.push(piece.lids);p.needsUpdate=true;
    piece.shut=shut;
  }
  function dress(i,mesh,joints){
    if(outfits[i])return outfits[i];
    const look=looks[i];
    const map=new T.Texture(combatCloth[i]);map.needsUpdate=true;
    map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
    const material=new T.MeshLambertMaterial({map});
    if(!shapes.has(look.wrap)){
      tailor??=tailorBody(mesh,joints);
      shapes.set(look.wrap,tailor(look.wrap));
    }
    const surface=shapes.get(look.wrap),geometry=skinGeometry(surface),p=geometry.attributes.position;
    const shade=garmentShade(i+4,false,p.count);
    if(shade){
      const dye=new Uint8Array(p.count*3);
      for(let k=0;k<p.count;k++){
        dye[k*3]=dye[k*3+1]=dye[k*3+2]=Math.round(255-.84*shade[k]);
      }
      geometry.setAttribute('color',new T.BufferAttribute(dye,3,true));
      material.vertexColors=true;
    }
    const made=outfits[i]={geometry,material,surface};
    made.gear=loadout(i,geometry,joints,look);
    if(outfits.filter(Boolean).length===looks.length)tailor=null;
    return made;
  }

  /*@@include(actorHands.js)*/

  // Everything carried by one fighter: a second skinned draw on the same bones.
  function loadout(i,geometry,joints,look,light=false){
    const b=batch(true),{form,box,tube,quad,seg,sweep,sheet,on,trim,panel,eyes}=b;
    const pelvis=joints.Hips.abs,at=name=>joints[name].pos,p=geometry.attributes.position;
    const bone=name=>boneOrder.indexOf(name),web=0x37332a,metalTone=0x74736b;
    // Depth of the clothed body at a chest coordinate, front (-1) or back (1).
    // Index just the torso, in 2 cm strips. The barycentric tolerance below
    // can extend a hit by up to 2% of a triangle's span beyond its edges.
    const faces=geometry.index.array,strips=Array.from({length:32},()=>[]);
    const strip=y=>Math.max(0,Math.min(strips.length-1,Math.floor((y+.12)*50)));
    const points=new Float64Array(3*p.count),inside=new Uint8Array(p.count);
    for(let k=0;k<p.count;k++){
      const x=-p.getX(k)-pelvis.x,y=p.getY(k)-pelvis.y;
      if(Math.abs(x)>=.24||y<=-.12||y>=.47)continue;
      inside[k]=1;points[k*3]=x;points[k*3+1]=y;points[k*3+2]=-p.getZ(k)-pelvis.z;
    }
    for(let k=0;k<faces.length;k+=3){
      const a=faces[k],b=faces[k+1],c=faces[k+2];
      if(!inside[a]||!inside[b]||!inside[c])continue;
      const ya=points[3*a+1],yb=points[3*b+1],yc=points[3*c+1];
      const lo=Math.min(ya,yb,yc),hi=Math.max(ya,yb,yc),pad=.02*(hi-lo),end=strip(hi+pad);
      for(let r=strip(lo-pad);r<=end;r++)strips[r].push(k);
    }
    function surface(x,y,dir){
      let best=0;
      for(const k of strips[strip(y)]){
        const a=faces[k]*3,b=faces[k+1]*3,c=faces[k+2]*3;
        const ax=points[a],ay=points[a+1],az=points[a+2];
        const bx=points[b]-ax,by=points[b+1]-ay,cx=points[c]-ax,cy=points[c+1]-ay,d=bx*cy-by*cx;
        if(Math.abs(d)<1e-9)continue;
        const v=((x-ax)*cy-(y-ay)*cx)/d,w=(bx*(y-ay)-by*(x-ax))/d;
        if(v<-.01||w<-.01||v+w>1.01)continue;
        best=Math.max(best,(az+(points[b+2]-az)*v+(points[c+2]-az)*w)*dir);
      }
      return dir*(best||.1);
    }
    const slope=(x,y,dir)=>Math.atan2(surface(x+.028,y,dir)-surface(x-.028,y,dir),.056);
    // A stitched pouch with a bowed front, closing flap and strap.
    function pouch(x,y,w,h,d,col,{dir=-1,flap=.32,tilt=0,strap=true}={}){
      const z=surface(x,y,dir)+dir*d*.44,ry=-slope(x,y,dir)*.85;
      const m=new T.Matrix4().compose(new V(x,y,z),new Quat().setFromEuler(new T.Euler(0,ry+(dir>0?pi:0),tilt)),new V(1,1,1));
      on(current,m);
      form(0,0,0,[[-h*.5,w*.42,d*.36,0,.6],[-h*.45,w*.49,d*.46,0,.85],[-h*.1,w*.5,d*.54,-.002,1],[h*.36,w*.49,d*.5,0,.96],[h*.42,w*.46,d*.42,0,.8]],12,col,2,0,0,0,.42);
      if(flap)form(0,h*.5,0,[[-h*flap,w*.515,d*.585,-.002,.72],[-h*flap+.006,w*.525,d*.6,-.002,1.05],[-.008,w*.52,d*.57,0,1.12],[.002,w*.44,d*.42,0,1.18]],12,col,2,0,0,0,.42);
      if(strap)trim(()=>{box(0,h*.12,-d*.585,w*.2,h*.62,.005,web,3);box(0,h*.12-.012,-d*.61,w*.26,.016,.007,metalTone,0);
        for(const s of [-1,1])box(s*w*.4,h*.02,-d*.535,.003,h*.75,.003,web,2)});
      on(current);
    }
    let current=bone('Spine02');on(current);
    // Cinch the waist above the jacket hem.
    on(bone('Hips'));
    form(0,.014,-.027,[[-.025,.181,.147,0,.5],[-.02,.189,.155],[.018,.187,.153],[.024,.179,.149,0,.68]],20,web,2,0,0,0,.82);
    trim(()=>{for(const s of [-1,1]){
      box(s*.105,.014,-.161,.027,.054,.014,look.trousers,2,0,-s*.4);
      box(s*.079,.014,.124,.024,.054,.016,look.trousers,2,0,s*.25);
    }});
    box(0,.014,-.181,.055,.036,.011,metalTone,0);
    box(0,.014,-.188,.037,.018,.004,web,2);
    on(current);
    // Loose scarf rolls, with a gathered fall of cloth over the breastbone.
    if(i!==1){
      const pattern=i===0?4:i===3?5:2,col=i===0?0xb9b2a2:i===3?0xb59a89:0x675a3d;
      for(const [w,d,y,r,ph] of i===2?[[.087,.106,.467,.036,.4],[.077,.097,.491,.023,2.1]]:[[.104,.112,.452,.036,0],[.088,.097,.498,.031,2.1]]){
        const path=[],rad=[];
        for(let j=0;j<=18;j++){const a=j/18*tau;path.push([w*Math.sin(a),y+.021*Math.cos(a)+.006*Math.sin(3*a+ph),.022+d*Math.cos(a)]);rad.push(r*(1+.16*Math.sin(5*a+ph)+.12*Math.sin(2*a+ph)))}
        rad[18]=rad[0];sweep(path,rad,6,col,pattern,.82);
      }
      // One continuous woven panel from the neck to the loose tip.
      const rows=[],drop=i===2?.088:.158;
      for(let r=0;r<=6;r++){
        const t=r/6,row=[];
        for(let j=0;j<=9;j++){
          const a=j/9*2-1,x=a*(.098-.071*t)+.019*t;
          const y=.467-drop*t+.008*Math.sin(j*1.97+r*.8)+.023*(a*a-1);
          const pleat=.012*Math.sin(a*8+t*3)+.005*Math.sin(a*18-t*5);
          row.push([x,y,surface(x,Math.min(y,.429),-1)-.019-pleat]);
        }
        rows.push(row);
      }
      sheet(rows,rows.map(()=>current),col,pattern,(r,c)=>.92+.21*Math.sin(c*1.88+r*.48));
    }
    const canvas=look.vest,mid=(hex,f)=>new T.Color(hex).multiplyScalar(f).getHex();
    if(light){
      pouch(-.095,.074,.082,.155,.036,0x443e35);
    }else if(i===0){
      // Canvas rifle rig with three long magazine pouches and grenades.
      for(const x of [-.092,0,.092])pouch(x,.178,.079,.178,.05,mid(canvas,1.05));
      for(const s of [-1,1])pouch(s*.156,.17,.052,.115,.046,mid(canvas,.86),{flap:.4});
      trim(()=>{for(const x of [-.112,-.074,-.019,.019]){const z=surface(x,.285,-1);box(x,.277,z-.026,.016,.028,.026,0x3b3e40,0,.1)}});
      trim(()=>{const z=surface(-.085,.33,-1)-.02;form(-.085,.325,z,[[-.03,.014,.014,0,.8],[-.018,.024,.024],[.012,.024,.024],[.026,.013,.013]],8,0x4d5334,0);tube([-.085,.35,z],[-.085,.372,z],.008,metalTone,0);box(-.075,.352,z-.004,.008,.04,.007,metalTone,0,0,0,.25)});
      pouch(.02,.17,.2,.17,.05,mid(canvas,.8),{dir:1,flap:.45});
    }else if(i===1){
      // Slim plate carrier, radio with fist microphone, compact magazines.
      for(const x of [-.066,-.022,.022,.066])pouch(x,.145,.04,.135,.036,0x33383c,{flap:.24,strap:false});
      pouch(0,.275,.148,.07,.024,0x2f3438,{flap:.55,strap:false});
      pouch(-.148,.2,.058,.14,.05,0x33383c,{flap:0});
      const z=surface(-.13,.28,-1);trim(()=>{box(-.142,.292,z+.004,.04,.06,.03,0x26292b,0,0,.4);
        tube([-.129,.3,z-.043],[-.106,.386,z-.064],.005,0x1b1c1d);
        sweep([[-.13,.3,z-.014],[-.12,.33,z-.03],[-.105,.36,z-.018],[-.1,.392,z+.012]],[.0055,.0055,.0055,.0055],5,0x1d1f20,0);
        form(-.1,.37,surface(-.1,.36,-1)-.018,[[-.026,.014,.012,0,.8],[-.02,.019,.015],[.018,.019,.015],[.026,.013,.011]],8,0x212325,0)});
      pouch(0,.2,.2,.2,.042,0x2b3034,{dir:1,flap:.2});
      trim(()=>{for(const s of [-1,1])box(s*.055,.2,surface(s*.055,.2,1)+.043,.02,.17,.006,0x474d50,3)});
    }else if(i===2){
      // Shotgunner's leather harness and a full diagonal bandolier.
      pouch(-.118,.13,.082,.105,.055,0x6e5233,{flap:.5});pouch(.12,.12,.076,.09,.05,0x6e5233,{flap:.5});
      pouch(-.02,.17,.17,.15,.045,0x5b4530,{dir:1,flap:.5});
      bandolier(.128,.392,-.148,.09,0x513a24,15,.0098,.052,0xa8311f,0xc59a48);
    }else{
      // Machine gunner: crossed belts, drum pouches and a loaded rucksack.
      pouch(-.105,.105,.112,.115,.066,0x5b5c3f,{flap:.42});pouch(.105,.105,.112,.115,.066,0x5b5c3f,{flap:.42});
      bandolier(.132,.396,-.15,.13,0x3f3c2c,17,.0062,.066,0xc39742,0xa9633a);
      bandolier(-.132,.396,.15,.13,0x3f3c2c,17,.0062,.066,0xc39742,0xa9633a);
      // Its canvas is one skin of rings: height, half width, half depth, light.
      // The load settles low and swells between the compression straps.
      {
        const z=.118,olive=0x5d6042,sack=[[.047,0,0,.3],[.037,.114,.066,.36],[.05,.134,.08,.55],[.084,.142,.089,.84],
          [.12,.1335,.081,.74],[.158,.143,.0895,.98],[.208,.1425,.0895,1.03],[.25,.139,.086,.98],[.285,.1295,.0775,.78],[.32,.1335,.08,.7],[.366,.123,.07,.42]];
        const hood=[[.357,.1435,.0925,.74],[.379,.1445,.0935,1.03],[.402,.1365,.085,1.17],[.4135,.1,.056,1.02],[.41,0,0,.7]];
        // Columns on a rounded square. The rear panel turns both corners, and is
        // seamed to the gussets on the flat of each side, where the light agrees.
        const arc=t=>(1-t**4)**.25,rear=[-.94,-.78,-.56,-.28,0,.28,.56,.78,.94].map(t=>[t,arc(t)]);
        const side=(s,...z)=>z.map(t=>[s*arc(t),t]),flank=s=>[...side(s,0,-.42,-.82),[s*.5,-arc(.5)],[0,-1]];
        const cloth=[...side(-1,0,.36),...rear,...side(1,.36,0)],cuts=[[cloth,[0,.2,1]],[flank(-1),[-1,.2,0]],[flank(1),[1,.2,0]]];
        const cinch=([x,d])=>d>0?Math.exp(-(((Math.abs(x)-.56)/.13)**2)):0;
        const bag=(j,c)=>{
          const [y,w,d]=sack[j],[u,v]=c,k=j>1?1:0,g=k*(.0034*Math.sin(8*u+5*v+j*2.3)+.0026*Math.sin(3*u-9*v-j*1.7)-(j>5?.004*cinch(c):0));
          return [u*(w+g),y+k*.005*Math.sin(6*u+4*v+j),z+.075+v*(d+g)];
        };
        const lid=(j,c)=>{
          const [y,w,d]=hood[j],[u,v]=c,k=j<3?1:0,g=k*(.0028*Math.sin(7*u-4*v+j*1.9)-.005*cinch(c));
          return [u*(w+g),y-(j?j===1?.004:0:.017*Math.max(0,v)**2-.004*Math.sin(9*u+3*v))-k*.003*cinch(c),z+.07+v*(d+g)];
        };
        const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
        // A point on the finished rear facets, so whatever is strapped there touches.
        const across=(f,j,t)=>{let k=0;while(k<7&&rear[k+1][0]<t)k++;return mix(f(j,rear[k]),f(j,rear[k+1]),(t-rear[k][0])/(rear[k+1][0]-rear[k][0]))};
        const down=(f,y)=>{let j=2;while(j<9&&sack[j+1][0]<y)j++;return mix(f(j),f(j+1),(y-sack[j][0])/(sack[j+1][0]-sack[j][0]))};
        const back=(t,y)=>down(j=>across(bag,j,t),y),lift=(q,n,h)=>q.map((v,k)=>v+n[k]*h);
        const shell=(f,rings,col,light)=>{for(const [cols,out] of cuts)
          panel(rings.map((_,j)=>cols.map(c=>f(j,c))),out,col,2,(j,i)=>rings[j][3]*light(cols[i],j))};
        const near=c=>c[1]>0?1:1+.25*c[1];
        shell(bag,sack,olive,(c,j)=>near(c)*(1+.1*Math.sin(8*c[0]+5*c[1]+j*2.3)));
        shell(lid,hood,0x666947,(c,j)=>near(c)*(1-.12*cinch(c)+.05*Math.sin(7*c[0]+j)));
        // Webbing with turned edges; each row is its two edges and a normal.
        const lace=(rows,out,light=()=>1)=>panel(rows.map(([a,b,n])=>[lift(a,n,-.002),lift(a,n,.0035),lift(b,n,.0035),lift(b,n,-.002)]),out,0x4a4433,3,(j,i)=>(i%3?1.1:.6)*light(j));
        // Blanket roll, choked by its two straps, with the free edge lapped
        // down the rear and the coil showing at each end.
        const tie=.077,wool=0x8a7452,turn=(x,r,k)=>{
          const a=2+k%10/10*tau,q=r*(k===10?1.07:1+.007*(k%11)),c=Math.cos(a);
          return [x,.453-.25*x*x+q*c*(c<0?.88:1),z+.06+q*Math.sin(a)];
        };
        const bale=[[-.155,.039],[-.146,.047],[-.107,.0485],[-tie,.0395],[-.047,.0485],[.004,.0465],[.049,.049],[tie,.0395],[.105,.048],[.147,.0465],[.156,.0385]];
        const wrap=[0,1,2,3,4,5,6,7,8,9,10,11],lap=k=>k===11?.4:k===0?.55:k<4?.62:k===4?.8:1;
        panel(bale.map(([x,r],j)=>wrap.map(k=>turn(x+.003*Math.sin(k*1.9+j),r*(1+.02*Math.sin(k*2.6+j*2)),k))),[0,.6,-.8],wool,2,(j,k)=>lap(k)*(j===3||j===7?.72:1.04));
        for(const s of [-1,1]){
          const [x,r]=bale[s<0?0:10];
          panel([[x,1],[x-s*.006,.6],[x+s*.001,0]].map(([x,f],j)=>wrap.map(k=>turn(x+(j?0:.003*Math.sin(k*1.9+(s<0?0:10))),r*f*(j?1:1+.02*Math.sin(k*2.6+(s<0?0:20))),k))),[s,0,0],wool,2,(j,k)=>[.88-.03*(k%11),.34+.055*(k%11),.95-.03*(k%11)][j]);
        }
        // Bellows pocket: its edges are sewn into the rear panel.
        const gore=[-1,-.93,-.55,0,.55,.93,1],swell=[-.05,.78,1,1.05,1,.78,-.05];
        const pocket=(w,rows,hem=0)=>rows.map(([y,d,x=1],j)=>gore.map((u,i)=>{
          const h=y+(j>1?hem*u*u:0);
          return lift(back(u*w*x/.142,h),[0,0,1],d*(hem&&i%6===0?.42:swell[i])+(j&&i%6?.0016*Math.sin(i*2.1+j*2.7):0));
        }));
        panel(pocket(.063,[[.097,0,.93],[.103,.02],[.13,.029],[.172,.027],[.21,.021],[.236,.012]]),[0,0,1],0x565a3c,2,(j,i)=>[.42,.7,1.05,.56,.5,.5][j]*(i%6?1:.55));
        panel(pocket(.067,[[.247,.001,.96],[.24,.021],[.207,.031],[.178,.034],[.18,.027]],.007),[0,0,1],0x666947,2,(j,i)=>[.7,1.16,1.08,1.12,.4][j]*(i%6?1:.72));
        trim(()=>{
          // Turned hem below the lid.
          for(const [cols] of cuts)
            panel([cols.map(c=>{const q=lid(0,c);return [q[0]*.82,q[1]+.012,z+.07+(q[2]-z-.07)*.78]}),cols.map(c=>lid(0,c))],[0,-1,0],0x666947,2,j=>j?.5:.25);
          for(const s of [-1,1]){
            // Each tie runs over the roll and lid to a buckle on the pack.
            const rows=[];
            for(let k=4;k<=10;k++){const a=2+k/10*tau;rows.push([turn(s*tie-.009,.0405,k),turn(s*tie+.009,.0405,k),[0,Math.cos(a),Math.sin(a)]])}
            for(const [j,n] of [[3,[0,.95,.3]],[2,[0,.7,.7]],[1,[0,.1,1]],[0,[0,0,1]]])rows.push([across(lid,j,s*.56-.064),across(lid,j,s*.56+.064),n]);
            for(const y of [.32,.285,.256])rows.push([back(s*.56-.064,y),back(s*.56+.064,y),[0,0,1]]);
            lace(rows,[0,.6,.8],j=>j<2?.6:j===7?.7:1);
            const q=back(s*.56,.262);
            box(q[0],q[1],q[2]+.005,.027,.02,.006,metalTone,0,.06);box(q[0],q[1],q[2]+.0085,.02,.006,.004,web,3);
            // The free tail hangs clear of the canvas beside the pocket.
            panel([[.254,.004],[.225,.006],[.193,.011]].map(([y,h],j)=>[-.05,.05].map(t=>lift(back(s*(.57+.02*j)+t,y),[0,0,1],h))),[0,0,1],0x4a4433,3,j=>1-.1*j);
            // Side straps bite into the gusset at the two narrow rings.
            for(const j of [4,8]){
              const cols=[rear[s<0?1:7],rear[s<0?0:8],...side(s,.36,0,-.42,-.82)];
              const edge=(c,h)=>{const y=sack[j][0]+h;return down(j=>bag(j,c),y)};
              lace(cols.map(c=>[edge(c,-.009),edge(c,.009),[c[0]**3,0,c[1]**3]]),[s,0,0],i=>[.9,1,1,.95,.8,.6][i]);
              const m=edge(cols[2],0);box(m[0]+s*.005,m[1],m[2],.006,.024,.022,metalTone,0);
            }
          }
          const q=[[.224,.029],[.18,.036],[.148,.031]].map(([y,h])=>[-.07,.07].map(t=>lift(back(t,y),[0,0,1],h)));
          lace(q.map(([a,b])=>[a,b,[0,0,1]]),[0,0,1]);
          const m=mix(q[1][0],q[1][1],.5);box(0,m[1]-.012,m[2]+.004,.026,.016,.006,metalTone,0,-.1);
        });
      }
    }
    function bandolier(x0,y0,x1,y1,col,count,r,length,shell,tip){
      const n=10,pts=[];
      for(let j=0;j<=n;j++){const t=j/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;pts.push([x,y,surface(x,Math.min(y,.4),-1)-.03])}
      const dx=(y1-y0),dy=-(x1-x0),l=Math.hypot(dx,dy),nx=dx/l,ny=dy/l,half=length*.36;
      for(let j=0;j<n;j++){
        const a=pts[j],c=pts[j+1],q=(v,s)=>[v[0]+nx*half*s,v[1]+ny*half*s,v[2]];
        const order=[q(a,-1),q(c,-1),q(c,1),q(a,1)];
        const cross=(order[1][0]-order[0][0])*(order[2][1]-order[0][1])-(order[1][1]-order[0][1])*(order[2][0]-order[0][0]);
        quad(...(cross<0?order:order.reverse()),col,2);
      }
      trim(()=>{for(let j=0;j<count;j++){
        const t=(j+.8)/(count+.6),k=Math.min(n-1,t*n|0),f=t*n-k,a=pts[k],c=pts[k+1];
        const x=a[0]+(c[0]-a[0])*f,y=a[1]+(c[1]-a[1])*f,z=a[2]+(c[2]-a[2])*f-r*.7,h=length/2;
        const s=ny<0?-1:1;
        tube([x-nx*h*s,y-ny*h*s,z],[x+nx*h*.55*s,y+ny*h*.55*s,z],r,shell,0,6);
        tube([x+nx*h*.55*s,y+ny*h*.55*s,z],[x+nx*h*s,y+ny*h*s,z],r*(i===2?1.04:.55),tip,0,6);
      }});
    }
    // Buckles and trussed shoulder webbing, following the actual bib.
    on(current);
    trim(()=>{
      for(const side of [-1,1]){
        const x=.099*side,y=.331,z=surface(x,y,-1)-.012;
        box(x,y,z,.042,.052,.014,web,2,-.18,side*.21,-side*.16);
        box(x,y-.008,z-.008,.032,.019,.008,metalTone,0,-.18,side*.21,-side*.16);
        box(x,y+.011,z-.009,.027,.024,.006,canvas,2,-.18,side*.21,-side*.16);
      }
    });
    // Head. The covered face itself is modelled by the skinned body.
    const head=at('Head');
    on(bone('Head'),new T.Matrix4().makeTranslation(head.x,head.y,head.z-.078));
    if(i===0||i===3){
      const col=look.cloth,pattern=i===0?4:5,path=[],rad=[],low=[],lr=[];
      for(let j=0;j<=20;j++){const a=j/20*tau;
        path.push([.089*Math.sin(a),.189+.012*Math.cos(a)+.008*Math.sin(3*a),-.004+.108*Math.cos(a)]);rad.push(.014+.0035*Math.sin(5*a));
        low.push([.083*Math.sin(a),.061+.025*Math.cos(a)+.008*Math.sin(3*a),-.018+.108*Math.cos(a)]);lr.push(.02+.0045*Math.sin(3*a+1))}
      rad[20]=rad[0];lr[20]=lr[0];
      sweep(path,rad,7,col,pattern,.72);sweep(low,lr,7,col,pattern,.7);
      // The loose cloth leaves the nape with the head, then lies in folds
      // across the shoulders with the trunk.
      const rows=[],chest=bone('Spine02'),skull=bone('Head');
      for(let r=0;r<7;r++){
        const t=r/6,row=[];
        for(let c=0;c<=16;c++){
          const a=(c/16-.5)*(2.75-.25*t),sn=Math.sin(a),cs=Math.cos(a),fold=Math.sin(c*1.96+.6*Math.sin(r*1.3))*(.0015+.0095*t);
          const x=(.09+.066*t**1.3+fold)*sn,y=(head.y+.074)*(1-t)+(.372+.078*sn*sn+.008*Math.sin(c*2.7))*t;
          const z=head.z-.078+(.104+.012*t+fold)*cs;
          row.push([x,y,t>.45?Math.max(z,surface(x*.96,Math.min(y,.45),1)*Math.min(1,cs*1.6)+.016+fold):z]);
        }
        rows.push(row);
      }
      on(skull);sheet(rows,[skull,skull,skull,chest,chest,chest,chest],col,pattern,(r,c)=>.92+.11*Math.sin(c*1.96+1.2));
    }else if(i===1){
      // Ballistic goggles pushed onto the brow and a slung headset.
      const strap=[],rad=[];
      for(let j=0;j<=18;j++){const a=j/18*tau;strap.push([.102*Math.sin(a),.193+.004*Math.cos(a),.001+.122*Math.cos(a)]);rad.push(.0125)}
      sweep(strap,rad,6,0x202224,2,.54);
      // One moulded frame wraps the brow, with a nose cut and a bowed lens.
      {
        const row=(high,low,proud,notch=0)=>Array.from({length:11},(_,i)=>{
          const a=(i/5-1)*1.16,s=Math.sin(a),c=Math.cos(a),cut=notch*Math.exp(-((s/.21)**2));
          const y=high+low+cut-.004*s*s;
          return [(.093+.35*proud)*s,.186+y,.004-(.1285+proud)*c+.16*y];
        });
        const smoke=(j,i)=>[1.1,2.4,4.6][j]*(1+.55*Math.exp(-(((i-3.4+j)/1.7)**2)));
        panel([row(.029,0,-.004),row(.028,0,.012),row(.021,0,.014)],[0,.4,-1],0x25282a,0,j=>[.55,1.15,.8][j]);
        panel([row(.021,0,.0125),row(.004,0,.0165),row(0,-.017,.0125,.007)],[0,0,-1],0xa7b2b6,8,smoke);
        panel([row(0,-.017,.014,.007),row(0,-.025,.012,.008),row(0,-.027,-.004,.008)],[0,-.4,-1],0x25282a,0,j=>[.8,.7,.35][j]);
      }
      for(const s of [-1,1])form(s*.093,.118,.0,[[-.034,.01,.022,0,.8],[-.026,.016,.03],[.026,.016,.03],[.034,.01,.022]],10,0x2a2d2e,0,0,0,0,.8);
    }else{
      // Watch cap with a turned-back hem over the hair.
      form(0,0,.008,[[.174,.097,.106,0,.67],[.192,.103,.117],[.219,.097,.11],
        [.249,.079,.095],[.269,.049,.067],[.276,.023,.034]],16,0x62644e,2,-.08,0,.024,.96,.24);
      // Rolled edge of the watch cap.
      form(0,.19,-.007,[[-.018,.097,.113,0,.68],[-.013,.105,.12],[.014,.107,.124],[.019,.103,.116,0,.77]],
        16,0x535840,2,-.105,0,.024,.98,.22);
    }
    // Limbs. Orient each piece along the bone in the bind pose.
    function along(name,next,t,twist=0){
      const a=at(name),c=at(next),d=new V().subVectors(a,c).normalize();
      const q=new Quat().setFromUnitVectors(new V(0,1,0),d);
      on(bone(name),new T.Matrix4().compose(new V().lerpVectors(a,c,t),q.multiply(new Quat().setFromAxisAngle(new V(0,1,0),twist)),new V(1,1,1)));
    }
    for(const side of [-1,1]){
      const name=side===1?'Right':'Left';
      // Jacket cuff overlapping the gauntlet.
      along(name+'ForeArm',name+'Hand',.86);
      form(0,0,0,[[-.046,.031,.032,0,.6],[-.04,.035,.036,0,.9],[-.004,.036,.037,0,1],[.004,.0385,.0395,0,.75],[.02,.041,.042,0,1]],10,look.glove,2,0,0,0,1,.3);
      trim(()=>{form(0,0,0,[[-.03,.0365,.0375,0,.8],[-.016,.0372,.0382]],10,web,3)});
      if(i===1||i===3){
        // Hard knee shells over fabric cups.
        along(name+'Leg',name+'Foot',.015);
        form(0,0,-.014,[[-.088,.05,.056,0,.7],[-.07,.064,.069],[.05,.069,.073],[.07,.058,.062,0,1.1]],12,i===1?0x2b2f31:0x4c4d38,2,0,0,0,.85);
        form(0,-.008,-.053,[[-.066,.026,.017,.008,.7],[-.05,.045,.032,0,1],[.002,.051,.041,-.004,1.1],[.045,.043,.031,0,1.2],[.062,.024,.015,.009,1.3]],10,i===1?0x34393b:0x5b5c43,0,0,0,0,.8);
      }
      if(i===1||i===3){
        along(name+'ForeArm',name+'Hand',.02);
        form(0,0,.012,[[-.06,.041,.043,0,.7],[-.045,.049,.051],[.03,.052,.054],[.045,.046,.048]],10,i===1?0x2b2f31:0x4c4d38,2,0,0,0,.9);
      }
      const wrist=at(name+'Hand');
      hand(b,side,look.glove,[0x35302a,0x2c3033,0x3c2f22,0x35362c][i],holding,wrist,at(name+'ForeArm'));
    }
    if(!light&&i!==3){
      // Drop-leg holster with a pistol butt standing proud of the leather.
      along('RightUpLeg','RightLeg',.4);
      const col=i===1?0x26292b:0x5e452c;
      form(.083,.0,.0,[[-.085,.015,.027,-.008,.7],[-.07,.021,.036,-.005],[.045,.024,.044],[.062,.02,.04,0,1.1]],10,col,2,0,0,.03,.6);
      form(.006,.02,0,[[-.013,.083,.089,0,.8],[.013,.084,.09]],14,web,2);form(.006,-.055,0,[[-.011,.076,.082,0,.8],[.011,.077,.083]],14,web,2);
      // Pistol seated muzzle down: raked grip, slide end, hammer and thumb strap.
      trim(()=>{
        form(.083,.066,.004,[[-.012,.0105,.034,0,.7],[.002,.0115,.036,0,1],[.012,.0105,.035,0,1.2]],8,0x2a2c2d,0,0,0,.03,.5);
        form(.083,.074,.022,[[0,.0115,.017,0,.8],[.03,.0125,.0185,.006],[.058,.0125,.019,.012],[.066,.011,.017,.013,1.2]],8,0x232425,2,.22,0,.03,.6);
        box(.083,.083,-.026,.006,.011,.01,0x46494a,0,.4);
        box(.0965,.069,.012,.004,.062,.015,col,3,.5);
        box(.104,-.012,0,.004,.055,.03,col,3);
      });
    }
    // Water bottle and dump pouch on the belt.
    on(bone('Hips'));
    if(i!==1)form(-.155,-.035,.055,[[-.075,.032,.036,0,.7],[-.062,.042,.046],[.03,.042,.046],[.05,.03,.034,0,1.1]],10,i===3?0x5a5c40:0x766544,2,0,-.5,0,.8,.3);
    // Everything below was added after the shadow bake, so it stays last.
    on(bone('Head'));
    const depth=faceDepth(geometry,-.08,.08,1.52,1.68),bind=([x,y,z])=>[-x-pelvis.x,y-pelvis.y,-z-pelvis.z];
    trim(()=>{
      const look=[{open:.68,gaze:[.0007,-.0003],droop:.06},{open:.58,gaze:[-.0005,0],droop:-.07},
        {open:.7,gaze:[-.0009,.0002],droop:-.08},{open:.63,gaze:[.0004,-.0006],droop:.09}][i];
      const lid=[0x6f4b38,0x84604c,0x7a5440,0x573a2b][i],iris=[0x4b301d,0x5a5540,0x3f2817,0x352317][i];
      eyes(depth,{x:[-.0354,.0324],y:[1.6408,1.6406],wide:.0141,...look},pelvis,
        [0x090706,iris,0x1a120e,0x897b70,0x4a3a32,0x20150f,lid,0x774b3d,0xd8d4cc]);
    });
    if(i===0||i===3){
      // Along the jaw, clear the bunched cloth around each corner as well.
      // The hem and both ends stay tucked in against the cheek.
      const over=(x,h)=>Math.max(...[[0,0],[.011,0],[-.011,0],[0,.013],[0,-.013],[.011,-.013],[-.011,-.013]].map(([a,b])=>depth(x+a,h+b)));
      // The outer turn of the wrap, pulled across the nose and tucked into
      // the roll below the chin. Its hem lifts away from the cheek.
      const cols=13,lean=i===0?.0055:-.0065,rows=[1.6135,1.6085,1.583,1.545].map((y,j)=>Array.from({length:cols},(_,c)=>{
        const a=(c/(cols-1)*2-1)*1.42,s=Math.sin(a),h=y+lean*s+(j<2?.018*s**4-.004*Math.cos(3*a):.006*s*s);
        const fold=.0021*Math.sin(5.3*a+4.1*j+i)+.0012*Math.sin(11*a-3*j),x=.0875*s+.001*Math.sin(7*a);
        const front=.1205+.19*(Math.min(h,1.608)-1.51),z=.012+(front-.012)*Math.cos(a)**.8;
        return bind([x,h,Math.max(z,(j>1&&Math.abs(s)<.88?over:depth)(x,h)+.0035)+[0,.0045,.0025,.001][j]+.0062*s*s+fold]);
      }));
      panel(rows,[0,0,-1],look.cloth,i===0?4:5,(j,c)=>[.5,1.05,.96,.62][j]*(1+.13*Math.sin(5.3*(c/(cols-1)*2-1)*1.42+4.1*j+i)));
    }else if(i===2){
      // The moustache grows over the lip in relief, thinner at the corners.
      const cols=9,rows=[0,1,2].map(j=>Array.from({length:cols},(_,c)=>{
        const u=c/4-1,x=.0305*u+.0008,h=[1.5735-.0125*u*u,1.565-.0145*u*u,1.5545-.0065*u*u+.0012*Math.sin(c*2.3)][j];
        return bind([x,h,depth(x,h)+[.0004,.0034,.0012][j]*(1-.6*u*u)]);
      }));
      trim(()=>panel(rows,[0,0,-1],0x3b3027,2,(j,c)=>[.95,1.1,.55][j]*(1+.12*Math.sin(c*2.7+j))));
    }
    return b.skinned(pelvis,i+4,null,()=>{
      if(!light)chestStraps(b,i,bone,surface,geometry,pelvis);
      if(i===1)maskRim(b,bone,head,depth,bind);
    });
  }

  // ---- Collapse ----------------------------------------------------------------
  // A death starts from the exact live pose. Particles at the joints carry its
  // momentum, muscle tone drains out of the legs and trunk, and the weapon drops
  // from failing hands. Runs in world axes around the actor, then goes to sleep.
  const HIPL=0,HIPR=1,SPINE=2,SHL=3,SHR=4,SKULL=5,ELL=6,ELR=7,HAL=8,HAR=9,KNL=10,KNR=11,ANL=12,ANR=13,TOL=14,TOR=15,BUTT=16,MUZ=17,MAG=18,TOP=19,COUNT=20;
  const FALL_STEP=1/120,SETTLE=3.1,FALL_TIME=1.14;
  const e1=new V(),e2=new V(),e3=new V(),basis=new T.Matrix4();
  // Orientation of the plane through a left/right pair and a third joint.
  function frameOf(out,left,right,tip,up){
    e1.subVectors(right,left).normalize();e2.subVectors(tip,left).addScaledVector(e1,-e2.dot(e1));
    e2.multiplyScalar(up).normalize();e3.crossVectors(e1,e2).normalize();e2.crossVectors(e3,e1);
    return out.setFromRotationMatrix(basis.makeBasis(e1,e2,e3));
  }
  function collapse(points,options){
    const {velocity,push,head,armed,back,front,obstacles,well,strike,busy=[false,false]}=options;
    const n=options.seed,chance=k=>{const v=Math.sin(n*91.7+options.variant*37.3+k*17.13)*43758.5453;return v-Math.floor(v)};
    const pos=points.map(v=>v.clone()),old=points.map(v=>v.clone()),links=[],ranges=[];
    const mass=[7,7,9,8,8,4.5,1.7,1.7,1,1,3.6,3.6,1.6,1.6,.7,.7,1.1,1,1.1,.8].map(v=>1/v);
    const radius=[.115,.115,.12,.105,.105,.1,.05,.05,.043,.043,.068,.068,.062,.062,.032,.032,.034,.03,.032,.03];
    const length=(a,b)=>points[a].distanceTo(points[b]);
    const link=(a,b,l=length(a,b))=>links.push([a,b,l]);
    // A kneel, raised elbow or turned neck may already be past a passive
    // limit. Ease it in to avoid kicking the joint on frame one.
    const range=(a,b,lo,hi)=>{
      const l=length(a,b);
      ranges.push([a,b,lo,hi,Math.min(l-lo,0),Math.max(l-hi,0)]);
    };
    const {bones:rest}=options;
    link(HIPL,HIPR);link(HIPL,SPINE);link(HIPR,SPINE);link(SHL,SHR);link(SPINE,SHL);link(SPINE,SHR);
    for(const [a,b] of [[SHL,ELL],[SHR,ELR],[ELL,HAL],[ELR,HAR],[HIPL,KNL],[HIPR,KNR],[KNL,ANL],[KNR,ANR],[ANL,TOL],[ANR,TOR]])link(a,b);
    // Joint limits as ranges keep the spine, neck, hips and knees human.
    for(const [a,b,lo,hi] of [[HIPL,SHL,.96,1.03],[HIPR,SHR,.96,1.03],[HIPL,SHR,.96,1.05],[HIPR,SHL,.96,1.05],[SKULL,SPINE,.86,1.02],[SKULL,SHL,.8,1.2],[SKULL,SHR,.8,1.2]])
      range(a,b,lo*rest(a,b),hi*rest(a,b));
    range(HIPL,ANL,.44,2);range(HIPR,ANR,.44,2);range(SHL,HAL,.17,2);range(SHR,HAR,.17,2);
    range(KNL,KNR,.17,.72);range(ANL,ANR,.16,1.05);range(KNL,HIPR,.34,.595);range(KNR,HIPL,.34,.595);
    range(SPINE,KNL,.37,.68);range(SPINE,KNR,.37,.68);
    range(KNL,SHL,.63,2);range(KNR,SHR,.63,2);range(HAL,SPINE,.23,2);range(HAR,SPINE,.23,2);range(ELL,SPINE,.23,2);range(ELR,SPINE,.23,2);
    range(ELL,SHR,.35,2);range(ELR,SHL,.35,2);range(HAL,SKULL,.17,2);range(HAR,SKULL,.17,2);range(KNL,TOL,.3,.5);range(KNR,TOR,.3,.5);
    if(armed)for(const [a,b] of [[BUTT,MUZ],[BUTT,MAG],[MUZ,MAG],[BUTT,TOP],[MUZ,TOP],[MAG,TOP]])link(a,b);
    // Manner of falling. The loaded side, wound and direction decide it.
    const sideHit=strike?e1.subVectors(strike,points[SPINE]).dot(e2.subVectors(points[HIPR],points[HIPL]).normalize()):0;
    const weak=Math.abs(sideHit)>.055?Math.sign(sideHit):chance(1)<.5?-1:1;
    const mode=head?0:1+Math.floor(chance(2)*3.999);
    const tone=[.12,.34,.62,.46,.3][mode]*(.85+.3*chance(3)),grip=[
      [HAL,armed&&!busy[0]?(head?.05:.12+.24*chance(4)):0],[HAR,armed&&!busy[1]?(head?.1+.2*chance(5):.21+.35*chance(6)):0]];
    const rollLimit=length(TOP,MAG)*.095;
    const held=grip.map(([h])=>[BUTT,MUZ,MAG].map(g=>length(h,g)));
    const side=e1.crossVectors(push,e2.set(0,1,0)).normalize().clone(),shove=[.45,1.05,1.3,.95,.6][mode];
    const move=(k,x,y,z)=>{old[k].x-=x*FALL_STEP;old[k].y-=y*FALL_STEP;old[k].z-=z*FALL_STEP};
    for(let k=0;k<COUNT;k++){
      const share=k<6?1:k<10?.9:k>=16?.8:k===ANL||k===ANR||k===TOL||k===TOR?.2:.6;
      move(k,velocity.x*share,0,velocity.z*share);
    }
    for(const k of [SHL,SHR,SPINE])move(k,push.x*shove,.08,push.z*shove);
    for(const k of [HIPL,HIPR])move(k,push.x*shove*.42,0,push.z*shove*.42);
    move(SKULL,push.x*(head?3.1:shove*.55),head?.35:0,push.z*(head?3.1:shove*.55));
    // An off-centre hit twists the trunk. A low strike buckles one knee.
    if(strike&&!head&&strike.y<points[SPINE].y-.18){
      const knee=weak<0?KNL:KNR;
      move(knee,push.x*1.4,-.5,push.z*1.4);
    }
    if(!head&&(mode===3||Math.abs(sideHit)>.09)){const s=-weak*(mode===3?.94:.63);move(SHL,push.x*s,0,push.z*s);move(SHR,-push.x*s,0,-push.z*s)}
    if(!head){const s=weak*(.28+.4*chance(7));for(const k of [SHL,SHR,SKULL])move(k,side.x*s,0,side.z*s)}
    const forward=new V(),d=new V(),mid=new V(),spin=new Quat(),chest=new Quat(),axis=new V();
    const lean=mode===4?-.42:mode===0?(chance(8)<.5?-.45:.3):mode===1?-.25:.35;
    const stand=[length(HIPL,ANL),length(HIPR,ANR)],yieldAt=[.02,.15,.27,.13,.07][mode]*(.8+.4*chance(9)),yieldFor=[.22,.34,.34,.32,.3][mode];
    let time=0,ticks=0,slow=0,asleep=false,contact=false,landed=false,released=[0,0];
    function pull(a,b,want,stiff=1){
      d.subVectors(pos[b],pos[a]);const l=d.length()||1e-5,ma=mass[a],mb=mass[b];
      d.multiplyScalar(stiff*(l-want)/(l*(ma+mb)));pos[a].addScaledVector(d,ma);pos[b].addScaledVector(d,-mb);
    }
    // Separate two groups along an axis without moving their centre of mass,
    // so a joint resting against its limit cannot propel the body.
    const opened=[[0],[0,0]],axisOf=new V(),heft=list=>{let m=0;for(const k of list)m+=1/mass[k];return m};
    function part(a,b,direction,amount){
      const ma=heft(a),mb=heft(b),sum=ma+mb;
      for(const k of a)pos[k].addScaledVector(direction,amount*mb/sum);
      for(const k of b)pos[k].addScaledVector(direction,-amount*ma/sum);
    }
    // The switchback is built from eleven solid treads per flight. Test
    // the uphill edge of each contact sphere against the nearest riser.
    const run=2.57/11,rise=1.91/11;
    function tread(p,r){
      const u=(p.x-well.x)*well.side;
      if(u<-.9||u>2.62)return well.floor;
      const t=(p.z-well.z)*well.dir;
      if(t< -r||t>4.04)return well.floor;
      const upper=u>.86,sign=upper?-1:1;
      const n=Math.floor((t+sign*r)/run);
      if(n<0)return well.floor;
      if(n>10)return well.base+1.91;
      const y=well.base+(upper?21-n:n+1)*rise;
      if(r&&p.y<y+r){
        const edge=sign*(t-(upper?n+1:n)*run)+r;
        if(edge<r*2&&edge<y+r-p.y){
          p.z-=sign*well.dir*edge;
          return y-rise;
        }
      }
      return y;
    }
    // Shared static contacts for joints and samples along the barrel.
    function surface(p,r,o){
      let floor=well?tread(p,o?r:0):options.bed?options.bed(p.x,p.z):0;
      for(let i=0;i<obstacles.length;i++){
        const b=obstacles[i];
        const x0=b.l-r,x1=b.r+r,z0=b.f-r,z1=b.b+r;
        if(p.x<=x0||p.x>=x1||p.z<=z0||p.z>=z1||p.y>b.h+r||p.y<b.y-r)continue;
        const dx=Math.min(p.x-x0,x1-p.x),dz=Math.min(p.z-z0,z1-p.z),dy=b.h+r-p.y;
        if(dy<=dx&&dy<=dz){floor=Math.max(floor,b.h);continue}
        if(dx<dz){p.x=p.x-x0<x1-p.x?x0:x1;if(o)o.x=p.x}
        else{p.z=p.z-z0<z1-p.z?z0:z1;if(o)o.z=p.z}
      }
      return floor+r;
    }
    // Endpoints alone can straddle a desk edge or a riser. Distribute
    // the deepest barrel contact to each end according to its lever arm.
    const lift=new V();
    function supportGun(){
      const a=pos[BUTT],b=pos[MUZ];
      let depth=0,at=0;
      for(let i=1;i<10;i++){
        const t=i*.1;
        mid.lerpVectors(a,b,t);d.copy(mid);
        const floor=surface(mid,.028,null);
        if(mid.y<floor)mid.y=floor;
        mid.sub(d);
        const q=mid.lengthSq();
        if(q>depth){lift.copy(mid);at=t;depth=q}
      }
      if(depth){
        lift.multiplyScalar(.78/(at*at+(1-at)*(1-at)));
        a.addScaledVector(lift,1-at);b.addScaledVector(lift,at);
        if(lift.y){
          old[BUTT].y=Math.max(old[BUTT].y,a.y);old[MUZ].y=Math.max(old[MUZ].y,b.y);
        }else{
          old[BUTT].addScaledVector(lift,1-at);old[MUZ].addScaledVector(lift,at);
        }
      }
    }
    const UP=new V(0,1,0),SHOULDERS=[SHL,SHR],PELVIS=[SPINE,HIPL,HIPR],TORSO=[SPINE,SHL,SHR],HEAD=[SKULL];
    const THIGHS=[[[HIPL],[KNL]],[[HIPR],[KNR]]];
    function hinge(root,joint,tip,x,y,z,gap){
      // Knees fold behind the shin line, elbows behind the chest.
      mid.addVectors(pos[root],pos[tip]).multiplyScalar(.5);d.subVectors(pos[joint],mid);
      const off=d.x*x+d.y*y+d.z*z;if(off>=gap)return;
      opened[0][0]=joint;opened[1][0]=root;opened[1][1]=tip;
      part(opened[0],opened[1],axisOf.set(x,y,z),(gap-off)*.55);
    }
    // Six passes per physics tick. Keep these loops small so the engine can
    // inline the repeated distance and contact calculations without boxing
    // their intermediate numbers.
    function constrain(relax){
      for(const link of links)pull(link[0],link[1],link[2]);
      for(const limit of ranges){
        const a=limit[0],b=limit[1],lo=limit[2]+limit[4]*relax,hi=limit[3]+limit[5]*relax;
        const l=pos[a].distanceToSquared(pos[b]);
        if(l<lo*lo)pull(a,b,lo,.55);else if(l>hi*hi)pull(a,b,hi,.55);
      }
    }
    // Keep physical contact times in the solver's clock. A rifle can
    // strike a step before the carrier lands, or slide off much later.
    const touches=[];
    let bodyDown=false,gunDown=!armed;
    function contacts(){
      const down=axis.y;
      for(let k=0;k<COUNT;k++){
        const p=pos[k];let r=radius[k];
        if(k===SPINE||k===SHL||k===SHR)r+=down<0?-down*back:down*front;
        else if((k===HIPL||k===HIPR)&&down>0)r+=down*.02;
        const floor=surface(p,r,old[k]);
        if(p.y<floor){
          const o=old[k],slip=k>=BUTT?.072:k>=ANL&&time<tone?.22:k>=KNL?.046:landed?.14:.058;
          const gun=k>=BUTT;
          if(time>.075&&(gun?!gunDown:k<=SHR&&!bodyDown)){
            const speed=(o.y-p.y)/FALL_STEP;
            // The first pass resolves the incoming velocity. Later
            // constraint corrections and resting contacts are silent.
            if(speed>.52&&o.y>=floor-.004){
              touches.push({gun,time,x:p.x,y:floor-r,z:p.z,speed:Math.min(6.2,speed)});
              if(gun)gunDown=true;else bodyDown=true;
            }
          }
          // Static friction removes tiny tangential position corrections
          // that otherwise accumulate into a slow crawl after impact.
          const dx=p.x-o.x,dz=p.z-o.z;
          if((landed||k>=BUTT)&&dx*dx+dz*dz<.00000225){p.x-=dx*.32;p.z-=dz*.32}
          p.y=floor;o.y=p.y;
          o.x+=dx*slip;o.z+=dz*slip;
          if(k<=SKULL){contact=true;if(k>=SHL)landed=true}
        }
      }
    }
    function step(){
      let drag=landed?(time>1?.89:.95):contact?.986:time>1?.942:.998;
      // Spread the last few centimetres of sliding across successive
      // contacts. An airborne limb or a body between treads still falls.
      if(contact&&time>1.7)drag*=1-.74*smooth(1.7,2.86,time);
      const live=Math.max(0,1-time/.28),relax=live*live*(3-2*live);
      const fade=Math.max(0,1-time/tone),strength=fade*fade*(3-2*fade);
      frameOf(spin,pos[HIPL],pos[HIPR],pos[SPINE],1);forward.set(0,0,-1).applyQuaternion(spin);
      const active=time<tone+.16?1:0;
      for(let k=0;k<COUNT;k++){
        const p=pos[k],o=old[k];
        const damping=k>=BUTT&&time<.75?.998:drag;
        let vx=(p.x-o.x)*damping,vy=(p.y-o.y)*damping,vz=(p.z-o.z)*damping;o.copy(p);
        const speed=vx*vx+vy*vy+vz*vz,cap=(k<=SKULL?5.4:6.2)*FALL_STEP;
        if(speed>cap*cap){const f=cap/Math.sqrt(speed);vx*=f;vy*=f;vz*=f}
        // Nothing about a landed body springs back up.
        vy=Math.min(vy,contact?(k<=SKULL?.0014:.0024):k<=SKULL?.006:.0045);
        p.x+=vx;p.y+=vy-9.81*FALL_STEP*FALL_STEP;p.z+=vz;
      }
      if(active){
        // One leg gives way first; the trunk then follows its own momentum.
        const h=FALL_STEP*FALL_STEP,loose=weak<0?KNL:KNR,other=weak<0?KNR:KNL;
        pos[loose].addScaledVector(forward,6*h);pos[other].addScaledVector(forward,(1-strength)*4*h);
        const fold=lean*(.4+strength);for(const k of [SHL,SHR,SKULL])pos[k].addScaledVector(push,fold*(k===SKULL?4.2:2.7)*h);
        if(mode===2&&!well&&time>.05&&time<.36){
          // Catch the hit with a hurried rear step before the knees fail.
          const foot=weak<0?ANR:ANL,toe=weak<0?TOR:TOL,arc=Math.sin((time-.05)/.31*pi);
          for(const k of [foot,toe]){for(const v of [pos[k],old[k]])v.addScaledVector(push,.0115*arc);const y=radius[k]+.055*arc;if(pos[k].y<y){pos[k].y=y;old[k].y=y}}
        }
        if(mode===4){for(const [k,x] of [[HAL,-.04],[HAR,.05]])if(k===HAL||grip[1][1]<time){
          mid.addVectors(pos[SPINE],pos[SHL]).add(pos[SHR]).multiplyScalar(1/3).addScaledVector(forward,.2).addScaledVector(side,x);
          pos[k].lerp(mid,.045*strength)}}
      }
      // Residual elasticity lets folded limbs slide open as the weight lands.
      if(contact&&time<1.04){
        const ease=.003*(1-Math.max(0,time-.48)/.56);
        pull(HIPL,ANL,weak<0?.63:.73,ease);pull(HIPR,ANR,weak<0?.735:.64,ease);
        pull(KNL,SHL,weak<0?.8:.87,ease);pull(KNR,SHR,weak<0?.87:.79,ease);pull(SHL,HAL,.43,ease*.7);pull(SHR,HAR,.4,ease*.7);
      }
      // As the pelvis bottoms out, an unsupported trunk tips away
      // from the loaded hip. A bent wrist cannot hold it upright.
      if(contact&&!landed&&time<1.5){
        d.addVectors(pos[SHL],pos[SHR]).sub(pos[HIPL]).sub(pos[HIPR]);d.y=0;
        d.addScaledVector(side,.14*weak).normalize();
        const torque=FALL_STEP*FALL_STEP*5;
        for(const k of SHOULDERS)pos[k].addScaledVector(d,torque);
        pos[SKULL].addScaledVector(d,torque);
      }
      contact=landed=false;
      for(let pass=0;pass<6;pass++){
        constrain(relax);
        for(let h=0;h<2;h++){
          const late=(weak<0)===(h===0)?0:.13,f=Math.min(1,Math.max(0,(time-yieldAt-late)/yieldFor));
          if(f>=1)continue;
          const a=HIPL+h,b=ANL+h,lo=stand[h]*(.985-.5*f*f);
          if(pos[b].y<.2+(well?tread(pos[b],0):0)&&pos[a].y>.45&&pos[a].distanceToSquared(pos[b])<lo*lo)
            pull(a,b,lo,.6*(1-f*.7));
        }
        // Bound relative roll and twist. Distances alone admit a folded
        // torso with the hips facing away from the shoulders.
        d.subVectors(pos[SHR],pos[SHL]).multiplyScalar(.5).sub(pos[HIPR]).add(pos[HIPL]);
        const twist=d.lengthSq();
        if(twist>.018){
          d.multiplyScalar((1-Math.sqrt(.018/twist))*.37);
          pos[HIPR].add(d);pos[HIPL].sub(d);
          pos[SHR].addScaledVector(d,-.5);pos[SHL].addScaledVector(d,.5);
        }
        hinge(HIPL,KNL,ANL,forward.x,forward.y,forward.z,.012);hinge(HIPR,KNR,ANR,forward.x,forward.y,forward.z,.012);
        if(pass%3===0){
          frameOf(chest,pos[SHL],pos[SHR],pos[SPINE],-1);axis.set(0,0,1).applyQuaternion(chest);
          const elbow=-.095-.085*relax;
          hinge(SHL,ELL,HAL,axis.x,axis.y,axis.z,elbow);hinge(SHR,ELR,HAR,axis.x,axis.y,axis.z,elbow);
          // The skull stays above the collar and within a natural nod.
          d.subVectors(pos[SKULL],pos[SPINE]);const nod=d.dot(axis);
          if(nod>.12)part(HEAD,TORSO,axis,(.12-nod)*.45);else if(nod<-.24)part(HEAD,TORSO,axis,(-.24-nod)*.45);
          // Thighs cannot swing far behind the pelvis.
          for(const [h,k] of THIGHS){d.subVectors(pos[k[0]],pos[h[0]]);const b=d.dot(forward);if(b<-.14)part(k,h,forward,(-.14-b)*.4)}
        }
        // Allow a downhill landing. On level ground the legs should stay low.
        const hipLine=(pos[HIPL].y+pos[HIPR].y)*.5,sunk=hipLine-(well?.42:.075)-(pos[SHL].y+pos[SHR].y)*.5;
        if(sunk>0)part(SHOULDERS,PELVIS,UP,sunk*.5);
        if(!well)for(let h=0;h<2;h++){
          const knee=pos[KNL+h],high=knee.y-Math.max(.3,hipLine+.14);
          if(high>0)knee.y-=high*.14;
          const foot=pos[ANL+h],most=.19+Math.max(0,hipLine-.3)*.58;
          if(foot.y>most&&time>.12)foot.y-=(foot.y-most)*.1;
        }
        if(armed&&(well||obstacles.length)&&pass%3===2)supportGun();
        for(let h=0;h<2;h++)if(time<grip[h][1])
          for(let g=BUTT;g<=MAG;g++)pull(grip[h][0],g,held[h][g-BUTT],.7);
        // Keep the falling weapon from sinking into the trunk.
        if(armed)for(let g=BUTT;g<=TOP;g++)for(let k=HIPL;k<=SPINE;k++){
          if(pos[g].distanceToSquared(pos[k])<.17*.17)pull(k,g,.17,.3)}
        contacts();
      }
      time=++ticks*FALL_STEP;
      // A glancing impact on the sights can impart a very fast roll
      // to the short lever between the magazine and receiver. Limit
      // their relative velocity while preserving the gun's fall.
      if(armed){
        d.subVectors(pos[TOP],pos[MAG]).sub(old[TOP]).add(old[MAG]);
        const speed=d.lengthSq();
        if(speed>rollLimit*rollLimit){
          d.multiplyScalar((1-rollLimit/Math.sqrt(speed))*.5);
          old[TOP].add(d);old[MAG].sub(d);
        }
      }
      let speed=0;
      for(let k=0;k<COUNT;k++){
        speed=Math.max(speed,pos[k].distanceToSquared(old[k]));
      }
      slow=contact&&time>1&&speed<9e-7?slow+1:0;
      for(let h=0;h<2;h++)if(time>=grip[h][1])released[h]=Math.min(1,released[h]+FALL_STEP*3.4);
      // A long slide down the stairs can reach the cutoff. Accumulated
      // fractions of a second used to miss that last tick indefinitely.
      if(slow>14||ticks>=Math.round(SETTLE/FALL_STEP))asleep=true;
    }
    return {pos,released,touches,get asleep(){return asleep},get time(){return time},advance(to){while(time<to-1e-5&&!asleep)step()}};
  }

  // These rigs ship in an open-palm pose without articulated fingers.
  // Curl the distal vertices under the glove shells for the armed variants.
  const closedHands=new Map(),dyes=[];
  function prepareGloves(mesh,joints){
    const original=mesh.geometry,i=mesh.userData.outfit;
    if(!closedHands.has(original)){
      const g=skinGeometry(original),attr=g.attributes;
      g.setAttribute('position',attr.position.clone());
      g.setAttribute('uv',portraitUV(original));
      // On the squad scan the sides of the same crease occupy separate
      // islands. Keep both cheeks off the painted eye under the moving
      // lids, and the neck off the black border of the 1536px atlas.
      const {position:at,uv}=attr;
      if(at.count===13976){
        uv.setXY(6740,.79454,.97322);
        uv.setXY(6762,.1028,.7984);
        uv.setXY(6760,161/1536,1228/1536);
        uv.setXY(5902,755/1536,1066/1536);
        uv.setXY(5281,1227/1536,1385/1536);
      }
      // Joined skin has a single lighting normal even where two pieces of
      // the portrait meet. Keep the helmet edge and the jaw strap sharp.
      const groups=new Map(),normals=attr.normal.clone();
      for(let k=0;k<at.count;k++){
        const x=at.getX(k),y=at.getY(k),z=at.getZ(k);
        if(Math.abs(x)>.069||y<1.556||y>1.675||z<.081)continue;
        const key=(Math.round(x*16000)*8192+Math.round(y*16000))*8192+Math.round(z*16000);
        const group=groups.get(key)||[];
        group.push(k);groups.set(key,group);
      }
      for(const seam of groups.values())if(seam.length>1){
        vec.set(0,0,0);
        for(const k of seam)vec.add(spot.fromBufferAttribute(normals,k));
        vec.normalize();
        for(const k of seam)normals.setXYZ(k,vec.x,vec.y,vec.z);
      }
      g.setAttribute('normal',normals);
      const handIds=['LeftHand','RightHand'].map(name=>mesh.skeleton.bones.indexOf(joints[name].bone));
      const wrists=[joints.LeftHand.pos,joints.RightHand.pos];
      const p=attr.position,v=new V();
      for(let i=0;i<p.count;i++){
        for(let k=0;k<4;k++){
          const index=handIds.indexOf(attr.skinIndex.array[4*i+k]);
          if(index<0||attr.skinWeight.array[4*i+k]<65)continue;
          const wrist=wrists[index];
          v.fromBufferAttribute(p,i);v.x*=-1;v.z*=-1;
          v.sub(wrist);
          const d=v.length();
          v.multiplyScalar(d>.03?.03/d:1);
          v.add(wrist);p.setXYZ(i,-v.x,v.y,-v.z);
          break;
        }
      }
      // Draw the ragged end of the scanned sleeve in under the sewn cuff.
      for(const side of ['Left','Right']){
        const wrist=joints[side+'Hand'].pos,back=joints[side+'ForeArm'].pos.clone().sub(wrist).normalize(),axis=new V();
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i);v.x*=-1;v.z*=-1;v.sub(wrist);
          const t=v.dot(back);if(t<-.05||t>.085||v.lengthSq()>.02)continue;
          axis.copy(back).multiplyScalar(t);v.sub(axis);
          const r=v.length(),most=.029+.02*smooth(.045,.085,t);
          if(r>most){v.multiplyScalar(most/r).add(axis).add(wrist);p.setXYZ(i,-v.x,v.y,-v.z)}
        }
      }
      closedHands.set(original,g);
    }
    // Four dyes on one scan. Share every buffer except the vertex colour.
    const base=closedHands.get(original);
    if(!dyes[i]){
      const g=skinGeometry(base);
      const {position:p,normal:n}=base.attributes,dye=new Float32Array(3*p.count);
      const shade=garmentShade(i,false,p.count);
      const leather=[2.28,1.65,1.19];
      const uniform=[[1.42,1.23,1.03],[1.05,1.08,.98],[1.64,1.38,1.12],[1.23,1.12,.95]][i];
      const beard=[.44,.41,.65,.35][i],crop=[.72,.93,.87,.95][i];
      const face=[[.75,.55,.43],[.37,.25,.195],[.67,.47,.36],[.56,.4,.32]][i];
      const vest=[[1.18,1.02,.88],[.88,.91,.82],[1.35,1.11,.94],[.97,.92,.85]][i];
      const helmet=[[1.27,1.13,.94],[.78,.81,.72],[1.55,1.33,1.04],[.93,.91,.8]][i];
      for(let k=0;k<p.count;k++){
        const x=p.getX(k),y=p.getY(k),z=p.getZ(k),u=Math.abs(x);
        const shell=y>1.672||y>1.622&&z<.053,skin=u<.104&&y>1.501&&!shell;
        const boot=y<.182,gear=u<.197&&y>1.063&&y<1.446;
        const tint=skin?face:boot?leather:shell?helmet:gear?vest:uniform;
        const wear=.088*Math.sin(y*46+x*26+z*25)+.054*Math.sin(x*125+z*116-y*118);
        let value=(skin?1.04:1.1+.18*n.getY(k)+wear)*(shade?1-.81*shade[k]/255:1);
        if(skin){
          // Close-cropped hair at the nape, beard shadow and dirt under the rim.
          const hair=smooth(1.526,1.611,y)*(1-smooth(-.036,.014,z));
          const stubble=(1-smooth(1.55+.45*u,1.59+.62*u,y))*smooth(.031,.084,z);
          value*=(1-hair*crop)*(1-stubble*beard);
          // Brow shadow reaches the temples. Leave the raised bridge and
          // the tops of the cheeks in the light.
          const socket=smooth(.017,.001,Math.abs(y-1.65))*smooth(.036,.008,Math.abs(u-.034));
          value*=(1-.43*smooth(1.617,1.676,y))*(1-.19*socket);
        }
        if(y>.96&&y<1.084&&u<.171)value*=.81+.15*Math.abs(y-1.036)/.074;
        if(y<.13)value*=.74+2*y;
        dye[k*3]=value*tint[0];dye[k*3+1]=value*tint[1];dye[k*3+2]=value*tint[2];
      }
      g.setAttribute('color',new T.BufferAttribute(dye,3));
      mesh.material.vertexColors=true;
      dyes[i]=g;
    }
    mesh.geometry=dyes[i];
    return base;
  }
  // Squad equipment, sewn into one skinned draw on the soldier's own bones.
  const squadKits=[];
  /*@@include(actorKit.js)*/
  function squadKit(i,joints,face){
    if(squadKits[i])return squadKits[i];
    const unit=batch(true),{trim}=unit,sides=[-1,1],straps=[0xb7b5a1,0x95988c,0xbab6a5,0x95958a][i],hardware=0x45443c,tape=0xe1f5ff;
    const bone=name=>boneOrder.indexOf(name),shift=v=>new T.Matrix4().makeTranslation(v.x,v.y,v.z);
    for(const side of sides){
      const name=side===1?'Right':'Left',arm=joints[name+'Arm'].pos,fore=joints[name+'ForeArm'].pos,wrist=joints[name+'Hand'].pos;
      unit.band(arm,fore,joints.Hips.abs,side,.182-.004*side+(i-1.5)*.005,tape);
      // Buttoned sleeve cuff closing over the glove.
      unit.on(bone(name+'ForeArm'),new T.Matrix4().compose(new V().lerpVectors(fore,wrist,.87),new Quat().setFromUnitVectors(new V(0,1,0),fore.clone().sub(wrist).normalize()),new V(1,1,1)));
      unit.form(0,0,0,[[-.034,.0305,.0315,0,.55],[-.028,.0345,.0355,0,.85],[.0,.0375,.0385,0,1],[.03,.043,.044,0,.95],[.052,.043,.044,0,.7]],11,0x9d9a85,1,0,0,0,1,.4);
      trim(()=>unit.form(0,-.016,0,[[-.008,.0372,.0382,0,.7],[.008,.0386,.0396]],11,straps,3));
      hand(unit,side,[0x4e4b3c,0x57523f,0x45453c,0x544d3f][i],0x3a382e,holding,wrist,fore);
    }
    unit.on(bone('Spine02'));
    {
      const carrier=[0xb9bab3,0xa0a395,0xd5c9b1,0xa09f93][i];
      // A soft water carrier with a rolled upper flap, two cinches and a drag
      // handle. Recess its sides into the plate bag under the shoulder straps.
      const depth=i===1||i===2?.011:0;
      unit.form(0,0,.197,[[.128,.058,.022,0,.49],[.142,.085,.042,0,.81],
        [.215,.086,.052+depth,.002,.94],[.27,.085,.046+depth,0,.76],
        [.312,.091,.057+depth,0,.96],[.386,.087,.054+depth,0,1],
        [.418,.077,.038+depth,.001,.84],[.427,.062,.025,.002,.61]],
        12,carrier,i===3?3:1,0,0,.009,.55,.42);
      unit.form(0,.397,.222+depth,[[-.021,.068,.022,.009,.45],[-.017,.084,.03,.005,.79],
        [-.009,.085,.032,.005,1.06],[.019,.08,.026,.004,.95],[.032,.065,.015,-.004,.8]],
        12,carrier,1,.06,0,.027,.61,.5);
      for(const s of sides){
        unit.tube([s*.043,.414,.217],[s*.033,.451,.208],.009,hardware,2,5);
        // Sewn shoulder straps follow the contour at the top of the carrier.
        unit.quad([s*.113-.016,.337,.176],[s*.113+.016,.337,.176],
          [s*.121+.016,.44,.158],[s*.121-.016,.44,.158],carrier,1);
        unit.quad([s*.121-.016,.44,.158],[s*.121+.016,.44,.158],
          [s*.097+.017,.496,.138],[s*.097-.017,.496,.138],straps,3);
      }
      unit.tube([-.033,.451,.208],[.033,.451,.208],.009,0x706a57,2,5);
      for(const [y,d] of [[.18,.053],[.229,.056],[.278,.053]]){
        const r=d+depth;
        unit.form(0,y,.197,[[-.012,.088,r,0,.52],[-.008,.09,r+.002,0,.87],
          [.01,.09,r+.002,0,1.05]],12,straps,3,0,0,.012,.56,.24);
      }
      for(const s of sides){
        // Piping runs along the bowed edge, right over the strap ends.
        const x=s*.061;
        unit.tube([x,.147,.231],[x,.207,.246+depth],.0035,0x5a564a,2,4);
        unit.tube([x,.207,.246+depth],[x,.311,.246+depth],.0035,0x5a564a,2,4);
        unit.tube([x,.311,.246+depth],[x,.381,.246+depth],.0035,0x6c6552,2,4);
      }
      // Low-profile woven patch. Only the outward face carries the insignia.
      const badge=.255+depth;
      unit.box(-.002,.34,badge-.004,.102,.059,.012,0x625e50,2,-.033,0,.018);
      unit.quad([-.049,.314,badge+.003],[.045,.316,badge+.003],
        [.045,.365,badge+.002],[-.049,.363,badge+.002],0xdedccf,6);


      // The existing strip below the patch is still visible when the
      // shooter's raised arm is hidden by their own shoulder.
      unit.quad([-.038,.279,badge+.003],[.034,.278,badge+.003],
        [.034,.294,badge+.002],[-.038,.295,badge+.002],tape,7);

      // Padded radio sleeve and lashing. The whip bends under its own weight.
      const hand=i===2?1:-1,rx=hand*.132,ry=i===0||i===3?-.02:0;
      unit.form(rx,.292+ry,.176,[[-.072,.03,.031,0,.6],[-.061,.04,.04,0,.94],
        [.034,.041,.038],[.042,.044,.042,0,.78],[.051,.041,.04,0,1.06]],
        10,carrier,1,0,hand*.27,hand*.041,.55,.44);
      unit.form(rx,.347+ry,.176,[[-.009,.034,.029],[.024,.034,.029],[.032,.029,.024]],
        8,hardware,2,0,hand*.27,0,.48);
      unit.form(rx,.265+ry,.177,[[-.013,.042,.042,0,.77],[.009,.043,.043]],
        10,straps,3,0,hand*.27,hand*.053,.47);
      unit.tube([rx-.016*hand,.369+ry,.178],[rx-.016*hand,.389+ry,.178],.009,0x292a25);
      const ax=rx+hand*.018,az=.181;
      unit.tube([ax,.368+ry,az],[ax+hand*.007,.421+ry,az+.005],.009,0x33332e);
      const mid=[ax+hand*.017,.494+ry,az+.014];
      unit.tube([ax+hand*.006,.416+ry,az+.005],mid,.004,0x2b2c25,0,5);
      unit.tube(mid,[ax+hand*(.027+i*.011),.595+ry+(i%2)*.064,az+.035],.0031,0x393832,0,5);
      // Break up the repeated plate bag with role-specific equipment.
      // All the small fittings are omitted from the distant index buffer.
      const face=.256+depth;
      if(i===0){
        // Folded tourniquet, with a windlass trapped in the retaining loop.
        unit.form(-.044,.216,face,[[-.067,.015,.01,0,.55],[-.058,.024,.018],
          [.056,.023,.017],[.066,.014,.012]],8,0x32322b,2,0,0,-.08,.44);
        trim(()=>{
          for(const y of [.18,.24])unit.box(-.044,y,face+.014,.052,.018,.011,straps,3,0,0,-.06);
          unit.tube([-.059,.23,face+.022],[-.031,.278,face+.021],.005,0x262723,0,5);
          unit.box(-.045,.264,face+.022,.024,.011,.005,0x7f3529,2);
        });
      }else if(i===1){
        // Flat zippered first-aid pouch, subdued tape identifier.
        unit.form(0,.203,face+.009,[[-.072,.067,.02,0,.48],[-.058,.084,.036],
          [.045,.086,.035],[.059,.08,.034,0,.58],[.068,.074,.023]],10,0x515241,2,0,0,-.027,.39,.23);
        trim(()=>{
          for(const s of sides){
            unit.box(.064*s,.201,face+.041,.015,.113,.009,straps,3,0,s*.22);
            unit.box(.064*s,.238,face+.047,.022,.023,.008,hardware,2);
          }
          unit.box(0,.203,face+.046,.064,.064,.005,0x363a30,2);
          unit.box(0,.203,face+.049,.048,.015,.003,0xb5ac93,2);
          unit.box(0,.203,face+.049,.015,.048,.003,0xb5ac93,2);
        });
      }else if(i===2){
        // Rolled poncho: the end straps pinch the cloth against the carrier.
        unit.form(0,.179,face+.022,[[-.124,.03,.031,0,.58],[-.112,.046,.048],
          [-.076,.042,.043],[0,.049,.052],[.076,.042,.042],[.112,.048,.048],[.121,.034,.034]],
          10,0xa08c68,2,0,0,pi*.5,.85,.5);
        trim(()=>{for(const s of sides){
          unit.form(.074*s,.178,face+.021,[[-.011,.047,.048,0,.75],[.011,.047,.048]],9,0x413e34,2,0,0,pi*.5);
          unit.box(.074*s,.186,face+.069,.025,.021,.008,0x292a25,0);
        }});
      }else{
        // Shock cord under a pair of clips.
        trim(()=>{for(const s of sides){
          for(const y of [.18,.229]){
            unit.tube([s*.066,y,face],[0,y+.022,face+.006],.0038,0x2b2a24,0,5);
            unit.tube([0,y+.022,face+.006],[-s*.066,y+.049,face],.0038,0x2b2a24,0,5);
          }
          unit.box(s*.065,.268,face,.018,.029,.008,hardware,2);
        }});
      }
      trim(()=>{
        // Radio guard and a short section of feed cable by the collar.
        for(const dy of [0,.009,.018])unit.box(rx,.349+ry+dy,.204,.041,.004,.007,0x272921,0,0,hand*.27);
        unit.sweep([[rx,.369+ry,.186],[rx*.8,.41,.196],[rx*.85,.466,.172],[rx*.71,.497,.127],
          [rx*.67,.516,.082],[rx*.61,.515,.033]],[.006,.005,.005,.005,.005,.006],5,0x262721,0);
      });

      // Helmet cover elastic, night-vision shroud and the two rear tabs.
      unit.on(bone('Head'),shift(joints.Head.pos));
      const elastic=[0x969383,0x58594f,0xb5ac8c,0x747168][i];
      unit.form(0,.116,-.021,[[-.01,.123,.14,0,.57],[-.007,.125,.141],
        [.006,.123,.138],[.009,.12,.136,0,.77]],18,elastic,3,.042,0,.014,.96,.11);
      for(const s of sides){
        unit.box(s*.021,.117,.119,.021,.012,.004,tape,7,-.196,-s*.14);
        unit.box(s*.092,.112,.076,.019,.026,.009,0x49473b,2,-.13,s*.82);
      }
      unit.box(0,.136,-.152,.046,.041,.012,0x54554a,0,-.28);
      unit.box(0,.134,-.16,.031,.027,.011,0x1d201f,0,-.25);
      trim(()=>{
        unit.box(0,.144,-.166,.026,.005,.006,0x686654,0,-.21);
        for(const s of sides)unit.tube([s*.017,.124,-.162],[s*.017,.124,-.165],.003,0x99957d,0,5);
      });
      if(i===0||i===1){
        // The ear cups sit below the helmet lip, with a cantilevered boom.
        for(const s of sides){
          unit.form(s*.092,.021,-.022,[[-.045,.014,.024,0,.62],[-.031,.025,.038],
            [.023,.026,.038],[.039,.02,.03]],9,0x272927,0,0,s*.1,0,.76);
          trim(()=>{
            unit.form(s*.111,.02,-.023,[[-.035,.007,.021,0,.6],[-.021,.015,.029],
              [.021,.015,.028],[.031,.01,.02]],8,i===1?0x40443c:0x6e694f,2,0,s*.14,0,.7);
            for(const z of [-.046,.003])unit.tube([s*.121,.021,z],[s*.128,.099,z-.011],.0038,0x24241e,0,4);
            unit.box(s*.119,.091,-.031,.019,.017,.069,0x34342b,2);
            unit.tube([s*.122,.013,-.024],[s*.13,.013,-.024],.009,0x343731,0,6);
            unit.tube([s*.129,.013,-.024],[s*.132,.013,-.024],.004,0x656458,0,5);
          });
        }
        trim(()=>{
          unit.sweep([[-.113,.007,-.044],[-.096,-.005,-.101],[-.058,-.003,-.127],[-.031,.002,-.137]],
            [.0045,.0033,.0033,.004],5,black,0);
          unit.seg([-.037,.001,-.137],[-.018,.002,-.141],.008,.008,0x262722,2);
        });
      }
      if(i===2){
        // A pair of elastic loops over the sand cover.
        trim(()=>{for(const s of sides){
          unit.sweep([[s*.067,.115,.101],[s*.055,.169,.083],[s*.04,.205,.05],
            [s*.034,.219,-.009],[s*.042,.205,-.066],[s*.062,.163,-.112],[s*.081,.113,-.121]],
            Array(7).fill(.004),5,0x484334,2);
          unit.box(s*.069,.13,.093,.015,.035,.011,0x5c5747,2,-.26,s*.56);
        }});
      }
      if(i===3){
        // Counterweight sleeve above the nape and a routed power lead.
        unit.form(0,.143,.101,[[-.023,.043,.012,0,.62],[-.018,.051,.021],
          [.016,.048,.019,-.009],[.026,.039,.014,-.013]],10,0x484637,2,0,0,0,.5);
        trim(()=>{
          for(const s of sides)unit.box(s*.028,.144,.117,.012,.046,.008,0x282921,2,-.24);
          unit.sweep([[.038,.157,.111],[.063,.159,.098],[.095,.147,.061],[.116,.122,.014],
            [.107,.137,-.067],[.075,.152,-.099],[.023,.145,-.149]],Array(7).fill(.0038),5,black,0);
        });
      }
      if(i===1||i===3){
        // One curved shield with a nose cut. The brow bar tucks under the
        // helmet rim, and both ends sweep back along the temples.
        const lens=i===1?0x9fb0b4:0xd0a070;
        const at=(t,y,proud=0)=>{const a=1.3*t,c=(1-Math.cos(a))/(1-Math.cos(1.3));return [(.0885+proud)*Math.sin(a)/Math.sin(1.3),y,-.1365-proud+.059*c]};
        const row=(y,proud,notch,rise)=>Array.from({length:13},(_,k)=>{const t=k/6-1;return at(t,y+notch*Math.exp(-((t/.17)**2))+rise*smooth(.6,1,Math.abs(t)),proud)});
        {
          unit.panel([row(.0965,0,0,0),row(.081,.003,0,0),row(.0595,0,.0175,.015)],[0,0,-1],lens,8,
            (j,k)=>[1,2.1,3.4][j]*(1+.5*Math.exp(-(((k-(i===1?3.6:7.8)+j)/2)**2))));
          unit.sweep(Array.from({length:9},(_,k)=>at(k/4-1,.0972,.0012)),Array(9).fill(.0036),4,0x23251f,0);
          for(const s of sides)unit.tube([s*.088,.0925,-.079],[s*.086,.06,-.026],.004,0x23251f,0,4);
        }
      }
    }
    if(face&&(i===0||i===2)){
      // Bare eyes under the rim, narrowed against the light.
      const {abs}=joints.Hips;
      unit.on(bone('Head'));
      trim(()=>{
        unit.eyes(faceDepth(face,-.055,.055,1.63,1.675),{x:[-.0346,.0331],y:[1.6516,1.6508],wide:.0134,
          open:i?.7:.72,gaze:i?[-.0006,.0001]:[.0008,-.0002],droop:i?-.05:.07},abs,
          [0x080707,i?0x513623:0x405155,0x141110,i?0x897b70:0x978a7e,0x504138,0x2b201a,i?0x70503f:0x9c7363,i?0x74503f:0x966a5b,0xd8d6d0]);
      });
    }
    let cut;
    const kit=unit.skinned(joints.Hips.abs,i,()=>cut=fieldKit(unit,i,bone,shift,joints),()=>harness(unit,bone,joints,i));
    for(const g of [kit.near,kit.middle,kit.far,kit.shadow]){
      const [start,swap,end]=cut,ids=g.index.array;
      g.pack=skinGeometry(g).setIndex(new T.BufferAttribute(ids.filter(k=>k<start||k>=swap),1));
      g.setIndex(new T.BufferAttribute(ids.filter(k=>k<swap||k>=end),1));
    }
    kit.identify=identification(kit.near,i);
    squadKits[i]=kit;
    if(squadKits.filter(Boolean).length===4)sleeves.clear();
    return squadKits[i];
  }

  // Support-hand choreography for each kind of feed. Times are fractions of
  // the reload; every stop is a physical place on the weapon or the wearer.
  const shellCycle=.15;
  const LOADS={
    box:{left:[[0,'hold'],[.02,'hold'],[.115,'mag'],[.15,'mag'],[.2,'out'],[.245,'toss'],[.37,'pouch'],[.415,'pouch'],[.54,'out'],[.615,'near'],[.655,'mag'],[.7,'mag']],
      grab:.145,drop:.225,fresh:.4,seat:.65,cant:[-.02,.2,-.46],work:[.105,.74]},
    drum:{left:[[0,'hold'],[.02,'hold'],[.12,'mag'],[.17,'mag'],[.23,'out'],[.28,'toss'],[.4,'pouch'],[.45,'pouch'],[.575,'out'],[.635,'near'],[.68,'mag'],[.72,'mag']],
      grab:.165,drop:.26,fresh:.44,seat:.675,cant:[-.045,.13,-.3],work:[.11,.77]},
    // Push the cylinder out, slap the rod, then six fresh rounds from behind.
    wheel:{left:[[0,'hold'],[.02,'hold'],[.08,'side'],[.115,'side'],[.165,'rod'],[.2,'rod'],[.215,'slap'],[.25,'rod'],[.38,'pouch'],[.425,'pouch'],[.53,'out'],[.58,'near'],[.615,'mag'],[.65,'mag']],
      grab:.19,drop:.19,fresh:.41,seat:.645,cant:[-.12,.24,-.34],work:[.09,.77]},
    shell:{left:[[0,'hold'],[.01,'hold'],...[0,1,2,3,4].flatMap(k=>{
      const t=k*shellCycle;
      return [[t+.08,'pouch'],[t+.09,'pouch'],[t+.14,'near'],[t+.16,'mag'],[t+.17,'mag']];
    }),[.905,'hold'],[1,'hold']],
      cant:[-.03,.03,-.62],work:[.07,.8]}
  };
  // Carriage. lead and back stagger the boots, toe is their splay, blade turns
  // the chest off the target and load shifts weight over one hip. low and slung
  // are the muzzle angles of the ready and patrol positions.
  const CARRIAGE={
    ally:[
      {drop:.05,lead:.15,back:.12,width:.128,toeL:.1,toeR:-.42,blade:-.24,load:.012,lean:.2,low:-.5,slung:-.86,cross:.42,cant:-.05,elbow:.5,wing:.36,tilt:-.17},
      {drop:.075,lead:.1,back:.16,width:.146,toeL:.16,toeR:-.3,blade:-.17,load:-.018,lean:.24,low:-.62,slung:-1,cross:.26,cant:.02,elbow:.3,wing:.2,tilt:-.13},
      {drop:.036,lead:.08,back:.1,width:.118,toeL:.06,toeR:-.52,blade:-.32,load:.028,lean:.16,low:-.42,slung:-.7,cross:.62,cant:-.09,elbow:.72,wing:.5,tilt:-.2},
      {drop:.062,lead:.19,back:.13,width:.14,toeL:.03,toeR:-.36,blade:-.21,load:-.006,lean:.22,low:-.55,slung:-.92,cross:.36,cant:-.02,elbow:.42,wing:.28,tilt:-.15}],
    enemy:[
      {drop:.045,lead:.17,back:.15,width:.13,toeL:.08,toeR:-.6,blade:-.34,load:.02,lean:.2,low:-.46,slung:-.74,cross:.5,cant:-.07,elbow:.7,wing:.55,tilt:-.2},
      {drop:.08,lead:.13,back:.15,width:.15,toeL:.12,toeR:-.34,blade:-.15,load:-.015,lean:.26,low:-.6,slung:-.96,cross:.3,cant:.03,elbow:.26,wing:.16,tilt:-.12},
      {drop:.032,lead:.21,back:.13,width:.122,toeL:-.02,toeR:-.72,blade:-.42,load:.034,lean:.13,low:-.38,slung:-.62,cross:.68,cant:-.12,elbow:.95,wing:.8,tilt:-.24},
      {drop:.088,lead:.19,back:.2,width:.172,toeL:.18,toeR:-.5,blade:-.4,load:-.022,lean:.28,low:-.36,slung:-.66,cross:.46,cant:-.04,elbow:.58,wing:.45,tilt:-.18}],
    hostage:[
      {drop:.03,lead:.03,back:.03,width:.1,toeL:.2,toeR:-.24,blade:.05,load:.024,lean:.1},
      {drop:.022,lead:.05,back:.02,width:.084,toeL:.12,toeR:-.16,blade:-.06,load:-.024,lean:.07}]
  };
  const bound01=(x,a,b)=>Math.min(b,Math.max(a,x)),blend=(a,b,t)=>a+(b-a)*t;
  const around=a=>Math.atan2(Math.sin(a),Math.cos(a)),glide=(rate,dt,snap=false)=>snap?1:1-Math.exp(-rate*dt);
  const poseE=new T.Euler(0,0,0,'YXZ'),turned=(q,yaw,pitch=0,roll=0)=>q.setFromEuler(poseE.set(pitch,yaw,roll,'YXZ'));
  const bodyInv=new Quat(),chestInv=new Quat(),chestRoot=new Quat(),gunRoot=new Quat(),headRoot=new Quat(),wristQ=new Quat(),relQ=new Quat(),workQ=new Quat(),toeQ=new Quat();
  const spotA=new V(),spotB=new V(),hipAt=new V(),ankleAt=new V(),eyeAt=new V(),sightAt=new V(),pushAt=new V(),poleAt=new V();
  const spanBasis=(x,z)=>{
    // Orthonormal hand axes from the direction of the fingers' wrap and the palm axis.
    const Zv=z.clone().normalize(),Xv=x.clone().addScaledVector(Zv,-x.dot(Zv)).normalize(),Yv=new V().crossVectors(Zv,Xv);
    return new Quat().setFromRotationMatrix(new T.Matrix4().makeBasis(Xv,Yv,Zv));
  };
  // Joints the scanned rigs lack: a trigger finger, and the knuckles, fingertips
  // and thumb of the support hand. They go at the end of the existing skeleton.
  function addFingers(mesh,grip){
    const extra=[];
    // makeCharacter has already updated the bind matrices.
    const inverse=new T.Matrix4();
    for(const side of [1,-1]){
      const prefix=side===1?'Right':'Left',hand=mesh.skeleton.bones.find(b=>b.name===prefix+'Hand');
      const wrist=new V().setFromMatrixPosition(hand.matrixWorld),made={};
      for(const [name,[x,y,z]] of Object.entries(side===1?grip.right.joint:grip.left.joint)){
        const bone=new T.Bone(),parent=name==='Tips'?made.Grip:name==='Middle'?made.Index:name==='Tip'?made.Middle:hand;
        bone.name=prefix+name;parent.add(bone);
        inverse.copy(parent.matrixWorld).invert();
        bone.position.set(wrist.x-x,wrist.y+y,wrist.z-z).applyMatrix4(inverse);
        parent.matrixWorld.decompose(vec,bone.quaternion,spot);
        bone.quaternion.invert();
        bone.updateMatrixWorld(true);made[name]=bone;extra.push(bone);
      }
    }
    mesh.bind(new T.Skeleton([...mesh.skeleton.bones,...extra]),mesh.bindMatrix);
  }
  /*@@include(hitzones.js)*/
  /*@@include(captive.js)*/
  /*@@include(figureLight.js)*/
  let born=0;

  const worldCheck=new T.Matrix4();
  function sharePose(root,skeleton,atRest){
    const world=root.updateMatrixWorld,skin=skeleton.update;
    let dirty=true,frozen=false;
    // matrixWorldAutoUpdate on a hidden root doesn't stop Three walking
    // its children. Leave explicit updateWorldMatrix calls for hits alone.
    root.updateMatrixWorld=function(force){
      if(!this.visible&&!this.matrixWorldNeedsUpdate)return;
      // Once the final pose has reached the world matrices, neither pass
      // needs to recompute it until the figure or its parent moves.
      const settled=this.visible&&this.matrixWorldAutoUpdate&&atRest();
      if(settled&&frozen&&!this.matrixWorldNeedsUpdate){
        worldCheck.compose(this.position,this.quaternion,this.scale);
        if(this.parent)worldCheck.premultiply(this.parent.matrixWorld);
        if(worldCheck.equals(this.matrixWorld))return;
      }
      world.call(this,force);
      frozen=settled;
      dirty=true;
    };
    // The shadow and camera passes share one world transform pass. Upload
    // the bones on the first draw that needs them, whichever pass it is.
    skeleton.update=function(){
      // A direct updateWorldMatrix also leaves the root marked for update.
      if(!dirty&&!root.matrixWorldNeedsUpdate)return;
      skin.call(this);
      dirty=false;
    };
  }

  function person(kind,variant=0,onStep,wearer=false,pirate=0){
    const ally=kind==='ally',civilian=kind==='hostage',armed=!civilian,i=variant&3;
    const root=new T.Group(),body=new T.Group(),frame=new T.Group();
    const mesh=makeCharacter(kind,variant);
    let weapon=ally?squadWeapon():armed?makeRivalWeapon(pirate?0:i):null;
    const joints={};
    const grip=armed?grips[ally?0:pirate?1:i+1]:null;
    if(armed)addFingers(mesh,grip);
    mesh.rotation.y=pi;
    mesh.updateMatrixWorld(true);
    for(const bone of mesh.skeleton.bones){
      // Use the just-updated bind matrices instead of walking the ancestors
      // again for every position and rotation.
      const pos=new V(),rotation=new Quat(),inverseParent=new Quat();
      bone.matrixWorld.decompose(pos,rotation,spot);
      bone.parent.matrixWorld.decompose(vec,inverseParent,spot);
      joints[bone.name]={bone,pos,rotation,inverseParent:inverseParent.invert(),seat:bone.position.clone()};
    }
    let hitSurface=ally?prepareGloves(mesh,joints):null;
    const pelvis=joints.Hips.pos.clone();
    for(const j of Object.values(joints)){j.abs=j.pos.clone();j.pos.sub(pelvis)}
    mesh.position.copy(pelvis).negate();
    body.add(mesh,frame);root.add(body);
    const detail=[];
    let gear,eyelids,blinkAt=0;
    if(armed){
      boneOrder=mesh.skeleton.bones.map(b=>b.name);holding=grip;
      let kit;
      if(ally)kit=squadKit(i,joints,hitSurface);
      else{
        const outfit=dress(i,mesh,joints);hitSurface=outfit.surface;
        mesh.geometry=outfit.geometry;mesh.material=outfit.material;kit=outfit.gear;
        if(pirate){
          mesh.geometry=coast.shirt(skinGeometry(mesh.geometry),pirate);
          kit=loadout(i,mesh.geometry,joints,looks[i],true);
        }
      }
      gear=new T.SkinnedMesh(kit.near,cloth);
      // At the world shadow map's texel size the stitched trim and fingers
      // share the silhouette of the coarser webbing, even at arm's length.
      if(kit.shadow){
        kitShadow(kit.near,kit.middle,kit.far,kit.shadow);
        if(kit.near.pack)kitShadow(kit.near.pack,kit.middle.pack,kit.far.pack,kit.shadow.pack);
        kit.shadow=null;
      }
      gear.position.copy(mesh.position);gear.rotation.copy(mesh.rotation);
      gear.bind(mesh.skeleton,mesh.bindMatrix);gear.boundingSphere=mesh.boundingSphere;
      gear.receiveShadow=true;body.add(gear);
      const piece={mesh:gear,...kit};
      if(kit.lids&&!wearer){eyelids=piece;piece.shut=0}
      detail.push(piece);
      detail.push(actorDetail(mesh,ally?0:1));
    }
    const pivot=joints.Spine02.pos;
    const blob=shadow(root,.95,1.02);
    const sides=[-1,1],limbs=[];
    const head=new T.Group();head.position.copy(joints.Head.pos);frame.add(head);
    if(civilian&&pirate)coast.headwear(head,joints.Head.abs,pirate-1);
    const forwardHinge=new V(0,0,-1),backHinge=new V(0,0,1);
    for(const side of sides){
      const prefix=side===1?'Right':'Left';
      const j=name=>joints[prefix+name];
      const leg=link(j('UpLeg'),j('Leg'),j('Foot'),forwardHinge,1);
      const arm=link(j('Arm'),j('ForeArm'),j('Hand'),backHinge,.42,armed);
      const toe=j('ToeBase').pos.clone().sub(j('Foot').pos),collar=j('Shoulder');
      // Neutral wrist: the sculpted hand carried straight on the bind forearm.
      const back=arm.v.clone().negate(),thumb=new V(0,0,-1).addScaledVector(back,back.z).normalize();
      const natural=side===1?new T.Matrix4().makeBasis(new V().crossVectors(thumb,back),thumb,back)
        :new T.Matrix4().makeBasis(thumb.clone().negate(),new V().crossVectors(back,thumb.clone().negate()),back);
      limbs.push({side,arm,leg,collar,reach:arm.first.pos.clone().sub(collar.pos),natural:new Quat().setFromRotationMatrix(natural),neutral:new Quat().setFromRotationMatrix(natural).invert(),
        toeJoint:j('ToeBase'),ankle:new V(),high:j('Foot').abs.y,ball:Math.hypot(toe.x,toe.z),toeHigh:j('ToeBase').abs.y,restQ:turned(new Quat(),-Math.atan2(-toe.x,-toe.z)),
        fingers:(side===1?['Index','Middle','Tip']:['Grip','Tips','Thumb']).map(j),
        // World-space footing. A planted boot does not move until its next step.
        x:0,z:0,y:0,yaw:0,rise:0,pitch:0,down:true,u:1,start:0,stepped:false,ideal:[0,0,0],
        // Give both feet the same fields before either starts a swing or kneels.
        stair:false,tucked:false,duration:0,pace:0,forward:0,error:0,
        fx:0,fz:0,fy:0,fyaw:0,fpitch:0,tx:0,tz:0,tyaw:0,
        localX:0,localZ:0,sinTurn:0,cosTurn:1,limit:0});
    }
    const rifle=new T.Group();frame.add(rifle);
    const shaft=ally?arrows.single():null;
    if(shaft){shaft.name='Arrow';shaft.visible=false;shaft.receiveShadow=true;frame.add(shaft)}
    const muzzle=new T.Sprite(flashMat);muzzle.visible=false;rifle.add(muzzle);
    let loose=null,spent=null,links=8,emptyHand=false,emptyDrop=false;
    const drum=weapon?.feed.kind==='drum',receiver=weapon?.mesh;
    if(armed){
      rifle.add(weapon.mesh);if(weapon.slide)rifle.add(weapon.slide);
      if(ally){receiver.name=weapon.name;rifle.userData.firearm=weapon.firearm}
      loose=weapon.loose;loose.name='Reload';loose.visible=false;frame.add(loose);
      if(weapon.feed.kind!=='shell'){spent=loose.clone();spent.name='Dropped';spent.receiveShadow=true;spent.visible=false;root.add(spent)}
    }
    let length=weapon?.length??.868,recoil=weapon?.recoil??.8;
    muzzle.position.set(0,.008,-length-.081);

    const style=CARRIAGE[kind][civilian?i&1:i],own=++born;
    const chance=k=>{const v=Math.sin(own*53.7+k*17.9)*43758.5453;return v-Math.floor(v)};
    const breath=.8+.3*chance(4);
    const [left,right]=limbs,neck=joints.neck,skull=joints.Head;
    const eye=ally?new V(.032,.077,-.108):new V(.032,.137,-.158);
    // Thickness of clothing and webbing between the shoulder joint and the stock.
    const depth=ally?.098:[.108,.106,.136,.132][i];
    const nape=skull.pos.clone().sub(neck.pos);
    let kick=0,flare=0,bind=0,sinceShot=9,jolt=0,dead=null,deadSince=0,distant=false,open=false;
    // Ground track and slow body state, all in world or actor units.
    let fresh=true,lastX=0,lastZ=0,lastYaw=0,lastTime=0,speedX=0,speedZ=0,speed=0,yawRate=0;
    let cycle=0,moving=false,stirring=0,backing=false,dirX=0,dirZ=-1,hips=0,drop=0,flowX=0,flowZ=0;
    let tidy=0,nextShift=5+6*chance(1),shuffle=0,glance=0,glanceTo=0,glanceUp=0,glanceUpTo=0,nextGlance=1+chance(2)*2,kneel=0;
    let hipTurn=0,hipPitch=0,hipRoll=0,stairs=false,air=0,peek=0,lowStep=0,groundOffset=0;
    let sling=0,turnLag=0,loadPhase=-1,brake=0,transfer=0;

    // Build hit partitions and mask tables once per shape, independent of dye.
    // Capture the private position buffer that the eyelids and jaw will deform.
    const captive=civilian?createCaptive(mesh,frame,limbs,i&1):null;
    const display=mesh.geometry;
    if(hitSurface)mesh.geometry=hitSurface;
    const reaction=createReaction(root,body,frame,head,rifle,joints,kind,wearer);
    const traceBody=hitZones(root,body,mesh,joints);
    const contact={bone:null,x:0,y:0,z:0,dx:0,dy:0,dz:0};
    mesh.geometry=display;
    lightFigure(mesh,gear,joints,civilian,i&1,ally,civilian?pirate:0);
    function fire(){
      if(civilian||weapon?.bow)return;
      kick=1;flare=.047;sinceShot=0;jolt=recoil*(.8+.4*rnd());
      muzzle.scale.setScalar(.37+rnd()*.22);
      muzzle.visible=true;
    }
    // Bind positions used to rebuild orientations from the collapse particles.
    const legs=limbs.map(l=>l.leg),arms=limbs.map(l=>l.arm);
    const skullRest=joints.Head.pos.clone().add(new V(0,.12,-.07));
    const toes=['Left','Right'].map(n=>joints[n+'ToeBase'].pos.clone().sub(joints[n+'Foot'].pos));
    const gunRest=[new V(0,-.04,-.03),new V(0,.005,.02-length),new V(...(weapon?.mag??[0,-.19,-.36])),new V(0,.06,-.33)];
    if(i===2&&!ally)gunRest[2].set(0,-.1,-.2);
    const restPoints=[legs[0].first.pos,legs[1].first.pos,pivot,arms[0].first.pos,arms[1].first.pos,skullRest];
    const invert=q=>q.invert();
    const restHips=invert(frameOf(new Quat(),restPoints[0],restPoints[1],pivot,1));
    const restChest=invert(frameOf(new Quat(),restPoints[3],restPoints[4],pivot,-1));
    const restGun=invert(frameOf(new Quat(),gunRest[0],gunRest[1],gunRest[2],-1));
    const hipCenter=restPoints[0].clone().add(restPoints[1]).multiplyScalar(.5);
    const neckRest=skullRest.clone().sub(restPoints[3].clone().add(restPoints[4]).multiplyScalar(.5)).normalize();
    const upright=new V(0,1,0),yawQ=new Quat(),hipQ=new Quat(),chestQ=new Quat(),gunQ=new Quat(),handQ=new Quat(),invQ=new Quat();
    const local=Array.from({length:COUNT},()=>new V()),out=new V(),pole=new V();
    const headFix=new Quat(),neckQ=new Quat(),neckLive=new Quat(),neckShift=new V(),shiftLive=new V();
    let easing=false;
    for(const l of limbs){
      l.bend=new V();l.knee=new V();l.tip=new V();l.toe=new V();l.grasp=new Quat();l.wrist=new Quat();
      l.girdle=new Quat();l.girdleLive=new Quat();l.handQ=new Quat();l.curl=[0,0,0,0];l.toeQ=new Quat();
    }
    function headFrom(q){
      // Direction of the skull from the shoulder line, in chest axes.
      invQ.copy(chestQ).invert();
      out.addVectors(local[SHL],local[SHR]).multiplyScalar(-.5).add(local[SKULL]).applyQuaternion(invQ).normalize();
      return q.setFromUnitVectors(neckRest,out);
    }
    function startFall(s){
      yawQ.setFromAxisAngle(upright,s.yaw||0);
      const world=(v,chest)=>{
        const p=v.clone();
        if(chest)p.applyQuaternion(frame.quaternion).add(frame.position);
        return p.applyQuaternion(body.quaternion).add(body.position).applyQuaternion(yawQ);
      };
      const [l,r]=limbs,gun=gunRest.map(v=>world(v.clone().applyQuaternion(rifle.quaternion).add(rifle.position),true));
      const points=[world(l.leg.first.pos),world(r.leg.first.pos),world(pivot),world(l.arm.first.pos,true),world(r.arm.first.pos,true),
        world(skullRest.clone().sub(skull.pos).applyQuaternion(head.quaternion).add(head.position),true),
        world(l.bend,true),world(r.bend,true),world(l.tip,true),world(r.tip,true),
        world(l.knee),world(r.knee),world(l.ankle),world(r.ankle),world(l.toe),world(r.toe),...gun];
      let px=s.impactX,pz=s.impactZ;
      const size=Math.hypot(px,pz);
      // Up close in the trenches people are thrown, not just switched off.
      if(size>.01){const f=(isAshline()?1.55:1)/size;px*=f;pz*=f}
      else{const a=(s.yaw||0)+(i-1.5)*.4;px=Math.sin(a);pz=Math.cos(a)}
      const x=s.x??0,z=s.z??0,ground=s.y||0,boxes=typeof plan==='object'&&plan?.boxes||[];
      const obstacles=boxes.filter(b=>b.l<x+2.3&&b.r>x-2.3&&b.f<z+2.3&&b.b>z-2.3&&b.h-ground>.12&&b.y-ground<1.9)
        .map(b=>({l:b.l-x,r:b.r-x,f:b.f-z,b:b.b-z,y:b.y-ground,h:b.h-ground}));
      const speed=Math.min(1,2.6/(Math.hypot(speedX,speedZ)||1));
      const strike=s.strikeY==null?null:new V((s.strikeX??x)-x,s.strikeY,(s.strikeZ??z)-z);
      const w=typeof wellAt==='function'&&Math.abs(z)<12.7&&(wellAt(x,z)||wellAt(x,z+Math.sign(z)*1.9));
      const well=w&&{x:w.x-x,z:8.7*w.dir-z,side:w.side,dir:w.dir,base:(w.from===level?0:-3.82)-ground,floor:-ground};
      const apart=(a,b)=>points[a].distanceTo(points[b]);
      dead=collapse(points,{strike,well,bed:isAshline()&&ground<.13?(u,v)=>map.floors[0].bed(x+u,z+v):null,velocity:{x:speedX*speed,z:speedZ*speed},push:new V(px,0,pz),head:!!s.headHit,armed,
        busy:[armed&&s.reload>=0&&apart(HAL,TOP)>.3,armed&&apart(HAR,BUTT)>.42],
        variant:i+(ally?5:0),seed:Math.abs(x*7.13+z*3.71+time0(s))%97,back:ally?.13:i===3?.13:.035,front:ally?.05:civilian?.01:.075,obstacles,
        bones:(a,b)=>restPoints[a].distanceTo(restPoints[b])});
      // The live shoulders, neck and look direction relax as the body drops.
      yawQ.invert();
      for(let k=0;k<COUNT;k++)local[k].copy(dead.pos[k]).applyQuaternion(yawQ);
      frameOf(chestQ,local[SHL],local[SHR],local[SPINE],-1).multiply(restChest);
      headFix.copy(headFrom(tempQ).invert()).multiply(head.quaternion);
      neckLive.copy(neckQ);shiftLive.copy(neckShift);easing=true;
      for(const limb of limbs){
        limb.girdleLive.copy(limb.girdle);limb.grasp.copy(limb.handQ);
        limb.wrist.copy(rifle.quaternion).invert().multiply(limb.handQ);
      }
      // A single horizontal shadow plane would hang over lower treads.
      if(w&&Math.abs(z)>8.69)blob.visible=false;
      if(loose?.visible){release(-.2);loose.visible=false}
      muzzle.visible=false;
    }
    function poseFall(){
      yawQ.setFromAxisAngle(upright,-(fallYaw));
      for(let k=0;k<COUNT;k++)local[k].copy(dead.pos[k]).applyQuaternion(yawQ);
      const spine=local[SPINE],live=easing?1-smooth(0,.34,dead.time):0;
      if(live===0)easing=false;
      frameOf(hipQ,local[HIPL],local[HIPR],spine,1).multiply(restHips);
      body.quaternion.copy(hipQ);
      body.position.addVectors(local[HIPL],local[HIPR]).multiplyScalar(.5).sub(out.copy(hipCenter).applyQuaternion(hipQ));
      frameOf(chestQ,local[SHL],local[SHR],spine,-1).multiply(restChest);
      frame.quaternion.multiplyQuaternions(invQ.copy(hipQ).invert(),chestQ);
      frame.position.copy(pivot).applyQuaternion(frame.quaternion).negate().add(pivot);
      poseJoint(joints.Spine02,frame.quaternion);
      headFrom(head.quaternion);
      if(live)head.quaternion.multiply(tempQ.identity().slerp(headFix,live));
      neckQ.identity().slerp(head.quaternion,.45);if(live)neckQ.slerp(neckLive,live);
      neckShift.copy(shiftLive).multiplyScalar(live);
      poseNeck();
      if(armed){
        out.subVectors(local[MAG],local[TOP]).add(local[BUTT]);
        frameOf(gunQ,local[BUTT],local[MUZ],out,-1).multiply(restGun);
        rifle.quaternion.multiplyQuaternions(invQ,gunQ);
        rifle.position.copy(gunRest[0]).applyQuaternion(gunQ).negate().add(local[BUTT]).sub(spine).applyQuaternion(invQ).add(pivot);
      }
      for(let h=0;h<limbs.length;h++){
        const limb=limbs[h];
        const {arm}=limb,elbow=local[ELL+h],wrist=local[HAL+h];
        limb.girdle.identity().slerp(limb.girdleLive,live);seatArm(limb);
        pole.subVectors(elbow,local[SHL+h]).applyQuaternion(invQ);
        end.subVectors(wrist,spine).applyQuaternion(invQ).add(pivot);
        solve(arm,end,pole.x,pole.y,pole.z);
        if(armed){
          const r=dead.released[h];
          if(!r)limb.grasp.copy(rifle.quaternion).multiply(limb.wrist);
          handQ.copy(limb.grasp);
          if(r){
            // Let the wrist sag into line with the forearm once it opens.
            footQ.copy(arm.lowerRotation).multiply(limb.natural);handQ.slerp(footQ,r);
          }
          placeHand(limb,handQ,.55);
          // Dead fingers uncurl a little; none stays on the trigger.
          const o=.45*r;
          if(h)fingers(limb,.8,0,0);
          else if(weapon.brace){
            const [a,b,c,lift]=limb.curl;
            fingers(limb,blend(a,-.225,r),blend(b,-.27,r),blend(c,.09,r),lift*(1-r));
          }else fingers(limb,-.5*o,-.6*o,.2*o);
        }
      }
      invQ.copy(hipQ).invert();
      for(let h=0;h<limbs.length;h++){
        const limb=limbs[h];
        const {leg}=limb;
        pole.subVectors(local[KNL+h],local[HIPL+h]).applyQuaternion(invQ);
        end.subVectors(local[ANL+h],body.position).applyQuaternion(invQ);
        solve(leg,end,pole.x,pole.y,pole.z);
        out.subVectors(local[TOL+h],local[ANL+h]).applyQuaternion(invQ).normalize();
        pole.copy(toes[h]).normalize().applyQuaternion(leg.lowerRotation);
        footQ.setFromUnitVectors(pole,out).multiply(leg.lowerRotation);
        poseJoint(leg.last,footQ,leg.lowerRotation);
        limb.toeQ.slerp(identity,1-live);
        poseJoint(limb.toeJoint,handQ.copy(footQ).multiply(limb.toeQ),footQ);
      }
      const cx=(local[HIPL].x+local[SHR].x)*.5,cz=(local[HIPL].z+local[SHR].z)*.5;
      const dx=local[SKULL].x-(local[KNL].x+local[KNR].x)*.5,dz=local[SKULL].z-(local[KNL].z+local[KNR].z)*.5,span=Math.hypot(dx,dz);
      blob.position.x=cx;blob.position.z=cz;
      if(span>.12)blob.rotation.z=Math.atan2(-dx,-dz);
      blob.scale.set(1.02,1.02+.95*Math.min(1,span),1);
    }
    // Seed from the hit tick, independent of the first death draw's delay.
    const time0=s=>Math.round(((s.time||0)-s.death*FALL_TIME)/FALL_STEP)*FALL_STEP*1.37;
    let fallYaw=0,posed=false;
    // ---- Footing ---------------------------------------------------------
    // The root travels on a ramp. The soles land on the concrete caps.
    // Going back up the second flight reverses the order of the risers.
    const tread=2.57/11;
    function groundAt(x,z){
      if(!stairs)return isAshline()&&root.position.y<.13?map.floors[0].bed(x,z):0;
      const w=wellAt(x,z);
      let y=0;
      if(w){
        const t=z*w.dir,n=Math.floor((t-8.70)/tread),back=(x-w.x)*w.side>.86;
        const base=w.from===level?0:-3.82;
        if(n>=11)y=base+1.91;
        else if(n>=0)y=base+(back?21-n:n+1)*1.91/11+.007;
        // Strip closing the gap between the slab and the top tread.
        if(back&&base<0&&t<=9)y=0;
      }
      return Math.abs(y-root.position.y)>1?root.position.y:y;
    }
    // Where a boot wants to rest while the fighter holds position. The ball of
    // the foot is the reference point throughout.
    function restSpot(f,yaw){
      const side=f.side,k=kneel-lowStep,s=shuffle*(side===1?1:-.7);
      const x=side*(style.width+.012*k)+.012*s;
      let z=side===1?style.back-.05+.03*s:-style.lead-.07-.03*s;
      z=blend(z,side===1?.412:-.405,k);
      const turn=blend(side===1?style.toeR:style.toeL,side===1?-.045:.05,k),cs=Math.cos(yaw),sn=Math.sin(yaw);
      f.ideal[0]=x*cs+z*sn;f.ideal[1]=-x*sn+z*cs;f.ideal[2]=yaw+turn;
    }
    // Landing spot for the next step: ahead of the hip by a share of the travel.
    function stepSpot(f,yaw,ahead){
      let px=-dirZ,pz=dirX;
      const facing=yaw+hips,rx=Math.cos(facing),rz=-Math.sin(facing);
      if(px*rx+pz*rz<0){px=-px;pz=-pz}
      // Keep the two tracks separate even when the torso faces across them.
      const width=(civilian?.078:.098)*f.side;
      ahead+=.075*f.side*(dirX*rx+dirZ*rz);
      f.ideal[0]=dirX*ahead+px*width;f.ideal[1]=dirZ*ahead+pz*width;
      f.ideal[2]=yaw+hips*1.08-f.side*.07;
      if(cadence.side){
        // Step out with the leading boot, draw the other one in. Offset
        // both tracks from the facing, not from the travel perpendicular
        // (which changes sign as a diagonal passes through 90 degrees).
        const cs=Math.cos(yaw),sn=Math.sin(yaw),k=cadence.side;
        const lead=ahead-.075*f.side*(dirX*rx+dirZ*rz);
        const across=(.092+.42*cadence.length)*f.side,back=.063*f.side-.112;
        f.ideal[0]=blend(f.ideal[0],dirX*lead+cs*across+sn*back,k);
        f.ideal[1]=blend(f.ideal[1],dirZ*lead-sn*across+cs*back,k);
        f.ideal[2]-=k*hips*.53;
      }
    }
    function treadZ(x,z){
      const w=wellAt(x,z);
      if(!w)return z;
      const t=z*w.dir,n=Math.floor((t-8.70)/tread);
      if(n<0||n>=11)return z;
      const back=(x-w.x)*w.side>.86;
      // Leave room ahead of the ball of the foot for the toe and nosing.
      if(back&&w.from!==level&&n===1)return w.dir*(t<=9?8.92:9.13);
      return w.dir*(8.70+(n+.5)*tread+(back?.027:-.027));
    }
    function plant(f,x,z,yaw){
      if(stairs)z=treadZ(x,z);
      f.x=x;f.z=z;f.yaw=yaw;f.y=groundAt(x,z);f.rise=0;f.pitch=0;f.down=true;f.u=1;f.stepped=false;
      if(captive)f.tucked=false;
    }
    function lift(f,start,duration){
      if(captive)f.tucked=false;
      f.down=false;f.stair=stairs;f.u=0;f.start=start;f.duration=duration;
      f.pace=moving?cadence.speed:0;f.forward=moving?cadence.forwardness:0;
      f.fx=f.x;f.fz=f.z;f.fy=f.y;f.fyaw=f.yaw;f.fpitch=f.pitch;f.tx=f.x;f.tz=f.z;f.tyaw=f.yaw;f.stepped=true;
    }
    const cadence={length:.8,duty:.5,travel:.7,front:.3,rate:0,speed:0,forwardness:1,hips:0,side:0};
    function measureStep(speed,yaw){
      const c=cadence;
      const bearing=around(Math.atan2(-dirX,-dirZ)-yaw);
      backing=Math.abs(bearing)>(backing?1.5:1.92);
      const line=backing?around(bearing+pi):bearing;
      c.hips=bound01(line*(armed?.62:.9),-.85,.82);
      const lateral=Math.sin(bearing);
      c.side=armed&&!stairs?smooth(.54,.94,Math.abs(lateral))*(1-smooth(2.65,4.5,speed)):0;
      c.hips=blend(c.hips,.26*lateral,c.side);
      const off=Math.abs(Math.sin(line-c.hips));
      c.forwardness=(backing?-1:1)*Math.cos(line-c.hips);
      // Short, overlapping contacts for cautious steps. Only the run has a
      // flight phase. Side and backward steps cover less ground per beat.
      const run=smooth(2.05,4.45,speed);
      c.length=bound01(.347+.17*speed,.38,1.24)*(1-.34*off)*(backing?.8:1);
      if(c.side){
        c.forwardness=blend(c.forwardness,Math.cos(bearing),c.side);
        c.length=blend(c.length,.207+.097*speed,c.side);
      }
      if(stairs)c.length=Math.min(c.length,.47);
      c.duty=stairs?.49:blend(.62-.112*smooth(.35,2.25,speed),.302,run);
      c.duty=blend(c.duty,.55-.152*smooth(1.42,3.14,speed),c.side);
      c.travel=2*c.length*c.duty;
      c.front=.47*c.travel+.044*c.forwardness;
      // Bias rounding toward the higher tread on the return flight. Otherwise
      // the trailing leg can end up a full riser short of the moving ramp.
      if(stairs&&dirZ*lastZ<0)c.front+=.075;
      c.rate=speed/(2*c.length);c.speed=speed;
    }
    const share=f=>{const p=cycle+(f.side===1?0:.5);return p-Math.floor(p)};
    function footing(dt,s){
      const X=root.position.x,Z=root.position.z,yaw=root.rotation.y,time=s.time||0;
      // The floor of a skiff or aircraft moves beneath both feet together.
      const riding=coast.inbound()||coast.riding(wearer?player:s)||s.onLadder;
      if(riding){
        // Airspeed is not a stride. Plant once per pose in the moving
        // floor's coordinates, without resetting reload and aim smoothing.
        stairs=moving=backing=false;
        groundOffset=speedX=speedZ=speed=yawRate=stirring=hips=drop=flowX=flowZ=weight=lowStep=shuffle=0;
        lastTime=time;lastX=X;lastZ=Z;lastYaw=yaw;
        kneel=civilian?0:s.crouch||0;
        const feet=ally?coast.stance(yaw,wearer||s.human):yaw;
        for(const f of limbs){
          restSpot(f,feet);plant(f,X+f.ideal[0],Z+f.ideal[1],f.ideal[2]);
          if(f.side===1)f.pitch=-1.2*kneel;
        }
        fresh=dt<=0;
        return;
      }
      stairs=!riding&&(s.queue!=null||!s.human&&Math.abs(root.position.y)>.004||typeof wellAt==='function'&&!!wellAt(X,Z));
      // Away from stairs keep a replicated player's tracks relative to
      // their support. A vertical drop needn't trigger a new stride.
      groundOffset=riding||s.human&&!stairs?0:-root.position.y;
      if(Math.hypot(X-lastX,Z-lastZ)>Math.max(.45,9*dt)||Math.abs(time-lastTime)>.45)fresh=true;
      lastTime=time;
      // A long render frame may straddle both a lift and a plant. Advance
      // just the foot tracks in short increments, never the whole skeleton.
      if(!fresh)for(let n=Math.ceil(dt*(stairs?120:60));n>1;n--){
        const h=dt/n;
        stride(h,s,lastX+(X-lastX)/n,lastZ+(Z-lastZ)/n,lastYaw+around(yaw-lastYaw)/n);
        dt-=h;
      }
      stride(dt,s,X,Z,yaw);
      // The body pass normally follows the feet. Keep its stance inputs
      // current too when only tracking a nearby, occluded actor.
      if(!root.visible){
        kneel=civilian?0:s.crouch||0;
        bind=s.bound?1:0;
        if(armed){
          sinceShot+=dt;flare=kick=0;
          // Never interpolate a partially completed reload from before
          // culling, nor replay its empty magazine on re-entry.
          loadPhase=-1;held=-1;
        }
      }
    }
    const lag=(f,X,Z)=>(f.x-X)*dirX+(f.z-Z)*dirZ;
    function stride(dt,s,X,Z,yaw){
      let dx=X-lastX,dz=Z-lastZ;
      const newly=fresh;
      if(fresh||dt<=0){dx=dz=0}
      const quick=glide(34,dt);
      if(dt>.0005){
        speedX+=(dx/dt-speedX)*quick;speedZ+=(dz/dt-speedZ)*quick;
        yawRate+=((fresh?0:around(yaw-lastYaw)/dt)-yawRate)*glide(20,dt);
      }
      if(fresh){
        speedX=speedZ=yawRate=0;moving=backing=false;
        hips=drop=stirring=flowX=flowZ=weight=0;
        if(s.walk>(stairs?.65:.1)&&!s.bound&&dt>0&&s.previousX!=null){
          // On re-entry use the displacement the collision solver allowed.
          // Trying to walk into a wall cannot produce a phantom stride.
          const vx=(s.x-s.previousX)/STEP,vz=(s.z-s.previousZ)/STEP;
          if(vx*vx+vz*vz<81){speedX=vx;speedZ=vz}
        }
      }
      lastX=X;lastZ=Z;lastYaw=yaw;
      speed=Math.hypot(speedX,speedZ);
      const was=moving;
      moving=speed>(moving?.13:.24)&&!s.bound;
      if(speed>.2){dirX=speedX/speed;dirZ=speedZ/speed}
      const respond=newly?1:glide(moving?12:9,dt);
      stirring+=((moving?Math.min(1,speed/1.5):0)-stirring)*respond;
      if(moving)measureStep(speed,yaw);
      else cadence.side=0;
      const c=cadence;
      hips+=((moving?c.hips:0)-hips)*glide(fresh?1e3:7,dt);

      if(captive&&s.bound){
        // Keep the kneeling toes in world space. On release each foot can
        // take its first step even if the escort starts moving immediately.
        const cs=Math.cos(yaw),sn=Math.sin(yaw);
        for(const f of limbs){
          const x=f.side*captive.track;
          plant(f,X+x*cs+.35*sn,Z-x*sn+.35*cs,yaw);
          f.pitch=-.975;f.tucked=true;
        }
        if(dt>0)fresh=false;
        return;
      }
      if(newly){
        // Take up a pose that already agrees with the current motion.
        cycle=moving?(s.phase||0)/tau:0;
        for(const f of limbs){
          restSpot(f,yaw);plant(f,X+f.ideal[0],Z+f.ideal[1],f.ideal[2]);
          if(!moving)continue;
          const p=share(f),q=Math.min(1,p/c.duty);
          stepSpot(f,yaw,c.front-c.travel*q);plant(f,X+f.ideal[0],Z+f.ideal[1],f.ideal[2]);
          if(p>=c.duty){
            stepSpot(f,yaw,c.front-c.travel);plant(f,X+f.ideal[0]-speedX*(p-c.duty)/c.rate,Z+f.ideal[1]-speedZ*(p-c.duty)/c.rate,f.ideal[2]);
            lift(f,c.duty,0);f.u=(p-c.duty)/(1-c.duty);
          }
        }
        if(dt>0)fresh=false;
      }
      const adjust=moving&&!newly&&!stairs&&!bind&&!s.board,reach=.49;
      if(moving){
        if(!was&&!newly){
          // Push off with the rear boot, already part of the way into its swing.
          const lateral=dirX*Math.cos(yaw)-dirZ*Math.sin(yaw);
          const lead=Math.abs(lateral)>.75?(lateral<0?left:right):(lag(left,X,Z)<lag(right,X,Z)?left:right);
          const first=!left.down?left:!right.down?right:lead;
          const p=c.duty+(bind>.5?.54:.31)*(1-c.duty);
          cycle=p-(first.side===1?0:.5);
          if(!first.down){
            // Convert an unfinished pivot or idle shuffle into a push-off.
            // Otherwise its old deadline leaves the next foot pinned behind.
            const height=first.y+first.rise;
            lift(first,p,0);first.fy=height;
          }
        }
        // A plant can fall just before the phase wraps. Estimate how far
        // the hip will travel before this boot is due to lift again.
        if(adjust&&was&&speed>.6)for(const f of limbs)if(f.down){
          const p=share(f),age=p>.9?p-1:p,remaining=c.duty-age;
          if(remaining<=0)continue;
          const x=f.x-X,z=f.z-Z,side=x*dirZ-z*dirX,along=x*dirX+z*dirZ;
          // After a reversal the newly landed foot may already trail both
          // the body and the other boot. Push off from that foot again.
          const other=f===left?right:left;
          if(age<.12&&along<-.12&&other.down&&(other.x-f.x)*dirX+(other.z-f.z)*dirZ>.08&&
             (c.side<.38||f.side*(dirX*Math.cos(yaw)-dirZ*Math.sin(yaw))>0)){
            cycle+=remaining;f.stepped=false;
            break;
          }
          // Shorten the next beat if the predicted stance would exceed
          // the leg's horizontal reach, including sideways separation.
          const rear=2*c.length*remaining-along,span=reach*reach-side*side;
          if(rear>0&&rear*rear>span){
            const room=along+Math.sqrt(Math.max(0,span));
            c.rate=Math.max(c.rate,Math.min(2.95,remaining*speed/Math.max(.02,room)));
          }
        }
        cycle+=c.rate*dt;
      }
      // Hold on the current treads while queued. A flat-ground shuffle
      // would pull the leading boot back down just as the line restarts.
      const busy=!left.down||!right.down;
      if(!moving&&s.queue==null){
        nextShift-=dt;
        if(nextShift<0&&kneel<.1&&!busy){
          // Hidden rigs must not advance the shared animation RNG.
          const k=2*Math.floor(lastTime)+3;
          nextShift=7+9*chance(k);shuffle=chance(k+1)*2-1;tidy=2;
        }
        let worst=null,most=0;
        for(const f of limbs){
          restSpot(f,yaw);
          const e=Math.hypot(X+f.ideal[0]-f.x,Z+f.ideal[1]-f.z)/.12+Math.abs(around(f.ideal[2]-f.yaw))/.46;
          f.error=e;if(f.down&&e>most){most=e;worst=f}
        }
        const limit=tidy>0?.24:kneel>.8?.55:1;
        if(worst&&most>limit&&!busy&&(bind<.52||worst===left)){
          // Turning: lead with the boot on the inside, so the legs never cross.
          if(bind===0&&Math.abs(yawRate)>1.2){
            const inner=yawRate>0?left:right;
            if(inner.down&&inner.error>Math.max(.6,most*.6))worst=inner;
          }
          lift(worst,0,bound01(.2+.05*Math.min(2,worst.error)-.045*Math.min(1,Math.abs(yawRate)/3)-.05*Math.min(1,Math.max(0,most-3)),.17,.32));
          if(tidy)tidy--;
        }else if(tidy&&!busy&&most<=limit)tidy=0;
      }
      for(let j=0;j<limbs.length;j++){
        const f=limbs[j];
        const p=share(f);
        if(!moving||p<c.duty)f.stepped=false;
        if(f.down){
          if(!moving)continue;
          const other=f===left?right:left;
          // On a late turn, push off before the leg starts dragging. A
          // walker can stretch a little longer to keep one boot down.
          const x=f.x-X,z=f.z-Z,walking=c.speed<2.55,limit=walking?reach+.05:reach;
          const trailing=adjust&&x*x+z*z>limit*limit&&x*dirX+z*dirZ<-.09;
          if(!trailing){
            if(!other.down&&walking&&!stairs)continue;
            if(p<c.duty||p>.94||f.stepped||newly)continue;
          }
          lift(f,p,0);
        }
        const swingRate=moving&&!f.duration?bound01(c.rate/(1-f.start),2.25,7):1/(f.duration||.24);
        f.u=Math.min(1,f.u+dt*swingRate);
        const u=f.u,rest=(1-u)/swingRate;
        if(moving)stepSpot(f,yaw,c.front);
        else restSpot(f,yaw+bound01(yawRate*(rest+.05),-.85,.85));
        const tx=X+speedX*rest+f.ideal[0],tz=Z+speedZ*rest+f.ideal[1];
        const k=newly||u<.12?1:glide(34*(1-u)+1,dt);
        f.tx+=(tx-f.tx)*k;
        // Keep the swing on a single arc, even as a pivot passes 180 degrees.
        let spin=around(f.ideal[2]-f.tyaw);
        if(!moving&&u<.12&&spin*yawRate<0&&Math.abs(spin)>pi-.85)spin+=Math.sign(yawRate)*tau;
        f.tyaw+=spin*k;
        if(stairs){
          // Aim for the centre of an actual tread and keep it through landing.
          // The root follows a continuous ramp, each boot travels across several
          // risers per swing. Changing the target late would pop it vertically.
          if(newly||u<.22||f.tz===f.fz)f.tz=treadZ(tx,tz);
          // The last tread is level with the landing. When the queue
          // stops, let an unfinished step shorten onto the same surface.
          else if(Math.abs(f.tz)>11.27||!moving&&Math.abs(Z)>11.27&&Math.abs(f.tz)>11.27-tread){
            f.tz+=(Math.sign(tz)*Math.max(11.27,Math.abs(tz))-f.tz)*k;
          }
        }else f.tz+=(tz-f.tz)*k;
        // A late turn can leave the old target behind the hip. Bring
        // the destination back into reach before committing the heel.
        if(adjust&&u<.94){
          const x=f.tx-X-speedX*rest,z=f.tz-Z-speedZ*rest;
          const radius=.45+.067*c.side;
          if(x*x+z*z>radius*radius){
            const d=Math.hypot(x,z),pull=Math.min(3*dt,(d-radius)*smooth(.1,.85,u))/d;
            f.tx-=x*pull;f.tz-=z*pull;
          }
        }
        const other=f===left?right:left;
        if(c.side){
          const cs=Math.cos(yaw),sn=Math.sin(yaw);
          const gap=f.side*((f.tx-other.x)*cs-(f.tz-other.z)*sn);
          // After a fast reversal the leading foot can start another
          // push while the other one is just finishing its recovery.
          const keep=other.down?1:1-smooth(.03,.43,other.u);
          const shift=f.side*bound01(.172-gap,0,.24)*c.side*keep;
          f.tx+=shift*cs;f.tz-=shift*sn;
        }
        const goal=groundAt(f.tx,f.tz),climb=goal-f.fy;
        const lip=f.stair&&goal===0&&climb>.01;
        // Lift almost vertically if the toe starts at the edge of the slab.
        const e=f.stair?smooth(lip&&climb<.4?.3:.12,1,u):u*u*(3-2*u);
        const run=Math.hypot(f.tx-f.fx,f.tz-f.fz);
        f.x=f.fx+(f.tx-f.fx)*e;f.z=f.fz+(f.tz-f.fz)*e;f.yaw=blend(f.fyaw,f.tyaw,smooth(.05,.9,u));
        // A pivot out of a sidestep can put the heels together even when
        // the toes are clear. Use the planted foot's frame for the first
        // swing, before the feet are pointing in opposite directions.
        if(stirring<.7&&other.down&&!stairs&&!bind&&Math.cos(f.fyaw-other.yaw)>0){
          const cs=Math.cos(other.yaw),sn=Math.sin(other.yaw);
          const dx=f.x-other.x+f.ball*Math.sin(f.yaw)-other.ball*sn;
          const dz=f.z-other.z+f.ball*Math.cos(f.yaw)-other.ball*cs;
          const gap=f.side*(dx*cs-dz*sn),along=Math.abs(dx*sn+dz*cs);
          const shift=f.side*bound01(.155-gap,0,.2)*(1-smooth(.12,.31,along))
            *(1-smooth(.18,.7,stirring))*smooth(0,.48,u)*(f.duration?1:1-smooth(.53,.94,u));
          f.x+=shift*cs;f.z-=shift*sn;
        }
        // Carry the swing through a stop without dropping the free boot
        // to walking height in a single frame.
        f.pace+=((moving?c.speed:0)-f.pace)*respond;
        f.forward+=((moving?c.forwardness:0)-f.forward)*respond;
        const forward=f.forward,pace=Math.min(1,f.pace/4.4);
        // Spread the climb across a long step so the ankle stays below
        // the hip. Delay ascent when crossing the level landing. At the top,
        // clear the slab at 9 m with 11 cm of sole ahead of the ball.
        let up=0;
        if(climb>0){
          const crest=lip?bound01(.4+.65*(Math.abs(f.fz)-9.11)/Math.max(.01,Math.abs(f.tz-f.fz)),.47,.88):
            climb>.65?.88:.68;
          up=Math.abs(f.fz)>11.54?smooth(.26,.97,u):smooth(0,crest,u);
        }else if(climb<0)up=smooth(.5,1,u);
        const arc=Math.sin(pi*u),dash=smooth(2.25,5,f.pace);
        const clearance=f.duration?Math.min(.065,.028+.1*run):(.05+.061*pace+.015*Math.abs(forward)+.078*dash)*(1-.34*c.side-.19*lowStep);
        f.rise=f.fy+climb*up+arc*(clearance+(f.stair?.05:0));
        f.y=0;
        const land=stairs?0:forward*(forward>0?.23-.17*dash:.22)*Math.min(1,f.pace/1.45);
        // Fold through toe-off instead of adding a second kick to the heel.
        const tuck=blend(forward>0?-(.4+.65*pace)*forward*(.45+.55*stirring):-.16,-.135,c.side);
        const early=blend(f.fpitch,Math.min(f.fpitch,tuck),smooth(0,.24,u));
        f.pitch=blend(early,0,smooth(.22,.62+.1*dash,u))+land*smooth(.6,.97,u);
        if(!moving&&f.side===1&&kneel>.02)f.pitch=blend(f.pitch,-1.18,(kneel-lowStep)*smooth(.1,.9,u));
        if(u>=1){
          f.down=true;f.y=goal;f.rise=0;
          // Emit once at contact, including the final step into cover. A
          // quiet weight shift, initial pose or seat transfer isn't a step.
          if(onStep&&!newly&&dt>0&&!s.board&&!s.seated&&s.hp!==0&&s.ground!==false&&
             (run>.07||Math.abs(around(f.yaw-f.fyaw))>.32)){
            const power=moving?.55+.43*smooth(.35,2.4,speed)+.2*smooth(2.4,5,speed):.32+.37*smooth(.07,.6,run);
            onStep(f,power*(1-.45*(s.crouch||0)));
          }
        }
      }
    }
    // Ankle of a boot in actor space for a given roll. Toe-down rolls about the
    // ball of the foot, toe-up about the heel.
    function ankleOf(f,pitch,out){
      const cs=Math.cos(pitch),sn=Math.sin(pitch),{ball,high,toeHigh}=f;
      let y,back;
      if(pitch<=0){const h=high-toeHigh;y=toeHigh+h*cs-ball*sn;back=h*sn+ball*cs}
      else{
        // The squad boot rolls onto a bevel 4 mm above the flat sole.
        const heel=ally?.052:civilian?.07:.067;
        y=high*cs+heel*sn-(ally?Math.min(.004,.17*sn):0);
        back=ball+heel+high*sn-heel*cs;
      }
      // The rubber sole sits a little below the toe joint on the soft boots.
      if(bind&&f.tucked)y+=captive.toeLift*smooth(.09,.56,bind);
      if(!ally)y+=.002+.016*Math.max(0,-sn);
      return out.set(f.localX+back*f.sinTurn,y+f.y+f.rise+groundOffset,f.localZ+back*f.cosTurn);
    }
    // ---- Joints shared by the living and falling poses --------------------
    function poseNeck(){
      poseJoint(neck,neckQ);poseJoint(skull,head.quaternion,neckQ);
      neck.bone.position.copy(out.copy(neckShift).applyQuaternion(neck.inverseParent)).add(neck.seat);
      head.position.copy(nape).applyQuaternion(neckQ).add(neck.pos).add(neckShift);
    }
    // The clavicle carries the shoulder forward and up behind a reaching hand.
    function seatArm(limb){
      const {collar,arm,girdle}=limb;
      poseJoint(collar,girdle);
      arm.base.copy(girdle);arm.root.copy(limb.reach).applyQuaternion(girdle).add(collar.pos);
    }
    // The forearm takes a share of the wrist's twist, as radius and ulna do.
    function placeHand(limb,q,share){
      const {arm}=limb,lower=arm.lowerRotation;
      relQ.copy(q).multiply(limb.neutral).multiply(workQ.copy(lower).invert());
      along.subVectors(actual,knee).normalize();
      let a=around(2*Math.atan2(relQ.x*along.x+relQ.y*along.y+relQ.z*along.z,relQ.w));
      a=bound01(a,-1.9,1.9)*share;
      lower.premultiply(spinQ.setFromAxisAngle(along,a));
      poseJoint(arm.second,lower,arm.upperRotation);
      poseJoint(arm.last,q,lower);
      limb.handQ.copy(q);
    }
    // Right: a is the straightened trigger finger. Left: grip, fingertips and
    // thumb, positive to close further around a smaller object.
    function fingers(limb,a,b,c,lift=0){
      const q=limb.handQ;
      if(limb.side===1){
        // Pull clear of the guard before the finger comes up to rest.
        const k=grip.index,u=smooth(0,.44,a),v=smooth(.44,1,a);
        let prev=q;
        for(let i=0;i<3;i++){
          const dst=i===1?workQ:relQ;
          dst.identity().slerp(k[i],u).slerp(k[i+3],v).premultiply(prev);
          poseJoint(limb.fingers[i],dst,prev);
          prev=dst;
        }
        return;
      }
      const [palm,tips,thumb]=limb.fingers;
      relQ.copy(q).multiply(turned(workQ,0,0,a));
      poseJoint(palm,relQ,q);
      poseJoint(tips,wristQ.copy(relQ).multiply(turned(workQ,0,0,b)),relQ);
      poseJoint(thumb,relQ.copy(q).multiply(turned(workQ,lift,0,c)),q);
    }

    // ---- Reloading -------------------------------------------------------
    // Stations for the support hand, in weapon axes unless noted.
    function handling(weapon){
      const load=LOADS[weapon.feed.kind],stations={},order=[],strong=[];
      const holdAt=grip.left.wrist.clone(),gripRight=grip.right.wrist.clone();
      if(weapon.left)holdAt.add(spotA.fromArray(weapon.left));
      if(weapon.right)gripRight.add(spotA.fromArray(weapon.right));
      const {feed,handle}=weapon,axis=new V(...feed.axis),at=new V(...feed.grip),near=[.021,.036];
      let q;
      if(feed.kind==='box')q=spanBasis(new V(0,0,-1),axis);
      else if(feed.kind==='wheel')q=spanBasis(new V(.45,-.9,0),axis);
      else if(feed.kind==='drum')q=turned(new Quat(),.35,.1,-.12);
      else q=turned(new Quat(),.5,-.35,-.35);
      const boxed=feed.kind==='box'||feed.kind==='wheel',palm=boxed?new V(near[0]+feed.half[1],near[1]+feed.half[0],-.066)
        :feed.kind==='drum'?new V(near[0]+feed.half[0]*.8,near[1]+feed.half[1],-.07):new V(.052,.052,-.082);
      const place=(name,pos,quat,curl,chest=false)=>{stations[name]={pos,quat,curl,chest}};
      const seat=at.clone().sub(palm.clone().applyQuaternion(q));
      const grab=boxed?[.5,.42,.12]:feed.kind==='drum'?[-.34,-.3,.24]:[.42,.75,-.3];
      const magSeat={pos:seat,inv:q.clone().invert()};
      let support=weapon.pistol?turned(new Quat(),...(weapon.brace||[0,-.98,.08])):new Quat();
      if(weapon.bow){
        // The left hand takes the grip from behind, like an upright bar.
        support=spanBasis(new V(-.35,0,-1),new V(.05,-1,.08));
        holdAt.set(0,-.024,-.60-.019).sub(new V(near[0]+.018,near[1]+.012,-.066).applyQuaternion(support));
        weapon.curl=grab;
      }
      place('hold',holdAt,support,weapon.curl||[0,0,0]);
      place('mag',seat,q,grab);
      const rock=new Quat().setFromAxisAngle(new V(1,0,0),feed.rock||0);
      const away=(d,r=1)=>{
        const spin=new Quat().slerp(rock,r);
        return [seat.clone().sub(at).applyQuaternion(spin).add(at).addScaledVector(axis,d),spin.multiply(q)];
      };
      place('out',...away(feed.out),grab);
      place('near',...away(feed.kind==='shell'?.05:.065,.9),grab);
      const [tossAt,tossQ]=away(feed.out+.1);
      place('toss',tossAt.add(new V(-.12,-.02,.07)),tossQ,[-.55,-.5,.4]);
      // Spare magazines and shells ride in the chest pouches.
      const pouchQ=spanBasis(new V(-.62,-.78,-.1),new V(-.72,.62,.3));
      place('pouch',new V(...(feed.kind==='shell'?[-.095,.265,-.255]:feed.kind==='drum'?[-.2,.07,-.2]:[-.15,.23,-.235])),pouchQ,grab,true);
      if(feed.kind==='wheel'){
        const flat=[-.35,-.3,.15],up=spanBasis(new V(-.1,-.1,-1),new V(-.45,-1,.1)),back=spanBasis(new V(-.2,-1,.1),new V(-.5,-.2,-1));
        place('side',new V(-.075,-.092,-.505),up,flat);
        place('rod',new V(-.085,-.045,-.665),back,flat);
        place('slap',new V(-.078,-.045,-.635),back,flat);
      }
      for(const [t,n] of load.left)order.push([t,stations[n]]);
      if(handle){
        const h=new V(...handle.at),pull=new V(...handle.pull),last=order.at(-1)[0];
        if(handle.thumb){
          // Wrap the support hand around the firing hand as it comes up
          // from the baseplate. Only the lifted thumb works the catch.
          const press=h.sub(new V(...handle.pad));
          place('ready',holdAt.clone().add(new V(-.012,-.015,.008)),support,weapon.curl);
          place('work',press,support,handle.thumb);
          place('worked',press.clone().add(pull),support,handle.thumb);
          order.push([.75,stations.ready],[.784,stations.work],[.805,stations.worked],[.875,stations.hold],[1,stations.hold]);
        }else if(handle.hand==='left'){
          const hq=ally?spanBasis(new V(.2,0,-1),new V(-.25,-1,.45)):turned(new Quat(),.1,.25,1.05);
          const hp=h.clone().sub((ally?new V(-.012,.052,-.075):new V(.05,.05,-.07)).applyQuaternion(hq));
          place('ready',hp.clone().add(ally?new V(-.05,-.01,.01):new V(-.02,.05,0)),hq,[-.2,-.1,.1]);
          place('work',hp,hq,[-.05,.1,-.1]);place('worked',hp.clone().add(pull),hq,[-.05,.1,-.1]);
          order.push([last+.055,stations.ready],[last+.085,stations.work],[last+.11,stations.worked],[last+.13,stations.ready],[.93,stations.hold],[1,stations.hold]);
        }else{
          order.push([last+.075,stations.hold],[1,stations.hold]);
          const hq=turned(new Quat(),.1,.12,1.4),hp=h.clone().sub(new V(-.031,.004,-.062).applyQuaternion(hq));
          const home={pos:gripRight,quat:new Quat()},by={pos:hp.clone().add(new V(.035,.012,-.02)),quat:hq},on={pos:hp,quat:hq},back={pos:hp.clone().add(pull),quat:hq};
          strong.push([0,home],[.735,home],[.8,by],[.82,on],[.865,back],[.88,on],[.9,by],[.97,home],[1,home]);
        }
      }
      return {weapon,load,holdAt,gripRight,support,magSeat,order,strong,
        material:weapon.mesh.material,magazine:weapon.loose.geometry};
    }
    const inventory=armed?[handling(weapon)]:[];
    let packed=false,trimmed=false,simpleHands=false,slot=0,{load,holdAt,gripRight,support,magSeat,order,strong}=inventory[0]||{};
    // Keep the same gun transform for brass, flash and the operator's
    // shadow. Reuse its mesh too, preserving lighting and layer masks.
    function equip(s){
      const next=squadSlot(s);
      if(packed!==(s.secondary===CASES)){packed=!packed;dressWeapon()}
      if(slot===next)return;
      if(receiver)receiver.scale.y=1;
      if(weapon.slide)rifle.remove(weapon.slide);
      slot=next;
      const config=inventory[slot]??=handling(squadWeapon(slot));
      ({weapon,load,holdAt,gripRight,support,magSeat,order,strong}=config);
      receiver.material=config.material;
      receiver.name=weapon.name;rifle.userData.firearm=weapon.firearm;
      if(weapon.slide&&(!wearer||!weapon.shadowProxy)){
        weapon.slide.traverse(o=>o.layers.mask=receiver.layers.mask);
        rifle.add(weapon.slide);
      }
      loose.material=config.material;loose.geometry=config.magazine;
      if(shaft)shaft.visible=false;
      loose.visible=open=false;held=loadPhase=-1;
      length=weapon.length;recoil=weapon.recoil;
      muzzle.position.z=-length-.081;
      gunRest[0].set(0,weapon.pistol?0:-.04,weapon.pistol?-.449:-.03);
      gunRest[1].set(0,.005,.02-length);
      gunRest[2].fromArray(weapon.mag);
      gunRest[3].set(0,weapon.pistol?.02:slot?weapon.sight:.06,weapon.pistol?-.54:-.33);
      if(weapon.bow){
        // Let both cams and the tip of the damper find the ground.
        gunRest[0].set(0,0,-.432);gunRest[1].set(0,-.096,-.855);
        gunRest[2].set(0,-.425,-.491);gunRest[3].set(0,.425,-.491);
      }
      frameOf(restGun,gunRest[0],gunRest[1],gunRest[2],-1).invert();
      dressWeapon();
    }
    const spotAt=(list,t,pos,quat,curl)=>{
      let k=1;while(k<list.length-1&&t>list[k][0])k++;
      const [t0,a]=list[k-1],[t1,b]=list[k],u=smooth(t0,t1,t);
      const read=(st,p,q)=>{
        p.copy(st.pos);q.copy(st.quat);
        if(!st.chest){p.applyQuaternion(rifle.quaternion).add(rifle.position);q.premultiply(rifle.quaternion)}
      };
      read(a,pos,quat);read(b,pushAt,workQ);
      pos.lerp(pushAt,u);quat.slerp(workQ,u);
      if(overDesk&&(a.chest||b.chest)){
        // Reach around the side of the vest and lift the spare before
        // moving it forward. The arc ends exactly at the weapon station.
        const pouch=blend(+a.chest,+b.chest,u),arc=4*pouch*(1-pouch);
        const rise=(.1+.11*kneel)*(arc+.6*pouch);
        spotA.set(-.17*pouch-.06*arc,rise,.12*(arc+pouch)).applyQuaternion(chestInv);
        pos.addScaledVector(spotA,overDesk);
      }
      if(curl)for(let j=0;j<4;j++)curl[j]=blend(a.curl[j]??0,b.curl[j]??0,u);
    };
    // The empty magazine leaves the hand and stays where it lands.
    const dropAt=new V(),dropV=new V(),dropQ=new Quat(),dropTo=new Quat();
    let dropAge=-1,dropCenter,dropShape,dropExtent,dropTop,dropBoxes,dropDoors,dropRate,dropHit,dropFloor,dropQuiet;
    // Project the rotating plate and rim. The corners of a bounding
    // box can touch down several centimetres before a curved magazine.
    function measureSpent(){
      const m=basis.makeRotationFromQuaternion(dropQ).elements,pts=dropShape,mid=dropCenter;
      let x=0,y=0,z=0,top=0;
      for(let j=0;j<pts.length;j+=3){
        const a=pts[j]-mid.x,b=pts[j+1]-mid.y,c=pts[j+2]-mid.z;
        const h=a*m[1]+b*m[5]+c*m[9];
        x=Math.max(x,Math.abs(a*m[0]+b*m[4]+c*m[8]));
        z=Math.max(z,Math.abs(a*m[2]+b*m[6]+c*m[10]));
        y=Math.max(y,-h);top=Math.max(top,h);
      }
      dropExtent.set(x,y,z);dropTop=top;
    }
    function release(side){
      if(!spent)return;
      // The hand can drop a spent drum or lose a full one on a hit.
      // Always project its near geometry, even for a distant actor.
      emptyDrop=emptyHand;
      spent.geometry=loose.geometry;spent.material=loose.material;
      const g=weapon.body?(emptyDrop?weapon.body.empty:weapon.body.loose):spent.geometry;
      if(!g.userData.hull){
        const ids=new Set(g.index.array),points=new Float32Array(ids.size*3);
        let k=0;
        for(const j of ids){spotA.fromBufferAttribute(g.attributes.position,j).toArray(points,k);k+=3}
        g.userData.hull={points,center:new T.Box3().setFromArray(points).getCenter(new V())};
      }
      dropExtent??=new V();
      dropShape=g.userData.hull.points;dropCenter=g.userData.hull.center;
      // An offscreen death still advances the pose. Its cached world
      // matrix can be stale, so compose from the current scene-root pose.
      root.updateMatrix();body.updateMatrix();frame.updateMatrix();
      dropQ.setFromAxisAngle(upright,root.rotation.y).multiply(body.quaternion).multiply(frame.quaternion).multiply(loose.quaternion);
      dropAt.copy(dropCenter).applyQuaternion(loose.quaternion).add(loose.position).applyMatrix4(frame.matrix).applyMatrix4(body.matrix).applyMatrix4(root.matrix);
      dropV.set(side,-.5,-.12).applyAxisAngle(upright,root.rotation.y).add(spotB.set(speedX*.7,0,speedZ*.7));
      dropTo.setFromEuler(poseE.set(drum?pi/2:0,rnd()*tau,drum?0:pi/2,'YXZ'));
      // Estimate the initial turn rate only. Actual contact determines
      // when the last .16 s of the roll and the .24 s rebound begin.
      const height=Math.max(.02,dropAt.y-root.position.y);
      dropRate=dropQ.angleTo(dropTo)/(.16+(dropV.y+Math.sqrt(dropV.y*dropV.y+19.6*height))/9.8);
      // Gather nearby cover and the actual concrete stair caps once.
      const {x,y,z}=dropAt,r=1.5+dropV.length();
      const outside=typeof theatre!=='undefined'&&theatre!==DISTRICT;
      const storey=outside?null:scene.children.find(o=>o.userData.fragile?.level===level);
      const shelves=storey?.userData.fragile.shelves||[];
      const caps=outside?[]:map.floors[level].rayOnly.map(({x,y,z,w,h,d})=>({l:x-w/2,r:x+w/2,f:z-d/2,b:z+d/2,y,h:y+h}));
      dropBoxes=plan.boxes.concat(shelves,caps).filter(b=>b.l<x+r&&b.r>x-r&&b.f<z+r&&b.b>z-r&&b.y<y+.2);
      dropDoors=wardDoors.leaves.filter(d=>(x-d.x)**2+(z-d.z)**2<(r+d.w)**2)
        .map(d=>({d,angle:d.a,side:(x-d.x)*d.fx+(z-d.z)*d.fz<0?-1:1}));
      measureSpent();
      dropQuiet=false;dropHit=-1;dropAge=0;spent.visible=true;
      // Both release paths run after this draw's normal prop update.
      trackSpent(0);
    }
    function fallSpent(h){
      const p=dropAt,v=dropV,e=dropExtent,bottom=p.y-e.y;
      if(dropRate){
        dropQ.rotateTowards(dropTo,dropRate*h);measureSpent();
        if(dropQ.angleTo(dropTo)<1e-6)dropRate=0;
      }
      p.addScaledVector(v,h);
      if(dropHit<0){p.y-=4.9*h*h;v.y-=9.8*h}
      else p.y=dropFloor+e.y+.0004+.045*Math.sin(pi*Math.min(1,(dropAge-dropHit)/.24));
      // Keep the original side even if a swinging leaf crosses the
      // entire magazine between draws. Never drive the door from a prop.
      if(p.y+dropTop>.027&&p.y-e.y<2.447)for(const face of dropDoors){
        const {d}=face,x=p.x-d.x,z=p.z-d.z,u=x*d.dx+z*d.dz,depth=x*d.fx+z*d.fz;
        face.angle=d.a;
        const width=Math.abs(d.dx)*e.x+Math.abs(d.dz)*e.z;
        if(u< -width||u>d.w+width){face.side=depth<0?-1:1;continue}
        const gap=.026+Math.abs(d.fx)*e.x+Math.abs(d.fz)*e.z-face.side*depth;
        if(gap<=0)continue;
        p.x+=face.side*gap*d.fx;p.z+=face.side*gap*d.fz;
        const hit=Math.min(0,face.side*(v.x*d.fx+v.z*d.fz));
        v.x-=face.side*hit*d.fx;v.z-=face.side*hit*d.fz;
      }
      const w=wellAt(p.x,p.z);
      let floor=w&&w.from!==level?-3.82:0,ledge;
      for(const b of dropBoxes){
        const dx=Math.max(b.l-p.x,p.x-b.r),dz=Math.max(b.f-p.z,p.z-b.b);
        if(dx>=e.x||dz>=e.z||p.y+dropTop<=b.y)continue;
        // Use the previous bottom so a thin shelf can't be skipped.
        if(bottom>=b.h-.0005||b.h+e.y-p.y<Math.min(e.x-dx,e.z-dz)){
          if(b.h>floor){floor=b.h;ledge=b}
        }else if(p.y-e.y<b.h){
          if(e.x-dx<e.z-dz){p.x=p.x<(b.l+b.r)/2?b.l-e.x:b.r+e.x;v.x=0}
          else{p.z=p.z<(b.f+b.b)/2?b.f-e.z:b.b+e.z;v.z=0}
        }
      }
      if(dropHit>=0&&floor!==dropFloor)dropHit=-1;
      if(dropHit<0&&p.y<=floor+e.y+.0004){
        dropHit=dropAge;dropFloor=floor;p.y=floor+e.y+.0004;
        v.y=0;v.multiplyScalar(.45);
        dropRate=dropQ.angleTo(dropTo)/.16;
      }
      if(dropHit>=0&&dropAge>=dropHit+.24){
        // Slide off a lip if the centre has passed the edge.
        if(ledge){
          v.set(p.x-clamp(p.x,ledge.l,ledge.r),0,p.z-clamp(p.z,ledge.f,ledge.b));
          if(v.lengthSq()>1e-8){v.setLength(.24);return}
        }
        v.setScalar(0);dropQuiet=true;
      }
    }
    function trackSpent(dt){
      if(dropAge<0)return;
      if(dropQuiet&&dropAt.y+dropTop>.027)for(const face of dropDoors)if(face.angle!==face.d.a)dropQuiet=false;
      while(!dropQuiet&&dt>1e-7){
        const h=Math.min(dt,FALL_STEP);dropAge+=h;dt-=h;fallSpent(h);
      }
      dropAge+=dt;
      const shrink=1-smooth(6,6.4,dropAge);
      if(shrink<=0){dropAge=-1;spent.visible=false;return}
      spotB.copy(dropAt).sub(spotA.copy(dropCenter).applyQuaternion(dropQ).multiplyScalar(shrink));
      spotB.y-=(1-shrink)*dropExtent.y;
      relQ.setFromAxisAngle(upright,-root.rotation.y);
      spent.position.copy(spotB).sub(root.position).applyQuaternion(relQ);
      spent.quaternion.multiplyQuaternions(relQ,dropQ);spent.scale.setScalar(shrink);
    }
    function dressWeapon(){
      for(const piece of detail)if(piece){
        const coarse=piece.mesh===gear?trimmed:distant;
        const g=coarse?piece.far:simpleHands&&piece.middle||piece.near;
        piece.mesh.geometry=packed&&g.pack||g;
      }
      if(!weapon)return;
      for(const piece of weapon.detail){
        const belt=distant?piece.farBelt:piece.belt;
        const full=distant?piece.far:piece.near;
        const part=piece.mesh===weapon.mesh?receiver:piece.mesh;
        part.geometry=(open||weapon.wheel)&&piece.open?(distant?piece.farOpen:piece.open):belt?.[links]??full;
      }
      if(!weapon?.body)return;
      const {body,shell}=weapon;
      const full=distant?body.farLoose??shell.far:body.loose??shell.near;
      const empty=distant?body.farEmpty:body.empty;
      loose.geometry=emptyHand?empty:full;
      // A magazine already on the floor belongs to the weapon that dropped it.
      if(spent&&!ally)spent.geometry=emptyDrop?empty:full;
    }

    let weight=0,held=-1,hurtAt=-10,hurtSide=0,legHit=false;
    function hit(s){
      // A closer target may have intercepted a traced round. Only reuse
      // a bone and direction if this is the contact the simulation chose.
      const exact=contact.bone&&Math.abs(contact.x-s.strikeX)+Math.abs(contact.y-s.strikeY)+Math.abs(contact.z-s.strikeZ)<.001;
      const struck=reaction.hit(s,exact?contact:null);
      contact.bone=null;
      if(s.hp<=0||civilian)return;
      hurtAt=s.time||0;
      const dx=(s.strikeX??s.x)-s.x,dz=(s.strikeZ??s.z)-s.z;
      hurtSide=struck.side||Math.sign(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))||s.side||1;
      legHit=struck.part==='leg';
    }
    const chestAt=new V(),neckAt=new V(),jointAt=new V(),wantAt=new V(),buttAt=new V(),gunAt=new V();
    let tuck=0,clearLift=0,center=0,overDesk=0;
    function toRoot(v,p){
      return v.copy(p).sub(pivot).applyQuaternion(chestRoot).add(chestAt);
    }
    function update(dt,s){
      const {time=0,pitch=0,crouch=0,death=0,bound=false}=s;
      let {reload=-1}=s;
      // A player loops over single shells. Repeat one of the five reaches
      // of the squad's own reload, then close the action with the last part.
      if(reload>=0&&ally&&(s.human||wearer)&&weapon?.slide&&!weapon.pistol)
        reload=reload<.15?.53*reload:reload<.8?.08+.15*(reload-.15)/.65:.77+1.15*(reload-.8);
      if(ally&&!death)equip(s);
      if(armed&&dt>0){
        // Switch at ~13.5 m on the way out, ~12 m on the way back at 720p.
        // The optic and higher resolutions keep full detail at greater range.
        const focalPixels=target.viewport.w*camera.projectionMatrix.elements[5]*.5;
        const limit=Math.max(8.5,focalPixels/44.5)*(distant?1:1.125);
        const dx=camera.position.x-root.position.x, dz=camera.position.z-root.position.z;
        // The close operator uniform has its own full-detail leg indices.
        // Only the shadow camera needs the rest of that figure.
        const distance2=dx*dx+dz*dz,far=wearer||distance2>limit*limit;
        // A 5 mm glove seam drops below a pixel first. Keep the webbing
        // and moving eyelids until the next transition.
        const finger=Math.max(2.4,focalPixels/176)*(simpleHands?1:1.125);
        const simple=wearer||distance2>finger*finger;
        const seam=Math.max(4.8,focalPixels/85)*(trimmed?1:1.125);
        const coarse=wearer||distance2>seam*seam;
        if(far!==distant||coarse!==trimmed||simple!==simpleHands){
          distant=far;trimmed=coarse;simpleHands=simple;dressWeapon();
        }
        // A 7 mm opening is below a pixel past roughly 4 m at 720p.
        // Finish a blink in progress and close even an already settled face.
        if(eyelids&&!trimmed&&root.visible){
          if(death)blink(eyelids,Math.max(eyelids.shut,smooth(0,.115,death*FALL_TIME)));
          else if(eyelids.shut||distance2<.000064*focalPixels*focalPixels){
            // Stateless per-actor variation leaves motion and AI RNG alone.
            const t=time-blinkAt,hit=time-hurtAt;
            if(t>.235)blinkAt=time+1.8+3.4*chance(11+blinkAt);
            let shut=t>0&&t<.235?smooth(0,.061,t)*(1-smooth(.094,.235,t)):0;
            if(hit<.41)shut=Math.max(shut,hit<.052?eyelids.shut:0,smooth(0,.052,hit)*(1-smooth(.14,.41,hit)));
            if(s.flinchSeat)shut=Math.max(shut,smooth(.37,.71,s.flinchSeat));
            blink(eyelids,shut);
          }
        }
      }
      trackSpent(dt);
      if(death>0){
        if(!dead){
          if(weapon?.bow){shaft.visible=false;weapon.pose(s,time)}
          if(captive)captive.reset();
          fallYaw=s.yaw||0;startFall(s);posed=false;
          deadSince=death<1?time-death*FALL_TIME:time-SETTLE;
        }
        if(posed)return;
        const to=Math.min(SETTLE,Math.max(death*FALL_TIME,time-deadSince));
        dead.advance(to);
        if(dead.touches.length){
          // Never replay strikes from a corpse restored by a late
          // snapshot, a scene warm-up, or returning around a corner.
          if(dt>0)for(const hit of dead.touches)if(to-hit.time<.17)
            fallContact(s.x+hit.x,(s.y||0)+hit.y,s.z+hit.z,hit.gun,hit.speed);
          dead.touches.length=0;
        }
        poseFall();posed=dead.asleep;
        return;
      }
      if(dead){
        dead=null;speedX=speedZ=kick=jolt=0;flare=0;sinceShot=9;fresh=true;
        blob.position.x=0;blob.rotation.z=0;
      }
      const snap=fresh||dt<=0;
      footing(dt,s);
      const X=root.position.x,Z=root.position.z,yaw=root.rotation.y;
      const cs=Math.cos(yaw),sn=Math.sin(yaw);
      // The wire carries a player's .52..1 ADS blend. A LAN player can
      // shoot from the shoulder throughout, even without a cheek weld.
      const remote=ally&&s.human&&!wearer,ads=bound01(((s.aim||0)-.52)/.48,0,1);
      const aim=remote?.758+.242*ads:s.aim||0;
      const offset=(s.peekX||0)*cs-(s.peekZ||0)*sn;
      peek+=(bound01(wearer?0:offset/(.48-.086*crouch),-1,1)-peek)*glide(remote?32:22,dt,snap);
      sling+=((remote||wearer?s.sling||0:0)-sling)*glide(42,dt,snap);
      const lift=remote&&s.ground===false?1:0;
      air=remote?blend(air,lift,glide(lift?15:23,dt,snap)):s.air||0;
      if(Math.abs(peek)<.0001)peek=0;
      if(sling<.0001)sling=0;
      if(air<.0001)air=0;
      const trail=armed?bound01(yawRate,-6,6)*(1-smooth(.6,1,aim)):0;
      turnLag+=(trail-turnLag)*glide(13,dt,snap);
      const inhale=Math.sin(2.57*time*breath+own*1.7);
      const run=stirring*smooth(2.3,4.6,speed),{forwardness}=cadence;
      // Keep a short get-up phase after the restraint opens. If the escort
      // is already moving, let the first running stride take over sooner.
      if(captive)bind=bound?1:Math.max(0,bind-dt*(moving?2.21:captive.riseRate));
      if(captive&&coast.secure&&score-coast.secure>1.15)bind=0;
      kneel+=((civilian?0:crouch)-kneel)*glide(15,dt,snap);
      // A stationary knee can settle on the ground. During a crouch
      // walk both knees stay loaded and both boots can roll through.
      lowStep=kneel*smooth(.08,.72,stirring);
      // Recoil is a sharp shove at the shoulder followed by a slower body sway.
      kick*=Math.exp(-dt*(20-3.4*recoil));sinceShot+=dt;
      const punch=kick*recoil,rock=jolt*Math.exp(-8.5*sinceShot)*Math.sin(Math.min(pi,sinceShot*17));
      const climb=(jolt-recoil)*kick;
      muzzle.visible=flare>0;flare-=dt;

      // Where each part of a reload has got to.
      const loading=armed&&reload>=0;
      // Ease out the 30 Hz network samples. Use this same clock for the
      // wrist, feed and release so the magazine never jumps ahead of it.
      if(ally&&lan.guest&&coast.riding(s)&&loading&&!snap&&loadPhase>=0&&Math.abs(reload-loadPhase)<.17){
        // Continue a gunner's wrist motion between delayed snapshots.
        const advance=dt/2.52;
        loadPhase=Math.min(1,loadPhase+advance*bound01(1+(reload-loadPhase-advance)*7,.35,1.45));
      }else loadPhase=remote&&loading&&!snap&&loadPhase>=0&&reload>=loadPhase&&reload-loadPhase<.1
        ?blend(loadPhase,reload,glide(38,dt)):reload;
      const t=loading?Math.min(1,loadPhase):0;
      const busy=loading?smooth(0,load.work[0],t)*(1-smooth(load.work[1],load.work[1]+.2,t)):0;
      const raised=smooth(.3,.92,aim)*(1-sling);
      const lowReady=remote&&!weapon.knife?(1-ads)*(1-sling)*(1-busy):0;
      let cheek=armed?(remote?smooth(.08,.96,ads):smooth(.76,1,aim))*(1-smooth(0,.35,busy))*(1-sling)*+!weapon?.knife:0;

      // Glances break up a watch. The eyes lead and the chest follows.
      nextGlance-=dt;
      if(nextGlance<0){
        nextGlance=.9+2.8*rnd();
        glanceTo=rnd()<.34?0:(rnd()*2-1)*(civilian?.8:.62);glanceUpTo=(rnd()-.6)*.16;
      }
      const follow=glide(5.5,dt);
      glance+=(glanceTo-glance)*follow;glanceUp+=(glanceUpTo-glanceUp)*glide(5,dt);
      const watch=(1-raised)*(1-busy)*(1-.75*run)*(1-bind);
      // The initial jolt belongs to the reaction springs. Guard the struck
      // side on recovery, with a shorter load on an injured leg.
      const age=time-hurtAt;
      const guard=smooth(.06,.23,age)*(1-smooth(.35,legHit?3.2:1.65,age));

      // ---- Pelvis ----
      const flow=snap?1:follow;
      flowX+=(speedX-flowX)*flow;flowZ+=(speedZ-flowZ)*flow;
      let ax=(speedX-flowX)*.05,az=(speedZ-flowZ)*.05;const surge=Math.hypot(ax,az);
      if(surge>.05){ax*=.05/surge;az*=.05/surge}
      const sideways=ax*cs-az*sn,backward=ax*sn+az*cs;
      const relL=(left.x-right.x)*dirX+(left.z-right.z)*dirZ,swing=stirring*bound01(relL/.72,-1,1);
      // Average the feet around the pelvis. A trailing boot passing behind
      // the actor's heading must not flip the knee to the other side.
      const facing=yaw+hipTurn;
      const stand=hipTurn+.5*(around(left.yaw-facing)+around(right.yaw-facing)
        -(style.toeL+style.toeR)*(1-kneel)+.05*kneel)+style.blade*.55*(1-kneel*.5);
      // The hips stop first. Residual momentum loads the outside leg,
      // then rolls the receiver back in as the support foot sets down.
      // These are torso offsets, never a second step on a planted foot.
      const board=s.board||0,seated=s.seated||0;
      const free=(armed?1:0)*(1-cheek)*(1-busy)*(1-board)*(1-air)*(1-sling)*(1-.73*kneel);
      const lag=glide(13,dt,snap);
      brake+=(Math.max(0,backward*20)*free-brake)*lag;
      transfer+=((sideways*13+.063*turnLag*run)*free-transfer)*lag;
      const dipStep=stirring*free*run*(.5+.5*Math.cos(2*tau*cycle-.7))**3;
      const twist=-.15*swing*forwardness;
      hipTurn+=around(blend(stand,hips+twist,stirring)-hipTurn)*glide(20,dt,snap);
      if(bind)hipTurn=bound01(hipTurn,-.68,.68);
      const lean0=style.lean*(armed?.72+.28*raised:1);
      const slow=.55*Math.sin(.43*time+own*2.1)+.45*Math.sin(.91*time+own);
      if(captive)captive.update(s,dt,snap,root,bind,inhale,slow,glance);
      const shelter=captive?.shelter||0;
      const rest=(style.load+.009*slow)*(1-stirring)*(1-kneel);
      const hold=right.down===left.down?0:right.down?1:-1;
      weight+=(bound01(hold,-1,1)-weight)*glide(moving?13:9,dt,snap);
      const limp=legHit?guard*(.5+.5*weight*hurtSide)*(1-kneel):0;
      hipRoll=(.034*weight*(moving?1:.5)+rest*.9)*(1-kneel)-.075*(kneel-lowStep)-.05*limp*hurtSide-.15*peek;
      hipPitch=-(.05+.05*run+.03*raised)*(1-bind)*(armed?1:.5)+.1*kneel-.16*lowStep;
      const beat=tau*2*cycle,bob=stirring*(-(1-run)*.012*Math.cos(beat)-run*.032*Math.cos(beat-1.8));
      let height=pelvis.y-.006-style.drop*(.8-.38*stirring)*(1-kneel)-.038*stirring-.024*run-.433*kneel-.034*limp+bob+.0025*inhale-.012*rock;
      height+=(remote?.054:.115)*lowStep-.022*cadence.side*stirring-.025*brake-.009*dipStep;
      const px=rest+.026*weight-.032*limp*hurtSide-sideways*(1-kneel)-(armed?.046*raised:0)+.119*peek+.043*Math.max(0,peek);
      const pz=-.006-backward*(1-kneel)+.022*kneel+.012*rock+.062*shelter+.072*lowStep;
      turned(body.quaternion,hipTurn,hipPitch,hipRoll);
      body.position.set(px,height,pz);
      if(captive){
        const {sink,brace,shift}=captive;
        body.quaternion.slerp(identity,sink);
        height=blend(height-.222*shelter,captive.kneeHeight+.001*inhale,sink);
        body.position.x=blend(px,shift,sink)-.04*brace;
        body.position.z=blend(pz,.064,sink)-.064*brace;
      }
      // Bend the standing leg only as far as its planted boot demands.
      let cap=9;
      for(const f of limbs){
        // All ankle pitch trials roll around the same point and heading.
        const x=f.x-X,z=f.z-Z;
        f.localX=x*cs-z*sn;f.localZ=x*sn+z*cs;
        f.sinTurn=Math.sin(f.yaw-yaw);f.cosTurn=Math.cos(f.yaw-yaw);
        if(!f.down||bind>.5)continue;
        hipAt.copy(f.leg.first.pos).applyQuaternion(body.quaternion).add(body.position);
        const limit=kneel>.05&&f.side===1?-1.35:moving||stirring>.15?-1.12:-.62;
        let best=-9;
        f.limit=f.pitch;
        for(let k=0;k<4;k++){
          const angle=blend(f.pitch,limit,k/3);
          ankleOf(f,angle,ankleAt);
          const d=Math.hypot(ankleAt.x-hipAt.x,ankleAt.z-hipAt.z),l=(f.leg.l1+f.leg.l2)*.994;
          const ceiling=ankleAt.y+(d<l?Math.sqrt(l*l-d*d):0);
          if(ceiling>best){best=ceiling;f.limit=angle}
          if(best>=hipAt.y)break;
        }
        cap=Math.min(cap,best-hipAt.y);
      }
      const need=Math.max(0,-cap);
      const lower=(Math.min(.22,need)-drop)*glide(need>drop?44:11,dt,snap);
      drop+=snap?lower:Math.min(lower,dt*(stairs?2.4:1.65));
      height-=drop;body.position.y=height;
      // Duck at the door, then transfer the weight from the feet into
      // the suspended seat. Keep breathing after the aircraft lifts.
      // In the carrier the seated operators tuck their rifles between
      // their knees and absorb the hit through the shoulders and neck.
      const startle=seated*(s.flinchSeat||0),seatLook=seated*(s.turnSeat||0);
      const riding=seated&&s.disembark,braceSeat=riding?Math.max(0,-pitch-.1):startle*(captive?.012:.171);
      const rollSeat=riding?.029*Math.sin(9.3*time+.52*own)+.16*braceSeat:0;
      blob.visible=air<.08&&(board<.42||seated>.48);
      if(board){
        body.quaternion.slerp(identity,board);
        const rise=s.onboard?0:.141*(1-smooth(.44,.772,root.position.y));
        body.position.lerp(spotA.set(0,blend(.553,.518,seated)+rise+.004*inhale,-.061*seated),board);
        // Carry the seat height through the later hit-reaction pass.
        height=body.position.y;
      }
      blob.scale.set(.99-.31*seated,1-.4*seated,1);blob.position.z=.055-.496*seated;

      // ---- Trunk ----
      const drive=(-backward)*1.6;
      // As the rifle folds down, rise out of the forward lean to make
      // room for the receiver. Keep the pelvis and the planted feet fixed.
      const hitting=time-(s.lungeAt??-9),shovel=hitting<.8?smooth(.08,.21,hitting)-smooth(.3,.76,hitting)-.4*(smooth(0,.1,hitting)-smooth(.1,.18,hitting)):0;
      const lean=.3*shovel-.245*tuck+(lean0+.07*guard+.05*stirring+.13*run*Math.max(0,forwardness))*(1-.5*kneel)+drive+.008*inhale+.05*busy*(1-kneel);
      let chestYaw=style.blade*(armed?.5+.5*raised:1)*(1-.45*stirring)*(1-.55*busy)+.3*hips*stirring-twist*(.9+.5*run)+.22*glance*watch+.02*slow*(1-raised);
      // Keep the support shoulder behind the forend when the hips swing
      // through a sidestep. Let the trunk rotate more freely at low ready.
      if(armed){
        const brace=.76*style.blade-.103+.07*hips-.042*swing;
        chestYaw=blend(Math.min(chestYaw,.06-.08*stirring),brace,raised*(1-.5*busy));
      }
      chestYaw=hipTurn+bound01(chestYaw-hipTurn,-1.2,.86);
      turned(chestRoot,chestYaw-.023*turnLag,-lean-.19*lowStep-.207*bind+.035*punch+.05*rock,-(armed?.045*raised:0)-hipRoll*.55*(1-kneel)-.03*kneel+sideways*.8);
      if(armed)chestRoot.multiply(turned(relQ,.052*transfer,-.084*brake-.032*dipStep,.078*transfer));
      if(peek)chestRoot.premultiply(turned(relQ,0,0,-(.75-.115*kneel)*peek));
      if(remote)chestRoot.premultiply(turned(relQ,0,.36*pitch*raised*(1-busy)));
      if(captive){
        const {brace,sink,tilt,yaw,roll}=captive;
        chestRoot.multiply(turned(relQ,0,-.42*shelter-.26*brace,-.064*shelter));
        if(bind)chestRoot.slerp(turned(relQ,yaw,-tilt,roll),sink*(1-.56*brace));
      }
      if(s.drone){
        const bend=smooth(.6,1.12,s.drone.t)-smooth(2.29,2.97,s.drone.t);
        chestRoot.slerp(turned(relQ,0,-.17-1.02*bend),smooth(.24,.56,s.drone.t));
      }
      if(board)chestRoot.slerp(turned(tempQ,glance*.18,blend(-.58,-.207,seated)+.01*inhale-.54*braceSeat,rollSeat),board);
      bodyInv.copy(body.quaternion).invert();chestInv.copy(chestRoot).invert();
      frame.quaternion.multiplyQuaternions(bodyInv,chestRoot);
      frame.position.copy(pivot).applyQuaternion(frame.quaternion).negate().add(pivot);
      chestAt.copy(pivot).applyQuaternion(body.quaternion).add(body.position);

      // ---- Weapon ----
      const drawn=1-.35*busy;
      let aimTurn=0,aimTilt=pitch,centerTurn=0;
      if(armed){
        // The shoulder rolls up and forward to make a pocket for the stock.
        turned(right.girdle,.05+.15*raised*drawn+.02*punch,0,.03+.012*inhale+.24*raised*drawn-.03*run);seatArm(right);
        spotA.copy(right.arm.root);spotA.x-=.074+.018*raised;spotA.y+=.035+.033*raised;spotA.z-=depth-.015*raised;
        toRoot(buttAt,spotA);
        // The outside shoulder comes up as the spine tips to the right.
        buttAt.y+=.075*peek-.063*lowReady;
        buttAt.x+=.048*lowReady;
        const k=smooth(.2,.5,aim),carry=1-smooth(.5,.98,aim);
        const dip=remote?-.013*(1-ads):(aim<.5?blend(style.slung,style.low,k):style.low*carry)*(1-.85*kneel*raised);
        const idle=1-raised,sway=stirring*(1-.89*raised);
        buttAt.x+=-.055*idle*style.cross;buttAt.y-=.085*idle*idle+.03*run;buttAt.z-=(ally?.028:.031)*idle;
        // Converge the bore from the actual shoulder to the centre of the
        // target. Limit the correction while the actor is still turning.
        if(s.target?.hp>0&&cheek>0){
          const target=ally||!s.last?s.target:s.last;
          const dx=target.x-X,dz=target.z-Z;
          const x=dx*cs-dz*sn-buttAt.x,z=dx*sn+dz*cs-buttAt.z;
          const dist=Math.max(.55,Math.hypot(x,z));
          aimTurn=bound01(Math.atan2(-x,-z),-.2,.2)*cheek;
          centerTurn=bound01(Math.atan2(-x-buttAt.x,-z),-.2,.2)*cheek;
          const dy=Math.tan(pitch)*Math.hypot(dx,dz)+1.44-.32*crouch-buttAt.y+weapon.butt[1];
          aimTilt+=bound01(Math.atan2(dy,dist)-pitch,-.12,.12)*cheek;
        }
        const cross=remote?0:.25*carry+.75*idle*idle;
        const gyaw=aimTurn+style.cross*cross*(1-busy)+.05*swing*sway+.003*slow+load.cant[1]*busy-.011*turnLag+.099*climb;
        const gpitch=(aimTilt+dip)*(1-busy)-.12*run*idle+load.cant[0]*busy+.035*Math.cos(beat)*sway+(weapon.pistol?.152:.05)*punch+.045*rock+.0025*inhale*raised;
        const groll=style.cant*(.4+.6*idle)+load.cant[2]*busy+.05*swing*sway-.03*rock-.237*peek+.012*turnLag-.093*lowReady+.133*climb;
        const unbraced=1-cheek;
        turned(gunRoot,gyaw+unbraced*.067*transfer,gpitch-unbraced*(.071*brake+.04*dipStep),
          groll+unbraced*(.052*run*swing-.09*transfer));
        if(board){
          gunRoot.slerp(turned(tempQ,riding?.42+.09*Math.sin(own):.3,
            riding?-1.29+.067*Math.sin(own*2)-.26*braceSeat:-1.09,-.22+rollSeat),board);
          buttAt.z-=.094*board;
        }
        buttAt.x-=.022*busy;buttAt.y-=.05*busy;buttAt.z+=.012*busy+.03*punch+.012*rock;
        if(weapon.pistol){
          buttAt.x-=.036*raised;
          buttAt.z+=.097*busy+.04*idle;
          if(weapon.brace&&!board&&sinceShot<.6){
            // Restore the firing wrist after rotating the long barrel,
            // even when the player fires steeply up or down a stairwell.
            turned(tempQ,gyaw-.099*climb,gpitch-.152*punch-.045*rock,groll+.03*rock-.133*climb);
            spotA.copy(gripRight).sub(spotB.fromArray(weapon.butt));
            buttAt.add(spotB.copy(spotA).applyQuaternion(tempQ)).sub(spotA.applyQuaternion(gunRoot));
          }else buttAt.y-=.075*punch;
        }
        if(weapon.knife){
          // The blade is held low and forward. The arm swings from the
          // shoulder, so each cut is a turn about it and a longer reach.
          const c=time-(s.cutAt??-9),kind=s.cutKind||0,span=[.46,.48,.72,.6][kind],side=kind===1?-1:1;
          const back=smooth(0,.08,c)-smooth(.08,.16,c),out=c<0?0:smooth(.07,.17,c)-smooth(.24,span,c);
          const sweep=kind===3?0:kind===2?.55:1;
          turned(gunRoot,gyaw+.30-side*sweep*(.75*back-.95*out),gpitch-.52+(kind===2?.95*back-.42*out:kind===3?-.1*back+.12*out:.2*back+.12*out),
            .1+(kind===3?-.5*out:side*.3*out));
          buttAt.z+=.155+.05*back-(kind===3?.30:.19)*out;buttAt.y-=.03*(1-out);buttAt.x+=.03;
        }
        if(weapon.bow){
          // Upright and out in front to aim, canted and low the rest of the time.
          const out=Math.max(raised*.35,smooth(0,.35,s.draw||0));
          gunRoot.multiply(turned(tempQ,0,0,-.16-.62*(1-out)));
          buttAt.y+=.035*out-.10*(1-out);buttAt.x-=.05*out+.02;buttAt.z+=.05*(1-out);
        }
        const blow=time-(s.lungeAt??-9);
        if(blow<.8&&!board){
          // Drag the rifle back past the hip, then put the whole body
          // behind it. The muzzle ends a forearm further out than an aim.
          const back=smooth(0,.12,blow)-smooth(.12,.2,blow),out=smooth(.1,.21,blow)-smooth(.27,.74,blow);
          gunRoot.multiply(turned(tempQ,.24*back+.1*out,.1*back+.07*out,.34*out-.3*back));
          buttAt.z+=.15*back-.36*out;buttAt.y+=.02*back-.09*out;buttAt.x-=.09*out;
        }
        gunAt.fromArray(weapon.butt).applyQuaternion(gunRoot).negate().add(buttAt);
        if(!wearer&&!board&&plan&&!coast.inbound()&&!coast.riding(s)){
          // Probe the free pose each frame, before the cheek and both grips
          // follow the stock. Allow room for the support hand to sweep in.
          const aimed=s.target?.hp>0&&!loading,side=gunAt.x-(aimed?0:.06);
          const x=X+cs*side+sn*gunAt.z,y=root.position.y+gunAt.y,z=Z+cs*gunAt.z-sn*side;
          const axis=spotA.set(0,0,-1).applyQuaternion(gunRoot);
          const dx=cs*axis.x+sn*axis.z,dz=cs*axis.z-sn*axis.x;
          const reach=length+.21,free=plan.trace(x,y,z,dx,axis.y,dz,reach,aimed?.065:.155,true);
          if(loading&&load.grab){
            // The barrel can clear a desk while the magazine below it
            // cannot. Probe the hand's sweep for the .99 m desk solid.
            // A taller surface (e.g. the monitor) takes priority.
            const high=+(plan.support(X-.65*sn,Z-.65*cs,1.8,.5)===.99);
            overDesk=snap||held<0?high:overDesk+bound01(high-overDesk,-4*dt,6*dt);
          }else overDesk=0;
          if(free<reach||tuck||clearLift||center||overDesk){
            const raise=Math.max(.035,1.12-gunAt.y),over=.02+.19*kneel;
            let fold=0,up=0,inward=0;
            if(free<reach){
              if(aimed){
                // At a corner, share the shot's centre line if it is clear.
                // Converge from there too, preserving recoil and elevation.
                if(plan.trace(X,y,Z,-sn,axis.y,-cs,length)===length)inward=smooth(reach,length,free);
              }else if(plan.trace(x,y+raise+.1,z,-Math.sin(yaw+gyaw),over,-Math.cos(yaw+gyaw),reach,.155,true)===reach){
                up=smooth(reach,length+.065,free);
              }else{
                // Fold diagonally across the chest. Match the projected
                // barrel length to the space between stock and wall.
                fold=Math.acos(bound01((free-.23)/(reach-.23),0,1))*2/pi;
              }
            }
            // Limit the swing at a passing jamb. Release more slowly so
            // the fore-end clears the edge of a door still swinging open.
            const rate=dt*5.1;
            tuck+=snap?fold-tuck:bound01((fold-tuck)*glide(fold>tuck?26:9,dt),-rate,rate);
            clearLift+=snap?up-clearLift:bound01((up-clearLift)*glide(up>clearLift?26:12,dt),-rate,rate);
            center+=(inward-center)*glide(inward>center?40:20,dt,snap);
            if(tuck<.001||sinceShot<.08)tuck=0;
            if(clearLift<.001||sinceShot<.08)clearLift=0;
            if(center<.001)center=0;
            if(clearLift||center){
              turned(gunRoot,gyaw+(centerTurn-aimTurn)*center,blend(gpitch,over,clearLift),groll);
              buttAt.y+=raise*clearLift;buttAt.x*=1-center;
            }
            if(overDesk){
              // Roll the well out before the hand reaches it. Work only
              // while the cheek is off the stock, then let both arms
              // follow the raised weapon through the usual grip solve.
              const finish=load.work[1];
              const lift=overDesk*smooth(.045,.115,t)*(1-smooth(finish-.04,finish+.11,t));
              const tip=drum?.15+.21*kneel:.075+.25*kneel;
              const roll=drum?-.75-.24*kneel:-.58-.33*kneel;
              gunRoot.slerp(turned(tempQ,gyaw,tip,roll),lift);
              buttAt.y+=Math.max(.01,1.12-buttAt.y)*lift;
            }
            if(tuck){
              gunRoot.slerp(turned(tempQ,1.495,-1.37,-.075),tuck);
              buttAt.x=blend(buttAt.x,.10,tuck);
              buttAt.y+=Math.max(.055,length+.16-buttAt.y)*tuck;
              buttAt.z=blend(buttAt.z,-.2,tuck);
              cheek*=1-smooth(0,.6,tuck);
            }
            gunAt.fromArray(weapon.butt).applyQuaternion(gunRoot).negate().add(buttAt);
          }
        }
      }

      // ---- Head and neck ----
      const down=armed?.05+.42*busy:.03;
      turned(headRoot,
        aimTurn+(glance*watch+.16*busy)*(1-cheek)+(civilian?.1*Math.sin(time*.9+own)*bind:0)+.015*turnLag,
        blend(-down+glanceUp*watch-.05*run-(civilian?.12:.0)*bind+(remote?pitch*.85*(1-busy):0),aimTilt-.13,cheek)+.02*punch-.03*rock,
        (style.tilt?style.tilt*cheek:0)-.26*peek);
      if(captive){
        const {brace,gaze,chin,roll}=captive;
        headRoot.multiply(turned(relQ,0,-.31*shelter-.29*brace,captive.duckRoll*shelter));
        if(shelter)headRoot.slerp(turned(relQ,.18*glance,-.41),.54*shelter);
        if(bind)headRoot.slerp(turned(relQ,gaze,chin-.26*brace,-.86*roll),bind);
        if(captive.nod)headRoot.multiply(turned(relQ,0,-captive.nod,0));
      }
      if(board)headRoot.slerp(turned(relQ,glance*(riding?1.18:.71)+seatLook,
        blend(-.32,-.14,seated)+glanceUp-.91*braceSeat-.29*startle-.18*Math.abs(seatLook),
        rollSeat*1.26-.041*seatLook),board);
      toRoot(neckAt,neck.pos);
      // Unaided, the neck shares the difference between chest and gaze.
      relQ.copy(chestRoot).slerp(headRoot,.42);
      jointAt.copy(nape).applyQuaternion(relQ).add(neckAt);
      if(cheek>0){
        // Bring the right eye behind the sights: drop the chin, tip the skull and
        // slide the neck, then let the stock ride up the last few millimetres.
        eyeAt.copy(eye).applyQuaternion(headRoot);
        sightAt.copy(jointAt).add(eyeAt).sub(gunAt).applyQuaternion(relQ.copy(gunRoot).invert());
        wantAt.set(0,weapon.sight,bound01(sightAt.z,-.3,-.03)).applyQuaternion(gunRoot).add(gunAt).sub(eyeAt);
        jointAt.lerp(wantAt,cheek);
      }
      pushAt.copy(jointAt).sub(neckAt).applyQuaternion(chestInv);
      neckQ.setFromUnitVectors(spotA.copy(nape).normalize(),spotB.copy(pushAt).normalize());
      const bend=2*Math.acos(Math.min(1,Math.abs(neckQ.w)));if(bend>.85)neckQ.slerp(identity,1-.85/bend);
      neckShift.copy(pushAt).sub(spotB.copy(nape).applyQuaternion(neckQ));
      const far=neckShift.length(),most=.04;if(far>most)neckShift.multiplyScalar(most/far);
      head.quaternion.multiplyQuaternions(chestInv,headRoot);
      // Carry part of the turn of the head down into the neck.
      const q=head.quaternion;neckQ.multiply(tempQ.setFromAxisAngle(upright,.84*Math.atan2(q.y,q.w)));
      if(cheek>0){
        spotB.copy(nape).applyQuaternion(neckQ).add(neckShift).sub(pushAt).applyQuaternion(chestRoot);
        const miss=Math.hypot(spotB.x,spotB.y);
        if(miss>.03)spotB.multiplyScalar(.03/miss);
        gunAt.x+=spotB.x*cheek;gunAt.y+=spotB.y*cheek;
      }
      if(armed){
        if(sling){
          // Both grips meet at the same low station across the swap.
          // The long gun clears the hip before the short gun comes up.
          const u=smooth(.06,.97,sling);
          gunRoot.slerp(turned(relQ,.62,-1.18,-.29),u);
          spotA.copy(gripRight).applyQuaternion(gunRoot).negate();
          spotA.add(spotB.set(.152,chestAt.y+.026,-.274));
          gunAt.lerp(spotA,u);
        }
        rifle.quaternion.multiplyQuaternions(chestInv,gunRoot);
        rifle.position.copy(gunAt).sub(chestAt).applyQuaternion(chestInv).add(pivot);
      }
      workQ.copy(head.quaternion);
      // Resolve the impulse once, then solve shoulders, grips and feet
      // against the displaced targets. The fall solver inherits this pose.
      reaction.pose(s,dt);
      height-=reaction.sag*(1-.5*kneel);
      body.position.y=height;
      neckQ.premultiply(relQ.copy(head.quaternion).multiply(workQ.invert()).slerp(identity,.55));
      poseJoint(joints.Spine02,frame.quaternion);
      poseNeck();

      // ---- Arms ----
      const pilot=armed&&s.drone&&fpv.pilot(s.drone,frame);
      const ladder=s.onLadder?smooth(10.98,10.68,Math.abs(X))*smooth(9.85,10.28,Math.abs(X)):0;
      // One hand keeps the weapon low. The other reaches over the next
      // rung while the boots alternate in half-cycles of the same climb.
      const rung=(root.position.y+3.96)/.332;
      if(armed)rifle.visible=!pilot;
      chestInv.copy(body.quaternion).multiply(frame.quaternion).invert();
      if(armed){
        // The pump stroke starts after recoil peaks and carries the support hand.
        let rack=0;
        if(weapon.wheel){
          // Sixty degrees a shot. Six chambers look the same at rest.
          const {axis:[ax,ay],hinge:[hx,hy],swing}=weapon.wheel,out=loading?swing*smooth(.075,.12,t)*(1-smooth(.7,.75,t)):0;
          const c=Math.cos(out),n=Math.sin(out);
          weapon.slide.position.set(hx+c*(ax-hx)-n*(ay-hy),hy+n*(ax-hx)+c*(ay-hy),0);
          weapon.slide.rotation.z=out+pi/3*smooth(.12,.21,sinceShot);
        }else if(weapon.pistol&&!weapon.knife){
          const [stroke,start,back,hold,shut]=weapon.slideCycle;
          const lock=s.rounds===0?1-smooth(.784,.815,t):0;
          weapon.slide.position.z=stroke*smooth(start,back,sinceShot)*Math.max(1-smooth(hold,shut,sinceShot),lock);
        }else if(weapon.bow){
          weapon.pose(s,time);
        }else if(weapon.slide){
          const stroke=loading?(t-.91)/.08:(sinceShot-.2)/.4;
          rack=weapon.slide.position.z=stroke>0&&stroke<1?Math.sin(pi*stroke)*.088:0;
        }
        // High and low angles, particularly while peeking, can put the
        // support grip beyond reach. Draw the stock in before either arm
        // is solved. Keep the bore angle and both grip transforms intact.
        const braced=!loading&&sling<.17&&!weapon.knife;
        if(braced){
          left.tip.copy(holdAt);left.tip.z+=rack;
          left.tip.applyQuaternion(rifle.quaternion).add(rifle.position);
          reachFor(left,left.tip);
          drawWithinReach(left.arm,left.tip);
        }
        if(weapon.pistol)drawWithinReach(right.arm,spotA.copy(gripRight).applyQuaternion(rifle.quaternion).add(rifle.position));
        // Right hand first: it owns the weapon.
        if(loading&&strong.length&&t>.73)spotAt(strong,t,handTarget,wristQ);
        else{
          handTarget.copy(gripRight);
          handTarget.applyQuaternion(rifle.quaternion).add(rifle.position);wristQ.copy(rifle.quaternion);
        }
        let hook=0;
        if(weapon.bow){
          const since=s.shotAt>=0?time-s.shotAt:9;
          const at=bowForm.feed(since,s.draw||0,s.rounds,spotA,relQ);
          shaft.visible=!pilot&&!distant&&at;
          spotA.multiplyScalar(.001);spotA.z-=.6;
          shaft.position.copy(spotA).applyQuaternion(rifle.quaternion).add(rifle.position);
          shaft.quaternion.copy(rifle.quaternion).multiply(relQ);
          hook=smooth(.876,1.075,since);
          handTarget.set(.034,-.01,.117).applyQuaternion(rifle.quaternion).add(shaft.position);
          wristQ.copy(rifle.quaternion);
          if(hook<1){
            const along=bowForm.carry(relQ,tempQ);
            tempQ.premultiply(rifle.quaternion);
            spotB.set(-.032,-.033,.148).applyQuaternion(tempQ).add(shaft.position).addScaledVector(along.applyQuaternion(rifle.quaternion),.003);
            handTarget.lerp(spotB,1-hook);wristQ.slerp(tempQ,1-hook);
          }
          if(since<.38){
            const k=smooth(.06,.38,since);
            spotB.set(.13,.03,-.6+bowForm.nock(1)/1000+.1).applyQuaternion(rifle.quaternion).add(rifle.position);
            handTarget.lerp(spotB,1-k);wristQ.slerp(rifle.quaternion,1-k);
          }
        }
        if(pilot){fpv.poseHand(s,1,handTarget,wristQ,body,frame);reachFor(right,handTarget)}
        poleAt.set(.34+.5*style.elbow*raised+.1*(1-raised),-1,.42);
        if(weapon.bow)poleAt.lerp(spotB.set(1,-.12,.55),smooth(0,.7,s.draw||0));
        poleAt.applyQuaternion(chestInv);
        solve(right.arm,handTarget,poleAt.x,poleAt.y,poleAt.z);
        right.bend.copy(knee);right.tip.copy(actual);
        placeHand(right,wristQ,.55);
        fingers(right,Math.max((1-smooth(.86,.99,aim))*smooth(.068,.158,sinceShot),busy,sling));

        const curl=left.curl;
        if(loading)spotAt(order,t,handTarget,left.handQ,curl);
        else{
          handTarget.copy(holdAt);
          handTarget.z+=rack;handTarget.applyQuaternion(rifle.quaternion).add(rifle.position);
          left.handQ.multiplyQuaternions(rifle.quaternion,support);
          for(let j=0;j<4;j++)curl[j]=weapon.curl?.[j]??0;
          if(weapon.knife){
            // The free hand guards the throat and swings out on a cut.
            const c=time-(s.cutAt??-9),off=c<0?0:smooth(.05,.16,c)-smooth(.24,.5,c);
            handTarget.set(-.10-.10*off,.335-.10*off,-.285+.07*off);
            turned(left.handQ,-.62,.72,-.35);curl.fill(-.05);
          }
          if(sling){
            const u=smooth(.17,.88,sling);
            handTarget.lerp(spotB.set(-.154,.225,-.251),u);
            left.handQ.slerp(turned(relQ,-.85,-.2,-.34),u);
            curl[0]=blend(curl[0],-.31,u);curl[1]=blend(curl[1],-.23,u);curl[2]*=1-u;curl[3]*=1-u;
          }
        }
        if(loading&&rack)handTarget.addScaledVector(spotA.set(0,0,1).applyQuaternion(rifle.quaternion),rack);
        if(ladder){
          const u=(rung+1)%2,grab=2*Math.floor((rung+1)/2)+4+2*smooth(.83,1.5,u);
          spotB.set(-.187,Math.min(1.225,-3.96+.332*grab)-root.position.y,-.382+.09*Math.sin(u*pi));
          spotB.sub(chestAt).applyQuaternion(chestInv).add(pivot);
          handTarget.lerp(spotB,ladder);left.handQ.slerp(turned(relQ,-.12,.36,-1.27),ladder);
          curl.fill(.44);
        }
        if(!braced||ladder)reachFor(left,handTarget);
        if(pilot){fpv.poseHand(s,-1,handTarget,left.handQ,body,frame);reachFor(left,handTarget);curl.fill(.45)}
        poleAt.set(-.3-.55*style.wing-.25*busy,-1,.12+.2*busy).applyQuaternion(chestInv);
        solve(left.arm,handTarget,poleAt.x,poleAt.y,poleAt.z);
        left.bend.copy(knee);left.tip.copy(actual);
        placeHand(left,left.handQ,.55);
        fingers(left,curl[0],curl[1],curl[2],curl[3]);
        carryLoad(loading,t,left,s.rounds);
      }else for(const limb of limbs){
        captive.arm(limb,bind,stirring,swing,inhale,board);seatArm(limb);
        const {arm,side}=limb;
        solve(arm,end,poleAt.x,poleAt.y,poleAt.z);
        limb.bend.copy(knee);limb.tip.copy(actual);
        turned(wristQ,0,-.21,-side*.38).slerp(arm.lowerRotation,captive.wrist);
        if(captive.shield)wristQ.slerp(turned(relQ,side*.1,2.93,-side*.42),captive.shield);
        if(board)captive.restHand(limb,wristQ);
        poseJoint(arm.last,wristQ,arm.lowerRotation);
      }
      if(captive&&bound)captive.sync();

      // ---- Legs ----
      bodyInv.copy(body.quaternion).invert();
      for(const f of limbs){
        const {leg,side}=f;
        let turn=around(f.yaw-yaw);
        if(f.down){
          // Roll through the stance: heel, flat, then up onto the ball.
          const rel=(f.x-X)*dirX+(f.z-Z)*dirZ;
          let goal=forwardness>0?-.66*smooth(.03,-.42,rel)*forwardness*stirring:0;
          if(side===1)goal=blend(goal,-1.2,kneel-lowStep);
          if(bind&&f.tucked)goal=blend(goal,-.975,smooth(.23,.48,bind));
          f.pitch+=(goal-f.pitch)*glide(kneel>.02?16:24,dt,snap);
        }
        hipAt.copy(leg.first.pos).applyQuaternion(body.quaternion).add(body.position);
        ankleOf(f,f.pitch,ankleAt);
        const l=(leg.l1+leg.l2)*.998;
        if(f.down&&bind<=0&&f.limit<f.pitch&&ankleAt.distanceToSquared(hipAt)>l*l){
          let lo=f.pitch,hi=f.limit;
          for(let k=0;k<7;k++){
            const m=(lo+hi)*.5;
            ankleOf(f,m,ankleAt);
            if(ankleAt.distanceToSquared(hipAt)>l*l)lo=m;else hi=m;
          }
          f.pitch=hi;ankleOf(f,hi,ankleAt);
        }
        // The escort can turn through 180 degrees as the first foot comes
        // forward. Pivot on the knee until both feet have room to plant.
        if(bind&&captive)turn=captive.pivot(f,ankleAt,turn,bind);
        turned(footQ,turn,f.pitch).multiply(f.restQ);
        const u=f.u,share=f.pitch>0?1:f.down?0:smooth(.14,.5,u)*(1-smooth(.54,.83,u))*.65;
        turned(toeQ,turn,f.pitch*share).multiply(f.restQ);
        if(bind&&f.tucked)toeQ.slerp(footQ,smooth(.09,.56,bind));
        if(board){
          const stride=.106*Math.sin(8.6*time+side*1.57)*(1-seated);
          spotA.set(side*.149,f.high+.002+Math.max(0,stride)*.8,blend(-.11,-.409,seated)+stride);
          let contact=board;
          const y=root.position.y;
          if(y<.872&&!seated&&typeof exit==='object'&&exit){
            // Plant on the running board, step over the sill, then draw
            // the trailing boot inside. X is mirrored at the other door.
            const x=Math.abs(X-(atSea()?coast.air.pads[0].x:exit.x));
            spotB.copy(spotA);
            if(side===-1){
              const lift=smooth(.583,.77,y);
              contact=smooth(0,.647,board);
              spotA.y=f.high+.511+.405*lift-y+.116*Math.sin(pi*contact);
              spotA.z=blend(1.554-x,spotB.z,smooth(.638,.872,y));
            }else{
              const lift=smooth(.078,.608,y);
              spotA.y=f.high+.001+.914*lift-y+.039*Math.sin(pi*lift);
              spotA.z=1.914-.312*lift-.522*smooth(.368,.687,y)-x;
            }
            spotA.y=blend(spotA.y,spotB.y,smooth(.768,.872,y));
            if(side===1)spotA.z=blend(spotA.z,spotB.z,smooth(.684,.872,y));
          }
          ankleAt.lerp(spotA,contact);
          footQ.slerp(identity,contact);toeQ.slerp(identity,contact);
        }
        if(ladder){
          const offset=side>0?1:0,u=(rung+offset)%2,raise=smooth(.39,1.48,u);
          const lift=.332*(2*raise-u+.54);
          ankleAt.lerp(spotA.set(side*.133,f.high+lift,-.263+.14*Math.sin(raise*pi)),ladder);
          footQ.slerp(identity,ladder);toeQ.slerp(identity,ladder);
        }
        if(air>0){
          // In the air pull the lead knee up and let the other boot trail.
          // Blend back onto the actual planted contacts as weight returns.
          spotA.set(side*.153,f.high+(side<0?.171:.097),side<0?-.127:.206);
          ankleAt.lerp(spotA,air);
          footQ.slerp(turned(tempQ,.1*side,side<0?-.21:-.54),air);
          toeQ.slerp(footQ,air);
        }
        end.copy(ankleAt).sub(body.position).applyQuaternion(bodyInv);
        const face=(hipTurn+.62*around(turn-hipTurn))*(1-bind)*(1-board);
        poleAt.set(side*(.1-.09*kneel+.31*lowStep)*Math.cos(face)-Math.sin(face),0,-Math.cos(face)-side*.1*Math.sin(face)).applyQuaternion(bodyInv);
        if(bind){
          // Get the front knee clear before bringing its foot through.
          const fold=bind*smooth(.05,.23,end.z-leg.root.z);
          poleAt.lerp(spotA.set(side*.122,-1,-.33),fold);
        }
        solve(leg,end,poleAt.x,poleAt.y,poleAt.z);
        f.knee.copy(knee);f.ankle.copy(actual);
        footQ.premultiply(bodyInv);toeQ.premultiply(bodyInv);
        poseJoint(leg.last,footQ,leg.lowerRotation);
        poseJoint(f.toeJoint,toeQ,footQ);
        f.toeQ.copy(footQ).invert().multiply(toeQ);
        f.toe.copy(toes[side===1?1:0]).applyQuaternion(footQ).add(actual);
      }
    }
    function drawWithinReach(arm,target){
      const max=arm.l1+arm.l2-.002;
      const d2=target.distanceToSquared(arm.root);
      if(d2>max*max)rifle.position.addScaledVector(spotB.subVectors(arm.root,target),1-max/Math.sqrt(d2));
    }
    // Slide and lift the shoulder blade so the elbow keeps its bend.
    function reachFor(limb,target){
      const {arm,collar,side,girdle}=limb;
      const d=spotA.copy(limb.reach).add(collar.pos).distanceTo(target)/(arm.l1+arm.l2),rise=target.y-spotA.y;
      turned(girdle,side*bound01((d-.71)*2.2,-.08,.93),0,side*bound01(.03+.35*rise,-.05,.2));
      seatArm(limb);
    }
    // Follow whichever magazine or shell the support hand is holding.
    function carryLoad(loading,t,limb,rounds){
      let carrying=false,gone=false;
      if(loading){
        if(load.grab){
          gone=t>=load.grab&&t<load.seat;
          carrying=gone&&(t<load.drop||t>=load.fresh);
        }else carrying=t>.085&&t<.085+5*shellCycle&&(t-.085)%shellCycle<.084;
      }
      if(carrying){
        loose.quaternion.multiplyQuaternions(limb.handQ,magSeat.inv);
        loose.position.copy(spotA.copy(magSeat.pos).applyQuaternion(loose.quaternion)).negate().add(limb.tip);
      }
      if(loading&&load.grab&&loose.visible&&held<load.drop&&t>=load.drop&&t<load.fresh)release(-.35);
      loose.visible=carrying;held=loading?t:-1;
      const count=drum?(loading?(t<load.fresh?0:8):Math.min(8,rounds??8)):8;
      const empty=drum&&gone&&t<load.fresh;
      if(gone!==open||links!==count||emptyHand!==empty){
        open=gone;links=count;emptyHand=empty;dressWeapon();
      }
    }
    function resetPose(s){
      contact.bone=null;
      if(ally&&!wearer)squadKits[i].identify(typeof isVersus==='function'&&isVersus());
      reaction.reset();hurtAt=-10;tuck=clearLift=center=overDesk=0;
      if(eyelids){blinkAt=(s.time||0)+.55+3.1*chance(8);blink(eyelids,0)}
      if(captive)captive.reset();
      nextShift=5+6*chance(1);nextGlance=1+chance(2)*2;
      kick=flare=jolt=bind=speedX=speedZ=yawRate=0;sinceShot=9;fresh=true;moving=backing=false;
      stirring=hips=hipTurn=drop=flowX=flowZ=weight=kneel=tidy=shuffle=0;held=dropAge=-1;
      air=peek=lowStep=sling=turnLag=brake=transfer=0;loadPhase=-1;
      glance=glanceTo=glanceUp=glanceUpTo=0;
      if(armed){loose.visible=false;if(spent)spent.visible=false;emptyDrop=false;if(open||emptyHand){open=emptyHand=false;dressWeapon()}}
      update(0,s);
      // A hit may need the new pose before this actor first enters view.
      root.matrixWorldNeedsUpdate=true;
    }
    function intersect(s,round,limit){
      // resetPose doesn't count as a frame. Allow the frame loop's full
      // 100 ms of physics catch-up, then discard stale or hidden poses.
      contact.bone=null;
      if((fresh||Math.abs(s.time-lastTime)>.101)&&!(dead&&s.hp>0)||!root.visible)return null;
      const hit=traceBody(s,round,limit);
      if(hit.bone){
        contact.bone=hit.bone;
        contact.dx=round.dx;contact.dy=round.dy;contact.dz=round.dz;
        contact.x=round.x+round.dx*hit.distance;
        contact.y=round.y+round.dy*hit.distance-(s.y||0);
        contact.z=round.z+round.dz*hit.distance;
      }
      return hit;
    }
    // The magazine can outlive a fall. Keep its final bounce and fade.
    sharePose(root,mesh.skeleton,()=>posed&&!!dead&&dropAge<0);
    const uniform=wearer?{mesh,blob,rifle,carbine:weapon.mesh,batch}:null;
    return {root,head,carrierFrame:frame,update,fire,resetPose,hit,intersect,footing,uniform,restraintPoint:captive?.restraintPoint,get settled(){return posed&&!!dead}};
  }

  // Rounded fuselage sections, an open through-cabin, powered tail and main rotor.
  function helicopter(){
    /*@@include(helicopter.js)*/
  }
  return {person,helicopter};
}
