// One authoritative mission, owned by the first connected browser. The
// relay assigns seats. Each browser still owns its camera and weapon rig.
const lan=(()=>{
  const online=document.documentElement.hasAttribute('data-online');
  // Two different builds don't agree on where the walls are, or on what the
  // numbers in a packet mean. The server only seats equal ones together.
  const build=document.documentElement.dataset.online||'';
  // Codes have no vowels, 0 or 1. A pasted link counts as its code.
  const letters='BCDFGHJKMNPQRSTVWXYZ23456789',tidy=s=>s.replace(/^.*#/,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const linkable=RegExp('^['+letters+']{5}$');
  const linked=()=>{const s=location.hash.slice(1).toUpperCase();return linkable.test(s)?s:''};
  const newRoom=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>letters[n%letters.length]).join('');
  const page=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const meetNews=$('meet-news'),codeField=$('code'),ask='Five letters and numbers.';
  // `joined` is set once this page has held a seat in the room.
  let room='',joined=false,queued=false,again=0,drops=0;
  // `publicly` is what this page last knew about its room. `picked` means the
  // room came from the public list and not from a friend.
  let publicly=false,picked=false;
  let socket=null,id=-1,round=0,names=[],waiting=false,needsClick=false,awayTimer;
  const join=$('join-lan'),go=$('lan-go'),call=$('callsign'),news=$('lan-news');
  const invite=$('lan-url'),time=$('lan-time');
  const copy=$('copy-invite'),copyCode=$('copy-code');
  let night=false,soloLight=null,picks=[],backups=[],rules={};
  const send=packet=>{
    if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(packet));
  };
  const connected=()=>id>=0;
  const notice=text=>{$('net-message').textContent=text};
  function playNotice(){
    if(lan.watching){
      const who=names[watchSeat]||botName(watchSeat);
      const back=mode===RESCUE?'NEXT FLOOR':mode===HOLDOUT?'NEXT WAVE':mode===DUEL?'NEXT ROUND':'NEXT POST';
      return notice('WATCHING  /  '+who.toUpperCase()+(names[watchSeat]&&level<4&&!atSea()&&!onPass()?'  ·  RETURN '+back:''));
    }
    notice(round&&needsClick?'CLICK TO TAKE CONTROL':'');
  }
  function menu(){
    const inParty=connected();
    $('practice').hidden=inParty||mode!==RESCUE;
    $('restart').textContent=inParty?'LOBBY':'REDEPLOY';
    // The lead can run it back without another trip through the lobby.
    $('again').hidden=!inParty||id>0;$('again').disabled=go.disabled;
    for(const name of ['primary','minor'])$('restart').classList.toggle(name,$('again').hidden===(name==='primary'));
    $('endrun').textContent=inParty?(id?'LEAVE SQUAD':'END MISSION'):'ABORT MISSION';
    $('paused').querySelector('.leave').hidden=inParty||history.length<=1;
    $('paused').querySelector('h1').textContent=inParty?'MATCH LIVE':'PAUSED';
    $('stamp').querySelector('b').textContent='CAM 0'+(inParty?id+1:1);
    if(!inParty)$('team-health').textContent='';
  }
  function roster(message=''){
    const versus=versusMode(rules.mode);
    const duel=rules.mode===DUEL,empty=versus&&(!rules.bots||duel);
    const here=names.filter(Boolean).length,crowded=duel&&here>3;
    $('roster').replaceChildren();
    for(let i=0;i<5;i++){
      if(duel&&i>2&&!names[i])continue;
      const row=document.createElement('li'),n=document.createElement('b'),type=document.createElement('span');
      n.textContent='0'+(i+1);
      row.className=i===id?'mine':names[i]?'':'empty';
      type.textContent=names[i]?((i===id?'YOU  /  ':'')+(i?'PLAYER':'LEAD')):empty?'OPEN':'BOT';
      const kit=document.createElement('span');
      kit.className='roster-kit';
      kit.textContent=empty&&!names[i]?'':rules.mode===GUN_RUN?'LADDER':rules.mode===BOWS?BOW.name:names[i]&&!duel?primaries[picks[i]||0].name+' / '+backupsList[backupFor(rules.mode,backups[i]||0)].name:'';
      row.append(n,document.createTextNode(names[i]||(empty?'Open seat':versus?'Rival AI':'Squad AI')),kit,type);
      $('roster').append(row);
    }
    go.hidden=id>0;
    go.disabled=!!socket&&(!connected()||here<2||crowded||waiting);
    go.textContent=socket?'DEPLOY':'RETRY';
    call.disabled=!connected();
    if(!connected())call.value='';
    else if(document.activeElement!==call)call.value=names[id];
    $('lobby').classList.toggle('night',night);
    time.disabled=id!==0||nightOnly(rules.mode);
    time.textContent=(night?'NIGHT':'DAY')+(!time.disabled?'  ⇄':'');
    deploymentPanel.room(rules,id,picks[id]??selection.primary,backups[id]??selection.secondary);
    invite.hidden=!connected()||online;
    $('code-line').hidden=copyCode.hidden=copy.hidden=!online||!room;
    $('room-code').textContent=room;
    news.textContent=message||(crowded?'1v1 takes two or three players. Pick another mode, or somebody has to sit out.':!id?
      online?here>1?'Deploy once everyone is here.':rules.open?'Your game is on the public list. Stay here until somebody joins, or give your friends the code.':'Give your friends the code. They press Multiplayer and type it in.':
      'Invite friends to open this link and select LAN Co-op. Join before deployment.':
      'Ready. '+names[0]+' will start the mission. Stay on this screen.');
    menu();
  }
  function clearSession(){
    round=0;waiting=false;clearInterval(awayTimer);
    for(const a of allies)a.human=false;
    for(const tag of tags)tag.hidden=true;
    clearNetwork();notice('');
  }
  function disconnect(error){
    const old=socket;
    socket=null;id=-1;names=[];clearSession();clearTimeout(again);
    old?.close();
    if(error){show('lobby');roster(error)}
    else{
      forget();
      if(soloLight!==null){setDeployment(soloLight);soloLight=null}
      show('title');showTime();menu();
    }
  }
  function forget(){
    room='';joined=publicly=false;drops=0;
    try{for(const key of ['room','public'])sessionStorage.removeItem(key)}catch{}
    if(online&&linked())history.replaceState(null,'',location.pathname);
  }
  // Public games. The list is only fetched while somebody is looking at it.
  const games=$('public-games'),gamesNews=$('public-news');
  let nextLook=0,looks=0,listed='',order=[];
  async function browse(){
    clearTimeout(nextLook);
    if(state!=='meet')return;
    if(!document.hidden){
      const look=++looks;
      try{
        const reply=await fetch('/rooms',{signal:AbortSignal.timeout(7000)});
        const {rooms}=await reply.json();
        if(look!==looks||state!=='meet')return;
        offer(rooms);
      }catch{
        if(look!==looks||state!=='meet')return;
        gamesNews.textContent='Could not load the list. Trying again…';
      }
    }
    clearTimeout(nextLook);
    nextLook=setTimeout(browse,looks<100?4000:20000);
  }
  function offer(rooms){
    // A game keeps its place while the list is up. Nothing slides away from
    // under the mouse.
    const place=r=>{const i=order.indexOf(r.code);return i<0?order.length:i};
    rooms=rooms.filter(r=>linkable.test(r.code)&&(r.v||'')===build&&modes[r.mode]&&locations[r.site]).sort((a,b)=>place(a)-place(b));
    order=rooms.map(r=>r.code);
    gamesNews.textContent=rooms.length?'':'Nobody has a public game open right now. Start one and it shows up here.';
    const text=JSON.stringify(rooms);
    if(text===listed)return;
    listed=text;
    const kept=games.contains(document.activeElement)?document.activeElement.dataset.code:'';
    games.replaceChildren(...rooms.map(r=>{
      const row=document.createElement('li'),b=document.createElement('button'),full=r.count>=r.room;
      const cell=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
      b.type='button';b.dataset.code=r.code;b.disabled=full;
      b.append(cell('b',r.lead),cell('span',r.count+' / '+r.room),
        cell('small',[modes[r.mode].label,locations[r.site].name,r.night?'Night':'Day'].join('  /  ')),
        cell('em',full?'FULL':r.active?'IN MATCH':'JOIN'));
      b.onclick=()=>{if(free())enterCode(r.code,true)};
      row.append(b);
      return row;
    }));
    if(kept)games.querySelector('[data-code="'+kept+'"]')?.focus();
  }
  function busy(on){
    $('code-go').disabled=$('host').disabled=$('host-public').disabled=on;
    games.classList.toggle('busy',on);
  }
  // Waiting for one match to end doesn't stop you from choosing another game.
  function free(){
    if(socket&&queued){const old=socket;socket=null;old.close()}
    return !socket;
  }
  function host(shared){
    if(!free())return;
    room=newRoom();joined=queued=picked=false;publicly=shared;codeField.value='';open('new');
  }
  // The screen before the lobby: type a code, pick a public game or start one.
  function meet(message=ask,wrong=false){
    clearTimeout(again);
    show('meet');menu();
    meetNews.textContent=message;meetNews.classList.toggle('wrong',wrong);
    busy(false);browse();
    queued=false;
    if(!wrong)codeField.value='';
    codeField.focus();if(wrong)codeField.select();
  }
  function enterCode(text,chosen=false){
    const code=tidy(text);
    codeField.value=code;
    if(!linkable.test(code))
      return meet(code.length===5?'Codes never use A, E, I, O, U, L, 0 or 1. Check it with your friend.':'A code has five letters and numbers.',true);
    room=code;joined=queued=publicly=false;picked=chosen;open('join');
  }
  // Every way the server can turn a page away, and a dropped connection.
  function refused(e){
    const {code}=e,was=room;
    if(!online)return disconnect(code===4001||code===4003?e.reason:'Connection lost. Check your connection and retry.');
    if(code===4009){socket=null;room=newRoom();return open('new')}
    // The site was updated while this page was open. The new one goes straight
    // back to the same code. Once is enough: a cache may still hold the old one.
    if(code===4010){
      let tried='';
      try{tried=sessionStorage.getItem('renewed');sessionStorage.setItem('renewed',build)}catch{tried=build}
      if(tried!==build){history.replaceState(null,'','#'+was);return location.reload()}
    }
    if(joined&&code<4010&&code!==4004&&code!==4003){
      // Back into the same lobby without anybody having to do anything.
      if(code===4000)return disconnect('You rejoined from somewhere else.');
      disconnect(code===4001?'The match is still going. You will be back in when it ends.':'Connection lost. Reconnecting…');
      if(code===4001||drops++<6)again=setTimeout(()=>open('back'),code===4001?4000:900*drops);
      else roster('Connection lost. Check your connection and retry.');
      return;
    }
    socket=null;id=-1;names=[];clearSession();
    codeField.value=was;
    if(code===4001){
      if(!queued)meet(was+' is in the middle of a match. You will join when it ends.');
      codeField.value=was;queued=true;
      again=setTimeout(()=>{if(state==='meet'&&!socket){room=was;open('join')}},4000);
      return;
    }
    room='';
    meet(code===4010?'The game was updated. Refresh this page to join '+was+'.':code===4011?'Everyone in '+was+' still has the old version open. Ask them to refresh the page.':
      code===4004&&picked?'That game has just closed. Pick another one.':code===4004?'No game has the code '+was+'. Check it with your friend.':code===4003?was+': '+(e.reason||'That game is full.'):
      'Could not reach the server. Check your connection and try again.',true);
  }
  function readRules(m){
    rules={mode:m.mode||0,site:m.site||0,bots:m.bots!==false,area:m.area||0,open:!!m.open};
    if(!online)return;
    publicly=rules.open;
    try{sessionStorage.setItem('public',publicly?'1':'')}catch{}
  }
  function open(as='back'){
    if(socket)return;
    clearTimeout(again);
    const ready={t:'time',night:!!afterDark.value,mode:selection.mode,site:selection.site,bots:selection.bots,area:0,open:publicly};
    const {primary,secondary}=selection;
    rules=ready;picks=[];backups=[];
    const endpoint=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/squad';
    const ws=socket=new WebSocket(endpoint+(online?'/'+room+'?as='+as+'&me='+page+'&v='+build:''),'trenches-v1');
    // Stay on the code until the server says it is a real one.
    if(online&&!joined){
      if(!queued){
        show('meet');
        meetNews.textContent=as==='new'?'Starting a game…':'Joining '+room+'…';meetNews.classList.remove('wrong');
        busy(true);
      }
    }else{show('lobby');roster('Connecting to the squad…')}
    ws.onopen=()=>{
      send(ready);
      // Tells a sleeping room, and the public list, that this page is still on.
      if(online){
        const here=()=>{if(socket===ws)send({t:'here'});else clearInterval(beat)},beat=setInterval(here,25000);
        here();
      }
      send({t:'kit',primary,secondary});
      const name=saved.get('callsign','');
      if(name)send({t:'name',name});
    };
    ws.onclose=e=>{
      if(socket===ws)refused(e);
    };
    ws.onmessage=e=>{
      if(socket!==ws)return;
      if(round&&document.hidden)tickHiddenMatch();
      const m=JSON.parse(e.data);
      if(m.t==='roster'){
        if(!joined){
          joined=true;
          if(online){
            history.replaceState(null,'','#'+room);
            try{sessionStorage.setItem('room',room)}catch{}
          }
          show('lobby');
        }
        drops=0;
        id=m.id;names=m.names;waiting=false;night=m.night;invite.value=online?location.origin+'/#'+room:m.invite;
        picks=m.picks||[];backups=m.backups||[];readRules(m);
        if(round){
          if(!id)for(const a of allies)if(a.human&&!names[a.i+1])replaceWithBot(a);
          if(lan.watching)playNotice();
        }else roster();
      }else if(m.t==='start'){
        waiting=false;round=m.round;clearNetwork();
        picks=m.picks||[];backups=m.backups||[];readRules(m);
        for(const a of allies)a.human=!!names[a.i+1];
        // A room can alternate between forced night and daylight across
        // rematches. Keep the time on the solo briefing independent.
        soloLight??=afterDark.value;
        setDeployment(m.night);showTime();_seed=m.seed;
        startRound();
        startNetwork();
        syncHiddenClock();
        if(mode===RESCUE)showNote((online?'ONLINE':'LAN')+'  /  FRIENDLY FIRE ON',2.7);
      }else if(m.t==='closed'){
        clearSession();show('lobby');
      }else if(round&&round===m.round){
        if(m.t==='input'&&!id)receiveInput(m.from,m.data);
        if(m.t==='world'&&id)receiveWorld(m);
        if(m.t==='end'&&id)finish(isVersus()?battle.winner===id:m.won,m.why);
      }
    };
  }
  // The lobby may have lost focus before the start packet arrived.
  // In that case there is no new visibility event to start the timer.
  function syncHiddenClock(){
    clearInterval(awayTimer);
    if(!round||!document.hidden)return;
    if(state==='playing')show('paused');
    awayTimer=setInterval(tickHiddenMatch,100);
  }
  function install(){
    join.hidden=!/^https?:$/.test(location.protocol);
    join.onclick=()=>{if(!online)return open();looks=0;order=[];meet()};
    $('host').onclick=()=>host(false);
    $('host-public').onclick=()=>host(true);
    document.addEventListener('visibilitychange',()=>{
      syncHiddenClock();
      if(!document.hidden)browse();
    });
    $('meet-back').onclick=()=>disconnect();
    $('code-form').onsubmit=e=>{e.preventDefault();if(free())enterCode(codeField.value)};
    codeField.oninput=()=>{
      clearTimeout(again);queued=false;
      const code=tidy(codeField.value).slice(0,5);
      if(codeField.value!==code)codeField.value=code;
      if(meetNews.classList.contains('wrong')){meetNews.textContent=ask;meetNews.classList.remove('wrong')}
      if(code.length===5&&free())enterCode(code);
    };
    time.onclick=()=>send({t:'time',night:!night});
    deploymentPanel.connect((config)=>{if(id===0&&!round)send({t:'time',...config})},
      (primary,secondary)=>{
        if(!connected()||round&&!personalKit(mode))return;
        // Update the next-life choice immediately for the local player.
        // Existing guns and magazines live on the operator until respawn.
        if(round){picks[id]=primary;backups[id]=secondary}
        send({t:'kit',primary,secondary,round:round||undefined});
      });
    invite.onclick=()=>invite.select();
    for(const [button,label,text] of [[copy,'COPY LINK',()=>invite.value],[copyCode,'COPY CODE',()=>room]])button.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(text());
        button.textContent='COPIED';
      }catch{
        getSelection().selectAllChildren($('room-code'));button.textContent='CTRL + C';
      }
      setTimeout(()=>button.textContent=label,2200);
    };
    $('lan-leave').onclick=()=>disconnect();
    call.onchange=()=>{
      const name=call.value.trim().slice(0,16);
      if(name){saved.set('callsign',name);send({t:'name',name})}
      call.value=names[id]||'';
    };
    call.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();call.blur()}};
    $('again').onclick=()=>go.click();
    go.onclick=()=>{
      if(!socket)return open();
      if(id!==0||waiting)return;
      call.blur();
      waiting=go.disabled=true;send({t:'start',night});
    };
    window.addEventListener('pagehide',()=>{clearTimeout(again);socket?.close()});
    // Opening another invite in the same tab only changes the hash.
    window.addEventListener('hashchange',()=>{
      const code=online&&linked();
      if(!code||code===room)return;
      const old=socket;
      socket=null;id=-1;names=[];clearSession();old?.close();
      enterCode(code);
    });
    document.addEventListener('pointerlockchange',()=>{
      if(round&&locked&&needsClick)awaitCapture();
    });
    if(online){
      $('deploy').firstElementChild.textContent='SOLO';
      let last='';
      try{last=sessionStorage.getItem('room')}catch{}
      const code=linked();
      // Refreshing the page keeps your place, even in a lobby of one.
      if(code&&code===last){room=code;joined=true;try{publicly=!!sessionStorage.getItem('public')}catch{}open('back')}
      else if(code)enterCode(code);
      else if(launchParam('squad'))meet('That invite link is from an older version. Ask your friend for the new code.',true);
    }
  }
  function awaitCapture(){
    if(!needsClick)return false;
    needsClick=false;
    playNotice();
    return true;
  }
  function end(won,why){
    if(!id){
      publish(true);
      send({t:'end',won,why,round});
    }
    clearSession();menu();
  }
  function screen(next){
    if(!round)return;
    if(next==='playing'){
      needsClick=!locked;
      playNotice();
    }
    if(next==='paused')$('pausebrief').textContent='The match continues. You can still take damage.';
  }
  function status(){
    if(!round)return;
    if(isVersus())return;
    $('team-health').textContent=names.map((name,i)=>{
      if(!name)return '';
      const a=person(i);
      return name+(i===id?' (YOU)':'')+'  /  '+(a.hp?a.hp+' HP':'DOWN');
    }).filter(Boolean).join('     ·     ')+'\nFRIENDLY FIRE ON';
  }
  // Use the animated head for both visibility and placement so the label
  // follows crouches, footfalls and changes of elevation.
  const projected=new THREE.Vector3(),tags=Array.from({length:5},()=>{
    const tag=document.createElement('span');tag.hidden=true;
    $('friend-tags').append(tag);return tag;
  });
  function locateFriend(a){
    if(a===player||a===observer||!a.hp||!a.active||!a.model.root.visible)return false;
    a.model.head.localToWorld(projected.set(0,.12,-.07));
    const eye=camera.position;
    if(plan.shot(eye.x,eye.y,eye.z,projected.x-eye.x,projected.y-eye.y,projected.z-eye.z,1,true)<1)return false;
    projected.y+=.19;
    projected.project(camera);
    if(projected.z<0||projected.z>1)return false;
    // Follow the wide lens applied in the final bodycam pass.
    lensPoint(projected);
    return Math.abs(projected.x)<1&&Math.abs(projected.y)<1;
  }
  function markFriends(){
    const visible=!isVersus()&&!evacuation&&(downTime<0||lan.watching),w=innerWidth,h=innerHeight;
    for(let i=0;i<5;i++){
      const tag=tags[i],show=visible&&!!names[i]&&locateFriend(person(i));
      if(tag.hidden===show)tag.hidden=!show;
      if(!show)continue;
      if(tag.textContent!==names[i])tag.textContent=names[i];
      const x=Math.round((.5+projected.x*.5)*w),y=Math.round((.5-projected.y*.5)*h);
      tag.style.transform='translate3d('+x+'px,'+(y-6)+'px,0) translate(-50%,-100%)';
    }
  }
  /*@@include(replication.js)*/
  /*@@include(takeover.js)*/
  return {install,disconnect,connected,screen,end,status,markFriends,publish,clientStep,downStep,shot,strike,smash,flushBirds,shell,sniped,oil,awaitCapture,
    slot,doAction,struck,cue,ascend,replaceWithBot,spectate,hitMessage,poseTick,resetWatch,
    spawnAt,flush(){events.length=0},participant:i=>round?person(i):squad[i],
    callsign:i=>round&&names[i]||(!round&&!i?'You':botName(i)),
    isHuman:i=>round?!!names[i]:i===0,
    kit:i=>round?picks[i]||0:!i?selection.primary:0,
    secondary:i=>round?backups[i]||0:!i?selection.secondary:0,
    get rules(){return round?rules:selection},
    get live(){return !!round},get guest(){return !!round&&id>0},
    get watching(){return downTime>=fallLength&&!!observer?.hp&&observer.active},
    observing(a){return a===observer&&lan.watching},
    get seat(){return id},online
  };
})();
