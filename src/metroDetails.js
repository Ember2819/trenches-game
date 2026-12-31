  // A little evidence of the people who didn't wait for the next train.
  // Any case large enough to take cover behind also gets a physical hull.
  kind='solid';
  function suitcase(x,z,a,h,t,handle=false){
    place(x,z,a,()=>{
      block(0,0,.488,.277,h);
      box(0,h*.5,0,.461,h-.058,.267,t);
      for(const s of sides){
        box(.216*s,h*.5,0,.035,h-.053,.296,coal);
        box(.176*s,.042,0,.046,.084,.171,iron);
        box(0,h*.5,.139*s,.361,.045,.015,coal);
        box(-.099*s,h-.032,0,.04,.067,.119,chrome);
        if(handle)rod([s*.087,h,.082],[s*.087,h+.348,.082],.012,chrome,4);
      }
      if(handle)box(0,h+.342,.082,.224,.043,.053,coal);
      box(0,h+.016,0,.203,.032,.046,coal);
      for(let j=0;j<4;j++)panel(-.13+j*.085,.294,.141,.023,.383,t===red?rust:iron);
      sign(STOPS,.101,h-.158,.153,.139,.072,.087);
    });
  }
  suitcase(-4.323,11.33,.33,.69,red,true);
  suitcase(-4.198,-7.71,.12,.74,slate,true);
  suitcase(1.9,15.967,-.61,.648,0x985e28,true);
  suitcase(4.363,16.21,-.56,.663,teal);
  // Cantilevered camera shoes and the lead to the column junction.
  for(const s of sides)for(const [z,h] of [[7,2.55],[-3,2.59]]){
    box(s*4.532,h,z,.107,.158,.164,iron);
    box(s*4.453,h,z,.097,.107,.128,coal);
    rod([s*4.496,h,z],[s*4.496,3.832,z],.018,iron,5);
    cable([s*4.485,h,z],[s*4.343,h+.052,z+.061],.096,.012);
  }
  // Flexible supply leads left in the repair bay. Kept behind the
  // walking line and below the technician's cart.
  for(const s of sides){
    const z=-20.45+.05*s;
    cable([-7.26,.29,z],[-6.39,.34,z+.12],.257,.018);
    cable([-9.41+.11*s,1.41,7.02],[-9.65+.14*s,.922,7.27],.106,.011,s>0?rust:coal);
  }
  for(let j=0;j<26;j++){
    const cableAt=i=>[-6.78+(.46-.004*i)*cos(i*.42),.021+i*.0005,-19.68+.26*sin(i*.42)];
    rod(cableAt(j),cableAt(j+1),.016,coal,4);
  }
  // Rolled bins with slits in the lid.
  for(const [x,z] of [[-5.93,17],[5.875,2],[5.82,-8],[-5.98,2],[-5.92,-8]]){
    block(x,z,.501,.501,1.023);
    rod([x,.05,z],[x,.976,z],.249,iron,12);
    for(const [y,h,col] of [[0,.092,coal],[.214,.027,chrome],[.792,.076,gold],[.944,.073,coal]])
      rod([x,y,z],[x,y+h,z],.256,col,12);
    for(let j=0;j<12;j++){
      const at=(i,r)=>[x+r*cos(i*pi/6),1.017,z+r*sin(i*pi/6)];
      quad(at(j+1,.254),at(j,.254),at(j,.147),at(j+1,.147),chrome);
    }
    top(x,.929,z,.363,.363,black);
  }
  // A second row of painted returns carries the weight out to the
  // arcade. Match a footed gusset on each rib to its springing point.
  kind='wall';
  for(const s of sides)for(const z of [-8,-3,2,7,12,17]){
    place(5*s,z,s<0?pi:0,()=>{
      let prev=[.34,4.49];
      for(let i=1;i<=6;i++){
        const a=pi*i/12,next=[1.765-1.425*cos(a),4.49+1.95*sin(a)];
        for(const k of sides){
          const [x,y]=prev,[u,v]=next,A=[x,y,.206*k],B=[u,v,.206*k];
          rod(A,B,.051,iron,5);
          rod([x,y,.201*k],[u,v,.201*k],.029,gold,4);
        }
        prev=next;
      }
      box(.693,5.166,0,.636,.118,.352,iron);
      box(1.556,5.912,0,.132,.761,.354,iron);
    });
  }
  // Paired feed cables and their suspension above the train.
  for(const s of sides){
    for(const z of [-10.5,-5.5,-.5,4.5,9.5]){
      cable([s*1.39,4.727,z-2.5],[s*1.39,4.727,z+2.5],.267,.025);
      cable([s*1.453,4.737,z-2.5],[s*1.453,4.737,z+2.5],.329,.016,rust);
      rod([s*1.41,4.704,z-2.5],[s*1.41,7.018,z-2.5],.021,coal,4);
      box(s*1.41,4.716,z-2.5,.273,.11,.077,iron);
    }
  }
  // The north portal has a cable race and a bolted steel lintel.
  for(const s of sides){
    box(1.854*s,1.64,-12.975,.136,3.28,.214,slate);
    box(1.854*s,.485,-12.867,.219,.96,.093,coal);
    for(let j=0;j<6;j++)box(1.854*s,.161+.139*j,-12.805,.178,.061,.038,gold);
    for(const z of [-8.07,-3.07,1.93,6.93,11.93,16.93]){
      box(7.744*s,3.254,z,.486,.286,.063,iron);
      rod([7.965*s,3.079,z],[7.651*s,3.394,z],.025,chrome,4);
    }
  }
  box(0,3.34,-13.192,3.619,.331,.441,iron);
  block(0,-13.192,3.619,.441,.331,3.173);
  for(const z of [-2.44,-7.39,2.68]){
    for(const s of sides){
      box(s*.934,2.178,z,.326,.056,.832,chrome);
      for(let i=0;i<9;i++)box(s*.934,2.143,z-.341+i*.081,.293,.014,.054,iron);
    }
  }
  // Vents and numbering on the backs of the power racks.
  kind='solid';
  for(const s of sides){
    for(const [x,z,a] of [[4.42,-18.98,-s*pi/2],[7.76,-15.26,s*pi/2]]){
      place(x*s,z,a,()=>{
        for(let i=-1;i<=1;i++){
          box(i*.919,1.122,.432,.876,2.041,.038,0x364850);
          sign(board[6],i*.919,1.457,.455,.614,.125,.105);
          for(const h of [.44,1.851])for(let j=0;j<4;j++)box(i*.919,h-.062*j,.458,.723,.035,.026,iron);
        }
      });
    }
  }
  // Scattered timetables, spent tickets and chips of tile. They should
  // leave neither a bullet hole nor a shell balanced above the ground.
  kind='scraps';
  for(const [x,z,num] of [[-2.3,16,24],[2.78,13.734,13],[-3.47,8.4,32],[5.78,9.44,34],[-4.04,1.83,16],
    [3.67,-5.33,31],[-5.69,-9.7,46],[1,-14.7,15],[10.277,2.074,25],[-10.71,-9,23],[0,-3.29,12],[0,3,10]]){
    for(let j=0;j<num;j++){
      const size=range(.029,.19),u=x+range(-1.8,1.8),v=z+range(-1.7,1.7);
      if(abs(u)<1.74&&v>6.5&&v<10.02)continue;
      place(u,v,rand()*2*pi,()=>{
        const t=pick([0xaaa595,0xd0cab0,0xa79168,enamel,chrome]);
        const w=size*.53,d=size*.77,y=.003+.009*rand();
        if(j%3)top(0,y,0,size,size*range(.32,.82),t,CEMENT);
        else{
          const crease=range(.006,.027);
          quad(pt(-w,y,d),pt(w,y,d),pt(w,y+crease,0),pt(-w,y+crease,0),t,PRINT,0,STOPS);
          quad(pt(-w,y+crease,0),pt(w,y+crease,0),pt(w,y,-d),pt(-w,y,-d),t,CEMENT);
        }
      });
    }
  }
