/*@@include(relayModel.js)*/
// A radio is deployed on a short, step-height case. Only the steel box
// stops a shot. The mast is thin and the fabric above it can be shot through.
function createRelay(){
  const root=new THREE.Group();
  root.name='Forward relay';root.visible=false;
  const gear=createSignalGear(root);
  scene.add(root);
  function place(site,index){
    // Keep the objective off the centreline so a squad can stand together.
    // Choose firm ground on the lip of the capture zone if the centre is wet.
    let x=site.x,z=site.z,best=-Infinity;
    for(let i=0;i<16;i++){
      const a=Math.PI*i/8,px=site.x+Math.sin(a)*1.24,pz=site.z-Math.cos(a)*1.24;
      if(!plan.pass(px,pz,.53)||!plan.sees(site,{x:px,z:pz},.18,.18))continue;
      const value=Math.cos(a)+(ashSurface(px,pz)==='water'?-5:0);
      if(value>best){x=px;z=pz;best=value}
    }
    root.position.set(x,0,z);
    gear.setSite(index);
    plan.setRelay({l:x-.42,r:x+.42,f:z-.28,b:z+.28,h:.228,y:0});
    renderer.shadowMap.needsUpdate=true;
  }
  return {root,place,update:gear.update,createRecorder:gear.createRecorder};
}
