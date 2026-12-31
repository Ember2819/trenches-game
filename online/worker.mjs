import { DurableObject } from 'cloudflare:workers'
import { party, protocol, roomCode } from '../lan/party.mjs'
import { lounge } from '../lan/lounge.mjs'

// The list of public games is one more object of the same class. Its name
// can't be typed as a room code. A class of its own would need a migration,
// and Cloudflare can't roll a site back past one of those.
const squad=(env,name)=>env.SQUADS.get(env.SQUADS.idFromName(name)),LOUNGE='public games'
// Everyone browsing at the same moment shares one answer.
let shown='',shownAt=0
async function rooms(env){
  if(Date.now()-shownAt>2000){
    shown=JSON.stringify({rooms:await squad(env,LOUNGE).publicRooms()})
    shownAt=Date.now()
  }
  return shown
}

// The static game is served directly by Cloudflare. Only the public list and
// WebSocket upgrades with a room code need a Worker invocation. Pages that were
// open before codes existed still use their long room names.
export default {
  async fetch(request,env){
    const url=new URL(request.url)
    if(url.pathname==='/rooms'&&request.method==='GET')
      return new Response(await rooms(env),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
    const [,path,code,...rest]=url.pathname.split('/')
    if(path!=='squad'||rest.length||!(roomCode.test(code)||/^[a-f0-9]{32}$/.test(code))||request.method!=='GET')return new Response('Not found',{status:404})
    const h=request.headers
    if(h.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426})
    if(h.get('Origin')!==url.origin||h.get('Sec-WebSocket-Protocol')!==protocol)
      return new Response('Use the game lobby',{status:403})
    return squad(env,code).fetch(request)
  }
}

// Pages say they are still there every 25 seconds. The runtime answers for a
// sleeping room. Background tabs may only manage it once a minute.
const HERE='{"t":"here"}',GONE=150e3
export class Squad extends DurableObject {
  constructor(ctx,env){
    super(ctx,env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(HERE,HERE))
    const connections=ctx.getWebSockets().map(ws=>[ws,ws.deserializeAttachment()]).filter(([,m])=>m)
    if(connections.length)this.setup(connections[0][1].invite,connections)
  }
  setup(invite,restored){
    const code=invite.split('#').pop()
    this.room=party(invite,(ws,meta)=>ws.serializeAttachment(meta),restored,entry=>{
      // One stub, so that reports arrive in the order they were made.
      this.lounge??=squad(this.env,LOUNGE)
      if(roomCode.test(code))this.ctx.waitUntil(this.lounge.report(code,entry).catch(()=>{}))
    })
  }
  fetch(request){
    const url=new URL(request.url)
    if(!this.room)this.setup(url.origin+'/#'+url.pathname.split('/').pop())
    const [client,server]=Object.values(new WebSocketPair())
    const q=url.searchParams,who=[q.get('as')||'',(q.get('me')||'').slice(0,32),/^\d{1,12}$/.test(q.get('v'))?q.get('v'):'']
    // A socket handed to the hibernation API can't be closed before this
    // response is out. Turn people away on an ordinary one.
    const no=this.room.refusal(...who)
    if(no){server.accept();server.close(...no)}
    else{this.ctx.acceptWebSocket(server);this.room.join(server,...who)}
    return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':protocol}})
  }
  webSocketMessage(ws,data){this.room?.message(ws,data)}
  webSocketClose(ws){
    this.room?.depart(ws)
    if(ws.readyState!==3)ws.close(1000,'Left squad')
  }
  webSocketError(ws){this.room?.depart(ws)}

  // What the list asks a room it hasn't heard from. Anyone whose computer went
  // to sleep loses their seat first, so nobody joins a game without a lead.
  listing(){
    for(const ws of this.ctx.getWebSockets()){
      const last=this.ctx.getWebSocketAutoResponseTimestamp(ws)
      if(!last||Date.now()-last<GONE)continue
      this.room?.depart(ws)
      try{ws.close(4006,'Away too long')}catch{}
    }
    return this.room?.listing()??null
  }

  async openLounge(){
    const kv=this.ctx.storage
    return lounge({saved:await kv.list(),keep:(code,since)=>kv.put(code,since),drop:code=>kv.delete(code),
      ask:code=>squad(this.env,code).listing()})
  }
  async report(code,entry){(await (this.public??=this.openLounge())).report(code,entry)}
  async publicRooms(){return (await (this.public??=this.openLounge())).list()}
}
