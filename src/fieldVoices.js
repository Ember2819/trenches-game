// A single nearby speaker at a time. The first lead answers hand signals.
// The teacher can call out from the ward and get separated on the way out.
// All times on the mixer are in audio seconds, never simulation ticks.
const fieldVoices=(()=>{
  const clips={
    moving:[.090,.785],onIt:[.965,.659],past:[1.714,1.355],reload:[3.159,1.230],
    mags:[4.479,1.300],set:[5.869,.795],gotIt:[6.754,.652],over:[7.496,1.755],
    walk:[9.341,1.667],behind:[11.098,1.445],wait:[12.633,1.743]
  };
  const replies=['moving','onIt','gotIt'];
  // Read the clean voice once. Use vowel energy so distant and muffled
  // words move the lips as much as nearby ones, without live audio analysis.
  let envelope;
  function decode(buffer){
    const samples=buffer.getChannelData(0),step=Math.round(buffer.sampleRate/100);
    envelope=new Float32Array(Math.ceil(samples.length/step));
    let low=0;
    for(let k=Math.floor(clips.over[0]*100);k<envelope.length;k++){
      let power=0;
      const end=Math.min(samples.length,(k+1)*step);
      for(let i=k*step;i<end;i++){
        low+=.126*(samples[i]-low);
        power+=low*low;
      }
      envelope[k]=Math.min(1,Math.max(0,(Math.sqrt(power/step)-.004)*7.7));
    }
  }
  function syllable(now){
    if(!voice||!envelope||voice.path.speaker!==civilians[0])return;
    // Lead the recorded vowel by one frame plus the jaw's response time.
    const t=now-voice.start+.036;
    const k=Math.floor(100*(voice.offset+t));
    voice.path.speaker.speech=t>=0&&now<voice.end?
      .25*(envelope[k-1]+2*envelope[k]+envelope[k+1])||0:0;
  }
  let voice,ready,reply,marked,blocked,again,called,released,behind,lost,waited,reloads,nextReload;
  function reset(){
    if(voice)voice.path.speaker.speech=0;
    voice=marked=null;ready=reply=again=reloads=nextReload=0;blocked=lost=-1;
    called=released=behind=waited=false;
  }
  reset();
  const busy=now=>now<ready;
  const valid=a=>a?.active&&a.hp>0&&a.queue==null;
  const gain=p=>1/((1+Math.max(0,p.d-1.25)*.17)*(1+1.68*p.wall));
  const hz=p=>14500/(1+p.d*.036+7*p.wall);
  const source=a=>soundPath(a.x,a.y+(a.bound?1.08:1.49-.34*a.crouch),a.z,7700);
  function stop(now){
    if(!voice)return;
    const {path,src}=voice;
    path.speaker.speech=0;
    path.stopped=true;
    path.level.setTargetAtTime(0,now,.009);
    src.stop(now+.05);
    ready=now+.12;voice=null;
  }
  function say(now,a,key,strength=1){
    if(!valid(a)||busy(now)||now<radioUntil||worldVoices.length>26)return false;
    const path=source(a);
    if(path.d>11||gain(path)<.19)return false;
    path.speaker=a;
    const [offset,len]=clips[key],delay=path.delay+.03;
    const src=play('field',strength,1,offset,len,path,delay,hz(path));
    if(!src)return false;
    path.level.value=gain(path);
    const start=now+delay;
    if(voice)voice.path.speaker.speech=0;
    voice={path,src,start,offset,end:start+len,origin:a.origin,probe:now+.105};
    ready=voice.end+.38;
    return true;
  }
  function follow(channel,now){
    const p=channel.path;
    if(voice?.path!==p)return;
    // Reports stay at the point of emission. Longer utterances travel
    // with the actor, including through a door that just swung shut.
    const a=p.speaker;
    if(now>=voice.probe){
      const next=source(a);
      p.wall=next.wall;p.d=next.d;
      p.level.setTargetAtTime(gain(next),now,.048);
      channel.hz=hz(next);channel.rear=-1;
      voice.probe=now+.105;
      voice.bendX=next.x-a.x;voice.bendZ=next.z-a.z;
    }
    p.x=a.x+(voice.bendX||0);p.z=a.z+(voice.bendZ||0);
    p.y=a.y+(a.bound?1.08:1.49-.34*a.crouch)+level*3.82;
  }
  function mark(){
    if(!master||!activeListener()||!valid(allies[0]))return;
    const now=_audio.currentTime;
    marked={origin:allies[0].origin,at:now};
    blocked=-1;
    if(now>=again&&say(now,allies[0],replies[reply%3],1.07)){
      reply++;again=now+2.75;
    }
  }
  function report(now,a){
    if(marked){
      if(a.origin!==marked.origin||order||now-marked.at>5.55)marked=null;
      else{
        const report=postReport(a);
        if(report==='past'){
          if(blocked<0)blocked=now;
          if(now-blocked>.56&&say(now,a,report))marked=null;
        }else{
          blocked=-1;
          if(report==='set'&&now-marked.at>1.9&&say(now,a,report,.86))marked=null;
        }
      }
    }
    if(a.reload>=0&&a.reload<.21&&now>=nextReload&&say(now,a,reloads%2?'mags':'reload',1.17)){
      reloads++;nextReload=now+10;
    }
  }
  function escort(now,a){
    const d=dist(a,player);
    if(a.bound){
      if(!called&&d>2.6&&d<9.6&&!a.releaseProgress&&elapsed>2.1&&
         now-tailTime>1.2&&!remaining&&say(now,a,'over',1.24))called=true;
      return;
    }
    if(!released){
      released=true;
      if(a.riseTime>0&&say(now,a,'walk',.88))behind=true;
    }
    if(rescued!==2||player.stair)return;
    if(!behind&&d>1.4&&d<4.25&&a.walk>.32&&now-tailTime>1&&say(now,a,'behind',.88))behind=true;
    if(d<5.6)lost=-1;
    else if(lost<0)lost=now;
    else if(!waited&&now-lost>1.15&&say(now,a,'wait',1.27))waited=true;
  }
  function mix(now,active){
    if(voice){
      const a=voice.path.speaker;
      if(!active||!valid(a)||voice.origin!==a.origin)stop(now);
      else if(now>=voice.end){a.speech=0;voice=null}
    }
    if(!active||!bank.field||isVersus())return;
    if(valid(allies[0]))report(now,allies[0]);
    if(level===3&&valid(civilians[0]))escort(now,civilians[0]);
  }
  return {mix,reset,mark,stop,follow,busy,decode,syllable};
})();
