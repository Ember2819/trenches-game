// Extra rows of the ship's existing label sheet. Draw these with a local
// stream so the shore, skiffs and approach lighting keep their own seed.
const signs=paint(2048,768,(c,w,h)=>{
  const saved=seed,ink='#1b2422',ivory='#f6edcd';
  decals.push(['AFT','ENGINE  /  BUNKS'],['FWD','MAIN DECK'],['MESS','04'],['SICK BAY','05'],
    ['PASSAGE','MAIN DECK'],['DANGER','440 VOLTS'],['DIESEL','NO. 02'],['HYDRAULIC','OIL   68'],
    ...Array(8).fill([]));
  function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function text(col,str,x,y,k,width=220){
    c.fillStyle=col;c.font='900 '+k+'px Arial,sans-serif';c.fillText(str,x,y,width);
  }
  const chevrons=()=>{
    rect('#dda338',0,0,256,128);
    c.save();c.transform(1,0,-.65,1,0,0);
    for(let x=0;x<350;x+=64)rect(ink,x,0,32,128);
    c.restore();
  };
  decals.forEach(([title,line],i)=>{
    c.save();c.translate(i%8*256,(i>>3)*128);c.beginPath();c.rect(0,0,256,128);c.clip();
    c.textAlign='center';
    if(i===40||i===41){
      // Watertight packing case and rough-sawn lid. Nail stains follow
      // both battens, leaving wider gaps on the split ends.
      for(let j=0;j<5;j++){
        const y=j*26;
        rect(['#ab8660','#977352','#ae8b65','#967852'][j%4],0,y,256,26);
        for(let k=0;k<36;k++)rect(k%4?'#36170221':'#fff6cf39',rand(-44,256),y+rand(0,26),rand(7,126),rand(.3,1.36));
        rect('#29190dd6',0,y,256,1.74);rect('#fae9b55c',0,y+2,256,.92);
        for(const x of [10,241]){
          rect('#6c331a7d',x,y+8,4,12);rect(ink,x,y+7,4,4);rect(ivory,x,y+7,3,1);
        }
      }
      if(i===40){
        text(ink,'↑ ↑',49,61,43,58);
        text(ink,'KEEP DRY',49,81,11,58);
        text(ink,'M/V SUNBIRD',193,105,13,83);
      }
    }else if(i===42)chevrons();
    else if(i===43||i===44){
      // The boards show two separate muster routes and cabin outlines.
      rect('#cabd9e',0,0,256,128);
      rect('#1e594e',0,0,256,26);text(ivory,i===43?'MUSTER STATIONS':'FIRE PLAN',128,20,19);
      rect(ink,13,37,230,76);rect('#fff6dc',16,40,224,70);
      for(let j=0;j<6;j++)for(const y of [41,87]){
        const x=17+j*37;
        rect(ink,x,y,36,22);rect(j%3?'#d4d1bb':'#bfcdba',x+2,y+2,32,18);
        rect('#92342c',x+7,y+6,7,7);
      }
      rect('#277344',24,72,195,5);rect('#277344',107,53,5,46);
      for(const x of [22,211])rect('#bf402b',x,68,12,12);
    }else if(i===45){
      rect('#303633',0,0,256,128);rect('#8f9a8e',3,3,250,122);
      for(let j=0;j<5;j++){
        rect('#273437',23,12+22*j,210,12);rect('#d1d0ba',24,11+22*j,210,3);
      }
    }else if(i===46){
      rect('#f0e6d1',0,0,256,128);
      rect('#4b5251',0,0,256,19);text(ivory,'WATCH BILL',128,15,14);
      for(let j=0;j<7;j++){
        const y=32+j*13;
        rect('#60594e',11,y,233,1);
        for(let k=0;k<4;k++)rect(ink,12+k*60,y-6,rand(22,52),2);
      }
    }else if(i===47){
      rect('#987753',0,0,256,128);
      for(let j=0;j<16;j++){
        c.save();c.translate(rand(17,238),rand(12,116));c.rotate(rand(-.35,.35));
        rect('#201a1277',-19,-27,45,57);rect(j%5?'#e4d4ae':'#b1c8af',-22,-30,44,57);
        for(let k=0;k<7;k++)rect(k?'#948b75':'#74443a',-17,-25+6*k,rand(17,32),k?1:3);
        rect('#933821',-3,-29,5,4);c.restore();
      }
    }else{
      const serial=i>=16&&i<32,alert=i===10||i===37;
      const col=serial?['#292d30','#4e5b54','#2b374a','#523224'][i%4]:i>=4&&i<=8||i>=32&&i<37?'#1c4c45':
        alert?'#ecab2d':i===9||i===14||i===38?'#ac2821':'#253741';
      rect(col,0,0,256,128);
      if(alert){chevrons();rect(col,0,13,256,102)}
      if(!serial&&!alert){
        c.strokeStyle=ivory;c.lineWidth=3;c.strokeRect(7,7,242,114);
        for(const x of [15,241])for(const y of [15,113])rect('#110e07bb',x-2,y-2,5,5);
      }
      if(serial){
        c.font='bold 34px monospace';c.fillStyle=ivory;c.fillText(title,128,39,231);
        rect(ivory,13,47,230,2);text(ivory,line,128,71,18);
        text(ivory,'TARE 2 280 KG   ·   CU CAP 33.2',128,93,13);
        text(ivory,'MAX GROSS    30 480 KG',128,112,13);
      }else{
        text(alert?ink:ivory,title,128,69,51);
        text(alert?ink:ivory,line,128,101,23);
      }
    }
    const shade=c.createLinearGradient(0,0,0,128);
    shade.addColorStop(0,'#140d0980');shade.addColorStop(.12,'#fff2');shade.addColorStop(.67,'#4f392300');shade.addColorStop(1,'#241a1148');
    rect(shade,0,0,256,128);
    for(let j=0;j<258;j++)rect(j%3?'#3e20152e':'#f8e3b434',rnd()*256,rnd()*128,rnd()*6,rnd()*2);
    c.restore();
  });
  seed=saved;
  for(let i=0;i<12000;i++)rnd();
},false);

