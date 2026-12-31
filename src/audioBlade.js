// Handling of the butterfly knife. Parts: 0 the tang on its pins, 1 the
// handles closing on each other, 2 the whole thing landing in the palm.
const bladeRand=soundRandom(41077);
function knifeClick(part,level=1){
  if(!master||_muted||state!=='playing')return;
  const k=bladeRand()*3|0;
  play(['knifeTang','knifeShut','knifeCatch'][part]+k,.34*level,.96+.08*bladeRand(),0,undefined,.12);
}
function knifeSwing(a,kind){
  if(!master||_muted||state!=='playing')return;
  const own=a===player,at=own?[.35,-.35,.15,.06][kind]:soundPath(a.x,(a.y||0)+1.2,a.z),g=own?1:1/(1+.4*at.d);
  play('knifeAir'+(bladeRand()*3|0),[.5,.5,.6,.42][kind]*g,(kind===3?.86:1)*(.95+.1*bladeRand()),0,undefined,at,.035,0,own?-at:undefined);
  if(own)strapSound(.5,.14);
}
function knifeWound(a,deep){
  if(!master||_muted||state!=='playing')return;
  const own=a===player,at=own?0:soundPath(a.x,(a.y||0)+1.2,a.z),g=own?1.1:1/(1+.3*at.d);
  play('knifeCut'+(bladeRand()*2|0),(deep?1:.86)*g,(deep?.86:1)*(.95+.1*bladeRand()),0,undefined,at);
  play('collapse',(deep?.44:.28)*g,1.62,0,.24,at,.02);
}
function knifeScrape(){
  if(!master||_muted||state!=='playing')return;
  play('knifeScrape',.4,.94+.12*bladeRand(),0,undefined,.05);
}
