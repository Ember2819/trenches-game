// The body camera's wide lens. One radial model bends the picture, places
// the markers and glare, and decides which source pixels are worth shading.
// c is the squared distance from the axis in units of the longer half side.
const lensWarp={value:new THREE.Vector3(.4985,0,0)},lensRound={value:new THREE.Vector2(1,1)};
const lensPort={value:0},lensSparse={value:0};
const LENS_FULL=[.429,.045,.0252],LENS_FLAT=[.4985,0,0];
// Seen through the barrel the centre is magnified. Open the projection by
// the same ratio so a sight picture and a distant figure keep their size.
let lensWiden=1;
const widenFov=f=>2*Math.atan(Math.tan(f*Math.PI/360)*lensWiden)*180/Math.PI;
// Find the output position of a point in the undistorted picture.
function lensPoint(v){
  const {x:a,y:b,z:c}=lensWarp.value,{x:u,y:w}=lensRound.value;
  let k=2*a;
  for(let i=0;i<5;i++){
    const X=v.x/k,Y=v.y/k,r=X*X*u+Y*Y*w;
    k=2*(a+r*(b+r*c));
  }
  v.x/=k;v.y/=k;
  return v;
}
// Two groups of source pixels never reach the eye: those beyond the bent
// edge of the frame, and those behind the round housing. A mesh at the near
// plane rejects both before any material runs. Across the smeared rim it
// also punches out alternate 2 x 2 quads. The GPU shades in quads, so each
// hole is a real saving. Colour alpha records what was drawn, and the lens
// divides by the coverage it gathers, which closes the holes again.
const lensMask=(()=>{
  const T=THREE,N=120,stage=new T.Scene(),geometry=new T.BufferGeometry();
  const position=new Float32Array(N*4*3),solid=new Float32Array(N*4),index=[];
  for(let i=0;i<N;i++){
    const j=(i+1)%N;
    for(const s of [0,2]){
      const a=i*4+s,b=j*4+s;index.push(a,a+1,b+1,a,b+1,b);
    }
  }
  geometry.setIndex(index);
  geometry.setAttribute('position',new T.BufferAttribute(position,3));
  geometry.setAttribute('solid',new T.BufferAttribute(solid,1));
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    colorWrite:false,depthFunc:T.AlwaysDepth,side:T.DoubleSide,uniforms:{sparse:lensSparse},
    vertexShader:'attribute float solid;varying float full;void main(){full=solid;gl_Position=vec4(position.xy,-1.,1.);}',
    fragmentShader:`
      varying float full;uniform float sparse;
      void main(){
        ivec2 quad=ivec2(gl_FragCoord.xy)>>1;
        if(full<.5&&(sparse<.5||((quad.x+quad.y)&1)==0))discard;
        gl_FragColor=vec4(0.);
      }`
  }));
  mesh.frustumCulled=false;stage.add(mesh);
  const RIM=.52;
  function shape(){
    const {x:a,y:b,z:c}=lensWarp.value,{x:u,y:w}=lensRound.value,port=lensPort.value;
    const limit=port>.6?1.115:9;
    for(let i=0;i<N;i++){
      const t=i/N*Math.PI*2,x=Math.cos(t),y=Math.sin(t),flat=1/Math.max(Math.abs(x),Math.abs(y));
      const unit=x*x*u+y*y*w;
      const at=r=>{
        const c2=r*r*unit,k=2*(a+c2*(b+c2*c));
        return Math.min(r*k,flat*1.002);
      };
      const edge=Math.min(at(Math.min(flat,Math.sqrt(limit/unit)))+.004,flat*1.002);
      const rim=Math.min(edge,at(Math.min(flat,Math.sqrt(RIM/unit))));
      [flat*1.45,edge,edge,rim].forEach((r,k)=>{
        const p=(i*4+k)*3;position[p]=x*r;position[p+1]=y*r;position[p+2]=0;
        solid[i*4+k]=+(k<2);
      });
    }
    geometry.attributes.position.needsUpdate=geometry.attributes.solid.needsUpdate=true;
  }
  let last='';
  function fit(){
    const o=clamp(prefs.optics,0,1),a=camera.aspect;
    const key=o.toFixed(3)+' '+a.toFixed(4);
    if(key===last)return;
    last=key;
    const f=smoothStep(o,0,.55);
    lensWarp.value.set(...LENS_FULL.map((v,i)=>LENS_FLAT[i]+(v-LENS_FLAT[i])*f));
    lensRound.value.set(Math.min(1,a*a),Math.min(1,1/(a*a)));
    lensPort.value=smoothStep(o,.25,.7);
    lensWiden=.475/lensWarp.value.x;
    shape();
  }
  function draw(cam){
    // A dedicated GPU at a high forced resolution can shade every pixel.
    lensSparse.value=+(lensPort.value>.6&&(sharedGraphics||target.viewport.w<=900));
    if(lensPort.value>.6)renderer.render(stage,cam);
  }
  return {fit,draw};
})();
