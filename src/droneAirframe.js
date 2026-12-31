  // The small mouldings need a much finer grain than the transit case.
  // One woven laminate and vertex tints for the whole rigid airframe.
  const weave=tex(64,64,c=>{
    c.fillStyle='#babbb8';c.fillRect(0,0,64,64);
    for(let y=0;y<64;y+=4)for(let x=0;x<64;x+=4){
      c.fillStyle=(x+y)&4?'#c7c7c6':'#d7d7d6';
      c.fillRect(x,y,(x+y)&4?3:4,(x+y)&4?4:3);
    }
  });
  weave.repeat.set(5,5);
  const skin=finish(weave,0x383c3d,23,.19,MOULDED,.07);
  const mould=(c,x,y,z,w,h,d,b=0,ry=0)=>box(c,x,y,z,w,h,d,b,0,ry,0,skin);
  const pin=(c,x,y,z,r,h,axis='y',n=10,t=r)=>cyl(c,x,y,z,r,h,axis,n,t,skin);
  const wire=(c,r,path)=>cable(c,r,path,skin,path.length+1);
  const hubs=[],led=new T.MeshBasicMaterial({color:0x98ff75});
  for(const k of [-1,1]){
    // Sandwich the power leads between an outboard bridge and the
    // lower spar. The bronze windings show through the split motor bell.
    for(const j of [-1,1]){
      const x=k*82,z=j*77,a=-k*j*.754;
      mould(coal,x*.56,-8,z*.56,102,8,21,1.6,a);
      mould(0x6b6b60,x*.56,-4,z*.56,93,1,19,0,a);
      mould(seal,x*.56,-1,z*.56,82,5,10,0,a);
      mould(k<0?tape:edge,x*.67,-2,z*.67,7,9,22,1,a);
      pin(coal,x,-7,z,20,10);
      pin(0xc27439,x,3,z,15,10);
      pin(rubber,x,8,z,17,8,'y',12);
      pin(0x74797b,x,13,z,10,4,'y',12,17);
      pin(seal,x,18,z,9,7);
      pin(chrome,x,24,z,5,6,'y',6);
      pin(0x813e2a,x,-21,z,7,19,'y',8,11);
      pin(rubber,x,-30,z,10,8,'y',8);
      pin(0xb48554,k*30,0,j*42,4,30,'y',6);
      pin(chrome,k*30,16,j*42,4,3,'y',6);
    }
    mould(coal,0,k*13,0,71,5,132,2);
    // Camera cage, side pivots, flight computer and power connector.
    mould(coal,k*28,-1,-59,6,32,47,2);
    pin(0x828683,k*32,0,-66,8,4,'x');
    pin(seal,k*34,0,-66,4,3,'x',6);
    mould(rubber,k*30,1,0,6,19,55,1);
    for(let j=0;j<5;j++)mould(edge,k*33,1,-20+j*10,2,14,3);
    wire(k<0?red:seal,3.1,[[13*k,32,42],[14*k,24,72],[k*9,5,76],[k*7,2,61]]);
    mould(rubber,0,33,k*26,62,37,12,4);
    mould(tape,0,51,k*26,44,2,8);
    mould(0x966635,k*31,32,26,4,19,13,1);
    // The antennae clear the prop arcs and plug into the tail carrier.
    wire(coal,2.6,[[k*18,4,63],[k*18,14,99],[k*26,23,120]]);
    pin(0x464843,k*26,23,120,7,12,'z',8);
    pin(tape,k*26,23,126,5,2,'z',8);
    mould(seal,k*27,5,68,21,14,13,1);
    box(0xffffff,k*27,5,75,14,7,5,0,0,0,0,led);
  }
  mould(coal,0,2,0,52,19,99,3);
  mould(tape,0,2,58,27,16,14,2);
  mould(0x83816c,0,31,0,56,31,86,4);
  top(quad,47,0,48,35,'#212322',[['6S',48,46],['22.2 V',23,77,'#fdb955']]);
  pin(olive,0,-26,0,19,101,'z');pin(tape,0,-26,-27,20,13,'z');
  mould(seal,0,0,-66,49,36,34,5);
  pin(coal,0,0,-85,17,13,'z',14);pin(0x90724a,0,0,-92,15,4,'z',14);
  pin(seal,0,0,-95,13,5,'z',14);ball(0x204766,0,0,-98,21,21,8,0,0,0,skin);
  // A sky highlight glints off one side of the recessed lens.
  pin(0x698f9e,-3,4,-101.5,2,1.2,'z',6);
  finishPart(quad);

  // Twisted, swept blades. The orange tip shares the last cross-section
  // with the blade so it stays attached at every azimuth and pitch.
  function blade(rows,hand){
    const p=[],ids=[];
    for(const [r,w,slope,lag] of rows){
      const start=p.length/3;
      for(const [side,h] of [[-1,0],[0,1.5],[1,0],[0,-1]]){
        p.push(r,h-hand*slope*side,hand*lag+w*side);
      }
      if(start)for(let i=0;i<4;i++){
        const a=start+i,b=start+(i+1)%4;
        ids.push(a-4,b,a,b,a-4,b-4);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);
    g.computeVertexNormals();return g;
  }
  for(const k of [-1,1])for(const j of [-1,1]){
    const h=name(group(quad,k*82,20,j*77),'Rotor'+hubs.length);
    const joint=[49,6,1.3,3];
    const spar=blade([[6,3,1,0],[18,7,2.9,-1],[35,9,2.4,0],joint],k*j);
    const tip=blade([joint,[58,4,.85,5],[60,.25,.1,6]],k*j);
    for(let i=0;i<3;i++){
      const a=i*PI*2/3;
      add(spar,0x46494b,0,0,0,0,a,0,skin);add(tip,tape,0,0,0,0,a,0,skin);
    }
    finishPart(h);hubs.push(h);
  }
