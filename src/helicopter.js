// Metres from the landing marker, nose towards -Z. The player boards at
// z=0 from either side and looks out from the clear aisle between seats.
const root=new T.Group(),body=new T.Group();
root.add(body);
const silhouette=batch(),airframe=batch(),fittings=batch(),interior=batch(),wheels=batch(),glass=batch(),consoleParts=batch();
const {form,tube,box,quad}=airframe;
const hull=0x505446,trim=0x383e36,edge=0x77796b,paintedEdge=0x969887;
const dark=0x1b201f,rubber=0x212423,aluminum=0xb7b9ae,canvas=0x84856e;
const sides=[-1,1];
const night=typeof afterDark==='undefined'?{value:0}:afterDark;
// Leave the cabin lamps off while the aircraft is stowed. The pass has
// lit apron edges and a stronger sky reflection than the district roof.
const cabinLevel={get value(){return !root.visible||!night.value?0:typeof onPass==='function'&&onPass()?2:1}};
// Passengers and fittings sample the practical lights in carried(), before
// the figure's own contact shadows. Reuse the room irradiance on the roof.
function cabinLight(shader){
  shader.uniforms.rescueNight=cabinLevel;
  shader.uniforms.aircraft={value:root.matrixWorld};
  shader.vertexShader='uniform float rescueNight; uniform mat4 aircraft;\n'+shader.vertexShader.replace('#include <fog_vertex>',`
    if(rescueNight>.5&&indoors.x<.5){
      vec3 h=(worldPosition.xyz-aircraft[3].xyz)*mat3(aircraft);
      vec3 localNormal=turned*mat3(aircraft);
      float side=abs(h.x);
      if(rescueNight>1.5&&side<3.3&&h.y>-.47&&h.y<4.95&&abs(h.z)<11.){
        vec3 glow=vec3(.131,.164,.206)+vec3(.219,.366,.481)*max(0.,dot(turned,vec3(-.77,.56,-.3)));
        vec3 bounce=vec3(.65,.347,.128)*max(0.,-turned.y+.078)/(1.62+abs(worldPosition.y));
        roomShade=vec4(glow+bounce,.9);
      }
      if(side<1.96&&h.y>.28&&h.y<2.61){
        if(abs(h.z)<1.41){
          // Two rows of red lamps above the aisle. The open doors admit
          // blue skylight, strongest on surfaces facing out of the cabin.
          vec3 toLamp=vec3(clamp(h.x,-.521,.521),2.23,0.)-h;
          float d2=dot(toLamp,toLamp)+.18;
          float red=(.082+max(0.,dot(localNormal,toLamp)*inversesqrt(d2)))/(d2+.28);
          float door=.105+max(0.,clamp(h.x*2.,-1.,1.)*localNormal.x)*(.22+side);
          float reach=(1.-smoothstep(1.04,1.96,side))*(1.-smoothstep(1.12,1.41,abs(h.z)));
          reach*=1.-smoothstep(2.27,2.57,h.y);
          vec3 fill=vec3(.056,.075,.118)+door*vec3(.18,.37,.74)+red*vec3(2.29,.127,.048);
          roomShade=rescueNight>1.5?mix(roomShade,vec4(fill,1.),reach):vec4(fill,reach);
        }else if(h.z< -1.61&&h.z> -3.7&&h.y>1.49&&h.y<2.48&&side<1.17){
          // A cool kick from the panel catches the chins and flight visors.
          vec3 toPanel=vec3(.63*sign(h.x),1.71,-3.09)-h;
          float light=(.08+max(0.,dot(toPanel,localNormal)))/(.21+dot(toPanel,toPanel));
          roomShade=vec4(vec3(.05,.08,.11)+vec3(.21,1.35,1.66)*light,1.);
        }else if(h.z< -3.2&&h.y<1.48){
          // Scatter off the dust also catches the lip around the landing lamp.
          vec3 beam=vec3(-.571,.52,-4.57)-h;
          float d2=dot(beam,beam),lit=max(0.,dot(beam,localNormal))/(.18+d2);
          roomShade=vec4(vec3(.07,.09,.13)+lit*vec3(1.22,.89,.53),1.-smoothstep(.34,1.72,d2));
        }
      }
    }
    #include <fog_vertex>
  `);
}
// Four half-size prints share square 14. The two on the right are
// the running length and the reinforced turnback of the same webbing.
const firstAid=16,webbing=17,release=20,turnback=21;
// Aircraft fittings, upholstery and stencilled panels use one local atlas.
// Each inset stud has a small sunlit lip. Darken overlapping sheet edges.
const paint=metal.clone();
paint.specular.setHex(0x232421);
paint.shininess=23;
// Keep the sheet on the CPU for weathering. Upload the finished pixels
// directly so neither a GPU readback nor a second canvas pass is needed.
function paintSheet(){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const c=sheet.getContext('2d',{willReadFrequently:true});
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function label(text,x,y,px,color='#d7cdae'){
    c.font='bold '+px+'px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(text,x,y);
  }
  function stud(x,y,r=2){
    for(const [offset,size,color] of [[1,r+1,'#fff7'],[-1,r+1,'#111411c9'],[0,r*.64,'#898978']]){
      c.fillStyle=color;c.beginPath();c.arc(x,y+offset,size,0,tau);c.fill();
    }
  }
  function seam(x,y,w,h,aspect=1){
    c.strokeStyle='#1118105e';c.lineWidth=5;c.strokeRect(x,y,w,h);
    c.strokeStyle='#111711ea';c.lineWidth=1.5;c.strokeRect(x,y,w,h);
    c.strokeStyle='#fffe';c.lineWidth=1;c.strokeRect(x+2,y+2,w-4,h-4);
    // Fastener heads stay round even on the broad sliding doors.
    c.save();c.scale(1/aspect,1);
    for(const k of [8,-8]){
      const v=k>0?k:h+k,u=k>0?k:w+k;
      for(let j=10;j<=w-8;j+=17)stud((x+j)*aspect,y+v,1.3);
      for(let j=29;j<h-18;j+=23)stud((x+u)*aspect,y+j,1.3);
    }
    c.restore();
  }
  // Scratches follow the direction of travel along the threshold. Use
  // fixed offsets so these marks never touch the actors' random stream.
  function scuffs(y,h,count){
    for(let j=0;j<count;j++){
      const x=(j*97)%253,v=y+(j*j*11+j*19)%h;
      rect(x,v,1+((j*53)%17),1+j%2,j%3?'#f3e3b928':'#12181556');
    }
  }
  const ink='#292e29';
  rect(0,0,1024,1024,'#efefeb');
  for(let i=0;i<16;i++){
    c.save();c.translate(i%4*256,(i>>2)*256);c.beginPath();c.rect(0,0,256,256);c.clip();
    if(i===0){
      // Worn enamel, with a few hairline mineral deposits and chips.
      for(let j=0;j<420;j++)rect(256*rnd(),256*rnd(),1+2*rnd(),2+18*rnd()**4,j%2?'#1a20160e':'#fff3');
    }
    if(i===1){
      rect(0,0,256,256,ink);
      rect(5,9,246,238,'#cebb8a');rect(12,21,232,214,ink);
      label('RESCUE',128,123,52,'#dfcb9d');
      label('LIFT HANDLE',128,189,29,'#cdbb96');
    }
    if(i===2){
      rect(0,0,256,256,'#56594a');label('71',128,199,211,'#bab699');
      for(const x of [83,191])rect(x,20,4,185,'#56594a');
      label('AIR   RESCUE',128,229,21);
      scuffs(25,190,83);
    }
    if(i===3){
      rect(0,0,256,256,'#baa573');rect(12,16,232,224,ink);label('CAUTION',128,74,44);
      rect(27,90,202,6,'#baa573');label('KEEP CLEAR',128,144,30);
      label('OF INTAKE',128,190,30);rect(30,209,197,6,'#baa573');
    }
    if(i===4){
      rect(0,0,256,256,'#474840');
      for(const y of [16,188]){
        rect(0,y,256,46,'#aaa996');rect(0,y,256,7,'#dad4bf');rect(0,y+41,256,11,'#272a28');
        c.save();c.translate(0,y+24);c.scale(1,6);
        for(let x=16;x<256;x+=28)stud(x,0,1.4);
        c.restore();
      }
      rect(0,78,256,99,'#262823');
      c.save();c.transform(1,0,-.14,1,0,0);
      for(let x=3;x<294;x+=28)rect(x,78,14,99,'#bd9146');
      c.restore();
      scuffs(38,180,254);
    }
    if(i===5){
      for(let j=0;j<4;j++){
        const g=c.createLinearGradient(64*j,0,64*j+64,0);
        for(const [at,k] of [[0,'#8c8b80'],[.09,'#c8c8bc'],[.31,'#e0e1d5'],[.85,'#ccccbe'],[1,'#88897d']])g.addColorStop(at,k);
        rect(64*j,0,64,256,g);
      }
      for(let y=0;y<256;y+=3)rect(0,y,256,1,'#292a2621');
      for(let x=5;x<256;x+=64)for(let y=0;y<256;y+=7)rect(x,y,1,4,'#fff9');
    }
    if(i===6){
      // Rubber anti-skid inserts between the tracks. Recess the D-rings
      // and shade the strips that run below the seat pans.
      rect(0,0,256,256,'#434740');
      const shade=c.createLinearGradient(0,0,0,256);
      for(const [k,color] of [[0,'#999991'],[.18,'#ceccbe'],[.79,'#c0bbab'],[1,'#888777']])shade.addColorStop(k,color);
      for(const x of [6,128]){
        rect(x,6,120,244,shade);rect(x,6,1,244,'#f0ebdb');
        rect(x+10,13,100,230,'#787971');
        for(let j=16;j<242;j+=5){
          rect(x+10,j,100,1,'#33362e68');
          rect(x+10,j+1,100,1,'#f6f5ed50');
        }
        for(const y of [17,69,128,187,238])for(const u of [5,115])stud(x+u,y,1.4);
        for(const y of [54,202]){
          const u=x+60;
          stud(u,y,12);stud(u,y,9);
          c.strokeStyle='#d8cebc';c.lineWidth=2;c.beginPath();c.arc(u,y,7,0,pi);c.stroke();
          rect(u-9,y-2,18,4,'#4f5048');rect(u-8,y-2,16,1,'#ebe8d7');
        }
      }
      scuffs(12,230,118);
    }
    if(i===7||i===8){
      const wash=c.createLinearGradient(0,0,0,256);
      for(const [y,color] of [[0,'#68695f'],[.1,'#d3d3c9'],[.42,'#f7f6ef'],[.81,'#e2dfcf'],[1,'#aba28a']])wash.addColorStop(y,color);
      rect(0,0,256,256,wash);
      seam(9,9,238,238,i===7?1.9:1);
      scuffs(237,10,83);scuffs(8,6,44);
      if(i===8){
        rect(14,126,230,3,'#2b302bbb');rect(14,129,230,1,'#fff9');
        for(const y of [117,138])for(let x=28;x<244;x+=24)stud(x,y,1.4);
        seam(58,34,80,66);rect(173,203,49,7,'#2227');
      }
      for(let k=0;k<64;k++)rect(9+rnd()*237,11+rnd()*192,1+rnd()*4,rnd()*57,'#3329101b');
    }
    if(i===9){
      // Dusty magnesium wheel, dished centre and scalloped ventilation slots.
      c.translate(128,128);
      const g=c.createRadialGradient(0,0,0,0,0,126);
      for(const [r,col] of [[0,'#272924'],[.39,'#53554a'],[.6,'#afa998'],[.78,'#747463'],
          [.84,'#373930'],[.9,'#a39f88'],[.95,'#d2ccb2'],[1,'#24231e']])g.addColorStop(r,col);
      rect(-128,-128,256,256,g);
      for(let j=0;j<10;j++){
        c.rotate(tau/10);stud(0,50,7);
        c.fillStyle='#161b1b';c.beginPath();c.roundRect(-14,68,28,24,7);c.fill();
        rect(-10,90,20,2,'#ffffff80');stud(29,92,3);
      }
    }
    if(i===10){
      rect(0,0,256,256,'#252824');
      for(let y=0;y<256;y+=9)for(let x=0;x<256;x+=9){
        rect(x,y,6,5,'#0d100f');rect(x,y+5,6,1,'#6d7068');
      }
    }
    if(i===11){
      rect(0,0,256,256,'#732f24');rect(14,25,228,206,'#c6b998');
      label('DANGER',128,111,58,'#732f24');label('KEEP CLEAR',128,182,34,'#732f24');
    }
    if(i===12){
      rect(0,0,256,256,'#a6a49c');
      for(const s of sides)for(let j=-256;j<512;j+=32){
        c.beginPath();c.moveTo(j,0);c.lineTo(j+s*256,256);c.strokeStyle='#24252390';c.lineWidth=4;c.stroke();
        c.strokeStyle='#e1e2d58a';c.lineWidth=1;c.stroke();
      }
    }
    // The cockpit faceplates share a tile with the door release.
    if(i===13){
      c.save();c.scale(.5,.5);
      rect(0,0,256,256,'#38372d');label('PULL',128,81,51);
      rect(32,101,192,110,'#b29055');label('OPEN',128,180,67,ink);c.restore();
      rect(128,0,128,128,'#343833');rect(153,19,78,30,'#0f1e19');
      label('INTERCOM',192,15,10);label('126.75',192,41,18,'#9ff2cd');
      for(let k=0;k<5;k++){
        rect(139+k*22,56,18,17,'#181d1c');label(1+k,148+k*22,68,11);
        for(let j=0;j<3;j++)rect(139+k*22,81+j*7,17,4,j===2?'#c69551':'#1a2624');
      }
      label('VHF    ·    AUX',192,117,10);
      for(const x of [138,246])for(const y of [11,119])stud(x,y,3);
      c.save();c.translate(64,192);
      rect(-64,-64,128,128,'#292d29');
      for(const [r,color] of [[61,'#131713'],[56,'#8e8e82'],[53,'#262926'],[49,'#111718']]){
        c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
      }
      label('LIGHTS',0,28,9);
      c.rotate(-2.43);
      for(let j=0;j<=30;j++){
        rect(-1,-46,2,j%5?5:12,j>25?'#df804c':'#ddd5bb');c.rotate(.162);
      }
      c.rotate(-1.91);rect(-2,-36,4,51,'#e0d7ad');stud(0,0,7);c.restore();
      rect(128,128,128,128,'#111f22');
      for(let y=139;y<252;y+=12)for(let x=138;x<=246;x+=12)
        rect(x,y,2,2,'#6faaa2');
      for(let r=20;r<=50;r+=14){
        c.beginPath();c.arc(192,193,r,0,tau);c.strokeStyle='#57928d';c.stroke();
      }
      rect(190,153,3,45,'#b5ddbe');rect(180,187,24,3,'#f5c069');
    }
    if(i===14){
      rect(0,0,128,128,'#3e4534');rect(6,6,116,116,'#d0c9af');
      rect(22,50,84,28,'#8b3a2a');rect(50,22,28,84,'#8b3a2a');
      // Bound selvedges, twin rows of stitches and fine transverse ribs.
      const weave=c.createLinearGradient(128,0,256,0);
      for(const [at,col] of [[0,'#43453d'],[.07,'#eee9cd'],[.14,'#79786c'],[.21,'#c9c8af'],
          [.64,'#e3e0cd'],[.86,'#acaa98'],[.93,'#e9e4c8'],[1,'#56554b']])weave.addColorStop(at,col);
      rect(128,0,128,256,weave);
      for(let y=0;y<256;y+=2)rect(128,y,128,1,'#27282239');
      for(let x=136;x<250;x+=6)rect(x,0,2,256,'#34322b2c');
      for(const x of [146,236])for(let y=0;y<256;y+=8)rect(x,y,4,5,'#fff6cc');
      c.save();c.strokeStyle='#ffedb7';c.lineWidth=4;c.setLineDash([8,3]);
      c.strokeRect(154,142,76,100);c.beginPath();
      c.moveTo(154,142);c.lineTo(230,242);c.moveTo(154,242);c.lineTo(230,142);c.stroke();c.restore();
      // Cast ring, index marks and the red rotary cam under its raised grip.
      rect(0,128,128,128,'#41443c');
      for(const x of [3,109]){
        rect(x,142,16,100,'#ada88f');rect(x,145,16,94,'#68685e');
        rect(x+3,163,10,58,'#151715');
        for(const y of [154,230])stud(x+8,y,4);
      }
      c.translate(64,192);c.scale(.72,1);
      const dial=c.createRadialGradient(0,0,0,0,0,62);
      for(const [at,col] of [[0,'#491f14'],[.46,'#922f1f'],[.52,'#451d16'],[.55,'#161915'],
          [.65,'#41403a'],[.7,'#d1ccae'],[.86,'#929282'],[.92,'#e4dbbf'],[.97,'#20231d']])dial.addColorStop(at,col);
      c.fillStyle=dial;c.beginPath();c.arc(0,0,62,0,tau);c.fill();
      c.save();c.rotate(.62);rect(-43,-10,86,28,'#270d08bf');c.restore();
      for(let k=0;k<12;k++){
        c.rotate(tau/12);
        if(k%3===1)stud(0,49,5);
        else rect(-1,45,2,8,'#3b3930');
      }
    }
    if(i===15){
      rect(0,0,256,256,'#75776c');
      for(let j=0;j<24;j++){
        rect(0,7+10*j,256,5,'#2c2e29');rect(0,7+10*j,256,1,'#dddaca');
      }
      for(const x of [6,227]){
        rect(x,0,23,256,'#bcb9a6');
        for(let y=18;y<256;y+=45){
          rect(x+4,y,15,4,'#363732');rect(x+5,y+3,13,2,'#ece4c9');
        }
      }
      scuffs(6,242,118);
    }
    c.restore();
  }
  const img=c.getImageData(0,0,sheet.width,sheet.height);
  weatherPaint(img.data);
  flecks(img.data,img.width);
  return new T.Texture(img);
}
// Inline rnd() with a local integer state for this million-pixel pass.
// Write it back so recoil and other actor randomness stay in sequence.
function weatherPaint(data){
  let grain=seed|0;
  for(let i=0;i<data.length;i+=4){
    grain=(Math.imul(grain,1664525)+1013904223)|0;
    const f=(grain>>>0)*(32/4294967296)-16;
    data[i]+=f;data[i+1]+=f;data[i+2]+=f;
  }
  seed=grain>>>0;
}
// Blend the enamel chips into the same opaque buffer. Fractional coverage
// at their edges keeps even the one-pixel hairlines smooth under magnification.
function flecks(data,size){
  for(let j=0;j<12300;j++){
    const x=size*rnd(),y=size*rnd(),right=x+1+2*rnd(),bottom=y+1+16*rnd()**6;
    const dust=j%3,r=dust?22:255,g=dust?25:235,b=dust?21:197,alpha=(dust?42:44)/255;
    for(let v=y|0;v<bottom&&v<size;v++){
      const a=alpha*(Math.min(v+1,bottom)-Math.max(v,y));
      for(let u=x|0;u<right&&u<size;u++){
        const f=a*(Math.min(u+1,right)-Math.max(u,x)),k=4*(v*size+u);
        data[k]+=(r-data[k])*f;data[k+1]+=(g-data[k+1])*f;data[k+2]+=(b-data[k+2])*f;
      }
    }
  }
}
paint.map=paintSheet();
paint.map.colorSpace=T.SRGBColorSpace;
paint.map.anisotropy=2;
paint.map.needsUpdate=true;
function finish(part,parent=body){
  const mesh=part.finish(parent,paint),uv=mesh.geometry.attributes.uv.array;
  // The shared actor builder starts with two rows of tiles. This sheet has four.
  for(let j=1;j<uv.length;j+=2){
    uv[j]=.5+.5*uv[j];
    // Fold the extra rows into the quarters of squares 14 and 13.
    if(uv[j]<0){
      uv[j-1]=(uv[j-1]<.5?.5:0)+.5*uv[j-1];
      uv[j]=.25+.5*uv[j];
    }
  }
  return mesh;
}
// The longitudinal sections are rounded rectangles. Taper the keel and
// raise the driveshaft independently to leave space for the rear gearbox.
function shell(x,rows,col,power=.64,n=16,tile=0){
  const rings=rows.map(([z,r,h,y,f=1])=>[z,r,h,-y,f]);
  form(x,0,0,rings,n,col,tile,pi/2,0,0,power);
  // Longer lofts define the silhouette. Small covers and flanges can be omitted.
  if(rows.length>4)silhouette.form(x,0,0,rings,8,white,0,pi/2,0,0,power);
}
function panel(part,s,x,y,z,w,h,col,tile=0){
  const point=(u,v)=>[s*x,y+v*h,z-s*u*w];
  part.quad(point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5),col,tile);
}
shell(0,[[-4.61,.255,.137,1.291,.77],[-4.486,.62,.32,1.253],[-4.232,.84,.437,1.202],
  [-3.91,1.017,.502,1.158],[-3.47,1.127,.567,1.119],[-2.681,1.23,.595,1.112],
  [-1.166,1.249,.593,1.13]],hull,.76,20);
