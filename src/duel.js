// 1v1, or three against each other. Everybody gets the same gun and one life.
// The last one standing takes the round, then the next gun is handed out and
// the corners change hands. Seven rounds win between two people and five
// between three, so the ladder covers every decisive round.
const QUIET=45,SHOWN=25,DRAWN=9;
const bout={skill:null,round:0,opens:0,ends:0,next:0,fallen:0,verdict:-1,need:7,called:false,order:[]};
// Look and lean, but keep your feet still. Also once time has run out.
const standing=()=>mode===DUEL&&(score<bout.opens||bout.verdict>=0&&score>=bout.ends);
const rivals=()=>stats.filter(s=>s.active);
function shuffleGuns(){
  bout.order=ladder.map((_,i)=>i);
  for(let i=ladder.length-1;i;i--){
    const j=Math.floor(sampleSeed(Math.imul(deploymentSeed+i,0x9e3779b9))*(i+1));
    [bout.order[i],bout.order[j]]=[bout.order[j],bout.order[i]];
  }
}
const boutGun=()=>bout.order[bout.round%ladder.length];
// Glass, crockery and doors go back to where they were for the last round.
function tidyUp(){
  arrows.clear();
  for(const r of rounds)r.life=0;
  breakables.reset(theatre===DISTRICT?level:-1);
  wardDoors.reset(level);wardDoors.shut(section.gates);
}
// A room is humans only. A pause edit retunes future decisions in place,
// leaving the current weapon, score, trigger delay and movement intact.
function tuneDuel(){
  const skill=bout.skill=mode===DUEL&&!lan.live?duelSkills[selection.difficulty]:null;
  for(const a of allies)a.duelSkill=a.active&&!a.human?skill:null;
}
function deal(n){
  Object.assign(bout,{round:n,opens:score+(n?2.6:3.8),fallen:0,next:0,verdict:-1,called:false});
  bout.ends=bout.opens+QUIET+SHOWN;overtime=false;
  tidyUp();
  const list=rivals(),spots=list.length>2?3:2;
  list.forEach((s,k)=>{
    const a=squad[s.id];
    spawn(s.id,!n,point(section.starts[(k+n)%spots]));
    a.safeUntil=bout.opens;a.delay=bout.opens+.12;
  });
  tuneDuel();
  lan.flush();
}
function award(id){
  bout.verdict=id;overtime=false;
  if(id!==DRAWN)stats[id].wins++;
  bout.next=score+(id!==DRAWN&&stats[id].wins>=bout.need?1.9:2.9);
  // Whoever is left cannot be hurt by what is still in the air.
  for(const s of rivals()){const a=squad[s.id];if(alive(a))a.safeUntil=a.delay=score+9}
  radio();
}
function referee(){
  // Everybody else went home.
  if(winner>=0)return finish(!winner,'Everyone else has left.');
  if(bout.next){
    if(score<bout.next)return;
    const id=bout.verdict;
    if(id!==DRAWN&&stats[id].wins>=bout.need){
      winner=id;
      const rest=rivals().filter(s=>s.id!==id).map(s=>s.wins).sort((a,b)=>b-a);
      return finish(id===0,stats[id].name+' won '+[stats[id].wins,...rest].join(' – ')+'.');
    }
    return deal(bout.round+1);
  }
  const up=rivals().filter(s=>alive(squad[s.id]));
  if(up.length<2){
    // Two people can shoot each other. Give the second round time to land.
    bout.fallen||=score;
    if(score-bout.fallen>=.3&&!rounds.some(r=>r.arrow&&r.life>0))award(up.length?up[0].id:DRAWN);
    return;
  }
  bout.fallen=0;overtime=score>=bout.opens+QUIET;
  // The arrow tells the others where you are. A bot has to be told as well.
  if(overtime)for(const s of up){
    const a=squad[s.id];
    if(a===player||a.human||a.target||a.remember>1)continue;
    const to=nearestRival(a);
    a.last=a.tried={x:to.x,z:to.z};a.remember=4;a.nestUntil=a.holdAt=0;
  }
  if(score>=bout.ends){
    up.sort((a,b)=>squad[b.id].hp-squad[a.id].hp);
    award(squad[up[0].id].hp>squad[up[1].id].hp?up[0].id:DRAWN);
  }
}
const packBout=()=>[bout.round,...[bout.opens,bout.ends,bout.next].map(t=>Math.round(t*100)),bout.verdict,bout.need,...stats.map(s=>s.wins)];
function receiveBout(b){
  if(b[0]!==bout.round){bout.round=b[0];bout.called=false;tidyUp()}
  else if(b[4]!==bout.verdict&&b[4]>=0)radio();
  bout.opens=b[1]/100;bout.ends=b[2]/100;bout.next=b[3]/100;bout.verdict=b[4];bout.need=b[5];
  for(const s of stats)s.wins=b[6+s.id];
}
// Yourself first, then the others in seat order.
function tally(names=true){
  const list=(names?ranking():rivals()).sort((a,b)=>(b.id===local())-(a.id===local())||a.id-b.id);
  if(!names)return list.map(s=>s.wins).join(' – ');
  const [me,...rest]=list;
  return rest.length===1?'YOU '+me.wins+' – '+rest[0].wins+' '+rest[0].name.toUpperCase():
    list.map(s=>(s===me?'YOU':s.name.toUpperCase())+' '+s.wins).join('     ');
}
function boutHud(p,status){
  const s=stats[local()],zone=$('zone');
  readout('location',(locations[theatre].name+'   /   '+section.name).toUpperCase());
  readout('zone-text',overtime&&p.hp?'POSITIONS SHOWN':'ROUND '+(bout.round+1)+'  /  '+ladder[boutGun()].name);
  const other=overtime&&p.hp&&nearestRival(p);
  readout('zone-state',other?Math.ceil(dist(p,other))+' M':tally(false));
  zone.classList.toggle('alert',overtime);
  $('zone-line').style.transform='scaleX('+Math.min(1,s.wins/bout.need)+')';
  readout('objective','FIRST TO '+bout.need+'  /  '+tally());
  if(status){
    $('status').classList.add('ranking');
    $('stats').textContent=WON_HEAD;
    $('route').textContent=board();
    $('team-health').textContent='HEALTH '+p.hp+'    /    DRESSINGS '+p.med;
  }
}
function nearestRival(p){
  let best=null;
  for(const a of squad)if(a!==p&&alive(a)&&(!best||dist(a,p)<dist(best,p)))best=a;
  return best;
}
// The card in the middle of the picture before and after each round.
function drawBout(){
  const p=player;
  const card=$('bout'),pin=$('bearing');
  if(!bout.called&&score>=bout.opens){bout.called=true;if(player.hp)radio()}
  const other=overtime&&player.hp>0&&nearestRival(player);
  if(pin.hidden!==!other)pin.hidden=!other;
  if(other)pin.style.transform='translate(-50%,-50%) rotate('+(wrap(p.yaw-angle(p,other))*180/Math.PI).toFixed(1)+'deg)';
  const wait=bout.opens-score,over=bout.verdict>=0;
  if(card.hidden!==!(over||wait>-.6))card.hidden=!card.hidden;
  if(card.hidden)return;
  const mine=bout.verdict===local();
  const next=stats[bout.verdict]?.wins>=bout.need?'':'NEXT  /  '+ladder[bout.order[(bout.round+1)%ladder.length]].title.toUpperCase();
  readout('bout-top',over?tally():'ROUND '+(bout.round+1)+'     '+tally());
  readout('bout-main',!over?ladder[boutGun()].title:bout.verdict===DRAWN?'No point':mine?'Round won':
    rivals().length>2?stats[bout.verdict].name+' takes it':'Round lost');
  const count=wait>0?String(Math.ceil(wait)):'GO';
  readout('bout-end',over?next:bout.skill&&wait>0?bout.skill.name.toUpperCase()+' BOT   /   '+count:count);
  card.classList.toggle('lost',over&&!mine);
}
