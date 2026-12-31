// The visible return from an interrupted inspection and the trigger
// share this duration. The shot waits until the grip is back in place.
const CHECK_RETURN=.24;

// The firing client, the match host and the armory share the same tuning.
// Only guns have slots on the weapon ladder.
// `pierce` is the thickest inside wall it will cross, in metres. Those are .31
// thick, the stairwell .39 and the outside of the building .43.
const primaries=[
  {name:'M4',title:'M4 Carbine',type:'5.56 × 45',optic:'Reflex',capacity:30,spares:6,
    auto:true,interval:.09,velocity:770,damage:56,pierce:.36,hip:1,precision:1,impulse:1,raise:15,fov:48,
    timing:1,length:.77,walk:1,drag:.6,description:'A balanced carbine with a clear sight and selectable fire.'},
  {name:'VIPER',title:'Viper 9',type:'9 × 19',optic:'Micro dot',capacity:32,spares:7,
    auto:true,interval:.068,velocity:335,damage:39,pierce:.12,hip:.83,precision:1.58,impulse:.64,raise:19,fov:52,
    timing:.84,length:.645,walk:1.055,drag:.72,description:'Suppressed and quick to shoulder. Excels in close quarters.'},
  {name:'KESTREL',title:'Kestrel 7.62',type:'7.62 × 51',optic:'3× scope',scope:true,capacity:20,spares:5,
    auto:false,interval:.24,velocity:858,damage:96,pierce:.385,hip:1.35,precision:.47,impulse:1.52,raise:11,fov:24,
    timing:1.12,length:.89,walk:.95,drag:.31,description:'Heavy semi-automatic rifle with high stopping power and a magnified sight.'},
  {name:'JACKAL',title:'Jackal 7.62',type:'7.62 × 39',optic:'Iron sights',capacity:30,spares:5,
    auto:true,interval:.098,velocity:715,damage:68,pierce:.375,hip:1.13,precision:1.18,impulse:1.32,raise:14,fov:49,
    timing:1.064,length:.84,walk:.982,drag:.58,rack:.3,description:'A hard-hitting automatic rifle. Short bursts keep the rising muzzle under control.'},
  {name:'BREAKER',title:'Breaker 12',type:'12 GA',optic:'Ring sight',capacity:8,spares:5,
    auto:false,interval:.376,velocity:386,damage:21,pierce:.1,pellets:8,cone:.039,hip:.94,precision:1.6,impulse:1.84,raise:14.5,fov:53,
    timing:1.1,length:.768,walk:.99,drag:.665,rack:.4,description:'Box-fed shotgun. Eight pellets per shell spread quickly across the length of a room.'},
  {name:'HORNET',title:'Hornet 9',type:'9 × 19',optic:'Drum sight',capacity:30,spares:7,
    auto:true,interval:.075,velocity:400,damage:42,pierce:.14,hip:.76,precision:1.22,impulse:.72,raise:18,fov:51,
    timing:.9,length:.66,walk:1.045,drag:.7,rack:.42,description:'Roller-locked machine pistol with plain irons. Slap the handle home after running it dry.'},
  {name:'WARDEN',title:'Warden 12',type:'12 GA',optic:'Ghost ring',capacity:7,spares:4,tube:true,
    auto:false,interval:.8,velocity:402,damage:27,pierce:.1,pellets:9,cone:.03,hip:.88,precision:1.4,impulse:2.05,raise:13,fov:52,
    timing:1,length:.86,walk:.985,drag:.665,description:'Pump shotgun with a tight pattern. Feed it one shell at a time and fire whenever you must.'},
  {name:'LONGBOW',title:'Longbow .308',type:'.308 Win',optic:'5× scope',capacity:5,spares:5,scope:true,bolt:true,
    auto:false,interval:1.32,velocity:842,damage:184,pierce:.385,hip:2.2,precision:.24,impulse:2.15,raise:9,fov:15,
    timing:1.1,length:.95,walk:.925,drag:.3,rack:1.02,description:'Bolt-action marksman’s rifle. One careful round settles the matter, then the bolt has to be worked.'}
];
const sidearm={name:'M17',title:'M17',type:'9 × 19',optic:'Iron sights',capacity:17,spares:3,auto:false,interval:.145,
  velocity:363,damage:38,pierce:.13,hip:1.38,precision:1.38,impulse:1,raise:15,fov:55,timing:1,length:.59,walk:1,drag:.6,
  description:'Light service pistol. Fast draw, low recoil and seventeen rounds per magazine.'};
