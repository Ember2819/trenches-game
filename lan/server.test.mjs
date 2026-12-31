import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:net'
import WebSocket from 'ws'
import { serve } from './server.mjs'
import { party } from './party.mjs'
import { lounge, FRESH } from './lounge.mjs'

test('One squad, five seats, one authority and clean round boundaries',{timeout:12000},async t=>{
  const probe=createServer().listen(0,'127.0.0.1')
  await once(probe,'listening')
  const port=probe.address().port
  await new Promise(done=>probe.close(done))
  const url='127.0.0.1:'+port
  const close=serve({port,html:Buffer.from('test game')})
  t.after(close)
  function join(){
    const p=new WebSocket('ws://'+url+'/squad','trenches-v1',{origin:'http://'+url})
    const inbox=[]
    p.on('message',bytes=>inbox.push(JSON.parse(bytes)))
    p.pull=async type=>{
      while(true){
        while(inbox.length){
          const m=inbox.shift()
          if(m.t===type)return m
        }
        await once(p,'message')
      }
    }
    p.post=m=>p.send(JSON.stringify(m))
    return p
  }
  const squad=[]
  for(let i=0;i<5;i++){
    const p=join()
    squad.push(p)
    assert.equal((await p.pull('roster')).id,i)
  }
  assert.equal((await once(join(),'close'))[0],4003)
  const [h,a,b,c,d]=squad
  a.post({t:'start',night:false})
  h.post({t:'start',night:true})
  const start=await h.pull('start')
  assert.ok(start.night)
  const {round}=start
  for(const p of squad.slice(1))assert.deepEqual(await p.pull('start'),start)
  d.post({t:'input',round,from:1,data:[23]})
  assert.deepEqual(await h.pull('input'),{t:'input',from:4,round,data:[23]})
  c.post({t:'world',round,spoof:true})
  c.post({t:'input',round,data:[]})
  await h.pull('input')
  h.post({t:'world',round,score:37})
  assert.equal((await a.pull('world')).score,37)
  h.post({t:'end',round,won:true})
  assert.equal((await d.pull('end')).won,true)
  h.post({t:'start'})
  const second=await h.pull('start')
  assert.notEqual(second.round,round)
  b.post({t:'input',round,data:[1]})
  b.post({t:'input',round:second.round,data:[2]})
  assert.deepEqual((await h.pull('input')).data,[2])
  h.close()
  await a.pull('closed')
  assert.equal((await a.pull('roster')).id,0)
  assert.equal(await (await fetch('http://'+url)).text(),'test game')
  assert.equal((await fetch('http://'+url+'/src/game.js')).status,404)
})

test('A new primary keeps the drone cases until the guest chooses a pistol',()=>{
  const lobby=party('local'),peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)}})
  const host=peer(),guest=peer()
  lobby.join(host);lobby.join(guest)
  const kit=(primary,secondary)=>lobby.message(guest,JSON.stringify({t:'kit',primary,secondary}))
  kit(1,5)
  assert.equal(host.latest.backups[1],5)
  kit(3)
  assert.equal(host.latest.picks[1],3)
  assert.equal(host.latest.backups[1],5)
  kit(3,4)
  assert.equal(host.latest.backups[1],4)
  assert.equal(guest.latest.backups[1],4)
})

