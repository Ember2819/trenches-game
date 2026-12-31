let parcel=0;
function crate(x,z,w=1.21,d=1.08,h=1.05,high=false){
  const n=high?2:1;
  barrier(x,z,w,d,h*n);
  for(let k=0;k<n;k++){
    const y=k*h,label=parcel++%6,slat=[0x916b4a,0xa78962,0x7f6c4f,0x90714e,0x84684b,0x9e805a][label];
    box(x,y+h*.5,z,w-.036,h-.064,d-.036,slat,'boards','wall');
    if(k===n-1){
      // Three planks sit flush against the edge rails, under the straps.
      const length=(d-.15)/3;
      for(const j of [-1,0,1])
        box(x,y+h-.017,z+length*j,w-.041,.033,length-.006,j===0?0x8d724c:0xa48962,'wood','wall');
    }
    for(const s of sides){
      for(const a of sides)box(x+a*(w-.11)*.5,y+h*.5,z+s*(d-.078)*.5,.116,h,.088,0x785f40,'wood','wall');
      for(const a of [.068,h-.068])box(x,y+a,z+s*(d-.064)*.5,w,.13,.073,0xaf9667,'wood','wall');
      const strip=x+w*.284*s;
      box(strip,y+h*.502,z,.046,h+.008,d+.027,iron);
      for(const t of sides){
        const Z=z+t*(d*.5+.017),side=t>0?0:2;
        panel(strip,y+h*.7,Z,.065,.088,side,steel,'paint','print');
        panel(strip,y+h*.709,Z+t*.003,.036,.037,side,black,'paint','print');
        for(const Y of [y+.067,y+h-.066]){
          const X=x+s*(w*.5-.06);
          panel(X,Y,Z,.031,.031,side,iron,'paint','print');
          panel(X,Y+.005,Z+t*.003,.022,.01,side,steel,'paint','print');
        }
      }
      // Recessed side handles. A different slip on each end of the lot
      // makes a dropped crate legible from either side of the approach.
      const side=s>0?1:3,X=x+s*(w*.5-.013);
      panel(X,y+h*.726,z,.428,.135,side,iron,'paint','print');
      panel(X+s*.002,y+h*.726,z,.34,.093,side,black,'paint','print');
      box(X,y+h*.766,z,.048,.031,.318,steel);
      const tag=label%3;
      panel(x+.037*(tag-1),y+h*(.48+.054*tag),z+s*(d*.5-.011),.397,.298,s>0?0:2,
        white,'print','print',.079,.093,.502+tag/12,.1035-(label/3|0)*.1);
    }
  }
}
function container(x,z,color){
  block(x,z,2.51,5.98,2.51,color,'paint',0,'bodywork');
  for(const side of sides){
    const X=x+side*1.275,Z=z+2.997*side;
    for(let i=-14;i<=14;i++)box(X,1.26,z+.2*i,.065,2.315,.096,color);
    for(const y of [.074,2.441])box(X,y,z,.106,.146,6.006,iron);
    box(x,1.254,Z,.053,2.44,.028,black);
    for(const h of [-1.04,-.34,.34,1.04]){
      tube([x+h,.078,Z+side*.043],[x+h,2.407,Z+side*.043],.036,steel);
      for(const y of [.29,1.27,2.189])box(x+h,y,Z+side*.062,.105,.089,.05,iron);
    }
    sign(x+.655,1.9,Z+side*.081,.491,side===1?0:2,18);
  }
}
function bags(x,z,along=true,n=4){
  const len=n*.818,phase=x*7.2-z*4.7;
  barrier(x,z,along?.68:len,along?len:.68,.965);
  // Offset the joints every other course and use half bags at the ends.
  // Each ring is pushed by the same sag field as the one above it.
  const ring=[-1,-.77,-.23,.27,.8,1],canvas=[0x9c8765,0x716c4b,0x898265,0x73644b];
  const settle=(s,j)=>j*.236+.024*sin(phase+s*3.7+j*.45)+.008*sin(s*13.1+phase);
  for(let j=0;j<4;j++)for(let k=0;k<n+j%2;k++){
    const shift=(j%2)*.5,first=max(0,k-shift),last=min(n,k+1-shift);
    const low=(first-n/2)*.818,wide=(last-first)*.818;
    const shade=canvas[Math.floor(roll()*canvas.length)],offset=rand(-.039,.039);
    const tip=rand(-.032,.032),crease=rand(-.047,.047),start=rand(0,1);
    let previous;
    for(let i=0;i<ring.length;i++){
      const t=ring[i],s=low+wide*.5+t*(wide*.5+.014);
      const tuck=i===0||i===ring.length-1,pressed=1-.296*t**6;
      const y=(settle(s,j)+settle(s,j+1))*.5;
      const hoop=[];
      for(let b=0;b<8;b++){
        const a=b*PI/4,side=cos(a),up=sin(a);
        const fold=side*sin(phase+5.96*s+j),p=s+.024*up*side+.012*t*fold;
        const h=y+up*pressed*(.135+.008*fold)+tip*t*.53;
        const d=offset+crease*t+side*pressed*(.314+.021*fold-.022*up);
        const point=along?[x+d,h,z+p]:[x-p,h,z+d];
        const slope=1.013*t**5-.19*side*crease;
        const normal=(along?new T.Vector3(side,2*up,slope):new T.Vector3(-slope,2*up,side)).normalize();
        hoop.push({point,normal});
      }
      if(previous)for(let b=0;b<8;b++){
        const a=(b+1)%8,A=previous[b],B=previous[a],C=hoop[a],D=hoop[b];
        face(A.point,B.point,C.point,D.point,shade,'sacking','wall',.146,(t-ring[i-1])*wide*.476,start+.146*b,ring[i-1]*wide*.476,[A.normal,B.normal,C.normal,D.normal]);
      }
      if(tuck){
        const p=s+.026*t,d=offset+crease*t,end=along?[x+d,y,z+p]:[x-p,y,z+d];
        for(let b=0;b<8;b++){
          const A=hoop[b],B=hoop[(b+1)%8];
          face(A.point,B.point,end,end,shade,'sacking','wall',.16,.167,.14*b,.035);
        }
      }
      previous=hoop;
    }
  }
}
function depotWall(x,z,w,d,h,c){
  block(x,z,w,d,h,c,'stone',0,'wall');
  box(x,.326,z,w+.035,.652,d+.035,0x504e3f,'stone','wall');
  box(x,h-.151,z,w+.068,.202,d+.068,0x803823,'paint','wall');
}
function buildings(){
  // Guard station with a walk-through porch, a half-sill firing window,
  // and two entrances offset so a single shot cannot cover both.
  const y=3.41;
  for(const [x,z,w,d] of [[-16.1,-2.7,.24,9.32],[-13.24,-7.27,5.76,.26],[-15.12,1.92,2,.23],
    [-11.25,1.92,2.04,.23],[-10.32,.77,.23,2.24],[-10.32,-2.78,.23,1.44],[-10.32,-6.65,.23,1.26]])
    depotWall(x,z,w,d,y,0xbab4a0);
  block(-10.32,-4.78,.24,2.53,1.078,0x9b9985,'stone',0,'wall');
  box(-10.31,1.103,-4.78,.491,.095,2.624,stone,'stone','wall');
  block(-10.32,-4.78,.234,2.53,1.116,0xbab4a0,'stone',2.285,'wall');
  block(-13.2,-2.69,7.86,10.65,.28,0x54483c,'paint',y,'wall');roofAt(-13.2,-2.69,7.86,10.65,y);
  for(let j=0;j<24;j++)box(-16.976+j*.328,3.723,-2.69,.047,.108,10.644,0x6f4631);
  for(const x of [-16.94,-9.44])box(x,3.417,-2.664,.2,.246,10.653,iron);
  for(const z of [-7.838,2.412])box(-13.193,3.372,z,7.827,.196,.192,steel);
  box(-13.154,2.992,2.021,3.419,.759,.153,0x3b3934);
  sign(-13.16,2.898,2.109,2.543,0,4,true);
  box(-10.176,2.789,-4.72,.082,.215,1.983,cream,'bulb','print');
  lampAt(-10.04,2.738,-4.721,2.21,1.22,1.06,.68,6.1);
  halo(-10.054,2.71,-4.71,.844,cream,.69);
  box(-12.861,3.321,-1.22,2.065,.07,.312,0xc2e9ff,'bulb','print');
  lampAt(-12.83,3.07,-1.22,2.34,.585,1.214,1.645,5.7);
  block(-13.8,-3.61,3.927,.852,.883,0x766444,'wood',0,'wall');
  box(-13.8,.909,-3.61,4.132,.072,1.002,0x997a57,'wood','wall');
  for(let j=0;j<4;j++){
    box(-15.656,1.13,-6.743+j*.542,.621,2.26,.528,steel);
    box(-15.34,1.13,-6.743+j*.542,.043,2.17,.481,olive);
    for(let k=0;k<4;k++)box(-15.309,1.819+k*.064,-6.714+j*.542,.041,.029,.331,iron);
  }
  barrier(-15.629,-5.941,.688,2.19,2.26);
  // Two opening lights, a rebated sill, latch and hinges.
  for(const z of [-5.989,-4.78,-3.57]){
    box(-10.302,1.718,z,.152,1.153,.057,steel);
    box(-10.211,1.846,z,.061,.158,.082,iron);
  }
  for(const y of [1.171,2.249])box(-10.302,y,-4.78,.168,.059,2.436,iron);
  for(const z of [-5.311,-4.257]){
    box(-10.421,1.319,z,.033,.131,.037,steel);
    box(-10.437,1.38,z,.041,.025,.113,black);
  }
  const lights=[-5.382,-4.177].map(z=>[-10.302,1.714,z,.583,.531,1,0]);
  moving.push(scenery.glazing(root,floor,lights,{value:1},null,true));
  // Cable and base for the desk lamp, radio lead into the chase.
  tube([-15.266,.945,-3.83],[-15.266,.962,-3.83],.109,iron,12,true);
  tube([-15.266,.961,-3.83],[-15.266,.982,-3.83],.097,red,12,true,.08);
  cables([-15.265,.959,-3.83],[-15.493,.965,-4.05],0,.008);
  tube([-15.493,.965,-4.05],[-15.662,.092,-4.143],.01,black,5);
  tube([-13.678,.963,-3.896],[-13.897,.959,-4.139],.01,black,5);
  cables([-13.897,.96,-4.139],[-13.8,.17,-4.176],.107,.009);
  for(const j of [0,1,2])crate(-11.95+j*1.254,6.23,1.218,1.06,1.06,j===2);
  crate(-14.08,-11.21,1.27,1.738,1.12,true);
  bags(-11.2,-13.95,false,4);bags(-16.15,13.63,false,5);
  workshop();
  // Cover on the approach and along the exposed side of the smoke.
  bags(4.425,-4.77,false,4);bags(2.635,-8.17,true,4);
  bags(5.22,-13.61,false,4);crate(3.38,-11.16,1.42,1.109,1.166);
  crate(7.38,1.6,1.324,1.61,.986,true);crate(8.832,1.58);
  crate(-6.317,-17.25,1.2,1.25,.941,true);
  for(const [x,z,c] of [[-18.4,7.23,0x783224],[16.31,14.23,0x285761],[18.68,-8.91,0x973623],
    [2.46,-23,0x405345],[11.6,-21.56,0x314d5a]])container(x,z,c);
  crate(16.96,-14.615,1.72,1.88,1.01,true);crate(14.77,-17.642,1.16,1.09);
  crate(-11.117,18.94,1.7,1.15,.98,true);crate(-13.03,19.49);
  bags(-4.19,-20.71,false,4);bags(-13.669,-20.55,false,4);
  // Approach on foot from the south. The pilot lands east of the mark.
  tube([signal[0],.022,signal[1]],[signal[0],.347,signal[1]],.106,olive,8,true);
  tube([signal[0],.347,signal[1]],[signal[0],.409,signal[1]],.084,0x58ff73,8,true,.08,'bulb','print');
  halo(signal[0],.44,signal[1],1.62,0x35ff69,1.51,1);
  lampAt(signal[0],.81,signal[1],1.88,.18,2.021,.53,4.14);
  for(const t of [[3.28,-16.27,-1,false],[16.8,-20.44,1],[15.98,4.6,1,false],[-15.91,16.65,1]])sodium(...t);
}
function workshop(){
  // Roadside recovery yard. A shallow canopy and a hose loop break up
  // the silhouette of the open service bays.
  for(const x of [6.41,12.493]){
    depotWall(x,13.93,.266,7.197,3.844,0xb2a894);
    for(const z of [10.46,13.71,17.45])
      box(x,1.91,z,.315,3.82,.17,iron);
  }
  block(9.45,17.45,6.327,.239,3.862,0x87745a,'paint',0,'wall');
  for(let i=0;i<15;i++)box(9.47,.153+i*.237,17.314,5.714,.047,.12,0x655f4a);
  for(const x of [6.43,9.45,12.483]){
    block(x,10.331,.294,.35,3.946,0xb44c2b,'paint',0,'solid');
    box(x,.201,10.308,.335,.412,.432,black);
    box(x,.89,10.308,.306,.229,.381,cream);
  }
  block(9.446,13.476,7.44,8.887,.223,iron,'paint',3.866,'wall');
  roofAt(9.446,13.476,7.44,8.887,3.866);
  box(9.451,3.612,9.086,7.504,.657,.325,red);
  box(9.451,3.429,8.899,7.503,.063,.09,0xfcd585,'marker','print');
  box(9.451,4.238,8.886,3.321,1.741,.192,iron);
  sign(9.451,4.238,8.779,3.271,2,5,true);
  for(const x of [7.864,10.819]){
    box(x,3.799,11.01,1.757,.115,.284,cream,'bulb','print');
    lampAt(x,3.726,11.01,2.51,1.38,1.015,.512,6.55);
  }
  // Faded, broken bay markings around the car.
  for(const x of [6.686,8.987]){
    for(const [z,length] of [[10.963,1.504],[13.285,2.546],[14.936,.476]])
      box(x,.006,z,.071,.012,length,0xa99770);
  }
  box(7.84,.005,15.192,2.37,.011,.073,0x94815f);
  for(const z of [12.25,12.997]){
    tube([12.358,1.928,z],[12.259,1.928,z],.019,steel,6);
  }
  crate(11.349,15.733,1.558,1.148,1.23,true);
  for(const z of [10.51,13.681]){
    block(3.621,z,.664,.929,1.671,0xaf2725,'paint',0,'bodywork');
    box(3.62,1.536,z,.724,.646,.975,cream);
    box(3.618,1.878,z,.781,.047,1.026,iron);
    box(3.612,1.208,z,.731,.043,.967,iron);
    box(3.623,.072,z,.827,.154,1.064,iron);
    for(const s of sides){
      box(3.618,1.543,z+s*.472,.767,.663,.031,steel);
      box(3.613,.628,z+s*.462,.656,.961,.026,iron);
    }
    box(3.248,1.584,z,.068,.377,.747,iron);
    sign(3.21,1.584,z,.667,3,2,true);
    for(let i=0;i<6;i++)box(3.247,1.311,z-.269+i*.074,.047,.058,.044,i===5?red:steel);
    panel(3.247,1.31,z+.26,.143,.054,3,0xb4c445,'marker','print');
    sign(3.274,.82,z,.784,3,6);
    sign(3.624,.819,z-.479,.551,2,11);
    for(let i=0;i<5;i++)box(3.281,.25+i*.046,z,.029,.023,.502,iron);
    box(3.552,1.253,z+.51,.277,.442,.094,black);
    const end=[3.499,1.089,z+.638];
    tube([3.464,1.444,z+.497],[3.453,1.356,z+.681],.022,steel);
    tube([3.453,1.356,z+.681],end,.056,green,7,true);
    tube([3.396,1.363,z+.641],[3.381,1.201,z+.626],.021,steel);
    tube([3.381,1.201,z+.626],end,.022,steel);
    let from=[3.799,1.625,z+.481];
    for(let j=0;j<=18;j++){
      const u=j/18,a=PI*u,to=[3.799-.3*u-.149*sin(a),1.59-.501*u-1.07*sin(a),z+.638+.123*sin(a)+.066*sin(2*a)];
      tube(from,to,.027,black,6);from=to;
    }
  }
  crate(6.012,20.619,1.731,1.087,.98,true);
  crate(4.238,20.671,1.523,1.091,.99);
  bags(11.358,20.62,false,5);
  bags(16.223,7.278,false,4);
  bags(14.691,-.58,false,4);
}