shell(0,[[-4.26,.642,.071,.899],[-3.76,.917,.136,.711],[-3.07,1.064,.177,.603],
  [-1.61,1.228,.223,.584],[-.93,1.255,.201,.594],[1.28,1.219,.186,.602],
  [2.32,1.034,.133,.755],[3.11,.671,.072,1.079]],trim,.54);
box(0,.782,.044,2.548,.113,2.711,edge);
box(0,.84,.061,2.513,.037,2.545,trim);
// Split the exposed surface at the rails. Each panel has its own UVs
// and samples the cabin light at the centre of the aisle as well.
for(const s of sides){
  const deck=(x,z)=>[s*x,.859,s*z];
  for(const [a,b,col] of [[-1.148,-.546,0x636560],[-.546,.546,0x989b96],[.546,1.148,0x636560]])
    quad(deck(1.091,a),deck(0,a),deck(0,b),deck(1.091,b),col,6);
}
shell(0,[[-3.412,.712,.055,2.583],[-3.107,.981,.128,2.602],[-2.55,1.119,.174,2.613],
  [-1.29,1.242,.213,2.636],[1.482,1.257,.209,2.644],[2.61,.991,.17,2.587],
  [3.847,.529,.118,2.409]],hull,.54);
shell(0,[[-1.871,.496,.085,2.77],[-1.57,.776,.222,2.885],[-.716,.932,.361,2.998],
  [.671,.953,.387,3.005],[1.809,.775,.329,2.886],[2.979,.451,.151,2.694]],trim);
