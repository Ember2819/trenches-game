// A client submits the bore direction of one shell. Only the host (or
// solo simulation) expands it. Every pellet follows its own swept path
// through the scenery and the current poses. No cone-shaped hitboxes.
const shellContacts=[];
function launchKit(source,x,y,z,dx,dy,dz,spec,most=1){
  const power=Math.min(most,spec.pierce);
  const r=launch(source,x,y,z,dx,dy,dz,spec.velocity,spec.damage,power);
  if(spec.arrow){r.arrow=true;return inheritFlight(r)}
  if(!spec.pellets||lan.guest)return r;
  const volley=r.volley={credited:false,near:0,x,y,z};
  const flat=Math.hypot(r.dx,r.dz),inv=flat?1/flat:0;
  const rx=flat?-r.dz*inv:1,rz=r.dx*inv;
  const ux=-rz*r.dy,uy=flat,uz=rx*r.dy;
  const phase=random()*Math.PI*2;
  // One central pellet, then staggered radii and azimuths. This gives
  // each trigger pull a different pattern without clumping all the shot
  // on one side of the aim point.
  for(let i=1;i<spec.pellets;i++){
    const theta=phase+i*2.399963+(.5-random())*.45;
    const radius=spec.cone*Math.sqrt((i-.45+random()*.85)/spec.pellets);
    const a=Math.cos(theta)*radius,b=Math.sin(theta)*radius;
    const pellet=launch(source,x,y,z,r.dx+a*rx+b*ux,r.dy+b*uy,r.dz+a*rz+b*uz,spec.velocity,spec.damage,power);
    pellet.volley=volley;
  }
  return r;
}
// Apply one reaction, sound and network strike per struck person in a
// physics tick. Accuracy counts shells that connect, even if a spread
// catches two opponents or pellets arrive on opposite sides of a tick.
function collectPellet(r,victim,head,legs){
  const v=r.volley;
  const distance=Math.hypot(r.x-v.x,r.y-v.y,r.z-v.z);
  const damage=r.damage*(head?1.68:legs?.68:1)*(1-.57*smoothStep(distance,6,25))*savage(r.source,distance);
  for(let i=0;i<shellContacts.length;i++){
    const hit=shellContacts[i];
    if(hit.victim===victim&&hit.round.volley===v){
      hit.damage+=damage;
      if(head&&!hit.head){hit.round=r;hit.head=true}
      return;
    }
  }
  shellContacts.push({round:r,victim,head,damage,distance});
}
