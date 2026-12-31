  function eagleFinish(g,rnd){
    g.save();
    g.translate(0,512);g.beginPath();g.rect(0,0,216,64);g.clip();
    const shade=g.createLinearGradient(0,0,0,32);
    shade.addColorStop(0,'#aaafb3');shade.addColorStop(.25,'#f7fafc');
    shade.addColorStop(.65,'#bec3c8');shade.addColorStop(1,'#83898e');
    g.fillStyle=shade;g.fillRect(0,0,216,32);
    g.fillStyle='#c0c5c9';g.fillRect(0,32,216,32);
    for(let i=0;i<460;i++){
      g.fillStyle=i%3?'#ffffff26':'#48443b1b';
      g.fillRect(rnd()*213,rnd()*64,53*rnd(),.3+.55*rnd());
    }
    g.font='bold 6px sans-serif';
    for(const k of [1,0]){
      g.fillStyle=k?'#ffffffa0':'#555961';
      g.fillText('DESERT EAGLE',34,18+k);
      g.fillText('.50 AE',148,18+k);
    }
    // Diamond checkering under the thumb, beside the unmarked metal.
    g.fillStyle='#64686b';g.fillRect(0,32,80,32);
    for(let y=33;y<64;y+=2)for(let x=y%4;x<80;x+=4){
      g.fillStyle='#959698';g.fillRect(x-1,y,2,1);
      g.fillStyle='#303132';g.fillRect(x-1,y+1,2,1);
    }
    g.restore();
  }

  function eagle(g,slide){
    const silver=0xc7ccce,nickel=0x989ca3,oxide=0x313335,rubber=0x242629;
    const muzzle=-.700,breech=-.574;
    // A stationary, faceted barrel. Its upper shoulders catch a different
    // band of light from the broad flats. Turn the crown back into the bore.
    const section=[[-.009,.013],[.009,.013],[.016,.008],[.016,-.007],
      [.013,-.010],[-.013,-.010],[-.016,-.007],[-.016,.008]];
    const point=(i,z,f=1)=>[section[i][0]*f,section[i][1]*f,z];
    const angle=i=>Math.atan2(section[i][0],section[i][1]);
    const lip=(a,z,r)=>[r*Math.sin(a),r*Math.cos(a),z];
    for(let i=0;i<section.length;i++){
      const j=(i+1)%section.length,flat=i===2||i===6;
      const end=g.fine?muzzle+.0015:muzzle;
      g.facet([point(i,breech),point(j,breech),point(j,end),point(i,end)],
        silver,flat?STAMP:SATIN,i===4?.6:1);
      if(g.fine){
        g.facet([point(i,end),point(j,end),point(j,muzzle,.91),point(i,muzzle,.91)],silver,SATIN,1.1);
        const a=angle(i),arc=(angle(j)-a+tau)%tau,n=Math.ceil(arc/.39);
        const start=point(i,muzzle,.91),finish=point(j,muzzle,.91);
        const edge=k=>start.map((v,index)=>v+(finish[index]-v)*k/n);
        for(let k=0;k<n;k++){
          const from=a+arc*k/n,to=a+arc*(k+1)/n;
          const ring=(z,r)=>[lip(from,z,r),lip(to,z,r)];
          const rim=ring(muzzle,.008),inner=ring(muzzle+.0016,.0065);
          g.facet([edge(k),edge(k+1),rim[1],rim[0]],silver,SATIN);
          g.facet([...rim,inner[1],inner[0]],nickel,SATIN);
          g.facet([...inner,...ring(muzzle+.013,.0065).reverse()],oxide,POLY);
        }
      }
    }
    g.facet(section.map((_,i)=>point(i,breech)).reverse(),nickel,SATIN);
    if(!g.fine)g.facet(section.map((_,i)=>point(i,muzzle)),silver,SATIN);
    g.disc(0,0,g.fine?muzzle+.013:muzzle-.0002,.007);
    // The long front land carries the post. The other eight teeth
    // merge into the same raised rib at the distant level of detail.
    g.block(0,.013,-.637,.018,.003,.12,nickel,SATIN);
    if(g.fine){
      for(let i=0;i<8;i++)g.block(0,.015,-.585-.01075*i,.021,.003,.006,silver,SATIN);
      g.block(0,.015,-.682,.021,.003,.029,silver,SATIN);
    }else g.block(0,.015,-.637,.021,.003,.12,silver,SATIN);
    g.plate([[-.679,.016],[-.692,.016],[-.691,.024],[-.685,.024]],.0026,oxide,STEEL,{bevel:.0006});
    // Bevelled chin, rounded chamber and a fixed spine between the
    // moving rails. The far mesh only needs the outline of these parts.
    g.plate([[-.668,-.007],[-.700,-.007],[-.690,-.026],[-.668,-.026]],
      .0164,nickel,SATIN,{bevel:.002});
    g.turn(0,[[-.54,.013],[-.545,.0145],[-.578,.0145]],12,nickel,SATIN,.9,1);
    g.block(0,-.015,-.607,.022,.018,.136,nickel,SATIN,0);
    g.block(0,-.023,-.616,.029,.006,.136,silver,SATIN,0);
    // The moving assembly forks beneath the fixed barrel. Its raised rear
    // carries the sight, serrations and safety all the way back on lock.
    slide.plate([[-.451,-.02],[-.458,.005],[-.469,.017],[-.539,.017],
      [-.54,.005],[-.545,-.002],[-.574,-.006],[-.668,-.006],[-.668,-.02]],
      .0166,silver,SATIN,{bevel:.002});
    slide.block(0,.018,-.477,.024,.004,.014,oxide,STEEL);
    for(const s of [-1,1])slide.block(.007*s,.021,-.475,.009,.006,.009,oxide,STEEL,0);
    g.block(0,-.016,-.52,.025,.006,.046,oxide,STEEL,0);
    // Frame, beavertail and hammer spur. Keep the guard open around the
    // posed index finger and slope the front of the bow up to the dust cover.
    g.plate([[-.429,-.022],[-.451,-.02],[-.62,-.02],[-.609,-.031],
      [-.565,-.032],[-.556,-.027],[-.492,-.026],[-.473,-.032],
      [-.443,-.03],[-.429,-.027]],.0158,silver,SATIN,{bevel:.002});
    g.plate([[-.46,-.022],[-.461,-.001],[-.442,.004],[-.44,-.001],
      [-.448,-.005],[-.45,-.022]],.005,steel,STEEL,{bevel:.001});
    g.plate([[-.501,-.044],[-.54,-.053],[-.555,-.052],[-.559,-.03],
      [-.555,-.026],[-.568,-.026],[-.567,-.033],[-.561,-.054],[-.556,-.058],
      [-.536,-.058],[-.505,-.054]],.0067,silver,SATIN,{bevel:.0014});
    g.plate([[-.522,-.024],[-.535,-.024],[-.529,-.036],[-.529,-.042],
      [-.533,-.049],[-.527,-.047],[-.522,-.039]],.004,steel,STEEL,{bevel:.001});
    g.stack([[-.49,-.021,.016,.034],[-.487,-.047,.016,.028,.19],
      [-.467,-.116,.016,.026,.24],[-.466,-.123,.017,.027,.24]],12,nickel,SATIN,.56);
    g.stack([[-.486,-.034,.015,.027,.19,.7],[-.483,-.043,.019,.028,.2],
      [-.473,-.085,.0195,.027,.25],[-.464,-.115,.019,.026,.25],
      [-.464,-.121,.017,.025,.25,.68]],16,rubber,CHECKER,.63);
    g.loose(()=>{
      g.stack([[-.492,-.026,.01,.019,.25],[-.467,-.127,.01,.019,.25]],8,steel,STEEL,.4);
      g.stack([[-.467,-.122,.017,.025,.25],[-.465,-.13,.019,.027,.25],
        [-.464,-.133,.018,.026,.25]],10,oxide,POLY,.42);
      if(g.fine)for(const s of [-1,1]){
        g.plate([[-.475,-.031],[-.48,-.023],[-.499,-.017],[-.501,-.024]],.0017,
          dark,STEEL,{x:.007*s,bevel:0});
        for(let j=0;j<5;j++)g.slot(0,-.045-.014*j,.0101,s,-.48+.0035*j,.003,.003);
      }
    });
    if(g.fine){
      slide.rod(0,0,-.527,-.541,.01,dark,STEEL,10,2);
      g.block(0,.021,-.684,.003,.003,.002,0xffc37a,SATIN);
      g.block(0,-.020,-.55,.029,.0018,.19,steel,STEEL);
      for(const s of [-1,1]){
        g.rod(.0056*s,-.017,-.69,-.696,.0033,steel,STEEL,8,2);
        g.disc(.0056*s,-.017,-.6962,.0019);
        slide.disc(.0057*s,.0215,-.4703,.0012,0xeefac3,true);
        // Each cut runs up to the base of the safety or the flat above it.
        for(let k=0;k<14;k++){
          const z=-.458-.005*k,x=s*.0168,top=k<8?-.005:.006;
          const line=(d,w,hex,sheet)=>{
            const u=z+d-.28*(top+.018);
            const strip=[[x,-.018,z+d],[x,top,u],[x,top,u-w],[x,-.018,z+d-w]];
            slide.facet(s>0?strip.reverse():strip,hex,sheet);
          };
          line(0,.0017,steel,STEEL);line(-.0017,.0007,0xffffff,SATIN);
        }
        const pin=(part,x,y,z,r,hex,sheet)=>part.pipe([s*(x-.003),y,z],[s*x,y,z],r,hex,sheet,8,1,2);
        slide.plate([[-.468,.004],[-.471,.012],[-.495,.012],[-.5,.009],[-.5,-.004],
          [-.473,0]],.0005,steel,STEEL,{x:s*.017,bevel:0});
        pin(slide,.018,.006,-.476,.004,nickel,SATIN);
        pin(slide,.018,-.001,-.489,.0018,0xff3926,SATIN);
        slide.plate([[-.479,.003],[-.476,.01],[-.495,.012],[-.499,.009],
          [-.499,.004],[-.488,.005]],.002,silver,SATIN,{x:s*.0185,bevel:.0007});
        pin(g,.017,-.025,-.558,.0047,steel,STEEL);
        pin(g,.0175,-.025,-.558,.003,nickel,SATIN);
        pin(g,.017,-.024,-.532,.003,steel,STEEL);
        pin(g,.0205,-.08,-.474,.009,rubber,POLY);
        pin(g,.021,-.08,-.474,.007,steel,STEEL);
        for(let j=0;j<3;j++)g.slot(0,-.078-.002*j,.0212,s,-.474,.0012,.01-.0025*j);
        pin(g,.019,-.098,-.456,.003,nickel,SATIN);
      }
      g.block(-.018,-.022,-.505,.006,.007,.031,dark,STEEL,0);
      g.block(-.021,-.022,-.498,.004,.009,.017,steel,STEEL);
    }
    return {name:'Desert Eagle .50',length:-muzzle,mag:[0,-.13,-.465],recoil:1.84,pistol:true,
      butt:[0,-.035,0],sight:.024,right:[0,.029,-.187],left:[-.016,-.059,.028],
      brace:[1.04,1.27,-.48],curl:[-.25,.34,-1.24,.57],
      slideCycle:[.057,.002,.023,.038,.081],
      // The carried case clears at 17 ms, 46 mm behind the chamber.
      firearm:{bore:[0,0,muzzle],jet:.238,port:[.014,.005,-.494],short:true},
      feed:{kind:'box',grip:[0,-.103,-.473],half:[.012,.02],axis:[0,-.97,.243],out:.122},
      handle:{hand:'left',at:[-.021,-.022,-.498],pull:[0,-.005,0],
        thumb:[-.25,.34,-1.14,.86],pad:[.035,.1,-.05]}};
  }
