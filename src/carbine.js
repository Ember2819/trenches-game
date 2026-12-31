// Service carbine details in the view model's local art space. Bake all
// small parts into one indexed surface per moving object at load time.
function dressCarbine(gun,mag,cartridge,patina,bolt) {
  const T=THREE,{PI,sin,cos}=Math,turn=2*PI;
  const metal=kitFinish(new T.MeshPhongMaterial({map:patina,vertexColors:true,
    specular:0x4a4e50,shininess:28,bumpMap:patina,bumpScale:.09}),.46);
  let pos=[],uv=[],colors=[],idx=[],seams=[];
  const tint=new T.Color();
  function emit(parent,material=metal){
    const g=new T.BufferGeometry();
    for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    g.setIndex(idx);g.computeVertexNormals();
    // Turned parts carry a second column of vertices where the finish wraps.
    // Share one normal across it so the join never shows as a facet.
    const n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
    for(const [i,j] of seams){
      a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize();
      n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z);
    }
    parent.add(new T.Mesh(g,material));
    pos=[];uv=[];colors=[];idx=[];seams=[];
  }
  function point(x,y,z,c,l=1,u=(z+.46*x-y*.22)/141,v=(y+.53*x+.24*z)/146){
    tint.set(c);colors.push(l*tint.r,l*tint.g,l*tint.b);
    uv.push(u,v);pos.push(x,y,z);
  }
  function face(a,b,c,d,ink,lum=1){
    const i=pos.length/3;
    // Project along the axis closest to the face, never across it.
    const X=c[0]-a[0],Y=c[1]-a[1],Z=c[2]-a[2],P=d[0]-b[0],Q=d[1]-b[1],R=d[2]-b[2];
    const nx=Math.abs(Y*R-Z*Q),ny=Math.abs(Z*P-X*R),nz=Math.abs(X*Q-Y*P);
    for(const p of [a,b,c,d]){
      const [x,y,z]=p,u=nz>nx&&nz>ny?x:z,v=ny>nx&&ny>=nz?x:y;
      point(...p,ink,lum,(u+a[0])/141,(v+.4*a[2])/141);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // A tapered, chamfered ridge oriented along Z, repeated around the camera-facing shell.
  function rib(x,y,z,w,h,d,c,rotation=0,bevel=0,dy=0){
    const a=cos(rotation),b=sin(rotation),r=Math.min(bevel,w*.35,h*.95);
    const p=(u,v,t)=>[a*(x+u)-b*(y+v+dy*t/d),b*(x+u)+a*(y+v+dy*t/d),z+t];
    const X=w/2,Y=h/2,Z=d/2;
    const shape=[[-X,-Y],[X,-Y],[X,Y-r]];
    if(r)shape.push([X-r,Y],[r-X,Y]);
    shape.push([-X,Y-r]);
    for(let j=0;j<shape.length;j++){
      const s=shape[j],e=shape[(j+1)%shape.length];
      const lip=r&&(j===2||j===4);
      face(p(...s,-Z),p(...e,-Z),p(...e,Z),p(...s,Z),c,lip&&c!==polymer?1.55:j===0?.51:1);
    }
    for(const s of [-1,1]){
      const i=pos.length/3;
      for(const [x,y] of shape)point(...p(x*s,y,s*Z),c,.82);
      for(let j=2;j<shape.length;j++)idx.push(i,i+j-1,i+j);
    }
  }
  function ring(x,y,z,r,h,c,n=18,axis=2,top=r){
    // Unroll the finish around the part, with whole repeats at the seam.
    const i=pos.length/3,m=n+1,wrap=Math.max(1,Math.round(turn*Math.max(r,top)/141));
    for(let k=0;k<2;k++){
      const rad=k?top:r,t=(k-.5)*h;
      for(let j=0;j<=n;j++){
        const a=j%n*turn/n,u=cos(a)*rad,v=sin(a)*rad;
        point(...(axis===2?[x+u,y+v,z+t]:axis===0?[x+t,y+u,z+v]:[x+v,y+t,z+u]),c,1,
          j/n*wrap+z*.013,(t+x+y+z)/141);
        if(k||j===n)continue;
        const l=i+j,q=l+1;
        idx.push(l,q,l+m,q,q+m,l+m);
      }
      seams.push([i+k*m,i+k*m+n]);
    }
    // Hard cap rims keep the flat pin ends out of the cylindrical normals.
    for(let k=0;k<2;k++){
      const base=pos.length/3;
      for(let j=0;j<n;j++){
        const a=3*(i+k*m+j);
        point(pos[a],pos[a+1],pos[a+2],c,1,.5+j%2*.02,.5+j*.004);
      }
      for(let j=2;j<n;j++)idx.push(base,base+j-k,base+j-1+k);
    }
  }
  const charcoal=0x303334,steel=0x3f4343,edge=0x656764,deep=0x131313,phosphate=0x4a4b45,polymer=0x2e2e2b;
  // Slotted alloy fore-end. The dark inner tube is visible between the ribs.
  ring(0,-1,-265,11,164,deep);
  for(const s of [-337,-194]){
    ring(0,-1,s,23.9,9,charcoal,24);
    ring(0,-1,s-3.9,24.3,1,steel,24);
    ring(0,-1,s+3.9,24.3,1,steel,24);
  }
  const covered=[0,11,0,4];
  for(let i=0;i<4;i++){
    const az=i*PI/2;
    rib(0,17,-265,25,5,146,charcoal,az,1.25);
    rib(0,20,-265,15,5,146,deep,az,1);
    for(let j=covered[i];j<14;j++){
      const z=-200-j*10;
      rib(0,24,z,21,5.5,6.16,steel,az,1.77);
    }
    for(let j=0;j<8;j++)rib(0,16,-202-j*18,9,6,5.1,charcoal,az+PI*.25,1.4);
    for(const j of [-327,-265,-206]){
      if(j>-195-10*covered[i])continue;
      const x=-27*sin(az),y=27*cos(az);
      ring(x,y,j,3.1,.9,deep,10,i%2?0:1);
    }
  }
  // Ribbed rail protectors sit flush under the glove, ending short of
  // the remote cable and the side-mounted light.
  for(const side of [-1,1]){
    const count=covered[side<0?1:3];
    rib(0,23,-195-count*5,21,4,count*10,deep,-side*PI/2,1);
    const section=(z,r,t)=>{
      const a=t*.18;
      return [side*r*cos(a),r*sin(a),z];
    };
    const rows=[[-195,23.6],[-196.6,27.4]];
    for(let j=0;j<count;j++){
      const z=-200-10*j;
      rows.push([z+1.9,27.4],[z+1,28.6],[z-1,28.6],[z-1.9,27.4]);
    }
    rows.push([-193.4-10*count,27.4],[-195-10*count,23.6]);
    for(let i=1;i<rows.length;i++){
      const [z,r]=rows[i-1],[Z,R]=rows[i];
      for(let k=-3;k<3;k++){
        const a=k+(side>0?1:0),b=a-side;
        face(section(z,r,a),section(z,r,b),section(Z,R,b),section(Z,R,a),0x383a39,R>r?1.35:R<r?.64:1);
      }
      for(const a of [-3,3]){
        const b=a-Math.sign(a)*.35;
        const inner=21.7;
        const u=section(z,r,a),v=section(Z,R,a),w=section(Z,inner,b),t=section(z,inner,b);
        face(u,a*side>0?v:t,w,a*side>0?t:v,polymer,.77);
      }
    }
  }
  // Short fluted tip. The offset follows the bore in the imported artwork.
  for(const [z,r,h,c] of [[-400,8.1,23,charcoal],[-419,6.9,18,steel],[-451,8.4,51,charcoal],
      [-482,7.7,13,steel],[-491,9.8,6,charcoal],
      [-496,11.8,4,steel],[-501,11,8,charcoal],[-516,5,30,deep],[-531,11.7,8,charcoal],
      [-530,12,1,steel],[-534.5,11.9,1,steel],[-535.2,7.3,.9,deep]])
    ring(0,-1.8,z,r,h,c);
  for(let j=0;j<6;j++){
    const a=j*turn/6;
    rib(-1.8*sin(a),9.4-1.8*cos(a),-516,6.72,4.1,23,charcoal,a,1.02);
  }
  // Spring-loaded slip ring: a tapered body with fine rolled threads and a
  // rear lip that has lost its finish to years of stripping the guards.
  ring(0,-1.6,-182.6,22.5,12.2,charcoal,40,2,23.6);
  for(let j=0;j<7;j++)ring(0,-1.6,-178.3-j*1.55,24.2-j*.17,.72,j%3?steel:0x464a4a,40);
  ring(0,-1.6,-176.9,24.7,.9,0x4d4f4d,40);
  ring(0,-1.6,-176.35,24.45,.28,0x8b8880,40);
  // Hammer and trigger pins show on both flanks. The takedown pins belong to
  // the mesh and only gain their recessed centres here.
  for(const [y,z,l,r] of [[-33,-64,9.17,9.6],[-42,-53,9.15,9.61]])for(const [s,x] of [[-1,l],[1,r]]){
    ring(s*(x+.1),y,z,2.75,.4,deep,16,0);
    ring(s*(x+.2),y,z,2.3,.7,steel,16,0);
    ring(s*(x+.3),y,z,1.3,.7,deep,12,0);
    ring(s*(x+.34),y,z,.8,.74,edge,10,0);
  }
  for(const [y,z,l,r] of [[-23.5,-166,13.52,13.45],[-12.8,-1.6,12.98,13.78]])
    for(const [s,x] of [[-1,l],[1,r]])ring(s*x,y,z,1.35,.3,deep,12,0);
  // Both buttons have concentric grooves, with the finish rubbed smooth
  // at their crests. The forward assist sits at a slight angle to the stock.
  function thumbPad(center,limit,count,place){
    const segments=limit?20:16;
    let previous=-1;
    function row(r,height,paint,gloss=0){
      const start=pos.length/3;
      for(let j=0;j<segments;j++){
        const a=turn*j/segments,u=cos(a),v=sin(a);
        let d=r;
        if(limit){
          const edge=(Math.pow(u/6.9,4)+Math.pow(v/4.37,4))**-.25;
          // Run out the circles into the straight sides of the button.
          d-=Math.max(0,(r-3)/3.9)*(6.9-edge);
        }
        const x=d*u,y=d*v;
        point(...place(x,y,height),paint,.94+gloss*(.64+.27*sin(j*3.8+r)),(18+x)/131,(29+y)/131);
      }
      for(let j=0;j<segments;j++){
        const q=(j+1)%segments;
        if(previous<0){if(j>0&&q)idx.push(start,start+j,start+q)}
        else idx.push(previous+j,start+j,previous+q,previous+q,start+j,start+q);
      }
      previous=start;
    }
    row(center,.19,charcoal);
    const step=(6.9-center)/count;
    for(let i=0;i<count;i++){
      const r=center+i*step;
      row(r+.46*step,.52-i*.009,i+1===count?0x575958:0x434746,.47);
      row(r+step,.09,0x212328);
    }
    row(6.9,-.14,charcoal);
  }
  thumbPad(1.34,true,5,(u,v,h)=>[14.16+h,-35.47+u,-89.41+v]);
  thumbPad(1.12,false,6,(u,v,h)=>[28.01+u*.9907+h*.1361,.176+v,9.753-u*.1361+h*.9907]);
  // Both ends of the selector spindle line up with the moving lever.
  ring(-11.5,-36,-39,5.9,5,charcoal,24,0);
  ring(-9.4,-36,-39,7.1,.9,deep,24,0);
  ring(9.7,-36,-39,5.7,.8,deep,20,0);

  for(let i=0;i<6;i++)rib(-2,17,-98+i*1.3,9.8,1.7,.73,steel,PI*.5);
  // Rolled hinge barrels on the lowered dust cover. The central knuckle
  // and the latch plunger are bright where their finish has rubbed away.
  // One continuous coil. Recessed roots darken the gaps between turns.
  ring(14.81,-4.56,-131.12,1.54,10.4,charcoal,12);
  for(let j=0,i=pos.length/3;j<=96;j++){
    const a=j*turn/12;
    for(let k=0;k<3;k++){
      const r=k===0?1.46:1.985, t=(j/12+k/3)*1.137;
      point(14.81+r*cos(a),-4.56+r*sin(a),-136.05+t, k===0?0x272a29:0x868581);
      if(j===96||k===2&&j>=84)continue;
      const b=i+3*j+k,c=k===2?i+3*(j+12):b+1;
      idx.push(b,b+3,c,c,b+3,c+3);
    }
  }
  for(const z of [-164.5,-137.6,-125.3,-97.7])
    ring(14.81,-4.56,z,1.86,.8,edge,14);
  for(const z of [-153.2,-108.8])
    ring(14.81,-4.56,z,1.79,22.4,steel,14);
  ring(20.45,-15.4,-131.42,1.74,.78,deep,14,0);
  ring(20.87,-15.4,-131.42,1.18,.54,edge,12,0);
  ring(21.04,-15.4,-131.42,.62,.4,steel,10,0);
  // Brass rubs a ragged bright line along the ridge of the deflector,
  // heaviest where the rim lands. Both its width and tone wander.
  for(let j=0,first=pos.length/3;j<=22;j++){
    const t=j/22,hit=Math.exp(-(((t-.62)/.25)**2)),chip=.5+.5*sin(j*2.4+1.9*sin(j*1.27));
    const r=.20+.18*chip+.42*hit*(.45+.55*chip),l=.10+.34*chip*(.35+hit)+.22*hit;
    for(let k=0;k<7;k++){
      const a=k*turn/6;
      point(21.72+r*cos(a),.45+12.5*t,-83.1+r*sin(a),0xffffff,l*(.75+.25*sin(k*2.1+j)),j*.02,k*.02);
      if(j&&k){const i=first+j*7+k;idx.push(i-8,i-1,i-7,i-7,i-1,i)}
    }
  }
  // Inside the opening the dark step and the lower guide are visible only
  // with the carrier back. Keep them behind the moving cylinder.
  rib(4.4,-2.95,-131,2.5,1.88,66,charcoal,0,.5);
  rib(3.6,7.55,-131,2.8,1.45,65,deep,0,.58);
  rib(-4.3,2.8,-132,4,12,66,0x151719,0,1.2);
  for(const z of [-158,-107])rib(-1.6,3.2,z,2,10,3.4,charcoal,0,.8);
  ring(2,2.2,-164.8,8.9,2.7,charcoal,20);
  ring(2,2.2,-163.36,7,.45,deep,20);
  // Receiver end plate, staked castle nut and the index holes along the tube.
  const tail=stockSlide;
  ring(0,-2,26.5,16.6,3,charcoal,24);
  ring(0,-1,33,14.9,8.4,steel,24);
  for(let j=0;j<8;j++){
    const a=j*turn/8;
    rib(-sin(a),14.6-cos(a),34.4,4.2,1.5,5.6,deep,a,.4);
  }
  ring(0,-1,80,13.2,86,0x373a3c,28);
  for(const z of [38.5,tail+67,tail+70])ring(0,-1,z,13.7,1.2,steel,28);
  rib(.66,-17,78,7,10,80,0x242629,0,1);
  for(let j=0;j<4;j++)ring(0,-22.7,52+j*17,2.6,.8,deep,12,1);
  // Keep the cheek weld smooth. A pair of narrow moulded ribs reinforce
  // the sides below it, beside the lever pin and the webbing slot.
  for(const s of [1,-1]){
    const a=s*PI/2;
    rib(-23*s,7-s*.67,tail+151,2.9,3,151,polymer,a,.93);
    rib(-28*s,6.6-s*.67,tail+167,1.75,2.6,115,polymer,a,.73);
    ring(.67-6.8*s,-47.7,tail+139.4,5.8,2.6,charcoal,18,0);
    ring(.67-8.2*s,-47.7,tail+139.4,3.9,.95,steel,16,0);
    ring(.67-8.7*s,-47.7,tail+139.4,1.46,.42,deep,12,0);
    rib(-33*s,7-s*.67,tail+216,17,3.3,5,polymer,a,.89);
  }
  // A tapered rubber pad follows the rounded heel and narrows at the toe.
  const pad=[[0,21],[8,19.1],[15.6,14.2],[20,6.6],[21.7,-2],[21.5,-15],
    [19.2,-37],[15.5,-58],[11.4,-73],[6,-85],[0,-88]];
  const padPoint=(s,i,z=243.7,f=.955)=>[.67+s*pad[i][0]*f,(pad[i][1]+33)*f-33,tail+z];
  for(const s of [-1,1]){
    for(let j=1;j<pad.length;j++)for(const [z,Z,f,F,c] of [
      [233.6,235.6,.97,1,charcoal],[235.6,242,1,1,deep],[242,243.7,1,.955,polymer]]){
      const a=s>0?j:j-1,b=s>0?j-1:j;
      face(padPoint(s,a,z,f),padPoint(s,b,z,f),padPoint(s,b,Z,F),padPoint(s,a,Z,F),c);
    }
  }
  const heel=pos.length/3;
  for(const s of [-1,1])for(let i=0;i<pad.length-1;i++)
    point(...padPoint(s,s<0?i:pad.length-1-i),deep);
  for(let i=2;i<2*(pad.length-1);i++)idx.push(heel,heel+i-1,heel+i);
  for(let i=0;i<12;i++)rib(.67,-76+8*i,tail+244,13+18*sin(i*.229),4.8,1.74,0x222321,0,.8);
  for(const s of [-1,1])ring(18*s,-90,tail+221,1.9,13,steel,8,2);
  for(const z of [214.5,227.5])ring(0,-90,tail+z,1.88,36.75,steel,8,0);
  ring(0,-84,tail+227,3.6,12,steel,10,1);
  emit(gun);

  // Recessed gas vents and an angled rack in the carrier cutout.
  // Each tooth has a narrow polished bevel facing the rear of the action.
  for(const z of [-155.6,-149.1]){
    ring(12.61,2.8,z,1.76,.32,steel,14,0);
    ring(12.79,2.8,z,1.35,.23,deep,12,0);
  }
  for(let j=0;j<7;j++){
    const z=-139.4+j*3.53;
    const a=[9.64,-1.1,z],b=[10.48,-1.1,z+1.98],c=[10.48,-1.1,z+2.65],d=[9.64,-1.1,z+3.1];
    const top=([x,y,z])=>[x,y+7.4,z+.53];
    face(a,top(a),top(b),b,0x27292b);
    face(b,top(b),top(c),c,steel);
    face(c,top(c),top(d),d,edge);
    face(top(a),top(d),top(c),top(b),charcoal);
  }
  emit(bolt);

  // Drawn steel magazine. Sweep one continuous skin over both walls and
  // the rolled front seam so reflections travel across the pressings.
  const levels=[31,-36,-39,-43,-58,-74,-90,-106,-119,-123,-126,-139];
  const bend=y=>-.00112*Math.max(0,-y-16)**2;
  const wall=(s,y,z,w)=>[s*w,y-.21*(z+2.5)*Math.max(0,-y-45)/94,z+bend(y)];
  const along=(y,z)=>wall(0,y,z,0);
  const magazine=0x3e4143,scuffed=0x626463;
  // Half a channel from the bed up to the shoulder. The two middle
  // lands stand proud of the sheet, the outer ones return flush.
  const grooves=[-19.55,-5.9,7.8];
  const flute=[[1.56,0,.58,0],[2.45,.22,.73,0],[3.04,.76,1,.14],[3.7,1,1,.9]];
  for(const s of [-1,1]){
    let last=-1;
    for(const y of levels){
      const row=pos.length/3;
      const press=Math.max(0,Math.min(1,(-y-36)/7,(y+126)/7));
      const lip=1.5*Math.max(0,Math.min(1,(-y-39)/5,(y+130)/8));
      // Leave faint tracks where the smooth upper wall slides into the well.
      const contact=y>=-36?.46:press;
      const section=[[-33-lip,0,.8],[-33-lip,2.5,1,.55],[-33,3.7,.65],[-33,4.6,.84],
        [-31.6,7.6,.93,.34],[-28.6,9.4,.92,.61]];
      for(const [g,z] of grooves.entries()){
        for(const side of [-1,1]){
          const outer=side<0?g===0:g===grooves.length-1;
          for(let j=0;j<4;j++){
            const [d,lift,light,wear]=flute[side<0?3-j:j];
            // The bed of the punch runs a little farther than its shoulders.
            const depth=press+(1-2*lift)*press*(1-press);
            section.push([z+side*d,9.8+depth*((outer?1.2:2)*lift-1.2),
              .82+contact*(light-.82),wear*contact]);
          }
        }
        if(g+1<grooves.length)section.push([(z+grooves[g+1])*.5,9.8+.8*press,.89]);
      }
      section.push([16.5,9.8,.83],[22.2,9.8,.92,.12],[25.6,8.6,.97,.71],[27,6.2,.97,.3],[27,0,.78]);
      // Unroll the grain around the bends. Vary the polish along each high
      // edge where the well and the operator's glove rub off the finish.
      let u=0;
      for(let j=0;j<section.length;j++){
        const [z,w,l,rub=0]=section[j],i=row+j;
        if(j)u+=Math.hypot(z-section[j-1][0],w-section[j-1][1]);
        const fleck=.5+.5*sin(y*.33+z*5.8+s*2+1.6*sin(y*.63+z));
        const coat=l*(y<-126?.62:y>-36?.84:1)*(.97+.08*sin(y*.1+z*.6));
        point(...wall(s,y,z,w),rub>.4?0x454643:magazine,coat+rub*(.16+2.48*fleck**3.5),(s*u+38)/135,y/135);
        if(j&&last>=0){
          const a=last+j-1,b=a+1;
          if(s>0)idx.push(a,b,i,a,i,i-1);
          else idx.push(a,i-1,i,a,i,b);
        }
      }
      last=row;
    }
  }
  // The catch has a burnished lower edge and a shadow under the top lip.
  // Leave the wall behind it intact, even when the loaded stack is visible.
  const slot=pos.length/3;
  for(const [j,[z,y]] of [[-4,-3],[4,-3],[5,-2],[5,2],[4,3],[-4,3],[-5,2],[-5,-2]].entries()){
    const i=slot+j*3,b=slot+(j+1)%8*3;
    point(-9.88,5+y,16+z,charcoal,y<0?.82:.46);
    point(-10.03,5+1.31*y,16+1.16*z,magazine,y<0?2.45:1);
    point(-9.7,5+1.42*y,16+1.23*z,magazine);
    idx.push(i,i+1,b,b,i+1,b+1,i+1,i+2,b+1,b+1,i+2,b+2);
    if(j>1)idx.push(slot,i-3,i);
  }
  // Both the spot welds and the underside catch have a shallow dish.
  function dish(n,project,center,profile){
    const base=pos.length/3;
    point(...project(0,0,center),charcoal);
    for(let j=0;j<n;j++){
      const a=turn*j/n,i=base+2*j+1,b=base+(j+1)%n*2+1;
      for(const [r,h,c] of profile)point(...project(r*cos(a),r*sin(a),h),c);
      idx.push(base,i,b,i,i+1,b,b,i+1,b+1);
    }
  }
  for(let j=0;j<5;j++){
    const y=-55-j*15;
    dish(8,(x,t,h)=>wall(1,y+t,27+h,x),.16,[[1.42,.68,0x706f6a],[2.1,-.12,charcoal]]);
  }
  for(const s of [-1,1]){
    const [,y,z]=along(-43.5,17);
    rib(s*10.2,y,z,1.4,3.2,14,magazine,0,.4);
  }
  // Crimp the skin into the rolled rim. Follow the plate's rake right
  // around the corners and across the recessed catch.
  const plate=(x,y,z)=>[x,y-z*13.65/67,z-19.5];
  const steps=[[-136.5,10.6,31.4,.78],[-137.2,11.2,32,1.18],[-138.5,11.2,32,.4],
    [-138.8,12.4,33.6,3.6],[-139.4,12.6,33.8,4.2],[-140,12.1,33.55,.56],
    [-142.65,12.1,33.55,.75],[-143.4,11.3,33.5,2.14]];
  const rim=pos.length/3;
  for(const [k,[y,w,d,l]] of steps.entries()){
    const start=pos.length/3;
    for(let j=0;j<12;j++){
      const a=j%3*PI/4+Math.floor(j/3)*PI/2;
      const x=(j<3||j>=9?1:-1)*(w-4)+4*cos(a),z=(j<6?1:-1)*(d-4)+4*sin(a);
      const i=start+j,b=start+(j+1)%12;
      point(...plate(x,y,z),magazine,l*(1+.43*sin(j*2.27+k)));
      if(k)idx.push(i-12,b-12,b,i-12,b,i);
    }
  }
  // Separate cap vertices leave the rim normals independent of the flat end.
  for(const k of [0,steps.length-1]){
    const start=pos.length/3,first=rim+12*k;
    for(let j=0;j<12;j++)point(...pos.slice(3*(first+j),3*(first+j+1)),charcoal);
    for(let j=2;j<12;j++){
      const i=start+j;
      if(k)idx.push(start,i-1,i);
      else idx.push(start,i,i-1);
    }
  }
  // Small folded tabs retain the plate just below its lip.
  for(const s of [-1,1])for(const end of [-19,19]){
    const tab=(z,h,x)=>plate(s*x,h,end+s*z);
    const a=tab(-4,-139.49,12.45),b=tab(4,-139.49,12.45);
    const c=tab(3.6,-142.12,12.46),d=tab(-3.6,-142.12,12.46);
    const e=tab(-3.3,-142.63,12),f=tab(3.3,-142.63,12);
    face(a,b,c,d,steel);
    face(d,c,f,e,edge);
    face(a,d,e,tab(-4,-139.49,12),charcoal);
    face(c,b,tab(4,-139.49,12),f,charcoal);
  }
  dish(10,(x,z,h)=>plate(x,h,z-4.5),-143.56,[[2.95,-143.69,deep],[3.9,-143.32,scuffed]]);
  rib(0,-146.38,-6,9,.9,14,deep,0,.3,-2.9);
  // Follower and feed lips, curled in over the top of the stack.
  rib(0,26,-3,15.8,2,57,0x5b5237);
  for(const s of [-1,1]){
    // The lip curls around its own centre, independent of the magazine's
    // origin. Inverse rotate the centre before rib() turns the section.
    const a=-s*.42,x=s*7.4,y=32.2;
    rib(x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),3,4.6,2.1,42,scuffed,a,.6);
  }
  emit(mag);
  // Only the two top rounds are ever exposed, and only out of the well.
  for(const [x,y,z] of [[2.7,33,-2],[-3.4,27.5,-2]]){
    ring(x,y,z+24.26,1.87,.23,0xc1ac76,12);
    ring(x,y,z+24.16,2.15,.17,0x594422,12);
    ring(x,y,z+23.4,4.75,1.5,0xa6803f,14);
    ring(x,y,z+21.7,4.1,2,0x6f5328,14);
    ring(x,y,z+4,4.55,33.4,0xbe984e,14,2,4.75);
    ring(x,y,z-15,3.2,4.6,0xb48a45,14,2,4.55);
    ring(x,y,z-19.6,2.95,4.8,0xa87c3c,14,2,3.2);
    ring(x,y,z-25,2.2,6,0x9a5433,14,2,2.9);
    ring(x,y,z-30.4,.5,4.8,0x4d7046,14,2,2.2);
  }
  emit(cartridge);

  // One texture for all stencil work, including a fictional inventory ID.
  const decal=document.createElement('canvas');
  decal.width=512;decal.height=256;
  const ctx=decal.getContext('2d');
  // The lower lip of each recessed letter catches a thin silver highlight.
  function engrave(text,size,x,y){
    ctx.font='bold '+size+'px monospace';
    ctx.fillStyle='#0d0e0e';ctx.fillText(text,x-1,y-2);
    ctx.fillStyle='#e3dcca';ctx.fillText(text,x+1,y+3);
    ctx.fillStyle='#666863';ctx.fillText(text,x,y);
  }
  engrave('M4A4',44,58,40);
  engrave('CARBINE',35,37,76);
  engrave('TF01  73261',27,22,109);
  engrave('SAFE',25,9,149);engrave('SEMI',25,123,149);engrave('AUTO',25,237,149);
  ctx.fillStyle='#d1caba';
  ctx.font='bold 38px monospace';ctx.fillText('B2',310,38);
  ctx.font='bold 52px monospace';ctx.fillText('07',402,52);
  ctx.font='bold 21px monospace';ctx.fillStyle='#a3a196';
  ctx.fillText('5.56 MM',392,82);ctx.fillText('30 RD',392,104);
  ctx.font='bold 20px monospace';ctx.fillText('L28',2,177);
  // Wrap a worn inspection stamp around the side of the tube sight.
  // Share the receiver's texture and draw call.
  ctx.fillStyle='#d5aa52';ctx.fillRect(327,118,14,48);
  ctx.fillStyle='#cbc5b6';ctx.font='bold 29px monospace';ctx.fillText('RD  1×',345,141);
  ctx.font='bold 18px monospace';ctx.fillText('NO. 04178',346,163);
  for(let j=0;j<65;j++)ctx.clearRect(325+j*71%156,118+j*19%49,2+j%6,1+j%3);
  for(let j=0;j<=8;j++){
    const a=.16+.70*(j/8-.5),i=pos.length/3;
    for(let k=0;k<=1;k++)point(-20.56*cos(a),69.4+20.56*sin(a),-94.7+31.6*k,
      0xffffff,1,(319+173*k)/512,1-(173-61*j/8)/256);
    if(j)idx.push(i-2,i-1,i,i,i-1,i+1);
  }
  // Small screened inventory label, clear of the moving selector.
  ctx.fillStyle='#262726';ctx.fillRect(5,188,234,64);
  ctx.fillStyle='#afa992';ctx.font='bold 19px monospace';
  ctx.fillText('PROPERTY OF',13,211);
  ctx.fillText('T.F. 01  73261',13,238);
  for(let x=0;x<12;x++)for(let y=0;y<12;y++){
    if(!x||y===11||(x*7+y*43+x*y*3)%23>12)ctx.fillRect(182+x*4,196+y*4,4,4);
  }
  // Worn, screen-printed identification plate on the other side of the well.
  ctx.fillStyle='#222426';ctx.fillRect(269,180,227,65);
  ctx.fillStyle='#bfb7a4';ctx.font='bold 15px monospace';
  ctx.fillText('MOD',276,199);ctx.fillText('M4A4',362,199);
  ctx.fillText('UNIT',276,218);ctx.fillText('TF 01',362,218);
  ctx.fillText('SERIAL',276,237);ctx.fillText('73261',362,237);
  for(let x=0;x<14;x++)for(let y=0;y<14;y++){
    if(!x||y===13||(x*27+y*33+x*y*5)%37>18)ctx.fillRect(435+x*3.8,186+y*3.8,3.8,3.8);
  }
  function stamp(x,y,z,w,h,u,v,U,V,angle=0){
    const i=pos.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const Y=a*w*sin(angle)+b*h*cos(angle),Z=a*w*cos(angle)-b*h*sin(angle);
      point(x,y+Y*.5,z+Z*.5,0xffffff,1,(u+(a+1)*.5*U)/512,1-(v+(1-b)*.5*V)/256);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  stamp(12.64,-34,-134,-39,11.4,268,179,229,67);
  stamp(-12.56,-47,-140,35,19,0,0,220,119);
  stamp(-9.4,-24.6,-63,27,7.5,4,187,236,66);
  stamp(-9.4,-34,-52.6,9.2,4.4,4,124,69,33);
  stamp(-9.4,-24.6,-39,9.2,4.4,118,124,69,33);
  stamp(-9.4,-35.6,-23.8,9.2,4.4,232,124,69,33);
  stamp(-7.5,-36,tail+199,12,8,303,0,66,51);
  stamp(-26.85,-1,-320,5,3,0,155,44,27,PI*.5);
  const labels=new T.CanvasTexture(decal);
  labels.colorSpace=T.SRGBColorSpace;labels.anisotropy=2;
  const print=new T.MeshLambertMaterial({map:labels,transparent:true,opacity:.83,depthWrite:false});
  emit(gun,print);
  // Stencilled magazine number and load data, readable on either side.
  for(const s of [-1,1]){
    const i=pos.length/3;
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [,y,z]=along(-109-b*-9,-6.5-s*a*11);
      point(s*10.95,y,z,0xffffff,1,(388+(a+1)*52)/512,1-(10+(1-b)*50)/256);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  emit(mag,print);
}
