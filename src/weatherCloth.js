// The stitched top edge follows a specific wire or fascia. The hanging
// length bends progressively into the local wind. Frayed tips and holes
// break the silhouette without sending the cloth through the nearby wall.
const hangings=(()=>{
  const strength={value:new T.Vector4()},shock={value:new T.Vector4(0,0,0,-9)};
  const hub={x:0,y:3,z:0},thread={value:ashTextures.sack};
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{strength,shock,thread,afterDark,skyTint:{value:scene.fog.color}},
    vertexShader:`
      attribute vec4 size;
      attribute vec3 color;
      uniform vec4 strength,shock;
      varying vec3 dye;
      varying vec2 cloth;
      varying float distanceToEye;
      void main(){
        float t=strength.w,u=uv.x-.5,v=uv.y;
        float phase=size.w*1.374+position.x*.32+position.z*.29;
        float l=size.y*v;
        float a=phase+v*6.3-4.*t;
        float since=t-shock.w;
        float jolt=max(0.,1.-length(position-shock.xyz)*.143)*
          sin(14.*since)*exp(-4.7*max(0.,since));
        vec2 along=vec2(size.z,1.-size.z);
        vec2 across=vec2(1.-size.z,size.z);
        vec2 wind=strength.xy;
        float pull=min(.96,.29*length(wind)+.075+.068*sin(phase-t*3.));
        vec2 flow=wind*.27+across*(.126+.081*sin(a)+.088*sin(t*3.+phase)+.87*jolt);
        float twist=.39*sin(a-.8)*v+.17*sin(t+phase)*v;
        vec3 p=position;
        float torn=1.-.18*smoothstep(.57,1.,v)*(.5+.5*sin(u*8.+phase));
        p.xz+=along*(u*size.x*cos(twist))+across*(u*size.x*sin(twist));
        vec2 turn=flow*(.72+.25*v)*(.96+.076*sin(a*1.54));
        turn*=inversesqrt(1.+dot(turn,turn));
        p.xz+=turn*l*torn;
        p.y-=sqrt(max(.01,1.-dot(turn,turn)))*l*torn;
        p.y+=(strength.z*.23+.057*sin(a+.23))*v*v*l;
        p.y+=.033*sin(phase+11.*u)*v;
        dye=color*(.87+.18*sin(phase+u*12.-a*.53)+.14*sin(a+.42*u))*mix(.8,1.07,pull);
        cloth=uv;
        vec4 eye=viewMatrix*vec4(p,1.);
        distanceToEye=-eye.z;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float afterDark;
      uniform sampler2D thread;
      uniform vec3 skyTint;
      varying vec2 cloth;
      varying vec3 dye;
      varying float distanceToEye;
      void main(){
        vec3 wool=texture2D(thread,cloth*vec2(.32,.71)).rgb;
        float f=texture2D(thread,cloth*vec2(1.7,2.)).g;
        if(cloth.y>.871+.32*f+.17*wool.r)discard;
        float hem=smoothstep(.004,.065,min(cloth.x,1.-cloth.x));
        vec3 v=dye*(.49+.91*wool.r+.31*f)*(.68+.32*hem);
        v*=mix(vec3(.94,.97,.96),vec3(.04,.069,.102),afterDark);
        gl_FragColor=vec4(mix(v,skyTint,smoothstep(14.,50.,distanceToEye)),1.);
      }`
  });
  const models=new Map();
  let visible;
  function clinic(){
    const panels=[];
    for(let j=0;j<18;j++)if(j<7||j>=15){
      const length=.21+.14*Math.sin(j*53)+.49*Math.max(0,1-Math.abs(j-16)/3);
      panels.push([-12.68+j*.41,3.23,14.4,.421,length,j,1]);
    }
    // The wire sags .57 m. Attach only at actual points on its polyline.
    for(const j of [1,2,7,8]){
      const u=j/9;
      panels.push([-2.68+6.8*u,3.23+.25*u-2.28*u*(1-u),13.46+.32*u,
        j===2?.239:.108,[0,.46,.634,0,0,0,0,.266,.412][j],j,1]);
    }
    return panels;
  }
  function make(a,woods){
    const p=[],col=[],uv=[],size=[],idx=[],rgb=new T.Color();
    for(const [x,y,z,w,h,s,axis=0] of a){
      const dye=woods?(s%3?0xb0341a:0xd1bb88):(s%2?0x556153:0xafa996);
      for(let row=0;row<=9;row++)for(let j=0;j<=4;j++){
        const k=p.length/3;
        p.push(x,y,z);size.push(w,h,axis,s);
        uv.push(j/4,row/9);
        rgb.setHex(woods&&row===6?0xdbd4ae:dye);
        col.push(rgb.r,rgb.g,rgb.b);
        if(row&&j)idx.push(k-6,k-5,k,k-6,k,k-1);
      }
    }
    const geo=new T.BufferGeometry();
    for(const [key,b,n] of [['position',p,3],['uv',uv,2],['size',size,4],['color',col,3]])
      geo.setAttribute(key,new T.Float32BufferAttribute(b,n));
    geo.setIndex(idx);geo.computeBoundingSphere();geo.boundingSphere.radius+=1.2;
    const item=new T.Mesh(geo,material);item.name=woods?'Signal wire ties':'Clinic awning';
    item.matrixAutoUpdate=false;scene.add(item);return item;
  }
  function reset(i){
    if(visible)visible.visible=false;
    visible=null;
    if(!floor||i!==0)return;
    const woods=isAshline();
    const anchors=woods?map.floors[0].windTies:null;
    if(woods&&!anchors?.length)return;
    if(!models.has(woods))models.set(woods,make(woods?anchors:clinic(),woods));
    visible=models.get(woods);visible.visible=true;
    hub.x=woods?-1.4:-3;hub.z=woods?0:14.5;
    shock.value.w=-9;update();
  }
  function update(){
    if(!visible)return;
    const air=wind(hub);
    strength.value.set(air.wx,air.wz,air.lift,clock);
  }
  function kick(x,y,z,power){
    if(visible&&power>.4)shock.value.set(x,y,z,clock);
  }
  return {reset,update,kick};
})();
