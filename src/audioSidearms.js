  // The later sidearms. Each take carries its own action, so the slide moves
  // with the muzzle through distance and cover.
  for(let k=0;k<4;k++){
    const p=.96+.08*rand(),big=recorded('fortyfive',k),quick=recorded('machine',k),wheel=recorded('magnum',k);
    stamp(big,.018,metal,2.484,.071,.7,1.02*p);
    impulse(big,.019,.024,.2,640,8200);
    stamp(big,.047,metal,5.166,.12,.56,.98*p);
    ring(big,.05,.07,.05,1460*p,1330*p);
    stamp(quick,.012,metal,2.48,.031,.62,1.55*p);
    stamp(quick,.034,metal,5.17,.044,.5,1.42*p);
    // Nothing moves on the revolver until the hammer is drawn again.
    impulse(wheel,.182,.009,.075,1500,9800);
    impulse(wheel,.236,.012,.12,1100,8700);
    ring(wheel,.237,.04,.035,2290*p,2150*p);
  }
  // Latch, hinge and the crane meeting its stop.
  const swing=buffer('wheelOpen',.24),shutter=buffer('wheelShut',.2);
  stamp(swing,0,metal,.683,.05,2.6,1.35);
  impulse(swing,.012,.05,.09,900,7600);
  stamp(swing,.074,metal,2.482,.11,.74,1.12);
  ring(swing,.077,.13,.12,1130,1040);
  ring(swing,.079,.16,.06,2480,2440);
  stamp(shutter,0,metal,2.484,.1,1.1,.9);
  impulse(shutter,.002,.034,.42,420,8800);
  ring(shutter,.004,.1,.2,690,540);
  stamp(shutter,.031,metal,5.168,.12,.62,1.24);
  ring(shutter,.033,.09,.07,2030,1960);
  // Palm on the rod, then six cases on each other and gone.
  const spill=buffer('wheelSpill',.62);
  impulse(spill,0,.05,.5,130,2600);
  stamp(spill,.004,metal,2.482,.08,.8,1.05);
  for(let i=0;i<17;i++){
    const at=.022+.34*rand()**1.5,v=.13*(1-at*1.35),f=3100+2300*rand();
    impulse(spill,at,.012,1.4*v,2400,15500);
    ring(spill,at,.06+.13*rand(),v,f,f*.985);
    if(i%3===0)ring(spill,at,.09,.5*v,f*.63,f*.62);
  }
  // Six noses finding six holes, and the knob let go.
  const seat6=buffer('wheelSeat',.3);
  stamp(seat6,0,metal,3.262,.12,1.2,1.1);
  for(let i=0;i<6;i++)ring(seat6,.008+.021*i+.007*rand(),.05,.05+.01*i,1900+500*rand(),1700);
  impulse(seat6,.128,.03,.46,300,6200);
  stamp(seat6,.13,metal,5.33,.09,.9,.96);
  // Free spin: a pawl over twenty-four notches, each a little later.
  const spinTimes=wheelNotches(),coast=buffer('wheelSpin',spinTimes[23]+.12);
  for(const [i,at] of spinTimes.entries()){
    const slow=i/23,v=.085+.10*slow,f=2500+240*rand();
    impulse(coast,at,.008+.004*slow,1.5*v,1500,11800);
    ring(coast,at,.018+.03*slow,v,f,f*.94);
    ring(coast,at+.001,.03,.35*v,1240,1180);
  }
  // The butterfly knife: thin steel, so everything rings a little and is over
  // at once. The tang on the pins, a handle on the other, and the catch.
  for(let k=0;k<3;k++){
    const p=.94+.12*rand(),tang=buffer('knifeTang'+k,.17),shutBlade=buffer('knifeShut'+k,.2),caught=buffer('knifeCatch'+k,.24);
    impulse(tang,0,.012,.34,1900,14500);
    ring(tang,0,.1,.15,4180*p,4090*p);ring(tang,.001,.055,.12,6730*p,6610*p);ring(tang,.002,.03,.1,2350*p,2210*p);
    stamp(tang,.002,metal,2.484,.05,.42,1.9*p);
    impulse(shutBlade,0,.017,.5,900,12800);
    ring(shutBlade,.001,.12,.17,3340*p,3220*p);ring(shutBlade,.001,.07,.13,5210*p,5090*p);ring(shutBlade,0,.035,.2,1290*p,1120*p);
    impulse(shutBlade,.013,.012,.24,2200,13800);
    stamp(shutBlade,.003,metal,5.168,.08,.55,1.52*p);
    impulse(caught,0,.07,.62,110,1900);
    impulse(caught,.004,.02,.4,1100,11800);
    ring(caught,.005,.1,.12,3010*p,2920*p);ring(caught,.012,.06,.08,5460*p,5400*p);
    stamp(caught,.006,metal,2.48,.07,.5,1.3*p);
  }
  // Air over an edge. The band opens as the blade speeds up and closes behind it.
  for(let k=0;k<3;k++){
    const d=buffer('knifeAir'+k,.24),n=d.length,top=[5200,4600,6200][k];
    let low=0,high=0,band=0;
    for(let i=0;i<n;i++){
      const u=i/n,s=Math.sin(Math.PI*Math.min(1,u*1.55))**2*Math.exp(-2.1*u),f=700+top*s;
      const a=1-Math.exp(-tau*f/hz),b=1-Math.exp(-tau*f*.34/hz),x=rand()*2-1;
      high+=a*(x-high);low+=b*(high-low);band+=.6*((high-low)-band);
      d[i]=band*s*1.35;
    }
  }
  // Cloth parting, then the weight of the hand behind it. No more than that.
  for(let k=0;k<2;k++){
    const d=buffer('knifeCut'+k,.3),p=.92+.16*rand();
    for(let i=0;i<9;i++)impulse(d,.004+.0085*i+.003*rand(),.009,.34*(1-.07*i),1500,8800);
    impulse(d,.016,.1,.95,90,900);ring(d,.014,.09,.42,168*p,82*p);
    impulse(d,.05,.09,.2,500,3400);
  }
  const scrape=buffer('knifeScrape',.26);
  impulse(scrape,0,.02,.6,700,11000);
  for(let i=0;i<26;i++)impulse(scrape,.008+.0062*i+.002*rand(),.007,.3*(1-i/30),2600,14800);
  ring(scrape,.002,.16,.1,5120,4760);ring(scrape,.004,.1,.09,3370,3010);
