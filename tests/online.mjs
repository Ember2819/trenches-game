// Exercise a new, isolated room on either Wrangler dev or the deployed Worker.
import WebSocket from '../lan/node_modules/ws/wrapper.mjs'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
const origin=process.argv[2]||'http://127.0.0.1:8976'
const base=origin.replace(/^http/,'ws')+'/squad/'
const letters='BCDFGHJKMNPQRSTVWXYZ23456789'
const key=()=>Array.from(randomBytes(5),n=>letters[n%letters.length]).join('')
const code=key(),sockets=[]
const closed=async room=>(await once(room,'close',{signal:AbortSignal.timeout(8000)}))[0]
function join(room=code+'?as=join'){
  const socket=new WebSocket(base+room,'trenches-v1',{origin})
  sockets.push(socket)
  const messages=[]
  socket.on('message',data=>messages.push(JSON.parse(data)))
  socket.on('error',e=>console.error(e.message))
  socket.read=async t=>{
    while(true){
      while(messages.length){
        const packet=messages.shift()
        if(packet.t===t)return packet
      }
      await once(socket,'message',{signal:AbortSignal.timeout(8000)})
    }
  }
  socket.post=m=>socket.send(JSON.stringify(m))
  return socket
}
try{
  // A code nobody has given out is an error, not an empty room.
  assert.equal(await closed(join()),4004)
  const a=join(code+'?as=new&me=aa')
  const r=await a.read('roster')
  assert.equal(new URL(r.invite).hash,'#'+code)
  if(origin.startsWith('https:'))assert.equal(new URL(r.invite).origin,origin)
  assert.equal(r.id,0)
  const b=join(),c=join(key()+'?as=new')
  assert.equal(await closed(join(code+'?as=new')),4009)
  assert.equal((await b.read('roster')).id,1)
  assert.equal((await c.read('roster')).id,0)
  const s=await a.read('roster')
  assert.equal(s.names.filter(Boolean).length,2)
  assert.equal(c.readyState,1)
  b.post({t:'kit',primary:4,secondary:1})
  const equipped=await a.read('roster')
  assert.deepEqual(equipped.backups,[0,1,0,0,0])
  assert.deepEqual(equipped.picks,[0,4,0,0,0])
  a.post({t:'start',night:true,mode:1,site:1})
  const match=await b.read('start')
  assert.deepEqual(await a.read('start'),match)
  assert.equal(match.mode,1)
  assert.equal(match.site,1)
  assert.deepEqual(match.picks,equipped.picks)
  assert.deepEqual(match.backups,equipped.backups)
  const round=match.round
  b.post({t:'input',round,data:[1,2,3]})
  const input=await a.read('input')
  assert.deepEqual(input.data,[1,2,3])
  assert.equal(input.from,1)
  const snapshot={t:'world',round,poses:Array.from({length:14},(_,i)=>Array(34).fill(i)),score:10.5}
  a.post(snapshot)
  assert.deepEqual(await b.read('world'),snapshot)
  assert.equal(await closed(join()),4001)
  a.post({t:'end',round,won:true,why:'Extracted'})
  assert.equal((await b.read('end')).won,true)
  await b.read('roster')
  // The same page coming back keeps its seat and stays the lead.
  const again=join(code+'?as=back&me=aa')
  const back=await again.read('roster')
  assert.equal(back.id,0)
  assert.equal(back.names.filter(Boolean).length,2)
  assert.equal(await closed(a),4000)
  await b.read('roster')
  again.close()
  assert.equal((await b.read('roster')).id,0)
  // A page from before there were codes still reaches its long room.
  const old=join(randomBytes(16).toString('hex'))
  assert.equal((await old.read('roster')).id,0)
  // Pages of different builds are kept apart, each with its own reason.
  const same=key(),first=join(same+'?as=new&me=v1&v=200')
  assert.equal((await first.read('roster')).id,0)
  assert.equal(await closed(join(same+'?as=join&me=v2&v=100')),4010)
  assert.equal(await closed(join(same+'?as=join&me=v3&v=300')),4011)
  assert.equal(await closed(join(same+'?as=join&me=v4')),4003)
  const second=join(same+'?as=join&me=v5&v=200')
  assert.equal((await second.read('roster')).id,1)
  first.close();second.close()
  // Only games whose lead made them public are listed, and only while they last.
  const listing=async wanted=>(await (await fetch(origin+'/rooms',{signal:AbortSignal.timeout(8000)})).json()).rooms.find(r=>r.code===wanted)
  const settles=async(wanted,test,what)=>{
    for(let tries=0;tries<16;tries++){
      const r=await listing(wanted)
      if(test(r))return r
      await new Promise(done=>setTimeout(done,600))
    }
    assert.fail(what+': '+JSON.stringify(await listing(wanted)))
  }
  const open=key(),host=join(open+'?as=new&me=host')
  assert.equal((await host.read('roster')).open,false)
  host.post({t:'name',name:'Test game'})
  host.post({t:'time',mode:3,site:1,night:true,open:true})
  host.post({t:'here'})
  assert.equal((await host.read('here')).t,'here')
  const shown=await settles(open,r=>r?.lead==='Test game','A public game is listed')
  assert.deepEqual(shown,{code:open,lead:'Test game',mode:3,site:1,area:0,night:true,active:false,count:1,room:5,v:''})
  assert.equal(await listing(code),undefined)
  const visitor=join(open+'?as=join')
  assert.equal((await visitor.read('roster')).open,true)
  await settles(open,r=>r?.count===2,'The number of players is right')
  host.post({t:'start'})
  const {round:playing}=await visitor.read('start')
  await settles(open,r=>r?.active,'A match shows as started')
  // Invalid or stale live edits must not get ahead of the valid kit.
  await host.read('start')
  visitor.post({t:'kit',round:playing-1,primary:1,secondary:3})
  visitor.post({t:'kit',round:playing,primary:8,secondary:5,from:0})
  for(const s of [host,visitor]){
    const edit=await s.read('roster')
    assert.equal(edit.active,true)
    assert.deepEqual(edit.picks,[0,8,0,0,0])
    assert.deepEqual(edit.backups,[0,5,0,0,0])
  }
  host.post({t:'end',round:playing,won:true})
  await settles(open,r=>r&&!r.active,'And as finished')
  host.post({t:'time',open:false})
  await settles(open,r=>!r,'A private game is taken off')
  host.post({t:'time',open:true})
  await settles(open,r=>r,'And can go back on')
  host.close();visitor.close()
  await settles(open,r=>!r,'An empty game is taken off')
  for(const bad of ['ABCDE','bcdfg','BCDF','BCDFG/x']){
    const [request,reply]=await once(new WebSocket(base+bad,'trenches-v1',{origin}),'unexpected-response',{signal:AbortSignal.timeout(8000)})
    assert.equal(reply.statusCode,404,bad)
    request.destroy()
  }
  console.log('Passed codes, wrong code, taken code, reconnecting, invite, isolation, independent loadouts, Ashline deployment, inputs, snapshots, in-progress lock, extraction, lead handoff and the public list.')
}finally{
  for(const ws of sockets)ws.terminate()
}
// Refused sockets can linger on the far side. Nothing is left to wait for.
process.exit()
