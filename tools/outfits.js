// Rasterise the bind pose into the UV sheet once, with continuous seams,
// grime, stitching and camouflage across islands. Used by bake-outfits.py.
function bakeOutfits(mesh,gearAtlas,looks,smooth,gloveLine,vestMask,eyeSlot){
  let seed=293;
  function rnd(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
  // Start at the same point in the sequence as the original atlas painter.
  for(let i=0;i<1024*512+20;i++)rnd();
  const lattice=new Float32Array(4096).map(()=>rnd());
  function noise3(x,y,z){
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
    let u=x-i,v=y-j,w=z-k;u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);
    const a=i&15,b=i+1&15,c=(j&15)<<4,d=(j+1&15)<<4,e=(k&15)<<8,f=(k+1&15)<<8,l=lattice;
    const p=l[a|c|e],q=l[a|d|e],r=l[a|c|f],t=l[a|d|f];
    const near=p+(l[b|c|e]-p)*u,top=q+(l[b|d|e]-q)*u,far=r+(l[b|c|f]-r)*u,back=t+(l[b|d|f]-t)*u;
    const low=near+(top-near)*v;
    return low+(far+(back-far)*v-low)*w;
  }
  function readSheet(mesh){
    // Bind position for each texel, and the source albedo.
    const N=1024,g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv,index=g.index.array;
    const c=document.createElement('canvas');c.width=c.height=N;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(mesh.material.map.image,0,0,N,N);
    const source=ctx.getImageData(0,0,N,N).data,at=new Float32Array(N*N*3),mask=new Uint8Array(N*N);
    for(let t=0;t<index.length;t+=3){
      const [a,b,d]=[index[t],index[t+1],index[t+2]];
      const ax=uv.getX(a)*N,ay=uv.getY(a)*N,bx=uv.getX(b)*N,by=uv.getY(b)*N,dx=uv.getX(d)*N,dy=uv.getY(d)*N;
      const area=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);
      if(Math.abs(area)<1e-6)continue;
      const pad=Math.min(3,2.2*Math.max(Math.hypot(bx-ax,by-ay),Math.hypot(dx-bx,dy-by),Math.hypot(ax-dx,ay-dy))/Math.abs(area));
      const x1=Math.min(N-1,Math.ceil(Math.max(ax,bx,dx))+2),y1=Math.min(N-1,Math.ceil(Math.max(ay,by,dy))+2);
      for(let y=Math.max(0,Math.floor(Math.min(ay,by,dy))-2);y<=y1;y++)for(let x=Math.max(0,Math.floor(Math.min(ax,bx,dx))-2);x<=x1;x++){
        const v=((x+.5-ax)*(dy-ay)-(y+.5-ay)*(dx-ax))/area,w=((bx-ax)*(y+.5-ay)-(by-ay)*(x+.5-ax))/area,u=1-v-w;
        const low=Math.min(u,v,w),k=y*N+x;
        if(low<-pad||(low<0&&mask[k]))continue;
        if(low>=0)mask[k]=2;else mask[k]=1;
        at[3*k]=u*p.getX(a)+v*p.getX(b)+w*p.getX(d);
        at[3*k+1]=u*p.getY(a)+v*p.getY(b)+w*p.getY(d);
        at[3*k+2]=u*p.getZ(a)+v*p.getZ(b)+w*p.getZ(d);
      }
    }
    // Fold shading from the photographed ripstop, normalized around one.
    const w=document.createElement('canvas');w.width=w.height=256;
    const wx=w.getContext('2d',{willReadFrequently:true}),half=gearAtlas.width/2;
    wx.drawImage(gearAtlas,half+4,half+4,half-8,half-8,0,0,256,256);
    const weave=new Float32Array(65536),raw=wx.getImageData(0,0,256,256).data;
    let mean=0;for(let i=0;i<65536;i++)mean+=weave[i]=raw[4*i]+raw[4*i+1]+raw[4*i+2];
    mean/=65536;for(let i=0;i<65536;i++)weave[i]/=mean;
    return {N,source,at,mask,weave};
  }
  const sheet=readSheet(mesh);
  return looks.map((_,i)=>{
    const {N,source,at,mask,weave}=sheet,look=looks[i];
    const rgb=hex=>[hex>>16,hex>>8&255,hex&255];
    const tone=Object.fromEntries(Object.entries(look).filter(([,v])=>typeof v==='number').map(([k,v])=>[k,rgb(v)]));
    const camo=look.camo?.map(rgb),canvas=document.createElement('canvas');canvas.width=canvas.height=N;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(N,N),out=image.data,dust=[168,146,110];
    for(let k=0;k<N*N;k++){
      const q=4*k;out[q+3]=255;
      if(!mask[k])continue;
      const x=at[3*k],y=at[3*k+1],z=at[3*k+2],u=Math.abs(x);
      const r=source[q],g=source[q+1],b=source[q+2],lum=(.3*r+.59*g+.11*b);
      const skin=r>b*1.33&&y>.2,jean=b>r*1.45;
      const fold=weave[(k>>10&127)*2*256+(k&127)*2];
      let c,f=1;
      const wrist=gloveLine(u,y),head=y>1.415&&u<.125;
      if(head&&(y>1.47||skin||lum<60)){
        const slot=eyeSlot(x,y,z),t=Math.atan2(x,z)*.1;
        const mottling=noise3(x*36+3,y*35,z*33),edge=noise3(x*132,y*134,z*125);
        if(look.wrap==='cap'){
          // Slouch cap, weathered complexion and a beard that follows the jaw.
          const brim=1.691-.26*Math.max(0,-z)-.009*smooth(.04,.09,u);
          if(y>brim){
            c=tone.cloth;
            f=(.84+.22*Math.abs(Math.sin((t+.0015*mottling)*411))+.16*(fold-1))*
              (.62+.4*smooth(brim,brim+.016,y))*(.87+.25*mottling);
          }else{
            const chin=smooth(1.496,1.518,y+.34*(z-.07));
            const line=1.575+.44*(u-.026)+.008*edge;
            const jaw=chin*(1-smooth(line-.006,line+.006,y))*smooth(.002,.034,z);
            const lip=u<.022&&Math.abs(y-1.554+.13*u)<.004;
            const beard=jaw*(lip?.38:.77);
            const hair=(.65+.41*edge+.43*noise3(x*330,y*78,z*304));
            c=[r*.76,g*.7,b*.64].map((v,j)=>v*(1-beard)+[39,32,25][j]*beard*hair);
            f=(.91+.14*mottling)*(1-.21*smooth(brim-.019,brim,y));
          }
        }else if(slot){
          const skinDye=i===3?[.57,.48,.41]:i===1?[.82,.77,.72]:[.7,.62,.55];
          c=[r*skinDye[0],g*skinDye[1],b*skinDye[2]];
          f=(.94+.11*mottling)*(.68+.34*smooth(0,.011,Math.min(y-1.62,1.674-y,.071-u)));
        }else{
          // Loose fabric flows around the nose and bunches below the cheek.
          const v=y-.23*Math.max(z,0)+.005*Math.sin(t*44+y*31)+.006*mottling;
          const ridge=Math.sin(v*159+.5*Math.sin(t*63));
          if(look.wrap==='mask'){
            const seam=Math.abs(u-.066+.18*(1.64-y));
            c=tone.cloth;
            f=.96+.074*Math.sin(t*660+y*36)+.14*ridge+.15*(fold-1)+.17*(mottling-.5);
            if(seam<.004)f*=seam<.002?.49:1.15;
          }else{
            // Muted woven chevrons, narrow lines of running stitch and a
            // broad border. Bend the pattern around the folds, not the UVs.
            const a=t+.003*ridge+.004*edge,band=v/.063;
            const cell=band-Math.floor(band),wave=Math.abs((a/.026-Math.floor(a/.026))-.5);
            const leaf=(cell+wave*.24)*5;
            const threads=cell<.078||cell>.92||cell<.81&&leaf-Math.floor(leaf)<.43;
            const ink=threads?.76:.22;
            c=tone.cloth.map((v,j)=>v+(tone.ink[j]-v)*ink);
            f=(.85+.27*mottling+.12*ridge+.24*(fold-1))*(.9+.18*edge);
          }
          if(z>0&&u<.079&&y>1.609&&y<1.687)f*=.62;
        }
      }else if(wrist>-.018&&u>.33){
        c=tone.glove;f=.75+.4*fold;
      }else if(y<.275){
        // Laced leather boot, welt and lugged sole.
        c=tone.boots;const cx=.15+.02*(.2-y);
        f=.72+.5*noise3(x*45,y*45,z*45);
        if(y<.026){c=[34,31,28];f=.8+.35*Math.sign(Math.sin(z*260))}
        else if(y<.034)f*=.55;
        else if(z>.03-.18*(y-.12)&&Math.abs(u-cx)<.024&&y>.075&&y<.25){
          const lace=(y+Math.abs(u-cx)*.35)/.0165;
          if(lace-Math.floor(lace)<.36){c=[186,164,120]}else f*=.55;
        }
        if(y>.258)f*=.6;
      }else{
        const vest=vestMask(x,y,z)>.5,pants=jean||y<.9;
        c=vest?tone.vest:pants?tone.trousers:tone.jacket;
        const soil=noise3(x*11+2*i,y*9,z*13),fade=noise3(x*30,y*26,z*35);
        const thread=noise3(x*185,y*183,z*185);
        // Keep the source's deep crease shadows. Finger-sized gathers
        // follow each limb, with the sharpest compression at the joints.
        f=skin?.98:pants?.43+.54*Math.min(1.46,lum/40):.4+.58*Math.min(1.38,lum/80);
        if(vest){
          f=(.92+.57*(fold-1))*(.87+.2*fade+.14*thread);
          const m=vestMask(x,y-.006,z)*vestMask(x,y+.006,z)*vestMask(x+Math.sign(x)*.006,y,z);
          if(m<.5)f*=.58;
          else if(y>1.08&&y<1.282){
            const row=(y-1.075)/.039,v=row-Math.floor(row),cell=Math.atan2(x,z+.02)*.15/.034+40,h=cell-Math.floor(cell);
            // MOLLE webbing, stretch under each tack, dust along the lip.
            const tack=Math.min(h,1-h);
            if(v<.68){
              f*=.82+.45*v+.16*Math.sin(h*Math.PI);
              if(tack<.07)f*=tack<.025?1.1:.58;
              if(v<.065||v>.63)f*=.69;
            }else f*=.58+.45*(v-.68);
          }else if(u>.063&&u<.12){
            const seam=Math.min(u-.063,.12-u);
            f*=seam<.004?.58:seam<.008?1.24:.93+.19*Math.sin(u*63);
          }
        }else{
          if(camo&&!(i===2&&pants)){
            const n=noise3(x*14+3,y*10,z*14)+.36*noise3(x*31,y*24+7,z*31)+.17*noise3(x*85,y*73,z*89),
              m=noise3(x*17+9,y*11+4,z*15)+.38*noise3(x*37,y*32,z*37)+.17*noise3(x*76,y*85,z*83);
            if(n>.88)c=camo[0];else if(m>.91)c=camo[1];
            if(thread>.74&&fade>.66)c=camo[0];
          }
          if(pants||u>.19){
            const axis=pants?y:(y-u*.71)*.82,folds=axis+.026*soil+.009*fade+.008*Math.sin(z*42+axis*21);
            const strain=pants?Math.max(1-smooth(.016,.15,Math.abs(y-.47)),1-smooth(.3,.42,y)):
              1-smooth(.02,.195,Math.abs(y-1.155));
            const wave=Math.sin(folds*124+z*28+soil*2.7)+.43*Math.sin(folds*223-z*48);
            f*=1+(.054+strain*.109)*wave;
          }
          if(pants){
            const knee=y>.43&&y<.6&&z>.005,line=Math.min(Math.abs(y-.43),Math.abs(y-.6));
            if(knee){f*=1.08;if(line<.0035)f*=.56}
            const pocket=u>.158&&z>-.085&&z<.055&&y>.615&&y<.775;
            if(pocket){
              f*=y>.735?1.19:1.01;
              if(Math.min(y-.615,.775-y,z+.085,.055-z)<.0038||Math.abs(y-.735)<.003)f*=.5;
              if(Math.abs(y-.732)<.012&&y<.732)f*=.72;
            }
            if(y>.905&&y<.937){c=[58,50,38];f=.9}
          }else{
            const cuff=wrist>-.055&&u>.3;
            if(cuff)f*=wrist>-.05&&wrist<-.047?.45:.8;
            if(u<.0035&&z>0)f*=.55;
            // Double-stitched utility pocket on the outside of the sleeve.
            const a=(u-.249)*.48-(y-1.325)*.88,h=(z+.066)+.15*a;
            const outside=(u-.245)*.88+(y-1.325)*.48;
            if(outside>.021&&a>-.057&&a<.065&&Math.abs(h)<.056){
              const edge=Math.min(a+.057,.065-a,.056-Math.abs(h));
              f*=edge<.004?.61:edge<.007?1.18:a<-.019?.78:a<-.011?.59:.92;
            }
          }
          f*=(.69+.31*fold)*(.84+.19*soil+.14*fade+.09*(thread-.5));
        }
        // Mud wicks into the hems. Smaller spatters reach the knees.
        const mud=smooth(.65,.27,y);
        const grime=Math.min(.53,mud*(.2+.41*soil+.13*fade)+.22*smooth(.51,.84,soil+.26*thread-.11)
          +.24*smooth(.65,.8,fade*thread));
        c=c.map((v,j)=>v+(dust[j]-v)*grime);
      }
      out[q]=Math.min(255,c[0]*f);out[q+1]=Math.min(255,c[1]*f);out[q+2]=Math.min(255,c[2]*f);
    }
    ctx.putImageData(image,0,0);
    return canvas.toDataURL('image/webp',.91).split(',')[1];
  });
}

