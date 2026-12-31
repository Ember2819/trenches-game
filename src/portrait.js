  // Five signed pose offsets, packed in tenths of a millimetre. Both
  // lids share the rim of the eye, so a blink closes the entire aperture.
  // The pupil is projected behind the moving lid in bind space.
  function eyeRig(mesh,p,small){
    const {start,count,eyes,deltas}=characterModels[2+(+small)].face;
    const atlas=mesh.material.map.image.width;
    const at=3*start,end=at+3*count,iris=end-3*eyes,map=2*(start+count-eyes);
    const rest=p.array.slice(at,end),output=p.array;
    // The sum of the five offset lengths never exceeds 13.5 mm. Enlarge
    // the collision cells once so the changing mouth needs no rebuild.
    mesh.geometry.userData.morphReach=.015;
    const prev=new Float32Array(4);
    const dirty={start:at,count:rest.length},watch={start:map,count:2*eyes};
    let dx=9,dy=9;
    return function express(turn,look,blink,wide,concern,speech){
      const lift=(1-blink)*bound01(.9*wide+.76*look,-.56,.6);
      const change=Math.abs(blink-prev[0])+Math.abs(lift-prev[1])+Math.abs(concern-prev[2])+Math.abs(speech-prev[3]);
      const x=.0109*Math.sin(turn),y=.0116*Math.sin(look);
      if(change>.014||(!blink&&prev[0])||(!speech&&prev[3])){
        prev[0]=blink;prev[1]=lift;prev[2]=concern;prev[3]=speech;
        const tense=(.43*concern+.045)*(1-speech);
        for(let i=0,k=0;i<rest.length;i+=3,k+=15){
          for(let j=0;j<3;j++){
            const q=k+j;
            output[at+i+j]=rest[i+j]+.0001*(blink*deltas[q]+lift*deltas[q+3]+concern*deltas[q+6]+
              speech*deltas[q+9]+tense*deltas[q+12]);
          }
        }
        p.clearUpdateRanges();p.updateRanges.push(dirty);p.needsUpdate=true;
      }else if(Math.abs(x-dx)+Math.abs(y-dy)<.0001)return;
      dx=x;dy=y;
      const uv=mesh.geometry.attributes.uv,data=uv.array;
      for(let k=iris,j=map;k<end;k+=3,j+=2){
        const u=output[k],v=output[k+1],cx=small?.0314:.0325;
        data[j]=(1400+4100*(u-(u<0?-cx:cx)-x))*(65535/atlas)+.5;
        data[j+1]=(49-4100*(v-(small?1.559:1.647)-y))*(65535/1024)+.5;
      }
      uv.clearUpdateRanges();uv.updateRanges.push(watch);uv.needsUpdate=true;
    };
  }
