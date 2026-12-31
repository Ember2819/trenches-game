function perimeter(){
  // The gantry, tunnel, utility mast and poles carry the silhouette
  // above the two lanes. The helicopter approaches over the east ridge.
  barrier(-16.775,-14.05,1.676,1.711,10.2);
  for(const [x,z] of [[-17.53,-14.82],[-17.53,-13.28],[-16.02,-13.28],[-16.02,-14.82]]){
    tube([x,0,z],[x,14.58,z],.096,0x955541);
    for(let j=0;j<13;j++){
      const h=1.09*j;
      if(x===-17.53){
        tube([x,h,z],[x+1.51,h,z],.058,steel);
        tube([x,h+(j%2)*1.09,z],[x+1.51,h+(1-j%2)*1.09,z],.047,steel);
      }
      if(z===-13.28){
        tube([x,h,z],[x,h,z-1.54],.058,steel);
        tube([x,h+(j%2)*1.09,z],[x,h+(1-j%2)*1.09,z-1.54],.047,steel);
      }
    }
  }
  box(-16.78,14.52,-14.05,2.18,.165,2.21,iron);
  for(const x of [-17.7,-15.7])box(x,13.21,-14.03,.273,2.15,.862,cream);
  tube([-16.77,14.5,-14.05],[-16.77,18.5,-14.05],.076,steel);
  tube([-16.77,18.5,-14.05],[-16.77,18.81,-14.05],.119,red,6,true,.095,'bulb','print');
  halo(-16.77,18.73,-14.05,2.62,0xff2311,2.15,4);
  for(const [i,z] of [-27,-12.76,2.71,18.52,32.63].entries()){
    const x=-9.24;
    if(i&&i<4)barrier(x,z,.25,.26,8.61);
    tube([x,0,z],[x,8.679,z],.164,0x684933,7,true,.109,'wood','wall');
    for(const y of [7.58,8.286])box(x,y,z,2.67,.139,.152,iron);
    for(const q of [-1,0,1]){
      const X=x+q*1.145;
      tube([X,8.27,z],[X,8.56,z],.072,cream);
      if(i)cables([X,8.561,[-27,-12.76,2.71,18.52][i-1]],[X,8.561,z],.88+.09*q);
    }
  }
  cables([-9.24,8.564,-12.76],[-16.78,12.35,-14.06],1.38);
  block(-9.61,-25.45,4.251,1.62,6.69,0x887e6d,'stone',0,'wall');
  box(-9.59,7.19,-25.45,4.251,1.03,1.62,0x908a82,'stone','wall');
  block(3.09,-25.59,4.059,1.22,7.69,0xa49983,'stone',0,'wall');
  box(-3.25,6.324,-25.45,8.767,2.734,1.61,stone,'stone','wall');
  sign(-3.25,6.33,-24.62,3.98,0,1,true);
  for(const x of [-7.179,.983])barrier(x,-25.53,.41,6.524,5.11);
  for(const x of [-7.179,.983])for(let t=0;t<3;t++){
    const z=-25.8-t*7;
    box(x,2.449,z,.41,5.11,7.12,0x544b3c,'stone','wall');
    box(x,4.265,z+1,.52,.186,2.525,0xffbc72,'bulb','print');
    halo(x+(x< -3?.4:-.39),4.123,z+2.37,.962,0xff9942,.73);
  }
  box(-3.189,5.432,-36.84,8.4,1.434,22.19,0x554f42,'stone','wall');
  // Concrete closure and chevrons at the two limits of the playable road.
  for(const z of [-26.28,27.29]){
    for(const x of [-18.1,-13.79,-9.47,-5.159,-.84,3.468,7.778,12.081,16.391,20.69])
      jersey(x,z,4.29,false);
    for(const x of [-6.01,-.44]){
      box(x,1.52,z,.088,1.12,.088,steel);
      box(x,2.152,z,1.631,.852,.079,iron);
      sign(x,2.15,z+(z<0?.05:-.05),1.61,z<0?0:2,z<0?17:7,true);
    }
  }
  for(const x of [-20.33,21.14]){
    barrier(x,.4,.21,53.2,2.32);
    for(let j=-6;j<=6;j++){
      box(x,.41,j*4.09,.27,.822,4.083,stone,'stone','wall');
      box(x,1.347,j*4.09,.104,2.694,.118,steel);
      for(let k=0;k<7;k++)line(x,j*4.09,x,(j+1)*4.09,1.193+k*.233,.012,steel);
    }
  }
}
function forest(){
  decor=true;
  const stands=[];
  // Granite cuts on either side. More distant ridgelines are hidden
  // behind the nearer row of trees when seen from the roadway.
  for(let faceIndex=0;faceIndex<4;faceIndex++){
    const side=faceIndex%2?1:-1,trans=faceIndex>=2;
    function pos(u,h,d){return trans?[u,h,(28+d)*side]:[(21.91+d)*side,h,u]}
    let last;
    for(let j=0;j<=28;j++){
      const u=j*3.3-46.2;
      let h=7.1+sin(j*1.27+.8)*1.98+3.26*sin(j*.368)+rand(.26,1.73);
      if(trans)h=u> -10&&u<4?side<0?7.25:.33:h;
      const q=[pos(u,-.124,rand(-.19,.62)),pos(u+rand(-.8,.8),h*.38,rand(.481,2.8)),
        pos(u,h,rand(2.921,6.74)),pos(u,h*1.462,rand(9.2,16))];
      if(last)for(let i=0;i<3;i++){
        const p=last[i+1],a=q[i+1];
        face(last[i],q[i],p,p,roll()<.5?0x5a5754:0x77786d,'stone','scenery',2,2);
        face(q[i],a,p,p,roll()<.5?0x4c514f:0x6d6f66,'stone','scenery',2,2);
      }
      last=q;
      if(trans&&u> -10&&u<4)continue;
      for(let n=0;n<3;n++){
        const [x,y,z]=pos(u+rand(-1.8,1.8),n?h*.87:-.13,n?rand(4.5,8.79):rand(.441,2.623));
        const height=rand(5.4,14.8),scale=rand(.86,1.17);
        const tree=['pine','fir','scots','spruce'][Math.floor(roll()*4)];
        const width=height*scale*(tree==='fir'?.361:tree==='scots'?.419:.493);
        const angle=n?Math.atan2(-x,z)+rand(-.41,.41):rand(0,PI);
        stands.push([tree,x,y-.31,z,width,height,angle,rand(.78,1.75),n?1:2]);
      }
    }
  }
  const conifers=scenery.vegetation(plant=>{
    for(const tree of stands)plant(...tree);
    // The plough leaves shallow shoulders beyond the concrete blocks.
    for(const s of sides)for(let i=0;i<80;i++){
      const x=s<0?rand(-20.18,-19.72):rand(20.48,21.02),z=rand(-25.6,26.6);
      const h=rand(.33,1.08);
      plant(roll()>.74?'brush':'tuft',x,-.047,z,h*1.31,h,rand(0,PI),rand(.82,1.66));
    }
    for(let i=0;i<55;i++){
      const x=i%2?rand(-8.669,-8.375):rand(1.914,2.429),z=rand(-24.6,25.5);
      if(!floor.walls.some(a=>a.h>1&&abs(a.x-x)<a.w*.5+.33&&abs(a.z-z)<a.d*.5))continue;
      const h=rand(.112,.392);
      plant(i%3?'grass':'weed',x,-.02,z,h*(i%3?1.33:2.4),h,rand(0,PI),rand(1.26,2.71));
    }
  });
  conifers.name='Blackpine treeline';root.add(conifers);moving.push(conifers);slices.push(conifers);
  decor=false;
}