box(0,2.444,-.036,2.413,.121,2.466,0x8a897e,12);
for(const s of sides)box(0,1.626,s*1.236,2.353,1.583,.104,0x363b36,12);
shell(0,[[1.25,1.241,.966,1.618],[1.77,1.237,.966,1.636],[2.41,1.19,.926,1.706],
  [2.916,1.058,.812,1.823],[3.461,.802,.674,1.973],[4.25,.554,.492,2.151],
  [5.62,.371,.33,2.321],[7.787,.238,.239,2.533],[9.278,.187,.202,2.675]],hull,.66);

// A low instrument coaming leaves a clear sightline to both flight helmets.
// Transparent glazing follows the same stations as the armour below it.
box(0,1.565,-3.46,1.816,.274,.632,dark);
box(0,1.692,-3.33,1.88,.093,.66,trim,0,.036);
box(0,2.471,-2.377,.386,.181,1.407,dark);
/*@@include(flightDeck.js)*/
for(const s of sides){
  const foot=[[0,1.42,-4.329],[.802,1.301,-4.053],[1.057,1.207,-3.438],[1.195,1.046,-2.68],[1.217,.922,-1.216]];
  const sill=[[0,1.634,-4.214],[.823,1.619,-4.016],[1.159,1.614,-3.429],[1.246,1.63,-2.676],[1.267,1.639,-1.262]];
  const lintel=[[0,2.621,-3.437],[.87,2.599,-3.235],[1.078,2.589,-2.848],[1.168,2.569,-2.481],[1.214,2.546,-1.271]];
  const mirror=([x,y,z])=>[s*x,y,z];
  function face(part,a,b,c,d,col,t=0){
    const points=(s>0?[b,a,d,c]:[a,b,c,d]).map(mirror);
    part.quad(...points,col,t);
  }
  for(let i=0;i<4;i++){
    const a=sill[i],b=sill[i+1],c=lintel[i+1],d=lintel[i];
    face(airframe,foot[i],foot[i+1],b,a,hull);
    // Interior skin below the windows. The exterior is backface-culled.
    face(airframe,a,b,foot[i+1],foot[i],trim,7);
    face(glass,a,b,c,d,white);
    const cap=([x,y,z])=>[x*.76,2.611,z+.21];
    face(airframe,d,c,cap(c),cap(d),trim);
    if(i||s===1)tube(mirror(a),mirror(d),i===2?.031:.041,trim);
    tube(mirror(a),mirror(b),.046,hull);
    tube(mirror(d),mirror(c),.054,hull);
    if(i===0){
      const pane=(u,v)=>{
        const p=(k)=>(1-v)*((1-u)*a[k]+u*b[k])+v*((1-u)*d[k]+u*c[k]);
        return [s*p(0),p(1)+.011,p(2)-.035];
      };
      fittings.tube(pane(.874,-.006),pane(.399,.454),.016,rubber);
      fittings.tube(pane(.834,.01),pane(.366,.444),.009,edge);
      fittings.tube(pane(.239,.183),pane(.535,.703),.02,dark);
      fittings.tube(pane(.858,-.071),pane(.863,.046),.048,trim);
    }
  }
  tube(mirror(sill[4]),mirror(lintel[4]),.084,trim);
  box(s*1.192,1.601,-1.237,.173,1.586,.143,hull);
  // Service panel below the quarter window and a recessed kick step.
  const cheek=(k,h)=>mirror([1.146+.102*k,1.109+.44*h-.062*k,-3.399+.704*k]);
  if(s>0)fittings.quad(cheek(1,0),cheek(0,0),cheek(0,1),cheek(1,1),hull,8);
  else fittings.quad(cheek(0,0),cheek(1,0),cheek(1,1),cheek(0,1),hull,8);
  fittings.box(s*1.216,1.182,-2.943,.055,.079,.223,dark,0,0,.14*s);
  fittings.box(s*1.235,1.151,-2.948,.042,.013,.218,edge,0,0,.14*s);
  box(s*1.202,1.224,-1.959,.141,.807,1.389,trim);
  box(s*1.268,1.229,-1.962,.034,.763,1.293,hull);
  panel(fittings,s,1.287,1.239,-1.962,1.282,.75,hull,7);
  panel(fittings,s,1.29,1.43,-2.045,.381,.134,0xcac5af,1);
  // Keep the rescue arrow pointing aft at the latch on either side.
  const tip=(z,y)=>[s*1.291,1.43+s*y,z];
  panel(fittings,s,1.291,1.43,-1.809,.098,.031,0xb7a574);
  fittings.quad(tip(-1.768,-.055),tip(-1.768,.055),tip(-1.698,.004),tip(-1.698,-.004),0xb7a574);
  for(const y of [.997,1.49]){
    fittings.box(s*1.288,y,-2.61,.061,.095,.094,trim);
    fittings.tube([s*1.317,y-.059,-2.61],[s*1.317,y+.059,-2.61],.018,edge);
  }
  fittings.box(s*1.295,1.479,-1.567,.027,.097,.282,dark);
  fittings.tube([s*1.301,1.48,-1.492],[s*1.349,1.48,-1.492],.031,0x89492e,0,8);
  fittings.box(s*1.327,1.483,-1.583,.032,.029,.211,paintedEdge,0,.048);
  fittings.tube([s*1.16,1.598,-3.24],[s*1.53,1.63,-3.382],.021,trim);
  fittings.tube([s*1.127,1.37,-3.157],[s*1.53,1.63,-3.382],.014,trim);
  fittings.box(s*1.536,1.751,-3.388,.177,.237,.048,trim,0,.19,-.26*s);
  fittings.box(s*1.532,1.75,-3.36,.141,.201,.012,0x3a4346,0,.19,-.26*s);
  glass.on(0,new T.Matrix4().makeRotationFromEuler(new T.Euler(.19,-.26*s,0)).setPosition(s*1.532,1.75,-3.36));
  glass.quad([-.071,-.101,.007],[.071,-.101,.007],[.071,.101,.007],[-.071,.101,.007],white);
  glass.on(0);
  // Armoured crew seats, shoulder webbing, visors, ear cups and boom mics.
  const x=s*.627;
  box(x,1.947,-1.651,.61,.913,.237,trim,0,.101);
  form(x,0,-2.112,[[1.663,.286,.216],[1.851,.314,.239],[1.977,.256,.195],[2.031,.142,.151]],8,0x585847);
  // Raised ear cut-outs, a dark visor with a reflected strip of sky,
  // and a padded chin strap around the exposed jaw.
  form(x,0,-2.205,[[1.976,.108,.134,0,.45],[2.096,.152,.18],[2.214,.171,.204],
    [2.304,.148,.167],[2.354,.086,.1]],10,0x90917b);
  form(x,0,-2.348,[[1.995,.064,.079,0,.52],[2.043,.102,.107],[2.147,.124,.117]],8,0xae8569);
  form(x,2.178,-2.36,[[-.054,.124,.108,0,.48],[.011,.156,.135],[.089,.157,.122],
    [.108,.134,.093]],10,0x182327,0,-.18);
  fittings.box(x,2.262,-2.46,.071,.082,.066,trim,0,-.18);
  fittings.box(x,2.233,-2.487,.173,.014,.017,0x718b8a,0,-.19);
  fittings.box(x,2.319,-2.309,.192,.043,.117,0x484b41,0,.38);
  fittings.box(x+s*.059,2.057,-2.475,.082,.04,.055,dark);
  fittings.tube([x+s*.116,2.124,-2.299],[x+s*.074,1.989,-2.392],.018,trim);
  fittings.tube([x+s*.074,1.989,-2.392],[x-s*.081,1.989,-2.392],.022,trim);
  fittings.tube([x,1.607,-2.587],[x,1.837,-2.734],.025,dark);
  // Recessed hat switch on the cyclic and a thumb button on the crown.
  fittings.form(x,1.838,-2.732,[[-.051,.022,.024],[.003,.021,.025],[.021,.038,.028],
    [.043,.036,.029],[.054,.031,.021]],9,rubber,0,-.29,0,0,.58);
  fittings.tube([x-.011,1.877,-2.722],[x-.011,1.884,-2.708],.015,edge,0,9);
  fittings.tube([x-.011,1.884,-2.708],[x-.011,1.887,-2.703],.012,dark,0,9);
  fittings.tube([x+.018,1.882,-2.742],[x+.018,1.898,-2.735],.01,0xb3442a,0,8);
  fittings.tube([x+s*.127,2.128,-2.225],[x+s*.177,2.128,-2.225],.089,dark,0,10);
  fittings.tube([x+s*.174,2.128,-2.225],[x+s*.191,2.128,-2.225],.07,hull,0,10);
  // The other ear faces the adjacent seat, in full view of the pilot.
  fittings.tube([x-s*.126,2.128,-2.225],[x-s*.179,2.128,-2.225],.09,rubber,0,10);
  fittings.tube([x-s*.174,2.128,-2.225],[x-s*.196,2.128,-2.225],.071,edge,0,10);
  fittings.tube([x-s*.196,2.14,-2.241],[x-s*.119,2.311,-2.167],.018,trim);
  fittings.tube([x-s*.131,2.141,-2.274],[x-s*.077,1.989,-2.392],.018,trim);
  fittings.tube([x+s*.183,2.104,-2.239],[x+s*.198,2.104,-2.239],.025,edge);
  fittings.tube([x+s*.195,2.101,-2.238],[x+s*.164,2.062,-2.424],.009,dark);
  fittings.tube([x+s*.164,2.062,-2.424],[x+s*.088,2.058,-2.482],.009,dark);
  fittings.tube([x+s*.176,2.157,-2.227],[x+s*.117,2.314,-2.167],.014,trim);
  fittings.tube([x+s*.175,2.148,-2.16],[x+s*.208,2.047,-2.019],.009,dark,0,5);
  fittings.tube([x+s*.208,2.047,-2.019],[x+s*.194,1.897,-2.061],.009,dark,0,5);
  for(const q of sides){
    fittings.tube([x+q*.151,1.991,-2.084],[x+q*.087,1.692,-2.378],.043,edge);
    fittings.form(x+q*.263,1.794,-2.269,[[-.2,.076,.074,0,.56],[-.106,.099,.094],
      [.12,.105,.096],[.185,.069,.065]],7,0x5b5d4c,5,.69,0,.14*q);
    fittings.box(x+q*.157,1.949,-2.234,.079,.037,.207,trim,0,.51);
    fittings.tube([x+q*.285,1.641,-2.381],[x+q*.138,1.703,-2.677],.076,0x5b5d4c,5);
    fittings.form(x+q*.14,1.724,-2.679,[[-.068,.044,.051],[-.023,.057,.076],
      [.032,.049,.068],[.059,.037,.047]],8,rubber,5,-.31,0,.27*q,.61);
  }
  // Side rescue latches, tread strips, and a recessed rear door runner.
  fittings.box(s*1.305,.799,-1.996,.104,.051,1.268,trim);
  fittings.box(s*1.34,.817,-1.996,.074,.016,1.172,edge,15);
  fittings.box(s*1.24,.829,2.887,.085,.091,.843,dark);
  fittings.box(s*1.29,.824,2.903,.061,.043,.82,edge);
  fittings.box(s*1.348,.857,3.092,.083,.099,.212,trim);
  /*@@include(cabinDoors.js)*/
  // Retracted cabin doors. Keep the upper skin set back behind its seals.
  box(s*1.259,1.63,2.265,.112,1.73,2.138,trim);
  box(s*1.312,1.185,2.265,.037,.766,2.092,hull);
  panel(fittings,s,1.333,1.184,2.265,2.084,.754,hull,7);
  for(const q of sides){
    const z=2.259+q*.489;
    windowSeal(z);
    box(s*1.307,1.971,z,.058,.813,.927,0x171e20);
    const corner=(u,v)=>[s*1.339,1.967+.748*v,z-.847*s*u];
    glass.quad(corner(-.5,-.5),corner(.5,-.5),corner(.5,.5),corner(-.5,.5),white);
    for(const end of sides){
      fittings.box(s*1.349,1.969+end*.396,z,.032,.049,.914,hull);
      fittings.box(s*1.349,1.969,z+end*.447,.032,.771,.044,hull);
    }
  }
  fittings.box(s*1.342,1.446,1.466,.025,.134,.343,dark);
  fittings.tube([s*1.351,1.45,1.372],[s*1.401,1.45,1.372],.035,0x954529,0,8);
  fittings.box(s*1.38,1.444,1.46,.037,.03,.211,edge,0,.066);
  fittings.box(s*1.371,1.434,1.571,.045,.039,.047,edge);
  panel(airframe,s,1.338,1.196,2.659,.561,.496,0xd3d1bc,2);
  panel(fittings,s,1.337,1.453,1.732,.113,.103,white,18);
  panel(fittings,s,1.337,1.158,1.863,.546,.292,white,10);
  // Folded lips over the mesh. Only the exposed faces need drawing.
  for(let j=0;j<6;j++){
    const lip=(x,y,k)=>[s*x,1.056+j*.044+y,1.866-s*k*.23];
    fittings.quad(lip(1.38,-.021,-1),lip(1.38,-.021,1),lip(1.38,-.009,1),lip(1.38,-.009,-1),edge);
    fittings.quad(lip(1.38,-.009,-1),lip(1.38,-.009,1),lip(1.337,0,1),lip(1.337,0,-1),0x66695c);
  }
  box(s*1.265,.841,.679,.114,.084,4.049,trim);
  box(s*1.258,2.543,.937,.124,.092,4.552,edge);
  box(s*1.312,2.489,.947,.036,.035,4.52,dark);
  box(s*1.264,2.408,0,.126,.139,2.398,hull);
  fittings.box(s*1.298,2.345,0,.055,.036,2.326,rubber);
  for(const z of [1.38,2.98]){
    fittings.box(s*1.325,2.499,z,.113,.094,.188,trim);
    fittings.tube([s*1.371,2.501,z],[s*1.395,2.501,z],.034,paintedEdge);
  }
  // Box-section jambs, rounded rubber seals and grab handles braced
  // into the frame. Keep the centre aisle open right through the hull.
  for(const end of sides){
    const z=end*1.167;
    box(s*1.186,1.62,z,.217,1.53,.122,edge);
    box(s*1.28,1.63,z,.046,1.51,.147,hull);
    box(s*1.221,1.617,end*1.101,.133,1.507,.031,rubber);
    for(const k of sides){
      box(s*1.194,1.616+k*.692,end*1.055,.194,.089,.223,trim,0,-end*k*.76);
      fittings.box(s*1.203,1.63+k*.422,end*1.087,.115,.122,.054,dark);
      fittings.tube([s*1.203,1.63+k*.418,end*1.075],[s*1.203,1.63+k*.342,end*.987],.024,edge);
      fittings.tube([s*1.203,1.63+k*.346,end*.987],[s*1.203,1.63+k*.231,end*.987],.023,paintedEdge);
    }
    fittings.tube([s*1.203,1.412,end*.987],[s*1.203,1.848,end*.987],.029,0x403e34,15,8);
    for(const y of [1.407,1.853])fittings.tube([s*1.203,y-.014,end*.987],[s*1.203,y+.014,end*.987],.031,0xbd8437);
    tube([s*1.189,.764,end*.563],[s*1.481,.453,end*.478],.033,trim);
    fittings.tube([s*1.146,.51,end*.433],[s*1.468,.454,end*.482],.023,edge);
  }
  box(s*1.478,.449,0,.234,.053,1.086,edge);
  fittings.box(s*1.477,.48,0,.196,.023,1.04,0x88887e,15);
  box(s*1.197,.874,0,.25,.044,2.223,trim);
  quad([s*1.075,.898,-s*1.092],[s*1.075,.898,s*1.092],
    [s*1.322,.898,s*1.092],[s*1.322,.898,-s*1.092],white,4);
  box(s*1.326,.867,0,.017,.042,2.204,edge);
  // Twin turboshafts. The shroud expands behind the intake, then narrows
  // around its exhaust. A lip holds the mesh ahead of the compressor face.
  const x0=s*.929;
  shell(x0,[[-1.794,.295,.277,3.003,.55],[-1.736,.37,.354,3.004],
    [-1.548,.38,.376,3.006],[-1.013,.42,.419,3.009],[-.981,.419,.414,3.006,.47],
    [-.949,.426,.42,3.006],[.447,.443,.431,3.015],[1.516,.382,.372,3.001],
    [1.713,.352,.325,2.98,.68]],hull,.81);
  tube([x0,3.004,-1.765],[x0,3.004,-1.801],.278,white,10,12);
  shell(x0,[[-1.942,.047,.047,3.005],[-1.917,.093,.093,3.005],[-1.789,.119,.119,3.005]],trim,1,10);
  for(const q of sides){
    fittings.tube([x0,3.005,-1.856],[x0+s*q*.272,3.005,-1.795],.019,trim);
    fittings.tube([x0,3.005,-1.856],[x0,3.005+q*.27,-1.795],.019,trim);
  }
  box(s*1.339,3.026,.284,.096,.341,.934,trim);
  panel(fittings,s,1.391,3.024,.29,.874,.289,white,10);
  for(let j=0;j<10;j++){
    const vane=(x,y,k)=>[s*x,3.027+y,.651-j*.081+y*.32-s*k*.012];
    fittings.quad(vane(1.429,-.12,-1),vane(1.429,-.12,1),vane(1.429,.12,1),vane(1.429,.12,-1),edge);
    for(const k of sides)fittings.quad(vane(1.41+k*.019,-.12,k),vane(1.41-k*.019,-.12,k),
      vane(1.41-k*.019,.12,k),vane(1.41+k*.019,.12,k),trim);
  }
  panel(fittings,s,1.367,3.01,-.537,.284,.152,white,3);
  // Baffled IR suppressors and heat-stained outlet lip.
  tube([s*.955,3.006,1.391],[s*1.223,3.141,1.967],.349,trim,0,16);
  tube([s*1.18,3.12,1.873],[s*1.343,3.202,2.22],.333,0x796d5d,0,16);
  tube([s*1.315,3.189,2.162],[s*1.349,3.205,2.232],.298,dark,0,16);
  for(const q of sides)fittings.box(s*1.358,3.208+q*.079,2.25-q*.018,.52,.023,.108,trim,0,-.212,s*.437);
  box(s*1.253,2.72,.24,.212,.091,3.159,hull);
  for(const z of [-1.13,-.193,.746,1.597])fittings.box(s*1.343,2.744,z,.066,.103,.058,edge);
  fittings.tube([s*1.173,2.36,1.278],[s*1.045,2.225,1.027],.026,trim);
  fittings.tube([s*1.046,2.225,1.027],[s*1.046,2.225,-1.027],.024,paintedEdge);
  fittings.tube([s*1.173,2.36,-1.278],[s*1.045,2.225,-1.027],.026,trim);
  box(s*1.294,2.563,-.859,.132,.11,.253,dark);
  fittings.tube([s*1.348,2.565,-.859],[s*1.376,2.565,-.859],.046,s>0?0x2c754c:0xa73723,0,8);
  // Curved wheel sponsons and upper shock cylinder.
  shell(s*1.147,[[-2.889,.089,.059,.933],[-2.589,.214,.182,.893],
    [-2.15,.249,.226,.884],[-1.747,.171,.158,.817],[-1.306,.081,.086,.757]],hull,.68,10);
  tube([s*1.193,1.143,-2.455],[s*1.458,.613,-2.256],.085,trim,0,9);
  tube([s*1.369,.808,-2.33],[s*1.454,.642,-2.272],.1,edge,0,9);
  // Two recessed access covers in the shaded belly pan.
  for(const z of [-.865,.794]){
    const x=s*.453;
    fittings.box(x,.399,z,.831,.086,1.48,trim);
    fittings.quad([x-.408,.354,z-.727],[x+.408,.354,z-.727],
      [x+.408,.354,z+.727],[x-.408,.354,z+.727],hull,8);
  }
  fittings.box(s*.947,.461,-.06,.047,.081,3.331,trim);
  fittings.tube([s*.974,.404,-1.677],[s*.974,.408,1.597],.018,edge);
  fittings.box(s*.415,.431,-2.473,.568,.098,.647,trim,10);
  for(let j=0;j<5;j++){
    const z=-2.696+.107*j,x=s*.418;
    fittings.quad([x-.27,.38,z-.022],[x+.27,.38,z-.022],[x+.27,.37,z+.022],[x-.27,.37,z+.022],edge);
  }
  // Pitots and paired rails for the roof wire cutter.
  fittings.tube([s*.582,1.372,-4.291],[s*.844,1.451,-4.948],.019,trim);
  fittings.tube([s*.804,1.439,-4.849],[s*.852,1.469,-5.123],.012,paintedEdge);
  fittings.tube([s*.36,2.671,-2.642],[0,3.18,-2.344],.02,trim);
  fittings.tube([s*.688,.684,-3.631],[s*.71,.384,-3.91],.019,edge);
}
// Retractable hoist on the starboard rail. The safety hook parks next
// to the forward jamb, leaving the view through both doors clear.
tube([1.139,2.693,-1.234],[1.687,2.617,-1.121],.067,trim);
tube([1.161,2.716,-.502],[1.645,2.633,-.849],.043,edge);
shell(1.632,[[-1.329,.096,.095,2.604],[-1.267,.161,.152,2.607],
  [-.872,.16,.151,2.608],[-.79,.13,.119,2.604]],hull,.57,10);
