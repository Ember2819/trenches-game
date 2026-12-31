// The road lights are fixed. Bake their falloff into one sample per
// fragment, and reserve the moving lights for the two fires and the pilot.
function floodMap(){
  const w=256,h=320,out=new Uint8ClampedArray(4*w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=48*(i+.5)/w-24,z=60*(j+.5)/h-30;
    let r=0,g=0,b=0;
    for(const l of lights){
      const d=(x-l.x)**2+(z-l.z)**2;
      if(d>=l.rr)continue;
      const e=l.power*(1-d/l.rr)**2/(1.7+d+(l.y-1.17)**2*.41);
      r+=l.r*e;g+=l.g*e;b+=l.b*e;
    }
    const q=(i+j*w)*4;
    out[q]=sqrt(r)*151;out[q+1]=sqrt(g)*151;out[q+2]=sqrt(b)*151;out[q+3]=255;
  }
  const t=new T.DataTexture(new Uint8Array(out.buffer),w,h);
  t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
  uploads.push(t);return t;
}
floor.incident=(x,y,z,tint,dir,fixed=false)=>{
  const outside=open(x,y,z),sky=outside?.106:.046;
  let r=.54*sky,g=.91*sky,b=1.48*sky,dx=.031,dy=.097,dz=-.017;
  for(const l of lights){
    const X=l.x-x,Y=l.y-y,Z=l.z-z,d=X*X+Z*Z;
    if(d>=l.rr)continue;
    const f=l.power*(1-d/l.rr)**2/(1.91+d+Y*Y);
    r+=l.r*f;g+=l.g*f;b+=l.b*f;
    dx+=X*f;dy+=Y*f;dz+=Z*f;
  }
  // Visibility follows the simulation clock, never the render rate.
  const burn=!fixed&&typeof score==='number'?smoothStep(score,hit,hit+.43):0;
  for(let k=0;burn>0&&k<2;k++){
    const X=(k?-1.8:-3.45)-x,Z=(k?24.36:8.18)-z,d=X*X+Z*Z;
    if(d>57)continue;
    const f=2.43*burn*(1-d/57)**2/(2.8+d);
    r+=2.21*f;g+=.568*f;b+=.075*f;dx+=X*f;dz+=Z*f;
  }
  dir.set(dx,dy,dz).normalize();
  const power=.29*r+.58*g+.13*b;
  tint.setRGB(r/power,g/power,b/power);
  return clamp(power,.055,.93);
};
const skin=new T.ShaderMaterial({
  side:T.DoubleSide,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),burstLight,time,impact,sweep,skid,
    grain:{value:grain},enamel:{value:enamel},pools:{value:floodMap()},contact:{value:stains()},
    occlusion:{value:scenery.siteShade},oxides:{value:scenery.wear},sacking:{value:ashTextures.sack},aggregate:{value:scenery.terrain},finishMap:{value:scenery.finish}},
  vertexShader:`
    attribute vec4 finish;
    attribute vec2 siteUV;
    varying vec2 patchUV;
    uniform float time;
    varying vec3 base,eye,wall,pos,world;
    varying vec2 tile;
    flat varying float mat;
    #include <fog_pars_vertex>
    void main(){
      vec3 p=position;
      float t=time-${hit};
      vec3 norm=normal;
      if(finish.w==8.&&p.y>2.8){
        // Rotate each grab strap about its clip. The truck brakes, kicks
        // sideways and then rebounds on the suspension. Webbing stitched
        // to the seat pockets uses the same finish but stays sewn down.
        float rear=p.z<12.?.18:16.6;
        float lane=p.z<12.?-3.5:-1.45;
        float slot=floor((p.z-rear-.574)/1.085+.5);
        vec3 pivot=vec3(lane+sign(p.x-lane)*.884,3.215,rear+.574+slot*1.085);
        float phase=slot*.7+pivot.x;
        float a=max(0.,t-.012*slot-(rear<1.?.236:0.));
        float recoil=max(0.,a-1.19);
        float w=5.81+.23*cos(phase);
        float bounce=.045*sin(time*8.3+phase)*exp(-1.27*a);
        float pitch=bounce+.81*sin(a*w)*exp(-1.46*a)-.39*sin(recoil*w)*exp(-2.2*recoil);
        float roll=.023*sin(time*3.7+phase)+.48*sin(6.7*a)*exp(-1.85*a);
        mat2 fore=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch));
        mat2 side=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
        p-=pivot;p.yz=fore*p.yz;p.xy=side*p.xy;p+=pivot;
        norm.yz=fore*norm.yz;norm.xy=side*norm.xy;
      }else if(finish.w==12.){
        // Flex only the canvas between two rigid hoops. The front and
        // rear seams stay put as the pressure wave travels down the bed.
        float rear=p.z<12.?.18:16.6;
        float x=p.x+(rear<1.?3.5:1.45);
        float rib=sin(2.48151*(p.z-rear-.055));
        float a=max(0.,t-.039*(p.z-rear)-(rear<1.?.236:0.));
        float wind=.011*sin(11.6*time-2.6*p.z+3.8*x)*(.23+.77*exp(-1.3*a));
        float bow=rib*rib*(wind+.107*sin(20.3*a)*exp(-3.52*a));
        p.x+=x*.58*bow;p.y+=smoothstep(2.16,3.38,p.y)*bow;
      }else if(finish.w==11.&&t>0.){
        // Buckle the hood along the grille as the blast reaches each cab.
        float u=max(0.,t-(p.z<12.?.236:0.));
        float lip=clamp(mod(p.z-.18,16.42)-7.18,0.,1.41);
        p.y+=lip*(.129+.049*(p.x+(p.z<12.?3.5:1.45)))*smoothstep(0.,.14,u)+.22*lip*sin(u*16.)*exp(-4.*u);
      }
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mvPosition;
      pos=position;eye=mvPosition.xyz;wall=norm;tile=uv;
      world=(modelMatrix*vec4(p,1.)).xyz;
      mat=finish.w;patchUV=siteUV;
      base=finish.rgb*finish.rgb*(1./65025.);
      #include <fog_vertex>
    }
  `,
  fragmentShader:lamp.shader+`
    uniform sampler2D grain,enamel,pools,contact,oxides,sacking,aggregate,occlusion,finishMap;
    varying vec2 patchUV;
    uniform vec4 burstLight;
    uniform float time,impact,skid;
    uniform vec3 sweep;
    varying vec3 base,eye,wall,pos,world;
    varying vec2 tile;
    flat varying float mat;
    #include <fog_pars_fragment>
    float hot(vec3 delta,vec3 n){
      float d=dot(delta,delta)+.65;
      return max(0.,1.-.013*d)*(.64+.45*dot(n,delta)*inversesqrt(d))/(1.2+d);
    }
    void main(){
      vec3 n=gl_FrontFacing?wall:-wall;
      vec3 v=normalize(cameraPosition-world),vis=mat3(viewMatrix)*n;
      vec2 mapUV=pos.xz/vec2(48.,60.)+.5;
      vec3 halo=texture2D(pools,mapUV).rgb;
      halo*=halo*2.85;
      vec3 sky=vec3(.056,.103,.183)*(.44+.56*max(0.,dot(n,vec3(-.39,.82,.39))));
      vec3 light=sky+halo*(.66+.26*n.y)*(1.-.92*smoothstep(3.,8.,pos.y));
      float age=time-${hit};
      float fire=smoothstep(0.,.6,age)*(.91+.17*sin(11.*time)+.1*sin(23.4*time)+.064*sin(47.*time));
      float bl=hot(world-vec3(-3.48,1.92,8.18),-n)+hot(world-vec3(-1.51,1.95,24.36),-n);
      light+=vec3(7.41,1.71,.155)*bl*fire;
      if(impact>.001)light+=vec3(2.8,1.19,.39)*impact/(1.+.094*dot(eye,eye));
      float flood=0.;
      if(sweep.z>.001){
        vec2 q=world.xz-sweep.xy;
        flood=sweep.z*max(0.,1.-.018*dot(q,q));
        light+=vec3(.88,1.09,1.21)*flood*flood*(.73+.36*n.y);
      }
      float room=texture2D(occlusion,patchUV).r;
      light*=.142+.932*room*room;
      if(lampAxis.w>.001)light+=lambertBeam(eye,vis);
      if(burstLight.w>.001){
        vec3 d=burstLight.xyz-eye;
        float r=dot(d,d)+.18;
        light+=vec3(1.,.56,.22)*burstLight.w*max(0.,dot(d,vis))*inversesqrt(r)*max(0.,1.-.035*r)/(.46+r);
      }
      vec4 tex=texture2D(grain,tile);
      vec3 c=base;
      if(mat==3.||mat==10.){
        c*=texture2D(enamel,tile).rgb;
        light+=mat==10.?vec3(.284):vec3(.041);
      }else if(mat==4.||mat==9.){
        light=vec3(mat==4.?3.9:.72);
      }else if(mat==13.){
        float power=age<0.?1.:age<1.38?(sin(time*31.)+sin(time*103.)>.42?.76:.008):.15;
        light=vec3(3.9*power);
      }else if(mat==14.){
        float power=age<.236?1.:pos.z>14.?.067:pos.x< -3.?.008:.18+.127*cos(time*53.);
        light=vec3(4.4*power);
      }else if(mat==15.){
        vec2 fold=vec2(dot(pos.xz,vec2(.9,-.81)),pos.y);
        float burlap=texture2D(sacking,tile+.025*tex.rb).r;
        float seam=abs(fract(pos.y/.236)-.5);
        float soil=smoothstep(.88,.98,tex.r+.37*burlap);
        c*=.54+1.492*burlap*burlap;
        c*=.61+.39*smoothstep(.0,.318,pos.y);
        c*=(1.-.51*smoothstep(.273,.5,seam))*(1.-.28*soil);
        c*=.89+.11*sin(18.*fold.x+1.57*fold.y+tex.g);
        light*=.96+.46*max(0.,n.y);
      }else if(mat==6.||mat==12.){
        c*=.28+1.19*texture2D(grain,tile*1.26).g;
        if(mat==12.&&age>0.&&pos.z>16.){
          vec2 q=pos.zy-vec2(18.23,2.44);
          if(pos.x> -1.45)q+=vec2(-1.37,.11);
          float tear=length(q*vec2(.51,1.14))-.206*tex.b-.092*tex.r;
          float charred=1.-smoothstep(.021,.37,tear);
          c*=1.-.91*charred;
          light+=vec3(7.6,1.3,.14)*exp(-1.89*age)*charred;
          if(tear<-.049&&tex.r>.59)light=vec3(.043);
        }
      }
      else if(mat==7.||mat==16.){
        vec2 cut=abs(wall.y)>.68?pos.xz:vec2(abs(wall.x)>.69?pos.z:pos.x,-pos.y);
        vec3 grains=texture2D(finishMap,cut*vec2(.394,.431)).rgb;
        float fiber=mat==7.?grains.r:grains.b;
        float damp=1.-smoothstep(.012,.38,pos.y+.21*(tex.b-.5));
        c*=clamp(.912+1.83*(fiber-.5)+.28*(tex.a-.642)-.29*damp,.22,1.58);
      }
      else c*=.15+1.21*tex.r;
      // Mask exposed metal and streaked concrete in world metres.
      // Vehicle wear stays attached to the skidding body.
      if(mat==0.||mat==1.||mat==11.||mat==12.){
        vec2 plane=abs(wall.y)>.68?pos.xz:vec2(abs(wall.x)>.69?pos.z:pos.x,-pos.y);
        vec3 wear=texture2D(oxides,plane*vec2(.39,.218)).rgb;
        if(mat==1.){
          float chip=texture2D(aggregate,plane*.264).b;
          float wet=1.-smoothstep(.0,.48,pos.y+.12*tex.g);
          c*=clamp(.991+1.06*(wear.g-.57)+.94*(chip-.53)-.247*wet,.396,1.46);
          c*=mix(vec3(1.),vec3(.58,.411,.329),smoothstep(.56,.81,wear.b)*.61);
        }else{
          c*=max(.33,.42+1.109*wear.r);
          c=mix(c,vec3(.114,.042,.015),smoothstep(.614,.869,wear.b)*.72);
        }
      }
      if(n.y>.98&&pos.y<.018&&pos.y>-.015){
        float contactShadow=texture2D(contact,vec2(mapUV.x,1.-mapUV.y)).r;
        vec4 mask=texture2D(grain,pos.xz*.116);
        c*=.56+.45*mask.r;
        vec2 da=abs(world.xz-vec2(-3.5+skid,4.59-.93*skid))-vec2(1.26,4.17);
        vec2 db=abs(world.xz-vec2(-1.45,20.99))-vec2(1.26,4.17);
        contactShadow*=.14+.86*smoothstep(-.37,.89,min(max(da.x,da.y),max(db.x,db.y)));
        c*=.19+.81*contactShadow;
        if(mat==2.){
          // Patches of damp asphalt, broken by the aggregate. Look up a
          // second pool towards the reflected source, rather than drawing
          // another world pass for a few square metres of highlights.
          float grit=texture2D(finishMap,pos.xz*.373).g-.502;
          vec2 aim=pos.xz-v.xz*(2.46/max(.17,v.y));
          aim+=vec2(tex.r-.68+grit,mask.r-.72-.58*grit)*.81;
          vec3 l=texture2D(pools,aim/vec2(48.,60.)+.5).rgb;
          vec2 f=aim-vec2(-3.5,8.2);
          float wet=smoothstep(.38,.78,mask.b)*(.41+.74*tex.b)*(1.1-v.y);
          light+=wet*(l*l*11.+vec3(12.,2.56,.25)*fire/(1.+.71*dot(f,f)));
          c*=clamp(.89+.45*tex.g+1.33*grit,.43,1.77);
        }
      }else if(mat==0.||mat==5.){
        vec3 d=reflect(-v,n);
        float rim=1.-abs(dot(v,n));
        float gloss=.11+.7*rim*rim*rim;
        light+=gloss*(mat==0.?.06:.49)*vec3(.364,.71,1.14)*smoothstep(-.6,.84,d.y+.43*tex.b);
        if(mat==5.)c+=vec3(.036,.041,.053)*tex.g;
      }
      // Charred, blistered metal and opaque soot on the windscreens.
      if(age>0.&&bl>.063&&pos.y>.29&&(mat==0.||mat==5.||mat==11.)){
        float soot=smoothstep(.065,.189,bl+.048*(tex.b-.52))*smoothstep(0.,.86,age);
        c*=1.-.847*soot;
        if(mat==11.)c+=vec3(.69,.093,.004)*soot*smoothstep(.63,.93,tex.b);
      }
      gl_FragColor=vec4(c*light,1.);
      #include <fog_fragment>
      #include <colorspace_fragment>
    }
  `
});
lamp.bind(skin);
