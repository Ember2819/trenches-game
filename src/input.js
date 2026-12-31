// Pointer lock needs a real user gesture. Also accept drag-look if a window manager
// rejects capture, so the player can click the canvas to capture it again.
const canvas=renderer.domElement;
let locked=false;
function capture(){
  if(document.pointerLockElement||!canvas.requestPointerLock)return;
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
// A late frame may span several inputs. Feed each change to its own
// physics tick, keeping screen shortcuts and browser gestures immediate.
const pendingInput=[];
let inputIndex=0,inputCount=0,pendingX=0,pendingY=0,afterX=0,afterY=0;
function queueInput(event,apply,a,b,c){
  if(state!=='playing'){apply(a,b,c);return}
  // Reuse slots on high-rate mice and let the browser release each event.
  const item=pendingInput[inputCount]??={};
  item.at=event.timeStamp;item.apply=apply;
  item.a=a;item.b=b;item.c=c;inputCount++;
}
function applyInput(stamp,remaining){
  if(!inputCount)return;
  // The accumulator starts half a step ahead. Include everything delivered
  // before drawing in the last tick, even if the RAF timestamp ran early.
  const end=remaining<2*STEP?Infinity:stamp-(remaining-1.5*STEP)*1000;
  while(inputIndex<inputCount&&pendingInput[inputIndex].at<=end){
    const item=pendingInput[inputIndex++];
    item.apply(item.a,item.b,item.c);
  }
  if(inputIndex===inputCount)inputCount=inputIndex=0;
}
function releaseButtons(){
  inputCount=inputIndex=0;
  pendingX=pendingY=afterX=afterY=0;
  leftDown=rightDown=false;lookX=lookY=0;_typed='';
  _held.clear();_stepPressed.clear();_stepClicks.clear();
}
function changeScreen(next){
  if(next!=='locker')deploymentPanel.release();
  if(['title','won','over','lobby'].includes(next))fpv.clear(false);
  if(next==='over'||next==='won')deploymentPanel.offerMap();
  const live=next==='playing';
  document.body.classList.toggle('live',live);
  $('fade').style.opacity=0;
  releaseButtons();
  if(!live){
    if(document.pointerLockElement)document.exitPointerLock();
    $('fps').textContent='';
    if(next==='paused'){
      deploymentPanel.pause();
      const place=mode===RESCUE?names[level]:(locations[theatre].name+'  /  '+modes[mode].label).toUpperCase();
      $('endmission').hidden=!coast.secure||lan.guest;
      $('endrun').hidden=!$('endmission').hidden;
      $('pausebrief').textContent=coast.secure?'SHIP SECURE  /  '+rescued+' CREW SAFE':(practice?'PRACTICE  /  ':'')+place+'   /   '+formatScore(timeLeft())+' remaining';
    }
    if(next==='help')deploymentPanel.help(_helpFrom==='title'?selection.mode:mode);
  }else{
    _unlockSound();prepareAudio();capture();
    frameTime=frameCount=0;
    _frameStamp=undefined;
  }
}
document.addEventListener('pointerlockchange',()=>{
  const was=locked;
  locked=document.pointerLockElement===canvas;
  // The request can resolve after a quick restart, pause or trip back to
  // the map selector. Hand the pointer back to the menu in that case.
  if(locked&&state!=='playing'){document.exitPointerLock();return}
  if(was&&!locked&&state==='playing'&&!wasPressed('pause'))show('paused');
});
addEventListener('blur',()=>{if(state==='playing')show('paused')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')show('paused')});
function buttonInput(button,down){
  if(down)_stepClicks.add(button);
  if(button===0){
    // A release and fresh press can fall in the same tick after a swap.
    if(down&&!leftDown)player.triggerGuard=false;
    leftDown=down;
  }
  if(button===2)rightDown=down;
}
canvas.addEventListener('mousedown',e=>{
  if(state!=='playing')return;
  if(!locked)capture();
  if(lan.live&&lan.awaitCapture())return;
  if(e.button===1)e.preventDefault();
  queueInput(e,buttonInput,e.button,true);
});
addEventListener('mouseup',e=>queueInput(e,buttonInput,e.button,false));
function lookInput(x,y){
  pendingX-=x;pendingY-=y;
  // Keep motion after a shot or squad mark on the far side of that action.
  if(_stepClicks.has(0)||_stepClicks.has(1)){afterX+=x;afterY+=y}
  else{lookX+=x;lookY+=y}
}
document.addEventListener('mousemove',e=>{
  if(state!=='playing'||(!locked&&!e.buttons))return;
  if(Math.abs(e.movementX)>innerWidth*.72||Math.abs(e.movementY)>innerHeight*.72)return;
  const x=e.movementX,y=e.movementY;
  pendingX+=x;pendingY+=y;
  queueInput(e,lookInput,x,y);
});
// The camera burns its own clock into the picture.
function footageDate(seconds,site=theatre){
  const two=n=>String(Math.floor(n)%60).padStart(2,'0');
  return '2026-11-14  '+String(Math.floor(seconds/3600)%24).padStart(2,'0')+':'+two(seconds/60)+':'+two(seconds)+(site===RIG?' +0000':(site===METRO||site===PASS)?' +0100':site===ASHLINE?' +0200':' +0300');
}
function showTime(){
  const dark=!!afterDark.value;
  $('title').classList.toggle('night',dark);
  $('day').setAttribute('aria-pressed',!dark);
  $('night').setAttribute('aria-pressed',dark);
  const times=localTimes(selection.site);
  $('local').textContent=footageDate(times[+dark].seconds,selection.site);
  $('day').querySelector('time').textContent=times[0].time;
  $('night').querySelector('time').textContent=times[1].time;
}
function chooseTime(dark){
  if(state!=='title'||nightOnly(selection.mode)||+dark===afterDark.value)return;
  setDeployment(dark);
  showTime();
  if(!FIXED_SEED)saved.set('night',dark);
  // Stream this set into the GPU on selection, before the player deploys.
  if(map&&!renderer.getContext().isContextLost())
    for(const r of radiance)renderer.initTexture(r.room);
}
$('day').onclick=()=>chooseTime(false);
$('night').onclick=()=>chooseTime(true);
showTime();
function screenInput(key){
  if(state!=='title'||key!=='ArrowLeft'&&key!=='ArrowRight')return false;
  chooseTime(key==='ArrowRight');
  return true;
}
/*@@include(preload.js)*/
async function ready(){
  // Warm the materials, geometry uploads and shadow map under the title.
  camera.position.set(player.x,1.48,player.z);
  for(const a of actors)if(a.active){
    a.model.root.position.set(a.x,0,a.z);
    a.model.update(.016,a);
  }
  rifle.update(.016,player);
  const gl=renderer.getContext();
  let first=true;
  async function warm(){
    if(state==='playing')show('paused');
    const deploy=$('deploy'),resume=$('resume'),restart=$('restart');
    $('join-lan').disabled=true;
    deploy.disabled=resume.disabled=restart.disabled=$('next-map').disabled=$('practice').disabled=true;
    deploy.firstElementChild.textContent=resume.textContent=restart.textContent='LOADING';
    // A second loss can interrupt either the async compile or the GPU fence.
    let version;
    const interrupted=()=>version!==contextVersion||gl.isContextLost();
    do{
      if(gl.isContextLost())await waitForRestore();
      version=contextVersion;
      if(version){
        await restoreTextures();
        if(interrupted())continue;
        // Restore the volumes for every floor and rebuild the static shadow
        // map, even if the player hasn't changed floors.
        for(const {shelter,room} of radiance){renderer.initTexture(shelter);renderer.initTexture(room)}
        renderer.shadowMap.needsUpdate=true;
      }
      // All three deferred maps use this same single-channel atlas. Upload
      // once so the RGBA bitmap can be closed even on a clinic start.
      renderer.initTexture(scenery.siteShade);
      // Warm the selected landscape in the optics. Otherwise the first
      // frame of every arena uploads the hospital skyline as well.
      sampleReflections(player.x,player.z);
      const warmup=primeDeployment();
      try{
        renderer.setRenderTarget(target);
        const compiling=[version?renderer.compileAsync(warmup.view,camera,scene):sceneShaders,
          version?renderer.compileAsync(weapons,weaponCam):kitShaders];
        renderer.setRenderTarget(null);
        compiling.push(version?renderer.compileAsync(display,screenCam):lensShaders);
        if(first){
          // Opening a device can take several frames. Prepare it while the
          // shaders compile, with no output connected until deployment.
          if(!_audio){
            try{
              _audio=new AudioContext();
              if(_audio.state==='running')_audio.suspend().catch(()=>{});
            }catch{} // A gesture can retry on stricter audio policies.
          }
          // Exercise the constraint solver during compilation. Never reset
          // an actor's pose when recovering a live mission.
          const initial=foes[0],sample={...initial,hp:0,impactX:.34,impactZ:-.94,death:.01};
          initial.model.update(.016,sample);
          sample.death=1;sample.time=1.6;
          initial.model.update(.016,sample);
          initial.model.resetPose(initial);
          rifle.knife.rehearse();
          first=false;
        }
        await Promise.all(compiling);
        kitSlice.sort();
        if(interrupted())continue;
        // Reflect only linked programs. Asking while the scene is still
        // being built can stall the next loading stage on a GPU query.
        for(const program of renderer.info.programs)if(program.isReady())program.getUniforms();
        target.viewport.set(0,0,4,4);
        renderer.setRenderTarget(target);
        renderer.clear();renderer.render(scene,camera);
        drawWeaponLayer();
      }finally{
        renderer.setRenderTarget(null);
        warmup.restore();
        applyViewport();
      }
      renderer.shadowMap.needsUpdate=true;
      renderLayers();
      // Drain the one-off GPU work without ever blocking a live frame.
      const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(sync){
        gl.flush();
        const start=performance.now();
        while(!interrupted()&&performance.now()-start<1800&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED)
          await new Promise(r=>setTimeout(r,8));
        if(!interrupted())gl.deleteSync(sync);
      }
      // On slower decoders the last gun report can finish after the GPU.
      // A missing codec settles too, so silent platforms can still deploy.
      await audioReady;
    }while(interrupted());
    deploy.disabled=resume.disabled=restart.disabled=$('next-map').disabled=$('practice').disabled=false;
    $('join-lan').disabled=false;
    delete deploy.dataset.phase;deploy.style.removeProperty('--loaded');
    deploy.firstElementChild.textContent=lan.online?'SOLO':'DEPLOY';
    deploymentPanel.init();
    resume.textContent='RESUME';restart.textContent='REDEPLOY';
    canvas.addEventListener('webglcontextlost',warm,{once:true});
  }
  await warm();
  lan.install();
  $('deploy').onclick=()=>startRound();
  $('restart').onclick=()=>lan.connected()?show('lobby'):startRound();
  $('practice').onclick=()=>startRound(logbook.selected());
  $('endmission').onclick=()=>coast.air.end();
  $('endrun').onclick=$('home').onclick=()=>lan.connected()?lan.disconnect():show('title');
  $('resume').onclick=()=>show('playing');
  for(const b of document.querySelectorAll('[data-help]'))b.onclick=()=>{_helpFrom=state;show('help')};
  $('options').onclick=document.querySelector('[data-settings]').onclick=()=>{_helpFrom=state;show('settings')};
  $('closehelp').onclick=$('apply').onclick=()=>show(_helpFrom);
  $('notices').onclick=()=>{
    const area=$('licenses');
    if(!area.childNodes.length){
      for(const part of $('credits').textContent.split(/(\[[^\]]+\]\([^)]+\))/g)){
        const match=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if(!match)area.append(part);
        else if(!match[2].startsWith('https://'))area.append(match[1]);
        else{
          const a=document.createElement('a');
          a.textContent=match[1];a.href=match[2];a.rel='noopener noreferrer';a.target='_blank';
          area.append(a);
        }
      }
    }
    show('attribution');
  };
  $('dismiss').onclick=()=>show('settings');
  for(const id of Object.keys(prefs)){
    const input=$(id);
    if(id==='counter')input.checked=prefs[id];else input.value=prefs[id];
    input.oninput=()=>{
      prefs[id]=id==='counter'?input.checked:id==='quality'?input.value:Number(input.value);
      if(id==='quality')resized();
      if(id==='volume')_muted=false;
      saved.set('options',prefs);
    };
  }
}
