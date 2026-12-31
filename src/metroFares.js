  kind='solid';
  // Compact gates with a stainless skirt and the card reader set into
  // a black resin cap. One-way exit gates have red lights on the inside.
  for(const [i,x] of [-3.99,-2.26,-.38,1.41,3.07,4.77].entries()){
    place(x,14.74,0,()=>{
      block(0,0,.385,1.436,1.044);
      box(0,.087,0,.384,.174,1.436,coal);
      box(0,.522,0,.334,.754,1.369,0x899395);
      box(0,.839,0,.352,.106,1.397,teal);
      box(0,.963,0,.38,.144,1.433,iron);
      box(0,1.04,0,.375,.037,1.421,chrome);
      for(const s of sides)place(0,0,s===1?0:pi,()=>{
        box(0,.639,.693,.281,.421,.023,coal);
        box(0,.739,.71,.213,.147,.021,black);
        const go=i%3?1:-1;
        for(const e of sides){
          rod([0,.731,.734],[.061*e,.731-.044*s*go,.734],.014,go===s?0x9bff71:signal,4,2.6);
          box(e*.169,.468,0,.012,.47,.671,iron);
          box(e*.177,.468,0,.021,.419,.651,0x6b7a7a);
        }
        box(0,1.062,.523,.228,.022,.278,coal);
        top(0,1.075,.523,.126,.115,0x34b5cd,STEEL,.6);
        box(0,.274,.696,.267,.048,.022,chrome);
      });
      if(i===2||i===4)box(0,1.144,0,.282,.18,.23,teal);
    });
  }
  function vendingBank(x,z,tickets=false){
    place(x,z,0,()=>{
      block(0,0,2.76,1.08,2.27);
      box(0,1.115,0,2.75,2.23,1.056,iron);
      box(0,.13,0,2.78,.26,1.085,coal);
      box(0,2.207,0,2.78,.122,1.091,coal);
      for(const s of sides){
        const dx=.68*s;
        box(dx,1.126,.514,1.315,2.012,.149,tickets?teal:red);
        box(dx,1.176,.609,1.145,1.454,.073,coal);
        if(tickets){
          sign(board[0],dx,2.01,.596,.895,.169,.67);
          box(dx,1.397,.648,.881,.553,.086,iron);
          sign(STOPS,dx,1.487,.694,.786,.132,.48);
          for(let j=0;j<4;j++)for(let k=0;k<2;k++)
            panel(dx-.289+.193*j,1.302-.078*k,.696,.172,.059,k?0x72d5cd:0x5499bf,STEEL,.8);
          for(let j=0;j<4;j++)box(dx+.58,.902+j*.112,.676,.086,.067,.053,chrome);
          box(dx,.856,.683,.33,.421,.079,0x69777a);
          box(dx,.945,.736,.253,.046,.087,black);
          box(dx,.824,.73,.124,.055,.038,gold);
          box(dx,.629,.758,.847,.043,.245,chrome);
        }else{
          sign(vending,dx-.118,1.238,.654,.849,1.688,.692);
          box(dx+.431,1.26,.657,.191,.513,.056,iron);
          panel(dx+.429,1.416,.687,.139,.094,0x94dbe7,STEEL,.93);
          for(let j=0;j<6;j++)for(const e of sides)box(dx+.433+.039*e,1.069+.048*j,.699,.058,.032,.012,chrome);
        }
        box(dx,.309,.592,.68,.13,.131,black);
        box(dx,.262,.647,.708,.079,.057,iron);
        place(dx,-.533,pi,()=>{
          panel(0,1.164,0,1.31,1.844,slate);
          for(let j=0;j<7;j++)box(0,.503+j*.05,.018,.96,.021,.027,iron);
          sign(board[6],0,1.46,.01,.654,.114,.078);
        });
      }
      lampAt(0,1.463,.917,tickets?0x5dd9ff:brassLight,.88,.12,3,.5,2.12);
    });
  }
  for(const s of sides){
    vendingBank(6.29*s,14.64,true);
    place(s*7.28,-2.96,-s*pi/2,()=>vendingBank(0,0));
  }
  // Opposite the track, the last exit is chained shut under a public clock.
  place(0,20.965,pi,()=>{
    box(0,3.37,.13,7.97,.61,.264,coal);
    sign(ENTRY,0,3.36,.268,3.78,.548,.53);
    box(0,2.928,.22,8,.135,.4,iron);
    for(let k=-1;k<=1;k++){
      const x=k*2.55;
      panel(x,1.434,.078,2.51,2.84,0x606364);
      for(let i=0;i<24;i++)box(x,.045+.119*i,.104,2.499,.043,.047,iron);
      box(x,1.42,.134,1.682,.29,.062,coal);
      sign(board[8],x,1.42,.169,1.645,.267,.118);
      box(x,2.892,.37,1.896,.076,.167,0xffdea7,STEEL,2.46);
      lampAt(x,2.651,.69,brassLight,2.44,.06,4.8,.24,1.88);
    }
    for(let i=-2;i<2;i++)box(i*2.55+1.275,1.439,.125,.128,2.878,.25,coal);
    box(0,4.56,.156,1.375,1.375,.283,iron);
    sign(clockFace,0,4.56,.299,1.31,1.31,.434);
    for(const s of sides){
      showcase(s*5.58,0,1.63,1.861,2.33,MAP);
      fluorescent(1.73*s,3.18,4.25,3.42,7,true,.021,coldLight,3.61);
    }
    block(0,0,8,.39,3.67);
  });
  function bench(x,z,yaw,n=3){
    place(x,z,yaw,()=>{
      const w=n*.58;
      block(0,0,w,.59,.946);
      for(const s of sides){
        box(w*.389*s,.17,0,.075,.34,.41,iron);
        box(w*.389*s,.049,0,.17,.078,.54,coal);
      }
      box(0,.316,0,w-.08,.072,.37,coal);
      for(let j=0;j<n;j++){
        const X=(j-(n-1)*.5)*.58;
        box(X,.397,.012,.549,.123,.557,0xa94624);
        box(X,.668,-.212,.555,.537,.095,0x94401f);
        box(X,.934,-.209,.534,.041,.089,chrome);
        rod([X-.249,.434,.189],[X-.249,.614,.189],.021,chrome,4);
        rod([X-.249,.61,.189],[X-.249,.61,-.205],.021,chrome,4);
      }
    });
  }
  for(const s of sides){
    bench(s*5,9.42,-pi/2*s);
    bench(s*5,-10.51,-pi/2*s);
    bench(s*7.47,18.46,-pi/2*s,4);
    bench(s*5,s>0?-.3:4.54,-pi/2*s,4);
    // Lit advertising pylons break up the long open platform.
    const z=s>0?3.2:-2.8,x=s*3.28;
    block(x,z,1.53,.423,2.373);
    box(x,.114,z,1.53,.228,.49,coal);
    box(x,1.252,z,1.42,2.25,.299,iron);
    for(const k of sides)place(x,z,k>0?0:pi,()=>{
      showcase(0,.132,1.302,1.33,2.037,s===k?MAP:posters[k>0?1:0]);
    });
  }
