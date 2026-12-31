// Lay out the two halves in pairs. The dugouts turn through 180 degrees,
// and the fittings on both sides have the same room to pass.
function dressAshline({root,floor,clearRun},{crown,face}){
  let seed=72142;
  function rand(a,b){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  }
  const buried={shade:false,gain:1.03,tint:0xc8c0af,range:29};
  scenery.build(floor,put=>{
    // Below the board, leave the chart, phone and oil lamp accessible.
    put('trunk',-.997,-1.771,1,.003,1.034,{solid:true});
    put('radio',-.971,-1.75,2,.471,1.006,{gain:1.16});
    put('ammo',-.554,-1.795,86,.471,1);
    put('ammo',-.53,-1.654,81,.471,.986);
    put('binoculars',-1.438,-1.756,-6,.48,1.21,{gain:1.27});
    put('boots',2.242,1.879,-101,.009,.971);
    put('spade',2.533,1.381,-82,-.042,1.23,{pitch:-16,range:19});
    for(const s of [-1,1]){
      function place(name,x,z,angle,y,scale,options){
        put(name,x*s,z*s,angle+(s===1?0:180),y,scale,options);
      }
      // Field dressings on the boxes behind the casualty litter.
      place('medkit',4.989,17.642,173,.894,1.052);
      place('tape',5.121,17.642,0,1.001,1.24);
      place('tape',5.175,17.667,0,1.001,1.05);
      place('water',5.22,17.983,155,.895,1.184,{gain:.47});
      place('tape',6.357,15.175,0,1.297,1.35);
      place('water',6.494,15.104,61,1.297,.947,{gain:.32});
      place('crutches',7.707,15.204,-11,.004,.926,{pitch:-8});
      place('boots',5.946,15.714,12,.007,.824);
      // Barracks. The stove sits outside the path into the low drift.
      place('stove',13.597,14.56,9,0,.921,{solid:true});
      place('boots',11.646,11.586,-29,.004,.941);
      place('mask',14.774,12.719,-90,.599,.994,{mount:.195,gain:1.27});
      place('thermos',9.678,18.968,-120,.616,.972);
      place('can',13.974,14.61,96,.008,.95);
      place('radio',12.767,13.056,-139,.696,.853,{gain:.62});
      place('chest',14.538,13.995,-91,.009,.926);
      place('ammo',9.827,18.99,-175,.617,.941);
      place('ammo',9.93,18.984,-178,.617,.93);
      place('water',10.193,19.014,179,.617,.964);
      place('ammo',16.987,5.415,-90,.617,.919);
      place('ammo',16.987,5.548,-92,.617,.974);
      place('torch',17.035,5.226,-101,.617,.927);
      place('spade',16.901,4.574,-89,.003,1.119,{pitch:-15});
      // Work stations on the protected side of the trench.
      place('spade',-1.132,15.47,81,-.078,1.164,{pitch:-15});
      place('chest',-.977,17.783,88,-.017,.852,{solid:true});
      place('ammo',-.956,17.617,86,.239,1);
      place('ammo',-.932,17.767,94,.239,1);
      place('can',1.149,17.968,-102,-.007,1.047,{solid:true});
      const bed=face(-5*s,.604,6.893*s,0,-s);
      place('spade',-4.519,bed.z*s+.17,-12,-.041,1.145,{pitch:-19});
      place('can',-3.971,10.574,-157,-.035,.931);
      // Fall of timber just beyond the lip. No changes to the usable
      // step height in the trenches, including on the fighting platforms.
      for(const [x,z,a,h] of [[1.797,12.13,-95,.91],[4.897,7.55,26,.78],[-9.537,-.712,-33,.801],
        [13.085,7.615,63,.949],[18.14,14.643,-16,.92],[15.779,18.927,-14,1.025]]){
        const y=crown(x*s,z*s);
        if(y>2.34)place('log',x,z,a,y-.24,h,buried);
      }
      for(const [x,z,a,h] of [[-1.515,12.679,105,.808],[3.731,8.347,156,.931],[-7.38,5.395,16,.96],
        [-13.831,-2.924,-31,.922],[-4.018,1.586,25,.723],[7.21,10.702,-61,1.12],[19.956,16.48,19,.863]]){
        const y=crown(x*s,z*s);
        if(y>2.22)place('stump',x,z,a,y-.16,h,buried);
      }
    }
    for(const [x,z,r] of floor.trees){
      const y=crown(x,z);
      if(y<2.13||Math.abs(x)>17&&Math.abs(z)<10)continue;
      if(r>.263)put('stump',x,z,rand(0,360),y-.159,r*3.063,buried);
      if(rand(0,1)<.47)put('roots',x,z,rand(0,360),y-.058,[1.15,1.42,1.1],buried);
    }
  });
  // The same lanterns that light the boards can be extinguished during
  // a match. Store lamp and irradiance in the two spare attribute bytes.
  for(const {light,mesh,items} of floor.scenery.batches){
    const {position:p,normal:n}=mesh.geometry.attributes,a=light.array;
    for(const it of items){
      const {x,y,z}=it.center;
      it.under=!!floor.under(x,z,y);
      if(y>2.32)continue;
      let best=0,index=-1,strength;
      for(const [i,lamp] of floor.lamps.entries()){
        if(!!lamp.under!==it.under)continue;
        const [X,Y,Z]=lamp.at,dx=X-x,dz=Z-z;
        if(Math.abs(dx)>lamp.room[0]||Math.abs(dz)>lamp.room[1])continue;
        const reach=clearRun(x,z,X,Z);
        const e=reach/(.32+dx*dx+dz*dz+(Y-y)**2);
        if(e>best){best=e;index=i;strength=reach}
      }
      if(index<0)continue;
      const [X,Y,Z]=floor.lamps[index].at;
      for(let i=it.vertex;i<it.vertex+it.model.nv;i++){
        const dx=X-p.getX(i),dy=Y-p.getY(i),dz=Z-p.getZ(i);
        const d=dx*dx+dy*dy+dz*dz+.01;
        const incidence=(dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i))/Math.sqrt(d);
        const e=(.165+Math.max(0,incidence))/(.33+d);
        const energy=it.gain*strength*(it.under?2.16:1.31)*e;
        a[8*i+3]=Math.round(255*Math.sqrt(Math.min(1,energy/6)));
        a[8*i+7]=index+1;
      }
    }
  }
  // Low, dry growth is confined to intact banks. Clear the mouths of
  // ladders and the duckboards so silhouettes stay readable at eye level.
  const tufts=scenery.vegetation(plant=>{
    for(const {x,z,X,Z,nx,nz,under} of floor.backing){
      if(under)continue;
      const count=Math.ceil(Math.hypot(X-x,Z-z)*1.28);
      for(let k=0;k<count;k++){
        const t=rand(.04,.96),step=rand(.18,1.04);
        const u=x+(X-x)*t-nx*step,v=z+(Z-z)*t-nz*step,y=crown(u,v);
        if(y<2.45||floor.pits.some(([l,f,r,b])=>u>=l-.2&&u<=r+.2&&v>=f-.2&&v<=b+.2))continue;
        const h=rand(.23,.59),weed=rand(0,1)<.194;
        plant(weed?'weed':rand(0,1)<.5?'tuft':'grass',u,y-.092,v,weed?h*3.34:h*1.36,h,
          rand(0,Math.PI),rand(.19,.43),2,[1.26,.89,.78]);
      }
    }
  });
  root.add(tufts);
}
