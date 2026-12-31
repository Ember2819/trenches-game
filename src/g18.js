// Machine pistol. A square slide with two gas ports cut through the top, a
// gilt barrel under them, and a stick magazine that hangs out of the grip.
function g18(){
  root.name='G18C';bolt.name='Slide';shoe.name='Trigger';shoe.position.set(0,0,0);
  const ink=0x2b2e31,edge=0x34383c,coal=0x121415,gilt=0xc08a35,gild=0xd8a548,steelGrey=0x77787a,resin=0x2e3133,rough=0x45494b;
  const slide=bolt,barrel=group(root),dial=group(bolt,-12.8,-2.6,-17),rounds=group(mag),grain=stippled();
  barrel.name='Barrel';rounds.name='rounds';dial.name='Fire selector';
  const along=(u0,u1,outline,c,o={})=>billet(outline,'z',-u1,-u0,c,{b:0,mat:brushed,...o});
  const flat=(outline,x,w,c,o={})=>billet(outline,'x',x-w/2,x+w/2,c,{b:.4,mat:brushed,...o});
  const half=12.75,low=-14.2,top=12.2,brow=8.4;
  const lid=[[half,7.4,1.6],[brow,top,1.4],[-brow,top,1.4],[-half,7.4,1.6]];
  const full=[[-half,low,.7],[half,low,.7],...lid];
  const cut=[[-half,low,.7],[half,low,.7],[half,-12],[half-1,-11],[half-1,6.2],[half,7],[half,7.4,1.6],[brow,top,1.4],[-brow,top,1.4],
    [-half,7.4,1.6],[-half,7],[1-half,6.2],[1-half,-11],[-half,-12]];
  // Open to the barrel along the top. The walls carry on either side.
  const vent=[[-half,low,.7],[half,low,.7],[half,7.4,1.6],[brow,top,1.4],[4.6,top,.4],[4.6,5],[-4.6,5],[-4.6,top,.4],[-brow,top,1.4],[-half,7.4,1.6]];
  along(-3,5,full,ink,{b1:1});
  along(5,32,cut,ink);along(32,70,full,ink);
  along(70,104,[[-half,low,.7],[half,low,.7],[half,-3.4,.6],[9.2,-3.4],[9.2,-9],[-8.8,-9],[-8.8,9],[-6,top,.4],[-brow,top,1.4],[-half,7.4,1.6]],ink);
  along(104,136,full,ink);along(136,153,cut,ink);
  along(153,157,full,ink);along(157,163.4,vent,ink);along(163.4,167,full,ink);along(167,173.4,vent,ink);
  along(173.4,184,full,ink,{b0:1.4});
  for(const s of sides){
    for(let j=0;j<11;j++){
      const u=j<7?6.2+j*3.7:137+(j-7)*4.2;
      slab([[u,-11.4],[u+2.1,-11.4],[u+2.1,6.6],[u,6.6]],1.12,edge,.37,s*(half-.56),brushed,.007);
    }
    // Long lightening scallop from the port to the muzzle.
    flat([[106,-6,1.4],[133,-6,1.4],[133,-9.4,1.4],[106,-9.4,1.4]],s*(half-.02),.2,coal,{b:.06});
  }
  // A ribbed cover slides up between two rails. The inspection port
  // breaks through the bottom row, with a small steel pin set into it.
  billet([[-7.2,-12.6,1.6],[7.2,-12.6,1.6],[7.2,4.4,2.4],[-7.2,4.4,2.4]],'z',2.4,3.7,0x24272a,{b:.5,mat:brushed});
  for(const s of sides)box(ink,s*7.56,-4.1,3.04,.97,13.8,.71,.3);
  for(let j=0;j<8;j++)box(j%3?0x393c3e:0x333638,0,2.82-1.36*j,3.73,j?12.34:10.6,.72,.49,.22);
  box(coal,0,-9.6,3.8,6,3.66,.5,.2);
  turned([[4.26,0,steelGrey],[4.26,.82,edge],[4.05,1.1,coal],[4.05,1.42]],{y:-9.6,n:12});
  // Sights: a wide steel notch with two lit dots, and a green rod in front.
  billet([[-9.4,11.8,.5],[9.4,11.8,.5],[8.2,18.2,.9],[2,18.2,.3],[2,14.2,.3],[-2,14.2,.3],[-2,18.2,.3],[-8.2,18.2,.9]],'z',-9,-1.4,0x2e3235,
    {b:.4,mat:brushed,warp:([x,y,z])=>[x,y>13?mix(y,13,clamp((-3.4-z)/7.4)):y,z]});
  flat([[176.6,12],[184,12],[183,13,.4],[182,18,.5],[177.4,18,.5]],0,3.7,0x2e3235,{b:.4});
  for(const s of sides){
    cyl(0x9df07e,s*4.9,16.1,-1.25,1,.36,'z',16,1,glowing);
    lampSeat(s*4.9,16.1,-1.4,1);
  }
  cyl(0x9df07e,0,16.1,-176.5,1.25,.5,'z',18,1.25,glowing);
  cyl(0x4a9a3a,0,17.2,-179.6,.9,5.6,'z',12);
  // Extractor along the port and the guide rod below the bore.
  flat([[58,-1.6],[70.4,-1.6],[70.4,1.8],[58,1.8]],half-.1,.8,steelGrey,{b:.3});
  turned([[-181,5.4,coal],[-184.2,5.4,coal],[-184.8,4.8,steelGrey],[-184.8,2.2,coal],[-184,2,coal],[-184,0]],{n:22,y:-9.6});
  turned([[-183,8.9,coal],[-184.3,8.9,coal],[-184.4,7.3,coal],[-183,7.2,coal]],{n:36});
  print(-half-.09,-1.8,-106,28,5.4,['18 C'],'#a7a9a7');
  print(half+.09,.8,-54,28,4.2,['9 × 19'],'#a7a9a7');
  print(-half-.09,-9.2,-54,30,3.4,['US 7 41 C  AUT'],'#8b8d8b');
  // Selector detents are stamped on the slide, fixed as the lever moves.
  for(const [y,z] of [[3.8,-8.36],[-8.23,-7.85],[-10.02,-8.99]])
    cyl(0xbbb8ab,-12.38,y,z,.65,1.43,'x',10);
  finishPart(slide);
  lettering(slide);

  // Gilt barrel. The square breech locks into the port like a drawer.
  billet([[-8.6,-8],[8.6,-8],[8.6,-3],[8.6,9.2,1.6],[6,12,1.2],[-5.8,12,1.2],[-8.6,9.2,1.6]],'z',-103.4,-70.6,gild,{b:.4,mat:brushed});
  turned([[-103,7.1,gilt],[-185.6,7.1,gild,.01],[-186.8,6.2,gild],[-186.9,5.2,gilt],[-186,4.7,coal],[-170,4.5,coal],[-170,0]],{n:44,mat:brushed});
  // Ports in the barrel line up with the slots over them.
  for(const u of [160.2,170.2])for(const s of sides)box(coal,s*2.4,6.55,-u,2.5,1.2,3.4,.3,0,0,-s*.36);
  print(1.4,12.1,-86,24,4.4,['9 × 19'],'#5b3f12',null,-PI/2,'y');
  finishPart(barrel);
  lettering(barrel);

  // Polymer frame in one shell: rail, dust cover, guard and grip.
  along(108,176,[[-11.9,-14.6],[11.9,-14.6],[12.2,-19,1],[10.6,-20.4,.4],[10.6,-22.6,.4],[12.2,-24.4,.6],[10.2,-29.4,2],[-10.2,-29.4,2],[-12.2,-24.4,.6],
    [-10.6,-22.6,.4],[-10.6,-20.4,.4],[-12.2,-19,1]],resin,{b0:1.6,mat:poly});
  for(const u of [141,151])billet([[-12.4,-30],[12.4,-30],[12.4,-20.8],[-12.4,-20.8]],'z',-u-2.6,-u+2.6,coal,{b:.2,mat:poly,
    warp:([x,y,z])=>[x,y>-27?-27-(y+27)*.02:y,z]});
  flat([[-12,-14.6,.6],[109,-14.6],[109,-29.2],[52,-31,4],[46,-40,6],[46,-48],[2,-48],[-3,-39,8],[-14,-32.4,6],[-19.4,-28.4,1.6],[-18.6,-25.4,1.6],[-12.4,-22,3]],0,24.4,resin,
    {b:1.5,mat:poly,warp:([x,y,z])=>[x*(1-.42*ease(2,20,z)),y,z]});
  flat(strip([[106,-27],[108.4,-33],[108.8,-46],[104.6,-54.6],[92,-57.4],[72,-58],[56,-57],[44,-53]],t=>2.5+.3*Math.abs(2*t-1)),0,11.2,resin,{b:1.8,mat:poly});
  for(let j=0;j<6;j++)box(rough,0,-35.4-j*3,-111-.1*j,8.6,1.4,1.1,.4,0,0,0,poly);
  // Grip. Finger grooves in front, a hump behind, and stippled flanks.
  const n=32,rows=[],flanks=[[],[]];
  for(let k=0;k<=34;k++){
    const t=k/34,v=mix(-30,-122.4,t);
    const groove=ease(.24,.34,t)*(1-ease(.93,1,t))*(.5+.5*cos((v+58.5)*2*PI/20.8));
    const front=mix(47.4,37.6,ease(.18,1,t))+1.9*(2*groove-1)*ease(.24,.36,t)*(1-ease(.93,1,t));
    const back=mix(-13,2.4,ease(0,.17,t))-mix(0,17.6,ease(.2,1,t))-1.6*sin(PI*clamp((t-.38)/.42));
    const w=mix(12.2,15.5,ease(.04,.34,t))-.7*ease(.55,1,t)+.7*ease(.94,1,t);
    const row=[];
    for(let i=0;i<=n;i++){
      const a=i/n*2*PI,c=cos(a),s=sin(a),p=Math.sign(s)*Math.abs(s)**.62,q=Math.sign(c)*Math.abs(c)**.66;
      const u=(front+back)/2+(front-back)/2*q;
      row.push([w*p,v,-u,resin,1,u/131,(v+w*p)/131]);
    }
    rows.push(row);
    if(t<.2||t>.95)continue;
    // Raised texture panels follow the shell half a millimetre proud of it.
    for(const [f,s] of [[0,1],[1,-1]]){
      const strip=[],lift=.34*ease(.2,.235,t)*(1-ease(.915,.95,t));
      for(let i=0;i<=12;i++){
        const e=clamp(Math.min(i,12-i)/1),a=PI/2*s+(i/12-.5)*2.32,c=cos(a),S=sin(a),p=Math.sign(S)*Math.abs(S)**.62,q=Math.sign(c)*Math.abs(c)**.66;
        const u=(front+back)/2+(front-back)/2*q*(1+.02*lift*e);
        strip.push([(w+lift*e-.05)*p,v,-u,rough,1,u/17,v/17]);
      }
      flanks[f].push(strip);
    }
  }
  loft(rows,poly,true,true);
  loft(flanks[0],grain,false,true);loft(flanks[1],grain,false,true);
  billet([[-13.6,-17,5],[13.6,-17,5],[14.4,33,6],[-14.4,33,6]],'y',-125.4,-121.6,resin,{b:1.4,mat:poly,warp:([x,y,z])=>[x,y+.06*(z+10),z-6]});
  // Pins, slide stop, takedown bars and magazine catch.
  for(const s of sides){
    for(const [u,v,r] of [[72,-21.4,2.1],[60,-24,1.7],[14,-37,1.7]]){cyl(edge,s*12.15,v,-u,r,.5,'x',18);cyl(coal,s*12.4,v,-u,r*.5,.12,'x',12)}
    flat([[82,-20.4],[92,-20.4],[92,-17.2],[82,-17.2]],s*12.3,1.1,edge,{b:.4});
  }
  flat([[36,-16.6],[58,-15.4,1],[72,-17.4,2],[76,-22,2.4],[69,-24.6,2.4],[60,-20.4,3],[36,-20,1]],-12.9,1.5,edge);
  for(let j=0;j<4;j++)box(rough,-13.7,-18,-38.4-j*2.1,.7,2.8,.9,.25);
  flat([[45.4,-44,1.6],[52.6,-44,1.6],[52.6,-52,1.6],[45.4,-52,1.6]],-13.2,3.4,rough,{b:.8,mat:poly});
  for(let j=0;j<4;j++)box(resin,-15,-45.4-j*1.8,-49,.5,.8,5.4,.2,0,0,0,poly);
  billet([[-9,-31.4,1],[9,-31.4,1],[9,-29,.4],[-9,-29,.4]],'z',-166,-158,0x8c8a82,{b:.3});
  print(-12.3,-25.6,-128,30,4,['NYF 663'],'#8d8f8d');
  finishPart(root);
  lettering(root);

  // Curved trigger with the safety blade standing proud of its face.
  billet([[64,-30],[73.4,-30,1.4],[77.4,-38,8],[77,-47,8],[72.6,-55.6,1.4],[70,-54.8,1.4],[72.6,-46,8],[72.4,-39,8],[66,-33,4]],'x',-3.7,3.7,resin,{b:1,mat:poly});
  billet([[74,-35],[78.2,-39,6],[78,-46.4,6],[75.8,-51.4,1],[74,-48]],'x',-1.3,1.3,rough,{b:.4,mat:poly});
  finishPart(shoe);

  // Fire selector on the left of the slide. White dots mark one and all.
  turned([[.39,5.6,coal],[-1.2,5.6,edge],[-1.7,5,edge],[-1.7,0]],{axis:'x',n:26,mat:brushed});
  billet([[-9.4,-1.9,1],[4.6,-2.2,2],[4.6,2.2,2],[-9.4,1.9,1]],'x',-3.6,-1.2,edge,{b:.6,mat:brushed});
  cyl(0xd8d8cc,-3.65,0,7.2,.7,.2,'x',12);
  for(let j=0;j<6;j++)box(0x626566,-3.64,0,-2.7+1.39*j,.55,3.3,.74,.24,0,0,0,brushed);
  finishPart(dial);

  const lean=-Math.atan(.2),tube=group(mag);tube.rotation.x=rounds.rotation.x=lean;
  billet([[-10.8,-16,4],[10.8,-16,4],[10.8,17,2.4],[-10.8,17,2.4]],'y',-58,101,0x242729,{b:.6,mat:poly});
  for(const s of sides){
    billet([[s*10.6,-9,1],[s*11.5,-9,.6],[s*11.5,-5,.6],[s*10.6,-5,1]],'y',-55,-3,0x2c2f31,{b:.2,mat:poly});
    billet([[s*10.6,5,1],[s*11.5,5,.6],[s*11.5,9,.6],[s*10.6,9,1]],'y',-55,-3,0x2c2f31,{b:.2,mat:poly});
  }
  for(let j=0;j<5;j++){cyl(coal,0,-50+j*10,16.1,1.7,.4,'z',14);cyl(0xb98b45,0,-50+j*10,16.25,1.25,.3,'z',12)}
  for(const s of sides)box(steelGrey,s*7.4,101.4,-1,3,2.4,27,.8);
  box(0xd8762c,0,96.6,0,13,3.4,28,1,0,0,0,poly);
  billet([[-12.2,-18.6,4],[12.2,-18.6,4],[12.2,20.6,4],[-12.2,20.6,4]],'y',-68,-57,0x2a2d2f,{b:2.4,mat:poly});
  box(coal,0,-60.4,1,24.7,.7,39.4,.2,0,0,0,poly);
  print(12.3,-63.6,1,16,4,['33'],'#a5a7a3');print(-12.3,-63.6,1,16,4,['33'],'#a5a7a3');
  finishPart(tube);lettering(tube);
  for(const [s,v] of [[1,104],[-1,98.6]])turned([[14.6,0,0x96794e],[14.6,1.7,0x6e502d],[14.4,2,0xc69a52],[14.6,4.6,0xe3b36c],[13.9,4.95,0xc49149],[13,4.95,0x79592f],
    [12.6,4.2,0x835f35],[11.7,4.2,0xdcaa5e],[10.8,4.95,0xc99a50],[-4,4.8,0xc28f49],[-4.3,4.5,0xb4693b],[-9,4,0xb86d3f],[-13,2.2,0xb86d3f],[-15,0]],{x:s*3.4,y:v,n:18});
  finishPart(rounds);

  const stroke=44,axis=new V(0,-1,.2),well=new V(0,-118,-15.8);
  mag.position.copy(well);mag.userData={rest:well.clone(),axis:axis.clone()};
  function update(travel,press){
    slide.position.z=stroke*travel;
    const tip=T.MathUtils.smoothstep(travel,.03,.2);
    barrel.position.set(0,-2.6*tip,Math.min(3.4,stroke*travel));barrel.rotation.x=.018*tip;
    shoe.position.z=3*press;shoe.rotation.x=-.05*press;
  }
  return {root,slide,mag,trigger:shoe,dial,update,stroke,axis,well,tail:58,rear:new V(0,16.9,-5),front:new V(0,16.9,-179),
    port:new V(11,5,-87),muzzle:new V(0,0,-188),grip:new V(0,-84,-17)};
}