test('Crossfire kit edits are scoped to one seat and one round',()=>{
  const saved=new Map(),resume=()=>party('local',(p,info)=>saved.set(p,info),saved)
  let room=resume()
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)}})
  const host=peer(),guest=peer()
  room.join(host);room.join(guest)
  const post=(p,m)=>room.message(p,JSON.stringify(m))
  post(host,{t:'start',mode:3,site:3,bots:false})
  const round=host.latest.round
  const kit={t:'kit',round,primary:8,secondary:5,id:0,from:0}
  for(const change of [{round:undefined},{round:round+1},{primary:9},{secondary:6},{secondary:.5},{primary:'3'}]){
    post(guest,{...kit,...change})
    assert.equal(host.latest.t,'start')
  }
  post(guest,kit)
  assert.deepEqual(host.latest.picks,[0,8,0,0,0])
  assert.deepEqual(host.latest.backups,[0,5,0,0,0])
  post(host,{...kit,primary:3,secondary:1})
  assert.equal(guest.latest.active,true)
  assert.deepEqual(guest.latest.picks,[3,8,0,0,0])
  room=resume()
  post(host,{t:'end',round})
  post(guest,{...kit,primary:2})
  assert.deepEqual(host.latest.picks,[3,8,0,0,0])
  post(host,{t:'start'})
  assert.deepEqual(guest.latest.backups,[1,5,0,0,0])
  post(host,kit)
  assert.equal(host.latest.t,'start')
  post(host,{t:'end',round:round+1})
  post(host,{t:'start',mode:4})
  post(guest,{...kit,round:round+2,primary:0})
  assert.equal(host.latest.t,'start')
})

test('Armory choices belong to seats and survive hibernation, leader changes and rematches',()=>{
  const saved=new Map()
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)}})
  const a=peer(),b=peer(),c=peer()
  const resume=()=>party('local',(p,info)=>saved.set(p,info),saved.entries())
  let lobby=resume()
  const chat=(p,data)=>lobby.message(p,JSON.stringify(data))
  lobby.join(a);lobby.join(b);lobby.join(c)
  chat(a,{t:'time',mode:1,site:1,bots:true})
  chat(b,{t:'kit',primary:2,secondary:1,id:0})
  chat(c,{t:'kit',primary:8,secondary:5})
  chat(c,{t:'kit',primary:9})
  chat(c,{t:'kit',primary:0,secondary:6})
  chat(c,{t:'kit',primary:0,secondary:'1'})
  chat(b,{t:'time',mode:4})
  lobby=resume()
  chat(a,{t:'start'})
  assert.deepEqual(c.latest.backups,[0,1,5,0,0])
  assert.deepEqual(a.latest.picks,[0,2,8,0,0])
  assert.equal(b.latest.mode,1)
  assert.equal(a.latest.site,1)
  chat(a,{t:'pause',round:a.latest.round,paused:true})
  assert.equal(b.latest.t,'start')
  chat(b,{t:'kit',primary:0,secondary:0})
  chat(a,{t:'end',round:a.latest.round})
  assert.deepEqual(c.latest.backups,[0,1,5,0,0])
  lobby.depart(a)
  assert.deepEqual(c.latest.backups,[1,0,5,0,0])
  chat(b,{t:'start'})
  assert.equal(b.latest.t,'start')
  assert.deepEqual(b.latest.picks,[2,0,8,0,0])
  assert.deepEqual(b.latest.backups,[1,0,5,0,0])
})

test('Codes tell a new game from a friend\'s, and a dropped page gets its seat back',()=>{
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)},close(code){this.code=code;this.readyState=3}})
  const [a,b,c,d,e]=Array.from({length:5},peer)
  const room=party('online')
  const say=(p,m)=>room.message(p,JSON.stringify(m))
  room.join(a,'join','a');assert.equal(a.code,4004)
  a.code=0;a.readyState=1
  room.join(a,'new','a');assert.equal(a.latest.id,0)
  room.join(b,'new','b');assert.equal(b.code,4009)
  b.readyState=1;room.join(b,'join','b');assert.equal(b.latest.id,1)
  say(a,{t:'name',name:'Ann'});say(a,{t:'kit',primary:3,secondary:2})
  // The old socket has not noticed yet that it is gone.
  room.join(c,'back','a')
  assert.equal(a.code,4000)
  assert.equal(c.latest.id,0)
  assert.equal(c.latest.names[0],'Ann')
  assert.equal(c.latest.picks[0],3)
  room.depart(a)
  assert.deepEqual(b.latest.names.map(Boolean),[true,true,false,false,false])
  // Mid-match, a guest's seat goes to the lead's bots first.
  say(c,{t:'start'})
  room.join(d,'back','b')
  assert.equal(d.code,4001)
  assert.equal(c.latest.names[1],null)
  // The lead coming back ends the match for whoever is left.
  room.join(e,'back','a')
  assert.equal(e.latest.t,'roster')
  assert.equal(e.latest.active,false)
  assert.equal(e.latest.id,0)
})

