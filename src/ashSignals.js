// Print the actual trench layout and the covered routes on the bunker
// board. A faded pencil grid shows through the two folds in the sheet.
g.save();g.translate(768,0);
g.fillStyle='#c6b995';g.fillRect(0,0,256,512);
for(let j=0;j<16;j++){
  g.fillStyle='#7762455a';
  g.fillRect(7+16*j,18,1,229);g.fillRect(7,23+14*j,241,1);
}
g.fillStyle='#261f1b';g.font='bold 12px sans-serif';g.fillText('ASHLINE   /   SECTION  3',12,15);
function footprint([l,f,r,t]){g.fillRect(128+l*5.24,134+f*5.24,(r-l)*5.24,(t-f)*5.24)}
g.fillStyle='#79776b';
for(const r of floor.tunnels)footprint(r);
g.fillStyle='#50432e';
for(const r of floor.cuts)footprint(r);
g.fillStyle='#993a29';g.fillRect(114,123,28,22);
for(const {x,z} of floor.mouths){
  g.strokeStyle='#96341e';g.lineWidth=2;
  g.beginPath();g.arc(128+x*5.24,134+z*5.24,6,0,tau);g.stroke();
}
for(const x of [85,169]){
  g.fillStyle='#3b291f33';g.fillRect(x,0,4,256);
  g.fillStyle='#fff7';g.fillRect(x,0,1,256);
}
g.fillStyle='#382d26';g.font='bold 14px sans-serif';g.fillText('SIGNALS',14,284);
for(let j=0;j<11;j++){
  g.fillRect(13,302+j*17,230,1);
  for(let i=0;i<4;i++)g.fillRect(16+i*57,294+j*17,rand(16,47),rand(1,3));
}
g.restore();
scuffs(768,0,256,512,510,'42,27,13');
const chart=[769/512,.51,1023/512,.998],orders=[769/512,.012,1023/512,.49];
const wire=[.021,.019,.014];
const point=(x,y,z)=>P(x,y,z).add(p);
const steelBox=(x,y,z,w,h,d,c,art)=>block(point(x,y,z),turned(0,0,0),w,h,d,c,art);
for(const x of [-.24,.16,.78,1.24])steelBox(x,.04,-.23,.074,1.29,.32,board3);
for(let j=0;j<6;j++)steelBox(.54,j*.188-.35,-.088,1.7,.181,.056,board3);
steelBox(.66,.097,-.049,.797,.804,.021,board3,chart);
steelBox(.027,.351,-.049,.38,.286,.024,board3,orders);
for(const x of [.286,1.028])for(const y of [-.261,.464])steelBox(x,y,-.031,.026,.026,.016,rust);
// The handset sits in two brass forks and the fabric lead loops below.
steelBox(0,-.153,.016,.52,.037,.294,board3);
for(const s of [-1,1]){
  const x=s*.126;
  steelBox(x,.094,.012,.023,.062,.052,ochre);
  rod(point(x,.152,0),point(x,.111,.085),.032,.051,wire,8);
  rod(point(x,.109,.089),point(x,.104,.098),.051,.046,rust,8);
  steelBox(x,-.02,.087,.029,.073,.025,ochre);
}
steelBox(0,-.006,.087,.155,.047,.012,ivory);
for(let i=-2;i<=2;i++)steelBox(i*.021,-.006,.094,.012,.024,.008,wire);
// The transceiver runs down to the base of the wall telephone.
let lead=point(.185,-.15,.042);
for(let i=1;i<=9;i++){
  const t=i/9,b=point(.185+.197*t+.054*sin(t*6),-.15-.619*t,.042+.054*sin(t*4));
  rod(lead,b,.006,.006,wire,4);lead=b;
}
let previous=point(-.134,.136,.041);
for(let i=1;i<=14;i++){
  const a=i/14,b=point(-.144-.11*sin(PI*a)+.26*a*a,.12-.48*sin(PI*a)-.205*a,.087+.11*sin(PI*a));
  rod(previous,b,.008,.008,wire,4);previous=b;
}