// Shared across all of the rigid goods, tape, leather and webbing. Reuse the
// game's own photographed ripstop and leather, adding worn edges, reinforced
// seams, the subdued cloth badge and a gradient for smoked polycarbonate.
function webbing(gear){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  let seed=191;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const s=gear.width/2;
  function line(x,y,u,v,w,col,dash=[]){
    ctx.beginPath();ctx.setLineDash(dash);ctx.moveTo(x,y);ctx.lineTo(u,v);
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
  }
  for(let t=0;t<8;t++){
    const x=t%4*256,y=(t>>2)*256;
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();
    ctx.drawImage(gear,(t<1?0:t===2?0:s)+4,(t<1?0:s)+4,s-8,s-8,0,0,256,256);
    const img=ctx.getImageData(x,y,256,256),a=img.data;
    let avg=0;
    for(let k=0;k<a.length;k+=4)avg+=a[k+1]/65536;
    const tint=[[231,231,228],[154,146,115],[218,214,203],[154,145,115],
      [209,204,191],[210,195,175],[198,174,141],[78,158,194]][t];
    for(let k=0;k<a.length;k+=4){
      const i=k>>2&255,j=k>>10;
      let f=1+(a[k+1]/avg-1)*(t===0?.65:t===2?.67:1.34)+(rand()-.5)*.12;
      if(t===1||t===3||t===2){
        // Recess the turned seam, then expose the rubbed-down rim.
        const m=Math.min(j,255-j);
        f*=.84+.16*smooth(1,30,m)+.16*Math.exp(-((m-10)**2)/8);
        if(t===3)f*=.94+.13*Math.sin(i*1.64)+.047*Math.cos(j*.43);
      }
      if(t===7)f=.4+.58*f+.072*Math.sin(i*.091+j*.046)+.08*Math.sin(i*.029-j*.028);
      for(let c=0;c<3;c++)a[k+c]=f*tint[c];
    }
    ctx.putImageData(img,x,y);
    if(t===1){
      for(let i=0;i<64;i++){
        const u=rand()*256,v=rand()*256;
        ctx.fillStyle=['#423d269c','#71624baa','#d5c99aa3','#595d3899','#3d3529ac'][i%5];
        for(let j=0;j<11;j++){
          ctx.beginPath();ctx.ellipse(u+rand()*34,v+rand()*25,rand()*16,1+rand()*6,rand()-.5,0,2*Math.PI);ctx.fill();
        }
      }
    }
    if(t===4||t===5){
      ctx.strokeStyle=t===4?'#453f39':'#8a3b33';ctx.lineWidth=3;
      for(let j=-8;j<272;j+=16)for(let k=-8;k<272;k+=16){
        ctx.beginPath();ctx.moveTo(k-6,j);ctx.lineTo(k,j+5);ctx.lineTo(k+7,j-1);ctx.stroke();
        ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(k,j-6,2,2);
      }
      for(let k=0;k<=256;k+=32)ctx.fillRect(k,0,2,256);
    }
    if(t===6){
      ctx.fillStyle='#533e32c9';
      for(let j=0;j<13;j+=2)ctx.fillRect(0,j*256/13,256,256/13);
      ctx.fillStyle='#36434a';ctx.fillRect(0,0,113,138);
      ctx.fillStyle='#dcc8ad';
      for(let j=0;j<9;j++)for(let i=0;i<6-(j%2);i++)ctx.fillRect(i*18+8+9*(j%2),j*15+6,5,5);
      ctx.lineWidth=18;ctx.strokeStyle='#413c30';ctx.strokeRect(7,7,242,242);
      ctx.lineWidth=3;ctx.strokeStyle='#baa883';ctx.setLineDash([5,3]);ctx.strokeRect(12,12,232,232);
    }
    if(t===3)for(let i=5;i<256;i+=50){
      line(i,0,i,256,6,'#211c187d');line(i+3,0,i+3,256,3,'#ebdbb261',[7,2]);
    }
    if(t===1||t===2||t===3||t===7){
      for(const j of [10,t===7?118:246]){
        line(0,j,256,j,5,'#17151094');line(0,j+2,256,j+2,2,'#f5ead898',[5,3]);
      }
    }
    if(t===7){
      const grad=ctx.createLinearGradient(0,128,0,256);
      for(const [f,c] of [[0,'#42525a'],[.16,'#879da9'],[.29,'#465960'],[.41,'#273943'],[.55,'#13191b'],[1,'#212724']])grad.addColorStop(f,c);
      ctx.fillStyle=grad;ctx.fillRect(0,128,256,128);
      for(let i=0;i<28;i++){
        const u=rand()*256;
        ctx.fillStyle='#14191c80';ctx.fillRect(u,165+rand()*34,4+rand()*22,40);
      }
      line(0,148,256,147,4,'#dddcd144');
    }
    ctx.restore();
  }
  return canvas.toDataURL('image/webp',.82).split(',')[1];
  function smooth(a,b,x){const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)}
}
