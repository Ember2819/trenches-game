// One instanced pass for the two sizes of spray hitting the jacket legs
// and the warm exhaust climbing into the same wind above the control room.
const plumes=new T.InstancedBufferGeometry();
const card=new T.PlaneGeometry(2,2),jets=[];
plumes.setAttribute('position',card.attributes.position);plumes.setIndex(card.index);
for(const side of sides)for(let j=0;j<4;j++)for(let k=0;k<19;k++)
  jets.push(side*18.67,-7.48,-17+j*11.4,k+roll()*.95);
for(let j=0;j<3;j++)for(let k=0;k<11;k++)
  jets.push(9.21+j*1.12,11.86+.84*j,-22.69,(k+roll()*.3)/11);
plumes.setAttribute('vent',new T.InstancedBufferAttribute(new Float32Array(jets),4));
plumes.instanceCount=jets.length/4;
effect('Salt spray and exhaust',plumes,`
  attribute vec4 vent;
  uniform float deckTime,gust;
  varying vec2 tile;
  varying vec4 life;
  void main(){
    vec3 p=vent.xyz;
    float s=vent.w,r=fract(s),q=fract(s*4.352),foam=step(p.y,0.);
    float width,stretch,alpha,t;
    if(foam>.5){
      // The leading wave is the same one that heaves the supply boat.
      // On the sheltered side the water breaks well below the catwalk.
      float wave=dot(vec2(.95,-.31),p.xz)*.305;
      float age=fract((deckTime*1.76-wave+1.570796)/6.283185-.054*q)*3.57;
      t=age;
      float gusting=sin(deckTime*.68+p.z*.61);
      float rise=(7.38+4.19*r+.76*gusting)*(p.x<0.?1.:.74);
      p.y+=age*(rise-age*4.905);
      p.x+=sign(p.x)*(.11+q*age)+.31*age*age;
      p.z+=(q-.5)*(3.7+age*2.4)-.36*age;
      float spray=step(8.,s);
      width=mix(.57+r*.39+.48*age,.093+q*.185,spray);
      stretch=mix(1.21,2.5,spray);
      alpha=smoothstep(.0,.14,age)*(1.-smoothstep(1.17,2.14,age))*(.44-.17*q);
    }else{
      t=fract(s+deckTime*.237)*4.22;
      p.x+=t*(3.24+.23*gust)+.26*sin(5.*r+t*2.);
      p.y+=.71*t+1.17*(1.-exp(-3.1*t))+.26*sin(5.*t+8.*r);
      p.z-=t*1.28;
      alpha=.29*smoothstep(.0,.37,t)*(1.-smoothstep(.72,4.17,t));
      width=.54+.72*t;
      stretch=.91;
    }
    vec4 eye=viewMatrix*vec4(p,1.);
    eye.xy+=position.xy*width*vec2(1.,stretch);
    gl_Position=alpha<.008?vec4(2.,2.,2.,1.):projectionMatrix*eye;
    tile=position.xy;
    life=vec4(t,r,alpha,foam);
  }`,`
  uniform sampler2D cloud;
  uniform float late,storm;
  varying vec2 tile;
  varying vec4 life;
  void main(){
    vec2 p=tile*vec2(.18,.24)+life.y+life.x*vec2(.087,-.14);
    float n=texture2D(cloud,p).r;
    float f=texture2D(cloud,p*3.5+.18*n).r;
    float edge=dot(tile,tile)+.8*(.52-n)+.37*(.5-f);
    float a=(1.-smoothstep(.08,.987,edge))*life.z;
    vec3 smoke=mix(vec3(.125,.143,.16),vec3(.56,.67,.74),life.w);
    vec3 light=mix(vec3(1.),vec3(.103,.169,.242),late)+storm*.79;
    gl_FragColor=vec4(smoke*light*(.75+.62*f),a);
  }`,veil,6);
