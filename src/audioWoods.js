  for(let k=0;k<2;k++){
    const earth=buffer('clod'+k,.22),wood=buffer('splinter'+k,.28),wet=buffer('splash'+k,.35);
    impulse(earth,0,.093,1.32,124,1770);
    ring(earth,.003,.102,.33,378,97);
    impulse(wood,0,.032,1.1,510,8700);
    ring(wood,.002,.119,.36,641,269);
    ring(wood,.004,.058,.25,1190,842);
    impulse(wet,0,.115,.83,260,4750);
    for(let i=0;i<19;i++){
      const t=.007+.21*rand()**1.7,v=1-3.6*t,f=540+rand()*2310;
      impulse(earth,t,.04,v*.21,450,3220);
      impulse(wood,t,.021,v*.28,1500,10500);
      ring(wet,t,.042,v*.14,f,1.9*f);
    }
  }

  // Stereo wind at one third rate. A shared low buffeting component
  // keeps the centre steady while higher leaf noise moves independently.
  const canopy=bank.canopy=context.createBuffer(2,120640,16000);
  const left=canopy.getChannelData(0),right=canopy.getChannelData(1);
  let bass=0,dc=0;
  for(let i=0;i<left.length;i++){
    bass+=.046*(2*rand()-1-bass);dc+=.012*(bass-dc);
    left[i]=right[i]=.048*(bass-dc);
  }
  for(const data of [left,right]){
    let air=0,hiss=0,flutter=0,body=0,pressure=0;
    for(let i=0;i<data.length;i++){
      const x=2*rand()-1;
      flutter+=.0013*(x-flutter);
      air+=.12*(x-air);hiss+=.7*(x-hiss);
      const w=.094+flutter*.5;
      pressure+=w*(x-body-.38*pressure);body+=w*pressure;
      data[i]+=.019*pressure+.006*(hiss-air)*(.8+13*flutter);
    }
  }
  sealLoop(canopy);
  const roll=buffer('roll',2.63),limb=buffer('limb',1.55),drip=buffer('drip',.89);
  for(let i=0;i<4;i++){
    const t=.019+i*.34+rand()*.09;
    impulse(roll,t,1.4,.163*(1-t*.59),45,340,4);
    const time=.017+i*.2+rand()*.126,drop=829+rand()*780;
    ring(drip,time,.065,.032,drop,drop*1.54);
    impulse(drip,time,.058,.054,730,5400);
  }
  // Fibres rubbing under load, with more and more slips before the snap.
  for(let i=0;i<42;i++){
    const u=i/42,at=1.17-(1-u)**1.52+rand()*.012,f=172+112*u+rand()*34;
    ring(limb,at,.086,.009,f,f*.94);
    impulse(limb,at,.068,.045,134,1160);
    if(i%5===0)impulse(limb,at,.025,.038,627,3620);
  }
  impulse(limb,1.17,.085,.114,310,3940);
  stamp(roll,.12,bank.treeline.getChannelData(0),0,1.9,.36,.56);
  // Raspy, falling corvid calls. Noisy breath excites two broad moving
  // resonances, the second call breaking off sooner and further away.
  const rook=buffer('rook',1.41);
  for(let k=0;k<2;k++){
    const n=Math.floor(hz*(k?.32:.44)),start=Math.floor(hz*(k?.77:.04));
    let a=0,b=0,c=0,d=0,phase=0;
    for(let i=0;i<n;i++){
      const u=i/n,f=567+93*Math.sin(3.8*u)-193*u-46*k;
      phase+=(f+rand()*134-67)*tau/hz;
      const x=(2*rand()-1)*(.58+.42*Math.sin(phase))+.23*Math.sin(phase*2);
      const w=f*tau/hz;
      b+=w*(x-a-.23*b);a+=w*b;
      d+=2.8*w*(x-c-.39*d);c+=2.8*w*d;
      rook[start+i]=(b+.52*d)*(k?.027:.039)*Math.sin(Math.PI*u)**.67;
    }
  }
