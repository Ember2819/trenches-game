"""Exercise the locker from gameplay, the pause screen and a death."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from field import ROOT, ev, open_game, snap, sync_playwright


def choose(page, primary, secondary, knife=1):
    page.wait_for_selector('#locker.show')
    assert page.inner_text('#kit-use') == 'QUEUE KIT'
    assert 'next spawn' in page.inner_text('#kit-hint')
    page.click(f'#kit-cards [data-primary="{primary}"]')
    page.click('[data-slot="1"]')
    page.click(f'#kit-cards [data-secondary="{secondary}"]')
    page.click('[data-slot="2"]')
    page.click(f'#kit-cards [data-knife="{knife}"]')
    page.click('#kit-use')


def solo(page, out):
    def wait(code):
        page.wait_for_function('src=>window.ev(src)', arg=code, timeout=7000)
    page.click('[data-mode="3"]')
    page.click('#deploy')
    wait("state==='playing'&&mode===CROSSFIRE&&score>.2")
    ev(page,"for(const a of allies){a.cooldown=a.think=999}player.mag=4;player.hp=69;true")
    page.keyboard.press('p')
    wait("state==='paused'&&!$('match-kit').hidden")
    paused_at=ev(page,'score')
    snap(page,out,'pause-before')
    page.click('#match-kit')
    page.click('[data-primary="8"]')
    page.keyboard.press('Escape')
    wait("state==='paused'&&selection.primary===0&&player.mag===4")
    page.click('#match-kit')
    snap(page,out,'armory')
    choose(page,2,1)
    wait("state==='paused'&&selection.primary===2&&selection.secondary===1")
    assert ev(page,"player.hp===69&&player.primary===0&&player.mag===4&&player.secondary===0&&rifle.knife.root===rifle.knife.model(0).root")
    assert 'KESTREL' in page.inner_text('#match-primary')
    assert ev(page,'score') == paused_at
    snap(page,out,'pause-after')
    page.click('#resume')
    wait("state==='playing'&&player.mag===4&&player.hp===69")
    ev(page,"wound(player,180,allies[0]);true")
    wait("!player.hp&&!$('respawn').hidden")
    snap(page,out,'redeploy')
    wait("player.lifeId===1&&player.hp===100&&player.primary===2&&player.secondary===1&&player.mag===20&&player.stowed.mag===7")
    assert ev(page,'rifle.knife.root===rifle.knife.model(1).root&&battle.pack()[2][1]===1')
    page.keyboard.press('k')
    wait("state==='locker'&&$('kit-title').textContent==='KESTREL 7.62'")
    page.click('[data-primary="0"]')
    page.click('#kit-back')
    wait("state==='playing'&&selection.primary===2&&selection.secondary===1&&player.mag===20")
    ev(page,"player.safeUntil=0;wound(player,180,allies[0]);true")
    wait("!player.hp")
    page.keyboard.press('k')
    choose(page,8,5,2)
    wait("state==='playing'&&player.lifeId===2&&player.hp&&player.primary===BOW_SLOT&&player.secondary===CASES")
    assert ev(page,'fpv.left(player)===4&&player.mag===16&&rifle.knife.root===rifle.knife.model(2).root&&battle.pack()[2][1]===2')
    page.keyboard.press('p')
    page.click('#endrun')
    wait("state==='title'")
    page.click('#kit-open')
    assert page.inner_text('#kit-use')=='EQUIP'
    page.click('#kit-back')
    page.click('[data-mode="4"]')
    page.click('#deploy')
    wait("state==='playing'&&mode===GUN_RUN")
    page.keyboard.press('k')
    page.keyboard.press('p')
    wait("state==='paused'&&$('match-kit').hidden&&player.primary===0")
    print('Pause, cancel, current magazines, next primary, backup, knife, bow, drone cases, deaths and fixed kits passed')


def network(lead, guest, run, expect, errors):
    expect(lead,"!$('lan-go').disabled&&$('roster').textContent.includes('Pilot')")
    lead.select_option('#lan-mode','3')
    lead.select_option('#lan-bots','0')
    expect(guest,"+$('lan-mode').value===3&&+$('lan-bots').value===0")
    lead.click('#lan-go')
    for page in (lead,guest):
        expect(page,"state==='playing'&&lan.live&&mode===CROSSFIRE&&score>.2&&player.primary===0",15000)
    # Changing kit in either local menu cannot stop the simulation or refill ammo.
    run(lead,"player.mag=3;true")
    run(guest,"player.mag=8;true")
    lead.keyboard.press('p')
    lead.click('#match-kit')
    expect(lead,"state==='locker'")
    before=run(lead,"score")
    guest.keyboard.press('l')
    expect(lead,f"score>{before}+.2&&allies[0].lamp&&state==='locker'")
    expect(guest,f"score>{before}+.2&&state==='playing'")
    guest.keyboard.press('k')
    choose(guest,8,5,2)
    expect(guest,"state==='playing'&&player.mag===8")
    expect(lead,"lan.kit(1)===8&&lan.secondary(1)===5&&allies[0].primary===0&&allies[0].secondary===0")
    choose(lead,3,1)
    expect(guest,"lan.kit(0)===3&&lan.secondary(0)===1&&allies[0].primary===0")
    expect(lead,"state==='paused'&&player.mag===3&&player.primary===0&&player.secondary===0")
    expect(guest,"state==='playing'&&player.mag===8&&player.secondary===0")
    run(lead,'wound(allies[0],200,player);true')
    expect(guest,"player.hp===0")
    expect(guest,"player.lifeId===1&&player.hp&&player.primary===BOW_SLOT&&player.secondary===CASES&&fpv.left(player)===4")
    expect(lead,"allies[0].primary===BOW_SLOT&&allies[0].secondary===CASES&&player.primary===0&&kills===1")
    run(lead,"wound(player,200,allies[0]);true")
    expect(lead,"state==='paused'&&!player.hp")
    expect(lead,"state==='paused'&&player.lifeId===1&&player.hp&&player.primary===3&&player.secondary===1&&player.stowed.mag===7")
    lead.click('#resume')
    expect(lead,"state==='playing'&&player.hp>0")
    expect(guest,"allies[0].primary===3&&allies[0].secondary===1&&kills===1")
    print('Host and guest retained ammo, changed weapons on separate respawns and kept their scores')
    # Emulate a hidden lead tab with no animation frames. Incoming packets
    # still move the clock. A key typed in the menu cannot affect the host.
    run(lead,"""renderer.setAnimationLoop(null);
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));true""")
    expect(lead,"state==='paused'")
    before=run(lead,"score")
    lamp=run(lead,"player.lamp")
    lead.keyboard.press('l')
    guest.keyboard.press('l')
    expect(lead,f"score>{before}+.35&&allies[0].lamp")
    expect(guest,f"score>{before}+.35&&state==='playing'")
    assert run(lead,"player.lamp") == lamp
    run(lead,"""delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
      renderer.setAnimationLoop(frame);true""")
    lead.click('#resume')
    print('Hidden lead stayed live with animation frames stopped')
    # A round ending in the background must dismiss menus on both clients.
    guest.keyboard.press('k')
    expect(guest,"state==='locker'")
    guest.click('[data-primary="2"]')
    lead.keyboard.press('p')
    expect(lead,"state==='paused'")
    run(lead,"finish(false,'Trial');true")
    for page in (lead,guest):
        expect(page,"!lan.live&&['won','over'].includes(state)")
        page.click('#restart')
        expect(page,"state==='lobby'&&$('roster').textContent.includes('COMPOUND')")
    # A new deployment can arrive after the guest has already left the tab.
    # No second visibility event will fire until they come back.
    run(guest,"""renderer.setAnimationLoop(null);
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));true""")
    lead.click('#lan-go')
    expect(lead,"state==='playing'&&player.primary===3&&player.secondary===1")
    expect(guest,"state==='paused'&&player.primary===8&&player.secondary===5&&score>.3")
    run(guest,"""delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
      renderer.setAnimationLoop(frame);true""")
    guest.click('#resume')
    expect(guest,"state==='playing'&&player.hp>0&&lan.live")
    assert not errors,errors
    print('End during editing, lobby choices and rematch with a hidden guest passed')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=ROOT/'index.html')
    parser.add_argument('--out', type=Path)
    parser.add_argument('--height', type=int, default=540)
    args=parser.parse_args()
    with TemporaryDirectory() as folder,sync_playwright() as pw:
        br,p,errors=open_game(pw,folder,args.height,args.source)
        try:
            solo(p,args.out)
            assert not errors,errors
        finally:
            br.close()


if __name__=='__main__':
    main()
