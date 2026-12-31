// What is left of the fire. Broken stumps still glow in their splits, the
// updraught lifts sparks, and flakes of ash come down through the whole
// clearing. Everything moves in the vertex shader: two draws, no uploads.
function createSmoulder(root,floor){
  const T=THREE,{sin,cos,PI}=Math;
  let seed=9182711;
  const roll=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
  const rand=(a,b)=>a+(b-a)*roll();
  // Stumps burn longest. Leave most of the standing timber cold.
  const beds=[];
  for(const [x,z,r,h] of floor.trees)if(h<9.6&&(h<5.2||roll()<.3))beds.push([x,z,r,rand(.75,1.2)]);
  const place=[],uv=[],heat=[],index=[];
  const point=(x,y,z,u,v,k,phase)=>{place.push(x,y,z);uv.push(u,v);heat.push(k,phase);return place.length/3-1};
  for(const [x,z,r,k] of beds){
    const phase=rand(0,40),w=r+rand(.42,.8);
    // Light thrown on the wet ground around the foot.
    const a=point(x-w,.055,z-w,-1,-1,-k,phase);
    point(x+w,.055,z-w,1,-1,-k,phase);point(x+w,.055,z+w,1,1,-k,phase);point(x-w,.055,z+w,-1,1,-k,phase);
    index.push(a,a+2,a+1,a,a+3,a+2);
    // A thin sleeve sits inside the ragged bark. Depth testing lets the
    // glow out only where the trunk has split away from it.
    const height=rand(.55,1.25),first=place.length/3,twist=rand(0,6);
    for(let i=0;i<=9;i++){
      const t=i/9*PI*2,c=cos(t+twist),s=sin(t+twist);
      point(x+c*r*1.13,.03,z+s*r*1.13,i/9*r*7,0,k,phase);
      point(x+c*r*.99,height,z+s*r*.99,i/9*r*7,1,k,phase);
    }
    for(let i=0;i<9;i++){const j=first+i*2;index.push(j,j+1,j+3,j,j+3,j+2)}
  }
  const glow=new T.BufferGeometry();
  glow.setAttribute('position',new T.Float32BufferAttribute(place,3));
  glow.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  glow.setAttribute('heat',new T.Float32BufferAttribute(heat,2));
  glow.setIndex(index);
  const common={tick:lens.tick,afterDark};
  const coals=new T.Mesh(glow,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-3,uniforms:common,
    vertexShader:`
      attribute vec2 heat;uniform float tick;
      varying vec2 at;varying vec3 state;
      void main(){
        at=uv;
        // Gusts travel across the clearing and wake each bed in turn.
        float wind=.5+.5*sin(tick*.61+heat.y+1.3*sin(tick*.17+position.x*.2));
        state=vec3(abs(heat.x)*(.5+.75*wind*wind),step(heat.x,0.),heat.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 at;varying vec3 state;uniform float tick,afterDark;
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float day=1.-.72*afterDark;
        if(state.y>.5){
          float fall=max(0.,1.-dot(at,at));
          gl_FragColor=vec4(vec3(.105,.021,.003)*fall*fall*fall*state.x*day,1.);
          return;
        }
        vec2 p=vec2(at.x*6.5,at.y*5.)+state.z;
        float n=noise(p),m=noise(p*2.7+vec2(0.,tick*.11));
        // Coals gather in the narrow valleys between charred plates.
        float split=1.-smoothstep(.02,.17,abs(n-.47)),fade=(1.-at.y)*(1.-at.y);
        float k=(split*(.35+m)+.55*smoothstep(.62,.9,m)*(1.-at.y))*fade*state.x;
        gl_FragColor=vec4(vec3(2.9,.62,.085)*k*k*1.7*day+vec3(.21,.03,.004)*k*day,1.);
      }`
  }));
  coals.name='Smoulder';coals.renderOrder=3;coals.matrixAutoUpdate=false;
  glow.computeBoundingSphere();
  // Sparks belong to a bed. Flakes wrap around the camera, so the same few
  // points fill the clearing wherever the player stands.
  const SPARKS=96,FLAKES=190,base=[],drift=[];
  for(let i=0;i<SPARKS;i++){
    const [x,z,r]=beds[i%beds.length],a=rand(0,6.28);
    base.push(x+cos(a)*r,rand(.2,1),z+sin(a)*r);
    drift.push(roll(),rand(.16,.36),rand(.6,1.5),1);
  }
  for(let i=0;i<FLAKES;i++){base.push(rand(0,18),rand(0,9),rand(0,18));drift.push(roll(),rand(.32,.8),rand(.7,1.9),0)}
  const motes=new T.BufferGeometry();
  motes.setAttribute('position',new T.Float32BufferAttribute(base,3));
  motes.setAttribute('drift',new T.Float32BufferAttribute(drift,4));
  const ash=new T.Points(motes,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{...common,lines:{value:720}},
    vertexShader:`
      attribute vec4 drift;uniform float tick,afterDark,lines;varying vec4 ink;
      void main(){
        vec3 p=position;float s=drift.x*40.;
        if(drift.w>.5){
          float t=fract(tick*drift.y+drift.x);
          p.y+=t*(2.2+2.6*drift.z);
          p.x+=t*t*2.7*drift.z+.17*sin(tick*2.3+s)*t;
          p.z+=.5*t+.21*sin(tick*1.9+s*1.7)*t;
          float live=smoothstep(0.,.06,t)*(1.-t);
          ink=vec4(vec3(3.2,.88,.15)*live*(.62+.38*sin(tick*17.+s))*(1.-.6*afterDark),0.);
        }else{
          vec3 fall=vec3(.62*tick+.3*sin(tick*.7+s),-drift.y*tick,.17*tick+.26*sin(tick*.93+s*2.));
          vec3 box=vec3(18.,9.,18.);
          p=mod(p+fall-cameraPosition+.5*box,box)-.5*box+cameraPosition;
          // Turning flakes flash their pale side.
          float face=.36+.64*abs(sin(tick*drift.z*2.1+s));
          float edge=1.-smoothstep(6.,9.,length(p.xz-cameraPosition.xz));
          float a=.72*face*edge*step(.03,p.y);
          ink=vec4(mix(vec3(.115,.112,.11),vec3(.36,.35,.34),step(.6,drift.x))*mix(1.,.035,afterDark)*a,a);
        }
        vec4 view=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        float px=lines*projectionMatrix[1][1]*(drift.w>.5?.0085:.0052*drift.z)/max(.35,-view.z);
        // Below two pixels a point keeps its size and gives up brightness.
        ink*=min(1.,px*px*.25)*smoothstep(.4,1.1,-view.z);
        gl_PointSize=clamp(px,2.,9.);
      }`,
    fragmentShader:`
      varying vec4 ink;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        gl_FragColor=ink*(1.-smoothstep(.35,1.,dot(q,q)));
      }`
  }));
  ash.name='Falling ash';ash.frustumCulled=false;ash.renderOrder=4;
  ash.onBeforeRender=()=>{ash.material.uniforms.lines.value=target.viewport.w/camera.aspect*.5};
  root.add(coals,ash);
  return beds;
}