fittings.tube([1.635,2.603,-1.336],[1.635,2.603,-1.362],.081,rubber,0,9);
// Drum end bands, cable guide and a high-visibility recoil bumper.
for(const z of [-1.223,-.905])
  fittings.form(1.632,2.607,z,[[-.014,.17,.16],[.014,.17,.16]],10,trim,0,pi/2,0,0,.57);
panel(fittings,1,1.796,2.615,-1.062,.185,.101,white,11);
fittings.tube([1.602,2.507,-1.077],[1.566,2.409,-1.096],.056,trim,0,8);
fittings.tube([1.569,2.419,-1.096],[1.453,2.107,-1.156],.009,aluminum);
fittings.tube([1.513,2.268,-1.124],[1.452,2.103,-1.156],.043,0xbc5f27,0,8);
fittings.tube([1.497,2.227,-1.132],[1.49,2.205,-1.136],.045,paintedEdge,0,8);
fittings.tube([1.46,2.119,-1.153],[1.44,2.069,-1.162],.038,rubber,0,8);
// The steel hook closes around the anchor on the outside of the jamb.
fittings.sweep([[1.44,2.074,-1.161],[1.426,2.027,-1.13],[1.406,1.976,-1.134],
  [1.391,1.946,-1.175],[1.393,1.949,-1.225],[1.394,1.978,-1.247],[1.4,2.009,-1.239]],
  [.022,.019,.018,.019,.015,.013,.008],6,0xb6a88c,0);
