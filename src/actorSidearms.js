  // The later sidearms in other hands. Outlines are the ones the operator
  // sees, in millimetres forward of the rear of the slide.
  const PI6=Math.PI/6,along=points=>points.map(([u,y])=>[-.44-u/1000,y/1000]);

  function fortyfive(g,slide){
    const blue=0x34383e,satin=0xa09d95,walnut=0x6d4327,black=0x24272b;
    g.plate(along([[-9,-13],[150,-13],[151,-26],[104,-27],[52,-30],[46,-46],[8,-46],[-2,-37],[-9,-25]]),.0108,satin,SATIN,{bevel:.0016});
    g.stack([[-.4635,-.036,.0095,.024],[-.460,-.06,.0098,.0235,.12],[-.4515,-.121,.0096,.0245,.15]],12,satin,SATIN,.5);
    // Beavertail, spur and the arched housing down the back.
    g.plate(along([[4,-24],[-11,-24],[-25,-26],[-24,-30],[-9,-38],[0,-50]]),.008,black,STEEL,{bevel:.0015});
    g.plate(along([[2,-20],[-6,-2],[-15,0],[-16,-4],[-9,-8],[-6,-20]]),.0036,black,STEEL,{bevel:.0008});
    trigger(g,-.516,-.026,.052);
    g.rod(0,0,-.5,-.6305,.0074,0xb4b1a8,SATIN);g.disc(0,0,-.6309,.0056);
    g.loose(()=>{
      g.stack([[-.463,-.036,.0062,.018],[-.4505,-.122,.0062,.018,.15]],8,0xa09d95,SATIN,.4);
      g.stack([[-.4515,-.119,.0098,.023,.15],[-.4505,-.126,.0104,.0245,.15]],8,black,POLY,.4);
    });
    slide.plate(along([[-3,-13],[-3,8],[1,11.4],[179,11.4],[183,7],[183,-26],[152,-26],[149,-13]]),.0116,blue,WORN,{bevel:.0026});
    slide.block(0,.0145,-.4455,.018,.0065,.008,black,STEEL);
    slide.block(0,.0145,-.6085,.0032,.0065,.012,black,STEEL);
    if(g.fine){
      slide.turn(0,[[-.622,.0105,.0105],[-.6262,.0105,.0105]],12,satin,SATIN);
      g.rod(0,-.0176,-.62,-.625,.0068,satin,SATIN,10,2);
      for(const s of [-1,1]){
        for(let i=0;i<9;i++)for(const z of [-.446,-.563])slide.slot(0,-.003,.01175,s,z-.0034*i,.015,.0013);
        slide.disc(s*.0047,.0155,-.4409,.0011,0xeefac3,true);
        // Two walnut panels, each held by a pair of screws.
        g.plate(along([[7,-49],[44,-49],[42,-80],[35,-119],[-10,-113],[-5,-85],[2,-62]]),.0024,walnut,WOOD,{x:s*.0112,bevel:.0012});
        for(const [u,v] of [[24,-57],[13,-108]])g.pipe([s*.0132,v/1000,-.44-u/1000],[s*.0142,v/1000,-.44-u/1000],.0033,satin,SATIN,8);
      }
      slide.slot(0,.0005,.0119,1,-.524,.017,.038);slide.slot(0,.0005,.0116,0,-.524,.016,.038);
      g.block(-.0118,-.0205,-.505,.0026,.0065,.05,black,STEEL);
      g.pipe([-.0105,-.054,-.4875],[-.0135,-.054,-.4875],.0042,black,STEEL,8);
      g.plate(along([[2,-21],[24,-21],[27,-17],[6,-15]]),.0013,black,STEEL,{x:-.0125,bevel:0});
      slide.block(0,.0148,-.6057,.0022,.0024,.001,0xe6f2c4,POLY,0);
    }
    return {name:'M1911 .45',length:.6309,mag:[0,-.12,-.451],recoil:1.24,pistol:true,
      butt:[0,-.035,0],sight:.02,right:[0,.036,-.19],left:[-.018,-.022,.022],
      slideCycle:[.049,.001,.022,.029,.079],
      firearm:{bore:[0,0,-.6309],jet:.135,port:[.013,.003,-.523],short:true},
      feed:{kind:'box',grip:[0,-.125,-.449],half:[.01,.021],axis:[0,-.988,.15],out:.118},
      handle:{hand:'left',at:[-.014,-.0205,-.503],pull:[0,-.006,0]}};
  }

  function machinePistol(g,slide){
    const ink=0x2d3034,resin=0x33363a,gilt=0xc89541;
    g.plate(along([[-19,-25],[-12,-15],[176,-15],[176,-29],[109,-29],[52,-31],[46,-48],[2,-48],[-4,-38]]),.0118,resin,POLY,{bevel:.0018});
    g.stack([[-.4595,-.036,.0132,.029],[-.4615,-.06,.0138,.026,.14],[-.4545,-.09,.0136,.026,.2],[-.449,-.121,.014,.027,.2]],12,resin,CHECKER,.55);
    trigger(g,-.515,-.026,.056);
    g.rod(0,0,-.5,-.6268,.0071,gilt,SATIN);g.disc(0,0,-.6272,.0049);
    // The long stick hangs well below the grip.
    g.loose(()=>{
      g.stack([[-.4595,-.036,.0102,.0185,.14],[-.4405,-.128,.0102,.0185,.2],[-.4275,-.196,.0102,.0185,.19]],8,0x2a2d31,POLY,.36);
      g.stack([[-.4275,-.194,.0118,.0205,.19],[-.4265,-.2,.0126,.0215,.19],[-.4255,-.2045,.0122,.021,.19]],8,0x24272b,POLY,.36);
    });
    slide.plate(along([[-3,-14],[-3,9],[1,12],[181,12],[184,8],[184,-14]]),.0127,ink,WORN,{bevel:.003});
    slide.block(0,.0155,-.4452,.018,.0062,.008,0x2a2d31,STEEL);
    slide.block(0,.0155,-.6205,.0037,.0062,.006,0x2a2d31,STEEL);
    if(g.fine){
      // Gilt chamber in the port, and two vents over the barrel.
      slide.block(.0014,.0062,-.527,.0202,.0126,.033,gilt,SATIN,0);
      for(const u of [160.2,170.2]){slide.slot(0,0,.0122,0,-.44-u/1000,.0092,.0064);g.block(0,.0046,-.44-u/1000,.0092,.006,.0062,gilt,SATIN,0)}
      for(const s of [-1,1]){
        for(let i=0;i<7;i++)slide.slot(0,-.0024,.0129,s,-.447-.0037*i,.017,.0016);
        for(let i=0;i<4;i++)slide.slot(0,-.0024,.0129,s,-.578-.0042*i,.017,.0016);
        slide.disc(s*.0049,.0163,-.4411,.0012,0x9df07e,true);
        for(const [u,v] of [[34,-24],[92,-21]])g.pipe([s*.0112,v/1000,-.44-u/1000],[s*.0123,v/1000,-.44-u/1000],.0018,0x1d2023,STEEL,6);
      }
      slide.pipe([-.0124,-.0026,-.457],[-.0146,-.0026,-.457],.0043,0x77787a,SATIN,8);
      g.block(-.0126,-.0195,-.496,.0022,.0046,.03,0x24272b,STEEL,0);
      slide.block(0,.0163,-.6165,.0026,.0026,.001,0x9df07e,POLY,0);
      for(let j=0;j<4;j++)g.block(0,-.0302,-.574-.0105*j,.02,.0032,.005,resin,POLY,0);
    }
    return {name:'G18C',length:.6272,mag:[0,-.19,-.4285],recoil:.86,pistol:true,
      butt:[0,-.035,0],sight:.0215,right:[0,.035,-.191],left:[-.018,-.021,.022],
      slideCycle:[.043,0,.013,.015,.041],
      firearm:{bore:[0,0,-.6272],jet:.12,port:[.014,.004,-.527],short:true},
      feed:{kind:'box',grip:[0,-.19,-.4285],half:[.012,.019],axis:[0,-.981,.19],out:.18},
      handle:{hand:'left',at:[-.014,-.0195,-.494],pull:[0,-.005,0]}};
  }

  // The part that cycles on the other pistols is the cylinder here, drawn
  // about its own axis so that it can turn and swing out with the crane.
  function revolver(g,wheel){
    const steelTone=0xb0aea7,bright=0xc4c1b8,rubber=0x2b2c2e,deep=0x55544f;
    const z=u=>-.44-u/1000;
    // Full underlug, barrel and vented rib.
    g.turn(0,[[z(104),.0094],[z(199),.0094],[z(200.6),.0082]],14,steelTone,SATIN,1,2);
    g.disc(0,0,z(200.8),.0048);
    g.block(0,-.0145,z(152),.0142,.016,.095,steelTone,SATIN,.0024);
    g.block(0,.0112,z(152),.0078,.0052,.095,steelTone,SATIN,.0008);
    g.plate(along([[166,13],[193,13],[176,21.4],[173,21.4]]),.0017,0x24272b,STEEL,{bevel:0});
    // Top strap, crane wall, recoil shield and the frame under the cylinder.
    g.plate(along([[36,8],[43,14],[106,14],[106,8]]),.0074,steelTone,SATIN,{bevel:.0014});
    g.plate(along([[99.4,13],[106,13],[106,-28],[99.4,-31]]),.0076,steelTone,SATIN,{bevel:0});
    g.plate(along([[8,-41],[3,-31],[15,-23],[27,-1],[36,10],[43,14],[51,14],[51,-31],[103,-31],[102,-39],[50,-42],[45,-50],[8,-50]]),.0074,steelTone,SATIN,{bevel:.0016});
    g.turn(0,[[z(41.6),.0125,.0135,-.0105],[z(46),.0172,.0172,-.0105],[z(51),.0186,.0186,-.0105]],16,steelTone,SATIN);
    trigger(g,z(62),-.034,.041);
    g.plate(along([[9,-26],[15,-3],[2,-1],[-13,-2],[-14,-5],[-4,-10],[-2,-24]]),.0033,deep,STEEL,{bevel:.0008});
    g.plate(along([[40,14],[73,14],[52,16.5],[47,22],[40,22]]),.0066,0x24272b,STEEL,{bevel:0});
    g.stack([[z(24),-.037,.008,.0215],[z(22),-.058,.0135,.0215,.1],[z(18),-.085,.0153,.0215,.2],[z(12),-.11,.0146,.0225,.24],[z(8.5),-.126,.0158,.0245,.24]],14,rubber,CHECKER,.7);
    g.loose(()=>{
      // Six rounds on a loader, drawn where the open cylinder takes them.
      // This piece only ever shows in the hand.
      const x0=-.026,y0=-.0226;
      g.rod(x0,y0,z(22),z(38),.0096,0x24272b,POLY,12);g.rod(x0,y0,z(38),z(51),.0178,0x24272b,POLY,14);
      if(!g.fine)return void g.rod(x0,y0,z(51),z(86),.0155,0xb98a45,STEEL,8);
      for(let j=0;j<6;j++){
        const a=PI6*(2*j+3),x=x0+.0117*Math.cos(a),y=y0+.0117*Math.sin(a);
        g.rod(x,y,z(51),z(80),.0048,0xc6984f,STEEL,8,2);
        g.turn(x,[[z(80),.0044,.0044,y],[z(87),.0033,.0033,y],[z(91),.0012,.0012,y]],7,0xa9613a,STEEL,1,2);
      }
    });
    wheel.turn(0,[[z(52),.0178],[z(53),.0193],[z(96),.0189],[z(98.4),.0166]],18,bright,SATIN);
    if(g.fine){
      wheel.rod(0,0,z(98),z(129),.0026,bright,SATIN,8,2);
      for(let j=0;j<6;j++){
        const a=PI6*(2*j+3),b=a+PI6,x=.0117*Math.cos(a),y=.0117*Math.sin(a);
        wheel.disc(x,y,z(98.6),.0046);wheel.disc(x,y,z(51.7),.0053,0xd4a95c,true);
        // Dark scallops between the chambers read as flutes at arm's length.
        wheel.slot(0,0,.0194,2*b/Math.PI,z(83),.0076,.026);
        wheel.slot(0,0,.0195,2*b/Math.PI,z(59),.0032,.0045);
      }
      for(const u of [121,142,163,182])for(const s of [-1,1])g.slot(0,.0104,.0041,s,z(u),.0026,.0125);
      g.block(0,.0186,z(174.8),.0034,.0042,.0026,0xd6331f,POLY,0);
      g.block(-.009,-.0115,z(35),.0036,.0068,.011,0x24272b,STEEL);
      for(const s of [-1,1]){
        g.block(s*.0034,.0205,z(39.4),.0008,.004,.0008,0xf2efe2,POLY,0);
        g.pipe([s*.0145,-.06,z(22)],[s*.0163,-.06,z(22)],.0036,bright,SATIN,8);
      }
    }
    return {name:'Marshal .357',length:.6408,mag:[0,-.12,-.451],recoil:1.7,pistol:true,wheel:{axis:[0,-.0115],hinge:[-.008,-.029],swing:1.66},
      butt:[0,-.035,0],sight:.022,right:[0,.03,-.187],left:[-.016,-.034,.024],
      slideCycle:[0,0,.02,.03,.08],
      firearm:{bore:[0,0,-.6408],jet:.24,port:[-.022,-.02,-.49],short:true},
      feed:{kind:'wheel',grip:[-.026,-.0226,-.472],half:[.017,.017],axis:[-.24,-.06,.97],out:.1},
      handle:{hand:'left',at:[-.052,-.03,-.515],pull:[.03,.004,0]}};
  }

  // The butterfly knife stands in the fist where a pistol grip would be,
  // with the point past the thumb and the edge away from the wrist.
  function flipper(g){
    const grey=0x7d7f80,steel=0xc4c7ca,brass=0xb98d43,at=(u,y)=>[-.4575-.0012*u-.00015*y,-.074+.001*y-.00015*u];
    const line=points=>points.map(([u,y])=>at(u,y));
    // Two handles side by side, then the blade with its swedge and edge.
    for(const [a,b] of [[-11.6,-.6],[.6,11.6]])g.plate(line([[a,-58],[b,-58],[b,58],[a,58]]),.0052,grey,SATIN,{bevel:.0012});
    g.plate(line([[-10,56],[10,56],[10.6,120],[7,146],[-1,166],[-8.4,132],[-9.6,112]]),.0018,steel,SATIN,{bevel:.0008});
    if(g.fine){
      for(const s of [-1,1]){
        for(const u of [-6,6]){
          for(let j=0;j<7;j++){const [z,y]=at(u,-46+15*j);g.pipe([s*.0050,y,z],[s*.0056,y,z],.0031,0x1b1c1e,POLY,8)}
          const [z,y]=at(u,56);g.pipe([s*.005,y,z],[s*.0068,y,z],.0046,brass,SATIN,10);
        }
        g.plate(line([[2.6,64],[10,64],[10.4,119],[7,143],[1,156]]),.0003,0xe8eaec,SATIN,{x:s*.0019,bevel:0});
      }
    }
    g.loose(()=>g.block(0,-.12,-.45,.004,.004,.004,grey,SATIN,0));
    return {name:'Butterfly knife',length:.5,mag:[0,-.12,-.451],recoil:0,pistol:true,knife:true,
      butt:[0,-.035,0],sight:.02,right:[0,.036,-.19],left:[-.018,-.022,.022],
      firearm:{bore:[0,0,-.5],jet:0,port:[.013,.003,-.5],short:true},
      feed:{kind:'box',grip:[0,-.125,-.449],half:[.01,.021],axis:[0,-.988,.15],out:.118}};
  }
