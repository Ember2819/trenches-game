// The carrier runs at a steady speed before the impact. Bake its
// cylinder pulses, low gearbox rattle and the wind into short loops.
{
  const random=soundRandom(3533),rate=16000;
  const loop=(key,seconds)=>{
    const b=bank[key]=context.createBuffer(1,Math.round((seconds+.24)*rate),rate);
    return b.getChannelData(0);
  };
  const motor=loop('diesel',3),air=loop('passWind',5),fire=loop('wreck',4);
  let hum=0,low=0,high=0,body=0,phase=0,drift=0;
  for(let i=0;i<air.length;i++){
    const t=i/rate,n=2*random()-1;
    low+=.063*(n-low);hum+=.019*(low-hum);
    high+=.46*(n-high);body+=.146*(high-body);
    drift+=.00049*(n-drift);
    air[i]=(.068*(low-hum)+.009*(high-body))*(.91+drift*13);
    if(i<motor.length){
      phase+=tau*(42.54+.83*Math.sin(t*3.26)+drift*18)/rate;
      motor[i]=.034*Math.sin(phase)+.011*Math.sin(phase*.5)+.019*Math.sin(phase*2+.5)
        +.009*Math.sin(phase*4+.12)+(.104+.06*Math.sin(phase*2))*body+.018*(high-body);
    }
    if(i<fire.length)fire[i]=(.161*low+.045*(body-high))*(1.09-drift*18);
  }
  for(let j=0;j<153;j++){
    const t=random()*(fire.length-900)|0;
    let k=.012+.133*random()**4;
    for(let i=0;i<800;i++,k*=.974)fire[t+i]+=(2*random()-1)*k;
  }
  for(const key of ['diesel','passWind','wreck'])sealLoop(bank[key]);
  const metal=buffer('cabMetal',1.88);
  impulse(metal,.006,.72,.56,104,7218);
  ring(metal,.018,.56,.42,159,56);
  for(let j=0;j<26;j++){
    const u=(j+random())/26,t=.013+u*u*1.28;
    const k=(.8+.2*random())*(1-u*.77),f=580+random()*2260;
    impulse(metal,t,.067,.21*k,1400,13500);
    ring(metal,t,.39,.084*k,f*1.35,f);
    ring(metal,t,.18,.059*k,352,266);
  }
}
