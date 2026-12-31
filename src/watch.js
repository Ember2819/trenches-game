  // Field watch. Work in the wrist frame throughout. The crown points
  // towards the hand (-Z), twelve towards the far edge of the wrist (-X).
  function fieldWatch(parent){
    const {PI,sin,cos,hypot}=Math,park=0x353731,forged=0x2f312c,oxide=0x20221f,recess=0x0b0c0b;
    // Smooth strips of a turned part. A new strip keeps the edge between
    // two cuts crisp. Rub the finish from the crests in uneven patches.
    function turn(c,pts,rub=0,n=48){
      const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),wear=[];
      for(let i=0;i<=n;i++)for(let j=0;j<pts.length;j++){
        const a=i/n*2*PI,patch=.5+.3*sin(3*a+1.1)+.2*sin(8*a+.4);
        wear.push(j===rub?1.7*patch*patch:0);
      }
      if(rub)g.setAttribute('wear',new T.Float32BufferAttribute(wear,1));
      add(g,c,0,0,0);
    }
    turn(oxide,[[15,24.3],[17.3,24.9],[19.1,26.2]]);
    turn(park,[[19.1,26.2],[19.6,27],[19.6,30.9],[19.1,31.5]],3);
    turn(recess,[[19.1,31.5],[18.3,31.6],[18.3,32.1]]);
    turn(park,[[18.3,32],[18.95,32.35],[18.95,33.4],[18.45,34.3],[17.5,34.85],[16.85,34.75]],3);
    // The wall between the crystal and the dial.
    turn(recess,[[16.85,34.75],[16.45,34.3],[16.45,32.4]]);
    // Forged lugs, outlined from the side as (x, top, underside). They
    // leave the case below the bezel and turn down over the strap.
    const lug=[[13.8,31,26],[18,30.9,25.6],[20.6,30.1,24.9],[23,28.3,23.6],[24.9,25.6,22.3],[25.5,23.4,22]];
    for(const s of [-1,1])for(const side of [-1,1]){
      const v=[],id=[],wear=[],ring=([x,t,b])=>[[10.2,b],[10.2,t-.3],[10.6,t],[12.6,t],[13.7,t-.8],[13.7,b]].map(([z,y])=>[s*x,y,side*z]);
      for(let j=0;j<6;j++){
        const base=v.length/3;
        lug.forEach((l,i)=>{
          const r=ring(l);v.push(...r[j],...r[(j+1)%6]);
          // The outer corner takes the knocks.
          wear.push(j===4?.1*i:0,j===3?.13*i:0);
        });
        for(let i=0;i<lug.length-1;i++){
          const a=base+2*i,quad=[a,a+1,a+2,a+1,a+3,a+2];
          id.push(...quad);
        }
      }
      // Close the tip.
      const tip=v.length/3;
      for(const q of ring(lug.at(-1))){v.push(...q);wear.push(0)}
      for(let j=1;j<5;j++)id.push(tip,tip+j,tip+j+1);
      if(s*side<0)id.reverse();
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setAttribute('wear',new T.Float32BufferAttribute(wear,1));
      g.setIndex(id);g.computeVertexNormals();add(g,forged,0,0,0);
    }
    for(const s of [-1,1])cyl(oxide,s*23,25.1,0,.9,21,'z',8);
    cyl(recess,0,29,-19.9,1.7,1.6,'z',10);
    cyl(park,0,29,-21.6,2.55,2.3,'z',14);
    cyl(0x4b4d46,0,29,-22.85,2.1,.3,'z',14);
    cyl(0x8d8871,0,33.05,0,.75,1,'y',9);

    // Inner face of the webbing in mm (x, y, rise across half its width).
    // It runs behind the case, up through the slot and over each spring
    // bar, then pulls straight to the knit. The undersleeve tapers most
    // beneath the wrist.
    const path=[[0,22.6,0],[10,22.2,0],[18.2,21.9,0],[21.2,23.2,0],[21.75,25.1,0],[22.9,26.35,0],
      [24.2,25.7,0],[25.5,21.6,-.1],[27.1,16.2,-.3],[28.6,11.2,-.5],[30,7.4,-.4],[30.7,3.7,-.2],
      [30.7,0,-.1],[29.95,-3.6,0],[28.75,-7.1,-.1],[27,-10.4,0],
      [24.5,-13.55,.1],[21.5,-16.3,.1],[17.8,-18.6,.35],[13.7,-20.4,.75],
      [9.3,-21.6,1.1],[4.7,-22.3,1.4],[0,-22.55,1.6],[-4.7,-22.5,1.7],
      [-9.4,-22,1.8],[-14.2,-21,1.8],[-18.7,-19.5,1.8],[-22.8,-17.3,1.7],
      [-26.2,-14.4,1.5],[-28.8,-11.1,1.2],[-30.3,-7.5,.9],[-30.9,-3.7,.6],
      [-30.6,0,.4],[-29.6,4,.3],[-28.4,9.4,.2],[-27.1,15.5,.1],[-25.6,21.6,0],
      [-24.2,25.7,0],[-22.9,26.35,0],[-21.75,25.1,0],[-21.2,23.2,0],[-18.2,21.9,0],[-10,22.2,0]];
    const keepers=[17,24],p=[],uv=[],f=[],n=path.length,run=[0];
    for(let i=0;i<n;i++){
      const a=path[i],b=path[(i+1)%n];run.push(run[i]+hypot(b[0]-a[0],b[1]-a[1]));
    }
    const around=run[n],section=[[-9.4,-.35],[-9.6,1],[-8.9,1.55],[8.9,1.55],[9.6,1],[9.4,-.35]];
    for(let i=0;i<=n;i++){
      const [x,y,tilt]=path[i%n],a=path[(i+n-1)%n],b=path[(i+1)%n];
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),nx=-sin(angle),ny=cos(angle);
      for(const [w,h] of section){
        const lift=h+tilt*w/9.6;
        p.push(x+nx*lift,y+ny*lift,w);uv.push(run[i]/around,(w+9.6)/19.2);
      }
      if(keepers.includes(i)){
        const rot=new T.Euler(-Math.atan(tilt/9.6),0,angle,'ZXY').reorder('XYZ');
        box(park,x+nx*2.2,y+ny*2.2,0,4.6,1.3,21.6,.5,rot.x,rot.y,rot.z);
        for(const s of [-1,1]){
          const lift=.7+s*tilt;
          box(park,x+nx*lift,y+ny*lift,s*10.2,4.6,2.8,1.2,0,rot.x,rot.y,rot.z);
        }
      }
    }
    finishPart(parent);
    const stride=section.length;
    for(let i=0;i<n;i++)for(let j=0;j<stride;j++){
      const a=i*stride+j,b=i*stride+(j+1)%stride;f.push(a,b,a+stride,a+stride,b,b+stride);
    }
    const band=new T.BufferGeometry();
    band.setAttribute('position',new T.Float32BufferAttribute(p,3));band.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    band.setIndex(f);band.computeVertexNormals();
    // Four pixels to the millimetre. The weave carries the shade behind the
    // case and below the keepers, and the pale crease over each spring bar.
    const weave=tex(768,64,(c,w,h)=>{
      const at=i=>run[i]/around*w;
      c.fillStyle='#5f5c47';c.fillRect(0,0,w,h);
      c.fillStyle='#34352b';c.fillRect(0,25,w,14);
      for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=4){
        c.fillStyle=(x/4+y/2)%2?'rgba(255,248,220,.13)':'rgba(0,0,0,.27)';c.fillRect(x+.3,y,3.3,1.6);
      }
      const fade=(x,r,ink,alpha)=>{
        const g=c.createLinearGradient(x-r,0,x+r,0);
        g.addColorStop(0,ink+'00');g.addColorStop(.5,ink+alpha);g.addColorStop(1,ink+'00');
        c.fillStyle=g;c.fillRect(x-r,0,2*r,h);
      };
      // Sun and grit fade the crown of the webbing in broad patches.
      for(let i=0;i<26;i++)fade(i*211%w,18+i*13%31,i%3?'#a59c7a':'#24241c','24');
      for(const [y,b] of [[0,4],[h-4,4]]){c.fillStyle='#1d1d1799';c.fillRect(0,y,w,b)}
      for(const i of [5,38])fade(at(i),7,'#b9b08c','50');
      for(const i of keepers)fade(at(i),18,'#070904','dc');
      c.fillStyle='#070904';c.fillRect(0,0,at(4),h);c.fillRect(at(39),0,w,h);
      for(const i of [4,39])fade(at(i),9,'#070904','ff');
    });
    const nylon=new T.MeshPhongMaterial({map:weave,specular:0x14150f,shininess:7});
    nylon.onBeforeCompile=shadeFinish;
    parent.add(new T.Mesh(band,nylon));

    // Four numerals and a distinct marker at twelve stay legible when
    // the body camera reduces the whole dial to about fifty pixels.
    const face=tex(256,256,c=>{
      const lume='#d9d3b0',orange='#d9602f';
      // The corners outside the printed circle carry the hand finishes.
      c.fillStyle='#74766d';c.fillRect(0,0,32,32);
      c.fillStyle=lume;c.fillRect(7,0,18,32);c.fillStyle=orange;c.fillRect(224,0,32,32);
      c.translate(128,128);const base=c.createRadialGradient(0,0,20,0,0,127);
      base.addColorStop(0,'#1f221f');base.addColorStop(.8,'#1b1e1b');base.addColorStop(.93,'#141614');base.addColorStop(1,'#080908');
      c.fillStyle=base;c.beginPath();c.arc(0,0,128,0,2*PI);c.fill();
      // The tooth of a matt enamel.
      for(let i=0;i<1500;i++){
        const a=i*2.39996,r=3.1*Math.sqrt(i);c.fillStyle=i*7%5<2?'#ffffff0b':'#00000024';
        c.fillRect(r*cos(a),r*sin(a),2,2);
      }
      for(let j=0;j<60;j++){
        if(j%5){c.fillStyle='#8a8a7b';c.fillRect(-1.2,-119,2.4,7)}
        else if(j===0){
          c.fillStyle=orange;c.beginPath();c.moveTo(-12,-119);c.lineTo(12,-119);c.lineTo(0,-102);c.fill();
        }else{
          c.fillStyle=lume;c.fillRect(-4.5,-119,9,j%15?25:12);
        }
        c.rotate(PI/30);
      }
      c.fillStyle='#d3d0b6';c.textAlign='center';c.textBaseline='middle';c.font='bold 36px sans-serif';
      for(let h=3;h<=12;h+=3){const a=h*PI/6;c.fillText(h,84*sin(a),-84*cos(a)+2)}
    });
    // One opaque dial. The three sword hands share its map and normals.
    const dial=new T.CircleGeometry(16.6,40),start=dial.attributes.position.count;
    const points=Array.from(dial.attributes.position.array),coords=Array.from(dial.attributes.uv.array),indices=Array.from(dial.index.array);
    const hands=[],aim=[];
    for(const [period,width,length,tail] of [[43200,1.34,8.3,1.4],[3600,.91,12.15,2],[60,.3,14.8,3.5]]){
      const k=points.length/3,depth=.35+.25*hands.length;
      const profile=[[-width,-tail],[width,-tail],[width,length-width*1.6],[0,length],[-width,length-width*1.6]];
      for(const [x,y] of profile){
        points.push(x,y,depth);coords.push((period===60?240:16+12*x/width)/256,240/256);
      }
      indices.push(k,k+1,k+2,k,k+2,k+4,k+2,k+3,k+4);
      hands.push({k,period,profile});aim.push(new T.Vector2(0,1));
    }
    const vertices=new T.Float32BufferAttribute(points,3);
    dial.setAttribute('position',vertices);dial.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
    dial.setIndex(indices);dial.deleteAttribute('normal');dial.computeVertexNormals();
    const plate=new T.Mesh(dial,new T.MeshPhongMaterial({map:face,specular:0x0e0f0e,shininess:14}));
    // The rim and hands stand closer to the dial than one texel of the
    // shadow map. Trace both in the frame of the dial, and start the map
    // beyond the bezel so only the sleeve and the gun come from it.
    plate.material.onBeforeCompile=shader=>{
      shadeFinish(shader);
      shader.uniforms.aim={value:aim};shader.uniforms.afterDark=afterDark;
      shader.vertexShader='varying vec3 dialAt;\n'+shader.vertexShader
        .replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
          dialAt=position;
          #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
            vDirectionalShadowCoord[0].z-=.004;
          #endif`);
      shader.fragmentShader=`
        uniform mat3 normalMatrix;uniform vec2 aim[3];uniform float afterDark;
        varying vec3 dialAt;
        float handShade(vec2 slip,float soft){
          float lit=1.;
          vec3 wide=vec3(1.34,.91,.3),tail=vec3(1.4,2.,3.5),tip=vec3(8.,11.8,14.8),high=vec3(.35,.6,.85);
          for(int i=0;i<3;i++){
            vec2 at=dialAt.xy+slip*high[i];
            float y=dot(at,aim[i]),x=abs(dot(at,vec2(aim[i].y,-aim[i].x)));
            lit*=1.-smoothstep(soft,-soft,max(x-wide[i],max(y-tip[i],-tail[i]-y)))*min(1.,wide[i]/soft);
          }
          return lit;
        }
        float dialSun(vec3 ray){
          vec2 slip=ray.xy/max(.16,ray.z);
          float lit=smoothstep(.4,-.4,length(dialAt.xy+slip*(2.2-dialAt.z))-16.6);
          if(dialAt.z<.1)lit*=handShade(slip,.22);
          return lit;
        }
      `+shader.fragmentShader
        .replace('beam=sunlit(-vViewPosition);','beam=sunlit(-vViewPosition)*dialSun(normalize(directionalLights[0].direction*normalMatrix));')
        .replace('#include <specularmap_fragment>',`#include <specularmap_fragment>
          // Old lume holds a trace of its charge after dark.
          float lume=smoothstep(.3,.6,diffuseColor.b);
          totalEmissiveRadiance+=vec3(.55,1.,.62)*lume*afterDark*.012;
          if(dialAt.z<.1)diffuseColor.rgb*=.55+.45*handShade(vec2(0.),.7);`);
    };
    plate.rotation.set(-PI/2,0,PI/2);plate.position.y=32.5;parent.add(plate);
    // Domed acrylic over the hands. Add its reflection of the sky and the
    // film of dust to the dial, so the black never falls to nothing.
    const glass=new T.LatheGeometry([[16.6,34.5],[16.1,35.05],[14.4,35.5],[8.5,35.95],[0,36.1]].map(p=>new T.Vector2(...p)),40);
    const crystal=new T.Mesh(glass,new T.MeshPhongMaterial({
      color:0x161512,specular:0x33373a,shininess:120,transparent:true,opacity:.05,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
    crystal.material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{kitLight,kitSky,afterDark});
      shader.vertexShader='varying vec2 glassAt;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nglassAt=position.xz;');
      shader.fragmentShader='varying vec2 glassAt;uniform float afterDark;\n'+kitReflection+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 at=glassAt*.31;
          float film=.5+.25*sin(at.x*1.3+2.1*sin(at.y*.9))+.25*sin(at.y*2.3-1.7*sin(at.x*1.1+.6));
          film+=.8*smoothstep(13.,16.2,length(glassAt));
          diffuseColor.rgb*=(.35+film)*(1.-.6*afterDark);`)
        .replace('#include <envmap_fragment>',`
          outgoingLight+=kitReflect(normal,normalize(vViewPosition),1.)*(.72-.2*film)*(1.-.5*afterDark);`);
    };
    crystal.renderOrder=5;parent.add(crystal);

    // Index all three from mission time. Only 15 vertices move per tick.
    let last;
    return seconds=>{
      const tick=Math.floor(seconds);if(last===tick)return;last=tick;
      for(const [j,{k,period,profile}] of hands.entries()){
        const a=tick*2*PI/period,c=cos(a),s=sin(a);aim[j].set(s,c);
        for(let i=0;i<profile.length;i++){
          const [x,y]=profile[i];vertices.setXY(k+i,x*c+y*s,y*c-x*s);
        }
      }
      vertices.clearUpdateRanges();
      vertices.addUpdateRange(start*3,(vertices.count-start)*3);vertices.needsUpdate=true;
    };
  }
