// The bow, from field recordings: limbs and string taking the load, the
// release, the nock clicking on, and an arrow finding whatever it finds.
const bowRand=soundRandom(90217);
function bowVoice(name,level,a,{rate=1,near=.35,len,side=0,delay=0}={}){
  if(!master||_muted||state!=='playing')return;
  const own=a===player,at=own?side:soundPath(a.x,(a.y||0)+1.35,a.z),g=own?1:(1-.55*at.wall)/(1+near*at.d);
  if(level*g<.012)return;
  play(name,level*g,rate*(.95+.1*bowRand()),0,len,at,delay+(own?0:at.delay),own?0:15000/(1+.07*at.d+6*at.wall));
}
const bowDrawSound=a=>bowVoice('bow_draw'+(bowRand()*2|0),.62,a,{rate:1.12,near:.5,side:.1});
const bowStrain=a=>bowVoice('bow_strain',.3,a,{near:.7,side:.12});
const bowLoose=(a,power=1)=>bowVoice('bow_loose'+(bowRand()<.6?0:1),.5+.5*power,a,{rate:.9+.14*power,near:.2,side:-.06});
const bowNock=a=>bowVoice('bow_nock'+(bowRand()*3|0),.42,a,{near:.8,side:.08});
// wood, plaster, earth or metal.
let arrowAt=-1;
function arrowThud(type,x,y,z){
  if(!master||_muted||state!=='playing')return;
  const path=soundPath(x,y,z);
  if(path.d>32||_audio.currentTime-arrowAt<.02)return;
  arrowAt=_audio.currentTime;
  const name=type==='wood'?'bow_plank0':type==='metal'?'bow_sheet':type==='stone'?'bow_plank0':'bow_butt'+(bowRand()*3|0);
  play(name,(type==='metal'?.62:type==='earth'?.72:.85)*(1-.6*path.wall)/(1+.15*path.d),(type==='stone'?1.24:1)*(.93+.14*bowRand()),
    0,undefined,path,.004+path.delay,14500/(1+.08*path.d+7*path.wall));
}
function arrowWhiz(side,amount){
  if(!master||_muted)return;
  play('bow_whiz'+(bowRand()*3|0),.3+.55*amount,.96+.12*bowRand(),0,undefined,-side*.8,0,0,side*.8);
}
