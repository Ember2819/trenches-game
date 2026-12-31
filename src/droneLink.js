  // Only sticks and look travel upstream. The host anchors the pilot,
  // owns the clock, tests every collision and applies every hit.
  function input(){
    const d=player.drone;
    return flying(d)?[d.yaw,d.pitch,d.forward,d.side,d.up,+d.nv,d.t]:null;
  }
  function command(a,s,commands,ctrl,ground){
    const pressed=k=>commands.some(c=>Array.isArray(c)&&c.length===1&&c[0]===k);
    const d=a.drone;
    if(!d){
      if(!pressed(5))return false;
      if(!ready(a)||ground!==1||s[9]>=0||Math.hypot(s[0]-a.x,s[1]-a.y,s[2]-a.z)>.45)return true;
      const p={...a,x:s[0],y:s[1],z:s[2],yaw:s[3]},where=site(p);
      if(where){
        Object.assign(a,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,netView:null});
        begin(a,where);
      }
    }else if(pressed(6))recover(a);
    else if(flying(d)){
      if(pressed(7))detonate(a);
      else if(Array.isArray(ctrl)&&(ctrl.length===6||ctrl.length===7)&&ctrl.every(Number.isFinite)&&abs(ctrl[0])<=4){
        d.yaw=wrap(ctrl[0]);d.pitch=clamp(ctrl[1],-1.32,1.08);
        d.forward=clamp(ctrl[2],-1,1);d.side=clamp(ctrl[3],-1,1);d.up=clamp(ctrl[4],-1,1);
        d.nv=!!ctrl[5];d.ack=ctrl[6]||0;d.inputAt=score;
      }
    }
    return true;
  }
  const fields='t cx cz base heading x y z vx vy vz yaw pitch tilt roll forward side up battery nv lift ack'.split(' ');
  function pack(a){
    if(!a.drone)return a.usedCases||0;
    return fields.map(k=>Math.round((a.drone[k]||0)*1000)/1000).concat(a.usedCases);
  }
  function receive(a,s){
    if(!Array.isArray(s)){
      if(a.drone)end(a,s<a.usedCases?'FPV  /  RECOVERED':'');
      a.usedCases=s;
      return;
    }
    const p={};
    fields.forEach((k,i)=>p[k]=s[i]);
    const d=a.drone||begin(a,{x:p.cx,z:p.cz,base:p.base});
    a.usedCases=s.at(-1);
    if(a===player){
      a.x=p.cx+.53*sin(p.heading);a.z=p.cz+.53*cos(p.heading);a.yaw=p.heading;
    }
    if(flying(d)&&flying(p)){
      // Echoing the guest clock accounts for the outward trip as well
      // as the return. Never predict further than a short burst of lag.
      const local=a===player,lead=local&&p.ack?clamp(d.t-p.ack,0,.24):.035;
      d.error??={};
      for(const k of 'xyz'){
        d.error[k]=p[k]+p['v'+k]*lead-d[k];
        d['v'+k]=mix(d['v'+k],p['v'+k],local?.11:1);
      }
      if(a!==player)for(const k of ['yaw','pitch','forward','side','up','nv'])d[k]=p[k];
      d.battery=p.battery;
    }else if(!flying(d))Object.assign(d,p,{t:Math.max(d.t,p.t)});
    pose(a,d);
  }
