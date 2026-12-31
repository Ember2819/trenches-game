  // Debris and gear are rendered once. All variation here uses the private
  // sound-bank seed.
  for(let k=0;k<2;k++){
    const p=.94+rand()*.12;
    const glass=buffer('glass'+k,.63),cup=buffer('ceramic'+k,.41);
    const tin=buffer('metal'+k,.42),plastic=buffer('plastic'+k,.32);
    // Fracture front and a widening scatter of small, inharmonic shards.
    impulse(glass,0,.032,.89,860,14300);
    impulse(glass,.007,.11,.63,640,5630);
    ring(glass,.004,.075,.17,1210*p,1085*p);
    ring(glass,.002,.047,.17,2810*p,2530*p);
    impulse(cup,0,.042,1.1,480,7500);
    ring(cup,.001,.072,.31,904*p,831*p);
    ring(cup,0,.087,.19,2240*p,2140*p);
    for(let j=0;j<27;j++){
      const t=.013+.49*rand()**1.5,v=.28*(1-t*1.58),f=1350+rand()*4640;
      impulse(glass,t,.018,v*1.3,1220,12500);
      ring(glass,t,.039+rand()*.083,v*.46,f,f*.982);
      if(j<10){
        impulse(cup,t*.64,.027,v*1.72,560,7400);
        ring(cup,t*.64,.051,v*.78,f*.58,f*.566);
      }
    }
    for(let j=0;j<3;j++){
      const t=[0,.112,.179][j],v=[1,.48,.29][j],f=1+.06*j;
      stamp(tin,t,metal,2.484,.092,.84*v,p*f);
      impulse(tin,t,.031,.84*v,680,12800);
      ring(tin,t,.19,.23*v,726*p,684*p);
      ring(tin,t,.16,.16*v,2261*p,2232*p);
      impulse(plastic,t,.055,1.21*v,130,3340);
      ring(plastic,t,.078,.39*v,566*p*f,266*p*f);
      ring(plastic,t,.038,.14*v,1150*f,855*f);
    }
    // Weave friction swells, then a dull tug and a small buckle tap.
    const sling=buffer('sling'+k,.33);
    for(let j=0;j<19;j++){
      const t=.012*j+rand()*.018;
      impulse(sling,t,.074,.063*Math.sin(.23+j*.14),190,1610+rand()*1810,3.3);
    }
    stamp(sling,.03,bank['gravel'+k].getChannelData(0),.09,.255,.55,.78);
    stamp(sling,.117,metal,3.271,.145,.46,p);
    ring(sling,.134,.089,.038,194,92);
  }
  // Ejected magazines use the otherwise silent .38–.62 s slot on the
  // decoded foley reel. A hollow body, metal catch, then a scraping bounce.
  if(metal){
    const mag=metal.subarray(Math.round(.38*hz),Math.round(.62*hz));
    stamp(mag,0,bank.plastic0.getChannelData(0),0,.23,.47,.84);
    stamp(mag,.002,metal,2.484,.091,.81,.79);
    stamp(mag,.102,metal,3.27,.125,1.27,1.08);
    ring(mag,.004,.098,.19,317,147);
  }
  const tread=buffer('tread',.236),land=buffer('land',.337),lift=buffer('lift',.89);
  impulse(tread,.001,.043,.33,410,4840);
  ring(tread,.003,.072,.18,376,193);
  impulse(tread,.036,.146,.21,180,1840);
  stamp(tread,.033,tread,0,.03,.25,.84);
  // Bake short, dark returns from each actual heel strike. A stairwell
  // adds the hard tread contact and closer, denser reflections. Keep the
  // entire plant in one mono voice, including for a squad on the stairs.
  for(let i=0;i<6;i++)for(const stairs of [false,true]){
    const data=buffer((stairs?'stairStep':'roomStep')+i,.5);
    data.set(bank[(stairs?'hard':'tile')+i].getChannelData(0));
    if(stairs)stamp(data,0,tread,0,.23,.3,.98+.029*i);
    const times=stairs?[.005,.012,.019,.03,.044,.068]:[.012,.023,.039,.065];
    let low=0;
    // Traverse once in time order. A little energy from each return
    // feeds the later taps, losing high frequencies on each bounce.
    const taps=times.map(t=>Math.round(hz*t));
    const gains=times.map((t,j)=>(j%2?-.18:.24)*Math.exp(-22*t));
    for(let j=0;j<data.length;j++){
      low+=.31*(data[j]-low);
      for(let k=0;k<taps.length&&j+taps[k]<data.length;k++)data[j+taps[k]]+=low*gains[k];
    }
  }
  impulse(land,0,.22,1.09,44,906);
  ring(land,.004,.193,.35,151,67);
  stamp(land,.03,bank.hard1.getChannelData(0),0,.3,2.6,.82);
  stamp(land,.074,metal,3.27,.22,.94,.87);
  // Cabin vibration comes up through the seat as the skids unload.
  impulse(lift,.01,.53,.74,67,544);
  ring(lift,.01,.39,.109,119,58);
  stamp(lift,.053,metal,3.252,.246,.68,.77);
  impulse(lift,.17,.694,.54,44,351,3.9);
