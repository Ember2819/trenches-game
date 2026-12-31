// A single cutout bends over the midrib of each frond. The undersides
// use transmitted light so the whole crown stays legible against the sun.
const savedSeed=seed;
const fan=paint(512,192,(c,w,h)=>{
  const mid=h*.5;
  for(const s of sides)for(let i=0;i<76;i++){
    if(rnd()<.071)continue;
    const t=(i+rnd())/76,x=16+455*t;
    const span=Math.pow(sin(t*PI),.62)*rand(.74,1.16);
    const reach=rand(23,54)*(1-t*.38),tip=mid+s*(4+72*span);
    const col=pick(['#cbc984','#e4de89','#b2bf76','#c2cb8b','#99ac5a']);
    c.beginPath();c.moveTo(x,mid);
    c.quadraticCurveTo(x+reach*.24,(mid+tip)*.5,x+reach,tip);
    c.quadraticCurveTo(x+reach*.57,(mid+tip)*.5,x+rand(4,10),mid);
    c.fillStyle=col;c.fill();
    c.strokeStyle='#404a2850';c.lineWidth=.9;c.stroke();
  }
  c.fillStyle='#e6dd9c';c.fillRect(0,mid-2,492,4);
},false);
seed=savedSeed;
materials.frond=new T.MeshLambertMaterial({map:fan,vertexColors:true,side:T.DoubleSide,alphaTest:.29});
materials.frond.onBeforeCompile=shader=>{
  shader.uniforms.sway=clock;
  shader.vertexShader='uniform float sway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.z+=.143*uv.x*uv.x*sin(sway*2.21+position.x*.78);
    transformed.y+=.072*uv.x*sin(sway*3.1+position.z);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
    irradiance+=.54*ambientLightColor+.45*directionalLights[0].color;
    #include <lights_fragment_end>
  `);
};
function palm(x,z,h){
  const y=sand(x,z),lean=rand(-.26,.26),X=x+h*lean,Z=z+rand(-.15,.15)*h;
  shade(x,z,1.8,1.4);shade(X-2,Z-2,3.41,2.7);
  const bend=t=>[x+(X-x)*t+.39*sin(PI*t),y-.21+(h+.21)*t,z+(Z-z)*t-.27*sin(t*PI)];
  const girth=t=>.163-.07*t+.112*(1-t)**8;
  for(let i=0;i<7;i++)pipe(bend(i/7),bend((i+1)/7),girth(i/7),0x88745a,7,'wall','rock',girth((i+1)/7));
  for(let i=0;i<15;i++){
    const a=i*2.4,span=rand(2.3,3.48),rise=rand(.58,1.95),bend=rand(1.13,2.73);
    const col=pick([0x85834b,0x829a5d,0x587743,0x758351]);
    const f=(t,s)=>{
      const across=s*.574*(1-.19*t);
      return [X+cos(a)*t*span-sin(a)*across,y+h+rise*t*1.46-bend*t*t-Math.abs(across)*.437,
        Z+sin(a)*t*span+cos(a)*across];
    };
    for(let k=0;k<5;k++)for(const s of [-1,0]){
      const t=k/5,b=(k+1)/5;
      quad(f(t,s),f(b,s),f(b,s+1),f(t,s+1),col,'frond','leaves',.2,.5,t,(s+1)*.5,[.46+t*.49,.46+b*.49,.46+b*.49,.46+t*.49]);
    }
  }
}
