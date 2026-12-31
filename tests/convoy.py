"""Exercise Convoy Ambush and save views from the in-game camera.

    python tests/convoy.py --out screenshots/pass --height 810 --quality 1080
    python tests/arenas.py --map pass --combat --height 1080
"""
from argparse import ArgumentParser
from base64 import b64decode
from pathlib import Path
from tempfile import TemporaryDirectory
import json
from field import ROOT, sync_playwright, open_game, ev, snap


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=ROOT/'index.html')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--quality', choices=['auto', '540', '720', '1080'], default='auto')
    parser.add_argument('--height', type=int, default=720)
    args = parser.parse_args()
    out = args.out
    with TemporaryDirectory() as folder, sync_playwright() as pw:
        browser, p, errors = open_game(pw, folder, args.height, args.source, 'seed=1&map=pass')
        try:
            assert ev(p, "selection.site===PASS&&selection.mode===AMBUSH&&afterDark.value===1&&$('day').disabled")
            assert ev(p, "$('night').ariaPressed==='true'&&$('day').ariaPressed==='false'")
            if out:
                # Allow the selection and cover transitions to finish.
                p.wait_for_timeout(460)
                snap(p, out, 'title')
            p.click('[data-mode="0"]')
            assert ev(p, "afterDark.value===0&&!$('day').disabled&&$('day').ariaPressed==='true'")
            p.click('[data-mode="9"]')
            assert ev(p, "selection.site===PASS&&afterDark.value===1&&$('day').disabled")
            p.click('#deploy')
            ev(p, f'renderer.setAnimationLoop(null);_muted=true;prefs.quality={json.dumps(args.quality)};resized();true')
            for file in ['fieldPilot.js', 'convoy.js']:
                ev(p, Path(__file__).with_name(file).read_text()+'\ntrue')
            assert ev(p, 'state==="playing"&&battle.convoy.riding()')
            print(ev(p, 'convoyTest.rules()'), flush=True)
            assert not errors, errors[:2]
            if out:
                def shot(name, command):
                    print(name, ev(p, 'convoyTest.'+command), flush=True)
                    snap(p, out, name)
                    if name in ['ride', 'ambush', 'brake', 'deployed', 'landing', 'column']:
                        (out/(name+'.webp')).write_bytes(b64decode(ev(p, "convoyTest.image()")))
                shot('truck', 'start(1)')
                for name, time in [('ride', 1.56), ('ambush', 3.79), ('brake', 4.16),
                                   ('dismount', 5.33), ('road', 6.91), ('deployed', 7.44),
                                   ('gunfight', 10.57)]:
                    shot(name, f'advance({time})')
                shot('green', 'milestone(()=>battle.stage<3)')
                shot('defend', 'milestone(()=>battle.convoy.wave<2)')
                shot('final', 'milestone(()=>landing<.36)')
                for name, t in [('fly-in', .53), ('landing', .73), ('ground', .967)]:
                    ev(p, f'convoyTest.milestone(()=>landing<{t})')
                    ev(p, f'player.yaw=angle(player,exit);player.pitch={.49 if t<.6 else .225 if t<.9 else .052};true')
                    shot(name, 'observe(6)')
                shot('board', 'milestone(()=>evacuation<1.74)')
                shot('home', 'milestone(()=>rideTime()<3.6)')
                shot('debrief', 'milestone(()=>state==="playing")')
                assert ev(p, "state==='won'")
                ev(p, 'convoyTest.start(1);convoyTest.advance(7.53)')
                for name, view in [('column', [-.35, 15.53, .182, .106, .21, 8.8]),
                                   ('carrier', [-6, 12, 3.71, .027, 0, 11]),
                                   ('signal', [5.8, -2.4, .11, .04, 0, 23]),
                                   ('apron', [4.71, -9.32, -1.66, .37, 0, 62, .63])]:
                    shot(name, f'still({view})')
            assert not errors, errors[:2]
        finally:
            browser.close()


if __name__ == '__main__':
    main()
