// The trenches at night have no voices in them. What gives somebody away is
// his boots, and the wearer's own pulse does the rest.
const dreadRand=soundRandom(60607);
function clubSound(a){
  if(!master||_muted||state!=='playing')return;
  const own=a===player,at=own?0:soundPath(a.x,(a.y||0)+1.2,a.z),g=own?1:1/(1+.3*at.d);
  play('collapse',.62*g,1.5,0,.3,at);play('cloth'+(dreadRand()*2|0),.9*g,.72,0,undefined,at,.004);
}
// A blow to the chest wall, and the ears close for a moment.
function startle(k){
  if(!master||!activeListener())return;
  const hit=_audio.currentTime;
  play('jolt',.95*k,.94+.1*dreadRand());
  const f=hearing.frequency;
  f.cancelScheduledValues(hit);f.setValueAtTime(21000,hit);
  f.exponentialRampToValueAtTime(5200-2600*k,hit+.05);f.exponentialRampToValueAtTime(21000,hit+.55+.3*k);
}
// A floor of low air that swells with the pulse.
function dreadful(now,active){
  const alone=mode===ALONE&&isAshline();
  if(alone&&active&&!beds.undertow&&bank.undertow)startBed('undertow');
  const bed=beds.undertow;
  if(!bed)return;
  if(!alone){bed.volume.setTargetAtTime(0,now,.1);bed.src.stop(now+.6);delete beds.undertow;return}
  const f=player.fear||0;
  bed.volume.setTargetAtTime(active?.34+.9*f:0,now,active?.4:.06);
  bed.cutoff.setTargetAtTime(150+520*f,now,.3);
  bed.pitch.setTargetAtTime(.8+.16*f+.03*Math.sin(.37*score),now,.5);
}
