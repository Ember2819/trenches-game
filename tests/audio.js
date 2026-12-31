// Run with node tests/audio.js and the Python Playwright setup from check.py.
// Exercise the real mixer, decoder and collision queries without starting WebGL.
const {readFileSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const {resolve}=require('node:path');
const read=(file,encoding='utf8')=>readFileSync(resolve(__dirname,'..',file),encoding);
const source=file=>read('src/'+file).replace(/\/\*@@include\((.*?)\)\*\//g,(_,name)=>source(name));
const audio=source('audio.js').replace(/@@asset\((.*?)\)/g,(_,file)=>read('assets/'+file,'base64'));
const frame=read('src/frame.html');
const game=read('src/game.js');
const loadout=read('src/loadout.js');
const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
const js=[
  read('assets/three.min.js'),between(source('modelData.js'),'function unpackCharacterBytes','const actorDetail'),
  source('path.js'),source('radio.js'),source('movement.js'),source('map.js'),
  source('breakables.js'),source('doors.js'),source('ashPlan.js'),source('ejected.js'),
  game.slice(game.indexOf('function agentStep('),game.indexOf('function updateAgent(')),
  frame.slice(frame.indexOf('function sound('),frame.indexOf('const $ = id')),
  `let _audio=null,_muted=false,state='playing',score=35,downTime=-1,landing=0,evacuation=0,level=0,plan;
   let ashline=false,mode=0,theatre=0;
   const DISTRICT=0,METRO=3,RIG=4,PASS=5;
   const convoyRun={hit:3.6,stop:4.82,release:5.23},battle={stage:0,convoy:{wave:0,eta:54}};
   const atSea=()=>false,isRig=()=>theatre===RIG,inMetro=()=>theatre===METRO,onPass=()=>theatre===PASS,inArena=()=>isRig()||inMetro()||onPass();
   const coast={flying:()=>false,secure:false},fpv={radio:{mix(){}}};
   const sidearms=[{},{},{},{},{wheel:true}];
   const primarySpec=p=>({rack:[,,,.3,.4,.42,,1.02][p.primary]});
   ${between(loadout,'const SPENT=','// The contacts of a')}
   const ALONE=5,nerves={pulse:()=>0};
   const isVersus=()=>false,isAshline=()=>ashline,ashSurface=(x,z)=>z>1?'gravel':x>1?'timber':x< -1?'water':'mud';
   const allies=[],civilians=[],order=false,lan={observing:()=>false};
   let remaining=0,rescued=0,elapsed=10,report;
   const postReport=()=>report;
   const prefs={volume:1},afterDark={value:0},shotFX={muzzle(){},disperse(){}},bird={root:{position:{x:-3,z:-1,y:0}}};
   let player={x:0,y:0,z:0,yaw:0,crouch:0,ads:0,phase:0,vy:0,ground:true,hp:100,weapon:0};
   // The map builder needs an image source, but collision uses no pixels.
   const mapAtlas=document.createElement('canvas'),streetPlate=mapAtlas,roomArt=mapAtlas;
   const scene=new THREE.Scene(),lamp={shader:'',bind(){}},burstLight={},STEP=1/120;
   const map=createMap(scene),breakables=createBreakables(scene),wardDoors=createWardDoors(),plans=map.floors.map(floorPlan);
   const weather={plant(){}},fieldEffects={foot(){}};
   let seed=83;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   function random(){throw Error('Sound consumed simulation randomness')}`,
  source('bodycam.js'),source('roost.js'),audio,
  'const clinicAudio=(()=>{'+source('clinicFlight.js')+'\nreturn {blastTime,blastSound}})();',
  'window.checkAudio='+checkAudio.toString()
].join('\n');
const result=spawnSync('python',['-c',`
import shutil,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    chrome=shutil.which('google-chrome-stable') or shutil.which('chromium')
    browser=pw.chromium.launch(executable_path=chrome,args=['--disable-gpu','--disable-webgl','--mute-audio'])
    page=browser.new_page()
    page.on('pageerror',lambda error:print(error,file=sys.stderr))
    page.add_script_tag(content=sys.stdin.read())
    page.wait_for_function('()=>!!bank.canyon',timeout=10000)
    print(page.evaluate('checkAudio()'))
    browser.close()
`],{input:js,stdio:['pipe','inherit','inherit']});
if(result.error)throw result.error;
process.exitCode=result.status??1;

async function checkAudio(){
  const assert=(ok,message)=>{if(!ok)throw Error(message)};
  for(const key of Object.keys(clips))assert(bank[key],'Decode failed for '+key);
  const rate=48000,events=new Map();
  prepareAudio();mixAudio();releaseTie();gearSwitch(true,true);
  assert(!master,'Audio opened before deployment');
  _audio=new OfflineAudioContext(2,rate*307,rate);
  // Dust Veil has dry floors. A boot strikes and is done, where water goes
  // on hissing as it closes in behind the heel. Compare the treble a third
  // of a second later with the treble of the strike itself.
  function wash(name){
    const x=bank[name].getChannelData(0),hz=bank[name].sampleRate;
    const power=(from,to)=>{
      let sum=0;const a=Math.round(from*hz),b=Math.round(to*hz);
      for(let i=a+2;i<b;i++)sum+=(x[i]-2*x[i-1]+x[i-2])**2;
      return sum/(b-a);
    };
    return 10*Math.log10(power(.2,.42)/power(0,.08));
  }
  const mean=key=>[0,1,2,3,4,5].reduce((n,k)=>n+wash(key+k)/6,0);
  const wet=mean('water');
  for(const key of ['hard','tile','roomStep','stairStep'])for(let k=0;k<6;k++)
    assert(wash(key+k)<-20&&mean(key)<wet-18,'Wet step indoors '+key+k+' '+wash(key+k).toFixed(1)+' / water '+wet.toFixed(1));
  // Suspend at render quantum boundaries for deterministic control timing.
  function at(time,fn){
    const quantum=Math.floor(time*rate/128);
    if(!events.has(quantum))events.set(quantum,[]);
    events.get(quantum).push(fn);
  }
  const floor=h=>floorPlan({bounds:[-3,3,-3,3],walls:h?[{x:.75,z:0,w:.24,d:10,h}]:[]});
  const open=floor(0),cover=floor(1.66),wall=floor(3.5);
  const bot=(x,variant=0)=>discharge({x,y:0,z:0,crouch:0,kind:'enemy',variant});
  plan=open;
  prepareAudio();
  at(.1,()=>discharge(player));
  at(1.6,()=>{player.weapon=1;discharge(player)});
  at(3.1,()=>{player.weapon=0;player.z=22;discharge(player)});
  [2,-2,2,2,18].forEach((x,i)=>at(4.6+1.5*i,()=>{
    player.z=0;plan=i===2?cover:i===3?wall:open;
    seed=83;bot(x);
  }));
  ['glass','metal','ceramic','plastic'].forEach((name,i)=>at(12.1+i,()=>propImpact(name,{x:1,y:1,z:-1})));
  at(16.1,()=>{player.land=.09;boot()}); // Residual camera lag only.
  at(16.7,()=>{player.stair=true;boot()});
  at(17.3,()=>{player.land=0;player.landImpulse=.09;boot(1.2);player.landImpulse=0});
  at(17.9,()=>strapSound());
  at(18.22,()=>play('foley',.33,.97,.38,.24,.47));
  at(18.55,()=>{player.stair=false;player.vy=0;transmit('start',true)});
  for(let i=0;i<68;i++)at(18.5+i/16,mixAudio);
  for(let i=0;i<32;i++){
    at(18.6+.09*i,()=>{
      discharge(player);bot(-2,i%4);bot(1.5,(i+1)%4);
      if(i%3===0)flyby(.55,.83);
    });
    at(18.64+.09*i,()=>strikeAudio(1,1,-3,false,i%2));
  }
  at(21.65,()=>{level=4;landing=1;evacuation=.8});
  at(22.1,()=>{evacuation=1.3});
  // Isolate close movement from the city and helicopter after the combat mix.
  const ledge={h:1.16};
  let priorSeed;
  at(23,()=>{
    for(const key of Object.keys(beds)){
      beds[key].src.stop();delete beds[key];
    }
    priorSeed=seed;level=evacuation=score=0;
  });
  function move(start,ticks,step){
    for(let i=0;i<ticks;i++)at(start+i/10,()=>{
      step(i);
      if(state==='playing')score+=.1;
      mixAudio();
    });
  }
  move(23,30,()=>{}); // Pushing into a wall.
  move(26,10,()=>{});
  move(27,30,()=>{player.z-=.308});
  move(30,10,()=>{});
  move(31,10,i=>{player.crouch=i===2?0:1}); // Briefly toggle again.
  move(32,6,()=>{player.mantle=ledge;player.y+=ledge.h/6});
  move(32.6,4,()=>{player.mantle=null});
  at(32.7,releaseTie);
  move(33,6,i=>{_muted=true;player.crouch=i%2;releaseTie()});
  move(33.6,6,i=>{_muted=false;state='paused';player.crouch=i%2});
  move(34.2,8,()=>{state='playing';player.crouch=0;player.z-=.308});
  move(35,10,i=>{
    if(!i){deathAudio(-1);score=0;player={...player,y:0,z:0}}
  });
  move(36,12,()=>{player.stair=true;player.y+=1.91/12});
  move(37.2,13,i=>{if(i===5){player.y-=3.82;level++}});
  move(38.5,12,()=>{player.y+=1.91/12});
  move(39.7,12,()=>{player.stair=false});
  const toggles=[41.1,41.6,42.1,42.6];
  toggles.forEach((t,i)=>at(t,()=>gearSwitch(i<2,i%2===0)));
  at(43.1,()=>{
    _muted=true;gearSwitch(true,true);_muted=false;
    prefs.volume=0;gearSwitch(false,true);prefs.volume=1;
    state='paused';gearSwitch(true,true);state='playing';
    downTime=.4;gearSwitch(false,false);downTime=-1;
    evacuation=.1;gearSwitch(true,true);evacuation=0;
  });
  at(44,()=>{for(let i=0;i<12;i++)gearSwitch(true,i%2===1)});
  at(44.5,()=>{
    gearSwitch(true,true);gearSwitch(false,true);
    play('canyon',.45,1,0,undefined,0,.12); // Return due after restart.
  });
  at(44.53,()=>deathAudio(-1)); // Cancel both before the second contacts.

  // Identical city phase and path in each condition. A half turn at an
  // east window reverses the direct sound, then a side step hides it.
  for(const night of [0,1]){
    move(45+8*night,80,i=>{
      if(!i){
        deathAudio(-1);score=0;afterDark.value=night;
        beds.ambience?.src.stop();delete beds.ambience;startBed('ambience');
      }
      level=i<30?0:1;plan=plans[level];
      player.x=i<30?0:13;player.y=0;player.z=i<30?22:i<60?0:2.4;
      player.yaw=i<45?0:Math.PI;
    });
  }
  // Remove the shared city bed so even low-level tails are observable.
  at(61,()=>{
    beds.ambience.src.stop();delete beds.ambience;
    level=0;plan=plans[level];
    player.x=0;player.z=10.35;score=nextDetail;mixAudio();
    assert([bank.arc0,bank.arc1].includes(districtSound?.buffer),'Missing damaged tube');
  });
  at(61.6,()=>{state='paused';mixAudio()});
  at(62.5,()=>{
    state='playing';player.z=22;score=nextDetail;mixAudio();
    assert([bank.settling0,bank.settling1].includes(districtSound?.buffer),'Missing exterior debris');
  });
  at(62.7,()=>{deathAudio(-1);afterDark.value=0;mixAudio()});
  at(63.4,()=>{afterDark.value=1;score=0;mixAudio()});
  at(63.8,()=>{deathAudio(0);downTime=0;mixAudio()});
  at(63.9,()=>{downTime=-1;deathAudio(-1);afterDark.value=0;mixAudio()});
  at(65,()=>{
    assert(seed===priorSeed,'Movement or ambience consumed global randomness');
    listen(1,13,1.7);
    const edge=listenRoom().air;
    assert(edge>.05&&edge<.4,'Partial view past window frame');
    for(let i=0;i<4;i++){
      const w=map.floors[i].up,x=w.x+.86*w.side,z=w.dir*12;
      listen(i,x,z);
      const path=soundPath(w.x,player.y+.29,z),pan=path.pan;
      listen(i+1,x,z);
      placeSound(path,x,earHeight(),z,1,0);
      assert(Math.abs(pan)>.3&&Math.abs(path.pan-pan)<1e-5,'Sound jumped at the landing on '+i);
    }
  });

  // Compare identical takes at walkable points in the shipped building.
  // Each sample is isolated from the preceding reflection and compressor.
  let cursor=65.2;
  function listen(i,x,z,yaw=0){
    level=i;plan=plans[i];
    const y=floorY(x,z);
    assert(plan.fits(x,z,y,.245,1.72),'Listener in solid at '+[i,x,z]);
    Object.assign(player,{x,y,z,yaw,stair:!!wellAt(x,z),peekX:0,lean:0});
  }
  function sample(gun,i,x,z,X,Z,yaw=0,lean=0){
    const t=cursor;
    cursor+=gun?1.6:.72;
    at(t,()=>{
      listen(i,x,z,yaw);
      player.lean=lean;player.peekX=.48*lean;
      mixAudio();seed=83;
      const y=floorY(X,Z);
      assert(plan.fits(X,Z,y,.245,1.72),'Source in solid at '+[i,X,Z]);
      if(gun)discharge({x:X,y,z:Z,crouch:0,kind:'enemy',variant:gun===2?2:0});
      else agentStep({x:X,y,z:Z,stair:!!wellAt(X,Z)},1);
    });
    return t;
  }
  const probes=[false,true].map(gun=>({
    // Along a line parallel to the medical wing partition. The first two
    // points straddle the frame, then move beyond the adjacent opening.
    door:[.58,.68,1.4,2.5].map(z=>sample(gun,1,2.4,z,5.6,z)),
    desk:[-1.5,1.55,.5].map(x=>sample(gun,0,x,7.8,x,2.6)),
    front:sample(gun,1,2.4,-.5,5.6,-.5,-Math.PI/2),
    back:sample(gun,1,2.4,-.5,5.6,-.5,Math.PI/2),
    lean:sample(gun,4,0,0,.31,-.7,0,1),
    // Both ends look at the other end of the open top flight. Compare
    // with the adjacent return flight and the slab above the closed door.
    below:sample(gun,1,7.28,-9.17,7.28,-11.66),
    above:sample(gun,1,7.28,-11.66,7.28,-9.17,Math.PI),
    spine:sample(gun,1,7.28,-9.17,9,-9.17),
    deck:sample(gun,1,9,-10.6,9,-8.1,Math.PI)
  }));
  const feet=[.05,1.1,4,9.8,10.1].map(d=>sample(false,4,-7,1,-7+d,1));
  const falls=[1.1,9.8].map(d=>{
    const t=cursor;
    cursor+=.72;
    at(t,()=>{
      listen(4,-7,1);mixAudio();seed=83;
      const a={x:player.x+d,y:0,z:1,hp:0,kind:'enemy'};
      boot(.52,stereo(a),a);
    });
    return t;
  });
  const turn=sample(2,1,2.4,.68,5.6,.68);
  at(turn+.16,()=>{
    assert(worldVoices.length===2,'Shotgun lost its pump just past the door frame');
    player.yaw=Math.PI;mixAudio();
  });
  const crowd=cursor;
  at(crowd,()=>{
    listen(4,-7,1);mixAudio();
    for(let i=0;i<48;i++)agentStep({x:2,y:0,z:1},.32);
    assert(worldVoices.length===32,'Distant contacts took nearby voices');
    for(let i=0;i<16;i++)agentStep({x:-6,y:0,z:1},.32);
    assert(worldVoices.length===36,'Crowd masked nearby gunfire');
    for(const variant of [2,1,1])discharge({x:-4,y:0,z:1,crouch:0,kind:'enemy',variant});
    assert(worldVoices.length===40,'Unbounded pile-up of positional voices');
  });
  at(crowd+.12,()=>{deathAudio(-1);assert(!worldVoices.length,'Stale bearings on reset')});
  const roof=[];
  for(const night of [0,1])for(const x of [9,7.28]){
    const t=crowd+.8+roof.length*1.8;
    roof.push(t);
    at(t,()=>{
      deathAudio(-1);score=0;afterDark.value=night;
      listen(4,x,9.15);
      for(const key of ['ambience','rotor']){
        beds[key]?.src.stop();delete beds[key];startBed(key);
      }
      mixAudio();
    });
  }
  // At the apartment window the city is on the right. Can the listener
  // still place a nearby step on the left with the full ambient mix?
  const windowSteps=[];
  for(const night of [0,1]){
    const t=roof.at(-1)+1.8+night*4;
    move(t,38,i=>{
      if(i)return;
      deathAudio(-1);score=0;afterDark.value=night;
      listen(3,13,0);
      beds.ambience.src.stop();delete beds.ambience;startBed('ambience');
    });
    for(let i=0;i<5;i++){
      const plant=t+.58+.6*i;
      windowSteps.push(plant);
      at(plant,()=>{
        seed=(i+4)%5*515; // Choose each of the five recordings in turn.
        agentStep({x:11,y:0,z:0},1);
      });
    }
  }
  assert(windowSteps.at(-1)+.5<_audio.length/rate,'Audio test ran out of render time');
  at(122,()=>{
    deathAudio(-1);
    for(const k of Object.keys(beds)){beds[k].src.stop();delete beds[k]}
    listen(4,0,0);plan=open;
  });
  at(122.4,()=>hingeSound(-1,0,.75,false));
  at(123.2,()=>hingeSound(1,0,1,true));
  at(124.1,()=>hingeSound(0,15,1,true));
  at(124.6,()=>{
    // Face the two jambs in turn. A shallow obstruction and a deeper
    // one used to give exactly the same gain, bearing and cutoff.
    function edge(z){
      listen(1,2.4,z,-Math.PI/2);
      return soundPath(5.6,1.42,z);
    }
    const left=edge(.68),right=edge(-1.7);
    assert(left.pan<-.05&&right.pan>.05,'Wrong side of the opening');
    assert(left.wall<edge(.88).wall&&right.wall<edge(-1.9).wall,'Indistinct jamb depth');
  });
  // The earlier jamb probes isolate the static partition. Now fit the
  // actual swinging leaves, including the bullet-transparent observation pane.
  at(125,()=>{
    afterDark.value=0;listen(1,3,-.51);wardDoors.reset(1);mixAudio();
    const d=wardDoors.leaves[0],z=d.z+.72*d.w;
    player.z=z;
    seed=83;
    wardDoors.push({x:3.69,z},3.74,z,.266);
    assert(worldVoices.length===1,'Missing shoulder contact');
    assert(!worldVoices[0].path.wall,'Door muffled its own hinge');
  });
  at(125.8,()=>{
    wardDoors.reset(1);
    const d=wardDoors.leaves[0],z=d.z+.72*d.w;
    listen(1,5,z);mixAudio();seed=83;
    hingeSound(d.x,z,1,false);
    assert(!worldVoices[0].path.wall,'Door muffled the opposite face');
  });
  at(127.4,()=>{
    mixAudio();breakables.reset(1);
    const [a,b]=wardDoors.leaves,side=listenRoom().side;
    breakables.hit({x:player.x,y:1.48,z:player.z,dx:1,dy:0,dz:0},2);
    assert(a.pane.broken&&!b.pane.broken,'Wrong window broke');
    assert(worldVoices.length===1&&!worldVoices[0].path.wall,'Muffled glass contact');
    assert(listenRoom().side<side-.07,'Stationary return ignored broken pane');
  });
  for(const [i,t] of [126.6,128.2,129.8].entries())at(t,()=>{
    const [a,b]=wardDoors.leaves,z=a.z+.54*a.w;
    listen(1,2.4,z);mixAudio();seed=83;
    if(i===0){
      assert(plan.trace(player.x,1.48,z,3.2,-.06,0,1)===1,'Misaligned window test');
      assert(soundPath(5.6,1.42,z).wall>.6,'Intact window passed a clear report');
      assert(soundPath(5.6,.29,z).wall>.6,'Step bent through intact window');
      assert(listenRoom().side>.07,'Intact glass missing from early return');
    }else if(i===2){
      wardDoors.reset(1);player.z=-.51;
      const closed=listenRoom().side;
      assert(soundPath(5.6,1.42,-.51).wall>.6,'Shortcut through adjacent glass');
      a.omega=b.omega=6.2;
      let last=1,offset=1;
      for(let j=0;j<40;j++){
        wardDoors.step(STEP);
        const {wall}=soundPath(5.6,.29,-.51);
        assert(wall<=last+.001&&last-wall<.2,'Door seam jumped open at tick '+j+' / '+wall);
        last=wall;
        player.z=-.31;
        const shot=soundPath(5.6,1.42,player.z);
        assert(Math.abs(shot.wall-offset)<.22,'Unstable oblique door path at tick '+j);
        offset=shot.wall;
        player.z=b.z+.028;
        assert(soundPath(5.6,1.42,player.z).wall>.6,'Leak between pivot and jamb');
        player.z=-.51;
      }
      assert(last===0&&offset===0&&listenRoom().side<closed-.07,'Stationary return ignored door swing');
      player.z=z;
    }
    discharge({x:5.6,y:0,z,crouch:0,kind:'enemy',variant:0});
  });
  // A swinging leaf masks the north window for a stationary listener.
  // Read the actual bed controls across the transition, including the slew.
  at(131.2,()=>{
    wardDoors.reset(1);listen(1,-3.2,-9,Math.PI/2);
    startBed('ambience');mixAudio();
  });
  at(131.8,()=>{
    assert(beds.ambience.cutoff.value>910&&beds.ambience.pan.value>.16,'Missing north window');
    wardDoors.leaves[2].omega=-5.9;
    for(let j=0;j<12;j++)wardDoors.step(STEP);
    mixAudio();
  });
  at(131.86,()=>{
    const {cutoff,pan}=beds.ambience;
    assert(cutoff.value>630&&cutoff.value<850&&pan.value>.06&&pan.value<.14,'Abrupt window filter or pan');
  });
  at(132.5,()=>{
    const {cutoff,pan}=beds.ambience;
    assert(cutoff.value<470&&Math.abs(pan.value)<.01,'Street leaked through swung door');
  });
  const lead={active:true,hp:100,x:1.48,y:0,z:-.5,crouch:0,reload:-1,origin:{}};
  const teacher={...lead,x:-3.3,bound:true,origin:{}};
  const voices=()=>{
    fieldVoices.mix(_audio.currentTime,true);updateBearings(_audio.currentTime);
    return worldVoices.filter(v=>v.path.speaker);
  };
  at(133,()=>{
    deathAudio(-1);
    for(const k of Object.keys(beds)){beds[k].src.stop();delete beds[k]}
    listen(0,0,0);plan=open;allies.push(lead);
    fieldVoices.mark();fieldVoices.mark();
    assert(voices().length===1,'Duplicated movement call');
  });
  at(133.28,()=>{lead.x=-1.48;voices()});
  at(134.5,()=>{report='past';assert(!voices().length,'Asked for room on first stop')});
  at(134.85,()=>{report=null;voices()});
  at(135,()=>{report='past';voices()});
  at(135.65,()=>assert(voices().length===1,'No call for room after prolonged obstruction'));
  at(137.9,()=>{lead.hp=0;fieldVoices.mark();assert(!voices().length,'Dead lead answered')});
  at(139,()=>{lead.hp=100;lead.reload=.04;assert(voices().length===1,'Missing reload call')});
  at(139.35,()=>{lead.reload=.24;lead.origin={};voices()});
  at(140.15,()=>{
    level=3;civilians.push(teacher);remaining=1;
    assert(!voices().length,'Civilian called under fire');
  });
  at(140.4,()=>{remaining=0;assert(voices()[0]?.path.speaker===teacher,'Missing ward call')});
  at(142.95,()=>assert(!voices().length,'Repeated ward call'));
  at(143,()=>{
    teacher.bound=false;teacher.riseTime=.45;rescued=1;
    assert(voices()[0]?.path.speaker===teacher,'Missing release reply');
  });
  const jaw=[];
  for(let i=0;i<85;i++)at(143+.02*i,()=>{
    fieldVoices.syllable(_audio.currentTime);
    jaw.push(teacher.speech);
  });
  at(144.95,()=>{
    voices();
    assert(jaw.every(v=>v>=0&&v<=1)&&!teacher.speech,'Stuck jaw');
    assert(Math.max(...jaw.slice(6,19))>.45&&Math.max(...jaw.slice(24,40))<.04&&
      Math.max(...jaw.slice(44,72))>.7,'Unvoiced pause or vowel timing lost');
  });
  at(145.5,()=>{teacher.x=7;rescued=2;voices()});
  at(146.85,()=>assert(voices()[0]?.path.speaker===teacher,'Silent separated passenger'));
  at(147.2,()=>{
    fieldVoices.syllable(_audio.currentTime);
    assert(teacher.speech>.05,'Missed spoken warning');
    transmit('secure',true);
    assert(!teacher.speech,'Speaking after interruption');
    assert(!fieldVoices.busy(_audio.currentTime+.2),'Routine call overrode priority radio');
  });
  // Compare identical onsets on a fresh bus and after a moving, filtered
  // source. The flyby starts at a quantum that rounds just above a sample.
  let channel;
  const pass=()=>play('pass0',.08,1,0,.1,.72,0,12500,-.34);
  const contact=yaw=>{
    player.yaw=yaw;
    play('pass0',.12,1,0,.1,soundPath(.35,1.49,.2),.017,1000);
    player.yaw+=1.15;updateBearings(_audio.currentTime);
    return worldVoices.at(-1);
  };
  at(151.008,()=>{deathAudio(-1);plan=open;pass()});
  at(151.4,()=>{channel=contact(0)});
  at(151.8,()=>{
    const next=contact(3);
    assert(next.pan===channel.pan&&next.tone===channel.tone,'Finished spatial channel was not reused');
  });
  at(152.008,pass);
  at(152.8,()=>{deathAudio(-1);contact(3)});

  // At the crossing in the north, at the mouth of the entry trench and under
  // the roof of the bunker. Use real collision, without building its meshes.
  const dug=ashPlan().floor,forest=floorPlan(dug);
  function woods(x,z){
    ashline=true;theatre=1;level=0;plan=forest;map.floors[0]=dug;
    Object.assign(player,{x,y:0,z,yaw:0,peekX:0,lean:0,crouch:0,stair:false,weapon:0,primary:0});
    assert(plan.fits(x,z,0,.245,1.72),'Ashline listener in cover at '+[x,z]);
  }
  at(154,()=>{
    deathAudio(-1);allies.length=civilians.length=0;
    woods(1.5,9.5);const crossing=listenRoom().air;assert(crossing>.3,'Sheltered crossing');
    woods(0,16);assert(listenRoom().air<.24&&listenRoom().air<crossing-.1,'Exposed entry trench');
    const bank=forest.boxes.find(b=>!b.y&&b.h>1&&Math.min(b.r-b.l,b.b-b.f)>1);
    assert(ashImpact((bank.l+bank.r)/2,1,(bank.f+bank.b)/2)==='clod','Hollow bank impact');
    woods(1,0);assert(listenRoom().woods&&forest.trace(1,1.6,0,0,1,0,1)<1,'Bunker roof missed');
    assert(ashImpact(player.x,2.2,player.z)==='splinter','Muffled timber impact');
  });
  const fireTimes=[154.2,156,157.8,159.6,161.4];
  fireTimes.forEach((t,i)=>at(t,()=>{
    if(i===4)woods(0,16);else woods(1.5,9.5);
    seed=83;lastReport=-1;
    player.primary=[0,1,2,1,0][i];player.weapon=+(i===3);player.secondary=+(i===1||i===2);
    discharge(player);
  }));
  const remote=[163.4,165.2,167,168.8,170.6];
  remote.forEach((t,i)=>at(t,()=>{
    woods(0,0);plan=i===2?cover:i===3?wall:open;seed=83;
    updateBearings(_audio.currentTime);
    discharge({human:true,kind:'ally',x:i===4?15:2,y:0,z:0,primary:i?2:1});
    assert(worldVoices.length===1&&worldVoices[0].path.gun,'Remote action escaped the muzzle channel');
  }));
  at(170.61,()=>{player.yaw=Math.PI;updateBearings(_audio.currentTime)});
  at(172.14,()=>{player.primary=1;clack(0)});
  at(172.48,()=>{player.primary=2;clack(0)});
  const terrain=[173,173.6,174.2,174.8,175.4,176];
  terrain.forEach((t,i)=>at(t,()=>{
    const [x,z]=[[0,0],[-2,0],[2,0],[0,2],[-2,0],[2,0]][i];
    woods(0,0);plan=open;seed=83;lastBoot=-1;
    if(i<4){player.x=x;player.z=z;boot()}
    else agentStep({x,y:0,z},1);
  }));
  for(const [i,x] of [-2,0,2].entries())at(176.7+i*.55,()=>strikeAudio(x,0,0,false,false));
  for(const [i,primary] of [1,2].entries()){
    const start=178.4+1.1*i;
    at(start,()=>reloadSounds(1.551,1.54,false,true,primary));
    at(start+.46,()=>reloadSounds(2.051,2.04,false,true,primary));
  }
  at(180.7,()=>reloadSounds(2.051,2.04,false,false,1));
  at(181.2,()=>reloadSounds(3.30,3.29,true,true,2));
  at(181.7,()=>reloadSounds(3.80,3.79,true,true,2));
  for(let i=0;i<32;i++)at(182.4+i*.068,()=>{
    player.primary=1;discharge(player);
  });
  for(let i=0;i<20;i++)at(185+i*.24,()=>{
    player.primary=2;discharge(player);bot(1.5,i%4);bot(-2,(i+1)%4);
    updateBearings(_audio.currentTime);
  });
  // Match the phase of the wind between deployments. Rounds can change
  // map while the previous loop is still active, including after death.
  let ambientSeed;
  for(const night of [0,1]){
    const start=191+5*night;
    move(start,49,i=>{
      if(!i){
        deathAudio(-1);score=0;afterDark.value=night;
        if(!night){startBed('ambience');ambientSeed=seed}
        else{beds.canopy.src.stop();delete beds.canopy}
      }
      if(i<20)woods(1.5,9.5);else woods(0,16);
      if(i===32){score=nextDetail;radioUntil=_audio.currentTime+.22}
      if(i===34)assert(!districtSound,'Woodland event talked over the radio');
      if(i===37){
        assert([bank.roll,bank.drip,night?bank.limb:bank.rook].includes(districtSound?.buffer),'Missing woodland event');
        assert(!beds.generator&&!beds.ambience,'District leaked onto Ashline');
      }
      if(i===39)state='paused';
      if(i===47)state='playing';
    });
    at(start+1.68,()=>{
      assert(seed===ambientSeed,'Woodland ambience consumed global randomness');
      seed=83;
      agentStep({x:-.5,y:0,z:9.5},1);
      ambientSeed=seed;
    });
  }
  at(201.1,()=>{
    assert(seed===ambientSeed,'Woodland ambience consumed global randomness');
    _muted=true;mixAudio();
  });
  at(202,()=>{
    _muted=false;deathAudio(-1);ashline=false;theatre=DISTRICT;listen(0,0,22);score=0;mixAudio();
    assert(!beds.canopy&&beds.ambience&&beds.generator,'District failed to return');
  });
  at(202.8,()=>{
    woods(1.5,9.5);mixAudio();
    assert(beds.canopy&&!beds.generator&&!beds.ambience,'City loops survived deployment');
  });
  at(203.7,()=>{score=nextDetail;mixAudio()});
  at(203.8,()=>{deathAudio(-1);downTime=0;mixAudio()});
  at(204.8,()=>{
    deathAudio(-1);downTime=-1;
    beds.canopy.src.stop();delete beds.canopy;
  });

  // Compare the same shot in the clearing, on lock-back, inside the
  // trench and in a room. Watch a teammate from a different position.
  const eagle=[205,206.8,208.6,210.4,212.2],watch={human:true,kind:'ally',weapon:1,secondary:1,
    x:1.5,y:0,z:9.5,yaw:0,crouch:0,rounds:0};
  eagle.forEach((t,i)=>at(t,()=>{
    if(i===2||i===4)woods(0,16);
    else if(i===3){ashline=false;theatre=DISTRICT;listen(1,2.4,-.5)}
    else woods(1.5,9.5);
    seed=83;lastReport=-1;
    if(i===4){
      allies.push(watch);lan.watching=true;lan.observing=a=>a===watch;
      player.weapon=player.secondary=0;
      discharge(watch);
      assert(!worldVoices.length&&listenRoom().air>.3,'Watched gun used the downed listener');
    }else{
      Object.assign(player,{weapon:1,secondary:1,primary:2,mag:i===1?0:3});
      discharge(player);
    }
  }));
  const distant=[214,215.8,217.6];
  distant.forEach((t,i)=>at(t,()=>{
    woods(0,0);plan=i===1?wall:open;seed=83;
    watch.x=watch.z=0;watch.yaw=0;player.yaw=Math.PI;
    updateBearings(_audio.currentTime);
    discharge({...watch,x:i===2?15:2,rounds:3});
    assert(worldVoices.length===1&&worldVoices[0].path.gun,'Detached Eagle action');
  }));
  at(217.61,()=>{watch.yaw=Math.PI;updateBearings(_audio.currentTime)});
  at(219.2,()=>{
    lan.watching=false;lan.observing=()=>false;allies.length=0;
    player.weapon=player.secondary=1;player.yaw=0;
  });
  // Keep the cue times on the M17 clock just as the loadout does.
  // The first insertion misses, the second seats and releases the slide.
  const reloadAt=220.6;
  at(219.4,()=>pistolSounds(1.36,1.35,false,true,0));
  at(219.8,()=>pistolSounds(1.36,1.35,false,true,1));
  at(220.2,()=>pistolSounds(1.66,1.65,false,false,1));
  for(const s of [.304,1.12,1.15,1.355,1.654,2.28,2.515,2.615,2.814])
    at(reloadAt+1.2*s,()=>pistolSounds(s+.001,s-.001,true,true,1));
  // A full magazine overlapping nearby fire, including the last round.
  for(let i=0;i<7;i++)at(225+i*.32,()=>{
    updateBearings(_audio.currentTime);
    player.mag=6-i;discharge(player);bot(-2,i%4);bot(1.5,(i+1)%4);
  });
  at(229,()=>clack(0));
  at(229.4,()=>{player.mag=4;player.inspect=.713;clack(1,.39,1.36)});

  // Use the same clearing, pitch and room as the other primaries. A
  // distant Breaker must have just one source, even with an open path.
  const fieldShots=[230,231.9];
  for(const [i,t] of fieldShots.entries()){
    const primary=i+3;
    at(t,()=>{
      deathAudio(-1);woods(1.5,9.5);seed=83;lastReport=-1;
      Object.assign(player,{primary,mag:4,inspect:-1});discharge(player);
    });
    at(t+3.8,()=>{
      deathAudio(-1);woods(0,0);plan=open;
      discharge({human:true,kind:'ally',x:2,y:0,z:0,primary});
      assert(worldVoices.length===1&&worldVoices[0].path.gun,'Extra action or pellet voice '+primary);
    });
    // Explicit cues on a watched gun must ignore the local primary.
    const start=237.6+2*i;
    at(start,()=>{deathAudio(-1);player.primary=primary;player.mag=0;clack(0);player.primary=0});
    // The Jackal's magazine is pulled and the Breaker's is flicked out. Only
    // the Breaker's box is tapped home from empty, and both are racked.
    const off=primary===3?.43:.27,home=RACKS[primary][2]+1.75;
    for(const [offset,s,empty] of [[.16,off,true],[.4,1.55,true],[.66,3.3,true],[.9,3.51,primary===4],[1.16,home,false],[1.5,home,true]])
      at(start+offset,()=>reloadSounds(s+.001,s-.001,true,empty,primary));
  }
  // Advance a real ejection to its first floor contact in one audio
  // quantum. Only the brass should keep ringing after the plastic slap.
  const view=new THREE.PerspectiveCamera(),loose=new THREE.Scene(),debris=createEjected(loose,view,view);
  for(const [i,t] of [241.7,242.2].entries())at(t,()=>{
    woods(0,0);plan=open;player.x=2;player.vx=player.vy=player.vz=0;
    view.position.set(2,1.45,0);debris.clear();
    debris.eject(view,new THREE.Vector3(0,0,-.33),0,0,false,i+3);
    const mesh=loose.getObjectByName(i?'Spent shells':'Spent rifle cases');
    assert(mesh.count===1,'Wrong ejection pool '+i);
    for(let j=0;j<105;j++)debris.update(STEP);
    const m=new THREE.Matrix4();mesh.getMatrixAt(0,m);
    mesh.geometry.computeBoundingBox();
    const length=mesh.geometry.boundingBox.getSize(new THREE.Vector3()).z*new THREE.Vector3().setFromMatrixScale(m).z;
    assert(Math.abs(length-(i?.07:.039))<.0001&&m.elements[12]>3,'Case size or travel '+length);
  });
  // Overlap both full magazines at their actual firing rates.
  for(let i=0;i<30;i++)at(242.8+i*.098,()=>{
    if(!i){woods(1.5,9.5);player.primary=3}
    player.mag=29-i;discharge(player);
  });
  for(let i=0;i<8;i++)at(242.8+i*.376,()=>{
    updateBearings(_audio.currentTime);
    discharge({human:true,kind:'ally',x:2,y:0,z:-.8,primary:4,rounds:7-i});
  });
  // Play real decoded breaths on the chest animation clock. Keep other
  // foley still so running, the breathing control and launch remain isolated.
  at(248,()=>{
    woods(0,14);plan=open;deathAudio(-1);
    for(const k of Object.keys(beds)){beds[k].src.stop();delete beds[k]}
    Object.assign(player,{hp:100,y:0,ads:0,x:0,z:14,previousX:0,previousY:0,previousZ:14,
      ground:true,yaw:0,hit:0,shock:0});
    mountCamera(player);prefs.breathing=.82;
  });
  for(let i=0;i<150;i++)at(248.1+.1*i,()=>{
    player.mantle=i>=68?{hand:1}:null;player.previousZ=player.z+.05*(i>=68);
    if(i===120){prefs.breathing=0;respiration.stop()}
    score+=.1;breathe(player,.1);
  });
  at(264,()=>{
    const tree=createRoosts(new THREE.Group(),{shot:()=>1.19});
    plan={sees:()=>true};tree.release(0,score);
  });
  // The pack and dropped weapon have independent positions. Check
  // both the dry and wet versions without a gunshot masking them.
  for(let i=0;i<4;i++)at(267+1.4*i,()=>{
    const gun=!!(i%2);
    plan=open;ashline=i>=2;theatre=+ashline;level=0;
    Object.assign(player,{x:0,y:0,z:0,yaw:0,peekX:0,peekZ:0});
    landingSound(gun?2:-2,0,0,gun,.96);
  });
  at(273,()=>earthReport(5.2,1.41,-1.3));
  // Test the actual fade through the rig roof and both directions of
  // map changes. Use the mixer directly to isolate the continuous beds.
  const place=()=>placeBeds(_audio.currentTime,true,true);
  at(278,()=>{
    deathAudio(-1);ashline=false;theatre=RIG;level=0;plan=open;score=1;
    Object.assign(player,{x:3,y:0,z:6,yaw:0,crouch:0});
    map.floors[0]={exposure:(x,y,z)=>z>0?1:.04,storm:{start:8.7,lag:1.61,period:24.8}};
    place();
    assert(beds.squall&&!beds.generator&&!beds.ambience&&!beds.canopy,'Wrong offshore ambience');
    for(let k=0;k<6;k++)assert(bank['deckStep'+k],'Missing deck step '+k);
  });
  at(279.6,()=>{player.z=-5;place();assert(listenRoom().open===.04,'Roof failed to shelter listener')});
  at(281.1,()=>{score=10.38;player.z=1;place()});
  at(284.8,()=>{
    deathAudio(-1);theatre=METRO;score=1;place();
    assert(beds.vent&&!beds.squall&&!beds.generator&&!beds.ambience,'Weather in station');
    assert(listenRoom().open===0,'Outdoor echo in train');
  });
  at(286.4,()=>{score=15;place()});
  at(288,()=>{
    deathAudio(-1);theatre=PASS;score=0;place();
    assert(beds.diesel&&beds.passWind&&!beds.vent&&!beds.wreck,'Wrong convoy ambience');
    assert(bank.convoy?.duration>29.5,'Missing pilot dialogue');
  });
  at(288.3,()=>{score=.3;place();assert(comms?.buffer===bank.convoy,'No squad call')});
  at(291.61,()=>{score=3.61;place();assert(beds.wreck,'No wreck fire')});
  at(292.22,()=>{score=4.22;place()});
  at(293.52,()=>{score=5.52;place();assert(!beds.diesel,'Engine still running')});
  at(294.9,()=>{score=6.9;place()});
  at(297.52,()=>{battle.stage=3;score=19;place();assert(radioUntil>300,'Pilot missed the smoke')});
  at(299.2,()=>{
    deathAudio(-1);theatre=DISTRICT;score=1;place();
    assert(beds.ambience&&!beds.vent&&!beds.squall&&!beds.wreck&&!beds.passWind,'Arena sound leaked into street');
  });
  // The shatter and two deep reports have to carry over the helicopter.
  // Leave the rotors running through the tail, then measure both together.
  at(301,()=>{
    for(const cue of ['shell','concussion','glass0','glass1','cabMetal','treeline','clod1'])
      assert(bank[cue]?.duration>0,'Missing departure cue '+cue);
    level=4;plan=plans[4];landing=1;evacuation=clinicAudio.blastTime-1.5;
    score=130;startBed('rotor');place();assert(beds.rotor.active,'Missing rotor during departure');
  });
  for(const t of [.09,.4,.95,1.92,3.5])at(302.5+t,()=>{
    const previous=evacuation;
    evacuation=clinicAudio.blastTime+t;
    clinicAudio.blastSound(previous,evacuation);
  });
  const order=[...events.keys()].sort((a,b)=>a-b);
  const pauses=order.map(q=>_audio.suspend((128*q+.01)/rate));
  const render=_audio.startRendering();
  for(const [i,q] of order.entries()){
    await pauses[i];for(const fn of events.get(q))fn();_audio.resume();
  }
  const output=await render,L=output.getChannelData(0),R=output.getChannelData(1);
  for(const t of [151.008,151.8]){
    let error=0;
    for(const ear of [L,R])for(let i=Math.round(rate*t);i<rate*(t+.14);i++)
      error=Math.max(error,Math.abs(ear[i]-ear[i+rate]));
    assert(error<1e-5,'Stale automation or filter state at '+t+' / '+error);
  }
  function rms(start,duration,ear){
    const n=Math.round(duration*rate),from=Math.round(start*rate);
    let sum=0;
    for(let i=from;i<from+n;i++)sum+=ear?ear[i]**2:(L[i]**2+R[i]**2)/2;
    return Math.sqrt(sum/n);
  }
  const db=x=>20*Math.log10(x),levelAt=t=>db(rms(t,.6));
  const hinges=[122.4,123.2].map(t=>db(rms(t,.22)));
  assert(hinges.every(v=>v>-49&&v<-20)&&rms(124.1,.4)<.00001,'Door contact levels or range '+hinges);
  assert(rms(122.4,.17,L)>2*rms(122.4,.17,R)&&rms(123.2,.17,R)>2*rms(123.2,.17,L),'Hinge and stop bearing');
  const shots=[.1,1.6,3.1,4.6,6.1,7.6,9.1,10.6].map(levelAt);
  const [rifle,pistol,street,right,left,low,blocked,far]=shots;
  assert(rifle>pistol+1&&pistol>rifle-7,'Rifle and sidearm balance');
  assert(Math.abs(rifle-street)<2&&rms(3.55,.2)>rms(.55,.2)*1.6,'Street return');
  assert(rms(4.6,.12,R)>rms(4.6,.12,L)*2&&rms(6.1,.12,L)>rms(6.1,.12,R)*2,'Left/right bearing');
  assert(Math.abs(right-left)<2&&right>low+.5&&low>blocked+1&&far<right-4,'Distance and cover');
  for(const t of [12.1,13.1,14.1,15.1,16.1,16.7,17.3,17.9])assert(db(rms(t,.285))>-54,'Missing contact at '+t);
  assert(rms(16.1,.035)>rms(16.14,.035)&&levelAt(17.3)>levelAt(16.1)+3,'Heel onset and landing');
  assert(rms(18.22,.18)>.003,'Dropped magazine');
  assert(rms(22.4,.4)>.008,'Lift-off');
  const contacts=[30,31,32,32.7].map(t=>db(rms(t,.26)));
  const [brake,knee,grip,tie]=contacts;
  assert(contacts.every(v=>v>-48&&v<-28)&&Math.abs(brake-knee)<4&&grip>knee&&tie>knee+3,'Gear, grip and tie balance '+contacts);
  assert(rms(32.7,.035)>.003&&rms(32.74,.04)>rms(32.7,.035)&&rms(32.8,.05)>.001,'Rasp, cut and recoil');
  // A flight of stairs takes a breath to get over. A walk does not.
  const recovery=db(rms(40,.29));
  assert(recovery>-54&&recovery<knee-1&&rms(30.4,.29)<.00001,'Stair recovery '+[recovery,db(rms(30.4,.29))]);
  for(const [t,d] of [[23.2,6.7],[31.5,.48],[32.4,.29],[33,3],[37.3,1.1]]){
    assert(rms(t,d)<.00001,'Unexpected movement cue at '+t);
  }
  const gear=toggles.map(t=>db(rms(t,.24)));
  assert(gear.every(v=>v>-44&&v<-30)&&Math.min(...gear.slice(0,2))>Math.max(...gear.slice(2))+2,'Switch mix');
  assert(rms(41.18,.04)>rms(41.12,.04)*2&&rms(41.25,.05)>rms(41.75,.05)*3,'Latch and power-up');
  assert(rms(42.1,.025)>rms(42.15,.025)*1.6&&rms(42.6,.025)*1.6<rms(42.63,.025),'Reversed pressure switch');
  assert(Math.abs(db(rms(44,.24))-gear[0])<1,'Switch stacking');
  const city=[45,53].map(t=>{
    const window=t+3.7,turn=t+5.3,wall=t+7.25;
    assert(rms(window,.5,R)>2*rms(window,.5,L)&&rms(turn,.5,L)>2*rms(turn,.5,R),'Window bearing');
    assert(rms(window,.5)>1.35*rms(wall,.5)&&Math.abs(db(rms(wall,.5,R)/rms(wall,.5,L)))<.2,'Wall isolation');
    return [t+1.3,window,wall].map(levelAt);
  });
  assert(city[0][0]>city[1][0]+2&&city[1][0]>-46&&rms(53.6,.4,L)>rms(53.6,.4,R)*1.15,'Night street');
  assert(db(rms(61,.52))>-54&&db(rms(62.5,.17))>-55,'Silent district events');
  for(const [t,d] of [[43,.96],[44.6,.35],[62,.45],[62.78,.58],[64,.95]])
    assert(rms(t,d)<.00001,'Leaked audio at '+t);
  // Normalized first differences distinguish high-frequency loss from
  // simple attenuation, independent of the side favoured by the panner.
  function detail(t,d,ear){
    let delta=0;
    const start=Math.round(t*rate);
    for(let i=start;i<start+d*rate;i++)delta+=(ear[i]-ear[i-1])**2;
    return Math.sqrt(delta/(d*rate));
  }
  function brightness(t){
    return db(Math.hypot(detail(t,.19,L),detail(t,.19,R))/(Math.SQRT2*rms(t,.19)));
  }
  const balance=(t,d=.12)=>db(rms(t,d,R)/rms(t,d,L));
  const direct=t=>db(rms(t,.28));
  const spatial=probes.map(({door,desk,front,back,lean,below,above,spine,deck},gun)=>{
    const levels=door.map(direct),[clear,edge,corner,wall]=levels;
    assert(clear>edge+.45&&clear<edge+3.5&&edge>corner+1&&corner>wall+2,'Doorway transition');
    assert(balance(door[0])>balance(door[3])+3&&balance(door[3])>2,'Lost bearing through partition');
    const [aisle,counter,monitor]=desk.map(direct);
    assert((gun?Math.abs(aisle-counter)<1:aisle>counter+2)&&counter>monitor+1,'Reception desk and screen');
    assert(brightness(front)>brightness(back)+1.5&&balance(lean)<-1,'Rear shadow and lean');
    const vertical=[below,above,spine,deck].map(direct);
    assert(Math.abs(vertical[0]-vertical[1])<1&&brightness(above)>brightness(below)+(gun?.2:1.5),'Open stair flight');
    assert(Math.min(...vertical.slice(0,2))>Math.max(...vertical.slice(2))+5,'Stair spine and floor slab');
    return {source:gun?'gun':'foot',doorDb:levels.map(v=>v.toFixed(1)),stairsDb:vertical.map(v=>v.toFixed(1))};
  });
  const [near,step,mid,edge]=feet.map(direct),roofDb=roof.map(t=>direct(t+1.24));
  assert(near>step+2&&step>mid+4&&mid>edge+4&&edge>-61&&rms(feet[4],.5)<.00001,'NPC proximity and cull distance');
  assert(direct(falls[0])>direct(falls[1])+6,'Distant body contact sounded nearby');
  const bearing=[balance(feet[0]),balance(feet[1]),balance(turn),balance(turn+.31,.18)];
  assert(Math.abs(bearing[0])<1&&bearing[1]>6,'Foot directly under listener');
  assert(bearing[2]>6&&bearing[3]<-3,'Shotgun and delayed pump failed to follow turn');
  assert(rms(crowd,.1)>.001&&rms(crowd+.18,.55)<.00001,'Positional contacts leaked through restart');
  for(const i of [0,2])assert(roofDb[i]+5<roofDb[i+1],'Roof leaking into sealed lower flight');
  const windowLead=windowSteps.map(t=>db(detail(t+.01,.048,L)/detail(t+.01,.048,R)));
  assert(Math.min(...windowLead)>.5,'Nearby footfall masked by city at window');
  const swing=[125,125.8].map(t=>db(rms(t,.22)));
  assert(swing.every(v=>v>-42&&v<-20)&&balance(125)>6&&balance(125.8)<-6,'Door face mix '+swing);
  assert(balance(127.4)>6&&direct(127.4)>-50,'Glass broke on the wrong side or too quietly');
  const glazing=[126.6,128.2,129.8].map(direct);
  assert(glazing[0]<glazing[1]-2&&glazing[1]<glazing[2]-.3,'Intact, broken and open door '+glazing);
  const speech=[balance(133.1),balance(133.35),balance(135.85),balance(140.6),balance(146.96)];
  assert(speech[0]>6&&speech[1]<-6&&speech[2]<-6&&speech[3]<-6&&speech[4]>6,'Voice bearings '+speech);
  assert(rms(139.53,.4)<.00001,'Voice leaked across floor change');
  assert(db(rms(143,1.65))>-31&&db(rms(143,1.65))<-12,'Release reply level');
  const ashShots=fireTimes.map(levelAt),[m4,viper,kestrel,m17,traverse]=ashShots;
  assert(viper<m4-5&&viper>m4-13&&kestrel>m4+1&&kestrel<m4+5,'Primary balance '+ashShots);
  assert(Math.abs(m17-pistol)<1.5&&thump(156)<thump(154.2)-14,'Sidearm or suppressed muzzle');
  // The trees answer a shot from the bottom of a trench as well.
  for(const t of [154.76,161.96])assert(db(rms(t,.26))>levelAt(t-.56)-18,'Lost the forest at '+t);
  assert(Math.abs(traverse-m4)<1.5,'Trench mouth level');
  assert(rms(156.4,.65)<.00001&&rms(158.36,.28)>rms(154.76,.28),'Report decay');
  const [quiet,heavy,parapet,banked,turned]=remote.map(direct);
  assert(heavy>quiet+8&&heavy>parapet+1&&parapet>banked+3&&turned<heavy-3,'Network gun mix');
  assert(balance(remote[0])>9&&balance(remote[1])>9&&balance(remote[4])< -9,'Remote fire failed to turn');
  assert(brightness(remote[1])>brightness(remote[2])+2&&brightness(remote[2])>brightness(remote[3])+4,
    'Cover did not absorb the crack');
  assert(direct(172.14)> -48&&direct(172.48)>direct(172.14)+1,'Selector and dry trigger weight');
  const plants=terrain.map(direct);
  assert(plants.slice(0,4).every(v=>v> -39&&v< -28)&&plants.slice(4).every(v=>v> -45&&v< -35),'Woodland boots '+plants);
  assert(brightness(174.8)>brightness(173)+3&&rms(173.72,.12)>2*rms(174.32,.12),'Missing grit or water release');
  assert(balance(175.4)< -8&&balance(176)>8&&rms(175.52,.12)>2*rms(176.12,.12),'Remote step used listener terrain');
  assert(balance(176.7)< -8&&balance(177.8)>8&&brightness(176.7)>brightness(177.25)+2,'Water, mud and wood impacts');
  assert(direct(179.5)>direct(178.4)+2&&rms(180.09,.1)>rms(178.99,.1)*2,'Magazine weight and bolt travel');
  assert(rms(180.7,.36)<.00001&&direct(181.2)> -34&&direct(181.7)> -34,'Partial or retried reload');
  assert(db(rms(182.4,2.1))<db(rms(185,4.7))-3&&direct(184)> -26,'Sustained Viper burst');
  const winds=[192.2,197.2,193.6,198.6].map(direct);
  assert(winds.every(v=>v> -58&&v< -37)&&winds[0]>winds[1]+2&&winds[1]>winds[3]+2&&winds[0]>winds[2]+2,
    'Time of day or shelter lost in wind '+winds);
  for(const t of [192.68,197.68])assert(detail(t+.01,.06,L)>1.4*detail(t+.01,.06,R),'Wind masked nearby step');
  for(const t of [195.3,200.3,201.58,204.4])assert(rms(t,.23)<.00001,'Woodland audio leaked at '+t);
  // A 5 ms average isolates the low pressure wave from the muzzle crack.
  function thump(t){
    let sum=0,power=0;
    const n=rate*.005,start=Math.round(rate*t);
    for(let i=0;i<n*24;i++){
      sum+=L[start+i]-(i>=n?L[start+i-n]:0);
      power+=(sum/n)**2;
    }
    return db(Math.sqrt(power/(24*n)));
  }
  const eagleDb=eagle.map(levelAt),[blast,locked,ditch,room,watched]=eagleDb;
  assert(blast>m17+3&&Math.abs(blast-kestrel)<1.5&&thump(205)>thump(159.6)+7,'Eagle punch '+eagleDb);
  assert(detail(205.077,.03,L)>detail(206.877,.03,L)*1.55,'Eagle closed on an empty magazine');
  assert(Math.abs(locked-watched)<.12&&blast>locked-.1,'Watched Eagle lock-back '+eagleDb);
  assert(Math.abs(ditch-room)<2&&rms(205.58,.22)>3*rms(210.98,.22)&&
    rms(209.18,.22)>3*rms(210.98,.22),'Eagle woodland reflections');
  assert(balance(214)>9&&balance(217.6)<-9&&rms(217.6,.04)<1e-3,'Remote Eagle delay or bearing');
  assert(direct(214)>direct(215.8)+4&&brightness(214)>brightness(215.8)+5,'Eagle crossed cover unfiltered');
  const cue=s=>reloadAt+1.2*s;
  assert(direct(219.8)>direct(219.4)+4&&rms(220.2,.32)<1e-5,'Eagle magazine mass or partial reload');
  assert(direct(cue(.304))> -48&&rms(cue(1.12),.03)<1e-5&&direct(cue(1.15))> -43&&
    rms(cue(1.355),.51)<1e-5,'Eagle release or failed insertion');
  assert(rms(cue(2.28),.21)>.003&&direct(cue(2.515))> -34&&direct(cue(2.814))> -34,'Eagle retry or slide release');
  assert(rms(229,.04)>.009&&rms(229.06,.13)<1e-5,'Dry trigger ejected a magazine');
  assert(rms(229.425,.02)>rms(229.4,.02)*1.5,'Press check did not close the slide');
  const fieldDb=fieldShots.map(levelAt),[jackal,breaker]=fieldDb;
  assert(jackal>m4-.5&&jackal<kestrel&&breaker>jackal+1&&breaker<kestrel+3,'Field gun balance '+fieldDb);
  assert(thump(231.9)>thump(230)+1&&brightness(230)>brightness(231.9)+1,'Breaker bass and Jackal crack');
  for(const t of fieldShots)assert(balance(t+3.8)>9,'Lost field gun bearing');
  for(const t of [237.6,239.6]){
    assert(rms(t,.04)>.006&&rms(t+.06,.08)<1e-5&&rms(t+.21,.06)>.002,'Dry click or magazine catch '+t);
    const miss=rms(t+.4,.18),seat=rms(t+.66,.18);
    assert(miss>.004&&seat>1.3*miss&&rms(t+.9,.09)>.005,'Miss, latch or tap '+t);
    assert(rms(t+1.16,.31)<1e-5&&direct(t+1.5)> -35,'Partial or empty reload '+t);
  }
  assert(rms(241.7,.05)>.001&&rms(242.2,.05)>.001&&rms(241.8,.065)>.0005&&rms(242.3,.065)<1e-5,
    'Brass ring or plastic hull contact');
  assert(db(rms(242.8,2.9))> -22&&rms(245.64,.04)>.04,'Overlapping full magazines');
  const breathing=[db(rms(248.11,6.68)),db(rms(257,3)),db(rms(264,1.8))];
  assert(breathing[0]>-50&&breathing[0]<-40&&breathing[1]>breathing[0]+3&&breathing[1]<-31&&rms(261,1.98)<1e-5&&breathing[2]>-48,
    'Breathing, exertion, silence or birds '+breathing+' / muted '+rms(261,1.98));
  const landings=[267,268.4,269.8,271.2].map((time,i)=>{
    const level=db(rms(time,.52)),pan=balance(time,.52);
    assert(level>-48&&level< -17&&pan*(i%2?1:-1)>4,'Fall level or bearing '+[i,level,pan]);
    assert(rms(time+1.26,.1)<.0001,'Overlapping landing samples '+i);
    return level.toFixed(1);
  });
  const earth=[db(rms(273,.32)),db(rms(273.53,.7)),db(rms(274.33,.8))];
  assert(earth[0]>-28&&earth[0]<-10&&earth[0]>earth[1]&&earth[1]>earth[2]&&earth[2]>-70&&balance(273,.17)>5,
    'Shell bearing or decay '+earth);
  const newMaps=[279,280.5,281.24,285.7,287.3].map(t=>db(rms(t,.46)));
  const passDb=[288.09,288.79,291.66,293.71,295.2,297.81].map(t=>db(rms(t,.30)));
  assert(passDb[2]>passDb[0]+3&&passDb.every(t=>t>-61),'Lost convoy cue '+passDb);
  const [rain,dry,thunder,station,train]=newMaps;
  assert(rain>dry+6&&dry>-72&&rain< -27&&thunder>rain+3,'Offshore mix '+newMaps);
  assert(station>-63&&station< -29&&train>station+2,'Station mix '+newMaps);
  const clinicDb=[302.12,302.6,302.91,303.46,304.43,306.34].map(t=>db(rms(t,.19)));
  assert(clinicDb.every(Number.isFinite)&&clinicDb[1]>clinicDb[0]+3&&clinicDb[2]>clinicDb[5]+3&&clinicDb[3]>clinicDb[5],
    'Clinic blast over rotor '+clinicDb);
  let peak=0;
  for(let i=0;i<L.length;i++)peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
  assert(peak<1&&peak>.4,'Invalid mix peak '+peak);
  return {clinicDb:clinicDb.map(v=>v.toFixed(1)),passDb:passDb.map(v=>v.toFixed(1)),arenaDb:newMaps.map(v=>v.toFixed(1)),shellDb:earth.map(v=>v.toFixed(1)),landingDb:landings,breathingDb:breathing.map(v=>v.toFixed(1)),speechDb:speech.map(v=>v.toFixed(1)),spatial,swingDb:swing.map(v=>v.toFixed(1)),glazingDb:glazing.map(v=>v.toFixed(1)),doorDb:hinges.map(v=>v.toFixed(1)),
    roofDb:roofDb.map(v=>v.toFixed(1)),bearingDb:bearing.map(v=>v.toFixed(1)),
    windowLeadDb:windowLead.map(v=>v.toFixed(1)),
    shotRmsDb:shots.map(v=>v.toFixed(1)),mixRmsDb:db(rms(18.5,3)).toFixed(1),
    foleyRmsDb:[...contacts,recovery].map(v=>v.toFixed(1)),gearRmsDb:gear.map(v=>v.toFixed(1)),
    cityRmsDb:city.map(row=>row.map(v=>v.toFixed(1))),peakDb:db(peak).toFixed(1),
    eagleDb:eagleDb.map(v=>v.toFixed(1)),ashShotsDb:ashShots.map(v=>v.toFixed(1)),fieldDb:fieldDb.map(v=>v.toFixed(1)),
    ashStepsDb:plants.map(v=>v.toFixed(1)),windDb:winds.map(v=>v.toFixed(1))};
}
