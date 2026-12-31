// Slots in the atlas match tools/bake-foliage.mjs. The sparse bottom
// halves of the conifers are trimmed to avoid drawing large empty quads.
const wind={value:0},dusk={value:0};
const crops={
  fir:[0,0,512,1024,.468],pine:[512,0,512,1024,.455],
  spruce:[1024,0,512,1024,.492],scots:[1536,0,512,1024,.461],
  tree:[0,1024,512,512,.49],brush:[512,1024,512,512,.504],
  grass:[1024,1024,256,256,.5],tuft:[1280,1024,256,256,.5],
  weed:[1024,1280,256,256,.5],branch:[1280,1280,256,256,.5],
  treeBack:[1536,1024,512,512,.49]
};
let leaves;
function vegetation(layout){
  if(!leaves){
    leaves=new T.MeshBasicMaterial({map:textures[6],side:T.DoubleSide,alphaTest:.32,vertexColors:true});
    leaves.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{wind,dusk});
      shader.vertexShader='attribute vec2 gust;uniform float wind,dusk;\n'+shader.vertexShader
        .replace('#include <color_vertex>',`
          #include <color_vertex>
          vColor.rgb*=mix(vec3(1.),vec3(.165,.258,.46),dusk);
        `)
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          transformed.xz+=vec2(.74,.53)*gust.x*(sin(1.73*wind+gust.y)+.37*sin(3.14*wind+position.z));
        `)
        .replace('#include <fog_vertex>',`
          #include <fog_vertex>
          #ifdef USE_FOG
            vFogDepth=length(mvPosition.xyz);
          #endif
        `);
    };
  }
  const p=[],uv=[],color=[],index=[],gust=[];
  function plant(kind,x,y,z,w,h,angle,light=1,panels=2,tint=null){
    for(let j=0;j<panels;j++){
      const image=kind==='tree'&&j%2?'treeBack':kind;
      const [u,v,width,height,center]=crops[image],tall=height===1024;
      const a=angle+j*Math.PI/panels,dx=w*Math.cos(a),dz=w*Math.sin(a);
      const sway=kind==='branch'?0:Math.min(.16,h*(tall?.012:.062));
      const phase=x*.37+z*.41;
      const axis=tall?[[0,.287],[.19,.28],[.29,.55],[.79,.55],[1,.36]]:[[0,1],[1,1]];
      for(let k=0;k<axis.length;k++){
        const [t,half]=axis[k],n=p.length/3;
        const l=light*(.26+.74*Math.min(1,t*1.65));
        for(const q of [Math.max(0,center-half),Math.min(1,center+half)]){
          const f=(q-center)*(j%2?-1:1);
          p.push(x+dx*f,y+t*h,z+dz*f);
          gust.push(t*t*sway,phase);
          uv.push((u+1+q*(width-2))/2048,(v+1+(1-t)*(height-2))/1536);
          if(tint)color.push(l*tint[0],l*tint[1],l*tint[2]);
          else color.push(l,l,l);
        }
        if(k)index.push(n-2,n-1,n+1,n-2,n+1,n);
      }
    }
  }
  layout(plant);
  const g=new T.BufferGeometry();
  for(const [key,array,step] of [['position',p,3],['uv',uv,2],['color',color,3],['gust',gust,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(array,step));
  g.setIndex(index);
  const mesh=new T.Mesh(g,leaves);
  mesh.matrixAutoUpdate=false;mesh.name='Vegetation';
  return mesh;
}
