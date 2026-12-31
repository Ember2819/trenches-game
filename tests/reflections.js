// Exercise the same uniforms as the optic, including the handoff at the
// entrance and the row boundary between the day and night maps.
window.checkReflections=async()=>{
  const ok=(test,label)=>{if(!test)throw Error(label)};
  const prev={state,muted:_muted,seed:_seed,shift:afterDark.value,selection:{...selection}};
  const glass=weapons.getObjectByName('Coated lens').material.uniforms;
  const texture=glass.reflectionAtlas.value,sheet=texture.image;
  // After upload the GPU owns the pixels. Check the same encoded copy
  // that restores the texture when a WebGL context is lost.
  const image=sheet.width?sheet:await decodeWebp(textureBackups.find(b=>b.texture===texture).bytes);
  try{ok(image.width===512&&image.height===1024,'reflection atlas size')}
  finally{if(image!==sheet)image.close()}
  const id=(x,y)=>Math.floor(x*4)+4*Math.floor(y*8);
  const seen=new Set();
  let jump=0;
  function cross(x,z,dx,dz,n){
    let last;
    for(let i=0;i<=n;i++){
      sampleReflections(x+i*dx,z+i*dz);
      const {x:u,y:v,z:s,w:t}=glass.sites.value;
      const a=id(u,v),b=id(s,t),w=glass.siteFade.value;
      ok(w>=0&&w<=1,'unbounded reflection mix');
      ok((a>>4)===afterDark.value&&(b>>4)===afterDark.value,'time window crossed');
      const weight=new Float32Array(32);
      weight[a]=1-w;weight[b]+=w;
      if(w<.01)seen.add(a);
      if(w>.99)seen.add(b);
      if(last)for(let j=0;j<32;j++)jump=Math.max(jump,Math.abs(last[j]-weight[j]));
      last=weight;
    }
  }
  try{
    state='playing';_muted=true;
    for(const dark of [false,true]){
      setDeployment(dark);reset();
      cross(0,24,0,-.1,230);
      cross(-9,1,.1,0,180);
      cross(9,16,0,-.1,150);
      for(let floor=1;floor<=4;floor++){
        enter(floor);cross(-9,0,.1,0,180);
      }
    }
    ok(seen.size===32,'unreachable lens sites');
    ok(jump<.041,'reflection snaps when changing rooms');
    reset();
    player.yaw=2.2;player.pitch=-.57;player.lean=.76;player.time=1;
    rememberPose(player);draw(.04,1);camera.updateMatrixWorld();
    const up=new THREE.Vector3().setFromMatrixColumn(glass.worldAxes.value,1);
    const world=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
    ok(up.distanceTo(world)<1e-5,'lens follows the weapon instead of the body camera');
    ok(glass.brightness.value===0,'visible point without shouldering');
    // Freeze a window shadow halfway across the rifle. Read the actual
    // colour attachment before the lens adds grain. Only the sunlight
    // on the view model changes between the two renders.
    let shadedPixels=0;
    if(!softwareRenderer&&renderer.isWebGLRenderer){
      setDeployment(0);reset();
      Object.assign(player,{x:0,z:11.04,yaw:0,pitch:-.17,time:1});
      rememberPose(player);
      for(let n=0;n<10;n++)draw(.09,1);
      const shade=kitSun.dayShade.value,saved=shade.clone();
      const w=target.viewport.z,h=target.viewport.w;
      const sx=Math.floor(.15*w),W=Math.floor(.7*w),H=Math.floor(.55*h);
      function capture(){
        renderLayers();
        const rgb=new Uint8Array(W*H*4);
        renderer.readRenderTargetPixels(target,sx,0,W,H,rgb);
        return rgb;
      }
      try{
        const daylight=capture();
        shade.set(1,0);
        const open=capture();
        for(let i=1;i<open.length;i+=4)if(open[i]-daylight[i]>4)shadedPixels++;
        ok(shadedPixels>W*H*.008,'window casts no shadow across the gun');
        ok(shadedPixels<W*H*.5,'shadow covers the room');
      }finally{shade.copy(saved)}
    }
    chooseOperation(BREAKTHROUGH,ASHLINE);
    reset();
    for(const dark of [false,true]){
      setDeployment(dark);
      for(const [i,[x,z]] of ashProbes.entries()){
        sampleReflections(x,z);
        ok(glass.reflectionAtlas.value===ashMirror&&glass.reflectionAtlas.value.image!==sheet,'field reflects the city');
        ok(plan.pass(x,z,.37),'probe inside cover');
        const a=glass.sites.value,b=glass.bankSites.value;
        const active=glass.bankBlend.value.y>.5?b:a;
        ok(id(active.x,active.y)===i+16*dark,'wrong trench reflection at '+i);
      }
      let previous,step=0;
      for(let j=0;j<=880;j++){
        const x=Math.sin(j*.02)*8,z=22-j*.05;
        sampleReflections(x,z);
        const {x:s,y:t}=glass.bankBlend.value;
        const weights=new Float64Array(32);
        for(const [v,k,n] of [[glass.sites.value,glass.siteFade.value,1-t],[glass.bankSites.value,s,t]]){
          weights[id(v.x,v.y)]+=n*(1-k);
          weights[id(v.z,v.w)]+=n*k;
        }
        // Probes stand a few paces apart in the maze, so a step of 17 cm
        // may move a tenth of the blend but never swap a picture outright.
        if(previous)for(let i=0;i<weights.length;i++)step=Math.max(step,Math.abs(weights[i]-previous[i]));
        previous=weights;
      }
      ok(step<.12,'change in probe blend '+step.toFixed(3));
    }
    return {shadedPixels,citySites:seen.size,forestSites:ashProbes.length*2,largestBlendStep:+jump.toFixed(4)};
  }finally{
    Object.assign(selection,prev.selection);setDeployment(prev.shift);reset();
    sampleReflections(player.x,player.z);
    state=prev.state;_muted=prev.muted;_seed=prev.seed;
  }
};
