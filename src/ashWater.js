// Bake one little cylindrical skyline per puddle. The silhouettes come from
// the same trunks and banks as the visible scene. A reflected eye ray reads
// the strip, so there is no second world render, even out in the washout.
const stripWidth=640,stripHeight=96;
const image=document.createElement('canvas');
image.width=stripWidth;image.height=stripHeight*hollows.length;
const ctx=image.getContext('2d');
const waterGeo=new T.BufferGeometry(),vertices=[],coordinates=[],shore=[],indices=[];
function skyline(p,index){
  const W=stripWidth,H=stripHeight;
  ctx.save();ctx.translate(0,H*index);
  ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#a9b8c4');sky.addColorStop(.61,'#fbffff');sky.addColorStop(1,'#c2c6cc');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  function trunk(x,z,r,h,l){
    const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
    const u=(.5+Math.atan2(dx,dz)/tau)*W;
    const y=H/(1+h/d),width=max(.46,r*W/(d*PI));
    ctx.fillStyle=ctx.strokeStyle='rgb('+l+','+l+','+(l+5)+')';
    ctx.beginPath();ctx.moveTo(u-width*.5,H);ctx.lineTo(u,y);ctx.lineTo(u+width*.41,H);ctx.fill();
    ctx.beginPath();ctx.lineWidth=max(.45,width*.09);
    for(let j=0;j<7;j++){
      const v=rand(y,H),k=width*rand(-4.7,4.7);
      ctx.moveTo(u,v);ctx.lineTo(u+k*.58,v-1);ctx.lineTo(u+k,v-rand(-1.8,3.67));
    }
    ctx.stroke();
  }
  for(let j=0;j<72;j++){
    const a=tau*roll();
    trunk(p.x+sin(a)*23,p.z+cos(a)*23,.33,rand(9,24),rand(102,192)|0);
  }
  for(const [x,z,r,h] of floor.trees)if(Math.hypot(x-p.x,z-p.z)<25)trunk(x,z,r,h,rand(28,77)|0);
  // The nearest bank clips the reflection at a different elevation in each
  // direction. Keep that irregular horizon in the same texture as the sky.
  const local=floor.walls.filter(b=>b.w+b.d>1.3&&abs(b.x-p.x)<12&&abs(b.z-p.z)<12&&!b.y);
  ctx.fillStyle='#1e2024';ctx.beginPath();ctx.moveTo(0,H);
  for(let i=0;i<=W;i++){
    const a=tau*(i/W-.5),ix=1/(sin(a)||1e-8),iz=1/(cos(a)||1e-8);
    let y=H;
    for(const b of local){
      const x=(b.x-p.x)*ix,z=(b.z-p.z)*iz,w=abs(ix*b.w)*.5,d=abs(iz*b.d)*.5;
      const t=max(.03,x-w,z-d);
      if(t<min(x+w,z+d))y=min(y,H/(1+b.h/t));
    }
    ctx.lineTo(i,y+rand(-1.55,1.55));
  }
  ctx.lineTo(W,H);ctx.fill();ctx.restore();

  const base=vertices.length/3;
  for(let i=0;i<4;i++){
    const u=p.w*(i===0||i===1?-1.16:1.16),v=p.d*(i===0||i===3?-1.16:1.16);
    vertices.push(p.x+u*p.c+v*p.s,.006,p.z-u*p.s+v*p.c);
    coordinates.push(p.x,p.z,index);
    shore.push(u/p.w,v/p.d);
  }
  indices.push(base,base+1,base+2,base,base+2,base+3);
}
hollows.forEach(skyline);
waterGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
waterGeo.setAttribute('basin',new T.Float32BufferAttribute(coordinates,3));
waterGeo.setAttribute('rim',new T.Float32BufferAttribute(shore,2));
waterGeo.setIndex(indices);
const panorama=new T.CanvasTexture(image);
panorama.wrapS=T.RepeatWrapping;
panorama.flipY=false;
const water=new T.MeshBasicMaterial();
water.onBeforeCompile=shader=>{
  shader.uniforms.poolSky={value:panorama};shader.uniforms.ashLight=nightFactor;
  shader.uniforms.poolContact={value:mask};
  shader.uniforms.poolBed={value:ashTextures.mud};shader.uniforms.ashTime=waterTime;
  const vary='varying vec3 mirrorAt,mirrorPool;varying vec2 shoreAt;\n';
  shader.vertexShader=vary+'attribute vec3 basin;attribute vec2 rim;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nmirrorAt=position;mirrorPool=basin;shoreAt=rim;');
  shader.fragmentShader=vary+'uniform sampler2D poolSky,poolBed,poolContact;uniform float ashLight,ashTime;\n'+
    shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 sampleBed=texture2D(poolBed,mirrorAt.xz*.53).gb;
      float bank=dot(shoreAt,shoreAt)+.71*(sampleBed.r-.55);
      if(bank>1.)discard;
      float soilShade=texture2D(poolContact,mirrorAt.xz/46.+.5).r;
      vec3 ray=mirrorAt-cameraPosition;
      ray.y=abs(ray.y);
      float dist=max(.01,length(ray.xz));
      vec2 ripple=texture2D(poolBed,mirrorAt.xz*vec2(.7,1.07)+.0038*ashTime).gb-.52;
      vec2 dir=ray.xz/dist+(mirrorAt.xz-mirrorPool.xy)*.096+ripple*.044;
      float u=.5+atan(dir.x,dir.y)*.159155;
      float slope=ray.y/dist;
      float v=clamp(1./(1.+slope)+ripple.y*.043,.035,.98);
      vec3 sky=texture2D(poolSky,vec2(u,(mirrorPool.z+v)/${hollows.length}.0)).rgb;
      float edge=1.-ray.y/max(.001,length(ray));
      // Silt breaks the mirror toward the banks and beneath wet branches.
      float glint=(.066+.49*edge*edge)*(.28+.72*soilShade)*(1.-.84*smoothstep(.48,1.,bank));
      glint*=.94+.11*sampleBed.g;
      outgoingLight=ashLight*(vec3(.024,.019,.016)+vec3(.88,.94,1.)*glint*sky*sky);
      #include <opaque_fragment>
    `);
};
const poolsMesh=new T.Mesh(waterGeo,water);
poolsMesh.name='Standing water';
poolsMesh.renderOrder=1;
root.add(poolsMesh);
