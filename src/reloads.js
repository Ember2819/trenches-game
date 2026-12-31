// How a magazine is changed, on the clock the sounds keep: grasp .43, seat
// 1.55, heel of the hand 1.76, bolt after that. An empty gun is handled
// differently from one with rounds left, and by each gun in its own way.
//
// gun     camera space, [seconds, x, y, z, pitch, yaw, roll]
// carry   the magazine in the support hand, off its seat in the gun's frame
// reach   the hand's own way while it holds nothing: to the belt, and after
//         the seat over the top of the receiver to the handle
const reloads=(()=>{
  const {kit,wellOf,onMag,via,hook,under,flat}=moves;
  // Where the hand meets the next magazine, low on the left hip.
  const BELT=[-152,-486,143,.29,.41,-.36];
  const held=[
    [92,-36,-322,.22,.7,-.6],[86,-18,-322,.28,.68,-.7],[104,-30,-330,.3,.82,-.64],[92,-26,-326,.3,.64,-.58],
    [90,-28,-326,.31,.66,-.58],[86,-18,-322,.27,.66,-.68],null,[104,-32,-334,.28,.8,-.64]];
  // Up to the light, tug, away. The muzzle comes back towards the threat
  // while the hand is at the belt, and the well turns to meet it again.
  const raise=[[0,0,-8,18,-.07,-.18,.13],[.22,5,7,0,.01,.01,.02],[.42,0,3,0,.03,.05,-.05]];
  const meet=[[.83,15,-10,12,-.01,-.15,.18],[1.1,3,9,-6,.1,.02,.01],[1.26,-1,6,-6,.08,.05,-.05],[1.41,-7,3,-4,.05,.09,-.1],[1.55,-6,-3,-2,.03,.08,-.1],[1.75,0,1,0,.02,.03,-.05]];
  const settle=[[2.02,3,-3,2,-.02,-.05,.08],[2.4,0,-4,4,-.02,-.08,.12]];
  const ways={
    hand:[...raise,[.51,2,-15,2,-.06,.03,-.11],[.63,6,13,-5,.11,-.01,.07],...meet,...settle],
    toss:[...raise,[.51,2,-15,2,-.06,.03,-.11],[.62,10,10,-5,.1,-.06,.12],[.74,-8,4,0,.05,.06,-.08],...meet,...settle],
    // Wound up to the right, then whipped over so that it flies out.
    flick:[[0,0,-8,18,-.07,-.18,.13],[.17,20,17,-8,.11,-.2,.36],[.3,-30,-6,-6,-.05,.2,-.5],[.39,-24,6,-2,.07,.14,-.34],[.56,2,-6,4,.03,-.02,0],...meet,...settle],
    knock:[[0,0,-8,18,-.07,-.18,.13],[.26,8,8,0,.02,-.03,.06],[.62,10,-4,8,.01,-.1,.14],[.88,2,8,-2,.08,.03,-.03],[1.02,-6,2,4,.03,.08,-.14],
      [1.09,6,10,-16,.13,-.05,.02],[1.24,0,4,-4,.09,.05,-.07],[1.44,-6,2,-4,.05,.09,-.1],[1.55,-6,-3,-2,.03,.08,-.1]]
  };
  // Then over the top: the port rolls into view and the handle is let go.
  const rack=[[1.98,34,-58,-318,.33,.26,.3],[2.1,24,-60,-306,.37,.17,.42],[2.17,26,-60,-304,.38,.18,.4],[2.24,32,-68,-316,.29,.22,.32],[2.5,62,-62,-318,.22,.36,.04],[2.95,90,-60,-312,.16,.42,-.12]];
  const out=[[.44,0,0,0,0,0,0],[.52,0,-52,0,0,0,0],[.57,-3,-104,3,0,.02,-.03],[.67,-52,-238,54,.12,.2,-.2],[.8,...BELT],[.88,...BELT]];
  const home=[[1.05,-104,-246,76,.27,.52,-.08],[1.19,-72,-176,46,.23,.44,.05],[1.34,-15,-110,9,.08,.11,-.03],[1.43,0,-86,0,0,0,0],[1.48,0,-62,0,0,0,0],[1.55,0,0,0,0,0,0]];
  // The curved magazine hooks in at the front and rocks back on its catch.
  const rockOut=[[.44,0,0,0,0,0,0],[.53,0,-14,-15,.42,0,0],[.6,-4,-70,-34,.5,0,.05],[.68,-54,-240,40,.3,.2,-.16],[.8,...BELT],[.88,...BELT]];
  const rockIn=[[1.05,-102,-240,66,.32,.5,-.06],[1.19,-66,-160,22,.4,.36,.08],[1.35,-8,-82,-32,.54,.04,.05],[1.44,0,-15,-16,.44,0,0],[1.5,0,-13,-14,.4,0,0],[1.55,0,0,0,0,0,0]];
  // The fresh one comes in behind the spent one and drives it off its catch.
  const strike=[[.74,...BELT],[.9,-96,-196,96,.3,.5,.1],[.985,-52,-104,82,.16,.26,.16],[1.035,-24,-66,34,.3,.12,.08],[1.1,-22,-74,-26,.6,.08,.06],[1.22,-20,-104,-48,.66,.08,.06]];
  const over=(d,up=0)=>hook(-84,84+up,-104+d);
  // The Breaker's sight is in the way of that. Its handle is drawn by the
  // firing hand, once the other is back on the guard.
  const reachOver=[[2.02,28,-34,-324,.3,.5,-.1],[2.3,8,-56,-308,.4,.2,.36],[2.45,-2,-56,-300,.44,.12,.46],[2.5,2,-58,-304,.43,.14,.42],[2.68,36,-66,-318,.28,.24,.2],[3.05,92,-58,-312,.16,.44,-.12]];
  // The grasp of the next magazine, seen from the gun.
  const seat=new V(0,-47,-125),turn=new T.Quaternion(),wrist=new V(),grasp=new T.Quaternion();
  function atBelt(i){
    const [x,y,z,rx,ry,rz]=BELT,r=kit.way.mag.slice(),w=wellOf(i);
    turn.setFromEuler(new T.Euler(rx,ry,rz));
    wrist.set(r[0],r[1],r[2]).sub(seat).applyQuaternion(turn).add(w);
    grasp.set(r[3],r[4],r[5],r[6]).premultiply(turn);
    return [wrist.x+x,wrist.y+y,wrist.z+z,...grasp.toArray(),...r.slice(7)];
  }
  const between=(a,b,t,x=0,y=0,z=0)=>{
    const dot=a[3]*b[3]+a[4]*b[4]+a[5]*b[5]+a[6]*b[6];
    const r=a.map((v,j)=>mix(v*(j>2&&j<7&&dot<0?-1:1),b[j],t));r[0]+=x;r[1]+=y;r[2]+=z;
    const n=Math.hypot(r[3],r[4],r[5],r[6]);for(let j=3;j<7;j++)r[j]/=n;return r;
  };
  return variants.map((v,i)=>{
    if(!held[i])return null;
    const spent=SPENT[i],pose=held[i],dry=i===3||i===4;
    const placed=way=>way.map(([t,...d])=>[t,...d.map((n,j)=>n+pose[j])]);
    const gun={};
    for(const way of ['hand','toss',spent]){
      const keys=placed(ways[way]);
      gun[way]=glide(way===spent&&dry?[...keys.filter(k=>k[0]<1.8),...(i===3?rack:reachOver)]:keys);
    }
    const rocks=i===3,at=kit.rest(i),belt=atBelt(i);
    const carry={hand:glide(rocks?[...rockOut,...rockIn]:[...out,...home],true)};
    carry.toss=carry.hand;
    // Nothing to put away first, so the next one is up sooner and is shown to
    // the light for a moment. After a slip it waits at the belt.
    carry.flick=glide([[.5,...BELT],[.76,...BELT],[.93,-112,-262,82,.28,.54,-.1],[1.07,-86,-196,58,.25,.52,.06],[1.2,-68,-164,46,.2,.3,.12],...home.slice(2)],true);
    carry.slipped=glide([[.5,...BELT],[.88,...BELT],...home],true);
    if(rocks)carry.knock=glide([...strike,...rockIn.slice(2)],true);
    // Straight off the guard with an open hand, thumb last.
    const sweep=(from,to)=>[[0,at],[from,at],[from+(to-from)*.2,via(i,'peel',.05)],[from+(to-from)*.45,between(via(i,'clear',.3),belt,.18,-34,10,20)],
      [from+(to-from)*.76,between(via(i,'swing',.8),belt,.7,-18,0,10)],[to,belt],[to+.05,belt]];
    const reach=spent==='flick'?kit.path(...sweep(.04,.72)):rocks?kit.path(...sweep(.03,.7)):null;
    const wide=(z,y=70)=>kit.work(-150,y,z,[.7,.3,-.6],[.3,-.92,.1],...flat);
    const top=rocks?kit.path([1.57,onMag(i)],[1.61,onMag(i)],[1.7,via(i,'near',.7)],[1.83,wide(-150,40)],[1.96,over(0,14)],[2.03,over(0)],[2.13,over(74)],[2.155,over(74)],
      [2.21,over(54,20)],[2.36,wide(-130)],[2.55,via(i,'peel',0)],[2.72,at]):null;
    return {gun,carry,reach,until:rocks?.74:.72,top};
  });
})();
// A second Jackal magazine, for the moment when there are two.
const spare=variants[3].mag.clone();
spare.name='Spare magazine';spare.visible=false;variants[3].root.add(spare);
