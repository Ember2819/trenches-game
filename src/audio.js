const bank={}, beds={}, clips={
  radio:'@@asset(radio.ogg)',field:'@@asset(field.ogg)',convoy:'@@asset(convoy.ogg)',
  guns:'@@asset(guns.ogg)',returns:'@@asset(returns.ogg)',strides:'@@asset(strides.ogg)',foley:'@@asset(foley.ogg)',
  ambience:'@@asset(ambience.ogg)',rotor:'@@asset(rotor.ogg)',breathing:'@@asset(breathing.ogg)',
  roost:'@@asset(roost.ogg)',contacts:'@@asset(contacts.ogg)',shell:'@@asset(shell.ogg)',
  fpv:'@@asset(fpv.ogg)',under:'@@asset(under.ogg)',bow:'@@asset(bow.ogg)'
};
let master,hearing,oneShots,blackout=-1;
function prepareAudio(){
  if(master||!_audio)return;
  master=_audio.createGain();
  master.gain.value=_muted?0:prefs.volume;
  hearing=_audio.createBiquadFilter();
  hearing.type='lowpass';hearing.frequency.value=21000;hearing.Q.value=-3;
  const limit=_audio.createDynamicsCompressor();
  limit.threshold.value=-11;limit.knee.value=10;limit.ratio.value=7;
  limit.attack.value=.001;limit.release.value=.19;
  // A microphone the size of a button sits behind it all. Quiet sound
  // passes through untouched. A muzzle blast flattens against the end of
  // its travel, and the room swells back once the gain lets go.
  const capsule=_audio.createWaveShaper(),travel=new Float32Array(2049);
  for(let i=0;i<2049;i++){
    const x=i/1024-1,a=Math.abs(x);
    travel[i]=Math.sign(x)*(a<.42?a:.42+.36*Math.tanh((a-.42)/.36));
  }
  capsule.curve=travel;
  // The compressor includes automatic make-up gain. Leave room for the
  // first few samples of a simultaneous volley and for intersample peaks.
  const output=_audio.createGain();output.gain.value=.77;
  master.connect(hearing).connect(capsule).connect(limit).connect(output).connect(_audio.destination);
  for(const name of ['ambience','rotor'])if(bank[name])startBed(name);
}
function startBed(name){
  if(beds[name])return;
  const src=_audio.createBufferSource(),g=_audio.createGain();
  src.buffer=bank[name];src.loop=true;g.gain.value=0;
  const pan=_audio.createStereoPanner(),f=_audio.createBiquadFilter();
  f.Q.value=-3;f.frequency.value=1500;
  src.loopStart=.24;src.connect(f).connect(pan).connect(g).connect(master);src.start();
  beds[name]={src,volume:g.gain,cutoff:f.frequency,pan:pan.pan,pitch:src.playbackRate};
}
function sealLoop(buf){
  const fade=Math.round(buf.sampleRate*.24);
  for(let c=0;c<buf.numberOfChannels;c++){
    const data=buf.getChannelData(c),end=data.length-fade;
    for(let i=0;i<fade;i++)data[end+i]=THREE.MathUtils.lerp(data[end+i],data[i],i/fade);
  }
}
// Decode before the first mouse click. Only connect the output graph on
// a real user gesture. Audio is optional if the platform lacks an Ogg decoder.
async function cacheSounds(){
  const decoder=new OfflineAudioContext(1,1,48000);
  await Promise.allSettled(Object.keys(clips).map(async name=>{
    const raw=unpackCharacterBytes(clips[name]);
    // Slices can otherwise keep the full embedded asset string alive.
    clips[name]='';
    const buf=await decoder.decodeAudioData(raw.buffer);
    bank[name]=buf;
    if(name==='fpv'){
      const props=bank.props=decoder.createBuffer(1,Math.round(buf.sampleRate*2.16),buf.sampleRate);
      props.getChannelData(0).set(buf.getChannelData(0).subarray(0,props.length));sealLoop(props);
    }
    if(name==='field')fieldVoices.decode(buf);
    if(name==='ambience'||name==='rotor'){
      // The distant blast at 1.15 s otherwise peaks above the nearby
      // weapons and swallows the deployment call. Ride its decay once.
      if(name==='ambience'){
        const samples=buf.getChannelData(0);
        for(let i=Math.floor(.96*buf.sampleRate);i<2.4*buf.sampleRate;i++){
          const t=i/buf.sampleRate;
          samples[i]*=1-.86*smoothStep(t,.96,1.1)*(1-smoothStep(t,1.36,2.4));
        }
      }
      sealLoop(buf);
      if(master)startBed(name);
    }
  }));
  prepareReports(decoder);
}
const audioReady=cacheSounds().catch(()=>{});
let comms,radioUntil=0,lastContact=0;
function transmit(key,important=false){
  if(!master||!bank.radio||_muted||!key)return;
  const now=_audio.currentTime;
  if(!important&&(now<radioUntil||fieldVoices.busy(now)))return;
  if(key==='contact'){
    if(score-lastContact<17)return;
    lastContact=score;
  }
  fieldVoices.stop(now);
  if(comms)comms.stop();
  const [at,len]=callsigns[key];
  comms=play('radio',.95,1,at,len,0,.065,3700);
  radioUntil=now+len+.24;
  noise(.088,.022*prefs.volume,1800);
}
/*@@include(audioSpace.js)*/
/*@@include(fieldVoices.js)*/
/*@@include(audioDread.js)*/
/*@@include(audioBlade.js)*/
/*@@include(audioBow.js)*/
let lastMix=0,lastKnock=-1,nextPulse=0;
function injurySound(p,damage){
  if(!master||_muted||!p.hp)return;
  const t=_audio.currentTime;
  if(t-lastKnock<.065)return;
  lastKnock=t;
  const side=Math.sin(p.yaw-p.attackYaw);
  const scale=clamp(damage/22,.52,1.26);
  play('armor',scale,1.035-.1*scale,0,undefined,.56*side);
  // A short loss of high frequencies gives the hit weight. The cutoff
  // recovers before a second burst, keeping nearby calls intelligible.
  const f=hearing.frequency;
  f.cancelScheduledValues(t);
  f.setValueAtTime(Math.max(600,f.value),t);
  f.exponentialRampToValueAtTime(1900/scale,t+.027);
  f.exponentialRampToValueAtTime(21000,t+.26+.18*scale);
}
function mixAudio(){
  if(!master)return;
  fieldVoices.syllable(_audio.currentTime);
  if(_audio.currentTime-lastMix<.055)return;
  const now=lastMix=_audio.currentTime,live=state==='playing';
  const headroom=blackout<0?1:Math.max(0,Math.min(1,(1.71-blackout)/.93));
  if(live&&player.hp>0&&player.hp<42&&now>nextPulse&&downTime<0){
    const strain=1-player.hp/42;
    play('pulse',.26+strain*.47,.94+.11*strain);
    nextPulse=now+.81-.24*strain;
  }
  const dreadBeat=live&&player.hp>=42&&downTime<0?nerves.pulse(now):0;
  if(dreadBeat)play('pulse',.16+.62*dreadBeat,.9+.16*dreadBeat);
  master.gain.setTargetAtTime(_muted?0:prefs.volume*headroom,now,.03);
  const active=activeListener();
  fpv.radio.mix(now,live&&!_muted);
  fieldVoices.mix(now,active);
  if(worldVoices.length)updateBearings(now);
  placeBeds(now,live,active);
  dreadful(now,active);
  if(active)movementAudio(now);
  else resetFoley();
  if(live){
    const aboard=rideTime()>1.53;
    if(aboard&&!wasAboard)play('lift',.94);
    wasAboard=aboard;
  }
}
// Keep the sound choices independent of the fixed-step game and the gun mix.
function soundRandom(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
let motionFoley=null;
const foleyRand=soundRandom(7365),lastTake={};
function takeSound(name,count=3){
  let k=foleyRand()*count|0;
  if(k===lastTake[name])k=(k+1+(foleyRand()*(count-1)|0))%count;
  lastTake[name]=k;
  return name+k;
}
function releaseTie(){
  if(!master||_muted)return;
  play(takeSound('snip',2),.69,.96+.11*foleyRand(),0,undefined,.075);
}
const switches={},switchRand=soundRandom(1285);
function activeListener(){
  return state==='playing'&&!_muted&&prefs.volume&&player.hp>0&&downTime<0&&!evacuation;
}
/*@@include(breath.js)*/
function resetFoley(){
  respiration.stop();
  switches.visor?.stop();switches.lamp?.stop();
  switches.visor=switches.lamp=motionFoley=null;
}
function gearSwitch(nightVision,on){
  if(!master||!activeListener())return;
  const key=nightVision?'visor':'lamp';
  switches[key]?.stop();
  switches[key]=play(key+(on?'On':'Off'),.8,.976+.048*switchRand(),0,undefined,nightVision?-.07:.21);
}
function movementAudio(now){
  const p=player,m=p.mantle;
  // Sample the actual path on the simulation clock. A held key at a wall,
  // a pause, or spawning on the street cannot build up effort.
  if(!motionFoley||motionFoley.owner!==p||score-motionFoley.time>.25){
    motionFoley={owner:p,time:score,x:p.x,y:p.y,z:p.z,crouch:p.crouch,mantle:m,
      moved:0,work:0,push:0,nextShift:0,nextBreath:0};
    return;
  }
  const r=motionFoley,dt=score-r.time;
  if(dt<=0)return;
  const distance=Math.hypot(p.x-r.x,p.z-r.z),speed=distance/dt;
  const planted=p.ground&&!m,going=planted&&speed>2.1;
  const stop=planted&&speed<.7&&r.moved>.6;
  const knee=planted&&r.crouch<.62&&p.crouch>=.62;
  if(!planted||stop)r.moved=0;
  else r.moved=clamp(r.moved+(going?dt:-dt),0,.8);
  if(m&&m!==r.mantle){
    const touch=m.hand?Math.max(0,.284*m.duration-m.time):0;
    play(takeSound('grip'),.72+.23*m.h,1.11-.14*m.h+.09*foleyRand(),0,undefined,-.14,touch);
  }else if((stop||knee)&&score>=r.nextShift){
    const gain=(stop?.5:.61)*(now-lastStrap<.14?.72:1);
    play(takeSound('shift'),gain,.88+.21*foleyRand(),0,undefined,.31*foleyRand()-.15);
    r.nextShift=score+.69+.22*foleyRand();
  }
  // Allow one soft exhale after a hard climb or a full stairwell.
  // Ignore the negative floor-height change at the landing and ordinary jumps.
  const rise=(m||p.stair&&planted)?Math.max(0,p.y-r.y):0;
  const load=rise*4.9+(p.sprint>.5&&planted?distance:0);
  if(load>0){
    r.work=Math.min(23,r.work+load);r.push=score;
  }else{
    if(planted&&r.work>13&&score-r.push>.23){
      if((!bank.breathing||p.breathPhase==null)&&score>=r.nextBreath&&now>radioUntil&&now-tailTime>.45&&p.hp>=42&&p.ads<.3){
        play(takeSound('exhale'),.58+.015*r.work,.92+.15*foleyRand());
        r.nextBreath=score+6+foleyRand()*2;
      }
      r.work=0;
    }
    r.work=Math.max(0,r.work-2.4*dt);
  }
  r.time=score;r.x=p.x;r.y=p.y;r.z=p.z;r.crouch=p.crouch;r.mantle=m;
}
// Sources are single-use. Keep a bounded set of their downstream graphs
// on this round's bus. Never steal a voice, even when scheduling ahead.
const shotChannels=[];
function shotChannel(now,start,channels,panned,filtered,radio,path){
  // Just above a sample boundary Chrome can start the source one sample
  // before its automation. Keep fresh defaults for that first transient.
  const phase=start*_audio.sampleRate%1;
  const reusable=!radio&&!path?.speaker&&!(phase>0&&phase<1e-6);
  if(reusable)for(const v of shotChannels){
    if(now<v.ready||v.channels!==channels||!!v.pan!==panned||!!v.filter!==filtered)continue;
    v.amp.gain.cancelScheduledValues(0);
    v.pan?.cancelScheduledValues(0);
    if(v.filter){
      v.filter.frequency.cancelScheduledValues(0);
      // Changing type clears the idle biquad's history in Chrome. Merely
      // resetting the cutoff can carry the previous rear shadow forward.
      v.filter.type='highpass';v.filter.type='lowpass';
    }
    return v;
  }
  const amp=_audio.createGain();
  let tail=amp,filter,pan;
  if(path?.speaker){
    // Distance and interruptions can change while the clip's own fade
    // is still scheduled. Keep those envelopes independent.
    tail=tail.connect(_audio.createGain());
    path.level=tail.gain;
  }
  if(radio){
    const f=_audio.createBiquadFilter();f.type='highpass';f.frequency.value=330;tail=tail.connect(f);
  }
  if(filtered){
    filter=_audio.createBiquadFilter();filter.Q.value=-3;
    tail=tail.connect(filter);
  }
  if(panned){
    const p=_audio.createStereoPanner();pan=p.pan;
    tail=tail.connect(p);
  }
  // All returns, even those still waiting to start, leave with this bus.
  if(!oneShots){oneShots=_audio.createGain();oneShots.connect(master)}
  tail.connect(oneShots);
  const v={amp,pan,filter,channels,ready:Infinity,until:0,release(){
    this.disconnect();
    // Wait for the original bearing to expire even after an early stop.
    // Leave the filter time to ring out after the final render quantum.
    v.ready=Math.max(v.until,this.context.currentTime)+.05;
  }};
  if(reusable&&shotChannels.length<96)shotChannels.push(v);
  return v;
}
function play(name,vol=1,rate=1,offset=0,duration,position=0,delay=0,filter=0,endPan){
  if(!master||_muted||!bank[name])return;
  // Spent cases land within a step or two of the operator. Damp the
  // ring in soft ground so a suppressed burst doesn't jingle over it.
  if((name==='brass'||name==='hull')&&isAshline()){
    const surface=ashSurface(player.x,player.z);
    if(surface==='mud'||surface==='water'){vol*=.26;filter=1900}
    else{vol*=.63;filter=5200}
  }
  const now=_audio.currentTime,path=typeof position==='number'?null:position;
  const pan=path?path.pan:position;
  endPan??=pan;
  let len=(duration||bank[name].duration-offset)/rate;
  // Leave eight world voices for nearby sounds, the last four for guns.
  // Radio, the player's weapon and rate-limited returns are separate.
  if(path&&worldVoices.length>=16&&now>=nextVoiceEnd)updateBearings(now);
  if(path&&worldVoices.length>=16){
    if(worldVoices.length>=(path.d>8?32:path.gun?40:36))return;
    // Fade masked tails early during sustained volleys. The pump has
    // a second mechanical stroke of its own.
    if(name!=='pump'&&name!=='wardenRack'&&name!=='longbowCycle'&&!path.speaker)len=Math.min(len,Math.max(.18,.36-.022*(worldVoices.length-16)));
  }
  const t=now+delay,src=_audio.createBufferSource();
  src.buffer=bank[name];src.playbackRate.value=rate;
  const panned=!!(path||pan||endPan),channels=src.buffer.numberOfChannels;
  const v=shotChannel(now,t,channels,panned,!!filter,name==='radio',path);
  v.ready=Infinity;v.until=t+len;
  src.onended=v.release;
  src.connect(v.amp);
  // StereoPanner applies equal-power gain even at centre. Match the
  // unpanned mono path continuously as a source crosses the centre line.
  if(panned&&channels===1)vol*=Math.SQRT2;
  const gain=v.amp.gain;
  gain.setValueAtTime(vol,t);gain.setValueAtTime(vol,t+Math.max(0,len-.025));gain.linearRampToValueAtTime(0,t+len);
  const tone=v.filter?.frequency;
  if(tone)tone.value=path?filter/(1+filter*path.rear/path.rearHz):filter;
  if(panned){
    v.pan.setValueAtTime(clamp(pan,-1,1),path?now:t);
    if(endPan!==pan)v.pan.linearRampToValueAtTime(clamp(endPan,-1,1),t+len*.63);
    if(path){
      worldVoices.push({path,pan:v.pan,tone,hz:filter,side:pan,rear:path.rear,until:t+len});
      nextVoiceEnd=Math.min(nextVoiceEnd,t+len);
    }
  }
  src.start(t,offset,len*rate);return src;
}
// Enemy order matches the armoury.
const enemyReports=[
  {key:'jackal',rate:.985,volume:.74}, {key:'hornet',rate:1.02,volume:.84},
  {key:'warden',rate:1.02,volume:.72}, {key:'lmg',rate:.985,volume:.74}
];
// Slot zero uses the original carbine with its separate close action.
// Each other primary carries its cycling action in the report itself.
const primaryReports=[null,
  {key:'viper',falloff:.23,wet:.102,spread:1},
  {key:'kestrel',falloff:.096,wet:1.24,spread:.87},
  {key:'jackal',falloff:.114,wet:1.13,spread:.96},
  {key:'breaker',falloff:.102,wet:1.19,spread:.82},
  {key:'hornet',falloff:.137,wet:.86,spread:1.05},
  {key:'warden',falloff:.098,wet:1.27,spread:.78,stroke:'wardenRack',at:.12},
  {key:'longbow',falloff:.074,wet:1.42,spread:.8,stroke:'longbowCycle',at:.39}
];
// The same for whatever is in the holster.
const sidearmReports=[
  {key:'service',falloff:.128,wet:.67,spread:1,volume:.94},
  {key:'eagle',falloff:.106,wet:1.16,spread:.92,volume:1,heavy:true},
  {key:'fortyfive',falloff:.118,wet:.84,spread:.95,volume:.97},
  {key:'machine',falloff:.13,wet:.56,spread:1.08,volume:.9},
  {key:'magnum',falloff:.1,wet:1.12,spread:.95,volume:1,heavy:true}
];
// The last stroke of an empty reload, on the same recordings.
function rackSound(){play('wardenRack',.9,.98+.04*Math.random(),0,undefined,-.12)}
function discharge(a){
  const self=a===player||lan.observing(a),pistol=a.weapon===1;
  if(!self)shotFX.muzzle(a);
  if(!master||_muted)return;
  const path=self?null:soundPath(a.x+(a.peekX||0),(a.y||0)+1.42-.32*(a.crouch||0),a.z+(a.peekZ||0));
  if(path)path.gun=true;
  const d=path?.d??0,wall=path?.wall??0,pan=path?.pan??0,delay=path?.delay??0;
  const primary=pistol?null:primaryReports[a.primary],viper=primary?.key==='viper';
  const hand=pistol?sidearmReports[a.secondary]||sidearmReports[0]:null;
  const enemy=a.kind==='enemy'&&!a.human&&!pistol&&!primary?enemyReports[a.variant]:null;
  const smg=enemy===enemyReports[1],shotgun=enemy===enemyReports[2];
  const now=_audio.currentTime,duck=now<radioUntil?.82:1;
  const falloff=(primary||hand)?.falloff??.128;
  const volume=duck*(self?hand?.volume??1:(enemy?.volume??.55)*(1-.6*wall)/(1+falloff*d));
  const rate=(self?1:enemy?.rate??1.02)*(.975+Math.random()*.05);
  const below=self?0:clamp((soundListener().y-(a.y||0))/Math.max(1,d),0,1);
  const rolloff=self?0:16900/(1+d*.078+1.42*below+8.3*wall*wall);
  let id=Math.random()*4|0;
  if(self){
    if(id===lastReport)id=(id+1+(Math.random()*3|0))&3;
    lastReport=id;
  }
  // Ammunition is already decremented on the shooter and in the received pose.
  const locked=hand?.key==='eagle'&&(a===player?a.mag:a.rounds)===0;
  const voice=locked?'eagleLock':hand?.key??primary?.key??enemy?.key??'report';
  if(!play(voice+id,volume,rate,0,undefined,path??0,delay,rolloff))return;
  if(shotgun){
    // The action is still audible over a desk or just past a door frame.
    if(wall<.5&&d<14)play('pump',volume*.79,.95+Math.random()*.13,0,undefined,path,delay+.245,rolloff);
  }
  // A hand-worked action follows the shot on its own clock.
  if(primary?.stroke&&(self||wall<.5&&d<14))
    play(primary.stroke,volume*(self?.8:.62),.98+Math.random()*.04,0,undefined,path??-.1,delay+primary.at,rolloff);
  // Early returns follow the nearest surfaces around the ear. The longer
  // street return overlaps as the muzzle or listener crosses the breach.
  if(self||now-tailTime>.036){
    tailTime=now;
    const r=listenRoom(),outside=!r.woods&&!self&&!inArena()&&level===0?.69*r.open+.31*streetExposure(a.x,a.z):r.open;
    const wet=volume*(1+.43*wall)*((primary||hand)?.wet??(smg?.72:1));
    // Let the return brighten with the last sliver of obstruction.
    // At a clear opening the filter can drop out above the audible band.
    const spread=(.935+Math.random()*.136)*((primary||hand)?.spread??1);
    const cut=viper?1680/(1+wall):wall>.03?3900/(Math.min(1,5*wall)+1.3*wall):0;
    const length=viper?.24:undefined;
    if(outside<.98)play(r.woods?'trench':'reflection',wet*(.76+.52*r.near)*Math.sqrt(1-outside),
      spread*(.96+.24*r.near),0,length,pan*.23+r.side,delay+.012-.011*r.near,cut);
    if(inMetro()&&self&&!viper)play('reflection',wet*.24*(1-.61*r.near),.73*spread,0,.48,
      -.65*r.side,delay+.11-.055*r.near,2200);
    const exterior=r.woods?(hand?.heavy?'eagleWoods':'treeline'):'canyon';
    // A trench has no lid. The crack leaves over the parapet and comes back
    // off the trees wherever the shooter stands.
    const sky=r.woods?.42+.58*outside:outside;
    if(sky>.02)play(exterior,wet*(r.woods?.74:level===4?.41:.66)*Math.sqrt(sky),
      spread,0,length,pan*.31,delay+.041+Math.random()*.014,cut);
  }
  if(!pistol&&!primary&&!wall&&d<4.2&&(!enemy||enemy===enemyReports[0])){
    play('action'+(id&1),self?.62:volume*.33,.955+Math.random()*.104,0,undefined,self?.22:path,delay,rolloff);
  }
}
let lastReport=-1,tailTime=-1,passTime=-1,hitTime=-1,lastHitRange=0;
function flyby(pan=0,strength=1){
  if(!master||_muted||_audio.currentTime-passTime<.046||strength<=0)return;
  passTime=_audio.currentTime;
  const near=clamp(strength,0,1);
  const side=(pan<0?-1:1)*(.38+Math.abs(pan)*.6);
  play('pass'+(Math.random()*3|0),.135+.455*near,.87+Math.random()*.24,0,undefined,side,0,
    near>.6?12500:5700,-side*.35);
}
function ashImpact(x,y,z){
  if(y<.08){
    const surface=ashSurface(x,z);
    return surface==='water'?'splash':surface==='timber'?'splinter':'clod';
  }
  // In ashPlan the trunks, posts and individual log sections are short
  // in both axes. The overhead timbers are the only elevated boxes.
  // A hit on a bank or long row of sacks should stay dull even at eye level.
  for(const b of plan.boxes){
    if(x<b.l-.01||x>b.r+.01||z<b.f-.01||z>b.b+.01||y<b.y-.01||y>b.h+.01)continue;
    return b.y>0||Math.max(b.r-b.l,b.b-b.f)<1?'splinter':'clod';
  }
  return 'clod';
}
function strikeAudio(x,y,z,flesh,metal,surface){
  if(!master||_muted)return;
  const d=Math.hypot(player.x-x,player.y+1.5-y,player.z-z);
  // Several pellets reaching the same wall together share their crack.
  if(d>31||_audio.currentTime-hitTime<.019&&d>=lastHitRange*.55)return;
  hitTime=_audio.currentTime;lastHitRange=d;
  const path=soundPath(x,y,z);
  const gain=(flesh?.71:metal?.54:.6)*(1-.63*path.wall)/(1+path.d*.16);
  const hit=flesh?'cloth':metal?'ping':surface==='wood'?'splinter':surface==='cloth'||surface==='paper'?'cloth':
    surface==='rubber'||surface==='plastic'?'plastic':surface==='stone'?'masonry':isAshline()?ashImpact(x,y,z):'masonry';
  play(hit+(Math.random()*2|0),gain,.84+Math.random()*.32,
    0,undefined,path,.009+path.delay,14500/(1+path.d*.083+8*path.wall));
}
// Four isolated one-second slots. Weight and the material at the
// actual contact change both the attack and the high-frequency tail.
const dropRand=soundRandom(83143);
function landingSound(x,y,z,gun,weight){
  if(!master||_muted)return;
  const path=soundPath(x,y+.07,z),kind=isAshline()&&y<.13?ashSurface(x,z):'hard';
  const wet=kind==='water',soft=wet||kind==='mud';
  const gain=(1-.79*path.wall)*(.3+.7*weight)/(1+.179*path.d);
  if(gain<.047)return;
  const take=gun?(soft?3:2):+(dropRand()<(soft?.71:.37));
  const tone=(soft?4900:13500)/(1+5*path.wall+.056*path.d);
  const pace=(gun?.91:.83)+dropRand()*.12;
  play('contacts',gain*(gun?.41:.85),pace,take,.96,path,path.delay,tone);
  if(wet||gun&&soft)play((wet?'splash':'clod')+(dropRand()*2|0),
    gain*(gun?.24:.45),.71+.13*dropRand(),0,undefined,path,path.delay,Math.min(3900,tone));
}
function earthReport(x,y,z){
  if(!master||_muted)return;
  // A low pressure wave diffracts over the trench lip. Only the direct
  // crack and the returning grit lose most of their top end behind it.
  const path=soundPath(x,y+.65,z),t=path.delay;
  const gain=(1-.34*path.wall)/(1+.045*path.d);
  const cutoff=14800/(1+6.2*path.wall+.023*path.d);
  play('shell',1.65*gain,.91,0,undefined,path,t,cutoff);
  play('concussion',.59*gain,.72,0,undefined,path,t+.013,cutoff);
  play('treeline',1.03*gain,.54,0,undefined,-path.pan*.34,t+.079,2700);
  play('treeline',.47*gain,.41,.09,undefined,.17+path.pan*.31,t+.365,1900);
  if(path.d<14)play('clod0',.49*gain,.84,0,undefined,-.24*path.pan,t+.929,4600);
}
function deathAudio(t){
  if(t<0){
    fieldVoices.reset();
    if(master){
      resetFoley();
      resetDistrictAudio();
      oneShots?.disconnect();oneShots=null;shotChannels.length=0;
      worldVoices.length=0;nextVoiceEnd=Infinity;
      beds.rotor?.volume.setValueAtTime(0,_audio.currentTime);
      wasAboard=false;
      hearing.frequency.cancelScheduledValues(_audio.currentTime);
      hearing.frequency.setValueAtTime(21000,_audio.currentTime);
    }
    blackout=-1;return;
  }
  if(blackout<0&&master){
    const f=hearing.frequency,now=_audio.currentTime;
    f.setValueAtTime(20000,now);f.exponentialRampToValueAtTime(1080,now+.22);
    f.exponentialRampToValueAtTime(435,now+1.18);
    play('collapse',1);
  }
  blackout=t;
}
let lastStrap=-1,lastBoot=-1,lastProp=-1,lastPower=0,lastPlant=-1,wasAboard=false;
function strapSound(power=1,pan=0){
  if(!master||_muted||power<=0||_audio.currentTime-lastStrap<.12)return;
  lastStrap=_audio.currentTime;
  play('sling'+(Math.random()*2|0),power,.88+.23*Math.random(),0,undefined,pan);
}
function dischargeSound(p,water){
  if(!master||_muted||!bank.airJet)return;
  const path=soundPath(p.x,p.y,p.z);
  if(path.d>21)return;
  const gain=(1-.73*path.wall)/(1+.22*path.d);
  play('airJet',(water?.31:.59)*gain,water?.66:1,0,undefined,path,path.delay,15000/(1+path.wall*6+path.d*.096));
  if(water)play('splash0',.51*gain,.83,0,undefined,path,path.delay+.12);
}
function propImpact(material,position,power=1){
  if(!master||_muted||power<=0||!bank[material+'0'])return;
  const d=Math.hypot(dist(player,position),(position.y??0)-player.y-1.5),now=_audio.currentTime;
  const gain=clamp(power,0,1.35)/(1+.21*d);
  // A shelf of objects may hit the floor together. Keep the strongest
  // contacts, including a close hit following a distant one in this tick.
  if(d>25||gain<.046||now-lastProp<.033&&gain<lastPower*1.65)return;
  lastProp=now;lastPower=gain;
  const path=soundPath(position.x,position.y??0,position.z),soft=power<.58;
  play(material+(Math.random()*2|0),.64*gain*(1-.65*path.wall),.88+Math.random()*.25,
    0,soft?.136:undefined,path,path.delay,(soft?7900:16000)/(1+path.d*.085+8*path.wall));
}
function boot(vol=1,pan,source){
  if(!master||_muted)return;
  // Boarding uses the scripted camera's pan. During play, follow the
  // world-space foot plant through head turns and the stair handoff.
  const local=pan===undefined,woods=isAshline();
  let i=Math.random()*6|0,cutoff=0,delay=0,space='';
  if(local){
    // Don't repeat the previous take when walking at a steady cadence.
    if(_audio.currentTime-lastPlant<.087&&player.vy>=-1.4)return;
    lastPlant=_audio.currentTime;
    if(i===lastBoot)i=(i+1+(Math.random()*5|0))%6;
    lastBoot=i;
    const p=player,landed=p.vy< -1.4||p.landImpulse>.06;
    pan=(Math.floor(p.phase/Math.PI)%2?1:-1)*.112;
    if(landed){
      play('land',vol*.66,.9+.13*Math.random());
      strapSound(vol*.81,.18);
    }else if(!p.stair&&(p.sprint>.5||!p.ground))strapSound(.44*vol,-pan);
    const room=listenRoom();
    if(!woods)space=p.stair&&!landed?'stairStep':room.open<.5?'roomStep':'';
    cutoff=7800+4700*room.air;
  }else if(source){
    const path=soundPath(source.x,source.y+.29,source.z,3300);
    const {d,wall}=path;
    const below=clamp((player.y-source.y)/Math.max(1,d),0,1);
    // Regular plants already have distance falloff from agentStep. A
    // collapsing actor arrives here at fixed gain even across the street.
    if(!evacuation){
      pan=path;
      vol*=source.hp===0?1/(1+.25*d):1.38;
      if(!woods)space=source.stair||source.y<-.05?'stairStep':listenRoom().open<.5?'roomStep':'';
    }
    vol*=1-.68*wall;
    cutoff=11900/(1+d*.17+3.6*below+9*wall*wall);
    delay=path.delay;
  }
  if(woods&&(local||source&&!evacuation)){
    const p=local?player:source,ground=p.y>.4?'mud':ashSurface(p.x,p.z)||'mud';
    play(ground+i,vol,.94+Math.random()*.12,0,undefined,pan,delay,cutoff);
    return;
  }
  if(inArena()&&(local||source)){
    const p=local?player:source;
    const floor=map.floors[0];
    space=isRig()?'deckStep':floor.surface(p.x,p.z);
    const wet=floor.wetness&&Math.abs(p.y)<.12?floor.wetness(p.x,p.z):0;
    if(wet>.16)play('water'+i,vol*.21*wet,1.23,0,undefined,pan,delay+.012,cutoff);
  }
  play((space||'hard')+i,vol,.94+Math.random()*.12,0,undefined,pan,delay,cutoff);
}
// Inspection, drawing, dry fire and reloading all use the same hardware.
const handlingPan=[.14,.06,-.19,-.25,.18,.06,.06],handlingCue=['Catch','Seat',null,null,'Bolt','Miss','Tap'];
function clack(i,v=1,rate=1,primary,heavy=false){
  let duration;
  // Reload cues supply their own weapon, including a watched teammate's.
  // Local handling can also distinguish a press check from a magazine seat.
  if(primary===undefined){
    primary=player.weapon===1?0:player.primary;
    heavy=player.weapon===1&&player.secondary===1;
    if(heavy&&i===1&&player.inspect>=0)i=4;
    if((heavy||primary>=3)&&i===0&&player.mag===0)duration=.045; // Just the dry click.
  }
  const pan=handlingPan[i];
  const gun=heavy?'eagle':primaryReports[primary]?.key;
  if(gun){
    const contact=heavy&&i===4?'Slide':handlingCue[i];
    if(contact){
      play(gun+contact,v,rate*(.97+.06*foleyRand()),0,duration,pan);
      return;
    }
    const light=gun==='viper';
    rate*=light?1.23:.84;
    if(light)v*=.78;
  }
  const [start,len,level]=[[.645,.16,4.8],[2.477,.27,.79],[3.267,.24,2.69],[3.776,.53,2.32],[5.166,.49,.78]][i];
  play('foley',v*level,rate*(.973+Math.random()*.054),start,len,pan,0,11900);
  if(i===3)strapSound(v*1.26,-.23);
}
function radio(){
  sound(1020,.08,'sine',950,.04*prefs.volume);
  noise(.13,.033*prefs.volume,1600);
}
function reloadSounds(t,last,fumble,empty,primary=0){
  const field=primary>=3;
  const cue=(s,i,g=1,p=1)=>{if(last<s&&t>=s)clack(i,g,p,primary)};
  const part=(s,name,g,p,from,len)=>{if(last<s&&t>=s)play(name,g,p*(.98+.04*foleyRand()),from,len,.12)};
  const extra=fumble?1.75:0,rack=empty&&RACKS[primary];
  const spent=spentWay({primary,empty,fumble});
  if(last<.17&&t>=.17)strapSound(.62,-.21);
  if(spent==='flick'){
    // The button, a sleeve whipped round, and nothing left in the well.
    cue(.27,0,1,1.06);cue(.32,2,.8,1.16);
    if(last<.29&&t>=.29)strapSound(.7,.1);
  }else if(spent==='knock'){
    // One magazine against the catch, and the other gone.
    cue(1.03,5,1,1.02);cue(1.06,0,.9,.92);
  }else{cue(.43,0);cue(.54,2)}
  cue(.8,3,.65);
  if(fumble){
    cue(1.55,field?5:1,1,.83);cue(2.56,3,.65);
  }
  cue(1.55+extra,1);
  if(!rack||primary===4)cue(1.76+extra,field?6:1,.72,field?1:.7);
  if(rack){
    const name=primary===3?'jackalBolt':'breakerBolt',half=primary===3?.098:.137;
    if(primary===3)part(rack[0]+extra,name,.8,.96,0,half);
    else cue(rack[0]+extra,3,.5,.9);
    part(rack[2]+extra,name,1,1,half);
  }else if(empty&&primary===7){
    if(last<2.11+extra&&t>=2.11+extra)play('longbowCycle',.86,.98+.04*Math.random(),0,undefined,.16);
  }else if(empty)cue((primary===5?2.33:2.05)+extra,4,primary===5?1.2:1);
  cue(2.38+extra+(rack?primarySpec({primary}).rack:0),2,.72);
}

// The pawl clicks over the notches later and later as the cylinder slows.
function wheelNotches(){
  const k=10.5,all=1-Math.exp(-.365*k);
  return Array.from({length:24},(_,i)=>-Math.log(1-all*(i+1)/24.02)/k*2.96);
}
function wheelSounds(t,last){
  const cue=(s,name,level=1,pan=-.05)=>{if(last<s&&t>=s)play(name,level,.97+.06*foleyRand(),0,undefined,pan)};
  if(last<.06&&t>=.06)strapSound(.5,-.13);
  cue(.14,'wheelOpen',.8);cue(.452,'wheelSpill',.82,-.12);
  if(last<.74&&t>=.74)clack(3,.34,1.2,0,false);
  cue(1.215,'wheelSeat',.8);cue(1.605,'wheelShut',.92,.04);
  if(last<1.52&&t>=1.52)strapSound(.42,.1);
  if(last<1.8&&t>=1.8)strapSound(.3,-.16);
}
// Turned over in idle hands, from one fraction of the inspection to the next.
function wheelIdle(last,t){
  if(last<.332&&t>=.332)play('wheelOpen',.62,1.05);
  if(last<.425&&t>=.425)play('wheelSpin',.8);
  if(last<.797&&t>=.797)play('wheelShut',.7,1.06);
}
function pistolSounds(t,last,fumble,empty,secondary=0){
  if(sidearms[secondary]?.wheel)return wheelSounds(t,last);
  const heavy=secondary===1,tone=[1,1,.9,1.05][secondary]||1;
  const cue=(s,i,level,rate)=>{if(last<s&&t>=s)clack(i,level,rate*tone,0,heavy)};
  if(last<.1&&t>=.1)strapSound(.49,-.13);
  cue(.304,0,heavy?.83:.56,heavy?1:1.39);
  if(!empty)cue(.48,2,.5,1.23);
  cue(.72,3,.34,1.3);
  if(fumble){
    if(!heavy)cue(1.15,1,.45,1.13);
    else if(last<1.15&&t>=1.15)play('eagleMiss',.71,.96+.08*foleyRand(),0,undefined,.08);
    cue(1.74,3,.34,1.18);
  }
  const retry=fumble?1.16:0;
  // Only a straight approach puts the magazine between the guides.
  const guide=1.12+retry;
  if(heavy&&last<guide&&t>=guide)play('eagleGuide',.74,.97+.06*foleyRand(),0,undefined,-.11,0,0,.06);
  cue(1.355+retry,1,.83,heavy?1:1.26);
  cue(1.455+retry,2,heavy?.73:.46,1.36);
  if(empty&&slingshot({empty,secondary})){
    // Hauled off the stop, held for a moment and let fly.
    cue(1.78+retry,4,.34,1.26);cue(1.89+retry,4,.78,1.36);
    cue(2.12+retry,2,.24,1.28);
  }else{
    if(empty)cue(1.654+retry,4,heavy?.87:.69,heavy?1:1.42);
    cue(1.795+retry,2,.22,1.28);
  }
}

/*@@include(reportTable.js)*/
// Render the short sound layers once, just after decoding the recordings.
// The mixer can then vary timing, pitch and placement without allocating
// sample arrays, delay networks or oscillators in the gameplay loop.
function prepareReports(context){
  const hz=context.sampleRate,tau=Math.PI*2;
  const metal=bank.foley?.getChannelData(0);
  const rand=soundRandom(9816);
  function buffer(key,len,channels=1){
    const b=context.createBuffer(channels,Math.ceil(hz*len),hz);
    bank[key]=b;return b.getChannelData(0);
  }
  // A band-limited impulse with an exponential decay. The two one-poles
  // leave a broad band between them, from concrete grit to a low body thump.
  function impulse(data,start,duration,gain,lo,hi,decay=6){
    const o=Math.floor(start*hz),n=Math.min(data.length-o,Math.floor(hz*duration));
    const a=1-Math.exp(-tau*lo/hz),b=1-Math.exp(-tau*hi/hz),fall=Math.exp(-decay/n);
    let low=0,high=0,env=gain;
    for(let i=0;i<n;i++){
      const x=rand()*2-1;
      high+=b*(x-high);low+=a*(x-low);
      data[i+o]+=(high-low)*env*Math.min(1,i*.17);
      env*=fall;
    }
  }
  function ring(data,start,duration,gain,from,to){
    const o=Math.floor(start*hz),n=Math.min(data.length-o,Math.floor(hz*duration));
    const fall=Math.exp(-6/n),slew=Math.exp(-9/n);
    let amp=gain,w=from-to,phi=0;
    for(let i=0;i<n;i++){
      phi+=(to+w)*tau/hz;
      data[o+i]+=Math.sin(phi)*amp*Math.min(1,i*.09);
      amp*=fall;w*=slew;
    }
  }
  // This double pulse stays at the last reported position between updates.
  const locator=buffer('locator',.195);
  for(const t of [0,.087])ring(locator,t,.104,.174,1470,1090);
  function stamp(data,start,src,offset,len,gain,rate=1){
    if(!src)return;
    const o=Math.floor(start*hz),n=Math.min(data.length-o,Math.floor(hz*len));
    let at=offset*hz;
    for(let i=0;i<n&&at+1<src.length;i++,at+=rate){
      const j=at|0,frac=at-j;
      data[o+i]+=gain*(src[j]+frac*(src[j+1]-src[j]))*Math.min(1,i*.031,(n-i)*.004);
    }
  }
  // Every report is a recording of a real one. The takes lie end to end in
  // one clip, see tools/bake-guns.py. Without the clip there is still a bang.
  function recorded(key,k){
    const [start,stride,len]=recordedReports[key],d=buffer(key+k,len),from=Math.round((start+k*stride)*hz);
    if(bank.guns)d.set(bank.guns.getChannelData(0).subarray(from,from+d.length));
    else impulse(d,0,.22,1.2,70,6000);
    return d;
  }
  for(let k=0;k<4;k++)for(const key of ['report','lmg'])recorded(key,k);
  // The slide runs back and home again inside the same take.
  for(let k=0;k<4;k++){
    const d=recorded('service',k),p=.956+rand()*.095;
    stamp(d,.017,metal,2.48,.055,.62,1.3*p);
    stamp(d,.044,metal,5.164,.079,.42,1.18*p);
  }
  for(const [key,[start,len]] of Object.entries(recordedReturns)){
    buffer(key,len,2);
    if(bank.returns)for(let ch=0;ch<2;ch++){
      const from=Math.round(start*hz),out=bank[key].getChannelData(ch);
      out.set(bank.returns.getChannelData(ch).subarray(from,from+out.length));
    }
  }
  // Six plants for each kind of ground, heel to toe.
  ['mud','water','timber','gravel','hard','tile'].forEach((key,row)=>{
    for(let k=0;k<6;k++){
      const d=buffer(key+k,.5),from=Math.round((.02+(row*6+k)*.52)*hz),src=bank.strides?.getChannelData(0);
      if(src)for(let i=0;i<d.length;i++)d[i]=src[from+i]/2.6;
      else impulse(d,0,.09,.2,60,900);
    }
  });
  for(let k=0;k<2;k++){
    const d=buffer('action'+k,.141),p=.92+rand()*.19;
    stamp(d,.004,metal,5.153,.049,.62,p);
    stamp(d,.048+k*.007,metal,2.463,.076,.73,p);
    impulse(d,.019,.023,.34,700,10600);
    impulse(d,.054+k*.004,.034,.33,1300,15200);
    ring(d,.022,.036,.109,2320*p,1550*p);
    ring(d,.057,.047,.088,4150*p,3790*p);
    // Impacts share a short initial crack and differ in their decay.
    const wall=buffer('masonry'+k,.34),ping=buffer('ping'+k,.39),cloth=buffer('cloth'+k,.19);
    impulse(wall,0,.043,1.42,260,10600);
    impulse(wall,.007,.12,.84,640,3100);
    ring(wall,.001,.072,.41,830*p,218*p);
    for(let j=0;j<11;j++)impulse(wall,.029+rand()*.211,.034,.221*(1-j*.063),1700,11000);
    impulse(ping,0,.025,.87,750,13400);
    stamp(ping,.004,metal,2.467,.097,.89);
    ring(ping,.003,.187,.163,1810*p,1650*p);
    ring(ping,.004,.219,.083,3200*p,3121*p);
    ring(ping,.002,.105,.158,943*p,759*p);
    impulse(cloth,0,.082,1.2,120,2310);
    impulse(cloth,.004,.119,.42,1390,7500);
    ring(cloth,.001,.128,.61,312*p,86*p);
    ring(cloth,.004,.064,.19,933*p,371*p);
  }
  for(let k=0;k<3;k++){
    const pass=buffer('pass'+k,.204);
    // An asymmetric N-wave followed by two short wakes. No sustained whistle.
    const n=17+5*k;
    for(let i=0;i<n;i++)pass[i]=.85-1.7*i/n;
    impulse(pass,.0003,.023,1.05,930,14500,4.9);
    impulse(pass,.005,.09,.62,730,4700);
    impulse(pass,.019,.17,.32,340,2100);
    ring(pass,.004,.028,.251,1580+rand()*465,413);
  }
  const casing=buffer('brass',.38);
  for(let i=0;i<3;i++){
    const at=[0,.094,.147][i],v=[1,.58,.34][i];
    impulse(casing,at,.03,.39*v,2200,16100);
    ring(casing,at,.096,.23*v,5020,4850);
    ring(casing,at,.118,.21*v,3290,3260);
  }
  const boom=buffer('concussion',.43),pump=buffer('pump',.49);
  impulse(boom,0,.174,.91,62,3070);
  impulse(boom,.018,.22,.36,1600,5700);
  ring(boom,.012,.265,.43,132,64);
  stamp(pump,0,metal,5.137,.19,1.41,.69);
  impulse(pump,.07,.16,.21,515,3700);
  stamp(pump,.166,metal,2.448,.24,1.14,.78);
  const armor=buffer('armor',.39),pulse=buffer('pulse',.37);
  impulse(armor,0,.065,.99,600,13000);
  impulse(armor,.008,.29,1.55,57,1020);
  ring(armor,.004,.224,.55,174,53);
  stamp(armor,.057,metal,3.36,.27,.75,.76);
  ring(pulse,.008,.17,.27,110,54);ring(pulse,.142,.185,.215,97,63);
  impulse(pulse,0,.14,.38,51,172);
  impulse(pulse,.122,.19,.3,56,169);
  const fall=buffer('collapse',1.74);
  ring(fall,0,.42,.36,155,54);impulse(fall,0,.26,.87,95,630);
  ring(fall,.09,1.36,.029,963,830);
  stamp(fall,.3,metal,3.25,.32,.62,.76);
  impulse(fall,.67,.41,1.81,48,774);ring(fall,.675,.423,.62,128,42);
  stamp(fall,.69,metal,5.146,.41,1.28,.64);
  impulse(fall,.748,.6,.76,80,407);
  /*@@include(audioMaterials.js)*/
  /*@@include(audioMotion.js)*/
  /*@@include(audioWeapons.js)*/
  /*@@include(audioWoods.js)*/
  /*@@include(audioEagle.js)*/
  /*@@include(audioFieldGuns.js)*/
  /*@@include(audioLateGuns.js)*/
  /*@@include(audioHandling.js)*/
  /*@@include(audioSidearms.js)*/
  /*@@include(audioTrench.js)*/
  /*@@include(audioUnder.js)*/
  /*@@include(audioQuiver.js)*/
  // Short dry material transients distinguish a confirmed injury from
  // the two contacts of a takedown. The shot itself keeps the low end.
  const tick=buffer('confirmHit',.079),drop=buffer('confirmDown',.16);
  impulse(tick,0,.037,.85,2800,10500);
  ring(tick,.002,.059,.29,1750,1210);
  impulse(drop,0,.065,1.05,1450,10000);
  ring(drop,.001,.074,.31,2220,1600);
  impulse(drop,.045,.039,.88,650,6750);
  /*@@include(audioArenaBank.js)*/
  /*@@include(audioConvoyBank.js)*/
  ring(drop,.046,.104,.39,470,187);
  const jet=buffer('airJet',1.6);
  impulse(jet,0,1.6,.9,1950,14200,3.4);
  impulse(jet,.031,.91,.31,375,7600,2.9);
  ring(jet,.011,.8,.047,3650,2417);
}

// One brief mechanical voice for the initial push, a padded thunk at
// the stop. Follow the world position while the wearer turns.
function hingeSound(x,z,power,stop){
  if(!master||_muted||state!=='playing')return;
  // The contact is reported on the centre plane of the moving leaf.
  // Emit from the skin facing the ear, keeping any intervening wall.
  for(const d of wardDoors.leaves){
    const X=x-d.x,Z=z-d.z,u=X*d.dx+Z*d.dz;
    if(u<0||u>d.w||Math.abs(X*d.fx+Z*d.fz)>.001)continue;
    const side=(player.x+(player.peekX||0)-x)*d.fx+(player.z+(player.peekZ||0)-z)*d.fz;
    const skin=side<0?-.027:.027;
    x+=skin*d.fx;z+=skin*d.fz;
    break;
  }
  const path=soundPath(x,1.12,z);
  if(path.d>13)return;
  const gain=(.4+.28*power)*(1-.79*path.wall)/(1+.34*path.d);
  play((stop?'buffer':'hinge')+(Math.random()*2|0),gain,.85+power*.14+Math.random()*.14,
    0,undefined,path,path.delay,11200/(1+path.d*.17+path.wall*7));
}
