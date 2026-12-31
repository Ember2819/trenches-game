// A damaged telephone line marks the way back to the signals bunker.
// Put every foot in standing earth. Keep the wire out of jumping reach
// except where its severed end drops back down the pole.
{
  const pitch=[.044,.032,.022],split=[.26,.17,.098],porcelain=[.38,.42,.32],rubber=[.022,.019,.017];
  const line=[
    [-2.4,19.9,4.88,-.092,.027],[-1.13,7.61,4.17,.186,-.096],
    [-1.94,-3.053,3.56,-.24,.274],[-1.66,-12.73,4.31,.109,.036],[-2.16,-20.72,4.92,-.05,-.025]
  ];
  const spans=[];
  floor.windTies=[];
  for(const [i,[x,z,h,yaw,tilt]] of line.entries()){
    const base=crown(x,z),turn=turned(0,yaw,tilt);
    const where=(u,v,w=0)=>P(u,v,w).applyEuler(turn).add(P(x,base+h,z));
    const at=y=>P(x,base+y,z);
    // Knot a short marker to the downslope face of each post.
    floor.windTies.push([x+.123,base+1.36,z,.119,.56,i]);
    rod(at(-.24),at(1.56),.134,.118,pitch,10);
    rod(at(1.55),at(h+.29),.12,.092,board3,10);
    rod(at(h+.28),at(h+.333),.094,.006,split,10);
    floor.walls.push({x,z,w:.202,d:.202,y:base-.12,h:h+.43});
    for(const y of [.22,.31,1.49,h-.625])rod(at(y),at(y+.045),.134-.006*y,.134-.006*y,steel,9);
    block(where(0,0,.12),turn,2.064,.134,.11,board3);
    block(where(0,0,.18),turn,.256,.11,.024,rust);
    const sockets=[];
    for(const s of [-1,1]){
      rod(at(h-.53),where(s*.657,-.035,.146),.021,.016,rust,5);
      for(const k of [.416,.906]){
        const p=t=>where(s*k,t,.123);
        rod(p(.047),p(.145),.018,.022,steel,5);
        rod(p(.122),p(.19),.057,.031,porcelain,7);
        rod(p(.19),p(.228),.037,.023,porcelain,7);
        rod(p(.213),p(.25),.041,.001,porcelain,7);
        sockets.push(p(.193));
      }
    }
    spans.push(sockets);
    if(i===0||i===line.length-1||i===2){
      // Service box with a loose coil and a pair of downleads.
      const point=(dx,y)=>P(x+dx,base+y,z+.176);
      block(point(0,1.831),turned(0,0,0),.302,.426,.149,steel);
      block(point(0,1.831),turned(0,0,0),.271,.394,.172,[.097,.112,.075]);
      for(const s of [-1,1]){
        const from=sockets[s===1?2:0],to=point(s*.051,2.015);
        strand(corner4(x,z),[from,from.clone().add(P(s*.087,-.28,.214)),point(s*.125,h-.499),to],.011,rubber);
      }
      const coil=[];
      for(let j=0;j<55;j++){
        const t=j*.409;
        coil.push(point(.113*cos(t),1.34+.193*sin(t)).add(P(0,0,.002*j)));
      }
      strand(corner4(x,z),[point(.045,1.639),...coil,point(.018,.99),at(.015)],.011,rubber);
    }
  }
  for(let i=1;i<spans.length;i++)for(let j=0;j<4;j++){
    const a=spans[i-1][j],b=spans[i][j];
    const cut=i===3&&(j===0||j===3),sag=rand(.388,.711)+(i===2&&j===1?.51:0);
    if(cut){
      for(const [end,s] of [[a,-1],[b,1]]){
        const points=[];
        for(let k=0;k<=12;k++){
          const t=k/12;
          points.push(end.clone().add(P(.21*t+.063*sin(7*t),-(j===0?1.43:2.22)*t,s*(.67*t+.146*sin(5*t)))));
        }
        strand(corner4(end.x,end.z),points,.009,rubber);
      }
    }else{
      const points=[];
      for(let k=0;k<=18;k++){
        const t=k/18,w=4*t*(1-t);
        points.push(a.clone().lerp(b,t).add(P(.109*w,-sag*w,0)));
      }
      if(j===1||j===3){
        const p=points[j===1?10:8];
        floor.windTies.push([p.x,p.y,p.z,j===1?.185:.086,j===1?.745:.38,i+j]);
      }
      strand(corner4(a.x,a.z),points,j===1?.012:.009,rubber);
    }
  }
}
