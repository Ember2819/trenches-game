// Rig 07. All heights use the working deck as zero. +Z runs out to
// the landing pad, -Z to the process plant and the control room.
// One clock drives the physical scanner and its trace in the control room.
const rigScanRate=1.83;
const rigLocation={id:'rig',name:'Oil Rig 07',region:'North Sea',coords:'58°43′ N   01°29′ E',posts:['Muster Point','Drill Floor','Control Room']};
const rigSections=[
  {site:RIG,level:0,name:'Drill Floor',mid:[0,1.8],
   gates:[[0,6.8,15.2,'x',3.5],[0,-7.2,15.2,'x',3.5],[-7.55,-.2,14,'z',3.5],[7.55,-.2,14,'z',3.5]],
   starts:[[-6,5.9],[6,-6.25],[-6,-5.84]]},
  {site:RIG,level:0,name:'Control Room',mid:[0,-14],
   gates:[[-3.8,-9.97,2.4,'x',2.6],[3.8,-9.97,2.4,'x',2.6],[-7.7,-16.6,2.4,'z',2.6],[7.7,-16.6,2.4,'z',2.6]],
   starts:[[-6.8,-11.1],[6.85,-11.15],[0,-18.65]]}
];
function* createRig(){
  const T=THREE,root=new T.Group(),{PI,sin,cos,abs,max,min}=Math,tau=2*PI;
  root.name='Oil Rig 07';
  const sides=[-1,1],W=17.6,D=21.6,sea=-8.6;
  const yellow=0xf4ac21,ochre=0xbd7011,red=0xc2361a,cream=0xf4efda,orange=0xff5a14,
    blue=0x237083,teal=0x26605e,marine=0x1d3849,steel=0x53636a,silver=0xb2bcbf,
    black=0x161f22,rubber=0x252827,lime=0xa8dc4c,white=0xffffff;
  let randState=48371;
  function roll(){return (randState=Math.imul(randState,1664525)+1013904223>>>0)/4294967296}
  const rand=(a,b)=>a+(b-a)*roll();
  const floor={occlusion:mapScreens(),
    bounds:[-W,W,-D,D],walls:[],rayOnly:[],emitters:[],posts:[],hostages:[],exit:[0,-18],
    // Working deck, landing circle and H on the after-action survey.
    markings:'M-17.6-21.6H17.6V21.6H-17.6ZM-9.16 15.25a6.16 6.16 0 1 1 12.32 0a6.16 6.16 0 1 1-12.32 0M-4.12 13.16v4.18m2.24 0v-4.18M-4.12 15.25h2.24',
    spawn:[-3.3,19.4,-.21],starts:[[-3.3,19.4],[-5.15,20.15],[-1.5,20.15],[-6.2,18.2],[-.4,18.3]],
    sites:[[2,10.6],[-.35,1.55],[.4,-14.55]],
    spawns:[[-16,19],[1,20],[9.9,20.35],[16.2,14],[-8.9,13],[-1.1,8.6],[7.3,11.4],[-16.4,7.75],
      [-12.2,1.8],[-7.23,-2.74],[-3.45,2.72],[6.15,1.8],[13.9,3.1],[16.2,-3.2],[-16,-8.55],
      [5.4,-7.7],[-4.4,-8.25],[9,-9.4],[16.1,-14.7],[-10.5,-16.7],[-16.15,-19.65],
      [0,-20.7],[6.6,-18.4],[-6.67,-13.65],[2.8,-12.2],[11,-20.5]],
    intercepts:[
      [[-5.9,6.4,-2.4,8.8],[9.7,9.1,7.2,10.9],[2.5,5.1,1,7.6]],
      [[-6.1,-6.3,-2.8,-4.4],[5.95,-6.6,2.4,-4.6],[8,-.9,7.2,.8],[-10,4.4,-7,2.9]],
      [[-6.3,-13.4,-3.8,-11.6],[6.55,-13.4,3.8,-11.6],[9.3,-16.7,7,-16.5],[-9,-16.3,-7,-16.3]]
    ],
    storm:{start:8.7,period:24.8,lag:1.61},surface:()=> 'metal'
  };
  const time={value:0},night={value:0},flash={value:0};
  const control=(x,z)=>abs(x)<7.7&&z< -10&&z> -19.6;
  // Actual roof footprints drive rain, sound and lighting as well as the
  // shelter mask on the deck. The rig is open at the sides under the winch.
  const roofs=[];
  function open(x,y,z){
    for(const r of roofs)if(y<r.h&&abs(x-r.x)<r.w*.5&&abs(z-r.z)<r.d*.5)return 0;
    return 1;
  }
  floor.open=open;
  floor.wetness=(x,z)=>abs(x)<W-.32&&abs(z)<D-.32?open(x,.04,z):0;
  floor.exposure=(x,y,z)=>open(x,y,z)?1:control(x,z)?.04:.57;
  /*@@include(rigSteel.js)*/
  /*@@include(rigRain.js)*/
  /*@@include(rigSurfaces.js)*/
  /*@@include(rigDeck.js)*/
  /*@@include(rigConsole.js)*/
  /*@@include(rigTowers.js)*/
  /*@@include(rigVessel.js)*/
  yield;
  deck();
  yield;
  towers();
  supplyVessel();
  /*@@include(rigProps.js)*/
  instruments();
  yield;
  finishSteel();
  const shelter=rainCover(reflection);
  finishDeck();
  yield;
  const panes=[];
  for(const s of sides)for(let i=0;i<4;i++)panes.push([s*(3.615+i*1.17),1.682,-19.58,.55,.61,0,1]);
  scenery.glazing(root,floor,panes,night,{time,flash});
  buildCover(floor,[root]);
  /*@@include(rigStorm.js)*/
  function incident(x,y,z,tint,axis){
    const dark=night.value,inside=control(x,z)&&y<3.27;
    let energy=0,dx=.07,dy=.36,dz=.09,r=0,g=0,b=0;
    for(const l of lights){
      const X=l.x-x,Y=l.y-y,Z=l.z-z,rr=X*X+Z*Z;
      if(rr>42||l.inside!==inside)continue;
      const f=l.power*max(0,1-rr/42)/(2+rr+Y*Y);
      energy+=f;dx+=X*f;dy+=Y*f;dz+=Z*f;
      r+=l.r*f;g+=l.g*f;b+=l.b*f;
    }
    if(!inside){
      // A wide wash over the landing circle and a greener shoulder near
      // the recessed perimeter lights. The flare is a steady warm key.
      const X=x+3,Z=z-15.25,d=Math.sqrt(X*X+Z*Z);
      const pad=clamp((7.65-d)*.41,0,1)*clamp(1.25-y*.21,0,1);
      const rim=max(0,1-abs(d-5.97)*.64)*pad;
      const k=(dark?.41:.14)*pad;
      r+=.62*k+.027*rim;g+=.91*k+.19*rim;b+=1.17*k+.155*rim;
      energy+=k+.14*rim;dy+=k;dz-=k*.58;
      const glow=(dark?.41:.19)*max(0,1-((19-x)**2+(z-4.25)**2)*.008);
      r+=glow*1.83;g+=glow*.67;b+=glow*.19;
      energy+=glow;dx+=glow*2.8;dy+=glow;
    }
    // The same sample is also used by the bots, independently of the
    // timing of a flash on an individual screen.
    axis.set(dx,dy,dz).normalize();
    const sky=inside?.04:open(x,y,z)?dark?.105:.56:dark?.061:.27;
    const k=1/(sky+energy+.001);
    tint.setRGB((.74*sky+r)*k,(.92*sky+g)*k,(1.09*sky+b)*k);
    return clamp(sky+.55*energy,.062,.94);
  }
  floor.incident=incident;
  function lighting(dark){
    night.value=+!!dark;
    scene.fog.near=13;scene.fog.far=dark?69:82;
    scene.fog.color.setHex(dark?0x23354b:0x98acb7);
    hemi.color.setHex(dark?0x96c8fb:0xc8dff3);hemi.groundColor.setHex(dark?0x708296:0x94969a);
    sun.color.setHex(dark?0x91beff:0xe3f0ff);
    stormTime(0);
  }
  function update(dt){
    stormTime(score);
    updateWater(dt);
    moveTender(score);
  }
  uploads.push(sprayMap,shelter);
  return {root,floor,lighting,update,slices,reflect:wetReflection,reflectionScene,flash,uploads};
}
