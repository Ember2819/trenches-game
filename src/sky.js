// Draw only where the scene left the depth buffer clear. Rotate with
// the view and ignore translation so the sky stays distant on takeoff.
const sky=(()=>{
  const T=THREE;
  const cloud=new T.TextureLoader().load('data:image/webp;base64,@@asset(cirrus.webp)');
  cloud.format=T.RedFormat;
  cloud.wrapS=cloud.wrapT=T.RepeatWrapping;
  // Bake a seamless density field for the low cloud deck. A single red
  // channel, independent of the deployment seed, shared by both layers.
  function overcast(){
    const n=256,data=new Uint8Array(n*n);
    const grid=Float32Array.from({length:n*n},(_,i)=>sampleSeed(i+3729)-.5);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let density=.5,weight=.54;
      for(let step=32;step>=1;step>>=1){
        const i=x/step|0,j=y/step|0,mask=n/step-1;
        const a=j*n,b=((j+1)&mask)*n,k=(i+1)&mask;
        let u=x/step-i,v=y/step-j;
        u*=u*(3-2*u);v*=v*(3-2*v);
        density+=weight*((grid[a+i]*(1-u)+grid[a+k]*u)*(1-v)+(grid[b+i]*(1-u)+grid[b+k]*u)*v);
        weight*=.61;
      }
      data[n*y+x]=T.MathUtils.clamp(density*255,0,255);
    }
    const layer=new T.DataTexture(data,n,n,T.RedFormat);
    layer.magFilter=T.LinearFilter;layer.minFilter=T.LinearMipmapLinearFilter;
    layer.wrapS=layer.wrapT=T.RepeatWrapping;
    layer.generateMipmaps=true;layer.needsUpdate=true;
    return layer;
  }
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{
      cirrus:{value:cloud},
      stratus:{value:overcast()},tick:lens.tick,ashline:lens.ashline,afterDark,
      source:{value:sun.position.clone().normalize()},
      dust:{value:scene.fog.color}
    },
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 source,dust;
      uniform float afterDark,tick,ashline;
      uniform sampler2D cirrus,stratus;
      ${AIR_TINT}
      // Scattered moonlight with an antialiased limb, even at low detail.
      vec3 moon(float r2,float bank){
        float r=sqrt(r2),px=max(.0003,.65*fwidth(r));
        float disk=1.-smoothstep(.0105-px,.0105+px,r);
        float halo=.26/(1.+2600.*r2)+.37/(1.+29000.*r2);
        return vec3(.89,.947,1.)*(halo+disk*1.09)*(1.-.33*bank);
      }
      void main(){
        vec3 d=normalize(ray);
        // Near either source, the chord length is the angle in radians.
        vec3 delta=d-source;
        float r2=dot(delta,delta);
        if(ashline>.5){
          // Parallax between the wind-driven banks and finer, higher ice.
          // Fade both into the same air as the distant tree silhouettes.
          float h=max(d.y,0.);
          vec2 wind=vec2(.0022,-.0009)*tick;
          vec2 uv=d.xz/(.22+h);
          float low=texture2D(stratus,.209*uv+wind).r;
          float high=texture2D(stratus,mat2(.27,.31,-.31,.27)*(uv+3.*wind)+.35).r;
          float ice=texture2D(cirrus,.41*uv+.38*wind).r;
          float bank=.74*low+.37*high+.18*ice;
          float veil=smoothstep(.065,.71,h);
          if(afterDark>.5){
            float corona=1./(1.+48.*r2);
            // Carry the mist up behind the distant treetops. Otherwise a
            // fogged crown can be brighter than the night sky behind it.
            vec3 air=mix(dust,vec3(.0018,.004,.012),smoothstep(.18,.81,h));
            air+=vec3(.43,.68,1.)*veil*(.042*bank*bank+.11*corona*(1.+bank)+.023/(1.+5.*r2));
            gl_FragColor=vec4(air+moon(r2,bank),1.);
          }else{
            // Low smoke. Its lit upper folds show through the thin parts of
            // the bank, and the sun is a dull coin that burns the sensor.
            float fold=smoothstep(.42,.92,bank);
            vec3 sky=mix(vec3(.47,.445,.41),vec3(.125,.127,.137),fold*(.55+.45*veil));
            float thin=1.-.78*fold;
            sky+=thin*vec3(1.,.68,.37)*(.30/(1.+7.*r2)+.62/(1.+130.*r2));
            sky+=thin*vec3(3.1,2.2,1.35)*(1.-smoothstep(.0009,.0019,r2));
            vec3 air=airTint(dust,dot(d,${AIR_SUN}));
            gl_FragColor=vec4(mix(air,sky,smoothstep(0.,.27,h)),1.);
          }
          return;
        }
        // Project onto a high layer aligned with the rooftop wind.
        // Let the dust hide it before the projection gets too shallow.
        vec2 uv=mat2(.226,-.085,.085,.226)*d.xz/(.13+max(0.,d.y));
        float ice=texture2D(cirrus,uv).r*smoothstep(.08,.34,d.y);

        if(afterDark>.5){
          // A shallow layer of dust catches scattered light from the city.
          // The two brighter districts tint the underside of the high haze.
          float h=max(0.,d.y-.12),haze=1./(1.+15.*h*h);
          float glow=dot(d.xz,vec2(.53,-.85));
          glow*=glow;
          vec3 air=vec3(.0017,.004,.012)+haze*(dust*vec3(.88,1.10,1.22)
            +vec3(.086,.036,.009)*glow*glow*haze);

          // The thin ice scatters more moonlight near the source. Use the
          // same wind shear as daylight with a fainter, higher veil above it.
          float veil=texture2D(cirrus,uv*.57+vec2(.09,.63)).r;
          float bank=ice+.4*veil*smoothstep(.11,.37,d.y);
          float corona=1./(1.+70.*r2);
          air+=vec3(.48,.71,1.)*(bank*(.029+.201*corona)+.104*corona+.029/(1.+8.*r2));

          gl_FragColor=vec4(air+moon(r2,bank),1.);
          return;
        }
        float h=max(0.,d.y-.05),clear=h*(1.81-.79*h);
        vec3 air=mix(1.2*dust,vec3(.16,.366,.668),clear)
          +clear*(1.-clear)*vec3(.015,.21,.39);
        air=mix(air,vec3(1.,.94,.82),.285*ice);
        air=mix(air,vec3(.85,.75,.583),.8/(1.+6.*r2));
        float sun=.118/(1.+114.*r2)+.082/(1.+2450.*r2)+.68*(1.-smoothstep(.000009,.00004,r2));
        gl_FragColor=vec4(air+sun*vec3(1.,.75,.395),1.);
      }`
  }));
  mesh.frustumCulled=false;
  return mesh;
})();
sky.renderOrder=50;scene.add(sky);
