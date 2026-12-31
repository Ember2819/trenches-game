// Longbow. A turning-bolt marksman's rifle in an aluminium chassis. The
// bolt body, shroud and handle turn about the bore before they slide.
function longbow(){
  root.name='Longbow .308';
  sight.name='Range optic';
  const chassis=0x4b5246,ridge=0x5c6355,shade=0x363b33,black=0x16181a,steelBlack=0x25282a,satin=0x6d6f6b,
    bright=0xa5a298,rubber=0x212322,scrim=0x7c7253,moss=0x5d6040,cream='#cfcbb9';
  const billet=(p,w,c,b,x=0)=>slab(p,w,c,b,x,steel,.03);
  const moulded=(p,w,c,b,x=0)=>slab(p,w,c,b,x,poly,.005);

  function boxMagazine(){
    const base=-98;
    slab([[-37,24],[-37,base],[37,base],[37,24]],25,steelBlack,2);
    for(const s of sides){
      for(const t of [-22,0,22])slab([[t-6,base+14],[t+6,base+14],[t+6,-34],[t-6,-34]],1.6,shade,.6,s*12.9);
      slab([[-34,22],[-34,29],[20,32],[36,30],[36,22]],3,satin,.5,s*10.4);
      box(satin,s*12.7,-14,-14,1.4,5,12,.5);
    }
    mould(rubber,0,base+1,0,28,9,78,2.4);
    mould(0x9b7a3a,0,base+9,0,26.4,3,76,.8);
    finishPart(mag);
    const r=5.95;
    for(const s of sides)turned([[35,0,0x88796a],[35,r*.36,0x6e502d],[35,r*.43,0xc69a52],[35,r-.28,0xe9bc73],[34,r,0x79592f],
      [32.6,r-.9,0xdcaa5e],[31.4,r,0xb18344],[-14,r-.23,0xb28244],[-19,4.1,0xe4b975],[-24,4,0xa3653c],[-34,1.2,0x955838],[-36,0]],
      {x:s*r*.62,y:s>0?31:24.4,n:12});
    finishPart(cartridge);cartridge.visible=false;
    const center=new V(0,-37,0);
    ejected.prepare(mag,center,.062,.0145);
    return center;
  }

  // Fluted body, extractor, cocked shroud and a long handle with a big
  // turned knob. Everything here is centred on the axis it rotates about.
  function turnbolt(){
    turned([[44,0,steelBlack],[44,7,steelBlack],[42,9.6,black,.02],[22,10.4,black,.02],[20,9.2,satin],[18,8.7,bright,.03],
      [-150,8.7,bright,.03],[-151,7.4,satin],[-160,7.4,satin],[-160,0]],{n:36,flutes:0});
    for(let j=0;j<6;j++){const a=j*PI/3+.3;box(satin,8.3*cos(a),8.3*sin(a),-76,1.6,2.4,118,.5,0,0,a)}
    cyl(0xb8402c,0,0,44.6,2.6,1.4,'z',14);
    slab([[-30,-3],[30,-3],[30,3],[-30,3]],2.4,satin,.5,8.6);
    // The handle sweeps back and down from its root ahead of the shroud.
    box(satin,10,-1.4,-6,9,9,17,1.8);
    add(new T.TubeGeometry(new T.CatmullRomCurve3([[11,-2,-7],[21,-6,-6],[33,-13,-2],[43,-20,4]].map(p=>new V(...p))),10,3.9,10,false),satin,0,0,0);
    const at=new T.Vector3(49,-24.4,7);
    ball(black,at.x,at.y,at.z,21,21,21,0,0,0,steel,18);
    ball(steelBlack,at.x-3,at.y+2,at.z-1.6,17,17,17,0,0,0,steel,14);
    for(let j=0;j<3;j++)cyl(shade,41+j*2,-19-j*1.3,2.8+j*1.2,6.4+j*1.1,1.4,'x',18);
    finishPart(bolt);
  }

  function action(){
    // Round receiver. The right side is cut out from the breech to the
    // bridge, over the open magazine.
    const around=(r,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return [r*cos(t),r*sin(t)]});
    const pipe=(a,b,from,to,c=steelBlack)=>cross([...around(18.4,a,b),...around(9.6,b,a)],-(from+to)/2,to-from,c,.6);
    pipe(.02,2*PI-.02,-28,2);
    pipe(1.02,2*PI-.86,2,34);
    pipe(1.02,4.1,34,128);
    pipe(.02,2*PI-.02,128,186);
    box(black,-10.6,-2,-80,1,16,94,.2);
    // The bridge carries its own flat for the scope rail.
    slab([[-26,14],[186,14],[186,24],[-26,24]],17,steelBlack,1.4);
    rail(-18,178,31,0x2f3334);
    for(const s of sides)for(const u of [-10,60,110,170])socket(s*8.6,20,-u,2.5);
    cyl(satin,-17.4,4,12,4.6,4,'x',16);
    box(satin,-18.6,3,10,3,8,14,1.2);
    print(-18.5,2,-150,40,6.5,['LONGBOW'],cream);
    box(0xb13524,14.4,11.4,14,3,3,3,.8);
  }

  function chassisBody(){
    // Lower half: a machined trough, magazine well, trigger bow and grip.
    billet([[-34,-13],[-30,-24],[-12,-26],[4,-37],[12,-48],[26,-53],[78,-53],[90,-60],[96,-60],[96,-32],[172,-32],[172,-50],[182,-47],[196,-30],[200,-13]],33,chassis,1.6);
    for(const s of sides){
      billet([[-32,-14],[200,-14],[200,-6],[180,-2],[36,-2],[28,-8],[-32,-8]],5.4,ridge,1,s*16.6);
      billet([[92,-62],[100,-68],[168,-68],[176,-60],[176,-30],[92,-30]],5,chassis,1,s*16);
      billet([[104,-58],[164,-58],[166,-40],[102,-40]],1.4,shade,.5,s*18.7);
      pin(s*16.8,-22,-12,4);pin(s*16.8,-24,-186,4);pin(s*16.7,-38,-66,2.7);
      recess(s,16.8,48,-22,48,8);
      for(let j=0;j<3;j++)recess(s,16.8,132+j*17-17,-22,10,8);
    }
    box(black,0,-31,-134,27,3,78);
    slab([[86,-54],[92,-54],[95,-74],[91,-82],[86,-80],[88,-68]],16,steelBlack,.9);
    billet([[23,-74],[37,-82],[69,-83],[84,-77],[91,-66],[91,-54],[97,-54],[98,-73],[88,-85],[71,-90],[36,-88],[21,-80]],13,chassis,1);
    // Slab-sided fore-end with rounded shoulders and slots right through.
    const fore=[[-22,14],[-25,8],[-25,-19],[-19,-28],[19,-28],[25,-19],[25,8],[22,14],[14,14],[14,4],[-14,4],[-14,14]];
    cross(fore,-203,16,ridge,1.2);
    cross(fore,-302,184,chassis,1.3);
    cross(fore,-398,10,ridge,1.2);
    for(const s of sides)for(let j=0;j<5;j++)recess(s,25,232+j*34,-5,25,8.6);
    for(let j=0;j<4;j++){box(shade,0,-28.4,-236-j*38,10,1,24,.4);box(black,0,-28.8,-236-j*38,7,.8,21,.3)}
    // Strips of scrim knotted round the front. They break the outline.
    for(let j=0;j<7;j++){
      const z=-352-j*6.4,wob=sin(j*2.3)*1.3;
      cross([[-24+wob,17],[-27,8],[-27,-20],[-20,-30.4],[20,-30.4],[27,-20],[27,8],[23,17.4],[10,19],[-10,18.4]],z,5.8,j%3===1?moss:j%3?scrim:0x6b6648,.9,poly);
    }
    for(const [x,y,z,a] of [[-27,-14,-358,.5],[-26,-20,-374,-.3],[27,-12,-366,.4],[12,-31,-384,.2],[-8,-32,-362,-.4]]){
      mould(j2(z),x,y-9,z,1.6,20,5,.6,a,0,a*.6);
    }
    print(-19.5,-49,-134,40,7,['LB–308','CHASSIS 02'],cream);
    // Keep the capacity stamp on the fixed well when the box comes out.
    print(19.5,-49,-134,30,5,['.308   5 RD'],'#a9a595');
    patina(-25.3,-8,-296,150,26,8101);patina(25.3,-8,-296,150,26,55);patina(-19.2,-10,-80,160,9,4120);patina(19.2,-10,-80,160,9,614);
  }
  function j2(z){return z%4?scrim:moss}

  function barrel(){
    turned([[-180,15,steelBlack],[-226,14,steelBlack],[-250,12,black],[-620,10,black,.01],[-622,8.4,satin],[-626,8.4,satin],[-627,13,steelBlack,.03],
      [-690,13,steelBlack,.03],[-692,11.6,satin],[-692,5,black],[-640,5,black],[-640,0]],{n:36});
    turned([[-410,11.6,black],[-600,10.5,black,0,1.6]],{n:48,flutes:6,land:1.5});
    // Three-chamber brake. Its ports are dark cuts between square baffles.
    for(let j=0;j<3;j++)for(const s of sides)box(black,s*9.4,0,-642-j*16,9,13,8,.6);
    for(let j=0;j<4;j++)cyl(satin,0,0,-634-j*16,13.4,1.2,'z',36);
    // Folded bipod under the nose of the chassis.
    box(steelBlack,0,-34,-392,30,10,26,2);
    cyl(satin,0,-36,-392,5,42,'x',18);
    for(const s of sides){
      const z0=-392,z1=-560;
      cyl(steelBlack,s*17,-37,(z0+z1)/2+16,5.6,132,'z',16);
      cyl(satin,s*17,-37,-548,4.2,60,'z',14);
      for(let j=0;j<5;j++)cyl(black,s*17,-37,-526-j*9,4.4,1.4,'z',14);
      ball(rubber,s*17,-37,-582,15,15,17);
      box(satin,s*17,-30.6,-486,7,3,12,1);
    }
  }

  function stock(){
    // Skeleton stock with a raised comb, a spacer stack and a spare round
    // sleeve strapped to the off side.
    cyl(steelBlack,0,-5,46,13,30,'z',24);
    billet([[-58,-26],[-28,-24],[-28,14],[-40,18],[-58,16]],31,chassis,1.8);
    billet([[-204,-22],[-54,-18],[-54,4],[-204,4]],18,shade,1.8);
    billet([[-204,-84],[-190,-88],[-176,-60],[-100,-26],[-100,-14],[-130,-18],[-186,-44],[-204,-50]],18,shade,1.8);
    billet([[-206,-94],[-192,-94],[-188,10],[-206,10]],28,chassis,2);
    moulded([[-196,6],[-70,6],[-66,14],[-72,28],[-84,34],[-184,34],[-196,28]],33,rubber,3.4);
    for(const s of sides){
      cyl(satin,s*9,2,92,3.6,12,'y',14);
      cyl(satin,s*11,2,166,3.6,12,'y',14);
      pin(s*15.8,-6,42,4.2);cyl(black,s*15,-12,196,8,2,'x',20);pin(s*16,-12,196,3.4);
    }
    for(let j=0;j<3;j++)box(j%2?black:shade,0,-40,208+j*4,30,100,3.4,1.2);
    mould(black,0,-40,228,36,112,17,5);
    for(let j=0;j<13;j++)mould(0x0e0f10,0,-88+j*8,236.4,32,3,2,.8);
    // Elastic cuff: four rounds with their noses down.
    moulded([[-172,-12],[-96,-12],[-96,30],[-172,30]],3,0x4c4a38,.8,-18);
    for(let j=0;j<4;j++)turned([[34,0,0xb18344],[34,5,0xe9bc73],[32.4,5.9,0x79592f],[31,5.9,0xb18344],[-14,5.8,0xb28244],[-19,4.1,0xe4b975],[-34,1.4,0x955838],[-36,0]],
      {axis:'y',x:-24.6,y:10,z:106+j*16,n:14});
    mould(0x5b5840,-24.8,14,130,14,10,70,3);
  }

  mag.position.set(0,-47,-134);
  controls();
  const magCenter=boxMagazine();
  turnbolt();
  grip();action();chassisBody();barrel();stock();
  finishPart(root);
  const glass=scope();
  glass.material.uniforms.kind.value=2;
  lettering();
  return {root,mag,cartridge,bolt,selector,shoe,glass,magCenter,well:mag.position.clone(),
    port:new V(17,8,-86),muzzle:new V(0,0,-694)};
}
