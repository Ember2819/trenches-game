// Dimensions in mm, downrange along -Z. Both views use the same limb
// stations and the same string track, offset 12 mm from its axle.
const bowForm=(()=>{
  const T=THREE,V=T.Vector3,{sin,cos,PI}=Math;
  const BRACE=169,NOCK=40,PULL=387,nock=d=>BRACE+PULL*d;
  const stocks=[
    [22,-12,1,-44],[66,-21,5,-56],[115,-25,3,-62],[171,-21,-6,-69],
    [218,1,-9,-85],[267,0,-19,-111],[308,0,-42,-135],[335,0,-77,-137]
  ];
  // Two continuous rails with diagonal webs. Leave the arrow window
  // open on the left, and take the bottom rail round the palm swell.
  function frame(beam){
    for(const s of [-1,1]){
      const rows=stocks.map(([y,x,a,b],i)=>[s*y,s<0?0:-x,s<0&&i<3?4:a,s<0&&i<3?-41:b]);
      for(let i=s>0?1:3;i<rows.length;i++){
        const [y,x,a,b]=rows[i-1],[Y,X,A,B]=rows[i],w=s>0&&i<4?14:22;
        beam(x,y,a,X,Y,A,w,13);beam(x,y,b,X,Y,B,w,13);
        beam(x,y,i%2?a:b,X,Y,i%2?B:A,w-3,9);
        if(i===5||i===2||i===7)beam(X,Y,A,X,Y,B,w,12);
      }
    }
  }
  const axle=(s,d)=>[s*(380-34*d*d),109+4*d];
  // Solve for the wrapped length paid out as the tangent walks round
  // the eccentric. Precompute the motion, once per limb.
  function track(s,d,a){
    const [y,z]=axle(s,d),Y=y+12*s*cos(a),Z=z+12*sin(a),dy=s*(Y-NOCK)-7,dz=nock(d)-Z;
    const len=Math.sqrt(dy*dy+dz*dz-3600),phi=Math.atan2(dz,dy)-Math.atan2(60,len);
    return {y,z,Y,Z,phi,len,paid:len-60*(phi+a)};
  }
  const table=[1,-1].map(s=>{
    const initial=track(s,0,0).paid;
    return Array.from({length:65},(_,i)=>{
      let a=0,b=5;
      for(let j=0;j<24;j++){
        const mid=(a+b)/2;
        if(track(s,i/64,mid).paid>initial)a=mid;else b=mid;
      }
      return a;
    });
  });
  function cam(s,d){
    const u=64*d,i=Math.min(63,Math.floor(u)),t=table[+(s<0)],a=t[i]+(u-i)*(t[i+1]-t[i]);
    const p=track(s,d,a);
    p.angle=s*a;p.tip=new V(0,p.Y+s*60*sin(p.phi),p.Z+60*cos(p.phi));
    return p;
  }
  const peepHeight=73/cos(cam(1,1).phi);
  const paint=new T.MeshPhongMaterial({vertexColors:true,specular:0x555652,shininess:33,side:T.DoubleSide});
  const wheels=[];
  function wheel(fine){
    if(wheels[+fine])return wheels[+fine];
    const shape=new T.Shape(),arc=PI/3;
    shape.absarc(0,0,60,0,2*PI);
    for(let i=0;i<6;i++){
      const a=i*arc,path=new T.Path();
      path.absarc(0,0,52,a+.06,a+arc-.06,false);
      path.absarc(0,0,24,a+arc-.16,a+.16,true);path.closePath();shape.holes.push(path);
    }
    const g=new T.ExtrudeGeometry(shape,{depth:6,steps:1,curveSegments:fine?14:5,bevelEnabled:fine,bevelSegments:1,bevelSize:.85,bevelThickness:.7});
    g.translate(0,0,-3).rotateY(PI/2);
    const pos=g.attributes.position,c=[],col=new T.Color();
    for(let i=0;i<pos.count;i++){
      const r=Math.hypot(pos.getY(i),pos.getZ(i)),x=Math.abs(pos.getX(i));
      col.setHex(x<3.4?0x1c1e21:r>57?0x555a59:r>20?0x323739:0x484846);c.push(col.r,col.g,col.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    return wheels[+fine]=g;
  }
  function rig(fine){
    const root=new T.Group(),cams=[1,-1].map(s=>{
      const wheelMesh=new T.Mesh(wheel(fine),paint);
      root.add(wheelMesh);wheelMesh.name=s>0?'Top cam':'Bottom cam';return wheelMesh;
    });
    // A single streaming buffer for the four leaf springs, axles, string,
    // served ends and the two cables crossing behind the roller guide.
    const g=new T.BufferGeometry(),mesh=new T.Mesh(g,paint),index=[],colors=[],col=new T.Color();
    mesh.name='Split limbs and harness';mesh.frustumCulled=false;root.add(mesh);
    const points=new Float32Array(3600),normals=new Float32Array(3600);
    for(const [k,v] of [['position',points],['normal',normals]])g.setAttribute(k,new T.BufferAttribute(v,3).setUsage(T.DynamicDrawUsage));
    const axis=new V(),u=new V(),v=new V(),n=new V(),p=new V(),zAxis=new V(0,0,1),xAxis=new V(1,0,0);
    let cursor,prev=-1,dropped=-1,built=false;
    function span(a,b,r,c,h=r,count=fine?7:4){
      axis.subVectors(b,a).normalize();u.crossVectors(axis,Math.abs(axis.x)>.9?zAxis:xAxis).normalize();v.crossVectors(axis,u);
      const start=cursor;
      if(!built)col.setHex(c);
      for(let j=0;j<count;j++){
        const theta=(j+.5)*PI*2/count,cs=cos(theta),sn=sin(theta);
        n.copy(u).multiplyScalar(cs/r).addScaledVector(v,sn/h).normalize();
        for(const end of [a,b]){
          p.copy(end).addScaledVector(u,r*cs).addScaledVector(v,h*sn);
          p.toArray(points,3*cursor);n.toArray(normals,3*cursor++);
          if(!built)colors.push(col.r,col.g,col.b);
        }
        if(!built){
          const k=start+2*j,next=start+2*((j+1)%count);
          index.push(k,next,k+1,next,next+1,k+1);
        }
      }
    }
    const eye=new V(),tail=new V(),pins=[],poles=[];
    function pose(d,drop=0){
      if(d===prev&&drop===dropped)return;
      dropped=drop;
      prev=d;cursor=0;tail.set(0,NOCK,nock(d));
      for(const s of [1,-1]){
        const k=+(s<0),c=cam(s,d),m=cams[k],a=c.angle;
        m.position.set(0,c.Y,c.Z);m.rotation.x=a;
        const knot=new V(0,NOCK+7*s,tail.z);
        if(s>0){
          // The peep stays a fixed distance up the serving. The strands
          // separate round its rim, leaving the aperture unobstructed.
          const dir=c.tip.clone().sub(knot).normalize();
          eye.copy(knot).addScaledVector(dir,peepHeight);
          span(knot,eye.clone().addScaledVector(dir,-22),1.4,0x332f28);
          span(eye.clone().addScaledVector(dir,22),c.tip,1.05,0x9b9277);
          for(const side of [-1,1]){
            const mid=eye.clone();mid.x=side*12;
            for(const h of [-1,1]){
              const turn=new V(side*9,eye.y+h*9.3,eye.z);
              span(eye.clone().addScaledVector(dir,h*22),turn,1.1,0x272827);
              span(turn,mid,1.1,0x272827);
            }
          }
        }else span(knot,c.tip,1.1,0x9b9277);
        span(tail,knot,1.55,0x222124);span(knot,new V(0,NOCK,tail.z+19),1.48,0x9c542a);
        span(new V(-30,c.y,c.z),new V(30,c.y,c.z),6.2,0x736e5e);
        for(const side of [-1,1]){
          const x=side*20;
          let last=new V(x,s*338,-101);
          for(let j=1;j<=6;j++){
            const t=j/6,to=new V(x,s*(338+(42-34*d*d)*t+(24+8*d)*sin(t*PI)),-101+(c.z+101)*t);
            span(last,to,9,0x2d3030,12,4);last=to;
          }
          span(new V(x,s*346,-86),new V(x,s*346,-84),11,0x666664);
          span(new V(x,c.y,c.z),new V(x+side*7,c.y,c.z),10,0x494c4b);
        }
        const lug=new V(7*s,c.Y+42*s*cos(a*s+PI/6),c.Z+42*sin(a*s+PI/6));
        span(new V(0,lug.y,lug.z),lug,4.4,0xb2874e);
        pins[k]=lug;poles[k]=new V(8*s,c.y,c.z);
      }
      for(let i=0;i<2;i++){
        const roll=new V(35+6*i,46,96+i*10),tone=i?0x75746c:0x383a36;
        span(pins[i],roll,1.42,tone);span(roll,poles[1-i],1.42,tone);
      }
      if(!fine){
        const edge=a=>new V(eye.x+12*cos(a),eye.y+12*sin(a),eye.z);
        for(let j=0;j<10;j++)span(edge(j*PI/5),edge((j+1)*PI/5),2.2,0x252626);
        const hinge=new V(0,25,16);
        span(new V(22,25,16),hinge,4,0x363833);
        for(const s of [-1,1])span(hinge,new V(s*8,25+19*cos(drop),16+19*sin(drop)),3,0x242526);
      }
      if(!built){
        g.setIndex(index);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        for(const k of ['position','normal'])g.attributes[k].count=cursor;
        built=true;
      }
      g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;
    }
    pose(0);return {root,cams,mesh,pose,eye,tail};
  }
  // Grip the shaft below the lower clip, slide it clear of the hood,
  // turn the point forward, lay it on the launcher and snap it home.
  // Pull from the last occupied clip. The remaining bundles ride on
  // the belt and replace a depleted row on the return stroke.
  const stock=(rounds,t)=>!rounds?0:archery()?t>=.38&&t<1.02?3:4:
    t<.38?1+(rounds-1)%4:t<1.02?(rounds-1)%4:Math.min(rounds-1,(rounds+2)%4+1);
  function feed(t,d,rounds,p,q){
    // Draw the head down out of the hood, clear the rollers to the
    // right, then sweep the shaft behind the string and into the window.
    const u=(a,b)=>smoothStep(t,a,b),lift=u(.38,.47),back=u(.455,.593),sweep=u(.55,.755),tip=u(.63,.82);
    const pick=-108+30*stock(rounds,0),over=u(.586,.748),lay=u(.715,.825),seat=u(.807,.868);
    const a=sweep*PI/2,b=tip*PI/2;
    q.setFromUnitVectors(new V(0,0,-1),new V(-sin(a)*cos(b),cos(a),-sin(a)*sin(b)));
    p.set(91+119*u(.451,.535)-310*over+100*seat,
      -383-94*lift+536*u(.51,.725)-19*seat,
      pick+(325-pick)*back-189*lay+33*u(.847,.927)+PULL*d);
    return !!rounds&&t>=.38;
  }
  const rest=t=>-1.45*(1-smoothStep(t,.74,.87))*smoothStep(t,0,.035);
  // Both views take the same hold at the throat of the nock.
  const along=new V(),rear=new V();
  function carry(arrow,target){
    along.set(0,0,-1).applyQuaternion(arrow);
    target.setFromAxisAngle(rear.set(0,0,1),PI/2);
    return along;
  }
  return {rig,cam,frame,nock,feed,carry,stock,rest,BRACE,NOCK,PULL};
})();
