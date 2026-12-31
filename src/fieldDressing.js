  // The elastic wrap follows the same wrist-to-elbow frame as the cuff.
  // Fit its inner surface by gathering the loose cloth underneath it. No
  // new skinning shader, physics or texture upload on an ordinary frame.
  function makeDressing(){
    const sleeve=L.sleeve,arm=sleeve.root,geo=sleeve.mesh.geometry.clone();
    sleeve.mesh.geometry=geo;
    const pos=geo.attributes.position,rest=sleeveData.geometry.attributes.position.array;
    const fit=new Float32Array(rest.length);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=Math.hypot(x,y);
      const compress=ease(76,103,z)*(1-ease(193,250,z));
      const scale=1+compress*(Math.min(1.21,(45+.079*(z-150))/Math.max(.01,r))-1);
      fit[3*i]=x*scale;fit[3*i+1]=y*scale;fit[3*i+2]=z;
    }
    const fitSleeve=sleeveBands(fit);
    fitSleeve(sleeve.mesh);fitSleeve(R.sleeve.mesh);
    let fitted=0;
    function gather(shown){
      if(fitted===shown)return;
      fitted=shown;
      const arr=pos.array;
      if(shown===0||shown===1)arr.set(shown?fit:rest);
      else for(let i=0;i<arr.length;i++)arr[i]=rest[i]+shown*(fit[i]-rest[i]);
      pos.needsUpdate=true;
    }
    // Cross threads, darker selvedges and a pair of woven indicator lines.
    const weave=tex(512,128,(ctx,w,h)=>{
      let seed=2897;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const cloth=ctx.createImageData(w,h),data=cloth.data;
      for(let y=0,n=0;y<h;y++)for(let x=0;x<w;x++){
        const selvage=Math.min(y,h-y-1),line=selvage>=7&&selvage<10;
        const edge=selvage<4?.67:selvage<6?1.21:1;
        const thread=1+.093*Math.sin(2*Math.PI*x/4)+.108*Math.cos((y+x%2)*Math.PI*.5);
        const fold=.9+.08*Math.sin(y*.042+x*.011)+.042*Math.sin(y*.11-x*.049);
        const light=edge*thread*fold*(.82+.36*rand())*(line?.57:1);
        data[n++]=light*194;data[n++]=light*175;data[n++]=light*142;data[n++]=255;
      }
      ctx.putImageData(cloth,0,0);
      ctx.fillStyle='#3b353082';ctx.font='bold 9px monospace';ctx.fillText('EL  /  04',268,32);
      for(let j=0;j<128;j++){
        ctx.fillStyle=j%2?'#7d594027':'#51342a20';
        ctx.fillRect(254+rand()*48,45+rand()*35,rand()*9,rand()*7);
      }
    });
    const positions=[],uv=[],index=[],tones=[];
    const steps=81,rows=16;
    for(let i=0;i<=steps;i++){
      const u=i/steps,a=6.28*(1.29*u+.324);
      for(let j=0;j<=rows;j++){
        const v=clamp((j-1)/(rows-2)),b=Math.min(j,rows-j);
        const z=(v-.5)*75+14*(u-.5)+2.1*Math.sin(a+2*v);
        // Rounded edge and dark return into the cuff, even at a grazing angle.
        const r=50.74+u*3.55+.079*z+.55*Math.sin(a*4+v)+.58*Math.cos(v*18+a*5)
          -(b===0?16:b===1?1.46:0);
        positions.push(r*Math.cos(a),r*Math.sin(a),z);
        uv.push(u,v);
        const dark=b===0?.08:b===1?.46:b===2?.89:1;
        tones.push(dark,dark,dark);
        if(i&&j){
          const k=i*(rows+1)+j;
          index.push(k-rows-2,k-1,k,k-rows-2,k,k-rows-1);
        }
      }
    }
    const fabric=new T.BufferGeometry();
    fabric.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    fabric.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    fabric.setAttribute('uv',new T.Float32BufferAttribute(uv,2));fabric.setIndex(index);fabric.computeVertexNormals();
    const wrap=new T.Mesh(fabric,new T.MeshPhongMaterial({map:weave,vertexColors:true,shininess:7,specular:0x181817,side:T.DoubleSide}));
    wrap.material.onBeforeCompile=shadeFinish;
    wrap.visible=false;wrap.name='Field dressing';wrap.position.z=154;arm.add(wrap);
    const axis=new V(),across=new V(),up=new V(),center=new V(),offset=new V();
    const local=new Q(),pose=new Q(),e=new T.Euler(0,0,0,'YXZ'),pad=poses.pressPad;
    let phase=0,hold=0;
    function treat(s,dt){
      const t=s.heal||0,issued=s.med<(isVersus()?1:2);
      if(t){phase=t;hold=1}
      else if(!s.time||s.time<dt*2){phase=hold=0}
      else hold=Math.max(0,hold-dt*7.3);
      const returning=ease(0,1,hold),at=phase,pull=ease(.58,1.18,at),push=ease(1.16,1.46,at)-ease(1.6,1.77,at);
      const applied=issued?1:hold*pull;
      wrap.visible=applied>.028;
      if(wrap.visible)fabric.setDrawRange(0,Math.floor(steps*applied)*rows*6);
      gather(issued?1:ease(.34,.71,at)*hold);
      const show=returning*ease(.195,.582,at)*(1-ease(1.765,2.078,at));
      if(!show)return;
      const draw=ease(.32,.75,at)-ease(1.69,1.975,at);
      const amount=draw*returning;
      // Draw the injured arm across the chest. The forearm takes the load
      // just after the right palm closes over the pad.
      offset.set(116+15*pull-11*push,-106+9*Math.sin(at*5)-13*push,-383+21*pull-11*push);
      pose.setFromEuler(e.set(.04-.086*push,-1.3+.26*pull,-1.47+.46*pull-.17*push));
      L.p.lerp(offset,show);L.q.slerp(pose,show);
      const grip=show*(.68+.27*push+.045*Math.sin(at*11));
      const loose=ease(0,.28,show);
      L.glove.fingers({open:1-grip,fist:grip},0,null,loose);
      L.glove.mat.userData.shade.value.multiplyScalar(1-loose);
      L.glove.mat.userData.shade.value.z+=loose;
      L.glove.mat.userData.grasp.value.multiplyScalar(1-loose);
      reach(L,{out:.89,down:.29,sy:81,sx:4,reach:.91,free:4*show*(1-show)},show);
      if(!amount)return;
      axis.set(0,0,1).applyQuaternion(arm.quaternion);
      up.set(0,1,0);across.crossVectors(up,axis).normalize();up.crossVectors(axis,across);
      local.setFromRotationMatrix(basis.makeBasis(across,up,axis));
      center.copy(arm.position).addScaledVector(axis,154);
      // Arc around the band, draw tension back toward the buckle, press.
      const sweep=-.83*Math.sin(pull*Math.PI)+.318*(1-push);
      pose.setFromAxisAngle(zAxis,sweep);local.multiply(pose);
      offset.copy(pad.p);
      offset.x+=67*(1-draw);offset.y+=34*(1-draw)+10*(1-push);
      offset.z+=38*Math.sin(Math.PI*pull)-11*(1-push);
      offset.applyQuaternion(local).add(center);
      R.p.lerp(offset,amount);R.q.slerp(local.multiply(pad.q),amount);
      const ungrip=ease(0,.27,amount);
      R.glove.fingers({pressPad:amount,open:1-amount},0,null,ungrip);
      R.glove.mat.userData.shade.value.multiplyScalar(1-ungrip);
      R.glove.mat.userData.shade.value.z+=ungrip;
      R.glove.mat.userData.grasp.value.multiplyScalar(1-ungrip);
      reach(R,{out:.66,down:.56,sy:39,reach:.928,free:4*amount*(1-amount)},amount);
    }
    return treat;
  }
  const treat=makeDressing();
