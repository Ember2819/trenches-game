  /*@@include(actorFieldGuns.js)*/
  /*@@include(actorLateGuns.js)*/
  const squadPrimaries = [viper, kestrel, jackal, breaker, hornet, warden, longbow];

  // Accessories and controls are part of the indexed body. Slides and
  // magazines move independently of the frame.
  function serviceGrip(g, z, color) {
    g.stack([[z, -.035, .015, .027, 0, .6], [z, -.06, .015, .022, .17],
      [z + .009, -.095, .017, .021, .21], [z + .022, -.142, .017, .022, .24],
      [z + .022, -.147, .018, .023, .24, .65]], 12, color, POLY, .67);
    trigger(g, z - .023, -.046, .055);
  }
  function fittings(g, rear, front, port, color) {
    // Rail gaps, captive pins, selector and bolt catch.
    for (let z = rear; z > front; z -= .011) g.block(0, .032, z, .022, .004, .006, color, WORN, 0);
    for (const s of [-1, 1]) {
      for (const z of [rear - .016, port, port - .048])
        g.pipe([.017*s, -.027, z], [.0215*s, -.027, z], .004, dark, STEEL, 7, 1, 2);
      g.pipe([.02*s, -.025, rear - .047], [.024*s, -.037, rear - .024], .004, black, POLY);
    }
    g.slot(0, .001, .0211, 1, port, .019, .074);
    g.block(.0214, -.002, port + .014, .002, .012, .039, bright, STEEL);
    g.block(-.022, -.018, port + .032, .007, .021, .011, black, WORN);
  }
  function viper(g) {
    // Twin guide rods and a skeleton heel, flush with the low comb.
    g.plate([[0, .012], [-.014, .019], [-.059, .017], [-.056, -.012],
      [-.023, -.028], [-.021, -.089], [0, -.085]], .018, black, POLY);
    for (const s of [-1, 1]) g.rod(s*.013, .002, -.036, -.192, .0055, steel);
    g.plate([[-.147, .016], [-.16, .027], [-.406, .027], [-.421, .012],
      [-.412, -.025], [-.157, -.021]], .021, dark, WORN, {bevel:.004});
    g.plate([[-.164, -.012], [-.392, -.01], [-.38, -.085], [-.328, -.085],
      [-.321, -.046], [-.199, -.046], [-.175, -.037]], .018, black, POLY);
    serviceGrip(g, -.238, black);
    // One straight, narrow stick with a steel seam and an oversize floor plate.
    g.loose(() => {
      g.block(0, -.141, -.354, .024, .183, .037, 0x4e5354, WORN);
      g.block(0, -.233, -.354, .029, .012, .043, black, POLY);
      if (g.fine) {
        g.block(0, -.143, -.335, .012, .166, .003, steel, WORN);
        for (const s of [-1, 1]) {
          g.slot(0, -.153, .0122, s, -.364, .136, .0028);
          for (let j=0;j<6;j++) g.slot(0, -.113-.019*j, .0122, s, -.346, .0035, .0035);
        }
      }
    });
    g.turn(0, [[-.395, .022, .026, -.004], [-.41, .025, .032, -.005],
      [-.51, .024, .03, -.004], [-.529, .021, .026, 0]], 12, black, POLY, .55);
    g.block(0, .027, -.338, .02, .007, .34, dark, WORN);
    // Short enclosed reflex sight and recessed, blue-coated objective.
    g.block(0, .04, -.316, .029, .016, .049, black, WORN);
    g.turn(0, [[-.286, .017, .017, .061], [-.29, .019, .019, .061],
      [-.334, .018, .018, .061], [-.344, .019, .019, .061]], 12, 0x303235, STEEL, .78, 0);
    g.disc(0, .061, -.342, .016, 0x477da5);
    g.disc(0, .061, -.287, .016, 0x315265, true);
    // Thick suppressor, split collar and dark end cap.
    g.rod(0, 0, -.52, -.551, .013, steel);
    g.turn(0, [[-.539, .016], [-.548, .021], [-.561, .021], [-.564, .019],
      [-.685, .019], [-.69, .017]], 14, 0x373d42, WORN);
    g.disc(0, 0, -.6904, .006);
    if (g.fine) {
      fittings(g, -.178, -.508, -.34, steel);
      for (const s of [-1, 1]) for (let j=0;j<4;j++) {
        g.slot(0, .006, .0252, s, -.419-j*.026, .009, .018);
        g.slot(0, -.015, .0252, s, -.419-j*.026, .005, .018);
      }
      for (const z of [-.566, -.572, -.578, -.678]) g.rod(0, 0, z, z-.003, .0196, steel, STEEL, 14, 0);
      g.pipe([.018, .061, -.317], [.026, .061, -.317], .009, dark);
      g.block(-.029, .011, -.391, .023, .008, .016, black, POLY);
      g.block(0, -.036, -.517, .023, .036, .012, black, POLY);
    }
    return {name:'Viper 9', length:.69, mag:[0,-.232,-.354], recoil:.53,
      butt:[0,-.031,0], sight:.061, right:[0,0,.061], left:[0,0,.071],
      firearm:{bore:[0,0,-.6904],jet:.067,port:[.022,.002,-.34],short:true},
      feed:{kind:'box',grip:[0,-.16,-.354],half:[.012,.019],axis:[0,-1,0],out:.139},
      handle:{hand:'left',at:[-.025,-.017,-.308],pull:[.006,0,0]}};
  }
  function kestrel(g) {
    const sand=0xb6996c, earth=0x937650, clay=0x736049;
    // Broad folding stock with a raised cheek riser and a dark rubber pad.
    g.plate([[-.01,.014],[-.137,.014],[-.152,.004],[-.24,.004],[-.24,-.047],
      [-.146,-.044],[-.067,-.093],[-.01,-.099]],.023,earth,POLY,{bevel:.005});
    g.block(0,-.042,-.008,.044,.117,.017,black,POLY,.004);
    g.plate([[-.03,.007],[-.043,.023],[-.154,.023],[-.184,-.005],[-.044,-.009]],.025,sand,POLY);
    g.block(0,-.008,-.216,.052,.069,.021,clay,WORN);
    // Continuous extrusion over a separate, deeper polymer lower.
    g.plate([[-.218,.021],[-.23,.028],[-.707,.028],[-.731,.011],[-.701,-.02],
      [-.499,-.023],[-.474,-.032],[-.229,-.03]],.021,sand,WORN,{bevel:.0045,edge:1.19});
    g.plate([[-.235,-.016],[-.487,-.016],[-.476,-.069],[-.385,-.079],
      [-.373,-.046],[-.257,-.046]],.0185,earth,POLY);
    serviceGrip(g,-.299,clay);
    // Short, broad box with pressed ribs. Emit the floor plate with the
    // magazine so the receiver is empty throughout the reload.
    g.loose(()=>{
      g.plate([[-.385,-.04],[-.464,-.04],[-.476,-.167],[-.397,-.176]],.014,0x494b48,WORN);
      g.plate([[-.395,-.17],[-.478,-.161],[-.479,-.171],[-.395,-.18]],.016,black,POLY);
      if(g.fine)for(const s of [-1,1])for(let j=0;j<3;j++){
        const z=-.401-.022*j;
        g.plate([[z,-.077],[z-.008,-.076],[z-.016,-.156],[z-.008,-.157]],.0013,steel,WORN,{x:.014*s,bevel:.0007});
      }
    });
    g.turn(0,[[-.484,.023,.018,-.015],[-.502,.025,.021,-.015],[-.678,.024,.02,-.013],
      [-.703,.018,.014,-.011]],12,earth,POLY,.54);
    g.block(0,.028,-.474,.021,.006,.481,clay,WORN);
    g.rod(0,0,-.698,-.974,.01,dark);
    g.rod(0,0,-.738,-.766,.018,clay);
    g.turn(0,[[-.921,.012],[-.928,.015],[-.982,.015],[-.985,.014]],12,steel,STEEL);
    g.disc(0,0,-.9854,.005);
    // Magnified optic with a long eye cup, power ring, split mounts,
    // capped turrets and a flared objective.
    g.block(0,.04,-.361,.032,.014,.153,black,WORN);
    const y=.076;
    for(const z of [-.312,-.402]){
      g.block(0,.052,z,.025,.028,.024,dark,WORN);
      g.rod(0,y,z+.011,z-.011,.021,dark,WORN,14);
    }
    g.turn(0,[[ -.18,.024,.024,y],[-.185,.026,.026,y],[-.231,.026,.026,y],
      [-.238,.023,.023,y],[-.262,.023,.023,y],[-.285,.016,.016,y],
      [-.422,.016,.016,y],[-.454,.03,.03,y],[-.51,.03,.03,y],
      [-.515,.028,.028,y]],16,0x393b3b,STEEL,1,0);
    g.disc(0,y,-.182,.022,0x474f62,true);g.disc(0,y,-.513,.026,0x536990);
    g.pipe([0,.082,-.36],[0,.108,-.36],.015,black,WORN,12);
    g.pipe([-.019,y,-.36],[.029,y,-.36],.014,dark,WORN,12);
    if(g.fine){
      fittings(g,-.243,-.716,-.409,sand);
      g.block(-.032,.008,-.469,.032,.01,.014,dark,WORN);
      g.block(.03,.004,-.659,.028,.021,.077,clay,WORN);
      g.rod(.043,.004,-.584,-.717,.013,dark);
      g.rod(.043,.004,-.692,-.724,.017,black);
      g.disc(.043,.004,-.7245,.013,0xc2bead);
      for(const s of [-1,1]){
        for(let j=0;j<7;j++)g.slot(0,.01,.0212,s,-.515-.028*j,.008,.02);
        for(let j=0;j<3;j++)g.slot(0,0,.0151,s,-.941-.016*j,.018,.01);
        g.slot(0,.012,.0212,s,-.335,.004,.161);
        g.slot(0,-.031,.0232,s,-.1,.014,.062);
        g.block(s*.025,-.017,-.214,.006,.023,.013,dark,WORN);
        g.block(s*.019,.076,-.312,.007,.008,.022,dark,STEEL);
      }
      for(const z of [-.197,-.214,-.231,-.455,-.497])g.rod(0,y,z,z-.004,z<-.4?.0306:.0266,black,POLY,16,0);
      for(let j=0;j<16;j++){
        const a=j*tau/16;
        g.rod(.023*Math.sin(a),y+.023*Math.cos(a),-.239,-.26,.0017,steel,WORN,5);
      }
      g.pipe([-.004,.093,-.252],[-.012,.113,-.252],.005,dark);
      g.block(0,.018,-.739,.019,.049,.02,dark,WORN);
    }
    return {name:'Kestrel 7.62', length:.985, mag:[0,-.174,-.436], recoil:1.24,
      butt:[0,-.039,0],sight:y,left:[0,0,-.012],
      firearm:{bore:[0,0,-.9854],jet:.217,port:[.022,.002,-.409],short:false},
      feed:{kind:'box',grip:[0,-.132,-.432],half:[.014,.04],axis:[0,-.995,-.1],out:.114},
      handle:{hand:'left',at:[-.025,-.018,-.377],pull:[.008,0,0]}};
  }
  function sidearm(g, slide) {
    const frame=0x92734e, bronze=0xaa8a60;
    g.plate([[-.44,-.008],[-.632,-.008],[-.63,-.03],[-.554,-.03],
      [-.528,-.023],[-.466,-.025],[-.431,-.014]],.015,frame,POLY);
    g.stack([[-.489,-.016,.016,.032],[-.485,-.05,.017,.025,.18],
      [-.472,-.096,.017,.024,.22],[-.466,-.116,.018,.026,.23]],12,frame,POLY,.63);
    g.rod(0,0,-.538,-.648,.008,black);
    g.disc(0,0,-.6484,.005);
    trigger(g,-.509,-.02,.056);
    g.loose(()=>{
      g.stack([[-.486,-.035,.011,.017],[-.465,-.119,.011,.017,.22]],8,dark,STEEL,.38);
      g.stack([[-.465,-.111,.017,.024,.22],[-.463,-.125,.018,.026,.22]],8,black,POLY,.38);
    });
    slide.plate([[-.439,-.012],[-.439,.01],[-.445,.015],[-.634,.015],
      [-.645,.009],[-.645,-.012]],.014,bronze,WORN);
    slide.block(0,.018,-.458,.024,.008,.012,black,STEEL);
    slide.block(0,.018,-.626,.005,.008,.012,black,STEEL);
    if(g.fine){
      for(const s of [-1,1]){
        for(let i=0;i<7;i++)for(const z of [-.452,-.593])
          slide.slot(0,.001,.0141,s,z-.005*i,.02,.0026);
        g.pipe([.014*s,-.019,-.504],[.018*s,-.019,-.504],.006,dark);
        g.block(.016*s,-.017,-.476,.007,.007,.026,steel,WORN);
        g.block(.016*s,-.077,-.477,.004,.057,.032,0x68543e,POLY);
      }
      slide.slot(0,.002,.0142,1,-.528,.016,.033);
      slide.slot(0,.002,.0131,0,-.528,.024,.033);
      slide.block(0,.019,-.633,.003,.004,.003,0xe6e9ad,POLY);
      for(let j=0;j<4;j++)g.block(0,-.031,-.582-.012*j,.022,.004,.006,frame,POLY);
    }
    return {name:'M17',length:.648,mag:[0,-.12,-.463],recoil:1.05,pistol:true,shadowProxy:true,
      butt:[0,-.035,0],sight:.022,right:[0,.038,-.192],left:[-.018,-.019,.021],
      slideCycle:[.044,0,.021,.026,.074],
      firearm:{bore:[0,0,-.6484],jet:.113,port:[.015,.002,-.528],short:true},
      feed:{kind:'box',grip:[0,-.127,-.462],half:[.014,.021],axis:[0,-.97,.243],out:.115},
      handle:{hand:'left',at:[-.018,-.017,-.476],pull:[0,-.006,0]}};
  }
