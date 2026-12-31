// Capture light returned by the game world, in world coordinates. No moving
// actors are baked into the glass. Keep the sites in src/reflections.js order.
window.bakeReflections=(forest=false,sitesOnly=false)=>{
  // Keep repeated bakes independent of the previously shipped probes.
  scenery.reflection.value=0;
  const T=THREE,tile=128,span=112,cols=4,rows=8;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=tile*cols;canvas.height=tile*rows;
  const pixels=ctx.createImageData(tile,tile),bytes=new Uint8Array(pixels.data.buffer);
  const faces=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType});
  const cam=new T.CubeCamera(.045,160,faces);
  const strip=new T.WebGLRenderTarget(tile,tile,{depthBuffer:false});
  const flat=new T.Scene();
  const material=new T.ShaderMaterial({
    uniforms:{radianceMap:{value:faces.texture},scale:{value:tile/span}},
    vertexShader:`
      varying vec2 sq;
      uniform float scale;
      void main(){
        sq=position.xy*scale;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 sq; uniform samplerCube radianceMap;
      void main(){
        // Mirror the diamond seam into an eight-pixel gutter to protect
        // neighbouring sites when the GPU prefilters the smaller levels.
        vec2 d=sq;
        if(abs(d.x)>1.)d=vec2(2.*sign(d.x)-d.x,-d.y);
        if(abs(d.y)>1.)d=vec2(-d.x,2.*sign(d.y)-d.y);
        vec3 dir=vec3(d,1.-abs(d.x)-abs(d.y));
        if(dir.z<0.)dir.xy=(1.-abs(dir.yx))*sign(dir.xy);
        vec3 color=max(vec3(0.),textureCube(radianceMap,dir).rgb);
        gl_FragColor=vec4(sqrt(color/(color+vec3(.6))),1.);
      }`
  });
  flat.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  const sites=forest?[ashProbes]:[
    [[0,22],[0,16.5],[0,10],[-9,-4],[0,1],[9,-3]],
    [[-9,3],[0,1],[8,-2]],
    [[-7,5],[0,-1],[9,-4]],
    [[-8,-6],[0,1],[7,4]],
    [[2,2]]
  ];
  const all={intersectsBox:()=>true};
  let i=0;
  function capture(x,z,y=1.45){
    cam.position.set(x,y,z);
    camera.position.copy(cam.position);
    if(forest)outdoors.update(0);
    scenery.update(all);
    cam.update(renderer,scene);
    renderer.setRenderTarget(strip);
    renderer.render(flat,screenCam);
    renderer.readRenderTargetPixels(strip,0,0,tile,tile,bytes);
    ctx.putImageData(pixels,i%cols*tile,Math.floor(i/cols)*tile);
    i++;
  }
  if(sitesOnly){
    _muted=true;_inStep=true;
    // Each row corresponds to the four local zones in sampleReflections.
    // Pass has only a night deployment. Duplicate it to keep one layout.
    const samples=[
      [METRO,[[-1.73,8.05],[1.73,8.05],[0,9.84],[0,2.45]]],
      [RIG,[[-3.25,16.5],[.11,1.45],[4.25,-13.34],[9.5,8.05]]],
      [PASS,[[-.35,14.55],[-1.45,19,2.46],[5.1,-9],[-12.3,-3.5]]],
      [COAST,[[1.2,23.1],[.46,8.05],[-4.5,-12.24],[28,61,3]]]
    ];
    for(const night of [false,true])for(const [site,views] of samples){
      _seed=47;chooseOperation(site===PASS?AMBUSH:site===COAST?BOARDING:BREAKTHROUGH,site);
      setDeployment(site===PASS||night);
      reset();state='playing';
      score=site===PASS?9.21:site===RIG?7.5:25.3;
      if(inArena())arenas.update(0);
      if(atSea())coast.draw(0,1,player);
      scene.getObjectByName('Operator').visible=false;
      for(const a of actors)a.model.root.visible=false;
      bird.root.visible=false;
      scene.traverse(o=>{
        if(o.name==='Weather'||o.name==='Forward relay')o.visible=false;
        if(o.parent===arenas.active?.root&&o.frustumCulled)o.visible=true;
      });
      sky.material.uniforms.source.value.subVectors(sun.position,sun.target.position).normalize();
      renderer.autoClear=true;
      renderer.setRenderTarget(null);
      for(const p of views)capture(...p);
    }
    return canvas.toDataURL('image/webp',.92);
  }
  chooseOperation(forest?BREAKTHROUGH:RESCUE,forest?ASHLINE:DISTRICT);
  reset();
  lens.ashline.value=+forest;
  sky.material.uniforms.source.value.subVectors(sun.position,sun.target.position).normalize();
  scene.getObjectByName('Operator').visible=false;
  renderer.autoClear=true;
  for(const dark of [false,true]){
    setDeployment(dark);
    for(let floor=0;floor<sites.length;floor++){
      enter(floor);
      if(forest)battle.clear();
      for(const a of actors)a.model.root.visible=false;
      bird.root.visible=false;
      wardDoors.sync();
      scene.traverse(m=>{if(m.name==='Weather'||m.name==='Forward relay')m.visible=false});
      drawMovingShadows();
      renderer.setRenderTarget(null);
      for(const [x,z] of sites[floor]){
        if(!plan.pass(x,z))throw Error('Obstructed site at '+[floor,x,z].join(', '));
        capture(x,z);
      }
    }
  }
  if(i!==rows*cols)throw Error('Unexpected number of capture sites');
  return canvas.toDataURL('image/webp',.89);
};