const sidearms=[sidearm,{
  name:'EAGLE',title:'Desert Eagle',type:'.50 AE',optic:'Iron sights',capacity:7,spares:4,auto:false,
  interval:.328,velocity:448,damage:109,pierce:.33,hip:1.75,precision:.94,impulse:1.91,raise:11.8,
  fov:50,timing:1.2,length:.68,walk:.985,drag:.53,
  description:'A heavy seven-shot pistol. Hard recoil rewards a steady hand and deliberate shots.'
},{
  name:'M1911',title:'M1911',type:'.45 ACP',optic:'Iron sights',capacity:7,spares:5,auto:false,
  interval:.165,velocity:253,damage:58,pierce:.12,hip:1.34,precision:1.1,impulse:1.24,raise:14,
  fov:54,timing:1.04,length:.6,walk:1,drag:.62,
  description:'Slow, heavy bullets and the cleanest trigger here. Two to the chest and it is over, but seven rounds go quickly.'
},{
  name:'G18C',title:'G18C',type:'9 × 19',optic:'Iron sights',capacity:33,spares:3,auto:true,
  interval:.0545,velocity:368,damage:27,pierce:.13,hip:1.62,precision:2.05,impulse:.86,raise:18,
  fov:56,timing:1.08,length:.6,walk:1,drag:.66,
  description:'Machine pistol with a long stick. Empties itself in two seconds. Press it into someone’s jacket and hold on.'
},{
  name:'MAGNUM',title:'Marshal .357',type:'.357 Mag',optic:'Iron sights',capacity:6,spares:5,auto:false,wheel:true,
  interval:.36,velocity:442,damage:96,pierce:.18,hip:1.5,precision:.72,impulse:1.72,raise:12.4,
  fov:51,timing:1.24,length:.66,walk:.99,drag:.55,
  description:'Six-inch revolver, six chambers, no safety. Accurate enough to reach across the street. The cylinder swings out for a speedloader.'
}];
const CASES=sidearms.length,backupsList=[...sidearms,{name:'FPV ×4',title:'Drone cases',type:'Kite / 04',
  description:'Trade your pistol for three more drones. Press 2 or 4 to launch. Press 4 to recover the drone.'}];
const backupFor=(n,i)=>i===CASES&&(n===ALONE||issuedMode(n))?0:i;
// The whole quiver is counted together. A fresh arrow is nocked automatically.
const BOW={name:'COMPOUND',title:'Compound bow',type:'70 lb',optic:'Fibre pins',capacity:16,spares:0,auto:false,arrow:true,
  interval:1.12,pull:.78,least:.25,velocity:94,slack:24,damage:120,graze:40,pierce:.02,hip:1.7,precision:.8,impulse:0,raise:10.5,fov:51,
  timing:1,length:.68,walk:1,drag:.6,show:3.8,description:'Hold to draw, release to shoot. R lets down. A full draw to the chest kills quietly.'};
const BOW_SLOT=primaries.length;
primaries.push(BOW);
const ladder=[...primaries,...sidearms];
const bearingBow=p=>p.primary===BOW_SLOT&&!p.weapon&&!p.knife;
const primarySpec=p=>primaries[p.primary]||primaries[0];
const secondarySpec=p=>sidearms[p.secondary]||sidearm;
const gunSpec=p=>p.weapon?secondarySpec(p):primarySpec(p);
// The butterfly knife is always on the belt. It comes out over whichever gun
// is in hand, and that gun keeps its slot. Times are seconds from the click.
// A cut starts to bite at 'hit' and may be followed by another from 'next'.
// Anybody within 'lunge' of the point is stepped up to on the way.
const KNIFE={name:'BALISONG',title:'Butterfly knife',walk:1.075,length:.3,drag:1,raise:14,fov:68,impulse:0,capacity:0,spares:0,
  draw:.74,ready:.56,away:.34,show:5.4,bite:.075,
  cuts:[{length:.46,hit:.125,next:.33,reach:2.1,arc:1,lunge:3.1,damage:[118,55]},{length:.48,hit:.14,next:.35,reach:2.1,arc:1,lunge:3.1,damage:[118,55]},
    {length:.72,hit:.145,next:.52,reach:2.15,arc:1,lunge:3.1,damage:[150,70]},{length:.6,hit:.15,next:.56,reach:2.4,arc:.72,lunge:3.7,damage:[200,100]}],
  // Steel meeting steel in each movement: [when, which part, how hard].
  clicks:{draw:[[.345,0,.9],[.505,1,1]],away:[[.15,0,.6],[.2,1,.7]],
    show:[[.4,0,.6],[.6,1,.75],[.79,0,.7],[.93,1,.85],[1.42,0,.4],[1.68,1,.5],[2.76,2,1],[3.36,2,.35],[4.6,0,.6],[4.69,1,.7],[4.82,0,.75],[4.92,1,1]]}};
