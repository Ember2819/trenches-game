// Running is for getting across the open: a third quicker than a walk, heard
// from further away and with the gun out of the shoulder. Five seconds empty
// the lungs. Then it takes a rest of about three before the legs go again.
const RUN={spend:5.2,rest:9,pause:.8,again:.3};
const runPace=(p,field)=>atSea()?3.7:isAshline()?3.5:p.stair?2.9:field?4.4:4.15;
function sprintStep(p,dt,want){
  // The body has already moved. A key held against a wall costs nothing.
  const speed=p.ground?Math.hypot(p.x-p.previousX,p.z-p.previousZ)/dt:0;
  if(want&&wasPressed('sprint'))p.duck=false;
  if(p.wind<=0)p.spent=true;
  else if(p.wind>=RUN.again)p.spent=false;
  const going=want&&!p.spent&&!p.duck&&p.crouch<.4&&!p.mantle&&!hanging(p);
  p.sprint=damp(p.sprint,+going,going?7:12,dt);
  if(p.sprint<.002)p.sprint=0;
  if(going&&speed>2){p.wind=Math.max(0,p.wind-dt/RUN.spend);p.rest=RUN.pause}
  else if((p.rest-=dt)<=0)p.wind=Math.min(1,p.wind+dt/RUN.rest*(speed<.5?1.4:1));
}
// A thin line under the ammunition, there only while the breath is short.
const windBar=(()=>{
  const bar=$('wind');
  let last=100,red=false;
  return p=>{
    const width=p.hp&&!p.drone?Math.round(p.wind*100):100,spent=!!p.spent&&width<100;
    if(width!==last){bar.style.width=.09*width+'em';bar.style.opacity=+(width<100);last=width}
    if(spent!==red)bar.classList.toggle('spent',red=spent);
  };
})();
