// The right-hand strip of the enamel sign canvas shares its draw and mipmaps.
// Keep existing panel coordinates in units of the original 2048 × 1024 sheet.
function paperFace([x,y,w,h],a,b,c,d,tint=white,u=0,v=0,U=1,V=1,l=1,L=l){
  quad('signs',tint,a,b,c,d,(U-u)*w/2048,(V-v)*h/1024,
    1+(x+u*w)/2048,1-(y+(1-v)*h)/1024,l,L);
}

const stationery=(()=>{
  const tex=materials.signs.map,ctx=tex.image.getContext('2d');
  tex.repeat.x=2048/tex.image.width;
  tex.anisotropy=2;
  ctx.save();ctx.translate(2048,0);
  let state=3579;
  const jitter=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  function fill(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  // Reuse the sign painter's already resolved font, including Arabic fallback.
  ctx.font='bold 82px sans-serif';
  function text(c,x,y,size,s,w){
    const scale=size/82;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle=c;ctx.fillText(s,0,0,w/scale);ctx.restore();
  }
  function disk(c,x,y,r){
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=c;ctx.fill();
  }
  function wash(x,y,w,h,colors,vertical=false){
    const g=ctx.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);
    colors.forEach((c,k)=>g.addColorStop(k/(colors.length-1),c));
    fill(g,x,y,w,h);
  }
  // Use existing cotton and foxed paper fibres. The runtime bitmap is
  // bottom-up for WebGL, the light baker loads a conventional HTML image.
  function fibres(x,y,w,h,opacity,s=427,t=6,d=195){
    ctx.save();ctx.globalAlpha=opacity;ctx.globalCompositeOperation='multiply';
    if(roomArt instanceof ImageBitmap){ctx.translate(0,2*y+h);ctx.scale(1,-1);t=roomArt.height-t-d}
    ctx.drawImage(roomArt,s,t,d,d,x,y,w,h);ctx.restore();
  }
  function cell(x,y,w,h,c,paint){
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    fill(c,0,0,w,h);paint(w,h);ctx.restore();
    return [x+3,y+3,w-6,h-6];
  }
  const ink='#303635',pen='#2d405d',paper='#efe8ce',oxblood='#8b3829',green='#215952';
  function jot(x,y,w){
    let u=x+jitter()*3,v=y+1;
    ctx.beginPath();ctx.moveTo(u,v);
    while(u<x+w-3){
      const d=2+4*jitter();
      ctx.quadraticCurveTo(u+7*jitter()-2,v-10*jitter(),u+d,v+2*jitter()-1);
      u+=d;v-=.35;
      if(jitter()<.28){ctx.moveTo(u-2,v-5);ctx.lineTo(u,v-6);ctx.moveTo(u,v)}
      if(jitter()<.18)ctx.moveTo(u+=3,v);
    }
    ctx.strokeStyle=pen;ctx.lineWidth=.85+jitter()*.4;ctx.stroke();
  }
  const pages=['سجل الزيارات','سجل المخزن','الملاحظات',''].map((title,k)=>
    cell(k*192,0,192,288,'#fffdf0',()=>{
      const c=k===1?oxblood:green;
      fibres(0,0,192,288,.2,467,20,142);
      wash(0,0,192,288,['#7134192a','#dac89808','#fff3','#99754417']);
      if(k===3){
        for(let y=34;y<270;y+=13)fill('#779096',6,y,180,.75);
        fill('#aa544c',164,6,1,274);
        for(let j=0;j<8;j++){
          jot(124-jitter()*18,47+j*13,21+jitter()*14);
          if(j%3)jot(61+jitter()*12,47+j*13,33+jitter()*8);
        }
        return;
      }
      text(c,16,28,12,['VISITS','STORES','NOTES'][k],70);
      text(c,94,29,15,title,82);fill(c,14,35,164,2);
      text(ink,16,48,7,'AL NOOR   /   CLINIC',80);
      text(ink,150,48,8,'التاريخ',26);fill(ink,100,48,46,.7);
      if(k===2){
        ctx.save();ctx.translate(14,57);ctx.scale(1,.84);
        fibres(0,0,164,164,.9,431,430,188);ctx.restore();
        for(let j=0;j<4;j++)fill('#696354',14,211+12*j,164,.8);
        jot(100,222,35);jot(141,222,29);jot(91,234,51);
      }else{
        fill(c,14,58,164,17);
        const cols=k?[14,48,76,151,177]:[14,56,128,177];
        const headers=k?['وارد','صادر','الصنف','وحدة']:['القسم','ملاحظات','الوقت'];
        for(let j=0;j<cols.length;j++){
          fill(c,cols[j],74,.9,169);
          if(j)text('#fffcea',cols[j-1]+4,70,9,headers[j-1],cols[j]-cols[j-1]-7);
        }
        for(let j=0;j<13;j++){
          const y=74+j*14;fill(c,14,y,164,.8);
          if(j%2)fill('#86644016',14,y,164,14);
          if(j>=(k?7:10))continue;
          const end=k?145:121;
          if(k)text(pen,98,y+10,9,['شاش','قطن','قفازات','صابون','شاش','لاصق','قماش'][j],40);
          else{
            jot(end-26,y+10,26);
            if(jitter()>.3)jot(end-54,y+10,22);
          }
          if(jitter()>.5)jot(23,y+10,17);
          else{
            ctx.beginPath();ctx.moveTo(25,y+7);ctx.lineTo(28,y+10);ctx.lineTo(35,y+3);ctx.stroke();
          }
          if(j%3)jot(k?52:140,y+10,15);
        }
        jot(125,264,42);
        ctx.save();ctx.translate(49,252);ctx.rotate(-.17);
        ctx.strokeStyle='#9d3229bb';ctx.lineWidth=1.5;ctx.strokeRect(-24,-9,48,17);
        text('#9d3229bb',-17,3,10,'وارد',32);ctx.restore();
      }
      fill('#786c57',14,273,164,.8);
    }));
  // Wrapped book cloth, rubbed corners, lift rings and slipped card inserts.
  const spines=['السجلات','الوارد','العيادة','الصادر','المخزن','الأرشيف','',''].map((s,k)=>
    cell(80*k,288,80,256,['#49766e','#814837','#4a6378','#595343','#b49760','#b6a686','#7f4032','#385954'][k],()=>{
      fibres(0,0,80,256,.55,230,556,61);
      wash(0,0,80,256,['#140e0ba1','#fff2c019','#5d3b3000','#17151118','#130f0cb0']);
      for(const x of [5,72]){
        fill('#171511aa',x,0,2,256);fill('#f2cfa471',x+2,6,1,244);
        for(let j=0;j<29;j++)fill('#f6dcaa73',x+jitter()*5-2,252*jitter(),2,4*jitter());
      }
      for(const y of [5,245])fill('#331c11aa',0,y,80,3);
      if(!s){
        for(const y of [18,24,52,96,219,225])fill('#d3ad72',8,y,64,2);
        for(let j=0;j<3;j++)fill('#c9ad75',20+j*4,68+j*6,40-j*8,2);
        return;
      }
      const y=22+k%3*8,h=[102,69,126,87,110,84][k];
      ctx.save();ctx.translate(10,y);ctx.rotate((jitter()-.5)*.06);
      fill('#281f16a0',1,3,61,h);fill(paper,0,0,60,h);fibres(0,0,60,h,.46,230,556,61);
      const c=k%2?oxblood:green;
      fill(c,3,4,54,6);text(ink,6,25,12,s,47);
      for(let j=31;j<h-5;j+=14)fill('#72614a',4,j,52,1);
      if(k!==3)jot(15,43,34);
      if(k%3===1)jot(13,56,24);
      fill('#fffb',0,h-4,60,2);ctx.restore();
      for(const x of [16,64]){disk('#302c25',x,237,4);disk('#b8b09f',x,236,2.8);disk('#fff4e2',x,235,1)}
      disk('#1d1511',40,201,18);disk('#8e9085',40,199,17);disk('#ece9da',40,201,15.5);
      disk('#141511',40,199,13.3);disk('#37332c',40,202,10.5);disk('#161412',40,199,10.5);
    }));
  function key(x,y,w,h,c,s=''){
    fill('#100f0e',x,y,w,h);
    fill(c,x+1,y+1,w-2,h-3);fill('#fff7',x+1,y+1,w-2,1);
    if(s)text('#efe9ce',x+3,y+h*.68,h*.5,s,w-5);
  }
  const phone=cell(640,288,128,256,'#f0ebdf',()=>{
    wash(0,0,128,256,['#6a5a4f99','#fff2','#fff4','#463c3a91']);
    fill('#4a423b',11,10,106,32);fill('#abb3a0',14,14,99,24);
    for(let y=48;y<67;y+=4)fill('#514d46',22,y,84,2);
    for(let j=0;j<12;j++)key(13+j%3*35,93+36*(j/3|0),31,32,'#554f47','123456789*0#'[j]);
    for(let j=0;j<3;j++)key(13+j*35,70,31,15,j?green:oxblood);
  });
  const kraft=cell(0,544,208,208,'#f3e3ca',(w,h)=>{
    fibres(0,0,w,h,.7,230,556,60);
    for(const x of [9,16,22]){fill('#371c1299',x,0,1,h);fill('#fff5',x+1,0,2,h)}
    for(const y of [3,201])fill('#3e25135e',0,y,w,3);
  });
  const tape=cell(208,544,208,208,'#e7ceb0',(w,h)=>{
    fibres(0,0,w,h,.8,230,556,60);
    for(const x of [3,200])fill('#4d2c1390',x,0,3,h);
    fill('#8a5d2ea0',82,0,44,h);fill('#ffdf9f68',84,0,41,h);fill('#452c20b0',103,0,2,h);
    for(let j=0;j<22;j++)fill('#fff5',84+jitter()*38,jitter()*h,1,23*jitter());
    fill('#e8debe',132,29,56,42);text(ink,136,43,8,'STORES',49);
    for(let j=0;j<15;j++)fill(ink,137+j*3,48,jitter()*2+1,17);
  });
  const cotton=cell(416,544,352,208,'#fffdf1',(w,h)=>{
    fibres(0,0,w,h,1);
    for(let j=0;j<w;j+=2)fill('#52493224',j,0,1,h);
    for(let j=0;j<h;j+=3)fill('#52493221',0,j,w,1);
    for(const x of [8,338]){
      fill('#66524380',x,0,2,h);fill('#fff8',x+2,0,2,h);
      for(let j=0;j<h;j+=6)fill('#fff8',x+6,j,1,4);
    }
  });
  const edges=cell(0,752,256,64,'#efe5ca',(w,h)=>{
    for(let y=0;y<h;y+=1+jitter()*3)fill('#35281e',0,y,w,.2+jitter()*.54);
    wash(0,0,w,h,['#2c1e14bb','#fff3','#f4e6c500','#301709d2'],true);
    fibres(0,0,w,h,.3,467,20,142);
  });
  const binding=cell(256,752,160,64,'#412f22',(w,h)=>{
    fill('#d7c8a5',4,9,134,46);
    for(let j=0;j<18;j++)fill('#765f41',4,10+j*2.5,134,.8);
    fill('#352311',9,33,133,3);wash(100,0,60,h,['#2e1c1300','#201810']);
  });
  const fold=cell(416,752,352,64,'#e8e2d2',(w,h)=>{
    fibres(0,0,w,h,1);
    for(let j=0;j<w;j+=2)fill('#54473c33',j,0,1,h);
    for(const y of [13,22,50])wash(0,y,w,6,['#301a1080','#e3d7ba22','#ffeeb788'],true);
    for(const x of [31,36,49])fill('#405f63',x,0,x===36?10:2,h);
  });
  const wood=cell(0,816,336,208,'#e9d3b1',(w,h)=>{
    for(let j=0;j<520;j++){
      fill(j%3?'#4f321623':'#fff2',jitter()*w-50,jitter()*h,jitter()*120,jitter()*1.8);
    }
    fibres(0,0,w,h,.72,230,556,61);
    for(const y of [5,201]){
      fill('#371f13',0,y,w,2);fill('#ffe0b290',0,y+2,w,1);
      for(let j=0;j<30;j++)fill('#f7e6cc7a',jitter()*w,y+jitter()*4-2,jitter()*11,1.6);
    }
  });
  const label=cell(336,816,176,96,paper,(w,h)=>{
    fill(green,4,4,168,28);text('#fff3d7',13,24,15,'SUPPLIES',78);text('#fff3d7',101,24,15,'المخزن',60);
    for(let j=0;j<23;j++)fill(ink,13+j*3.4,43,1+jitter()*2,25);
    fill(green,13,76,75,4);jot(112,78,40);
    for(const x of [115,142]){
      fill(ink,x,46,5,20);ctx.beginPath();ctx.moveTo(x-7,51);ctx.lineTo(x+2,38);
      ctx.lineTo(x+11,51);ctx.fill();
    }
    fibres(0,0,w,h,.6,230,556,61);
  });
  const vents=cell(336,912,176,112,'#454744',(w,h)=>{
    for(const y of [10,74])for(let j=0;j<38;j++)fill('#151716',13+j*4,y,2,23);
    fill('#a19e8c',110,44,42,21);for(let j=0;j<4;j++)fill('#333530',114,47+j*4,32-j*4,2);
    wash(0,0,w,h,['#191c1b00','#1113108d'],true);
  });
  const keys=cell(512,816,256,96,'#282724',()=>{
    const rows=['','1234567890-=','QWERTYUIOP','ASDFGHJKL','ZXCVBNM',''];
    rows.forEach((s,j)=>{
      const y=8+j*13;
      for(let k=0;k<14;k++){
        if(j===5&&k>=3&&k<=9)continue;
        key(9+k*12,y,12,12,'#494844');
        if(s[k])text(paper,12+k*12,y+8,5,s[k],7);
      }
    });
    key(45,73,84,12,'#4e504c');
    for(let j=0;j<5;j++)for(let k=0;k<3;k++)key(210+k*12,21+j*13,12,12,'#474541');
    for(let j=0;j<4;j++)key(185+((j+1)%3-1)*10,59+(j?13:0),10,12,'#595952');
  });
  const packs=['GAUZE','SWABS','TAPE'].map((s,k)=>cell(512+85*k,912,85,112,'#eeeade',(w,h)=>{
    const c=[green,oxblood,'#384c63'][k];
    fill(c,0,12,w,8);text(c,9,39,16,s,65);fill(c,0,83,w,13);
    for(let j=0;j<4;j++)fill(ink,10,54+j*5,32+21*jitter(),2);
    wash(0,0,w,h,['#231b1666','#fff0','#fff0','#57413244']);
  }));
  ctx.restore();
  return {pages,spines,phone,kraft,tape,cotton,edges,binding,fold,wood,label,vents,keys,packs};
})();

