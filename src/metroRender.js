  /*@@include(metroGrips.js)*/
  const visual={
    straps:{value:straps},hands:{value:[new T.Vector2(),new T.Vector2(),new T.Vector2()]},boardShift:{value:0},
    ...T.UniformsUtils.clone(T.UniformsLib.fog),burstLight,
    stone:{value:finishMap()},ads:{value:texture(print,true)},
    wear:{value:scenery.wear},probes:{value:scenery.mirrors},occlusion:{value:scenery.siteShade},
    polished:{value:texture(shine,true)},contact:{value:shadowMap()},
    backup:{value:0},clock:{value:0}
  };
  yield;
  const skin=new T.ShaderMaterial({
    uniforms:visual,fog:true,
    vertexShader:`
      attribute vec4 finish;
      attribute vec2 siteUV;
      varying vec2 patchUV;
      attribute vec3 lightA,lightB;
      uniform float backup;
      uniform vec4 straps[${grips.length}];
      varying vec3 pos,eye,wall;
      varying vec2 tile;
      varying vec3 lit,albedo;
      flat varying float mat;
      #include <fog_pars_vertex>
      void main(){
        pos=position;wall=normal;tile=uv;
        mat=finish.w;patchUV=siteUV;
        if(mat>=16.){
          vec4 grip=straps[int(mat)-16];
          mat=3.;
          mat2 turn=mat2(grip.z,grip.w,-grip.w,grip.z);
          pos.xy=turn*(pos.xy-grip.xy)+grip.xy;
          wall.xy=turn*wall.xy;
        }
        vec4 mvPosition=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mvPosition;eye=mvPosition.xyz;
        albedo=finish.rgb*finish.rgb*(1./65025.);
        vec3 l=mix(lightA,lightB,backup);
        lit=4.*l*l;
        #include <fog_vertex>
      }
    `,
    fragmentShader:lamp.shader+`
      uniform sampler2D stone,polished,contact,ads,wear,probes,occlusion;
      varying vec2 patchUV;
      uniform vec4 burstLight;
      uniform float backup,clock,boardShift;
      uniform vec2 hands[3];
      varying vec3 pos,eye,wall;
      varying vec2 tile;
      varying vec3 lit,albedo;
      flat varying float mat;
      #include <fog_pars_fragment>
      float needle(vec2 p,vec2 axis,float reach,float w,float edge){
        float s=dot(p,axis),across=abs(dot(p,vec2(axis.y,-axis.x)));
        float d=max(across-w,max(-s-12.,s-reach));
        return 1.-smoothstep(-edge,edge,d);
      }
      void main(){
        vec3 grain=texture2D(stone,tile*(mat==1.?vec2(.44,.44):vec2(.285))).rgb;
        vec3 paint=albedo;
        if(mat==0.)paint*=grain.r*1.28;
        if(mat==1.)paint*=grain.g*1.4;
        if(mat==2.)paint*=grain.b*grain.b*1.33;
        if(mat==3.)paint*=.31+.77*grain.r;
        vec3 metal=texture2D(wear,tile*vec2(.43,-.46)).rgb;
        float dirt=1.-smoothstep(.19,.72,metal.g);
        if(mat==1.||mat==0.){
          float foot=1.-smoothstep(.0,1.25,pos.y);
          paint*=1.-dirt*(.38+.31*foot)-.13*foot;
        }
        if(mat==3.){
          float lower=1.-smoothstep(.05,1.3,pos.y);
          float exposed=step(1.31,abs(pos.x));
          float rust=smoothstep(.53,.86,metal.b+.13*lower)*exposed;
          paint*=.69+.56*metal.r-.25*dirt-.19*lower;
          paint=mix(paint,vec3(.108,.044,.018)*grain.r,rust*.85);
          paint+=smoothstep(.67,.92,metal.r)*vec3(.095,.085,.071);
        }
        if(mat==4.||mat==7.||mat==8.){
          vec2 uv=tile;
          if(mat==8.){
            float row=612.-tile.y*1280.;
            if(row>0.){
              float py=mod(row+boardShift,120.);
              vec2 origin=py<60.?vec2(0.,668.):vec2(650.,1210.);
              uv=vec2(tile.x,1.)+vec2(origin.x,-origin.y-clamp(mod(py,60.),2.,58.))/vec2(1536.,1280.);
            }
          }
          paint*=texture2D(ads,uv).rgb;
          if(mat==7.){
            vec2 p=tile*vec2(1536.,1280.)-vec2(550.,454.);
            float edge=clamp(.58*length(fwidth(p)),.45,5.);
            float stub=needle(p,hands[0],44.,3.9,edge);
            float hand=needle(p,hands[1],67.,2.65,edge);
            float tick=needle(p,hands[2],74.,1.4,edge);
            paint=mix(paint,vec3(.004,.013,.02),max(stub,hand));
            paint=mix(paint,vec3(.92,.052,.007),tick);
          }
        }
        if(mat==6.){
          // Worn ribbing along the carriage axis and a darker crease
          // where the moulded pan meets the seat back.
          float seam=abs(fract((pos.z+2.5)/.59+.5)-.5);
          float crease=1.-smoothstep(.0,.052,abs(pos.y-.536));
          float edge=smoothstep(.27,.45,seam);
          paint*=.77+.45*metal.r-.33*dirt-.17*edge-.34*crease*step(.93,abs(pos.x));
        }
        vec3 n=normalize(wall),v=normalize(pos-cameraPosition);
        vec3 vis=mat3(viewMatrix)*n;
        float room=texture2D(occlusion,patchUV).r;
        vec3 light=lit*(.175+.873*room*room);
        if(lampAxis.w>.001)light+=lambertBeam(eye,vis);
        if(burstLight.w>.001){
          vec3 d=burstLight.xyz-eye;
          float r=dot(d,d)+.18;
          light+=vec3(1.,.56,.22)*burstLight.w*max(0.,dot(d,vis))*inversesqrt(r)*max(0.,1.-.035*r)/(.46+r);
        }
        // The diffuse enamel sits directly under the fluorescents.
        // Keep the minute ticks visible in daylight and on backup power.
        if(mat==7.)light/=1.+(1.-backup)*2.65*light;
        vec3 c=paint*light;
        if(mat==4.)c*=.73;
        else if(mat==1.)c/=1.+.79*c;
        else if(mat==3.)c*=.87;
        // Only level surfaces get platform reflections. A crease in a
        // paper ticket can straddle the height cutoff inside one triangle.
        if(n.y>.99999&&pos.y<.021&&pos.y>-.01){
          vec2 uv=(pos.xz+vec2(16.,24.))/vec2(32.,48.);
          vec2 mask=texture2D(contact,vec2(uv.x,1.-uv.y)).rg;
          float ao=mask.r;
          vec3 stain=texture2D(stone,pos.xz*.174+.361).rgb;
          float wet=smoothstep(.41,.82,stain.r*.8+.2*stain.b);
          vec2 mirror=pos.xz+v.xz*(3.3/max(.078,-v.y));
          mirror+=(grain.rg-.67)*vec2(.24,.4)+.68*(stain.rb-.69);
          vec2 spot=(mirror+vec2(16.,24.))/vec2(32.,48.);
          vec3 flash=texture2D(polished,vec2(spot.x,1.-spot.y)).rgb;
          float gloss=smoothstep(.39,.81,grain.b)*(.06+.39*wet)*(.47-.48*v.y);
          float pool=smoothstep(.19,.51,mask.r-mask.g+.34*(stain.r-.66));
          c*=.91+.21*stain.r-.39*pool;
          gloss+=pool*(.22-.41*v.y);
          c+=flash*gloss*(1.-.82*backup);
          c*=.11+.89*ao;
        }else if(mat==5.||mat==1.||mat==3.||mat==6.){
          if(mat==5.){
            // Box projection offsets each pane from its capture position.
            // Reflect the actual platforms and ceiling lights in the cab.
            float slot=abs(n.x)>.75?step(0.,pos.x):abs(pos.z)>8.?2.:3.;
            vec3 r=reflect(v,n);
            vec3 origin=slot<2.?vec3(1.73*sign(pos.x),1.45,8.05):vec3(0.,1.45,slot==2.?9.84:2.45);
            vec3 delta=pos-origin;
            if(pos.z>5.&&pos.z<10.)r+=delta*.185;
            r.xy+=(metal.rg-vec2(.5,.58))*.042;
            r/=dot(abs(r),vec3(1.));
            vec2 oct=r.z<0.?(1.-abs(r.yx))*(step(vec2(0.),r.xy)*2.-1.):r.xy;
            vec2 uv=vec2(.125+.25*slot,.0625+.5*backup)+oct*vec2(56./512.,56./1024.);
            vec3 q=textureLod(probes,uv,.04+.66*dirt).rgb;
            float edge=1.-abs(dot(n,v));
            vec3 image=.6*q*q/max(vec3(.28),1.-q*q);
            c=c*.44+image*vec3(.53,.66,.74)*(.36+.46*edge*edge)+lit*(.009+.031*dirt);
          }
          vec3 r=reflect(v,n);
          float shine=1.-max(0.,dot(-v,n));
          float glint=smoothstep(.57,.9,r.y+.07*grain.r);
          c+=vec3(.65,.94,1.)*(glint+.4*shine*shine*shine)*(.008+.11*min(.7,lit.g))*(mat==5.?2.2:mat==1.?.59:mat==6.?.55:1.);
        }
        gl_FragColor=vec4(c,1.);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  lamp.bind(skin);
  const pack=k=>min(255,Math.round(127.5*sqrt(k)));
  // Draw each spatial cell once. The ray index and impact decals see
  // the very same triangles split by surface type, as zero-copy views
  // of the index buffer. These views never go to the renderer.
  const hulls=new T.Group();
  for(const [key,{p,n,uv,finish,idx}] of bins){
    const g=new T.BufferGeometry(),a=new Uint8Array(p.length),b=new Uint8Array(p.length),f=new Uint8Array(p.length/3*4);
    for(let i=0,j=0,k=0;i<p.length;i+=3,j+=5,k+=4){
      const lum=finish[j+4],m=finish[j+3],printed=m===PRINT||m===DIAL||m===DISPLAY;
      if(!lum||printed)radianceAt(p[i],p[i+1],p[i+2],n[i],n[i+1],n[i+2]);
      for(let q=0;q<3;q++){
        const alb=finish[j+q];
        f[k+q]=Math.round(255*sqrt(alb));
        const flat=lum&&!printed;
        a[i+q]=pack((flat?0:sample[q])+abs(lum));
        b[i+q]=pack((flat?0:sample[q+3])+(lum<0?.008:lum*.24));
      }
      f[k+3]=finish[j+3];
    }

    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Int8BufferAttribute(n.map(x=>Math.round(127*x)),3,true));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('finish',new T.Uint8BufferAttribute(f,4));
    g.setAttribute('lightA',new T.Uint8BufferAttribute(a,3,true));
    g.setAttribute('lightB',new T.Uint8BufferAttribute(b,3,true));
    const indices=new Uint16Array(Object.values(idx).reduce((n,a)=>n+a.length,0));
    let off=0;
    for(const [name,list] of Object.entries(idx)){
      indices.set(list,off);
      if(name!=='scraps'){
        const h=new T.BufferGeometry();
        h.setAttribute('position',g.attributes.position);
        h.setAttribute('normal',g.attributes.normal);
        h.setIndex(new T.BufferAttribute(indices.subarray(off,off+list.length),1));
        const view=new T.Mesh(h,skin);
        view.name=name+' '+key;
        hulls.add(view);
      }
      off+=list.length;
    }
    g.setIndex(new T.BufferAttribute(indices,1));
    g.computeBoundingBox();
    const mesh=new T.Mesh(g,skin);
    mesh.name='Station '+key;mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
    slices.push(mesh);root.add(mesh);
    if(root.children.length%4===0)yield;
  }
  bins.clear();
  /*@@include(metroAir.js)*/
  function lighting(night){
    dark=!!night;visual.backup.value=+dark;resetGrips();
    scene.fog.color.setHex(night?0x162537:0x485d60);
    scene.fog.near=2.1;scene.fog.far=night?37:49;
    hemi.color.setHex(night?0xa4d6ff:0xfff2db);hemi.groundColor.setHex(0x83a9bc);hemi.intensity=night?.43:1.36;
    sun.color.setHex(night?0x9bd6fa:0xccf6ff);sun.intensity=night?.45:1.34;
  }
  const periods=[43200,3600,60];
  let lastSecond=-1;
  function update(dt){
    const now=metroTimes[+dark].seconds+score,tick=Math.floor(now);
    if(tick!==lastSecond){
      lastSecond=tick;
      for(let i=0;i<3;i++){
        const a=tick*2*pi/periods[i];
        visual.hands.value[i].set(sin(a),cos(a));
      }
    }
    // The two messages share a 120-row strip. Step in two-pixel LED rows.
    const t=score%11;
    visual.boardShift.value=60*(t>=5.5)+2*Math.floor(30*clamp((t%5.5-5.1)*2.5,0,1));
    visual.clock.value+=dt;swingGrips(dt);shadows();
  }
