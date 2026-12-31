// Time cuts from tools/bake-convoy.py. The engine and road fall silent
// independently of the speech. The pilot uses the actual flight clock.
const convoyAudio=(()=>{
  const calls={
    rolling:[0,2.51],hit:[2.56,2.21],smoke:[4.82,2.20],
    tunnel:[7.07,1.97],motor:[9.09,1.75],station:[10.89,2.60],
    signal:[13.54,3.57],return:[17.16,2.84],half:[20.05,2.63],
    final:[22.73,2.89],down:[25.67,1.59],clear:[27.31,2.21]
  };
  const flames=[{x:-3.49,z:8.11},{x:-1.81,z:24.43}];
  const contacts=['signal','tunnel','motor','station','final'];
  let last,reported,half,absent,recall,depart,source;
  function silence(){
    if(!source)return;
    if(comms===source){comms=null;radioUntil=0}
    source.stop();source=null;
  }
  function reset(){
    silence();last=reported=absent=-1;half=recall=depart=0;
  }
  reset();
  function say(key,now){
    if(!key||!bank.convoy||_muted)return;
    const [from,len]=calls[key];
    const nearby=key==='rolling'||key==='hit'||key==='smoke';
    fieldVoices.stop(now);comms?.stop();
    source=comms=play('convoy',key==='rolling'?.83:1.16,1,from,len,nearby?-.215:0,.025,nearby?9400:4100);
    radioUntil=now+len+.14;
    if(!nearby)noise(.076,.018*prefs.volume,1840);
  }
  function cue(now){
    const {hit,release}=convoyRun,stage=battle.stage,wave=battle.convoy.wave;
    // Taking over another operator resets the mixer. Resume the live
    // radio schedule without replaying the most recent contact report.
    if(last<0&&stage>=3){reported=wave;half=+(battle.convoy.eta<=30)}
    let key;
    if(score>=.27&&last<.27&&score<.82)key='rolling';
    if(score>=hit&&last<hit&&score<hit+.51){
      play('shell',1.27,.94);
      play('concussion',.63,.82,0,undefined,-.26,.009);
      play('cabMetal',1,.97,0,undefined,-.71,.053,0,.44);
      play('treeline',.97,.57,0,undefined,.37,.12,2900);
      play('shell',.61,.73,0,undefined,-.1,.256,1650);
      const f=hearing.frequency;
      f.setValueAtTime(20500,now);
      f.exponentialRampToValueAtTime(1170,now+.087);
      f.exponentialRampToValueAtTime(20800,now+1.03);
    }
    if(score>=hit+.59&&last<hit+.59&&score<release)key='hit';
    if(score>=release+1.61&&last<release+1.61&&score<release+2.45)key='smoke';
    if(stage>=3){
      if(wave>reported){reported=wave;key=contacts[wave]}
      if(!half&&battle.convoy.eta<=30){
        half=1;
        if(battle.convoy.eta>=28)key='half';
      }
      if(battle.convoy.waiting){
        if(absent<0)absent=score;
        if(score-absent>.68&&score>=recall&&now>=radioUntil&&!key){
          recall=score+9;key='return';
        }
      }else absent=-1;
    }
    if(evacuation>0){
      if(!depart){key='down';depart=1}
      if(depart===1&&rideTime()>2.07){key='clear';depart=2}
    }
    say(key,now);last=score;
  }
  function layer(name,now,live,volume,cutoff,pan,pitch=1){
    if(!beds[name]&&volume&&live&&bank[name])startBed(name);
    const b=beds[name];
    if(!b)return;
    b.volume.setTargetAtTime(live?volume:0,now,live?.09:.04);
    b.pan.setTargetAtTime(pan,now,.066);
    b.cutoff.setTargetAtTime(cutoff,now,.095);
    b.pitch.setTargetAtTime(pitch,now,.074);
  }
  function mix(now,live,room){
    if(!onPass()){
      release('diesel',now);release('passWind',now);release('wreck',now);
      return;
    }
    const {hit,stop}=convoyRun;
    const drive=1-smoothStep(score,hit,stop);
    if(score<stop+.45)layer('diesel',now,live,drive*1.17,2360-1330*drive,.047,.66+drive*.38+.018*Math.sin(score*2.1));
    else release('diesel',now);
    const open=room.open,gust=.72+.19*Math.sin(score*.61)+.092*Math.cos(score*1.75);
    const ground=1-smoothStep(rideTime(),.46,2.41);
    layer('passWind',now,live,ground*gust*(.31+open+drive),1100+2820*open,-.29*Math.cos(player.yaw),.72+gust*.29);
    if(score>hit){
      const fire=dist(player,flames[0])<dist(player,flames[1])?flames[0]:flames[1];
      const close=1/(1+.23*dist(player,fire));
      layer('wreck',now,live,ground*(.77+open)*close,880+6300*close,.81*stereo(fire));
    }else release('wreck',now);
    if(live&&downTime<0)cue(now);
    else silence();
  }
  return {mix,reset};
})();
