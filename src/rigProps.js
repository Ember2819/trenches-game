  scenery.build(floor,put=>{
    const solid={solid:true},wall={shade:false};
    for(const s of sides){
      put('ring',3.83+s*.197,11.71,s*90,.441,1.04,{mount:.086});
      put('ring',s*17.518,12.06,-s*90,.31,.98,wall);
      put('ring',s*17.518,-12.63,-s*90,.31,.98,wall);
      put('vest',s*6.394,-9.81,0,.95,.96,{mount:.13});
      put('camera',s*7.101,-9.72,-s*37,2.612,1.11,wall);
      put('aircon',s*4.51,-10.429,0,3.642,1.42,{mount:.254});
      put('aircon',s*5.862,-10.429,0,3.642,1.42,{mount:.254});
      put('extinguisher',s*7.177,-14.94,-s*90,0,1.16,solid);
    }
    // Service bay on the pad side. High-vis equipment sits against the
    // hard cases. The landing circle and both evacuation aisles stay free.
    put('generator',-5.54,10.944,14,0,1.32,solid);
    put('can',-6.308,10.888,-19,0,1.17,solid);
    put('can',-6.739,10.73,21,0,1.07,solid);
    put('chest',-3.689,9.432,-9,1.511,1.09);
    put('vest',-8.326,12.388,-14,0,.95,{pitch:-90,hit:false});
    put('welder',-8.24,9.11,47,0,1.04,solid);
    put('bottle',-8.598,9.807,-14,0,1.17,solid);
    put('toolbox',5.842,14.73,-38,1.151,1.24);
    put('ring',-11.534,17.61,90,.726,1,wall);
    put('barrel',-11.149,16.137,-3,0,1,solid);
    put('barrel',-11.841,16.243,-132,0,1,solid);
    // The enclosed repair shop is visible from the flare catwalk.
    put('cart',11.407,13.875,178,0,1.07,solid);
    put('toolbox',11.714,13.965,179,.965,1.016);
    put('press',11.15,13.89,176,.965,.925);
    put('pipeTool',11.7,13.697,-76,.966,.951,{pitch:-90});
    put('tub',11.712,13.854,178,.214,1.05);
    put('can',11.135,13.943,169,.214,.933);
    put('trolley',9.186,13.912,214,0,.99,solid);
    put('box',9.102,13.731,204,.021,.76);
    put('welder',12.633,13.862,163,0,1,solid);
    put('bottle',12.801,13.277,-40,0,1.22,solid);
    put('breaker',10.433,14.195,180,1.326,1.28,{mount:.225});
    put('vest',9.632,14.305,180,1.25,1,{mount:.126});
    // Hand valves mounted on the process lines and in the control bay.
    for(const [x,z,d,s] of [[-10.17,-.38,6.85,1],[12.16,3.09,5.29,-1]]){
      for(const side of sides)put('valve',x+s*1.328,z+d*.32*side+.3,s*90,.685,1.36,wall);
      put('valve',x-.22*s,z+d*.5+.167,0,.931,1.34,wall);
    }
    put('compressor',13.876,4.886,-7,0,1.05,solid);
    put('trolley',-11.98,-2.68,-97,0,1,solid);
    put('barrel',-12.143,-1.932,-16,0,1.01,solid);
    put('barrel',-12.113,-1.244,78,0,1.03,solid);
    put('toolbox',-2.327,4.499,23,.928,1.13);
    put('breaker',-3.186,4.39,90,1.176,1.29,{mount:.219});
    put('cabinet',3.988,3.051,180,0,1.17,solid);
    put('chest',5.949,-.321,-92,1.054,1.12);
    put('cabinet',-1.942,-9.624,0,0,1.23,solid);
    put('binder',3.872,-14.689,13,1.038,.96);
    put('binoculars',4.892,-14.882,8,1.038,1.163,{gain:1.42});
    put('thermos',5.773,-15.11,-19,1.039,.93);
    put('binder',-5.682,-14.69,-27,1.039,.85);
    put('medkit',-4.442,-12.635,-164,2.126,1.05);
    put('shelf',-2.174,-19.172,0,0,1.03,solid);
    put('box',-2.185,-19.165,4,.139,.83);
    put('box',-2.257,-19.166,1,.66,.77);
    put('medkit',-2.193,-19.185,0,1.181,.89);
    put('cabinet',7.185,-18.577,-90,0,1,solid);
    put('breaker',2.123,-19.235,0,1.109,1.31,{mount:.211});
    put('compressor',10.531,-14.049,-8,0,.96,solid);
    put('bottle',-12.168,-18.314,31,0,1.2,solid);
    put('welder',-11.593,-17.963,29,0,.97,solid);
  });
