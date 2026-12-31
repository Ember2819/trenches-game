// Handguns after the first two are cut from the same toolkit as the rifles.
// They keep the reach of the service pistol, so the fitted hands still close.
// Sights that light themselves.
const glowing=new T.MeshBasicMaterial({vertexColors:true});
// Pressed collars around the two luminous inserts. Leave the dots
// themselves at their original diameter, depth and sight line.
function lampSeat(x,y,z,r){
  turned([[.33,r+.03,0x141619],[.38,r+.22,0x76786f],[.32,r+.46,0x232629],[-.08,r+.59]],{x,y,z,n:16,mat:brushed});
}
// Fine work on the grips: cut into the picture, which also drives the relief.
function relieved(size,ground,height){
  return tex(size,size,(ctx,w,h)=>{
    ground(ctx,w,h);
    const px=ctx.getImageData(0,0,w,h),d=px.data;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      const k=height(x,y);
      d[i]*=k;d[i+1]*=k;d[i+2]*=k;
    }
    ctx.putImageData(px,0,0);
  });
}
const wave=a=>1-Math.abs(2*(a-Math.floor(a))-1);
let oiled=null,cobbled=null;
// Finely polished steel, blued or bare. The lines run the length of the gun.
const brushed=(()=>{
  const pick=sequence(6203),map=tex(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#d2d2d2';ctx.fillRect(0,0,w,h);
    const line=(x,y,l,tone,alpha,width,slant=0)=>{
      ctx.strokeStyle=tone;ctx.globalAlpha=alpha;ctx.lineWidth=width;
      for(const X of [x,x-w])for(const Y of [y,y-h]){ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+l,Y+slant);ctx.stroke()}
    };
    for(let i=0;i<4200;i++)line(pick()*w,pick()*h,30+pick()*300,pick()<.5?'#fff':'#9d9d9d',.05+pick()*.09,.5+pick()*1.2);
    for(let i=0;i<70;i++)line(pick()*w,pick()*h,8+pick()*46,pick()<.6?'#fff':'#6a6a6a',.12+pick()*.24,.5+pick()*.5,(pick()-.5)*40);
    for(let i=0;i<260;i++){ctx.fillStyle='#777';ctx.globalAlpha=.1+pick()*.3;ctx.fillRect(pick()*w,pick()*h,1+pick()*1.4,1+pick()*1.4)}
    ctx.globalAlpha=1;
  });
  return finish(map,0x8e9296,52,.55,STEEL_PART,.035);
})();
// Dense dark walnut. Checkered in two directions inside a cut border, with a
// smooth diamond left standing round each screw.
function walnut(){
  if(oiled)return oiled;
  const pick=sequence(9127),W=1024,mm=W/104;
  const at=(u,v)=>[(u+34)*mm,W-(v+130)*mm],screws=[at(20.4,-45),at(9.8,-108)];
  const inside=(x,y)=>{
    const v=(W-y)/mm-130,u=x/mm-34,t=clamp((-33.6-v)/84.8);
    const a=mix(4.6,-10.8,ease(.08,1,t))+3.4*(1-ease(0,.13,t))+2.9,b=mix(41.9,32,ease(.1,1,t))-2.4*(1-ease(0,.1,t))-2.8;
    return Math.min(u-a,b-u,-36.6-v,v+115.4);
  };
  const map=relieved(W,(ctx,w,h)=>{
    ctx.fillStyle='#5a3623';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(.2-PI/2);ctx.translate(-w*.75,-h*.75);
    const W2=w*1.5,H2=h*1.5,drift=(x,y)=>y+18*sin(x*.0045+y*.006)+7*sin(x*.013+y*.019);
    for(let i=0;i<900;i++){
      const y=pick()*H2,x0=pick()*W2-200,l=120+pick()*900;
      ctx.beginPath();ctx.moveTo(x0,drift(x0,y));
      for(let x=x0+24;x<x0+l;x+=24)ctx.lineTo(x,drift(x,y));
      ctx.strokeStyle=pick()<.66?'#2a1409':'#8a5c39';ctx.globalAlpha=.05+pick()*.23;ctx.lineWidth=.8+pick()**3*9;ctx.stroke();
    }
    for(let i=0;i<5200;i++){
      const y=pick()*H2,x=pick()*W2,l=5+pick()*26;
      ctx.beginPath();ctx.moveTo(x,drift(x,y));ctx.lineTo(x+l,drift(x+l,y));
      ctx.strokeStyle='#1c0c05';ctx.globalAlpha=.16+pick()*.4;ctx.lineWidth=.6+pick()*.8;ctx.stroke();
    }
    ctx.restore();ctx.globalAlpha=1;
  },(x,y)=>{
    const edge=inside(x,y);
    if(edge<0)return .98;
    if(edge<.75)return .52;
    for(const [a,b] of screws){
      const r=(Math.abs(x-a)*1.35+Math.abs(y-b)*.72)/mm;
      if(r<8)return r>7.2?.52:.98;
    }
    // Two families of lines cross at a narrow angle, leaving small pyramids.
    const p=(x*.86+y*.51)/mm/1.24,q=(x*.86-y*.51)/mm/1.24;
    return .42+.74*Math.min(1,1.5*Math.min(wave(p),wave(q)));
  });
  return oiled=finish(map,0x584839,34,.5,TIMBER,.42,3);
}
// Moulded pyramids for polymer and rubber share one small tile.
function stippled(){
  if(cobbled)return cobbled;
  const pick=sequence(5417),S=256;
  const map=relieved(S,(ctx,w,h)=>{
    ctx.fillStyle='#d6d6d6';ctx.fillRect(0,0,w,h);
    for(let i=0;i<1400;i++){ctx.fillStyle=pick()<.5?'#fff':'#8c8c8c';ctx.globalAlpha=.2;ctx.fillRect(pick()*w,pick()*h,1.4,1.4)}
    ctx.globalAlpha=1;
  },(x,y)=>.46+.66*Math.min(1,1.7*Math.min(wave((x+y)/16),wave((x-y)/16))));
  return cobbled=finish(map,0x3a3b3c,16,.26,MOULDED,.5,5);
}
/*@@include(m1911.js)*/
/*@@include(g18.js)*/
/*@@include(magnum.js)*/
/*@@include(balisong.js)*/
