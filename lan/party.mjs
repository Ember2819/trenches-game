// The same five-seat protocol runs on the local Node server and on a
// Cloudflare Durable Object. Connections can only send input for their seat.
export const protocol='trenches-v1'
// Room codes leave out vowels and anything easily misread or misheard.
export const roomCode=/^[BCDFGHJKMNPQRSTVWXYZ2-9]{5}$/
// `announce` hears what a stranger may know about the room, or null while the
// room is private or empty.
export function party(invite,store=()=>{},restore=[],announce=()=>{}){
  const seats=Array(5).fill(null)
  let active=false,round=0,night=false,mode=0,site=0,bots=true,area=0,open=false
  // 1v1 also works as three against each other. Nobody else fits.
  const CROSSFIRE=3,DUEL=6,DEAD_DROP=10,room=()=>mode===DUEL?3:5,taken=()=>seats.filter(Boolean).length
  const seat=(peer,name,me='',primary=0,secondary=0,v='')=>({peer,name,me,primary,secondary,v,windowStart:Date.now(),count:0})
  // Only the lead can change the rules. Weapon selection belongs to each
  // seat and stays with that connection across restarts and lead changes.
  // Store the lead's choice separately from a mission's forced night.
  const nightOnly=()=>mode===5||mode===9
  const settings=()=>({night:nightOnly()||night,mode,site,bots,area,open,picks:seats.map(p=>p?.primary??0),backups:seats.map(p=>p?.secondary??0)})
  function configure(m){
    if(Number.isInteger(m.mode)&&m.mode>=0&&m.mode<=DEAD_DROP)mode=m.mode
    if(m.site===0||m.site===1||m.site===3||m.site===4)site=m.site
    if(mode===9)site=5
    else if(mode===8)site=2
    else if(site===2||site===5)site=0
    if(!mode)site=0
    if(mode===5)site=1
    if(typeof m.night==='boolean'&&(!m.t||!nightOnly()))night=m.night
    if(typeof m.bots==='boolean')bots=m.bots
    if(typeof m.open==='boolean')open=m.open
    if(Number.isInteger(m.area)&&m.area>=0&&m.area<=9)area=m.area
  }
  for(const [peer,meta] of restore){
    seats[meta.id]=seat(peer,meta.name,meta.me,meta.primary,meta.secondary,meta.v)
    ;({active,round}=meta)
    configure(meta)
  }
  function unique(name,peer){
    let candidate=name
    for(let n=2;seats.some(p=>p&&p.peer!==peer&&p.name.toLowerCase()===candidate.toLowerCase());n++)
      candidate=name.slice(0,14)+'-'+n
    return candidate
  }
  function send(p,data){
    if(!p||p.peer.readyState!==1)return
    if(p.peer.bufferedAmount>512*1024){p.peer.close(4002,'Connection too slow');return}
    try{p.peer.send(typeof data==='string'?data:JSON.stringify(data))}
    catch{p.peer.close(4002,'Connection interrupted')}
  }
  function everyone(data,skip){
    const message=JSON.stringify(data)
    for(const p of seats)if(p!==skip)send(p,message)
  }
  // No per-frame storage writes. Only membership and round transitions
  // must survive while an idle lobby hibernates.
  function save(){
    seats.forEach((p,id)=>{
      if(p)store(p.peer,{id,name:p.name,me:p.me,v:p.v,primary:p.primary,secondary:p.secondary,active,round,night,mode,site,bots,area,open,invite})
    })
  }
  const listing=()=>open&&taken()?{lead:(seats[0]||seats.find(Boolean)).name,mode,site,area,night:nightOnly()||night,active,count:taken(),room:room(),v:(seats[0]||seats.find(Boolean)).v}:null
  let told=JSON.stringify(listing())
  function tell(){
    // The next game to use this code starts out private again.
    if(!taken())open=false
    const entry=listing(),text=JSON.stringify(entry)
    if(text!==told){told=text;announce(entry)}
  }
  function roster(){
    save();tell()
    const names=seats.map(p=>p?.name||null)
    const config=settings()
    seats.forEach((p,id)=>send(p,{t:'roster',id,names,active,invite,...config}))
  }
  function depart(peer){
    const id=seats.findIndex(p=>p?.peer===peer)
    if(id<0)return
    seats[id]=null
    if(!id){
      if(active)everyone({t:'closed'})
      active=false
      const next=seats.findIndex(Boolean)
      if(next>0){seats[0]=seats[next];seats[next]=null}
    }
    roster()
  }
  // `as` says what the player meant. A mistyped code must not open an empty
  // room, and a new game must not land in somebody else's. `me` marks one
  // open page, so a dropped connection gets its own seat back.
  const own=me=>me?seats.findIndex(p=>p?.me===me):-1
  // Null, or the close code and reason for turning this page away. `v` is
  // when its build was made. Pages from before that existed don't say.
  function refusal(as='',me='',v=''){
    let old=own(me)
    if(old>=0&&active){
      const ghost=seats[old].peer
      depart(ghost);old=-1
      try{ghost.close(4000,'Rejoined')}catch{}
    }
    const here=seats.some(Boolean)
    if(as==='join'&&!here)return [4004,'No game has that code.']
    if(as==='new'&&here&&old<0)return [4009,'That code is taken.']
    const other=seats.find((p,id)=>p&&id!==old&&p.v!==v)
    if(other)return !v?[4003,'the game was updated. Refresh this page to join.']:+other.v>+v?[4010,'Refresh this page to join.']:[4011,'That game runs an older version.']
    if(active)return [4001,'That game has already started.']
    if(old<0&&taken()>=room())return [4003,'That game is full. '+(mode===DUEL?'Three can play 1v1.':'Five can play.')]
    return null
  }
  function join(peer,as='',me='',v=''){
    const no=refusal(as,me,v)
    if(no)return peer.close(...no)
    let id=own(me)
    if(id<0)id=seats.indexOf(null)
    const last=seats[id]
    if(last)try{last.peer.close(4000,'Rejoined')}catch{}
    seats[id]=seat(peer,last?.name??unique(['Atlas','Rook','Kestrel','Wolf','Fox'][id],peer),me,last?.primary,last?.secondary,v)
    roster()
  }
  function message(peer,data){
    const from=seats.findIndex(p=>p?.peer===peer)
    if(from<0)return
    const p=seats[from]
    if(Date.now()-p.windowStart>=1000){p.windowStart=Date.now();p.count=0}
    if(typeof data!=='string'||data.length>32768||++p.count>150){peer.close(1008,'Invalid packet');return}
    let m
    try{m=JSON.parse(data)}catch{peer.close(1007,'Expected JSON');return}
    if(!m)return
    // A live kit request may arrive after the scoreboard or during a
    // rematch. Only the sender's seat in the original round can change.
    if(m.t==='kit'){
      if(active?(mode!==CROSSFIRE&&mode!==DEAD_DROP)||m.round!==round:m.round!==undefined)return
      if(!Number.isInteger(m.primary)||m.primary<0||m.primary>8)return
      if(m.secondary!==undefined&&(!Number.isInteger(m.secondary)||m.secondary<0||m.secondary>5))return
      p.primary=m.primary
      if(m.secondary!==undefined)p.secondary=m.secondary
      roster()
      return
    }
    if(!active){
      if(m.t==='name'&&typeof m.name==='string'){
        p.name=unique(m.name.replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,16)||p.name,peer)
        roster()
      }else if(!from&&m.t==='time'){
        configure(m)
        roster()
      }else if(!from&&m.t==='start'){
        configure(m)
        if(taken()<2||taken()>room())return
        active=true;round++;save();tell()
        everyone({t:'start',round,...settings(),seed:Math.floor(Math.random()*2**32)})
      }
      return
    }
    if(m.round!==round)return
    if(from){
      if(m.t==='input'&&data.length<4096&&Array.isArray(m.data))
        send(seats[0],{t:'input',from,data:m.data,round})
    }else if(m.t==='world'){
      // Preserve the exact snapshot and avoid rebuilding it per recipient.
      for(const other of seats)if(other&&other!==p)send(other,data)
    }else if(m.t==='end'){
      active=false
      everyone({t:'end',won:!!m.won,why:String(m.why||'').slice(0,256),round},p)
      roster()
    }
  }
  return {join,refusal,depart,message,listing}
}
