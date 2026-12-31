// A step interrupts a ray at tread height. Walking still uses the ramp.
window.checkPath=()=>{
  const check=(ok,name)=>{if(!ok)throw Error('Path / '+name)};
  const data={bounds:[-10,10,-10,10],walls:[
    {x:6.25,z:0,w:.5,d:4,h:3},
    {x:0,z:4,w:2,d:.5,h:3,navOnly:true},
    {x:11,z:0,w:.5,d:1,h:1}
  ]};
  const open=floorPlan(data);
  const p=floorPlan({...data,rayOnly:[{x:0,z:0,w:1,d:3,y:1.25,h:.25}]});
  const a={x:-4,z:0},b={x:4,z:0};
  check(p.boxes.length===2&&p.boxes[0].l===6,'physical walls');
  check(open.sees(a,b)&&!p.sees(a,b,1.4,1.4),'sight through tread');
  check(p.trace(-4,1,0,1,0,0,8)===8,'below tread');
  check(p.trace(0,3,0,0,-1,0)===1.5,'top of tread');
  check(p.trace(-9,1.4,0,1,0,0,18)===8.5,'long ray hits nearest blocker');
  check(p.clear(a,b)&&p.pass(0,0)&&p.route(a,b).length===1,'unobstructed route');
  check(p.fits(0,0,0,.3,1.7)&&p.support(0,0,2,.3)===0&&p.peekLimit(-1,1.3,0,1,0)===1,'body clearance');
  check(p.trace(0,1,2,0,0,1,4)===4&&!p.pass(0,4),'navigation only');
  check(p.pass(5.5,0,.5)&&!p.pass(5.501,0,.5),'touching a wall across tiles');
  check(p.support(5.501,0,3,.5)===3&&!p.fits(5.501,0,0,.5,1),'adjacent support');
  check(p.trace(0,1,0,1,0,0,7,.5)===5.5,'swept radius');
  check(p.trace(12,.5,0,-1,0,0,2)===.75,'wall beyond the walkable area');
  return true;
};
