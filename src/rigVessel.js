// A platform supply vessel holding station to starboard. Hull, deck
// equipment and the wheelhouse share one batch. The second is for lights.
const tender=new T.Group();
tender.name='Standby vessel';
const hullCenter=[55,-12];
function supplyVessel(){
  makingHull=true;
  const redHull=0xa73820,whiteHull=0xd6dfd6;
  // Hull sections at the waterline and along the raised bow.
  const frames=[[-13,3.42,2.1],[-11.9,3.84,2.1],[4.9,3.84,2.1],[8,3.74,3.3],[11.2,2.41,3.7],[13.3,.14,4.04]];
  for(let j=1;j<frames.length;j++){
    const [z,w,h]=frames[j-1],[Z,W,H]=frames[j];
    for(const s of sides){
      const p=(t,y)=>[s*(w+t),y,z],q=(t,y)=>[s*(W+t),y,Z];
      for(const [bottom,top,c] of [[-3.2,.16,black],[.16,.91,redHull],[.91,.976,black],[.976,1,cream]]){
        const a=bottom<0?bottom:bottom*h,b=bottom<0?bottom:bottom*H;
        const u=p(bottom<0?-1:0,a),v=p(0,top*h),k=q(0,top*H),l=q(bottom<0?-1:0,b);
        if(s>0)face(u,v,k,l,c);
        else face(l,k,v,u,c);
      }
      if(j<=2)railing(s*w,z,s*W,Z,h,steel,false);
      else tube(p(0,h+.26),q(0,H+.26),.12,cream);
    }
    face([-w,h,z],[-W,H,Z],[W,H,Z],[w,h,z],teal);
  }
  panel(0,.31,-13,6.84,3.59,2,redHull);
  for(const s of sides){
    for(let i=0;i<5;i++)box(3.84*s,1.25,-11.4+i*3.6,.27,1.9,.52,rubber);
    box(s*3.34,3.73,4.83,.64,3.59,5.34,whiteHull);
    box(3.55*s,5.38,3.31,.95,1.4,1.31,redHull);
    box(3.61*s,5.86,3.31,1.08,.59,1.42,black);
    box(3.47*s,6.34,5.3,.14,1.33,4.32,marine);
    box(3.54*s,6.39,5.46,.09,.69,2.38,0xffce80,'bulb','glow');
    for(let j=0;j<4;j++)box(3.61*s,6.4,4.33+.72*j,.14,1.05,.09,steel);
    tube([s*3.4,2,-11.79],[s*3.4,6,-11.79],.088,steel,5);
    beacon(3.4*s,6,-11.79,s<0?0xff2113:0xb2ffac,.133);
    tube([2.51*s,7.6,4.71],[2.51*s,9.4,4.71],.07,steel,5);
    beacon(s*2.51,9.4,4.71,0xe9f9ff,.152);
  }
  box(0,3.72,5.5,6.01,3.41,6.57,whiteHull);
  box(0,5.39,5.33,7.8,.26,6.17,red);
  box(0,6.39,5.31,6.86,1.75,4.89,whiteHull);
  box(0,7.31,5.29,7.5,.34,5.43,cream);
  for(const s of sides)for(let j=-2;j<=2;j++)
    box(1.23*j,6.46,5.31+s*2.45,1.09,1.04,.14,j%2?marine:0xffe3a2,j%2?'paint':'bulb');
  tube([0,7.4,5],[0,12.71,5],.192,whiteHull,6);
  for(const h of [9.2,11.1])tube([-1.4,h,5],[1.4,h,5],.11,steel,5);
  beacon(0,12.71,5,0xff4a19,.22);
  for(const s of sides)tube([s*2.34,7.3,5],[0,10.56,5],.061,black,4);
  for(let j=0;j<3;j++)box(j%2?1:-.73,3.27,-1.15-j*3.71,4.38,2.31,3.33,[orange,blue,ochre][j]);
  makingHull=false;root.add(tender);
}
function moveTender(t){
  // Average the dominant wave at the bow, stern and along both sides.
  // The short chop breaks against the hull without moving the whole ship.
  const [x,z]=hullCenter,phase=(.95*x-.31*z)*.305-t*1.76;
  const base=sin(phase),roll=cos(phase);
  const second=(.62*x-.78*z)*.486-t*2.19;
  tender.position.set(x+.36*roll,sea+.87*base+.14*sin(second),z-.47*roll);
  tender.rotation.set(.082*roll-.022*cos(second),-.18,.13*roll+.031*cos(second));
  tender.updateMatrixWorld();
}
