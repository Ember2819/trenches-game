// What a rifle does when it is turned over in idle hands. Every gun has its
// own routine, and what can be handled is handled: magazines leave the well,
// turrets click round, bolts are drawn on a live round.
//
// gun     camera space, [seconds, x, y, z, pitch, yaw, roll]
// mag     off its seat in the gun's own frame, [seconds, x, y, z, rx, ry, rz]
// act     how far the action is drawn and how far its handle is turned
// hand    the support hand's stations, from arms.kit
function glide(keys,steady=false){
  const n=keys[0].length,out=new Float64Array(n-1),last=keys.length-1;
  // Smooth through every key. A steady track never swings past one, which
  // is what a part against a stop has to do.
  const slope=keys.map((k,i)=>k.map((v,j)=>{
    if(!i||i===last)return 0;
    const a=keys[i-1],b=keys[i+1],before=v-a[j],after=b[j]-v;
    if(steady&&before*after<=0)return 0;
    const m=(b[j]-a[j])/(b[0]-a[0]);
    if(!steady)return m;
    const most=3*Math.min(Math.abs(before)/(k[0]-a[0]),Math.abs(after)/(b[0]-k[0]));
    return Math.sign(m)*Math.min(Math.abs(m),most);
  }));
  return t=>{
    let i=0;while(i<last-1&&t>keys[i+1][0])i++;
    const a=keys[i],b=keys[i+1],d=b[0]-a[0],k=clamp((t-a[0])/d),r=1-k;
    for(let j=1;j<n;j++)out[j-1]=r*r*((1+2*k)*a[j]+k*d*slope[i][j])+k*k*((3-2*k)*b[j]-r*d*slope[i+1][j]);
    return out;
  };
}
// Stations shared by the inspections here and the reloads in reloads.js.
const moves=(()=>{
const kit=arms.kit,wellOf=i=>variants[i].well;
const onMag=i=>kit.moved(kit.way.mag,0,wellOf(i).y+47,wellOf(i).z+125);
// A shared station between the guard and the magazine, e of the way there.
const via=(i,name,e)=>kit.moved(kit.way[name],0,(wellOf(i).y+47)*e,kit.fore(i)*(1-e)+(wellOf(i).z+125)*e);
const takeMag=(i,from,to)=>kit.transfer.map((k,j)=>[from+(to-from)*k.t,
  j?j<5?via(i,['','peel','clear','near','close'][j],ease(.02,.53,k.t)):onMag(i):kit.rest(i)]);
const leaveMag=(i,from,to)=>takeMag(i,0,1).reverse().map(([t,row])=>[from+(to-from)*(1-t),row]);
// Off the side, under the floor plate and up into it. Lands .18 s in.
const PLATE=[0,-28,16,-22,-8,-14,0,45],HEEL=[0,0,0,-29,0,-24,0,0];
const under=(i,name)=>kit.moved(kit.way[name],0,PLATE[i],wellOf(i).z+125+HEEL[i]);
const tapMag=(i,t)=>[[t,onMag(i)],[t+.05,under(i,'slip')],[t+.13,under(i,'below')],[t+.166,under(i,'wind')],[t+.18,under(i,'heel')],[t+.225,under(i,'heel')]];
const homeward=(i,t)=>[[t,via(i,'fall',.8)],[t+.16,via(i,'swing',.5)],[t+.36,via(i,'clear',.1)],[t+.45,via(i,'peel',0)],[t+.53,kit.rest(i)]];
// Out of the well before it moves sideways, then feed lips to the light.
const shown=(from,at,to,pose,sway)=>[[from,0,0,0,0,0,0],[from+.09,0,-24,0,0,0,0],[from+.19,0,-88,2,0,0,.03],
  [at,...pose],[to,...pose.map((v,j)=>v+(sway?.[j]||0))],[to+.2,0,-104,4,0,0,.06],[to+.29,0,-80,0,0,0,0],[to+.36,0,-74,0,0,0,0],[to+.45,0,0,0,0,0,0]];
// Reach over the top cover and hook the handle on the far side.
const hook=(x,y,z)=>kit.work(x,y,z,[.9,-.3,-.3],[-.28,-.95,.05],[0,.55,.1,.35],[0,.2,.8,0]);
const flat=[[0,0,.3,.7],[0,0,1,0]];
return {kit,wellOf,onMag,via,takeMag,leaveMag,tapMag,homeward,shown,hook,under,flat};
})();
const routines=(()=>{
const {kit,onMag,via,takeMag,leaveMag,tapMag,homeward,shown,hook,under,flat}=moves;
const pinched=[[0,.62,.1,.28],[0,.55,.45,0]];
const start=[0,99,-79,-326,.097,.5,-.281],finish=t=>[t,78,-122,-298,.116,.216,-.034];
return [
  { // M4. Strip the magazine, read the top round, slap it back in, and over to the port.
    gun:[start,[.42,88,-46,-392,.13,.95,-.25],[.8,70,-30,-396,.2,.92,-.36],[.98,62,-42,-392,.16,.93,-.43],[1.25,84,-14,-384,.25,1,-.28],
      [1.72,78,-10,-376,.29,.95,-.22],[2.02,64,-28,-370,.22,.86,-.4],[2.2,66,-12,-370,.28,.86,-.35],[2.46,66,-14,-368,.29,.82,-.33],
      [2.78,38,-66,-335,.24,.46,.11],[3.12,-26,-65,-275,.53,.1,.7],[3.42,-74,-56,-228,.84,-.17,1.04],[3.74,-72,-60,-222,.84,-.15,1.08],
      [4.05,-22,-86,-258,.52,-.03,.69],[4.32,44,-112,-300,.23,.12,.22],finish(4.55)],
    mag:shown(.9,1.38,1.76,[-104,-64,62,.1,.62,.78],[10,-2,0,-.05,-.42,.14]),
    hand:i=>[[0,kit.rest(i)],...takeMag(i,.34,.86),[2.21,onMag(i)],...tapMag(i,2.24),...homeward(i,2.52)]
  },
  { // Viper. Snug the can down by hand, then a quick look at the action.
    gun:[start,[.36,74,-34,-352,.34,.86,-.2],[.72,40,-52,-318,.62,.9,-.16],[1,38,-50,-314,.64,.86,-.04],[1.28,40,-52,-316,.63,.92,-.2],[1.56,38,-49,-314,.65,.86,-.04],
      [1.9,60,-40,-344,.4,.82,-.2],[2.3,24,-60,-304,.4,.34,.3],[2.68,-52,-52,-236,.74,-.2,.98],[3,-56,-56,-228,.76,-.16,1.04],
      [3.34,-6,-88,-270,.42,.02,.56],[3.62,50,-114,-304,.2,.14,.12],finish(3.85)],
    hand:i=>{
      const can=a=>kit.twisted(kit.moved(kit.way.guard,2,4,-150),a);
      return [[0,kit.rest(i)],[.34,kit.rest(i)],[.5,kit.moved(kit.way.peel,-14,0,-60)],[.74,can(-.32)],[.78,can(-.32)],[1,can(.42)],
        [1.08,kit.moved(can(.3),-15,-5,0)],[1.22,kit.moved(can(-.3),-13,-3,0)],[1.28,can(-.32)],[1.32,can(-.32)],[1.56,can(.42)],[1.62,can(.42)],
        [1.86,kit.moved(kit.way.peel,-14,0,-60)],[2.1,kit.rest(i)]];
    }
  },
  { // Kestrel. Two clicks on the elevation turret, then check the action.
    gun:[start,[.42,84,-62,-352,.12,.72,-.2],[.8,60,-94,-330,.04,.46,.06],[1.2,56,-97,-324,.05,.42,.1],[1.7,58,-94,-326,.05,.44,.07],
      [2.1,56,-78,-330,.2,.42,.16],[2.5,-12,-66,-286,.5,.08,.66],[2.9,-60,-60,-246,.78,-.16,.98],[3.3,-60,-63,-238,.8,-.14,1.03],
      [3.68,-10,-90,-272,.46,0,.62],[3.98,52,-114,-302,.2,.14,.14],finish(4.2)],
    hand:i=>{
      const turret=(a,up=0)=>{const r=kit.work(-92,92+up,-78,[.78,.1,-.6],[-.1,-.98,-.1],...pinched);return kit.moved(r,0,0,a*26)};
      return [[0,kit.rest(i)],[.3,kit.rest(i)],[.44,via(i,'peel',0)],[.62,kit.work(-150,30,-150,[.62,.4,-.68],[.5,-.86,.1],...flat)],[.86,turret(-.4,10)],[.94,turret(-.4)],[1.16,turret(.35)],
        [1.24,turret(.2,12)],[1.36,turret(-.4,8)],[1.42,turret(-.4)],[1.62,turret(.35)],[1.7,turret(.35)],[1.9,kit.work(-150,34,-150,[.62,.4,-.68],[.5,-.86,.1],...flat)],[2.12,via(i,'peel',0)],[2.3,kit.rest(i)]];
    }
  },
  { // Jackal. Rock the magazine out and back, then draw the handle on a live round.
    gun:[start,[.42,88,-40,-380,.18,.84,-.3],[.8,64,-26,-372,.34,.72,-.4],[1,56,-34,-370,.3,.72,-.5],[1.28,80,-6,-366,.36,.8,-.32],
      [1.72,74,-4,-360,.4,.76,-.26],[2.06,58,-22,-360,.3,.68,-.44],[2.24,62,-6,-360,.38,.68,-.38],[2.6,30,-64,-318,.3,.3,.24],
      [2.95,-30,-82,-300,.44,0,.74],[3.24,-42,-80,-292,.52,-.07,.9],[3.6,-45,-78,-288,.55,-.09,.94],[3.72,-42,-86,-296,.49,-.05,.88],
      [4.05,10,-98,-280,.32,.06,.4],[4.35,60,-118,-300,.16,.18,.06],finish(4.55)],
    mag:[[.88,0,0,0,0,0,0],[.99,0,-14,-15,.42,0,0],[1.1,-4,-70,-34,.5,0,.05],[1.4,-100,-62,46,.22,.58,.78],[1.8,-90,-64,46,.18,.2,.92],
      [2.02,-6,-74,-32,.52,0,.08],[2.12,0,-14,-15,.42,0,0],[2.17,0,-13,-14,.4,0,0],[2.25,0,0,0,0,0,0]],
    act:[[3.18,0,0],[3.3,46,0],[3.62,48,0],[3.665,0,0]],
    hand:i=>{
      const over=(d,up=0)=>hook(-84,84+up,-104+d);
      return [[0,kit.rest(i)],...takeMag(i,.34,.84),[2.27,onMag(i)],...leaveMag(i,2.32,2.62).slice(0,4),[2.8,kit.work(-150,70,-150,[.7,.3,-.6],[.3,-.92,.1],...flat)],
        [3.06,over(0,14)],[3.17,over(0)],[3.3,over(46)],[3.62,over(48)],[3.7,over(40,16)],[3.88,kit.work(-150,70,-130,[.7,.3,-.6],[.3,-.92,.1],...flat)],[4.12,via(i,'peel',0)],[4.28,kit.rest(i)]];
    }
  },
  { // Breaker. The heel of the hand under the box, twice, then the firing
    // hand comes off the grip to show the shell in the port.
    gun:[start,[.42,86,-44,-372,.2,.86,-.3],[.86,72,-34,-364,.26,.8,-.4],[1.04,72,-20,-364,.3,.8,-.36],[1.32,72,-22,-364,.3,.78,-.36],
      [1.7,40,-62,-322,.28,.36,.16],[2.1,-22,-82,-300,.44,.02,.7],[2.44,-38,-80,-292,.52,-.06,.88],[2.98,-42,-77,-288,.55,-.08,.92],[3.12,-38,-86,-298,.48,-.04,.86],
      [3.5,14,-98,-284,.3,.08,.36],[3.8,62,-118,-300,.16,.18,.04],finish(4)],
    act:[[2.4,0,0],[2.56,58,0],[2.96,60,0],[3.01,0,0]],take:t=>ease(1.98,2.34,t)-ease(3.02,3.36,t),
    hand:i=>{
      return [[0,kit.rest(i)],...takeMag(i,.34,.76),...tapMag(i,.82).slice(1,5),[1.12,under(i,'wind')],[1.18,kit.moved(under(i,'wind'),0,-14,0)],[1.27,under(i,'heel')],[1.32,under(i,'heel')],
        ...homeward(i,1.4)];
    }
  },
  { // Hornet. Lock the handle back, look at the chamber, slap it home.
    gun:[start,[.42,84,-50,-356,.18,.72,-.16],[.8,66,-66,-338,.22,.52,-.1],[1.12,62,-68,-320,.24,.5,-.06],[1.4,30,-70,-300,.36,.26,.34],
      [1.72,-40,-58,-248,.68,-.14,.92],[2.1,-44,-60,-240,.7,-.12,.96],[2.46,30,-74,-300,.3,.32,.24],[2.72,58,-70,-322,.18,.48,.08],
      [2.86,58,-88,-318,.12,.46,.14],[3.1,62,-84,-316,.17,.4,.06],[3.4,72,-106,-304,.14,.28,0],finish(3.7)],
    act:[[.92,0,0],[1.16,84,0],[1.24,84,-.36],[2.77,84,-.36],[2.79,84,0],[2.83,0,0]],
    hand:i=>{
      const knob=(d,up=0)=>kit.work(-118,24+up,-196+d,[.62,.22,-.75],[.52,-.84,.16],[0,.6,.1,.3],[0,.4,.6,0]);
      return [[0,kit.rest(i)],[.34,kit.rest(i)],[.5,via(i,'peel',0)],[.68,kit.work(-140,40,-210,[.5,.4,-.76],[.5,-.85,-.1],...flat)],[.84,knob(0,8)],[.92,knob(0)],[1.16,knob(84)],[1.25,knob(84,10)],
        [1.42,kit.work(-140,20,-150,[.5,.4,-.76],[.5,-.85,-.1],...flat)],[1.66,via(i,'peel',0)],[1.8,kit.rest(i)],[2.3,kit.rest(i)],[2.42,via(i,'peel',0)],
        [2.62,kit.work(-104,96,-112,[.42,.34,-.84],[.3,-.93,-.1],[0,0,.22,.78],[0,0,1,0])],[2.7,kit.work(-90,100,-108,[.42,.34,-.84],[.3,-.93,-.1],[0,0,.22,.78],[0,0,1,0])],
        [2.78,kit.work(-64,42,-104,[.42,.2,-.88],[.3,-.93,-.1],[0,0,.22,.78],[0,0,1,0])],[2.86,kit.work(-78,-10,-120,[.42,.2,-.88],[.3,-.93,-.1],[0,0,.22,.78],[0,0,1,0])],
        [3.06,via(i,'peel',0)],[3.24,kit.rest(i)]];
    }
  },
  { // Warden. Half a stroke on a live shell, then count the spares on the flank.
    gun:[start,[.4,60,-70,-320,.26,.4,.1],[.76,-20,-66,-268,.56,.02,.72],[1.08,-52,-60,-240,.72,-.14,.96],[1.66,-54,-62,-236,.73,-.13,.98],[1.84,-44,-68,-250,.66,-.1,.9],
      [2.2,40,-52,-330,.26,.5,.02],[2.5,72,-40,-372,.16,.86,-.26],[2.9,68,-36,-366,.18,.84,-.3],[3.3,68,-40,-362,.18,.8,-.28],
      [3.7,72,-90,-316,.14,.42,-.1],finish(4)],
    act:[[1.02,0,0],[1.24,38,0],[1.64,40,0],[1.72,0,0]],
    hand:i=>{
      const shell=(z,near=0)=>kit.work(-108-near*26,-142-near*16,z+84,[.36,.8,-.48],[.86,-.4,.1],[0,.12,.28,.6],[0,0,1,0]);
      return [[0,kit.rest(i)],[2.12,kit.rest(i)],[2.28,via(i,'peel',0)],[2.46,shell(-118,1)],[2.56,shell(-118)],[2.62,shell(-118)],[2.7,shell(-104,.6)],[2.8,shell(-92)],[2.86,shell(-92)],
        [2.94,shell(-80,.6)],[3.04,shell(-68)],[3.1,shell(-68)],[3.3,shell(-90,1.4)],[3.52,via(i,'peel',0)],[3.68,kit.rest(i)]];
    }
  },
  { // Longbow. Lift the bolt, look at the brass, push it home and turn it down.
    gun:[start,[.4,60,-88,-360,.2,.2,.08],[.78,-20,-92,-352,.24,-.26,.3],[1.1,-62,-92,-340,.26,-.46,.4],[1.5,-78,-90,-330,.27,-.54,.46],[2.1,-82,-88,-326,.29,-.57,.5],[2.42,-64,-94,-340,.25,-.44,.4],
      [2.8,4,-94,-356,.22,-.06,.2],[3.2,52,-78,-352,.17,.42,-.04],[3.55,70,-70,-346,.13,.58,-.2],finish(4)],
    act:[[.98,0,0],[1.12,0,1.13],[1.18,2,1.13],[1.42,62,1.13],[2.08,66,1.13],[2.3,0,1.13],[2.34,0,1.13],[2.5,0,0]],
    take:t=>ease(.62,.94,t)-ease(2.56,2.86,t),
    hand:i=>[[0,kit.rest(i)],[4,kit.rest(i)]]
  }
].map((r,i)=>({gun:glide(r.gun),mag:r.mag?glide(r.mag,true):null,act:r.act?glide(r.act,true):null,take:r.take,hand:kit.path(...r.hand(i))}));
})();