fittings.tube([1.401,2.004,-1.237],[1.437,2.055,-1.151],.007,edge);
fittings.tube([1.288,1.989,-1.19],[1.423,1.989,-1.19],.026,trim);
fittings.box(1.318,1.991,-1.19,.057,.122,.104,trim);
fittings.tube([0,2.671,-3.12],[0,3.311,-2.279],.034,trim);
fittings.tube([0,2.721,-2.468],[0,3.152,-2.497],.055,trim);
// Projecting weather radar and off-axis stabilised optical turret.
shell(0,[[-4.857,.214,.106,1.203,.78],[-4.809,.43,.176,1.218],
  [-4.638,.617,.244,1.234],[-4.426,.701,.258,1.248]],0x44483e,.71);
shell(0,[[-4.488,.697,.26,1.239],[-4.406,.706,.269,1.248]],trim,.82);
for(const s of sides){
  fittings.tube([s*.79,1.527,-4.052],[s*.534,1.559,-4.351],.018,trim);
  fittings.tube([s*.534,1.559,-4.351],[0,1.583,-4.41],.018,trim);
  fittings.tube([s*.712,1.022,-4.28],[s*.754,1.012,-4.359],.058,edge,0,8);
  fittings.tube([s*.74,1.014,-4.33],[s*.763,1.011,-4.373],.041,dark,0,8);
}
form(.407,.798,-3.913,[[-.492,.114,.121],[-.452,.193,.202],[-.323,.251,.252],
  [-.177,.241,.244],[-.12,.191,.19],[.032,.194,.198]],14,trim);
for(const [x,y,r,col] of [[.355,.525,.128,0x28414a],[.531,.485,.054,0x7a684e],[-.571,.851,.118,0xf6ecd2]]){
  tube([x,y,-3.931],[x,y,-4.161],r+.031,dark,0,10);
  tube([x,y,-4.15],[x,y,-4.176],r,edge,0,12);
  tube([x,y,-4.163],[x,y,-4.183],r*.83,col,0,12);
}

// Sling seats hang from the overhead rail. Shoulder belts follow the
// cushions, then the lap straps fall over the seat pan towards the aisle.
for(const s of sides){
  const {form,tube,box,quad}=interior;
  tube([-1.117,2.251,s*1.036],[1.117,2.251,s*1.036],.034,edge);
  for(const z of [.696,.926])tube([-.95,1.113,s*z],[.95,1.113,s*z],.032,trim);
  for(const x of [-.912,-.304,.304,.912]){
    box(x,.884,s*.649,.094,.052,.108,trim);
    tube([x,.893,s*.649],[x,1.135,s*.758],.03,edge);
    tube([x,1.083,s*.924],[x,2.268,s*1.064],.021,paintedEdge);
    box(x,2.287,s*1.036,.067,.176,.094,trim);
  }
  box(0,.87,s*.545,2.199,.021,.072,edge);
  box(0,.88,s*.547,2.192,.009,.034,dark);
  for(const x of [-.743,0,.743])box(x,.888,s*.538,.09,.012,.051,paintedEdge);
  // Stamped ladder locks. Fold the rim into the slot so it catches the
  // overhead lamps even when the face is turned away from the door.
  function adjuster(x,y,z,lean,rake){
    const at=(u,v,d)=>[x+u+lean*v,y+v-lean*u,s*(z+d+rake*v)];
    const rim=(w,h,r,d)=>[[w-r,h],[w,h-r],[w,r-h],[w-r,-h],[r-w,-h],
      [-w,r-h],[-w,h-r],[r-w,h],[w-r,h]].map(([u,v])=>at(u,v,d));
    const lip=rim(.04,.027,.007,-.007);
    interior.panel([rim(.042,.029,.008,.005),lip],[0,0,-s],edge,0,k=>k?1.22:.32);
    interior.panel([lip,rim(.031,.017,.003,-.004)],[0,0,-s],aluminum,0,
      (k,i)=>k?.18:(i>2&&i<6?1.64:1.03));
    return at;
  }
  for(let j=-1;j<=1;j++){
    const x=.608*j;
    // Recessed dark liner under the sling. Keeps the seat silhouette at range.
    airframe.box(x,1.638,s*1.053,.432,.751,.07,trim,0,.087*s);
    airframe.box(x,1.164,s*.858,.43,.057,.373,trim);
    form(x,0,s*.853,[[1.108,.228,.191,0,.46],[1.143,.276,.245,0,.7],
      [1.22,.28,.252],[1.247,.253,.231]],8,canvas,5,0,0,0,.38);
    form(x,0,0,[[1.209,.237,.062,s*.997,.49],[1.379,.268,.08,s*.998,.8],
      [1.856,.256,.063,s*1.046],[2.082,.214,.053,s*1.072,.88],
      [2.104,.18,.044,s*1.079,.77]],8,canvas,5,0,0,0,.48);
    for(const q of sides){
      const slack=.02*(q+s*j);
      const upper=adjuster(x+q*.107,1.721,.9,q*.11,.145);
      const lower=adjuster(x+q*(.139+slack),1.047+.039*q*j,.583,q*(.07+slack*3),.04);
      // A slight crown along the tape leaves the bound edges in shade.
      const across=[-.028,0,.028];
      const row=(at,v,d)=>across.map(u=>at(u,v,d+(u?.002:0)));
      const belt=(y,z,dx,lift=0)=>across.map(u=>[x+q*dx+u,y-(u?lift:0),s*(z+(u?.002:0))]);
      const band=(rows,tile=webbing)=>interior.panel(rows,[0,0,-s],tile===turnback?0xafa486:0x80785d,tile,
        (k,i)=>(i===1?1:.71)*(tile===turnback||k&&k<rows.length-1?1:.64));
      band([belt(2.257,1.035,.131),belt(2.111,.966,.133),belt(2.015,.944,.129),
        belt(1.887,.938,.12+slack*.34),row(upper,.033,.008)]);
      band([row(upper,.033,.008),row(upper,-.029,.008),belt(1.56,.883,.087+slack*.45),
        belt(1.383,.87,.071+slack*.65),belt(1.313,.851,.052+slack*.2),belt(1.265,.831,.058)]);
      band([belt(1.265,.831,.058),belt(1.258,.735,.089,.002),belt(1.254,.627,.126,.002),
        belt(1.241,.604,.127+slack*.2,.001),belt(1.21,.591,.127+slack*.5)]);
      band([belt(1.21,.591,.127+slack*.5),row(lower,.04,-.009),row(lower,.019,-.011),row(lower,.013,.003)]);
      // Thread the return through the lock and tuck the hem back under.
      band([row(upper,.011,.007),row(upper,.003,-.01),row(upper,-.016,-.012)]);
      band([row(upper,-.016,-.012),row(upper,-.077,-.006)],turnback);
      band([row(upper,-.077,-.006),row(upper,-.083,.002)]);
      const keeper=(v,d)=>[-.038,-.028,.028,.038].map(u=>upper(u,v,Math.abs(u)>.03?0:d));
      interior.panel([keeper(.001,-.012),keeper(-.002,-.016),keeper(-.012,-.014)],
        [0,0,-s],aluminum,0,k=>[.26,2.05,.24][k]);
      const clamp=(v,z)=>[-.035,.035].map(u=>[x+q*.131+u,v,s*z]);
      interior.panel([clamp(2.2,1.008),clamp(2.187,.994),clamp(2.167,.99)],
        [0,0,-s],aluminum,0,k=>[.46,1.2,.47][k]);
    }
    // Rounded backplate with a quarter-turn handle on the cam.
    form(x,1.303,s*.863,[[0,.071,.052],[.056,.07,.05]],8,0x454840,0,-s*pi/2,0,0,.28);
    const dial=(u,v)=>[x-s*u*.062,1.303+v*.045,s*.806];
    quad(dial(-1,-1),dial(1,-1),dial(1,1),dial(-1,1),white,release);
    form(x,1.303,s*.805,[[0,.031,.011,0,.51],[.011,.028,.007]],8,0xf36e45,0,-s*pi/2,-.62,0,.45);
    const mark=(u,v)=>[x-s*(.82*u+.58*v),1.303-.58*u+.82*v,s*.793];
    quad(mark(-.022,-.006),mark(-.018,-.006),mark(-.018,.006),mark(-.022,.006),0xffdeb4);
    // Keep the tapered bolsters outboard of the riders' shoulders.
    for(const q of sides){
      interior.sweep([[x+q*.218,1.28,s*.955],[x+q*.247,1.402,s*.951],
        [x+q*.233,1.845,s*.999],[x+q*.193,2.045,s*1.038]],
        [.023,.047,.042,.022],6,0x61644f,5,.76);
    }
    box(x,2.152,s*1.106,.279,.068,.046,0x9d947e,15);
    form(x,0,s*1.047,[[1.944,.168,.058,0,.73],[1.986,.195,.087],[2.058,.18,.086],
      [2.083,.164,.047,0,.82]],8,0x777764,5,0,0,0,.38);
  }
  // A crew headset hangs from the outboard seat post on each side.
  const hook=[s*.92,2.117,s*1.048];
  for(const q of sides){
    const z=s*(1.012+q*.079),arm=[s*.975,2.068,z];
    tube(hook,arm,.017,rubber);
    tube(arm,[s*.975,1.977,z],.015,dark);
    form(s*.975,1.933,z,[[-.078,.032,.044],[-.045,.05,.064],
      [.045,.05,.064],[.078,.03,.04]],8,0x77856b);
    box(s*.981,1.932,z,.096,.036,.131,trim);
  }
  tube([s*.99,1.873,s*.939],[s*.971,1.406,s*.873],.011,dark);
  tube([s*.971,1.406,s*.873],[s*.918,1.134,s*.945],.011,dark);
  // First-aid pouch and retaining webbing against the opposite pillar.
  form(s*1.014,0,-s*1.019,[[1.245,.082,.078],[1.301,.103,.125],
    [1.616,.11,.133],[1.645,.081,.091]],8,0x776d53,5,0,0,0,.37);
  for(const y of [1.339,1.561])box(s*1.017,y,-s*1.019,.213,.034,.274,trim);
  panel(interior,s,1.129,1.442,-s*1.019,.123,.121,white,firstAid);
  // Exposed roof ribs, a clipped cable loom and hooded cabin lamps.
  box(s*.527,2.345,0,.106,.102,2.276,edge);
  tube([s*.645,2.313,-1.143],[s*.645,2.313,1.156],.031,dark);
  for(const z of [-.822,0,.822]){
    box(s*.645,2.332,z,.082,.113,.041,edge);
    box(s*.521,2.274,z,.168,.07,.221,trim);
    box(s*.521,2.243,z,.121,.025,.163,0xe6c793);
  }
}
for(const z of [-.721,.721])interior.box(0,2.34,z,2.341,.098,.079,trim);

