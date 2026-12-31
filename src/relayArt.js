// One atlas for the whole set. Left side, top to bottom: chipped paint,
// control panel, serial plate and lens. The three flags fill the right half.
// Crop the same ink for the case labels so a post can change without a bake.
function relayAtlas(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const pen=canvas.getContext('2d'),ink='#191c19',cream='#eee6cb';
  function rect(c,x,y,w,h){pen.fillStyle=c;pen.fillRect(x,y,w,h)}
  function disk(c,x,y,r){
    pen.fillStyle=c;pen.beginPath();pen.arc(x,y,r,0,tau);pen.fill();
  }
  function line(c,x,y,u,v,w=1){
    pen.strokeStyle=c;pen.lineWidth=w;pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.stroke();
  }
  function print(s,x,y,size,color=cream){
    pen.fillStyle=color;pen.font='bold '+size+'px monospace';pen.textAlign='center';
    pen.fillText(s,x,y);
  }
  function wash(x,y,r,color){
    const g=pen.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    rect(g,x-r,y-r,2*r,2*r);
  }
  // Oxide blooms under the powder coat, then scratches catch on the rims.
  rect('#eeeae2',0,0,512,310);
  for(let i=0;i<160;i++)wash(roll()*512,roll()*310,8+roll()*62,roll()<.6?'#55453142':'#fff7e84a');
  for(let i=0;i<990;i++){
    const x=roll()*512,y=roll()*310,d=1+roll()**5*48;
    const dx=d*(.27+roll()),dy=d*(roll()-.49);
    line('#ffffff68',x,y+1,x+dx,y+dy+1);
    line(roll()<.72?'#453a2d67':'#ffffeecc',x,y,x+dx,y+dy,.4+roll()*1.3);
  }
  // Legends are in millimetres relative to the centre of the control deck.
  pen.save();pen.translate(256,520);pen.scale(1.52,1.52);
  rect('#333732',-170,-136,340,272);
  rect('#626658',-161,-126,322,252);
  rect('#494e46',-159,-124,318,248);
  for(const s of [-1,1])for(const k of [-1,1]){
    const x=148*s,y=113*k;
    disk(ink,x,y,6);disk('#a79e89',x,y,4);line(ink,x-2,y-2,x+2,y+2,1.7);
    wash(x,y,23,'#2118026e');
  }
  print('R D   /   2 7',-87,-105,11);
  rect('#191e1c',-138,-86,185,80);rect('#0b0f0c',-133,-81,175,70);
  rect('#899276',-128,-76,165,43);
  for(let i=0;i<19;i++)line('#272f23',-119+8*i,-72,-119+8*i,-72+(i%3?3:6));
  print('41.625',-65,-40,32,'#192116');print('MHz',13,-42,10,ink);
  for(let i=0;i<10;i++)rect('#394439',-124+16*i,-27,12,10);
  print('LINK',101,-49,10);
  for(let n=0;n<3;n++){
    const x=n*100-100;
    wash(x,57,57,'#101208eb');
    for(let i=0;i<=10;i++){
      const a=.8+i*.47,l=i%5?36:39;
      line(cream,x+32*sin(a),57+32*cos(a),x+l*sin(a),57+l*cos(a),i%5?1.3:2.6);
    }
    print(['CHAN','GAIN','VOL'][n],x,109,11);
  }
  for(const x of [79,122])wash(x,-85,26,'#100c04b9');
  pen.restore();
  rect('#1d211e',0,730,512,170);rect('#c3c1a8',11,740,490,146);rect('#252a27',15,744,482,138);
  print('FIELD RELAY   RD-27',256,788,33);
  print('24 V   /   S/N 0481-63',256,822,23);
  for(let x=50;x<461;){
    const w=1+Math.floor(roll()*7);
    rect(cream,x,837,w,26);x+=w+2+Math.floor(roll()*5);
  }
  // Edge glints and moulded prisms in the small Fresnel lenses.
  rect('#dedede',0,900,512,124);
  for(let j=0;j<5;j++){
    rect('#9a9a9a',0,906+j*23,512,4);rect('#fff',0,911+j*23,512,7);
  }
  // Broad, cut-corner stencils with bridges. Reflective tape on each end
  // keeps the hoist and the cut tail distinct in low light.
  const cuts=[
    'M-116 118 L-49 -118 H49 L116 118 H52 L42 75 H-42 L-52 118 Z M-30 25 H30 L0 -82 Z',
    'M-98 -118 H58 L95 -81 V-24 L70 0 L98 25 V82 L62 118 H-98 Z M-37 -69 V-23 H26 L36 -33 V-59 L26 -69 Z M-37 22 V69 H28 L38 59 V32 L28 22 Z',
    'M-98 -80 L-60 -118 H60 L98 -80 V-31 H36 V-56 L24 -68 H-24 L-36 -56 V56 L-24 68 H24 L36 56 V31 H98 V80 L60 118 H-60 L-98 80 Z'
  ];
  for(let n=0;n<3;n++){
    pen.save();pen.translate(768,170+340*n);
    pen.beginPath();pen.rect(-256,-170,512,340);pen.clip();
    rect('#ff681b',-256,-170,512,340);
    pen.fillStyle=ink;pen.fill(new Path2D(cuts[n]),'evenodd');
    if(n===1)rect('#ff681b',-10,-119,6,238);
    else rect('#ff681b',-118,-5,236,6);
    for(const s of [-1,1]){
      pen.save();pen.scale(s,s);
      rect('#d94611',233,-162,23,324);rect('#772c1399',232,-162,3,324);
      rect('#8e2e16',180,-165,34,330);rect('#fff3d8',182,-165,30,330);
      rect('#a7361899',-256,-162,512,15);rect('#ffad6299',-256,-148,512,2);
      for(let j=-250;j<255;j+=7)rect('#f6c09e',j,-152,4,1);
      for(let j=-158;j<162;j+=7)rect('#ffcba2',240,j,1,4);
      pen.restore();
    }
    for(let i=0;i<68;i++){
      const x=roll()*482-241,y=(i%2?-1:1)*(80+roll()*80);
      wash(x,y,8+roll()*49,'#48230b40');
    }
    for(let i=-162;i<162;i+=3)rect('#451d0d14',-255,i,510,1);
    for(let i=-254;i<255;i+=3)rect('#ffdec61a',i,-164,1,328);
    pen.restore();
  }
  // Isolated specks of bare metal, mud spatter and broken printing.
  for(let i=0;i<5700;i++){
    const x=roll()*1024,y=roll()*1024,w=1+roll()**5*4;
    rect(roll()<.54?'#36241262':'#ffe8c76d',x,y,w,.65+roll()*1.8);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return map;
}
