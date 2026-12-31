// Each storey occupies its own floor space. The placement, cover and
// lighting all switch with the stair landing, including practice starts.
function furnishDistrict(){
  function layout(put,floor){
    const solid={solid:true},fixed={shade:false};
    const alarm=(x,z,a)=>put('alarm',x,z,a,1.257,1.34,{mount:.021});
    const camera=(x,z,a)=>put('camera',x,z,a,2.793,1.24,fixed);
    function cabinet(x,z,a=0){
      put('files',x,z,a,0,1,solid);
      const s=Math.sin(a*Math.PI/180),c=Math.cos(a*Math.PI/180);
      const place=(name,u,h,w,r=0)=>put(name,x+c*u,z-s*u,a+r,h,w);
      place('box',.227,1.016,.728,0);
      place('binder',-.217,1.014,1.04,11);
      place('note',-.17,1.452,1.23,-4);
      place('box',.101,1.756,.94);
    }
    function cart(x,z,a,role){
      const f=.793;
      put('cage',x,z,a,0,f,solid);
      const s=Math.sin(a*Math.PI/180),c=Math.cos(a*Math.PI/180);
      const at=(name,u,d,r,size,shelf=false)=>put(name,x+c*u+s*d,z-s*u+c*d,a+r,(shelf?.771:1.288)*f,size);
      at('medkit',-.236,.11,-8,1.04);
      at('tape',.131,.182,0,1.61);
      at('water',.35,-.16,12,1.16);
      at('binder',.314,.129,3,.924);
      at('box',-.283,-.04,2,.9,true);
      if(role==='triage')at('medkit',.174,.02,-2,1,true);
      else at('box',.231,0,-5,.926,true);
    }
    if(floor===0){
      // Triage and the pharmacy. The abandoned wheelchair turns into
      // the waiting area. Both swing doors can open towards reception.
      put('chair',-3.159,8.962,21,0,.981,{solid:[.71,.918,1.04]});
      put('suitcase',-3.968,9.589,64,0,.91,solid);
      cart(4.246,7.54,-89,'triage');
      put('chair',11.863,5.554,-51,0,.948,{solid:[.69,.876,1.01]});
      put('crutches',-13.304,7.424,88,0,.961,{pitch:-11});
      put('bin',-12.042,-11.414,26,0,.93,solid);
      put('refuse',-11.341,-11.151,49,0,.86,solid);
      put('seat',-10.223,2.526,157,0,.982,solid);
      cabinet(-11.872,-1.522);
      put('box',-10.946,-1.417,9,0,1.04,solid);
      put('box',-10.932,-1.427,21,.354,.917);
      put('cage',-12.94,6.519,89,0,.86,solid);
      put('water',-12.938,6.12,79,1.108,1.19);
      put('medkit',-12.925,6.648,95,1.109,1.1);
      put('files',12.905,1.89,-90,0,1.05,solid);
      put('shelf',-12.566,-12.284,0,0,1.13,solid);
      for(let i=0;i<3;i++)put('box',-12.55,-12.28,5-i*4,.152+i*.572,1.011);
      put('can',-12.539,-12.253,0,1.869,1);
      put('refuse',3.85,-6.829,2,0,.94,solid);
      alarm(-4.823,2.195,90);alarm(4.823,8.39,-90);
      camera(-4.594,5.884,41);camera(4.608,2.178,-23);
      // The blast has thrown the empty cot forward on the exposed upper
      // storey. The compressors are fixed to the surviving edge beams.
      put('cot',2.513,10.33,-29,3.818,1.21,{roll:74,range:44,shade:false});
      for(const [x,y,z] of map.floors[0].compressors)
        put('aircon',x,z,0,y-.68,1.23,{mount:.265,range:52});
      put('hydrant',5.664,14.581,24,0,1.21,solid);
      put('bin',-6.913,14.573,27,0,1.09,solid);
      put('refuse',-6.136,14.582,36,0,1.12,solid);
      put('refuse',-7.473,14.914,-22,0,.94,solid);
      put('tyre',-3.913,20.018,8,0,1.19,{pitch:-90,hit:false});
      put('tyre',-2.624,18.813,70,0,1.21,{pitch:-90,hit:false});
      put('tyre',7.883,17.314,115,0,1.22,{pitch:-90,hit:false});
      put('can',6.212,17.871,16,0,1.16,solid);
      put('sack',5.066,17.532,86,.006,1.13,solid);
      put('trunk',13.268,21.717,89,0,1.34,solid);
      put('trunk',13.29,21.667,93,.609,1.24);
      put('barrel',-12.459,21.926,-6,0,1.03,solid);
      put('barrel',-12.858,21.198,91,0,.98,solid);
      put('divider',-12.31,23.546,-39,0,1,solid);
      put('divider',12.211,19.977,17,0,1,solid);
      put('sack',-9.813,22.936,-52,0,1.04,solid);
      put('sack',-9.771,22.993,29,.183,.926);
    }else if(floor===1){
      // Treatment bays, nurses' station and the unoccupied children's room.
      put('chair',3.17,3.697,-69,0,.955,{solid:[.72,.894,1.01]});
      put('chair',-1.895,-2.497,52,0,.931,{solid:[.71,.878,.99]});
      put('seat',-2.981,6.89,177,0,.933,solid);
      cart(6.268,-2.426,6,'triage');
      put('suitcase',9.791,3.899,-137,0,.92,solid);
      put('boots',7.448,1.978,-24,0,.97);
      put('seat',11.917,8.17,-91,0,.98,solid);
      put('medkit',-1.082,-12.151,13,2.113,1.23);
      put('box',-1.894,-12.352,2,2.113,1.1);
      put('chair',-12.662,-1.41,81,0,1,solid);
      cart(-12.746,3.787,181,'supply');
      put('seat',-9.675,-6.892,-157,0,.89,{...solid,gain:.68,tint:0xc5b791});
      put('duck',-9.694,-6.921,-41,.404,.435);
      put('ball',-9.879,-6.374,-164,0,1.05);
      put('crutches',-10.43,-5.248,178,0,.934,{pitch:-10});
      put('seat',-11.703,-8.415,89,0,.75,{...solid,gain:.68,tint:0x98b4ae});
      put('suitcase',-8.014,-8.845,100,0,.92,solid);
      put('bin',3.493,6.035,-86,0,.96,solid);
      put('refuse',3.357,5.449,-45,0,.87,solid);
      alarm(3.823,1.476,-90);alarm(-3.823,-5.071,90);
      camera(-3.679,-5.456,46);camera(3.672,10.142,-151);
    }else if(floor===2){
      // A sorting table separates incoming files and medical records.
      put('table',-12.848,7.09,90,0,1.04,{...solid,gain:.71,tint:0xeae0c9});
      put('lamp',-12.909,7.877,91,.821,.817);
      put('binder',-12.699,7.255,75,.82,1.15);
      put('clip',-12.794,6.807,103,.82,1.133);
      put('note',-12.782,6.807,105,.83,.968);
      put('box',-12.832,6.389,92,.82,1.02);
      put('seat',-11.923,7.265,-82,0,1.02,{...solid,tint:0x889899});
      cabinet(-12.55,1.342);
      cabinet(2.346,-4.104);
      cabinet(12.973,-5.62,-90);
      put('files',13.167,11.461,-90,0,1.11,solid);
      put('seat',-10.49,3.719,157,0,.94,solid);
      put('seat',8.39,9.073,172,0,.96,solid);
      put('seat',.573,5.281,-167,0,.94,solid);
      put('suitcase',-.217,6.889,12,0,.91,solid);
      put('refuse',3.898,-4.072,26,0,1.04,solid);
      put('bin',-4.921,2.049,13,0,1,solid);
      put('binder',-8.74,-12.18,3,.003,1.15,{hit:false});
      alarm(-3.834,6.327,90);alarm(5.177,6.144,90);
      camera(-3.693,-4.288,43);
    }else if(floor===3){
      // Personal effects left by the displaced families. Keep the two
      // civilian positions and the diagonal approach to them unobstructed.
      put('suitcase',-5.481,8.153,-76,.017,1,solid);
      put('suitcase',-5.516,8.951,-92,.017,.919,solid);
      put('boots',-7.132,7.606,18,.018,1);
      put('binder',-7.422,9.149,31,.017,1.04,{hit:false});
      put('seat',-12.716,6.317,66,0,1.017,{...solid,tint:0xaaa18e});
      put('water',-12.421,6.917,49,0,1.31);
      put('suitcase',3.703,-.95,-72,0,1.066,solid);
      put('binder',-2.18,-1.746,42,.017,1.14,{hit:false});
      put('seat',-2.735,-8.311,179,0,.96,solid);
      put('box',-4.195,-7.238,-9,0,.96,solid);
      put('seat',7.483,1.493,197,0,.914,solid);
      put('suitcase',8.79,2.444,-86,0,1.02,solid);
      put('refuse',4.982,4.633,-87,0,1.06,solid);
      put('refuse',5.539,4.769,-31,0,.91,solid);
      put('box',10.678,-10.615,2,.011,.987,solid);
      put('box',10.588,-10.586,-14,.349,.93);
      alarm(3.469,10.113,-90);
    }else{
      // Power and rescue equipment around the perimeter of the pad.
      put('generator',-4.939,-8.875,7,0,1.326,solid);
      put('can',-3.823,-9.07,-13,0,1.223,solid);
      put('can',-3.378,-9.035,17,0,1.109,solid);
      put('ladder',-8.026,-12.445,0,0,1.238,{pitch:-11,solid:[.684,.484,2.64]});
      put('chest',2.881,-8.031,4,1.149,1.01);
      put('barrel',3.961,-7.874,49,0,.98,solid);
      put('toolbox',-9.583,5.136,163,1.15,1.02);
      put('medkit',3.538,7.986,8,1.145,1.12);
      put('torch',3.384,7.501,194,1.144,1.15);
      put('switch',6.222,-3.781,0,0,1.09,solid);
      put('switch',7.793,1.693,90,0,1.03,solid);
      put('compressor',2.316,9.758,179,0,1,solid);
      put('cabinet',-11.623,-6.772,0,0,1.24,solid);
      put('trolley',-11.259,3.066,155,0,1.01,solid);
      put('extinguisher',7.108,2.731,31,0,1.31,solid);
      put('bottle',-10.132,5.29,-62,1.15,1.11);
    }
  }
  for(const [i,floor] of map.floors.entries()){
    scenery.build(floor,layout,i);
    floor.scenery.screens=floor.occlusion;
  }
}
