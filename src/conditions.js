// A change of deployment time keeps the same geometry, glass, collision
// and shadow projections. The low moon lights the same side of the block.
const afterDark={value:+(launchParam('night')==='1'||(!FIXED_SEED&&saved.get('night',false)===true))};
const bestKey=()=>(mode===RESCUE?'best':'best-'+modes[mode].id+'-'+theatre)+(afterDark.value?'-night':'');
const lightTimes=[
  {time:'17:42',seconds:17*3600+42*60,fog:0xe7d4b9,upper:0xd3e5ff,lower:0xefd2b6,fill:1.33,key:0xffeed2,power:6.7},
  {time:'23:07',seconds:23*3600+7*60,fog:0x34445c,upper:0x96b9f3,lower:0x92838e,fill:.33,key:0xa8c6f5,power:1.1}
];
const forestTimes=[
  {time:'08:16',seconds:8*3600+16*60,fog:0x96938c,upper:0xd9dfee,lower:0xb39f8c,fill:2.2,key:0xffdcb4,power:4.6},
  {time:'02:38',seconds:2*3600+38*60,fog:0x18212d,upper:0x99bbeb,lower:0x9e91a0,fill:.33,key:0xaacbff,power:.95}
];
const rigTimes=[{time:'14:26',seconds:14*3600+26*60},{time:'21:08',seconds:21*3600+8*60}];
const metroTimes=[{time:'09:14',seconds:9*3600+14*60},{time:'00:41',seconds:41*60}];
const passTimes=[{time:'—',seconds:0},{time:'01:26',seconds:5160}];
const localTimes=(site=theatre)=>site===PASS?passTimes:site===RIG?rigTimes:site===METRO?metroTimes:site===ASHLINE?forestTimes:lightTimes;
let loadedBestKey;
function setDeployment(night){
  afterDark.value=+!!night;
  const field=isAshline(),t=(field?forestTimes:lightTimes)[afterDark.value];
  for(const r of radiance)r.room=night?r.night:r.day;
  const record=bestKey();
  if(loadedBestKey!==record){loadedBestKey=record;best=saved.get(record,null)}
  scene.fog.color.setHex(t.fog);
  scene.fog.near=field?night?6:7:23;
  scene.fog.far=field?night?61:64:105;
  const size=field||atSea()||inArena()?33:25;
  if(sun.shadow.camera.right!==size){
    Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size});
    sun.shadow.camera.updateProjectionMatrix();
  }
  hemi.color.setHex(t.upper);hemi.groundColor.setHex(t.lower);hemi.intensity=t.fill;
  sun.color.setHex(t.key);sun.intensity=t.power;
  map?.lighting?.(night);
  if(field)outdoors.light(night);
  lamp.tune(field&&night);
  renderer.shadowMap.needsUpdate=true;
}
