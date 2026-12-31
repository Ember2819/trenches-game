  // Hornet, Warden and Longbow as other people carry them. Same lines as the
  // first-person weapons, reduced to what reads across a room.
  function hornet(g){
    const press=0x43484b,fold=0x565b5c,muzzle=-.6;
    // Twin rails and a thin butt behind a square receiver cap.
    g.plate([[0,.016],[-.014,.02],[-.022,.012],[-.02,-.07],[-.006,-.074],[0,-.066]],.018,black,POLY,{bevel:.004});
    for(const s of [-1,1])g.rod(s*.02,.006,-.016,-.232,.004,steel,STEEL,6,0);
    g.plate([[-.196,-.02],[-.196,.036],[-.206,.042],[-.232,.042],[-.232,-.02]],.018,black,POLY,{bevel:.003});
    g.plate([[-.23,-.019],[-.23,.018],[-.38,.018],[-.38,-.019]],.0185,press,WORN,{bevel:.0025,panel:2});
    g.plate([[-.228,.012],[-.232,.042],[-.38,.043],[-.384,.012]],.013,press,WORN,{bevel:.003});
    g.plate([[-.222,-.016],[-.232,-.04],[-.25,-.053],[-.32,-.053],[-.336,-.03],[-.336,-.016]],.0145,black,POLY);
    serviceGrip(g,-.238,black);
    g.plate([[-.335,-.014],[-.335,-.056],[-.381,-.056],[-.381,-.014]],.0165,press,WORN,{bevel:.002});
    const arc=(a,w=.0115,d=.018,f=1)=>[-.358-.42*(1-Math.cos(a)),-.03-.42*Math.sin(a),w,d,a,f];
    g.loose(()=>{
      const n=g.fine?6:3;
      g.stack(Array.from({length:n+1},(_,i)=>arc(.44*i/n)),10,press,WORN,.4,1);
      g.stack([arc(.42,.0135,.021),arc(.455,.0135,.021)],10,black,POLY,.4,3);
      if(g.fine)for(const s of [-1,1])for(const o of [-.008,.004]){
        const line=[];
        for(let j=0;j<=4;j++){const a=.1+j*.08,[z,y]=arc(a);line.push([.0115*s,y+o*Math.sin(a),z-o*Math.cos(a)])}
        g.path(line,.0015,fold,WORN,4);
      }
    });
    // Cocking tube, ribbed tropical guard and the stub of the barrel.
    g.rod(0,.0305,-.38,-.544,.013,press,WORN,10,0);
    const ribs=[[-.386,.02,.018,-.006,.55],[-.394,.027,.023,-.007]];
    if(g.fine)for(let j=0;j<6;j++){const z=-.402-.016*j;ribs.push([z,.0245,.021,-.007,.45],[z-.006,.027,.0232,-.007,1.2])}
    ribs.push([-.506,.026,.022,-.007],[-.517,.018,.016,-.005,.55]);
    g.turn(0,ribs,12,black,POLY,.6);
    g.rod(0,0,-.515,muzzle,.0092,steel,STEEL,10,2);
    g.disc(0,0,muzzle-.0002,.0052);
    // Drum behind, ring in front, on the line of the eye.
    g.block(0,.047,-.24,.024,.012,.026,press,WORN);
    g.turn(0,g.fine?[[-.236,.0072,.0072,.058],[-.236,.011,.011,.058],[-.247,.011,.011,.058],[-.247,.0072,.0072,.058]]:[[-.236,.011,.011,.058],[-.247,.011,.011,.058]],10,fold,WORN,1,0);
    g.plate([[-.534,.016],[-.544,.046],[-.56,.046],[-.562,.016]],.0075,press,WORN);
    g.turn(0,[[-.544,.0098,.0098,.058],[-.544,.013,.013,.058],[-.558,.013,.013,.058],[-.558,.0098,.0098,.058]],10,press,WORN,1,0);
    if(g.fine){
      g.slot(0,.003,.0187,1,-.335,.015,.07);
      g.block(.0185,.003,-.338,.002,.012,.062,bright,STEEL);
      for(const s of [-1,1]){
        g.slot(0,.03,.0132,s,-.306,.005,.13);
        g.pipe([s*.0178,-.012,-.243],[s*.0198,-.012,-.243],.0034,steel,STEEL,6,1,2);
        g.pipe([s*.0178,-.012,-.374],[s*.0198,-.012,-.374],.0034,steel,STEEL,6,1,2);
      }
      g.pipe([-.012,.032,-.494],[-.03,.034,-.494],.0042,steel,STEEL,7,1,0);
      g.pipe([-.026,.033,-.494],[-.044,.036,-.494],.0062,black,POLY,8);
      g.block(0,.053,-.551,.003,.014,.004,dark,STEEL);
    }
    return {name:'Hornet 9',length:-muzzle,mag:[0,-.2,-.39],recoil:.58,
      butt:[0,-.027,0],sight:.058,right:[0,0,.061],left:[0,.001,.078],
      firearm:{bore:[0,0,muzzle],jet:.09,port:[.02,.004,-.336],short:true},
      feed:{kind:'box',grip:[0,-.15,-.376],half:[.0115,.018],axis:[0,-.97,-.24],out:.14},
      handle:{hand:'left',at:[-.036,.038,-.42],pull:[0,-.03,.004]}};
  }

  function warden(g,pump,shell){
    const park=0x474c4d,ash=0x2d3132,muzzle=-.892,tube=-.027;
    // Synthetic stock with a pistol wrist, one billet of steel, two tubes.
    g.turn(0,[[-.004,.019,.05,-.035,.7],[-.018,.0212,.0505,-.034],[-.05,.0205,.043,-.028],[-.1,.0185,.033,-.021],
      [-.15,.0172,.024,-.013],[-.2,.0168,.0195,-.007],[-.262,.0176,.021,-.002,.6]],14,black,POLY,.8,2);
    g.block(0,-.035,-.003,.041,.1,.009,ash,POLY,.003);
    serviceGrip(g,-.299,black);
    g.plate([[-.252,-.024],[-.252,.014],[-.262,.022],[-.46,.022],[-.463,.016],[-.463,-.04],[-.432,-.04],[-.43,-.025]],.0178,park,WORN,{bevel:.004,panel:2});
    g.plate([[-.275,-.02],[-.283,-.044],[-.3,-.054],[-.36,-.052],[-.378,-.034],[-.38,-.02]],.013,black,POLY);
    g.rod(0,0,-.46,muzzle,.0115,park,STEEL,12,2);
    g.rod(0,tube,-.46,-.82,.0138,park,STEEL,12,0);
    g.turn(0,[[-.79,.0138,.0138,tube,.7],[-.793,.0156,.0156,tube],[-.817,.0156,.0156,tube],[-.829,.01,.01,tube,.8]],12,ash,WORN);
    g.plate([[-.762,.008],[-.762,-.032],[-.782,-.032],[-.782,.008]],.016,ash,WORN,{bevel:.002});
    g.disc(0,0,muzzle-.0002,.0094);
    g.plate([[-.826,.008],[-.84,.026],[-.874,.028],[-.88,.008]],.0075,ash,WORN);
    g.block(0,.037,-.868,.003,.02,.006,dark,STEEL);
    for(const s of [-1,1])g.plate([[-.85,.026],[-.857,.046],[-.868,.052],[-.878,.026]],.0012,park,WORN,{x:s*.009,bevel:.0005});
    // Ghost ring over the breech and the row of spares on the left flank.
    g.block(0,.032,-.32,.022,.02,.034,ash,WORN);
    g.turn(0,g.fine?[[-.309,.0064,.0064,.047],[-.309,.0098,.0098,.047],[-.316,.0098,.0098,.047],[-.316,.0064,.0064,.047]]:[[-.309,.0098,.0098,.047],[-.316,.0098,.0098,.047]],10,ash,WORN,1,0);
    for(let j=0;j<5;j++){
      const z=-.334-j*.0236;
      if(j===3)continue;
      g.pipe([-.0305,-.036,z],[-.0305,.016,z],.0101,0xa8271a,POLY,8,1,2);
      g.pipe([-.0305,.016,z],[-.0305,.0275,z],.0109,brass,WORN,8);
    }
    g.block(-.0245,-.006,-.381,.017,.019,.118,black,POLY);
    g.simple();
    if(g.fine){
      g.slot(0,.005,.0179,1,-.381,.02,.074);
      g.block(.0176,.005,-.388,.002,.015,.056,bright,STEEL);
      for(const s of [-1,1]){
        g.slot(0,-.002,.0179,s,-.29,.0032,.05);
        for(const z of [-.283,-.339])g.pipe([s*.0168,-.016,z],[s*.0192,-.016,z],.0036,steel,STEEL,7,1,2);
        for(let j=0;j<5;j++)g.slot(0,-.028-j*.002,.0196,s,-.062-j*.012,.02,.0038);
      }
      g.pipe([.0165,-.014,-.772],[.032,-.014,-.772],.007,ash,WORN,8);
      g.rod(.032,-.014,-.742,-.79,.0095,black,WORN,10);
      g.rod(.032,-.014,-.79,-.807,.0122,black,WORN,12);
      g.disc(.032,-.014,-.8072,.0098,0x8c979b);
    }
    const y=tube+.003,cuts=[[-.516,.018,.018,y,.5],[-.523,.0268,.0252,y]];
    if(pump.fine)for(let j=0;j<8;j++){const z=-.533-j*.0135;cuts.push([z,.0238,.0226,y,.45],[z-.005,.026,.0244,y,1.15])}
    cuts.push([-.648,.0268,.0252,y],[-.662,.0262,.0246,y],[-.668,.017,.017,y,.5]);
    pump.turn(0,cuts,12,black,POLY,.7,0);
    pump.simple();
    pump.turn(0,[[-.636,.0274,.0258,y],[-.648,.0274,.0258,y]],12,0x8a7a5b,POLY,.7,0);
    for(const s of [-1,1])pump.block(s*.0132,tube+.008,-.48,.0026,.008,.086,steel,STEEL);
    shell.pipe([0,-.051,-.36],[0,-.051,-.414],.0098,0xa8271a,POLY,9);shell.pipe([0,-.051,-.352],[0,-.051,-.365],.0106,brass,WORN,9);
    return {name:'Warden 12',length:-muzzle,mag:[0,-.06,-.43],recoil:2.05,
      butt:[0,-.035,0],sight:.047,right:[0,.004,0],left:[0,-.02,-.05],curl:[-.1,-.08,0],
      firearm:{bore:[0,0,muzzle],jet:.27,port:[.021,.005,-.388],short:false},
      feed:{kind:'shell',grip:[0,-.051,-.38],half:[.0098,.0098],axis:[0,-.8,.6],out:.06}};
  }

  function longbow(g){
    const chassis=0x5c6552,ridge=0x737c67,ash=0x2c3032,scrim=0x857a58,muzzle=-1.0;
    // Skeleton stock with a raised comb and a hand's width of daylight.
    g.block(0,-.037,-.01,.036,.108,.018,black,POLY,.004);
    g.plate([[-.018,-.09],[-.018,.012],[-.036,.012],[-.04,-.09]],.0145,chassis,WORN);
    g.plate([[-.034,-.018],[-.034,.006],[-.226,.006],[-.226,-.018]],.0095,ash,WORN);
    g.plate([[-.036,-.084],[-.052,-.082],[-.16,-.026],[-.16,-.014],[-.13,-.018],[-.036,-.058]],.0095,ash,WORN);
    g.plate([[-.044,.008],[-.05,.033],[-.146,.034],[-.166,.018],[-.166,.008]],.0165,black,POLY,{bevel:.004});
    g.plate([[-.222,-.026],[-.222,.016],[-.262,.016],[-.262,-.026]],.0165,chassis,WORN);
    // Trough of the chassis under a round receiver.
    g.plate([[-.26,-.004],[-.262,-.027],[-.283,-.045],[-.32,-.054],[-.378,-.05],[-.392,-.06],[-.478,-.066],[-.482,-.034],[-.502,-.022],[-.502,-.004]],.0185,chassis,WORN,{bevel:.003,panel:3});
    g.rod(0,.001,-.262,-.492,.0178,ash,WORN,12,1);
    g.block(0,.024,-.385,.019,.01,.212,ash,WORN);
    serviceGrip(g,-.299,black);
    g.loose(()=>{
      g.plate([[-.399,-.04],[-.473,-.04],[-.473,-.14],[-.399,-.14]],.0128,ash,WORN);
      g.plate([[-.397,-.134],[-.476,-.134],[-.476,-.148],[-.397,-.148]],.0146,black,POLY);
      if(g.fine)for(const s of [-1,1])for(const z of [-.414,-.436,-.458])g.block(s*.0128,-.094,z,.0016,.074,.011,dark,WORN,0);
    });
    g.plate([[-.5,.012],[-.5,-.026],[-.506,-.03],[-.7,-.03],[-.706,-.024],[-.706,.012]],.0245,chassis,WORN,{bevel:.004,panel:3});
    g.plate([[-.652,.017],[-.652,-.0325],[-.692,-.0325],[-.692,.017]],.0268,scrim,POLY,{bevel:.004});
    g.rod(0,0,-.69,-.93,.0108,ash,STEEL,12,0);
    g.rod(0,0,-.93,muzzle,.0135,ash,WORN,12,2);
    g.disc(0,0,muzzle-.0002,.0056);
    for(const s of [-1,1]){g.rod(s*.017,-.038,-.68,-.86,.005,ash,STEEL,7,0);g.rod(s*.017,-.038,-.856,-.88,.0076,black,POLY,8,2)}
    // Long scope in two rings, blue at one end and nearly black at the other.
    const y=.076;
    for(const z of [-.381,-.49]){g.block(0,.05,z,.026,.036,.022,ash,WORN);g.rod(0,y,z+.011,z-.011,.0205,ash,WORN,12)}
    g.turn(0,[[-.262,.0245,.0245,y],[-.266,.026,.026,y],[-.328,.0245,.0245,y],[-.345,.0165,.0165,y],[-.512,.0165,.0165,y],
      [-.546,.0235,.0235,y],[-.58,.0238,.0238,y]],14,0x2e3132,STEEL,1,0);
    g.disc(0,y,-.264,.0218,0x3c4a5e,true);g.disc(0,y,-.578,.021,0x536990);
    g.pipe([0,.086,-.431],[0,.112,-.431],.0128,black,WORN,12);
    g.pipe([.012,y,-.431],[.036,y,-.431],.0128,black,WORN,12);
    // Bolt handle, swept down behind the port.
    g.pipe([.012,-.002,-.305],[.046,-.022,-.297],.004,steel,STEEL,7,1,0);
    g.pipe([.043,-.02,-.297],[.056,-.028,-.295],.0098,black,WORN,9);
    if(g.fine){
      g.slot(0,.006,.0186,1,-.386,.014,.08);
      g.block(.0165,.006,-.38,.002,.011,.07,bright,STEEL);
      for(let z=-.285;z>-.372;z-=.011)g.block(0,.031,z,.021,.004,.006,ash,WORN,0);
      for(const s of [-1,1]){
        for(let j=0;j<4;j++)g.slot(0,-.006,.0247,s,-.528-j*.032,.009,.022);
        for(let j=0;j<3;j++)g.slot(0,0,.0136,s,-.943-j*.016,.014,.009);
        g.slot(0,-.05,.0187,s,-.435,.018,.056);
        g.pipe([s*.0185,-.02,-.29],[s*.0205,-.02,-.29],.0038,steel,STEEL,7,1,2);
        g.pipe([s*.0185,-.023,-.484],[s*.0205,-.023,-.484],.0038,steel,STEEL,7,1,2);
      }
      for(let j=0;j<4;j++){
        const z=-.066-j*.016;
        g.pipe([-.0215,.014,z],[-.0215,.043,z],.0058,brass,WORN,7,1,2);
      }
      g.block(-.0215,.02,-.09,.011,.011,.068,0x555742,POLY);
      for(const z of [-.657,-.67,-.683])g.block(0,-.0335,z,.048,.003,.0055,0x6d6b46,POLY,0);
    }
    return {name:'Longbow .308',length:-muzzle,mag:[0,-.15,-.436],recoil:1.95,
      butt:[0,-.037,0],sight:y,right:[0,.002,0],left:[0,-.006,-.036],
      firearm:{bore:[0,0,muzzle],jet:.24,port:[.02,.006,-.386],short:false},
      feed:{kind:'box',grip:[0,-.112,-.436],half:[.0135,.038],axis:[0,-1,0],out:.12},
      handle:{hand:'right',at:[.054,.004,-.297],pull:[0,.012,.09]}};
  }
