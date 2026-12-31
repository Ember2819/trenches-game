  // Recordings from under the hill, laid end to end by tools/bake-under.py.
  for(const [key,[start,len]] of Object.entries({pound0:[0,.6],pound1:[.65,.6],pound2:[1.3,.6],pound3:[1.95,.62],
    frantic:[2.62,2.25],slam:[4.92,.55],crack0:[5.52,.62],crack1:[6.19,.42],planks:[6.66,.95],spill0:[7.66,1.7],spill1:[9.41,1.9],
    stones:[11.36,1.1],distant0:[12.51,3.8],distant1:[16.36,4.6],ring:[21.01,3.3],squeak0:[24.36,.22],squeak1:[24.63,.26],
    scurry:[24.94,.86],creak0:[25.85,.52],creak1:[26.42,.68],creak2:[27.15,.76],groan:[27.96,1.65],
    drip0:[29.66,.45],drip1:[30.16,.2],drip2:[30.41,.26]})){
    const d=buffer(key,len),from=Math.round(start*hz);
    if(bank.under)d.set(bank.under.getChannelData(0).subarray(from,from+d.length));
  }
