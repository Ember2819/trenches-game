// A route belongs to this attempt only. Store position samples, never
// framebuffer images or the locations of actors the operator didn't see.
const logbook=(()=>{
  const records=[],seeds=[],buttons=Array.from($('floors').children);
  let current,next,selected;
  function reset(fresh){
    current=null;records.length=0;
    if(fresh)seeds.length=0;
  }
  function arrive(i,seed){
    if(current)current.end=score;
    seeds[i]=seed;
    current=records[i]={points:[player.x,player.z],breaks:new Set(),start:score,end:score,length:0};
    next=score+.09;
  }
  function restartLine(){
    if(!current)return;
    current.breaks.add(current.points.length);
    current.points.push(player.x,player.z);
    next=score+.09;
  }
  function track(force=false){
    if(coast.secure||score<next&&!force)return;
    next=score+.09;
    const t=current.points,d=Math.hypot(player.x-t[t.length-2],player.z-t[t.length-1]);
    if(d>.12||force&&d>.01){
      t.push(player.x,player.z);current.length+=d;
    }
  }

  // Project the same walls, stair openings and furniture used for collision.
  // SVG paths are built only when the report opens or its selected floor changes.
  const n=x=>Math.round(x*100)/100;
  function rectangle(x,z,w,d){
    return 'M'+n(x-w/2)+' '+n(z-d/2)+'h'+n(w)+'v'+n(d)+'h'+n(-w)+'Z';
  }
  function extent(floor,i){
    if(atSea())return coast.inbound()?[-20,10,72,330]:[-12,-30,24,60];
    if(isAshline())return [-23,-23,46,46];
    if(inArena()){
      const [l,r,f,b]=floor.bounds;
      // Keep both ends of the route and the perimeter walls inside the sheet.
      return [l-1,f-1,r-l+2,b-f+2];
    }
    return i?[-16,-15,32,30]:[-17,-15,34,41];
  }
  function drawPosts(won){
    const layer=$('plan-posts'),hold=mode===HOLDOUT;
    layer.replaceChildren();
    if(!hold&&mode!==BREAKTHROUGH&&!onPass())return;
    function shape(parent,tag,values){
      const node=document.createElementNS(layer.namespaceURI,tag);
      for(const key in values)node.setAttribute(key,values[key]);
      parent.append(node);
      return node;
    }
    if(onPass()){
      const {x,z}=battle.sites[2],r=battle.convoy.perimeter;
      const g=shape(layer,'g',{transform:'translate('+n(x)+' '+n(z)+')'});
      shape(g,'title',{}).textContent='Green smoke  /  '+Math.round(battle.phase*convoyRun.hold)+' s held';
      shape(g,'circle',{r,stroke:'#fff','stroke-dasharray':won?'none':'4 3'});
      shape(g,'text',{x:0,y:-r-.6,fill:'#fff'}).textContent='LZ';
      return;
    }
    // The positions here include the same navigation snap as live capture.
    // Put the letter on the rim to keep the operator's path legible.
    for(const [j,{x,z}] of battle.sites.entries()){
      if(hold&&j!==1)continue;
      const secured=won||!hold&&j<battle.stage;
      const g=shape(layer,'g',{transform:'translate('+n(x)+' '+n(z)+')'});
      const radius=battle.radius;
      shape(g,'title',{}).textContent=locations[theatre].posts[j];
      shape(g,'circle',{r:radius,stroke:'#fff','stroke-dasharray':secured?'none':'4 3'});
      shape(g,'rect',{x:radius-1,y:-1,width:2,height:2,fill:secured?'#fff':'#080808',stroke:'#fff','stroke-width':.09});
      shape(g,'text',{x:radius,y:.6,fill:secured?'#080808':'#fff'}).textContent=hold?'R':'ABC'[j];
    }
  }
  function select(i){
    const rec=records[i];
    if(!rec)return;
    selected=i;
    for(const [j,button] of buttons.entries()){
      button.disabled=!records[j];
      button.setAttribute('aria-pressed',i===j?'true':'false');
    }
    const floor=map.floors[i],t=rec.points;
    const extents=extent(floor,i);
    $('plan').setAttribute('viewBox',extents.join(' '));
    $('plan-markings').setAttribute('d',floor.markings||'');
    ['x','y','width','height'].forEach((name,k)=>$('sheet').setAttribute(name,extents[k]));
    let walls='',props='',stairs='';
    for(const b of floor.walls){
      if((b.y||0)>1.7||b.h<.23)continue;
      const path=rectangle(b.x,b.z,b.w,b.d);
      if(b.navOnly)stairs+=path;
      else if(b.h>1.63)walls+=path;
      else props+=path;
    }
    $('plan-solid').setAttribute('d',walls);
    $('plan-props').setAttribute('d',props);
    $('plan-stairs').setAttribute('d',stairs);
    $('plan-track').setAttribute('d','M'+t.map((v,j)=>(rec.breaks.has(j)?'M':'')+n(v)).join(' '));
    $('plan-from').setAttribute('d',rectangle(t[0],t[1],.65,.65));
    for(const id of ['plan-to','plan-point']){
      $(id).setAttribute('cx',t[t.length-2]);$(id).setAttribute('cy',t[t.length-1]);
    }
    const bearing=$('plan-bearing');
    const x=t[t.length-2],z=t[t.length-1];
    const fatal=rec.bearing!==undefined;
    $('last-hit').hidden=!fatal;
    bearing.style.display=fatal?'':'none';
    if(fatal)bearing.setAttribute('transform','translate('+x+' '+z+')rotate('+(-rec.bearing*180/Math.PI)+')');
    $('plan-name').textContent=atSea()?(coast.inbound()?'CAPE SIRA':'SUNBIRD'):
      mode!==RESCUE?locations[theatre].name.toUpperCase():i?names[i]:'RECEPTION';
    $('plan-time').textContent=formatScore(rec.end-rec.start);
    $('plan-length').textContent=Math.round(rec.length)+' M';
    $('practice').textContent=i===4?'PRACTICE ROOF':'PRACTICE FLOOR 0'+(i+1);
  }
  buttons.forEach((b,i)=>{
    b.setAttribute('aria-label','Review '+names[i].toLowerCase());
    b.onclick=()=>select(i);
  });
  function display(won){
    track(true);current.end=score;
    if(!player.hp&&Number.isFinite(player.attackYaw))current.bearing=player.attackYaw;
    $('after-type').textContent=(practice?'PRACTICE':'DUST VEIL')+'  /  AFTER ACTION';
    $('end-time').textContent=formatScore(score);
    $('end-kills').textContent=kills;
    $('end-hits').textContent=shots?Math.round(100*hits/shots)+'%':'—';
    $('rank-result').hidden=true;$('route-result').hidden=false;
    $('floors').hidden=mode!==RESCUE;
    $('practice').hidden=lan.connected()||mode!==RESCUE;
    select(level);drawPosts(won);
    if(mode!==RESCUE)return battle.report(won);
    $('end-rescue').previousElementSibling.textContent='FREED';
    $('end-team').previousElementSibling.textContent='SQUAD';
    $('end-rescue').textContent=rescued+'/2';
    $('end-team').textContent=allies.filter(a=>a.hp>0).length+'/4';
    const result=$('over-best');
    if(lan.live)result.textContent=(lan.online?'Online':'LAN')+' co-op  /  '+squad.filter(a=>a.hp>0).length+' of 5 squad members survived.';
    else if(practice)result.textContent='Practice run. Only full operations count toward your best time.';
    else if(won)result.textContent=(result.textContent?'New best  ':'Fastest extraction  ')+formatScore(best);
  }
  return {reset,arrive,track,display,restartLine,seed:i=>seeds[i],selected:()=>selected};
})();
