// The list of public games. Rooms report here when something about them
// changes. An entry nobody has refreshed for a while is checked with the room
// before it is shown again, so a game that vanished can't stay listed.
export const FRESH=45e3
const MOST=200,SHOWN=30,CHECKS=40
// Only the codes are kept across a restart. The rest is asked for again.
export function lounge({saved=[],keep=()=>{},drop=()=>{},ask=async()=>null,now=Date.now}={}){
  const rooms=new Map(Array.from(saved,([code,since])=>[code,{since,seen:0}]))
  let checking=null
  function report(code,entry){
    const last=rooms.get(code)
    if(!entry){
      if(rooms.delete(code))drop(code)
      return
    }
    if(!last){
      if(rooms.size>=MOST)return
      keep(code,now())
    }
    rooms.set(code,{...entry,since:last?.since??now(),seen:now()})
  }
  async function check(){
    const old=[...rooms].filter(([,r])=>now()-r.seen>FRESH).sort((a,b)=>a[1].seen-b[1].seen).slice(0,CHECKS)
    await Promise.all(old.map(async([code,was])=>{
      let entry
      try{entry=await ask(code)}catch{return}
      // The room may have reported again while the question was on its way.
      if(rooms.get(code)===was)report(code,entry)
    }))
  }
  // Games with an open seat first, then the fullest, then the oldest.
  const closed=r=>+(r.active||r.count>=r.room)
  async function list(){
    await (checking??=check().finally(()=>{checking=null}))
    return [...rooms].filter(([,r])=>now()-r.seen<4*FRESH)
      .sort(([,a],[,b])=>closed(a)-closed(b)||b.count-a.count||a.since-b.since).slice(0,SHOWN)
      .map(([code,{since,seen,...r}])=>({code,...r}))
  }
  return {report,list}
}