function veneer(x,z,w,d,h,c){
  const X=w/2+.001,Z=d/2+.001;
  for(const s of [-1,1]){
    const a=x-s*X,b=x+s*X,F=z+s*Z,B=z-s*Z;
    paperFace(stationery.wood,[a,0,F],[b,0,F],[b,h,F],[a,h,F],c,0,0,1,1,.59,1);
    paperFace(stationery.wood,[b,0,F],[b,0,B],[b,h,B],[b,h,F],c,0,0,.68,1,.59,1);
  }
}
// World-space paperwork shared by the main floor plans and the smaller props.
function laidPage(x,y,z,a,c,k,w=.21,d=.297,curl=0){
  basis(x,z,a,()=>{
    const X=w/2,Z=d/2,s=stationery.pages[k],u=curl?.72:1;
    const A=[-X,y,Z],B=[w*(u-.5),y,Z],C=[B[0],y,-Z],D=[-X,y,-Z];
    paperFace(s,A,B,C,D,c,0,0,u);
    if(curl)paperFace(s,B,[X,y+curl,Z],[X,y+curl*.19,-Z],C,c,u,0,1,1,.82,.96);
  });
}
function folio(x,y,z,a,t,c,tab){
  basis(x,z,a,()=>{
    const X=.12,Z=.16,Y=y+t;
    const A=[-X,Y,Z],B=[X,Y,Z],C=[X,Y,-Z],D=[-X,Y,-Z];
    const P=[-X,y,Z],Q=[X,y,Z],R=[X,y,-Z],S=[-X,y,-Z];
    paperFace(stationery.kraft,A,B,C,D,c);
    paperFace(stationery.kraft,S,P,A,D,c,0,0,1,.16,.58,1);
    // Recess the cut edges behind both slightly overhanging covers.
    const edge=t>.025?0xe9d7b9:0xc9bf9f;
    const e=.116,f=.155;
    paperFace(stationery.edges,[-X,y,f],[e,y,f],[e,Y,f],[-X,Y,f],edge);
    paperFace(stationery.edges,[e,y,f],[e,y,-f],[e,Y,-f],[e,Y,f],edge);
    paperFace(stationery.edges,[e,y,-f],[-X,y,-f],[-X,Y,-f],[e,Y,-f],edge);
    quad('solid',c,S,R,Q,P,1,1,0,0,.47);
    if(tab>=0){
      const z=.074*(1-tab);
      quad('solid',c,[X,Y,z+.038],[.134,Y,z+.03],[.134,Y,z-.03],[X,Y,z-.038]);
    }
  });
}
