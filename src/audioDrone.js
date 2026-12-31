  const radio=(()=>{
    const motors=new Map();
    function mix(now,live){
      for(const [a,v] of motors)if(!live||!a.drone||a.drone!==v.d){
        v.g.gain.setTargetAtTime(0,now,.018);v.s.stop(now+.11);motors.delete(a);
      }
      if(!live||!bank.props)return;
      for(const a of squad){
        const d=a.drone;
        if(!d||d.t<2.65)continue;
        let v=motors.get(a);
        if(!v){
          const s=_audio.createBufferSource(),g=_audio.createGain(),f=_audio.createBiquadFilter(),p=_audio.createStereoPanner();
          s.buffer=bank.props;s.loop=true;s.loopStart=.24;s.playbackRate.value=.38;g.gain.value=0;
          s.connect(f).connect(p).connect(g).connect(master);s.start();
          motors.set(a,v={d,s,g,f,p});
        }
        const path=a===player?{d:0,wall:0,pan:0}:soundPath(d.x,d.y,d.z);
        const start=u(d.t,2.65,3.13),force=.23*d.up+.22*(abs(d.roll)+abs(d.tilt))+.21*(1-u(d.t,3.15,3.79));
        v.g.gain.setTargetAtTime(start*(a===player?.36:1.14)*(.94+force*.36)*(1-.77*path.wall)/(1+.38*path.d),now,.04);
        v.p.pan.setTargetAtTime(path.pan,now,.04);
        v.f.frequency.setTargetAtTime(9880/(1+6*path.wall+.06*path.d),now,.06);
        v.s.playbackRate.setTargetAtTime(.39+start*(.49+force+.014*sin(17*d.t)),now,.07);
      }
    }
    const cues=[[.37,'timber0',.31,.72],[1.089,'slam',.61,.82],[1.126,'foley',.57,.66,2.48,.13],
      [1.64,'foley',.72,.91,2.48,.13],[1.76,'foley',.66,1.08,2.48,.13],[1.98,'creak0',.46,1.4],
      [2.46,'foley',.65,.72,3.27,.15],[2.96,'foley',.32,1.28,2.48,.078]];
    function caseSound(d){
      for(const [t,name,gain,rate,start,len] of cues)if(d.previous<t&&d.t>=t){
        const p=soundPath(d.cx,d.base+.23,d.cz);
        play(name,gain*(1-.65*p.wall)/(1+.2*p.d),rate,start,len,p,p.delay,9200/(1+p.wall*6));
      }
    }
    function bang(x,y,z){
      const p=soundPath(x,y,z),g=(1-.67*p.wall)/(1+.083*p.d),f=14800/(1+.052*p.d+7*p.wall);
      play('fpv',2.2*g,.86,2.16,undefined,p,p.delay,f);
      play('distant0',1.38*g,.84,0,undefined,p,p.delay+.034,f*.37);
      play('stones',.83*g,1.08,0,undefined,p,p.delay+.09,f);
      play('spill0',.68*g,.94,0,undefined,p,p.delay+.36,f);
    }
    return {mix,caseSound,bang};
  })();
