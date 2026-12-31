  // Retain the district's wear and terrazzo scans. The original image bitmap
  // is closed after boot, but its repeating canvases belong to the map.
  function paper(w,h,read=false){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:read});
  }
  const uploads=[];
  function texture(ctx,srgb=false,wrap=false){
    const t=new T.CanvasTexture(ctx.canvas);
    uploads.push(t);
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    if(wrap){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2}
    return t;
  }
  function finishMap(){
    const w=768,ctx=paper(w,w,true),source=name=>{
      const c=map.storeys[0].children.find(m=>m.name===name).material.map.image;
      ctx.drawImage(c,0,0,w,w);return ctx.getImageData(0,0,w,w).data;
    };
    const concrete=source('wall'),stone=source('tile');
    // Half-bond porcelain with yellowing grout and a bevel on every edge.
    ctx.fillStyle='#444';ctx.fillRect(0,0,w,w);
    for(let row=0;row<12;row++)for(let col=-1;col<6;col++){
      const x=col*128+(row%2)*64,y=row*64,k=range(176,215)|0;
      ctx.fillStyle='#eee';ctx.fillRect(x+1,y+1,126,62);
      ctx.fillStyle='#767676';ctx.fillRect(x+3,y+4,124,59);
      ctx.fillStyle='rgb('+[k,k,k]+')';ctx.fillRect(x+3,y+3,122,57);
    }
    const scan=ctx.getImageData(0,0,w,w),a=scan.data;
    for(let i=0;i<a.length;i+=4){
      const p=concrete[i+1],g=stone[i+1],v=a[i];
      a[i]=p;a[i+1]=v*(.54+.0023*p)+range(-5,5);a[i+2]=g;
    }
    ctx.putImageData(scan,0,0);return texture(ctx,false,true);
  }
  // A single sheet for transit lettering, displays and local advertising.
  // Draw in the same canvas font as the other station names on the strip.
  const print=paper(1536,1280),paperWhite='#fff9dd',ink='#0d222b',yellow='#ffbd27',orange='#ff511d';
  function fill(x,y,w,h,c){print.fillStyle=c;print.fillRect(x,y,w,h)}
  function circle(x,y,r,c){print.fillStyle=c;print.beginPath();print.arc(x,y,r,0,pi*2);print.fill()}
  function type(x,y,sz,s,c=paperWhite,align='left',w=999,weight=700){
    print.fillStyle=c;print.textBaseline='middle';print.textAlign=align;
    print.font=weight+' '+sz+'px Arial, sans-serif';print.fillText(s,x,y,w);
  }
  function art(x,y,w,h,base,paint){
    print.save();print.translate(x,y);print.beginPath();print.rect(0,0,w,h);print.clip();
    fill(0,0,w,h,base);paint();print.restore();
    return [(x+1)/1536,1-(y+h-1)/1280,(x+w-1)/1536,1-(y+1)/1280];
  }
  function line6(x,y,r){circle(x,y,r,orange);type(x,y+2,1.56*r,'6',paperWhite,'center')}
  const VESPER=art(0,0,640,126,ink,()=>{
    fill(0,0,640,7,orange);line6(65,67,41);type(133,69,88,'VESPER',paperWhite,'left',475);
  });
  const ENTRY=art(0,128,640,100,ink,()=>{
    line6(55,50,35);type(111,52,50,'Old Port',paperWhite,'left',260);
    fill(372,0,270,100,yellow);type(394,53,48,'Exit   ↑',ink,'left',222);
  });
  const TRACK=art(0,230,640,98,ink,()=>{
    type(26,54,65,'↑',paperWhite);line6(127,49,35);type(189,52,48,'Trains',paperWhite);
    fill(434,0,206,98,'#155e6d');type(540,53,46,'1 – 2',paperWhite,'center');
  });
  const ROUTE=art(0,330,640,100,'#101111',()=>{
    line6(50,50,37);type(114,54,64,'NORTH QUAY',yellow,'left',495);
    for(let j=0;j<102;j+=4)fill(100,j,532,1,'#13090099');
  });
  const STOPS=art(0,432,640,116,paperWhite,()=>{
    line6(52,56,32);fill(100,54,526,7,orange);
    for(const [i,s] of ['Vesper','Ferry','Opera','Parc','Easton','Museo','Bayside','North Quay'].entries()){
      const x=112+70*i;circle(x,57,11,ink);circle(x,57,7,i?paperWhite:orange);
      type(x,i%2?87:27,15,s,ink,'center',70);
    }
  });
  const LED=art(0,550,640,178,'#0e1416',()=>{
    type(23,29,24,'DEPARTURES',paperWhite);type(614,29,24,'MIN','white','right');
    fill(20,52,600,2,'#576a73');
    type(20,86,39,'06   NORTH QUAY',yellow);type(614,86,39,'––',yellow,'right');
    type(20,139,35,'      SERVICE SUSPENDED',orange);
    for(let x=0;x<=640;x+=4)fill(x,55,1,120,'#0009');
    for(let y=54;y<178;y+=4)fill(0,y,640,1,'#0007');
  });
  const MAP=art(0,730,448,548,'#dbded4',()=>{
    fill(0,0,448,87,ink);line6(48,43,30);type(90,45,32,'Network',paperWhite);type(422,43,18,'V E S P E R',yellow,'right');
    for(let i=0;i<280;i++)fill(range(0,440),range(100,532),range(8,56),range(5,38),'#77838319');
    print.strokeStyle='#8bbacb';print.lineWidth=35;
    print.beginPath();print.moveTo(75,543);print.bezierCurveTo(135,405,429,438,379,91);print.stroke();
    for(const [i,c] of ['#369685','#f1a91b','#995481','#d04339','#125997',orange].entries()){
      print.strokeStyle=c;print.lineWidth=9;
      const X=i%2?400:48,Y=139+i*62,l=i%2?-1:1;
      print.beginPath();print.moveTo(X,Y);print.lineTo(X+120*l,Y);print.lineTo(X+252*l,Y-125*(i%3-1));print.lineTo(X+338*l,Y-125*(i%3-1));print.stroke();
      for(let j=0;j<7;j++){
        const x=X+j*54*l,y=Y-clamp((j*54-120)/132,0,1)*125*(i%3-1);
        circle(x,y,6.2,ink);circle(x,y,4,paperWhite);
        fill(x-16,y-15,range(14,36),3,'#3339');
      }
    }
    circle(223,330,23,orange);circle(223,330,16,paperWhite);circle(223,330,8,ink);
    fill(16,514,400,2,ink);type(16,531,14,'Metro    /    Rail    /    Ferry connections',ink);
  });
  const posters=[0,1,2].map(i=>art(648+296*i,0,292,492,['#f88b48','#154363','#ffc552'][i],()=>{
    const bg=['#9c3334','#4dafbd','#182d42'][i];
    circle(146,202,108,['#ffd36e','#d3eee1','#e34528'][i]);
    for(let j=0;j<6;j++){
      print.beginPath();print.moveTo(-10,250+j*24);print.lineTo(52+j*30,143+j*25);
      print.lineTo(300,273+j*14);print.lineTo(300,500);print.lineTo(-10,500);
      print.fillStyle=bg;print.globalAlpha=.32+j*.13;print.fill();
    }
    print.globalAlpha=1;
    for(let j=0;j<28;j++)fill(range(-50,260),range(209,347),range(30,110),range(1,3),'#ffedcb65');
    type(146,40,24,['T H E  C I T Y','P A C I F I C','F E S T I V A L'][i],i===2?ink:paperWhite,'center',254);
    type(146,387,65,['PORTO','AZURE','SOLE'][i],paperWhite,'center',248);
    type(146,450,17,['LAST FERRY   /   21.45','SAIL SOUTH THIS WINTER','OLD PORT  •  14 – 22 JUL'][i],paperWhite,'center',252);
  }));
  const parts=['1','2','M','⚡','i','P'].map((s,i)=>art(648+146*i,500,144,148,i===3?yellow:i===2?orange:ink,()=>{
    type(72,80,115,s,i===3?ink:paperWhite,'center',104);
  }));
  const board=['Tickets','Service','Control','Exit  ↑','STAFF ONLY','206','DANGER   750 V','Old Port','No entry','P U M P S','V E S P E R','B A R    E S P R E S S O'].map((s,i)=>
    art(648+i%2*444,656+(i>>1)*82,440,78,[ink,ink,ink,yellow,'#c12b14',paperWhite,'#be301b','#066775','#aa231b',ink,ink,'#822724'][i],()=>{
      type(220,42,52,s,i===5||i===3?ink:paperWhite,'center',396);
    }));
  const clockFace=art(456,732,188,188,ink,()=>{
    circle(94,94,89,paperWhite);
    for(let j=0;j<60;j++){
      print.save();print.translate(94,94);print.rotate(j*pi/30);fill(-1.7,-82,j%5?2.1:5,j%5?6:14,ink);print.restore();
    }
    type(94,62,10,'VESPER',ink,'center');
    circle(94,94,5,ink);
  });
  const vending=art(456,930,188,348,ink,()=>{
    fill(0,0,188,56,'#b62a16');type(94,32,25,'I C E   C O L D',paperWhite,'center',168);
    for(let j=0;j<5;j++)for(let k=0;k<7;k++){
      const x=5+k*26,y=65+j*56;
      fill(x,y,19,38,pick([orange,yellow,'#338abb','#85b652','#d7cdb9']));
      fill(x,y,19,4,paperWhite);fill(x+4,y+4,3,34,'#fff7');fill(x+1,y+14,17,6,paperWhite);
      fill(x,y+40,26,6,'#52839a');fill(x+1,y+40,10,5,paperWhite);
    }
  });
  const WARNING=art(650,1150,878,56,'#1a201e',()=>{
    for(let i=-2;i<20;i++){
      print.save();print.translate(i*84,0);print.transform(1,0,.66,1,0,0);fill(0,0,44,120,yellow);print.restore();
    }
  });
  // Second line of the dot-matrix displays. The shader rolls one row
  // into the next without re-uploading the atlas or drawing another mesh.
  art(650,1210,640,60,'#0e1416',()=>{
    type(20,29,35,'      EVACUATE PLATFORM',yellow);
    for(let x=0;x<=640;x+=4)fill(x,0,1,60,'#0009');
    for(let y=0;y<60;y+=4)fill(0,y,640,1,'#0007');
  });
  const ALARM=art(1296,1212,234,61,'#a02718',()=>{
    circle(31,30,23,paperWhite);
    type(31,33,43,'!','#a02718','center');
    type(139,33,28,'INTERCOM',paperWhite,'center',158);
  });
  function sign(art,x,y,z,w,h,lit=.26){
    const type=art===clockFace?DIAL:art===LED?DISPLAY:PRINT;
    panel(x,y,z,w,h,0xffffff,type,lit,art);
  }
