// Spray paint, search marks and failed plaster share one weathered atlas.
// Everything is drawn from strokes, so no font or image file is needed.
const tagCells={
  piece:[0,0,512,256],skull:[512,0,256,256],search:[768,0,256,256],
  slogan:[0,256,512,256],eye:[512,256,256,256],tally:[768,256,256,256],
  arabic:[0,512,512,256],exit:[512,512,256,256],crown:[768,512,256,256],
  peel0:[0,768,256,256],peel1:[256,768,256,256],peel2:[512,768,256,256],peel3:[768,768,256,256]
};
material('tags',painted(1024,1024,ctx=>{
  const kept=seed;seed=0x51c3a7;
  // Capitals on a 4 x 6 grid. Each group is one pull of the can.
  const pen={
    A:'06 20 46|1 4 3 4',D:'00 06|00 30 42 44 36 06',E:'40 00 06 46|03 33',I:'20 26',N:'06 00 46 40',O:'10 01 05 16 36 45 41 30 10',
    R:'06 00 30 41 42 33 03|23 46',S:'41 30 10 01 02 13 33 44 45 36 16 05',T:'00 40|20 26',U:'00 05 16 36 45 40',
    W:'00 16 22 36 40',X:'00 46|40 06',Y:'00 23 40|23 26',L:'00 06 46',H:'00 06|40 46|03 43',V:'00 26 40',
    '7':'00 40 16','2':'01 10 30 41 42 06 46','1':'11 20 26','0':'10 01 05 16 36 45 41 30 10','/':'40 06'
  };
  function trace(points){
    ctx.beginPath();
    points.forEach(([x,y],i)=>{
      if(!i)return ctx.moveTo(x,y);
      const [a,b]=points[i-1];
      if(i===points.length-1)ctx.lineTo(x,y);
      else ctx.quadraticCurveTo(a+(x-a)*.86,b+(y-b)*.86,(x+(points[i+1][0]-x)*.13),(y+(points[i+1][1]-y)*.13));
    });
  }
  // One pass of the can: a soft cone, a dense core, fine spatter and runs.
  function spray(points,width,color,run=.5){
    ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle=ctx.fillStyle=color;
    for(const [w,a] of [[1.9,.10],[1.45,.17],[1.15,.42],[.86,.92]]){
      ctx.globalAlpha=a;ctx.lineWidth=width*w;trace(points);ctx.stroke();
    }
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[x,y]=points[i],n=Math.hypot(x-a,y-b)*.32;
      for(let j=0;j<n;j++){
        const t=rng(),r=width*(.4+1.5*rng()*rng()),q=rng()*tau;
        ctx.globalAlpha=rand(.16,.66);
        ctx.fillRect(a+(x-a)*t+Math.cos(q)*r,b+(y-b)*t+Math.sin(q)*r,rand(.5,1.8),rand(.5,1.8));
      }
      if(rng()<run){
        const t=rng(),X=a+(x-a)*t,Y=b+(y-b)*t,l=rand(12,62);
        ctx.globalAlpha=.84;ctx.lineWidth=rand(1.2,3.4);
        ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+rand(-1,1),Y+l);ctx.stroke();
        ctx.beginPath();ctx.arc(X,Y+l,ctx.lineWidth*.72,0,tau);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }
  function write(text,x,y,size,width,color,run=.3,gap=1.42){
    for(const letter of text){
      if(letter===' '){x+=size*.8;continue}
      const dy=rand(-.05,.05)*size,slant=rand(-.05,.07);
      for(const part of (pen[letter]||'').split('|')){
        const spots=part.includes(' ')&&part.length===7&&letter==='A'&&part[1]===' '?[[1,4],[3,4]]:part.split(' ').map(p=>[+p[0],+p[1]]);
        spray(spots.map(([a,b])=>[x+(a/4+slant*(1-b/6))*size*.92+rand(-1.5,1.5),y+dy+b/6*size*1.5+rand(-1.5,1.5)]),width,color,run);
      }
      x+=size*(letter==='I'||letter==='1'?.95:gap)*.86;
    }
  }
  const cell=(k,fn)=>{
    const [x,y,w,h]=tagCells[k];
    ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,w-6,h-6);ctx.clip();ctx.translate(x,y);fn(w,h);ctx.restore();
  };
  // A throw-up in two colours: drop shadow, fill, outline, highlights.
  cell('piece',()=>{
    for(const [dx,dy,w,c,run] of [[9,11,49,'#17191a',.2],[0,0,43,'#1d1e21',0],[0,0,32,'#c9d3d2',.5],[-2,-3,20,'#8fb1ba',0]]){
      const kept2=seed;seed=90210;write('DUST',46+dx,46+dy,92,w,c,run,1.36);seed=kept2^(w*77);
    }
    for(const [x,y] of [[58,48],[178,66],[274,54],[390,52]])spray([[x,y],[x+17,y-5]],5,'#f7f7ee',0);
    spray([[34,222],[190,214],[356,224],[482,205]],7,'#a43327',.6);
  });
  cell('skull',()=>{
    const c='#1c1c1b';
    spray([[70,120],[62,78],[88,41],[128,30],[170,41],[194,79],[185,121],[165,143],[163,176],[128,184],[95,177],[93,144],[70,120]],10,c,.35);
    spray([[96,97],[112,91],[118,107],[102,116],[96,97]],13,c,.9);
    spray([[143,107],[149,91],[166,98],[160,115],[143,107]],13,c,.9);
    spray([[128,122],[121,137],[136,137],[128,122]],5,c,0);
    for(const x of [110,128,147])spray([[x,160],[x,181]],5,c,.2);
    spray([[56,205],[202,229]],9,'#8d2a21',.7);spray([[202,204],[55,232]],9,'#8d2a21',.7);
  });
  // The mark left on a building after it has been searched.
  cell('search',()=>{
    const c='#c5562a';
    spray([[42,38],[211,218]],10,c,.6);spray([[213,41],[44,215]],10,c,.6);
    write('21/7',94,16,26,5,c,0,1.2);write('0',118,196,30,6,c,.4);
    write('N2',17,104,28,5,c,0);write('X1',188,107,26,5,c,0);
  });
  cell('slogan',()=>{write('NO WAY',32,24,62,14,'#8f2a20',.5,1.38);write('OUT',150,140,62,15,'#8f2a20',.85,1.42)});
  cell('eye',()=>{
    const c='#20211f';
    spray([[28,128],[76,84],[130,70],[186,86],[230,127],[184,164],[128,177],[74,164],[28,128]],9,c,.2);
    spray([[128,88],[95,107],[95,142],[128,160],[162,141],[161,106],[128,88]],9,c,.1);
    spray([[126,118],[133,126],[127,133]],24,c,1);
    for(const [x,y,a,b] of [[58,82,44,54],[98,62,90,33],[146,59,154,31],[190,74,208,47]])spray([[x,y],[a,b]],6,c,0);
    for(const x of [90,128,170])spray([[x,176],[x+2,rand(205,240)]],7,'#7d2821',1);
  });
  cell('tally',()=>{
    for(let i=0;i<13;i++){
      const x=27+i%5*43,y=30+(i/5|0)*70,n=i===12?2:4;
      for(let j=0;j<n;j++)spray([[x+j*8,y+rand(-3,3)],[x+j*8+rand(-2,2),y+43+rand(-4,4)]],3.2,'#2a2825',0);
      if(n===4)spray([[x-5,y+34],[x+31,y+10]],3.2,'#2a2825',0);
    }
  });
  // "Nobody is here" where an Arabic font exists, otherwise a second tag.
  cell('arabic',(w,h)=>{
    ctx.font='bold 104px "Noto Kufi Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';
    const known=ctx.measureText('ا').width!==ctx.measureText('م').width;
    if(!known){write('NO LIVES',26,66,58,12,'#233f52',.6,1.3);return}
    ctx.direction='rtl';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.fillStyle=ctx.strokeStyle='#22394a';
    const s='لا أحد هنا';
    for(const [l,a] of [[25,.09],[15,.17],[7,.4]]){ctx.globalAlpha=a;ctx.lineWidth=l;ctx.strokeText(s,w/2,h*.6)}
    ctx.globalAlpha=.93;ctx.fillText(s,w/2,h*.6);ctx.globalAlpha=1;
    for(let j=0;j<11;j++){const x=rand(70,w-70);spray([[x,h*.59],[x,h*.59+rand(18,82)]],2.4,'#22394a',.3)}
  });
  cell('exit',()=>{
    write('EXIT',26,32,48,9,'#d8d4c4',.5,1.34);
    spray([[30,172],[122,166],[222,171]],15,'#d8d4c4',.6);spray([[176,128],[225,171],[175,216]],15,'#d8d4c4',.4);
  });
  cell('crown',()=>{
    const c='#395f74';
    spray([[47,113],[39,48],[85,85],[119,34],[153,84],[204,43],[190,114],[47,113]],9,c,.5);
    let p=[[36,190]];
    for(let i=0;i<15;i++)p.push([46+i*12,190+(i%2?-1:1)*rand(8,41)]);
    spray(p,6,c,.4);spray([[33,226],[214,205]],5,c,.4);
  });
  // Paint has let go in sheets. Grey render and old cement show below,
  // with a shadowed lip above and a bright broken edge underneath.
  for(let k=0;k<4;k++)cell('peel'+k,()=>{
    const wide=[1.22,.8,1.1,.92][k],n=88,rim=[],q=[.4,2.2,4.1,5.3][k];
    for(let i=0;i<n;i++){
      const a=i/n*tau,r=76+9*Math.sin(a*2+q)+8*Math.sin(a*3+2.3*q)+6*Math.sin(a*5+3.7*q)+4*Math.sin(a*9+q)+rand(-4.5,4.5);
      rim.push([128+Math.cos(a)*r*wide,128+Math.sin(a)*r/wide]);
    }
    const outline=(dx=0,dy=0)=>{ctx.beginPath();rim.forEach(([x,y],i)=>i?ctx.lineTo(x+dx,y+dy):ctx.moveTo(x+dx,y+dy));ctx.closePath()};
    ctx.globalAlpha=.36;ctx.fillStyle='#2b2017';outline(-3,-4);ctx.fill();
    ctx.globalAlpha=.62;ctx.fillStyle='#efe3ca';outline(1.1,1.7);ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle=['#a59a87','#a4937b','#968f82','#a08a72'][k];outline();ctx.fill();
    ctx.save();outline();ctx.clip();
    for(let j=0;j<900;j++){
      ctx.globalAlpha=rand(.05,.23);ctx.fillStyle=pick(['#40382e','#cfc3ab','#5d5447','#b8a88e']);
      const s=rand(1,j%23===0?21:6);ctx.beginPath();ctx.ellipse(rand(20,236),rand(20,236),s,s*rand(.35,1),rand(0,3),0,tau);ctx.fill();
    }
    // Some patches reach the bricks.
    if(k%2)for(let r=0;r<7;r++)for(let j=0;j<5;j++){
      const x=66+j*30+(r%2)*15,y=74+r*17;if(Math.hypot(x-120,y-128)>62-rand(0,20))continue;
      ctx.globalAlpha=.86;ctx.fillStyle=pick(['#8d5a40','#7c4c37','#9b6a4c']);ctx.fillRect(x,y,27,14);
      ctx.globalAlpha=.5;ctx.fillStyle='#2f2119';ctx.fillRect(x,y,27,2);
    }
    ctx.globalAlpha=.46;ctx.strokeStyle='#241b13';ctx.lineWidth=7;outline(-2,-3);ctx.stroke();
    ctx.restore();
    ctx.globalAlpha=.85;
    for(let j=0;j<8;j++){
      let [x,y]=rim[rng()*n|0],a=Math.atan2(y-128,x-128);ctx.strokeStyle='#33281f';
      for(let i=0;i<9;i++){
        ctx.lineWidth=1.9*(1-i/10);ctx.beginPath();ctx.moveTo(x,y);
        a+=rand(-.5,.5);x+=Math.cos(a)*7;y+=Math.sin(a)*7;ctx.lineTo(x,y);ctx.stroke();
      }
    }
    // Curled flakes still hanging from the upper edge.
    for(let j=0;j<11;j++){
      const [x,y]=rim[rng()*n|0],s=rand(5,16),a=rand(-.6,.6);
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      ctx.globalAlpha=.5;ctx.fillStyle='#1c140e';ctx.fillRect(-s*.5+3,1,s,s*.82+4);
      ctx.globalAlpha=1;ctx.fillStyle=pick(['#efe4cd','#dccfb4','#cfc6b1']);
      ctx.beginPath();ctx.moveTo(-s*.5,-2);ctx.lineTo(s*.5,-1);ctx.lineTo(s*.38,s*.8);ctx.lineTo(-s*.3,s*.6);ctx.fill();ctx.restore();
    }
    ctx.globalAlpha=1;
  });
  // Weather only the paint. Chips and rubbed bands let the wall through.
  ctx.globalCompositeOperation='destination-out';
  for(let j=0;j<5200;j++){
    ctx.globalAlpha=rand(.2,.8);const s=rand(.5,j%40===0?7:2.2);
    ctx.fillRect(rng()*1024,rng()*766,s*rand(.5,2),s);
  }
  for(let j=0;j<140;j++){
    ctx.globalAlpha=rand(.04,.17);const x=rng()*1024,y=rng()*766,r=rand(12,52);
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
    ctx.fillStyle=g;ctx.fillRect(x-r,Math.max(0,y-r),2*r,Math.min(2*r,766-y+r));
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  seed=kept;
}),overlay,false,false);
materials.tags.map.generateMipmaps=true;materials.tags.map.minFilter=T.LinearMipmapLinearFilter;
materials.tags.map.anisotropy=2;
// Centre on a wall face, in the current basis, with +z towards the viewer.
function tag(k,x,y,w,tilt=0,ink=white,z=.021){
  const [a,b,W,H]=tagCells[k],s=Math.sin(tilt),c=Math.cos(tilt),h=w*H/W;
  const p=(u,v)=>[x+c*u*w/2-s*v*h/2,y+c*v*h/2+s*u*w/2,z];
  quad('tags',ink,p(-1,-1),p(1,-1),p(1,1),p(-1,1),(W-6)/1024,(H-6)/1024,(a+3)/1024,1-(b+H-3)/1024);
}
