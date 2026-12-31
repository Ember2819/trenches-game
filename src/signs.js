// The first 2048 px belong to the enamel boards. Stationery appends its
// own artwork at right and scales both sets of UVs together.
const signUV=[];
material('signs',painted(2816,1024,ctx=>{
  // Preserve the map stream consumed by the old sheet's scattered flecks.
  for(let j=0;j<16*700*5;j++)rng();
  const saved=seed;
  const jade='#17544f',red='#92362d',ivory='#f4ebcf';
  const stairs=['السلالم','STAIRS',jade],roof=['السطح','ROOF','#8d472c'];
  const boards=[
    ['الطوارئ','EMERGENCY',red],['عيادة النور','AL NOOR CLINIC',jade,'right'],
    ['الإدارة','ADMINISTRATION','#475461'],['الأجنحة الخاصة','PRIVATE SUITES','#714736'],
    stairs,roof,
    ['صيدلية','PHARMACY','#336354'],['مخبز السلام','AL SALAM BAKERY','#883b2e'],
    ['٠١','01',jade],['٠٢','02','#2c5766'],['٠٣','03','#77532e'],['٠٤','04','#733826'],
    ['هاتف','TELEPHONE','#254a58'],['ممنوع الدخول','NO ENTRY',red],
    ['الإسعاف','AMBULANCE',red,'left'],['مياه','WATER','#376580'],
    ['الاستقبال','RECEPTION',jade],['الأجنحة','WARDS',jade],
    [...stairs,'left'],[...stairs,'right'],[...stairs,'up'],[...roof,'up']
  ];
  function fill(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function disk(c,x,y,r){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  // Fit the ink, including dots above and below the Arabic baseline. Shape
  // whole words with local fonts, independent of the menu's webfont timing.
  const arabic='bold 82px "Noto Kufi Arabic", Tahoma, Arial, sans-serif';
  ctx.save();ctx.font=arabic;
  // Missing-glyph boxes have the same advance. Centre the Latin label
  // alone on systems without an Arabic fallback.
  const hasArabic=ctx.measureText('ا').width!==ctx.measureText('م').width;
  function legend(s,rtl,x,y,w,h){
    ctx.save();
    ctx.direction=rtl?'rtl':'ltr';ctx.textAlign='left';
    ctx.font=rtl?arabic:'bold 82px sans-serif';
    const m=ctx.measureText(s),l=m.actualBoundingBoxLeft,t=m.actualBoundingBoxAscent;
    const width=l+m.actualBoundingBoxRight,height=t+m.actualBoundingBoxDescent;
    ctx.translate(x,y);ctx.scale(Math.min(w/width,h/height),h/height);
    ctx.fillStyle=ivory;ctx.fillText(s,l-width/2,t-height/2);
    ctx.restore();
  }
  const arrowPath=new Path2D('M-38 -13H-2L-21 -34L-4 -51L42 0L-4 51L-21 34L-2 13H-38Z');
  const wash=ctx.createLinearGradient(0,6,0,250);
  wash.addColorStop(0,'#1c130ddb');wash.addColorStop(.085,'#38221b4f');
  wash.addColorStop(.46,'#fff3ca08');wash.addColorStop(.84,'#b3987611');wash.addColorStop(1,'#301d13a1');
  const flecks=['#361c1170','#e1c49072','#190f0e66'],rusts=['#62351fd1','#3b231bca','#372f28cf'];
  // A 4 x 4 sheet. Four number plates share one cell, as do the smaller
  // transom and landing signs. Keep the main stair arrows at full size.
  const cells=[0,1,2,3, 20,21,6,7, [8,9,10,11],16,17,[18,19,4,5], 12,13,14,15];
  cells.forEach((ids,slot)=>{
    if(Array.isArray(ids))ids.forEach((id,part)=>enamel(id,slot,part,.5));
    else enamel(ids,slot,0,1);
  });
  function enamel(i,slot,part,scale){
    const [a,b,bg,arrow]=boards[i];
    const x=slot%4*512+part%2*256,y=(slot>>2)*256+(part>>1)*128;
    signUV[i]=[500*scale/2048,244*scale/1024,(x+6*scale)/2048,1-(y+250*scale)/1024];
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.beginPath();ctx.rect(0,0,512,256);ctx.clip();
    fill(bg,0,0,512,256);
    // Heavy arrows remain readable across the street and under the stair lights.
    const facade=i===1||i===14,cx=arrow?(arrow==='right'?204:308):256;
    if(arrow){
      ctx.save();ctx.translate(arrow==='right'?439:73,128);
      fill('#211c161f',-54,-110,108,220);
      fill('#dacaa7',arrow==='right'?-56:52,-109,4,218);
      if(arrow==='up'){ctx.scale(.78,1.32);ctx.rotate(-pi/2)}
      if(arrow==='left')ctx.scale(-1,1);
      if(!facade&&arrow!=='up')ctx.scale(1,.8);
      ctx.fillStyle=ivory;ctx.fill(arrowPath);
      ctx.restore();
    }
    if(i>=8&&i<12){
      legend(b,false,hasArabic?135:256,128,171,119);
      if(hasArabic){
        fill('#e3d3ad',253,47,6,162);
        legend(a,true,377,128,164,119);
      }
    }else{
      const w=arrow?315:411;
      if(hasArabic)legend(a,true,cx,86,w,85);
      legend(b,false,cx,hasArabic?185:128,w,hasArabic?50:59);
    }
    // Rolled edge, a painted keyline and the grime caught below the top lip.
    ctx.lineWidth=4;ctx.strokeStyle='#d4cba8';ctx.strokeRect(17,17,478,222);
    fill(wash,0,0,512,256);
    fill('#fff4cd80',7,8,498,2);fill('#261e1ab3',7,246,498,4);
    // Powdered paint, edge chips and runs of oxide below the washers.
    for(let j=0;j<(facade?380:90);j++){
      const u=rand(4,502),v=rand(10,245);
      fill(pick(flecks),u,v,rand(.8,5),rand(.8,3));
    }
    if(facade){
      for(let j=0;j<38;j++){
        const u=rand(8,502),v=j%2?rand(230,245):rand(8,19);
        if(j%2===0)fill('#43220f28',u,v,rand(2,7),rand(11,70));
        for(let n=0;n<9;n++){
          const dx=u+rand(-13,12),dy=v+rand(-5,6),r=rand(2,11);
          fill('#c5ac86c4',dx,dy+2,r,3);
          fill(pick(rusts),dx,dy,r,rand(2,5));
        }
      }
    }
    for(const u of [29,483])for(const v of [29,227]){
      for(let k=0;k<6;k++)fill('#743b192c',u+rand(-7,5),v,rand(1,5),rand(7,67));
      disk('#71381998',u,v+2,9);disk('#2f241c',u,v+1,7);
      disk('#b9aa90',u,v-1,5);disk('#564336',u,v,3);
    }
    ctx.restore();
  }
  ctx.restore();seed=saved;
}));
