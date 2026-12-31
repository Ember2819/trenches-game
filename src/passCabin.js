// Cushions retain the original contact height. The compressed lip of
// each pad turns down over the wooden seat, leaving the aisle unchanged.
function benchPads(s){
  const profile=[[1.269,1.527],[1.268,1.583],[1.23,1.606],[.899,1.608],
    [.854,1.599],[.834,1.581],[.834,1.548],[.857,1.525]];
  for(let j=0;j<4;j++){
    const mid=.998+1.151*j;
    const p=(i,k)=>{
      const [u,y]=profile[i];
      const v=[-.571,-.521,.518,.571][k];
      const curl=(k===0||k===3)&&i>0&&i<6;
      return [x+s*(u+(curl&&i>=4?.016:0)),y-(curl?.018:0),z+mid+v];
    };
    for(let i=0;i<profile.length;i++)for(let k=0;k<3;k++){
      const I=(i+1)%profile.length;
      const a=p(i,k),b=p(I,k),c=p(I,k+1),d=p(i,k+1);
      if(s>0)face(a,b,c,d,green,'tarp','bodywork',.18,.39);
      else face(d,c,b,a,green,'tarp','bodywork',.18,.39);
    }
    for(const q of sides){
      const k=q>0?3:0;
      for(const [a,b,c,d] of [[0,1,2,7],[7,2,3,4],[7,4,5,6]]){
        if(q*s>0)face(p(a,k),p(b,k),p(c,k),p(d,k),0x2a352e,'tarp','bodywork');
        else face(p(d,k),p(c,k),p(b,k),p(a,k),0x2a352e,'tarp','bodywork');
      }
    }
    rib([s*.833,1.565,mid-.523],[s*.833,1.565,mid+.52],.005,olive,5,'tarp');
    for(const h of [-.398,.398]){
      steelwork(s*.819,1.508,mid+h,.026,.063,.067,iron);
      steelwork(s*.803,1.508,mid+h,.008,.026,.029,trim);
    }
  }
}
// A rolled emergency blanket is buckled to the canopy frame, with
// the seam towards the passenger. It sits clear of the occupied seats.
function stowedRoll(s){
  const u=s*1.178,m=3.98,p=(t,y=2.494)=>[x+u,y,z+m+t];
  rod(p(-.288),p(.288),.116,0x8e815c,11,true,.118,'tarp');
  for(const q of sides){
    rod(p(q*.283),p(q*.306),.103,olive,10,true,.092,'tarp');
    rod(p(q*.305),p(q*.311),.065,0x54503a,9,true,.062,'tarp');
    rod(p(q*.309),p(q*.313),.035,0x282b22,8,true,.031,'tarp');
    const t=q*.168;
    rod(p(t-.026),p(t+.026),.124,0x303527,12,true,.124,'tarp');
    steelwork(s*1.174,2.667,m+t,.235,.026,.052,0x47452b,'tarp');
    steelwork(s*1.069,2.606,m+t,.027,.142,.052,0x47452b,'tarp');
    steelwork(s*1.043,2.495,m+t,.023,.067,.078,trim);
    steelwork(s*1.028,2.49,m+t,.017,.039,.049,black);
    steelwork(s*1.019,2.489,m+t,.016,.058,.013,steel);
  }
  rib([s*1.09,2.419,m-.28],[s*1.09,2.419,m+.282],.006,0x4a4437);
  steelwork(u,2.679,m,.207,.019,.744,iron);
}
// The red tube is seated inside a folded cage. Use the truck's failing
// light circuit for the glass, leaving its end caps and guard unlit.
function workLight(t){
  steelwork(0,3.258,t,.506,.074,.274,iron);
  rib([-.18,3.173,t],[.18,3.173,t],.063,0xff3315,9,'cage');
  for(const s of sides){
    steelwork(.212*s,3.19,t,.077,.154,.227,steel);
    steelwork(.225*s,3.101,t,.048,.027,.158,black);
    rib([-.222,3.112,t+s*.061],[.222,3.112,t+s*.061],.008,gunmetal,4);
  }
  for(let j=-2;j<=2;j++){
    const u=.079*j;
    rib([u,3.116,t-.071],[u,3.116,t+.071],.008,iron,5);
    for(const s of sides)rib([u,3.115,t+.07*s],[u,3.22,t+s*.104],.008,iron,4);
  }
}
