// Light in the galleries is worked out once, for every vertex: how much sky
// comes in at the doorways, and what the nearest two lanterns throw past the
// corners. The shader only has to follow the flames.
const cells=460,openAt=new Uint8Array(cells*cells),cellAt=k=>Math.floor((k+23)*10);
for(const [l,f,r,t] of [...cuts,...tunnels,...crawls])
  for(let j=cellAt(f+.05);j<cellAt(t+.05);j++)openAt.fill(1,j*cells+cellAt(l+.05),j*cells+cellAt(r+.05));
for(const {x,z,w,d,h,across} of floor.fittings)if(h>1){
  // Bunks throw their own shadows. Lower things are left to the contact layer.
  const a=(across?w:d)/2,b=(across?d:w)/2;
  for(let j=cellAt(z-b);j<=cellAt(z+b);j++)openAt.fill(2,j*cells+cellAt(x-a),j*cells+cellAt(x+a)+1);
}
// The share of a straight line on the plan that is clear, softened at the
// edges by counting how far it runs through earth.
function clearRun(x,z,X,Z){
  const d=Math.hypot(X-x,Z-z),n=Math.ceil(d*9);
  let lost=0,shade=0;
  for(let i=1;i<n;i++){
    const v=openAt[cellAt(z+(Z-z)*i/n)*cells+cellAt(x+(X-x)*i/n)];
    if(!v){if(++lost>3)return 0}
    else if(v===2)shade++;
  }
  return (1-lost/4)*(shade?.55:1);
}
const oil=floor.lamps.map((l,i)=>({x:l.at[0],y:l.at[1],z:l.at[2],i,under:l.under})).filter(l=>l.under),firstOil=floor.lamps.findIndex(l=>l.under);
function lightBelow(g){
  const p=g.attributes.position.array,n=Float32Array.from(g.attributes.normal.array,v=>v/127),count=p.length/3,out=new Uint8Array(count*4);
  for(let k=0;k<count;k++){
    // Stand a little off the surface, inside the gallery.
    const x=p[k*3],y=p[k*3+1],z=p[k*3+2],a=x+.16*n[k*3],b=z+.16*n[k*3+2];
    let sky=0,first=0,second=0,i0=0,i1=0;
    for(const m of mouths){
      const dx=a-m.x,dz=b-m.z,d=Math.hypot(dx,dz);
      if(d>9)continue;
      const inward=-(dx*m.nx+dz*m.nz);
      const face=inward<.1?1:sat(inward/d*1.25)*(.45+.55*sat(.5-.8*(n[k*3]*dx+n[k*3+2]*dz)/max(.1,d)));
      const e=face/(1+(max(0,inward)/1.15)**2.1)*(m.pit?1.25:1);
      if(e>sky+.004)sky=max(sky,e*clearRun(a,b,m.x-m.nx*.15,m.z-m.nz*.15));
    }
    for(const l of oil){
      const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz+.02;
      if(d2>110)continue;
      const v=(max(0,.13+(n[k*3]*dx+n[k*3+1]*dy+n[k*3+2]*dz)/Math.sqrt(d2))/(.3+d2)+.012/(1+.3*d2));
      if(v<=second)continue;
      const e=v*clearRun(a,b,l.x,l.z);
      if(e>first){second=first;i1=i0;first=e;i0=l.i-firstOil}else if(e>second){second=e;i1=l.i-firstOil}
    }
    out[k*4]=255*sat(sky);out[k*4+1]=255*Math.sqrt(sat(first/2));out[k*4+2]=255*Math.sqrt(sat(second/2));out[k*4+3]=i0+8*i1;
  }
  g.setAttribute('lit',new T.BufferAttribute(out,4,true));
}

// The three surface lamps never move and their rooms do not overlap.
// Store square-root irradiance alongside the normals. Only the changing
// strength of the flame is left for the vertex shader, even on loose grit.
function lightAbove(g){
  const p=g.attributes.position.array,n=g.attributes.normal.array;
  const energy=new Uint8Array(p.length);
  for(let i=0;i<3;i++){
    const {at,room}=floor.lamps[i];
    for(let k=0;k<p.length;k+=3){
      const dx=at[0]-p[k],dz=at[2]-p[k+2];
      if(abs(dx)>=room[0]||abs(dz)>=room[1])continue;
      const dy=at[1]-p[k+1],d2=dx*dx+dy*dy+dz*dz+.02;
      const a=sat((1-abs(dx)/room[0])/.28),b=sat((1-abs(dz)/room[1])/.28);
      const edge=a*a*(3-2*a)*b*b*(3-2*b);
      const facing=(n[k]*dx+n[k+1]*dy+n[k+2]*dz)/(127*Math.sqrt(d2));
      energy[k+i]=Math.round(127.5*Math.sqrt(edge*max(0,.16+facing)/(.3+d2)));
    }
  }
  g.setAttribute('oil',new T.BufferAttribute(energy,3,true));
}
