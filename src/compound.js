// Machined riser, rubber overmould and bolted limb pockets.
function compound(){
  root.name=BOW.title;
  for(const o of [mag,selector,sight,bolt,shoe])o.removeFromParent();
  const coat=0x776850,graphite=0x25282a,thread=0xbf662c;
  bowForm.frame((x,y,z,X,Y,Z,w,h)=>{
    const dy=Y-y,dz=Z-z,l=Math.hypot(dy,dz);
    box(coat,(x+X)/2,(y+Y)/2,(z+Z)/2,w,Math.hypot(l,X-x)+6,h,2,Math.atan2(dz,dy),0,Math.atan2(x-X,l));
  });
  slab([[-7,-116],[39,-123],[39,7],[45,26],[-5,24],[1,-15]],24,coat,2);
  skin([[-108,10,15,-11],[-103,13,22,-16],[-89,13,21,-18],[-52,14,21,-18],[-21,13,19,-18],[-5,13,18,-18],[11,14,21,-18],[19,16,25,-18],[23,14,24,-18]].map(r=>[...r,graphite]),true);
  for(const s of sides){
    for(let i=0;i<8;i++)box(ink,13.7*s,-47-i*6,-13,1.8,2.4,26,1,.29);
    box(park,0,s*334,-102,58,31,66,6,.24*s);
    box(graphite,0,s*348,-115,54,13,38,3,.24*s);
    cyl(edge,0,s*336,-93,8,63,'x',20);
    for(const j of sides){
      socket(j*31,s*336,-93,6);
      socket(j*29,s*332,-118,4);
      socket(j*11,s*267,-110,5);
      box(ink,j*20,s*349,-111,14,6,30,2,.24*s);
    }
    cyl(ink,0,357*s,-116,8,9,'y',20);
    cyl(nickel,0,362*s,-116,5,2,'y',12);
    cyl(ink,0,363*s,-116,3,3,'y',6);
    patina(11.2*s,-139,-32,44,9,331+s);
  }
  // String stop and cable rollers. The harness clears the vanes by 22 mm.
  box(coat,0,-138,-17,26,22,58,4);
  cyl(graphite,0,-138,83,6,151);
  for(const z of [14,26,145,154,162])cyl(park,0,-138,z,10,8);
  cyl(ink,0,-138,164,12,7,'z',24,11,poly);
  cable(park,6,[[17,68,-26],[31,63,8],[37,48,84],[37,46,100]],steel);
  for(const s of sides)cyl(ink,38+s*4,46,101+s*5,10,6,'x',20);
  cyl(edge,38,46,101,3,20,'x');
  // Forward damper with a compact light mounted alongside.
  cyl(park,0,-96,-58,12,40);
  cyl(graphite,0,-96,-141,7,151);
  for(let i=0;i<5;i++)cyl(i===1?coat:park,0,-96,-198-i*12,16,10,'z',24);
  box(ink,13,-96,-69,38,19,23,3);
  turned([[8,0,park],[8,11,graphite],[3,12,park],[-49,12,graphite],[-54,15,ink],[-72,15,park],[-74,13,edge],[-74,10,ink],[-71,9,blued],[-71,0]],{x:34,y:-96,z:-38,n:28});
  // Sight arm and windage block.
  box(ink,21,106,-35,8,34,57,2);
  box(park,27,112,-80,7,13,113,1);
  box(ink,31,114,-132,15,26,18,2);
  cyl(park,42,114,-132,9,11,'x',24);socket(48,114,-132,6);
  socket(25,101,-19,4);socket(25,101,-48,4);
  for(let i=0;i<9;i++)box(i%4?edge:paint,31,114,-80-4*i,.6,i%4?3:6,.6);
  const ring=new V(0,114,-132);
  turned([[9,24,edge],[9,27,graphite],[7,29,park],[-7,29,graphite],[-9,27,ink],[-9,24,ink],[9,24]],{y:ring.y,z:ring.z,n:48});
  for(const [z,r,c] of [[10,1.3,0x94bc59],[0,.9,thread],[-3,.9,0x7aa84a]])
    add(new T.TorusGeometry(z?26:29,r,6,48),c,0,114,-132+z,0,0,0,poly);
  const pins=[15,30,45].map((m,i)=>{
    const y=120-(bowZero(m)-bowZero(15))*792,c=[0x83ff4c,0xffbf24,0xff4b28][i];
    cyl(park,12,y,-132,.83,24,'x',9);
    cyl(c,12,y,-131,.35,24,'x',6,.35,glowing);
    ball(c,0,y,-130,3.4,3.4,3.4,0,0,0,glowing,10);
    return new V(0,y,-130);
  });
  // Spirit level, with a pale air bubble between the witness marks.
  box(ink,0,94,-129,32,8,11,1);
  cyl(0x81a239,0,95,-122,3.2,21,'x',14,3.2,glowing);
  for(const s of sides)cyl(ink,4*s,95,-122,3.4,.8,'x');
  // Drop-away launcher behind the shelf.
  box(park,19,30,1,13,24,46,2);socket(26,32,11,5);
  cyl(park,11,25,16,4,27,'x');
  // Four broadheads under the hood. A second row rides on the belt.
  for(const y of [160,-188]){
    box(park,48,y,-37,87,15,20,2);socket(91,y,-37,5);
    box(ink,90,y,-33,16,16,132,3);
  }
  box(park,81,83,-34,10,534,11,3);
  box(graphite,91,337,-33,47,75,141,10);
  box(ink,91,306,-33,49,13,144,4);
  for(let i=0;i<6;i++)box(park,115,341,-83+i*20,4,39,6,2,-.24);
  print(115,322,-33,68,9,['T R E N C H E S'],'#ada48b');
  print(0,-139,12.2,21,9,['C  7 0','70 LB'],'#dfd7bd',undefined,0,'z');
  finishPart(root);lettering();
  const bubble=group(root,0,95,-122);
  ball(0xd0dc88,0,0,2,5,4,3,0,0,0,glowing);finishPart(bubble);
  const rest=group(root,0,25,16);
  for(const s of sides)box(ink,s*4,10,0,4,21,7,1,0,0,-.43*s);
  finishPart(rest);rest.name='Launcher';
  const peep=group(root);
  turned([[3,10,park],[3,13,ink],[1,14,graphite],[-3,14,park],[-4,10,ink],[3,10]],{n:32});
  finishPart(peep);peep.name='Peep';
  const moving=bowForm.rig(true);root.add(moving.root);
  function pose(d,since=9,cant=0){
    moving.pose(d);peep.position.copy(moving.eye);
    rest.rotation.x=bowForm.rest(since);
    bubble.position.x=Math.max(-6,Math.min(6,cant*42));
  }
  pose(0);
  // --- Arrow. Its origin is the throat of the nock.
  const arrow=group(root,0,bowForm.NOCK,bowForm.BRACE);arrow.name='Arrow';
  const LONG=700,fin=(a,profile,half,c,mat)=>{
    const rx=cos(a),ry=sin(a),px=-ry,py=rx;
    for(const s of sides)loft([profile.map(([z,r0])=>[rx*r0+px*s*half,ry*r0+py*s*half,z,c,1,z/90,0]),profile.map(([z,,r1,c1=c])=>[rx*r1+px*s*half*.5,ry*r1+py*s*half*.5,z,c1,1,z/90,.2])],mat,false,s<0);
  };
  cyl(0x1f2226,0,0,-LONG/2-8,3.1,LONG-8,'z',14);
  for(const [z,c] of [[-112,0xc8bfa8],[-117,0xa3261b],[-20,0xa3261b]])cyl(c,0,0,z,3.22,z===-20?5:3,'z',14,3.22,poly);
  // The nock is moulded in bright plastic and split for the string.
  cyl(0xe76b39,0,0,-9,3.1,9,'z',14,2.5,poly);
  for(const s of sides)box(0xe76b39,s*2.25,0,-.5,1.5,3.4,9.4,.5,0,0,0,glowing);
  // Short bonded vanes.
  const vane=[[-26,2.9,3.2],[-30,2.9,8.8],[-37,2.9,11.8],[-48,2.9,11.6],[-66,2.9,8.6],[-75,2.9,3.1]];
  [PI,PI/3,-PI/3].forEach((a,i)=>fin(a,vane,.55,i?0x94968d:0xc45621,poly));
  // Three blades behind a hardened point.
  turned([[-LONG+8,3.3,park],[-LONG+3,3.5,park],[-LONG-31,3,nickel],[-LONG-40,1.7,edge],[-LONG-46,0,edge]],{axis:'z',n:16,mat:brushed});
  const blade=[[-LONG-1,3,4],[-LONG-3,3,14.6,0xe6e6e2],[-LONG-7,3,13.8,0xe6e6e2],[-LONG-36,2.4,3.2,0xe6e6e2],[-LONG-38,2,2.2]];
  for(let i=0;i<3;i++)fin(PI/2+i*2*PI/3,blade,.6,0x8e9092,brushed);
  finishPart(arrow);
  // The luminous portion is only visible on the view model.
  const spares=[];
  for(let i=0;i<4;i++){
    const o=group(root,91,-383,-78+30*i);spares.push(o);o.rotation.x=PI/2;
    cyl(ink,0,0,-365,3.3,720,'z',8);
    cyl(thread,0,0,-6,3.6,15,'z',8);
    for(let j=0;j<3;j++)fin(PI/2+j*2*PI/3,vane,.6,j?0x94968d:0xc45621,steel);
    finishPart(o);
  }
  return {root,arrow,moving,rest,peep,pose,ring,pin:pins[0],pins,spares};
}
