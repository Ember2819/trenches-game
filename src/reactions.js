// Location-specific hit reactions. A round pushes on damped springs at the
// point it struck, so its height, side and direction decide how the body turns.
// Torn cloth and scuffed gear are cut from the surface underneath and skinned
// to the same skeleton. Every mark on a fighter shares one draw.
const reactionMarks=(()=>{
  let material;
  // Four 128 px tiles: two cloth tears, a gouge in hard kit and a light graze
  // for bare forearms. The gutter where they meet holds a swatch of thread.
  function paint(){
    const T=THREE,tau=Math.PI*2,canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const c=canvas.getContext('2d');
    let seed=9157;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function blot(r,rough,squash,ink){
      c.fillStyle=ink;c.beginPath();
      for(let i=0;i<31;i++){
        const a=i*tau/31,v=r*(1-rough*rnd());
        c.lineTo(v*Math.cos(a),v*Math.sin(a)*squash);
      }
      c.closePath();c.fill();
    }
    function soft(r,ink){
      const g=c.createRadialGradient(0,0,r*.2,0,0,r);
      g.addColorStop(0,ink+'d9');g.addColorStop(.55,ink+'80');g.addColorStop(1,ink+'00');
      c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
    }
    for(let tile=0;tile<3;tile++){
      c.save();c.translate(tile%2*128+64,(tile>>1)*128+64);
      if(tile<2){
        // Fluid follows the weave along a few threads. Broken edges
        // and separate droplets keep this from reading as a red disk.
        const flat=tile?.69:.95;
        soft(55,'#571215');blot(48,.46,flat,'#6713189c');
        for(let i=0;i<72;i++){
          const a=rnd()*tau,r=23+rnd()*29,x=r*Math.cos(a),y=r*Math.sin(a)*flat;
          c.fillStyle=i%3?'#84100eb8':'#471418cf';
          const size=.38+2.68*rnd()**3;
          c.beginPath();c.ellipse(x,y,size*1.27,size,a,0,tau);c.fill();
          if(i%3===0)c.fillRect(x-5,y,rnd()*10+2,.84);
        }
        blot(40,.33,flat,'#7c1214e0');blot(31,.39,flat,'#4c0a0cef');
        for(let i=0;i<26;i++){
          const a=rnd()*tau,r=10+rnd()*9,l=4+rnd()*12;
          c.strokeStyle=i%4?'#ad5140c4':'#c0a088cc';c.lineWidth=.85+rnd()*1.2;
          c.beginPath();c.moveTo(r*Math.cos(a),r*Math.sin(a)*.62);
          c.lineTo((r+l)*Math.cos(a+.16),(r+l)*Math.sin(a+.16)*.62);c.stroke();
        }
        blot(17,.42,tile?.48:.71,'#160a0a');
        if(tile){c.rotate(1.2);blot(23,.3,.19,'#150809')}
      }else{
        // Bright abrasion around a small dent in nylon, plate and polymer.
        soft(46,'#241f1c');
        for(let i=0;i<44;i++){
          const a=rnd()*tau,r=12+rnd()*12,l=3+rnd()*(7+9*Math.cos(a)**2);
          c.strokeStyle=i%3?'#a2987f8c':'#645b4db8';c.lineWidth=.8+rnd()*1.7;
          c.beginPath();c.moveTo(r*Math.cos(a),r*Math.sin(a));
          c.lineTo((r+l)*Math.cos(a),(r+l)*Math.sin(a));c.stroke();
        }
        blot(20,.3,.9,'#4a4239');blot(14,.32,.86,'#0e0d0c');
      }
      c.restore();
    }
    c.save();c.translate(192,192);c.rotate(.4);c.scale(1,.55);
    soft(44,'#4b2a24');
    for(let i=0;i<17;i++){
      c.strokeStyle=i%3?'#45211d8c':'#6b3d3280';c.lineWidth=1.5+rnd()*3;
      const x=rnd()*18-32,y=(rnd()-.5)*36;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+22+rnd()*27,y+rnd()*5-2);c.stroke();
    }
    c.restore();
    c.fillStyle='#c4b59a';c.fillRect(120,120,16,16);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,depthWrite:false,
      side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  }
  // The heaviest bone of each vertex, shared by every clone of the mesh.
  const owners=new WeakMap();
  function dominant(g){
    if(!owners.has(g)){
      const id=g.attributes.skinIndex.array,w=g.attributes.skinWeight.array;
      const list=new Uint8Array(g.attributes.position.count);
      for(let i=0;i<list.length;i++){
        let k=4*i;
        for(let j=k+1;j<4*i+4;j++)if(w[j]>w[k])k=j;
        list[i]=id[k];
      }
      owners.set(g,list);
    }
    return owners.get(g);
  }
  // Vertices of the imported mesh that can carry a mark, by body part. Limbs
  // also name the open stretch of the bone between pads, cuffs and boots.
  const masks=new WeakMap();
  function mask(g,key,test){
    if(!masks.has(g))masks.set(g,new Map());
    const known=masks.get(g);
    if(!known.has(key)){
      const owner=dominant(g),p=g.attributes.position.array;
      known.set(key,Uint8Array.from(owner,(bone,i)=>+test(bone,p[3*i],p[3*i+1],p[3*i+2])));
    }
    return known.get(key);
  }
  // First outward triangle on the shot line. These loops are shared by every
  // fighter, so they're compiled long before anyone is hit.
  function trace(mesh,allow,o,d,out){
    const {p,n,index}=mesh,ox=o.x,oy=o.y,oz=o.z,dx=d.x,dy=d.y,dz=d.z;
    let found=false;
    for(let i=0;i<index.length;i+=3){
      const ia=index[i];
      if(!allow[ia])continue;
      const a=3*ia,b=3*index[i+1],c=3*index[i+2];
      const ax=p[a],ay=p[a+1],az=p[a+2];
      const ux=p[b]-ax,uy=p[b+1]-ay,uz=p[b+2]-az,vx=p[c]-ax,vy=p[c+1]-ay,vz=p[c+2]-az;
      const qx=dy*vz-dz*vy,qy=dz*vx-dx*vz,qz=dx*vy-dy*vx,det=ux*qx+uy*qy+uz*qz;
      if(det<1e-9)continue;
      const sx=ox-ax,sy=oy-ay,sz=oz-az,u=(sx*qx+sy*qy+sz*qz)/det;
      if(u<0||u>1)continue;
      const rx=sy*uz-sz*uy,ry=sz*ux-sx*uz,rz=sx*uy-sy*ux,v=(dx*rx+dy*ry+dz*rz)/det;
      if(v<0||u+v>1)continue;
      const t=(vx*rx+vy*ry+vz*rz)/det;
      if(t>=out.cost)continue;
      const w=1-u-v;
      out.cost=t;out.mesh=mesh;found=true;
      out.spot.set(ox+t*dx,oy+t*dy,oz+t*dz);
      out.face.set(w*n[a]+u*n[b]+v*n[c],w*n[a+1]+u*n[b+1]+v*n[c+1],w*n[a+2]+u*n[b+2]+v*n[c+2]).normalize();
    }
    return found;
  }
  // The game sweeps simple cylinders. When a shot counts but skims past the
  // figure, settle on the closest exposed vertex that faces the shooter.
  function nearest(mesh,allow,o,d,out){
    const {p,n}=mesh;
    for(let i=0,k=0;i<p.length;i+=3,k++){
      if(!allow[k]||n[i]*d.x+n[i+1]*d.y+n[i+2]*d.z>-.24)continue;
      const x=p[i]-o.x,y=p[i+1]-o.y,z=p[i+2]-o.z,t=x*d.x+y*d.y+z*d.z;
      const cost=t+7*Math.sqrt(Math.max(0,x*x+y*y+z*z-t*t));
      if(cost<out.cost){
        out.cost=cost;out.mesh=mesh;out.spot.set(p[i],p[i+1],p[i+2]);out.face.set(n[i],n[i+1],n[i+2]).normalize();
      }
    }
  }
  // Triangles that overlap the square of a mark and face the same way.
  const list=new Uint32Array(128);
  function gather(mesh,out,across,upward,size){
    const {p,n,index}=mesh,{spot,face}=out;
    let count=0;
    for(let i=0;i<index.length&&count<list.length;i+=3){
      let near=9,far=-9,facing=0,l=9,r=-9,b=9,t=-9;
      for(let k=0;k<3;k++){
        const j=3*index[i+k],x=p[j]-spot.x,y=p[j+1]-spot.y,z=p[j+2]-spot.z;
        const u=x*across.x+y*across.y+z*across.z,v=x*upward.x+y*upward.y+z*upward.z,d=x*face.x+y*face.y+z*face.z;
        if(u<l)l=u;if(u>r)r=u;if(v<b)b=v;if(v>t)t=v;if(d<near)near=d;if(d>far)far=d;
        facing+=n[j]*face.x+n[j+1]*face.y+n[j+2]*face.z;
      }
      if(facing>.9&&far>-.034&&near<.03&&l<size&&r>-size&&b<size&&t>-size)list[count++]=i;
    }
    return count;
  }
  return {mask,trace,nearest,gather,list,get material(){return material??=paint()}};
})();

