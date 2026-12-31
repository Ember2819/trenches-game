// The carrier is moving towards +Z. Troops look out through the back,
// towards the escort and the closed pass. The final bed and road are in
// floor coordinates so impacts and the first step off the tailgate agree.
const passLocation={id:'pass',name:'Blackpine Pass',region:'Dinaric Alps',coords:'43°07′ N   18°55′ E'};
const convoyRun={
  truck:-1.45,rear:16.6,bed:1.12,hit:3.6,stop:4.82,release:5.23,hold:54,perimeter:5.65,
  signal:[4.85,-9],pad:[11.25,-9]
};
function* createBlackpine(){
  const T=THREE,root=new T.Group(),{PI,sin,cos,abs,max,min,sqrt}=Math,tau=2*PI;
  const {truck,rear,bed,hit,stop,signal,pad}=convoyRun;
  const sides=[-1,1],white=0xffffff,steel=0x65727a,iron=0x303941,black=0x141921,
    tire=0x232425,cream=0xf1ead2,amber=0xfdb338,orange=0xf44a16,red=0xba3428,
    olive=0x66634b,green=0x394538,canvas=0x4d5042,stone=0x999685;
  let seed=3080621;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rand=(lo,hi)=>lo+(hi-lo)*roll();
  root.name='Blackpine Pass';
  const floor={occlusion:mapScreens(),
    bounds:[-20.4,21.2,-26.4,27.2],walls:[],rayOnly:[],emitters:[],posts:[],hostages:[],
    // Ground starts are the assembly points beyond the lip. The mission
    // seats the same five bodies inside the vehicle at deployment.
    spawn:[truck,15.6,0],starts:[[truck,15.6],[-2.32,14.41],[-.64,14.4],[-2.75,13.1],[-.2,13.1]],
    seats:[[truck,20.92],[truck-.72,17.68],[truck+.72,17.68],[truck-.72,19.28],[truck+.72,19.28]],
    exit:pad,sites:[[truck,14.7],[2.38,1.32],signal],
    // Fire positions just inside the three walls of the casualty point.
    // Bearings face the tunnel, service yard, ranger station and apron.
    guardPosts:[{x:5.56,z:-12.673,guardYaw:0},{x:4.739,z:-5.772,guardYaw:PI},
      {x:3.539,z:-8.17,guardYaw:1.5},{x:6.62,z:-7.671,guardYaw:-1.52},
      {x:4.08,z:-10.129,guardYaw:.54},{x:6.712,z:-10.33,guardYaw:-.81}],
    spawns:[[-16.8,19.4],[-10.8,10.6],[4.55,10.3],[13.9,17.4],[18.4,9.2],
      [-14.6,3.35],[-8.93,-1.5],[-.2,-3.4],[5.68,3.22],[17.4,3.55],
      [-17,-12],[-11.2,-16.8],[-5.8,-22.2],[-.65,-19.5],[6.3,-23.6],
      [14.3,-23.66],[19.35,-19.32],[19.2,-2.2],[18.84,13.45],[-16.9,-21.6]],
    markings:'M-7.8-26V27M1.3-26V27M11.25-15.4a6.4 6.4 0 1 1 0 12.8a6.4 6.4 0 1 1 0-12.8M9.8-11V-7M12.7-11V-7M9.8-9h2.9',
    surface:(x,z)=>x>truck-1.38&&x<truck+1.38&&z>=rear&&z<22?'deckStep':
      x< -8||x>2&&z>5?'gravel':'hard'
  };
  const overhead=[],lights=[],uploads=[],flarePoints=[];
  function roofAt(x,z,w,d,y){overhead.push({x,z,w:w*.5,d:d*.5,y})}
  function open(x,y,z){
    for(const r of overhead)if(y<r.y&&abs(x-r.x)<r.w&&abs(z-r.z)<r.d)return 0;
    return 1;
  }
  floor.open=open;
  floor.exposure=(x,y,z)=>open(x,y,z)?1:.29;
  const time={value:0},impact={value:0},skid={value:2.05},downwash={value:0},sweep={value:new T.Vector3(0,0,0)};
  /*@@include(passMesh.js)*/
  /*@@include(passPaint.js)*/
  /*@@include(passTrucks.js)*/
  /*@@include(passRoad.js)*/
  /*@@include(passYard.js)*/
  /*@@include(passForest.js)*/
  /*@@include(passProps.js)*/
  yield;
  traffic();
  const fixedStart=floor.walls.length;
  yield;
  asphalt();
  yield;
  buildings();
  signalPost();
  yield;
  perimeter();
  yield;
  forest();
  yield;
  dressPass();
  yield;
  /*@@include(passLight.js)*/
  yield;
  finish();
  yield;
  buildCover(floor,[root]);
  /*@@include(passEffects.js)*/
  function lighting(){
    scene.fog.near=8;scene.fog.far=62;scene.fog.color.setHex(0x27394b);
    hemi.color.setHex(0x93c5ff);hemi.groundColor.setHex(0x716758);
    sun.color.setHex(0x9ac8ff);sun.intensity=1.26;
    time.value=impact.value=downwash.value=0;
    sweep.value.set(0,0,0);
  }
  function update(dt){
    const t=score+evacuation,u=t-hit,r=clamp(u/(stop-hit),0,1);
    // Integrate constant road speed, then a hard deceleration. Express
    // the scenery relative to the bed until the tyres come to rest.
    const travel=7.13*(max(0,-u)+.5*(stop-hit)*(1-r)**2);
    const swerve=(1-r*r*(3-2*r))*2.05;
    time.value=t;skid.value=swerve;
    impact.value=expFlash(u);
    downwash.value=landing*smoothStep(landing,.18,.86)*(1-smoothStep(bird.root.position.y,2,12));
    for(const m of moving){
      const trail=m.userData.chase;
      m.position.set(trail?swerve:0,0,trail?-.93*swerve:travel);
      m.updateMatrix();
    }
    animatePass(dt,t,travel,swerve);
  }
  return {root,floor,lighting,update,uploads,sweep,impact,slices};
}