test('1v1 takes two or three, in an area the lead picks',()=>{
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)},close(code,why){this.code=code;this.why=why;this.readyState=3}})
  const [a,b,c,d,e]=Array.from({length:5},peer)
  const room=party('online')
  const say=(p,m)=>room.message(p,JSON.stringify(m))
  room.join(a,'new','a');say(a,{t:'time',mode:6,site:1,area:2})
  say(a,{t:'start'});assert.equal(a.latest.t,'roster')
  room.join(b,'join','b');room.join(c,'join','c')
  assert.deepEqual([c.latest.mode,c.latest.site,c.latest.area],[6,1,2])
  say(b,{t:'time',area:0});say(a,{t:'time',area:-1});assert.equal(a.latest.area,2)
  room.join(d,'join','d')
  assert.equal(d.code,4003);assert.match(d.why,/Three can play/)
  // A larger squad that switches to 1v1 stays in the lobby until two leave.
  say(a,{t:'time',mode:3});d.readyState=1;room.join(d,'join','d')
  assert.equal(d.latest.id,3)
  say(a,{t:'time',mode:6});say(a,{t:'start'})
  assert.equal(a.latest.t,'roster');assert.equal(a.latest.active,false)
  room.depart(b)
  say(a,{t:'start'})
  assert.equal(d.latest.t,'start');assert.deepEqual([d.latest.mode,d.latest.area],[6,2])
  // Nobody can sit in on a match that is going.
  room.join(e,'join','e');assert.equal(e.code,4001)
})

test('A room only seats pages of the same build',()=>{
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)},close(code,why){this.code=code;this.why=why;this.readyState=3}})
  const [a,b,c,d,e]=Array.from({length:5},peer),saved=new Map(),heard=[]
  let room=party('online',(p,info)=>saved.set(p,info),[],entry=>heard.push(entry))
  const say=(p,m)=>room.message(p,JSON.stringify(m))
  room.join(a,'new','a','200');room.join(b,'join','b','200');assert.equal(b.latest.id,1)
  // One that needs a refresh, one the room is too old for, and one from
  // before pages said what they were.
  room.join(c,'join','c','100');assert.equal(c.code,4010)
  room.join(d,'join','d','300');assert.equal(d.code,4011)
  room.join(e,'join','e');assert.equal(e.code,4003);assert.match(e.why,/Refresh/)
  say(a,{t:'time',mode:7,site:1,open:true})
  assert.deepEqual([b.latest.mode,b.latest.site],[7,1]);assert.equal(heard.at(-1).v,'200')
  // The same goes for a room that slept.
  room=party('online',()=>{},[...saved]);c.readyState=1;c.code=0
  room.join(c,'join','c','100');assert.equal(c.code,4010)
  // Everyone gone, the code belongs to whoever comes next.
  room.depart(a);room.depart(b);c.readyState=1;c.code=0
  room.join(c,'new','c','100');assert.equal(c.code,0);assert.equal(c.latest.id,0)
})

