  let lastCue=-1;
  function cue(p){
    if(state===banked)return;
    const moving=state===taken,since=score-at;
    const tick=moving?pingAt:at+Math.floor(since/3.65)*3.65;
    if(tick===lastCue||tick<0)return;
    lastCue=tick;
    if(!master||_muted||document.hidden||downTime>=0||since<.78||score-tick>.32||p.drone)return;
    if(mine()){play('locator',.27,1.16,0,.085);return}
    const pos=moving?signal:box;
    const path=soundPath(pos.x,moving?1.24:.19,pos.z);
    if(!moving&&path.d>14)return;
    const gain=(moving?.16:.08)+.67/(1+path.d*.33);
    play('locator',gain,moving?1.08:.93,0,undefined,path,path.delay,5600/(1+.9*path.wall));
  }
  function hud(p,status){
    cue(p);
    const me=stats[local()],carry=mine(),waiting=state===banked;
    const intercept=state===taken&&!carry&&progress>0;
    const targetPoint=carry||intercept?goal:state===taken?signal:box;
    const rangeLeft=dist(p,targetPoint),posting=carry&&progress>0;
    if(!waiting&&!posting&&(!lastPath||score>=renew||lastPath.site!==targetPoint||renew-score>1)){
      const way=plan.route(p,targetPoint).find(q=>dist(p,q)>.81)||targetPoint;
      lastPath={site:targetPoint,way};renew=score+.32;
    }
    const chaser=state===taken&&!carry;
    const final=state===taken&&stats[owner].uploads===target()-1;
    const job=posting?(final?'FINAL UPLOAD':'UPLOADING'):intercept?(final?'STOP FINAL UPLOAD':'STOP UPLOAD'):carry?here().toUpperCase():chaser?'LAST PING':
      waiting?'NEXT CASE':state===lost?'RECOVER':'GET CASE';
    const info=posting||intercept?Math.floor(progress*100)+'%':waiting?Math.ceil((1-lock())*rearm)+' S':
      Math.ceil(rangeLeft)+' M';
    const zone=$('zone'),bar=$('zone-line');
    readout('zone-text',job+'  /  '+info);
    readout('zone-state',(overtime?'OT  ·  ':'')+me.uploads+' / '+target());
    zone.classList.toggle('alert',chaser);
    zone.classList.toggle('posting',carry);
    const fill=posting||intercept?progress:waiting?lock():me.uploads/target();
    bar.style.transform='scaleX('+fill.toFixed(3)+')';
    readout('objective',waiting?'UPLOAD COMPLETE':(carry?'DELIVER':chaser?'INTERCEPT':'STEAL')+'  /  '+
      letter()+'   '+here().toUpperCase());
    if(status){
      $('status').classList.add('ranking');
      readout('stats',DROP_HEAD);
      readout('route',board());
      readout('team-health',state===taken?(carry?'YOU HAVE THE CASE':stats[owner].name.toUpperCase()+' HAS THE CASE'):
        waiting?'NEXT CASE IN '+info:'ORANGE CASE  /  '+info);
    }
  }
  function draw(p){
    const carry=mine(),claim=state===taken;
    relay.update(score,state===banked?1:progress,claim&&!carry,carry||state===banked);
    rig.draw({box,owner:claim?lan.participant(owner):null,carry,goal,ground:state===loose||state===lost,
      fallen:state===lost,upload:progress,elapsed:Math.max(0,score-at),ping:Math.max(0,score-pingAt)});
    const pin=$('bearing'),targetPoint=carry||claim&&progress>0?goal:claim?signal:box;
    const hide=downTime>=0||state===banked||carry&&progress>0||p.ads>.68||!!p.drone;
    if(pin.hidden!==hide)pin.hidden=hide;
    if(hide)return;
    const aim=lastPath?.site===targetPoint?lastPath.way:targetPoint;
    const turn=wrap(p.yaw-angle(p,aim));
    pin.style.transform='translate(-50%,-50%) rotate('+(turn*180/Math.PI).toFixed(1)+'deg)';
  }
