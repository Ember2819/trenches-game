// Project the same large faces used in puddles along the average rain
// vector. A texel covers 12.5 cm. Its value is the height at which a
// falling drop meets steel. The field is built once, even for a rematch.
function rainCover({p,i}){
  const n=384,span=48,scale=n/span,grid=new Uint8Array(n*n);
  const points=new Float32Array(p.length);
  for(let j=0;j<p.length;j+=3){
    const y=p[j+1];
    points[j]=scale*(p[j]+.375*y)+n/2-.5;
    points[j+1]=y*8;
    points[j+2]=scale*(p[j+2]-.125*y)+n/2-.5;
  }
  for(let j=0;j<i.length;j+=3){
    const a=3*i[j],b=3*i[j+1],c=3*i[j+2];
    const x=points[a],z=points[a+2],y=points[a+1];
    if(max(y,points[b+1],points[c+1])<1.5)continue;
    const X=points[b],Z=points[b+2],u=points[c],v=points[c+2];
    const x0=max(0,Math.ceil(min(x,X,u))),x1=min(n-1,max(x,X,u));
    const z0=max(0,Math.ceil(min(z,Z,v))),z1=min(n-1,max(z,Z,v));
    const det=(X-x)*(v-z)-(Z-z)*(u-x);
    if(abs(det)<.0001||x0>x1)continue;
    const dx=(v-z)/det,ex=(z-Z)/det;
    for(let row=z0;row<=z1;row++){
      let l=dx*(x0-x)+(x-u)/det*(row-z),r=ex*(x0-x)+(X-x)/det*(row-z);
      for(let col=x0;col<=x1;col++,l+=dx,r+=ex){
        if(l<-.0001||r<-.0001||l+r>1.0001)continue;
        const k=col+row*n,h=y+l*(points[b+1]-y)+r*(points[c+1]-y);
        grid[k]=max(grid[k],min(255,Math.ceil(h)));
      }
    }
  }
  const tex=new T.DataTexture(grid,n,n,T.RedFormat);
  tex.needsUpdate=true;
  return tex;
}