// Tapered tailcone with a raised driveshaft fairing, bands at the inspection
// joints and a swept gearbox fin. The tailplane clears the canted rotor.
shell(0,[[2.674,.223,.12,2.687],[3.527,.175,.132,2.699],
  [5.62,.12,.093,2.702],[8.653,.087,.091,2.855]],trim,.54,8);
for(const [z,x,r,y] of [[4.25,.554,.492,2.151],[5.62,.371,.33,2.321],[7.787,.238,.239,2.533]])
  shell(0,[[z-.036,x+.014,r+.012,y],[z+.024,x+.007,r+.011,y]],trim,.66,12);
form(0,0,0,[[2.478,.191,.679,8.856],[2.775,.215,.692,8.97],
  [4.019,.163,.509,9.658],[4.746,.09,.36,9.973]],12,hull,0,0,0,0,.61);
for(const s of sides){
  const code=(x,y,z)=>[s*x,y,z];
  quad(code(.204,3.242,9.237+s*.236),code(.204,3.242,9.237-s*.236),
    code(.181,3.674,9.445-s*.236),code(.181,3.674,9.445+s*.236),white,2);
  fittings.tube(code(.42,2.092,4.793),code(.242,2.304,7.599),.017,dark);
  fittings.tube(code(.471,2.092,4.708),code(.434,2.092,4.891),.027,edge);
  fittings.tube(code(.241,2.304,7.586),code(.216,2.392,7.748),.027,edge);
  const flag=(z,y)=>code(.324-.062*(z-6.75),y,z);
  quad(flag(6.75+s*.292,2.359),flag(6.75-s*.292,2.359),
    flag(6.75-s*.292,2.527),flag(6.75+s*.292,2.527),white,11);
}
form(0,2.53,8.296,[[-2.144,.033,.312,.185],[-1.91,.065,.338,.166],
  [0,.094,.518], [1.91,.065,.338,.166],[2.144,.033,.312,.185]],8,hull,0,-.078,0,pi/2);
for(const s of sides)box(s*2.03,2.55,8.467,.092,.098,.661,0xafa07c,0,-.078);
fittings.tube([0,2.713,5.43],[0,3.136,5.611],.026,trim);
fittings.tube([0,2.717,5.43],[0,2.854,5.775],.037,trim);
fittings.tube([0,2.508,8.819],[0,1.536,10.047],.039,trim);
fittings.tube([0,1.536,10.047],[0,1.526,10.352],.042,edge);
tube([-.743,4.037,9.697],[.184,4.343,9.697],.136,trim,0,12);
tube([0,2.193,6.66],[0,1.136,6.989],.102,trim,0,9);
tube([0,1.472,6.891],[0,1.033,7.02],.119,edge,0,9);
tube([0,2.431,7.989],[0,.987,7.281],.064,trim);
tube([0,2.391,7.968],[0,2.152,7.847],.094,edge);
tube([0,1.282,7.426],[0,1.016,7.294],.082,hull);

// The lower gear moves together. Polished pistons slide inside the upper
// sleeves. The main axles sit inboard of the wheels and carry brake lines.
function tire(x,y,z,r){
  const w=r*.379;
  const tread=[[-1,.638,.68],[-.954,.699,1.36],[-.936,.737,.82],[-.81,.89,1.27],[-.52,.99,1]];
  // Ribs on the rolling surface and a raised bead around the split rim.
  const grooves=[[-.24,1,1],[-.204,.99,.43],[-.165,1,1]];
  const profile=r>.3?[...tread,...grooves]:tread;
  const rows=profile.concat(profile.slice().reverse().map(([a,b,f])=>[-a,b,f]));
  wheels.form(x,y,z,rows.map(([a,b,f])=>[a*w,b*r,b*r,0,f]),20,rubber,0,0,0,pi/2);
  for(const s of sides){
    const outer=x*s>0;
    wheels.tube([x+s*w*.986,y,z],[x+s*w*1.06,y,z],r*.602,0xd8d6c6,9,outer?16:12);
    wheels.tube([x+s*w*1.052,y,z],[x+s*w*1.126,y,z],r*.191,trim,0,8);
    wheels.tube([x+s*w*1.123,y,z],[x+s*w*1.212,y,z],r*.128,paintedEdge);
  }
}
for(const s of sides){
  tire(s*1.589,.348,-2.158,.351);
  const strut=(p,q,r,col)=>wheels.tube([s*p[0],p[1],p[2]],[s*q[0],q[1],q[2]],r,col,0,r<.05?5:7);
  strut([1.112,.36,-2.158],[1.491,.36,-2.158],.091,trim);
  strut([1.144,.788,-2.783],[1.269,.358,-2.158],.065,trim);
  strut([1.153,.739,-1.495],[1.298,.33,-2.158],.057,hull);
  strut([1.339,.851,-2.341],[1.521,.472,-2.208],.058,aluminum);
  strut([1.488,.513,-2.232],[1.486,.397,-2.174],.081,edge);
  strut([1.422,.63,-2.254],[1.382,.511,-2.09],.026,trim);
  strut([1.382,.511,-2.09],[1.422,.406,-2.17],.026,edge);
  strut([1.277,.736,-2.35],[1.256,.481,-2.023],.014,dark);
  strut([1.256,.481,-2.023],[1.398,.399,-2.111],.014,dark);
  wheels.box(s*1.382,.362,-2.228,.104,.185,.194,trim);
  // Torque links and the outboard brake hose curl around the axle.
  strut([1.512,.543,-2.369],[1.539,.495,-2.284],.026,edge);
  strut([1.512,.543,-2.369],[1.375,.396,-2.414],.022,hull);
  strut([1.292,.773,-2.577],[1.381,.698,-2.56],.015,rubber);
  strut([1.381,.698,-2.56],[1.398,.532,-2.479],.015,rubber);
  strut([1.398,.532,-2.479],[1.362,.393,-2.401],.015,rubber);
  wheels.box(s*1.375,.398,-2.399,.076,.081,.078,edge);
  wheels.tube([s*.075,.797,7.103],[s*.126,.262,7.217],.046,trim);
}
wheels.tube([0,1.309,6.943],[0,.711,7.122],.071,aluminum,0,10);
wheels.tube([0,1.244,7.404],[0,.716,7.116],.048,aluminum);
wheels.tube([-.153,.749,7.127],[.153,.749,7.127],.056,trim);
wheels.tube([0,.851,7.088],[0,.676,7.141],.116,edge);
tire(0,.244,7.219,.246);
// A coarse, closed version casts the airborne shadow, including the canopy
// and the wheels. No cockpit equipment or small fittings in the depth pass.
silhouette.box(0,1.94,-2.378,2.254,1.117,2.168,white);
silhouette.box(0,1.876,-3.619,1.707,.763,.625,white,0,.534);
silhouette.box(0,2.552,8.299,4.188,.098,.744,white);
silhouette.box(0,3.683,9.492,.292,2.309,.857,white,0,.483);
silhouette.box(0,3.596,0,.731,.573,.737,white);
silhouette.tube([0,2.41,7.92],[0,.244,7.21],.074,white);
silhouette.tube([0,2.29,6.64],[0,.244,7.21],.094,white);
silhouette.tube([-.091,.244,7.219],[.091,.244,7.219],.242,white,0,8);
for(const s of sides){
  silhouette.box(s*1.259,1.63,2.265,.113,1.72,2.126,white);
  silhouette.tube([s*.953,3,1.387],[s*1.34,3.182,2.22],.318,white);
  silhouette.tube([s*1.12,1.094,-2.41],[s*1.541,.353,-2.171],.115,white);
  silhouette.tube([s*1.48,.35,-2.16],[s*1.7,.35,-2.16],.349,white,0,10);
}
const caster=silhouette.finish(body,new T.MeshBasicMaterial({colorWrite:false}));
caster.receiveShadow=false;caster.layers.set(1);
const gear=finish(wheels);

