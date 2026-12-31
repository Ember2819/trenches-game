// The derrick tapers toward a suspended crown. Cable runs and a travelling
// block continue all the way down to the rotary table on B.
function derrick(){
  const corner=(i,y)=>{
    const k=1-.64*clamp((y-4)/22,0,1);
    return [(i===0||i===3?-1:1)*4.48*k,y,(i>1?1:-1)*4.56*k-1.33*(1-k)];
  };
  for(let j=0;j<4;j++){
    const next=(j+1)&3;
    for(let i=0;i<8;i++){
      decor=i>=3;
      const y=4+i*2.84,h=y+2.84,paint=i>=6?i%2?red:cream:yellow;
      const a=corner(j,y),b=corner(next,y),c=corner(next,h),d=corner(j,h);
      tube(a,d,i<3?.272:.188,paint,6);
      tube(a,b,i?.126:.24,paint,6);
      const mid=[(a[0]+b[0])/2,y,(a[2]+b[2])/2];
      tube(mid,d,.088,paint,5);tube(mid,c,.088,paint,5);
      if(i===1||i===5)tube(a,b,.162,cream,7);
    }
    const p=corner(j,27);
    tube(p,[p[0],27.8,p[2]],.058,steel,5);
    beacon(p[0],27.84,p[2],0xff1904,.13);
    floor.emitters.push(p[0],28,p[2],.42,.024,.004,.92);
    // Banks of sealed floodlights below the working platform.
    decor=false;
    const [x,y,z]=corner(j,7.2);
    box(x,7.19,z,1.23,.73,.32,steel);
    for(const side of sides)for(let k=0;k<2;k++){
      const Z=z+.188*(j>1?1:-1);
      box(x+.285*side,y+(k?.178:-.178),Z,.448,.249,.067,0xfff2c7,'bulb','glow');
    }
    floor.emitters.push(x,7.18,z+.21*(j>1?1:-1),.39,.31,.182,1.49);
  }
  for(const [y,w,z] of [[4.14,10,0],[10.08,9.18,-.32],[19.12,6.49,-.82],[26.85,4.75,-.89]]){
    decor=y>11;
    for(const s of sides){
      box(s*(w-.76)/2,y,z,.93,.32,w,ochre);
      box(0,y,z+s*(w-.76)/2,w,.32,.93,ochre);
      if(y>7){
        railing(s*w/2,z-w/2,s*w/2,z+w/2,y+.16,yellow,false);
        railing(-w/2,z+s*w/2,w/2,z+s*w/2,y+.16,yellow,false);
      }
    }
  }
  for(let j=0;j<7;j++){
    const x=(j-3)*.187;
    tube([x,12.41,-1.54],[x,26.96,-1.54],.031,black,5);
    tube([x-.06,26.9,-1.54],[x+.06,26.9,-1.54],.74,steel,9,true);
  }
  decor=false;
  box(0,11.57,-1.54,1.5,2.48,1.3,red);
  box(0,11.37,-1.54,1.54,.37,1.36,cream);
  tube([0,8.1,-1.57],[0,10.39,-1.57],.62,yellow,10,true);
  for(let j=0;j<5;j++)tube([0,8.3+j*.32,-1.57],[0,8.47+j*.32,-1.57],.663,black,9);
  box(-2.24,5.38,4.38,3.29,2.49,2.34,0xddddcc,'plate');
  for(const s of [-1,0,1]){
    box(-2.24+.968*s,5.7,5.586,.86,1.06,.111,black);
    box(-2.24+.968*s,5.7,5.65,.756,.91,.031,s===0?0xc5b791:marine,'bulb','glow');
  }
  box(-2.24,6.68,4.39,3.57,.193,2.59,steel);
  box(2.37,4.9,4.49,4.02,1.7,.28,marine);sign(2.37,4.9,4.65,3.35,0,0);
  for(const s of sides)for(let i=0;i<5;i++){
    const x=s*(3.33-.33*i);
    tube([x,4.36,-3.7],[x*.72,11.95,-3.2],.127,silver,6,true);
  }
}
// Triangular lattice with continuous chords and alternating diagonal bracing.
function boom(a,b,r,c){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dz),steps=Math.ceil(h/1.79);
  const at=(j,k)=>{
    const t=j/steps,s=(k===2?0:k===0?-1:1)*r*(1-.44*t);
    return [a[0]+dx*t+s*dz/h,a[1]+dy*t+(k===2?1.65*r*(1-.44*t):0),a[2]+dz*t-s*dx/h];
  };
  for(let i=0;i<steps;i++)for(let k=0;k<3;k++){
    const l=(k+1)%3;
    tube(at(i,k),at(i+1,k),.09,c,6);
    tube(at(i,k),at(i,l),.047,c,5);
    tube(at(i+(i&1),k),at(i+1-(i&1),l),.054,c,5);
  }
}
function crane(){
  const x=-15.09,z=2.89;
  decor=false;
  barrier(x,z,2.37,2.33,7.5);
  tube([x,.01,z],[x,6.72,z],1.28,yellow,14,true,1.02);
  for(const k of [.15,.42,2.48,5.65,6.6])tube([x,k,z],[x,k+.168,z],k>4?1.24:1.38,steel,14,true);
  for(const s of sides)box(x,7.24,z+s*1.18,3.55,1.36,.23,ochre);
  box(x,7.19,z,3.67,1.21,2.7,yellow,'plate');
  ladderRun(x,z+1.35,.18,6.6);
  box(x+1.4,8.3,z+1.47,1.96,1.98,1.9,yellow);
  for(const s of sides){
    box(x+1.4+s*.98,8.47,z+1.51,.08,1.25,1.47,marine);
    box(x+1.4,8.47,z+1.51+s*.94,1.5,1.25,.08,marine);
    tube([x-.92,7.69,z+s*.92],[x+.72,13.7,z+s*.62],.16,yellow,6);
    tube([x+1.89,7.53,z+s*.92],[x+.72,13.7,z+s*.62],.158,yellow,6);
    tube([x+.72,13.7,z+s*.62],[-29.34,15.42,12.23+s*.35],.038,black,5);
    tube([x+.72,13.7,z+s*.62],[-22.16,12.27,7.48+s*.62],.047,black,5);
  }
  box(x+1.38,9.32,z+1.51,2.07,.2,2.066,yellow);
  decor=true;
  boom([x-.5,8.33,z],[-29.36,14.73,12.24],.85,yellow);
  tube([-29.36,14.7,12.24],[-29.36,5.33,12.24],.037,black,5);
  for(const s of sides)tube([-29.36+s*.23,14.7,12.24],[-29.36+s*.11,5.3,12.24],.027,black,5);
  box(-29.36,5.07,12.24,.55,.88,.62,yellow);
  ring(-29.36,4.38,12.24,.26,.071,black,0);
  beacon(-29.36,15.36,12.24,0xff3700,.14);
}
const flare=[33.51,10.37,4.25];
function flareStack(){
  // The three chords sit on a casting inside the handrail. The main
  // gas line rises through the casting, with a shutoff on the deck side.
  decor=false;
  const x=16.93,z=-.39;
  block(x,z,1.34,2.61,1.57,0x9b432a,'plate');
  box(x,1.62,z,1.52,.22,2.74,steel);
  box(x,.13,z,1.49,.25,2.74,black);
  for(const s of sides){
    const Z=z+1.05*s;
    box(x,1.83,Z,1.46,.25,.23,yellow);
    box(x-.64,.82,Z,.16,1.51,.17,ochre);
    tube([x,1.82,Z],[x,3.36,z],.13,0x9b432a,7);
    for(const k of sides)tube([x+.48*k,1.73,Z],[x+.48*k,2.03,Z],.065,steel,6,true);
    for(let i=0;i<4;i++)box(x-.65,.33+.32*i,Z,.169,.12,.18,black);
  }
  path([[x-.77,.46,z-.21],[x-.77,1.12,z-.21],[x-.57,1.34,z-.21]],.097,steel,8);
  tube([x-.8,1.09,z-.21],[x-1.02,1.09,z-.21],.104,black,7,true);
  handwheel(x-1.03,1.09,z-.21,.22,red,0);
  sign(x-.69,1.11,z+.54,.64,3,7);
  tube([x,1.68,z],[x,2.24,z],.267,steel,9,true);
  tube([x,1.82,z],[x,1.96,z],.37,black,10,true);
  boom([x,1.84,z],[33.5,8.9,4.25],.97,0x98543b);
  for(const s of sides)tube([17.7,-2.54,s*3.22],[25.74,5.75,2+s*.47],.206,steel,7,true);
  tube([x,2.11,z],[33.5,9.48,4.25],.239,steel,9,true);
  for(let j=1;j<6;j++){
    const point=q=>[x+q*(33.5-x),2.11+q*7.37,z+q*(4.25-z)];
    tube(point(j/6),point(j/6+.007),.318,black,9,true);
  }
  decor=true;
  tube([33.51,9.01,4.25],flare,.29,black,9,true,.35);
  for(const k of [.06,.24,.42,.61])tube([flare[0],10.29-k,4.25],[flare[0],10.37-k,4.25],.42,silver,10,true);
  floor.emitters.push(34.35,11.11,4.25,.98,.35,.08,2.48);
}
function lifeboat(x,z){
  for(const t of sides){
    const j=z+t*1.98;
    path([[x+2.4,-1.17,j],[x+1.6,3.1,j],[x+1.16,3.96,j],[x-.68,3.96,j]],.142,yellow,6);
    tube([x,3.98,j],[x,2.21,j],.038,black,6);
  }
  for(const a of [-1,1]){
    const p=z+a*2.21;
    tube([x,1.31,z],[x,1.31,p],1.17,orange,14);
    tube([x,1.31,p],[x,1.31,z+a*3.41],1.17,orange,14,false,.71);
    tube([x,1.31,z+a*3.41],[x,1.31,z+a*3.89],.71,orange,14,true,.14);
    for(let j=-2;j<3;j++)box(x+1.076*a,1.787,z+.8*j,.087,.42,.65,marine);
    box(x+1.156*a,1.192,z,.121,.14,4.69,rubber);
    sign(x+1.16*a,1.46,z,1.17,a>0?1:3,8);
    ring(x,1.31,z+a*2.25,1.166,.048,black,2,14);
  }
}
function towers(){
  decor=false;
  derrick();crane();flareStack();lifeboat(-19.72,-9.35);lifeboat(-19.72,-17.88);
  decor=false;
  // Two racks turn into the manifold at each process bank. The lines
  // keep their order as they turn toward the control equipment above C.
  for(const s of sides){
    for(let j=0;j<4;j++){
      const x=s*(9.41+.51*j),y=3.89+(j%2)*.13,c=[silver,red,cream,blue][j];
      const rear=-14.16-j*.63,X=s<0?-9.375-j*.52:11.365+j*.52;
      const z=s<0?2.48:5.17,r=.47;
      const Z=s<0?z-r:1.33;
      tube([x,y,Z],[x,y,rear+r],.176,c,8,true);
      const bend=[],end=[];
      for(let i=0;i<=5;i++){
        const t=i*PI/10;
        end.push([x-s*r*(1-cos(t)),y,rear+r*(1-sin(t))]);
        bend.push([X,y-r*(1-cos(t)),z-r*(1-sin(t))]);
      }
      if(s>0){
        path([[x,y,Z-.04],[x,y,Z+.31],[X,y,z-r-.39],[X,y,z-r+.018]],.176,c,8);
      }else tube([x,y,Z-.1],bend[0],.176,c,8,true);
      path(bend,.179,c,8);path(end,.179,c,8);
      tube(end[5],[s*7.24,y,rear],.176,c,8,true);
      tube([s*7.54,y,rear],[s*7.81,y,rear],.289,black,9,true);
      tube([X,y-r,z],[X,.84+.34*j,z],.176,c,9,true);
      riserJoin(X,2.49,z,c);
      tube([X,3.23,z],[X,3.34,z],.208,steel,10,true);
      for(let t=-12.9;t<Z;t+=3.66)tube([x,y,t],[x,y,t+.109],.217,steel,8,true);
    }
    for(const z of [-14.7,-9.73,-5.5,.4,5.83]){
      const x=10.21*s;
      box(x,3.58,z,3.51,.22,.21,ochre);
      // A cantilever back to the inboard stanchion supports the rack.
      tube([x+s*.63,3.51,z],[s*8.51,2.68,z],.086,yellow,6,true);
      if(z!==-14.7){
        const X=s*8.51;
        stanchion(X,z,3.57,.08);barrier(X,z,.21,.25,3.56);
      }else{
        box(s*8.12,3.5,z,1.12,.26,.28,yellow);
        tube([s*8.54,2.68,z],[s*7.68,2.68,z],.096,steel,8,true);
      }
      if(z<0)luminaire(x,3.36,z,1.21,z===-9.73);
    }
  }
  // Link two inaccessible upper galleries, with hanging cable trays.
  for(const z of [-7.17,6.73]){
    box(0,4.2,z,17.55,.29,1.39,ochre);
    for(const s of sides){
      railing(-8.61,z+s*.62,8.61,z+s*.62,4.34,yellow,false);
      for(let j=0;j<3;j++)tube([8.53*s,3.1,z+j*.16],[8.53*s,4.22,z+j*.16],.081,steel,6);
      tube([8.5*s,3.13,z],[6.34*s,4.11,z],.14,yellow,5);
      tube([4.62*s,3.77,z],[4.62*s,4.16,z-s*.19],.143,yellow,6);
      luminaire(4*s,3.93,z,1.28,z>0);
    }
    for(let j=0;j<3;j++)tube([-8.55,3.925,z+j*.234-.19],[8.55,3.925,z+j*.234-.19],.086,[steel,red,silver][j],6);
    for(let j=-3;j<=3;j++)box(j*2.67,3.84,z,.082,.112,1.01,steel);
  }
  decor=true;
  // Radio mast, radome and exhaust stacks above the control building.
  for(let j=0;j<3;j++){
    const x=9.21+j*1.12,h=11+j*.84;
    tube([x,-1,-22.69],[x,h,-22.69],.43,silver,10);
    for(let k=0;k<3;k++)tube([x,h-k*.84,-22.69],[x,h-k*.84+.74,-22.69],.45,k%2?cream:red,10);
    tube([x,h+.72,-22.69],[x,h+.86,-22.69],.53,black,10,true);
  }
  tube([-1.21,7,-16],[-1.21,15.9,-16],.14,cream,7);
  for(let j=0;j<6;j++)tube([-2.28,10+j,-16],[-.14,10+j,-16],.038,red,5);
  beacon(-1.21,15.92,-16,0xff4121,.14);
  for(const s of sides)tube([-1.21+3.5*s,7.2,-16],[-1.21,14,-16],.028,black,4);
  tube([6.4,7,-17],[6.4,10.1,-17],.36,steel,7);
  for(let k=-3;k<4;k++){
    const r=k=>1.18*Math.sqrt(max(0,1-k*k/16));
    tube([6.4,10.09+.285*k,-17],[6.4,10.09+.285*(k+1),-17],r(k),cream,12,k===-3,r(k+1));
  }
  for(const s of sides){
    for(let i=0;i<4;i++){
      const z=-17+i*11.4;
      tube([s*16.8,sea-4,z],[s*16.8,-.63,z],1.69,yellow,11,true);
      for(const t of sides)tube([s*16.9,-5.33,z],[s*17.72,-.61,z+t*4.05],.36,ochre,6);
    }
    box(s*17.72,-.77,0,.39,1.48,43.45,ochre);
    box(0,-.77,s*21.71,35.85,1.48,.36,ochre);
  }
  decor=false;
}
