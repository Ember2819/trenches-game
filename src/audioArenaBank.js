  // Steel decking flexes under the planted boot. Bake the ring and the
  // initial splash into each stride so crowds cost just one voice per foot.
  for(let k=0;k<6;k++){
    const step=buffer('deckStep'+k,.5),p=.91+.16*rand();
    stamp(step,0,bank['hard'+k].getChannelData(0),0,.46,.91);
    impulse(step,.009,.12,.096,960,7000);
    ring(step,.012,.32,.057,171*p,153*p);
    ring(step,.014,.29,.024,493*p,469*p);
    ring(step,.032,.17,.012,1080*p,1056*p);
    for(let i=0;i<9;i++)impulse(step,.026+rand()*.084,.023,rand()*.036,600,8500);
  }
  // Both loops use a shared low pressure component and independent
  // stereo air. A very slow motor slips against the electrical hum.
  for(const offshore of [false,true]){
    const rate=16000,b=bank[offshore?'squall':'vent']=context.createBuffer(2,rate*6.24,rate);
    const l=b.getChannelData(0),r=b.getChannelData(1);
    let dc=0,low=0;
    for(let i=0;i<l.length;i++){
      const t=i*tau/rate;
      low+=.052*(2*rand()-1-low);dc+=.012*(low-dc);
      l[i]=r[i]=offshore?.059*(low-dc):.024*(low-dc)+.0031*Math.sin(49.7*t)+.002*Math.sin(100*t);
    }
    for(const channel of [l,r]){
      let body=0,fine=0,air=0,motion=0;
      for(let i=0;i<l.length;i++){
        const n=2*rand()-1;
        body+=.09*(n-body);fine+=.57*(n-fine);air+=.18*(n-air);
        motion+=.0006*(n-motion);
        channel[i]+=(offshore?.021:.01)*body+(.9+motion*12)*(offshore?.008:.002)*(fine-air);
      }
      if(offshore){
        // Raindrops on the rail and sheet steel next to the camera.
        for(let j=0;j<172;j++){
          const t=rand()*(channel.length-640)|0,f=tau*(1120+rand()*2640)/rate;
          let a=.004+.026*rand()**3;
          for(let i=0;i<560;i++,a*=.984)channel[t+i]+=a*(Math.sin(i*f)+rand()-.5);
        }
      }
    }
    sealLoop(b);
  }
  // Propagated movement behind the closed tunnel doors. Short clicks
  // arrive in pairs as the two axles in each bogie go over a joint.
  const rail=buffer('rail',3.8);
  for(let i=0;i<12;i++){
    const t=.24*i,p=.96+rand()*.09,a=.12+.88*Math.sin(Math.PI*i/12);
    impulse(rail,t,.86,.094*a,52,415,3);
    for(const off of [0,.071]){
      ring(rail,t+off,.34,.012*a,237*p,193*p);
      impulse(rail,t+off,.29,.058*a,113,1820);
    }
  }
