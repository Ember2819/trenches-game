"""Measure Dust Veil, the approach, the ship and flight in one Chromium context."""
from statistics import mean,median
from sys import argv
from pathlib import Path
from field import ROOT,TemporaryDirectory,sync_playwright,open_game,ev

with TemporaryDirectory() as folder,sync_playwright() as pw:
    source=Path(argv[2]) if len(argv)>2 else ROOT/'index.html'
    b,p,errors=open_game(pw,folder,int(argv[1]) if len(argv)>1 else 720,source)
    try:
        print(ev(p,"""renderer.setAnimationLoop(null); _muted=true;
          const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
          [ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),prefs.quality]"""))
        for name in ['district','ride','approach','deck','stern','engine','pilot','passengers']:
            samples=ev(p,"""(async name=>{
              releaseButtons();_seed=5;chooseOperation(name==='district'?RESCUE:BOARDING,name==='district'?DISTRICT:COAST);
              reset();state='playing';_inStep=true;
              if(name==='approach'){
                while(score<18.3){for(const a of squad)a.hp=100;update(STEP)}
              }
              if(!['district','ride','approach'].includes(name)){
                while(score<25.3){for(const a of squad)a.hp=100;update(STEP)}
                Object.assign(player,{yaw:0,pitch:-.053});
                if(name==='stern')Object.assign(player,{x:-7.45,z:-27.35,yaw:1.98});
                if(name==='engine')Object.assign(player,{x:-2.25,z:-22.83,yaw:1.39});
                if(name==='pilot'||name==='passengers'){
                  for(let wave=0;wave<2;wave++){for(const a of foes)if(a.hp)wound(a,200,player);update(STEP)}
                  for(const a of civilians)if(a.bound)freeHostage(a);
                  update(STEP);
                  for(let i=0;i<4000;i++)update(STEP);
                  Object.assign(player,{x:-2,z:23.45});
                  coast.air.command(player,1);
                  coast.air.command(player,2);
                  _held.set('Space','Space');
                  for(let i=0;i<410;i++)update(STEP);
                  _held.clear();
                  if(name==='passengers'){coast.air.command(player,2);player.yaw=-1.57}
                  if(!player.onboard)throw Error('failed to board');
                }
                rememberPose(player);
              }
              _inStep=false;
              const samples=[];
              let last,when;
              for(let i=-20;i<100;i++){
                const now=await new Promise(requestAnimationFrame);
                if(i===-20)_frameStamp=now-16.67;
                const start=performance.now();frame(now);
                if(i>=0)samples.push([start-last,now-when,renderer.info.render.calls,renderer.info.render.triangles,target.viewport.w]);
                when=now;last=start;
                if(state!=='playing')throw Error(state);
              }
              return samples;
            })('"""+name+"')")
            dt,ts,calls,tris,res=map(sorted,zip(*samples))
            print(name,'FPS',round(1000/mean(dt),1),'ms avg / p50 / p95 / max',*(round(t,2) for t in [mean(dt),median(dt),dt[int(.95*len(dt))],max(dt)]),
                  'calls avg / peak',round(mean(calls)),max(calls),'tris avg / peak',round(mean(tris)),max(tris),'height',min(res),max(res),flush=True)
        assert not errors,errors[:2]
    finally:
        b.close()
