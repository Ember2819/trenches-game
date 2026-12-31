// Ashline, in world metres. Two short lines face each other across eighteen
// metres of ground, joined by a warren of narrow cuts. Declare where a person
// can walk. Everything between the cuts is standing earth, well over head
// height, so nobody can see further than the next corner. Behind each line a
// gallery has been dug into the hill, with a bunk room, an aid post and one
// shaft with a ladder up to the open ground.
function ashPlan(){
  const walls=[],trees=[],sacks=[],logs=[],boards=[],pools=[],props=[];
  const solid=(x,z,w,d,h,y=0)=>walls.push({x,z,w,d,h,y});
  // West, north, east and south edges. Turn the whole half through 180
  // degrees for the other side: neither line has the better ground.
  const half=[
    [-1.7,14.2,1.7,18.6],[-1,10.6,1,14.4],[-6,8.8,6.6,10.8],              // Assembly bay, sap, fire trench
    [-6,6,-4,10.8],[-11.8,6,-4,8],[-11.8,1.4,-9.8,8],[-13.7,1.4,-9.8,3.4], // West flank, one traverse at a time
    [-13.7,-3.7,-11.7,3.4],[-13.7,-3.7,-7.6,-1.7],[-9.6,-7.7,-7.6,-1.7],
    [-9.6,-7.7,-4.6,-5.7],[-6.6,-10.8,-4.6,-5.7],
    [1.2,3.7,3.2,8.9],[-2.7,3.7,3.2,5.7],[-2.7,2.1,-.7,5.7],              // Straight at the bunker, twice around
    [-6.5,-.7,-2.8,1.3],[-6.5,-4.6,-4.5,1.3],[-7.7,-4.6,-4.5,-2.6]        // Its side door
  ];
  // Funk holes cut into the walls. A person standing in one cannot be seen
  // from along the trench until you are level with them.
  const holes=[[-3.6,10.7,-2.3,11.9],[-9.2,7.9,-7.9,9.2],[-9.9,3.8,-8.6,5.1],[-14.9,-1.2,-13.6,.1],
    [-10.8,-6.5,-9.5,-5.2],[-8.5,-8.9,-7.2,-7.6],[-1,5.6,.3,6.8]];
  const turn=([l,f,r,t])=>[-r,-t,-l,-f],both=list=>[...list,...list.map(turn)];
  // The shaft is an open pit at the end of the gallery.
  const pits=both([[17.6,15.9,19.4,17.9]]);
  const cuts=[[-2.9,-2.2,2.9,2.2],...both(half),...both(holes),...pits];
  // Underground. Passages first, then the two rooms they join.
  const passages=both([
    [4.9,10.7,6.3,13.2],[4.9,11.8,10.6,13.2],                                 // From the fire trench
    [13.6,2.1,17.2,3.5],[15.8,2.1,17.2,12.4],[14.8,11,17.2,12.4],             // From the flank, one long gallery
    [1.6,15.6,4.8,17],                                                        // From the assembly bay
    [8,15.4,9.7,16.8],[8.3,15.4,9.7,19.2],[8.3,17.8,12.8,19.2],[11.4,14.8,12.8,19.2],
    [11.4,16.2,17.7,17.6]                                                     // To the shaft
  ]);
  const rooms=both([[10.4,10.6,15,15],[4.6,14.9,8.2,18.2]]);
  // Too low to stand up in. Nobody else will follow you through here.
  const crawls=both([[15.9,12.3,17,16.3]]);
  const tunnels=[...passages,...rooms];
  // Where the galleries open onto the trenches: centre, width and the way out.
  const mouths=[[5.6,10.8,1.4,0,-1],[1.7,16.3,1.4,-1,0],[13.7,2.8,1.4,-1,0],[17.6,16.9,1.4,1,0]]
    .flatMap(([x,z,w,nx,nz],i)=>[{x,z,w,nx,nz,pit:i===3},{x:-x,z:-z,w,nx:-nx,nz:-nz,pit:i===3}]);
  const edge=[-21.5,-21.5,21.5,21.5],SURFACE=2.74,HEAD=2.06,LOW=1.37;
  // What is drawn from above has no tunnels in it. What people and rounds
  // meet does, with the same ground laid flat over the top.
  const {banks,rims}=standingEarth(cuts,edge);
  const dug=standingEarth([...cuts,...tunnels,...crawls],edge);
  for(const [l,f,r,t] of dug.banks)solid((l+r)/2,(f+t)/2,r-l,t-f,SURFACE);
  for(const [l,f,r,t] of tunnels)solid((l+r)/2,(f+t)/2,r-l,t-f,SURFACE-HEAD,HEAD);
  for(const [l,f,r,t] of crawls)solid((l+r)/2,(f+t)/2,r-l,t-f,SURFACE-LOW,LOW);

  function stack(x,z,length,rows,across=true){
    sacks.push([x,z,length,rows,across]);
    solid(x,z,across?length:.49,across?.49:length,.218*rows);
  }
  // Sandbag revetments narrow a few of the longer cuts. The short baffles
  // stand clear of one wall and break up the line of sight past them.
  stack(-.84,12.5,3.1,9,false);stack(.86,12.1,2.3,8,false);
  stack(-1.2,8.93,4.2,9);stack(3.2,10.66,3.2,8);
  stack(-7.6,6.14,3.7,8);stack(-11.66,5.5,3.5,9,false);
  stack(-13.56,1.7,2.4,8,false);stack(-10.9,-3.3,.8,6,false);
  stack(1.2,-8.93,4.2,9);stack(-3.2,-10.66,3.2,8);
  stack(7.6,-6.14,3.7,8);stack(11.66,-5.5,3.5,9,false);
  stack(13.56,-1.7,2.4,8,false);stack(10.9,3.3,.8,6,false);
  stack(.84,-12.5,3.1,9,false);stack(-.86,-12.3,2.3,8,false);
  stack(-1.55,16.6,3.2,8,false);stack(1.55,-16.6,3.2,8,false);
  stack(1.4,3.84,2.4,7);stack(-1.4,-3.84,2.4,7);

  // Log roofs. The bunker has room to stand under its beams. The others
  // cover a few metres of trench each, and it is black underneath.
  const roofs=[[0,0,6,4.6,true],[-8.6,-4.4,2,2.5],[8.6,4.4,2,2.5],[2.2,7,2,2.1],[-2.2,-7,2,2.1],[-12.7,.7,2,2.3],[12.7,-.7,2,2.3]];
  for(const [x,z,w,d,room] of roofs){
    solid(x,z,w,d,.37,2.08);
    if(room)for(const i of [-1,1])for(const j of [-1,1]){
      const X=x+i*2.05,Z=z+j*1.55;
      solid(X,Z,.24,.24,2.12);props.push([X,Z]);
    }
  }
  // Bunks, the dressing table and what is stacked in the galleries. Each is
  // [kind, x, z, length, depth, height, along x].
  const fittings=[['bunk',11.52,10.98,1.95,.78,1.42,true],['bunk',13.5,10.98,1.95,.78,1.42,true],
    ['bunk',14.6,14.02,1.8,.76,1.42,false],['bunk',10.82,14.1,1.6,.76,1.42,false],
    ['litter',6.35,15.33,1.95,.62,.82,true],['litter',7.8,17.4,1.4,.6,.82,false],['crates',5.02,17.75,.72,.72,.9,true],
    ['crates',9.98,19.01,.9,.36,.62,true],['crates',17.02,5.4,.34,.9,.62,true],['crates',12.75,13.05,.62,.5,.7,true]]
    .flatMap(([kind,x,z,w,d,h,across],i)=>[{kind,x,z,w,d,h,across,i},{kind,x:-x,z:-z,w,d,h,across,i,far:true}]);
  for(const {x,z,w,d,h,across} of fittings)solid(x,z,across?w:d,across?d:w,h);
  // Burnt pines stand on the ground above. Some have roots in the lip.
  let seed=0x51f0b3;
  const roll=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
  for(let k=0;k<4000&&trees.length<74;k++){
    const x=Math.round((roll()*42-21)*100)/100,z=Math.round((roll()*42-21)*100)/100;
    const r=Math.round((.15+.2*roll())*100)/100,snag=roll()<.34;
    const h=Math.round((snag?3.4+3*roll():8+11.6*roll())*10)/10;
    if([...cuts,...tunnels,...crawls].some(([l,f,R,t])=>x>l-r-.22&&x<R+r+.22&&z>f-r-.22&&z<t+r+.22))continue;
    if(pits.some(([l,f,R,t])=>x>l-1.5&&x<R+1.5&&z>f-1.5&&z<t+1.5))continue;
    if(trees.some(([X,Z])=>Math.hypot(X-x,Z-z)<(Math.abs(x)<13?2.5:3.3)))continue;
    trees.push([x,z,r,h]);solid(x,z,1.74*r,1.74*r,h);
  }
  // Deck centre and width, length, bearing. The planks sit just proud of
  // the mud. Each pool records horizontal radii and orientation.
  boards.push([.02,16.4,1.5,3.4,0],[-5,8.1,1.05,3.3,.03],[-10.8,4.9,1.06,3.5,-.03],[-12.6,-1.4,1.04,3.3,.02],
    [0,0,2.3,3.5,0],[2.2,6.6,1.02,3.3,-.03],[-5.5,-2,1.02,3.1,.04],[5.5,2,1.02,3.1,-.03],
    [12.7,1.2,1.04,3.4,.03],[10.8,-4.9,1.05,3.4,0],[5.1,-8.2,1.05,3.3,-.02],[0,-16.3,1.5,3.3,0],[-7,-6.7,1.04,3.2,1.55]);
  for(const [x,z,w,d,a] of [[16.5,6.9,.86,3.4,.02],[7.7,12.5,.86,3.2,1.56],[14.6,16.9,.86,3.3,1.55],[12.1,16.3,.86,2.2,-.02]])
    boards.push([x,z,w,d,a],[-x,-z,w,d,a]);
  pools.push([.05,13.3,.34,.92,-.07],[-2.6,9.9,1.2,.42,.05],[3.3,9.7,.94,.4,-.06],[-8.1,7.2,1.31,.44,.04],
    [-10.7,2.3,.84,.41,.1],[-12.8,-2.9,.71,.42,0],[-10.4,-2.6,1.1,.41,-.05],[-8.6,-4.6,.43,1.02,.06],
    [-5.6,-9.2,.41,.98,-.07],[2.2,4.7,.52,.44,0],[-1.8,3.4,.41,.86,.04],[-4.7,.3,.83,.42,.1],
    [4.6,-.4,.91,.41,-.05],[2.4,-9.8,1.24,.41,.05],[-2.1,-4.7,.74,.39,0],[8.2,-7.1,1.12,.42,-.04],
    [12.8,-2.2,.42,1.1,.07],[10.6,2.6,1.02,.42,.06],[8.6,5.2,.41,.93,-.06],[5.6,8.3,.42,1.06,.04],[0,-13.2,.35,.88,.08]);
  const middle=([l,f,r,t])=>[(l+r)/2,(f+t)/2];
  // Oil lanterns: position, the half-size of the space the light stays in,
  // and what each hangs from. The first three are out in the trenches.
  const lamps=[
    {at:[-1.62,1.6,-1.36],room:[3.2,3.1],hook:1.9},
    {at:[1.27,1.5,15.12],room:[2.9,2.6],hook:1.78},
    {at:[-1.27,1.5,-15.12],room:[2.9,2.6],hook:1.78},
    ...[[16.62,1.58,10.55,1.35,4.6],[12.55,1.64,13.3,3.2,3.2],[6.9,1.62,16.4,3.1,2.2]].flatMap(([x,y,z,w,d])=>
      [{at:[x,y,z],room:[w,d],hook:2.08,under:true},{at:[-x,y,-z],room:[w,d],hook:2.08,under:true}])
  ];
  // A ladder stands against the far wall of each shaft: foot, and into the wall.
  const ladders=[{x:19.12,z:16.9,nx:1,nz:0,top:SURFACE},{x:-19.12,z:-16.9,nx:-1,nz:0,top:SURFACE}];
  // Blankets hung in three of the doorways. A round goes through one. A look
  // does not. Centre, width, and the axis they hang along.
  const veils=[[10.5,12.5,1.34,'z'],[12.1,14.9,1.34,'x'],[4.7,16.3,1.34,'z']]
    .flatMap(([x,z,w,axis])=>[{x,z,w,axis,h:2},{x:-x,z:-z,w,axis,h:2}]);
  // Where a board is missing at chest height, the shuttered side galleries,
  // and greatcoats left on pegs. All with the way into the passage.
  const spots=list=>list.flatMap(([x,z,nx,nz],i)=>[{x,z,nx,nz,i},{x:-x,z:-z,nx:-nx,nz:-nz,i}]);
  const claws=spots([[17.2,8.9,-1,0],[11.4,16.9,1,0],[8.6,11.8,0,1]]);
  const shutters=spots([[15.8,7.2,1,0],[6.4,18.2,0,-1]]);
  const coats=spots([[5.6,13.2,0,-1],[9.35,15.4,0,1],[17.2,12.05,-1,0],[12.8,18.4,-1,0]]);
  // Dark corners of the galleries, for whoever is already in there.
  const deep=both([[14.45,12.6],[10.95,11.75],[7.75,15.95],[5.05,16.95],[16.5,4.4],[16.5,7.8],[16.3,11.7],[12.1,18.5],
    [9,18.5],[9,12.5],[15.2,16.9],[5.6,12.5]].map(([x,z])=>[x,z,x,z])).map(([x,z])=>[x,z]);
  // Within a step of each blanket, on either side, for somebody listening.
  const ambush=veils.flatMap(({x,z,axis})=>axis==='z'?[[x-.72,z],[x+.72,z]]:[[x,z-.72],[x,z+.72]]);
  // How far underground a point is: nothing in the open, one a couple of
  // steps inside a doorway. Sound, weather and the lens all ask.
  function deepness(x,z){
    if(![...tunnels,...crawls].some(([l,f,r,t])=>x>l&&x<r&&z>f&&z<t))return 0;
    let d=9;
    for(const m of mouths)d=Math.min(d,Math.hypot(x-m.x,z-m.z));
    return Math.min(1,.25+d/2.4);
  }
  // Asked for every mote in the air, so look it up instead.
  const fine=4,wide=Math.round((edge[2]-edge[0])*fine),depths=new Float32Array(wide*wide);
  for(let j=0;j<wide;j++)for(let i=0;i<wide;i++)depths[j*wide+i]=deepness(edge[0]+(i+.5)/fine,edge[1]+(j+.5)/fine);
  function under(x,z,y=0){
    if(y>=2.2)return 0;
    const i=Math.floor((x-edge[0])*fine),j=Math.floor((z-edge[1])*fine);
    return i<0||j<0||i>=wide||j>=wide?0:depths[j*wide+i];
  }
  const starts=[[0,17.7],[-.62,17.1],[.62,17.1],[-.6,15.7],[.6,15.7]];
  const floor={bounds:[edge[0],edge[2],edge[1],edge[3]],spawn:[0,17.7,0],starts,exit:[0,-17],walls,trees,cuts,rims,sacks,
    tunnels,rooms,crawls,passages,pits,mouths,ladders,veils,lamps,fittings,claws,shutters,coats,deep,ambush,under,surfaceAt:SURFACE,
    rayOnly:[],posts:[],hostages:[],sites:[[0,9.86],[0,.2],[0,-9.86]],
    // Holes in the walls come first. They are also where people wait.
    lairs:[...holes,...holes.map(turn)].map(middle),
    spawns:[...[...holes,...holes.map(turn)].map(middle),[-12.7,2.4],[12.7,-2.4],[-8.6,-2.6],[8.6,2.6],
      [-5.6,-7],[5.6,7],[2.2,4.6],[-2.2,-4.6],[0,-16.4],[-10.8,7],[10.8,-7],...deep]};
  return {floor,banks,sacks,logs,boards,pools,props,roofs,cuts,rims,tunnels,crawls,mouths,fittings,lining:dug.rims};
}
// Cover the ground left over with the largest rectangles that fit. They
// overlap, so an inside corner is two banks running into one another and a
// long wall is a single piece of earth.
function standingEarth(cuts,[west,north,east,south]){
  const sorted=list=>[...new Set(list)].sort((a,b)=>a-b);
  const xs=sorted([west,east,...cuts.flatMap(c=>[c[0],c[2]])]),zs=sorted([north,south,...cuts.flatMap(c=>[c[1],c[3]])]);
  const nx=xs.length-1,nz=zs.length-1,open=new Uint8Array(nx*nz);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
    open[j*nx+i]=+cuts.some(([l,f,r,t])=>x>l&&x<r&&z>f&&z<t);
  }
  const found=[];
  for(let top=0;top<nz;top++){
    const solid=new Uint8Array(nx).fill(1);
    for(let base=top;base<nz;base++){
      for(let i=0;i<nx;i++)if(open[base*nx+i])solid[i]=0;
      for(let i=0;i<nx;i++){
        if(!solid[i]||i&&solid[i-1])continue;
        let k=i;while(k+1<nx&&solid[k+1])k++;
        // Only a rectangle that cannot grow up or down is worth keeping.
        const grows=row=>row>=0&&row<nz&&!open.subarray(row*nx+i,row*nx+k+1).some(v=>v);
        if(!grows(top-1)&&!grows(base+1))found.push([i,top,k,base]);
        i=k;
      }
    }
  }
  // Every length of wall that a cut actually exposes, with the direction
  // that faces the open trench. Dressing hangs from these.
  const rims=[],solidAt=(i,j)=>i<0||j<0||i>=nx||j>=nz||!open[j*nx+i];
  for(const side of [-1,1])for(let j=0;j<nz;j++)for(let i=0,from=-1;i<=nx;i++){
    const edge=i<nx&&!solidAt(i,j)&&solidAt(i,j+side);
    if(edge&&from<0)from=i;
    if(!edge&&from>=0){const z=side<0?zs[j]:zs[j+1];rims.push({x:xs[from],z,X:xs[i],Z:z,nx:0,nz:-side});from=-1}
  }
  for(const side of [-1,1])for(let i=0;i<nx;i++)for(let j=0,from=-1;j<=nz;j++){
    const edge=j<nz&&!solidAt(i,j)&&solidAt(i+side,j);
    if(edge&&from<0)from=j;
    if(!edge&&from>=0){const x=side<0?xs[i]:xs[i+1];rims.push({x,z:zs[from],X:x,Z:zs[j],nx:-side,nz:0});from=-1}
  }
  const covered=open.slice(),banks=[];
  const area=([i,top,k,base],all)=>{
    let sum=0;
    for(let j=top;j<=base;j++)for(let m=i;m<=k;m++)if(all||!covered[j*nx+m])sum+=(xs[m+1]-xs[m])*(zs[j+1]-zs[j]);
    return sum;
  };
  for(;;){
    let best=null,most=1e-6;
    for(const r of found){
      const fresh=area(r),gain=fresh+.12*area(r,true);
      if(fresh>1e-6&&gain>most){most=gain;best=r}
    }
    if(!best)break;
    const [i,top,k,base]=best;
    for(let j=top;j<=base;j++)covered.fill(1,j*nx+i,j*nx+k+1);
    const n=banks.length;
    banks.push([xs[i],zs[top],xs[k+1],zs[base+1],Math.round((2.62+.3*Math.abs(Math.sin(n*2.39+.7)))*100)/100]);
  }
  return {banks,rims};
}
