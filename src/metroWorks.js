  // Service galleries flank the concourse. Exposed pipes on the left,
  // blue switchgear on the right. Staggered openings deny a full-length
  // sight line without forcing someone to double back down the platform.
  kind='wall';
  function slab(x0,x1,z0,z1,h){
    block((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,.28,h);
    const nx=Math.ceil(x1-x0),nz=Math.ceil(z1-z0),w=(x1-x0)/nx,d=(z1-z0)/nz;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      top(x0+(i+.5)*w,h,z0+(j+.5)*d,-w,d,0xa19b91,CEMENT);
  }
  slab(-13.25,13.25,-21,-13.44,3.49);
  for(const s of sides){
    slab(s<0?-13.25:8.5,s<0?-8.5:13.25,-13,15.62,3.49);
    place(s*13.2,0,-s*pi/2,()=>tiles(-2.75*s,0,36.5,3.58,0,CEMENT));
    place(s*7.6,-21,0,()=>tiles(0,0,11.2,3.54,0,CEMENT));
    wall(10.8*s,-13.22,2.5,.44,.81,2.68);
    wall(s*1.865,-13.22,.118,.441,3.5);
    for(const [x,z] of [[9.78,6.82],[11.96,-6.6]]){
      wall(x*s,z,2.56,.36,3.5);
      wall((x>11?9.59:12.12)*s,z,2.19,.359,.864,2.636);
    }
    for(const z of [-11,-5.28,1.08,5,11,14]){
      fluorescent(10.7*s,z,3.13,2,3.52,z!==14&&z!==1.08,.08,s<0?brassLight:coldLight,3.92);
    }
    for(const x of [3,7,11])
      fluorescent(x*s,-17,3.095,2,3.49,x!==7,.11,s>0?0xe5f4b8:coldLight,4.1);
  }
  kind='solid';
  function breaker(x,z,yaw,count){
    place(x,z,yaw,()=>{
      const w=.778*count;
      block(0,0,w,.874,2.25);
      box(0,1.114,0,w,2.228,.86,0x49606b);
      for(let i=0;i<count;i++){
        const a=(i+.5)*.778-w/2;
        box(a,1.142,.437,.716,2.03,.072,i%2?0x87908c:0x637682);
        box(a,.184,.487,.565,.086,.046,iron);
        for(let j=0;j<6;j++)box(a,.366+j*.039,.476,.584,.021,.038,coal);
        box(a,1.63,.479,.58,.397,.075,coal);
        panel(a,1.665,.523,.43,.17,0x153341,GLASS);
        for(let j=0;j<4;j++)panel(a-.176+j*.115,1.515,.521,.058,.038,j===1?signal:0x50e09a,STEEL,1.28);
        panel(a,1.926,.482,.35,.06,enamel);
        sign(parts[3],a,1.138,.478,.245,.245,.042);
        rod([a+.264,.885,.517],[a+.264,1.271,.517],.022,chrome);
        for(let j=0;j<3;j++)rod([a-.21+j*.14,2.234,0],[a-.21+j*.14,2.895,0],.04,coal);
      }
      box(0,2.846,0,w,.13,.247,iron);
      box(0,.069,0,w+.044,.138,.88,coal);
      box(0,2.238,0,w+.032,.051,.88,iron);
    });
  }
  function siren(x,z,yaw){
    place(x,z,yaw,()=>{
      box(0,2.427,.095,.28,.28,.183,black);
      roundLamp(0,2.427,.193,.119,signal,3);
      lampAt(0,2.43,.67,signal,3.38,.82,4,.325,.325);
      flare(0,2.43,.279,.269,.033,.009,.72);
    });
  }
  for(const s of sides){
    breaker(s*7.76,-15.26,-s*pi/2,4);
    breaker(s*4.42,-18.98,s*pi/2,4);
    breaker(s*10.345,-20.48,0,3);
    siren(s*6.968,-13.47,pi);
    siren(s*8.504,-2.45,s*pi/2);
    siren(s*10.132,15.48,pi);
    for(const z of [-10.6,0,11]){
      place(8.5*s,z,s*pi/2,()=>sign(TRACK,0,2.989,.023,2.34,.368,.332));
      box(8.54*s,2.716,z,.15,.116,2.859,iron);
    }
    // Suspended cable trays carried across each service gateway.
    for(const x of [9.19,9.47,12.3]){
      const t=x===12.3?rust:iron;
      rod([s*x,3.237,-12.99],[s*x,3.237,15.46],.118,t);
      for(let i=-12;i<15;i+=3)box(x*s,3.235,i,.277,.256,.068,coal);
    }
    for(const z of [-8.57,-1.35,8.63])cable([s*9.41,3.16,z-1],[12.34*s,3.15,z+.37],.56,.033);
    for(let j=0;j<4;j++){
      const z=-14.15-.177*j;
      rod([0,3.157,z],[s*13.2,3.157,z],.069,j%2?iron:rust);
    }
    for(const x of [2.3,5.7,9.5,12.6])box(x*s,3.24,-14.4,.09,.506,.94,iron);
    block(s*7.76,-15.26,.72,3.15,.217,2.75);
    for(let j=0;j<4;j++){
      const z=-19.51+.179*j;
      rod([s*7,3.184,z],[s*.35,3.184,z],.076,j%2?iron:teal);
      rod([s*.35,3.184,z],[s*.35,3.55,z],.078,iron);
    }
    for(const z of [-9,3.3,9.25])place(s*8.55,z,s*pi/2,()=>{
      box(0,1.25,.011,1.327,2.5,.071,iron);
      box(0,1.202,.055,1.15,2.36,.098,0x5f7475);
      sign(board[4],0,1.619,.112,.855,.149,.15);
      box(.357,1.092,.15,.25,.058,.144,chrome);
      for(let i=0;i<5;i++)box(0,.413+i*.071,.117,.79,.042,.045,coal);
    });
  }
  // Western gallery: mains, valves, pressure gauges, a hose reel.
  for(let j=0;j<4;j++){
    const y=1.075+j*.403,x=-12.922;
    rod([x,y,-13.2],[x,y,15.45],.129,[teal,iron,red,iron][j],8);
    for(let z=-12;z<15;z+=2.8)rod([x,y,z],[x,y,z+.076],.156,coal);
  }
  block(-13.037,1.15,.436,28.5,2.7);
  for(const z of [-9,-3,4.72,11.5]){
    block(-12.652,z,.38,.506,.527,1.21);
    rod([-13,1.478,z],[-12.5,1.478,z],.057,iron);
    place(-12.491,z,pi/2,()=>{
      for(let i=0;i<12;i++){
        const edge=j=>[.238*cos(j*pi/6),1.478+.238*sin(j*pi/6),.001];
        rod(edge(i),edge(i+1),.027,red,4);
        if(i%3===0)rod(edge(i),[0,1.478,0],.018,red,4);
      }
      roundLamp(0,2.276,-.21,.163,enamel,.138);
      rod([0,2.276,-.142],[.043,2.355,-.142],.009,black,4);
    });
  }
  breaker(-10.295,-1.31,0,2);
  breaker(-10.346,9,pi,2);
  // East dispatch cabinets and a desk with a schematic board.
  breaker(12.631,10.783,-pi/2,4);breaker(12.631,-4.096,-pi/2,3);breaker(12.631,-9.15,-pi/2,2);
  place(12.742,1.66,-pi/2,()=>{
    block(0,.19,4.152,1.253,1.423);
    box(0,.493,.19,4.09,.987,1.183,iron);
    box(0,.994,.221,4.131,.079,1.197,chrome);
    box(0,1.803,-.293,4.25,2.31,.21,coal);
    sign(STOPS,0,2.36,-.174,3.906,.742,.5);
    for(let j=-1;j<=1;j++){
      const X=j*1.239;
      box(X,1.285,.119,.951,.561,.518,coal);
      panel(X,1.285,.382,.86,.457,0x11706a,STEEL,.98);
      for(let k=0;k<34;k++)panel(X+range(-.346,.346),range(1.111,1.434),.384,range(.034,.147),.013,0x9affda,STEEL,.57);
      for(let k=0;k<7;k++)box(X-.385+k*.125,1.064,.614,.065,.069,.071,k===1?red:gold);
    }
    lampAt(0,1.65,1,0x53ffe0,.86,.46,3,.42,3.6);
  });
  // The headshunt continues into darkness past a barred access gate.
  kind='wall';
  panel(0,1.739,-26,4.05,3.5,black);
  for(const s of sides){
    lampAt(1.275*s,1.74,-23.57,0x66dbff,2.17,.22,3.2);
    box(s*1.815,1.7,-23.49,.045,.274,1.49,0x91f4ff,STEEL,1.42);
    for(let j=0;j<3;j++){
      box(1.744*s,1.709,-21.785-j*1.53,.236,3.41,.17,iron);
      box(.82*s,3.191,-21.785-j*1.53,1.671,.212,.168,coal);
    }
    for(let j=0;j<8;j++)box(.7*s,.021,-21.246-.592*j,1.46,.043,.226,iron);
  }
  box(0,3.423,-23.5,4,.116,5,coal);
  box(0,-.08,-23.5,4,.148,5,coal);
  for(const s of sides)box(2.084*s,1.748,-23.5,.17,3.5,5,coal);
  kind='solid';
  for(const s of sides){
    box(s*.763,.021,-23.5,.11,.079,5,chrome);
    box(s*1.947,1.737,-20.807,.217,3.474,.318,iron);
    box(s*1.643,2.746,-20.565,.345,.824,.365,black);
    roundLamp(s*1.643,2.968,-20.374,.114,signal,3);
    lampAt(s*1.65,2.94,-20.41,signal,2.898,.6,4.2,.3,.28);
    flare(s*1.643,2.968,-20.224,.23,.04,.025,.64);
  }
  for(let j=-10;j<=10;j++)box(j*.176,1.571,-20.77,.048,3.14,.048,iron);
  for(const h of [.19,1.76,3.092])box(0,h,-20.72,3.815,.108,.134,iron);
  block(0,-20.918,4,.395,3.49);
  box(0,1.744,-20.609,1.573,.364,.128,coal);
  sign(board[6],0,1.744,-20.533,1.471,.259,.228);
  for(let i=-20;i<-13;i++)for(const s of sides){
    top(s*1.91,.004,i+.5,.115,.987,gold,CEMENT);
    top(s*2.062,.005,i+.5,.06,.987,enamel,CEMENT);
  }
