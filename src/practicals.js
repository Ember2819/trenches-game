// Positions on the luminous faces, used to meter glare after the weapon
// and reticle have been drawn. Long fittings get several independent taps.
function emitter(x,y,z,r,g,b,radius){
  (floors[level].emitters??=[]).push(ox+x*co+z*si,y,oz+z*co-x*si,r,g,b,radius);
}
function stripLight(x,y,z){
  for(let k=-2;k<=2;k++)emitter(x+k*.253,y,z,.061,.045,.023,.37);
}
function practicals(i){
  // The baker can resolve a single central pane on an octagonal lens.
  // Triangulating it all the way to the centre would lose its downlight.
  function diffuser(x,y,z,r){
    const rim=Array.from({length:8},(_,k)=>[x+r*Math.sin(k*pi/4),y,z+r*Math.cos(k*pi/4)]);
    quad('unlit',0xffac52,rim[0],rim[6],rim[4],rim[2],1,1,0,0,3.55);
    for(let k=0;k<8;k+=2)quad('unlit',0xffc169,rim[(k+2)%8],rim[k+1],rim[k],rim[k]);
    return rim;
  }

  // Enamel service lamps mark the doorways. Measure from the wall face,
  // with +Z towards the room, so power enters through the backplate.
  function sconce(x,y,z,a){
    basis(x,z,a,()=>{
      const brass=0xa28a63,paint=0x455754,d=.37;
      tube([0,y+.34,0],[0,y+.34,.038],.104,paint,'solid',10,.092);
      tube([0,y+.34,.038],[0,y+.34,.083],.049,brass,'solid',8,.021);
      const arm=[[0,y+.34,.083],[0,y+.34,d-.063],[0,y+.313,d],[0,y+.23,d]];
      for(let j=1;j<arm.length;j++)tube(arm[j-1],arm[j],.021,paint);
      tube([0,y+.24,d],[0,y+.284,d],.064,brass,'solid',8,.021);
      tube([0,y+.16,d],[0,y+.24,d],.19,paint,'solid',12,.067);
      tube([0,y+.146,d],[0,y+.16,d],.2,brass,'solid',12,.192);

      // Moulded amber glass inside a guard with two steel hoops.
      const point=(j,h,r)=>[Math.sin(j*pi/4)*r,y+h,d+Math.cos(j*pi/4)*r];
      const rim=diffuser(0,y-.153,d,.12);
      emitter(0,y-.054,d,.183,.119,.049,.73);
      for(let j=0;j<8;j++){
        const p=point(j,-.137,.128),q=point(j+1,-.137,.128);
        quad('unlit',0xffba58,rim[j],rim[(j+1)%8],q,p);
        quad('unlit',0xff9041,p,q,point(j+1,.146,.136),point(j,.146,.136),1,1,0,0,.96,2.93);
        if(j%2)tube(point(j,-.14,.145),point(j,.146,.154),.009,iron,'solid',4);
        // Overlap the wire ends slightly at the bends.
        for(const h of [-.137,.037])tube(point(j-.05,h,.148),point(j+1.05,h,.148),.01,iron,'solid',4);
      }
    });
  }

  // Suspended twin fluorescent fitting. The sloping edges of the diffuser
  // carry a little of the task light out towards the surrounding walls.
  function batten(x,z,a=0){
    basis(x,z,a,()=>{
      const y=2.82,paint=0x71827e;
      for(let k=-2;k<=2;k++)emitter(k*.25,y+.006,.035,.036,.077,.086,.5);
      box(0,y+.121,0,1.32,.073,.293,paint,'solid');
      box(0,y+.167,0,1.21,.027,.153,rock,'solid');
      for(const s of [-1,1]){
        const u=s*.48;
        box(u,H-.018,0,.106,.036,.094,iron,'solid');
        tube([u,H-.036,0],[u,y+.18,0],.008,iron,'solid',4);
        box(s*.627,y+.049,0,.043,.097,.254,paint,'solid');
        box(0,y+.086,s*.153,1.33,.017,.021,iron,'solid');
        const edge=(a,b,c)=>[a*s,y+b,c*s];
        quad('unlit',0x82ceda,edge(-.606,0,.094),edge(.606,0,.094),edge(.606,.085,.13),edge(-.606,.085,.13),1,1,0,0,1,.54);
        quad('unlit',0x9ceaff,edge(-.606,.012,.009),edge(.606,.012,.009),edge(.606,0,.094),edge(-.606,0,.094),1,1,0,0,.76,1.58);
        box(u,y-.006,0,.023,.009,.203,iron,'solid');
        for(const t of [-1,1])tube([u,y-.006,t*.097],[u,y+.087,t*.138],.011,iron,'solid',4);
      }
      const h=y+.012;
      quad('unlit',0x78989d,[-.606,h,-.009],[.606,h,-.009],[.606,h,.009],[-.606,h,.009]);
      box(-.16,H-.031,0,.13,.062,.12,paint,'solid');
      tube([.21,y+.18,0],[.21,y+.22,0],.023,iron,'solid',6,.014);
      cable([-.16,H-.062,0],[.21,y+.22,0],.108,.01);
    });
  }

  if(i===0){
    // Stagger the two pools through the breach. The outer hood tucks
    // behind the sagging cable on the left jamb.
    sconce(-3.89,2.37,13.472,pi/2);
    sconce(2.45,2.49,8.805,0);
    batten(.35,5.73);
    sconce(.815,2.49,-4.76,pi/2);
  }else if(i===1){
    sconce(8.92,2.8,-3.375,pi);
    batten(-1.4,5.42);
    sconce(-8.42,2.51,4.375,pi);
  }else if(i===2){
    batten(-5.57,3.52,pi/2);
    sconce(-1.16,2.61,4.085,0);
    batten(7.91,1);
    sconce(-3.855,2.52,-6.05,pi/2);
  }else if(i===3){
    // Seat the diffuser inside the existing red pendant over the dining desk.
    diffuser(-2.4,2.45,-7.4,.166);
    emitter(-2.4,2.45,-7.4,.161,.095,.042,.64);
    sconce(-10.42,2.59,5.215,pi);
    sconce(8.43,2.59,5.215,pi);
  }
}
