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
//  · трек звучит по мере загрузки (28.12; П1 критики 22.12): прежде он качался целиком и целиком же разбирался в памяти — заставка
//    молчала 24 секунды на 10 Мбит/с и занимала 217 МБ, и так с каждым треком, до закрытия страницы;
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
//   ArdetAudio.hold(bool)      — пауза всего эфира, та же, что в описи
//   ArdetAudio.halt()          — мир не собрался: замолчать (заставка начинается в самом нажатии, раньше сборки)
//   ArdetAudio.seam(kind) / seamEnd() — шов между зонами в объёме (proto3d/seam.js): эфир между станциями,
//                                играющий трек тянется, как плёнка; seamEnd — эфир сходит, трек выправляется (не обрывается)
//   ArdetAudio.onpart = f      — кому нужен сам звук загодя (картинка слышит музыку, proto3d/ear.js): f({ id, bpm, B, t, from }) на каждый уложенный кусок — B — разобранный звук,
//                                t — секунда трека у его нулевого отсчёта, from — с какой секунды куска он пошёл в дело; уложенные раньше отдаются сразу
//   ArdetAudio.hearing         — что слышно в этот миг: { id, bpm, t } (t — секунда трека, с задержкой устройства) или null: тишина, пауза, гул вместо файла, ползунок на нуле
//   ArdetFS.enter()            — на весь экран
// В объёме (window.ARDET_3D) эфир — по кольцам эпох: в описи — заставка, городок, девять колец, край, брейнрот;
// кольцо, где странник впервые, открывает свой трек (proto3d/shell.js seamSound). Зоны старой игры — в её описи.
// ═══════════════════════════════════════════════════════════════════
(function(){
  const TRACKS = {
    title:       { file:'title.mp3',       name:'заставка',   hz:55,  fifth:true,  noise:0.05, bpm:103, at:2.292 },   // bpm — темп (он в тегах файла), at — секунда сильной доли; не знаем — не пишем: игра послушает сама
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
    brainrot:    { file:'brainrot.mp3',    name:'брейнрот',   hz:41.2,fifth:false, noise:0.16, bpm:137, at:0.948 },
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
  let loadingId=null;            // трек вот-вот зазвучит — эфир ждёт
  let held=false;                // пауза рукой: нажатие в игре её не снимает
  let onpart=null;
  // автобегалка (?auto=1; proto3d/autorun.js, weave/AUTORUN_2027-01-01.md): странник идёт сам, автор бросает треки в окно. Эфир тогда сам ничего не заводит — ни трека по месту, ни гула
  // вместо файла, ни пауз между треками: что и когда играть, решает она (ArdetAudio.auto). own — файлы автора: id → Blob; soon — следующий трек, открытый загодя
  const AUTO=!!window.ARDET_AUTO, own=new Map(); let onend=null, soon=null;
  let locationId=null;           // эфир: чей трек играть следующим
  let radioPick=null;            // выбранный на радио (one-shot)
  let collection=new Set(['title']);
  try{ JSON.parse(localStorage.getItem(LS_KEY)||'[]').forEach(t=>collection.add(t)); }catch(e){}

  function saveCol(){ try{ localStorage.setItem(LS_KEY, JSON.stringify([...collection])); }catch(e){} }
  function ensureCtx(){
    if(ctx) return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return;
    ctx=new AC(); if(ctx.addEventListener) ctx.addEventListener('statechange',()=>ui.refresh());      // прервали и вернули — знак паузы в описи не врёт
    master=ctx.createGain(); master.gain.value=gainNow(); master.connect(ctx.destination);
  }

  // ── поток: трек по кускам ──
  // Кусок файла (Range) → целые кадры mp3 → decodeAudioData → встык за прежним, по часам узлов. Путь звука тот же, что и был.
  // Не <audio>: он запасается на полной скорости, мегабайта четыре, и на медленной сети мир грузился бы на полминуты дольше (замер 28.12),
  // а у айфона идёт к узлам своей дорогой. Стык: кадр mp3 помнит прошлые, поэтому кусок берёт с собой последние кадры прежнего (PRE);
  // на нахлёсте оба куска одинаковы до отсчёта — у его конца и переход. Куска не разобрать (незнакомый браузер) — трек берётся целиком, как прежде
  const AHEAD=40, LEAN=24;       // сек: сколько держать впереди; LEAN — пока страница ещё грузится: канал нужен миру, но слабый телефон, собирая мир, не отвечает секунд пятнадцать подряд
  const FIRST=4, SAFE=12, PART=10;   // сек: первый кусок короткий — зазвучать сразу; пока страница грузится — длинный (SAFE): лист вот-вот замолчит надолго; дальше кусок не длиннее запаса, а кончился запас — снова длинный, иначе музыка рвалась бы каждые пять секунд
  const PRE=14, JOIN=0.008, FADE=0.05;                      // кадров нахлёста; сек перехода на стыке; сек, чтобы сойти на нет: обрыв на полуволне — щелчок
  const TAPE=10;                 // сек: на сколько плёнка может отстать, пока тянется
  const WAIT=20;                 // сек: сервер замолчал посреди ответа — бросить и спросить заново (телефон ушёл с одной сети на другую, и прежнее соединение висит)
  const ASK_AGAIN=600;           // сек: файла не было — спросить ещё раз не раньше (автор мог залить)
  const GIVE_UP=300;             // сек: сети нет — столько ждать её, не бросая трека
  const BASES=[...new Set([ (window.ARDET_MUSIC_BASE||null), 'assets/music/', '../assets/music/', '../../assets/music/' ].filter(Boolean))];   // музыка может лежать по-разному относительно страницы
  let baseFound=null, ahead=AHEAD;
  const none=new Map();
  const later=(f,ms)=>setTimeout(f,ms), decode=ab=>new Promise((ok,no)=>{ const p=ctx.decodeAudioData(ab,ok,no); if(p&&p.then) p.then(ok,no); });
  // кадр mp3 (слой III): длина в байтах, отсчётов, частота
  const KB1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320], KB2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160], HZ=[44100,48000,32000];
  function frameAt(b,i){
    if(b[i]!==255||(b[i+1]&224)!==224) return null;
    const v=(b[i+1]>>3)&3, k=b[i+2]>>4, h=(b[i+2]>>2)&3; if(v===1||((b[i+1]>>1)&3)!==1||!k||k===15||h===3) return null;
    const n=v===3?1152:576, hz=HZ[h]>>(v===3?0:v===2?1:2), kb=(v===3?KB1:KB2)[k]; return { len:Math.floor(n/8*kb*1000/hz)+((b[i+2]>>1)&1), n, hz, kb };
  }
  // файл подряд: кусками, если сервер их отдаёт (206), иначе одним ответом — но читая его не быстрее, чем нужно. plain — первый раз спросить без Range
  function source(url,signal,plain){
    let at=0, size=Infinity, rd=null, end=false, drop=0;      // size — известен с первого ответа; drop — сколько пропустить: на просьбу о куске пришёл файл целиком (его перезалили, и у браузера в запасе прежний)
    const ask=o=>{                                            // запрос, который не ждёт вечно: тишина дольше WAIT — оборвать
      const c=typeof AbortController==='function'?new AbortController():null, off=()=>{ if(c) c.abort(); }; if(signal){ if(signal.aborted) off(); else signal.addEventListener('abort',off,{ once:true }); }
      const soon=p=>new Promise((ok,no)=>{ const tm=later(()=>{ off(); no(new Error('сервер молчит')); },WAIT*1000); p.then(v=>{ clearTimeout(tm); ok(v); },e=>{ clearTimeout(tm); no(e); }); });
      return { soon, r:soon(fetch(url,{ ...o, signal:c?c.signal:undefined })) };
    };
    const reader=(r,soon)=>{ const g=r.body.getReader(); return ()=>soon(g.read()); };
    return { get size(){ return size; }, skip(n){ if(!rd&&!end) { at+=n; return true; } return false; },
      async read(n){
        for(;;){
          if(end) return null;
          if(rd){ let p; try{ p=await rd(); }catch(e){ rd=null; throw e; } if(p.done){ end=true; continue; } if(drop>=p.value.length){ drop-=p.value.length; continue; } const v=drop?p.value.slice(drop):p.value; drop=0; at+=v.length; return v; }
          const q=Math.min(n,size-at), A=ask({ headers:plain&&!at?{}:{ Range:`bytes=${at}-${at+q-1}` }, cache:at?'default':'no-cache' }), r=await A.r;      // первый кусок сверяет с сервером, не перезалит ли файл
          if(r.status===416){ end=true; continue; }
          if(!r.ok) throw Object.assign(new Error('файла нет'),{ none:r.status<500 });
          const body=r.body&&r.body.getReader; if(r.status!==206&&body){ rd=reader(r,A.soon); drop=at; continue; }
          let b; if(!body) b=new Uint8Array(await A.soon(r.arrayBuffer())); else { const g=reader(r,A.soon), L=[]; let len=0; for(;;){ const p=await g(); if(p.done) break; L.push(p.value); len+=p.value.length; } b=new Uint8Array(len); len=0; for(const x of L){ b.set(x,len); len+=x.length; } }
          const m=/\/(\d+)\s*$/.exec((r.headers&&r.headers.get('content-range'))||''); at+=b.length; if(m) size=+m[1];
          if(r.status!==206||at>=size||(size===Infinity&&b.length<q)) end=true;
          if(b.length) return b;
        } } };
  }
  // файл автора: те же куски — из самого файла, без сети
  function shelf(f){ let at=0; return { get size(){ return f.size; }, skip(n){ at+=n; return true; }, async read(n){ if(at>=f.size) return null; const b=new Uint8Array(await f.slice(at,Math.min(f.size,at+n)).arrayBuffer()); at+=b.length; return b.length?b:null; } }; }
  // нарезка на куски из целых кадров: cut(сек) → { bytes, f0 — номер первого кадра (вместе с нахлёстом), pre, n, per, hz } | null — конец.
  // Сорвалась сеть — не потеряно ничего: тот же кусок можно спросить снова
  function cutter(src){
    let b=new Uint8Array(0), i=0, f=0, tail=[], M=1, pre=PRE, eof=false, seen=false, rate=0;      // rate — байт в секунде: просить ровно столько, сколько нужно куску
    let head=0, all=0, flow=0;                                                                    // head — где в файле начинается звук; all — сколько секунд в треке, если сказано в самом файле; flow — байт в секунде по первому кадру, ровно
    const fill=async n=>{ const q=await src.read(Math.max(65536,Math.min(1<<22,Math.ceil(n)))); if(!q){ eof=true; return; } const z=new Uint8Array(b.length+q.length); z.set(b); z.set(q,b.length); b=z; };
    async function start(){                                       // теги и пустой кадр-оглавление — мимо
      while(b.length<4096&&!eof) await fill(180224);
      if(b[0]===73&&b[1]===68&&b[2]===51){ i=10+(b[6]<<21|b[7]<<14|b[8]<<7|b[9]); if(i>b.length&&src.skip(i-b.length)){ head=i; b=new Uint8Array(0); i=0; } while(b.length-i<4096&&!eof) await fill(180224); }
      for(let k=0;;k++,i++){ if(i>b.length-4||k>65536) throw Object.assign(new Error('не mp3'),{ other:true }); const h=frameAt(b,i); if(h&&(i+h.len>b.length-4||frameAt(b,i+h.len))){
        let w=''; for(let q=i+4;q<i+44;q++) w+=String.fromCharCode(b[q]); { const p=w.search(/Xing|Info/), q=i+p+12; if(p>=0&&b[q-1]&1) all=(b[q]*16777216+(b[q+1]<<16|b[q+2]<<8|b[q+3]))*h.n/h.hz; } if(w.slice(32,36)==='VBRI'&&i+54<b.length) all=(b[i+50]*16777216+(b[i+51]<<16|b[i+52]<<8|b[i+53]))*h.n/h.hz; if(/Xing|Info|VBRI/.test(w)) i+=h.len; head+=i;
        while(M<200&&(M*h.n*ctx.sampleRate)%h.hz) M++; if(M===200) M=1; pre=Math.ceil(PRE/M)*M; rate=h.len*h.hz/h.n; flow=h.kb*125; break; } }      // M — через сколько кадров граница попадает ровно в отсчёт, если частоты разные
      seen=true;
    }
    const cut=async sec=>{
      if(!seen) await start();
      if(i>262144){ b=b.slice(i); i=0; }
      const i0=i, new_=[]; let s=0, h=null, one=null;
      try{ while(s<sec||new_.length%M){
        if(b.length-i<4096&&!eof){ await fill((sec-s)*rate+8192-(b.length-i)); continue; }
        h=frameAt(b,i); if(!h){ if(i>=b.length-4) break; i++; continue; }
        if(b.length-i<h.len) break;
        one=h; new_.push([i,i+h.len]); i+=h.len; s+=h.n/h.hz;
      } }catch(e){ i=i0; throw e; }
      if(!new_.length) return null;
      const list=[...tail,...new_.map(([x,y])=>b.slice(x,y))], bytes=new Uint8Array(list.reduce((q,x)=>q+x.length,0)); let o=0; for(const x of list){ bytes.set(x,o); o+=x.length; }
      const c={ bytes, f0:f-tail.length, pre:tail.length, n:new_.length, per:one.n, hz:one.hz }; f+=new_.length; tail=list.slice(-pre); return c;
    };
    cut.len=()=>all||(flow&&src.size<Infinity?(src.size-head)/flow:null);                         // сколько секунд в треке: из самого файла, а нет там — по размеру
    // нет в файле оглавления — длина по размеру верна, только если битрейт ровный: восемь проб по всему файлу. Плавает — пройти по заголовкам всех кадров (файл свой, лежит под рукой)
    cut.count=async file=>{
      if(all||!flow||!(file.size<2e8)) return; let even=true;
      for(let k=1;k<9&&even;k++){ const at=head+Math.floor((file.size-head)*k/9), u=new Uint8Array(await file.slice(at,at+6000).arrayBuffer()); for(let q=0;q<u.length-4;q++){ const h=frameAt(u,q), g=h&&q+h.len<u.length-4&&frameAt(u,q+h.len); if(g){ even=h.kb*125===flow&&g.kb===h.kb; break; } } }
      if(even) return; const u=new Uint8Array(await file.arrayBuffer()); let s=0; for(let k=head;k<u.length-4;){ const h=frameAt(u,k); if(h){ s+=h.n/h.hz; k+=h.len; } else k++; } if(s) all=s;
    };
    return cut;
  }
  // на сколько отсчётов B у места b сдвинут против A у места a: у 320 кбит/с — ноль; у скромных файлов разборщик выбрасывает первые
  // кадры куска (им не хватает памяти о прошлых), а иной ещё и срезает начало — всё это видно по самому звуку. S — где искать, отсчётов
  function fit(A,a,B,b,S){
    const x=A.getChannelData(0), y=B.getChannelData(0), W=384; let e=0; for(let k=0;k<W;k++) e+=Math.abs(x[a+k]||0); if(!(e>0.05)) return 0;
    const miss=(d,top)=>{ let q=0; for(let k=0;k<W&&q<top;k++) q+=Math.abs((x[a+k]||0)-(y[b+d+k]||0)); return q; };
    let best=miss(0,Infinity), at=0; if(best<e*0.05) return 0;
    for(let d=1;d<=S;d++) for(const q of [d,-d]) if(b+q>=0){ const m=miss(q,best); if(m<best){ best=m; at=q; } }
    return best<e*0.35?at:0;
  }
  // проигрыватель: готов, когда разобран первый кусок; start() — зазвучал. Отдаёт null, если файла нет. Ответили «нет» — запомнили и десять минут не спрашиваем;
  // сеть моргнула — спросим ещё дважды: второй раз без Range (иной сервер сжимает всё подряд, и просьба о куске у него срывается)
  async function openTrack(id,onended){
    if(own.has(id)) return openOwn(id,own.get(id),onended).catch(()=>null);
    if(none.has(id)&&ctx.currentTime-none.get(id)<ASK_AGAIN) return null;
    for(let go=0;go<3;go++){
      let gone=true; if(go){ await new Promise(ok=>later(ok,go*1200)); if(loadingId!==id) return null; }
      for(const base of (baseFound?[baseFound]:BASES)) for(const whole of [false,true]){
        const stop=typeof AbortController==='function'?new AbortController():null, signal=stop?stop.signal:undefined, url=base+TRACKS[id].file; let cut=cutter(source(url,signal,go===1)), c=null, B=null;
        try{ c=await cut(whole?Infinity:ahead===LEAN?SAFE:FIRST); }catch(e){
          if(!e.other){ if(!e.none) gone=false; break; }                                              // нет в этой папке — следующая
          try{ B=await decode(await (await fetch(url,{ signal })).arrayBuffer()); c={ f0:0, pre:0, n:1, per:B.duration, hz:1 }; cut=async()=>null; }catch(e2){ break; }      // не mp3 (ogg, m4a) — целиком, одним куском
        }
        if(!c) break;
        if(!B) try{ B=await decode(c.bytes.buffer); }catch(e){ /* куска не разобрать */ }
        if(B&&B.duration>(c.n*c.per/c.hz)*0.5){ baseFound=base; return player(id,cut,c,B,stop,onended); }
      }
      if(gone){ none.set(id,ctx.currentTime); return null; }
    }
    return null;
  }
  // брошенный автором: mp3 — кусками из файла, остальное (и mp3, которого кусками не взять) — целиком, одним. Браузер его не читает — null
  async function openOwn(id,file,onended){
    let c=null, B=null, cut=cutter(shelf(file)); const a=new Uint8Array(await file.slice(0,12).arrayBuffer()), sign=String.fromCharCode(...a);
    if(!/^(RIFF|RF64|FORM|fLaC|OggS|caff)|^.{4}ftyp/.test(sign)) try{ c=await cut(FIRST); if(c){ B=await decode(c.bytes.buffer); if(!(B.duration>(c.n*c.per/c.hz)*0.5)) B=null; else await cut.count(file); } }catch(e){ B=null; }
    if(!B) try{ B=await decode(await file.arrayBuffer()); c={ f0:0, pre:0, n:1, per:B.duration, hz:1 }; cut=async()=>null; }catch(e){ return null; }
    return player(id,cut,c,B,null,onended);
  }
  function player(id,cut,c0,B0,stop,onended){
    const bus=ctx.createGain(), tape=ctx.createDelay(TAPE), gate=ctx.createGain(); tape.channelCount=2; tape.channelCountMode='explicit'; bus.connect(tape); tape.connect(gate); gate.connect(master);
    const laid=[]; let dead=false, busy=false, eof=false, tries=0, lost=0, tm=null;
    const last=()=>laid[laid.length-1], R=ctx.sampleRate, left=()=>last().end-ctx.currentTime;
    function lay(B,c){
      const per=c.per*R/c.hz, A=last(), s=ctx.createBufferSource(), g=ctx.createGain(), now=ctx.currentTime; let from=0, o=0, when=Math.ceil((now+0.03)*R)/R;      // o — на сколько отсчётов звук в куске раньше своего места по счёту кадров
      s.buffer=B; s.connect(g); g.connect(bus);
      if(A){
        const a=Math.round((c.f0+c.pre-3-A.f0)*per)+A.o, b=Math.round((c.pre-3)*per), join=A.at+a/R; o=fit(A.B,a,B,b,Math.ceil(10*per)); from=b+o;
        if(join>now+0.01) when=join; else from+=Math.round((Math.min(when,A.end)-join)*R);              // стык уже позади: продолжить с того места, где прежний сейчас, — или где он кончился
        if(A.end>when){ A.g.gain.setValueAtTime(1,when); A.g.gain.linearRampToValueAtTime(0,when+JOIN); try{ A.s.stop(when+JOIN+0.01); }catch(e){ /* уже кончился */ } }
        g.gain.value=0; g.gain.setValueAtTime(0,when); g.gain.linearRampToValueAtTime(1,when+JOIN);      // value — тоже ноль: миг старта округляется, и первый отсчёт проскочил бы в полную силу
      }
      s.start(when,from/R); laid.push({ s, g, B, o, f0:c.f0, at:when-from/R, from:when, end:when+((c.pre+c.n)*per+o-from)/R, t:c.f0*c.per/c.hz-o/R });
      { const e=last().end; g.gain.setValueAtTime(1,e-JOIN); g.gain.linearRampToValueAtTime(0,e); }      // сойти на нет в конце: следующий кусок может и не поспеть, а обрыв на полуволне — щелчок
      while(laid.length>1&&laid[1].from<now-1) laid.shift();
      tell(last());
    }
    const tell=l=>{ if(onpart) try{ onpart({ id, bpm:TRACKS[id].bpm||0, B:l.B, t:l.t, from:l.from-l.at }); }catch(e){ /* кто слушает — сам отвечает; музыке это не помеха */ } };
    const over=()=>{ if(dead) return; const w=last().end+slack(ctx.currentTime)[0]-ctx.currentTime; if(w<=0.005) done(); else tm=later(over,Math.max(20,Math.min(1000,w*1000))); };   // узел доиграл, а плёнка — ещё нет: сколько она отстала, столько и дозвучит
    const quit=()=>{ dead=true; clearTimeout(tm); if(stop) stop.abort(); };
    const done=()=>{ if(dead) return; quit(); try{ gate.disconnect(); }catch(e){} onended&&onended(); };
    async function pump(){
      if(dead||busy) return; busy=true;
      try{ while(!dead&&!eof&&left()<ahead){ const c=await cut(left()<=0?SAFE:Math.max(FIRST/2,Math.min(PART,left()))); if(dead) return; if(!c){ eof=true; break; } const B=await decode(c.bytes.buffer); if(dead) return; lay(B,c); tries=0; lost=0; } }
      catch(e){ tries++; const n=ctx.currentTime; if(!lost) lost=n||1e-3; else if(n-lost>GIVE_UP) eof=true; }      // сеть пропала: впереди ещё сорок секунд, за них обычно возвращается; нет — ждём её дальше, трек остаётся на своём месте
      busy=false; if(dead) return;
      if(eof){ if(left()<=0) over(); else last().s.onended=over; } else tm=later(pump,tries?Math.min(15000,1000*2**(tries-1)):1000);
    }
    // плёнка тянется, как у магнитофона: читаем её чуть медленнее, чем она идёт, — ход и высота ниже вместе; отставание остаётся до конца трека
    let knots=[[0,0],[1e9,0]];
    const slack=t=>{ let k=0; while(k<knots.length-2&&knots[k+1][0]<=t) k++; const [t0,d0]=knots[k], [t1,d1]=knots[k+1], r=(d1-d0)/(t1-t0); return [d0+r*(t-t0),r]; };
    function bend(cents,sec){
      const t=ctx.currentTime, d=tape.delayTime; let [D,r]=slack(t); const to=1-Math.pow(2,cents/1200), r0=r, K=12; if(D>TAPE-3&&to>0) return;
      d.cancelScheduledValues(t); d.linearRampToValueAtTime(D,t); knots=[[t,D]];
      for(let k=1;k<=K;k++){ const q=r0+(to-r0)*k/K; D+=(r+q)/2*sec/K; r=q; knots.push([t+sec*k/K,D]); }
      if(!to){ const e=Math.ceil(D*ctx.sampleRate)/ctx.sampleRate; knots[K][1]=e; D=e; }
      const hold=to>0?Math.min(20,(TAPE-1-D)/to):1; knots.push([t+sec+hold,D+to*hold]); knots.push([t+sec+hold+1e6,D+to*hold]); for(const [x,y] of knots.slice(1)) d.linearRampToValueAtTime(y,x);
    }
    return { id, isDrone:false, bend, start(){ lay(B0,c0); pump(); },
      // где игла: секунда трека, которая сейчас слышна (без задержки самого устройства)
      time(){ if(!laid.length) return 0; const x=ctx.currentTime-slack(ctx.currentTime)[0]; let q=laid[0]; for(const l of laid) if(l.from<=x) q=l; return Math.max(0,q.t+Math.min(x,q.end)-q.at); },
      parts(){ laid.forEach(tell); },
      len(){ if(eof&&laid.length) return last().t+last().end-last().at; return (cut.len&&cut.len())||(cut.len?null:B0.duration); },      // сколько секунд в треке; не знаем — null
      again(){ if(tries&&!busy&&!dead){ clearTimeout(tm); pump(); } },                              // сеть вернулась — спросить сейчас же
      stop(){ if(dead) return; quit(); const t=ctx.currentTime; gate.gain.setValueAtTime(1,t); gate.gain.linearRampToValueAtTime(0,t+FADE); later(()=>{ for(const l of laid) try{ l.s.stop(); }catch(e){ /* уже стоит */ } gate.disconnect(); },FADE*1000+60); } };
  }
  // пауза и ход всего эфира. Звук прервали (звонок) или не пустили без нажатия — любое нажатие его возвращает; пауза рукой остаётся паузой
  function hold(on){ held=on; if(on) return ctx.suspend(); const p=ctx.resume(); airStart(); return p; }
  // Айфон после звонка или блокировки бывает и «running», а часы звука стоят (отчёты по iOS 26–27): два нажатия подряд застали тот же миг — усыпить и разбудить
  let seenT=-1, seenAt=0, nap=0;                                                               // nap — до какого мига спим нарочно: касание приходит тремя событиями подряд, и второе будило бы сразу
  function poke(){
    if(!ctx||!unlocked||held) return;
    const n=Date.now(); if(n<nap) return;
    if(ctx.state!=='running'){ ctx.resume(); return; }
    const t=ctx.currentTime; if(t!==seenT){ seenT=t; seenAt=n; return; }
    if(n-seenAt>800){ seenAt=n; nap=n+240; ctx.suspend().then(()=>later(()=>{ if(!held) ctx.resume(); },250)); }
  }
  for(const t of ['pointerup','touchend','click','keydown']) document.addEventListener(t,poke,true);
  if(window.addEventListener) window.addEventListener('online',()=>{ if(current&&current.again) current.again(); });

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
    if(AUTO||!unlocked||!ctx||current||loadingId||quiet||!rested||held) return;
    const id=nextId(); if(id) startTrack(id);
  }
  async function startTrack(id){
    if(!ctx||!TRACKS[id]) return;
    loadingId=id;
    const onended=()=>{ current=null; ui.refresh(); if(AUTO){ if(onend) onend(id); return; }
      if(radioPick){ const nid=nextId(); if(nid) startTrack(nid); }     // открытое событием — сразу следом
      else rest(PAUSE_MIN+Math.random()*(PAUSE_MAX-PAUSE_MIN)); };       // иначе — тишина по расписанию
    const P=soon&&soon.id===id&&soon.P?early():await openTrack(id,onended);
    if(loadingId!==id || current){ if(P) P.stop(); return; }     // пока грузили — план сменился
    loadingId=null;
    if(!P&&AUTO){ ui.refresh(); if(onend) onend(id,true); return; }      // файла нет — тишина, а не гул: он мешает примерять
    current = P || makeDrone(TRACKS[id],onended);
    if(P) P.start();
    current.id=id;
    ui.refresh();
  }
  // следующий трек автобегалки: открыт загодя, вступит без задержки. early — взять его
  const early=()=>{ const P=soon.P; soon=null; return P; };
  async function warm(id){
    if(!ctx||!TRACKS[id]||(soon&&soon.id===id)) return; if(soon&&soon.P) soon.P.stop(); const q=soon={ id, P:null };
    const P=await openTrack(id,()=>{ current=null; if(onend) onend(id); }); if(soon===q) q.P=P; else if(P) P.stop();
  }
  function hardSwitch(id){                    // радио/заставка: включить сразу
    if(!ctx) return;
    loadingId=null; none.delete(id);             // выбрали рукой — спросить сервер, даже если недавно файла не было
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
    const paused=()=>held||(!!ctx&&ctx.state!=='running');
    function build(){
      if(btn||AUTO||!document.body) return;      // у автобегалки своя опись (proto3d/autoui.js)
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
          if(ctx) hold(!paused()).then(refresh,refresh);
          return;
        }
        if(paused()&&ctx){ held=false; ctx.resume(); }       // выбрал трек — эфир снова идёт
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
      if(ctx.state!=='running'&&!held) ctx.resume();
      unlocked=true; ui.build();
      airStart();
    },
    playOnce(id,lean=false){            // трек заставки: сразу, вне очереди; lean — страница ещё грузится, запас вперёд — малый
      if(!unlocked) this.unlock();
      if(!ctx||AUTO) return;                  // у автобегалки по нажатию тихо: ждём треков автора
      ahead=lean?LEAN:AHEAD;
      if(loadingId===id||(current&&current.id===id)) return;      // уже начат ранним нажатием (build.js EARLY_GO) — второй раз не заводим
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
      if(AUTO||!TRACKS[id]) return;               // (текущий не обрывается — доиграет)
      if(!collection.has(id)){ collection.add(id); saveCol(); ui.refresh(); }
      radioPick=id;
      if(unlocked && !current && !loadingId) startTrack(nextId());
    },
    has(id){ return collection.has(id); },
    hold(on){ return ctx?hold(!!on):Promise.resolve(); },
    get held(){ return held; },
    get tone(){ return current&&current.isDrone&&ctx&&ctx.state==='running'&&gainNow()>0?TRACKS[current.id]:null; },      // гул вместо файла: его нота известна ({ hz, iv }) — по ней строятся нити съевшего (proto3d/eatsound.js)
    halt(){ loadingId=null; radioPick=null; if(current){ const c=current; current=null; c.stop(); } },
    get time(){ return current&&current.time?current.time():null; },
    get onpart(){ return onpart; }, set onpart(f){ onpart=f; if(f&&current&&current.parts) current.parts(); },
    get hearing(){ if(!current||!current.time||!ctx||ctx.state!=='running'||!(gainNow()>0)) return null; return { id:current.id, bpm:TRACKS[current.id].bpm||0, at:TRACKS[current.id].at, t:current.time()-(ctx.outputLatency||ctx.baseLatency||0) }; },
    seam(kind){                         // шов начался: эфир между станциями, играющий трек тянется (не обрывается)
      dialStart(kind);
      if(current&&current.bend) current.bend(-180,kind==='ring'?1.8:0.8);
    },
    seamEnd(){                          // прибыл или шагнул назад: эфир сходит, трек выправляется
      dialStop(1.2);
      if(current&&current.bend) current.bend(0,1.6);
    },
    setVolume(f){                       // звук мира: 1 — как задумано, 0.4 — тихо, 0 — без звука
      if(AUTO) return;                  // на пепелище эфир молчит, а примерять трек надо и там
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
  // руки автобегалки: own — файл автора на место (null — снять); play — сразу и с начала, нет файла — тишина; next — открыть загодя; len — сколько секунд в треке, что играет (не знаем — null); dumb — браузер держит звук, пока не нажмут;
  // onend = f(id, нет ли файла) — трек кончился
  if(AUTO) window.ArdetAudio.auto={
    own(id,file){ if(!TRACKS[id]) return; if(file) own.set(id,file); else own.delete(id); none.delete(id); if(soon&&soon.id===id){ if(soon.P) soon.P.stop(); soon=null; } },
    play(id){ if(ctx&&TRACKS[id]) hardSwitch(id); }, stop(){ window.ArdetAudio.halt(); }, next(id){ warm(id).catch(()=>{ soon=null; }); },
    get len(){ return current&&current.len?current.len():null; }, get busy(){ return !!loadingId; }, get dumb(){ return !!ctx&&ctx.state!=='running'; }, set onend(f){ onend=f; },
  };

  // ═══ МОБИЛЬНЫЙ ФУЛЛСКРИН ═══
  window.ArdetFS={
    enter(){
      if(AUTO) return;                          // автобегалка сама на весь экран не уходит: в окно бросают файлы
      const el=document.documentElement;
      const rq=el.requestFullscreen||el.webkitRequestFullscreen||el.msRequestFullscreen;
      if(rq){ try{ rq.call(el,{navigationUI:'hide'}); }catch(e){ try{rq.call(el);}catch(e2){} } }
      if(screen.orientation&&screen.orientation.lock)
        screen.orientation.lock('landscape').catch(()=>{});
    },
    get active(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); },
  };
})();
