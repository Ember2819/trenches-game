// A single party on a trusted LAN. Slot zero owns the mission. The relay
// owns membership and round boundaries, and assigns the sender of each input.
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { WebSocketServer } from 'ws'
import { party, protocol } from './party.mjs'

const addresses = Object.values(networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&
  /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))
const directory = fileURLToPath(new URL('../',import.meta.url))
export function serve({hosts=['127.0.0.1'],port=8080,html=readFileSync(directory+'index.html')}={}){
  const ranges = addresses.filter(i=>hosts.includes(i.address))
  const ipv4 = ip=>ip.split('.').reduce((x,o)=>(x<<8)|Number(o),0)
  const local = ip=>ip==='127.0.0.1'||ranges.some(i=>!((ipv4(i.address)^ipv4(ip))&ipv4(i.netmask)))
  const allowed = new Set([...hosts,'localhost'].map(h=>h+(port===80?'':':'+port)))
  const files = new Map()
  function asset(paths,body,type){
    const zipped=gzipSync(body,{level:1})
    for(const path of paths)files.set(path,{body,zipped,type})
  }
  asset(['/','/index.html'],html,'text/html; charset=utf-8')
  asset(['/icon.svg','/favicon.ico'],readFileSync(directory+'icon.svg'),'image/svg+xml')
  function handle(req,res){
    const file=files.get(req.url.split('?')[0])
    if(!allowed.has(req.headers.host)||!file||!['GET','HEAD'].includes(req.method)){
      res.writeHead(404).end();return
    }
    const gzip=/\bgzip\b/.test(req.headers['accept-encoding']||'')
    const buf=gzip?file.zipped:file.body
    if(gzip)res.setHeader('Content-Encoding','gzip')
    res.writeHead(200,{'Content-Type':file.type,'Content-Length':buf.length,
      'Vary':'Accept-Encoding','Cache-Control':'private, no-cache','X-Content-Type-Options':'nosniff'})
    res.end(req.method==='HEAD'?undefined:buf)
  }
  const ws=new WebSocketServer({noServer:true,maxPayload:32768,perMessageDeflate:false})
  const invite='http://'+(hosts.find(ip=>ip!=='127.0.0.1')||'localhost')+(port===80?'':':'+port)+'/'
  const room=party(invite)
  ws.on('connection',p=>{
    p.alive=true
    p.on('pong',()=>{p.alive=true})
    p.on('error',()=>p.terminate())
    p.on('close',()=>room.depart(p))
    p.on('message',(bytes,binary)=>room.message(p,binary?null:bytes.toString()))
    room.join(p)
  })
  const timer=setInterval(()=>{
    for(const p of ws.clients){
      if(!p.alive)p.terminate()
      else{p.alive=false;p.ping()}
    }
  },10000)
  timer.unref()
  const servers=hosts.map(host=>{
    const http=createServer(handle)
    http.on('connection',socket=>{if(!local(socket.remoteAddress))socket.destroy()})
    http.on('upgrade',(req,socket,head)=>{
      if(req.url!='/squad'||!allowed.has(req.headers.host)||
        req.headers.origin!=='http://'+req.headers.host||req.headers['sec-websocket-protocol']!==protocol){
        socket.destroy();return
      }
      ws.handleUpgrade(req,socket,head,peer=>ws.emit('connection',peer))
    })
    http.listen(port,host,()=>console.log('Trenches on http://'+host+':'+port))
    return http
  })
  return ()=>{clearInterval(timer);for(const p of ws.clients)p.terminate();ws.close();for(const s of servers)s.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const binds=process.argv.slice(2)
  const hosts=['127.0.0.1',...addresses.filter(i=>binds.length?binds.includes(i.address):!i.name.match(/^(docker|br-|vmnet|veth|tun|tailscale)/)).map(i=>i.address)]
  serve({hosts:[...new Set(hosts)],port:Number(process.env.PORT||8080)})
}
