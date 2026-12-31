  // Each carbine, compact weapon and long gun has its own pair of poses.
  // They share topology, surface detail and the weights for three movable
  // joints on each side. The per-weapon positions are in 0.02 mm units.
  const grips=(()=>{
    const raw=unpackCharacterBytes('@@asset(outfits/grips.bin)');
    let at=0;
    function take(Type,n){
      const a=new Type(raw.buffer,raw.byteOffset+at,n);
      at+=a.byteLength;return a;
    }
    const [count,full,coarse]=take(Uint16Array,4);
    const near=take(Uint16Array,full),far=take(Uint16Array,coarse);
    const surface=take(Uint8Array,10*count);
    function read(names){
      const point=()=>Array.from(take(Int16Array,3),n=>n/50000);
      const wrist=new V(...point()),joint={};
      for(const k of names)joint[k]=point();
      const xyz=take(Int16Array,3*count);
      return {wrist,joint,xyz,near,far,surface,count};
    }
    return Array.from({length:5},()=>{
      const index=Array.from({length:6},()=>{
        const v=new V().fromArray(take(Int16Array,3)),angle=v.length()/10000;
        return new T.Quaternion().setFromAxisAngle(v.normalize(),angle);
      });
      const right=read(['Index','Middle','Tip']),left=read(['Grip','Tips','Thumb']);
      return {index,right,left};
    });
  })();
  function hand(b,side,fabric,armor,grip,wrist,fore){
    const right=side===1,prefix=right?'Right':'Left';
    const shape=right?grip.right:grip.left;
    const bone=k=>boneOrder.indexOf(prefix+k),id=bone('Hand');
    b.on(id,new T.Matrix4().makeTranslation(wrist.x,wrist.y,wrist.z));
    b.glove(shape,[id,...Object.keys(shape.joint).map(bone)],right,fabric,armor);
    // The cuff belongs to the sleeve as the wrist turns inside it.
    const yAxis=fore.clone().sub(wrist).normalize();
    const orientation=new T.Quaternion().setFromUnitVectors(new V(0,1,0),yAxis);
    b.on(bone('ForeArm'),new T.Matrix4().compose(wrist,orientation,new V(1,1,1)));
    b.trim(()=>{
      b.form(0,-.002,0,[[-.024,.021,.022,0,.65],[-.011,.0318,.032],[.004,.032,.033],[.016,.028,.029,0,.73]],12,armor,2);
      b.box(side*.031,.0,.0,.004,.014,.022,0x20201e,2);
    });
  }
