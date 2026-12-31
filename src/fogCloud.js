// Depth-sorted cross sections of a sphere. Each sheet has a world-space
// noise field, so it doesn't rotate with the player's head. A boot, wall
// or gun within the cloud occludes only the sheets behind it.
function makeCloud(){
  const plane=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',plane.attributes.position);geo.setIndex(plane.index);
  const layer=new T.InstancedBufferAttribute(new Float32Array(4*5*4),4);
  layer.setUsage(T.DynamicDrawUsage);geo.setAttribute('layer',layer);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{
      field:sky.material.uniforms.stratus,afterDark,burstLight
    },
    vertexShader:`
      attribute vec4 layer;
      varying vec3 pt,local,eye;
      varying vec2 life;
      void main(){
        float t=layer.w;
        float r=(1.44+.33*min(t*.31,1.))*smoothstep(0.,.46,t);
        float f=layer.z;
        vec3 o=vec3(position.xy*sqrt(1.-f*f),f);
        vec3 centre=vec3(layer.x,1.08+.33*min(1.,.27*t),layer.y);
        vec3 offset=o*mat3(viewMatrix);
        local=offset;
        local.y*=1.12;
        pt=centre+r*offset;
        eye=(viewMatrix*vec4(pt,1.)).xyz;
        life=vec2(t,smoothstep(0.,.39,t)*(1.-smoothstep(4.25,5.8,t)));
        gl_Position=projectionMatrix*vec4(eye,1.);
      }`,
    fragmentShader:`
      uniform sampler2D field;
      uniform float afterDark;
      uniform vec4 burstLight;
      varying vec3 pt,local,eye;
      varying vec2 life;
      void main(){
        float d=dot(local,local);
        if(d>=1.)discard;
        vec2 drift=vec2(-.038,-.103)*life.x;
        vec2 uv=vec2(pt.x+.54*pt.z,pt.y-.37*pt.z);
        float billow=texture2D(field,uv*.23+drift).r;
        vec2 crossWind=vec2(pt.z-.61*pt.x,pt.y+.26*pt.x);
        float grain=texture2D(field,crossWind*.47-drift*.37+billow*.16).r;
        float f=billow*.56+grain*.44;
        float density=(1.-smoothstep(.06,.94,d+1.13*(.54-f)))*life.y;
        float opacity=density*min(.98,.7+.54*f)*smoothstep(.025,.34,-eye.z);
        vec3 tint=mix(vec3(.238,.266,.279),vec3(.029,.039,.061),afterDark);
        vec3 ink=tint*(.28+1.33*f+.37*local.y);
        if(burstLight.w>.001){
          vec3 v=burstLight.xyz-eye;
          ink+=vec3(.72,.47,.24)*burstLight.w/(1.+dot(v,v));
        }
        gl_FragColor=vec4(ink,opacity);
      }`
  });
  const cloud=new T.Mesh(geo,material);
  cloud.frustumCulled=false;cloud.renderOrder=7;cloud.visible=false;
  cloud.name='Fire suppression fog';scene.add(cloud);
  return {cloud,layer};
}
