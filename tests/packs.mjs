// node build.mjs --online && node tests/packs.mjs
// Optionally pass a standalone file and the origin of the local Worker.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'

const path=process.argv[2]||'index.html',host=process.argv[3]
const disk=readFileSync(path,'utf8')
const fetchFile=async url=>{
  const r=await fetch(new URL(url,host))
  assert.equal(r.status,200,url)
  const cached=r.headers.get('Cache-Control')||''
  if(url==='/')assert.match(cached,/no-cache/)
  else assert.match(cached,/max-age=31536000, immutable/)
  return Buffer.from(await r.arrayBuffer())
}
const web=async url=>host?fetchFile(url):readFileSync(resolve('online/public',url==='/'?'index.html':'.'+url))
const html=(await web('/')).toString()
const packed=disk.match(/<template id="assets" data-packed="([^"]+)"/)[1]
const files=html.match(/<template id="assets" data-files="([^"]+)"/)[1].split(' ')
assert.equal(files.length,3)
assert.ok(!disk.includes('href="/packs/'))
assert.ok(!html.includes('data-packed="'))
const groups=new Set(),packs=[]
for(const file of files){
  const [,url,key,hash,n]=file.match(/^(\/packs\/(core|audio|scenery)-([\da-f]{16})\.bin):(\d+)$/)
  const data=await web(url)
  assert.equal(data.length,Number(n),url)
  assert.ok(data.length<25*1024*1024,url)
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0,16),hash)
  assert.ok(html.includes('rel="preload" as="fetch" crossorigin href="'+url+'"'))
  assert.ok(!groups.has(key))
  groups.add(key)
  packs.push(data)
}
// Assembly can move a slice to the model decompression prelude. Match
// slices by where they're consumed, and check each byte was used once.
const offline=[...disk.matchAll(/packedAssets\.slice\((\d+),(\d+)\)/g)]
const online=[...html.matchAll(/packedAssets\[(\d+)\]\.slice\((\d+),(\d+)\)/g)]
assert.ok(offline.length>0)
assert.equal(offline.length,online.length)
const spans=packs.map(()=>[]),slices=[]
for(const [i,[,a,b]] of offline.entries()){
  const [,p,l,r]=online[i].map(Number)
  const data=Buffer.from(packed.slice(+a,+b),'base64')
  assert.ok(p>=0&&p<packs.length&&l>=0&&r>l&&r<=packs[p].length)
  assert.ok(data.equals(packs[p].subarray(l,r)),'Mismatched block '+i)
  slices.push([+a,+b])
  spans[p].push([l,r])
}
function contiguous(offsets,length){
  let end=0
  for(const [l,r] of offsets.sort((a,b)=>a[0]-b[0])){
    assert.equal(l,end,'Gap or overlap')
    end=r
  }
  assert.equal(end,length)
}
contiguous(slices,packed.length)
spans.forEach((s,i)=>contiguous(s,packs[i].length))
console.log('Verified',offline.length,'identical asset blocks in',groups.size,'packs and one offline file')
