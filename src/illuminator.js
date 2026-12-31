// A compact lamp rides on the right of the fore-end. Its beam is evaluated
// in camera space in the existing lighting pass, including on moving actors.
// The rig is drawn with a wider close lens at the hip. Remove just that
// presentation angle, keeping the actual motion of the gun and its switch.
const lamp=(()=>{
  const axis={value:new THREE.Vector4(0,0,-1,0)};
  const origin={value:new THREE.Vector4(0,0,0,0)};
  // Hot spot and spill strength. The trenches at night use a far harder
  // lamp, which burns the middle of the picture out like a small sensor does
  // and leaves everything beside the beam black.
  const power={value:new THREE.Vector4(1,1,0,1)};
  function tune(forest){power.value.set(forest?21:1.5,forest?20:1.35,forest?.13:.006,forest?.56:1)}
  const q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),at=new THREE.Vector3();
  function off(){axis.value.w=0}
  function pose(s,gun,raise,lowReady){
    if(!s.lamp||s.weapon||!s.hp||evacuation>0){off();return}
    const aim=axis.value,start=origin.value;
    const r=gun.rotation,expose=(1-s.sling)*(1-lowReady);
    q.copy(weaponCam.quaternion).invert();
    const small=s.primary===1||s.primary===5,scoped=s.primary===2||s.primary===7;
    e.set(r.x-(small?.089:scoped?.122:.079)*raise,r.y-(small?.289:scoped?.14:.211)*raise,r.z,'YXZ');
    v.set(0,0,-1).applyEuler(e).applyQuaternion(q);
    aim.set(v.x,v.y,v.z,expose*expose*(s===player&&isAshline()?frights.beam:1));
    // Solve from the receiver so very close walls also catch the spill.
    at.set(bearingBow(s)?34:42,bearingBow(s)?-96:16,0).applyQuaternion(gun.quaternion).add(gun.position).multiplyScalar(.001);
    at.z=-.045;at.applyQuaternion(q);
    start.set(at.x,at.y,at.z,0);
    // Stop the beam if the lamp is behind a close obstruction that the
    // lens can see over. Never use this visual trace for hit detection.
    v.applyQuaternion(camera.quaternion);
    at.applyQuaternion(camera.quaternion).add(camera.position);
    const d=plan.trace(at.x,at.y,at.z,v.x,v.y,v.z,1.8);
    start.w=clamp((1.8-d)*2.7,0,1);
  }
  function bind(shader){
    shader.uniforms.lampAxis=axis;
    shader.uniforms.lampOrigin=origin;
    shader.uniforms.lampPower=power;
  }
  const shader=`
    uniform vec4 lampAxis,lampOrigin;
    uniform vec4 lampPower;
    // A small central hot spot, a penumbra from the reflector, then a
    // much wider low-intensity spill. All distances are in metres.
    float beam(vec3 delta,float inv){
      float slope=(1.-dot(lampAxis.xyz,delta)*inv)*lampPower.w;
      float core=1.-smoothstep(.00025,.014,slope);
      float spill=1.-smoothstep(.016,.083,slope);
      float edge=1.-smoothstep(.042,.148,slope);
      return lampAxis.w*(.78*lampPower.x*core+lampPower.y*(.174*spill+.046*edge));
    }
    vec3 lambertBeam(vec3 surface,vec3 n){
      vec3 d=surface-lampOrigin.xyz;
      float r2=max(dot(d,d),.0001),inv=inversesqrt(r2);
      float reach=1.-lampOrigin.w*smoothstep(3.24,7.8,r2);
      float facing=max(0.,-dot(n,d)*inv);
      float f=beam(d,inv)*facing*reach;
      // The meter stops down when something fills the frame at arm's reach,
      // so a face keeps its features instead of becoming a white disc.
      if(lampPower.z>.05)f*=1.25*r2/(r2+6.2);
      // Light thrown back by the earth around the hot spot. It has no
      // direction of its own, so it only lifts what is within arm's reach.
      f+=lampAxis.w*lampPower.z*(.45+.55*facing)*5.4/(5.4+r2*r2);
      return vec3(1.,.94,.823)*f*(17.8/(8.4+r2));
    }
  `;
  return {axis,origin,power,tune,pose,off,bind,shader};
})();
