"""Render a 16-second handling demonstration with scripted keys and mouse deltas.

This records the WebGL canvas and an offline mix. It excludes the HTML overlay.
Frames are stepped exactly, so the video cannot be used to measure performance.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
import base64
import shutil
import subprocess
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("--fps", type=int, default=60, choices=(10, 24, 30, 40, 60))
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
inputs = """
let inspectOnce=false,loadOnce=false;
function auto(){
 const p=player,t=score;
 if(downTime>=0)return
 _held.clear();
 if(t>.56&&!inspectOnce){_stepPressed.add('f');inspectOnce=true}
 if(t>9.96&&!loadOnce){_stepPressed.add('r');loadOnce=true}
 if(t<.51||t>1.52&&t<2.22||t>4.23&&t<6.56||t>10.56&&t<12.74||t>13.83)_held.set('KeyW','w');
 if(t>5.91&&t<6.15)_held.set('KeyD','d');
 if(t>6.94&&t<9.04)_held.set('KeyQ','q');
 if(t>12.54&&t<13.91)_held.set('KeyA','a');
 rightDown=t>7.02&&t<9.66||t>13.69&&t<15.41;
 leftDown=t>7.36&&t<7.84||t>8.38&&t<8.49;
 let yaw=t<3.6?.054*Math.sin(t*1.84):t<4.98?-.08:.12;
 let pitch=t<4.23?-.08:t<6.34?-.091:-.054;
 if(t>6.55){
  const a=foes.filter(a=>a.hp&&a.active&&plan.sees(p,a,p.y+1.4,chest(a))).sort((a,b)=>dist(a,p)-dist(b,p))[0];
  if(a&&(t<9.51||t>13.37)){
     yaw=angle({x:p.x+p.peekX,z:p.z+p.peekZ},a)-p.drift;
     pitch=Math.atan2(chest(a)-1.46,dist(p,a))-.65*p.recoil;
  }else if(t>9.33){
    yaw=t>13.25?.44:.27;pitch=-.106;
  }
 }
 const d=.00204*(1-.4*p.ads);
 lookX=-clamp(wrap(yaw-p.yaw)*.053,-.019,.019)/d;
 lookY=-clamp((pitch-p.pitch)*.062,-.009,.009)/d;
}

let virtualTime=0;
window.captureBegin=()=>{
  _audio=new OfflineAudioContext(2,48000*16,48000);
  _muted=false;
  startRound();_inStep=true;
  return state;
};
window.screenshot=(rate)=>{
  const dt=1/rate;
  for(let i=0;i<120/rate;i++){
    virtualTime+=STEP;
    auto();
    update(STEP);
    _stepPressed.clear();_stepClicks.clear();
  }
  draw(dt,1);mixAudio();renderLayers();
  return canvas.toDataURL('image/jpeg',.953).split(',')[1];
};
window.audioTrack=async()=>{
  const output=await _audio.startRendering();
  const bytes=new Int16Array(output.length*2);
  for(let c=0;c<2;c++){
    const channel=output.getChannelData(c);
    for(let i=0;i<channel.length;i++)bytes[2*i+c]=Math.min(1,Math.max(-1,channel[i]))*32766;
  }
  return new Promise(resolve=>{
    const fr=new FileReader();fr.onload=()=>resolve(fr.result.split(',')[1]);fr.readAsDataURL(new Blob([bytes]));
  });
};
window.report=()=>({seconds:score,hp:player.hp,shots,hits,kills});
"""
source = (root/'index.html').read_text()
assert source.count('renderer.setAnimationLoop(frame);') == 1
source = source.replace('renderer.setAnimationLoop(frame);', inputs)
source = source.replace('_audio.currentTime', 'virtualTime')
source = source.replace("_audio?.state !== 'running'", '!_audio')
source = source.replace('comms.stop()', 'comms.stop(virtualTime)')
source = source.replace('_unlockSound();prepareAudio();capture();', 'prepareAudio();')
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    folder = Path(tmp)
    page, video, audio = folder/'capture.html', folder/'frames.mp4', folder/'audio.raw'
    page.write_text(source)
    exe = shutil.which('google-chrome-stable') or shutil.which('chromium')
    browser = pw.chromium.launch(headless=True, executable_path=exe, args=['--use-angle=gl-egl', '--mute-audio'])
    try:
        tab = browser.new_page(viewport={'width':1280, 'height':720})
        errors = []
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.goto(page.as_uri()+"#seed=1")
        tab.wait_for_function("!!window.captureBegin", timeout=18000)
        assert tab.evaluate('captureBegin()') == 'playing'
        cmd = ['ffmpeg','-v','error','-threads','2','-f','image2pipe','-r',str(args.fps),'-i','-',
               '-an','-pix_fmt','yuv420p','-vcodec','libx264','-threads','3','-preset','veryfast',
               '-crf','18',str(video)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
            for i in range(16*args.fps):
                frame = tab.evaluate('fps=>screenshot(fps)', args.fps)
                proc.stdin.write(base64.b64decode(frame))
                if (i+1) % (args.fps*4) == 0:
                    print(tab.evaluate('report()'), flush=True)
            proc.stdin.close()
            assert proc.wait() == 0
        audio.write_bytes(base64.b64decode(tab.evaluate('audioTrack()')))
        assert not errors, errors
    finally:
        browser.close()
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(video),'-f','s16le','-ar','48000','-ac','2',
                    '-i',str(audio),'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',
                    str(args.output)], check=True)