test('Only a public room is announced, and only when something changed',()=>{
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)},close(code){this.code=code;this.readyState=3}})
  const [a,b,c]=Array.from({length:3},peer),saved=new Map(),heard=[]
  const resume=()=>party('online',(p,info)=>saved.set(p,info),[...saved],entry=>heard.push(entry))
  let room=resume()
  const say=(p,m)=>room.message(p,JSON.stringify(m))
  room.join(a,'new','a');say(a,{t:'name',name:'Ann'});say(a,{t:'time',mode:6,site:1,area:2})
  assert.equal(heard.length,0);assert.equal(a.latest.open,false)
  room.join(b,'join','b');say(b,{t:'time',open:true})
  assert.equal(heard.length,0)
  say(a,{t:'time',open:true})
  assert.deepEqual(heard,[{lead:'Ann',mode:6,site:1,area:2,night:false,active:false,count:2,room:3,v:''}])
  assert.equal(b.latest.open,true)
  // Choosing a gun is nobody else's business.
  say(b,{t:'kit',primary:2});assert.equal(heard.length,1)
  say(a,{t:'start'});assert.equal(heard.at(-1).active,true)
  say(a,{t:'end',round:1,won:true});assert.equal(heard.at(-1).active,false)
  // A room that slept knows what it said last.
  room=resume();const said=heard.length
  say(b,{t:'kit',primary:3});assert.equal(heard.length,said)
  room.depart(a);saved.delete(a)
  assert.equal(heard.at(-1).count,1);assert.notEqual(heard.at(-1).lead,'Ann')
  say(b,{t:'time',open:false});assert.equal(heard.at(-1),null)
  say(b,{t:'time',open:true})
  room=resume();room.depart(b);assert.equal(heard.at(-1),null);assert.equal(room.listing(),null)
  // The code starts out private again.
  room.join(c,'new','c');assert.equal(c.latest.open,false);assert.equal(heard.at(-1),null)
})

test('The public list checks quiet rooms and drops the ones that are gone',async()=>{
  let clock=1e6
  const kept=new Map(),truth=new Map(),asked=[]
  const game=(lead,count=1,more)=>({lead,mode:3,site:0,area:0,night:false,active:false,count,room:5,...more})
  const open=()=>lounge({saved:[...kept],keep:(c,t)=>kept.set(c,t),drop:c=>kept.delete(c),now:()=>clock,
    ask:async code=>{asked.push(code);if(truth.get(code)==='down')throw Error('down');return truth.get(code)??null}})
  let list=open()
  const codes=async()=>(await list.list()).map(r=>r.code)
  list.report('BBBBB',game('Ann'));clock++
  list.report('CCCCC',game('Bo',3));clock++
  list.report('DDDDD',game('Cy',5));clock++
  list.report('FFFFF',game('Di',2,{active:true}));clock++
  list.report('GGGGG',game('Ed'))
  assert.deepEqual(await codes(),['CCCCC','BBBBB','GGGGG','DDDDD','FFFFF'])
  assert.deepEqual((await list.list())[0],{code:'CCCCC',...game('Bo',3)})
  list.report('GGGGG',null);list.report('HHHHH',null)
  assert.deepEqual([...kept.keys()],['BBBBB','CCCCC','DDDDD','FFFFF']);assert.deepEqual(asked,[])
  clock+=FRESH+1;truth.set('BBBBB',game('Ann',4));truth.set('CCCCC','down')
  assert.deepEqual(await codes(),['BBBBB','CCCCC'])
  assert.deepEqual([...kept.keys()],['BBBBB','CCCCC'])
  // After a restart nothing is shown until the room itself has answered.
  list=open();assert.deepEqual(await codes(),['BBBBB'])
  truth.set('CCCCC',game('Bo'));assert.deepEqual(await codes(),['BBBBB','CCCCC'])
  // What a room says itself beats an answer that was already on its way.
  clock+=FRESH+1
  const slow=list.list();list.report('BBBBB',null)
  assert.deepEqual((await slow).map(r=>r.code),['CCCCC'])
})

test('Boarding reserves Cape Sira for its five seats and shares the deployment',()=>{
  const room=party('online')
  const seats=Array.from({length:5},()=>({readyState:1,send(s){this.latest=JSON.parse(s)}}))
  const say=(i,m)=>room.message(seats[i],JSON.stringify(m))
  seats.forEach((p,i)=>room.join(p,i?'join':'new','s'+i))
  say(0,{t:'time',mode:8,site:2,night:true})
  say(2,{t:'time',mode:1,site:1})
  say(0,{t:'time',mode:11,site:0})
  assert.equal(seats[4].latest.mode,8)
  assert.equal(seats[4].latest.site,2)
  say(0,{t:'time',mode:1,site:2})
  assert.equal(seats[4].latest.site,0)
  say(0,{t:'start',mode:8})
  for(const {latest:m} of seats)assert.deepEqual([m.t,m.mode,m.site,m.night],['start',8,2,true])
})

