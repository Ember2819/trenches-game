// Sides are ordered +Z, +X, -Z, -X. The local horizontal runs left
// to right from a reader's point of view on all four faces.
function panel(x,y,z,w,h,side,color,mat,kind,u=w/2.5,v=h/2.5,s=0,t=0){
  const X=side===0?w/2:side===2?-w/2:0,Z=side===1?-w/2:side===3?w/2:0;
  face([x-X,y-h/2,z-Z],[x+X,y-h/2,z+Z],[x+X,y+h/2,z+Z],[x-X,y+h/2,z-Z],color,mat,kind,u,v,s,t);
}
function flat(x,y,z,w,d,color,mat,kind,u=abs(w)/2.5,v=d/2.5,s=0,t=0){
  face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],color,mat,kind,u,v,s,t);
}
function box(x,y,z,w,h,d,color,mat='paint',kind='solid'){
  for(let j=0;j<4;j++)panel(x+(j===1?w/2:j===3?-w/2:0),y,z+(j===0?d/2:j===2?-d/2:0),j%2?d:w,h,j,color,mat,kind);
  flat(x,y+h/2,z,w,d,color,mat,kind);
  if(y-h/2>.01||decor)flat(x,y-h/2,z,-w,d,color,mat,kind);
}
function barrier(x,z,w,d,h,y=0){floor.walls.push({x,z,w,d,h,y})}
function block(x,z,w,d,h,color,mat='paint',y=0,kind='solid'){
  barrier(x,z,w,d,h,y);
  // Only these complete box faces can hide objects behind them. A bare
  // navigation barrier might be an open frame, a rail or a bundle of pipes.
  if(!decor&&h>.73){
    if(w>.8)floor.occlusion.add(x,z,w,0,y+h,y);
    if(d>.8)floor.occlusion.add(x,z,0,d,y+h,y);
  }
  box(x,y+h/2,z,w,h,d,color,mat,kind);
}
// Faceted tubing with optional end plates. The axis can be arbitrarily
// inclined. A tapered segment doubles as a reducer on the process lines.
function tube(a,b,r,color,n=7,cap=false,end=r,mat='paint',kind='solid'){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);
  if(l<.001)return;
  const h=Math.hypot(dx,dz),i=h?[dz/h,0,-dx/h]:[1,0,0];
  const j=[dy*i[2]/l,(dz*i[0]-dx*i[2])/l,-dy*i[0]/l];
  // Use the actual conical normal at each rim. Flat caps retain their
  // edge, even where a reducer and a gasket share the same plane.
  const slope=(r-end)/(l*l),round=r>=.058&&n>=6;
  let A,B,prev;
  for(let m=0;m<=n;m++){
    const q=cos(m*tau/n),s=sin(m*tau/n);
    const x=i[0]*q+j[0]*s,y=j[1]*s,z=i[2]*q+j[2]*s;
    const C=[a[0]+x*r,a[1]+y*r,a[2]+z*r],D=[b[0]+x*end,b[1]+y*end,b[2]+z*end];
    const normal=round?new T.Vector3(x+slope*dx,y+slope*dy,z+slope*dz).normalize():null;
    if(m){
      const du=tau*r/n/2.5;
      face(A,C,D,B,color,mat,kind,du,l/2.5,(m-1)*du,0,round?[prev,normal,normal,prev]:null);
      if(cap){
        // Planar UVs across the whole end plate. Restarting a rectangular
        // texture on every triangle produces a pinwheel at the axle.
        const u=cos((m-1)*tau/n),v=sin((m-1)*tau/n),ra=r*.4,rb=end*.4;
        face(a,C,A,A,color,mat,kind,1,1,0,0,null,[0,0,q*ra,s*ra,u*ra,v*ra]);
        face(b,B,D,D,color,mat,kind,1,1,0,0,null,[0,0,u*rb,v*rb,q*rb,s*rb]);
      }
    }
    A=C;B=D;prev=normal;
  }
}
