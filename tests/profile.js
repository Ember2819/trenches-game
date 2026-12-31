// Report independent GPU times for the render passes when the driver
// exposes timer queries. Fixed camera heights permit comparisons at a
// fixed render resolution. Do not run concurrently with another GPU test.
window.profilePasses=async function profilePasses(n=90,site=1,height=720){
  const gl=renderer.getContext();
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext)throw Error('GPU timer queries unavailable');
  renderer.setAnimationLoop(null);_seed=923;_muted=_inStep=true;releaseButtons();
  setDeployment(site===PASS);chooseOperation(site===PASS?AMBUSH:BREAKTHROUGH,site);prefs.quality=String(height);
  resized();reset();state='playing';
  const base=renderer.render,queries=[],results={},cpu={},clicks={},poses=site===PASS?
    [[-1.45,15.01,.08],[1.29,8,-.17],[4.27,-8.4,.31],[-6,12,3.71],[-9.1,8,1.4],[10.4,-6.17,-1.03]]:site===METRO?
    [[-2.15,18.65,-.21],[-3.3,10.5,-.17],[0,5,0],[5.8,-2,.8],[-1.8,-14,-.21],[1,-18,3.3]]:site===RIG?
    [[-3.3,19.4,-.21],[2,10.6,.16],[1.6,5.4,.36],[9,8.2,-.6],[-3.9,-8.7,.05],[5.5,-11.15,.802]]:site?
    [[0,17,0],[.1,12.65,.19],[-4.54,8.76,-.78],[4,-.72,3.35],[-4.63,3.32,2.6],[.72,-6.4,.136]]:
    [[0,21,0],[0,13,.25],[0,8,-.3],[0,3,3.15],[-5,-4,.6],[9,8.3,-1.74]];
  const sorted=arr=>{const a=arr.sort((a,b)=>a-b);return [a[a.length/2|0],a[a.length*.95|0]].map(v=>+v.toFixed(3))};
  const add=(o,k,v)=>(o[k]??=[]).push(v);
  const frame=()=>new Promise(res=>requestAnimationFrame(res));
  for(let i=0;i<18;i++){draw(.0167,1);renderLayers(1/60);await frame()}
  let serial=0;
  renderer.render=function(world,cam){
    const pass=world===scene?(cam===camera?'world':'actors'):world===weapons?(weaponCam.layers.mask===4?'glass':'gun'):
      world===display?'post':cam===screenCam?['threshold','spread','meter'][serial++]:
      world.children[0]?.material?.uniforms?.sparse?'mask':'reflection';
    const q=gl.createQuery();
    const count=renderer.info.render.triangles,t0=performance.now();
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
    base.call(renderer,world,cam);
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    add(cpu,pass,performance.now()-t0);add(clicks,pass,renderer.info.render.triangles-count);
    queries.push([q,pass]);
  };
  function poll(){
    if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Disjoint GPU timer');
    while(queries.length&&gl.getQueryParameter(queries[0][0],gl.QUERY_RESULT_AVAILABLE)){
      const [q,pass]=queries.shift();
      add(results,pass,gl.getQueryParameter(q,gl.QUERY_RESULT)/1000000);gl.deleteQuery(q);
    }
  }
  try{
    for(let i=0;i<n;i++){
      const [x,z,yaw]=poses[Math.floor(i*poses.length/n)];
      Object.assign(player,{x,z,y:0,yaw:yaw+.19*Math.sin(i*.088),pitch:-.14,time:i/60});
      rememberPose(player);score=elapsed=i/60+(site===PASS?12:0);serial=0;
      const before=performance.now();
      draw(.0167,1);add(cpu,'animate',performance.now()-before);
      const t=performance.now();renderLayers(1/60);
      add(cpu,'render',performance.now()-t);
      poll();await frame();
    }
    for(let k=0;queries.length&&k<60;k++){await frame();poll()}
    if(queries.length)throw Error('No timer query result');
    const report={};
    for(const pass of Object.keys(cpu))report[pass]=[...(results[pass]?sorted(results[pass]):[0,0]),...sorted(cpu[pass]),...(clicks[pass]?sorted(clicks[pass]):[])];
    return report;
  }finally{renderer.render=base;_inStep=false}
};
