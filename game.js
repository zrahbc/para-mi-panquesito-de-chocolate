/* KURAYAMI.EXE — The Last Visitor
   Vanilla JS / Canvas 2D. Replace optional files in assets/ to customize the art/audio. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const canvas = $("scene"), ctx = canvas.getContext("2d");
  const scareCanvas = $("scareCanvas"), sctx = scareCanvas.getContext("2d");
  const intro = $("intro"), game = $("game"), reward = $("reward");
  const puzzleArea = $("puzzleArea"), feedback = $("feedback");
  const YT_ID = "vbLLon6_PI4";
  const state = { level:0, lives:3, started:false, busy:false, audioCtx:null, master:null, yt:null,
    ytReady:false, ytQueued:false, elapsedTimer:null, clockTimer:null, roomMemory:null, paused:false };

  const levels = [
    {name:"ROOM 01 / 04", caption:"LA HABITACIÓN RECUERDA.", story:"El papel de arroz está rasgado. Cuatro marcas sobreviven junto al altar. Observa las vetas y los símbolos: el orden está escrito en la habitación, no en la pantalla.", type:"symbols"},
    {name:"ROOM 02 / 04", caption:"EL MECANISMO SIGUE CALIENTE.", story:"Un pestillo antiguo tiene cuatro placas. La nota dice: «Primero lo que crece, después lo que arde; la lluvia precede al silencio». Ordena los signos según la pista.", type:"logic"},
    {name:"ROOM 03 / 04", caption:"ALGO CAMBIÓ MIENTRAS PARPADEABAS.", story:"Mira la habitación durante unos segundos. Después la luz se irá. Identifica qué objeto desapareció. No confíes en el reflejo.", type:"memory"},
    {name:"ROOM 04 / 04", caption:"LA SALIDA ESTÁ DEL OTRO LADO.", story:"Las habitaciones dejaron cuatro fragmentos. La puerta final pregunta por la secuencia que abre el archivo: reúne lo que aprendiste y no mires atrás.", type:"final"}
  ];

  function show(which){[intro,game,reward].forEach(el=>el.classList.add("hidden"));which.classList.remove("hidden");}
  function setFeedback(text,kind=""){feedback.textContent=text;feedback.className="feedback "+kind;}
  function initAudio(){
    if(!state.audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(AC){state.audioCtx=new AC();state.master=state.audioCtx.createGain();state.master.gain.value=.22;state.master.connect(state.audioCtx.destination);}}
    if(state.audioCtx?.state==="suspended")state.audioCtx.resume();
  }
  function loadYouTube(){
    if(window.YT&&window.YT.Player){createPlayer();return;}
    if(state.ytQueued)return;state.ytQueued=true;
    window.onYouTubeIframeAPIReady=()=>{state.ytReady=true;createPlayer();};
    const tag=document.createElement("script");tag.src="https://www.youtube.com/iframe_api";document.head.appendChild(tag);
  }
  function createPlayer(){
    if(state.yt||!window.YT?.Player)return;
    state.yt=new YT.Player("youtubeHost",{height:"200",width:"200",videoId:YT_ID,playerVars:{autoplay:0,controls:0,loop:1,playlist:YT_ID,playsinline:1,rel:0},events:{onReady:()=>{state.ytReady=true;if(state.started)playMusic();},onError:()=>setFeedback("AUDIO EXTERNO NO DISPONIBLE. EL ARCHIVO CONTINÚA.")}});
  }
  function playMusic(){
    if(state.yt?.playVideo){try{state.yt.setVolume(48);state.yt.playVideo();}catch(e){}}
  }
  function pauseMusic(){try{state.yt?.pauseVideo?.();}catch(e){}}
  function resumeMusic(){if(state.started&&!state.busy)playMusic();}
  function tone(freq,duration,type="sine",volume=.08,detune=0){
    if(!state.audioCtx)return;
    const t=state.audioCtx.currentTime,osc=state.audioCtx.createOscillator(),gain=state.audioCtx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.detune.value=detune;

   osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.detune.value=detune;
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain);gain.connect(state.master);osc.start(t);osc.stop(t+duration+.03);
  }
  function uiSound(){tone(660,.07,"square",.025);tone(330,.1,"sine",.018);}
  function scream(){
    initAudio();
    if(state.audioCtx){
      const t=state.audioCtx.currentTime;
      [73,79,118,233].forEach((f,i)=>{const o=state.audioCtx.createOscillator(),g=state.audioCtx.createGain(),filter=state.audioCtx.createBiquadFilter();
        o.type=i%2?"sawtooth":"triangle";o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*2.8,t+.18);o.frequency.exponentialRampToValueAtTime(f*.65,t+1.05);
        filter.type="lowpass";filter.frequency.value=1200+i*500;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18/(i+1),t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+1.15);
        o.connect(filter);filter.connect(g);g.connect(state.master);o.start(t);o.stop(t+1.2);});
      // Short noise burst for a harsh, distorted impact.
      const n=Math.floor(state.audioCtx.sampleRate*.65),buf=state.audioCtx.createBuffer(1,n,state.audioCtx.sampleRate),data=buf.getChannelData(0);
      for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);
      const src=state.audioCtx.createBufferSource(),ng=state.audioCtx.createGain();src.buffer=buf;ng.gain.value=.16;src.connect(ng);ng.connect(state.master);src.start();
    }
    const external=new Audio("assets/audio/jumpscare.mp3");external.volume=.85;
    external.onerror=()=>{const wav=new Audio("assets/audio/jumpscare.wav");wav.volume=.85;wav.play().catch(()=>{});};
    external.play().catch(()=>{});
  }
  function startGame(){
    initAudio();state.started=true;state.level=0;state.lives=3;state.busy=false;state.roomMemory=null;
    loadYouTube();show(game);playMusic();renderLevel();
  }
  function updateHUD(){
    $("levelLabel").textContent=levels[state.level].name;
    $("livesValue").textContent=Array.from({length:3},(_,i)=>i<state.lives?"♥":"♡").join(" ");
    $("sceneCaption").textContent=levels[state.level].caption;
  }
  function renderLevel(){
    state.busy=false;updateHUD();$("storyText").textContent=levels[state.level].story;
    puzzleArea.innerHTML="";setFeedback("ESPERANDO ENTRADA...");
    drawScene(state.level);
    if(state.level===0)renderSymbols();
    if(state.level===1)renderLogic();
    if(state.level===2)renderMemory();
    if(state.level===3)renderFinal();
  }
  function addButton(label,fn){const b=document.createElement("button");b.textContent=label;b.className="choice-button";b.addEventListener("click",()=>{uiSound();fn();});puzzleArea.appendChild(b);return b;}
  function addInput(placeholder,max=16){const i=document.createElement("input");i.placeholder=placeholder;i.maxLength=max;i.autocomplete="off";i.spellcheck=false;puzzleArea.appendChild(i);return i;}
  function submitButton(label,fn){addButton(label,fn);}
  function wrong(){
    if(state.busy)return;state.lives--;updateHUD();state.busy=true;pauseMusic();setFeedback("ERROR 0x13 — ALGO HA NOTADO TU PRESENCIA.","error");
    triggerScare(state.lives<=0);
  }
  function triggerScare(gameOver){
    drawScareFace();
    $("scare").classList.remove("hidden");scream();
    setTimeout(()=>{
      $("scare").classList.add("hidden");
      if(gameOver){resetToTitle();}
      else{state.busy=false;renderLevel();resumeMusic();}
    },1450);
  }
  function resetToTitle(){
    state.started=false;state.level=0;state.lives=3;state.busy=false;pauseMusic();
    if(state.elapsedTimer){clearInterval(state.elapsedTimer);state.elapsedTimer=null;}
    show(intro);
  }
  function correct(message){
    setFeedback(message,"good");state.busy=true;pauseMusic();
    setTimeout(()=>{state.level++;if(state.level>=4)finishGame();else{renderLevel();resumeMusic();}},1000);
  }

 // Level 1: Four observed marks on the hanging paper spell 3142.
  function renderSymbols(){
    const input=addInput("Introduce los cuatro dígitos…",4);input.inputMode="numeric";
    submitButton("CONFIRMAR",()=>input.value.trim()==="3142"?correct("LOS TRAZOS COINCIDEN. LA PARED CEDE."):wrong());
  }
  // Level 2: Logical order is leaf / flame / rain / silence = 2-4-1-3.
  function renderLogic(){
    const select=document.createElement("select");select.setAttribute("aria-label","Orden de las placas");
    select.innerHTML='<option value="">Selecciona el orden correcto…</option><option value="2413">Hoja → Llama → Lluvia → Silencio</option><option value="2143">Hoja → Lluvia → Llama → Silencio</option><option value="4213">Llama → Hoja → Lluvia → Silencio</option><option value="2431">Hoja → Llama → Silencio → Lluvia</option>';
    puzzleArea.appendChild(select);submitButton("ACCIONAR PESTILLO",()=>select.value==="2413"?correct("EL MECANISMO GIRA. ALGO RESPONDE DESDE ABAJO."):wrong());
  }
  // Level 3: Objects are shown, then one is removed; the player recalls the missing item.
  function renderMemory(){
    const objects=["LINTERNA","CAMPANA","MUÑECA","LLAVE"];const missing=objects[Math.floor(Math.random()*objects.length)];state.roomMemory=missing;
    const display=document.createElement("div");display.className="memory-display";display.textContent=objects.join("   ·   ");display.style.cssText="width:100%;padding:13px 5px;color:#c6b99f;border:1px dashed #6b6254;text-align:center;font-size:12px;letter-spacing:1px";
    puzzleArea.appendChild(display);setFeedback("OBSERVA. LOS RECUERDOS DURAN POCO…");
    setTimeout(()=>{if(!state.started||state.level!==2)return;display.textContent="";display.style.borderColor="transparent";setFeedback("¿QUÉ OBJETO FUE BORRADO?");const choices=objects.filter(x=>x!==missing).concat([missing]).sort(()=>Math.random()-.5);choices.forEach(x=>addButton(x,()=>x===missing?correct("LO RECORDABAS. PERO ELLA TAMBIÉN TE RECUERDA."):wrong()));},3300);
  }
  // Level 4 synthesizes clues: level 1 code + level 2 sequence's first digit + level 3 clue (randomized).
  function renderFinal(){
    const hint=document.createElement("p");hint.style.cssText="width:100%;font-size:11px;color:#9f988b;line-height:1.5";hint.textContent="La última cerradura pide el código de la primera habitación, seguido del primer número del orden de placas.";puzzleArea.appendChild(hint);
    const input=addInput("Código final de cinco cifras…",5);input.inputMode="numeric";
    submitButton("ABRIR LA SALIDA",()=>input.value.trim()==="31432"?correct("LA PUERTA SE ABRE HACIA UNA PÁGINA EN BLANCO."):wrong());
  }
  function finishGame(){
    pauseMusic();show(reward);startCounter();
  }
  function startCounter(){
    if(state.elapsedTimer)clearInterval(state.elapsedTimer);
    const start=new Date(2026,9,3,0,0,0,0);
    const update=()=>{let ms=Date.now()-start.getTime();const future=ms<0;ms=Math.abs(ms);
      const total=Math.floor(ms/1000),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),mins=Math.floor(total%3600/60),secs=total%60;
      $("elapsed").textContent=(future?"FALTAN ":"")+`${days} días · ${String(hours).padStart(2,"0")}:${String(mins).padStart(2,"0")}:${String(secs).padStart(2,"0")}`;};
    update();state.elapsedTimer=setInterval(update,1000);
  }

  // Procedural 2D scene painting: layered gradients, grain, aged surfaces and hand-drawn props.
  function seededNoise(seed){let x=seed;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};}
  function drawScene(level){
    const w=canvas.width,h=canvas.height,r=seededNoise(100+level);
    ctx.clearRect(0,0,w,h);
    const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,["#222322","#1d2221","#202020","#191c20"][level]);bg.addColorStop(.65,"#111313");bg.addColorStop(1,"#08090a");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    // wall paneling, water stains and paper fibers
    for(let i=0;i<1300;i++){const x=r()*w,y=r()*h,alpha=r()*.12;ctx.fillStyle=`rgba(${r()>.5?170:20},${r()>.5?155:25},${r()>.5?130:25},${alpha})`;ctx.fillRect(x,y,1+r()*4,1+r()*3);}
    ctx.strokeStyle="#514d42";ctx.lineWidth=3;
    for(let x=25;x<w;x+=150){ctx.beginPath();ctx.moveTo(x,20);ctx.lineTo(x-4,h-55);ctx.stroke();}
    // floor boards
    ctx.fillStyle="#171513";ctx.fillRect(0,h-112,w,112);
    for(let y=h-105;y<h;y+=25){ctx.strokeStyle="#393128";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y+((y%2)*2));ctx.stroke();}
    for(let x=0;x<w;x+=180){ctx.strokeStyle="#29251f";ctx.beginPath();ctx.moveTo(x,h-110);ctx.lineTo(x+35,h);ctx.stroke();}
    // shoji panel
    const sx=level===1?110:80,sy=55,sw=level===2?340:300,sh=300;
    const paper=ctx.createLinearGradient(sx,sy,sx+sw,sy+sh);paper.addColorStop(0,"#746f5d");paper.addColorStop(.5,"#b0a58a");paper.addColorStop(1,"#625d51");

   ctx.fillStyle=paper;ctx.fillRect(sx,sy,sw,sh);ctx.strokeStyle="#302d28";ctx.lineWidth=12;ctx.strokeRect(sx,sy,sw,sh);
    ctx.lineWidth=5;for(let x=sx+sw/3;x<sx+sw;x+=sw/3){ctx.beginPath();ctx.moveTo(x,sy);ctx.lineTo(x,sy+sh);ctx.stroke();}
    for(let y=sy+sh/3;y<sy+sh;y+=sh/3){ctx.beginPath();ctx.moveTo(sx,y);ctx.lineTo(sx+sw,y);ctx.stroke();}
    // water damage and torn fibers
    for(let i=0;i<40;i++){let x=sx+r()*sw,y=sy+r()*sh;ctx.strokeStyle=`rgba(38,34,28,${r()*.24})`;ctx.lineWidth=1+r()*5;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+15,y+12,x-12,y+26,x+r()*20,y+42);ctx.stroke();}
    // low altar and old lacquer box
    drawWoodenCabinet(565,300,235,150,r);
    if(level===0)drawKanjiClues(r);
    if(level===1)drawSwitchMechanism(r);
    if(level===2)drawMemoryObjects(r);
    if(level===3)drawExitDoor(r);
    // vignette
    const vg=ctx.createRadialGradient(w/2,h/2,90,w/2,h/2,590);vg.addColorStop(.35,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.82)");ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
    // subtle film scratches
    for(let i=0;i<25;i++){const x=r()*w;ctx.strokeStyle=`rgba(210,205,185,${r()*.12})`;ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+(r()-.5)*9,h);ctx.stroke();}
  }
  function drawWoodenCabinet(x,y,w,h,r){
    const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,"#5a4030");g.addColorStop(.5,"#241b16");g.addColorStop(1,"#100e0d");
    ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.strokeStyle="#80664c";ctx.lineWidth=5;ctx.strokeRect(x+3,y+3,w-6,h-6);
    for(let i=0;i<18;i++){let yy=y+10+r()*(h-20);ctx.strokeStyle=`rgba(180,130,83,${r()*.17})`;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+8,yy);ctx.bezierCurveTo(x+65,yy-8,x+130,yy+8,x+w-8,yy-3);ctx.stroke();}
    ctx.strokeStyle="#9b805d";ctx.lineWidth=3;ctx.strokeRect(x+18,y+20,w-36,h-40);
    ctx.fillStyle="#a28a63";ctx.beginPath();ctx.arc(x+w/2,y+h/2,6,0,Math.PI*2);ctx.fill();
  }
  function drawKanjiClues(r){
    const marks=["三","一","四","二"];ctx.font="bold 48px serif";ctx.textAlign="center";
    marks.forEach((m,i)=>{ctx.save();ctx.translate(440+i*88,125+(i%2)*18);ctx.rotate((r()-.5)*.08);ctx.fillStyle="#29231d";ctx.shadowColor="#17120f";ctx.shadowBlur=4;ctx.fillText(m,0,0);ctx.restore();});
    ctx.fillStyle="#b7aa8e";ctx.font="16px serif";ctx.fillText("3   1   4   2",595,245);
    ctx.textAlign="left";
  }
  function drawSwitchMechanism(r){
    const labels=["雨","火","葉","無"];labels.forEach((m,i)=>{const x=465+i*91,y=170;ctx.save();ctx.translate(x,y);ctx.fillStyle="#514337";ctx.fillRect(-29,-36,58,76);ctx.strokeStyle="#a58b65";ctx.lineWidth=3;ctx.strokeRect(-25,-32,50,68);ctx.fillStyle="#c1b18f";ctx.font="30px serif";ctx.textAlign="center";ctx.fillText(m,0,10);ctx.restore();});
    ctx.strokeStyle="#9b8869";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(448,245);ctx.lineTo(760,245);ctx.stroke();
  }
  function drawMemoryObjects(r){
    // Objects are intentionally distinct, richly shaded silhouettes rather than primitive tokens.
    drawLantern(500,180);drawBell(620,200);drawDoll(720,175);drawKey(835,250);
  }
  function drawLantern(x,y){
    const g=ctx.createRadialGradient(x,y,5,x,y,55);g.addColorStop(0,"#e7b978");g.addColorStop(.3,"#a15b35");g.addColorStop(1,"#241512");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,30,48,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#2b2119";ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(x,y,30,48,0,0,Math.PI*2);ctx.stroke();for(let i=-2;i<=2;i++){ctx.strokeStyle="#493225";ctx.beginPath();ctx.moveTo(x+i*10,y-39);ctx.lineTo(x+i*10,y+39);ctx.stroke();}
  }
  function drawBell(x,y){
    const g=ctx.createLinearGradient(x-25,y-30,x+25,y+40);g.addColorStop(0,"#c8b58a");g.addColorStop(.5,"#66573c");g.addColorStop(1,"#211e18");ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-22,y+25);ctx.quadraticCurveTo(x-17,y-30,x,y-35);ctx.quadraticCurveTo(x+17,y-30,x+22,y+25);ctx.closePath();ctx.fill();ctx.strokeStyle="#b4a17a";ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(x,y+26,7,0,Math.PI*2);ctx.fill();
  }
  function drawDoll(x,y){

   ctx.save();ctx.translate(x,y);ctx.fillStyle="#b9a78d";ctx.beginPath();ctx.ellipse(0,-20,19,25,.1,0,Math.PI*2);ctx.fill();ctx.fillStyle="#241c19";ctx.beginPath();ctx.ellipse(-7,-23,3,5,0,0,Math.PI*2);ctx.ellipse(7,-23,3,5,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#552c2a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,-9);ctx.lineTo(5,-9);ctx.stroke();ctx.fillStyle="#40302a";ctx.beginPath();ctx.moveTo(-22,5);ctx.quadraticCurveTo(0,-2,22,5);ctx.lineTo(28,62);ctx.lineTo(-28,62);ctx.closePath();ctx.fill();ctx.restore();
  }
  function drawKey(x,y){
    ctx.save();ctx.translate(x,y);ctx.rotate(-.45);ctx.strokeStyle="#c2a875";ctx.lineWidth=8;ctx.beginPath();ctx.arc(0,-18,16,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(0,58);ctx.lineTo(20,58);ctx.moveTo(0,37);ctx.lineTo(15,37);ctx.stroke();ctx.restore();
  }
  function drawExitDoor(r){
    const x=650,y=65,w=205,h=380;const g=ctx.createLinearGradient(x,y,x+w,y);g.addColorStop(0,"#161513");g.addColorStop(.5,"#4b3930");g.addColorStop(1,"#100e0d");ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.strokeStyle="#8a7056";ctx.lineWidth=8;ctx.strokeRect(x,y,w,h);
    ctx.strokeStyle="#241d19";ctx.lineWidth=4;ctx.strokeRect(x+25,y+30,w-50,h-60);ctx.fillStyle="#a38c67";ctx.beginPath();ctx.arc(x+w-35,y+h/2,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#c1b79f";ctx.font="17px serif";ctx.fillText("出口",x+72,y+90);
    // shadow under the door
    const sh=ctx.createRadialGradient(x+w/2,y+h,5,x+w/2,y+h,130);sh.addColorStop(0,"rgba(0,0,0,.8)");sh.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=sh;ctx.fillRect(x-80,y+h-20,w+160,130);
  }

  function drawScareFace(){
    const w=scareCanvas.width,h=scareCanvas.height;const r=seededNoise(Date.now()%100000);
    sctx.fillStyle="#050203";sctx.fillRect(0,0,w,h);
    const halo=sctx.createRadialGradient(480,270,20,480,270,430);halo.addColorStop(0,"#4b2524");halo.addColorStop(.5,"#170d10");halo.addColorStop(1,"#000");sctx.fillStyle=halo;sctx.fillRect(0,0,w,h);
    // Hair: many irregular ink strands around the skull.
    for(let i=0;i<280;i++){const a=r()*Math.PI*2,rad=175+r()*110,x=480+Math.cos(a)*rad,y=270+Math.sin(a)*rad*1.12;sctx.strokeStyle=`rgba(${15+r()*30},${8+r()*12},${12+r()*18},${.35+r()*.55})`;sctx.lineWidth=2+r()*9;sctx.beginPath();sctx.moveTo(480+Math.cos(a)*135,270+Math.sin(a)*155);sctx.quadraticCurveTo(x-40,y+30,x,y+80);sctx.stroke();}
    const face=sctx.createRadialGradient(450,210,20,480,280,250);face.addColorStop(0,"#c1b7a5");face.addColorStop(.45,"#756a62");face.addColorStop(.8,"#292326");face.addColorStop(1,"#080609");
    sctx.fillStyle=face;sctx.beginPath();sctx.moveTo(330,135);sctx.bezierCurveTo(370,65,590,65,640,160);sctx.bezierCurveTo(690,300,610,450,500,480);sctx.bezierCurveTo(390,455,285,315,330,135);sctx.fill();
    // Hollow eye sockets and wet pupils.
    [-1,1].forEach(side=>{const x=480+side*82;sctx.fillStyle="#080407";sctx.beginPath();sctx.ellipse(x,235,54,38,side*.12,0,Math.PI*2);sctx.fill();sctx.fillStyle="#b3262d";sctx.shadowColor="#ff001e";sctx.shadowBlur=25;sctx.beginPath();sctx.ellipse(x+side*5,238,12,22,0,0,Math.PI*2);sctx.fill();sctx.shadowBlur=0;sctx.fillStyle="#050204";sctx.beginPath();sctx.arc(x+side*5,238,6,0,Math.PI*2);sctx.fill();});
    // Nose, cheek cuts, stretched mouth with irregular teeth.
    sctx.fillStyle="#30272a";sctx.beginPath();sctx.moveTo(480,250);sctx.lineTo(450,330);sctx.lineTo(492,341);sctx.closePath();sctx.fill();
    sctx.fillStyle="#070305";sctx.beginPath();sctx.moveTo(380,355);sctx.quadraticCurveTo(480,315,585,355);sctx.quadraticCurveTo(500,455,395,385);sctx.closePath();sctx.fill();
    for(let i=0;i<13;i++){const x=395+i*13,y=357+Math.sin(i*.7)*7;sctx.fillStyle=i%2?"#b7aa9b":"#e0d4c0";sctx.beginPath();sctx.moveTo(x,y);sctx.lineTo(x+7,y+25+r()*9);sctx.lineTo(x+13,y+2);sctx.fill();}
    for(let i=0;i<60;i++){const x=320+r()*320,y=120+r()*320;sctx.strokeStyle=`rgba(15,5,8,${r()*.5})`;sctx.lineWidth=1+r()*3;sctx.beginPath();sctx.moveTo(x,y);sctx.lineTo(x+(r()-.5)*22,y+r()*25);sctx.stroke();}
    sctx.fillStyle="rgba(180,0,15,.13)";sctx.fillRect(0,0,w,h);
    for(let i=0;i<800;i++){sctx.fillStyle=`rgba(255,255,255,${r()*.08})`;sctx.fillRect(r()*w,r()*h,1+r()*3,1);}
  }

  $("enterBtn").addEventListener("click",()=>{uiSound();startGame();});
  $("againBtn").addEventListener("click",()=>{if(state.elapsedTimer){clearInterval(state.elapsedTimer);state.elapsedTimer=null;}pauseMusic();state.started=false;show(intro);});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&state.started){if(state.paused){state.paused=false;resumeMusic();setFeedback("AUDIO REANUDADO.");}else{state.paused=true;pauseMusic();setFeedback("AUDIO EN PAUSA. PULSA ESC PARA REANUDAR.");}}});
  function updateClock(){const d=new Date();$("clockLabel").textContent=[d.getHours(),d.getMinutes(),d.getSeconds()].map(v=>String(v).padStart(2,"0")).join(":");}
  updateClock();state.clockTimer=setInterval(updateClock,1000);
  // Optional local ambience loop can be added as assets/audio/ambience.mp3 and started by the browser after entry.
  // The YouTube player remains the requested background track; local audio is reserved for effects.
})();
