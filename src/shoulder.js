// Shoulder and wrist travel from the difference between foot velocity and
// belt velocity. Integrate the underdamped response exactly between draws.
// A slow draw can span several simulation steps without adding more energy.
const shoulder=(()=>{
  const delta=new V(),swing=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ');
  const lateral={x:0,v:0},longitudinal={x:0,v:0},vertical={x:0,v:0};
  let last,life,decay,c,k,friction,stiffness;
  function reset(){
    last=null;
    for(const axis of [lateral,longitudinal,vertical])axis.x=axis.v=0;
  }
  function follow(axis,force){
    const x=axis.x-force,v=axis.v;
    axis.x=force+decay*((c+friction*k)*x+k*v);
    axis.v=decay*((c-friction*k)*v-stiffness*k*x);
    return axis.x;
  }
  const limit=x=>Math.max(-1,Math.min(1,x*.39));
  function step(s,dt,mass,ready){
    if(last!==s||life!==s.lifeId||dt>.24)reset();
    last=s;life=s.lifeId;
    const w=19/mass,damped=w*.8;
    friction=w*.6;stiffness=w*w;
    decay=Math.exp(-friction*dt);c=cos(damped*dt);k=sin(damped*dt)/damped;
    const sn=sin(s.yaw||0),cs=cos(s.yaw||0),vx=(s.vx||0)-(s.beltX||0),vz=(s.vz||0)-(s.beltZ||0);
    const across=follow(lateral,limit(vx*cs-vz*sn));
    const stop=follow(longitudinal,limit(vx*sn+vz*cs));
    // Compression is short and asymmetric. The off shoulder drops a
    // little farther than the one that has the stock in its pocket.
    const t=s.phase||0,side=cos(t),stride=(s.walk||0)*(1-.58*(s.crouch||0));
    const run=s.sprint||0,heel=Math.max(0,cos(t*2-.18))**3;
    const flex=follow(vertical,stride*(.22+run*.91)*(.72+.18*side)*heel+Math.min(1,(s.land||0)*5));
    const load=mass*prefs.motion*ready*(1-ease(.02,.67,s.ads||0))*(1-.92*(s.climb||0))*
      (1-.86*(s.sling||0))*(1-.72*Math.max(s.friendlyTuck||0,s.near||0))*(1-lowReady);
    const sw=run*stride,elbow=sw*sin(t-.36),draw=sw*sin(2*t-.48),brace=flex+Math.max(0,stop)*.19;
    delta.set((-19*across+5*elbow-3*stop)*load,
      (-23*brace-5*stop+5*draw)*load,(-23*stop+9*brace+8*elbow)*load);
    angles.set((-.061*brace-.041*stop+.017*draw)*load,
      (.065*across+.034*elbow-.014*stop)*load,(-.09*across+.053*elbow+.036*brace)*load,'YXZ');
  }
  function apply(p,q,factor=1){
    p.addScaledVector(delta,factor);
    swing.setFromEuler(angles);
    if(factor!==1)swing.slerp(identity,1-factor);
    q.premultiply(swing);
  }
  const identity=new T.Quaternion();
  return {step,reset,apply,delta,angles};
})();
