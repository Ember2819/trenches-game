// A few bright surfaces scatter light in the body camera. Sample the
// finished camera image at each light instead of blurring another full
// render target. Cover, people and the weapon can eclipse individual taps.
function createGlare(){
  const geometry=new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  const material=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    uniforms:{...lens,eye:{value:camera.matrixWorldInverse},project:{value:camera.projectionMatrix}},
    vertexShader:`
      uniform mat4 eye,project;
      uniform sampler2D feed;
      uniform vec2 scale,rounding;
      uniform vec3 warp;
      uniform float afterDark,night;
      attribute vec3 source;
      attribute vec4 glow;
      varying vec2 local;
      varying vec3 tint;
      float meter(vec2 uv){
        vec4 c=textureLod(feed,uv,0.);
        return dot(c.rgb/max(.2,c.a),vec3(.28,.61,.11));
      }
      void main(){
        vec4 p=project*eye*vec4(source,1.);
        vec2 q=p.xy/max(.1,p.w);
        local=position.xy;
        tint=vec3(0.);
        gl_Position=vec4(2.,2.,0.,1.);
        if(p.w<.22||max(abs(q.x),abs(q.y))>.998)return;
        // Spread taps across the visible diffuser. A single wire of the
        // protective cage can cover several pixels at arm's length.
        vec2 size=vec2(project[0][0],project[1][1]);
        vec2 uv=(q*.5+.5)*scale;
        float radius=glow.w>.6?.024:.007;
        vec2 px=max(.8/vec2(textureSize(feed,0)),size*scale*radius/p.w);
        float v=meter(uv)+meter(uv+px)+meter(uv-px)
          +meter(uv+vec2(px.x,-px.y))+meter(uv+vec2(-px.x,px.y));
        float hit=smoothstep(.14,.51,v*.2);
        if(hit<.002)return;
        // Invert the lens distortion at the source, keeping the scatter
        // round on both wide and narrow displays.
        vec2 at=q/(2.*warp.x);
        for(int i=0;i<4;i++){
          float c=dot(at*at,rounding);
          at=q/(2.*(warp.x+c*(warp.y+c*warp.z)));
        }
        vec2 extent=size/size.y*1.483*(.022+glow.w/max(1.55,p.w));
        gl_Position=vec4(at+local*extent,0.,1.);
        float strength=hit*(.35+.65*afterDark)*(1.-smoothstep(.8,1.,max(abs(q.x),abs(q.y))));
        tint=mix(glow.rgb,vec3(.052,.097,.09),night)*strength;
      }`,
    fragmentShader:`
      varying vec2 local;
      varying vec3 tint;
      void main(){
        float d=dot(local,local);
        float falloff=max(0.,1.-d);
        gl_FragColor=vec4(tint,falloff*falloff/(1.+13.*d));
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.frustumCulled=false;
  display.add(mesh);
  let data;
  function show(i){
    // The forest can replace the first floor before the district has
    // been shown. Wait for actual lamps before sizing the shared buffer.
    const points=map.floors[i].emitters;
    mesh.visible=points.length>0;
    if(!mesh.visible){geometry.instanceCount=0;return}
    // A later visit can have more work lamps than the first deployment.
    if(!data||points.length>data.array.length){
      const size=Math.max(7*64,...[...map.floors,outdoors.street].map(f=>f.emitters.length));
      data=new THREE.InstancedInterleavedBuffer(new Float32Array(size),7);
      geometry.setAttribute('source',new THREE.InterleavedBufferAttribute(data,3,0));
      geometry.setAttribute('glow',new THREE.InterleavedBufferAttribute(data,4,3));
    }
    data.array.set(points);data.needsUpdate=true;
    geometry.instanceCount=points.length/7;
  }
  return {show};
}
const glare=createGlare();
