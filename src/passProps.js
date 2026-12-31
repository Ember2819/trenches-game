// The bed is stationary in camera space during the drive. All roadside
// equipment is on a second transform and comes to rest with the road.
function dressPass(){
  scenery.build(floor,put=>{
    for(const s of sides){
      const x=truck+s*1.02;
      put('chest',x,rear+4.384,s*91,1.608,.692,{gain:1.65,range:22});
      put('medkit',x,rear+.922,-s*90,bed+.017,.821,{gain:1.89,range:19});
      put('can',x,rear+3.237,s*88,bed+.015,.629,{gain:1.96,range:19});
    }
    put('extinguisher',truck+.443,rear+4.83,181,bed+.015,1.098,{gain:1.46});
    put('spade',truck-.978,rear+4.972,181,1.627,.974,{pitch:-10});
  });
  const ground=scenery.build(floor,put=>{
    const solid={solid:true},worn={solid:true,tint:0xe1d7c7};
    // The emergency radio sits under the work light in the guard post.
    put('radio',-13.655,-3.746,6,.946,1.05);
    put('lamp',-15.265,-3.821,96,.947,.923);
    put('binder',-14.655,-3.522,7,.946,1.18);
    put('note',-13.083,-3.382,14,.946,1.225);
    put('binoculars',-12.664,-3.557,47,.947,1.23,{gain:1.37});
    put('thermos',-14.371,-3.751,38,.946,1.05);
    put('box',-12.146,-3.695,7,.946,1.085);
    put('seat',-13.697,-2.334,153,.003,1.02,{...solid,tint:0x838a80});
    put('water',-14.02,-3.784,49,.946,1.02);
    put('shelf',-11.493,-6.764,-1,.002,1.173,solid);
    for(let i=0;i<3;i++)put('box',-11.489,-6.748,1+i*2,.157+.594*i,1.027);
    put('medkit',-11.48,-6.748,1,1.939,1.069);
    put('bin',-15.552,1.249,63,0,1.043,solid);
    put('refuse',-15.562,.562,43,0,.995,solid);
    put('files',-15.637,-1.15,90,0,1,solid);
    put('alarm',-11.142,2.058,0,1.493,1.411,{mount:.024});
    put('aircon',-15.18,2.306,0,1.97,1.19,{mount:.271});
    put('extinguisher',-11.216,2.263,17,.008,1.223,solid);
    put('cabinet',-10.707,2.332,1,0,1.347,solid);
    put('camera',-9.625,2.264,34,2.881,1.58,{shade:false});
    // The covered car sits just inside the left stall. Drivers can
    // still pass the centre post on the way to the service bench.
    put('covered',7.649,12.63,181,.004,1,{solid:[1.644,4.204,1.368],gain:1.57,range:61});
    put('cutters',12.312,12.25,-90,1.224,1,{mount:.048});
    put('pipeTool',12.318,12.997,-90,1.553,1.091,{mount:.042});
    put('compressor',11.715,12.535,1,.003,1.088,solid);
    put('bottle',11.848,11.268,47,.004,1.119,solid);
    put('bottle',11.433,11.2,-33,.004,.939,solid);
    put('welder',7.155,15.485,-225,.003,1.01,solid);
    put('cart',8.789,16.736,-176,0,1.215,solid);
    put('toolbox',8.552,16.7,-172,1.098,1.123);
    put('spanner',9.03,16.489,103,1.098,.985);
    put('can',9.216,16.718,-161,1.098,.97);
    put('breaker',12.08,14.22,-90,1.428,1.22,{mount:.273});
    put('breaker',6.824,15.784,90,1.473,1.07,{mount:.259});
    put('trolley',11.8,14.699,-133,0,1.024,solid);
    put('trolley',7.218,16.81,-147,.002,1.14,solid);
    put('ladder',12.829,15.921,91,0,1.33,{pitch:-13,solid:[.664,.432,2.835]});
    put('hydrant',5.719,11.876,64,.006,1.236,solid);
    put('extinguisher',9.482,10.849,-177,.003,1.28,solid);
    for(let i=0;i<3;i++)put('tyre',4.461,15.21,43*i,i*.2315,1.411,{pitch:-90,solid:i===0?[.721,.721,.697]:false});
    put('tyre',5.125,14.613,24,.005,1.33,{pitch:-90,hit:false});
    put('can',3.967,11.539,12,.007,1.144,solid);
    put('can',4.387,11.402,34,.007,1.095,solid);
    put('sack',4.594,20.696,88,.993,.997);
    put('sack',3.865,20.629,94,.993,.971);
    // The loading yard and emergency supply point.
    put('chest',3.283,-11.221,6,1.168,1.059);
    put('medkit',3.295,-11.207,9,1.491,.97);
    put('generator',3.376,-12.557,83,.006,1.239,solid);
    put('can',2.844,-12.131,86,.009,.965,solid);
    put('trunk',-9.442,6.278,177,2.122,.911);
    put('medkit',-10.761,6.41,-4,1.067,1.09);
    put('water',-10.342,6.391,14,1.064,1.34);
    put('toolbox',-14.163,-11.17,11,2.241,.94);
    put('chest',8.869,1.583,181,1.053,1.103);
    put('trunk',-4.72,-19.879,-8,.004,1.219,worn);
    put('ammo',-4.856,-19.854,92,.557,1.097);
    put('ammo',-5.175,-19.813,80,.557,1.127);
    put('torch',-4.36,-19.848,-39,.557,1.069);
    put('sack',-13.058,19.45,-9,1.052,1.196);
    put('barrel',-16.542,6.315,11,.002,1.092,solid);
    put('barrel',-16.433,7.057,-91,.002,.948,solid);
    put('barrel',15.934,10.422,-32,.005,.976,solid);
    put('barrel',16.614,10.387,-27,.005,1.052,solid);
    put('barrel',16.241,9.788,21,.005,1.148,solid);
    put('switch',-16.218,-12.785,-19,.01,1.299,solid);
    put('switch',-17.523,-12.726,-5,.01,1.091,solid);
    put('divider',-18.987,2.467,6,.002,1.16,solid);
    put('divider',19.149,12.05,-75,.002,1.25,solid);
    put('chest',14.772,-17.62,13,1.053,1.033);
    // Granite only beyond the fence. No hidden ballistic wall between
    // two walkable positions. Keep the pass open over the tunnel mouth.
    const beyond={shade:false,hit:false,gain:1.49,tint:0xb1c0d7,range:65};
    for(const side of sides){
      for(let i=0;i<9;i++){
        const z=i*6.35-25.05+rand(-.61,.61),h=rand(1.58,3.681);
        put('outcrop',side*24.736,z,-side*90+rand(-12,12),-.638,[rand(2.84,4.821),h,2.719],beyond);
        if(i%2===1)put('reef',side*22.636,z+1.863,side*rand(68,118),-.648,[1.29,1.474,.62],beyond);
      }
      for(const x of [-20,-13.03,7.1,15,21.994]){
        put('outcrop',x,31.116*side,(side<0?0:180)+rand(-6,6),-.35,[rand(2.92,3.756),rand(1.18,3.014),2.67],beyond);
      }
    }
    for(const [x,z,a,s] of [[-19.427,-3.396,108,.79],[-19.459,-16.441,87,.92],[19.919,19.782,74,.714],[20.031,1.334,89,.877]]){
      put('log',x,z,a,-.285,s,{tint:0xc7cec8,gain:1.22,shade:false,solid:[s*4.05,.82,s*.81]});
    }
  });
  moving.push(ground);
}
