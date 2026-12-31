const expFlash=u=>u<0?0:Math.exp(-10.4*u)+.28*Math.exp(-21*abs(u-.245));
const embers=Array.from({length:86},()=>[roll(),roll(),roll(),roll()]);
// Dust, soot and the signal are alpha blended. A second batch takes
// the light sources, fire and flying metal. Nothing here consumes the
// simulation's random stream or allocates a mesh on a physics tick.
function sprites(luminous){
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  g.setIndex([0,1,2,0,2,3]);
  function attr(key){
    const a=new T.InstancedBufferAttribute(new Float32Array(360*4),4);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(key,a);return a;
  }
  const pose=attr('place'),shape=attr('shape'),tone=attr('tint');
  const material=new T.ShaderMaterial({
    uniforms:{time,grain:{value:grain}},
    transparent:true,depthWrite:false,blending:luminous?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      attribute vec4 place,shape,tint;
      varying vec4 color;
      varying vec2 q;
      flat varying float kind;
      void main(){
        vec4 p=modelViewMatrix*vec4(place.xyz,1.);
        float sn=sin(shape.z),cs=cos(shape.z);
        p.xy+=mat2(cs,sn,-sn,cs)*(position.xy*shape.xy);
        q=position.xy;
        kind=shape.w;
        color=vec4(tint.rgb,place.w*smoothstep(.12,.76,-p.z)*(1.-smoothstep(19.,61.,-p.z)));
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec4 color;
      varying vec2 q;
      flat varying float kind;
      uniform float time;
      uniform sampler2D grain;
      void main(){
        float rr=dot(q,q);
        if(rr>1.)discard;
        float a=1.-rr;
        vec3 rgb=color.rgb;
        if(kind<.5){
          a=a*a/(1.+rr*21.);
        }else if(kind<1.5){
          vec2 uv=q*vec2(.21,.36)+rgb.gb;
          float n=texture2D(grain,uv+vec2(.034,-.068)*time).b;
          float l=texture2D(grain,uv*2.6-vec2(0.,.031)*time).b;
          a=smoothstep(.095,.61,a*(.08+.79*n+.32*l));
          rgb*=.79+.29*n+.17*l;
        }else if(kind<2.5){
          // Hot core at the base, torn tongues at the cooler tips.
          vec2 uv=q*vec2(.47,.31)+vec2(rgb.r,-.843*time);
          float n=texture2D(grain,uv).b;
          float l=texture2D(grain,uv*2.6+vec2(0.,1.11*time)).b;
          float k=clamp(a*(1.01-.37*q.y)*(.13+n+.31*l),0.,1.);
          a=smoothstep(.19,.66,k);
          rgb*=vec3(1.,.081+.83*k*k,.023+.74*k*k*k);
        }else{
          a=smoothstep(.03,.8,a);
        }
        gl_FragColor=vec4(rgb,a*color.a);
        #include <colorspace_fragment>
      }
    `
  });
  const m=new T.Mesh(g,material);
  m.frustumCulled=false;m.renderOrder=luminous?6:5;
  m.name=luminous?'Blackpine fire':'Blackpine smoke';
  root.add(m);
  let n=0;
  return {
    point(x,y,z,w,h,turn,r,g,b,alpha,kind=0){
      if(alpha<.003||n>=360)return;
      pose.setXYZW(n,x,y,z,alpha);
      shape.setXYZW(n,w,h,turn,kind);
      tone.setXYZW(n,r,g,b,1);n++;
    },
    commit(){
      g.instanceCount=n;m.visible=n>0;
      for(const a of [pose,shape,tone])a.needsUpdate=true;
      n=0;
    }
  };
}
const lightFx=sprites(true),cloudFx=sprites(false),glint=lightFx.point,haze=cloudFx.point;
for(const a of flarePoints)a.rgb=new T.Color(a.color);
// Two directional beams share a soft transparent sleeve. The far edge
// disappears in the haze, leaving the lamps visible from the truck bed.
function beam(d0,d1,h,shade){
  const g=new T.CylinderGeometry(d0,d1,h,18,1,true);
  g.translate(0,-h*.5,0);
  const m=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{ink:{value:new T.Color(shade)},opacity:{value:0}},
    transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 edge,sight;
      varying float ramp;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        edge=normalMatrix*normal;sight=p.xyz;ramp=uv.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 edge,sight;
      varying float ramp;
      uniform vec3 ink;
      uniform float opacity;
      void main(){
        float d=abs(dot(normalize(edge),normalize(sight)));
        gl_FragColor=vec4(ink,opacity*smoothstep(.035,.67,d)*ramp*ramp);
        #include <colorspace_fragment>
      }`
  }));
  m.renderOrder=4;
  root.add(m);return m;
}
const searchBeam=beam(.118,4.67,1,0xb2deff);
const headlights=sides.map(()=>beam(.117,1.64,8.3,0xffe8b7));
const aimAt=new T.Vector3(),upside=new T.Vector3(0,-1,0);
function animatePass(dt,t,travel,swerve){
  const age=t-hit,trail=-.93*swerve,wash=downwash.value;
  for(const p of flarePoints){
    const {r,g,b}=p.rgb;
    const X=p.x+(p.group==='escort'?swerve:0),Z=p.z+(p.group==='ground'?travel:p.group==='escort'?trail:0);
    let power=p.energy;
    if(p.pulse===6&&landing>0)power*=1.33+.97*cos(8.1*t);
    if(p.pulse===5&&age>=0)power*=age<1.38?(sin(t*31)+sin(t*103)>.42?.76:.008):.15;
    if(p.pulse===4)power*=max(0,cos(5*t))**14;
    if(p.pulse===1)power*=.76+.21*sin(t*23);
    if(p.pulse===3&&age>0)power*=p.x< -3?.048:.23+.15*cos(53*t);
    if(p.pulse===2&&age>0)power*=.14;
    glint(X,p.y,Z,p.r,p.r,0,r,g,b,power);
  }
  for(let i=0;i<2;i++){
    const m=headlights[i],s=sides[i];
    m.position.set(-3.5+s*1.064+swerve,1.3,8.843+trail);
    m.rotation.set(-1.439,0,s*.018);
    m.material.uniforms.opacity.value=age<0?.103:.023;
  }
  sweep.value.set(0,0,0);searchBeam.visible=false;
  if(landing>0&&bird.root.visible){
    const v=bird.root.position;
    const d=max(.02,1-landing),x=v.x-6.4*d,z=v.z-3.42+3.31*d*sin(t*1.62);
    const power=smoothStep(landing,.03,.37)*(1-smoothStep(landing,.62,.923));
    if(power>.005){
      sweep.value.set(x,z,power);
      searchBeam.position.set(-.572,.851,-4.206).applyQuaternion(bird.root.quaternion).add(v);
      aimAt.set(x,-.09,z).sub(searchBeam.position);
      searchBeam.visible=true;searchBeam.scale.y=aimAt.length();
      searchBeam.quaternion.setFromUnitVectors(upside,aimAt.normalize());
      searchBeam.material.uniforms.opacity.value=.235*power;
      glint(searchBeam.position.x,searchBeam.position.y,searchBeam.position.z,2.58,2.58,0,1.42,1.71,2.06,power*1.67);
    }
    if(wash>.01)for(let i=0;i<28;i++){
      const e=embers[i],u=(e[0]+t*.69)%1,a=i*2.399+u*.41,d=2.22+u*6.94;
      haze(pad[0]+d*cos(a),.14+e[1]*u*1.24,pad[1]+d*sin(a),1.02+u*1.6,.25+u*.9,e[2]-.5,
        .18,.16,.132,wash*.269*sin(u*PI),1);
    }
  }
  if(t>hit-.134)burn(age,t,trail,swerve);
  if(t>stop)mark(t,wash);
  lightFx.commit();cloudFx.commit();
}
function mark(t,wash){
  const [x,z]=signal;
  const a=t-stop;
  const w=smoothStep(a,0,.89);
  glint(x,.451,z,.181,.43,0,.4,1.51,.544,w);
  for(let j=0;j<26;j++){
    const e=embers[12+j],u=((j+.32*e[0])/26+a*.352)%1;
    if(u>a*.41)continue;
    const r=.274+u*(1.139+.814*e[2]);
    const drift=.61*sin(.517*t+u*2)+.31*cos(u*6+e[2]*2.39);
    const k=u*(2.198+drift+4.5*wash);
    const h=u*(6.76+e[2]*1.91)*(1-.69*wash);
    haze(x-k+u*(e[2]-.5),.467+h,z+.47*sin(.47*t+u*4.1)*u,r,r*1.34,e[3]*tau-.89*u,
      .014+.034*u,.44-.271*u,.072+.043*u,
      w*(1-smoothStep(u,.21,1))*(.49-.12*u),1);
  }
}
function burn(age,t,trail,swerve){
  // Incoming rounds across the opening followed by a ragged fan of
  // incandescent fragments inside the truck. The arc is time based so
  // a dropped display frame never changes where the fragments land.
  if(age<1.51){
    for(let i=0;i<6;i++){
      const p=(age+.116-i*.146)*7.41;
      if(p<0||p>1)continue;
      const side=i%2===0?1:-1;
      glint(truck+side*(5.34-p*10.75),1.67+p*.58+i*.081,rear-1.12-p*.57,.9,.019,side*.092,3.91,.94,.186,1,3);
    }
    if(age<0)return;
    for(let i=0;i<66;i++){
      const e=embers[i],u=age-.203*e[0],s=i%3?-1:1;
      if(u<0||u>.66)continue;
      const x=truck+s*(1.167-u*(2.39+4.41*e[1])),y=2.479+u*(e[2]*5.9-2.71)-4.905*u*u;
      const z=rear+.191+e[3]*2.94+u*(e[0]-.6)*6;
      if(y<bed||abs(x-truck)>1.31)continue;
      glint(x,y,z,.051+.109*e[2],.008,s*(u*1.6+.63-e[2]*1.37),2.38,.794,.131,(.68-u)*2.19,3);
    }
    for(let i=0;i<13;i++){
      const e=embers[i],d=.2+age*.92;
      haze(truck-1.29+d*e[1],2.31+(e[3]-.38)*d,18.12+e[2]*1.22,d,.64*d,e[2]*tau,
        .22,.181,.116,.234*(1-age/1.51),1);
    }
    glint(truck-1.004,2.375,18.1,2.1,2.5,.1,1.6,.79,.206,impact.value*3.43);
  }
  if(age<0)return;
  for(let k=0;k<2;k++){
    const X=k?truck-.36:-3.49+swerve,Z=k?24.43:8.113+trail;
    const Y=1.79,A=age-(k?0:.236);
    if(A<0)continue;
    const start=smoothStep(A,0,.25),shock=A<1.6?Math.exp(-3.47*A):0;
    const intensity=start*(.77+.087*sin(t*11)+.13*sin(t*21.6));
    glint(X,Y+.182,Z+.89,3.91,2.61,.14,1.4,.183,.013,.48*intensity);
    if(shock>.009)glint(X,Y+.489,Z+.81,3.51,3.91,0,2.6,1.154,.215,8*shock);
    for(let j=0;j<18;j++){
      const e=embers[j+31*k],u=(A*(.65+.49*e[2])+e[0])%1;
      const life=sin(PI*u),scale=.127+life*(.161+e[2]*.228+.88*shock);
      const x=X+(e[1]-.5)*2.041-u*(.28+.514*e[2]),z=Z+e[3]*1.09-.39;
      const h=Y-.163+u*(1.04+1.34*e[3]+1.22*shock);
      if(u>A*1.92)continue;
      glint(x,h,z,scale,(1.53+1.05*e[1])*scale,(e[0]-.5)*.51+.42*u,
        .81+e[0]*1.033,.412*(1-.78*u),.062*(1-u),life*.79,2);
    }
    for(let j=0;j<23;j++){
      const e=embers[j+21*k],u=((j+.51*e[1])/23+A*.234)%1;
      if(u>A*.27)continue;
      const x=X-5.22*u+(e[2]-.48)*(1.12+2.12*u)+.28*sin(1.412*t+u*8);
      const z=Z+.61+(e[3]-.6)*(1.04+u);
      const size=.43+u*(2.93+e[1]*1.68);
      const hot=.27*(1-smoothStep(u,0,.196)),v=.011+.032*u;
      haze(x,Y+.546+u*10.39,z,size,size*1.17,e[0]*tau+.4*u,
        v+hot,.921*v+.211*hot,1.143*v+.024*hot,(1-smoothStep(u,.5,1))*.694,1);
    }
    for(let j=0;j<34;j++){
      const e=embers[j+32*k],u=(A*(.68+.66*e[2])+e[1])%1;
      if(u>A)continue;
      const d=.004+.017*e[3],x=X+2.14*(e[0]-.5)-u*(.72+1.24*e[2]);
      glint(x,Y+u*(2+e[3]*2.35),Z+e[2],d,d*2.82,.41+.37*sin(j+u*4),1.83,.37,.051,1-u,3);
    }
  }
}
