// One street-sized plate. Most of the texels go to the approach between the
// wreck and the ambulance bay. Pixel coordinates match tools/bake-street.py.
const surface=new T.Texture(streetPlate);
surface.colorSpace=T.SRGBColorSpace;surface.anisotropy=4;
surface.needsUpdate=true;
material('street',surface,{},false,false);
const columns=[[-17.5,0],[-10,160],[-6,384],[6,1664],[10,1888],[17.5,2048]];
const rows=[[13,0],[15,96],[17,304],[23,928],[27,1152]];
for(let i=1;i<columns.length;i++)for(let j=1;j<rows.length;j++){
  const [x,u]=columns[i-1],[X,U]=columns[i],[z,v]=rows[j-1],[Z,V]=rows[j];
  quad('street',white,[x,0,Z],[X,0,Z],[X,0,z],[x,0,z],
    (U-u)/2048,(V-v)/1152,u/2048,1-V/1152);
}

// The blast peeled up one side of the repair. Sections of the wearing
// course are still attached at the back. Their crumbling edges expose
// tar and aggregate, with a few loose fragments tipping down into the cut.
const saved=seed;seed=0x51a3e7;
function lip(x,z,w,d,rise,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const pt=(u,h,v)=>[x+u*c+v*s,h,z+v*c-u*s];
  const n=Math.ceil(w/.078),shade=rand(.78,1.1);
  let prev;
  for(let i=0;i<=n;i++){
    const t=i/n,end=i===0||i===n;
    const u=w*(t-.5),v=d*(end?rand(.04,.36):rand(.32,.61));
    const h=rise*(end?rand(.14,.64):rand(.66,1.04));
    const edge=pt(u,h*.56,v),base=pt(u,-.01,v+rand(-.03,.023));
    const high=pt(u,h,v-rand(.017,.044)),back=pt(u,-.009,-d*rand(.24,.64));
    if(prev){
      const [a,b,f,g]=prev;
      // Match the exposed top to the adjoining asphalt.
      quad('street',white,f,high,back,g,0,0,0,0,shade,1);
      const batch=batches.street[0],p=batch.data;
      for(let j=(batch.verts-4)*stride;j<batch.verts*stride;j+=stride){
        p[j+9]=.5+(p[j]-.22*d*s)*1280/(12*2048);
        p[j+10]=1-(96+(p[j+2]-.22*d*c-15)*104)/1152;
      }
      quad('wall',0x6d6960,a,base,edge,b,.035,h*.66,u,z,.32,.86);
      quad('wall',0x93897a,b,edge,high,f,.026,.018,u,z,.54,rand(.76,1));
    }
    prev=[base,edge,high,back];
    if(end)quad('wall',0x696258,...(i?[back,high,edge,base]:prev),.046,.09,x,z,.59,.78);
  }
  flat('ao',0x241d17,x,z,w*1.88,d*2.15,.006,yaw);
}
lip(-2.52,18.02,.69,.42,.154,.81);
lip(-2.07,17.82,.32,.33,.078,.18);
lip(-2.82,18.57,.51,.31,.087,1.27);
lip(-1.49,17.99,.55,.49,.116,-.63);
lip(-1.29,18.17,.27,.23,.068,-1.55);
lip(-2.26,18.85,.36,.18,.048,-2.82);
lip(4.72,20.67,.45,.23,.05,1.38);
lip(5.35,21.73,.44,.29,.078,-2.62);

// Finer fragments thin out along the direction of travel. Leave a clear
// crossing through the centre, with masonry caught at the kerb and wreck.
function trail(x,z,dx,dz,spread,n,size,tar=false){
  for(let i=0;i<n;i++){
    const t=rng(),k=size*rand(.4,1.15)*(1-.73*t),a=rng()*tau,r=spread*Math.sqrt(rng());
    const X=x+t*dx+r*Math.sin(a),Z=z+t*dz+r*Math.cos(a);
    const color=tar?pick([0x635b53,0x938675,0x786f64,0x49433d]):pick([rock,0x958575,0xa99780]);
    if(k>.064)flat('ao',0x211b15,X,Z,k*2.2,k*1.85,.007,a);
    rubbleChip(X,0,Z,k*rand(.94,1.54),k*rand(.5,.97),k*rand(.2,.46),a,color,false);
  }
}
trail(-2.68,18.24,.88,.19,.37,18,.26,true);
trail(-1.54,18.16,.1,.64,.25,17,.235,true);
trail(-2.29,18.84,-.63,.72,.42,11,.16,true);
trail(-1.32,18.14,.88,.71,.27,11,.13,true);
trail(-1.53,17.79,.71,-.64,.24,9,.14,true);
trail(5.23,21.63,-.54,-1.54,.25,17,.17,true);
trail(-2.9,16.25,1.66,.9,.34,13,.19);
trail(2.56,16.35,-.78,1.3,.32,11,.15);
trail(-4.11,19.55,.96,3.36,.45,16,.21);
trail(8.98,21.99,-2.51,1.48,.51,13,.24);
trail(-10.32,16.04,3.29,1.64,.59,16,.21);
seed=saved;
