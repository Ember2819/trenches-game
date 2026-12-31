// A breath is two close-microphone takes with a variable pause between.
// The third value balances the individual peaks before distance to the
// mic and effort are applied. Split inhales from exhales so a hard run
// can actually change pace, instead of speeding up a recording on a loop.
const respiration=(()=>{
  const random=soundRandom(173),quietIn=[[.25,.95,1.26],[9.52,.94,5.1],[11.34,.83,5.7],[15.06,.78,5.2]],
    quietOut=[[1.71,1.1,.61],[3.53,.99,.52],[5.22,.99,.44],[14.13,.9,.37],[15.93,.87,.38]],
    deepIn=[[18.69,.85,3.6],[.25,.95,1.37],[9.52,.94,5.1]],
    deepOut=[[6.95,.91,.29],[8.72,.92,.32],[10.54,.92,.32],[12.33,.96,.29],[17.76,.91,.29]],
    quickIn=[[20.94,.44,2.14],[21.88,.4,2.4],[22.79,.32,2.33],[23.54,.38,2.6]],
    quickOut=[[19.6,.55,.41],[20.43,.48,.18],[21.36,.48,.46],[22.29,.46,.2],[23.11,.41,.5],[24.02,.44,.33]];
  let source=null,prevIn=null,prevOut=null;
  function stop(){
    if(source){source.stop();source=null}
  }
  function sound(p,out){
    if(!bank.breathing||!activeListener()||!master||!prefs.breathing)return;
    const t=p.effort;
    const pool=out?t>.71?quickOut:t>.26?deepOut:quietOut:t>.71?quickIn:t>.26?deepIn:quietIn;
    let index=random()*pool.length|0;
    if(pool[index]===(out?prevOut:prevIn))index=(index+1)%pool.length;
    const take=pool[index];
    if(out)prevOut=take;else prevIn=take;
    const [offset,len,level]=take,now=_audio.currentTime;
    const quiet=now<radioUntil||fieldVoices.busy(now)||now-tailTime<.23;
    const strength=(3.26+t*3.82)*(1-p.ads*(.73-.32*t))*(quiet?.28:1);
    const pitch=.88+.096*random()+.073*t;
    const duration=Math.min(len,pitch*(1.88-1.26*t));
    source=play('breathing',level*strength*prefs.breathing,pitch,offset,duration,out?.052:-.025,0,out?4350:5100);
  }
  return {stop,sound};
})();
