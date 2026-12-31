// One selection screen for solo and shared operations. The host owns the
// room settings. Choosing a rifle never changes someone else's kit.
const deploymentPanel=(()=>{
  const T=THREE,modeButtons=document.querySelectorAll('#mode-list button');
  const mapButtons=document.querySelectorAll('#theatre button'),pad=$('spin-pad');
  const modeSelect=$('lan-mode'),mapSelect=$('lan-site'),fillSelect=$('lan-bots'),areaSelect=$('lan-area'),openSelect=$('lan-open');
  const readyButton=$('kit-open'),online=document.documentElement.hasAttribute('data-online');
  const book=$('field-help').innerHTML,cards=[],previews=[],finishes=new Map();
  const slots=document.querySelectorAll('#kit-slots button');
  const kitName=(n,main,backup)=>primaries[main].name+'  /  '+backupsList[backupFor(n,backup)].name;
  // Cases have a card, but no slot in the weapon or engraving tables.
  const rack=[...primaries,...backupsList,...knives],caseId=ladder.length,edges=caseId+1,shelf=n=>n>=edges?2:+(n>=primaries.length);
  const starts=[0,primaries.length,edges],shelves=[primaries,backupsList,knives];
  let main=0,backup=0,roomBackup=0,pocket=0;
  let source='title',picked=0,roomKit=0,roomRules={},sendRules,sendKit,available=false;
  let studio,plate,sheet,cam,turntable,angle=0,lift=0,zoom=1,focus=1,dx=0,dy=0,held=false,t=0;
  const extent=new T.Vector2();
  const pressed=(el,active)=>el.setAttribute('aria-pressed',active);
  const issuedName=n=>n===DUEL?'New weapon each round':n===BOWS?BOW.title:n===GUN_RUN?'Weapon ladder':'';
  function backdrop(id,site){
    const page=$(id);
    page.classList.toggle('forest',site===ASHLINE);
    page.classList.toggle('coast',site===COAST);
    page.classList.toggle('metro',site===METRO);
    page.classList.toggle('rig',site===RIG);
    page.classList.toggle('pass',site===PASS);
  }
  const difficulty=[$('duel-difficulty'),$('pause-difficulty')];
  function showDifficulty(){
    const skill=duelSkills[selection.difficulty];
    for(const select of difficulty){
      select.value=skill.id;
      select.parentElement.style.setProperty('--rating',100*(selection.difficulty+1)/duelSkills.length+'%');
    }
    $('difficulty-note').textContent=skill.hint;
    $('duel-control').title=skill.hint;
  }
  for(const select of difficulty){
    for(const skill of duelSkills)select.add(new Option(skill.name,skill.id));
    // Typing "Super Hard" includes the pause key. Keep single P and Q
    // shortcuts available outside the select's type-ahead window.
    let lastLetter=-Infinity;
    select.onkeydown=e=>{
      if(e.key.length!==1||/^[pq]$/i.test(e.key)&&e.timeStamp-lastLetter>1000)return;
      lastLetter=e.timeStamp;e.stopPropagation();
    };
    select.onchange=()=>{
      const paused=state==='paused'&&mode===DUEL&&!lan.live;
      if(select.selectedIndex<0||!(paused||state==='title'&&selection.mode===DUEL))return;
      selection.difficulty=select.selectedIndex;
      if(paused)battle.tuneDuel();
      saveSelection();showDifficulty();
    };
  }
  function title(){
    const n=selection.mode,m=modes[n],place=locations[selection.site],fixed=issuedMode(n);
    $('coordinates').textContent=place.coords;
    backdrop('title',selection.site);
    $('mission-brief').textContent=m.brief;
    for(const b of modeButtons)pressed(b,+b.dataset.mode===n);
    for(const b of mapButtons){
      const i=+b.dataset.site;
      pressed(b,i===selection.site);
      const next=modeForSite(n,i);
      b.title=locations[i].region+(n===next?'':' / '+modes[next].label);
    }
    $('primary-name').textContent=issuedName(n)||kitName(n,selection.primary,selection.secondary);
    readyButton.disabled=!available||fixed;
    readyButton.hidden=n===DUEL;
    $('duel-control').hidden=n!==DUEL;
    if(n===DUEL)showDifficulty();
    readyButton.title=n===DUEL?'Everyone gets the same weapon':n===BOWS?'Everyone gets the same bow':fixed?ladder.map(s=>s.name).join(' → '):'Choose your primary, sidearm and knife';
    $('day').disabled=nightOnly(n);
    $('join-lan').lastChild.nodeValue=online?'MULTIPLAYER':versusMode(n)?'LAN MATCH':'LAN CO-OP';
    showTime();
  }
  // Record the chosen light before the first reset, including a saved
  // game or a direct link into a night mission.
  let previousLight=nightOnly(selection.mode)?afterDark.value:null;
  if(previousLight!==null)afterDark.value=1;
  function select(n,site){
    const previous=selection.site;
    if(nightOnly(n)&&previousLight===null){previousLight=afterDark.value;setDeployment(true)}
    else if(!nightOnly(n)&&previousLight!==null){setDeployment(previousLight);previousLight=null}
    chooseOperation(n,site);
    saveSelection();title();
    if(available&&previous!==selection.site)arenas.prepare(selection.site);
  }
  // Solo players can continue with the same light, kit and rules. Use
  // the regular selector so the title and saved deployment stay in sync.
  const nextMap=$('next-map');
  function offerMap(){
    const pool=modes[mode].locations;
    nextMap.hidden=lan.connected()||pool.length<2||practice;
    nextMap.onclick=null;
    if(nextMap.hidden)return;
    const site=pool[(pool.indexOf(theatre)+1)%pool.length];
    nextMap.textContent='NEXT  /  '+locations[site].name.toUpperCase();
    nextMap.onclick=()=>{
      if(lan.connected()||state!=='over'&&state!=='won')return;
      select(mode,site);
      startRound();
    };
  }
  function help(n){
    const field=$('field-help');
    if(n===RESCUE){field.innerHTML=book;return}
    const versus=versusMode(n);
    const a=n===AMBUSH?'Exit through the rear after impact. Blue tape marks your team. Keep one player inside the green lights or the pilot will hold.':n===BOARDING?'Friendly fire is on. Hold E by a crew member to cut their ties. Hold Tab for directions.':versus?'Every other operator is a rival. Hold Tab for the standings.':
      'Friendly fire is on. Blue tape marks the team. Follow the arrow to the radio.';
    const b=n===DEAD_DROP?'The arrow tracks the last radio ping. Get close to pick up the case. Press K to change your next kit.':
      n===DUEL?'After 45 seconds an arrow points to the nearest rival. In solo play, set bot difficulty on the deployment screen or change it from Pause.':
      versus?'Respawn protection ends when you shoot.':
      'Press Space to take over a surviving bot after you fall.';
    field.replaceChildren(a,document.createElement('br'),modes[n].brief,document.createElement('br'),b);
  }
  function room(rules,id,index,secondary){
    roomRules={...rules};roomKit=index;roomBackup=secondary;
    backdrop('lobby',rules.site);
    const m=modes[rules.mode]||modes[0],versus=versusMode(rules.mode),fixed=issuedMode(rules.mode),duel=rules.mode===DUEL;
    modeSelect.value=rules.mode||0;
    mapSelect.value=rules.site||0;
    for(const option of mapSelect.options)option.disabled=!m.locations.includes(+option.value);
    fillSelect.value=+(rules.bots!==false);
    openSelect.value=+!!rules.open;
    modeSelect.disabled=fillSelect.disabled=openSelect.disabled=id!==0;
    $('open-row').hidden=!online;
    mapSelect.disabled=id!==0||m.locations.length===1;
    $('fill-row').hidden=!versus||duel;
    $('area-row').hidden=!duel;
    areaSelect.disabled=id!==0;
    if(duel){
      const list=sectionsOf(rules.site||0);
      areaSelect.replaceChildren(new Option('Surprise us',0),...list.map((at,i)=>new Option(sections[at].name,i+1)));
      areaSelect.value=list[rules.area-1]===undefined?0:rules.area;
    }
    $('room-kit').disabled=fixed||id<0;
    $('room-primary').textContent=issuedName(rules.mode)||kitName(rules.mode,index,secondary);
    $('lan-rule-line').textContent=versus?'FREE FOR ALL':'FRIENDLY FIRE ON';
    $('lan-brief').textContent=m.brief;
    $('lobby').querySelector('h1').textContent=versus?'RIVALS':'SQUAD';
  }
  function connect(change,equip){sendRules=change;sendKit=equip}
  function init(){
    available=true;
    if(selection.knife)rifle.wearKnife(selection.knife);
    if(nightOnly(selection.mode))select(selection.mode);else title();
  }
  function studioLight(x,y,z,color,power){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);studio.add(light);
  }
  function prepare(){
    studio=new T.Scene();
    cam=new T.PerspectiveCamera(29,1,20,8000);
    turntable=new T.Group();studio.add(turntable);
    studio.add(new T.HemisphereLight(0xdfe8f5,0x77736d,1.15));
    studioLight(-.42,.90,.62,0xfff1dc,3.5);
    studioLight(-.35,.55,-.80,0xa9c8f2,5.2);
    studioLight(.85,.10,.30,0xffdcc2,1.3);
    // Drawn at four samples a pixel, then laid over a dark backdrop with one
    // pool of light behind the gun.
    plate=new T.WebGLRenderTarget(4,4,{samples:4,type:T.HalfFloatType});
    sheet=new T.Scene();
    sheet.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,
      uniforms:{shot:{value:plate.texture},middle:{value:new T.Vector2()},aspect:{value:1}},
      vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 at;uniform sampler2D shot;uniform vec2 middle;uniform float aspect;
        void main(){
          vec4 gun=texture2D(shot,at);
          vec2 d=(at-middle)*vec2(aspect,1.);
          float pool=exp(-dot(d*vec2(1.,1.35),d*vec2(1.,1.35))*2.3),low=smoothstep(-.12,-.62,d.y);
          vec3 wall=mix(vec3(.0032,.0035,.0038),vec3(.115,.119,.121),pool)*(1.-.45*low);
          vec3 c=gun.rgb+wall*(1.-gun.a);
          c=c*(1.+.10*c)/(1.+.52*c);
          float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb+=grain*.011;
        }`})));
  }
  // MeshPhongMaterial.clone() drops shader hooks. Retain the manufacturer's
  // stamp, machining grain and edge wear, but light them independently of
  // the last room we stepped into. Reflected rectangular lamps give the
  // slide a moving break in its highlight as the model rotates.
  const studioMirror=`
    vec3 sampleMirror(vec3 r,float lod){
      vec2 p=r.xy/(.46+abs(r.z));
      vec2 key=abs(p-vec2(-.20,.62))-vec2(1.10,.16);
      vec2 strip=abs(p-vec2(.10,-.02))-vec2(1.6,.045);
      vec2 rim=abs(p-vec2(.72,.05))-vec2(.10,.62);
      float blur=.03+.09*lod;
      vec3 l=vec3(.030,.036,.044)+vec3(.20,.23,.26)*max(0.,r.y);
      l+=vec3(2.35,2.24,2.02)*(1.-smoothstep(-blur,blur,max(key.x,key.y)));
      l+=vec3(.50,.56,.62)*(1.-smoothstep(-blur,blur,max(strip.x,strip.y)));
      l+=vec3(.75,1.02,1.40)*(1.-smoothstep(-blur,blur,max(rim.x,rim.y)));
      return l;
    }
  `;
  function studioFinish(source){
    if(finishes.has(source))return finishes.get(source);
    const mat=source.clone();
    if(source.onBeforeCompile!==T.Material.prototype.onBeforeCompile){
      mat.customProgramCacheKey=()=> 'studio:'+source.customProgramCacheKey();
      mat.onBeforeCompile=(shader,renderer)=>{
        source.onBeforeCompile(shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace(mirroredLight,studioMirror);
        if(shader.uniforms.kitLight)shader.uniforms.kitLight={value:new T.Vector4(-.48,.74,.47,.76)};
        if(shader.uniforms.kitSky)shader.uniforms.kitSky={value:new T.Vector4(0,1,0,.9)};
      };
    }
    finishes.set(source,mat);
    return mat;
  }
  function makePreview(index){
    const hand=shelf(index)===1;
    const model=index===caseId?rifle.droneKit.preview():index>=edges?rifle.previewKnife(index-edges):hand?rifle.previewHandgun(index-primaries.length):rifle.preview(index);
    if(hand&&index!==caseId)model.getObjectByName('rounds').visible=false;
    // The normal maps, castings and baked occlusion are shared with the
    // equipped mesh. The material copies don't sample the field's shadow map.
    model.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=false;
      // In the hand, glass and lettering are drawn in a pass of their own.
      o.layers.set(0);
      o.material=studioFinish(o.material);
    });
    const bounds=new T.Box3().setFromObject(model,true);
    model.position.sub(bounds.getCenter(new T.Vector3()));
    model.userData.length=bounds.max.z-bounds.min.z;
    turntable.add(model);
    return model;
  }
  function inspect(n){
    picked=n;
    const row=shelf(n),gun=rack[n];
    if(row===2)pocket=n-edges;else if(row)backup=n-primaries.length;else main=n;
    for(const [i,b] of slots.entries()){
      pressed(b,row===i);
      b.querySelector('b').textContent=shelves[i][[main,backup,pocket][i]].name;
    }
    if(!studio)prepare();
    previews[n]??=makePreview(n);
    previews.forEach((object,j)=>object.visible=j===n);
    if(n!==caseId)rifle.showRelief(n-(n>=edges));
    cards.forEach((card,j)=>{card.hidden=card.disabled||row!==shelf(j);pressed(card,j===n)});
    $('kit-type').textContent=row===2||n===caseId?gun.type:gun.type+(gun===BOW||gun.type.startsWith('.')||gun.pellets?'':' mm')+',  '+gun.optic.toLowerCase();
    $('kit-title').textContent=gun.title.toUpperCase();
    $('kit-summary').textContent=gun.description;
    $('kit-stats').replaceChildren();
    // Bars come from the numbers the guns actually fire with.
    const rate=Math.round(60/gun.interval),steady=1/(1+.75*gun.precision),control=1/(1+.62*gun.impulse);
    const slash=KNIFE.cuts[0],thrust=KNIFE.cuts[3];
    for(const [key,value,level] of n===caseId?[['Cases per life',4],['Battery','50 s'],['Camera','Chase / FPV'],['View key','X']]:row===2?[
      ['Slash',slash.damage[0],slash.damage[0]/245],['Stab',thrust.damage[0],thrust.damage[0]/245],['Speed',Math.round(60/slash.next)+' /min',.62],['Mobility',Math.round(KNIFE.walk*100),(KNIFE.walk-.86)/.21],
      ['From behind','Always kills'],['Reach',thrust.reach.toFixed(1)+' m'],['Noise','Silent']
    ]:gun===BOW?[
      ['Damage',gun.damage,gun.damage/245],['Full draw',gun.pull+' s'],['Next arrow',gun.interval+' s'],
      ['Speed',gun.velocity+' m/s'],['Pins','15 / 30 / 45 m'],['Quiver',gun.capacity+' arrows']
    ]:[
      ['Damage',gun.pellets?gun.damage+' × '+gun.pellets:gun.damage,gun.damage*(gun.pellets||1)/245],
      ['Fire rate',rate+' rpm',rate/900],
      ['Accuracy',Math.round(steady*100),steady],
      ['Control',Math.round(control*100),control],
      ['Mobility',Math.round(gun.walk*100),(gun.walk-.86)/.21],
      ['Shoots through',gun.pierce>.32?'Inside walls':'Doors, furniture'],
      ['Action',gun.bolt?'Bolt action':gun.tube?'Pump action':gun.auto?'Auto / semi':'Semi-auto'],
      [gun.tube?'Shells':'Rounds',gun.capacity+' + '+gun.spares*gun.capacity]
    ]){
      const k=document.createElement('dt'),v=document.createElement('dd');
      k.textContent=key;v.textContent=value;
      if(level!==undefined){v.className='gauge';v.style.setProperty('--level',clamp(level,.04,1))}
      $('kit-stats').append(k,v);
    }
    angle=n===caseId?1:gun===BOW?-.48:-.16;lift=n===caseId?.41:.085;dx=dy=t=0;zoom=focus=1;
  }
  const duringMatch=()=>source==='paused'||source==='playing';
  function pause(){
    $('pause-duel').hidden=mode!==DUEL||lan.live;
    if(!$('pause-duel').hidden)showDifficulty();
    $('match-kit').hidden=!personalKit(mode);
    if(!personalKit(mode))return;
    const seat=Math.max(0,lan.seat);
    $('match-primary').textContent=kitName(mode,lan.kit(seat),lan.secondary(seat));
  }
  function matchKit(){
    if(personalKit(mode)&&(state==='playing'||state==='paused')&&!$('resume').disabled)open();
  }
  function open(){
    source=state;held=false;
    const live=duringMatch(),room=source==='lobby',seat=Math.max(0,lan.seat);
    const n=live?mode:room?roomRules.mode:selection.mode;
    const primary=live?lan.kit(seat):room?roomKit:selection.primary;
    const secondary=live?lan.secondary(seat):room?roomBackup:selection.secondary;
    $('locker').classList.toggle('next-kit',live);
    $('kit-use').textContent=live?'QUEUE KIT':'EQUIP';
    $('kit-hint').textContent=live?'Changes apply on your next spawn':'Drag to rotate, scroll to zoom';
    shelves[1]=n===ALONE?sidearms:backupsList;
    cards[caseId].disabled=n===ALONE;
    backup=backupFor(n,secondary);pocket=selection.knife;
    inspect(primary);
    show('locker');draw(0);
  }
  function release(){
    // The multisampled half-float preview alone can take over 100 MB at
    // 1080p. Retain the turntable and release its targets during combat.
    held=false;
    if(plate?.width>4)plate.setSize(4,4);
  }
  function close(){
    if(state!=='locker')return;
    // The turntable uses its own render target. Keep the last game
    // frame behind Pause, even if the player cancels the edit.
    renderer.setRenderTarget(null);renderer.setClearColor(0x060606,1);renderer.clear();
    if(source==='paused')renderer.render(display,screenCam);
    show(source);
  }
  function equip(){
    if(state!=='locker')return;
    const live=duringMatch(),room=source==='lobby';
    if(!room||!issuedMode(roomRules.mode)){
      selection.primary=main;
      if(live||room||selection.mode!==ALONE||selection.secondary!==CASES||backup)selection.secondary=backup;
      if(selection.knife!==pocket&&!live)rifle.wearKnife(pocket);
      selection.knife=pocket;
      saveSelection();title();
      if(room||live&&lan.live)sendKit(main,backup);
      if(source==='playing')showNote('NEXT SPAWN  /  '+kitName(mode,main,backup),2);
    }
    close();
  }
  function slot(i){inspect(starts[i]+[main,backup,pocket][i])}
  function cycle(offset){
    const row=shelf(picked),start=starts[row],count=shelves[row].length;
    inspect(start+(picked-start+offset+count)%count);
  }
  // On the turntable it opens, rests, and folds away again.
  function twirl(model){
    const u=t%5.6,go=(a,b)=>smoothStep(u,a,b);
    const a=1-go(3.35,3.56)+go(4.55,4.78),b=1-go(3.1,3.38)+go(4.72,5);
    const since=u<3.1?u+.6:u<4.72?u-3.38:u-5;
    model.userData.pose(a,b,since>0?.9*Math.exp(-3.4*since)*Math.sin(17*since):0);
  }
  function draw(dt){
    const w=innerWidth,h=innerHeight,tall=w/h<.97;
    renderer.getDrawingBufferSize(extent);
    if(plate.width!==extent.x||plate.height!==extent.y)plate.setSize(extent.x,extent.y);
    t+=dt;
    if(!held){
      angle+=dx*dt;lift=clamp(lift+dy*dt,-1.27,1.27);
      dx*=Math.exp(-7*dt);dy*=Math.exp(-7*dt);
    }
    zoom=damp(zoom,focus,13,dt);
    turntable.rotation.set(lift,Math.PI*.5+angle+.034*Math.sin(t*.64),-.095,'XYZ');
    if(picked>=edges)twirl(previews[picked]);
    const span=previews[picked].userData.length;
    const width=picked>=primaries.length?(tall?.77:.47):(tall?.84:.55);
    const units=picked===BOW_SLOT?Math.max(tall?2530:1200,span/(width*w/h)):span/Math.max(.01,Math.min(width*w/h,tall?.64:picked>=primaries.length?1.18:1.57));
    cam.position.z=units/(2*Math.tan(cam.fov*Math.PI/360)*zoom);
    cam.setViewOffset(w,h,tall?0:-w*.167,tall?h*(picked===BOW_SLOT?.29:.18):0,w,h);
    renderer.info.reset();
    renderer.setClearColor(0,0);
    renderer.setRenderTarget(plate);renderer.clear();renderer.render(studio,cam);
    const {uniforms}=sheet.children[0].material;
    uniforms.middle.value.set(tall?.5:.667,tall?.68:.5);uniforms.aspect.value=w/h;
    renderer.setClearColor(0x060606,1);
    renderer.setRenderTarget(null);renderer.clear();renderer.render(sheet,cam);
  }
  modes.forEach((item,i)=>modeSelect.add(new Option(item.label,i)));
  locations.forEach((item,i)=>mapSelect.add(new Option(item.name,i)));
  modeSelect.onchange=()=>{
    const n=+modeSelect.value;
    const site=roomRules.mode===RESCUE||!modes[n].locations.includes(+mapSelect.value)?modes[n].locations[0]:+mapSelect.value;
    sendRules({mode:n,site,bots:!!+fillSelect.value,area:0});
  };
  mapSelect.onchange=()=>sendRules({site:+mapSelect.value,area:0});
  areaSelect.onchange=()=>sendRules({area:+areaSelect.value});
  fillSelect.onchange=()=>sendRules({bots:!!+fillSelect.value});
  openSelect.onchange=()=>sendRules({open:!!+openSelect.value});
  for(const b of modeButtons)b.onclick=()=>select(+b.dataset.mode,selection.mode===RESCUE?undefined:selection.site);
  for(const b of mapButtons)b.onclick=()=>{
    const site=+b.dataset.site;
    select(modeForSite(selection.mode,site),site);
  };
  for(const [i,b] of slots.entries())b.onclick=()=>slot(i);
  for(const [i,gun] of rack.entries()){
    const card=document.createElement('button');
    const label=document.createElement('b'),load=document.createElement('small');
    label.textContent=gun.name;load.textContent=i<edges?gun.type.replace(/ × \d+$/,' mm'):gun.type.split(',')[0];
    card.append(label,load);card.title=gun.title;card.onclick=()=>inspect(i);card.dataset[['primary','secondary','knife'][shelf(i)]]=i-starts[shelf(i)];
    cards.push(card);$('kit-cards').append(card);
  }
  readyButton.onclick=$('room-kit').onclick=open;
  $('match-kit').onclick=matchKit;
  $('kit-back').onclick=close;$('kit-use').onclick=equip;
  pad.onpointerdown=e=>{
    held=true;dx=dy=0;pad.setPointerCapture(e.pointerId);
  };
  pad.onlostpointercapture=()=>{held=false};
  pad.onpointermove=e=>{
    if(!held)return;
    angle+=e.movementX*.009;lift=clamp(lift+e.movementY*.008,-1.27,1.27);
    dx=clamp(e.movementX*.27,-3,3);dy=clamp(e.movementY*.24,-2,2);
  };
  pad.onwheel=e=>{e.preventDefault();focus=clamp(focus*Math.exp(-e.deltaY*.0013),.69,2.25)};
  pad.ondblclick=()=>inspect(picked);
  title();
  return {init,room,connect,help,pause,matchKit,release,close,equip,cycle,slot,draw,offerMap};
})();
