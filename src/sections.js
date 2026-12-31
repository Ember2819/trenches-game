// A 1v1 is fought over one small part of a map. Every way out of it is
// boarded up. The boards are ordinary walls in a floor plan of their own, so
// people, bots, rounds and sight lines all stop at them, and the full map
// never changes.
// gates: centre x and z, length, the axis they run along, height.
// starts: three places out of sight of one another, the first two for a pair.
const sections=[
  {site:DISTRICT,level:0,name:'Reception',mid:[-5.6,4.4],
    gates:[[-9.4,-1.77,2.5,'x',2.56],[-2.65,-1.77,2.5,'x',2.56],[2.15,-1.77,2.5,'x',2.56],[4.77,5,2.5,'z',2.56],[0,12.64,8.3,'x',3.5]],
    starts:[[-12.8,-.8],[3.9,-.8],[-3.9,11.6]]},
  {site:DISTRICT,level:0,name:'Forecourt',mid:[0,18.6],
    // Three screens as well. The street is one long view without them.
    gates:[[0,13.36,8.3,'x',3.5],[0,17.6,3.4,'z',2.3],[-3.4,23,3.6,'z',2.3],[5.6,21.6,3.4,'z',2.3]],
    starts:[[-12.9,14.7],[12.7,14.7],[.2,24.8]]},
  {site:DISTRICT,level:1,name:'Medical Wing',mid:[-4,4],
    gates:[[-8.32,-4.62,2.6,'x',2.56],[1.76,-5.64,2.6,'x',2.56],[3.77,-.51,2.6,'z',2.56],[3.77,7.8,2.6,'z',2.56]],
    starts:[[-12.8,-3.4],[2.6,12],[-12.6,12]]},
  {site:DISTRICT,level:2,name:'Administration',mid:[4,-6],
    gates:[[-3.78,-.66,2.6,'z',2.56],[-3.78,-7.52,2.6,'z',2.56],[1.47,3.7,2.6,'x',2.56],[10.6,3.7,2.6,'x',2.56]],
    starts:[[-2.6,2.6],[12.8,-11.6],[-2.6,-12]]},
  {site:DISTRICT,level:3,name:'Residential',mid:[4,-2],
    gates:[[-5.87,-7.75,2.6,'z',2.56],[-6.1,3.4,3.9,'z',3.5],[.92,5.14,2.6,'x',2.56],[10,5.14,2.6,'x',2.56]],
    starts:[[-4.6,4],[12.8,-11.8],[-4.8,-12]]},
  {site:ASHLINE,level:0,name:'Bunker',mid:[2.2,3],
    gates:[[-2.15,9.8,2.3,'z',2.7],[0,11.05,2.3,'x',2.7],[9.95,2.7,2.3,'z',2.7],[1.7,-2.36,2.3,'x',2.7],[-3.05,.3,2.3,'z',2.7],[5.6,11.05,1.5,'x',2.06]],
    starts:[[-1.8,-1.1],[8.8,3.4],[-.3,9.6]]},
  {site:ASHLINE,level:0,name:'Fire Trench',mid:[0,9.8],
    gates:[[-9.9,7,2.3,'z',2.7],[8.6,5.02,2.3,'x',2.07],[2.2,5.78,2.3,'x',2.7],[0,14.25,2.3,'x',2.7],[5.6,11.05,1.5,'x',2.06]],
    starts:[[-9.2,7.2],[8.8,7],[0,13.6]]},
  {site:ASHLINE,level:0,name:'West Flank',mid:[-8.6,-2.6],
    gates:[[-5,8.35,2.3,'x',2.7],[-5.6,-8,2.3,'x',2.7],[-3.95,.3,2.3,'z',2.7],[-13.95,-2.8,1.5,'z',2.06]],
    starts:[[-5,7.3],[-5.6,-7],[-4.8,.3]]},
  // All of it under the ground. Bring a light.
  {site:ASHLINE,level:0,name:'Galleries',mid:[11.9,12.5],
    gates:[[5.6,11.05,1.5,'x',2.06],[13.95,2.8,1.5,'z',2.06],[1.95,16.3,1.5,'z',2.06],[17.35,16.9,1.5,'z',2.06]],
    starts:[[16.5,3],[3.2,16.3],[12.1,18.5]]},
  ...metroSections,...rigSections
];
const sectionsOf=site=>sections.flatMap((s,i)=>s.site===site?[i]:[]);
// 0 is a surprise. The lead's seed settles it, so everybody agrees.
function pickSection(site,choice,seed){
  const list=sectionsOf(site);
  return sections[list[choice>0?(choice-1)%list.length:Math.floor(sampleSeed(Math.imul(seed,0x9e3779b9)+0x51ed)*list.length)]];
}
const THICK=.17;
const gateBox=([x,z,long,axis,h])=>({x,z,w:axis==='x'?long:THICK,d:axis==='x'?THICK:long,y:0,h,gate:true});
function sectionPlan(s){
  const floor=map.floors[s.level];
  return s.plan??=floorPlan(Object.create(floor,{
    walls:{value:floor.walls.concat(s.gates.map(gateBox))},within:{value:s.mid}
  }));
}
// Somebody went at these openings in a hurry with whatever was lying around.
function buildBoards(){
  const T=THREE;
  let seed=90210;
  const roll=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
  const sheet=document.createElement('canvas');sheet.width=sheet.height=256;
  const ctx=sheet.getContext('2d');
  // Two textures share the sheet: sawn grain above, and rust-streaked ribbed
  // iron below. Both run along U.
  ctx.fillStyle='#b9b2a6';ctx.fillRect(0,0,256,128);
  for(let i=0;i<360;i++){
    const y=roll()*128,shade=roll();
    ctx.strokeStyle='rgba('+(shade<.7?'38,30,23,':'236,228,212,')+(.04+.14*roll())+')';
    ctx.lineWidth=.4+roll()*1.5;ctx.beginPath();
    const x=roll()*256-70,long=40+roll()*220,bend=(roll()-.5)*5;
    ctx.moveTo(x,y);ctx.quadraticCurveTo(x+long/2,y+bend,x+long,y+(roll()-.5)*2);ctx.stroke();
  }
  for(let i=0;i<7;i++){
    const x=roll()*256,y=10+roll()*108,r=2+roll()*3;
    for(let k=4;k--;){ctx.strokeStyle='rgba(33,23,16,.3)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y,r*(1+k*.8),r*(.6+k*.34),0,0,7);ctx.stroke()}
  }
  for(let i=0;i<256;i++){
    const l=92+46*Math.sin(i*Math.PI/8);
    ctx.fillStyle='rgb('+[l*1.04,l,l*.95].map(Math.round).join()+')';ctx.fillRect(i,128,1,128);
  }
  for(let i=0;i<90;i++){
    const x=roll()*256,y=128+roll()*90,h=14+roll()*70,g=ctx.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,'rgba(96,52,26,'+(.15+.4*roll())+')');g.addColorStop(1,'rgba(96,52,26,0)');
    ctx.fillStyle=g;ctx.fillRect(x,y,1+roll()*6,Math.min(h,256-y));
  }
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=4;
  const material=new T.MeshLambertMaterial({map,vertexColors:true});
  for(const s of sections){
    const pos=[],normal=[],uv=[],rgb=[],index=[];
    for(const [cx,cz,long,axis,h] of s.gates){
      // Local axes: a along the opening, y up, n out of its face.
      const put=(a,y,n)=>axis==='x'?[cx+a,y,cz+n]:[cx+n,y,cz-a];
      const turn=(a,y,n)=>axis==='x'?[a,y,n]:[n,y,-a];
      function plank(a,y,n,la,ly,ln,tilt,tone,iron=false){
        const c=Math.cos(tilt),q=Math.sin(tilt),slip=roll();
        for(const [na,ny,nn] of [[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[1,0,0],[-1,0,0]]){
          const base=pos.length/3;
          // Edge vectors that wind counterclockwise seen from outside.
          const [ua,uy,un]=nn?[nn,0,0]:ny?[1,0,0]:[0,0,-na],[va,vy,vn]=nn?[0,1,0]:ny?[0,0,-ny]:[0,1,0];
          for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
            const A=(na+ua*i+va*j)*la,Y=(ny+uy*i+vy*j)*ly,N=(nn+un*i+vn*j)*ln;
            pos.push(...put(a+A*c-Y*q,y+A*q+Y*c,n+N));
            normal.push(...turn(na*c-ny*q,na*q+ny*c,nn));
            const along=iron?A/1.1:(la>ly?A:Y)/1.25,over=iron?Y/2.9+.5:(la>ly?Y:A)/.42+.5;
            uv.push(along+slip,iron?.02+.46*over:.52+.46*clamp(over,0,1));
            const dirt=tone*(ny?.7:1)*(.62+.38*Math.min(1,(y+Y)/.9));
            rgb.push(dirt,dirt*.96,dirt*.9);
          }
          index.push(base,base+1,base+2,base,base+2,base+3);
        }
      }
      plank(0,h/2,0,long/2,h/2,.016,0,.42,true);
      for(const side of [-1,1]){
        for(let y=.1;y<h-.07;y+=.2+.03*roll()){
          const short=roll()<.3?roll()*.34:0,where=(roll()-.5)*short;
          plank(where,y,side*.034,(long-short)/2,.082+.014*roll(),.014,(roll()-.5)*.13/long*2,.34+.36*roll());
        }
        const posts=Math.max(2,Math.round(long/1.5));
        for(let i=0;i<posts;i++)
          plank(((i+.5)/posts-.5)*long*.94,h*.5,side*.061,.052,h*.5-.02,.013,(roll()-.5)*.03,.3+.2*roll());
        const lean=Math.min(1.1,Math.atan2(h*.62,Math.min(long,3)));
        plank((roll()-.5)*.3,h*.5,side*.077,Math.min(long,3)*.46/Math.max(.5,Math.cos(lean)*1.3),.066,.011,roll()<.5?lean*.8:-lean*.8,.42+.2*roll());
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(index);
    const mesh=s.boards=new T.Mesh(g,material);
    mesh.name='Boards / '+s.name;mesh.castShadow=mesh.receiveShadow=true;
    mesh.visible=false;scene.add(mesh);
  }
}
// The section in play, or null. Set before a floor is entered.
let section=null;
function useSection(s){
  if(section)section.boards.visible=false;
  section=s;
  if(s){s.boards.visible=true;renderer.shadowMap.needsUpdate=true}
}
