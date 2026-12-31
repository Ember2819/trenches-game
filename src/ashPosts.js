// Matching paint on a timber frame and its destination deeper in the cut.
// Each pair of galleries is turned through 180 degrees, like the dugouts.
const ivory=[.48,.385,.23],ochre=[.41,.22,.041],oxide=[.29,.049,.022],seaGreen=[.046,.199,.167];
const paintBands=[ochre,oxide,seaGreen,ivory];
const markers=['bunks','aid','drift','shaft'];
for(const [i,{x,z,nx,nz}] of floor.mouths.entries()){
  const name=markers[i>>1],colour=paintBands[i>>1],angle=Math.atan2(nx,nz);
  const at=(u,y,d)=>P(x+nx*d+nz*u,y,z+nz*d-nx*u);
  /*@@include(ashLintel.js)*/
  // Paint over the post rather than spanning the gap under the lintel.
  block(at(0,2.137,.247),turned(.03,angle,.015),.92,.224,.045,board3,signs[name]);
  for(const s of [-1,1]){
    const p=y=>at(s*.73,y,.105);
    for(const [a,b,c] of [[1.29,1.47,colour],[1.49,1.535,ivory],[1.25,1.275,ivory]])
      rod(p(a),p(b),.122,.12,c,8);
  }
}
const startPosts=place.length/3;
// Field dressing supplies above the stretchers. Enamel basin, rolls of
// gauze, iodine bottles and the numbered headboards are all out of reach.
for(const s of [-1,1]){
  const at=(x,y,z)=>P(s*x,y,s*z),angle=s>0?0:PI;
  const box=(x,y,z,w,h,d,c,art)=>block(at(x,y,z),turned(0,angle,0),w,h,d,c,art);
  const bent=[.095,.059,.033],enamel=[.361,.314,.219];
  function rollEnd(x,y,z,r,n){
    const edge=(i,t)=>at(x+r*t*cos(tau*i/n),y+r*t*sin(tau*i/n),z),out=P(0,0,s);
    for(let i=0;i<n;i++){
      facet(edge(i,.33),edge(i,1),edge(i+1,1),edge(i+1,.33),out,enamel,null,.8);
      const a=edge(i,.33),b=edge(i+1,.33),c=at(x,y,z);
      facet(a,b,c,c,out,bent,null,.38);
    }
  }
  for(const x of [5.66,6.91])box(x,1.53,14.963,.115,.94,.091,bent);
  for(let j=0;j<3;j++)box(6.27,1.49+j*.193,14.97,1.52,.179,.065,board3);

  box(6.27,1.27,15.12,1.82,.054,.33,board3);
  for(const x of [5.66,6.91]){
    box(x,1.15,15.06,.054,.24,.068,steel);
    rod(at(x,1.08,15.06),at(x,1.26,15.26),.016,.016,rust);
  }
  box(6.25,1.69,15.02,.91,.245,.042,board3,signs.aid);
  for(const [x,z,h] of [[5.62,15.11,.22],[5.75,15.15,.185],[5.87,15.08,.24]]){
    const p=y=>at(x,1.295+y*h,z);
    rod(p(0),p(.64),.048,.048,bent,7);
    rod(p(.64),p(.81),.048,.021,bent,7);
    rod(p(.8),p(1),.025,.025,rust,7);
    rod(p(.17),p(.53),.05,.05,ivory,7);
  }
  for(let j=0;j<3;j++){
    const y=j===2?1.426:1.341,x=6.11+(j===1?.103:j===2?.05:0);
    rod(at(x,y,15.06),at(x,y,15.21),.051,.05,enamel,9);
    rollEnd(x,y,15.21,.05,9);
  }
  const bowl=y=>at(6.8,y,15.14);
  rod(bowl(1.29),bowl(1.407),.091,.156,enamel,12);
  rod(bowl(1.405),bowl(1.31),.15,.087,bent,12);
  rod(bowl(1.407),bowl(1.425),.161,.16,seaGreen,12);
  // A nailed peg and two loops of webbing carry the respirator on
  // the gallery wall, clear of the bunk and the end of the shelf.
  box(14.931,1.677,12.719,.127,.33,.347,board3);
  rod(at(14.943,1.744,12.719),at(14.789,1.785,12.719),.017,.022,steel,6);
  for(const side of [-1,1]){
    const z=12.719+side*.083;
    rod(at(14.823,1.78,12.719),at(14.787,1.62,z),.012,.014,bent,5);
    rod(at(14.878,1.587,z),at(14.788,1.609,z),.014,.014,bent,5);
    rod(at(14.923,.755,z),at(14.779,.755,z),.016,.017,bent,6);
  }
  // The stovepipe threads a metal collar into the timber ceiling.
  // An ash door and damper face into the room between the bunks.
  const black=[.021,.017,.015],flue=y=>at(13.597,y,14.675);
  rod(flue(.78),flue(2.163),.071,.067,black,10);
  for(const y of [.804,1.364,1.963])rod(flue(y),flue(y+.043),.086,.086,rust,10);
  rod(flue(.782),flue(.832),.114,.098,steel,10);
  box(13.597,2.052,14.675,.421,.039,.424,steel);
  box(13.597,.359,14.313,.318,.321,.052,black);
  box(13.597,.361,14.289,.267,.264,.034,rust);
  for(let i=0;i<5;i++)box(13.501+i*.048,.302,14.271,.018,.059,.01,black);
  for(const y of [.276,.459])box(13.467,y,14.263,.061,.036,.028,steel);
  rod(at(13.696,.444,14.256),at(13.794,.411,14.231),.012,.011,steel);
  rod(at(13.787,.413,14.232),at(13.84,.396,14.221),.019,.021,bent);
  for(const [j,x] of [11.52,13.5].entries()){
    box(x,1.647,10.692,1.82,.137,.096,board3);
    box(x,1.647,10.764,.44,.15,.051,board3,signs[j?'b2':'b1']);
    // A scrim roll is held on the upper cot by a leather strap.
    const p=u=>at(x+.48,1.381,10.98+u);
    rod(p(-.29),p(.29),.115,.114,[.15,.156,.083],10);
    rollEnd(x+.48,1.381,11.27,.114,10);
    for(const u of [-.18,.18])rod(p(u),p(u+.041),.119,.119,bent,10);
  }
}
