// Hardware stands on the sawn face. Leave the splintered edges and the
// centre of the opening free, including at the low crawl entrances.
{
  const upright=turned(0,angle,0),leather=[.105,.057,.027],zinc=[.21,.208,.18];
  for(const s of [-1,1]){
    const u=.73*s;
    block(at(u,1.963,.218),upright,.082,.487,.029,steel);
    block(at(.721*s,2.112,.235),upright,.396,.088,.021,rust);
    for(const [v,h] of [[u,1.791],[u,2.114],[u-s*.141,2.114],[u+s*.139,2.114]]){
      rod(at(v,h,.227),at(v,h,.261),.029,.026,zinc);
      rod(at(v,h,.26),at(v,h,.268),.024,.002,steel);
    }
    // Barrel pins on the ends of the sign and the cut end of each tie.
    rod(at(s*.408,2.14,.263),at(s*.408,2.14,.281),.016,.005,steel);
    rod(at(u,.272,.11),at(u,.319,.11),.129,.13,steel,8);
    block(at(u,.302,.238),upright,.073,.079,.025,rust);
  }
  if(i<4){
    // A rolled weather sheet for the two inhabited dugouts. Pull the
    // cloth in at each buckle and allow a little slack in between.
    const sheet=[.171,.152,.094],points=[[-.924,.078],[-.833,.115],[-.589,.081],
      [-.456,.097],[.043,.121],[.53,.079],[.782,.111],[.942,.085]];
    function axis(u,h=0,d=.206){return at(u,2.431+.048*u*u+.009*sin(i+u*7)+h,d)}
    for(let j=1;j<points.length;j++){
      const [u,r]=points[j-1],[v,R]=points[j];
      rod(axis(u),axis(v),r,R,sheet,9);
      rod(axis(u,-.041,r+.193),axis(v,-.041,R+.193),.009,.009,tan,4);
    }
    for(const s of [-1,1]){
      const u=s>0?.53:-.589;
      rod(axis(u-.037),axis(u+.037),.095,.094,leather,9);
      block(axis(u,.006,.303),upright,.093,.086,.025,zinc);
      block(axis(u,.012,.319),upright,.063,.056,.012,leather);
      block(axis(u,-.058,.321),turned(.11,angle,.082*s),.046,.105,.013,tan);
      const v=s>0?.942:-.924;
      rod(axis(v),axis(v+.011*s),.085,.055,tan,9);
      rod(axis(v+.011*s),axis(v+.014*s),.055,.004,sheet,9);
      block(at(.833*s,2.366,.129),upright,.091,.219,.213,steel);
    }
  }
}
