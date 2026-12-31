// Moulded plastic tanks. The top and bottom shoulders and strengthening
// ribs are part of the silhouette, including when seen from the helicopter.
function roofTank(x,z){
  const color=pick([0x323432,0x54574e,0xbdbba3,0x716553]),enamel=0xaebfb2;
  const rings=[[.014,1.14],[.052,1.22],[.139,1.26],[.211,1.26],[.242,1.218]];
  for(const h of [.52,1.03,1.54,2.05]){
    rings.push([h-.065,1.218],[h-.027,1.257],[h+.038,1.257],[h+.061,1.218]);
  }
  rings.push([2.21,1.218],[2.29,1.252],[2.341,1.244],[2.424,1.18],[2.482,1.058],[2.547,.65],
    [2.57,.421],[2.645,.412],[2.652,.438,iron],[2.712,.438,shadow],[2.736,.394,iron],[2.744,0,0x393d38]);
  const n=18;
  for(let j=0;j<n;j++){
    const a=tau*j/n,b=tau*(j+1)/n;
    const p=(i,u)=>[x+Math.sin(u)*rings[i][1],rings[i][0],z+Math.cos(u)*rings[i][1]];
    for(let i=1;i<rings.length;i++){
      const [h,r,ink]=rings[i],fall=r-rings[i-1][1];
      const stain=1-.23*Math.max(0,Math.sin(a*7-z)*Math.sin(a*5+2));
      const under=fall>.012?.43:fall<-.012?1.14:1;
      const shade=under*stain*(i<3?.51:1);
      const c=p(i,b);
      quad('wall',ink||color,p(i-1,a),p(i-1,b),c,r?p(i,a):c,
        2.12/n,Math.hypot(h-rings[i-1][0],fall)*.37,.6*x+2.12*j/n,h*.37,shade*.88,shade);
    }
  }
  // Tank cap lugs. Each tank connects to the common low-pressure line.
  box(x,2.775,z,.41,.06,.077,0x5d605b,'solid');
  for(const s of [-1,1])box(x+s*.199,2.751,z,.047,.064,.106,iron,'solid');
  const chrome=0x939990,pipe=0x5d665f;
  for(const h of [.329,2.129]){
    tube([x-1.164,h,z],[x-1.376,h,z],.065,pipe,'solid',7);
    tube([x-1.219,h,z],[x-1.265,h,z],.11,chrome,'solid',8);
    tube([x-1.292,h,z],[x-1.34,h,z],.084,rust,'solid',6);
  }
  tube([x-1.339,.322,z],[x-1.339,2.136,z],.031,enamel,'solid',7);
  tube([x-1.339,.33,z],[x-1.339,1.26+.41*Math.cos(z),z],.032,green,'solid',7);
  for(const h of [.683,1.851])tube([x-1.36,h,z],[x-1.2,h,z],.041,iron,'solid',5);
  const badge=(u,v)=>[x-1.213,.79+v*.127,z+.2+u*.164];
  paperFace(stationery.label,badge(-1,-1),badge(1,-1),badge(1,1),badge(-1,1),0xc9c5ad);
  const point=(a,h,t)=>[a,h,z+t];
  tube(point(x-1.32,.329,0),point(9.29,.246,0),.099,pipe,'solid',8);
  for(const X of [9.393,9.814,9.978])tube(point(X-.042,.25,0),point(X+.042,.25,0),.134,chrome,'solid',8);
  tube(point(9.61,.27,0),point(9.61,.54,0),.024,chrome);
  tube(point(9.61,.492,0),point(9.61,.56,0),.058,iron);
  box(9.61,.548,z+.126,.069,.042,.367,0xac452d,'solid',.09);
  flat('ao',0x251e13,x,z,3.68,3.61,.014);
  flat('stain',0x7d7860,x-1.72,z+.18,1.28,1.59,.012,z);
}
// Raised coping, wiring, a weather hood and the maintenance hatch. Keep
// the full width of the stair doorway and both roof paths open.
function roofHatch(w){
  const x=w.x+w.side*.86,z=10.67;
  box(x,3.098,z,3.94,.09,4.34,0x938875,'wall');
  box(x,3.145,z,3.69,.042,4.07,0x837d6c,'wall');
  for(const s of [-1,1]){
    box(x+s*1.923,3.039,z,.064,.138,4.33,iron,'solid');
    box(x,3.039,z+s*2.132,3.83,.138,.065,iron,'solid');
    const Z=8.621;
    box(x+s*1.735,1.536,Z,.121,2.999,.066,rock,'wall');
    tube([x+s*1.661,.15,Z],[x+s*1.661,2.97,Z],.028,iron,'solid');
  }
  const X=x-.37;
  for(const i of [-1,1]){
    box(X+i*.775,3.235,z,.075,.19,1.651,iron,'solid');
    box(X,3.235,z+i*.791,1.54,.19,.071,iron,'solid');
  }
  box(X,3.34,z,1.72,.117,1.74,0x637069);
  for(let j=-3;j<=3;j++)box(X+j*.217,3.411,z,.052,.036,1.56,0x8b9381,'solid');
  for(const j of [-1,1])box(X-.83,3.4,z+j*.52,.101,.06,.174,iron,'solid');
  box(x+.953,2.92,z+.89,.21,.44,.22,rock);
  tube([x+.953,3.16,z+.89],[x+.953,3.62,z+.89],.157,0x7b7a6b,'solid',10);
  tube([x+.953,3.62,z+.89],[x+.953,3.739,z+.89],.213,iron,'solid',10,.061);
  // Weathered ventilation louvres on the blank half of the headhouse.
  const u=w.x;
  box(u,1.719,8.621,1.186,1.113,.083,iron);
  panel('solid',shadow,u,1.719,8.576,1.114,1.021,-1);
  for(let i=0;i<10;i++){
    const y=1.24+i*.103;
    quad('solid',0x888577,[u+.544,y,8.511],[u-.544,y,8.511],
      [u-.544,y+.087,8.571],[u+.544,y+.087,8.571],1,.09,0,0,1.2,.36);
  }
  const door=w.x+w.side*1.72;
  box(door,2.926,8.685,1.632,.278,.191,rock);
  box(door,2.803,8.484,1.731,.078,.604,0x6f756c);
  for(let j=-4;j<=4;j++)box(door+j*.183,2.847,8.432,.022,.018,.493,iron,'solid');
  box(door,2.745,8.23,1.72,.058,.069,0x474a41,'solid');
  box(door,2.701,8.42,.69,.052,.112,iron,'solid');
  box(door,2.665,8.422,.56,.025,.079,0xffe9b7,'unlit');
  for(const j of [-1,1])tube([door+j*.741,2.84,8.259],[door+j*.741,3.04,8.674],.021,iron);
}
