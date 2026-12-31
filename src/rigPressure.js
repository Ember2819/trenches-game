// Shared dial for the four gauges on the two riser banks. Measurements
// live on the static backing, while the hand and highlight use the same
// instrument shader as the radar. No texture changes during a match.
function pressureScale(){
  return texture(256,320,c=>{
    // The last row holds the ten digits and decimal point for the
    // control-room monitors, with a gutter for the smaller mip levels.
    c.fillStyle='#000';c.fillRect(0,256,256,64);
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 34px Mono,monospace';
    for(let i=0;i<=10;i++)c.fillText(i===10?'.':String(i),11+i*22,288);
    c.translate(128,128);
    const shade=c.createRadialGradient(13,23,48,0,0,127);
    shade.addColorStop(0,'#fff5cf');shade.addColorStop(.71,'#e6dbb7');shade.addColorStop(1,'#5d5951');
    c.fillStyle=shade;c.fillRect(-128,-128,256,256);
    const ink='#1e2527',redLine='#b32f17';
    c.beginPath();c.arc(0,0,112,-.17,.79);c.lineWidth=13;c.strokeStyle=redLine;c.stroke();
    c.textBaseline='middle';c.textAlign='center';c.font='bold 16px Mono,monospace';
    for(let i=0;i<=40;i++){
      const a=PI*(-1.25+i*.0375),x=cos(a),y=sin(a),r=i%5?102:91;
      c.strokeStyle=i>32?redLine:ink;c.lineWidth=i%5?1.7:3.1;
      c.beginPath();c.moveTo(x*r,y*r);c.lineTo(x*114,y*114);c.stroke();
      if(!(i%5)){
        c.fillStyle=c.strokeStyle;
        c.fillText(String(i*2),76*x,76*y);
      }
    }
    c.fillStyle=ink;c.fillText('bar',0,39);
    c.font='bold 10px Mono,monospace';c.fillText('NORTHSTAR',0,-37);
    c.fillText('PN  80',0,84);
    for(const x of [-49,49]){
      c.fillStyle='#54544c';c.beginPath();c.arc(x,7,4,0,tau);c.fill();
      c.fillStyle='#141514';c.fillRect(x-3,6,6,2);
    }
  });
}
function gauge(x,y,z){
  const axis=d=>[x,y,z+d];
  tube(axis(-.083),axis(.058),.152,black,16,true);
  tube(axis(.047),axis(.074),.157,silver,18,true,.152);
  tube(axis(.071),axis(.083),.141,rubber,18,true,.135);
  // UVs above one select the low or high tap in the instrument batch.
  panel(x,y,z+.084,.262,.262,0,white,'instruments','print',1,1,y<2?2:4,0);
  tube(axis(.085),axis(.094),.017,black,9,true);
  tube(axis(.094),axis(.099),.01,ochre,8,true);
  for(const s of sides){
    const v=x+s*.105;
    tube([v,y-.103,z+.06],[v,y-.103,z+.081],.009,steel,6,true);
  }
  // The brass isolation cock sits between the gauge and its socket.
  for(const [dy,r,c,h] of [[-.142,.059,steel,.068],[-.227,.054,ochre,.082],[-.277,.068,steel,.052]])
    tube([x,y+dy,z-.021],[x,y+dy-h,z-.021],r,c,6,true);
  tube([x,y-.257,z],[x,y-.257,z+.094],.021,silver,6,true);
  tube([x-.06,y-.257,z+.092],[x+.058,y-.257,z+.092],.015,red,6,true);
}
// Two faces squeeze a black gasket. Each stud is a single hexagonal
// extrusion, leaving only its exposed ends outside the flange.
function riserJoin(x,y,z,c){
  const at=h=>[x,y+h,z];
  tube(at(-.019),at(.019),.222,rubber,12);
  for(const s of sides)tube(at(.017*s),at(.067*s),.243,steel,12,true,.241);
  for(let j=0;j<6;j++){
    const a=PI*(j+.5)/3,X=x+.207*cos(a),Z=z+.207*sin(a);
    tube([X,y-.083,Z],[X,y+.086,Z],.021,j===4?0x965431:silver,6,true);
  }
  tube(at(-.113),at(-.073),.184,c,10);
}
