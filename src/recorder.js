// The same moulded flight recorder moves between the deck, a runner's
// harness and the operator's hands. Nothing here is built in other modes.
function createRecorder(){
  const bag=new T.Group();
  bag.name='Flight recorder';
  const paint=0xff6412,rail=0xcc4615,ivory=0xffedbf,white=0xffffff;
  const panel=document.createElement('canvas');
  panel.width=512;panel.height=1024;
  const pen=panel.getContext('2d');
  pen.drawImage(map.image,0,0);
  // Reserve the dial area for the identification plates. The worn metal
  // above it and the prismatic tape below it are shared with the radio.
  function ink(fill,x,y,w,h){pen.fillStyle=fill;pen.fillRect(x,y,w,h)}
  function print(text,size,y,x=29,tone='#e7e1c7'){
    pen.fillStyle=tone;pen.font='900 '+size+'px monospace';pen.fillText(text,x,y);
  }
  ink('#292c27',0,316,512,398);ink('#e4dfc3',13,331,486,204);
  ink('#20231e',18,336,476,194);
  print('DATA',83,413);print('RECORDER',69,476);print('FLIGHT UNIT   /   R-04',25,514);
  for(let j=0;j<3;j++){
    for(const x of [302,359,416]){
      const y=373+j*8;
      pen.beginPath();pen.moveTo(x-33,y+10);pen.lineTo(x,y-12);pen.lineTo(x+33,y+10);
      pen.lineWidth=6;pen.strokeStyle='#ff8a24';pen.stroke();
    }
  }
  ink('#e1e0ce',7,551,498,147);
  for(let i=15;i<294;){
    const w=2+Math.floor(roll()*5);
    ink('#262620',i,562,w,80);i+=w+2+Math.floor(roll()*6);
  }
  print('4382   2578   02',27,679,16,'#242b28');print('04',131,674,323,'#252722');
  for(let i=0;i<1700;i++)ink(i%3?'#39291e30':'#f7f2d52e',roll()*512,320+roll()*388,1+roll()*11,roll()*2.3);
  const atlas=new T.CanvasTexture(panel);
  atlas.repeat.x=2;atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;
  const main=new T.MeshPhongMaterial({map:atlas,vertexColors:true,specular:0x302c25,shininess:19,
    emissive:0x2c0d02,emissiveMap:atlas});
  part=batch();
  slab(0,3,0,384,84,256,paint,22,6);
  slab(0,22,0,391,9,263,rail,23,3);
  slab(0,78,0,398,12,268,rubber,22,3);
  slab(0,89,0,394,48,264,paint,21,10);
  slab(0,135,0,235,6,190,rail,16,4);
  slab(0,140,-4,225,5,172,paint,11,2);
  slab(0,145,-14,184,2,81,white,0,1,[8,326,496,212]);
  slab(-35,145,57,102,1.5,31,white,0,0,[8,552,496,145]);
  for(let s of [-1,1]){
    // Full-height bumper ribs, hinged over-centre latches and rubber feet.
    slab(s*144,0,0,38,81,273,rail,8,4);
    slab(s*144,87,0,40,60,272,paint,8,4);
    slab(s*144,147,0,25,2,215,ivory);
    slab(s*144,20,137,24,56,1,ivory);
    slab(s*144,91,136,24,44,1,ivory);
    slab(s*144,20,-137,24,56,1,ivory);
    slab(s*144,91,-136,24,44,1,ivory);
    slab(s*107,44,137,41,79,13,rubber,3,2);
    slab(s*107,52,145,29,64,8,iron,2,2);
    slab(s*107,53,148,30,12,8,alloy,3,2);
    slab(s*107,58,-136,49,54,17,rubber,5,4);
    for(let j of [-1,1]){
      slab(s*173,0,j*104,57,35,56,rubber,15,3);
      slab(s*173,91,j*104,57,54,56,rubber,15,5);
      cylinder(174*s,145,105*j,8,2,iron,8);
      cylinder(174*s,147,105*j,4,3,alloy,6);
    }
    for(let j=-1;j<=1;j++)slab(s*193,26,j*45,11,52,17,rail,4,2);
    slab(s*67,48,136,27,41,16,rubber,4,2);
    slab(s*67,53,143,16,33,13,iron,4);
  }
  // Strain-relief sleeve and the stitched rubber handle.
  wire([[-66,70,148],[-65,70,177],[-48,70,192],[48,70,192],[65,70,177],[66,70,148]],9,iron,14);
  slab(0,56,192,96,28,31,rubber,8,5);
  for(let i=-3;i<=3;i++)slab(13*i,59,192,4,21,34,plastic,1,1);
  slab(65,145,57,60,6,33,rubber,5,2);
  const shell=assemble(part,main,'Recorder housing');
  bag.add(shell);
  part=batch();
  for(const s of [-1,1]){
    slab(s*190,84,0,20,6,82,white);
    slab(s*35,81,-134,52,7,7,white);
  }
  slab(65,151,57,44,4,18,white,0,1,lens);
  const led=assemble(part,new T.MeshBasicMaterial({color:0xffd475,map:atlas}),'Recorder strobe');
  bag.add(led);part=body;
  const foot=contact.clone();foot.scale.set(.57,1,.59);
  foot.name='Recorder contact';
  scene.add(foot,bag);
  const halo=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,color:0xff8a1d,map:glowMap()}));
  halo.name='Locator glint';scene.add(halo);
  function glowMap(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const c=canvas.getContext('2d'),glow=c.createRadialGradient(32,32,0,32,32,32);
    for(const [r,a] of [[0,1],[.11,.67],[.26,.32],[.59,.078],[1,0]])
      glow.addColorStop(r,'rgba(255,255,255,'+a+')');
    c.fillStyle=glow;c.fillRect(0,0,64,64);
    return new T.CanvasTexture(canvas);
  }

  const touch=new T.Vector3(),grip={p:touch,q:bag.quaternion,weight:0};
  let lifting=false;
  function hide(){bag.visible=halo.visible=foot.visible=lifting=false}
  function reset(){hide();if(bag.parent!==scene)scene.add(bag)}
  function secure(){reset();lifting=true}
  // Bring the near lip up under the support palm. Aiming and all actions
  // that need the hand take priority. No input or shot is ever delayed.
  function take(t){
    if(!lifting)return null;
    if(t>.66||player.ads>.21||player.aiming||player.reload>=0||player.inspect>=0||
        player.knife||player.heal||bearingBow(player)||player.mantle||player.drone||
        player.sling>.02||lan.watching||downTime>=0||!player.hp||!weapons.visible){
      lifting=false;return null;
    }
    if(bag.parent!==weapons)weapons.add(bag);
    const grab=smoothStep(t,0,.175),seat=smoothStep(t,.35,.66);
    const rise=smoothStep(t,.116,.392)*(1-seat),fold=smoothStep(t,.246,.566);
    grip.weight=grab*(1-smoothStep(t,.48,.66));
    bag.position.set(-.21-.132*fold-.1*seat,-.675+.414*rise,-.535+.234*fold);
    bag.rotation.set(.41+.33*rise,-.16-.15*rise,.08+.19*seat,'YXZ');
    touch.set(-.112,.151,.035).applyQuaternion(bag.quaternion).add(bag.position).multiplyScalar(1000);
    return grip;
  }
  function draw({box,owner,carry,goal,ground,fallen,upload,elapsed,ping}){
    foot.visible=halo.visible=false;
    if(carry){
      bag.visible=lifting&&bag.parent===weapons&&elapsed<.66;
      main.emissiveIntensity=.46;led.material.color.setHex(0x77edd7);
      return;
    }
    if(bag.parent!==scene)scene.add(bag);
    bag.visible=true;
    if(ground){
      // Gravity followed by two lossy impacts. Settle the case fully on
      // the floor after the initial impact.
      const t=fallen?elapsed:1;
      const lift=t<.394?.76-4.9*t*t:t<.586?4.9*(t-.394)*(.586-t):
        t<.659?4.9*(t-.586)*(.659-t):0;
      const tip=Math.max(0,1-t/.68),turn=.57*sin(box.x+box.z*6);
      bag.rotation.set(tip*(.63+.43*sin(t*15)),turn+tip*.78,tip*.58*sin(t*21),'YXZ');
      bag.position.set(box.x,.003+Math.max(0,lift)+tip*.064,box.z);
      foot.position.set(box.x,0,box.z);foot.rotation.y=turn;foot.visible=t>.28;
    }else if(owner){
      // Compose from the interpolated torso, including its crouch, lean,
      // stride and shoulder roll. Don't present the case through walls.
      const back=owner.model?.carrierFrame;
      if(!back||!owner.model.root.visible){bag.visible=false;return}
      bag.position.set(0,.332,.21+.008*sin((owner.phase||0)*2)*(owner.walk||0));
      bag.quaternion.identity();
      for(let a=back;a&&a!==scene;a=a.parent){
        bag.position.multiply(a.scale).applyQuaternion(a.quaternion).add(a.position);
        bag.quaternion.premultiply(a.quaternion);
      }
      bag.rotateX(PI*.49);bag.rotateZ(.025*sin(elapsed*6.8));
    }else{
      bag.position.set(goal.x+.085,.23,goal.z+.066);
      bag.rotation.set(0,.08,0);
    }
    const blink=ground?Math.max(0,1-(elapsed%1.22)*4)**2:owner?Math.max(0,1-ping*2.7)**2:.34;
    main.emissiveIntensity=.47+blink*.76;
    led.material.color.setHex(ground||owner&&!upload?0xffab38:0x60edc2).multiplyScalar(1+blink*3);
    if(ground||owner&&blink>.001){
      halo.visible=true;
      halo.position.set(.065,.168,.057).applyQuaternion(bag.quaternion).add(bag.position);
      halo.material.opacity=(ground?.34:0)+.65*blink;
      halo.scale.setScalar(.36+.65*blink);
    }
  }
  hide();
  return {hide,reset,secure,take,draw};
}
