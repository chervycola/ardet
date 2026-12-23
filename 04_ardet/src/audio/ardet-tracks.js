// ═══════════════════════════════════════════════════════════════════
// ARDET AUDIO v2 — треки по очереди, значок музыки (опись эфира), коллекция. Без кроссфейдов.
// Правила (канон автора):
//  · трек НИКОГДА не обрывается сменой локации — доигрывает до конца,
//    затем начинается трек текущей локации;
//  · посещение локации ОТКРЫВАЕТ её трек в коллекции (навсегда,
//    localStorage) — открытый можно включить с радио из любого места;
//  · выбор на радио — явное действие: включается сразу; по окончании
//    радио возвращается в эфир локации;
//  · пока файла трека нет — тихая процедурная заглушка (90 с и «конец»);
//  · тишина по расписанию (слово автора 3.12; разбор KRZ: «большую часть игры музыки нет»):
//    между треками эфир молчит от полутора до трёх с половиной минут — слышен мир;
//    в доме и изнанке новый трек не начинается: тот, что играл, доигрывает (правило первое),
//    дальше тишина; вышел — эфир возвращается не сразу, через полминуты;
//    выбор на радио и трек, открытый событием (брейнрот), — сразу, без паузы.
// Файлы: assets/music/<id>.mp3 · Подключение:
//   script src=../shared/ardet-audio.js (тег — в шаблоне страницы)
//   ArdetAudio.unlock()        — в первом жесте (заставка)
//   ArdetAudio.playOnce('title') — трек заставки (после него — эфир)
//   ArdetAudio.setLocation(id) — локация сменилась (не обрывает)
//   ArdetAudio.setQuiet(bool)  — дом, изнанка, сцена: эфир новых треков не начинает
//   ArdetAudio.open(id)        — событие открыло трек (брейнрот): следующим
//   ArdetAudio.has(id)         — трек уже в коллекции (найден)
//   ArdetAudio.seam(kind) / seamEnd() — шов между зонами в объёме (proto3d/seam.js): эфир между станциями,
//                                играющий трек тянется, как плёнка; seamEnd — эфир сходит, трек выправляется (не обрывается)
//   ArdetFS.enter()            — на весь экран
// В объёме (window.ARDET_3D) эфир — по кольцам эпох: в описи — заставка, городок, девять колец, край, брейнрот;
// кольцо, где странник впервые, открывает свой трек (proto3d/shell.js seamSound). Зоны старой игры — в её описи.
// ═══════════════════════════════════════════════════════════════════
(function(){
  const TRACKS = {
    title:       { file:'title.mp3',       name:'заставка',   hz:55,  fifth:true,  noise:0.05 },
    townlet:     { file:'townlet.mp3',     name:'городок',    hz:65.4,fifth:true,  noise:0.04 },
    bridge:      { file:'bridge.mp3',      name:'за мостом',  hz:73.4,fifth:false, noise:0.07 },
    edge:        { file:'edge.mp3',        name:'край',       hz:49,  fifth:false, noise:0.12 },
    axial_south: { file:'axial_south.mp3', name:'осевое · юг',hz:82.4,fifth:true,  noise:0.06 },
    // зоны старой игры (ardet.fun)
    settlement:  { file:'settlement.mp3',  name:'поселение',  hz:65.4,fifth:true,  noise:0.04 },
    street:      { file:'street.mp3',      name:'улица',      hz:60,  fifth:true,  noise:0.05 },
    highway:     { file:'highway.mp3',     name:'трасса',     hz:48,  fifth:false, noise:0.08 },
    forest:      { file:'forest.mp3',      name:'лес',        hz:42,  fifth:true,  noise:0.06 },
    toxic:       { file:'toxic.mp3',       name:'зона',       hz:70,  fifth:false, noise:0.10 },
    quarter:     { file:'quarter.mp3',     name:'квартал',    hz:38,  fifth:false, noise:0.07 },
    // открывается падением в брейнрот (не локацией)
    brainrot:    { file:'brainrot.mp3',    name:'брейнрот',   hz:41.2,fifth:false, noise:0.16 },
    // кольца эпох — игра в объёме (имена — EPOCHS из content/world_weave.js); пока файла нет — свой гул:
    // интервал над басом (iv) от чистой квинты к тритону и полутону, шума больше к нашему времени
    axial:        { file:'axial.mp3',        name:'три огня',       hz:55,  fifth:true,  noise:0.03 },
    porticoes:    { file:'porticoes.mp3',    name:'портики и сады', hz:61.7,fifth:false, iv:4/3,   noise:0.03 },
    lightgarden:  { file:'lightgarden.mp3',  name:'свет и сад',     hz:49,  fifth:true,  noise:0.02 },
    twohearths:   { file:'twohearths.mp3',   name:'два очага',      hz:58.3,fifth:false, iv:6/5,   noise:0.04 },
    enlightenment:{ file:'enlightenment.mp3',name:'мелкий шрифт',   hz:65.4,fifth:false, iv:5/4,   noise:0.03 },
    steamshadows: { file:'steamshadows.mp3', name:'пар и тени',     hz:43.7,fifth:false, iv:45/32, noise:0.08 },
    catastrophes: { file:'catastrophes.mp3', name:'век катастроф',  hz:38.9,fifth:false, iv:16/15, noise:0.10 },
    neon:         { file:'neon.mp3',         name:'неон',           hz:73.4,fifth:true,  noise:0.06 },
    now:          { file:'now.mp3',          name:'сейчас',         hz:46.2,fifth:false, iv:9/8,   noise:0.12 },
  };
  // опись эфира — по порядку; в объёме своя (кольца), в прежней игре — как была
  const ORDER_2D=['title','townlet','bridge','edge','axial_south','settlement','street','highway','forest','toxic','quarter','brainrot'];
  const ORDER_3D=['title','townlet','axial','porticoes','lightgarden','twohearths','enlightenment','steamshadows','catastrophes','neon','now','edge','brainrot'];
  const order=()=>window.ARDET_3D?ORDER_3D:ORDER_2D;
  const VOL=0.5;                 // мастер; треки авторские — не душим
  const DRONE_LEN=90;            // сек «длительности» заглушки
  const DRONE_GAIN=0.1;          // заглушка — тихая: не громче звуков мира (было 0,28)
  const PAUSE_MIN=90, PAUSE_MAX=210;   // сек тишины между треками эфира
  const QUIET_TAIL=30;           // сек: вышел из дома или из-под земли — эфир возвращается не сразу
  const LS_KEY='ardet_tracks_unlocked';

  let ctx=null, master=null, unlocked=false, volMul=1;   // volMul — «звук мира» из формы 0
  // ползунок «музыка» в меню ♫ (слово автора 23.11): 0…1,5 от задуманного, помнится в браузере
  const MUS_KEY='ardet_vol_music';
  let musMul=1;
  try{ const v=parseFloat(localStorage.getItem(MUS_KEY)); if(isFinite(v)) musMul=Math.max(0,Math.min(1.5,v)); }catch(e){}
  const gainNow=()=>VOL*volMul*musMul;
  let current=null;              // {id, stop(), isDrone}
  let loadingId=null;            // трек в декодировании — эфир ждёт
  let locationId=null;           // эфир: чей трек играть следующим
  let radioPick=null;            // выбранный на радио (one-shot)
  const buffers={};
  let collection=new Set(['title']);
  try{ JSON.parse(localStorage.getItem(LS_KEY)||'[]').forEach(t=>collection.add(t)); }catch(e){}

  function saveCol(){ try{ localStorage.setItem(LS_KEY, JSON.stringify([...collection])); }catch(e){} }
  function ensureCtx(){
    if(ctx) return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    ctx=new AC();
    master=ctx.createGain(); master.gain.value=gainNow(); master.connect(ctx.destination);
  }

  // музыка может лежать по-разному относительно страницы — пробуем базы
  const BASES=[ (window.ARDET_MUSIC_BASE||null), 'assets/music/', '../assets/music/', '../../assets/music/' ].filter(Boolean);
  let baseFound=null;
  async function loadBuffer(id){
    if(buffers[id]!==undefined) return buffers[id];
    for(const b of (baseFound?[baseFound]:BASES)){
      try{
        const r=await fetch(b+TRACKS[id].file);
        if(!r.ok) continue;
        buffers[id]=await ctx.decodeAudioData(await r.arrayBuffer());
        baseFound=b;
        return buffers[id];
      }catch(e){}
    }
    buffers[id]=null; return null;
  }

  // ── заглушка: конечный гул (пока нет файла) ──
  function makeDrone(cfg,onended){
    const g=ctx.createGain(); g.gain.value=0;
    g.gain.linearRampToValueAtTime(DRONE_GAIN,ctx.currentTime+3);
    const nodes=[], oscs=[];
    const voice=(f,det,lv,type)=>{ const o=ctx.createOscillator(); o.type=type||'triangle';
      o.frequency.value=f; o.detune.value=det;
      const og=ctx.createGain(); og.gain.value=lv; o.connect(og); og.connect(g);
      o.start(); nodes.push(o); oscs.push({o,det}); };
    voice(cfg.hz,-6,0.3); voice(cfg.hz,7,0.3); voice(cfg.hz*2,-3,0.1,'sine');
    if(cfg.fifth) voice(cfg.hz*1.5,4,0.14,'sine');
    else if(cfg.iv) voice(cfg.hz*cfg.iv,4,0.12,'sine');
    if(cfg.noise>0){
      const len=ctx.sampleRate*2, nb=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=nb.getChannelData(0);
      for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
      const src=ctx.createBufferSource(); src.buffer=nb; src.loop=true;
      const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=320;
      const ng=ctx.createGain(); ng.gain.value=cfg.noise;
      src.connect(f); f.connect(ng); ng.connect(g); src.start(); nodes.push(src);
    }
    g.connect(master);
    const endT=setTimeout(()=>{ // «трек кончился»
      g.gain.linearRampToValueAtTime(0,ctx.currentTime+2.5);
      setTimeout(()=>{ kill(); onended&&onended(); },2600);
    },DRONE_LEN*1000);
    function kill(){ clearTimeout(endT); nodes.forEach(n=>{try{n.stop();}catch(e){}});
      setTimeout(()=>g.disconnect(),100); }
    // плёнка тянется: все голоса ниже на c центов за sec; bend(0) — выправиться
    function bend(c,sec){ const t=ctx.currentTime; oscs.forEach(v=>{ const d=v.o.detune;
      d.cancelScheduledValues(t); d.setValueAtTime(d.value,t); d.linearRampToValueAtTime(v.det+c,t+sec); }); }
    return { stop:kill, bend, isDrone:true };
  }
  function makeFilePlayer(buf,onended){
    const g=ctx.createGain(); g.gain.value=1; g.connect(master);
    const src=ctx.createBufferSource(); src.buffer=buf; src.loop=false;
    src.connect(g); src.onended=()=>{ setTimeout(()=>g.disconnect(),100); onended&&onended(); };
    src.start();
    // плёнка тянется: скорость и высота вместе, как у магнитофона; трек не обрывается
    function bend(c,sec){ const t=ctx.currentTime, r=src.playbackRate;
      r.cancelScheduledValues(t); r.setValueAtTime(r.value,t); r.linearRampToValueAtTime(Math.pow(2,c/1200),t+sec); }
    return { stop(){ try{src.onended=null;src.stop();}catch(e){} setTimeout(()=>g.disconnect(),100); }, bend, isDrone:false };
  }

  // ── шов между зонами: эфир между станциями (слово автора 17.12 — переходы «насыщенными эффектами»).
  //    Шорох сквозь узкий фильтр — ручку крутят, частота ходит; мимо проскакивают свисты станций; редкий треск.
  //    Тихо, через общий ползунок «музыка»; сам сходит, если прибытия не дождался ──
  const DIAL_GAIN=0.07;
  let dial=null;
  function dialStart(kind){
    if(!ctx||!unlocked||ctx.state!=='running') return;
    dialStop(0.2);
    const t0=ctx.currentTime, len=kind==='ring'?7:3;
    const g=ctx.createGain(); g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(DIAL_GAIN,t0+0.8); g.connect(master);
    const nodes=[];
    const nlen=ctx.sampleRate*2, nb=ctx.createBuffer(1,nlen,ctx.sampleRate), nd=nb.getChannelData(0);
    for(let i=0;i<nlen;i++) nd[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(); src.buffer=nb; src.loop=true;
    const bp=ctx.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=6;
    let f=500+Math.random()*900; bp.frequency.setValueAtTime(f,t0);
    for(let t=0.3;t<len;t+=0.25+Math.random()*0.5){ f=Math.max(180,Math.min(3200,f*(0.6+Math.random()*0.9))); bp.frequency.setTargetAtTime(f,t0+t,0.12); }
    src.connect(bp); bp.connect(g); src.start(t0); nodes.push(src);
    const o=ctx.createOscillator(); o.type='sine';
    const og=ctx.createGain(); og.gain.setValueAtTime(0,t0);
    for(let t=0.6;t<len-0.5;t+=0.9+Math.random()*1.4){
      const a=900+Math.random()*1800;
      o.frequency.setValueAtTime(a,t0+t); o.frequency.linearRampToValueAtTime(a*(0.55+Math.random()*0.3),t0+t+0.45);
      og.gain.setValueAtTime(0,t0+t); og.gain.linearRampToValueAtTime(0.12,t0+t+0.08); og.gain.linearRampToValueAtTime(0,t0+t+0.45);
    }
    o.connect(og); og.connect(g); o.start(t0); nodes.push(o);
    const cl=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate), cd=cl.getChannelData(0);
    for(let i=0;i<len*14;i++) cd[Math.floor(Math.random()*cd.length)]=(Math.random()*2-1)*0.8;
    const cs=ctx.createBufferSource(); cs.buffer=cl; cs.connect(g); cs.start(t0); nodes.push(cs);
    dial={g,nodes,auto:setTimeout(()=>dialStop(1.5),len*1000)};
  }
  function dialStop(sec){
    if(!dial||!ctx) return;
    const D=dial; dial=null; clearTimeout(D.auto);
    const t=ctx.currentTime; D.g.gain.cancelScheduledValues(t); D.g.gain.setValueAtTime(D.g.gain.value,t); D.g.gain.linearRampToValueAtTime(0,t+sec);
    setTimeout(()=>{ D.nodes.forEach(n=>{try{n.stop();}catch(e){}}); try{D.g.disconnect();}catch(e){} },sec*1000+120);
  }

  function nextId(){ // что играть, когда текущий закончился
    if(radioPick){ const id=radioPick; radioPick=null; return id; }
    return locationId;
  }
  // ── тишина по расписанию ──
  // rested — пауза выдержана: эфиру можно начинать; quiet — дом, изнанка, сцена: новый трек не начинается
  let quiet=false, rested=true, waitT=null;
  function rest(sec){            // эфир молчит sec секунд, потом пробует начать
    rested=false; clearTimeout(waitT);
    waitT=setTimeout(()=>{ waitT=null; rested=true; airStart(); }, sec*1000);
  }
  function airStart(){           // начать трек локации, если тишина выдержана и место не тихое
    if(!unlocked||!ctx||current||loadingId||quiet||!rested) return;
    const id=nextId(); if(id) startTrack(id);
  }
  async function startTrack(id){
    if(!ctx||!TRACKS[id]) return;
    loadingId=id;
    const buf=await loadBuffer(id);
    if(loadingId!==id || current) return;     // пока грузили — план сменился
    loadingId=null;
    const onended=()=>{ current=null; ui.refresh();
      if(radioPick){ const nid=nextId(); if(nid) startTrack(nid); }     // открытое событием — сразу следом
      else rest(PAUSE_MIN+Math.random()*(PAUSE_MAX-PAUSE_MIN)); };       // иначе — тишина по расписанию
    current = buf ? makeFilePlayer(buf,onended) : makeDrone(TRACKS[id],onended);
    current.id=id;
    ui.refresh();
  }
  function hardSwitch(id){                    // радио/заставка: включить сразу
    if(!ctx) return;
    loadingId=null;
    if(current){ const c=current; current=null; c.stop(); }
    startTrack(id);
  }

  // ═══ МУЗЫКА — интерфейс коллекции ═══
  // Один значок (слово автора 28.10: «замени „стоп" и „радио" одним значком музыки»):
  // нажал — раскрывается опись эфира — пауза и открытые треки; нажал ещё раз — свернулась.
  const ui=(function(){
    let btn=null,panel=null,list=null,open=false,syncVol=null;
    // имя знака — всплывающей подсказкой; игра в объёме просит без неё (ARDET_RADIO_NOTIP): те же слова — только читалке
    const NAME=window.ARDET_RADIO_NOTIP?'aria-label':'title';
    const paused=()=>!!ctx&&ctx.state!=='running';
    function build(){
      if(btn||!document.body) return;
      const top=window.ARDET_RADIO_TOP||'12px';
      const right=window.ARDET_RADIO_RIGHT||'12px';
      const css=document.createElement('style');
      css.textContent=`
      #ardetRadioWrap{position:fixed;top:${top};right:${right};z-index:30;display:flex;gap:6px}
      #ardetRadioWrap button{background:rgba(238,227,203,0.55);color:#3A3026;border:none;
        cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.3);
        backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);
        width:34px;height:30px;padding:0;font:16px/30px Georgia,serif;text-align:center}
      #ardetRadioWrap button:active,#ardetRadioWrap button.on{background:rgba(238,227,203,0.82)}
      #ardetRadioBtn b{color:#C23B2B;font-weight:normal}
      #ardetRadioPanel{position:fixed;top:calc(${top} + 38px);right:${right};z-index:31;min-width:210px;
        background:rgba(238,227,203,0.82);color:#3A3026;
        backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);
        padding:10px 12px;box-shadow:0 8px 26px rgba(0,0,0,.45);display:none;flex-direction:column;
        max-height:calc(100vh - ${top} - 52px);overflow-y:auto;overscroll-behavior:contain}
      #ardetRadioPanel .hd{display:flex;align-items:center;justify-content:space-between;margin:0 0 7px}
      #ardetRadioPanel h4{margin:0;font:500 11px Montserrat,sans-serif;
        letter-spacing:3px;color:#C23B2B;text-transform:uppercase}
      #ardetRadioPanel button{display:block;width:100%;text-align:left;background:none;
        border:none;border-top:1px solid rgba(58,48,38,.18);padding:6px 2px;cursor:pointer;
        font:italic 15px 'Cormorant Garamond',Georgia,serif;color:#3A3026}
      #ardetRadioPanel button:hover{color:#C23B2B}
      #ardetRadioPanel button.now::before{content:'\u25c9 ';color:#C23B2B}
      #ardetRadioPanel button.pause{display:inline-block;width:auto;border:none;padding:2px 4px;
        font:normal 12px Georgia,serif;letter-spacing:0;color:#3A3026}
      #ardetRadioPanel .off{opacity:.45;font-style:normal;font-size:12px}
      #ardetRadioPanel .none{border-top:1px solid rgba(58,48,38,.18);padding:6px 2px;
        font:italic 15px 'Cormorant Garamond',Georgia,serif;color:rgba(58,48,38,.38)}
      #ardetRadioPanel .vol{border-top:1px solid rgba(58,48,38,.32);margin-top:4px;padding-top:6px}
      #ardetRadioPanel .vol label{display:flex;align-items:center;gap:8px;padding:3px 2px;
        font:italic 14px 'Cormorant Garamond',Georgia,serif;color:#3A3026}
      #ardetRadioPanel .vol span{flex:0 0 72px}
      #ardetRadioPanel .vol input{flex:1;min-width:0;accent-color:#C23B2B;height:18px;margin:0}
      @media (max-height:430px){#ardetRadioPanel .vol{order:-1;border-top:none;margin:0 0 4px;padding:0 0 6px;border-bottom:1px solid rgba(58,48,38,.32)}}`;
      document.head.appendChild(css);
      const wrap=document.createElement('div'); wrap.id='ardetRadioWrap';
      btn=document.createElement('button'); btn.id='ardetRadioBtn';
      btn.innerHTML='<b>\u266b</b>'; btn.setAttribute(NAME,'музыка');
      panel=document.createElement('div'); panel.id='ardetRadioPanel';
      list=document.createElement('div'); panel.appendChild(list);
      // громкость: два ползунка, строятся раз — перерисовка описи их не трогает (тянешь — не сбросит)
      const vol=document.createElement('div'); vol.className='vol';
      vol.innerHTML=`<label><span>музыка</span><input type="range" min="0" max="150" step="5" data-v="mus" aria-label="громкость музыки"></label>`
        +`<label><span>атмосфера</span><input type="range" min="0" max="150" step="5" data-v="amb" aria-label="громкость атмосферы"></label>`;
      const [im,ia]=vol.querySelectorAll('input');
      // значения — при каждом открытии: модуль звука мира мог подняться позже описи
      syncVol=()=>{
        im.value=String(Math.round(musMul*100));
        let a=1; try{ a=window.ArdetAmb?window.ArdetAmb.get():parseFloat(localStorage.getItem('ardet_vol_amb')); }catch(e){}
        ia.value=String(Math.round((isFinite(a)?a:1)*100));
      };
      syncVol();
      im.addEventListener('input',()=>window.ArdetAudio.setMusic(+im.value/100));
      ia.addEventListener('input',()=>{ if(window.ArdetAmb) window.ArdetAmb.set(+ia.value/100); });
      panel.appendChild(vol);
      btn.addEventListener('click',e=>{ open=!open; panel.style.display=open?'flex':'none'; btn.classList.toggle('on',open); if(open&&syncVol) syncVol(); refresh();
        if(e.detail) btn.blur(); });   // щелчок — фокус с ярлыка снят: Enter и пробел потом не жмут его заново (клавиатура — оставляет)
      wrap.appendChild(btn);
      document.body.appendChild(wrap); document.body.appendChild(panel);
      // опись закрывается и сама (прогоны UX 21.12, У9): Esc, касание мимо, захват мыши — висеть поверх кадра ей незачем.
      // Esc, закрывший опись, помечен: игра под ним бумагу не закрывает
      const shut=()=>{ if(!open) return; open=false; panel.style.display='none'; btn.classList.remove('on'); };
      document.addEventListener('keydown',e=>{ if(open&&e.key==='Escape'&&!e.defaultPrevented){ e.preventDefault(); shut(); } });
      document.addEventListener('pointerdown',e=>{ if(open&&!panel.contains(e.target)&&!wrap.contains(e.target)) shut(); },true);
      document.addEventListener('pointerlockchange',shut);
    }
    function refresh(){
      if(!panel||!open) return;
      const pz=paused();
      let h=`<div class="hd"><h4>опись эфира</h4><button class="pause" data-id="__pause" ${NAME}="${pz?'продолжить':'пауза'}">${pz?'\u25ba':'\u275a\u275a'}</button></div>`;
      h+=`<button data-id="__auto"${(!radioPick&&current&&current.id===locationId)?' class="now"':''}>эфир локации</button>`;
      // весь эфир на своих местах: найденное — названием, ненайденное — прочерком (место занято)
      for(const id of order()){
        if(collection.has(id)) h+=`<button data-id="${id}"${current&&current.id===id?' class="now"':''}>${TRACKS[id].name}</button>`;
        else h+='<div class="none">\u2014</div>';
      }
      list.innerHTML=h;
      list.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
        const id=b.dataset.id;
        if(id==='__pause'){                                  // пауза всего эфира
          if(ctx){ if(ctx.state==='running') ctx.suspend().then(refresh,refresh); else ctx.resume().then(refresh,refresh); }
          return;
        }
        if(paused()&&ctx) ctx.resume();                      // выбрал трек — эфир снова идёт
        if(id==='__auto'){ radioPick=null; if(locationId&&(!current||current.id!==locationId)) hardSwitch(locationId); }
        else { radioPick=null; hardSwitch(id); }
        refresh();
      }));
    }
    if(document.readyState!=='loading') build();
    else document.addEventListener('DOMContentLoaded',build);
    return {refresh, build};
  })();

  window.ArdetAudio={
    unlock(){
      ensureCtx(); if(!ctx) return;
      if(ctx.state==='suspended') ctx.resume();
      unlocked=true; ui.build();
      airStart();
    },
    playOnce(id){                       // трек заставки: сразу, вне очереди
      if(!unlocked) this.unlock();
      if(!ctx) return;
      hardSwitch(id);
    },
    setLocation(id){                    // локация: открыть трек + эфир
      if(!TRACKS[id]) return;
      if(!collection.has(id)){ collection.add(id); saveCol(); ui.refresh(); }
      locationId=id;
      airStart();                       // тишина выдержана и место не тихое — начинаем
      // если что-то играет — доиграет; локация подхватится после паузы
    },
    setQuiet(q){                        // дом, изнанка, сцена: эфир новых треков не начинает (играющий доиграет)
      q=!!q; if(q===quiet) return;
      quiet=q;
      if(!quiet && rested) rest(QUIET_TAIL);   // вышел — эфир возвращается не сразу; пауза ещё идёт — идёт своим сроком
    },
    get quiet(){ return quiet; },
    get resting(){ return !rested; },
    open(id){                           // событие открыло трек: в коллекцию + сыграть следующим
      if(!TRACKS[id]) return;               // (текущий не обрывается — доиграет)
      if(!collection.has(id)){ collection.add(id); saveCol(); ui.refresh(); }
      radioPick=id;
      if(unlocked && !current && !loadingId) startTrack(nextId());
    },
    has(id){ return collection.has(id); },
    seam(kind){                         // шов начался: эфир между станциями, играющий трек тянется (не обрывается)
      dialStart(kind);
      if(current&&current.bend) current.bend(-180,kind==='ring'?1.8:0.8);
    },
    seamEnd(){                          // прибыл или шагнул назад: эфир сходит, трек выправляется
      dialStop(1.2);
      if(current&&current.bend) current.bend(0,1.6);
    },
    setVolume(f){                       // звук мира: 1 — как задумано, 0.4 — тихо, 0 — без звука
      volMul=Math.max(0,Math.min(1,+f||0));
      if(master) master.gain.value=gainNow();
    },
    setMusic(f){                        // ползунок «музыка»: 0 — тихо, 1 — как задумано, 1,5 — громче
      musMul=Math.max(0,Math.min(1.5,+f||0));
      if(master) master.gain.value=gainNow();
      try{ localStorage.setItem(MUS_KEY,String(musMul)); }catch(e){}
    },
    get music(){ return musMul; },
    get unlocked(){ return unlocked; },
    get nowPlaying(){ return current?current.id:null; },
  };

  // ═══ МОБИЛЬНЫЙ ФУЛЛСКРИН ═══
  window.ArdetFS={
    enter(){
      const el=document.documentElement;
      const rq=el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen;
      if(rq){ try{ rq.call(el,{navigationUI:'hide'}); }catch(e){ try{rq.call(el);}catch(e2){} } }
      if(screen.orientation&&screen.orientation.lock)
        screen.orientation.lock('landscape').catch(()=>{});
    },
    get active(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); },
  };
})();
