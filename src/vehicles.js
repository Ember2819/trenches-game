  const vehicle=(()=>{
  // Sheet metal for the street wrecks. Every panel is an indexed surface with
  // shared normals, a returned edge and weathering in its vertex colours, so a
  // whole car takes one opaque draw and one draw for the remaining glass.
  const cells={steel:[6,6,500,500],paint:[518,6,500,500],tread:[0,515,512,58],sidewall:[0,579,512,58],
    disc:[0,643,512,122],glass:[517,517,246,246],lamp:[773,517,118,118],tail:[901,517,118,118],
    fins:[773,645,118,118],hole:[901,645,118,118],engine:[5,773,246,246],seat:[261,773,246,246],
    dials:[517,773,118,118],rubber:[645,773,118,118],plate:[517,901,246,118],sack:[773,773,246,246]};
  // How strongly each cell's drawing stands in relief, and its polish.
  const temper={tread:[1.5,.16],sidewall:[1.1,.2],disc:[1.1,.42],glass:[.5,1],lamp:[.5,1],tail:[.5,.85],fins:[1.2,.12],
    hole:[1.3,.3],engine:[1.1,.24],seat:[.8,.03],dials:[.4,.4],rubber:[.6,.3],plate:[.35,.4],sack:[.75,.02]};
  // The first 512 rows carry metal slopes in RG, polish in B and the
  // threshold for the ragged soot edge in A. The remaining two 256-row
  // strips have constant polish per cell, so their slopes share RG and BA.
  const relief=new Uint8ClampedArray(1024*768*4),finishes=new Float32Array(8*8);
  function bodyAtlas(ctx) {
    const old=seed;seed=91571;
    const table=new Float32Array(256*256);
    for(let i=0;i<table.length;i++)table[i]=rng();
    function cloud(x,y) {
      const i=x|0,j=y|0;
      let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
      const a=j<<8|i,p=table[a],q=table[a+256],t=p+(table[a+1]-p)*u;
      return t+(q+(table[a+257]-q)*u-t)*v;
    }
    const step=(a,b,t)=>{t=(t-a)/(b-a);return t<=0?0:t>=1?1:t*t*(3-2*t)};
    const height=new Float32Array(1024*1024);
    const out=ctx.createImageData(1024,512),d=out.data;
    function metalRow(y) {
      // Every pressing traps water at its foot and wears along its edges.
      const foot=step(330,512,y)*.09+step(478,512,y)*.12+step(20,0,y)*.12-.026;
      let bend=0,sag=0,broad=0;
      for(let x=0;x<512;x++){
        // Shared fields. Bent coordinates break up the lattice of the noise.
        // The slow ones need a sample for every other pixel.
        if(!(x&1)){bend=13*cloud(x/11,y/12);sag=13*cloud(x/12+50,y/10);broad=cloud((x+bend)/61+9,(y+sag)/53)}
        const X=x+bend,Y=y+sag,mid=cloud(X/19+40,Y/17),fine=cloud(X/6.1,Y/5.7+90);
        const at=x+y*1024,w=(y&255)<<8|x&255,grit=.5*(table[w]+table[w+1&65535]);
        const run=cloud((x+.8*bend+.5*sag)/8.7+60,y/97);
        // Bare steel after a fire. Orange oxide, pale scale where it burned
        // hottest and scabs of charred enamel that never quite let go.
        const tone=mid*.3+fine*.42+grit*.28;
        let r=60+104*tone,g=38+80*tone,b=27+56*tone;
        const ash=step(.48,.72,broad*.52+run*.13+fine*.35)*.62;
        r+=(98+56*tone-r)*ash;g+=(94+55*tone-g)*ash;b+=(87+54*tone-b)*ash;
        const film=(1-broad)*.46+mid*.34+fine*.2,char=step(.655,.685,film),lift=step(.61,.655,film)-char;
        if(film>.61){
          r+=(142-r)*lift*.24;g+=(116-g)*lift*.24;b+=(94-b)*lift*.24;
          r+=(41+24*grit-r)*char*.82;g+=(36+23*grit-g)*char*.82;b+=(33+22*grit-b)*char*.82;
        }
        const pit=step(.67,.73,fine*.56+grit*.44);
        if(pit){r+=(52-r)*pit*.6;g+=(31-g)*pit*.6;b+=(23-b)*pit*.6}
        const k=.91+.16*run;
        let q=at*4;
        d[q]=r*k;d[q+1]=g*k;d[q+2]=b*k;d[q+3]=255;
        height[at]=95*fine+34*grit+80*char-105*pit;
        const give=48+168*Math.min(1,Math.max(0,(mid*.42+fine*.33+run*.25-.24)*2));
        relief[q+2]=20+58*char+10*ash;relief[q+3]=give;
        // Oxidised enamel, tinted by the panel. Chips open down to primer and
        // steel, blister round the edge and weep below.
        const rim=foot+step(18,0,x<256?x:511-x)*.1,wash=broad*.5+run*.5;
        let R=226-24*wash-5*grit,G=225-26*wash-5*grit,B=222-31*wash-5*grit;
        const chip=fine*.4+grit*.14+mid*.46+rim;
        let bare=0,primer=0,stain=0;
        if(chip>.62){
          bare=step(.807,.822,chip);primer=step(.776,.792,chip);stain=step(.62,.79,chip)*.34;
          R+=(150-R)*stain;G+=(112-G)*stain;B+=(77-B)*stain;
          R+=(150-R)*primer*.8;G+=(139-G)*primer*.8;B+=(126-B)*primer*.8;
          R+=(76+62*grit-R)*bare;G+=(44+42*grit-G)*bare;B+=(31+28*grit-B)*bare;
        }
        q+=2048;d[q]=R;d[q+1]=G;d[q+2]=B;d[q+3]=255;
        height[at+512]=6.7*grit+9.5*fine+57*step(.7,.776,chip)-80*primer+bare*(38*grit-23);
        relief[q+2]=(196-66*wash)*(1-.8*primer)*(1-.45*stain);relief[q+3]=give;
      }
    }
    for(let y=0;y<512;y++)metalRow(y);
    ctx.putImageData(out,0,0);
    const box=(cell,c)=>{const [x,y,w,h]=cells[cell];ctx.fillStyle=c;ctx.fillRect(x-5,y-5,w+10,h+10);return [x,y,w,h]};
    const line=(c,w,...p)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()};
    const disk=(c,x,y,r)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()};
    const blot=(c,x,y,r,n,lo,squash=1)=>{ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<n;i++){const a=i/n*tau,q=r*rand(lo,1);ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q*squash)}ctx.fill()};
    function speckle(cell,n,palette,s=2) {
      const [x,y,w,h]=cells[cell];
      for(let i=0;i<n;i++){ctx.fillStyle=pick(palette);ctx.fillRect(x+rng()*w,y+rng()*h,rand(.5,s),rand(.5,s))}
    }
    const clipped=(x,y,w,h,fn)=>{ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore()};
    // Rust weeps and long scuffs on the enamel.
    clipped(512,0,512,512,()=>{
      for(let i=0;i<34;i++){
        const x=rand(520,1016),y=rand(0,430),l=rand(18,130),g=ctx.createLinearGradient(0,y,0,y+l);
        g.addColorStop(0,'rgba(112,71,45,'+rand(.06,.22)+')');g.addColorStop(1,'rgba(112,71,45,0)');
        ctx.fillStyle=g;ctx.fillRect(x,y,rand(1,3.5),l);
      }
      for(let i=0;i<95;i++){
        const x=rand(512,1024),y=rand(0,512),a=rand(-.35,.35),l=rand(5,68);
        line(i%3?'#5f564a55':'#fff7',rand(.4,1.2),x,y,x+l,y+l*a);
      }
    });
    // Scale that has run down the burnt sheet with the rain.
    clipped(0,0,512,512,()=>{
      for(let i=0;i<46;i++){
        const x=rand(0,508),y=rand(0,440),l=rand(24,150),g=ctx.createLinearGradient(0,y,0,y+l),c=i%3?'148,84,46':'34,27,25';
        g.addColorStop(0,'rgba('+c+','+rand(.12,.34)+')');g.addColorStop(1,'rgba('+c+',0)');
        ctx.fillStyle=g;ctx.fillRect(x,y,rand(1,4),l);
      }
      for(let i=0;i<40;i++){const x=rand(0,512),y=rand(0,512),l=rand(6,44);line(i%2?'#c9b7a455':'#2a201c66',rand(.5,1.1),x,y,x+l,y+l*rand(-.5,.5))}
    });
    // Rubber: a block tread and a sidewall with moulded rings and serrations.
    box('tread','#4a4744');
    for(let i=0;i<32;i++)for(let j=0;j<5;j++){
      ctx.fillStyle='#1d1b1a';
      ctx.fillRect(i*16+(j%2?3:0),513+j*13,2.4,13);ctx.fillRect(0,512+j*13,512,2.2);
      ctx.fillRect(i*16+8,516+j*13,1,6);
    }
    speckle('tread',900,['#8d7f6b66','#2a262455','#9a8b7455']);
    box('sidewall','#514d49');
    for(const [y,c,w] of [[581,'#2b2927',3],[590,'#6a655f',1.5],[596,'#393633',1.4],[628,'#69635b',1.5],[633,'#2e2b29',3]])line(c,w,0,y,512,y);
    for(let i=0;i<128;i++)line('#2f2c2a',1,i*4,630,i*4,637);
    ctx.font='bold 15px sans-serif';ctx.fillStyle='#6d6861';
    for(let i=0;i<4;i++)ctx.fillText(i%2?'185 R14':'RADIAL',i*128+31,617);
    speckle('sidewall',1100,['#96866c55','#262321','#a5947855'],3);
    // Wheel face, unrolled. Hub at the top of the strip, flange at the foot.
    box('disc','#a6a19a');
    for(let i=0;i<10;i++){
      const x=i*51.2+25.6;
      ctx.fillStyle='#100e0d';ctx.beginPath();ctx.ellipse(x,713,14.5,10.5,0,0,tau);ctx.fill();
      ctx.strokeStyle='#d2cbc0';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(x,714.5,15.5,11.5,0,.3,pi-.3);ctx.stroke();
      // Brake dust fans out below each opening.
      ctx.fillStyle='#4a352830';ctx.beginPath();ctx.ellipse(x+4,731,11,16,0,0,tau);ctx.fill();
    }
    for(let i=0;i<5;i++){
      const x=i*102.4+51.2;
      ctx.fillStyle='#45403b';ctx.fillRect(x-15,676,30,13);ctx.fillStyle='#c4bdb1';ctx.fillRect(x-11,677,17,8);
    }
    for(const [y,c,w] of [[662,'#5d5851',4],[697,'#7a746b',2],[735,'#5a544d',3],[738,'#cfc8bd',1.5],[756,'#6b655d',2]])line(c,w,0,y,512,y);
    speckle('disc',1700,['#7a4b3088','#93623f77','#4e463e88','#c9b79a66'],4);
    // Laminated glass. Alpha survives for the glazing draw.
    {
      const [x,y,w,h]=cells.glass;
      ctx.clearRect(x-5,y-5,w+10,h+10);
      clipped(x-5,y-5,w+10,h+10,()=>{
        ctx.fillStyle='#8f8b7c55';ctx.fillRect(x-5,y-5,w+10,h+10);
        for(let i=0;i<260;i++)disk(pick(['#c8b89412','#8f846e10','#d8cdb40e']),x+rng()*w,y+rng()*h,rand(4,30));
        for(const [a,b,R] of [[.31,.43,155],[.74,.7,95]]){
          const X=x+a*w,Y=y+b*h,rays=Array.from({length:23},(_,i)=>i/23*tau+rand(-.1,.1));
          for(const t of rays){
            let px=X,py=Y,q=t;const l=R*rand(.5,1.4);
            for(let j=0;j<7;j++){
              const nx=px+Math.cos(q)*l/7,ny=py+Math.sin(q)*l/7;
              line(j<3?'#e4e2d6a0':'#dcdacc58',1.25-j*.1,px,py,nx,ny);px=nx;py=ny;q+=rand(-.17,.17);
            }
          }
          for(let j=1;j<9;j++){
            const r=R*(.035+j*j*.0105);
            for(let i=0;i<23;i++)if(rng()<.86-j*.055){
              const p=rays[i],q=rays[(i+1)%23]+(i===22?tau:0),s=r*rand(.92,1.08);
              line('#e9e8dc'+(j<5?'98':'58'),.85,X+Math.cos(p)*r,Y+Math.sin(p)*r,X+Math.cos(q)*s,Y+Math.sin(q)*s);
            }
          }
          disk('#f4f3e890',X,Y,3.5);
        }
      });
    }
    // Lens fluting, tail lamp, radiator core and a punched hole.
    {
      let [x,y,w,h]=box('lamp','#8f8c84');
      const g=ctx.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,'#45494a');g.addColorStop(.38,'#d9dad2');g.addColorStop(.55,'#8c8f8c');g.addColorStop(1,'#c9c4b4');
      ctx.fillStyle=g;ctx.fillRect(x-5,y-5,w+10,h+10);
      for(let i=0;i<20;i++)line(i%2?'#ffffff55':'#33363666',2,x+i*6,y,x+i*6,y+h);
      line('#2c2d2c99',2,x,y+h*.5,x+w,y+h*.5);disk('#fff7e199',x+w*.5,y+h*.42,17);disk('#35343266',x+w*.5,y+h*.42,8);
      line('#f8f5e8',1.3,x+18,y+8,x+49,y+51,x+36,y+110);line('#f8f5e8',1.1,x+49,y+51,x+112,y+73);
      speckle('lamp',330,['#b29e7a77','#5b524366'],4);
      // Moulded lenses. A close grid of prisms rather than bars.
      [x,y,w,h]=box('tail','#8a2118');
      ctx.fillStyle='#c56a1c';ctx.fillRect(x-5,y-5,w+10,35);ctx.fillStyle='#c9c1ae';ctx.fillRect(x-5,y+84,w+10,40);
      for(let i=0;i<41;i++)line('#1c080640',1,x,y+i*3,x+w,y+i*3);
      for(let i=0;i<41;i++)line(i%2?'#ffe2c22c':'#1c08062c',1,x+i*3,y,x+i*3,y+h);
      line('#2c1410',3,x,y+31,x+w,y+31);line('#2c1410',3,x,y+84,x+w,y+84);
      line('#1d0c09',2,x+70,y+34,x+53,y+48,x+84,y+80);line('#1d0c09',1.6,x+53,y+48,x,y+61);
      speckle('tail',460,['#c5a88066','#3b1d1677'],3);
      [x,y,w,h]=box('fins','#37322d');
      for(let i=0;i<40;i++)line('#6f655a',1.2,x+i*3,y,x+i*3,y+h);
      for(let i=0;i<11;i++)line('#8a7a66',2.4,x,y+i*12,x+w,y+i*12);
      for(let i=0;i<19;i++)disk(pick(['#1b1816','#8f7e66aa','#2a2521']),x+rng()*w,y+rng()*h,rand(2,8));
      // Enamel flaked back from a small puncture, already bleeding rust.
      [x,y,w,h]=cells.hole;ctx.clearRect(x-5,y-5,w+10,h+10);
      const X=x+w/2,Y=y+h*.42,weep=ctx.createLinearGradient(0,Y,0,y+h);
      weep.addColorStop(0,'#6b3f27aa');weep.addColorStop(1,'#6b3f2700');ctx.fillStyle=weep;
      for(let i=0;i<7;i++)ctx.fillRect(X-13+i*3.7,Y,rand(1.5,4),rand(24,h*.55));
      for(let i=0;i<46;i++){const a=rng()*tau,r=rand(16,39);disk(pick(['#7a4a2f3a','#3e2c212c','#95633f2c']),X+Math.cos(a)*r*.7,Y+Math.sin(a)*r*.7,rand(2,8))}
      blot('#8d8375',X,Y,29,19,.55);blot('#5a4437',X+1,Y+1,24,17,.6);blot('#a8a49b',X-1,Y-1,18,13,.78);blot('#0c0a09',X,Y,13.5,11,.8);
    }
    // Cast parts, torn upholstery, dials, plates, sacking and dull plastic.
    {
      let [x,y,w,h]=box('engine','#7b7267');
      for(let i=0;i<11;i++){line('#3b3530',4,x,y+i*24,x+w,y+i*24);line('#a99c89',1.6,x,y+i*24+3,x+w,y+i*24+3)}
      for(let i=0;i<26;i++){const u=x+rng()*w,v=y+rng()*h;disk('#2b2723',u,v+1,6);disk('#a19481',u,v,4.4)}
      speckle('engine',3200,['#8a5535aa','#2b252199','#5c4b3d99','#b4a48a66'],6);
      [x,y,w,h]=box('seat','#7d766a');
      for(let i=0;i<62;i++)line('#5c564c',1,x+i*4,y,x+i*4,y+h);
      for(let i=0;i<62;i++)line('#918a7b66',1,x,y+i*4,x+w,y+i*4);
      for(let i=1;i<6;i++){line('#3d3932',3.4,x+i*41,y,x+i*41,y+h);line('#a39b8a77',1.4,x+i*41+3,y,x+i*41+3,y+h)}
      for(let i=0;i<6;i++){
        const u=x+rand(25,w-35),v=y+rand(25,h-35),r=rand(9,28);
        blot('#35302a',u,v,r*1.4,13,.6,.7);blot('#a88f62',u,v,r*1.05,13,.6,.7);blot('#6f5c3b',u,v,r*.7,13,.6,.7);
      }
      speckle('seat',2300,['#b8a37e55','#2f2a2455','#d0bc9444'],5);
      [x,y,w,h]=box('dials','#2a2826');
      for(const [u,r] of [[30,22],[78,22],[107,10]]){
        ctx.save();ctx.translate(x+u,y+58);ctx.scale(1,2);
        disk('#565048',0,0,r+2);disk('#11100f',0,0,r);
        for(let i=0;i<17;i++){const a=2.4+i*.283;line('#cfc8b4',1,Math.cos(a)*r*.8,Math.sin(a)*r*.8,Math.cos(a)*r*.95,Math.sin(a)*r*.95)}
        line('#b9522f',1.4,0,0,-r*.55,r*.4);ctx.restore();
      }
      speckle('dials',380,['#a8977a66','#a8977a44'],3);
      [x,y,w,h]=box('plate','#c9c3b1');
      line('#37342f',4,x+4,y+4,x+w-4,y+4,x+w-4,y+h-4,x+4,y+h-4,x+4,y+4);
      ctx.fillStyle='#2f2d2a';ctx.textAlign='center';ctx.font='bold 47px sans-serif';
      ctx.fillText('٧٣٨  ٤٢٠٦',x+w/2,y+54);ctx.font='bold 40px monospace';ctx.fillText('738 4206',x+w/2,y+103);
      for(const u of [28,w-28])disk('#6b4a35',x+u,y+13,4);
      speckle('plate',800,['#8b6a4a88','#a8997a77','#5a4c3e66'],6);
      // Woven sacking: a fine weave under long creases, damp at the hem.
      [x,y,w,h]=box('sack','#a59676');
      for(let i=0;i<124;i++)line(i%2?'#6f624a50':'#cbbb974a',1,x+i*2,y,x+i*2,y+h);
      for(let i=0;i<124;i++)line(i%2?'#6f624a50':'#cbbb974a',1,x,y+i*2,x+w,y+i*2);
      clipped(x-5,y-5,w+10,h+10,()=>{
        for(let i=0;i<30;i++)disk(pick(['#5f51391c','#dccda81c','#5b4a351a']),x+rng()*w,y+rng()*h,rand(10,44));
        for(let i=0;i<34;i++){
          const u=x+rng()*w,v=y+(i%2?rand(-4,24):rand(h-24,h+4)),l=rand(26,104)*(i%2?1:-1),s=rand(-16,16);
          line('#3f35264a',rand(1.4,3.6),u,v,u+s*.4,v+l*.5,u+s,v+l);line('#e6d8b43c',rand(.8,2),u+2.5,v,u+s*.4+2.5,v+l*.5,u+s+2,v+l);
        }
      });
      speckle('sack',700,['#4b3f2e55','#ddcfab55','#6c543a55'],3);
      box('rubber','#7c766d');speckle('rubber',1300,['#a3967c66','#4f4a4488','#8f877a88'],4);
    }
    // Take the lower cells' relief from the drawing, then store both halves
    // as slopes. Rows run upwards here to agree with the flipped canvas.
    const art=ctx.getImageData(0,512,1024,512).data;
    function emboss(name) {
      const [x,y,w,h]=cells[name],[rise,polish]=temper[name],k=rise*127/255;
      // A vertex looks up the same eight-bit polish on a 128 x 64 grid.
      // Its sign selects the slope pair in the shared strip.
      const shine=new Uint8ClampedArray([255*polish])[0]/255;
      for(let v=y;v<y+h;v+=64)for(let u=x;u<x+w;u+=128)
        finishes[((v-512)>>6)*8+(u>>7)]=y<768?shine:-shine;
      for(let v=Math.max(512,y-5);v<Math.min(1024,y+h+5);v++)for(let u=Math.max(0,x-5),e=Math.min(1024,x+w+5);u<e;u++){
        const i=u+v*1024,q=(i-524288)*4;
        height[i]=(art[q]*.35+art[q+1]*.5+art[q+2]*.15)*k;
      }
    }
    for(const name in temper)emboss(name);
    // Every cell has a margin, so the outermost texels can stay level.
    function slopes(start,end,q) {
      for(let i=start*1024;i<end*1024;i++,q+=4){
        relief[q]=128+height[i+1]-height[i-1];relief[q+1]=128+height[i-1024]-height[i+1024];
      }
    }
    relief.fill(128,0,4096);
    slopes(1,768,4096);
    slopes(768,1023,512*4096+2);
    for(let q=767*4096+2;q<relief.length;q+=4)relief[q]=relief[q+1]=128;
    seed=old;
  }
  // The finish of the metal. One extra lookup carries the relief, polish and
  // soot edge. The length of a vertex normal says how sooty it is. The sun's
  // own shader hook runs first and is left as it stands.
  class Coachwork extends T.MeshLambertMaterial {
    constructor(options,glass) {
      super(options);
      this.glass=glass;
      this.coat=(shader,renderer)=>{
        this.light?.call(this,shader,renderer);
        shader.uniforms.finishes={value:finishes};
        shader.vertexShader='uniform vec4 finishes[16]; flat varying float finishCell;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          // The right edge of each wheel strip belongs to its last cell.
          ivec2 cell=ivec2(uv.x*8.-.001,(.5-uv.y)*16.);
          finishCell=uv.y>=.5?0.:finishes[cell.y*2+cell.x/4][cell.x%4];
          vNormalMapUv.y=(uv.y-(finishCell<0.?0.:.25))*(4./3.);`);
        // Derive the tangent frame from the original square atlas. Only
        // the texture fetch uses the shorter, folded coordinates.
        shader.fragmentShader='flat varying float finishCell;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('vNormalMapUv','vMapUv'));
        if(!glass){
          shader.vertexShader='varying float soot;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            soot=finishCell==0.?5.-5.*length(normal):0.;`);
          shader.fragmentShader='varying float soot;\n'+shader.fragmentShader;
        }
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
          vec4 finish=texture2D(normalMap,vNormalMapUv);
          vec2 tilt=finishCell<0.?finish.zw:finish.xy;
          normal=normalize(tbn*vec3((vec2(.50196)-tilt)*1.7,1.));
          float polish=finishCell==0.?finish.z:abs(finishCell);
        `+(glass?'':`
          // The vertices give the broad fall of the soot. Let the enamel break
          // up at its own pace, scorched brown along the edge.
          if(soot>.01){
            float clean=1.-soot,keep=saturate((clean-finish.w)*6.5+.5);
            vec3 burnt=vec3(.0205,.0172,.0145)*(.35+1.25*finish.w);
            // Smoke still dulls what the fire has not lifted.
            diffuseColor.rgb=mix(burnt,diffuseColor.rgb*inversesqrt(max(clean,.09)),keep);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.043,.027),2.4*keep*(1.-keep));
            polish*=.3+.7*keep*clean;
          }
        `)).replace('#include <lights_fragment_begin>',`
          sunReach*=smoothstep(0.,.05,dot(nonPerturbedNormal,directionalLights[0].direction));
          #include <lights_fragment_begin>
        `).replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          vec3 zenith=hemisphereLights[0].direction;
          float facing=dot(normal,geometryViewDir),square=1.-saturate(facing);square*=square;square*=square;
          float skyward=2.*facing*dot(normal,zenith)-dot(geometryViewDir,zenith);
          vec3 air=mix(.15*hemisphereLights[0].groundColor,.46*hemisphereLights[0].skyColor,smoothstep(.02,.55,skyward));
          vec3 sheen=(.07+.8*square)*air;
          float lit=dot(normal,directLight.direction);
          if(lit>0.&&directLight.color.r>0.){
            float width=.51-.36*polish,spread=saturate(dot(normal,normalize(geometryViewDir+directLight.direction)));
            width*=width;spread=spread*spread*(width-1.)+1.;
            sheen+=.0072*width*lit/(spread*spread)*directLight.color;
          }
          sheen*=polish;
          `+(glass?`
          // Reflections hide what lies behind a pane. Empty texels stay empty.
          sheen*=smoothstep(.02,.2,diffuseColor.a);
          diffuseColor.a=min(1.,diffuseColor.a*(1.+square)+dot(sheen,vec3(.4)));reflectedLight.indirectDiffuse+=sheen/max(.05,diffuseColor.a);`:`
          reflectedLight.indirectDiffuse+=sheen;`));
      };
    }
    get onBeforeCompile() {return this.coat}
    set onBeforeCompile(light) {this.light=light}
    customProgramCacheKey() {return (this.glass?'glass':'metal')+this.light}
  }
  {
    // Canvas, relief and finishes keep the same storage through the bake.
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
    defer(()=>bodyAtlas(canvas.getContext('2d',{willReadFrequently:true})));
    const map=new T.CanvasTexture(canvas),normalMap=new T.DataTexture(new Uint8Array(relief.buffer),1024,768);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
    Object.assign(normalMap,{flipY:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,anisotropy:2,needsUpdate:true});
    const shared={vertexColors:true,map,normalMap};
    materials.bodywork=new Coachwork(shared,false);materials.bodywork.userData.cast=true;
    materials.glazing=new Coachwork({...shared,...overlay},true);materials.glazing.userData.cast=false;
  }
  const lerp=(a,b,t)=>a+(b-a)*t, ramp=(a,b,v)=>{v=(v-a)/(b-a);return v<=0?0:v>=1?1:v*v*(3-2*v)};
  // Smooth cubic through the drawn stations, held flat beyond either end.
  function spline(points) {
    const slope=points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      return (b[1]-a[1])/(b[0]-a[0]);
    });
    return x=>{
      let i=1;while(i<points.length-1 && x>points[i][0])i++;
      const [a,p]=points[i-1],[b,q]=points[i],w=b-a,t=Math.min(1,Math.max(0,(x-a)/w)),s=1-t;
      return p*(1+2*t)*s*s+slope[i-1]*w*t*s*s+q*t*t*(3-2*t)-slope[i]*w*t*t*s;
    };
  }
  const lattice=(()=>{const old=seed;seed=4417;const t=Float32Array.from({length:4096},rng);seed=old;return t})();
  function mottle(x,y,z) {
    x+=64;y+=64;z+=64;
    const i=x|0,j=y|0,k=z|0;
    let u=x-i,v=y-j,w=z-k;
    u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);
    const h=i*73+j*1579+k*419;
    const a=lattice[h&4095],b=lattice[h+1579&4095],c=lattice[h+419&4095],d=lattice[h+1998&4095];
    const e=a+(lattice[h+73&4095]-a)*u,f=b+(lattice[h+1652&4095]-b)*u;
    const g=c+(lattice[h+492&4095]-c)*u,l=d+(lattice[h+2071&4095]-d)*u,p=e+(f-e)*v;
    return p+(g+(l-g)*v-p)*w;
  }
  // Linear colour and the share of it lost to soot.
  const ink=[0,0,0,0];
  // A workshop bound to one car. X points forward, Y up and Z to its right.
  // Parts are drawn on the right and mirrored, moved, then dented as a whole.
  function bodyshop(x,z,key,{dents=[],lie=(x,y,z)=>[x,y,z],wear}) {
    const metal=(batches.bodywork??=[])[key]={data:new Float32Array(20480*stride),idx:new Uint16Array(61440),verts:0,count:0},glaze=(batches.glazing??=[])[key]=newBatch();
    let side=1,move=null,into=metal;
    function place(p) {
      if(move)p=move(p);
      let u=p[0],v=p[1],w=p[2]*side;
      // Each dent acts on the position left by the preceding one.
      for(let i=0;i<dents.length;i++){
        const d=dents[i],X=u-d[0],Y=v-d[1],Z=w-d[2],k=1-(X*X+Y*Y+Z*Z)/(d[3]*d[3]);
        if(k>0){u+=d[4]*k*k;v+=d[5]*k*k;w+=d[6]*k*k}
      }
      return lie(u,v,w);
    }
    function vertex(p,n,c,u,v) {
      const b=into;
      if((b.verts+1)*stride>b.data.length){const next=new Float32Array(b.data.length*2);next.set(b.data);b.data=next}
      const X=x+p[0],Z=z+p[2],d=b.data;let k=b.verts*stride;
      d[k++]=ox+X*co+Z*si;d[k++]=p[1];d[k++]=oz+Z*co-X*si;
      d[k++]=c[0];d[k++]=c[1];d[k++]=c[2];
      // The normal is a fifth shorter under full soot. See Coachwork.
      const e=1-.2*(c[3]||0);
      d[k++]=(n[0]*co+n[2]*si)*e;d[k++]=n[1]*e;d[k++]=(n[2]*co-n[0]*si)*e;
      d[k++]=u;d[k++]=v;
      return b.verts++;
    }
    function face(i,j,k) {
      const b=into;
      if(b.count+3>b.idx.length){const next=new Uint16Array(b.idx.length*2);next.set(b.idx);b.idx=next}
      b.idx[b.count++]=i;b.idx[b.count++]=j;b.idx[b.count++]=k;
    }
    const unit=(x,y,z)=>{const l=Math.sqrt(x*x+y*y+z*z);return l>1e-9?[x/l,y/l,z/l]:null};
    const cross=(a,b,c,d)=>unit((b[1]-a[1])*(d[2]-c[2])-(b[2]-a[2])*(d[1]-c[1]),
      (b[2]-a[2])*(d[0]-c[0])-(b[0]-a[0])*(d[2]-c[2]),(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]));
    // Surface through a grid of points. Rows climb and columns run to the
    // right when seen from outside. Options cut cells and add a return.
    function skin(rows,o={}) {
      const m=rows.length,n=rows[0].length,flip=(side<0)!==!!o.flip,loop=o.loop,torn=o.tear,slim=o.slim;
      const gap=torn?(i,j)=>torn.some(t=>t[0]===i&&t[1]===j):o.gap,dense=gap&&!torn;
      const cell=cells[o.cell||'steel'],scale=o.scale??(o.cell&&o.cell!=='steel'&&o.cell!=='paint'?0:1.25);
      // Fragments tear out whole cells. Drag their corners about first and let
      // the lip curl towards the blast or away from it.
      if(o.tear)for(const [i,j,curl] of o.tear)for(const [a,b] of [[i,j],[i,j+1],[i+1,j+1],[i+1,j]]){
        const p=rows[a][b],q=mottle(p[0]*37,p[1]*41,a+b*3)-.5,w=mottle(p[1]*33,p[0]*39,7-a+b)-.5;
        rows[a][b]=[p[0]+.055*q,p[1]+.055*w,p[2]+curl*(.4+Math.abs(q+w))];
      }
      const P=rows.map(r=>r.map(place)),N=[];
      for(let i=0;i<m;i++){
        N.push([]);
        for(let j=0;j<n;j++){
          const l=loop&&j===0?n-2:Math.max(0,j-1),r=loop&&j===n-1?1:Math.min(n-1,j+1);
          const e=cross(P[i][l],P[i][r],P[Math.max(0,i-1)][j],P[Math.min(m-1,i+1)][j]);
          if(e&&flip){e[0]=-e[0];e[1]=-e[1];e[2]=-e[2]}
          N[i].push(e);
        }
      }
      for(let i=0;i<m;i++)for(let j=0;j<n;j++)if(!N[i][j]){
        let x=0,y=0,z=0;
        const row=N[i===0?1:i===m-1?m-2:i];
        for(let k=0;k<n;k++){
          const q=row[k];
          if(q){x+=q[0];y+=q[1];z+=q[2]}
        }
        N[i][j]=unit(x,y,z)||[0,1,0];
      }
      const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      const collapsed=(a,b)=>Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6&&span(a,b)<1e-6;
      const U=[0],V=[0];
      // Measure along the longest row and column so cut-outs never stretch.
      const chord=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
      let mi=m>>1,mj=n>>1;
      if(!loop){
        for(const i of [0,m-1])if(chord(rows[i][0],rows[i][n-1])>chord(rows[mi][0],rows[mi][n-1])*1.05)mi=i;
        for(const j of [0,n-1])if(chord(rows[0][j],rows[m-1][j])>chord(rows[0][mj],rows[m-1][mj])*1.05)mj=j;
      }
      for(let j=1;j<n;j++)U.push(U[j-1]+span(rows[mi][j],rows[mi][j-1]));
      for(let i=1;i<m;i++)V.push(V[i-1]+span(rows[i][mj],rows[i-1][mj]));
      // Body sides measure each column from the ground up, so that the finish
      // runs straight past an arch instead of bunching over it.
      let climb=null,top=V[m-1]||1;
      if(o.rise){
        climb=[rows[0].map(p=>p[1])];
        const low=Math.min(...climb[0]);climb[0]=climb[0].map(y=>y-low);
        for(let i=1;i<m;i++)climb.push(rows[i].map((p,j)=>climb[i-1][j]+span(p,rows[i-1][j])));
        top=Math.max(...climb[m-1]);
      }
      const eu=U[n-1]||1,ev=top,s=scale?Math.max(scale,eu,ev):0;
      const [su,sv]=o.shift||[mottle(eu*9,ev*7,key*3+x),mottle(ev*5,eu*8,key+z)];
      const u0=scale?(1-eu/s)*su:0,v0=scale&&!(o.cell==='paint'&&o.part==='panel')?(1-ev/s)*sv:0;
      // UVs are separable along the grid axes, even for turned atlas cells.
      const turn=o.turn,crop=o.crop,us=[],vs=[];
      const atlasU=u=>(cell[0]+(crop?crop[0]+u*crop[2]:u)*cell[2])/1024;
      const atlasV=v=>1-(cell[1]+(1-(crop?crop[1]+v*crop[3]:v))*cell[3])/1024;
      for(let j=0;j<n;j++){
        let u=scale?u0+U[j]/s:U[j]/eu;
        if(o.cell==='sidewall'&&side<0)u=1-u;
        us[j]=turn?atlasV(u):atlasU(u);
      }
      for(let i=0;i<m;i++){
        const v=scale?v0+V[i]/s:V[i]/ev;
        vs[i]=turn?atlasU(v):atlasV(v);
      }
      const base=rgb(o.c??white),first=into.verts;
      let tone;
      for(let i=0;i<m;i++)for(let j=0;j<n;j++){
        if(!slim||j===0)tone=wear(P[i][j],N[i][j],base,o);
        vertex(P[i][j],N[i][j],tone,turn?vs[i]:us[j],climb?atlasV(v0+climb[i][j]/s):turn?us[j]:vs[i]);
      }
      const tri=(u,v,w)=>flip?face(u,w,v):face(u,v,w);
      const open=(i,j)=>i<0||i>=m-1||!loop&&(j<0||j>=n-1)||gap&&gap(i,loop?(j+n-1)%(n-1):j);
      for(let i=0;i<m-1;i++)for(let j=0;j<n-1;j++){
        if(gap&&open(i,j))continue;
        const a=first+i*n+j,b=a+1,c=a+n+1,d=a+n;
        // Split along the shorter diagonal to keep folds crisp. A pole or a
        // tapered end needs one triangle in place of the pair.
        const A=P[i][j],B=P[i][j+1],C=P[i+1][j+1],D=P[i+1][j],ab=collapsed(A,B),cd=collapsed(C,D);
        if(ab||cd){if(!ab)tri(a,b,d);if(!cd)tri(a,c,d)}
        else if(span(A,C)<=span(B,D)){tri(a,b,c);tri(a,c,d)}
        else{tri(a,b,d);tri(b,c,d)}
      }
      if(!o.thick)return;
      const I=P.map((r,i)=>r.map((p,j)=>{const e=N[i][j],t=o.thick;return [p[0]-e[0]*t,p[1]-e[1]*t,p[2]-e[2]*t]}));
      // The far side is rarely seen square on, so it needs half the density.
      // Cut-outs keep every cell to follow the torn outline.
      const lining={...o,...o.back,inner:true},inner=rgb(o.back?.c??0xa39a90),back=into.verts;
      const cel=cells[o.back?.cell||o.cell||'steel'],R=[],Q=[];
      for(let i=0;i<m;i++)if(dense||i%2===0||i===m-1)R.push(i);
      for(let j=0;j<n;j++)if(dense||j%2===0||j===n-1)Q.push(j);
      const q=Q.length;
      for(const i of R)for(const j of Q){
        const e=N[i][j],r=[-e[0],-e[1],-e[2]];
        vertex(I[i][j],r,wear(I[i][j],r,inner,lining),(cel[0]+(1-U[j]/eu)*cel[2])/1024,1-(cel[1]+(1-V[i]/ev)*cel[3])/1024);
      }
      for(let i=0;i<R.length-1;i++)for(let j=0;j<q-1;j++){
        if(open(R[i],Q[j])||torn&&(open(R[i+1]-1,Q[j])||open(R[i],Q[j+1]-1)||open(R[i+1]-1,Q[j+1]-1)))continue;
        const a=back+i*q+j,b=a+1,c=a+q+1,d=a+q;
        if(flip){face(a,b,c);face(a,c,d)}else{face(a,c,b);face(a,d,c)}
      }
      const rim=rgb(o.edge??o.c??white),border={...o,rim:true};
      function edge(a,b,c,d,u,v) {
        const f=cross(a,b,a,d)||[0,1,0];
        if(flip){f[0]=-f[0];f[1]=-f[1];f[2]=-f[2]}
        const w=wear(a,f,rim,border),q=into.verts;
        vertex(a,f,w,u,v);vertex(b,f,w,u+.012,v);
        vertex(c,f,w,u+.012,v+.008);vertex(d,f,w,u,v+.008);
        tri(q,q+1,q+2);tri(q,q+2,q+3);
      }
      for(let i=0;i<m-1;i++)for(let j=0;j<n-1;j++){
        if(open(i,j))continue;
        const u=turn?vs[i]:us[j],v=turn?us[j]:vs[i];
        if(open(i-1,j))edge(I[i][j],I[i][j+1],P[i][j+1],P[i][j],u,v);
        if(open(i+1,j))edge(I[i+1][j+1],I[i+1][j],P[i+1][j],P[i+1][j+1],u,v);
        if(open(i,j-1))edge(I[i+1][j],I[i][j],P[i][j],P[i+1][j],u,v);
        if(open(i,j+1))edge(I[i][j+1],I[i+1][j+1],P[i+1][j+1],P[i][j+1],u,v);
      }
    }
    // Rounded section carried along a path: tubes, pillars, bumpers, wire.
    function sweep(path,w,h=w,o={}) {
      const n=o.sides||6,up=o.up||[0,1,0],sq=o.square||1,rows=[];
      const hard=n===4,corner=[[1,1],[1,-1],[1,-1],[-1,-1],[-1,-1],[-1,1],[-1,1],[1,1]];
      for(let i=0;i<path.length;i++){
        const a=path[o.closed&&i===0?path.length-2:Math.max(0,i-1)],b=path[o.closed&&i===path.length-1?1:Math.min(path.length-1,i+1)];
        const T=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2])||[1,0,0];
        let R=unit(T[1]*up[2]-T[2]*up[1],T[2]*up[0]-T[0]*up[2],T[0]*up[1]-T[1]*up[0]);
        R??=unit(T[1],-T[0],0)||[1,0,0];
        const S=[R[1]*T[2]-R[2]*T[1],R[2]*T[0]-R[0]*T[2],R[0]*T[1]-R[1]*T[0]];
        const k=typeof o.taper==='function'?o.taper(i/(path.length-1)):1,row=[],c=path[i];
        const add=(A,B)=>row.push([c[0]+R[0]*A+S[0]*B,c[1]+R[1]*A+S[1]*B,c[2]+R[2]*A+S[2]*B]);
        // Four-sided sections repeat each corner to keep a sharp arris.
        if(hard)for(const [c,s] of corner)add(c*w*.5*k,s*h*.5*k);
        else for(let j=0;j<=n;j++){
          const t=(-j%n-.5)*tau/n,c=Math.cos(t),s=Math.sin(t);
          const A=Math.sign(c)*Math.abs(c)**sq*w*.5*k,B=Math.sign(s)*Math.abs(s)**sq*h*.5*k;
          add(A,B);
        }
        rows.push(row);
      }
      const slim=Math.max(w,h)<.031;
      skin(rows,hard?{...o,slim,loop:false,gap:(i,j)=>j%2===1}:{...o,slim,loop:true});
      if(o.caps)for(const e of [0,rows.length-1])
        skin([rows[e],rows[e].map(()=>path[e])],{...o,loop:!hard,gap:hard?(i,j)=>j%2===1:null,caps:0,flip:!!o.flip!==(e===0),scale:1.5});
    }
    // Turned part about an axis. The profile runs [radius, offset] from back
    // to front, over the rim and in towards the hub.
    function lathe(c,axis,profile,n=12,o={}) {
      skin(profile.map(([r,h])=>Array.from({length:n+1},(_,j)=>{
        const t=(j%n)*tau/n,a=r*Math.cos(t),b=r*Math.sin(t);
        return axis==='z'?[c[0]+a,c[1]+b,c[2]+h]:axis==='x'?[c[0]+h,c[1]+a,c[2]+b]:[c[0]+b,c[1]+h,c[2]+a];
      })),{...o,loop:true});
    }
    // Soft block for cushions, sacks and castings.
    function pod(cx,cy,cz,w,h,d,o={}) {
      const e=o.round||.45,n=o.n||8,m=o.m||5,pow=v=>Math.sign(v)*Math.abs(v)**e;
      skin(Array.from({length:m+1},(_,i)=>{
        const f=(i/m-.5)*pi,cf=pow(Math.cos(f)),sf=pow(Math.sin(f));
        return Array.from({length:n+1},(_,j)=>{
          const t=(j%n+.5)*tau/n;
          return [cx+w*.5*cf*pow(Math.sin(t)),cy+h*.5*sf,cz+d*.5*cf*pow(Math.cos(t))];
        });
      }),{...o,loop:true});
    }
    // One flat face and a six-sided block, both with hard edges.
    function plate(p,q,r,s,o={}) {
      const P=[p,q,r,s].map(place),flip=(side<0)!==!!o.flip,cell=cells[o.cell||'steel'];
      let e=cross(P[0],P[1],P[0],P[3])||[0,1,0];if(flip)e=e.map(v=>-v);
      const k=o.full||o.cell==='plate'||o.cell==='dials'||o.cell==='tail'?[0,0,1,1]:[.1+.7*mottle(p[0]*9,p[1]*9,p[2]*9),.1+.7*mottle(q[1]*9,q[2]*9,q[0]*9),.14,.1];
      const base=rgb(o.c??white);
      const id=P.map((v,i)=>vertex(v,e,wear(v,e,base,o),
        (cell[0]+(k[0]+(i===1||i===2?k[2]:0))*cell[2])/1024,1-(cell[1]+(1-k[1]-(i>1?k[3]:0))*cell[3])/1024));
      if(flip){face(id[0],id[2],id[1]);face(id[0],id[3],id[2])}else{face(id[0],id[1],id[2]);face(id[0],id[2],id[3])}
    }
    function slab(cx,cy,cz,w,h,d,o={}) {
      const a=o.yaw||0,t=o.pitch||0,ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(t),st=Math.sin(t);
      const p=(i,j,k)=>{const X=i*w/2*ct-j*h/2*st,Y=i*w/2*st+j*h/2*ct,Z=k*d/2;return [cx+X*ca+Z*sa,cy+Y,cz+Z*ca-X*sa]};
      const A=p(-1,-1,1),B=p(1,-1,1),C=p(1,1,1),D=p(-1,1,1),E=p(-1,-1,-1),F=p(1,-1,-1),G=p(1,1,-1),H=p(-1,1,-1);
      plate(A,B,C,D,o);plate(F,E,H,G,o);plate(B,F,G,C,o);plate(E,A,D,H,o);plate(D,C,G,H,o);
      if(!o.open)plate(E,F,B,A,o);
    }
    // Outermost faces first. Whichever side a car is seen from, its skin then
    // hides the cabin and the far linings before they are shaded.
    function order() {
      const b=metal,I=b.idx,d=b.data,n=b.count/3,bins=64,key=new Uint8Array(n),start=new Uint32Array(bins+1);
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
      for(let k=0;k<b.verts*stride;k+=stride)for(let i=0;i<3;i++){const v=d[k+i];if(v<low[i])low[i]=v;if(v>high[i])high[i]=v}
      const [cx,cy,cz]=low.map((v,i)=>(v+high[i])/2),reach=Math.hypot(high[0]-cx,high[1]-cy,high[2]-cz);
      for(let t=0;t<n;t++){
        const a=I[3*t]*stride,p=I[3*t+1]*stride,q=I[3*t+2]*stride;
        const ux=d[p]-d[a],uy=d[p+1]-d[a+1],uz=d[p+2]-d[a+2],vx=d[q]-d[a],vy=d[q+1]-d[a+1],vz=d[q+2]-d[a+2];
        const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,out=(x*(d[a]-cx)+y*(d[a+1]-cy)+z*(d[a+2]-cz))/(Math.sqrt(x*x+y*y+z*z)||1);
        start[(key[t]=Math.min(bins-1,Math.max(0,(1-out/reach)*bins/2|0)))+1]++;
      }
      for(let i=0;i<bins;i++)start[i+1]+=start[i];
      const old=I.slice(0,b.count);
      for(let t=0;t<n;t++){const to=3*start[key[t]]++;I[to]=old[3*t];I[to+1]=old[3*t+1];I[to+2]=old[3*t+2]}
    }
    // The sun shadow is drawn from back faces. Where smooth normals still catch
    // light on a facet that has turned away, it would shade itself in bands.
    // Give those facets their own normals, clipped to the terminator.
    function settle() {
      const b=metal,I=b.idx,made=new Int32Array(b.verts);
      const l=typeof sun!=='undefined'?sun.position.clone().normalize().toArray():[.565,.678,.468];
      for(let t=0;t<b.count;t+=3){
        // Read the triangle in place. Use the rounded vertex positions, just
        // as the shadow pass will, including any deformation from the dents.
        const d=b.data,a=I[t]*stride,b1=I[t+1]*stride,c=I[t+2]*stride;
        const ux=d[b1]-d[a],uy=d[b1+1]-d[a+1],uz=d[b1+2]-d[a+2];
        const vx=d[c]-d[a],vy=d[c+1]-d[a+1],vz=d[c+2]-d[a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        const length=Math.sqrt(nx*nx+ny*ny+nz*nz);
        if(!(length>1e-9)||nx/length*l[0]+ny/length*l[1]+nz/length*l[2]>.03)continue;
        for(let q=0;q<3;q++){
          const j=I[t+q],k=j*stride,dot=b.data[k+6]*l[0]+b.data[k+7]*l[1]+b.data[k+8]*l[2];
          if(dot<=0)continue;
          if(!made[j]){
            if((b.verts+1)*stride>b.data.length){const next=new Float32Array(b.data.length*2);next.set(b.data);b.data=next}
            const D=b.data,o=b.verts*stride;D.copyWithin(o,k,k+stride);
            const n=unit(D[k+6]-l[0]*dot,D[k+7]-l[1]*dot,D[k+8]-l[2]*dot)||[nx/length,ny/length,nz/length];
            const e=Math.hypot(D[k+6],D[k+7],D[k+8]);
            for(let i=0;i<3;i++)D[o+6+i]=(n[i]-l[i]*.01)*e;
            made[j]=b.verts++;
          }
          I[t+q]=made[j];
        }
      }
    }
    const mirrored=fn=>{for(const s of [1,-1]){side=s;fn(s)}side=1};
    const moved=(f,fn)=>{const old=move;move=old?p=>old(f(p)):f;fn();move=old};
    const glassy=fn=>{into=glaze;fn();into=metal};
    return {skin,sweep,lathe,pod,plate,slab,mirrored,moved,glassy,settle,order,
      only(s,fn){const old=side;side=s;fn();side=old}};
  }
  // Swing a part about an upright hinge, or tip it about a cross-car axis.
  const hinge=(x,z,a,sag=0)=>{const c=Math.cos(a),s=Math.sin(a);return p=>{
    const X=p[0]-x,Z=p[2]-z;return [x+X*c+Z*s,p[1]+sag*X,z+Z*c-X*s]}};
  const tip=(x,y,a)=>{const c=Math.cos(a),s=Math.sin(a);return p=>{
    const X=p[0]-x,Y=p[1]-y;return [x+X*c-Y*s,y+X*s+Y*c,p[2]]}};
  const along=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n));
  const arc=(x,r,n,a=pi,b=0)=>along(a,b,n).map(t=>x+r*Math.cos(t));
  // Road wheel with the disc set back in its rim. A soft tyre settles until
  // the tread meets the road, pushing the sidewalls out over the flat spot.
  function wheel(shop,cx,cy,cz,{r=.32,rim=.19,w=.19,tyre=1,steer=0,spin=0,paint=0x9a9186,flat=.4,lean=0,lee=false}) {
    const h=w/2,n=20,ground=p=>{
      const c=Math.cos(steer),s=Math.sin(steer),X=p[0]*Math.cos(spin)-p[1]*Math.sin(spin),Y=p[0]*Math.sin(spin)+p[1]*Math.cos(spin);
      let y=cy+Y,k=0,Z=p[2]+lean*Y;
      if(y<.006){k=Math.min(.09,.006-y);y=.006}
      const bulge=k*flat*Math.sign(Z)*Math.min(1,Math.abs(Z)/h);
      return [cx+X*(1+k*.9)*c+(Z+bulge)*s,y,cz+(Z+bulge)*c-X*(1+k*.9)*s];
    };
    shop.moved(ground,()=>{
      if(tyre){
        const o={c:0x8a8580,scale:0,part:'rubber'};
        // The housing hides the top of the inner wall. On the sunny side that
        // wall is what casts the tyre's shadow, so only the lee side can drop it.
        const gap=lee?(i,j)=>Math.sin((j+.5)*tau/n+spin)>.55:null;
        shop.lathe([0,0,0],'z',[[rim+.004,-h*.86],[rim+.055,-h],[r-.035,-h*.97],[r-.008,-h*.8]],n,{...o,cell:'sidewall',gap});
        shop.lathe([0,0,0],'z',[[r-.008,-h*.8],[r,-h*.55],[r,h*.55],[r-.008,h*.8]],n,{...o,cell:'tread'});
        shop.lathe([0,0,0],'z',[[r-.008,h*.8],[r-.035,h*.97],[rim+.055,h],[rim+.004,h*.86]],n,{...o,cell:'sidewall'});
      }
      const o={c:paint,part:'rim'};
      const barrel=[[rim-.02,h*.1],[rim-.02,-h*.6],[rim+.012,-h*.9]];
      if(!tyre)barrel.push([rim+.012,-h*.78],[rim-.03,-h*.4],[rim-.03,h*.4],[rim+.012,h*.8]);
      shop.lathe([0,0,0],'z',barrel,tyre?12:n,{...o,c:0x6b625a});
      shop.lathe([0,0,0],'z',[[rim+.012,h*.8],[rim+.012,h*.9],[rim-.003,h*.92],[rim-.014,h*.74],[rim-.02,h*.38]],n,o);
      shop.lathe([0,0,0],'z',[[rim-.02,h*.38],[rim-.042,h*.2],[rim*.66,h*.4],[rim*.5,h*.47],[rim*.36,h*.36]],n,{...o,scale:0,cell:'disc'});
      shop.lathe([0,0,0],'z',[[rim*.36,h*.36],[rim*.31,h*.62],[rim*.2,h*.72],[0,h*.73]],10,{...o,c:0x776c60});
    });
  }
  // Open wheel housing: turned lip, liner and the inner wall behind it.
  function arch(shop,ax,ay,R,surface,o,low=.24) {
    const deep=.5,edge=along(pi+.22,-.22,14),T=edge.filter((_,i)=>i%2===0);
    const ring=(r,z,t=T)=>t.map(t=>{const X=ax+r*Math.cos(t),Y=Math.max(low,ay+r*Math.sin(t));return [X,Y,typeof z==='number'?z:surface(X,Y)+z(0)]});
    shop.skin([ring(R-.013,()=>-.052,edge),ring(R-.013,()=>.004,edge),ring(R+.004,()=>.007,edge),ring(R+.017,()=>.002,edge)],{...o,part:'lip'});
    shop.skin([ring(R+.035,deep),ring(R+.012,()=>-.05)],{c:0x57504a,part:'well',thick:.012,back:{c:0x57504a,part:'in'}});
    shop.skin([T.map(()=>[ax,ay,deep]),ring(R+.035,deep)],{c:0x4a433d,part:'well',thick:.012,back:{c:0x57504a,part:'in'}});
  }
  // Fragment holes laid over the near flank. They pass through the same dents.
  function strikes(shop,flat,clear,groups,start) {
    const old=seed;seed=start;
    shop.glassy(()=>{
      for(const [x,y,w,h,count] of groups)for(let i=0;i<count;i++){
        const a=rng()*tau,t=rng()**.7,r=rand(.013,.036),X=x+Math.cos(a)*t*w,Y=y+Math.sin(a)*t*h;
        if(!clear(X,Y)||Y<.3||Y>.93)continue;
        const q=(u,v)=>[X+u*r,Y+v*r,flat(X+u*r,Y+v*r)+.0045];
        shop.plate(q(-1,-1),q(1,-1),q(1,1),q(-1,1),{cell:'hole',part:'hole',full:true});
      }
    });
    seed=old;
  }
  const ring=(c,r,n,a=0,b=0,squash=1)=>Array.from({length:n+1},(_,i)=>{
    // Tilted hoop: a leans it back, b wobbles it out of plane.
    const t=(i%n)/n*tau,u=r*Math.cos(t),v=r*squash*Math.sin(t);
    return [c[0]+v*Math.sin(a)+b*Math.sin(t*3),c[1]+v*Math.cos(a),c[2]+u];
  });
  // Burnt-out saloon. The front tyres are gone and it has settled on its rims,
  // the bonnet has folded back and the cabin is down to seat frames.
  function saloon(x,z) {
    const front=1.4,back=-1.3,R=.365,hub=.3;
    const belt=spline([[-2.3,.872],[-2,.915],[-1.55,.945],[-.6,.956],[.4,.95],[1.06,.937],[1.6,.9],[2,.85],[2.2,.8]]);
    const wide=spline([[-2.27,.68],[-2.23,.75],[-2.1,.825],[-1.8,.868],[-1.1,.896],[0,.906],[1.1,.896],[1.75,.872],[2.02,.835],[2.13,.785],[2.19,.71]]);
    const sect=spline([[.16,.93],[.24,.972],[.36,.993],[.55,1],[.7,.996],[.76,.99],[.85,.968],[.92,.947],[.97,.925]]);
    const crease=X=>belt(X)-.155;
    const flat=(X,Y)=>wide(X)*sect(Y)+.009-.013*ramp(-.012,.012,Y-crease(X))+.006*ramp(.05,0,Math.abs(Y-.33));
    const rail=(X,Y)=>{const t=Math.min(1,Math.max(0,(Y-.94)/.55));return lerp(wide(X)*.93-.012,.69,t)+.022*Math.sin(pi*t)};
    const crown=(X,k)=>1.566-.062*k*k-.035*k**8-.11*Math.max(0,X-.2)**2-.09*Math.max(0,-.7-X)**2;
    const nose=Z=>2.19+.055*(1-(Z/.72)**2),stern=Z=>-2.235-.05*(1-(Z/.72)**2);
    const oxide=[1.08,.96,.88],scale=[1.02,1.12,1.18],burnt=[.3,.35,.42],black=[.05,.07,.09],dust=[1.7,2.6,2.9];
    const bare=[.5,.5,.5];
    const wear=(p,n,base,o)=>{
      if(o.part==='hole')return bare;
      const X=p[0],Y=p[1],Z=p[2],f=mottle(X*1.7+7,Y*2.1,Z*1.7),g=mottle(X*6.5,Y*6.5+3,Z*6.5),h=mottle(X*3.1+20,Y*1.3,Z*3.1+9);
      const cabin=ramp(-1.75,-1.35,X)*ramp(1.25,.95,X),bay=Math.exp(-((X-1.62)**2*3+(Y-.72)**2*7+Z*Z*.4));
      // Flame came out over the sills and through the bonnet gap. The lower
      // doors kept a skin of burnt paint, and the roof scaled to pale oxide.
      const inside=o.inner||o.part==='in'||o.part==='well',skinned=o.part==='panel'&&!o.inner;
      let soot=cabin*ramp(.70,.97,Y+.22*(g-.5))*ramp(1.62,1.3,Y)*lerp(.45,1.15,f)+.85*Math.exp(-((X-front)**2*5+(Y-.45)**2*8))*lerp(.4,1.2,h);
      soot+=ramp(.56,.8,h*.7+g*.3)*.42+bay*.55*ramp(.3,.6,g)+.5*ramp(-1.9,-2.3,X)*ramp(.5,.7,f);
      if(!skinned)soot=soot*.2+(o.part==='rubber'?.4:.1);
      soot=Math.min(.97,soot);
      const old=skinned?ramp(.74,.42,Y+.4*(f-.5))*ramp(.3,.6,h):0;
      let k=lerp(.8,1.2,.4*f+.6*g)*lerp(.62,1,ramp(.08,.4,Y))*(n[1]<-.35?.6:1);
      if(inside)k*=bay>.3?1.35:.9;
      if(o.rim)k*=.7;
      const pale=ramp(.44,.58,h*.4+f*.4+g*.2)*lerp(.45,1,ramp(.6,1.4,Y+.35*Math.max(0,n[1])));
      const up=o.inner?0:ramp(.55,.98,n[1])*lerp(.1,.72,g*.5+f*.5)*(1-.4*soot);
      for(let i=0;i<3;i++){
        const v=base[i],q=v*lerp(lerp(oxide[i],scale[i],pale),burnt[i],old*.85)*k;
        ink[i]=lerp(lerp(q,black[i]*Math.min(1,v+.2),soot),dust[i]*.75,up*.6);
      }
      ink[3]=skinned?soot*(1-up):0;
      return ink;
    };
    const shop=bodyshop(x,z,0,{wear,
      dents:[[2.25,.62,.78,.62,-.13,.03,-.11],[2.3,.5,-.25,.42,-.075,0,0],[1.72,.72,.95,.26,0,.01,-.045],[1.05,.6,.95,.22,0,0,-.03],[-.32,1.55,.12,.66,.01,-.075,0],[-.7,.66,.93,.34,0,.01,-.062],
        [.42,.52,.93,.3,0,0,-.04],[.35,.6,-.93,.5,0,0,.085],[-2.3,.75,-.55,.5,.1,.015,.05],[-1.95,.96,.2,.4,0,-.045,0]],
      lie(X,Y,Z){
        return [X+.006*Math.sin(Y*13+Z*9),Y-.098*(X+1.3)/2.7+.01*Z+.005*Math.sin(X*11+Z*8),Z+.005*Math.sin(X*9.3+Y*12)+.007*Math.sin(X*5.1+Y*4)*Math.sin(Y*7.7-X*2.3)];
      }});
    const {skin,sweep,lathe,pod,plate,slab,mirrored,moved,glassy,only}=shop;
    const wire=(path,o={})=>sweep(path,.012,.012,{sides:3,c:0xb8a695,part:'in',...o});
    const side=(xs,lo,hi,o={},roll=0)=>{
      const rows=[0,.3,.62,1,-.014,-.06,-.155].map((t,i)=>xs.map(X=>{
        const c=Math.max(lo(X)+.01,crease(X)-.012),e=hi(X),Y=i<4?lerp(lo(X),c,t):lerp(c,e,[.17,.55,1][i-4]);return [X,Y,flat(X,Y)];
      }));
      if(roll)for(const [y,d] of [[.013,.016],[.016,.016+roll]])rows.push(xs.map(X=>[X,hi(X)+y,flat(X,hi(X))-d]));
      skin(rows,{thick:.02,rise:true,...o});
    };
    
    const over=(ax,r,sill)=>X=>Math.abs(X-ax)<r?Math.max(sill,hub+Math.sqrt(r*r-(X-ax)**2)):sill;
    mirrored(s=>{
      side([.948,.99,front-R-.012,...arc(front,R,12),front+R+.012,1.86,1.96,2.05,2.12,2.17,2.19],
        X=>X>front+R?.27:over(front,R,.235)(X),belt,{part:'panel'},.052);
      arch(shop,front,hub,R,flat,{part:'panel'});
      // Rear quarter, with the dogleg that follows the housing to the sill.
      side([-2.27,-2.24,-2.19,-2.1,-1.98,-1.84,-1.7,back-R-.012,...arc(back,R,12).filter(X=>X<-1.05),-1.045],
        X=>X<back-R?.29:over(back,R,.235)(X),belt,{part:'panel'},.05);
      const T=along(.92,-.18,7),bow=r=>T.map(t=>{const X=back+r*Math.cos(t),Y=hub+r*Math.sin(t);return [X,Y,flat(X,Y)]});
      skin([bow(R),bow(R+.046)],{part:'panel',thick:.02});
      arch(shop,back,hub,R,flat,{part:'panel'});
      // Sills and the jambs behind the shut lines.
      const X=along(-.9,1.03,6);
      skin([X.map(v=>[v,.182,.7]),X.map(v=>[v,.18,flat(v,.2)-.045]),X.map(v=>[v,.197,flat(v,.2)-.008]),X.map(v=>[v,.232,flat(v,.232)-.004]),X.map(v=>[v,.245,flat(v,.24)-.05]),X.map(v=>[v,.25,.66])],{part:'panel'});
      sweep([[-.225,.22,.83],[-.225,.6,.845],[-.225,.95,.805],[-.215,1.2,rail(0,1.2)-.025],[-.2,1.49,.672]],.06,.085,{sides:4,up:[1,0,0],c:0xa89d92,part:'in'});
      sweep([[.97,.22,.83],[.985,.6,.84],[1.0,.93,.8]],.06,.05,{sides:4,up:[1,0,0],c:0xa89d92,part:'in'});
      // Windscreen pillar runs on into the cant rail and the rain gutter.
      const post=[[1.13,.935],[.98,1.1],[.82,1.29],[.675,1.452],[.56,1.502],[.2,1.518],[-.35,1.52],[-.85,1.508],[-1.17,1.478]];
      sweep(post.map(([a,b])=>[a,b,rail(a,b)-.012]),.04,.058,{sides:4,taper:t=>1.12-.2*t,part:'panel'});
      sweep(post.slice(3).map(([a,b])=>[a,b-.022,rail(a,b)+.021]),.012,.014,{sides:4,part:'panel'});
      const lead=spline([[.94,-1.035],[1.2,-1.0],[1.42,-.93],[1.5,-.88]]),trail=spline([[.94,-1.68],[1.13,-1.52],[1.36,-1.32],[1.5,-1.19]]);
      skin([.94,1.05,1.18,1.31,1.42,1.5].map(Y=>[1,.75,.5,.25,.08,0].map(t=>{
        const V=lerp(lead(Y),trail(Y),t);return [V,Y,rail(V,Y)-.07*t**5];
      })),{thick:.035,part:'panel'});
    });
    // Doors keep their pressed frames. The nearest hangs open on one hinge and
    // the far rear door has been torn away.
    const doorX=(a,b,n)=>along(a,b,n);
    function door(a,b,o,frame,bar) {
      side(doorX(a,b,8),o.lo,X=>belt(X)-.002,{part:'panel',thick:.075,back:{c:0x7d7066,part:'in'},edge:0xa3968b,gap:o.gap},0);
      sweep(frame.map(([X,Y])=>[X,Y,rail(X,Y)-.002]),.022,.032,{sides:4,part:'panel'});
      if(bar)sweep(bar.map(([X,Y])=>[X,Y,rail(X,Y)-.008]),.016,.02,{sides:4,part:'panel'});
      const h=o.handle;
      pod(h,.845,flat(h,.845)+.012,.15,.028,.026,{n:8,m:3,part:'panel',c:0x8d857c});
      slab(h+.01,.842,flat(h,.84)+.001,.17,.05,.006,{c:0x3b3531});
      // Window winder, pull and the exposed regulator on the trim side.
      wire([[a+.18,.4,.79],[b-.2,.72,.8],[b-.14,.9,.79]],{});wire([[b-.2,.4,.79],[a+.22,.74,.8]],{});
    }
    const wing=()=>door(-.213,.93,{lo:()=>.243,handle:-.07},
      [[.93,.945],[.925,1.135],[.79,1.29],[.655,1.436],[.56,1.474],[.2,1.49],[-.12,1.492],[-.18,1.474],[-.19,1.2],[-.195,.95]],[[.72,.95],[.72,1.36]]);
    const rear=(o={})=>door(-1.032,-.237,{lo:X=>Math.max(.243,over(back,R+.05,.243)(X)),handle:-.83,...o},
      [[-.255,.95],[-.25,1.2],[-.24,1.474],[-.31,1.494],[-.78,1.482],[-.87,1.45],[-.945,1.31],[-.99,1.16],[-1.012,.95]],[[-.8,.95],[-.8,1.475]]);
    only(1,()=>{moved(hinge(.94,.84,.165,-.014),wing);rear()});
    only(-1,wing);
    // Roof pressing, sagged between the bows by the heat.
    const K=[1,.985,.93,.78,.52,.2,-.2,-.52,-.78,-.93,-.985,-1];
    skin([.7,.685,.62,.42,.15,-.15,-.45,-.75,-1.0,-1.15,-1.215,-1.225].map((X,i)=>K.map(k=>{
      const e=i===0||i===11?.03:0;return [X,crown(X,k)-e+.012*Math.sin(X*8+k*5)*(1-k*k),k*.69];
    })),{thick:.018,part:'panel',back:{c:0x5c534c,part:'in'}});
    for(const X of [.25,-.42,-.9])sweep([1,.6,0,-.6,-1].map(k=>[X,crown(X,k)-.052-.02*(1-k*k),k*.66]),.045,.02,{sides:4,part:'in'});
    // Windscreen and backlight apertures.
    const bow=(X,Y,w,d,h)=>along(1,-1,6).map(k=>[X+d*(1-k*k),Y+h*(1-k*k),k*w]);
    sweep(bow(.655,1.478,.66,.05,.028),.05,.035,{sides:6,part:'panel'});
    sweep(bow(-1.205,1.468,.66,-.05,.03),.05,.035,{sides:6,part:'panel'});
    const deck=(X,w,y)=>along(1,-1,8).map(k=>[X(k),y(k),k*w]);
    skin([deck(k=>1.2+.05*(1-k*k),.79,k=>.945+.022*(1-k*k)),deck(k=>1.13+.05*(1-k*k),.785,k=>.952+.026*(1-k*k)),deck(k=>1.09+.05*(1-k*k),.78,k=>.968+.022*(1-k*k)),deck(k=>1.03+.05*(1-k*k),.77,k=>.94+.02*(1-k*k))],{thick:.015,part:'panel'});
    skin([deck(k=>-1.6-.05*(1-k*k),.72,k=>.95+.02*(1-k*k)),deck(k=>-1.655-.05*(1-k*k),.735,k=>.966+.022*(1-k*k)),deck(k=>-1.71-.04*(1-k*k),.738,k=>.95+.024*(1-k*k)),deck(k=>-1.73-.04*(1-k*k),.735,k=>.92+.02*(1-k*k))],{thick:.015,part:'panel'});
    // Boot lid, sprung from its catch. One pressing runs over the tail.
    moved(tip(-1.75,.95,-.055),()=>{
      const L=[[-1.752,.945,.728],[-1.76,.957,.728],[-1.88,.952,.727],[-2.02,.942,.72],[-2.13,.928,.705],[-2.2,.912,.69],[-2.236,.882,.62],[-2.248,.84,.535],[-2.238,.79,.53],[-2.25,.76,.53],[-2.246,.68,.53],[-2.236,.615,.53],[-2.215,.605,.53]];
      skin(L.map(([X,Y,w],i)=>K.map(k=>[X-(i>4?.045:.01)*(1-k*k),Y+.022*(1-k*k)*(i<6?1:.3),k*w])),{thick:.02,part:'panel'});
    });
    // Tail: empty lamp housings, valance with a plate recess, bent bumper.
    const tail=(rows,a,b,n,o)=>skin(rows.map(([Y,d])=>along(a,b,n).map(Z=>[stern(Z)+d,Y,Z])),{part:'panel',...o});
    tail([[.27,.05],[.36,.02],[.5,0],[.595,0],[.605,.03]],-.71,.71,12,{thick:.015});
    mirrored(s=>{
      tail([[.855,.012],[.89,.015],[.905,.03],[.91,.09]],.55,.71,3,{});
      well(-1,stern(.63)+.012,.545,.7,.625,.855,.075,s);
      if(s<0)skin([.63,.74,.85].map(Y=>along(.55,.695,2).map(Z=>[stern(Z)+.004,Y,Z])),{cell:'tail',c:0x8f7d74,gap:(i,j)=>i===1&&j===0});
      else lathe([stern(.63)+.05,.75,.62],'x',[[.045,.02],[.045,0],[.03,0]],8,{flip:true,part:'in'});
    });
    function well(dir,X,a,b,lo,hi,d,s) {
      // Tapered housing behind a missing lamp.
      const p=(z,y,i)=>[X-dir*d*i,lerp(y,(lo+hi)/2,i*.2),lerp(z,(a+b)/2,i*.2)],o={part:'in',c:0x9b8f84,flip:dir<0};
      const A=[p(b,lo,0),p(a,lo,0),p(a,hi,0),p(b,hi,0)],B=[p(b,lo,1),p(a,lo,1),p(a,hi,1),p(b,hi,1)];
      plate(B[0],B[1],B[2],B[3],o);
      for(let i=0;i<4;i++)plate(A[i],A[(i+1)%4],B[(i+1)%4],B[i],o);
    }
    const plan=(X,n,pts)=>[...pts.map(([a,b])=>[a,b]),...along(.62,-.62,n).map(Z=>[X(Z),Z]),...pts.slice().reverse().map(([a,b])=>[a,-b])];
    sweep(plan(Z=>stern(Z)-.055,6,[[-1.93,.868],[-2.13,.862],[-2.24,.8],[-2.288,.71]]).map(([X,Z])=>[X,.455-.05*ramp(.2,-.8,Z),Z]),.05,.12,{sides:8,square:.5,caps:1,part:'panel',c:0xd0c6ba});
    slab(stern(0)-.012,.53,.05,.012,.115,.4,{cell:'plate',c:0x8f8478,pitch:.05,part:'panel'});
    // Nose: crossmember, lamp pots, the surviving grille bars and radiator.
    const face=(rows,a,b,n,o)=>skin(rows.map(([Y,d])=>along(a,b,n).map(Z=>[nose(Z)+d,Y,Z])),{part:'panel',...o});
    face([[.24,-.07],[.33,-.035],[.41,-.014],[.488,0],[.524,0],[.536,-.03]],.71,-.71,12,{thick:.015});
    face([[.772,-.03],[.782,0],[.803,-.004],[.812,-.022],[.812,-.1]],.71,-.71,12,{thick:.012});
    mirrored(s=>{
      face([[.528,-.004],[.782,-.004]],.71,.69,1,{});face([[.528,-.004],[.782,-.004]],.435,.402,1,{});
      const X=nose(.56)-.018,c=[X,.655,.562];
      well(1,X,.435,.695,.53,.78,.085,s);
      lathe(c,'x',[[.118,-.05],[.118,.01],[.111,.02],[.1,.018],[.096,0]],16,{part:'panel',c:0xe6dccf});
      if(s>0)lathe(c,'x',[[.097,.006],[.08,-.036],[.046,-.06],[0,-.068]],16,{part:'in',c:0xece4d8});
      else lathe(c,'x',[[.097,.006],[.092,-.07],[0,-.075]],16,{part:'in',c:0x3a332e});
      wire([[c[0]-.05,c[1],c[2]],[c[0]+.03,c[1]-.03,c[2]+.02],[c[0]+.045,c[1]-.13,c[2]+.03]],{});
      // Empty sidelight pocket at the end of the wing.
      skin([.63,.7].map(Y=>[2.05,2.12].map(X=>[X,Y,flat(X,Y)+.007])),{part:'panel',thick:.02,c:0x857a70,edge:0xb0a699});
    });
    for(let j=0;j<8;j++){
      const Y=.553+j*.0288;
      for(const s of [1,-1]){
        if(s>0&&j===4||s<0&&(j===1||j===6))continue;
        const droop=s<0&&j===2?.06:s>0&&j===5?.032:0;
        sweep(along(.4,.012,4).map((Z,i)=>[nose(Z)-.012+(droop?.03*Math.sin(i):0),Y-droop*i/4,Z*s]),.026,.0105,{sides:4,part:'panel',c:0xe0d6c8});
      }
    }
    sweep([[nose(0)-.004,.535,0],[nose(0)-.004,.778,0]],.026,.022,{sides:4,up:[0,0,1],part:'panel'});
    sweep([[2.0,.36,.42],[2.0,.8,.42],[2.005,.812,.36],[2.005,.812,-.36],[2.0,.8,-.42],[2.0,.36,-.42]],.03,.03,{sides:4,part:'in'});
    skin([.4,.58,.77].map(Y=>along(.39,-.39,4).map((Z,i)=>[2.04+.02*Math.sin(i*2+Y*9),Y,Z])),{cell:'fins',thick:.05,c:0xc0b2a4,back:{c:0x8d8176},part:'in'});
    sweep(along(.8,-.8,8).map(Z=>[2.07-.03*Math.cos(Z*2),.815+.02*Math.sin(Z*4+1),Z]),.05,.03,{sides:6,part:'panel'});
    // The bumper has let go on the right and rests its corner on the road.
    sweep(plan(Z=>nose(Z)+.055,8,[[1.9,.888],[2.06,.886],[2.17,.845],[2.232,.76]]).map(([X,Z])=>{
      const t=ramp(-.45,.9,Z);return [X+.02*t+.012*Math.sin(Z*9),.45-.2*t,Z+.03*t];
    }),.046,.125,{sides:8,square:.45,caps:1,part:'panel',c:0xd9cfc2});
    for(const Z of [.42,-.42])sweep([[2.02,.4,Z],[2.2,.43,Z]],.05,.05,{sides:4,part:'in'});
    // Bonnet: folded across the middle and pushed back against its hinges.
    const L=[1.075,1.07,1.045,.97,.86,.74,.63,.545,.49,.44,.36,.24,.12,0];
    skin(L.map((d,i)=>K.map(k=>{
      const fold=.45+.05*k,a=.46+.05*k,b=-.1-.14*ramp(.1,-1,k),q=Math.min(d,fold),r=Math.max(0,d-fold);
      const w=lerp(.772,.7,d/1.07),s=ramp(.35,1,d);
      const crush=.016*Math.sin(k*9+d*14)*Math.exp(-((d-.5)**2)*26)+.01*Math.sin(k*4-d*17)*s;
      const X=1.115+.045*(1-k*k)+q*Math.cos(a)+r*Math.cos(b)-.05*k*s-.13*s*s,Y=.963+q*Math.sin(a)+r*Math.sin(b);
      return [X,Y+.03*(1-k*k)+crush-(i===0?.042:i===1?.016:0)+.012*(Math.abs(k)>.45&&Math.abs(k)<.6&&d>.1?1:0),k*w];
    })),{thick:.02,part:'panel',back:{c:0x6f645b,part:'in'}});
    // Engine bay.
    mirrored(()=>{
      skin([[.36,.5],[.6,.55],[.8,.62],[.845,.74]].map(([Y,Z])=>[2.03,1.8,1.6,1.4,1.2,1.05].map(X=>[X,Y-.03*(X-1.4),Z+(Y<.7?.06*Math.sin((X-1.05)*3):0)])),{thick:.012,part:'in'});
      lathe([1.4,.72,.57],'y',[[.125,-.16],[.12,.05],[.1,.085],[.05,.09],[.045,.12],[0,.122]],10,{part:'in'});
    });
    skin([.24,.5,.72,.94].map(Y=>along(.78,-.78,6).map((Z,i)=>[1.07+(Y<.5?.06:0)+.012*Math.sin(i*3+Y*9),Y,Z])),{thick:.015,part:'in'});
    slab(1.56,.5,0,.56,.36,.27,{cell:'engine',part:'in',c:0xb9a894,scale:0});
    slab(1.54,.715,.0,.52,.09,.23,{cell:'engine',part:'in',c:0xc4b4a0});
    pod(1.54,.79,.0,.5,.085,.17,{round:.3,n:12,m:5,part:'in',c:0xe2cfba});
    for(let i=0;i<4;i++){
      const X=1.37+i*.115;
      sweep([[X,.7,.11],[X,.74,.2],[X+.01,.69,.29],[X+.015,.6,.33]],.042,.042,{sides:6,part:'in',c:0xa79a8d});
      sweep([[X,.68,-.11],[X,.66,-.2],[X-.01,.55,-.24]],.045,.045,{sides:6,part:'in',c:0xd49c78});
      wire([[X,.82,0],[X+.03,.87,-.06],[X+.08,.84,-.2],[1.62,.66,-.31]],{});
    }
    sweep([[1.36,.56,-.24],[1.55,.55,-.25],[1.74,.53,-.24],[1.8,.36,-.25],[1.5,.26,-.26]],.06,.06,{sides:6,part:'in',c:0xb98a6a});
    // Air cleaner, thrown off its studs.
    moved(tip(1.52,.86,.16),()=>{
      lathe([1.52,.84,.16],'y',[[.155,0],[.155,.055],[.148,.066],[.05,.06],[.04,.075],[.012,.076],[.01,.1],[0,.1]],16,{part:'in',c:0xe6d3bd});
      sweep([[1.62,.865,.16],[1.76,.862,.18],[1.88,.85,.23]],.075,.05,{sides:6,part:'in'});
    });
    lathe([1.94,.58,0],'x',[[.19,0],[.19,.012],[.05,.014],[.045,.04],[0,.04]],12,{part:'in',gap:(i,j)=>i===1&&j%3>0});
    sweep([[1.8,.74,.05],[1.9,.78,.09],[1.98,.76,.2],[2.0,.72,.22]],.05,.05,{sides:6,part:'in',c:0x655c55});
    pod(1.86,.62,-.47,.25,.17,.17,{round:.25,part:'in',c:0x94897f});
    lathe([1.11,.78,-.4],'x',[[.115,0],[.12,.05],[.085,.09],[.03,.1],[.03,.21],[0,.21]],10,{part:'in'});
    pod(1.9,.66,.5,.16,.2,.14,{round:.3,part:'in',c:0x7d7269});
    for(const [a,b,c] of [[[1.1,.86,.3],[1.4,.93,.42],[1.85,.72,.52]],[[1.12,.84,-.2],[1.35,.95,-.3],[1.82,.72,-.45]],[[1.86,.71,-.42],[1.98,.88,-.2],[1.95,.84,.3]],[[1.12,.8,.1],[1.25,.9,.0],[1.4,.84,-.04]]])
      wire([a,a.map((v,i)=>(v+b[i])/2+.015),b,b.map((v,i)=>(v+c[i])/2),c],{c:0x5f554d});
    // Bare cabin: ribbed floor, dash frame, wheel rim, springs and frames.
    const F=[.8,.62,.4,.17,.12,-.12,-.17,-.4,-.62,-.8];
    skin([1.08,.8,.4,0,-.4,-.75,-.92,-1.1,-1.3].map((X,i)=>F.map(Z=>[X,(i===0?.42:i>5?.3+.05*(i-5):.252)+(Math.abs(Z)<.14&&X>-1?.13:0)+.008*Math.sin(X*19)*Math.cos(Z*17),Z])),{thick:.03,part:'in',back:{c:0x3a332d,part:'well'}});
    skin([[1.05,.7],[.86,.68],[.73,.75],[.7,.86],[.78,.935],[.92,.95],[1.1,.955]].map(([X,Y])=>along(-.76,.76,8).map((Z,i)=>[X+.015*Math.sin(i*2.1),Y-.03*Math.exp(-((Z-.2)**2)*8),Z])),{part:'in',thick:.012,gap:(i,j)=>i===2&&(j===2||j===4||j===5)});
    const S=[.62,.87,-.36];
    sweep(ring(S,.185,16,.42,.004),.022,.022,{sides:5,closed:true,part:'in',up:[1,0,0],c:0x8a7f75});
    sweep([[S[0]+.01,S[1]-.01,S[2]-.18],[S[0]+.03,S[1]-.03,S[2]],[S[0]+.01,S[1]-.01,S[2]+.18]],.02,.012,{sides:4,part:'in'});
    sweep([[S[0]+.03,S[1]-.02,S[2]],[.85,.74,-.36],[1.06,.55,-.36]],.045,.045,{sides:6,part:'in'});
    sweep([[.35,.33,0],[.3,.55,.01],[.27,.66,.02]],.02,.02,{sides:5,part:'in'});
    function seat(X,Z,lean,w=.44) {
      const c=Math.cos(lean),t=Math.sin(lean),P=(u,v,d=0)=>[X-.22-t*v+d*c,.52+c*v+d*t,Z+u*w];
      const o={sides:5,part:'in',c:0xb5a08c};
      sweep([P(-.5,0),P(-.5,.42),P(-.4,.54),P(-.18,.58),P(.18,.58),P(.4,.54),P(.5,.42),P(.5,0)],.026,.026,o);
      sweep([[X-.24,.5,Z-w/2],[X+.2,.53,Z-w/2],[X+.26,.51,Z-w*.4],[X+.26,.51,Z+w*.4],[X+.2,.53,Z+w/2],[X-.24,.5,Z+w/2],[X-.24,.5,Z-w/2]],.026,.026,{...o,closed:true});
      for(const s of [-1,1]){sweep([[X-.2,.29,Z+s*w*.42],[X+.2,.3,Z+s*w*.42]],.03,.02,o);sweep([[X+.18,.3,Z+s*w*.42],[X+.17,.52,Z+s*w*.46]],.018,.018,{...o,sides:4})}
      for(let i=0;i<5;i++){
        const v=.07+i*.1;
        wire(Array.from({length:9},(_,j)=>P(j/8-.5,v+(j%2?.022:-.022),.012*Math.sin(j+i))),{});
        if(i<4)wire(Array.from({length:7},(_,j)=>[X-.17+i*.115,.515-.02*Math.sin(j/6*pi)+(j%2?.008:-.008),Z+(j/6-.5)*w]),{});
      }
      sweep([P(-.13,.57),P(-.13,.7),P(.13,.7),P(.13,.57)],.014,.014,{...o,sides:4});
    }
    seat(.2,-.38,.2);seat(.12,.39,.42);
    // Rear bench springs and the bulkhead behind them.
    skin([.34,.56,.78,.95].map(Y=>along(-.7,.7,6).map((Z,i)=>[-1.2-(Y-.34)*.36+.02*Math.sin(i*3+Y*11),Y,Z])),{part:'in',thick:.015});
    skin([[-1.4,.95],[-1.62,.955]].map(([X,Y])=>along(.7,-.7,4).map(Z=>[X,Y-.02*Math.cos(Z*2),Z])),{part:'in'});
    for(let i=0;i<4;i++){
      wire(Array.from({length:15},(_,j)=>[-1.12-i*.04,.56+i*.1+(j%2?.024:-.024),(j/14-.5)*1.26]),{});
      if(i<3)wire(Array.from({length:13},(_,j)=>[-.74-i*.13,.5-.02*Math.sin(j)+(j%2?.01:-.01),(j/12-.5)*1.26]),{});
    }
    sweep([[-1.05,.46,-.64],[-.64,.5,-.64],[-.6,.5,-.58],[-.6,.5,.58],[-.64,.5,.64],[-1.05,.46,.64]],.026,.026,{sides:5,part:'in',c:0xa89583});
    // Running gear that shows below the sills.
    sweep([[1.4,.24,-.28],[.9,.21,-.24],[.2,.2,-.2],[-.7,.2,-.22],[-1.0,.24,-.3]],.05,.05,{sides:6,part:'well',c:0xb08a70});
    pod(-1.75,.27,-.3,.5,.13,.24,{part:'well',c:0xa98468});sweep([[-2,.27,-.36],[-2.3,.25,-.42]],.045,.045,{sides:6,part:'well'});
    pod(-1.85,.34,.28,.5,.2,.5,{part:'well',round:.3});
    sweep([[back,.3,-.72],[back,.3,.72]],.075,.075,{sides:6,part:'well'});pod(back,.3,0,.24,.24,.26,{part:'well'});
    mirrored(()=>{sweep([[front-.05,.27,.2],[front,.27,.7]],.05,.05,{sides:5,part:'well'});slab(front,.3,0,.12,.07,.9,{part:'well'})});
    only(1,()=>skin([.72,.78,.84].map(Y=>[-1.98,-1.9,-1.82].map(X=>[X,Y,flat(X,Y)+.004])),{thick:.008,part:'panel',c:0xc9bfb4}));
    lathe([stern(0)-.024,.735,0],'x',[[0,-.006],[.02,-.004],[.022,.02]],8,{part:'panel',c:0x8d8379});
    strikes(shop,flat,(X,Y)=>Math.abs(X-.94)>.05&&Math.abs(X+.22)>.05&&Math.abs(X+1.04)>.05&&
      Math.hypot(X-front,Y-hub)>R+.05&&Math.hypot(X-back,Y-hub)>R+.09,[[.35,.62,.5,.2,15],[-1.75,.68,.35,.14,7],[1.95,.6,.15,.1,3]],5521);
    // Bare front rims with the steel cords still looped around them.
    only(1,()=>wheel(shop,front,.302,.735,{tyre:0,paint:0xb3845f,steer:.24}));
    only(-1,()=>wheel(shop,front,.302,.735,{tyre:0,paint:0xb3845f,steer:-.24}));
    mirrored(s=>wheel(shop,back,.262,.745,{r:.3,paint:0xa57c5c,spin:s,flat:.8,lee:s<0}));
    mirrored(s=>{
      for(let i=0;i<4;i++)sweep(Array.from({length:17},(_,j)=>{
        const t=(j%16)/16*tau,r=.208+.012*i+.02*Math.sin(t*2+i*1.7);
        return [front+r*Math.cos(t)*(1.02+.04*i),Math.max(.112+.006*i,.3+r*Math.sin(t)-.012*i),.77+.022*i*(Math.sin(t)<-.3?1.3:.4)+.012*Math.sin(t*5+i)];
      }),.006,.006,{sides:3,closed:true,c:0x8d6f5a,part:'panel'});
    });
    shop.settle();
    shop.order();
  }
  // Crew-cab pickup abandoned in the street. Dusty enamel over primer, two
  // soft tyres, a missing rear door and sandbags left in the bed.
  function pickup(x,z) {
    const paint=0x74877f,primer=0x9b8c78;
    const belt=spline([[-1.3,1.0],[-.4,1.006],[.6,1.0],[1.05,.99],[1.5,.968],[2,.93],[2.24,.9]]);
    const wide=spline([[-2.36,.852],[-1.3,.862],[-.6,.874],[.6,.878],[1.5,.866],[2,.85],[2.14,.825],[2.21,.775],[2.24,.72]]);
    const sect=spline([[.27,.94],[.34,.978],[.46,.996],[.62,1],[.78,.997],[.835,1.003],[.87,.982],[.96,.962],[1.02,.94]]);
    const flat=(X,Y)=>wide(X)*sect(Y)+.009*ramp(.8,.842,Y)*ramp(.872,.85,Y);
    const rail=(X,Y)=>{const t=Math.min(1,Math.max(0,(Y-1)/.49));return lerp(wide(X)*.94-.01,.705,t)+.014*Math.sin(pi*t)};
    const crown=(X,k)=>1.552-.045*k*k-.03*k**10-.09*Math.max(0,X-.25)**2-.05*Math.max(0,-.85-X)**2;
    const nose=Z=>2.235+.035*(1-(Z/.74)**2);
    const dust=[.56,.455,.33],oxide=[.17,.08,.045],bare=[.55,.55,.55];
    const wear=(p,n,base,o)=>{
      if(o.part==='hole')return bare;
      const X=p[0],Y=p[1],Z=p[2],f=mottle(X*2.1+31,Y*2.6,Z*2.1),g=mottle(X*7,Y*7+9,Z*7);
      const panel=o.part==='panel'&&!o.inner;
      let k=lerp(.82,1.1,.4*f+.6*g)*(n[1]<-.35?.5:1)*lerp(.62,1,ramp(.08,.5,Y));
      // The blast behind the cab scorched the bed side and licked up the roof.
      const lean=X+1.33+.25*Math.max(0,Y-.6);
      let soot=Z>0?ramp(.05,.95,Math.exp(-(lean**2*4.2+(Y-.74)**2*2.1))*lerp(.55,1.45,g*.55+f*.45))*ramp(.2,.75,Z):0;
      soot+=.55*Math.exp(-((X-2.12)**2*12+(Y-.95)**2*18+(Z+.55)**2*7));
      if(o.inner||o.part==='in'){k*=.8;soot=soot*.6+.08}
      if(o.part==='well'){k*=.5;soot+=.15}
      if(o.rim)k*=.6;
      soot=Math.min(.985,soot);
      const low=ramp(.7,.33,Y)*lerp(.3,.95,f)*(o.part==='in'?.4:.6);
      const up=o.inner?.1:ramp(.45,.97,n[1])*lerp(.2,.85,ramp(.25,.7,g*.45+f*.55))*(o.part==='sack'?.3:.8);
      const rust=panel?ramp(.66,.78,mottle(X*4.3,Y*4.3+50,Z*4.3)*.62+g*.28+.17*ramp(.5,.32,Y)+.04*ramp(.4,.9,n[1])):0;
      const dusty=Math.min(.88,Math.max(low,up)+.12*f);
      const lum=o.cell==='paint'?1:1.7;
      const film=dusty*(o.part==='glass'?.5:.75);
      for(let i=0;i<3;i++)ink[i]=lerp(lerp(lerp(base[i],oxide[i],rust*.7),dust[i]*lum*.8,film),.012,soot)*k;
      ink[3]=panel?soot:0;
      return ink;
    };
    const shop=bodyshop(x,z,1,{wear,
      dents:[[2.28,.8,-.72,.6,-.12,-.035,.09],[.3,.72,.95,.3,0,0,-.045],[-1.45,.75,.95,.42,.02,0,-.075],[-.3,1.56,-.35,.46,0,-.045,0],
        [1.75,1.03,.3,.42,0,-.05,0],[-2.1,.7,.95,.3,.02,0,-.045]],
      lie(X,Y,Z){return [X,Y-.018*Z+.004*(X>0?1:-1)*Z+.0015*Math.sin(X*9+Z*7),Z+.0025*Math.sin(X*7.3+Y*9)]}});
    const {skin,sweep,lathe,pod,plate,slab,mirrored,moved,glassy,only}=shop;
    const enamel={cell:'paint',c:paint,part:'panel',edge:0x6d7069,back:{c:0x6f7a74,cell:'paint',part:'in'}};
    const side=(xs,lo,hi,o={},roll=0)=>{
      // Three rows follow the pressed shoulder. The rest share the panel below.
      const rows=[0,.36,.7,.815,.842,.866,1].map((t,i)=>xs.map(X=>{
        const a=lo(X),Y=i<3?lerp(a,.815,t):i<6?t:hi(X);return [X,Y,flat(X,Y)];
      }));
      if(roll)for(const [y,d] of [[.012,.012],[.016,.012+roll]])rows.push(xs.map(X=>[X,hi(X)+y,flat(X,hi(X))-d]));
      skin(rows,{...enamel,thick:.02,rise:true,...o});
    };
    const front=1.42,back=-1.74,R=.395,hub=.335,black={cell:'rubber',c:0x55514b,part:'trim'};
    const over=(ax,r,sill)=>X=>Math.abs(X-ax)<r?Math.max(sill,hub+Math.sqrt(r*r-(X-ax)**2)):sill;
    mirrored(s=>{
      side([.948,front-R-.012,...arc(front,R,12),front+R+.012,1.9,2,2.08,2.15,2.2,2.235],
        X=>X>front+R?.36:over(front,R,.315)(X),belt,{},.055);
      arch(shop,front,hub,R,flat,enamel,.33);
      const X=along(-1.27,1.0,7);
      skin([X.map(v=>[v,.27,.68]),X.map(v=>[v,.268,flat(v,.28)-.04]),X.map(v=>[v,.285,flat(v,.28)-.004]),X.map(v=>[v,.312,flat(v,.31)-.004]),X.map(v=>[v,.328,flat(v,.31)-.045]),X.map(v=>[v,.34,.62])],enamel);
      sweep([[-.145,.31,.81],[-.145,.62,.82],[-.145,1.0,.795],[-.14,1.22,rail(0,1.22)-.024],[-.13,1.5,.685]],.06,.09,{...enamel,sides:4,up:[1,0,0]});
      sweep([[.975,.31,.81],[.985,.62,.82],[1.0,.98,.79]],.06,.05,{...enamel,sides:4,up:[1,0,0],part:'in'});
      const post=[[1.12,.992],[1.0,1.13],[.87,1.29],[.76,1.42],[.64,1.492],[.3,1.51],[-.3,1.514],[-.9,1.506],[-1.2,1.482]];
      sweep(post.map(([a,b])=>[a,b,rail(a,b)-.012]),.042,.06,{...enamel,sides:4,taper:t=>1.1-.15*t});
      sweep(post.slice(3).map(([a,b])=>[a,b-.022,rail(a,b)+.021]),.013,.014,{...enamel,sides:4});
      // Cab corner: a narrow panel behind the door runs up into the roof.
      const Y=[.315,.46,.64,.82,.93,1.0,1.12,1.26,1.4,1.49];
      const f=spline([[.31,-1.012],[1.0,-1.012],[1.3,-1.02],[1.5,-1.06]]);
      skin(Y.map(v=>[1,.8,.6,.3,0].map(t=>{
        const V=lerp(f(v),-1.262,t),w=v<=1?flat(V,v):rail(V,v);return [V,v,w-(t>.7?.045*((t-.7)/.3)**2:0)];
      })),{...enamel,thick:.03,...(s>0?{tear:[[3,2,.03],[2,2,.02]]}:{})});
    });
    const pane=(P,n,m,o={})=>glassy(()=>{
      // Bilinear sheet from four corners, seen from either face.
      for(const flip of [false,true])skin(along(0,1,m).map(v=>along(0,1,n).map(u=>{
        const q=[0,1,2].map(i=>lerp(lerp(P[0][i],P[1][i],u),lerp(P[3][i],P[2][i],u),v));
        return o.shape?o.shape(q,u,v):q;
      })),{cell:'glass',c:o.c??0xbfc6bb,part:'glass',flip,gap:o.gap,scale:0});
    });
    // Tempered side glass breaks away to a low, uneven fringe in the channel.
    const shards=(a,b,y,depth,n,o=1)=>glassy(()=>{
      const old=seed;seed=(a*7919+b*104729+n*31|0)>>>0;
      let u=a,h=depth*rand(.3,1);
      for(let i=1;i<=n;i++){
        const v=lerp(a,b,(i+rand(-.3,.3)*(i<n))/n),k=depth*rng()**1.7;
        const p=(X,e)=>[X,y+e*o,rail(X,y+e*o)-.012],A=p(u,-.01),B=p(v,-.01),C=p(v,k),D=p(u,h);
        const c={cell:'glass',c:0x9fa69a,part:'glass'};
        plate(A,B,C,D,{...c,flip:(o<0)!==(a>b)});plate(A,B,C,D,{...c,flip:(o<0)===(a>b)});
        u=v;h=rng()<.4?depth*rng()**2:k;
      }
      seed=old;
    });
    function door(a,b,o,frame,bar) {
      side(along(a,b,8),()=>.325,X=>belt(X)-.002,{thick:.075,...o},0);
      sweep(frame.map(([X,Y])=>[X,Y,rail(X,Y)-.006]),.024,.034,{...enamel,...o,sides:4});
      if(bar)sweep(bar.map(([X,Y])=>[X,Y,rail(X,Y)-.008]),.016,.02,{...black,sides:4});
      pod(a+.13,.9,flat(a,.9)+.014,.15,.026,.026,{...black,n:8,m:3});
      slab(a+.135,.895,flat(a,.9)+.002,.17,.05,.007,{...black,c:0x2b2825});
      // Rubbing strip and trim card with pull and pocket.
      sweep(along(a+.02,b-.02,3).map(X=>[X,.61,flat(X,.61)+.004]),.018,.034,{...black,sides:4,caps:1});
      slab((a+b)/2,.72,flat(a,.7)-.093,(b-a)*.8,.05,.05,{...black});slab((a+b)/2,.45,flat(a,.45)-.09,(b-a)*.7,.12,.03,{...black});
      sweep(along(a+.02,b-.02,3).map(X=>[X,belt(X)+.004,rail(X,1)+.012]),.014,.018,{...black,sides:4});
    }
    const wing=o=>door(-.125,.933,o,[[.933,1.0],[.928,1.2],[.862,1.28],[.745,1.418],[.64,1.468],[.3,1.484],[-.06,1.487],[-.108,1.47],[-.115,1.2],[-.12,1.0]],[[.74,1.0],[.74,1.4]]);
    const rear=o=>door(-1.0,-.165,o,[[-.17,1.0],[-.165,1.2],[-.16,1.47],[-.21,1.486],[-.9,1.482],[-.99,1.455],[-1.005,1.25],[-1.005,1.0]]);
    // The far doors stay shut. On the near side one is ajar, with a panel from
    // another truck, and the rear door is gone.
    only(1,()=>moved(hinge(.94,.82,.13,-.008),()=>{
      wing({c:primer});shards(-.1,.72,1.002,.075,13);shards(.35,-.1,1.47,.06,8,-1);
    }));
    only(-1,()=>{wing({});rear({});
      pane([[-.99,1.0,.8],[-.17,1.0,.802],[-.17,1.475,.695],[-.98,1.475,.695]],1,1,{c:0x9fa79c});shards(-.1,.72,1.002,.13,12)});
    only(1,()=>{for(const Y of [.52,.8])pod(-.19,Y,.83,.05,.08,.04,{...enamel,n:6,m:3});
      slab(-.99,.72,.83,.03,.09,.05,{part:'trim',c:0x9b9184})});
    // Roof: two shallow swages, seam sealed into the gutter.
    const K=[1,.985,.93,.8,.6,.5,.4,.15,-.15,-.4,-.5,-.6,-.8,-.93,-.985,-1];
    skin([.735,.72,.65,.45,.1,-.3,-.7,-1.0,-1.17,-1.25,-1.262].map((X,i)=>K.map(k=>{
      const e=i===0||i===10?.032:0,a=Math.abs(k),r=a>.45&&a<.55&&i>2&&i<8?.012:0;return [X,crown(X,k)-e+r,k*.698];
    })),{...enamel,thick:.018,back:{c:0xa49c8c,cell:'seat',part:'in'}});
    // Rear wall of the cab with its small sliding light.
    const W=[1,.8,.62,.56,0,-.56,-.62,-.8,-1];
    skin([.33,.6,.92,1.06,1.1,1.4,1.45,1.5].map(Y=>W.slice().reverse().map(k=>[-1.262-.012*(1-k*k),Y,k*(Y<=1?.815:lerp(.8,.69,(Y-1)/.5))])),{...enamel,thick:.02,gap:(i,j)=>i===4&&j>=2&&j<=5});
    pane([[-1.268,1.1,-.45],[-1.268,1.1,.02],[-1.262,1.4,.02],[-1.262,1.4,-.42]],1,1,{c:0x9fa79c});
    sweep([[-1.275,1.09,.0],[-1.275,1.41,.0]],.02,.02,{...black,sides:4});
    // Windscreen. The laminate has pulled out of the seal and sags inward.
    const bow=(X,Y,w,d,h)=>along(1,-1,6).map(k=>[X+d*(1-k*k),Y+h*(1-k*k),k*w]);
    sweep(bow(.735,1.47,.68,.045,.028),.05,.04,{...enamel,sides:6});
    pane([[1.12,1.0,.735],[1.12,1.0,-.735],[.745,1.455,-.64],[.745,1.455,.64]],8,6,{
      shape:(q,u,v)=>{const e=16*u*(1-u)*v*(1-v),k=2*u-1;return [q[0]+.045*(1-k*k)-.085*e*(1+.5*Math.sin(u*9)),q[1]-.06*e+.015*(1-k*k),q[2]]},
      gap:(i,j)=>j>=5&&i>=3&&!(j===5&&i===3)||j===7&&i===2,c:0xd5dacd});
    const deck=(X,w,y)=>along(1,-1,8).map(k=>[X+.045*(1-k*k),y+.018*(1-k*k),k*w]);
    skin([deck(1.19,.775,.99),deck(1.135,.77,.998),deck(1.1,.765,1.012),deck(1.05,.75,.985)],{...black,thick:.015});
    for(const Z of [.3,-.42])sweep([[1.17,1.02,Z],[1.13,1.05,Z+.02],[.99,1.19,Z+.3]],.012,.014,{...black,sides:4});
    // Bonnet: shallow centre pressing, sprung on its left corner.
    const L=[2.248,2.246,2.21,2.05,1.88,1.72,1.55,1.4,1.27,1.19,1.18];
    skin(L.map((X,i)=>K.map(k=>{
      const a=Math.abs(k),s=(X-1.18)/1.07,w=lerp(.768,.715,s),up=.055*ramp(.2,-1,k)*ramp(.1,1,s);
      const Y=lerp(1.004,.922,s)+.034*(1-k*k)-.012*s*s+(a<.55?.016:0)*ramp(1.22,1.3,X)*ramp(2.2,2.1,X);
      return [X+.028*(1-k*k)*s,Y-(i===0?.055:i===1?.018:i===10?.012:0)+up+.018*Math.exp(-((X-1.95)**2)*40)*ramp(.1,-1,k)*Math.sin(k*11),k*w];
    })),{...enamel,thick:.018});
    // Front: slatted grille, one good lamp, corner lights and a steel bumper.
    const face=(rows,a,b,n,o)=>skin(rows.map(([Y,d])=>along(a,b,n).map(Z=>[nose(Z)+d,Y,Z])),{...enamel,...o});
    face([[.845,.006],[.875,.006],[.885,-.01],[.886,-.09]],.71,-.71,12,{});
    face([[.36,-.05],[.44,-.02],[.56,0],[.605,0],[.612,-.03]],.71,-.71,12,{});
    plate([2.17,.6,.72],[2.17,.6,-.72],[2.15,.87,-.72],[2.15,.87,.72],{...black,c:0x1d1a18});
    for(let j=0;j<6;j++){
      const Y=.632+j*.04;
      if(j===3)face([[Y-.011,-.03],[Y-.004,.004],[Y+.009,0],[Y+.012,-.03]],-.02,-.46,5,{...black});
      else face([[Y-.011,-.03],[Y-.004,.004],[Y+.009,0],[Y+.012,-.03]],j===1?.25:.46,-.46,j===1?6:8,{...black});
    }
    for(const Z of [.46,.155,-.155,-.46])slab(nose(Z)-.02,.73,Z,.03,.235,.016,black);
    mirrored(s=>{
      const X=nose(.58)-.012,o={...black,c:0x777068};
      for(const [y,h] of [[.625,.022],[.835,.022]])slab(X,y,.585,.05,h,.25,o);
      for(const q of [.47,.7])slab(X,.73,q,.05,.21,.02,o);
      if(s>0)skin([.636,.73,.824].map((Y,i)=>along(.69,.48,3).map((Z,j)=>[X+.004+.014*(i===1?1:0)*(j%3?1:.4),Y,Z])),{cell:'lamp',part:'glass',c:0xcfcabd});
      else{
        lathe([X-.004,.73,.585],'x',[[.1,-.004],[.075,-.045],[.03,-.07],[0,-.072]],12,{part:'trim',c:0xb7b1a5});
        plate([X-.045,.63,.7],[X-.045,.63,.47],[X-.045,.83,.47],[X-.045,.83,.7],{...black,c:0x211e1b});
      }
      // Corner light wraps on to the wing.
      skin([.64,.73,.82].map(Y=>[[2.13,.838],[2.19,.812],[2.228,.765],[2.24,.715]].map(([a,b])=>[a+.004,Y,b*sect(Y)+.004])),
        {cell:'tail',part:'glass',c:s>0?0x8f7458:0x3a332d,crop:[.05,.79,.6,.16],scale:0,gap:(i,j)=>s<0&&j>0&&i===1});
    });
    const plan=(X,n,pts)=>[...pts,...along(.62,-.62,n).map(Z=>[X(Z),Z]),...pts.slice().reverse().map(([a,b])=>[a,-b])];
    sweep(plan(Z=>nose(Z)+.085,8,[[1.93,.876],[2.1,.872],[2.23,.82],[2.292,.73]]).map(([X,Z])=>[X-.05*Math.exp(-((Z-.3)**2)*30),.485+.01*Math.sin(Z*3)-.03*ramp(.3,.9,Z),Z]),.055,.14,{sides:8,square:.45,caps:1,part:'panel',cell:'paint',c:0x8b867c});
    for(const Z of [.5,-.5])slab(nose(Z)+.1,.485,Z,.05,.17,.06,black);
    slab(nose(0)+.12,.485,-.03,.008,.115,.4,{cell:'plate',c:0xb5ab98,part:'trim',pitch:-.08});
    // Door mirrors: one folded, the other a bare stalk.
    only(-1,()=>{sweep([[.9,1.03,.82],[.92,1.06,.9],[.9,1.1,.95]],.02,.02,{...black,sides:5});pod(.89,1.13,.97,.05,.13,.17,{...black,round:.3,m:4})});
    only(1,()=>moved(hinge(.94,.82,.13),()=>sweep([[.9,1.03,.82],[.88,1.02,.88],[.85,.95,.9]],.02,.02,{...black,sides:5})));
    // Bed: double-skinned sides, wheel boxes, ribbed floor and a slack gate.
    const top=X=>.952+.004*Math.sin(X*4);
    mirrored(s=>{
      side([-2.35,-2.32,-2.24,back-R-.012,...arc(back,R,12),back+R+.01,-1.302],X=>over(back,R,.41)(X),top,s>0?{tear:[[1,11,.035],[1,12,.03],[2,12,.045],[2,13,.05],[1,13,.02]]}:{},.062);
      arch(shop,back,hub,R,flat,enamel,.41);
      skin([[.955,.0],[.93,-.006],[.7,-.012],[.5,-.012]].map(([Y,d])=>along(-1.305,-2.34,5).map(X=>[X,Y,.775+d])).reverse(),{...enamel,part:'in'});
      skin([.44,.6,.75,.88,.952].map(Y=>[-2.35,-2.356,-2.35].map((X,j)=>[X,Y,[.79,.82,flat(-2.34,Y)][j]])),{...enamel});
      const lamp={cell:'tail',part:'glass',c:0xc9b8ac};
      if(s>0)skin([.575,.7,.84].map((Y,i)=>[.795,.82,.848].map((Z,j)=>[-2.372,Y,Z])),{...lamp,scale:0,gap:(i,j)=>i===1&&j===1});
      else slab(-2.362,.708,.82,.028,.27,.062,{...lamp,part:'glass'});
      for(const X of [-1.62,-2.18])sweep([[X-.035,.925,flat(X,.92)],[X-.03,.9,flat(X,.9)+.017],[X+.03,.9,flat(X,.9)+.017],[X+.035,.925,flat(X,.92)]],.011,.011,{...enamel,sides:4});
    });
    skin([[.952,0],[.93,-.004],[.5,0]].map(([Y,d])=>along(.78,-.78,4).map(Z=>[-1.31+d,Y,Z])).reverse(),{...enamel,part:'in',flip:true,thick:.02});
    // The floor stops at the wheel boxes.
    skin([-1.3,back+R-.01,back-R+.01,-2.34].map(X=>[.8,.65,.5,.375,.25,.125,0,-.125,-.25,-.375,-.5,-.65,-.8].map((Z,j)=>[X,.5+(j%2?.018:0),Z])),
      {...enamel,part:'in',thick:.03,gap:(i,j)=>i===1&&(j<2||j>9)});
    moved(tip(-2.33,.505,.1),()=>moved(p=>[p[0],p[1]-.05*(p[2]-.7)*ramp(.5,.95,p[1]),p[2]],()=>{
      const G=[[.48,0],[.5,-.011],[.55,-.011],[.562,.011],[.852,.011],[.866,-.011],[.93,-.011],[.95,0],[.952,.02]];
      skin(G.map(([Y,d])=>[-.765,-.74,-.6,-.585,-.2,.2,.585,.6,.74,.765].map((Z,j)=>[-2.352+(Math.abs(Z)<.59?d:Math.min(d,-.011)),Y,Z])),{...enamel,thick:.035});
      slab(-2.366,.905,0,.014,.04,.17,black);
    }));
    only(-1,()=>sweep([[-2.31,.88,.77],[-2.36,.74,.775],[-2.4,.8,.76]],.012,.012,{...black,sides:3}));
    sweep(plan(()=>-2.425,6,[[-2.3,.8],[-2.37,.79],[-2.415,.74]]).map(([X,Z])=>[X,.42-.02*Math.sin(Z*2),Z]),.07,.07,{sides:7,caps:1,part:'panel',c:0x9d958a});
    slab(-2.468,.43,-.2,.008,.115,.4,{cell:'plate',c:0xb5ab98,part:'trim',pitch:.06,yaw:.03});
    // Sacks slumped against the cab and a jerrycan wedged beside them.
    const old=seed;seed=6627;
    for(const [X,Y,Z,a] of [[-1.5,.59,-.24,.08],[-1.5,.59,.25,-.06],[-1.72,.835,.6,1.5],[-1.88,.59,-.22,.14],[-1.89,.59,.24,-.08],
      [-1.51,.73,-.2,-.1],[-1.49,.73,.26,.12],[-1.86,.73,-.1,.14],[-1.5,.865,-.27,.05],[-1.53,.87,.2,-.14],[-1.84,.865,.1,.3]]){
      const q=rand(.94,1.08),e=rand(-.06,.06),fold=rand(5,9);
      // The weave runs round the girth, so the poles sit at the tied ends.
      moved(p=>{
        const ca=Math.cos(a),sa=Math.sin(a),w=p[1],end=ramp(.17,.29,Math.abs(w)),u=p[0]*(1-.3*end)+.012*Math.sin(w*fold*3);
        const v=-p[2]*(1-.35*end)-.03*end-.012*Math.sin(u*17+w*6);
        // The lower ones are jammed between the wheel boxes.
        const across=Z+w*ca-u*sa;
        return [X+u*ca+w*sa,Y+v+u*e,Y<.8?Math.max(-.48,Math.min(.48,across)):across];
      },()=>pod(0,0,0,.35*q,.56*q,.15,{cell:'sack',part:'sack',c:pick([0xd8c7a8,0xc7b697,0xb0a78b]),round:.42,n:10,m:6,gap:Y<.6?(i,j)=>Math.cos((j+1)*tau/10)>.75:null}));
    }
    seed=old;
    moved(tip(-2.05,.7,.16),()=>{
      pod(-2.1,.73,.55,.15,.4,.3,{round:.16,n:12,m:6,cell:'paint',c:0x66704f,part:'trim'});
      for(const Z of [.48,.55,.62])sweep([[-2.15,.93,Z],[-2.13,.965,Z],[-2.07,.965,Z],[-2.05,.93,Z]],.014,.014,{sides:4,part:'trim',cell:'paint',c:0x66704f});
    });
    // Cabin.
    const F=[.8,.6,.36,.2,.14,-.14,-.2,-.36,-.6,-.8];
    skin([1.08,.8,.3,-.2,-.7,-1.25].map((X,i)=>F.map(Z=>[X,(i===0?.5:.345)+(Math.abs(Z)<.16?.13:0),Z])),{thick:.03,cell:'rubber',c:0x6e675d,part:'in',back:{c:0x3a342e,part:'well'}});
    skin([[1.06,.7],[.88,.68],[.74,.74],[.7,.86],[.72,.925],[.8,.965],[.95,.985],[1.12,1.0]].map(([X,Y])=>along(-.77,.77,6).map(Z=>[X,Y,Z])),{part:'in',cell:'rubber',c:0x6b645a});
    moved(tip(.78,.96,-.25),()=>{
      sweep([[.8,.945,-.58],[.8,.985,-.54],[.8,1.0,-.38],[.8,.985,-.2],[.8,.945,-.16]],.17,.03,{...black,sides:6,part:'in',up:[0,1,0]});
      plate([.735,.9,-.56],[.735,.9,-.18],[.735,.985,-.2],[.735,.985,-.54],{cell:'dials',part:'in',c:0xd9d2c4,flip:false});
    });
    const S=[.56,.93,-.37];
    sweep(ring(S,.19,16,.5),.026,.026,{...black,sides:5,closed:true,part:'in',up:[1,0,0]});
    sweep([[S[0],S[1],S[2]-.18],[S[0]+.03,S[1]-.03,S[2]],[S[0],S[1],S[2]+.18]],.035,.02,{...black,sides:4,part:'in'});
    sweep([[S[0],S[1],S[2]],[.8,.78,-.37],[1.04,.58,-.37]],.055,.055,{...black,sides:6,part:'in'});
    sweep([[.34,.45,.02],[.28,.72,.03]],.018,.018,{sides:4,part:'in'});pod(.28,.75,.03,.05,.06,.05,{...black,n:6,m:3});
    const cloth={cell:'seat',c:0xb0a48f,part:'in',round:.32,n:12,m:6};
    function seat(X,Z,w,lean) {
      pod(X,.56,Z,.5,.17,w,cloth);slab(X,.41,Z,.4,.12,w*.8,{...black,part:'in'});
      moved(tip(X-.2,.58,lean),()=>{pod(X-.22,.86,Z,.14,.58,w,cloth);if(w<.6)pod(X-.22,1.24,Z,.09,.17,w*.55,{...cloth,n:10,m:4})});
    }
    seat(.18,-.38,.48,.2);seat(.12,.38,.48,.42);
    pod(-.78,.54,0,.46,.18,1.36,{...cloth,n:16});moved(tip(-.98,.58,.16),()=>pod(-1.06,.84,0,.14,.52,1.36,{...cloth,n:16}));
    // Ladder frame, axles and leaf springs.
    mirrored(()=>{
      sweep([[-2.32,.4,.4],[-1.3,.4,.4],[-1.1,.32,.4],[1.0,.32,.38],[1.3,.42,.38],[2.15,.42,.38]],.06,.1,{sides:4,part:'well',c:0x8d7a68});
      sweep([[-2.3,.38,.56],[-2.05,.29,.56],[back,.25,.56],[-1.45,.29,.56],[-1.2,.35,.56]],.06,.035,{sides:4,part:'well',c:0x8d7a68});
      sweep([[front,.32,.25],[front,.33,.68]],.06,.06,{sides:5,part:'well'});
    });
    sweep([[back,hub-.01,-.7],[back,hub-.01,.7]],.08,.08,{sides:6,part:'well'});pod(back,hub-.01,0,.27,.25,.27,{part:'well'});
    sweep([[back,.34,0],[-.4,.32,0],[.6,.36,0]],.07,.07,{sides:6,part:'well'});
    sweep([[1.1,.27,-.3],[-.3,.25,-.3],[-1.2,.27,-.32],[-2.3,.33,-.55]],.05,.05,{sides:6,part:'well',c:0xa67d60});pod(-.6,.27,-.3,.6,.13,.2,{part:'well',c:0xa67d60});
    const T={r:.335,rim:.2,w:.205,paint:0xb9b2a4};
    only(1,()=>{wheel(shop,front,.29,.752,{...T,steer:.16,flat:.95});wheel(shop,back,.318,.752,{...T,spin:2,flat:.5})});
    only(-1,()=>{wheel(shop,front,.33,.752,{...T,steer:-.16,spin:1,lee:true});wheel(shop,back,.282,.752,{...T,spin:.6,flat:.95,lee:true})});
    strikes(shop,flat,(X,Y)=>(X<-1||X>-.12)&&!(X>-1.6&&X<-1.3&&Y>.6&&Y<.86)&&!(X>-1.24&&X<-1.02&&Y>.6&&Y<.95)&&Math.hypot(X-back,Y-hub)>R+.05&&Math.hypot(X-front,Y-hub)>R+.05&&
      Math.abs(X-.94)>.05&&Math.abs(X+1.28)>.05&&X>-2.28,[[-1.4,.72,.85,.22,26],[.45,.66,.4,.2,6]],8123);
    shop.settle();
    shop.order();
  }
  return function vehicle(x,z,c) {
    solid(x,z,4.55,1.83,.92);
    solid(x-.29,z,1.94,1.58,.094,1.445);
    solid(x+1.56,z,1.39,1.64,.145,.92);
    flat('ao',0x100f0b,x,z,7.83,3.96);
    flat('ao',0x15130e,x,z,5.93,2.58);
    // Keep the map's sequence independent of the bodywork.
    const saved=seed;
    if(c===0x6d6252){
      flat('ao',0x090807,x+1.36,z+.12,3.5,4.1,.012);
      saloon(x,z);
    }else{
      // The charge went off on the road beside the cab.
      flat('ao',0x0d0b09,x-1.38,z+1.34,2.5,1.7,.012,.12);
      pickup(x,z);
    }
    seed=saved;
    debris(x,z,3.16,103,.28);
  };
  })();