function createReaction(root,body,frame,head,rifle,joints,kind,wearer=false){
  const T=THREE,V=T.Vector3,Q=T.Quaternion;
  const LIMIT=6,TRIANGLES=128,STRIDE=TRIANGLES*3;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  let seed=(Math.imul(root.id,7919)+4211)>>>0;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vary=k=>1+(rnd()*2-1)*k;

  // ---- Motion ---------------------------------------------------------------
  // [frequency, damping ratio, limit, return]. A joint is knocked away faster
  // than its muscles bring it back, so the pull eases once it swings home.
  const spring=(w,z,max,back=.62)=>({x:0,v:0,w,z,max,back});
  const tip=spring(11.5,.62,.36,.7),twist=spring(10.5,.6,.42,.7),roll=spring(11,.62,.33,.7);
  const nod=spring(16,.5,.5),shake=spring(14.5,.5,.46),loll=spring(14,.53,.4);
  const dip=spring(12.5,.7,.5,1),swing=spring(12,.68,.4,1),cant=spring(12,.64,.46,.95),drop=spring(11.5,.74,.095,.95);
  // The pelvis carries most of the weight. It moves last and settles slowest.
  const sink=spring(8.4,.8,.11,.5),swayX=spring(7.4,.76,.06,.5),swayZ=spring(7.4,.76,.07,.5);
  const tilt=spring(8.2,.74,.13,.5),swivel=spring(7.8,.74,.17,.5);
  const springs=[tip,twist,roll,nod,shake,loll,dip,swing,cant,drop,sink,swayX,swayZ,tilt,swivel];
  // A jolt reaches each part of the body in turn.
  const pending=[];
  let awake=false,last=0,sag=0,manner=0,tempo=1;
  // Starting speed for a spring to reach roughly the given amplitude. Rounds
  // of a burst add less and less to a joint that is already thrown back.
  function push(s,amount){
    amount*=1-.6*clamp(s.x*Math.sign(amount)/s.max,0,1);
    s.v=clamp(s.v+amount*s.w*2.03,-s.max*s.w*2.1,s.max*s.w*2.1);
  }
  function kick(s,amount,wait=0){
    if(wait)pending.push({s,amount,wait:wait*vary(.3)/tempo});else push(s,amount);
  }
  function settle(){
    for(const s of springs)s.x=s.v=0;
    awake=false;sag=pending.length=0;
  }
  function advance(dt){
    const steps=Math.min(14,Math.max(1,Math.ceil(dt/.0085))),h=Math.min(dt,.12)/steps;
    let energy=pending.length;
    for(let i=0;i<steps;i++){
      for(let k=pending.length;k--;){
        const p=pending[k];
        if((p.wait-=h)<=0){push(p.s,p.amount);pending.splice(k,1)}
      }
      for(const s of springs){
        const w=tempo*(s.x*s.v<0?s.w*s.back:s.w);
        s.v-=h*(s.x*w*w+2*s.z*w*s.v);
        s.x=clamp(s.x+h*s.v,-s.max,s.max);
      }
    }
    for(const s of springs)energy=Math.max(energy,Math.abs(s.x),Math.abs(s.v)*.05);
    if(energy<.0006)settle();
  }

  const pivot=joints.Spine02.pos,turn=new Q(),angle=new V();
  // Rotate about a parent-space axis. Its length is the angle in radians.
  function rotation(x,y,z){
    const a=angle.set(x,y,z).length();
    return a<1e-6?turn.identity():turn.setFromAxisAngle(angle.divideScalar(a),a);
  }

  // ---- Surface --------------------------------------------------------------
  const skin=body.children.find(m=>m.isSkinnedMesh),bones=skin.skeleton.bones;
  const indexOf=name=>bones.indexOf(joints[name].bone);
  const chest=indexOf('Spine02'),skull=indexOf('Head');
  const limb=(name,from,to,radius,part,side,a=0,b=1)=>
    ({bone:indexOf(name),from:joints[from].bone,to:joints[to].bone,radius,part,side,a,b});
  const segments=[limb('Spine02','Hips','neck',.17,'torso',0)];
  for(const [side,s] of [['Left',-1],['Right',1]])segments.push(
    limb(side+'UpLeg',side+'UpLeg',side+'Leg',.082,'leg',s,.12,.94),
    limb(side+'Leg',side+'Leg',side+'Foot',.062,'leg',s,.06,.86),
    // Leave room for the elbow pads and gloves worn over the sleeve.
    limb(side+'Arm',side+'Arm',side+'ForeArm',.052,'arm',s,.16,.5),
    limb(side+'ForeArm',side+'ForeArm',side+'Hand',.043,'arm',s,.32,.7));
  // A hand carries its impulse into the forearm, a boot into the shin.
  // The impact marker stays on the corresponding sleeve or trouser leg.
  const regions=new Map(segments.map(segment=>[bones[segment.bone].name,segment]));
  for(const bone of bones){
    const name=bone.name,side=name.startsWith('Left')?'Left':'Right';
    if(/Hand|Index|Middle|Tip|Grip|Thumb/.test(name))regions.set(name,regions.get(side+'ForeArm'));
    if(/Toe|Foot/.test(name))regions.set(name,regions.get(side+'Leg'));
  }

  let marks=null,used=0,next=0,cloth=null,gear=null,cap=null,trunk=null;
  if(kind==='enemy'||kind==='ally'&&!wearer){
    const g=new T.BufferGeometry(),n=LIMIT*STRIDE;
    const add=(name,array,size)=>g.setAttribute(name,
      new T.BufferAttribute(array,size).setUsage(T.DynamicDrawUsage));
    add('position',new Float32Array(n*3),3);add('normal',new Float32Array(n*3),3);
    add('uv',new Float32Array(n*2),2);add('color',new Float32Array(n*4),4);
    add('skinIndex',new Uint8Array(n*4),4);add('skinWeight',new Float32Array(n*4),4);
    g.setDrawRange(0,0);
    marks=new T.SkinnedMesh(g,reactionMarks.material);
    // The caller already culls the whole actor against the view.
    marks.frustumCulled=false;marks.receiveShadow=true;marks.visible=false;marks.renderOrder=1;
    marks.boundingSphere=new T.Sphere(new V(0,.84,0),1.52);
    skin.add(marks);marks.bind(skin.skeleton,skin.bindMatrix);
  }
  // Equipment shares the character skeleton. Keep a compact list of the
  // triangles carried by this bone, so a mark cannot reach a neighbouring limb.
  function equipment(bone){
    const g=body.children.find(m=>m.isSkinnedMesh&&m!==skin).geometry,a=g.attributes;
    const index=[],source=g.index.array,open=reactionMarks.mask(g,bone,id=>id===bone);
    for(let i=0;i<source.length;i+=3)if(open[source[i]])index.push(source[i],source[i+1],source[i+2]);
    return {p:a.position.array,n:a.normal.array,index:new Uint16Array(index),bone,open:open.slice()};
  }
  function prepare(){
    const g=skin.geometry,a=g.attributes;
    cloth={p:a.position.array,n:new Float32Array(a.position.count*3),index:g.index.array,
      joint:a.skinIndex.array,weight:a.skinWeight.array};
    for(let i=0;i<a.position.count;i++){
      cloth.n[3*i]=a.normal.getX(i);cloth.n[3*i+1]=a.normal.getY(i);cloth.n[3*i+2]=a.normal.getZ(i);
    }
    gear=equipment(chest);cap=equipment(skull);
    trunk=reactionMarks.mask(g,'trunk',bone=>/Spine|Hips|Shoulder/.test(bones[bone].name));
    const joint=b=>new V().setFromMatrixPosition(place.copy(skin.skeleton.boneInverses[bones.indexOf(b)]).invert());
    for(const s of segments)if(s.side){
      const start=joint(s.from),axis=joint(s.to).sub(start),length=axis.lengthSq();
      s.mask=reactionMarks.mask(g,s.bone,(bone,x,y,z)=>{
        const t=((x-start.x)*axis.x+(y-start.y)*axis.y+(z-start.z)*axis.z)/length;
        return bone===s.bone&&t>s.a&&t<s.b;
      });
    }
    // Keep to the hood and headband, clear of the eyes and brow. The bind pose
    // of the imported mesh faces +Z, opposite to the posed actor.
    const at=joint(joints.Head.bone);
    for(let i=0;i<cap.open.length;i++){
      const x=Math.abs(cap.p[3*i]-at.x),y=cap.p[3*i+1]-at.y,z=cap.p[3*i+2]-at.z;
      if(z>.04&&y>.06&&(y<.2&&x<.094||y<.245&&x<.06))cap.open[i]=0;
    }
    // Exercise the search once per fighter behind the loading screen.
    origin.set(at.x,at.y-.4,at.z+1);course.set(0,0,-1);
    locate([[gear,gear.open],[cloth,trunk]]);
    reactionMarks.nearest(cloth,trunk,origin,course,found);
    stamp(.05,0,1);stamp(.05,2,1);
  }
  const origin=new V(),course=new V(),from=new V(),to=new V(),along=new V(),gap=new V();
  const place=new T.Matrix4(),across=new V(),upward=new V();
  const found={cost:Infinity,mesh:null,spot:new V(),face:new V()},{spot,face}=found;
  // Closest approach between the shot line and one posed bone.
  function pass(s){
    from.setFromMatrixPosition(s.from.matrixWorld);to.setFromMatrixPosition(s.to.matrixWorld);
    along.subVectors(to,from);gap.subVectors(origin,from);
    const a=along.lengthSq(),b=along.dot(course),c=gap.dot(along),d=gap.dot(course),k=a-b*b;
    const u=clamp(k>1e-6?(c-b*d)/k:.5,0,1),t=u*b-d;
    const miss=gap.addScaledVector(course,t).addScaledVector(along,-u).length();
    return miss<s.radius?t-Math.sqrt(s.radius**2-miss*miss):2+miss-s.radius;
  }
  function locate(layers){
    found.cost=Infinity;found.mesh=null;
    for(const [mesh,allow] of layers)reactionMarks.trace(mesh,allow,origin,course,found);
    if(!found.mesh)for(const [mesh,allow] of layers)reactionMarks.nearest(mesh,allow,origin,course,found);
    return found.mesh;
  }
  const sum=new Float32Array(bones.length),i2=p=>+(rnd()<p);
  // Clip a surface triangle to the square of the decal. Each corner keeps its
  // three barycentric weights and its two coordinates in the plane of the mark.
  function clip(poly,axis,sign){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=1-sign*a[axis],db=1-sign*b[axis];
      if(da>=0)out.push(a);
      if(da>=0!==db>=0){const t=da/(da-db);out.push(a.map((x,k)=>x+(b[k]-x)*t))}
    }
    return out;
  }
  function stamp(size,tile,tone){
    const slot=next++%LIMIT,g=marks.geometry,a=g.attributes,start=slot*STRIDE;
    let at=start;
    // Fibres catch on the weave, so tears run at any angle.
    across.set(0,1,0);if(Math.abs(face.y)>.8)across.set(1,0,0);
    across.cross(face).normalize().applyAxisAngle(face,rnd()*Math.PI*2);
    upward.crossVectors(face,across);
    const plane=new Float32Array(9);
    function vertex(mesh,ids,b0,b1,b2,u,v,lift,shade,alpha,fibre){
      let x=0,y=0,z=0,nx=0,ny=0,nz=0;
      const b=[b0,b1,b2];
      for(let k=0;k<3;k++){
        const i=3*ids[k],w=b[k];
        x+=w*mesh.p[i];y+=w*mesh.p[i+1];z+=w*mesh.p[i+2];
        nx+=w*mesh.n[i];ny+=w*mesh.n[i+1];nz+=w*mesh.n[i+2];
      }
      const l=1/Math.max(.0001,Math.hypot(nx,ny,nz));
      a.position.setXYZ(at,x+nx*l*lift,y+ny*l*lift,z+nz*l*lift);
      a.normal.setXYZ(at,nx*l,ny*l,nz*l);
      if(fibre)a.uv.setXY(at,.5,.5);
      else a.uv.setXY(at,(tile%2+.5+.44*u)/2,1-((tile>>1)+.5-.44*v)/2);
      a.color.setXYZW(at,shade,shade,shade,alpha);
      if(mesh.bone!==undefined){
        a.skinIndex.setXYZW(at,mesh.bone,0,0,0);a.skinWeight.setXYZW(at,1,0,0,0);
      }else{
        sum.fill(0);
        for(let k=0;k<3;k++)for(let j=4*ids[k];j<4*ids[k]+4;j++)sum[mesh.joint[j]]+=b[k]*mesh.weight[j];
        let total=0;
        for(let j=0;j<4;j++){
          let k=0;
          for(let i=1;i<sum.length;i++)if(sum[i]>sum[k])k=i;
          a.skinIndex.setComponent(at,j,k);a.skinWeight.setComponent(at,j,sum[k]);
          total+=sum[k];sum[k]=0;
        }
        for(let j=0;j<4;j++)a.skinWeight.setComponent(at,j,a.skinWeight.getComponent(at,j)/total);
      }
      at++;
    }
    const mesh=found.mesh,{p,index}=mesh,end=start+STRIDE-18;
    const count=reactionMarks.gather(mesh,found,across,upward,size);
    let seat=null;
    for(let q=0;q<count&&at<end;q++){
      const i=reactionMarks.list[q];
      for(let k=0;k<3;k++){
        const j=3*index[i+k],x=p[j]-spot.x,y=p[j+1]-spot.y,z=p[j+2]-spot.z;
        plane[3*k]=(x*across.x+y*across.y+z*across.z)/size;
        plane[3*k+1]=(x*upward.x+y*upward.y+z*upward.z)/size;
      }
      const ids=[index[i],index[i+1],index[i+2]];
      let poly=[[1,0,0,plane[0],plane[1]],[0,1,0,plane[3],plane[4]],[0,0,1,plane[6],plane[7]]];
      for(const axis of [3,4])for(const sign of [1,-1])if(poly.length)poly=clip(poly,axis,sign);
      for(let k=1;k<poly.length-1&&at<end;k++)
        for(const q of [poly[0],poly[k],poly[k+1]]){
          vertex(mesh,ids,q[0],q[1],q[2],q[3],q[4],.0022,tone,1,false);
          const r=q[3]*q[3]+q[4]*q[4];
          if(!seat||r<seat.r)seat={r,ids,b:q};
        }
    }
    // Three short pulled threads stand proud of the hole and move with it.
    if(seat&&tile<3)for(let k=0;k<3;k++){
      const first=at,turned=rnd()*Math.PI*2,l=size*(.3+.34*rnd()),w=.0021;
      const cs=Math.cos(turned),sn=Math.sin(turned),r=size*.24,shade=tone*(.62+.5*rnd());
      const {ids,b}=seat;
      for(let j=0;j<3;j++)vertex(mesh,ids,b[0],b[1],b[2],0,0,.003,shade,j===2?.5:.95,true);
      for(let j=0;j<3;j++){
        const out=j===2?r+l:r,side=j===2?0:(j?w:-w),rise=j===2?l*.55:0,i=first+j;
        const x=cs*out-sn*side,y=sn*out+cs*side,z=.003+rise;
        a.position.setXYZ(i,spot.x+across.x*x+upward.x*y+face.x*z,
          spot.y+across.y*x+upward.y*y+face.y*z-(j===2?l*.22:0),
          spot.z+across.z*x+upward.z*y+face.z*z);
      }
    }
    // Collapse the tail of a recycled slot rather than leave an older mark.
    for(;at<start+STRIDE;at++)a.position.setXYZ(at,0,0,0),a.color.setW(at,0);
    used=Math.min(LIMIT,next);
    g.setDrawRange(0,used*STRIDE);
    for(const attribute of Object.values(a)){
      attribute.addUpdateRange(start*attribute.itemSize,STRIDE*attribute.itemSize);
      attribute.needsUpdate=true;
    }
    marks.visible=true;
  }
  function mark(part){
    // Undo the posed bone to bring the shot line back into the bind pose.
    const bone=part.bone;
    place.multiplyMatrices(bones[bone].matrixWorld,skin.skeleton.boneInverses[bone]).invert();
    origin.applyMatrix4(place);course.transformDirection(place);
    if(part.part==='head'){
      if(locate([[cap,cap.open]]))stamp(.044*vary(.12),2,.96);
    }else if(part.part==='torso'){
      if(locate([[gear,gear.open],[cloth,trunk]]))
        found.mesh===gear?stamp(.061*vary(.16),2,1):stamp(.084*vary(.16),i2(.5),.95);
    }else if(locate([[cloth,part.mask]])){
      const bare=part.radius<.05;
      stamp((bare?.04:part.part==='arm'?.059:.074)*vary(.14),bare?3:i2(.5),.95);
    }
  }

  // ---- Collapse -------------------------------------------------------------
  // The fall solver owns the trunk, limbs and weapon, and starts them off as
  // one rigid push. Lay the blow itself over its pose until the hips drop: the
  // chest turns about the wound with the arms and rifle, and the head trails
  // it. Runs as the matrices of the body are refreshed, for any render pass,
  // and always works from the solver's own pose.
  const {Spine02:spineJoint,neck:neckJoint,Head:skullJoint}=joints;
  const live=[spineJoint.bone.quaternion,neckJoint.bone.quaternion,skullJoint.bone.quaternion,frame.quaternion];
  const bare=live.map(()=>new Q()),wrote=new Q(),partial=new Q(),axes=new Q(),neckQ=new Q(),undo=new Q();
  let fallen=null,clock=0,struck=0,stood=1;
  const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  // Turn a bone by a rotation given in the axes its joint is posed in.
  function bend(joint,q,parent){
    axes.copy(joint.inverseParent);if(parent)axes.multiply(undo.copy(parent).invert());
    joint.bone.quaternion.premultiply(undo.copy(axes).invert().premultiply(q).premultiply(axes));
  }
  function overlay(){
    const s=fallen,now=s.time||0;
    if(!(s.death>0))return;
    // The pose is only rewritten once a frame. Lift the last blow off it first.
    if(live[0].equals(wrote))live.forEach((q,k)=>q.copy(bare[k]));else live.forEach((q,k)=>bare[k].copy(q));
    if(now>clock){advance(now-clock);clock=now}
    // Fade out well before the arms, head or weapon come near the floor.
    const keep=ease(.56,.9,body.position.y/stood)*(1-ease(.3,.52,now-struck));
    rotation(tip.x*keep,twist.x*keep,roll.x*keep);
    frame.quaternion.premultiply(turn);bend(spineJoint,turn);
    frame.position.copy(pivot).applyQuaternion(frame.quaternion).negate().add(pivot);
    neckQ.copy(neckJoint.inverseParent).invert().multiply(live[1]).multiply(undo.copy(neckJoint.rotation).invert());
    rotation(nod.x*keep,shake.x*keep,loll.x*keep);
    bend(neckJoint,partial.identity().slerp(turn,.45));bend(skullJoint,partial.identity().slerp(turn,.55),neckQ);
    wrote.copy(live[0]);
    if(now-struck>.52){fallen=null;settle()}
  }
  const refresh=body.updateMatrixWorld;
  body.updateMatrixWorld=function(force){
    if(fallen)overlay();
    refresh.call(this,force);
  };

  // ---- Interface ------------------------------------------------------------
  function reset(){
    settle();last=0;used=next=0;fallen=null;
    if(marks){marks.visible=false;marks.geometry.setDrawRange(0,0)}
  }
  // Unpack while loading, so the first shot of a fight costs no more than the rest.
  if(marks){prepare();reset()}
  function hit(s,contact){
    const cs=Math.cos(s.yaw||0),sn=Math.sin(s.yaw||0);
    let ix=contact?.dx??(s.impactX||0),iz=contact?.dz??(s.impactZ||0);
    const size=Math.hypot(ix,iz);
    if(size<.001){ix=sn;iz=cs}else{ix/=size;iz/=size}
    // The actor faces -Z. Turn the direction and hit point into its space.
    const dx=ix*cs-iz*sn,dz=ix*sn+iz*cs;
    const known=Number.isFinite(s.strikeX)&&Number.isFinite(s.strikeZ);
    const wx=known?s.strikeX-s.x:-ix*.25,wz=known?s.strikeZ-s.z:-iz*.25;
    const x=clamp(wx*cs-wz*sn,-.85,.85),z=clamp(wx*sn+wz*cs,-.85,.85);
    const y=Number.isFinite(s.strikeY)?s.strikeY:s.headHit?1.62:1.2;

    // Match the last posed skeleton instead of an upright collision cylinder.
    if(contact)course.set(contact.dx*cs-contact.dz*sn,contact.dy,contact.dx*sn+contact.dz*cs).normalize();
    else course.set(dx,0,dz);
    origin.set(x,y,z).addScaledVector(course,-.45).applyMatrix4(root.matrixWorld);
    course.transformDirection(root.matrixWorld);
    let part=segments[0],closest=Infinity;
    if(s.headHit)part={bone:skull,part:'head',side:0};
    else if(contact)part=regions.get(contact.bone)||part;
    else for(const candidate of segments){
      const t=pass(candidate);
      if(t<closest){closest=t;part=candidate}
    }
    if(marks)mark(part);

    const lethal=s.hp<=0,force=(lethal?1.65:1)*vary(.14)*(s.bound?.45:1);
    const h=y-(body.position.y+pivot.y),front=clamp(.25+2.5*dz,-1,1);
    const side=part.side||(Math.abs(x)>.035?Math.sign(x):rnd()<.5?-1:1);
    // Fold, spin or stagger. No fighter answers two rounds running the same way.
    manner=(manner+1+Math.floor(rnd()*2))%3;
    const lean=[1.35,.65,.72][manner]*vary(.12),spin=[.65,1.55,.72][manner]*vary(.12),give=[.75,.8,1.5][manner]*vary(.12);
    const drift=rnd()*2-1,stray=rnd()*2-1;tempo=vary(.13);
    // Scenery within reach leaves less room to move, least of all along the shot.
    const clear=(away,r)=>typeof plan!=='object'||!plan?.fits||plan.fits((s.x||0)+ix*away,(s.z||0)+iz*away,(s.y||0)+1.15,r,.4);
    const f=force*(clear(0,.37)?1:.6),through=f*(clear(.36,.1)?1:.4);
    if(lethal){
      // The solver inherits the live pose. Only the new blow is laid over it.
      settle();fallen=s;clock=struck=s.time||0;stood=Math.max(.3,body.position.y);
    }
    awake=true;last=s.time||0;
    if(part.part==='head'){
      // The head snaps along the shot. The shoulders, then the knees, follow.
      kick(nod,.4*dz*f);kick(loll,(-.34*dx+.12*drift)*f);kick(shake,(-x*2.1*dz+.13*side+.16*stray)*f);
      kick(tip,.15*dz*lean*through,.045);kick(roll,-.14*dx*lean*through,.05);kick(twist,.09*side*spin*f,.055);
      kick(dip,-.23*f,.05);kick(cant,.13*side*f,.06);kick(drop,.035*f,.06);
      kick(swayX,(.02*dx+.014*drift)*give*through,.08);kick(swayZ,.024*dz*give*through,.08);
      kick(sink,.034*give*f,.1);kick(swivel,.05*side*spin*f,.09);
    }else if(part.part==='torso'){
      const high=clamp(h/.34,0,1),low=1-high,turned=clamp(z*dx-x*dz,-.2,.2)*1.75;
      // Torque about the waist: high shots tip, off-centre shots twist, and a
      // shot to the stomach folds the chest over it.
      kick(tip,(high*dz>0?through:f)*.25*high*dz*lean);kick(tip,-.25*low*front*lean*f,.02);
      kick(twist,(turned+.05*side)*spin*f);
      kick(roll,(-(.09+.17*high)*dx+.06*drift)*lean*through);
      // Inertia leaves the head behind. The neck whips it back a beat later.
      kick(nod,(-.24*high*dz-.1*low)*lean*f,.018);kick(loll,.17*dx*f,.018);kick(shake,(x*.75*dz-.4*turned+.13*stray)*f,.018);
      kick(nod,(.13*high*dz-.12*low)*f,.15);
      kick(dip,(-.2-.11*low)*f,.022);kick(swing,(-.9*x*dz-.13*dx+.06*stray)*spin*f,.022);
      kick(cant,-.16*side*spin*f,.03);kick(drop,(.03+.02*low)*f,.03);
      // The hips ride back under the blow and the knees take up the load.
      kick(swayX,(.036*dx+.016*drift)*give*through,.045);kick(swayZ,(.03*high+.05*low)*dz*give*through,.045);
      kick(swivel,(.4*turned+.02*side)*spin*f,.06);kick(tilt,(-.05*dx-.03*drift)*give*f,.06);
      kick(sink,(.024+.034*low)*give*f,.085);
    }else if(part.part==='arm'){
      // The struck arm is thrown back. Losing the support hand drops the
      // muzzle, while the firing hand rolls the weapon off the shoulder.
      const support=part.side<0;
      kick(twist,-part.side*(.19*dz+.04)*spin*f);kick(roll,(-.12*dx-.08*part.side)*lean*f);
      kick(dip,(support?-.25:-.17)*f,.012);kick(swing,(support?.09:-.13)*spin*f,.012);
      kick(cant,(support?.19:-.33)*f,.016);kick(drop,(support?.05:.036)*f,.02);
      // The chin drops towards the hurt side after the shoulder has gone.
      kick(tip,-.075*lean*f,.075);kick(nod,(-.13+.06*stray)*f,.07);kick(shake,(-part.side*.17+.1*drift)*f,.08);kick(loll,-part.side*.08*f,.09);
      kick(swivel,-part.side*.075*dz*spin*f,.06);kick(swayX,(.014*dx-.016*part.side+.012*drift)*give*f,.08);
      kick(swayZ,.022*dz*give*through,.07);kick(sink,.02*give*f,.11);
    }else{
      // The knee gives and that hip drops. The trunk stoops after it, then
      // the weight goes over to the good leg. The aim spills low.
      const standing=1-.6*(s.crouch||0),shin=part.radius<.07,k=f*standing;
      kick(sink,(shin?.056:.075)*give*k);kick(tilt,-part.side*(shin?.075:.095)*k);
      kick(swivel,-part.side*(shin?.12:.08)*dz*spin*k);
      kick(swayX,part.side*.022*k);kick(swayX,-part.side*.045*give*k,.17);kick(swayZ,(shin?-.018:.022)*dz*k,.03);
      kick(tip,-(.17+.05*dz)*lean*f,.05);kick(roll,-part.side*.15*k,.06);kick(twist,-part.side*.12*dz*spin*f,.055);
      kick(nod,-.1*f,.08);kick(nod,.09*f,.24);kick(loll,(part.side*.12+.07*drift)*f,.09);kick(shake,(.1*stray-.05*part.side)*f,.08);
      kick(dip,-.19*f,.07);kick(swing,-part.side*.07*spin*f,.07);kick(drop,.036*f,.08);
    }
    // All tone goes at once, so the chin follows the shoulders down.
    if(lethal){kick(nod,-.2*f,.13);kick(loll,.12*side*f,.15)}
    return part;
  }
  function pose(s,dt){
    if(!awake)return;
    // No poses are computed off screen. Do not replay a stale flinch later.
    if((s.time||0)-last>1.4&&s.hp>0){settle();return}
    if(dt>0)advance(dt);
    if(!awake)return;
    // Weight shifts over planted boots. A captive or a passenger is held.
    const free=kind==='hostage'||s.bound||s.board||s.seated||s.air>0?0:1-.55*(s.crouch||0);
    const x=swayX.x*free,z=swayZ.x*free,lean=tilt.x*free;
    body.position.x+=x;body.position.z+=z;
    body.quaternion.premultiply(rotation(0,swivel.x*free,lean));
    // Bend the knees far enough for both boots to stay on the ground.
    sag=(Math.max(0,sink.x)+.12*Math.abs(lean)+1.6*(x*x+z*z)+.1*Math.hypot(x,z))*(free||.4);
    // Leave part of the tilt out of the spine, as a living trunk would.
    rotation(tip.x,twist.x-.35*swivel.x*free,roll.x-.45*lean);
    // The sights come back on target while the trunk is still unsettled.
    const steady=ease(.13,.31,(s.time||0)-last);
    if(steady)rifle.quaternion.premultiply(partial.identity().slerp(turn,steady).invert()
      .premultiply(axes.copy(frame.quaternion).invert()).multiply(frame.quaternion));
    frame.quaternion.premultiply(turn);
    frame.position.copy(pivot).applyQuaternion(frame.quaternion).negate().add(pivot);
    head.quaternion.premultiply(rotation(nod.x,shake.x,loll.x));
    rifle.quaternion.multiply(rotation(dip.x,swing.x,cant.x));
    rifle.position.x+=.05*swing.x;
    rifle.position.y-=drop.x;
    rifle.position.z+=.3*Math.abs(drop.x);
  }
  // Optional: metres to take off the pelvis height before the leg IK.
  return {reset,hit,pose,get sag(){return sag}};
}