// Reflection moves with the eye. Use a small hand-painted strip of hazy
// rooftops for the horizon, so no extra world or environment pass is needed.
const skyline=painted(512,256,c=>{
  const g=c.createLinearGradient(0,0,0,256);
  for(const [f,col] of [[0,'#425669'],[.26,'#819aa9'],[.45,'#c6c5b6'],[.53,'#eed6ac'],[.55,'#575854'],[1,'#232f30']])g.addColorStop(f,col);
  c.fillStyle=g;c.fillRect(0,0,512,256);
  // Dust haze and the broken parapets reflected across the lower glazing.
  for(let j=0;j<33;j++){
    const y=Math.round(97+37*rnd()),x=j*16;
    c.fillStyle='#99988c';c.fillRect(x,96+j*7%22,18,44);
    c.fillStyle=j%3?'#525a59':'#69695e';
    c.fillRect(x,y,18,147-y);
    if(j%3)c.fillRect(x+4,y-4,7,4);
    if(j%5===3)c.fillRect(x+9,y-13,1,14);
    c.fillStyle='#aba998';c.fillRect(x,y,17,1);
    for(let v=y+4;v<137;v+=6){
      c.fillStyle='#333b3c';c.fillRect(x+1,v,13,3);
      if(j%2){c.fillStyle='#585e5b';c.fillRect(x+9,v,1,3)}
      if((j+v)%7===1){c.fillStyle='#be9360';c.fillRect(x+2+j%3*4,v,3,2)}
    }
  }
});
skyline.wrapS=T.RepeatWrapping;
const glazing=new T.ShaderMaterial({
  uniforms:{skyline:{value:skyline},rescueNight:night},transparent:true,depthWrite:false,
  vertexShader:`
    varying vec3 point,surface;
    varying vec2 edge;
    void main(){
      point=(modelMatrix*vec4(position,1.)).xyz;
      // A shallow crown in each acrylic pane bends the horizon
      // slightly between its clamped edges.
      vec2 bow=(uv-.5)*vec2(.092,.12);
      surface=mat3(modelMatrix)*(normal+vec3(bow.x*normal.z,bow.y,-bow.x*normal.x));
      edge=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,
  fragmentShader:`
    uniform sampler2D skyline;
    uniform float rescueNight;
    varying vec3 point,surface;
    varying vec2 edge;
    void main(){
      vec3 eye=normalize(cameraPosition-point),n=normalize(surface);
      vec3 r=reflect(-eye,n);
      vec2 at=vec2(.43*dot(r.xz,vec2(n.z,-n.x))+.27*n.z,.483+.465*r.y);
      vec3 env=texture2D(skyline,at).rgb;
      float rim=1.-max(0.,dot(eye,n));
      float shine=.218+.68*rim*rim;
      vec2 q=abs(edge-.5);
      float radius=length(max(q-.375,0.))+.375;
      float seal=smoothstep(.454,.46,radius);
      float bead=smoothstep(.463,.471,radius)*(1.-smoothstep(.476,.487,radius));
      vec3 reflected=vec3(.003,.009,.011)+shine*env*vec3(.8,.96,1.);
      float alignment=dot(r,vec3(.565,.678,.468));
      float sun=smoothstep(.947,1.,alignment);
      reflected+=(.165*sun*sun+smoothstep(.997,1.,alignment))*vec3(.8,.69,.51);
      vec3 rubber=vec3(.006,.008,.007)+bead*.022;
      if(rescueNight>.5){
        reflected=vec3(.001,.002,.004)+shine*env*vec3(.083,.145,.26);
        reflected+=sun*sun*vec3(.022,.04,.072);
        // Only the small warm window marks in the roofline catch light.
        float windows=smoothstep(.09,.34,env.r-env.b);
        reflected+=windows*shine*vec3(.39,.18,.051);
        rubber*=.18;
      }
      gl_FragColor=vec4(mix(reflected,rubber,seal),mix(.39+.58*rim,1.,seal));
      #include <colorspace_fragment>
    }`
});
// The glazing and contact planes each span a complete texture.
function unlitQuads(part,parent,material){
  const mesh=part.finish(parent,material),uv=mesh.geometry.attributes.uv;
  mesh.receiveShadow=false;
  for(let j=0;j<uv.count;j++)uv.setXY(j,j%4===1||j%4===2?1:0,j%4>=2?1:0);
  return mesh;
}
unlitQuads(glass,body,glazing);

// Rotor head. Stationary swashplate, lift links and scissor joints under
// the rotating feathering spindles. Only the head casts a hard shadow.
const hub=batch(),tailHub=batch();
tube([0,3.148,0],[0,3.468,0],.536,trim,0,16);
tube([0,3.409,0],[0,3.549,0],.414,edge,0,16);
tube([0,3.497,0],[0,3.899,0],.137,aluminum,0,16);
tube([0,3.671,0],[0,3.751,0],.363,trim,0,16);
tube([0,3.692,0],[0,3.729,0],.379,paintedEdge,0,16);
for(let j=0;j<6;j++){
  const x=Math.cos(j*pi/3),z=Math.sin(j*pi/3);
  tube([x*.416,3.419,z*.416],[x*.271,3.698,z*.271],.034,aluminum);
}
// Sort once at construction. A single contiguous range can then shrink
// from either end, with no buffer uploads as the pilot looks around.
function regions(parts,n,region){
  const mesh=parts[0],g=mesh.geometry,v=new T.Vector3();
  const bands=Array.from({length:n},()=>({box:new T.Box3(),ids:[]}));
  let vertices=0;
  for(const [level,{geometry}] of parts.entries()){
    const src=geometry.index.array,p=geometry.attributes.position;
    for(let j=0;j<src.length;j+=3){
      const a=src[j],b=src[j+1],c=src[j+2];
      const x=Math.min(p.getX(a),p.getX(b),p.getX(c)),z=Math.min(p.getZ(a),p.getZ(b),p.getZ(c));
      const band=bands[region(x,z,level)];
      band.ids.push(vertices+a,vertices+b,vertices+c);
      for(let i=j;i<j+3;i++)band.box.expandByPoint(v.fromBufferAttribute(p,src[i]));
    }
    vertices+=p.count;
  }
  const Index=vertices<=65535?Uint16Array:Uint32Array;
  const indices=new Index(bands.reduce((n,b)=>n+b.ids.length,0));
  let offset=0;
  for(const band of bands){
    indices.set(band.ids,offset);band.start=offset;offset+=band.ids.length;
    band.end=offset;band.ids=null;band.box.expandByScalar(.01);
  }
  g.setIndex(new T.BufferAttribute(indices,1));
  const clip=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Box3();
  const visible=i=>bounds.intersectsBox(bands[i].box)&&clip.intersectsBox(bands[i].box);
  return function crop(_renderer,_scene,eye){
    // The startup warmup disables culling to upload the entire vehicle.
    if(!mesh.frustumCulled)return g.setDrawRange(0,Infinity);
    projection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(mesh.matrixWorld);
    clip.setFromProjectionMatrix(projection);
    // From the open door the aircraft straddles every individual frustum
    // plane, yet the whole cabin can be behind the eye along the X axis.
    projection.invert();bounds.makeEmpty();
    for(let j=0;j<8;j++)bounds.expandByPoint(v.set(j&1?1:-1,j&2?1:-1,j&4?1:-1).applyMatrix4(projection));
    const d=root.position.distanceToSquared(eye.position);
    let a=0,b=n-1;
    if(mesh!==gear){
      if(d>=18*18){a=3;b=6}
      else{
        // The fine controls are only visible close to the coaming. From
        // either pilot's seat the opaque bulkhead hides the entire aisle.
        const local=v.copy(eye.position).applyMatrix4(projection.copy(mesh.matrixWorld).invert());
        if(local.x**2+(local.y-1.83)**2+(local.z+3.07)**2>2.85**2)a=1;
        if(d>=16*16||local.z< -1.46&&Math.abs(local.x)<1.15&&local.y>.87&&local.y<2.39)b=8;
      }
    }
    while(a<=b&&!visible(a))a++;
    while(b>a&&!visible(b))b--;
    if(a>b)g.setDrawRange(0,0);
    else g.setDrawRange(bands[a].start,bands[b].end-bands[a].start);
  };
}
// 0 holds only the flight controls. The nose and port overhang share the
// next four bands. Keep the hull (3–6) contiguous at long range and the
// seats last so looking forward from the cockpit rejects the entire cabin.
function joinAirframe(){
  const parts=[airframe,fittings,interior,consoleParts].map(part=>finish(part));
  const [frame,...extras]=parts,g=frame.geometry;
  frame.name='Airframe';gear.name='Landing gear';
  const crop=regions(parts,10,(x,z,level)=>{
    if(level===3)return 0;
    if(level===2)return 9;
    if(x< -1.41)return level?2:3;
    if(z< -1.21)return level?1:4;
    return z<1.23?(level?8:5):(level?7:6);
  });
  const wheels=regions([gear],3,(x,z)=>z>5?2:x<0?0:1);
  const vertices=parts.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  for(const [name,attribute] of Object.entries(g.attributes)){
    const size=attribute.itemSize,scale=name==='uv'?65535:name==='normal'?32767:1;
    const Type=name==='uv'?Uint16Array:name==='normal'?Int16Array:Float32Array;
    const values=new Type(vertices*size);
    let at=0;
    for(const {geometry} of parts){
      const src=geometry.attributes[name].array;
      if(scale===1){values.set(src,at);at+=src.length}
      else for(let i=0;i<src.length;i++)values[at++]=Math.round(src[i]*scale);
    }
    g.setAttribute(name,new T.BufferAttribute(values,size,scale!==1));
  }
  body.remove(...extras);
  // fitShadowShapes initially installs its depth callback on every opaque
  // mesh. Bind after handing the shadow pass to the silhouette instead.
  return ()=>{frame.onBeforeRender=crop;gear.onBeforeRender=wheels};
}
const bindFrame=joinAirframe();
const rotor=new T.Group(),tail=new T.Group(),tailMount=new T.Group();
body.add(rotor,tailMount);rotor.position.y=3.976;
tailMount.position.set(-.752,4.033,9.697);tailMount.rotation.z=.314;tailMount.add(tail);
hub.form(0,0,0,[[-.116,.27,.27],[.094,.299,.299],[.134,.197,.197],[.165,.083,.083]],14,trim);
tailHub.tube([-.167,0,0],[.124,0,0],.152,edge,0,12);
tailHub.tube([-.205,0,0],[-.16,0,0],.085,trim,0,10);
for(let j=0;j<4;j++){
  const a=j*pi*.5,c=Math.cos(a),s=Math.sin(a);
  const at=(r,h,v=0)=>[r*c+v*s,h,-r*s+v*c];
  hub.tube(at(.187,0),at(.944,.019),.107,trim);
  hub.tube(at(.474,.016),at(.726,.018),.143,edge,0,8);
  hub.tube(at(.34,-.111),at(.34,.127),.082,paintedEdge);
  hub.tube(at(.249,-.269,-.147),at(.612,.025,-.173),.027,aluminum);
  hub.box(...at(.607,.031,-.136),.106,.083,.193,trim,0,0,a);
  hub.box(...at(.928,.046),.432,.076,.309,trim,0,.136,a);
  tailHub.tube([0,.1*c,-.1*s],[0,.344*c,-.344*s],.058,trim);
  tailHub.tube([-.084,.16*c,-.16*s],[.047,.16*c,-.16*s],.044,aluminum);
}
finish(hub,rotor);finish(tailHub,tail);

// Integrate a blade's finite chord over the camera shutter. At each station
// the swept profile is the overlap of two intervals (a trapezoid). Opacity
// falls as 1/r towards the tips. A second, shorter exposure gives the leading
// edge some definition without a frozen, opaque blade or an extra draw.
const sweepMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true});
function disc(parent,rpm,stations,vertical){
  const points=[],rgba=[],indices=[];
  const sweep=rpm*tau/60/72;
  for(let j=0;j<4;j++){
    let last=-1;
    for(const [r,width,height,lag,color] of stations){
      const chord=width/r,tint=new T.Color(color);
      const half=(sweep+chord)*.5,flat=Math.abs(sweep-chord)*.5;
      const offset=sweep*.255;
      const profile=vertical?Array.from({length:19},(_,i)=>half*(i/9-1)):
        [-half,-flat,flat,half,offset-chord*.5-sweep*.113,offset-chord*.5,
          offset,offset+chord*.5,offset+chord*.5+sweep*.113].sort((a,b)=>a-b);
      const row=points.length/3;
      for(let i=0;i<profile.length;i++){
        const w=profile[i],angle=j*pi*.5+w-lag;
        const x=r*Math.cos(angle),z=-r*Math.sin(angle);
        if(vertical)points.push(height,x,z);
        else points.push(x,height,z);
        const long=Math.min(chord,sweep,Math.max(0,half-Math.abs(w)))/sweep;
        const short=Math.min(1,chord/(sweep*.226),Math.max(0,(.5*chord+sweep*.113-Math.abs(w-offset))/(sweep*.226)));
        rgba.push(tint.r,tint.g,tint.b,.81*long+.19*short);
        if(last!==-1&&i)indices.push(last+i-1,row+i-1,row+i,last+i-1,row+i,last+i);
      }
      last=row;
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
  shape.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  shape.setIndex(indices);
  const mesh=new T.Mesh(shape,sweepMat);parent.add(mesh);return mesh;
}
const mainRPM=258,tailRPM=1194;
const mainDisc=disc(rotor,mainRPM,[
  [.953,.264,.046,0,trim],[1.291,.437,.061,0,dark],[1.792,.488,.08,0,dark],
  [2.631,.511,.111,0,dark],[4.36,.509,.186,.006,dark],[6.749,.496,.315,.012,dark],
  [7.54,.485,.357,.016,dark],[7.921,.474,.383,.033,dark],[7.94,.468,.39,.036,0xc9983f],
  [8.106,.433,.403,.044,0xd0ae5a]],false);
disc(tail,tailRPM,[
  [.22,.103,0,0,trim],[.386,.184,0,0,dark],[.674,.208,0,0,dark],[1.293,.214,0,0,dark],
  [1.304,.218,0,0,0xdfca91],[1.393,.218,0,0,0xdfca91],[1.409,.214,0,0,trim],
  [1.533,.204,0,.016,trim],[1.547,.202,0,.017,0xe0c282],[1.618,.189,0,.03,0xe0c282]],true);

// Running lights share one additive draw. The tail anti-collision light
// pulses independently and has an afterglow between its two flashes.
function lamps(positions,colors,size){
  const points=new T.BufferGeometry();
  points.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  points.setAttribute('color',new T.Float32BufferAttribute(colors.flatMap(v=>new T.Color(v).toArray()),3));
  const light=new T.Points(points,new T.PointsMaterial({vertexColors:true,size,map:halo,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending}));
  body.add(light);return light;
}
// A small bright lens, with a soft halo from dust in the rotor wash.
const halo=painted(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,31);
  for(const [r,col] of [[0,'#fff'],[.094,'#fffd'],[.18,'#fff4'],[.34,'#ffffff11'],[.61,'#ffffff04'],[1,'#fff0']])
    g.addColorStop(r,col);
  c.fillStyle=g;c.fillRect(0,0,64,64);
});

const running=lamps([-1.38,2.565,-.859,1.38,2.565,-.859,-.572,.851,-4.206],[0xff4e29,0x43ff87,0xffefce],.66);
const strobe=lamps([0,4.775,9.996],[0xff4726],.854);

// Luminous surfaces use two small batches, one on the airframe and one
// on the roof. The same atlas holds the diffuser ribs, screens and falloff.
const bulbs=batch(),spill=batch();
const faces=painted(256,64,c=>{
  c.fillStyle='#000';c.fillRect(0,0,256,64);
  c.fillStyle='#f33c20';c.fillRect(1,1,62,62);
  for(let y=6;y<62;y+=6){
    c.fillStyle='#941d0b';c.fillRect(2,y,60,1);
    c.fillStyle='#ff9871';c.fillRect(5,y+1,54,2);
  }
  // Panel backlighting, attitude bars and lateral scales.
  c.fillStyle='#164850';c.fillRect(66,2,60,60);
  c.fillStyle='#235f67';c.fillRect(70,6,52,25);
  c.fillStyle='#7de4cd';c.fillRect(74,31,44,2);
  for(let y=9;y<58;y+=7){
    c.fillRect(70,y,4,2);c.fillRect(118,y,4,2);
    if(y!==30)c.fillRect(91,y,10,1);
  }
  c.fillStyle='#f1c45d';c.fillRect(91,34,10,2);
  const pool=c.createRadialGradient(160,32,0,160,32,30);
  for(const [r,col] of [[0,'#fff'],[.25,'#ddd'],[.5,'#717171'],[.82,'#212121'],[1,'#000']])
    pool.addColorStop(r,col);
  c.fillStyle=pool;c.fillRect(128,0,64,64);
  const lens=c.createRadialGradient(224,32,0,224,32,29);
  for(const [r,col] of [[0,'#fff'],[.62,'#fff7de'],[.9,'#ffda98'],[.94,'#000']])
    lens.addColorStop(r,col);
  c.fillStyle=lens;c.fillRect(192,0,64,64);
});
// batch() assigns the upper half of a two-row atlas to these four tiles.
faces.repeat.y=2;faces.offset.y=-1;
bulbs.quad([-.677,.745,-4.186],[-.677,.957,-4.186],[-.465,.957,-4.186],[-.465,.745,-4.186],white,3);
bulbs.quad([-.952,.381,-4.37],[-.952,1.143,-4.37],[-.19,1.143,-4.37],[-.19,.381,-4.37],0x766141,2);
for(const s of sides){
  for(const z of [-.822,0,.822]){
    const x=.521*s,y=2.229;
    bulbs.quad([x-.06,y,z-.081],[x+.06,y,z-.081],[x+.06,y,z+.081],[x-.06,y,z+.081],z?0xe2e2e2:white);
    bulbs.quad([x-.24,y-.018,z-.24],[x+.24,y-.018,z-.24],[x+.24,y-.018,z+.24],[x-.24,y-.018,z+.24],0x8d1809,2);
  }
  for(const q of sides){
    const x=.627*s+.162*q;
    const dial=(u,v)=>[x+u,1.834+v*.974,-3.073-v*.228];
    bulbs.quad(dial(-.111,-.082),dial(.111,-.082),dial(.111,.082),dial(-.111,.082),white,1);
  }
  // The tread receives a little of the same red light as the deck.
  bulbs.quad([s*1.38,.493,s*.52],[s*1.575,.493,s*.52],[s*1.575,.493,-s*.52],[s*1.38,.493,-s*.52],0x360902,2);
  const x=s*1.84;
  spill.quad([x-1.25,0,1.64],[x+1.25,0,1.64],[x+1.25,0,-1.64],[x-1.25,0,-1.64],0x410d05,2);
}
spill.quad([-2.25,0,-3.93],[1.11,0,-3.93],[1.11,0,-8.78],[-2.25,0,-8.78],0xaf976b,2);
function emissive(part,parent){
  const mesh=part.finish(parent,new T.MeshBasicMaterial({map:faces,vertexColors:true,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  mesh.renderOrder=-1;
  mesh.visible=mesh.receiveShadow=false;
  return mesh;
}

// One diffuse footprint with softer, small contact patches under the tires.
const shadowBatch=batch();
for(const [x,z,w,h] of [[0,-.504,2.66,4.962],[1.589,-2.158,.454,.517],[-1.589,-2.158,.454,.517],[0,7.219,.386,.445]]){
  shadowBatch.quad([x-w,0,z+h],[x+w,0,z+h],[x+w,0,z-h],[x-w,0,z-h],white);
}
const ground=unlitQuads(shadowBatch,root,shadowMat.clone());
const panels=emissive(bulbs,body),pool=emissive(spill,root);

let elapsed=0,registered=false,lastHeight=0,climb=0;
function update(dt,field=null){
  elapsed+=dt;
  const height=Math.max(0,root.position.y-(field??0)-.02),lift=T.MathUtils.smoothstep(height,.114,.46);
  // bakeSunlight registers all opaque meshes after actor creation.
  if(!registered){
    body.traverse(m=>{if(m!==caster)m.layers.disable(1)});
    bindFrame();registered=true;
  }
  rotor.rotation.y=elapsed*mainRPM*tau/60;
  tail.rotation.x=-elapsed*tailRPM*tau/60;
  mainDisc.scale.y=.54+.46*lift;
  const pulse=elapsed%1.09;
  strobe.material.opacity=Math.max(0,1-15*Math.min(pulse,Math.abs(pulse-.146)));
  strobe.visible=strobe.material.opacity>0;
  const lit=!!night.value;
  if(panels.visible!==lit){
    panels.visible=lit;
    running.material.size=lit?1.1:.66;
    strobe.material.size=lit?1.24:.854;
    if(lit)sweepMat.color.setRGB(.085,.12,.18);else sweepMat.color.setRGB(1,1,1);
  }
  const ceiling=4.15;
  pool.visible=lit&&height<ceiling;
  if(pool.visible){
    // Keep even the outer edges inside the west parapet on approach
    // and the north parapet as the aircraft climbs away.
    pool.scale.set(1+.16*height,1,1+.028*height);
    pool.position.y=.029+(field??0)-root.position.y;
    pool.material.opacity=(1-T.MathUtils.smoothstep(height,2.3,ceiling))/(1+.28*height);
  }
  ground.position.y=.033+(field??0)-root.position.y;
  ground.material.opacity=Math.max(0,.97-height*.245);
  ground.visible=height<3.95;
  // At sea the entire airframe, including the external step and riders,
  // is driven by the same transform. Do not spring the cabin a second time.
  if(field!=null){
    body.rotation.set(0,0,0);body.position.y=0;gear.position.y=-Math.min(height,.114);
    return;
  }
  // Let the wheels touch first. The body settles through 114 mm of travel
  // and lifts from the springs before the wheels leave the marker.
  const bank=T.MathUtils.smoothstep(height,.12,3.6);
  const verticalSpeed=(height-lastHeight)/Math.max(.001,dt);
  climb+=(T.MathUtils.clamp(verticalSpeed*.36,-1,1)-climb)*(1-Math.exp(-dt*4));
  lastHeight=height;
  body.rotation.set(bank*(.006-.033*climb+.008*Math.sin(elapsed*1.72)),0,
    bank*(.026+.012*Math.sin(elapsed*1.38)));
  body.position.y=Math.max(0,.02-root.position.y)+lift*(.008*Math.sin(elapsed*2.71)+.003*Math.sin(4*rotor.rotation.y));
  gear.position.y=-Math.min(height,.114);
}
return {root,update,cabinLight};
