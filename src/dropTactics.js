  // A carrier can be tracked by radio or by sight. Never use its exact
  // position when making an intercept behind cover.
  function tactics(a,b,pathTo,hold,hurry){
    if(state===banked)return false;
    const run=holder(a),seen=b&&holder(b);
    const keeper=state===taken&&!run&&!seen&&((a.i+rounds)%4===1||progress>0);
    const aim=run||keeper?goal:state===taken?seen?b:signal:box;
    const d=dist(a,aim);
    if(run&&canLink(a)){
      hold(a,b||a.last||box,!!b&&a.hp<60);a.ready=.95;
      return true;
    }
    if(keeper&&d<1.78&&canLink(a)){
      if(b)return false;
      hold(a,signal,a.hp<64);a.ready=.92;
      return true;
    }
    // The actual gunfight is still handled by the regular sight, reload
    // and suppression model. A close rival can force a stop on the run.
    if(!run&&b&&(seen||d>3.2&&dist(a,b)<5))return false;
    if(run&&b&&a.pace&&a.press>.6&&dist(a,b)<3.5&&d>3)return false;
    if(!b&&state===taken&&!run&&!keeper&&d<1.52){
      // Reached a stale ping. Turn toward the likely exit first.
      hold(a,goal);a.ready=.93;
      a.lookYaw+=Math.sin((score-pingAt)*3.4+a.i)*1.1;
      return true;
    }
    if(!b&&a.listenUntil>score)a.lookYaw=a.listenYaw;
    if(a.path.length&&a.moveTime>.1&&a.goal&&dist(aim,a.goal)<1.4)return true;
    a.leanTo=null;a.wing=null;
    pathTo(a,aim,b?hurry*.78:hurry,run?2.7:1.44);
    return true;
  }