test('Subway and oil rig selections survive a room restore and reach every player',()=>{
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)}})
  for(const site of [3,4])for(const mode of [1,2,3,4,6,7,10]){
    const players=[peer(),peer()],saved=new Map(),store=(p,s)=>saved.set(p,s)
    let room=party('online',store)
    players.forEach((p,i)=>room.join(p,i?'join':'new','s'+i))
    const say=(id,data)=>room.message(players[id],JSON.stringify(data))
    const area=mode===6?2:0
    say(0,{t:'time',site,mode,area,night:true,open:true})
    say(1,{t:'time',site:0})
    say(0,{t:'time',site:5})
    assert.equal(players[1].latest.site,site)
    room=party('online',store,saved)
    say(0,{t:'start'})
    for(const {latest:m} of players)assert.deepEqual([m.t,m.site,m.mode,m.area,m.night],['start',site,mode,area,true])
  }
})

test('Convoy Ambush locks the pass to night, including restored rooms',()=>{
  const saved=new Map(),store=(peer,data)=>saved.set(peer,data),heard=[]
  const players=Array.from({length:5},()=>({readyState:1,send(s){this.latest=JSON.parse(s)}}))
  let room=party('online',store,[],entry=>heard.push(entry))
  const say=(i,m)=>room.message(players[i],JSON.stringify(m))
  players.forEach((p,i)=>room.join(p,i?'join':'new','s'+i))
  say(0,{t:'time',mode:9,site:3,night:false,open:true})
  say(1,{t:'time',mode:3,site:1})
  say(0,{t:'time',night:false,site:0})
  assert.equal(heard.at(-1).night,true)
  for(const {latest:m} of players)assert.deepEqual([m.mode,m.site,m.night],[9,5,true])
  room=party('online',store,saved)
  say(0,{t:'time',mode:5})
  say(0,{t:'time',mode:1,site:3})
  assert.deepEqual([players[2].latest.site,players[2].latest.night],[3,false])
  say(0,{t:'time',mode:9})
  say(0,{t:'time',mode:2,site:5})
  assert.equal(players[2].latest.site,0)
  say(0,{t:'start',mode:9,site:0,night:false})
  for(const {latest:m} of players)assert.deepEqual([m.t,m.mode,m.site,m.night],['start',9,5,true])
})

test('Dead Drop keeps each new kit with its seat and leaves the clock running',()=>{
  const peer=()=>({readyState:1,send(s){this.latest=JSON.parse(s)}})
  for(const channel of ['online','local']){
    const room=party(channel),a=peer(),b=peer()
    const chat=(p,data)=>room.message(p,JSON.stringify(data))
    room.join(a,'new','a');room.join(b,'join','b')
    chat(a,{t:'start',mode:10,site:4})
    const {round}=a.latest
    assert.deepEqual([a.latest.t,b.latest.mode,b.latest.site],['start',10,4])
    chat(b,{t:'kit',round:round-1,primary:6})
    chat(a,{t:'pause',round,paused:true})
    assert.equal(a.latest.t,'start')
    assert.equal(b.latest.t,'start')
    chat(b,{t:'kit',round,id:0,primary:5,secondary:4})
    assert.deepEqual(a.latest.picks,[0,5,0,0,0])
    assert.deepEqual(a.latest.backups,[0,4,0,0,0])
    chat(a,{t:'end',round})
    chat(a,{t:'start',mode:10,site:1})
    assert.deepEqual(b.latest.picks,[0,5,0,0,0])
    assert.equal(b.latest.site,1)
  }
})
