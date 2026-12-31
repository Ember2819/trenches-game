"""Replay the approach on three render clocks, solo and with delayed LAN poses."""
from field import TemporaryDirectory,Path,sync_playwright,open_game,ev,ROOT
import argparse
parser=argparse.ArgumentParser()
parser.add_argument("build",type=Path,nargs="?",default=ROOT/'index.html')
parser.add_argument("--baseline",action="store_true")
parser.add_argument("--out",type=Path)
args=parser.parse_args()
build=args.build
if args.out:args.out.mkdir(parents=True,exist_ok=True)
with TemporaryDirectory() as folder,sync_playwright() as pw:
    source=Path(folder)/'source.html'
    source.write_text(build.read_text().replace('return {install,disconnect,connected,screen,end,status','''window.fakeLAN=(seat)=>{rules={...selection};id=seat;round=seat<0?0:1;names=['host','guest'];clearNetwork();allies[0].human=seat>=0};
    window.beginLAN=startNetwork;window.packet=receiveWorld;window.snapMan=snapshot;
    return {install,disconnect,connected,screen,end,status'''))
    b,p,errors=open_game(pw,folder,432,source)
    ev(p,'renderer.setAnimationLoop(null);'+Path(__file__).with_name('coastTrace.js').read_text()+';true')
    if args.out:ev(p,"window.saveCabin=true")
    for night in range(2):
        for fps in [60,30,0]:
            for j,row in enumerate(ev(p,f"traceRide({fps},{night},true)")):
                print(row,flush=True)
                if args.out:
                    # Rows are score, track, dt, then one visibility bit
                    # and 11 XYZ triples per ally in coastTrace.js order.
                    data=ev(p,f'JSON.stringify(cabinLogs[{j}])')
                    (args.out/f"ride-{night}-{fps}-{row['seat']}.json").write_text(data)
                if not args.baseline:
                    assert row['frames']>700 and not row['missing'] and max(row[k] for k in ['rootMM','lateralMM','camMM','eyeMM','lagMM','footMM','separationMM'])<.01
                    limits=[.001,3.2,6,15,12,6,6,12,.001,2,2]
                    assert all(0<=v<=limit for v,limit in zip(row['peakMPS'],limits,strict=True)), row

    assert not errors,errors[:2]
    b.close()
