// The four runners on the approach and both ladder boats share a hull.
// Gunwales flare out from the keel, carrying the rubbing strip, the bow
// rail and three rope fenders. Leave the centre bench clear for the rider.
function skiff(id){
  const boat=new T.Group(),col=[0x246983,0xb3a968,0x508178,0x56706d][id%4];
  const sections=[[-3.68,.04,.92],[-3.3,.417,.78],[-2.66,.77,.677],[-1.67,.941,.59],[.28,1,.558],[2.8,.88,.52]];
  const side=(s,i,t)=>[s*sections[i][1]*(.68+.32*t),mix(-.25,sections[i][2],t),sections[i][0]];
  const trim=0x191d1e,iron=0x656660,wood=0xb67c4b;
  for(let i=1;i<sections.length;i++){
    for(const s of sides){
      for(const [bottom,top,c] of [[0,.41,navy],[.41,.71,col],[.71,.775,id%2?red:cream],[.775,1,col]]){
        const a=side(s,i-1,bottom),b=side(s,i,bottom),d=side(s,i-1,top),e=side(s,i,top);
        if(s>0)quad(b,a,d,e,c);else quad(a,b,e,d,c);
        if(s>0)quad(a,b,e,d,grey);else quad(b,a,d,e,grey);
      }
      const a=side(s,i-1,1),b=side(s,i,1);
      pipe(a,b,.042,trim);
      pipe(side(s,i-1,.903),side(s,i,.903),.026,cream,5);
      const off=p=>[p[0],p[1]+.29,p[2]];
      if(i<=3){
        pipe(a,off(a),.023,iron,4);
        pipe(off(a),off(b),.023,cream,4);
        if(i===3)pipe(b,off(b),.023,iron,4);
      }
      if(i>1)pipe(b,side(s,i,.455),.033,iron,4);
    }
    const f=(s,j)=>[side(s,j,.53)[0],.173,sections[j][0]];
    quad(f(-1,i),f(1,i),f(1,i-1),f(-1,i-1),0x675747);
  }
  for(let i=0;i<7;i++)box((i-3)*.177,.181,.455,.163,.021,4.54,0x877363);
  for(const z of [-2.13,.03,1.67]){
    const w=z< -2?1.47:1.727;
    for(const s of sides){
      box(0,.37,z+.105*s,w,.061,.197,wood);
      box(s*w*.361,.269,z,.076,.173,.356,iron);
    }
  }
  for(const s of sides){
    box(.832*s,.551,2.5,.053,.043,.254,cream);
    pipe([.797*s,.585,2.5],[.938*s,.585,2.5],.025,iron,4);
    for(const [z,w] of [[-1.18,.992],[1.15,.978]]){
      pipe([w*s,.479,z],[w*s,.63,z],.016,cream,4);
      pipe([(w+.042)*s,.094,z-.044],[w*s,.424,z],.091,id%2?0xdd5621:cream,7);
      pipe([w*s,.424,z],[w*s,.483,z],.091,navy,7,'solid','plain',.028);
    }
  }
  // Fuel line between the red portable tank and the motor bracket.
  box(0,.157,2.79,1.73,.71,.078,col);
  box(0,.528,2.79,1.824,.044,.111,trim);
  box(0,.33,2.835,1.75,.047,.027,cream);
  for(const x of [-.757,.757])box(x,.259,2.839,.068,.49,.045,iron);
  box(-.656,.518,2.668,.095,.088,.338,iron);
  box(-.483,.337,.96,.46,.296,.62,0xb74528);
  for(const z of [.733,1.196])box(-.483,.349,z,.491,.32,.042,trim);
  box(-.483,.513,.97,.087,.092,.234,black);
  pipe([-.487,.422,1.24],[-.598,.19,1.489],.022,trim,4);
  pipe([-.598,.19,1.489],[-.628,.19,2.316],.022,trim,4);
  pipe([-.628,.19,2.316],[-.137,.641,2.87],.022,trim,4);
  box(.42,.355,-1,.56,.31,.67,0x4c5746);
  box(.42,.517,-1,.588,.043,.696,0x646b4b);
  // Rounded outboard cowl, cooling slots and a rubber tiller grip.
  const bands=[[-.241,.128,.117],[.46,.107,.157],[.64,.236,.298],[.81,.297,.411],
    [.896,.303,.413],[.971,.297,.396],[1.107,.263,.328],[1.154,.196,.236]];
  const at=(i,k)=>{
    const [y,w,d]=bands[i],angle=k*PI/5;
    return [w*sin(angle),y,3.116+d*cos(angle)];
  };
  const lid=[0,1.154,3.116];
  for(let k=0;k<10;k++){
    for(let i=1;i<bands.length;i++)quad(at(i-1,k),at(i-1,k+1),at(i,k+1),at(i,k),i===4?red:i<3?iron:trim);
    quad(at(7,k),at(7,k+1),lid,lid,black);
  }
  for(const s of sides){
    box(s*.152,.498,2.861,.052,.269,.242,iron);
    for(let k=0;k<3;k++)box(s*.286,.969+.026*k,3.081,.027,.02,.245,grey);
  }
  box(0,.859,3.537,.205,.069,.031,cream);
  pipe([0,.626,2.95],[-.294,.65,2.26],.039,iron);
  pipe([-.294,.65,2.26],[-.395,.655,2.014],.058,trim);
  pipe([-.656,.504,2.556],[-.656,1.307,2.556],.026,grey);
  box(-.656,1.311,2.556,.102,.149,.102,0xffb954,'bulb','glow');
  finish(boat,false);root.add(boat);
  return boat;
}
