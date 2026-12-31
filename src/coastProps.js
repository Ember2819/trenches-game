// Equipment belongs to either the freighter or the beach, but both share
// the same atlas. Keep the approach lanes down both gunwales clear.
scenery.build(deck,put=>{
  const solid={solid:true},back={shade:false};
  for(const s of sides){
    put('ring',s*6.72,-8.801,0,1.14,1.07,{mount:.089});
    put('ring',9.532*s,21.39,-90*s,.123,1,back);
    put('ring',9.532*s,-14.58,-90*s,.123,1,back);
    put('vest',s*7.737,-18.52,s*90,.88,1.12,{mount:.127});
    put('camera',s*7.5,-8.76,-s*42,2.76,1.12,back);
    for(const x of [3.98,5.28])put('aircon',x*s,-9.642,0,3.555,1.19,{mount:.275});
  }
  // Loose stores around the hoist, secured cases above the lashings.
  put('trunk',-4.852,15.9,0,1.091,1.29);
  put('trunk',-4.81,15.897,2,1.67,1.15);
  put('barrel',-4.994,16.922,7,.004,1,solid);
  put('can',-4.328,16.677,14,.004,1.18,solid);
  put('can',-3.896,16.708,4,.004,1.18,solid);
  put('chest',-1.135,14.18,8,.88,1.13);
  put('ammo',-.641,14.61,94,.879,1.21);
  put('ammo',-.668,14.414,91,.879,1.19);
  put('trolley',3.081,16.671,43,.011,1.02,solid);
  put('box',3.203,16.843,44,.032,.87);
  put('tyre',4.858,16.49,8,1.24,1.45,{pitch:-90});
  put('tyre',4.826,16.539,48,1.48,1.44,{pitch:-90});
  put('tub',3.198,16.842,45,.324,.833);
  put('vest',5.686,17.894,-72,.008,1.04,{pitch:-90,hit:false});
  put('box',-2.976,6.12,12,.031,.91,solid);
  put('box',-2.887,5.633,176,.031,.92,solid);
  put('box',-2.95,6.077,3,.342,.84);
  put('sack',2.193,5.32,21,.969,1.08);
  put('sack',1.526,5.27,17,.969,1.1);
  put('sack',1.876,5.328,93,1.149,1.14);
  put('trunk',6.097,-5.224,89,1.33,1.05);
  put('toolbox',-5.86,-5.42,-11,.978,1.32);
  put('spanner',-5.311,-5.371,13,.98,1.07);
  put('welder',-5.596,-4.123,-27,.005,1.01,solid);
  put('bottle',-6.373,-4.193,57,.005,1.1,solid);
  put('generator',2.976,-8.478,2,.007,1.11,solid);
  put('can',2.238,-8.594,3,.007,1.08,solid);
  put('breaker',1.501,-8.654,0,1.086,1.1,{mount:.236});
  // Sick bay, mess, aft cabins and engine control. Leave access to
  // every crew member and both sides of each watertight hatch.
  put('medkit',5.075,-16.137,161,.897,1.12);
  put('medkit',5.07,-16.143,16,1.827,.96);
  put('cart',6.965,-17.863,-90,.004,1,solid);
  put('medkit',6.912,-18.097,-89,.905,1);
  put('binder',6.924,-17.539,-81,.906,1.16);
  put('vest',6.751,-12.092,180,1.255,.98,{mount:.112});
  put('bin',-6.906,-18.619,87,.005,1.05,solid);
  put('refuse',-6.839,-17.931,137,.006,1,solid);
  put('suitcase',-6.963,-14.401,86,.008,1.13,solid);
  put('binder',-3.364,-16.305,174,.884,1.09);
  put('binoculars',-3.094,-15.252,-174,.884,1.097);
  put('thermos',-3.687,-15.43,105,.884,1.085);
  put('binder',-5.342,-14.306,4,.884,1.04);
  put('vest',-2.673,-12.101,180,1.262,.97,{mount:.121});
  put('suitcase',2.36,-24.274,7,.895,1.1);
  put('box',6.807,-22.972,46,.896,1.12);
  put('suitcase',5.428,-26.054,0,.01,1,solid);
  put('breaker',-5.625,-21.872,180,1.233,1.33,{mount:.252});
  for(const x of [-1.47,-2.078])put('valve',x,-26.075,0,.737,1.39,back);
  put('compressor',-1.969,-25.438,-92,.004,1.01,solid);
  put('toolbox',-2.824,-24.827,-32,.006,1.11,solid);
  put('pipeTool',-2.711,-24.523,59,.006,1.121,{pitch:-90});
  put('cabinet',-5.361,-21.907,177,.005,1.01,solid);
  for(const [x,z] of [[-5.824,-8.597],[-6.997,-21.199],[7.015,-12.381]])
    put('extinguisher',x,z,z< -11?180:0,.007,1.1,solid);

  // The fuel caches mark six distinct clusters along the flight path.
  for(const z of camps){
    const load=(name,x,d,yaw,s=1)=>put(name,x,z+d,yaw,sand(x,z+d)-.037,s,{shade:false,range:58,gain:1.21});
    load('can',5.284,.884,73,1.22);
    load('chest',3.704,1.318,79,1.38);
    load('barrel',4.904,-1.512,35,1.09);
    load('barrel',5.543,-1.741,155,1.06);
    load('trunk',3.432,-1.321,94,1.25);
    load('tub',4.932,.512,-22,1.29);
    load('generator',2.159,-.093,112,1.46);
  }
  // Embed the scanned ledges in the cliff backing. The rotor clearance
  // grid below also includes their seaward lip, but excludes the tidal
  // boulders, which are lower than the gear and outside the landing zone.
  for(const [z,yaw,w,h] of [[89,78,3.2,3],[108,100,3.1,2.2],[135,71,4,3.5],[153,108,3.3,3.2],
    [171,88,4.1,3.8],[185,73,3.1,2.3],[203,95,4.2,2.9],[223,76,3.8,3.5],
    [240,106,3.3,3],[268,71,3.7,3.5],[284,92,3.45,3.1],[305,80,3.1,2.75],[326,98,3.6,3.4]]){
    const x=shoreX(z)-22.5;
    put('outcrop',x,z,yaw,sand(x,z)-1.21,[w,h,3.15],{range:114,shade:false,gain:1.18});
  }
  for(const [z,a,k] of [[101,163,1.1],[164,17,1.02],[192,218,.85],[220,167,.95],
    [251,72,1.17],[295,12,1.04],[318,26,1.21]]){
    put('reef',shoreX(z)+.48,z,a,sea-.485,[.73*k,.73*k,.92*k],{range:94,shade:false,gain:1.21});
  }
  for(const [z,yaw,s] of [[94,0,1.13],[130,119,1.16],[162,99,.84],[197,57,1.15],
    [210,108,.84],[236,86,1.18],[276,127,.83],[300,69,1.1]]){
    const x=shoreX(z)-17.46;
    put('reef',x,z,yaw,sand(x,z)-.36,[1.13*s,1.68*s,1.06*s],{range:98,shade:false,gain:1.34});
  }
});
