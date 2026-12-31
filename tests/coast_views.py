"""Turn the live camera around Cape Sira. Write contact sheets to --out."""
import argparse
from field import Path, TemporaryDirectory, sync_playwright, open_game, ev, base64

parser=argparse.ArgumentParser()
parser.add_argument('--out',type=Path,required=True)
out=parser.parse_args().out
out.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory() as folder,sync_playwright() as pw:
    browser,p,errors=open_game(pw,folder,360)
    try:
        ev(p,"""renderer.setAnimationLoop(null);_muted=_inStep=true;
        chooseOperation(BOARDING,COAST);
        window.at=(x,y,z)=>{Object.assign(player,{x,y,z,pitch:-.12,walk:0,crouch:0});rememberPose(player)};
        window.advance=t=>{while(score<t&&state==='playing'){
          for(const a of squad)if(a.active!==false)a.hp=100;
          update(STEP);
        }};
        window.around=(drone=false,turn=false)=>{
          const sheet=document.createElement('canvas'),c=sheet.getContext('2d');
          sheet.width=960;sheet.height=360;
          for(let j=0;j<6;j++){
            const yaw=(j-1)*Math.PI/3;
            if(drone)player.drone.yaw=yaw;
            else player.yaw=yaw;
            if(turn)coast.air.location.yaw=yaw;
            draw(.01667,1);renderLayers(.01667);
            const eye=camera.position;
            for(const m of scene.getObjectByName('Shore').children)
              if(!m.visible&&viewVolume.intersectsBox(m.geometry.boundingBox)&&m.geometry.boundingBox.distanceToPoint(eye)<scene.fog.far)
                throw Error('near shore culled');
            c.drawImage(renderer.domElement,j%3*320,Math.floor(j/3)*180,320,180);
          }
          return sheet.toDataURL('image/jpeg',.92).split(',')[1];
        };true""")
        for night in [0,1]:
            ev(p,f"releaseButtons();_seed=5;setDeployment({night});reset();state='playing';true")
            def sheet(name,cmd,flags=''):
                data=ev(p,cmd+';around('+flags+')')
                (out/f'{name}{night}.jpg').write_bytes(base64.b64decode(data))
                print(name,night,flush=True)
            sheet('door','advance(4)')
            sheet('approach','advance(19.8)')
            sheet('hover','advance(22.8)')
            sheet('bow','advance(25.15);at(2,0,26.9)')
            for name,x,z in [('port',-8.8,-12),('starboard',8.8,9),('stern',0,-27.4),
                             ('house',.5,-20.2),('hatch',-1.25,-9.56),('engine',-3.6,-22.59)]:
                sheet(name,f'at({x},0,{z})')
            ev(p,"""at(0,0,22.5);player.yaw=0;
              if(!fpv.request())throw Error('cannot open case');
              Object.assign(player.drone,{x:-4,y:9,z:-5,t:5,nv:false,pitch:-.42});true""")
            sheet('drone','void 0','true')
            ev(p,"""fpv.end(player);
              for(let j=0;j<2;j++){for(const a of foes)if(a.hp)wound(a,200,player);update(STEP)}
              for(const a of civilians)if(a.bound)freeHostage(a);
              advance(63);at(-2,0,23);
              coast.air.command(player,1);coast.air.command(player,2);
              _held.set('Space','Space');advance(67);_held.clear();
              // Advance the lens too so the drone's quarter-second
              // disconnect static has expired before the cockpit shots.
              for(let j=0;j<18;j++)draw(.01667,1);
              player.pitch=-.46;
              if(!coast.air.driving(player))throw Error('no pilot');true""")
            for label,x,y,z in [('astern',-58,30,-58),('seaward',110,31,36),('headland',27,23,93),('north',33,30,325)]:
                sheet(label,f"Object.assign(coast.air.location,{{x:{x},y:{y},z:{z}}})",'false,true')
            sheet('beach',"""coast.air.command(player,2);advance(112);
              if(coast.air.docked!==1)throw Error('not on sand');
              coast.air.command(player,1);at(10,-3.815,202)""")
        assert not errors,errors[:2]
    finally:
        browser.close()
