// All the night light in the district shares one depth-tested, additive
// batch. The map baker has no clock and needs only the original masonry.
const hasDeployment=typeof afterDark!=='undefined';
if(hasDeployment){
  // Small, mipmapped pools of light. Black gutters keep the windows soft
  // as they recede. Dark gaps between the panes follow the facade atlas.
  const masks=painted(256,256,ctx=>{
    ctx.fillStyle='#000';ctx.fillRect(0,0,256,256);
    // 0–3 paired panes, 4–6 balconies, 7–8 half-open shutters, 9–10
    // arches, 11 soft spill, 12 downlight, 13 tube, 14 beacon, 15 uplight.
    for(let i=0;i<16;i++){
      ctx.save();ctx.translate(i%4*64,(i>>2)*64);
      ctx.beginPath();ctx.rect(1,1,62,62);ctx.clip();
      const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
      function pool(x,y,r,c){
        const g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,c);g.addColorStop(1,'#000');
        rect(0,0,64,64,g);
      }
      if(i<9){
        // Curtains seen by lamplight, slatted blinds and half-open doors.
        const x=[14,44,8,53,45,21,17,11,36][i],y=i%3===0?37:14;
        pool(x,y,i===6?53:76,'#fff');
        const folds=i===5?0:i%3?22:48;
        for(let u=4;u<folds;u+=4)rect(i%2?u:62-u,2,1.75,60,'#26160361');
        if(i===4||i===6){
          // Furniture against a light wall, the other side in shadow.
          rect(1,44,16,18,'#140c09b0');rect(8,39,6,9,'#2d1a0b9c');
          rect(47,29,16,33,'#140c09c0');
        }
        if(i===3||i===7)for(let j=6;j<55;j+=6)rect(1,j,62,2,'#0009');
        if(i<4){
          if(i<2)rect(i?1:34,2,29,60,'#0009');
          rect(30,1,4,62,'#060606');
        }else if(i<7){
          for(const u of [21,29,44])rect(u,1,3,62,'#080808');
          rect(i===4?1:32,2,29,60,i===6?'#000c':'#0008');
          if(i===5)for(let j=5;j<31;j+=5)rect(2,j,42,1.5,'#060303af');
        }
        if(i===2||i===8)rect(1,2,62,14,'#000a');
        if(i===1||i===7)rect(3,46,29,17,'#121212');
        rect(1,59,62,3,'#0d0805ac');
      }else if(i<11){
        // Light behind the pointed arches of the drum.
        ctx.beginPath();ctx.moveTo(3,62);ctx.lineTo(3,17);
        ctx.lineTo(32,2);ctx.lineTo(61,17);ctx.lineTo(61,62);ctx.clip();
        pool(i===9?12:47,53,56,'#fff');
        for(let j=10;j<62;j+=11)rect(j,1,2,62,'#000c');
        rect(0,35,64,2,'#000c');
      }else if(i===11)pool(32,32,31,'#fff');
      else if(i===12){
        // A hood cuts off the upper half of the light on the wall.
        for(let j=2;j<62;j++){
          const r=10+.33*j,l=(1-j/66)/(1+.025*j);
          const g=ctx.createLinearGradient(32-r,0,32+r,0);
          g.addColorStop(0,'#000');g.addColorStop(.5,'#fff');g.addColorStop(1,'#000');
          ctx.globalAlpha=l;rect(0,j,64,1,g);
        }
      }else if(i===13){
        pool(32,32,31,'#bbb');rect(9,27,46,10,'#fff');
      }else if(i===14){
        pool(32,32,31,'#999');rect(26,26,12,12,'#fff');
      }else pool(32,57,50,'#fff');
      ctx.restore();
    }
  });
  material('lamplight',masks,{...overlay,blending:T.AdditiveBlending,fog:false},true,false);
  // Culling only changes mesh visibility. Gate the entire material at
  // render-list creation, including after a restart or a time change.
  Object.defineProperty(materials.lamplight,'visible',{get:()=>!!afterDark.value});
}
function lampQuad(k,c,l,p,q,r,s){
  quad('lamplight',c,p,q,r,s,.242,.242,(k%4+.016)*.25,(3-(k>>2)+.016)*.25,l);
}
function lamp(x,y,z,w,h,k,c,l){
  if(!hasDeployment)return;
  const a=x-w/2,b=x+w/2,t=y+h/2,u=y-h/2;
  lampQuad(k,c,l,[a,u,z],[b,u,z],[b,t,z],[a,t,z]);
}
// Fixed coordinates in the 150px facade bays. Leave the closed shutters,
// grilles, air conditioners, broken walls and all balcony rails in shadow.
const panes=[
  [51,52,55,48],[49,55,68,38],null,[49,49,55,54],
  [72,48,62,35],[98,39,25,58],[56,48,49,37],[31,51,59,33],
  [78,38,26,58],[60,41,70,44],[64,41,34,55],null,
  [43,46,60,50],[59,44,54,35],null,null
];
const bulbs=[0xffb263,0xff9741,0xffcc85,0xffb355,0xff8640,0xbfdeed];
function occupiedBay(x,y,z,X,Y,Z,i,flip,chance,frame){
  if(!hasDeployment||!panes[i])return;
  // Independent of construction order and of both random streams.
  const n=Math.sin(ox*73.63+oz*9.91+x*37.4+z*5.3+y*15.21)*49207.43;
  const a=(n-Math.floor(n))/chance;
  if(a>=1)return;
  const [u,v,w,h]=panes[i],[U,V,W,H]=frame||[0,0,150,150];
  const left=(u-U%150)/W,top=(v-V%150)/H;
  const dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
  // The offset follows the face normal. The far blocks need a little
  // more depth separation from the masonry. Attenuate by district ring.
  const d2=ox*ox+oz*oz,offset=(d2>1800?.037:.013)/len;
  const l=(.25+.9*a)/(1+.00029*d2),c=bulbs[(a*103|0)%bulbs.length];
  // Change the curtains from one balcony to the one above.
  const storey=Math.round(y/3.35);
  const k=[1,4,7,9,13].includes(i)?4+Math.abs(Math.round(oz)+storey)%3:
    [5,8,10].includes(i)?7+(a*13|0)%2:(a*39|0)%4;
  function pt(f,t){
    return [x+dx*f-dz*offset,Y-(Y-y)*t,z+dz*f+dx*offset];
  }
  function pane(kind,gain,pad){
    const A=left-pad*w/W,B=left+(1+pad)*w/W,C=top-pad*h/H,D=top+(1+pad)*h/H;
    const l=flip?1-B:A,r=flip?1-A:B;
    lampQuad(kind,c,gain,pt(l,D),pt(r,D),pt(r,C),pt(l,C));
  }
  pane(k,l,0);
  pane(11,l*.083,.84);
}

// A fixed bulb under a projecting hood, and the light down the supporting
// wall. Separate the two planes so a lintel can cut off either one.
function awningLamp(x,y,z,w,h,c){
  lamp(x,y,z+.28,w*.19,.43,13,0xffe2ad,1.35);
  lamp(x,y,z+.27,w*.57,2.1,11,c,.15);
  lamp(x,y-h*.5,z,w,h,12,c,.40);
}