// The same knife in three finishes. Nobody else can tell which one you carry.
const knives=[
  {name:'SATIN',title:'Butterfly knife',type:'Two-tone steel, brass pivots',description:'Clip-point blade between two skeleton handles. Silent, and final from behind. Press F to flip it.'},
  {name:'MIDNIGHT',title:'Midnight',type:'Black oxide, red spacers',description:'Blackened from latch to point so that only the edge catches the light.'},
  {name:'TORCHED',title:'Torched',type:'Titanium, torch coloured',description:'Handles heated until they ran straw, purple and blue. No two look the same.'}
];
const activeSpec=p=>p.knife?KNIFE:gunSpec(p);
// How long each gun is turned over in idle hands, and what is heard and felt
// on the way: [when, sound, level, pitch, nod, tip, from, for]. A number is
// one of the shared handling sounds. The poses are in showcase.js.
const SHOWS=[
  {length:4.55,cues:[[.93,0,.62,1,-.12,.1],[1.12,3,.3,1.1],[1.96,1,.2,1.3],[2.21,1,.9,1,.3,.16],[2.42,1,.62,.72,.34,-.1],[3.05,2,.32,.9],[4.4,2,.3,1]]},
  {length:3.85,cues:[[.8,'returnTurn',.5,1,0,.06],[1.33,'returnTurn',.55,.93,0,.06],[1.62,2,.3,1.2],[2.5,2,.34,1.1],[3.7,2,.28,1]]},
  {length:4.2,cues:[[.98,'turretClick',.5,1],[1.08,'turretClick',.5,1.04],[1.46,'turretClick',.5,.98],[1.55,'turretClick',.52,1.03],[2.6,2,.34,.9],[4.05,2,.3,1]]},
  {length:4.55,cues:[[.95,0,.7,1,-.14,.12],[1.14,3,.3,1],[2.13,5,.4,1.1],[2.24,1,.95,1,.34,.18],[3.2,'jackalBolt',.62,.92,-.1,.12,0,.098],[3.655,'jackalBolt',.9,1,.36,-.2,.098],[4.4,2,.3,1]]},
  {length:4,cues:[[.6,3,.28,.9],[1,6,.75,1,.34,-.08],[1.27,6,.9,.94,.4,-.1],[2.44,'breakerBolt',.62,.9,-.12,.12,0,.137],[3,'breakerBolt',.92,1,.42,-.22,.137],[3.85,2,.3,1]]},
  {length:3.7,cues:[[.95,'hornetBolt',.42,.8,-.1,.1,.034],[1.22,0,.5,1.2],[2.78,'hornetBolt',.95,1,.55,-.24],[3.55,2,.28,1]]},
  {length:4,cues:[[1.04,'wardenRack',.6,.96,-.2,.14,.02,.17],[1.66,'wardenRack',.9,1.02,.4,-.24,.235],[2.57,'shellTouch',.5,1],[2.81,'shellTouch',.45,1.08],[3.05,'shellTouch',.5,.95],[3.85,2,.3,1]]},
  {length:4,cues:[[.99,'longbowCycle',.75,1,.05,.12,0,.125],[1.24,'longbowCycle',.8,.9,-.2,.1,.13,.2],[2.13,'longbowCycle',.75,.95,.22,0,.33,.19],[2.47,'longbowCycle',.9,1,.08,-.16,.525,.13],[3.85,2,.3,1]]},
  {length:3.45,cues:[[.8,0,.5,1.39,-.1,.08],[1.47,1,.8,1.26,.3,-.1],[2.26,4,.36,1.5,-.05],[2.66,4,.6,1.42,.26,-.08],[3.3,2,.25,1.2]]},
  {length:4.15,cues:[[.98,2,.36,.9,.08,.1],[1.2,2,.18,1.5],[1.52,2,.18,1.4],[1.8,2,.5,.82,-.34,-.12],[2.76,4,.45,.8,-.06],[3.18,4,.8,1,.34,-.1],[4,2,.25,1]]},
  {length:4.15,cues:[[.82,0,.5,1.25,-.1,.08],[1.04,3,.24,1.3],[2.1,1,.82,1.13,.32,-.1],[2.92,4,.42,1.2,-.05],[3.34,4,.7,1.28,.3,-.08],[4,2,.25,1.1]]},
  {length:3.95,cues:[[.82,0,.5,1.45,-.1,.08],[1.08,3,.24,1.4],[2.2,1,.84,1.3,.32,-.1],[2.76,'turretClick',.7,.9,.05],[3.1,'turretClick',.7,.98,.05],[3.8,2,.25,1.2]]},
  {length:3.8,cues:[[2.42,-1,0,1,.3,-.2],[2.55,2,.34,.9,.08,.1],[2.84,2,.18,1.5],[3.13,2,.46,.86,-.3,-.1],[3.66,2,.25,1]]}
];
SHOWS.splice(BOW_SLOT,0,{length:BOW.show,cues:[[.42,3,.26,1.2],[1.5,3,.2,1.35],[3.28,3,.24,1.1]]});
const showOf=p=>SHOWS[p.weapon?primaries.length+p.secondary:p.primary]||SHOWS[0];
// One contact, heard through the glove and felt through the mount.
function handle(p,[,sound,level,pitch=1,nod=0,tip=0,from=0,len]){
  if(sound>=0)clack(sound,level,pitch);
  else if(typeof sound==='string')play(sound,level,pitch*(.98+.04*foleyRand()),from,len,-.05);
  p.pitchV+=nod;p.rollV+=tip;
}
const cued=(p,cues,prior,t)=>{for(const c of cues)if(prior<c[0]&&t>=c[0])handle(p,c)};
const isSuppressed=p=>bearingBow(p)||p.primary===1&&!p.weapon;
// Tube magazines carry loose shells. Everything else carries boxes.
function stock(spec){
  return {mag:spec.capacity,reserve:spec.spares*spec.capacity,mags:spec.tube?[]:Array(spec.spares).fill(spec.capacity),auto:spec.auto};
}
// One reload fraction drives the hands here, the pose a teammate sees and
// the body on the network. A tube spends .15 to .80 of it on every single
// shell, looping until it is full or the trigger is wanted.
// Seconds after the shot at which the action is worked, and the shove it gives.
const STROKES={6:[[.14,.42,.55],[.37,-.34,-.38]],7:[[.42,.12,.5],[.54,.5,.25],[.72,-.36,-.2],[.86,-.1,-.42]]};
// What happens to an empty magazine. It is thrown clear with a flick of the
// wrists, pulled and tossed aside, or knocked out by the one that follows it.
const SPENT=['flick','flick','flick','knock','flick','toss','','toss'];
const spentWay=p=>!p.empty?'hand':p.fumble&&SPENT[p.primary]==='knock'?'toss':SPENT[p.primary];
// Two guns have a handle to be racked: when it is drawn, reaches the stop and is let go.
const RACKS={3:[2.035,2.125,2.155],4:[2.37,2.45,2.48]};
const racking=p=>p.empty?RACKS[p.primary]:undefined;
// Two of the pistols are let go by hand instead of by the slide stop.
const slingshot=p=>p.empty&&(p.secondary===2||p.secondary===3);
// The contacts of a magazine change, felt by the gun and through the vest:
// [when, nod, tip].
const CONTACTS={hand:[[.5,-.24,.14]],flick:[[.3,.24,-.55]],toss:[[.5,-.24,.14],[.66,.12,-.3]],knock:[[1.03,.36,.3]]};
const contactsOf=(()=>{
  const known={};
  return p=>{
    if(p.weapon){
      const spec=secondarySpec(p),sling=slingshot(p);
      return known[[8,p.secondary,p.empty,p.fumble]]??=(spec.wheel?[[.14,.14,-.2],[.455,-.4,.2],[1.215,.2,.05],[1.61,.4,-.4]]:
        [[.304,p.empty?.2:-.1,p.empty?-.34:.08],...p.fumble?[[1.15,.24,.2]]:[],
          ...[[1.355,.42,.14],[1.455,.14,-.08],...p.empty?sling?[[1.79,-.16,.14],[1.9,.42,-.26]]:[[1.655,.3,-.24]]:[]].map(([t,...f])=>[t+(p.fumble?1.16:0),...f])]);
    }
    return known[[p.primary,p.empty,p.fumble]]??=[...CONTACTS[spentWay(p)],...p.fumble?[[1.55,.3,.24]]:[],
      ...[[1.552,.52,.2],...p.empty&&p.primary===3?[]:[[1.76,.44,-.12]],
        ...!p.empty?[]:racking(p)?[[racking(p)[0]+.02,-.16,.16],[racking(p)[2]+.01,.46,-.26]]:p.primary===5?[[2.33,.6,-.26]]:p.primary===7?[[2.18,.12,.3],[2.29,-.4,.2],[2.47,.3,-.2],[2.62,.1,-.3]]:[[2.05,.28,-.16]]
      ].map(([t,...f])=>[t+(p.fumble?1.75:0),...f])];
  };
})();
const TUBE={raise:.5,shell:.56,seat:.66,done:.8,end:.42,quick:.3,rack:.5};
// Weapons with a handle or a bolt to work take longer from empty.
function reloadSpan(p){
  return (p.fumble?4.4:2.65)+(p.empty&&primarySpec(p).rack||0);
}

