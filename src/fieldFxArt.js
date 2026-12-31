// All the small marks and airborne fragments share a linear atlas. Red is
// diffuse value, green is reflected sky and alpha is coverage. Keep empty
// gutters around the tiles for the smaller mip levels.
function paintFieldAtlas(){
  const size=64,width=size*4,data=new Uint8ClampedArray(width*size*2*4);
  const grain=Float32Array.from({length:1024},()=>random()-.5);
  function noise(x,y){
    const u=x|0,v=y|0,a=x-u,b=y-v,i=u+v*31;
    return (grain[i&1023]*(1-a)+grain[(i+1)&1023]*a)*(1-b)+
      (grain[(i+31)&1023]*(1-a)+grain[(i+32)&1023]*a)*b;
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1,r=sqrt(x*x+y*y);
    const large=noise(i*.127,j*.127),rough=noise(i*.43,j*.43),fine=random()-.5;
    const f=large+.54*rough+.32*fine;
    const edge=1-smooth(max(abs(x),abs(y)),.84,.98);
    function dot(tile,value,shine,alpha){
      const k=4*((i+size*(tile%4))+width*(j+size*(tile>>2)));
      data[k]=255*value;data[k+1]=255*shine;data[k+3]=255*alpha*edge;
    }
    // Torn mist, a translucent bead with a bright rim, a handful of
    // faceted stone, and a long fibre torn out of charred wood.
    dot(MIST,.91+.52*f+.14*y,0,(1-smooth(r-.38*f,.05,.91))*(.61+.73*f));
    const d=sqrt(((x+.23*large)*(1.23-.41*y))**2+(y-.05)**2)+.12*f;
    const rim=smooth(d,.42,.81)*max(0,.36+.72*y-.53*x);
    dot(DROP,.22+.32*y,rim+1.2*(1-smooth((x+.21)**2+(y-.36)**2,0,.21)),.94-smooth(d,.68,.91));
    const face=abs(x+.14*y)+.45*abs(y);
    dot(CLOD,y>.18*x+.19?.88:x+.32*y<-.06?.49:.24,max(0,f-.19),1-smooth(face-.23*f,.79,.89));
    const fibre=abs(x-.15*y-.16*large)+.42*abs(y+.28*x);
    dot(CHIP,.39+.48*(x>.12*y)+.35*rough,.07,1-smooth(fibre-.17*f,.65,.79));
    // Right sole, mirrored at contact for the left. Staggered outer lugs
    // enclose a pair of chevrons. Erosion breaks the edges into the mud.
    for(let k=0;k<2;k++){
      const v=y+.025*f,u=x-.072*v-.11*(1-v*v);
      const heel=v<-.24,tip=v>.59?3.7*(v-.59):v<-.61?5*(v+.61):0;
      const arch=1-smooth(abs(v+.16),0,.34);
      const w=(heel?.51:.61)-arch*(u<0?.27:.065);
      const a=abs(u)/w,sole=sqrt(a*a+tip*tip)-.14*f;
      const row=abs(((v+1.18+.072*abs(u)+.038*(u>0)+.022*k)*6.6)%1-.5);
      const lug=row<.324&&abs(a-.63)>.091&&abs(v+.213)>.065;
      const press=(1-smooth(sole,.92,1.12))*(lug?1.14:.48);
      const holes=(k?rough:-rough)+.56*fine+.4*large;
      const scuff=smooth(holes,.21,.42)*(1-smooth(sole,1.04,1.6));
      const wet=max(0,1-abs(sole-.95)*7)+.46*(row>.24&&row<.36);
      dot(BOOT+k,.006,wet*max(0,.55+f),max(press*(.89+.81*holes),scuff*.69));
    }
    const pit=r-.28*f;
    dot(PIT,.02,max(0,1-abs(pit-.44)*9)*.46,(1-smooth(pit,.19,.84))*(.9+.48*f));
    const split=abs(x+.21*large)+.46*abs(y)-.23*f;
    const grainLine=noise(i*.52,j*.057);
    dot(SPLIT,split<.23?.009:.41+.69*grainLine+.36*rough,.02,1-smooth(split+.25*grainLine,.26,.56));
  }
  const atlas=new T.DataTexture(new Uint8Array(data.buffer),width,size*2);
  atlas.generateMipmaps=true;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
  atlas.needsUpdate=true;
  return atlas;
}
