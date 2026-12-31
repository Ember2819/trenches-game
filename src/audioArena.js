// The boardwalk, control room and station use the same mixer as the
// original maps. Crossfade on the audio clock when a deployment changes.
const arenaSound=(()=>{
  const rand=soundRandom(4123);
  let lastRoll=-1,nextTrain=5,train;
  function release(name,now){
    const bed=beds[name];
    if(!bed)return;
    bed.volume.setTargetAtTime(0,now,.022);
    bed.src.stop(now+.16);delete beds[name];
  }
  /*@@include(audioConvoy.js)*/
  function reset(){
    convoyAudio.reset();
    lastRoll=-1;nextTrain=7+rand()*4;
    train?.stop();train=null;
  }
  function mix(now,live,active,room){
    const rig=isRig(),metro=inMetro(),air=room.air;
    if(!rig)release('squall',now);
    if(!metro)release('vent',now);
    convoyAudio.mix(now,live,room);
    if(!rig&&!metro)return;
    const name=rig?'squall':'vent';
    if(!beds[name]&&bank[name])startBed(name);
    const bed=beds[name];
    if(!bed)return;
    const gust=.5+.33*Math.sin(score*.61+.7*Math.sin(score*.12))+.17*Math.sin(score*1.71);
    const gain=rig?(.31+.69*air)*(.68+.51*gust):.84+.28*room.near+.07*gust;
    bed.volume.setTargetAtTime(live?gain:0,now,live?.2:.05);
    bed.cutoff.setTargetAtTime(rig?510+6700*air:1600+760*room.near,now,.16);
    bed.pitch.setTargetAtTime(rig?.84+.27*gust:1,now,.35);
    bed.pan.setTargetAtTime(rig?-.22*Math.cos(player.yaw+.29)*gust:-.42*room.side,now,.2);
    if(!active){
      if(train){train.stop();train=null}
      if(districtSound){districtSound.stop();districtSound=null}
      return;
    }
    if(rig){
      // A distant thunderclap follows the light. A skipped frame or
      // late join can never queue multiple rolls.
      const storm=map.floors[0].storm;
      const front=score-storm.start-storm.lag,index=Math.floor(front/storm.period);
      if(index>lastRoll){
        lastRoll=index;
        if(front%storm.period<.6)play('roll',(.71+.75*air),.67+rand()*.17,0,undefined,
          .38*Math.sin(player.yaw+(storm.yaw??.85)),0,720+900*air);
      }
    }
    if(now<radioUntil||fieldVoices.busy(now)||now-tailTime<.7)return;
    if(metro&&score>=nextTrain){
      nextTrain=score+18+rand()*19;
      const pan=.38*Math.cos(player.yaw);
      train=play('rail',.8,.82+.26*rand(),0,undefined,-pan,0,1490,pan);
    }
    if(score<nextDetail)return;
    nextDetail=score+5+rand()*10;
    const key=rig?'settling'+(rand()*2|0):rand()<.7?'drip':'arc'+(rand()*2|0);
    districtSound=play(key,rig?.58:.45,.7+.4*rand(),0,undefined,(rand()-.5)*1.05,0,rig?970+1500*air:4700);
  }
  return {mix,reset,release};
})();
