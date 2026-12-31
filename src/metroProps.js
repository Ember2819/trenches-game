  // A few riders left in a hurry. Keep all four crossings and the line
  // down the centre of the car clear, including a crouched sight line.
  scenery.build(floor,put=>{
    const solid={solid:true};
    put('suitcase',4.62,7.868,-10,0,.93,solid);
    put('suitcase',4.274,-2.9,-76,0,.96,solid);
    put('suitcase',-4.926,5.05,84,.458,.93);
    put('binder',5.02,-.85,-94,.46,1.08);
    put('suitcase',-.949,2.55,89,.523,.843);
    put('binder',1.002,1.92,-94,.501,.83);
    put('suitcase',.957,-7.73,-89,.524,.814);
    put('clip',.998,-2.927,-112,.502,1);
    put('note',.999,-2.927,-110,.515,.86);
    put('binder',-.945,-3.05,74,.502,.97);
    put('box',-.956,-8.34,90,.505,.619);
    put('extinguisher',-.962,6.37,99,0,1.1,solid);
    put('wet',-4.116,7.28,22,0,1.02,{solid:true,gain:.6});
    put('wet',4.84,-9.025,-18,0,1.06,{solid:true,gain:.64});
    put('phone',-5.004,12.61,0,.947,1.06,{mount:.151});
    put('phone',4.998,2.611,0,.947,1.06,{mount:.151});
    put('phone',-5,-3.608,180,.94,1.06,{mount:.151});
    for(const s of sides){
      put('camera',s*4.355,7.076,-s*55,2.514,1.04,{shade:false,gain:.63});
      put('camera',s*4.348,-2.984,-s*122,2.55,1.04,{shade:false,gain:.69});
      put('extinguisher',s*7.766,12.936,-s*90,0,1.23,solid);
    }
    // The utility corridor has an unfinished electrical repair. One cart
    // stays at the locked-out wall, the other carries cartons at dispatch.
    put('breaker',-9.357,7.196,0,1.225,1.33,{mount:.182});
    put('cart',-9.35,7.457,-6,0,.96,solid);
    put('toolbox',-9.625,7.431,4,.865,1.081);
    put('pipeTool',-9.243,7.488,-15,.866,1,{pitch:-90});
    put('spanner',-9.016,7.461,7,.866,.954);
    put('cutters',-9.347,7.412,84,.193,1.127,{pitch:-90});
    put('trolley',-11.892,14.983,178,0,1,solid);
    put('bin',-12.029,-5.929,93,0,1,solid);
    put('refuse',-11.502,-6.141,-21);
    put('refuse',-12.115,-5.21,16,0,1.19,solid);
    put('cabinet',-8.883,-7.212,90,0,1.11,solid);
    put('trolley',9.354,6.101,-148,0,1,solid);
    put('box',9.263,5.908,-61,.022,.91);
    put('box',9.315,5.892,-77,.332,.85);
    put('cabinet',9.066,-13.691,180,0,1.08,solid);
    put('cart',-7.29,-19.967,15,0,.94,solid);
    put('toolbox',-7.535,-19.91,11,.847,.995);
    put('tub',-7.087,-20.021,14,.847,.94);
    put('tub',-7.404,-19.933,14,.187,1.037);
    put('generator',-6.012,-20.166,14,0,1.27,solid);
    put('can',-5.271,-19.808,18,0,1,solid);
    put('barrel',12.664,-17.15,-18,0,.99,solid);
    put('box',12.548,-16.455,-8,0,1.14);
  });
