// One texture for both desks. The deck plan comes from the collision
// footprint and the green return is the supply ship holding off our beam.
function instruments(){
  const atlas=texture(1024,640,c=>{
    const cyan='#7ce6d6',pale='#cee5e8',amber='#ffb845',grid='#23525a',ink='#071a22';
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const text=(str,x,y,h=20,color=pale)=>{
      c.fillStyle=color;c.font='bold '+h+'px Mono,monospace';c.fillText(str,x,y);
    };
    const line=(x,y,X,Y,color=grid,w=2)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke();
    };
    function ring(x,y,r,color){
      c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=2;c.stroke();
    }
    const top=(title,zone)=>{
      rect(0,0,512,320,ink);rect(0,0,512,38,'#183f46');
      text(title,16,27,22);text(zone,403,27,20,cyan);
    };
    top('SURFACE RADAR','R / 07');
    for(let a=0;a<12;a++){
      const x=cos(a*PI/6),y=sin(a*PI/6);
      line(160,177,160+x*124,177+y*124);
      line(160+x*119,177+y*119,160+x*128,177+y*128,pale);
    }
    for(let i=1;i<=4;i++)ring(160,177,i*31,i===4?cyan:grid);
    for(let i=0;i<135;i++){
      const d=25+90*(.5+.5*sin(i*47.1)),a=cos(i*1.47)*2.79;
      rect(160+cos(a)*d,177+sin(a)*d,2,2,'#3c7976');
    }
    const [x,z]=hullCenter;
    ring(160+x*1.24,177+z*1.24,10,cyan);rect(156+x*1.24,173+z*1.24,8,8,'#dfffb0');
    text('VESSEL   01',309,86,21,cyan);
    text('SUPPLY',309,126,31);text('056 M',309,169,33,cyan);
    text('GALE',309,232,25,amber);text('42 KT  WSW',309,266,21);
    // Three pressure traces with the pump cut-in and relief limits.
    c.save();c.translate(512,0);top('RISER PRESSURE   [bar]','P / 04');
    for(let i=0;i<3;i++){
      const y=50+i*87;
      rect(17,y,335,76,'#102a33');
      for(let h=1;h<4;h++)line(17,y+h*19,352,y+h*19);
      for(let j=1;j<12;j++)line(17+j*28,y,17+j*28,y+76);
      text(['WELL  A','WELL  B','RETURN'][i],368,y+21,18);
    }
    c.restore();c.save();c.translate(0,320);top('MAIN DECK','D / 01');
    c.save();c.translate(141,180);c.scale(5.7,5.7);
    c.lineWidth=.32;c.strokeStyle=cyan;c.strokeRect(-W,-D,2*W,2*D);
    for(const b of floor.walls)if(b.y<.2)rect(b.x-b.w*.5,b.z-b.d*.5,b.w,b.d,'#45656c');
    c.lineWidth=.32;c.beginPath();c.arc(-3,15.25,5.97,0,tau);c.stroke();
    for(const [x,z] of floor.sites)rect(x-.89,z-.89,1.78,1.78,amber);
    c.restore();
    for(let i=0;i<3;i++){
      const y=83+i*87;
      text(['01   MUSTER','02   DRILL','03   CONTROL'][i],271,y,21,cyan);
      rect(271,y+15,207,4,grid);
      text(['BEACONS  ON','CRANE  LOCK','BACKUP  ON'][i],271,y+43,17,i===1?amber:pale);
    }
    c.restore();c.translate(512,320);
    rect(0,0,512,320,'#171f20');
    for(let row=0;row<6;row++)for(let i=0;i<16;i++){
      if(row===5&&i>3&&i<10)continue;
      const x=7+31*i,y=9+50*row,w=row===5&&i===3?214:28;
      rect(x,y,w,42,(!i&&!row)?'#a5502a':i>12?'#63645c':'#485052');
      rect(x,y,w,4,'#a2a095');rect(x+5,y+9,7,6,'#b6b6a8');
    }
  });
  // One signal drives both ends of each pipe. The gauges respond
  // continuously and the station samples the last 14 seconds at 5 Hz.
  const signals=`
    float pressure(float t,float row){
      t+=row*2.8;
      return 1.24*sin(t*1.16)+.42*cos(t*4.85)+.26*sin(t*21.);
    }
    float nominal(float row){return row<.5?37.5:row<1.5?42.9:8.2;}
    float tapAmplitude(float row){return row<1.5?1.:.27;}
  `;
  materials.instruments=new T.ShaderMaterial({
    uniforms:{instruments:{value:atlas},clock:time,scaleMap:{value:pressureScale()},dark:night,lightning:flash},
    vertexShader:`
      uniform float clock;
      varying vec2 v,sweep;
      flat varying vec4 readings;
      ${signals}
      void main(){
        v=uv;
        float a=clock*${rigScanRate};
        readings=vec4(0.);
        if(uv.x>1.5){
          // Classify each face at its vertices. Helper pixels for an
          // edge-on gauge can fall outside the entire UV range of a dial.
          float high=step(3.5,uv.x);
          v.x-=2.+2.*high;
          readings.x=-1.;
          float bar=nominal(high)+pressure(clock,high);
          a=3.926991-.058905*bar;
        }else if(uv.x>.5&&uv.y>.5){
          float t=floor(clock*5.)*.2;
          readings.w=t;
          for(int i=0;i<3;i++){
            float row=float(i);
            readings[i]=floor(10.*(nominal(row)+tapAmplitude(row)*pressure(t,row))+.5);
          }
        }
        sweep=vec2(cos(a),sin(a));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D instruments,scaleMap;
      uniform float dark,lightning;
      varying vec2 v,sweep;
      flat varying vec4 readings;
      ${signals}
      void main(){
        // Keep neighbouring fragments on the same mip at the rim of
        // a dial and between digit cells, even at a grazing angle.
        vec2 dx=dFdx(v),dy=dFdy(v);
        if(readings.x<0.){
          vec2 p=v*2.-1.;
          if(dot(p,p)>1.)discard;
          vec2 across=vec2(-sweep.y,sweep.x);
          float u=dot(p,sweep),w=dot(p,across),radius=.035-.026*u;
          // Filter both sides of the hand. A subpixel needle should
          // contribute just its coverage, even at the centre of the dial.
          float aa=max(.006,1.1*(abs(dot(dx,across))+abs(dot(dy,across))));
          float hand=smoothstep(-aa,aa,w+radius)-smoothstep(-aa,aa,w-radius);
          hand*=smoothstep(-.31,-.26,u)*(1.-smoothstep(.77,.84,u));
          vec3 paint=textureGrad(scaleMap,vec2(v.x,.2+.8*v.y),dx*vec2(1.,.8),dy*vec2(1.,.8)).rgb;
          paint=mix(paint,vec3(.51,.018,.005),hand);
          float glint=1.-smoothstep(.0,.33,abs(p.y-.38-.43*p.x));
          gl_FragColor=vec4((paint+vec3(.063,.082,.11)*glint)*(.72-.53*dark+.67*lightning),1.);
          return;
        }
        vec3 col=textureGrad(instruments,v,dx,dy).rgb;
        vec2 pixel=vec2(v.x*1024.,(1.-v.y)*640.);
        if(readings.x>0.){
          vec2 q=pixel-vec2(512.,50.);
          float row=floor(q.y/87.);
          q.y-=row*87.;
          vec3 ink=row==1.?vec3(1.,.552,.119):vec3(.202,.792,.669);
          // Calculate trace width across the whole panel, before masking the grid.
          float at=readings.w+(q.x-352.)*.042;
          float line=q.y-38.+14.*pressure(at,row);
          float width=max(.67,.55*fwidth(line));
          if(row>=0.&&row<3.){
            if(q.x>=17.&&q.x<352.&&q.y<76.){
              float mark=1.-smoothstep(1.5-width,1.5+width,abs(line));
              col=mix(col,ink,mark*min(1.,2./width));
            }else if(q.x>=368.&&q.x<456.&&q.y>=25.&&q.y<67.){
              float cell=floor((q.x-368.)/22.),bar=readings[int(row)];
              float n=cell<1.?floor(bar*.01):cell<2.?mod(floor(bar*.1),10.):cell<3.?10.:mod(bar,10.);
              vec2 uv=vec2(22.*n+q.x-368.-22.*cell,32.-(q.y-46.))/vec2(256.,320.);
              col=mix(col,ink,textureGrad(scaleMap,uv,dx*vec2(4.,2.),dy*vec2(4.,2.)).r);
            }
          }
        }
        vec2 p=pixel-vec2(160.,177.);
        if(dot(p,p)<15376.){
          float d=dot(p,vec2(-sweep.y,sweep.x));
          float gain=step(0.,dot(p,sweep))*(.09*(1.-smoothstep(0.,38.,abs(d+19.)))+.39*(1.-smoothstep(0.,2.,abs(d))));
          col+=vec3(.14,1.,.65)*gain;
        }
        gl_FragColor=vec4(col*.66,1.);
      }`
  });
}
