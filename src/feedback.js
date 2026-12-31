// A confirmation stays at the world point that was actually hit. It has
// no idle state on screen, and does not track a target after they move.
const contactCue=(()=>{
  const mark=$('strike-mark'),result=$('strike-result'),point=new THREE.Vector3(),screen=new THREE.Vector3();
  const caption=result.querySelector('span'),count=result.querySelector('b');
  let lethal=false,age=Infinity,sinceKill=Infinity,chain=0;
  function clear(){
    mark.setAttribute('hidden','');result.hidden=true;
    age=sinceKill=Infinity;chain=0;
  }
  function register(a,source,killed,hitY){
    // This runs on the host's resolved damage event, including for the
    // shooter on a guest. Never infer a hit from an outgoing tracer.
    if(mode===ALONE||!prefs.feedback||source!==player||!player.hp||downTime>=0||
      (!isVersus()&&a.kind!=='enemy')||a.kind==='hostage'||(!killed&&prefs.feedback===1))return;
    if(!killed&&age<(lethal?.24:.039))return;
    point.set(a.strikeX,hitY,a.strikeZ);
    age=0;lethal=killed;
    mark.classList.toggle('lethal',killed);
    if(killed){
      chain=sinceKill<2.7?chain+1:1;sinceKill=0;
      caption.textContent=a.headHit?'HEADSHOT':'ELIMINATED';
      count.textContent=chain>1?'×'+chain:'';
    }
    if(master&&activeListener())play(killed?'confirmDown':'confirmHit',killed?.46:.34,a.headHit?1.16:1);
  }
  function draw(dt){
    if(age===Infinity&&sinceKill===Infinity)return;
    if(downTime>=0||!prefs.feedback||!player.hp)return clear();
    const duration=lethal?.354:.193;
    if(age<duration&&(lethal||prefs.feedback===2)){
      screen.copy(point).project(camera);
      const inRange=screen.z>0&&screen.z<=1;
      lensPoint(screen);
      // Keep the reticle clear even on the heaviest recoil frame.
      const show=inRange&&Math.abs(screen.x)<.996&&Math.abs(screen.y)<.996;
      mark.toggleAttribute('hidden',!show);
      if(show){
        const t=age/duration;
        const size=(lethal?1.06:.87)+.29*Math.exp(-32*age)+.21*t*t;
        mark.style.transform='translate3d('+((.5+.5*screen.x)*innerWidth)+'px,'+
          ((.5-.5*screen.y)*innerHeight)+'px,0) translate(-50%,-50%) scale('+size+')';
        mark.style.opacity=1-t*t;
      }
      age+=dt;
    }else if(age!==Infinity){mark.setAttribute('hidden','');age=Infinity}
    if(sinceKill<1.32){
      result.hidden=false;
      result.style.transform='translate(-50%,'+(8*Math.exp(-23*sinceKill)-4*sinceKill)+'px)';
      result.style.opacity=1-smoothStep(sinceKill,.78,1.32);
      sinceKill+=dt;
    }else if(sinceKill!==Infinity){
      result.hidden=true;sinceKill+=dt;
      if(sinceKill>2.7)sinceKill=Infinity;
    }
  }
  return {register,draw,clear};
})();
