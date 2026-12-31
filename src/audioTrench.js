  {
    // A blow felt in the ribs, and a bed of slow air under the ground for
    // the hunt. Two detuned low bands beat against each other in the bed.
    const jolt=buffer('jolt',.9);
    ring(jolt,0,.62,1.05,74,37);ring(jolt,.004,.3,.5,131,58);
    impulse(jolt,0,.12,.72,46,520);impulse(jolt,.012,.5,.32,38,210,4);
    const bed=bank.undertow=context.createBuffer(1,96000,8000),d=bed.getChannelData(0);
    let a=0,b=0,c=0,e=0,hum=0;
    for(let i=0;i<d.length;i++){
      const x=2*rand()-1,t=i/8000;
      b+=.034*(x-a-.05*b);a+=.034*b;
      e+=.049*(x-c-.07*e);c+=.049*e;
      hum+=.02*(x-hum);
      d[i]=.034*a*(.72+.28*Math.sin(t*1.05))+.021*c*(.66+.34*Math.sin(t*.52+1))+.11*hum;
    }
    sealLoop(bed);
  }
