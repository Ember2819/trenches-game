  // One transparent pass for both breakable and laminated panes. A break
  // collapses only its six indices. Cab windows stay in the solid ray mesh.
  function glazing(root,floor,panes,backup,storm=null,post=false){
    const items=[],p=[],uv=[],faces=[],indices=[],axis=new T.Vector3(0,1,0);
    for(const [x,y,z,w,h,nx,nz,fixed=false] of panes){
      const i=p.length/3,start=indices.length;
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        p.push(x+a*w*nz,y+b*h,z-a*w*nx);uv.push(a,b);faces.push(+!!nz,+fixed);
      }
      indices.push(i,i+1,i+2,i,i+2,i+3);
      if(fixed)continue;
      items.push({p:new T.Vector3(x,y,z),n:new T.Vector3(nx,0,nz),u:new T.Vector3(nz,0,-nx),v:axis,
        kind:'window',radius:Math.hypot(w,h)+.02,w,h,ranges:[{start,end:start+6}]});
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('pane',new T.Uint8BufferAttribute(faces,2));
    g.setIndex(new T.Uint16BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));
    g.computeBoundingBox();
    for(const {ranges:[r]} of items){
      r.index=g.index;r.saved=g.index.array.slice(r.start,r.end);
    }
    floor.glazing={items,shelves:[]};
    const glass=new T.ShaderMaterial({
      transparent:true,forceSinglePass:true,side:T.DoubleSide,depthWrite:false,
      uniforms:{wear:{value:textures[3]},probes:{value:textures[4]},backup,rain:{value:storm?1:0},post:{value:+post},
        clock:storm?.time||{value:0},flash:storm?.flash||{value:0}},
      vertexShader:`
        attribute vec2 pane;
        flat varying vec2 layer;
        varying vec3 pos;
        varying vec2 frame;
        void main(){
          pos=(modelMatrix*vec4(position,1.)).xyz;frame=uv;layer=pane;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader:`
        uniform sampler2D probes,wear;
        uniform float backup,rain,clock,flash,post;
        flat varying vec2 layer;
        varying vec3 pos;
        varying vec2 frame;
        void main(){
          vec3 v=normalize(pos-cameraPosition);
          bool front=layer.x>.5;
          vec3 r=front?vec3(v.xy,-v.z):vec3(-v.x,v.yz);
          vec2 point=front?pos.xy:pos.zy;
          vec3 coat=texture2D(wear,point*vec2(.72,-.38)).rgb;
          float rim=1.-abs(front?v.z:v.x);
          float seal=smoothstep(.81,1.,max(abs(frame.x),abs(frame.y)));
          float grime=clamp(.25+.46*seal+.38*rim-.41*coat.g,0.,1.);
          if(rain>.5){
            vec2 bead=texture2D(wear,point*vec2(2.6,-.37)-vec2(.014,.21)*clock).rg;
            float drops=smoothstep(.68,.92,bead.r+.17*bead.g);
            r.xy+=(bead-.5)*(.024+.14*drops);
            grime+=.36*drops;
          }else if(front){
            r.xy+=vec2(pos.x,pos.y-1.45)*.16+(coat.rb-.5)*.019;
            grime*=.51+.56*smoothstep(.45,.94,length(frame));
          }else r.yz+=vec2(pos.y-1.45,frame.x*.67)*.15+(coat.rb-.5)*.024;
          r/=dot(abs(r),vec3(1.));
          vec2 oct=r.z<0.?(1.-abs(r.yx))*(step(vec2(0.),r.xy)*2.-1.):r.xy;
          float slot=v.x*pos.x>0.?3.:step(0.,pos.x);
          if(front)slot=2.;
          if(rain>.5)slot=v.z<0.?2.:0.;
          if(post>.5)slot=v.x>0.?3.:0.;
          vec2 uv=vec2(.125+.25*slot,.0625+.5*backup+.125*rain+.25*post)+oct*vec2(56./512.,56./1024.);
          vec3 q=textureLod(probes,uv,.18+.68*grime).rgb;
          vec3 c=vec3(.43,.61,.65)*q*q/max(vec3(.32),1.-q*q);
          c+=vec3(.018,.046,.054)*grime*(1.-.71*backup);
          float weight=.079+.31*rim*rim+.13*grime+.065*rain;
          c+=vec3(.34,.4,.51)*flash;
          if(layer.y>.5){
            weight+=.36+.092*seal;
            c=c*.38+vec3(.006,.017,.021)*(1.-.71*backup);
          }
          gl_FragColor=vec4(c,weight);
          #include <colorspace_fragment>
        }
      `
    });
    const mesh=new T.Mesh(g,glass);
    mesh.name='Breakable windows';root.add(mesh);return mesh;
  }
