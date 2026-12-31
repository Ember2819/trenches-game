// A deep pan, a compressed seal and a lid with separate shock bumpers.
// Keep the skirt dark where it sits down in the mud.
slab(0,6,0,734,107,450,olive,32,7);
slab(0,104,0,764,17,473,rib,40,4);
slab(0,120,0,761,13,474,rubber,39);
slab(0,132,0,764,43,473,olive,40,11);
for(const s of [-1,1]){
  for(const q of [-1,1]){
    const x=329*s,z=190*q;
    slab(x,0,z,126,37,120,rubber,27,6);
    slab(x,29,z,107,93,104,iron,24,5);
    slab(x,128,z,120,66,115,plastic,25,10);
    slab(x,188,z,95,12,92,iron,19,4);
    slab(s*370,2,q*114,34,189,26,rib,6,6);
    slab(s*253,5,q*223,32,189,36,rib,6,6);
    detail(()=>cylinder(s*352,200,q*211,8,3,alloy,6));
    // Separate skirt ribs on the broad, otherwise flat vertical walls.
    slab(s*166,12,q*221,26,99,23,olive,5);
    slab(s*305,21,q*239,30,99,12,plastic,3);
  }
  // Recessed end plates carry the same patch as the lid. The lip above
  // the patch protects it from boot scuffs along the ground.
  slab(s*367,14,0,21,95,175,iron,6);
  slab(s*381,149,0,21,33,181,plastic,5,5);
  const X=s*379;
  face([X,21,s*40],[X,21,-s*40],[X,101,-s*40],[X,101,s*40],0xffffff,label);
  for(const q of [-1,1])slab(s*379,26,q*68,9,67,10,alloy);
  // Link lamps on both long faces.
  for(const q of [-1,1])slab(s*143,110,q*240,43,36,16,rubber,4,2);

  // Two over-centre latches with rolled steel bails. Their feet attach
  // to the pan and the hooks catch the lid just above the rubber seam.
  const x=s*208;
  slab(x,52,231,56,113,19,rubber,4,4);
  slab(x,60,241,42,69,14,alloy,4,2);
  slab(x,70,249,34,51,9,iron,3,2);
  slab(x,135,241,48,22,15,alloy,4,2);
  slab(x,77,254,30,12,7,orange);
  detail(()=>wire([[x-20,98,253],[x-24,115,258],[x-22,151,253],[x,157,252],
    [x+22,151,253],[x+24,115,258],[x+20,98,253]],4,alloy,10));
  // Cast hinge blocks and a visible pin on the opposite side.
  slab(x,70,-230,65,85,24,iron,6,3);
  wire([[x-39,124,-243],[x+39,124,-243]],9,alloy,1);
  slab(x,107,-242,45,34,22,plastic,5,4);
  // Drop handle, folded flat against the case.
  slab(s*89,76,233,38,56,31,plastic,5,5);
  wire([[s*89,106,242],[s*87,90,261],[s*79,58,265],[s*57,56,265]],8,alloy,6);
}
slab(0,42,265,132,28,28,rubber,8,6);
detail(()=>{
  for(let i=-4;i<=4;i++)slab(i*13,44,266,5,24,27,iron);
});
slab(0,52,-226,194,65,9,plastic,3);
face([90,55,-232],[-90,55,-232],[-90,115,-232],[90,115,-232],0xffffff,[5,734,502,158]);

// The radio is flush-mounted in its own rubber cradle. Power and RF
// fittings live in the narrow channel behind it, clear of the controls.
slab(-44,174,28,348,15,277,rubber,17,6);
slab(-44,185,28,335,15,265,iron,11,5);
face([-204,201,153],[116,201,153],[116,201,-97],[-204,201,-97],0xffffff,[13,330,486,380]);
cylinder(57,201,-4,19,3,rubber,12);
for(let i=0;i<3;i++){
  const x=i*100-144,z=85,a=[-.75,1.12,-1.6][i];
  cylinder(x,201,z,30,5,rubber,16);
  cylinder(x,206,z,25,17,plastic,16,24);
  cylinder(x,223,z,24,3,iron,16,20);
  detail(()=>{
    wire([[x+6*sin(a),226,z-6*cos(a)],[x+19*sin(a),226,z-19*cos(a)]],2,creamTape,1);
    for(let j=0;j<10;j++){
      const b=tau*j/10;
      slab(x+24*sin(b),207,z+24*cos(b),4,13,4,0x262723);
    }
  });
}
for(const x of [35,78]){
  cylinder(x,201,-57,16,6,rubber);
  cylinder(x,207,-57,13,5,alloy,8);
  cylinder(x,212,-57,9,6,plastic);
}
for(const x of [154,314])slab(x,173,27,18,28,277,rib,5,5);
slab(234,174,33,134,9,186,olive,6,4);
// The operator's site tape and a worn inventory tag on the storage hatch.
face([170,184,99],[299,184,94],[294,184,-35],[165,184,-30],0xffffff,label);
face([175,184,118],[293,184,118],[293,184,106],[175,184,106],0xffffff,[45,835,410,31]);

// A push-to-talk speaker mic in a retaining clip, with a coiled lead.
slab(-277,173,38,109,19,225,iron,15,6);
slab(-277,186,36,90,30,200,rubber,19,8);
slab(-277,200,87,97,22,117,plastic,20,6);
slab(-323,198,-6,11,15,58,orange,4,2);
detail(()=>{
  for(const x of [162,305])for(const z of [-119,174])cylinder(x,175,z,9,6,alloy,6);
  for(let i=-3;i<=3;i++){
    const w=72-i*i*3;
    slab(-277,222,86+i*11,w,4,6,0x171919,2);
  }
  slab(-277,216,-17,66,3,27,iron);
  face([-307,220,-7],[-247,220,-7],[-247,220,-27],[-307,220,-27],0xffffff,[9,738,494,148]);
  wire([[-277,202,-54],[-276,206,-95],[-249,208,-121],[-212,208,-127]],8,rubber,7);
  const coil=[];
  for(let i=0;i<=72;i++){
    const t=i/72,a=9*tau*t;
    coil.push([-212+113*t,208+12*sin(a),-139+12*cos(a)]);
  }
  wire(coil,4.8,rubber,72);
  wire([[-99,208,-127],[-80,208,-132],[-77,191,-155]],7,rubber,4);

  // Sealed coax gland at the mast, with a brass elbow and two strain
  // reliefs. The shorter positive lead is bound to its mate near the plug.
  for(const x of [-77,182,236]){
    cylinder(x,174,-155,23,14,iron,8);
    cylinder(x,188,-155,18,12,x===-77?alloy:brass,10);
    cylinder(x,200,-155,11,12,rubber);
  }
  wire([[-285,210,-151],[-233,212,-181],[-130,204,-196],[3,208,-179],
    [31,216,-128],[35,218,-57]],8,rubber,16);
  wire([[182,208,-155],[162,215,-125],[107,212,-111],[79,218,-89],[78,217,-57]],6,0xb34021,10);
  wire([[236,208,-155],[193,213,-103],[138,207,-83],[98,210,-78],[78,216,-57]],5,rubber,12);
  for(const z of [-88,-102])slab(34,207,z,22,17,6,alloy);
});
