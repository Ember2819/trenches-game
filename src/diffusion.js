// Smears, dust and dried drops on the cover glass. They stay invisible until
// a bright window or a muzzle flash scatters through them.
function coverGlass(){
  const w=384,h=216,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d');let seed=41;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
  const spot=(x,y,r,a,inner=0)=>{
    const f=g.createRadialGradient(x,y,r*inner,x,y,r);
    f.addColorStop(0,'rgba(255,255,255,'+a+')');f.addColorStop(.6,'rgba(255,255,255,'+a*.55+')');f.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);
  };
  // Dirt gathers near the housing, where a thumb does not wipe it off.
  const place=()=>{
    const a=rnd()*Math.PI*2,r=Math.pow(rnd(),.52);
    return [w*(.5+.56*r*Math.cos(a)),h*(.5+.62*r*Math.sin(a))];
  };
  for(let i=0;i<34;i++){const [x,y]=place();spot(x,y,14+44*rnd(),.03+.07*rnd())}
  for(let i=0;i<260;i++){const [x,y]=place();spot(x,y,.7+2.3*rnd()*rnd(),.08+.42*rnd())}
  for(let i=0;i<24;i++){const [x,y]=place();spot(x,y,3+6*rnd(),.06+.16*rnd(),.72)}
  g.lineCap='round';
  for(let i=0;i<54;i++){
    const [x,y]=place(),a=-.55+.5*rnd(),l=12+52*rnd();
    g.strokeStyle='rgba(255,255,255,'+(.025+.055*rnd())+')';g.lineWidth=.5+2.6*rnd();
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5*Math.cos(a),y+l*.5*Math.sin(a)-4*rnd(),x+l*Math.cos(a),y+l*Math.sin(a));g.stroke();
  }
  // The same glass after somebody bled on it. Green says how long each drop
  // stays, blue how deep it is. Red keeps the dirt.
  const dirt=g.getImageData(0,0,w,h),level=new Float32Array(w*h),deep=new Float32Array(w*h);
  const drop=(x,y,r,age,sx=1,sy=1)=>{
    const m=Math.ceil(r*1.3*Math.max(sx,sy)),wave=rnd()*6;
    for(let j=Math.max(0,y-m|0);j<Math.min(h,y+m);j++)for(let i=Math.max(0,x-m|0);i<Math.min(w,x+m);i++){
      const dx=(i-x)/sx,dy=(j-y)/sy,a=Math.atan2(dy,dx),edge=r*(1+.13*Math.sin(3*a+wave)+.08*Math.sin(7*a-wave)),d=Math.hypot(dx,dy)/edge;
      if(d>=1)continue;
      const k=j*w+i,body=Math.min(1,(1-d)*r*.8);
      if(age*body>level[k])level[k]=age*body;
      deep[k]=Math.max(deep[k],Math.min(1,.18+1.05*(1-d*d)*Math.min(1,r/6)));
    }
  };
  const streak=(x,y,a,l,r,age)=>{for(let t=0;t<1;t+=1.2/l)drop(x+l*t*Math.cos(a),y+l*t*Math.sin(a),r*(1-.75*t)*(.8+.4*rnd()),age*(1-.35*t))};
  for(let i=0;i<17;i++){
    const x=w*rnd(),y=h*rnd(),out=Math.hypot(x/w-.5,y/h-.5);
    // Keep the middle clear, where the sights are.
    if(out<.24)continue;
    const r=3+13*rnd()*rnd(),age=.45+.55*rnd();
    drop(x,y,r,age,.8+.5*rnd(),.8+.5*rnd());
    // The larger ones run.
    if(r>8)streak(x,y+r*.6,1.45+.24*rnd(),r*(1.8+2.6*rnd()),r*.27,age*.9);
  }
  for(let i=0;i<9;i++)streak(w*rnd(),h*rnd(),-2.5+.8*rnd(),14+34*rnd(),1.4+2.1*rnd(),.4+.5*rnd());
  for(let i=0;i<330;i++)drop(w*rnd(),h*rnd(),.7+2.5*rnd()*rnd()*rnd(),.25+.72*rnd());
  for(let i=0;i<w*h;i++){dirt.data[4*i+1]=255*Math.min(1,level[i]);dirt.data[4*i+2]=255*deep[i];dirt.data[4*i+3]=255}
  g.putImageData(dirt,0,0);
  const texture=new THREE.CanvasTexture(canvas);
  texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
  return texture;
}
// A bright opening scatters a little light across either side of its
// silhouette. Keep this independent of motion blur and focus. Filter the
// exposed, visible image so the weapon and tree trunks eclipse the sky.
function createDiffusion(){
  const half=new THREE.WebGLRenderTarget(2,2,{depthBuffer:false});
  const haze=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  const quad=new THREE.PlaneGeometry(2,2);
  function pass(uniforms,fragmentShader){
    const stage=new THREE.Scene(),mesh=new THREE.Mesh(quad,new THREE.ShaderMaterial({
      uniforms,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader
    }));
    mesh.frustumCulled=false;
    stage.add(mesh);
    return stage;
  }
  const spacing={value:new THREE.Vector2()};
  const select=pass({feed:lens.feed,scale:lens.scale,spacing},`
    uniform sampler2D feed;
    uniform vec2 scale,spacing;
    varying vec2 v;
    void main(){
      // Stratify across the footprint. Apply the knee after integrating
      // a small neighbourhood to suppress glints from individual pixels.
      vec2 uv=v*scale,d=.25*spacing*scale;
      vec2 s=vec2(-d.x,d.y);
      vec4 sum=texture2D(feed,uv+d)+texture2D(feed,uv-d)+
               texture2D(feed,uv+s)+texture2D(feed,uv-s);
      // The lens mask leaves empty pixels around the rim.
      vec3 c=sum.rgb/max(.25,sum.a);
      float brightness=dot(c,vec3(.245,.68,.075));
      // Alpha carries the light meter. A root keeps detail in the shadows.
      gl_FragColor=vec4(c*smoothstep(.18,.74,brightness),sqrt(min(1.,brightness)));
    }
  `);
  const spread=pass({source:{value:half.texture},spacing},`
    uniform sampler2D source;
    uniform vec2 spacing;
    varying vec2 v;
    void main(){
      // Separable 1:2:1 footprint with the bilinear pairs fused. The
      // second small target reconstructs smoothly at the display pixel.
      vec2 d=1.5*spacing,p=vec2(d.x,0.),q=vec2(0.,d.y);
      vec4 c=texture2D(source,v)*4.;
      c+=(texture2D(source,v-p)+texture2D(source,v+p)+
          texture2D(source,v-q)+texture2D(source,v+q))*2.;
      c+=texture2D(source,v-p-q)+texture2D(source,v+p-q)+
         texture2D(source,v-p+q)+texture2D(source,v+p+q);
      gl_FragColor=c*.0625;
    }
  `);
  // Automatic exposure without reading anything back to the CPU. One pixel
  // holds the average brightness and blends towards each new frame.
  const iris=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:THREE.HalfFloatType,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter});
  const rate={value:1};
  const metering=pass({source:{value:haze.texture},rate},`
    uniform sampler2D source;
    uniform float rate;
    void main(){
      float sum=0.,total=0.;
      for(int y=0;y<6;y++)for(int x=0;x<9;x++){
        vec2 p=(vec2(x,y)+.5)/vec2(9.,6.),q=2.*p-1.;
        float w=exp(-1.6*dot(q,q));
        sum+=w*texture2D(source,p).a;total+=w;
      }
      sum/=total;
      gl_FragColor=vec4(sum*sum,0.,0.,rate);
    }
  `);
  const metal=metering.children[0].material;
  metal.transparent=true;metal.blending=THREE.CustomBlending;
  metal.blendSrc=THREE.SrcAlphaFactor;metal.blendDst=THREE.OneMinusSrcAlphaFactor;
  lens.diffusion={value:haze.texture};
  lens.meter={value:iris.texture};
  lens.grime={value:coverGlass()};
  return {
    size(w,h){
      const ratio=Math.min(1/6,154/h,310/w);
      const x=Math.max(1,Math.round(w*ratio*.5)),y=Math.max(1,Math.round(h*ratio*.5));
      half.setSize(2*x,2*y);haze.setSize(x,y);
      spacing.value.set(.5/x,.5/y);
    },
    // Without a time step the iris settles at once, as after a cut.
    draw(dt){
      rate.value=dt?1-Math.exp(-dt*2.7):1;
      renderer.setRenderTarget(half);renderer.render(select,screenCam);
      renderer.setRenderTarget(haze);renderer.render(spread,screenCam);
      renderer.setRenderTarget(iris);renderer.render(metering,screenCam);
    }
  };
}
const diffusion=createDiffusion();
