// Six-inch revolver in polished steel. The cylinder turns one chamber and the
// hammer comes back after every shot. To load, the whole crane swings out.
function magnum(){
  root.name='Marshal .357';shoe.name='Trigger';shoe.position.set(0,0,0);bolt.name='Extractor';
  const steelTone=0x7f7e7a,bright=0x94938e,shade=0x62615d,deep=0x4c4b48,coal=0x101213,black=0x2a2d31,rubberTone=0x2c2d2f,band=0x3b3d3f;
  const hammer=group(root,0,-19,-12),crane=group(root,-8,-29,0),wheel=group(crane,8,17.5,0),star=group(wheel),rounds=group(mag),latch=group(root),grain=stippled();
  hammer.name='Spurred hammer';crane.name='Crane';wheel.name='Cylinder';star.name='Spent cases';rounds.name='rounds';latch.name='Cylinder latch';
  // Only the brass leaves the wheel. The extractor travels with it,
  // then returns to the rear face of the empty cylinder.
  wheel.add(bolt);
  const along=(u0,u1,outline,c,o={})=>billet(outline,'z',-u1,-u0,c,{b:.5,mat:brushed,...o});
  const flat=(outline,x,w,c,o={})=>billet(outline,'x',x-w/2,x+w/2,c,{b:.6,mat:brushed,...o});

  // Barrel, full underlug and rib are one forging. Vents pass under the rib.
  along(104,199.6,[[3.9,13.6,.5],[-3.9,13.6,.5],[-3.9,9.4,1.4],[-9.4,5.4,5],[-9.4,-5.6,4],[-7.4,-9,3],[-7.8,-15,2],[-6.6,-22.4,5.4],[6.6,-22.4,5.4],[7.8,-15,2],[7.4,-9,3],[9.4,-5.6,4],[9.4,5.4,5],[3.9,9.4,1.4]],
    steelTone,{b0:1.8,b1:.2});
  for(const s of sides)for(const u of [121,142,163,182])
    billet([[u-6.4,9.6,1.1],[u+6.4,9.6,1.1],[u+6.4,11.8,1.1],[u-6.4,11.8,1.1]],'x',s*3.86-.12,s*3.86+.12,coal,{b:.04});
  for(let j=-3;j<=3;j++)box(shade,j*.92,13.62,-148,.42,.32,86,.12);
  turned([[-196,7.2,shade],[-199.8,7.2,bright],[-200.8,6.3,bright],[-200.6,5,shade],[-198.8,4.7,coal],[-176,4.5,coal],[-176,0]],{n:44,mat:brushed});
  cyl(coal,0,-15.6,-199.62,2.5,.3,'z',18);
  // Ramp with a red insert, pinned into the rib.
  flat([[166,13.4],[193,13.4],[193,14.6,.6],[176,21.6,1.4],[173.6,21.6,.5],[173.6,15]],0,3.4,black,{b:.35});
  billet([[173.4,16.6],[176.4,16.6],[176.4,21.7,.6],[173.4,21.7,.3]],'x',-1.72,1.72,0xd6331f,{b:.2,mat:glowing});

  // Frame. The window for the cylinder is left between four walls.
  flat([[36,9,2],[43,14.2,2],[105,14.2],[105,8.7],[96,8.4],[52,8.4],[50,7]],0,14.8,steelTone,{b:1.6});
  flat([[99.4,13],[106,13],[106,-21,3],[104,-31,4],[99.4,-31]],0,15.2,steelTone,{b:1.2});
  flat([[8,-39,6],[2.4,-33,4],[3.4,-27.4,2.4],[14,-24.6,5],[16,-14,6],[26,-1,8],[36,10.4,3],[43,14,3],[51,14],[51,-31],[102,-31],[104,-34,3],[100,-39.6,4],[50,-42,5],[46,-50],[8,-50]],0,14.8,steelTone,{b:1.7});
  // Recoil shield. It rounds out to cover the back of the chambers.
  along(41.6,51.2,[[-16.4,-3,12],[16.4,-3,12],[16.4,-25,11],[9,-33,6],[-9,-33,6],[-16.4,-25,11]].map(([x,y,r])=>[x,y+2,r]),steelTone,{b0:.3,b1:5});
  billet([[-7.2,-42],[7.2,-42],[7.2,-52,3],[-7.2,-52,3]],'z',-47,-8,steelTone,{b:1,mat:brushed});
  flat(strip([[100,-35],[104.4,-42],[102.4,-52],[93,-58],[78,-59.6],[62,-58.6],[46,-53]],t=>2.2+.5*Math.abs(2*t-1)),0,8.6,steelTone,{b:1.7});
  // Adjustable rear sight, screwed into the top strap, outlined in white.
  flat([[40,14],[73,14,.8],[73,15.6,.6],[52,16.6],[47,18.4],[40,18.4]],0,9.6,black,{b:.5});
  billet([[-8.6,14.6,.8],[8.6,14.6,.8],[8.6,22,1],[1.9,22,.2],[1.9,17.8,.2],[-1.9,17.8,.2],[-1.9,22,.2],[-8.6,22,1]],'z',-43.4,-39.6,black,{b:.4,mat:brushed});
  for(const [x,y,w,h] of [[-2.35,19.9,.55,4.2],[2.35,19.9,.55,4.2],[0,17.3,5.2,.55]])box(0xe4e2d6,x,y,-39.5,w,h,.16,0,0,0,0,glowing);
  cyl(deep,0,16.4,-66,2.1,.5,'y',16);box(coal,0,16.7,-66,3.4,.3,.6);
  cyl(deep,8.8,18.4,-41.5,1.5,.6,'x',14);
  // Side plate, its screws, and the pin the hammer turns on.
  flat([[12,-22,3],[24,-6,5],[38,5,4],[46,4,3],[46,-28,4],[38,-38,6],[14,-38,5]],7.36,.36,bright,{b:.16});
  for(const [u,v] of [[42,0],[40,-33.4],[17,-31]]){turned([[8.5,0,shade],[8.5,1.9,shade],[8.2,2.3,deep],[7.4,2.4,coal]],{axis:'x',y:v,z:-u,n:20});box(coal,8.52,v,-u,.12,.5,3.6,0,.5)}
  for(const s of sides)cyl(shade,s*7.5,-19,-12,1.8,.5,'x',18);
  turned([[7.7,0,shade],[7.7,2.4,shade],[7.4,3,deep]],{axis:'x',y:-39,z:-76,n:18});
  print(-9.5,-.2,-152,58,7,['MARSHAL 357'],'#3b3a37');
  print(9.5,-.2,-150,52,4.6,['.357 MAGNUM CTG'],'#3b3a37');
  print(-7.5,-36.4,-78,20,3.2,['K 40357'],'#3b3a37');
  trim();
  // Inset along the slope of the recoil shield, under the rear blade.
  const slope=-Math.atan(.88);
  box(shade,0,5.1,-31.23,9.36,12.55,.86,.39,slope);
  box(deep,0,5.47,-31.07,7.82,11.45,.68,.29,slope);
  for(let j=0;j<5;j++)box(steelTone,0,3.05+1.24*j,-28.37-1.091*j,6.57,.89,.53,.23,slope);
  for(const s of sides)box(deep,s*6.13,5.15,-31.29,.48,11.51,.49,.18,slope);
  finishPart(root);
  // Rubber stocks with a palm swell, three finger grooves and a steel cap.
  const n=34,rows=[];
  for(let k=0;k<=36;k++){
    const t=k/36,v=mix(-37,-126,t),g=ease(.12,.22,t)*(1-ease(.88,.97,t));
    const groove=.5+.5*cos((v+60.4)*2*PI/22.4);
    const front=mix(45.6,37.4,ease(.1,1,t))+1.6*(2*groove-1)*g+2.6*ease(.88,1,t);
    const back=mix(2.4,-3,ease(0,.2,t))-mix(0,13.6,ease(.18,1,t))-1.4*sin(PI*clamp((t-.3)/.5));
    const w=mix(8,15.4,ease(-.04,.27,t))-1.6*ease(.45,.8,t)+1.9*ease(.82,1,t),row=[];
    const shut=1-ease(.965,1,t)*.16;
    for(let i=0;i<=n;i++){
      const a=i/n*2*PI,c=cos(a),s=sin(a),p=Math.sign(s)*Math.abs(s)**.72,q=Math.sign(c)*Math.abs(c)**.78;
      const u=(front+back)/2+(front-back)/2*q*shut,x=w*p*shut;
      row.push([x,v,-u,groove>.8&&c>.4?band:rubberTone,1,u/17,(v+x*.4)/17]);
    }
    rows.push(row);
  }
  loft(rows,grain,true,true);
  billet([[-11.6,-9,8],[11.6,-9,8],[11.6,34.6,8],[-11.6,34.6,8]],'y',-127.2,-125.4,rubberTone,{b:.8,mat:poly});
  for(const s of sides)turned(s>0?[[15.9,0,bright],[15.9,3.6,bright],[15.7,4,shade],[14.6,4.1,coal]]:[[-14.6,4.1,coal],[-15.7,4,shade],[-15.9,3.6,bright],[-15.9,0]].map((r,i,a)=>[r[0],r[1],a[Math.min(i+1,3)][2]||bright]),{axis:'x',y:-60,z:-20.4,n:26,mat:brushed});
  finishPart(root);
  lettering(root);

  // Fluted cylinder. The front carries the yoke, the back the ratchet.
  const radius=19.3,pitch=11.7,back=-52.4,nose=-98.4;
  turned([[back,17.9,shade],[back,18.8,bright,.01],[back-.8,radius,steelTone],[-66,radius,steelTone],[-69,radius,steelTone,0,1.4],[-73,radius,steelTone,0,3.7],
    [nose+4,radius-.4,steelTone,0,3.7],[nose+1.2,radius-1.6,bright,0,3],[nose,radius-3,shade,0,1.8],[nose,0]],{n:96,flutes:6,land:3,soot:.35,mat:brushed});
  // The faces are closed by discs so that nothing shows through a chamber.
  cyl(steelTone,0,0,back-.3,18.2,.5,'z',48,18.2,brushed);
  for(let j=0;j<6;j++){
    const a=PI/2+j*PI/3,x=pitch*cos(a),y=pitch*sin(a);
    cyl(coal,x,y,nose-.05,4.75,.24,'z',22);
    turned([[nose+.1,5.3,shade],[nose-.12,5.2,bright],[nose-.16,4.75,shade]],{x,y,n:22,mat:brushed});
    cyl(coal,x,y,back-.02,5.1,.24,'z',22);
    turned([[back+.09,4.75,deep],[back+.21,5.04,bright],[back+.12,5.41,shade],[back-.18,5.54]],{x,y,n:16,mat:brushed});
    // Bolt notches sit just behind the start of each flute.
    const b=a+PI/6;
    box(coal,(radius-.32)*cos(b),(radius-.32)*sin(b),-59,3.4,1.1,4.6,.3,0,0,b-PI/2);
  }
  turned([[-97,6,shade],[-104.4,6,steelTone,.01],[-105,5.3,shade],[-105,2.6,coal],[-130,2.6,bright],[-131,2,bright],[-131,0]],{n:26,mat:brushed});
  finishPart(wheel);
  // Yoke arm, from the pivot under the barrel up to the axis.
  billet([[-6.4,-3.4,3],[5.6,-3.4,3],[12.4,14,5],[10,24,6],[4.6,24,6],[1,14,5],[-6.4,4,3]],'z',-104.2,-99.4,steelTone,{b:1,mat:brushed});
  finishPart(crane);
  // The cases leave together, pushed by the star.
  for(let j=0;j<6;j++){
    const a=PI/2+j*PI/3,x=pitch*cos(a),y=pitch*sin(a);
    turned([[back+1.5,0,0xa99a76],[back+1.5,2.2,0x8d7c58],[back+1.35,2.5,0x6e502d],[back+1.5,2.7,0xd4a95c],[back+1.5,5.1,0xe3b56e],[back+1.1,5.5,0xc49149],
      [back+.2,5.5,0x8b6a38],[back+.1,4.8,0xc99a50],[back-31,4.8,0xb98b48],[back-31.6,4.4,0x3a2c1c],[back-31.6,0]],{x,y,n:20});
  }
  finishPart(star);
  turned([[back+1.32,0,deep],[back+1.32,1.52,bright],[back+.94,2,shade],[back+1.1,2.4,shade],
    [back+.8,4.6,bright,0,.9],[back+.34,6.09,bright,0,1.39],[back-.2,6.09]],{n:36,flutes:6,land:1,mat:brushed});
  const teeth=[];
  for(let i=0;i<6;i++)for(const [a,r] of [[-.23,5.1],[-.047,8.5],[.047,8.5],[.23,5.1]]){
    const t=PI*i/3+a;teeth.push([r*cos(t),r*sin(t)]);
  }
  cross(teeth,back+.17,.68,bright,.12,brushed);
  cyl(shade,0,0,back-18,1.9,36,'z',14);
  finishPart(bolt);

  // Case-coloured trigger and hammer.
  billet([[60,-33],[72,-33,2],[77.4,-39,7],[78,-46,7],[75,-55,2],[72.4,-55.4,1.4],[73,-47,7],[70,-39,5],[60,-38]],'x',-3.6,3.6,deep,{b:1.3,mat:brushed});
  finishPart(shoe);
  billet([[-3,-7,3],[6,-6,3],[10,4,4],[11.4,15,2],[8,17,1.4],[1.4,14.4,3],[-5,16.4,4],[-13.6,16.2,1.2],[-14.2,13.8,1.2],[-6.4,10,5],[-3.4,2,5]],'x',-3.3,3.3,deep,{b:.9,mat:brushed});
  billet([[-3.2,15.9],[-13.4,16.7,1],[-14.4,14.4,1],[-6,13]],'x',-4.8,4.8,deep,{b:.7,mat:brushed});
  for(let j=0;j<5;j++)box(0x5c5a56,0,16.8+.06*j,5.4+j*1.7,8.4,.7,.8,.25,.05);
  finishPart(hammer);
  billet([[29,-9,2],[40,-7.6,1.6],[41,-14,1.6],[30,-15.4,2]],'x',-11,-7,black,{b:1.1,mat:brushed});
  for(let j=0;j<4;j++)box(0x3d4146,-11.1,-11.6,-31.8-j*2,.6,5,.8,.25);
  finishPart(latch);

  // Speedloader: a knurled knob, a drum and six fresh rounds, nose first.
  const drum=group(mag);drum.rotation.x=rounds.rotation.x=PI/2;
  turned([[30,0,black],[30,8.6,black],[29,9.6,black,0,.9],[17,9.6,black,0,.9],[16,8.4,coal],[15,8.4,coal],[14.6,17,black],[13.6,17.8,band],[3,17.8,black],[2,16.8,coal],[2,0]],{n:54,flutes:18,land:2,mat:poly});
  cyl(0xb5271c,0,0,30.2,5.4,.5,'z',22,5.4,poly);
  finishPart(drum);
  for(let j=0;j<6;j++){
    const a=PI/2+j*PI/3,x=pitch*cos(a),y=pitch*sin(a);
    turned([[2.4,5.5,0xc49149],[1.4,5.5,0x8b6a38],[1.2,4.8,0xc99a50],[-29,4.8,0xc6984f],[-29.4,4.6,0xb4693b],[-33,4.4,0xb86d3f],[-38,3.2,0xa9613a],[-40.6,1.9,0xa9613a],[-40.8,0]],{x,y,n:18});
  }
  finishPart(rounds);

  // The palm carries the loader the way it would carry a magazine, so the
  // axis it travels on is the one out of the grip.
  const axis=new V(0,-1,.2),well=new V(0,-118,-15.8);
  mag.position.copy(well);mag.userData={rest:well.clone(),axis:axis.clone()};mag.visible=false;
  const smooth=T.MathUtils.smoothstep;
  function update(travel,press,lock=0,release=0,fall=0,rack=0,wheelhouse=null){
    const open=wheelhouse?.open||0,turn=wheelhouse?.turn||0;
    crane.rotation.z=1.66*open;
    wheel.rotation.z=PI/3*turn+(wheelhouse?.spin||0);
    bolt.position.z=star.position.z=wheelhouse?.push||0;
    star.visible=wheelhouse?.loaded??true;
    latch.position.z=-2.2*release;
    hammer.rotation.x=.52*(wheelhouse?.cock??0)-.08;
    shoe.position.z=0;shoe.rotation.x=-.12*press;
  }
  update(0,0);
  return {root,slide:wheel,mag,trigger:shoe,crane,wheel,star,hammer,update,stroke:0,axis,well,wheeled:true,
    rear:new V(0,20.4,-41),front:new V(0,20.4,-174),port:new V(-26,-22,-50),muzzle:new V(0,0,-201),grip:new V(0,-84,-17)};
}
