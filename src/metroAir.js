  // One draw for air caught in headlamps, dust and water dropping from
  // a failed joint. There is no CPU particle simulation. The particles
  // carry their starting point, period and the tint of the nearest lamp.
  function stationAir(){
    const p=[],ink=[],move=[];
    function grain(x,y,z,w,r,g,b,type,phase=rand()){
      p.push(x,y,z);ink.push(r,g,b);move.push(w,type,phase);
    }
    for(let i=0;i<1024;i++){
      grain(range(-12.7,12.7),range(.05,3.8),range(-20.9,20.7),range(.009,.021),.178,.178,.141,0);
    }
    for(const [x,z] of leaks){
      for(let j=0;j<10;j++)grain(x+range(-.21,.21),.023,z+range(-.31,.31),.043,.25,.293,.312,1);
    }
    for(const s of sides){
      for(const z of [9.385,-13.06]){
        const rear=z<0;
        grain(s*1.072,.398,z,1.59,.62,rear?.018:.463,rear?.008:.19,2);
        grain(s*1.072,.398,z,.44,.98,rear?.04:.702,rear?.01:.345,2);
      }
      for(const z of [-10.53,-.53,9.53]){
        grain(s*3.23,3.839,z,3.88,.082,.127,.151,3);
        grain(s*3.23,3.851,z-1.304,2.31,.05,.081,.112,3);
      }
      for(const z of [12,7,2,-3,-8])grain(s*7.622,2.963,z,1.49,.219,.112,.036,2);
      grain(s*1.64,2.965,-20.18,1.661,.446,.031,.01,2);
      grain(s*6.962,2.411,-13.814,2.27,.455,.035,.011,4);
      grain(s*8.865,2.411,-2.448,2.27,.426,.03,.01,4);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geometry.setAttribute('ink',new T.Float32BufferAttribute(ink,3));
    geometry.setAttribute('motion',new T.Float32BufferAttribute(move,3));
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{clock:visual.clock,backup:visual.backup,scale:{value:400},lampAxis:lamp.axis},
      vertexShader:`
        uniform vec4 lampAxis;
        uniform float clock,backup,scale;
        attribute vec3 ink,motion;
        varying vec3 tint;
        varying float shape;
        void main(){
          vec3 p=position;
          float w=motion.x,t=motion.y,seed=motion.z;
          tint=ink;shape=1.;
          if(t<.5){
            p.y=mod(p.y-clock*(.059+.08*seed),3.86);
            p.x+=.28*sin(.72*clock+p.z);
            p.z+=.21*cos(.39*clock+p.x);
            tint*=.78-.66*backup;
          }else if(t<1.5){
            float f=fract(.81*clock+seed);
            p.y+=max(0.,3.12-f*f*7.52);
            shape=f<.644?8.:1.;tint*=step(f,.68)*(.82-.5*backup);
          }else if(t>3.5)tint*=.65+.34*sin(clock*4.1);
          else if(t>2.5)tint*=.92-.72*backup;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          float d=-mv.z;
          if(t<1.5){
            if(lampAxis.w>.1)tint+=.23*lampAxis.w*smoothstep(.961,.994,dot(lampAxis.xyz,normalize(mv.xyz)));
            tint*=smoothstep(.23,1.,d)*(1.-smoothstep(2.,8.,d));
          }else tint*=smoothstep(.51,1.51,d)*(1.-smoothstep(14.,34.,d));
          gl_PointSize=clamp(w*scale/max(d,.48),1.,340.);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying float shape;
        void main(){
          vec2 d=gl_PointCoord*2.-1.;
          d.x*=shape;
          float m=dot(d,d),edge=max(0.,1.-m);
          gl_FragColor=vec4(tint,edge*edge/(1.+13.*m));
        }`
    });
    const dust=new T.Points(geometry,m);
    dust.name='Vesper air';dust.frustumCulled=false;
    dust.onBeforeRender=renderer=>{
      const view=renderer.getRenderTarget();
      m.uniforms.scale.value=(view?.viewport.w||500)*camera.projectionMatrix.elements[5]*.5;
    };
    root.add(dust);
  }
  stationAir();
  // The platform has no sunlight. Ground each moving body with one
  // contact ellipse and a soft tail away from the nearest fitting.
  function footShadows(){
    const g=new T.InstancedBufferGeometry(),origin=new T.InstancedBufferAttribute(new Float32Array(24*4),4);
    const away=new T.InstancedBufferAttribute(new Float32Array(24*2),2);
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
    g.setIndex([0,1,2,0,2,3]);g.setAttribute('origin',origin);g.setAttribute('away',away);
    const mesh=new T.Mesh(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec4 origin;
        attribute vec2 away;
        varying vec2 toe,tail;
        varying float weight;
        void main(){
          vec2 offset=1.35*position.xy;
          vec4 p=modelViewMatrix*vec4(origin.x+offset.x,.013,origin.y-offset.y,1.);
          toe=offset*vec2(1.,-1.)*origin.z;
          tail=toe-.72*away;
          weight=origin.w*(1.-smoothstep(9.,18.,-p.z));
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 toe,tail;
        varying float weight;
        void main(){
          float a=max(0.,1.-dot(toe,toe)),b=max(0.,1.-dot(tail,tail));
          gl_FragColor=vec4(.001,.002,.003,weight*(.51*a*a+.25*b*b));
        }`
    }));
    mesh.name='Underfoot';mesh.frustumCulled=false;
    const dir=new T.Vector3();
    root.add(mesh);
    return ()=>{
      let count=0;
      for(const a of actors){
        if(!a.active||count===24||!a.model.root.visible)continue;
        const {x,y,z}=a.model.root.position;
        if(y>.82||(camera.position.x-x)**2+(camera.position.z-z)**2>325)continue;
        floor.incident(x,1.3,z,null,dir);
        origin.setXYZW(count,x,z,1.89-.65*a.death,1-min(1,max(0,y)));
        away.setXY(count++,-dir.x,-dir.z);
      }
      g.instanceCount=count;
      if(count)origin.needsUpdate=away.needsUpdate=true;
    };
  }
  const shadows=footShadows();
