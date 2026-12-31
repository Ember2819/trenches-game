// Backing straps, latches and the pawls of the two tie-downs.
function lash(x,z,w,d,h){
  for(const s of sides){
    const X=x+s*w*.33,Z=z+d*.5;
    box(X,h*.327,Z+.035,.109,.203,.052,steel,'plain','print');
    box(X,h*.327+.016,Z+.066,.069,.154,.028,black,'plain','print');
    for(const dy of [-.061,.005,.068])
      face(X,h*.327+dy,Z+.086,.096,.018,0,grey,'plain','print');
    box(X,h*.327+.011,Z+.092,.019,.094,.019,yellow,'plain','print');
  }
}
function systems(){
  // Cable and fuel hose loops connect the equipment to their sockets.
  function run(line,gauge,col){
    for(let i=1;i<line.length;i++)pipe(line[i-1],line[i],gauge,col,5,'print');
  }
  run([[1.6,1.18,-8.758],[1.6,.47,-8.774],[1.6,.189,-8.661],[1.82,.071,-8.426],
    [2.01,.04,-8.182],[2.513,.031,-8.01],[2.861,.105,-8.113],[2.89,.322,-8.313]],.024,black);
  run([[1.566,1.62,-8.796],[1.56,2.458,-8.801],[1.7,2.618,-8.801],[4.8,2.618,-8.801],
    [4.951,2.721,-8.801],[4.951,3.096,-8.801]],.033,steel);
  run([[-5.62,.65,-4.17],[-5.21,.462,-3.971],[-5.083,.191,-3.98],[-4.979,.05,-4.09],
    [-4.627,.031,-4.328],[-4.418,.038,-4.17],[-4.703,.052,-3.887],[-5.842,.054,-3.703],
    [-6.29,.186,-3.876],[-6.391,.456,-4.155]],.021,black);
  const lay=mooringLine();
  for(const s of sides)for(const z of [5,25,-7,-25])lay(s*8.85,z);
  // Bolt plates for the body of each winch directly above the hull.
  for(const s of sides)for(let i=0;i<5;i++){
    const x=s*6.417,z=17.495+i*2.096;
    flat(x,.012,z,.234,.314,steel,'plain','print');
    flat(x,.014,z,.15,.233,black,'plain','print');
    for(const t of sides)flat(x+t*.078,.016,z,.039,.242,grey,'plain','print');
    pipe([x-.082,.054,z],[x+.082,.054,z],.033,grey,6,'print');
  }
  // Supply and return risers in engine control, with hanger clamps,
  // round hand valves, drain line and two offset mounting plates.
  for(const [x,col] of [[-1.47,0x456c68],[-2.078,rust]]){
    const z=-26.12;
    for(const [a,b] of [[.03,.744],[1.26,2.655]])pipe([x,a,z],[x,b,z],.131,col,10);
    for(const y of [.114,.719,1.281,2.046,2.384]){
      box(x,y,z-.126,.41,.078,.152,steel,'plain','print');
      pipe([x,y-.04,z],[x,y+.04,z],.163,grey,10,'print');
    }
    pipe([x,2.552,z],[-2.53,2.552,z],.101,col,8);
    for(const s of sides){
      box(x+.183*s,1.56,z-.16,.044,.177,.084,grey,'plain','print');
      box(x+.183*s,.475,z-.16,.044,.177,.084,grey,'plain','print');
    }
  }
  run([[-2.19,.671,-25.449],[-2.36,.531,-25.667],[-2.411,.184,-25.683],[-2.428,.046,-25.36],
    [-2.331,.04,-25.015],[-1.759,.031,-24.814],[-1.52,.091,-25.17],[-1.437,.79,-26.086]],.028,black);
  // Lifeline just above the trim, aligned with each set of cabin doors.
  for(const s of sides)for(const [a,b] of [[-25.87,-21.549],[-18.012,-9.573]]){
    const x=s*7.716;
    pipe([x,1.05,a],[x,1.05,b],.041,cream,7);
    for(let k=0;k<5;k++){
      const z=mix(a,b,k*.25);
      box(x-s*.046,1.048,z,.175,.063,.083,steel,'plain','print');
    }
  }
}
