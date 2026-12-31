  // Bow and arrow recordings, laid end to end by tools/bake-bow.py.
  for(const [key,[start,len]] of Object.entries({draw0:[0,.98],draw1:[1.03,.92],strain:[2,1.06],loose0:[3.11,.72],loose1:[3.88,.5],
    nock0:[4.43,.3],nock1:[4.78,.3],nock2:[5.13,.34],plank0:[5.52,.5],butt0:[6.07,.42],butt1:[6.54,.48],butt2:[7.07,.42],
    sheet:[7.54,.5],whiz0:[8.09,.48],whiz1:[8.62,.46],whiz2:[9.13,.44]})){
    const d=buffer('bow_'+key,len),from=Math.round(start*hz);
    if(bank.bow)d.set(bank.bow.getChannelData(0).subarray(from,from+d.length));
  }
