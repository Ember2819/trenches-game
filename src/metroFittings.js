// The reset latch, speaker and lamp are shallow fittings against an
// already solid pillar. Share the carriage's print and worn metal maps.
function carControls(x){
  const r=0x9a2319,alloy=0x879494;
  box(x,1.423,.024,.236,.589,.052,iron);
  box(x,1.414,.053,.218,.551,.035,r);
  sign(ALARM,x,1.631,.072,.201,.052,.12);
  panel(x,1.471,.071,.177,.193,coal);
  for(let i=0;i<9;i++)panel(x,1.399+i*.018,.073,.163,.008,alloy);
  for(const u of sides){
    box(x+u*.095,1.266,.085,.019,.21,.049,0xb53826);
    for(const v of sides)panel(x+u*.094,1.42+.253*v,.072,.009,.009,chrome);
  }
  // Coloured press cap in a machined ring. The two indicators sit just
  // clear of the perforations so their glow reads from the aisle.
  const rim=(a,y,d)=>pt(x+y*cos(a*pi/6),1.272+y*sin(a*pi/6),d);
  const lip=[[.072,.072],[.069,.085,iron],[.056,.09,chrome],[.051,.084,black],
    [.043,.099,red],[.035,.105,0xe45331],[0,.105,red]];
  for(let i=0;i<12;i++)for(let j=1;j<lip.length;j++){
    const [r,z]=lip[j-1],[R,Z,c]=lip[j];
    quad(rim(i,r,z),rim(i+1,r,z),rim(i+1,R,Z),rim(i,R,Z),c);
  }
  panel(x-.035,1.181,.072,.042,.012,0x95ee91,STEEL,1.61);
  panel(x+.035,1.181,.072,.042,.012,black);
  rod([x,1.708,.036],[x,1.843,.036],.014,iron);
  for(const h of [1.735,1.811])box(x,h,.028,.06,.024,.049,chrome);
}
// Uprights are crimped into sockets on the sill, with rubber sleeves
// over the join to the overhead rail.
function carRail(s,z){
  const prev=kind;kind='scraps';
  const x=s*.704;
  for(const [h,r,c,d] of [[.592,.038,iron,.067],[.641,.032,chrome,.028],[1.963,.03,iron,.079],
    [1.907,.026,chrome,.022]])
    rod([x,h-d/2,z],[x,h+d/2,z],r,c,7);
  rod([s*1.291,.073,z],[s*1.221,.134,z],.036,iron);
  for(const h of [.232,1.778])box(1.34*s,h,z,.076,.065,.067,iron);
  kind=prev;
}
// Lipped plinths below the five-seat shells. The kick rail and vents
// continue between the seats but stop short of each open door.
function carPlinth(){
  panel(0,.105,.523,2.978,.039,coal);
  panel(0,.119,.525,2.925,.008,chrome);
  box(0,.353,.524,3.013,.034,.029,0x667879);
  for(const u of [-1.17,-.585,0,.585,1.17]){
    panel(u,.249,.523,.49,.143,coal);
    for(let j=0;j<5;j++)panel(u,.19+j*.026,.525,.459,.013,0x6d7a79);
  }
  for(const s of sides){
    const x=s*1.426;
    box(x,.473,.259,.052,.153,.297,iron);
    rod([x,.525,.407],[x,.74,.407],.021,chrome);
    rod([x,.74,.407],[x,.831,.043],.023,chrome);
    rod([x,.756,.346],[x,.807,.14],.028,coal);
  }
}
