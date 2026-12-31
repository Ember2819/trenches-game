// Deployments use the same set of operators, physics, maps and inventory.
// Keep the pending lobby selection separate from a match in progress.
const RESCUE=0, BREAKTHROUGH=1, HOLDOUT=2, CROSSFIRE=3, GUN_RUN=4, ALONE=5, DUEL=6, BOWS=7, BOARDING=8, AMBUSH=9, DEAD_DROP=10;
const DISTRICT=0, ASHLINE=1, COAST=2, METRO=3, RIG=4, PASS=5;
/*@@include(metro.js)*/
/*@@include(rig.js)*/
/*@@include(blackpine.js)*/
const fieldSites=[ASHLINE,DISTRICT,METRO,RIG];
const modes=[
  {id:'rescue',label:'Rescue',kind:'Squad',limit:360,locations:[DISTRICT],
   brief:'Clear four floors and free two hostages. Escort them to the helicopter on the roof.'},
  {id:'breakthrough',label:'Breakthrough',kind:'Squad',limit:300,locations:fieldSites,
   brief:'Take three radio posts in order. Stay near each transmitter and keep the defenders out.'},
  {id:'holdout',label:'Holdout',kind:'Squad',limit:420,locations:fieldSites,
   brief:'Defend the relay through five waves. If attackers take the post, move in to stop the signal loss.'},
  {id:'crossfire',label:'Crossfire',kind:'Free for all',limit:360,locations:fieldSites,
   brief:'Every operator is a rival. Respawn after each fall. First to 15 eliminations wins.'},
  {id:'gun-run',label:'Gun Run',kind:'Free for all',limit:360,locations:fieldSites,
   brief:'Two eliminations advance you to the next weapon. Finish with the Marshal .357 to win.'},
  {id:'alone',label:'Alone',kind:'Solo',limit:900,locations:[ASHLINE],
   brief:'Night. Your squad is dead and twelve men are in the trenches and the galleries under them. Nothing marks where they are. They hear you walk.'},
  {id:'duel',label:'1v1',kind:'Two or three',limit:900,locations:[DISTRICT,ASHLINE,METRO,RIG],
   brief:'Face a bot solo or play with friends. One life per round. Everyone gets the same weapon, and it changes each round.'},
  {id:'bows',label:'Bows',kind:'Free for all',limit:360,locations:fieldSites,
   brief:'Bows and arrows, nothing else. Hold to draw, let go to loose. First to 15 eliminations wins.'},
  {id:'boarding',label:'Boarding',kind:'Squad',limit:480,locations:[COAST],
   brief:'Rope onto the freighter. Clear the ship, free every survivor and save at least five of six crew. Return to the helicopter.'},
  {id:'ambush',label:'Convoy Ambush',kind:'Squad',limit:300,locations:[PASS],
   brief:'Blackpine Pass, 01:26. Escape the burning truck. Reach the green smoke and hold for 54 seconds until the helicopter lands.'},
  {id:'dead-drop',label:'Dead Drop',kind:'Free for all',limit:300,locations:fieldSites,
   brief:'Grab the orange case. Stay by the radio to upload. Drop it on death. First to three uploads wins.'}
];
const locations=[
  {id:'district',name:'Dust Veil',region:'Al Safa district',coords:'33°18′ N   44°22′ E',posts:['Forecourt','Reception','Pharmacy']},
  {id:'ashline',name:'Ashline',region:'Karsk forest',coords:'57°11′ N   26°48′ E',posts:['Fire Trench','Bunker','North Line']},
  {id:'coast',name:'Cape Sira',region:'Gulf of Aden',coords:'12°44′ N   45°03′ E'},
  metroLocation,rigLocation,passLocation
];
function modeForSite(n,site){
  if(modes[n].locations.includes(site))return n;
  return site===PASS?AMBUSH:site===COAST?BOARDING:site===DISTRICT?RESCUE:BREAKTHROUGH;
}
// A solo rival keeps the usual health, sight checks, ammunition and gun.
// Reaction, aim error, turn speed and recovery scale the existing behaviour.
// Dodge and push are chances to step off the line or close on a reload.
const duelSkills=[
  {id:'easy',name:'Easy',reaction:1.78,error:1.52,turn:.72,recovery:1.64,dodge:.21,push:.12,settle:0,
    hint:'Slower reactions, wider shots and longer pauses between bursts.'},
  {id:'normal',name:'Normal',reaction:1,error:1,turn:1,recovery:1,dodge:.55,push:.4,settle:0,
    hint:'Standard aim and reaction time. Sometimes pushes when you reload.'},
  {id:'hard',name:'Hard',reaction:.68,error:.68,turn:1.16,recovery:.72,dodge:.68,push:.68,settle:.87,
    hint:'Tracks movement closely and changes firing angles more often.'},
  {id:'super-hard',name:'Super Hard',reaction:.39,error:.33,turn:1.38,recovery:.31,dodge:.87,push:.94,settle:1,
    hint:'Very fast, tight bursts. Almost always closes in on an exposed reload.'}
];
const selection=(()=>{
  const settings=FIXED_SEED?{}:saved.get('deployment',{})||{};
  const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
  const request=modes.findIndex(m=>m.id===launchParam('mode'));
  const map=locations.findIndex(m=>m.id===launchParam('map'));
  let mode=request>=0?request:valid(settings.mode,modes.length)?settings.mode:RESCUE;
  if(map>=0&&request<0)mode=modeForSite(mode,map);
  const site=map>=0?map:settings.site;
  const requestedSkill=duelSkills.findIndex(s=>s.id===launchParam('difficulty'));
  const difficulty=requestedSkill>=0?requestedSkill:valid(settings.difficulty,duelSkills.length)?settings.difficulty:1;
  const primary=launchParam('primary')!=null?Number(launchParam('primary')):settings.primary;
  const secondary=launchParam('secondary')!=null?Number(launchParam('secondary')):settings.secondary;
  return {mode,difficulty,site:modes[mode].locations.includes(site)?site:modes[mode].locations[0],
    primary:valid(primary,primaries.length)?primary:0,secondary:valid(secondary,backupsList.length)?secondary:0,knife:valid(settings.knife,knives.length)?settings.knife:0,bots:settings.bots!==false,area:0};
})();
let mode=RESCUE,theatre=DISTRICT;
const atSea=()=>theatre===COAST;
const isAshline=()=>theatre===ASHLINE;
const isRig=()=>theatre===RIG;
const inMetro=()=>theatre===METRO;
const onPass=()=>theatre===PASS;
const nightOnly=n=>n===ALONE||n===AMBUSH;
const inArena=()=>isRig()||inMetro()||onPass();
const personalKit=n=>n===CROSSFIRE||n===DEAD_DROP;
const versusMode=n=>personalKit(n)||n===GUN_RUN||n===DUEL||n===BOWS;
const isVersus=()=>versusMode(mode);
// Modes that hand out the gun themselves.
const issuedMode=n=>n===GUN_RUN||n===DUEL||n===BOWS;
const archery=()=>mode===BOWS;
const issued=()=>issuedMode(mode);
const missionTime=()=>modes[mode].limit;
const timeLeft=()=>mode===DUEL?battle.clock:Math.max(0,missionTime()-score);
function chooseOperation(n,site){
  if(!Number.isInteger(n)||!modes[n])return;
  selection.mode=n;
  selection.site=modes[n].locations.includes(site)?site:modes[n].locations[0];
}
function saveSelection(){
  if(!FIXED_SEED)saved.set('deployment',selection);
}
function ashSurface(x,z){
  return isAshline()?map?.floors[0].surface?.(x,z)??'mud':'gravel';
}