// Green chemical lights mark the hold boundary, clear of the amber
// landing lights. Leave gaps where the concrete dividers cross the arc.
function signalPost(){
  for(let i=0;i<20;i++){
    const t=i*tau/20,d=convoyRun.perimeter,dx=cos(t),dz=sin(t);
    const x=signal[0]+d*dx,z=signal[1]+d*dz;
    if(floor.walls.some(b=>b.y<.16&&abs(x-b.x)<b.w/2+.14&&abs(z-b.z)<b.d/2+.14))continue;
    const p=u=>[x-u*dz,.039,z+u*dx];
    tube(p(-.109),p(.113),.022,0x47fe8a,5,true,.022,'bulb','print');
    tube(p(-.133),p(-.101),.027,iron,5,true,.027,'paint','print');
    halo(x,.065,z,.239,0x42eb77,.59);
  }
  // The handset stands beside the tagged supply case.
  const x=3.38,z=-11.16;
  sign(x,.81,z+.57,.84,0,15,true);
  const r=3.939;
  box(r,1.301,z+.112,.207,.312,.129,black);
  box(r,1.402,z+.18,.131,.053,.011,0x85d5af,'marker','print');
  for(let i=0;i<4;i++)box(r,1.336-i*.023,z+.18,.162,.01,.01,iron);
  tube([r+.069,1.45,z+.1],[r+.1,1.924,z+.1],.011,black,5);
}
