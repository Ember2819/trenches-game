  // The opening goes all the way through the hood. The blue return on
  // the inner rim catches the sky without a separate glass pass.
  function fieldReflex(g,z,y,wide){
    const w=wide?.024:.018,h=wide?.022:.016,d=wide?.016:.006;
    const shape=wide?.69:.44,rim=wide?.004:.003;
    g.block(0,y-h-.004,z+.01,w*1.96,.015,wide?.079:.058,black,WORN);
    const row=(u,r)=>[z+u,w-r,h-r,y];
    if(g.fine){
      g.turn(0,[row(d,rim),row(d,.001),row(d-.002,0),row(-d+.002,0),row(-d,.001),row(-d,rim)],
        16,dark,STEEL,shape,0);
      g.turn(0,[row(-d,rim),row(-d+.003,rim),row(d,rim)],16,0x52788a,STEEL,shape,0);
      g.pipe([-.015,y-h-.005,z+.018],[-w-.004,y-h-.005,z+.018],.0058,steel,WORN,8,1,2);
      g.block(0,y-h+.002,z+.026,.015,.005,.014,dark,STEEL);
      g.block(0,y-h+.004,z+.02,.006,.003,.003,0xd4522a,STEEL);
    }else g.turn(0,[row(d,0),row(-d,0),row(-d,rim),row(d,rim),row(d,0)],12,dark,STEEL,shape,0);
  }

  function jackal(g){
    const amber=0xc17a3c,honey=0xe4a65e,oxide=0x424749,blue=0x363c40;
    const grip=-.287,sight=.053,muzzle=-.914;
    // Broad drop heel, slim wrist and a dark steel tang. The veneers on
    // the flats follow the toe of the stock as it rises to the receiver.
    g.plate([[-.006,.002],[-.023,.009],[-.139,.012],[-.173,.006],[-.247,.008],
      [-.249,-.044],[-.209,-.044],[-.163,-.055],[-.037,-.106],[-.009,-.109]],
      .0205,amber,WOOD,{bevel:.008,edge:1.45});
    g.plate([[0,.002],[-.006,.005],[-.012,.004],[-.015,-.108],[-.006,-.112],[0,-.109]],
      .021,blue,WORN,{bevel:.002});
    g.block(0,.007,-.223,.017,.006,.066,steel,WORN);
    if(g.fine)for(const s of [-1,1]){
      const vein=(points,hex)=>{
        const flat=points.map(([z,y])=>[s*.0207,y,z]);
        g.facet(s>0?flat:flat.reverse(),hex,WOOD);
      };
      vein([[-.023,-.018],[-.145,-.012],[-.082,-.012]],honey);
      vein([[-.028,-.047],[-.164,-.027],[-.102,-.033]],0x89441f);
      vein([[-.021,-.07],[-.149,-.037],[-.078,-.052]],honey);
      vein([[-.05,-.085],[-.136,-.051],[-.083,-.07]],0x8e4c28);
      g.plate([[-.04,-.024],[-.13,-.019],[-.139,-.022],[-.128,-.027],[-.04,-.036],[-.031,-.031]],
        .0013,0x945027,WOOD,{x:s*.0202,bevel:.001});
      g.pipe([s*.02,-.058,-.048],[s*.023,-.058,-.048],.004,steel,WORN,7,1,2);
    }

    // A pressed channel under a ribbed, rolled cover.
    g.plate([[-.24,.01],[-.466,.01],[-.492,.002],[-.492,-.043],[-.486,-.046],
      [-.242,-.046]],.0177,oxide,WORN,{panel:0,bevel:.002});
    g.turn(0,[[-.24,.012,.013,.01,.55],[-.254,.0176,.022,.012],
      [-.431,.0176,.022,.012]],12,blue,STEEL,.66,1);
    g.plate([[-.423,.003],[-.427,.033],[-.443,.042],[-.481,.042],
      [-.5,.029],[-.51,.003]],.014,oxide,WORN);
    // A tangent leaf lies along its ramp. The notch stands over the block.
    g.plate([[-.43,.038],[-.434,.045],[-.497,.041],[-.499,.035]],.0085,blue,WORN,{bevel:.0012});
    if(g.fine)for(const s of [-1,1])g.block(s*.0065,.047,-.437,.0085,.014,.005,oxide,STEEL);
    else g.block(0,.046,-.437,.021,.012,.005,oxide,STEEL);
    serviceGrip(g,grip,0x833f28);
    g.block(0,-.048,-.365,.023,.012,.018,blue,WORN);
    if(g.fine){
      for(let i=0;i<3;i++){
        const z=-.273-i*.038;
        g.turn(0,[[z,.0174,.0215,.012,.52],[z-.003,.019,.0237,.012,1.4],
          [z-.007,.0174,.0215,.012,.6]],12,oxide,STEEL,.66,0);
      }
      g.block(0,.019,-.241,.012,.01,.011,steel,WORN);
      for(const s of [-1,1]){
        for(const [z,y] of [[-.253,-.028],[-.266,-.006],[-.33,-.026],[-.347,-.009],
          [-.449,-.034],[-.477,-.007],[-.478,-.032]])
          g.pipe([s*.017,y,z],[s*.0193,y,z],.0031,steel,STEEL,6,1,2);
        g.plate([[-.375,-.029],[-.386,-.023],[-.412,-.023],[-.423,-.029],[-.413,-.035],[-.385,-.035]],
          .0013,blue,WORN,{x:s*.0176,bevel:.001});
        g.slot(0,-.04,.01785,s,-.405,.0018,.068);
        g.slot(0,.001,.01785,s,-.346,.002,.155);
      }
      g.plate([[-.3,-.003],[-.315,-.001],[-.419,-.012],[-.417,-.021],
        [-.39,-.019],[-.3,-.013]],.0016,blue,WORN,{x:.019,bevel:.0009});
      g.pipe([.018,-.008,-.309],[.023,-.008,-.309],.0058,steel,WORN,8,1,2);
      g.block(.023,-.017,-.412,.008,.004,.017,steel,STEEL);
      g.block(.016,.015,-.388,.005,.016,.082,black,POLY,0);
      g.block(.018,.015,-.386,.003,.011,.061,0x858586,STEEL);
      g.pipe([.018,.016,-.407],[.037,.017,-.405],.0035,steel,STEEL,7,1,0);
      g.pipe([.035,.017,-.405],[.045,.018,-.403],.005,bright,STEEL,7);
      g.pipe([0,-.05,-.365],[0,-.072,-.359],.004,steel,WORN,5,1.65,2);
    }

    // All sections, flutes and the flared floor follow the same arc so
    // even the thin raised lines stay flush when the magazine rocks out.
    const arc=(a,w=.013,d=.035,f=1)=>[-.41-.262*(1-Math.cos(a)),-.029-.262*Math.sin(a),w,d,a,f];
    g.loose(()=>{
      const steps=g.fine?6:3;
      g.stack(Array.from({length:steps+1},(_,i)=>arc(.765*i/steps)),12,oxide,WORN,.34,1);
      g.stack([arc(.735,.0145,.036),arc(.776,.015,.037)],12,blue,STEEL,.34,3);
      if(!g.fine)return;
      g.stack([arc(.065,.014,.0355),arc(.1,.014,.0355)],12,blue,STEEL,.34,0);
      for(const s of [-1,1])for(const offset of [-.021,-.007,.007,.021]){
        const line=[];
        for(let j=0;j<=4;j++){
          const a=.12+j*.147,[z,y]=arc(a);
          line.push([.0128*s,y+offset*Math.sin(a),z-offset*Math.cos(a)]);
        }
        g.path(line,.0019,steel,WORN,4);
      }
    });

    // Split wood around the gas tube, a stepped tenon at the nose and
    // daylight between the cleaning rod, gas block and barrel.
    g.turn(0,[[-.49,.021,.022,-.012,.45],[-.507,.026,.026,-.012],
      [-.563,.027,.026,-.011],[-.628,.025,.024,-.01],[-.654,.022,.022,-.009,.65]],
      14,amber,WOOD,.68);
    g.turn(0,[[-.51,.015,.012,.026,.54],[-.517,.019,.014,.026],
      [-.61,.0185,.014,.026],[-.618,.015,.012,.026,.56]],12,0xb1622c,WOOD,.75);
    g.rod(0,.026,-.498,-.706,.0096,steel,STEEL,8,0);
    g.rod(0,0,-.646,-.89,.009,steel,STEEL,10,0);
    g.rod(0,0,-.695,-.729,.013,blue,WORN);
    g.plate([[-.69,.021],[-.69,.036],[-.707,.036],[-.734,.006],[-.711,.004]],
      .009,oxide,WORN,{bevel:.002});
    frontSight(g,-.837,0,.055,.013);
    if(g.fine){
      sightEars(g,-.837,.061);
      g.rod(0,-.014,-.646,-.852,.0025,steel,STEEL,6);
      g.rod(0,.026,-.683,-.704,.0118,blue,WORN);
      g.turn(0,[[-.48,.019,.022,-.012],[-.49,.024,.025,-.012],[-.501,.024,.025,-.012]],12,blue,WORN,.64);
      g.turn(0,[[-.645,.024,.024,-.009],[-.659,.024,.024,-.009],[-.663,.013,.014,-.006,.6]],12,blue,WORN,.64);
      for(const s of [-1,1]){
        g.slot(0,.027,.0193,s,-.563,.004,.055);
        g.slot(0,.009,.021,s,-.568,.004,.080);
        g.pipe([s*.006,.029,-.697],[s*.011,.029,-.697],.0028,steel,STEEL,6,1,2);
      }
      // Cut the crown obliquely and turn the lip back into the bore.
      g.rod(0,0,-.862,-.879,.0124,oxide,WORN,12,1);
      for(let j=0;j<12;j++){
        const pair=(r,z,slope)=>[j,j+1].map(k=>{
          const a=k*tau/12;
          return [r*Math.sin(a),r*Math.cos(a),z+slope*(1+Math.cos(a))];
        });
        const rim=pair(.012,muzzle,.009),hole=pair(.006,muzzle+.0045,.0045);
        g.facet([...pair(.012,-.878,0),...rim.slice().reverse()],oxide,STEEL);
        g.facet([...rim,...hole.slice().reverse()],0x79796f,WORN);
        g.facet([...hole,...pair(.006,-.882,0).reverse()],black,POLY);
      }
      g.disc(0,0,-.882,.0061);
    }else g.rod(0,0,-.862,muzzle,.012,oxide,WORN,8,2);
    return {name:'Jackal 7.62',length:-muzzle,mag:[0,-.229,-.469],recoil:1.1,
      butt:[0,-.044,0],sight,right:[0,.005,.012],left:[0,-.009,-.054],curl:[-.15,-.13,0],
      firearm:{bore:[0,0,muzzle],jet:.191,port:[.021,.015,-.388],short:false},
      feed:{kind:'box',grip:[0,-.164,-.448],half:[.013,.035],axis:[0,-.94,-.34],out:.14,rock:.38},
      handle:{hand:'right',at:[.043,.018,-.403],pull:[0,0,.083]}};
  }

  function breaker(g){
    const park=0x484d4e,ash=0x323839,moss=0x848976,sage=0x989b86,orange=0xd67b39;
    const sight=.074,muzzle=-.818;
    // A short stock with a broad comb and a real opening above the
    // diagonal brace. The hinge is proud of both sides of the receiver.
    g.block(0,-.039,-.011,.045,.12,.022,ash,POLY,.005);
    g.plate([[-.012,.013],[-.158,.013],[-.184,.003],[-.232,.003],
      [-.232,-.032],[-.123,-.032],[-.081,-.027],[-.036,-.029],[-.033,-.089],[-.014,-.093]],
      .021,park,POLY,{bevel:.004});
    g.plate([[-.02,-.073],[-.052,-.069],[-.152,-.024],[-.197,-.027],
      [-.062,-.093],[-.016,-.098]],.017,moss,POLY,{bevel:.004});
    g.plate([[-.023,-.011],[-.027,.011],[-.042,.021],[-.134,.021],[-.169,-.008],
      [-.153,-.014]],.024,moss,POLY,{bevel:.004});
    g.block(0,-.006,-.224,.052,.072,.027,ash,WORN,.004);
    // Deep upper and a flared magazine socket. The fixed fore-end and
    // the barrel stay in the receiver draw throughout the firing cycle.
    g.plate([[-.225,.011],[-.246,.032],[-.496,.032],[-.525,.013],
      [-.509,-.029],[-.432,-.04],[-.245,-.035],[-.225,-.022]],
      .0235,park,WORN,{bevel:.006,panel:3});
    g.plate([[-.234,-.024],[-.49,-.022],[-.487,-.071],[-.381,-.078],
      [-.37,-.048],[-.256,-.047]],.021,ash,POLY,{bevel:.003});
    g.plate([[-.374,-.066],[-.488,-.06],[-.491,-.074],[-.382,-.082]],
      .024,park,WORN,{bevel:.002});
    serviceGrip(g,-.299,moss);
    g.block(0,.034,-.381,.021,.008,.253,ash,WORN);
    g.block(0,.042,-.352,.029,.011,.084,park,WORN);
    fieldReflex(g,-.362,sight,true);

    // The box has a wide spine and an impact shoe. The two orange
    // identification stripes and all the moulded ribs leave with it.
    g.loose(()=>{
      g.plate([[-.386,-.041],[-.473,-.041],[-.489,-.206],[-.399,-.215]],
        .016,park,POLY,{bevel:.003});
      g.plate([[-.394,-.202],[-.493,-.193],[-.495,-.212],
        [-.488,-.217],[-.401,-.224],[-.395,-.219]],.019,ash,POLY,{bevel:.003});
      if(!g.fine)return;
      g.block(0,-.042,-.429,.024,.004,.069,black,POLY,0);
      for(const s of [-1,1]){
        g.plate([[-.398,-.085],[-.468,-.081],[-.478,-.18],[-.472,-.188],[-.407,-.194]],
          .0018,ash,POLY,{x:.015*s,bevel:.0012});
        for(let i=0;i<4;i++){
          const z=-.4-i*.019;
          g.pipe([s*.0168,-.089,z-.003],[s*.0168,-.182,z-.012],.003,park,POLY,4,.65);
        }
        for(let i=0;i<2;i++){
          const z=-.416-.011*i;
          const stripe=[[s*.0192,-.204,z],[s*.0192,-.204,z-.006],
            [s*.0192,-.218,z-.011],[s*.0192,-.218,z-.005]];
          g.facet(s<0?stripe:stripe.reverse(),orange,WORN);
        }
      }
    });

    // Rounded ribs pinched into a common skin, with a narrow metal
    // heat shield above the knuckles and a stepped cap at the nose.
    const ribs=[[-.486,.022,.022,-.012,.52],[-.501,.027,.026,-.011]];
    if(g.fine)for(let j=0;j<9;j++){
      const z=-.509-.016*j;
      ribs.push([z,.026,.025,-.011,.46],[z-.005,.0285,.027,-.011,1.25]);
    }
    ribs.push([-.655,.027,.026,-.011],[-.671,.022,.021,-.008,.55]);
    g.turn(0,ribs,12,moss,POLY,.53);
    g.plate([[-.498,.026],[-.667,.026],[-.692,.01],[-.682,-.005],[-.49,-.005]],
      .021,park,WORN,{bevel:.004});
    g.rod(0,0,-.663,-.778,.014,ash,STEEL,14,0);
    g.turn(0,[[-.665,.024,.023,-.008],[-.681,.024,.023,-.008],
      [-.689,.018,.018,-.004]],12,ash,WORN,.56);
    g.rod(0,0,-.708,-.728,.019,park,WORN,12);
    g.plate([[-.708,.013],[-.712,.033],[-.724,.033],[-.728,.014]],.008,ash,STEEL);
    // Return the wall inside the wide muzzle to keep a dark, recessed bore.
    const crown=g.fine?[[-.758,.015],[-.766,.02],[-.808,.02],[-.811,.018],
      [muzzle,.018],[muzzle,.012],[muzzle+.003,.0105],[muzzle+.022,.0105]]:
      [[-.757,.019],[muzzle,.019]];
    g.turn(0,crown,16,park,STEEL,1,g.fine?1:3);
    g.disc(0,0,g.fine?muzzle+.022:muzzle-.0001,.0107);
    if(g.fine){
      g.block(0,.037,-.718,.004,.012,.006,orange,WORN);
      for(let j=0;j<24;j++){
        const z=-.258-.0105*j;
        if(z>-.31||z<-.39)g.block(0,.039,z,.024,.004,.006,steel,WORN,0);
      }
      g.block(0,.031,-.589,.017,.012,.169,ash,WORN);
      for(const s of [-1,1]){
        g.slot(0,-.002,.0242,s,-.086,.009,.068);
        g.slot(0,-.023,.0212,s,-.193,.005,.033);
        g.block(.026*s,-.005,-.226,.007,.055,.013,moss,POLY,0);
        for(const y of [-.025,.015])g.pipe([s*.026,y,-.226],[s*.031,y,-.226],.0036,steel,STEEL,7,1,2);
        for(const z of [-.254,-.351,-.489])g.pipe([s*.022,-.012,z],[s*.025,-.012,z],.004,steel,WORN,7,1,2);
        g.plate([[-.249,.018],[-.327,.018],[-.342,.005],[-.336,-.004],[-.256,-.004]],
          .0027,moss,POLY,{x:.023*s,bevel:.0015});
        for(let i=0;i<4;i++)g.slot(0,.007,.0259,s,-.272-i*.012,.012,.005);
        g.plate([[-.384,-.03],[-.484,-.029],[-.479,-.057],[-.397,-.063]],
          .0026,moss,POLY,{x:.022*s,bevel:.0017});
        g.slot(0,-.045,.0248,s,-.434,.004,.063);
        g.block(s*.021,-.031,-.288,.009,.012,.031,steel,WORN,0);
        g.block(s*.026,-.029,-.299,.002,.005,.005,orange,WORN);
        for(let j=0;j<6;j++)g.slot(0,.019,.0212,s,-.53-j*.024,.006,.016);
        for(let j=0;j<3;j++)g.slot(0,0,.0202,s,-.776-j*.012,.014,.008);
      }
      g.block(0,-.019,-.691,.021,.016,.027,park,WORN);
      g.pipe([0,-.019,-.694],[0,-.019,-.716],.0065,steel,STEEL,8,1,2);
      g.slot(0,.006,.0237,1,-.418,.022,.108);
      g.block(.024,.005,-.408,.002,.016,.069,0x82847e,STEEL);
      g.block(.026,.005,-.433,.003,.016,.005,ash,STEEL);
      g.pipe([.024,.006,-.397],[.043,.006,-.397],.005,steel,STEEL,8,1,0);
      g.pipe([.04,.006,-.397],[.05,.006,-.397],.008,ash,WORN,10);
      g.slot(0,.006,.0237,-1,-.409,.006,.116);
      g.block(-.026,-.017,-.367,.011,.017,.016,sage,POLY);
      g.block(-.032,-.017,-.367,.003,.008,.011,steel,WORN);
    }
    return {name:'Breaker 12',length:-muzzle,mag:[0,-.22,-.444],recoil:1.74,
      butt:[0,-.039,0],sight,right:[0,.005,0],left:[0,-.011,-.067],curl:[-.14,-.105,0],
      firearm:{bore:[0,0,muzzle],jet:.261,port:[.026,.006,-.418],short:false},
      feed:{kind:'box',grip:[0,-.155,-.441],half:[.016,.045],axis:[0,-.996,-.09],out:.129},
      handle:{hand:'left',at:[-.033,-.017,-.367],pull:[.008,0,0]}};
  }
