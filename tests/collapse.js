// Render the same cloud with the production geometry and with full quads.
// Count coverage additively before running the real fragment shader. Compare
// RGBA independently so a missing wisp cannot cancel a brighter one elsewhere.
window.checkCollapse=()=>{
  const T=THREE,w=512,h=288,night=afterDark.value;
  const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false}),stage=new T.Scene();
  const oldTarget=renderer.getRenderTarget(),oldAuto=renderer.autoClear;
  const black=renderer.getClearColor(new T.Color()),opacity=renderer.getClearAlpha();
  const baseline=new Uint8Array(w*h*4),current=baseline.slice();
  chooseOperation(RESCUE,DISTRICT);setDeployment(true);evacSetup(1,false);boardTeam();
  const m=scene.getObjectByName('Al Noor / rolling smoke'),mesh=m.geometry;
  const quad=new T.PlaneGeometry(2,2),square=new T.InstancedBufferGeometry();
  square.setAttribute('position',quad.attributes.position);
  square.setIndex(quad.index);
  for(const a of ['origin','travel','profile'])square.setAttribute(a,mesh.attributes[a]);
  square.instanceCount=mesh.instanceCount;
  // An RGBA8 target accumulates one red unit for each rasterized sample.
  const counter=new T.ShaderMaterial({uniforms:m.material.uniforms,vertexShader:m.material.vertexShader,
    fragmentShader:'void main(){gl_FragColor=vec4(1./255.,0.,0.,1.);}',transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false});
  // Sparks occupy very few pixels. Test them outside the much brighter fire.
  const trails=new T.InstancedBufferGeometry(),src=mesh.attributes.profile;
  trails.setIndex(mesh.index);trails.setAttribute('position',mesh.attributes.position);
  const chips=[];
  for(let i=0;i<mesh.instanceCount;i++)if(src.getW(i)===4){
    const offset=i*src.data.stride;
    chips.push(...src.data.array.subarray(offset,offset+src.data.stride));
  }
  const row=new T.InstancedInterleavedBuffer(new Float32Array(chips),src.data.stride);
  for(const [i,key] of ['origin','travel','profile'].entries())
    trails.setAttribute(key,new T.InterleavedBufferAttribute(row,4,i*4));
  trails.instanceCount=row.count;
  const layer=new T.Mesh(mesh,m.material);
  layer.frustumCulled=false;stage.add(layer);
  function capture(shapes,mat,pixels){
    layer.geometry=shapes;layer.material=mat;
    renderer.setRenderTarget(target);renderer.clear(true,false,false);
    renderer.render(stage,camera);
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
  }
  let full=0,reduced=0,err=0,bright=0,large=0,all=0,peak=0,total=0;
  const stamps=[6.91,7.17,7.49,7.72,7.9,8.25,8.63,9.03,9.24,9.76,10.21];
  try{
    renderer.setClearColor(0,0);renderer.autoClear=false;
    for(const stamp of stamps){
      for(let i=0;i<2400&&evacuation-flight.boarding<stamp;i++)update(STEP);
      draw(1/30,1);camera.updateMatrixWorld();
      capture(square,counter,baseline);capture(mesh,counter,current);
      let a=0,b=0;
      for(let k=0;k<baseline.length;k+=4){a+=baseline[k];b+=current[k]}
      full+=a;reduced+=b;peak=Math.max(peak,b);
      capture(square,m.material,baseline);capture(mesh,m.material,current);
      for(let i=0;i<baseline.length;i+=4){
        let diff=0;
        for(let k=0;k<4;k++){
          const gap=Math.abs(baseline[i+k]-current[i+k]);
          diff=Math.max(diff,gap);err+=gap;
        }
        if(diff>12)large++;
        if(current[i]>8)bright++;
        all++;
      }
      capture(trails,m.material,current);
      for(let i=0;i<current.length;i+=4)if(current[i]>24)total++;
    }
    const data={particles:mesh.instanceCount,streaks:trails.instanceCount,frames:stamps.length,all,bright,large,streakPixels:total,
      full,reduced,savedPercent:+(100-100*reduced/full).toFixed(2),peak,byteMean:+(err/all/4).toFixed(5)};
    if(full===0||reduced>=.9*full||bright<.025*all||total<12||large>.003*all||err>all*2||renderer.getContext().getError())
      throw Error('Fire coverage '+JSON.stringify(data));
    return data;
  }finally{
    renderer.setRenderTarget(oldTarget);renderer.autoClear=oldAuto;renderer.setClearColor(black,opacity);
    // Keep the game's attribute buffers and their VAOs alive for the replay.
    for(const a of ['origin','travel','profile'])square.deleteAttribute(a);
    trails.setIndex(null);trails.deleteAttribute('position');
    square.dispose();trails.dispose();quad.dispose();counter.dispose();target.dispose();
    state='playing';setDeployment(night);reset();_inStep=false;
  }
};
