function texture(w,h,draw,repeat=false,linear=false){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  if(!linear)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=2;uploads.push(t);return t;
}
// Three octave bands in one repeating map. The road uses the blue
// channel for damp patches. The weave and timber use directional detail.
function grainMap(){
  const n=256,len=n*n,bytes=new Uint8ClampedArray(len*4);
  const sample=Float32Array.from({length:len},()=>roll()-.5);
  const land=new Float32Array(len);
  for(let step=2;step<=64;step*=2){
    const last=n/step-1;
    for(let j=0;j<n;j++){
      const a=(j/step|0)*n,b=((j/step+1)&last)*n;
      let v=j/step%1;v*=v*(3-2*v);
      for(let i=0;i<n;i++){
        const x=i/step|0,X=x+1&last;
        let u=i/step%1;u*=u*(3-2*u);
        land[j*n+i]+=mix(mix(sample[a+x],sample[a+X],u),mix(sample[b+x],sample[b+X],u),v)*sqrt(step);
      }
    }
  }
  for(let p=0;p<len;p++){
    const q=4*p,h=land[p],fleck=sample[p];
    bytes[q]=181+112*fleck+6*h;
    bytes[q+1]=181+50*fleck+4*h+(p%4===0?15:0)-((p>>8)%5===0?14:0);
    bytes[q+2]=115+23*h+22*fleck;
    bytes[q+3]=165+36*sample[p&255]+11*land[(p&255)+((p>>3)&0x1f00)]+15*fleck;
  }
  const t=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
  uploads.push(t);return t;
}
const grain=grainMap();
const inscriptions=[
  ['BLACKPINE','PASS   /   1 124 m'],['N7    SUMMIT','TUNNEL   280 m'],['047.62 L','TOTAL   071.38'],['LZ    →','MEDEVAC    /    07'],
  ['RANGER','DISTRICT  NO. 4'],['MOTOR POOL','SERVICE   24 H'],['DIESEL','DANGER   /   03'],['HALT','CHECKPOINT  17'],
  ['04  /  62','MOTOR TRANSPORT'],['07  /  62','MOTOR TRANSPORT'],['MT    4306','BC    ∙    142'],['FUEL','80 L   /   NO STEP'],
  ['CAUTION','LOCK BEFORE TRAVEL'],['MAX   10','PERSONNEL'],['LIFT    ↑','RELEASE PIN'],['R-2','SUPPLY POINT'],
  ['ATTENTION','FALLING ROCK'],['TUNNEL','CLOSED'],['STORES',''],['SHELTER','←    35 m']
];
const enamel=texture(1536,960,(c,w,h)=>{
  for(const [i,[top,bottom]] of inscriptions.entries()){
    c.save();c.translate((i%4)*384,(i>>2)*192);
    if(i===2){
      c.fillStyle='#151d1b';c.fillRect(0,0,384,192);
      c.fillStyle='#98b7a2';c.fillRect(13,11,358,170);
      c.fillStyle='#193237';c.font='bold 65px Mono,monospace';c.textAlign='right';
      c.fillText(top,340,87,322);c.font='bold 34px Mono,monospace';c.fillText(bottom,340,148);
      c.fillRect(25,99,329,3);c.restore();continue;
    }
    const dark=[6,11,12,14,16].includes(i),stencil=i>=8&&i<=10||i===13||i===15||i===18;
    c.fillStyle=dark?'#ecaf33':stencil?'#424634':i===7||i===17?'#a1281c':i<4?'#0a5345':'#254155';
    c.fillRect(0,0,384,192);
    c.fillStyle=c.strokeStyle=dark?'#211e19':'#fff6d7';c.lineWidth=4;
    if(!stencil)c.strokeRect(8,8,368,176);
    c.textAlign='center';c.font='89px Head, Impact, sans-serif';c.fillText(top,192,112,323);
    c.font='bold 28px Mono,monospace';c.fillText(bottom,192,158,325);
    if(i===18){
      // Six consignment slips occupy the old parcel label. Drawing them
      // into this sheet keeps the same texture count and noise stream.
      const cargo=[['N7','FIELD RADIO'],['P 04','SPARE PARTS'],['LIFT','THIS WAY UP'],
        ['D 316','MOTOR POOL'],['DRY','SHELTER'],['LZ 07','KEEP COOL']];
      for(const [j,[code,name]] of cargo.entries()){
        c.save();c.translate(j%3*128,(j/3|0)*96);
        c.fillStyle=['#d3cab1','#b8aa8b','#b88e52','#babeae','#cdc3a5','#aab9a2'][j];
        c.fillRect(0,0,128,96);c.fillStyle='#151512';
        c.font='bold 13px Mono,monospace';c.fillText(name,64,20,109);
        c.fillRect(10,25,108,2);
        c.font='37px Head, Impact, sans-serif';c.fillText(code,64,62,109);
        for(let k=0;k<32;k++){
          const x=11+k*2.37;
          c.fillRect(x,69,((k*7+j)%5)*.45+.37,16);
        }
        c.font='bold 17px Mono,monospace';c.fillText('0'+(j+1),105,84);
        c.restore();
      }
    }
    for(let j=0;j<780;j++){
      c.fillStyle=j%3?'#02060947':'#f9f6d945';
      c.fillRect(rand(0,384),rand(0,192),rand(.5,5),rand(.3,1.9));
    }
    for(const x of [20,364])for(const y of [20,172]){
      c.fillStyle='#17191c';c.fillRect(x-3,y-3,7,7);c.fillStyle='#989796';c.fillRect(x-2,y-3,5,4);
    }
    c.restore();
  }
});
function sign(x,y,z,w,side,id,bright=false){
  panel(x,y,z,w,w/2,side,white,bright?'calico':'print','print',.244,.194,(id%4)*.25+.003,.803-(id>>2)*.2);
}
// Static contact, long vehicle shadows, stains and edge wear. The pass is
// damp. Tyre ruts break up the pools of light on the wearing course.
function stains(){
  return texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#fff';c.fillRect(0,0,w,h);
    c.scale(w/48,h/60);c.translate(24,30);
    function spot(x,z,rx,rz,alpha,rgb='0,0,0'){
      c.save();c.translate(x,z);c.scale(rx,rz);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    // Vehicle shadows follow the drive and skid in the ground shader.
    for(const b of floor.walls.slice(fixedStart))if(b.y<.08&&b.h>.22){
      const x=b.x-b.w/2,z=b.z-b.d/2;
      c.fillStyle='rgba(7,14,20,.135)';
      for(let i=0;i<6;i++){
        const d=.055+.019*i*i;
        c.fillRect(x-d,z-d,b.w+2*d,b.d+2*d);
      }
      c.fillStyle='#080c11aa';c.fillRect(x,z,b.w,b.d);
    }
    for(let i=0;i<450;i++)spot(rand(-20,20),rand(-26,26),rand(.3,2),rand(.25,2.9),rand(.05,.32));
    for(const x of [-6.64,-4.7,-2.01,-.26]){
      for(let j=0;j<4;j++){
        c.strokeStyle='#18171820';c.lineWidth=rand(.06,.25);c.beginPath();
        c.moveTo(x,-28);
        for(let k=-27;k<=28;k+=2)c.lineTo(x+.22*sin(k*.44)+rand(-.12,.12),k);
        c.stroke();
      }
    }
    for(const x of [-1,1])for(const p of [0,.11,.23]){
      c.beginPath();c.moveTo(-1.34+x+p,-1);
      c.bezierCurveTo(-1.31+x+p,4,-4.21+x+p,1.6,-3.62+x+p,6);
      c.strokeStyle='#17171795';c.lineWidth=.13;c.stroke();
    }
    for(const x of [-7.8,1.3])for(let j=0;j<2400;j++){
      const side=rand(0,1);
      c.fillStyle=j%2?'#2d2011a8':'#51443385';
      c.fillRect(x+rand(-.69,.69)*side,rand(-26,27),rand(.01,.17),rand(.014,.13));
    }
    for(let j=0;j<110;j++){
      let x=rand(-17,18),z=rand(-26,27);
      c.beginPath();c.moveTo(x,z);
      for(let k=0;k<12;k++)c.lineTo(x+=rand(-.23,.45),z+=rand(-.34,.2));
      c.strokeStyle='#201e208b';c.lineWidth=rand(.013,.045);c.stroke();
    }
  },false,true);
}
