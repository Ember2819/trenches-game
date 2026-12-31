// True to the angled display planes in coastPanel. A continuous console
// closes the gaps behind the bezels. Leave the view over the brow clear.
{
  const {box,form,quad,tube}=consoleParts;
  const mount=new T.Matrix4().makeRotationX(-.23).setPosition(0,1.834,-3.072);
  consoleParts.on(0,mount);airframe.on(0,mount);
  const face=(x,y,z,w,h,t)=>quad([x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],white,t);
  airframe.box(0,-.054,-.116,1.902,.355,.206,0x242924);
  airframe.box(0,.124,-.095,1.916,.022,.273,0x454940);
  airframe.box(0,.121,.04,1.916,.021,.015,rubber);
  // Two chamfered rings, a highlight at the rolled edge and a dark
  // rebate down to the glass. Geometry stops at the edges of the LCD.
  for(const s of sides)for(const q of sides){
    const x=s*.627+q*.162;
    function rim(w,h,z){
      const r=.01;
      return [[w-r,h],[w,h-r],[w,r-h],[w-r,-h],[r-w,-h],
        [-w,r-h],[-w,h-r],[r-w,h],[w-r,h]].map(([u,v])=>[x+u,v,z]);
    }
    consoleParts.panel([rim(.157,.116,-.016),rim(.154,.115,.009),rim(.149,.11,.015),
      rim(.122,.1,.015),rim(.113,.086,0)],[0,0,1],0x484d48,0,j=>[.32,.79,1.28,.64,.19][j]);
    face(x,0,-.002,.116,.09,23);
    for(const k of sides){
      // Key strips stand off the casting, shaded at the base.
      box(x+k*.135,0,.016,.023,.154,.004,dark);
      for(let i=-2;i<=2;i++)box(x+k*.135,i*.031,.02,.017,.022,.009,0x606459);
    }
    for(let i=-2;i<=2;i++)box(x+i*.034,-.102,.016,.024,.011,.009,edge);
    for(const k of sides){
      const u=x+k*.132;
      form(u,-.094,.016,[[0,.016,.016],[.02,.015,.015],[.024,.012,.012]],10,rubber,0,pi/2);
      box(u,-.087,.039,.003,.012,.004,aluminum);
    }
  }
  // Central intercom stack and instrument lighting rheostats.
  box(0,0,-.002,.292,.228,.04,0x464c47);
  face(0,-.004,.019,.141,.108,19);
  for(const s of sides){
    form(s*.11,.04,.018,[[0,.024,.024],[.007,.024,.024],[.014,.02,.02],[.036,.02,.02]],12,trim,0,pi/2);
    box(s*.11,.052,.054,.004,.015,.003,white);
    face(s*.215,.011,.006,.066,.066,22);
    tube([s*.213,-.098,.003],[s*.217,-.079,.045],.008,aluminum);
    box(s*.217,-.079,.044,.04,.013,.013,0xd68544);
    // Raised safety caps over the outer switches on the lower rail.
    box(s*.623,-.147,.03,.636,.064,.086,0x393f39);
    box(s*.623,-.147,.074,.599,.047,.007,dark);
    for(let j=0;j<8;j++){
      const u=s*(.371+j*.072);
      if(!j||j===7){
        form(u,-.15,.094,[[-.019,.026,.024],[.006,.025,.018],[.024,.019,.014]],8,0xa43f2a,0,-.26,0,0,.42);
        box(u,-.133,.111,.032,.006,.006,0xcbb483);
      }else{
        tube([u,-.148,.077],[u,-.148,.085],.017,edge);
        tube([u,-.149,.086],[u,-.166,.106],.006,aluminum);
        box(u,-.167,.105,.018,.014,.012,trim);
      }
    }
  }
  consoleParts.on(0);airframe.on(0);
}
