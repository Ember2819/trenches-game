// Build the foredeck gear in the existing steel, hull and printed-detail
// batches. The forecastle lies beyond the rail, in view on both passes.
function windlass(x){
  const z=32,side=Math.sign(x),y=1.148;
  const axle=(u,r=0,a=0)=>[x+side*u,y+r*cos(a),z+r*sin(a)];
  const spool=(a,b,r,col,R=r)=>pipe(axle(a),axle(b),r,col,14,'hull','steel',R);
  function plate(u,r,col,normal=1){
    const centre=axle(u),facing=side*normal;
    for(let k=0;k<14;k++){
      const a=k*tau/14,b=(k+1)*tau/14;
      quad(axle(u,r,facing*a),axle(u,r,facing*b),centre,centre,col,'plain','hull');
    }
  }
  box(x,.207,z,2.38,.41,2.03,green,'steel','hull');
  for(const s of sides){
    box(x+side*s*.678,.791,z,.156,1.07,1.02,steel,'steel','hull');
    box(x+side*s*.665,.452,z,.473,.11,1.448,black,'plain','hull');
    spool(.61*s,.69*s,.688,steel);
    plate(.69*s,.688,steel,s);plate(.61*s,.688,black,-s);
    // Worn yellow band around each cheek of the cable drum.
    spool(.599*s,.66*s,.694,0xb57923);
    for(let j=0;j<6;j++){
      const p=axle(.701*s,.528,j*PI/3);
      box(...p,.054,.072,.07,grey,'plain','print');
    }
  }
  spool(-.62,.62,.503,black);
  for(let j=0;j<13;j++){
    const u=(j-6)*.091;
    spool(u-.04,u+.04,.534+.021*sin(j),j%3?0x826947:0x907855);
  }
  spool(.672,.941,.341,navy);spool(.932,1.13,.33,steel,.251);
  plate(1.134,.25,black);
  spool(1.121,1.21,.151,grey);plate(1.211,.151,grey);
  box(x-side*.934,1.041,z,.472,1.294,1.272,green,'steel','hull');
  sign(x-side*.934,1.41,z+.639,.376,0,42,.104);
  for(let j=0;j<6;j++)box(x-side*.934,.809+.073*j,z+.656,.332,.031,.055,navy,'plain','print');
  // Locked brake, foot and the paired rollers where the cable leads out.
  const bx=x+side*.805;
  pipe([bx,1.26,z+.28],[bx,1.942,z+.396],.042,steel,6,'hull');
  ring(bx,1.931,z+.396,.201,.024,red,false,'print',12);
  for(const s of sides)pipe([bx+.201*s,1.931,z+.396],[bx,1.931,z+.396+.201*s],.019,red,5,'print');
  const X=x+side*.32;
  box(X,.107,34.46,1.066,.219,1.26,steel,'steel','hull');
  for(const s of sides){
    const u=X+s*.322;
    pipe([u,.19,34.471],[u,.51,34.471],.163,black,10,'hull');
    box(u,.531,34.471,.39,.056,.418,steel,'plain','hull');
  }
  pipe([X,1.188,z+.491],[X,.403,34.504],.065,0xb79963,7,'hull');
  pipe([X,.403,34.504],[X,.096,35.26],.065,0xb79963,7,'hull');
  ring(X,.083,35.314,.319,.092,steel,false,'hull',12);
  flat(X,.02,35.314,.556,.531,black,'plain','print');
}
// One continuous hawser. Each half-turn clears the last by one rope
// diameter. Share rings across bends so there are no open joints in
// silhouette. The same winding fits all eight sets of paired posts.
function mooringLine(){
  const path=[[-.1,.044,1.023],[.071,.044,1.15],[.292,.044,1.113],
    [.481,.05,.818],[.477,.121,.686],[.424,.202,.548],[.346,.216,.474]];
  for(let j=0;j<=48;j++){
    const a=.81+j*tau/24;
    path.push([.255*sin(2*a)*(1+.24*sin(a)**4),.218+j*.00706,.58*cos(a)]);
  }
  const rings=path.map((p,i)=>{
    const axis=new V().fromArray(path[Math.min(i+1,path.length-1)])
      .sub(new V().fromArray(path[Math.max(0,i-1)])).normalize();
    const right=new V(-axis.z,0,axis.x).normalize(),across=new V().crossVectors(axis,right);
    const row=[];
    for(let k=0;k<6;k++){
      const a=k*PI/3+i*.184;
      const normal=right.clone().multiplyScalar(cos(a)).addScaledVector(across,sin(a));
      const at=new V().fromArray(p).addScaledVector(normal,.043);
      row.push({at,normal,tint:(.75+.26*normal.y)*(k%2?1:.76)});
    }
    return row;
  });
  return (x,z)=>{
    const pos=q=>[x+q.at.x,q.at.y,z+q.at.z];
    for(let i=1;i<rings.length;i++)for(let k=0;k<6;k++){
      const h=(k+1)%6,a=rings[i-1][k],b=rings[i-1][h],c=rings[i][h],d=rings[i][k];
      quad(pos(a),pos(b),pos(c),pos(d),0xb39869,'steel','print',.048,.15,k*.048,i*.15,
        [a.tint,b.tint,c.tint,d.tint],[a.normal,b.normal,c.normal,d.normal]);
    }
    for(const i of [0,rings.length-1]){
      const row=rings[i],p=path[i],centre=[p[0]+x,p[1],p[2]+z];
      for(let j=0;j<6;j++)quad(pos(row[j]),pos(row[(j+(i?1:5))%6]),centre,centre,0x827251,'plain','print');
    }
  };
}
function fairlead(side,z){
  // Clamped to the outside of the rail, with the roller pins proud
  // of the bearing bar. Keep both boarding ladders clear.
  const x=side*9.827;
  for(const h of [.14,.605])box(x,h,z,.49,.092,1.21,0x485857,'steel','print');
  for(const s of sides){
    const Z=z+.361*s;
    for(const [low,high,r,R,c] of [[.186,.245,.166,.127,steel],[.245,.501,.127,.127,black],
      [.501,.562,.127,.166,steel],[.649,.676,.085,.081,grey]]){
      pipe([x,low,Z],[x,high,Z],r,c,8,'print','plain',R);
    }
    box(x,.677,Z,.103,.018,.104,steel,'plain','print');
    box(x,.649,z+s*.536,.353,.031,.114,yellow,'plain','print');
  }
  box(x-side*.221,.079,z,.079,.108,1.24,black,'plain','print');
}
