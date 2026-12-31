// The .45 is a two-tone service pistol: blued slide, satin steel frame, oiled
// walnut. The slide, barrel, hammer, catch and sliding trigger all move.
function m1911(){
  root.name='M1911';bolt.name='Slide';shoe.name='Trigger';
  shoe.position.set(0,0,0);
  const blue=0x2b2f35,deepBlue=0x202329,satin=0x827f79,shade=0x66645f,bright=0x9a988f,coal=0x141618,black=0x2a2e33;
  const slide=bolt,barrel=group(root),hammer=group(root,0,-17.5,5),stop=group(root,0,-20.6,-77.5),rounds=group(mag);
  barrel.name='Barrel';hammer.name='Hammer';stop.name='Slide stop';rounds.name='rounds';
  const along=(u0,u1,outline,c,o={})=>billet(outline,'z',-u1,-u0,c,{b:0,mat:brushed,...o});
  const flat=(outline,x,w,c,o={})=>billet(outline,'x',x-w/2,x+w/2,c,{b:.4,mat:brushed,...o});

  // The slide is cut in lengths along the bore, each with its own section.
  const half=11.6,low=-13.4,top=11.4;
  const crown=[[half,top-.2,6.8],[-half,top-.2,6.8]];
  const full=[[-half,low,.6],[half,low,.6],...crown];
  const gripped=[[-half,low,.6],[half,low,.6],[half,-10.8],[half-.9,-9.8],[half-.9,2.8],[half,3.6],...crown,
    [-half,3.6],[.9-half,2.8],[.9-half,-9.8],[-half,-10.8]];
  along(-3,3,full,blue,{b1:.9});
  along(3,37,gripped,blue);
  along(37,63,full,blue);
  // The port opens over the top right. Inside, the hood locks up flush.
  along(63,104,[[-half,low,.6],[half,low,.6],[half,-2.6,.5],[9.4,-2.6],[9.4,-9],[-9,-9],[-9,5],[-5.6,9],[2.2,9],[2.2,top-.2,.4],[-half,top-.2,6.8]],blue);
  along(104,122,full,blue);
  along(122,146,gripped,blue);
  along(146,150,full,blue);
  // Past the dust cover the recoil spring shows its tunnel under the muzzle.
  along(150,183.4,[[-half,-9,3.4],[-9.4,-14,3],[-9.4,-26.6,9.2],[9.4,-26.6,9.2],[9.4,-14,3],[half,-9,3.4],...crown],blue,{b0:1.1});
  for(const s of sides){
    for(let j=0;j<20;j++){
      const u=j<12?4.4+j*2.55:122.6+(j-12)*2.55;
      slab([[u,-10.2],[u+1.4,-10.2],[u+3.6,3.2],[u+2.2,3.2]],1.04,blue,.31,s*(half-.5),brushed,.012);
    }
  }
  // Fine lines down the flat of the crown kill the glare along the sights.
  for(let j=-4;j<=4;j++)box(deepBlue,j*.98,top-.12,-85,.52,.44,154,.16);
  // Rear face: firing pin stop, its pin, and the end of the extractor.
  billet([[-4.4,-9,.8],[4.4,-9,.8],[4.4,7.4,1.8],[-4.4,7.4,1.8]],'z',2.6,3.5,deepBlue,{b:.3});
  turned([[3.84,0,shade],[3.84,.84,satin],[3.59,1.1,coal],[3.56,1.54,blue],[3.74,1.8,shade],[3.43,2.06]],{y:.6,n:18});
  turned([[3.31,0,deepBlue],[3.31,1.9,shade],[3.48,2.14,blue],[3.48,2.45,coal],[2.8,2.5]],{x:6.9,y:3.2,n:18});
  for(const s of sides){
    box(coal,s*4.59,-2.4,3.02,.56,13,.21);
    for(let j=0;j<6;j++)box(blue,s*7.2,-1.24-1.76*j,3.05,3.96,.75,.46,.21);
  }
  // Low mount rear sight with a square notch, ramped to clear a holster.
  billet([[-9.6,11,.4],[9.6,11,.4],[8.4,17.4,1],[1.75,17.4,.25],[1.75,13.5,.3],[-1.75,13.5,.3],[-1.75,17.4,.25],[-8.4,17.4,1]],'z',-9.5,-1,black,
    {b:.35,warp:([x,y,z])=>[x,y>12?mix(y,12.2,clamp((-3.8-z)/6.4)):y,z]});
  billet([[-9.8,10.2,.4],[9.8,10.2,.4],[8.8,12.1,.6],[-8.8,12.1,.6]],'z',-13,-.6,black,{b:.3});
  flat([[163,10.8],[180,10.8],[180,11.9,.4],[169.4,17.3,.8],[166.6,17.3,.4]],0,3.3,black,{b:.3});
  for(const s of sides){
    cyl(0xd8f0c8,s*4.7,15.3,-.85,.92,.36,'z',16,.92,glowing);
    lampSeat(s*4.7,15.3,-1,.92);
  }
  cyl(0xd8f0c8,0,15.1,-166.05,1.02,.4,'z',16,1.02,glowing);
  // Muzzle bushing, its keyed skirt, and the knurled spring plug below.
  turned([[-183,7.6,coal],[-183,10.4,satin],[-186.2,10.4,satin,.02],[-187,9.6,bright],[-187,7.5,coal]],{n:40,mat:brushed});
  billet([[-6.6,-9,1],[6.6,-9,1],[7.4,-14,2],[-7.4,-14,2]],'z',-186.2,-182.8,satin,{b:.6,mat:brushed});
  turned([[-180,7.4,coal],[-184.6,7.4,shade,.01],[-185.3,6.7,satin],[-185.3,4.6,shade],[-184.4,4.4,coal],[-184.4,0]],{n:28,y:-17.6,flutes:14,land:3});
  print(-half-.09,-2.6,-84,40,9.4,['M1911','CAL .45 AUTO'],'#a9aba6');
  print(half+.09,-8.2,-106,30,4,['MODEL OF 1911'],'#a9aba6');
  finishPart(slide);
  lettering(slide);

  // Match barrel. The hood fills the port and the link tips it on the way back.
  turned([[-61,7.4,shade],[-61.5,8.6,bright],[-105,8.6,bright,.01],[-107,7.35,satin],[-188.6,7.35,bright,.015],[-190,6.7,bright],
    [-190.4,6.1,bright],[-189.6,5.75,shade],[-189.4,5.7,coal],[-172,5.6,coal],[-172,0]],{n:44,mat:brushed});
  billet([[-6.4,2],[6.4,2],[6.4,7.4,1.6],[4,9.6,2.4],[-4,9.6,2.4],[-6.4,7.4,1.6]],'z',-103,-59.5,bright,{b:.5,mat:brushed});
  box(coal,0,9.63,-101.8,8,.24,1);
  print(8.72,0,-85,24,3.6,['.45 ACP'],'#4a4a45');
  finishPart(barrel);
  lettering(barrel);

  // Frame. The dust cover and the rails first, then the hollow grip.
  along(60,151,[[-10.9,-13.2],[10.9,-13.2],[10.9,-20,3],[9.3,-27,8.4],[-9.3,-27,8.4],[-10.9,-20,3]],satin,{b0:1.2});
  flat([[-9.5,-13.2,.5],[66,-13.2],[66,-27.2],[104,-27.4],[104,-29,1],[52,-30.5,3],[46,-38,5],[47,-46],[8,-46],[-1,-38,6],[-6,-31,5],[-9.5,-24,2]],0,21.8,satin,{b:.8});
  // Backstrap, frontstrap and both sides of the well.
  flat([[8,-44],[47,-44],[47.4,-60,8],[45,-74,20],[35.4,-124.4,1.4],[-14.6,-117,1.4],[-9,-86,30],[-2.6,-62,16],[-2,-50,6]],0,20.2,satin,{b:4.6});
  // The guard is a bent strip, thinner where the finger goes in.
  flat(strip([[104,-27],[107.4,-33],[106.4,-44],[100,-52],[88,-55.6],[70,-56.3],[55,-55.6],[44,-52.6]],t=>2.2+.5*Math.abs(2*t-1)),0,9.4,satin,{b:1.7});
  // Upswept grip safety with a raised pad, over a ribbed mainspring housing.
  billet([[-3,-22.6,1],[-11,-24.2,3],[-23.4,-25.9,1.3],[-24.6,-28.6,1.6],[-15,-32.8,6],[-5.4,-38.6,8],[-.6,-47,8],[-2,-56,6],[-5,-64,2],[3,-66],[9,-50],[4,-30]],
    'x',-9.6,9.6,black,{b:3.6,mat:brushed,warp:([x,y,z])=>[x*(1-.34*ease(9,24,z)),y,z]});
  billet([[-3.6,-64,1],[5,-64],[3,-118.6],[-14.8,-116.4,1],[-10,-88,20],[-5,-68,6]],'x',-8.2,8.2,black,{b:2.8,mat:brushed});
  for(let j=0;j<21;j++){
    const v=-68-2.3*j,u=mix(-5.2,-15,clamp((-v-66)/54))-.5*sin(PI*clamp((-v-66)/54));
    box(0x33373b,0,v,-u,10.4,1.15,1.1,.4,.19);
  }
  for(let j=0;j<19;j++){
    const v=-64-2.7*j;
    box(shade,0,v,-mix(46.9,36.6,clamp((-v-66)/54)),11,1.2,1,.4,.21);
  }
  // Walnut. Two diamonds are left smooth round the screws.
  for(const s of sides){
    const rows=[],n=18;
    for(let k=0;k<=n;k++){
      const t=k/n,v=mix(-33.6,-118.4,t),end=Math.min(t,1-t)*n/3;
      const a=mix(4.6,-10.8,ease(.08,1,t))+3.4*(1-ease(0,.13,t)),b=mix(41.9,32,ease(.1,1,t))-2.4*(1-ease(0,.1,t)),row=[];
      const rise=Math.sqrt(clamp(1-(1-Math.min(1,end))**2.4));
      for(let i=0;i<=14;i++){
        const w=i/14,e=Math.abs(2*w-1),u=mix(a,b,w);
        const x=10.2+rise*(5.5-1.5*(1-ease(0,.3,t)))*(1-e**3.6)**.62;
        row.push([s*x,v,-u,0xffffff,1,(u+34)/104,(v+130)/104]);
      }
      rows.push(row);
    }
    loft(rows,walnut(),false,s<0);
    for(const [u,v] of [[20.4,-45],[9.8,-108]]){
      turned(s>0?[[16.5,0,coal],[16.5,1.6,coal],[17,1.7,bright],[17,3.1,satin,.02],[16.4,3.5,shade],[15.4,3.6,coal]]:
        [[-15.4,3.6,coal],[-16.4,3.5,shade],[-17,3.1,satin,.02],[-17,1.7,bright],[-16.5,1.6,coal],[-16.5,0]],{axis:'x',y:v,z:-u,n:22});
      cyl(coal,s*16.7,v,-u,1.7,.6,'x',6);
    }
  }
  // Pins, catch, and the thumb safety with its ledge.
  for(const s of sides){
    for(const [u,v,r] of [[-2,-20.6,1.9],[12.4,-26.4,1.6],[-9.4,-113.6,1.7]]){
      cyl(shade,s*(v<-100?8.3:10.95),v,-u,r,.5,'x',16);
      cyl(coal,s*(v<-100?8.55:11.2),v,-u,r*.45,.2,'x',10);
    }
  }
  turned([[11.9,0,shade],[11.9,2.4,shade,.02],[11.5,3,satin],[10.4,3.1,coal],[10.4,0]],{axis:'x',y:-20.6,z:-77.5,n:22,mat:brushed});
  cyl(black,-11.7,-17.9,-33,1.5,9,'z',14);
  turned([[-9,4.2,coal],[-12.6,4.2,coal],[-13.2,3.7,0x33373b],[-13.2,0]],{axis:'x',y:-46.4,z:-49.6,n:22,flutes:11});
  flat([[-6.4,-27,1.6],[4,-27,1.6],[8,-20.4,3],[27.4,-17.2,1.4],[27.8,-13.9,.8],[4,-13.9,2],[-3.4,-15.4,2],[-6.4,-20,2]],-11.7,1.7,black);
  billet([[7.6,-17.6,.8],[27.4,-16.9,.8],[27.8,-14.2,.7],[7.6,-14.2,.7]],'x',-16.8,-11,black,{b:.6});
  for(let j=0;j<7;j++)box(0x363a3e,-14.3,-14.05,-10.6-j*2.3,4.6,.7,1.1,.3);
  cyl(shade,-12.6,-20.6,2,2.2,.5,'x',16);
  // Lanyard-less floor of the well, and dirt where the rails run.
  box(coal,0,-13.6,-30,18,.7,78);
  for(const s of sides)box(coal,s*10.98,-13.5,-66,.4,.55,150);
  print(-11,-17.6,-114,42,3.6,['PROPERTY OF 2ND BTN'],'#33332f');
  print(11,-18,-112,32,4,['N° 419 283'],'#33332f');
  finishPart(root);
  lettering(root);

  // Long, light trigger with three lightening holes. It slides, never swings.
  billet([[62,-32],[76.4,-32,1.4],[78.4,-40,5],[77,-50,5],[74.6,-54.4,1],[72.4,-54.4,1],[72,-47],[62,-46]],'x',-3.5,3.5,satin,{b:.7,mat:brushed});
  for(const [u,v,r] of [[72.6,-36.2,2],[74,-41.4,1.8],[73.3,-46.4,1.5]])for(const s of sides)cyl(coal,s*3.52,v,-u,r,.16,'x',16);
  for(let j=0;j<6;j++)box(shade,0,-36-j*2.5,-77.8+.26*(j-2.4)**2*.36,5,.7,.7,.2);
  finishPart(shoe);

  // Rowel hammer, drawn cocked. It turns forward to strike.
  billet([[4,-4.4,2],[4.6,3,2],[-4,10.4,3],[-9.4,14.4,2],[-13.4,9.2,2],[-9,2,4],[-4.6,-4.4,2]],'x',-3.1,3.1,black,{b:.7,mat:brushed});
  turned([[3.1,3.1,coal],[3.1,6,coal,.02],[2.5,6.6,0x33373b,.02],[-2.5,6.6,0x33373b],[-3.1,6,coal],[-3.1,3.1,coal],[3.1,3.1]],{axis:'x',y:12,z:12.4,n:26});
  for(let j=0;j<6;j++){const a=.2+j*.24;box(0x3a3e42,0,12+6.5*sin(a),12.4+6.5*cos(a),5.4,.5,.9,.2,-a)}
  finishPart(hammer);

  // Slide stop. The lever turns on the pin that also holds the link.
  flat([[-6,-3.4,3],[5,-3.6,3],[5,3.6,3],[-10,3.8,2],[-37,6.4,.6],[-39,3.4,1],[-30,1,3],[-12,-1.4,4]],-11.7,1.7,black);
  billet([[-38.4,2.6,.8],[-29,2,1],[-29,5.8,.8],[-38.4,6.4,.8]],'x',-14.6,-11,black,{b:.6});
  for(let j=0;j<5;j++)box(0x363a3e,-13.4,5.9,30.6+j*1.7,2.2,.8,.8,.2);
  finishPart(stop);

  // Seven rounds. The tube stands on the rake of the grip.
  const lean=-Math.atan(.2);
  const tube=group(mag);tube.rotation.x=rounds.rotation.x=lean;
  billet([[-6.7,-17.4,3.4],[6.7,-17.4,3.4],[6.7,17.4,3],[-6.7,17.4,3]],'y',-3,99,0x55585a,{b:.4});
  for(const s of sides)for(let j=0;j<6;j++){cyl(coal,s*6.72,16+j*11.6,-3.4,1.5,.14,'x',14);cyl(0xa27a3c,s*6.76,16+j*11.6,-3.4,1.1,.12,'x',12)}
  for(const s of sides)billet([[s*4.6,-15],[s*6.8,-15],[s*6.8,8,1],[s*4.6,4,1]],'y',98,103,0x55585a,{b:.5});
  box(0xa3743a,0,95,-2,10.6,3,28,1);
  billet([[-8.6,-23,4],[8.6,-23,4],[9.4,21,5],[-9.4,21,5]],'y',-9.4,-2.4,black,{b:1.6,mat:poly});
  for(const s of sides)box(0x33373b,s*9.1,-5.4,-2,.5,.8,32,.2,0,0,0,poly);
  finishPart(tube);
  cartridge45(0,104,-1.6);
  finishPart(rounds);

  hammer.rotation.x=0;
  const stroke=46,axis=new V(0,-1,.2),well=new V(0,-118,-15.8);
  mag.position.copy(well);mag.userData={rest:well.clone(),axis:axis.clone()};
  function update(travel,press,lock=0,release=0,fall=0){
    slide.position.z=stroke*travel;
    const tip=T.MathUtils.smoothstep(travel,.03,.2);
    barrel.position.set(0,-2.2*tip,Math.min(4.2,stroke*travel));barrel.rotation.x=.016*tip;
    shoe.position.z=2.3*press;
    stop.rotation.x=-.075*lock;
    // Struck, then ridden back down past its notch by the returning slide.
    hammer.rotation.x=.3-1.13*fall*(1-T.MathUtils.smoothstep(travel,0,.3))+.2*T.MathUtils.smoothstep(travel,.1,.45);
  }
  update(0,0);
  return {root,slide,mag,trigger:shoe,update,stroke,axis,well,rear:new V(0,16.1,-5),front:new V(0,16.1,-168),
    port:new V(10,4,-84),muzzle:new V(0,0,-191),grip:new V(0,-84,-17)};
}
// A short fat round lying in the lips, nose to the ramp.
function cartridge45(x,y,z){
  turned([[z+15,0,0x96794e],[z+15,2.1,0x6e502d],[z+14.8,2.5,0xc69a52],[z+15,5.4,0xe3b36c],[z+14.2,5.95,0xc49149],[z+13,5.95,0x79592f],
    [z+12.6,5,0x835f35],[z+11.6,5,0xdcaa5e],[z+10.6,5.95,0xc99a50],[z-7.6,5.95,0xc28f49],[z-7.9,5.7,0xb4693b],
    [z-11,5.5,0xb86d3f],[z-14.4,4.2,0xb86d3f],[z-16.4,2.1,0xa9613a],[z-17,0]],{x,y,n:20});
}
