// Reflected fire on the concrete and railings. Only the copies used for
// the collapse need these programs. No additional lights in a match.
function clinicLight(){
  const materials=new Map(),sources=Array.from({length:3},()=>new THREE.Vector4(0,0,0,0));
  function surface({name,material}){
    if(name!=='wall'&&name!=='solid')return material;
    if(materials.has(material))return materials.get(material);
    const skin=material.clone();
    skin.customProgramCacheKey=()=>'clinicFire';
    skin.onBeforeCompile=function(shader,renderer){
      material.onBeforeCompile.call(this,shader,renderer);
      shader.uniforms.fireSites={value:sources};
      shader.fragmentShader=`
        uniform vec4 fireSites[3];
        float fromFire(vec4 source,vec3 at,vec3 face){
          vec3 ray=source.xyz-at;
          float r2=dot(ray,ray)+.35;
          float shade=max(0.,dot(face,ray)*inversesqrt(r2));
          return source.w*(.09+.91*shade)/(1.+.052*r2);
        }
      `+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        float bounce=fromFire(fireSites[0],geometryPosition,geometryNormal)
          +fromFire(fireSites[1],geometryPosition,geometryNormal)
          +fromFire(fireSites[2],geometryPosition,geometryNormal);
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.212,.031)*bounce;`);
    };
    materials.set(material,skin);
    return skin;
  }
  function reset(){for(const site of sources)site.w=0}
  function illuminate(){
    const t=this.time,settled=smoothStep(t,.91,2.17);
    const flicker=.43+.084*Math.sin(t*13)+.041*Math.cos(t*21);
    const pulse=u=>u<0?0:(1.58+2.47*Math.exp(-7.4*u))*(1-smoothStep(u,.35,1.68));
    const set=(i,x,y,z,power)=>{
      const q=sources[i].set(x,y,z,1).applyMatrix4(camera.matrixWorldInverse);
      q.w=power;
    };
    // Each flash clears a window before the smaller fires on the street
    // take over. The brightest source follows the two vents on the roof.
    set(0,-8.6,-4.54-6.23*settled,16.8,pulse(t)+flicker*settled);
    set(1,8.19,-1.84-8.7*settled,16.71,pulse(t-.39)+.78*pulse(t-.99)+flicker*settled);
    const across=smoothStep(t,.66,1.12);
    set(2,1.26-6.71*across,3.24-11.52*settled,5.45-6.4*across,
      .72*pulse(t-.12)+pulse(t-.31)+.98*pulse(t-.83));
  }
  return {surface,reset,illuminate,time:0};
}
