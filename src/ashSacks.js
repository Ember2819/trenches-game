// The same settling field moves the fill and the canvas. U runs along the
// wall, V out towards the lane, with the reverse face buried on a cut.
function revetment(x,z,len,rows,across){
  const bank=banks.find(([l,f,r,t])=>max(l-x,x-r,f-z,z-t)<.26);
  const facing=bank&&(across?2*z<bank[1]+bank[3]:2*x>bank[0]+bank[2])?-1:1;
  const dx=across?facing:0,dz=across?0:facing,half=len*.5,height=.218*rows;
  const cloth=batch('sack',x,z),fill=batch('earth',x,z);
  const phase=x*4.32+z*.78;
  function settled(u,j){
    const a=phase+u;
    const tip=sat(1-(half-abs(u))/.52);
    const slip=.092*noise(a,1.87*z)+.046*noise(a*2.57,z+j*.42)-.094*tip;
    return .218*j+max(-.11,min(.075,slip*sat(j*.53)+.068*noise(a*1.53,j*.57+x)));
  }
  function point(b,u,y,v,s,t,r,g,k){
    return vertex(b,x+u*dx-v*dz,y,z+u*dz+v*dx,s,t,r,g,k);
  }
  // Cover an indexed grid with both LODs, sharing vertices and shading.
  function grid(b,start,n,m,farI,farJ){
    function strip(target,i,nextI,j,nextJ){
      const a=start+i*m,c=start+nextI*m;
      target.push(a+j,c+j,c+nextJ,a+j,c+nextJ,a+nextJ);
    }
    for(let i=1;i<n;i++)for(let j=1;j<m;j++)strip(b.idx,i-1,i,j-1,j);
    for(let i=1;i<farI.length;i++)for(let j=1;j<farJ.length;j++)
      strip(b.far,farI[i-1],farI[i],farJ[j-1],farJ[j]);
  }
  // Slump the clay over the ends and the toe, with intermittent tongues
  // of soil reaching down from the parapet. Close both returns into it.
  const parapet=height>1.6&&len>5;
  const steps=2*Math.ceil(len/(parapet?.27:.38)),levels=rows+1,stride=2*levels+1;
  const start=fill.pos.length/3,clay=[];
  for(let i=0;i<=steps;i++){
    const u=(i/steps-.5)*len,a=u+phase;
    const end=sat(1-(half-abs(u))/.62);
    const slip=noise(a*1.35,x*3),wash=noise(a*.83,z+.64);
    // A broad parapet collects a deeper ridge of spoil on its shoulder.
    const lipHeight=settled(u,rows)+(parapet?.009+.121*slip+.046*wash:-.013+.099*slip+.057*wash);
    const h=max(height-.115,min(height+.072,lipHeight));
    let arc=0,lastV,lastY;
    for(let j=0;j<stride;j++){
      const k=min(j,stride-1-j),side=j<=levels?1:-1;
      const f=k/levels;
      const rough=noise(a*1.92,side*3.89*f+z)*.13+rand(-.038,.038);
      const y=k===levels?h:k===levels-1&&parapet?
        h-rand(.103,.166):lerp(-.146,h,f)+rand(-.047,.047);
      const toe=sat(1-y/.58),lip=sat((f-.6)*2.5);
      const run=.18+.042*wash+.062*slip+.14*end+.014*lip+.33*toe;
      const radius=k===levels?0:min(.35+.066*toe,max(.136,run+rough));
      clay.push(radius);
      const v=radius*side;
      const s=u+rand(-.029,.029)+Math.sign(u)*end*(.11-.196*radius);
      if(j)arc+=Math.hypot(v-lastV,y-lastY);
      const l=rand(.51,1.02)*(.32+.68*sat(y*.97))*(.33+.67*sat((radius-.205)*7+.68*lip));
      point(fill,s,y,v,.49*u,.49*arc,l*.151,l*.131,l*.115);
      lastV=v;lastY=y;
      if(k&&radius>.25&&(!bank||side===1)&&roll()<.34){
        const r=rand(.028,.082),v0=v-.16*r*side;
        chip(x+s*dx-v0*dz,y,z+s*dz+v0*dx,r,rand(.44,1.03),.88,true,-dz*side,dx*side);
      }
      if(k===levels&&roll()<.36){
        chip(x+s*dx,y-.02,z+s*dz,rand(.041,.125),rand(.48,.93),.84,true);
      }
    }
  }
  const everyOther=n=>Array.from({length:Math.ceil(n/2)+1},(_,i)=>min(i*2,n));
  const lower=everyOther(levels),upper=lower.slice(0,-1).reverse().map(k=>2*levels-k);
  grid(fill,start,steps+1,stride,everyOther(steps),lower.concat(upper));
  for(const side of [-1,1]){
    const p=start+(side>0?steps*stride:0);
    const first=fill.pos.length/3;
    for(let j=0;j<stride;j++){
      const i=side<0?j:stride-1-j;
      const ix=(p+i)*3,X=fill.pos[ix],Y=fill.pos[ix+1],Z=fill.pos[ix+2];
      vertex(fill,X,Y,Z,.49*(Z*dx-X*dz),.49*Y,...fill.rgb.slice(ix,ix+3));
    }
    // The end triangles must meet the same rim samples at either LOD.
    for(const idx of [fill.idx,fill.far]){
      const step=idx===fill.idx?1:2;
      for(let j=0;j<levels;j+=step){
        const k=min(levels,j+step);
        idx.push(first+j,first+k,first+2*levels-j);
        if(k<levels)idx.push(first+k,first+2*levels-k,first+2*levels-j);
      }
    }
  }
  // Flatten the underside against the previous course. Tuck the narrow
  // ends into the fill and let the face drop forward under its own weight.
  const profile=[0,.76,1,.77,0,-.77,-1,-.76,0],rise=[-1,-.73,-.14,.69,1,.69,-.14,-.73,-1];
  const arc=[0,.21,.314,.427,.645,.863,.976,1.08,1.29];
  function bag(left,right,j){
    // A freestanding wall needs both sides. Along a cut only the crest
    // wraps over the mound, the other courses end inside the fill.
    const top=j===rows-1,back=!bank||top,count=back?9:5;
    const u0=roll(),v0=roll(),shade=rand(.65,1.11),sag=rand(.019,.068);
    const bias=rand(-.032,.033),skew=rand(-.081,.081),full=rand(.239,.295);
    const slope=rand(-.031,.031),twist=rand(-.036,.036),pinch=roll()<.5?1:-1;
    const base=cloth.pos.length/3;
    const width=right-left;
    const rings=[-1,rand(-.84,-.73),rand(-.58,-.45),rand(-.2,.2),rand(.45,.58),rand(.73,.84),1];
    const tuck=pinch===1?2:4;
    for(let i=0;i<rings.length;i++){
      const t=rings[i],u=lerp(left,right,t*.5+.5);
      const end=i===0||i===6;
      const f=end?0:i===1||i===5?rand(.75,.94):rand(.94,1.065);
      const col=Math.round(sat(u/len+.5)*steps)*stride;
      const fold=i===tuck?rand(.016,.063):0;
      const low=settled(u,j),high=settled(u,j+1);
      const y=(low+high)*.5+slope*t-sag*(1-t*t)-.015;
      const depth=((high-low)*.5+.034)*(.45+.55*f);
      const out=(bias+skew*t*width*.5+(bank?.014:0))*f,swell=full*f;
      for(let k=0;k<count;k++){
        const r=rise[k],bulge=profile[k];
        const v=max(-.36,min(.36,out+bulge*(swell+f*rand(-.028,.028)-fold*(1-r)*.74)+r*twist));
        const h=min(height+.082,y+depth*r+f*abs(bulge)*(rand(-.023,.023)-sag*.55));
        const s=u+t*.059+(.016*t+pinch*.018)*r+f*abs(bulge)*(rand(-.022,.022)+pinch*fold*r*.73);
        // Stain the canvas where it passes into the packed earth.
        const cover=clay[col+(v<0?2*levels-j-1:j+1)];
        const light=.33+.67*sat(.39+8*(abs(v)-cover)+sat(1-(height-h)*6));
        const l=shade*rand(.77,1.18)*(.47+.53*sat(f))*(.49+.51*sat(h))*light*(1-5*fold)*
          (top?.52+.48*sat(.52+r):.25+.75*abs(bulge));
        // Split the wrap under the bag. Both halves pinch to the same
        // folded edge, so the cap carries cloth with no projection seam.
        const along=u+t*(.059+(1-f)*.159);
        const around=end?lerp(arc[k],.645+(k<4?-1:1)*(1-r)*depth,.67):arc[k];
        point(cloth,s,h,v,u0+1.27*along,v0+around*1.27,l*.103,l*.093,l*.076);
      }
    }
    grid(cloth,base,7,count,[0,1,3,5,6],back?[0,2,4,6,8]:[0,2,4]);
  }
  // The first course is buried beneath the apron of mud.
  for(let j=1;j<rows;j++){
    const n=max(2,Math.round(len/.845+rand(-.22,.45)));
    let left=-half+rand(.118,.205);
    for(let k=1;k<=n;k++){
      const right=k===n?half-rand(.118,.205):len*(k/n-.5)+rand(-.137,.137)+.11*(j%2?1:-1);
      bag(left,right,j);
      left=right;
    }
  }
}
// Keep the placement stream for the timber, gravel and deadfall unchanged.
for(const stack of sacks){
  const [x,z,len,rows]=stack,old=seed;
  seed=(x*14875763+z*5764247)|0;
  revetment(...stack);
  seed=old;
  // The original pattern consumed 249 draws per bag and one per join.
  const count=rows*Math.round(len/.82)+Math.floor(rows/2);
  for(let i=0;i<count*250-rows;i++)roll();
}
finish();