// Store contact darkening and the falloff of the fixed deck lights in
// a single two-channel texture. Both use the same texture lookup.
const deckLamps=[[-1.22,-8.69,3.7],[5.3,-8.69,3.7],[-7.26,18.51,4.5]];
function deckContact(){
  const W=256,H=768,pixels=new Uint8Array(2*W*H);
  for(let i=0;i<pixels.length;i+=2)pixels[i]=255;
  for(const [x,z,r] of deckLamps){
    const X=(x+10)*W/20,Z=(z+30)*H/60,R=r*W/20;
    for(let j=Math.floor(Z-R);j<Z+R;j++)for(let i=Math.max(0,Math.floor(X-R));i<Math.min(W,X+R);i++){
      const v=Math.max(0,1-((i-X)**2+(j-Z)**2)/(R*R));
      pixels[2*(i+j*W)+1]=Math.round(255*v**3);
    }
  }
  for(const b of deck.walls){
    if(b.y)continue;
    const x=(b.x+10)*W/20,z=(b.z+30)*H/60,w=b.w*W/40,d=b.d*H/120;
    const spread=5+Math.min(13,b.h*5);
    for(let j=Math.max(0,Math.floor(z-d-spread));j<Math.min(H,z+d+spread);j++)
      for(let i=Math.max(0,Math.floor(x-w-spread));i<Math.min(W,x+w+spread);i++){
        const a=Math.max(Math.abs(i+.5-x)-w,0),c=Math.max(Math.abs(j+.5-z)-d,0);
        const q=Math.min(1,Math.sqrt(a*a+c*c)/spread);
        pixels[2*(j*W+i)]*=1-.66*(1-q)**3;
      }
  }
  const t=new T.DataTexture(pixels,W,H,T.RGFormat);
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
  return t;
}