// The carried and stowed weapons keep independent chamber counts, partial
// magazines and fire selector. Nothing reloads itself in the holster.
function equipPlayer(p,primary=selection.primary,secondary=selection.secondary){
  secondary=backupsList[secondary]?backupFor(mode,secondary):0;
  const gun=primaries[primary]||primaries[0];
  Object.assign(p,stock(gun),{primary,secondary,weapon:0,lamp:false,stowed:stock(sidearms[secondary]||KNIFE),swap:null,sling:0,knife:0,gore:0,
    returning:false,triggerGuard:false,draw:0,bowBlocked:false,heldAt:-1,selectReach:0,selectArc:0,selectTo:null,reload:-1,loading:0,empty:false,fumble:false});
}
// A second tap can reverse the thumb anywhere along the arc. The mode and
// click change together, when the lever actually reaches the next detent.
function fireSelector(p,dt,pressed){
  if(pressed){
    if(p.selectTo===null)p.selectTo=p.selectArc=p.auto?0:1;
    p.selectTo=1-p.selectTo;
  }
  const to=p.selectTo;
  if(to===null)return;
  if(to===p.selectArc){
    p.selectReach=Math.max(0,p.selectReach-dt/.125);
    if(!p.selectReach)p.selectTo=null;
  }else if(p.selectReach<1)p.selectReach=Math.min(1,p.selectReach+dt/.12);
  else{
    p.selectArc=clamp(p.selectArc+(to?1:-1)*dt/.079,0,1);
    const auto=to===0;
    if(p.selectArc===to&&auto!==p.auto){
      p.auto=auto;clack(0,.67,p.auto?.98:1.09);
      showNote(p.auto?'FULL AUTO':'SEMI AUTO',1);
    }
  }
}
function stow(p){
  p.lamp=false;
  const other=p.stowed;
  p.stowed={mag:p.mag,reserve:p.reserve,mags:p.mags,auto:p.auto};
  Object.assign(p,other);
  if(p.primary===BOW_SLOT){p.shotAt=-1;p.draw=0;p.heldAt=-1;p.cooldown=0}
  p.weapon=1-p.weapon;p.returning=true;
  p.empty=p.mag===0;p.fumble=false;p.loading=p.bloom=p.chain=0;
}
function bladeSounds(kind,prior,t){
  for(const [at,part,level] of KNIFE.clicks[kind])if(prior<at&&t>=at)knifeClick(part,level);
}
// Put the knife away and bring up the gun in slot 'to'.
function sheathe(p,to){
  const cut=KNIFE.cuts[p.cutKind||0],busy=Math.max(0,cut.hit+.1-(score-p.cutAt));
  p.swap={time:-Math.max(busy,p.inspect>=0?.1:0),away:KNIFE.away,sheathe:true,to,
    draw:to?.475*secondarySpec(p).timing:.57*primarySpec(p).timing};
  p.inspect=-1;p.returning=false;strapSound(.42,.16);
}
function changeWeapon(p,dt){
  const free=!p.swap&&!hanging(p)&&!p.heal&&!hold&&p.reload<0;
  if(free&&!archery()&&wasPressed('knife')){
    if(p.knife)sheathe(p,p.weapon);
    else{
      p.swap={time:-(p.inspect>=0?.12:p.shotAt>=0?Math.max(0,Math.min(.2,p.cooldown-.044)):0),blade:true,
        away:(p.weapon?.3*secondarySpec(p).timing:.31*primarySpec(p).timing),draw:KNIFE.ready};
      p.inspect=-1;p.returning=false;strapSound(.6,.16);
    }
  }
  const asked=wasPressed('rifle')?0:p.secondary!==CASES&&wasPressed('sidearm')?1:-1,requested=issued()?-1:asked;
  // Where the gun is handed out, either key brings it back.
  if(free&&!p.swap&&p.knife&&asked>=0)sheathe(p,issued()?p.weapon:asked);
  if(!p.swap&&requested>=0&&p.weapon!==requested&&!hanging(p)&&!p.heal&&!hold&&p.reload<0){
    // Cancel an inspection and let the muzzle clear the lens before the
    // other hand reaches for the next weapon. There is no instant draw.
    const delay=p.inspect>=0?.16:bearingBow(p)?0:p.shotAt>=0?Math.max(0,p.cooldown-.044):0;
    const k=secondarySpec(p).timing;
    p.swap={time:-delay,away:p.weapon?.44*k:.405*primarySpec(p).timing,draw:requested?.475*k:.57*primarySpec(p).timing};
    p.inspect=-1;p.returning=false;
    clack(2,.32,.87);strapSound(.65,.16);
  }
  if(!p.swap)return false;
  const swap=p.swap,prior=swap.time;
  const t=swap.time+=dt;
  if(swap.sheathe)bladeSounds('away',prior,t);
  if(prior<swap.away&&t>=swap.away){
    if(swap.blade){
      p.knife=1;p.knifeAt=score;p.cutAt=-9;p.cutKind=0;p.cutDue=false;p.lamp=false;p.triggerGuard=true;
      if(!p.told&&!isVersus()&&allies.some(a=>a.hp>0&&!a.human)){p.told=true;showNote('SQUAD  /  HOLDING FIRE',1.4)}
    }else{
      const drawn=p.knife&&p.weapon===swap.to;
      p.knife=0;
      if(drawn){p.lamp=false;p.returning=true}else stow(p);
      clack(3,.36,p.weapon?1.41:1.05);
    }
  }
  if(swap.blade){
    // The gun is on its way down. Nothing is slung once the blade is out.
    p.sling=p.knife?0:smoothStep(t,0,swap.away);
    if(p.knife)bladeSounds('draw',Math.max(0,prior-swap.away),t-swap.away);
    if(t<swap.away+swap.draw)return true;
    p.swap=null;p.sling=0;return true;
  }
  if(swap.sheathe&&t<swap.away){p.sling=0;return true}
  p.sling=p.returning?1-smoothStep(t,swap.away,swap.away+swap.draw):smoothStep(t,0,swap.away);
  const seat=swap.away+swap.draw*.66;
  if(prior<seat&&t>=seat)clack(1,p.weapon?.28:.42,p.weapon?1.36:.91);
  if(t>=swap.away+swap.draw){
    p.sling=0;p.swap=null;p.returning=false;
    p.cooldown=Math.max(.05,p.cooldown);
  }
  return true;
}
function reloadLength(p){
  return p.weapon?((p.empty||secondarySpec(p).wheel?2.23:2.04)+(slingshot(p)?.27:0)+(p.fumble?1.16:0))*secondarySpec(p).timing:reloadSpan(p)*primarySpec(p).timing;
}
function reload(){
  const p=player;
  if(bearingBow(p))return;
  if(p.swap||p.heal||p.reload>=0||p.mag>=activeSpec(p).capacity||!p.reserve)return;
  if(!p.weapon&&primarySpec(p).tube){
    p.inspect=-1;p.reload=p.loading=0;p.empty=p.mag===0;p.fumble=p.feedStop=false;
    clack(2,.3,.9);return;
  }
  if(p.mag>=p.mags[0]){showNote('NO FULLER MAGAZINE',1);return}
  p.inspect=-1;p.reload=p.loading=0;p.empty=p.mag===0;
  // An operator with just one usable spare always seats it.
  p.fumble=p.mags.length>1&&p.mags[1]>p.mag&&!activeSpec(p).wheel&&random()<(p.weapon?.078:.115);
}
function feedTube(p,dt){
  const old=p.reload;
  // Finish the stroke in progress before letting go of the fore-end.
  if(!old&&p.cooldown>.29)return;
  if(old<.15){
    p.reload=Math.min(.15,old+.15*dt/TUBE.raise);
    if(old<.05&&p.reload>=.05)strapSound(.62,-.21);
    if(p.feedStop)p.reload=.8;
  }else if(old<.8){
    const beat=(old-.15)/.65,next=beat+dt/TUBE.shell;
    if(beat<.5&&next>=.5)clack(3,.5,1.5);
    if(beat<TUBE.seat&&next>=TUBE.seat){p.mag++;p.reserve--;clack(1,.92,1.24);p.pitchV+=.2;p.rollV-=.16}
    const wanted=next>=TUBE.seat&&(p.feedStop||p.mag>=primarySpec(p).capacity||!p.reserve);
    // A shell already in the fingers is dropped if the trigger cannot wait.
    p.reload=p.feedStop&&next<TUBE.seat&&p.mag||wanted&&next>=TUBE.done?.8:.15+.65*(next>=1?next-1:next);
    if(next>=1)strapSound(.34,-.2);
  }else{
    const span=(p.feedStop?TUBE.quick:TUBE.end)+(p.empty?TUBE.rack:0);
    p.reload=old+.2*dt/span;
    if(p.empty){
      const k=1-TUBE.rack/span,u=(old-.8)/.2,v=(p.reload-.8)/.2;
      if(u<k+.02&&v>=k+.02){rackSound();p.pitchV+=.4;p.rollV+=.4}
    }
    if(p.reload>=1){p.reload=-1;p.loading=0;p.empty=p.feedStop=false}
  }
}
function reloadStep(p,dt){
  if(!p.weapon&&primarySpec(p).tube)return feedTube(p,dt);
  const old=p.loading;
  p.loading+=dt;
  if(p.weapon){
    const k=secondarySpec(p).timing;
    pistolSounds(p.loading/k,old/k,p.fumble,p.empty,p.secondary);
  }else{
    const k=primarySpec(p).timing;
    reloadSounds(p.loading/k,old/k,p.fumble,p.empty,p.primary);
  }
  const clock=activeSpec(p).timing;
  for(const [at,nod,tip] of contactsOf(p))if(old/clock<at&&p.loading/clock>=at){p.pitchV+=nod;p.rollV+=tip}
  p.reload=p.loading/reloadLength(p);
  if(p.reload<1)return;
  if(p.fumble)p.mags.shift();
  const spent=p.mag;
  p.mag=p.mags.shift();
  if(spent>0)p.mags.push(spent);
  p.mags.sort((a,b)=>b-a);
  p.reserve=p.mags.reduce((sum,n)=>sum+n,0);
  p.reload=-1;
}
function ammoDisplay(p,status){
  const count=(g,spec)=>spec===BOW?(archery()?'∞':g.mag)+' ARROWS':g.mag+' / '+g.reserve;
  if(p.knife)return p.inspect>=0||status?'BUTTERFLY KNIFE    ·    '+gunSpec(p).name+'   '+count(p,gunSpec(p)):p.hp<42&&p.med&&p.hit>.04?'HOLD H  /  BANDAGE':'';
  if(p.inspect>=0||status){
    const other=p.stowed;
    return activeSpec(p).name+'   '+count(p,activeSpec(p))+(bearingBow(p)?'':p.auto?'   AUTO':'   SEMI')+
      (status&&!issued()&&p.secondary!==CASES?'    ·    '+(p.weapon?primarySpec(p).name:secondarySpec(p).name)+'   '+count(other,p.weapon?primarySpec(p):secondarySpec(p)):'');
  }
  if(p.mag===0&&p.reload<0&&!p.swap)return p.reserve?'EMPTY  /  R':emptyHint(p);
  return p.hp<42&&p.med&&p.hit>.04?'HOLD H  /  BANDAGE':'';
}
function emptyHint(p){
  return !issued()&&(p.stowed.mag||p.stowed.reserve)?p.weapon?primarySpec(p)===BOW?'1  /  BOW':'1  /  RIFLE':'2  /  PISTOL':'3  /  KNIFE';
}
