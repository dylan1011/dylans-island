/*
 * Dylan's Island · 3D engine (three.js r128)
 * Content lives in content.js. Platform services live in
 * monitor.js, realtime.js, perf.js and shell.js.
 */
(function(){
"use strict";
/* Text resume requested (?static=1): do not start the 3D engine at all. */
if(/[?&]static=1(&|$)/.test(location.search)){ window.__islandFallback='request'; return; }
/* ===== shared: data, project modal, mini-games, quick view ===== */
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

var PCAT=[['all','All'],['sys','Systems & backend'],['ai','AI / ML'],['data','Data & IoT']];
var STL={prog:'In progress',ship:'Shipped',arch:'Archived'};


/* ---------- project modal ---------- */
var modalOpen=false, mCleanup=null, mLastFocus=null;
function openSheet(kick,title,sub,top,html){
  mLastFocus=document.activeElement;
  $('mTop').style.background=top; $('mKick').textContent=kick; $('mTitle').textContent=title; $('mSub').textContent=sub||'';
  $('mBody').innerHTML=html; $('modal').hidden=false; modalOpen=true; $('mClose').focus();
}
function openProject(id){
  var p=PJ.filter(function(x){return x.id===id;})[0]; if(!p) return;
  var h='<div class="row-btns"><span class="badge '+p.st+'">'+STL[p.st]+(p.st==='arch'?' · was live':'')+'</span>'+(p.metric?'<span class="metric">'+esc(p.metric)+'</span>':'')+'</div>';
  h+='<p>'+esc(p.ctx||p.text)+'</p>';
  if(p.pts&&p.pts.length) h+='<ul class="m-pts">'+p.pts.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>';
  if(p.game) h+='<div id="gameSlot"></div>';
  h+='<div class="loot">'+p.tags.map(function(t){return '<span class="item">'+esc(t)+'</span>';}).join('')+'</div>';
  h+='<div class="row-btns">'+(p.link?'<a class="pbtn" href="'+p.link+'" target="_blank" rel="noopener">View on GitHub ↗</a>':'')+(p.note?'<span class="item">'+esc(p.note)+'</span>':'')+'</div>';
  openSheet('PROJECT · '+STL[p.st].toUpperCase(),p.t,p.sub,'linear-gradient(120deg,'+p.c1+','+p.c2+')',h);
  mCleanup=p.game?GAMES[p.game]($('gameSlot')):null;
}
function closeModal(){ if(!modalOpen) return; if(mCleanup){mCleanup();mCleanup=null;} $('modal').hidden=true; modalOpen=false; if(mLastFocus&&mLastFocus.focus) mLastFocus.focus(); }
function openQuick(){
  var h='<div class="qv">';
  h+='<div class="qv-sec"><h3>Dylan Butelho</h3><p>Software Engineer · backend, distributed systems, AI agents. M.S. Computer Science, Syracuse University (May 2026). Open to full-time SWE, AI/ML and DevOps roles in the US.</p>'
    +'<p class="qv-links"><span>'+esc(EMAIL)+'</span> · <a href="https://github.com/dylan1011" target="_blank" rel="noopener">github.com/dylan1011</a> · <a href="https://dylanbutelho.vercel.app" target="_blank" rel="noopener">dylanbutelho.vercel.app</a></p></div>';
  h+='<div class="qv-sec"><h4>Projects</h4>'+PJ.map(function(p){ return '<div class="qv-row"><button type="button" class="qv-open" data-p="'+p.id+'">'+esc(p.t)+'</button><span class="badge '+p.st+'">'+STL[p.st]+'</span><span class="qv-l">'+esc(p.line)+(p.metric?' · '+esc(p.metric):'')+'</span><span class="qv-t">'+p.tags.map(esc).join(', ')+'</span></div>'; }).join('')+'</div>';
  h+='<div class="qv-sec"><h4>Experience</h4>'+JOBS.map(function(j){ return '<div class="qv-job"><b>'+esc(j.role)+', '+esc(j.org)+'</b><span>'+j.from+' – '+j.to+' · '+esc(j.where)+'</span><ul>'+j.pts.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>'; }).join('')+'</div>';
  h+='<div class="qv-sec"><h4>Skills</h4>'+SK.map(function(g){ return '<p class="qv-sk"><b>'+esc(g.g)+':</b> '+g.s.map(esc).join(', ')+'</p>'; }).join('')+'</div>';
  h+='<div class="qv-sec"><h4>Education & certifications</h4><p>M.S. Computer Science, Syracuse University, 2026 · B.E. Information Technology, University of Mumbai, 2023</p><p>SnowPro Core (COF-C03) · AWS Certified AI Practitioner (AIF-C01) · <i class="ip">AWS Developer Associate (In Progress)</i> · Cisco Python Essentials 1 & 2 · Cisco Data Science Essentials</p></div>';
  h+='</div>';
  openSheet('QUICK VIEW · FOR RECRUITERS','Everything on one page','The whole site in one place. Click a project to open it.','linear-gradient(120deg,var(--q1),var(--q2))',h);
  [].forEach.call($('mBody').querySelectorAll('.qv-open'),function(b){ b.addEventListener('click',function(){ closeModal(); openProject(b.dataset.p); }); });
}
function wireModal(){
  $('mClose').addEventListener('click',closeModal);
  $('modal').addEventListener('click',function(e){ if(e.target===$('modal')) closeModal(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeModal(); });
}

/* ---------- mini-games ---------- */
var GAMES={};
GAMES.orderbook=function(root){
  var LIMIT=15, mid=10050, asks=[], bids=[], st={lots:[],realized:0}, log=[], halted=false, msg='';
  function build(){ asks=[];bids=[]; for(var i=1;i<=5;i++){ asks.push({p:mid+i,q:1+Math.floor(Math.random()*5)}); bids.push({p:mid-i,q:1+Math.floor(Math.random()*5)}); } }
  function apply(o,side,p){ var s=side==='B'?1:-1; if(o.lots.length&&o.lots[0].s===-s){ var lot=o.lots.shift(); o.realized+= s===1?(lot.p-p):(p-lot.p); } else o.lots.push({s:s,p:p}); }
  function unreal(){ return st.lots.reduce(function(a,l){ return a+l.s*(mid-l.p); },0); }
  function pos(){ return st.lots.reduce(function(a,l){return a+l.s;},0); }
  function check(){ if(!halted && st.realized+unreal()<=-LIMIT){ halted=true; log.push({n:log.length+1,k:'HALT'}); } }
  function trade(side){
    if(halted) return; if(Math.abs(pos()+(side==='B'?1:-1))>8){ msg='Position limit is 8 lots in this demo.'; draw(); return; }
    var book=side==='B'?asks:bids, lvl=book[0]; apply(st,side,lvl.p); lvl.q--;
    if(lvl.q<=0){ book.shift(); book.push({p:side==='B'?book[book.length-1].p+1:book[book.length-1].p-1,q:3}); }
    log.push({n:log.length+1,k:'FILL',side:side,p:lvl.p}); msg=''; check(); draw();
  }
  function replay(){
    var o={lots:[],realized:0}, n=0; log.forEach(function(e){ if(e.k==='FILL'){ apply(o,e.side,e.p); n++; } });
    var ok=o.realized===st.realized && JSON.stringify(o.lots)===JSON.stringify(st.lots);
    msg=(ok?'✓ Replayed '+n+' fill events. Rebuilt state matches: ':'Mismatch after replay: ')+'position '+o.lots.reduce(function(a,l){return a+l.s;},0)+', realized '+o.realized+' ticks.'; draw();
  }
  function reset(){ st={lots:[],realized:0}; log=[]; halted=false; msg='Session reset.'; build(); draw(); }
  function cls(v){ return v>0?'pos':v<0?'neg':''; } function sgn(v){ return (v>0?'+':'')+v; }
  function draw(){
    var mq=Math.max.apply(null,asks.concat(bids).map(function(l){return l.q;}));
    root.querySelector('.book').innerHTML=asks.slice().reverse().map(function(l){ return '<div class="lvl a"><i style="width:'+(l.q/mq*100)+'%"></i><span>ASK '+l.p+'</span><span>'+l.q+'</span></div>'; }).join('')+'<div class="lvl mid"><span>MID '+mid+'</span><span>ticks</span></div>'+bids.map(function(l){ return '<div class="lvl b"><i style="width:'+(l.q/mq*100)+'%"></i><span>BID '+l.p+'</span><span>'+l.q+'</span></div>'; }).join('');
    var u=unreal(), tot=st.realized+u;
    root.querySelector('.obS').innerHTML='<div class="stat"><small>Position</small><b class="'+cls(pos())+'">'+sgn(pos())+'</b></div><div class="stat"><small>Realized PnL (FIFO)</small><b class="'+cls(st.realized)+'">'+sgn(st.realized)+'</b></div><div class="stat"><small>Unrealized PnL</small><b class="'+cls(u)+'">'+sgn(u)+'</b></div><div class="stat"><small>Loss limit</small><b class="'+(tot<=-LIMIT*0.6?'neg':'')+'">'+sgn(tot)+' / -'+LIMIT+'</b></div>';
    root.querySelector('.log').innerHTML=(log.length?log.slice().reverse().map(function(e){ return e.k==='HALT'?'<div class="bad">#'+e.n+' KILL SWITCH · trading halted</div>':'<div class="e">#'+e.n+' FILL '+(e.side==='B'?'BUY':'SELL')+' 1 @ '+e.p+'</div>'; }).join(''):'<div class="e">Event log is empty. Place an order.</div>')+(msg?'<div class="ok">'+esc(msg)+'</div>':'');
    root.querySelector('.halt').classList.toggle('on',halted);
    [].forEach.call(root.querySelectorAll('[data-t]'),function(b){ b.disabled=halted; });
  }
  root.innerHTML='<div class="game"><div class="game-h"><b>▶ Try it: hit the matching engine</b><span>Toy version in your browser. Prices are integer ticks.</span></div><div class="halt">KILL SWITCH TRIPPED · loss limit hit · trading halted</div><div class="ob"><div class="book"></div><div style="display:grid;gap:12px;align-content:start"><div class="row-btns"><button class="pbtn" type="button" data-t="B">BUY 1 @ market</button><button class="pbtn" type="button" data-t="S">SELL 1 @ market</button></div><div class="stats obS"></div><div class="row-btns"><button class="pbtn obR" type="button">↻ Replay event log</button><button class="pbtn obX" type="button">Reset</button></div></div></div><div class="log" aria-live="polite"></div></div>';
  [].forEach.call(root.querySelectorAll('[data-t]'),function(b){ b.addEventListener('click',function(){ trade(b.dataset.t); }); });
  root.querySelector('.obR').addEventListener('click',replay); root.querySelector('.obX').addEventListener('click',reset);
  build(); draw();
  var id=setInterval(function(){ if(halted) return; mid+=Math.round((Math.random()-.5)*6); build(); check(); draw(); },1100);
  return function(){ clearInterval(id); };
};
GAMES.agents=function(root){
  var Q=[{q:'When is the next bus to South Campus?',a:'bus',ans:'Planner sent this to the Bus agent. In the real bot it fetched bus times through an MCP tool, then the router wrote the answer.'},
         {q:'When does spring break start?',a:'cal',ans:'Planner sent this to the Calendar agent, which read the academic calendar. The router turned it into one reply.'},
         {q:'How do I get a parking permit?',a:'wiki',ans:'Planner sent this to the Wiki agent, which searched the university wiki with RAG. The router cited the page.'}], timers=[];
  root.innerHTML='<div class="game"><div class="game-h"><b>▶ Try it: route a question</b><span>Demo of the routing path only. No live data.</span></div><div class="row-btns">'+Q.map(function(x,i){ return '<button class="pbtn" type="button" data-q="'+i+'">'+esc(x.q)+'</button>'; }).join('')+'</div><div class="flow"><div class="node nP">PLANNER</div><div class="farrow">→</div><div class="agents"><div class="node n-wiki">WIKI</div><div class="node n-bus">BUS</div><div class="node n-cal">CALENDAR</div><div class="node">+2 SPECIALISTS</div></div><div class="farrow">→</div><div class="node nR">ROUTER</div></div><p class="answer">Pick a question to watch it move through the agents.</p></div>';
  function clear(){ timers.forEach(clearTimeout); timers=[]; [].forEach.call(root.querySelectorAll('.node'),function(n){n.classList.remove('hot');}); }
  [].forEach.call(root.querySelectorAll('[data-q]'),function(b){ b.addEventListener('click',function(){
    clear(); [].forEach.call(root.querySelectorAll('[data-q]'),function(x){x.classList.toggle('on',x===b);});
    var x=Q[+b.dataset.q], ans=root.querySelector('.answer'), d=RM?0:450; ans.textContent='Thinking…';
    timers.push(setTimeout(function(){ root.querySelector('.nP').classList.add('hot'); },0));
    timers.push(setTimeout(function(){ root.querySelector('.nP').classList.remove('hot'); root.querySelector('.n-'+x.a).classList.add('hot'); },d));
    timers.push(setTimeout(function(){ root.querySelector('.n-'+x.a).classList.remove('hot'); root.querySelector('.nR').classList.add('hot'); },d*2));
    timers.push(setTimeout(function(){ ans.textContent=x.ans; },d*3));
  }); });
  return clear;
};
GAMES.methods=function(root){
  var M=[['SFT','Supervised fine-tuning. Train the model on example answers written for the task, so it learns the format and style first.'],['PPO','A reward model scores each answer, and reinforcement learning pushes the model toward higher scores while keeping it close to where it started.'],['DPO','Learn straight from pairs of a preferred and a rejected answer. No separate reward model is needed.'],['GRPO','Sample a group of answers for each prompt and score each one against the group average. No value model is needed.']];
  root.innerHTML='<div class="game"><div class="game-h"><b>▶ Pick a method</b><span>All four ran on SmolLM2-135M.</span></div><div class="row-btns" role="group" aria-label="Alignment methods">'+M.map(function(m,i){return '<button class="pbtn" type="button" aria-pressed="false" data-m="'+i+'">'+m[0]+'</button>';}).join('')+'</div><p class="answer"></p></div>';
  function pick(i){ [].forEach.call(root.querySelectorAll('[data-m]'),function(b){ var on=+b.dataset.m===i; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }); root.querySelector('.answer').textContent=M[i][1]; }
  [].forEach.call(root.querySelectorAll('[data-m]'),function(b){ b.addEventListener('click',function(){ pick(+b.dataset.m); }); });
  pick(0); return null;
};
function copyText(v,el){
  function done(t){ if(el){ el.textContent=t; setTimeout(function(){ el.textContent=''; },2200); } }
  try{ navigator.clipboard.writeText(v).then(function(){done('Copied');},function(){done('Select and copy');}); }catch(e){ done('Select and copy'); }
}


/* ================= SAVE + LOOK ================= */
var SKIN=['#f6d3b3','#eab894','#c98d5f','#a46a43','#7a4a2b','#5a3520'];
var HAIRC=['#2b1d14','#5a3825','#a0522d','#e0b84f','#d9d9d9','#e2574c','#3a7bd5','#8b6cff'];
var HAIRS=['short','spiky','long','bun','bald'];
var SHIRT=['#ff6b5b','#2fa8ff','#8b6cff','#2fc58f','#ffd23f','#ff7ab6','#2b2f3a','#ffffff'];
var PANTS=['#2b3a67','#3d3d3d','#7a5232','#2fa8ff','#8b6cff','#e8e8e8'];
var HATS=['none','cap','beanie','straw','crown'];
var KEY='dylan-island-v1';
var save={name:'',look:null,q:{},coins:[],fish:0,best:'',sound:true,seen:false,tm:'auto',wx:'auto',skyTip:0,siteTheme:'light',roomSeen:0,music:true,track:'breeze',sfxVol:.8,musVol:.5,lookTip:0};
try{ var raw=localStorage.getItem(KEY); if(raw){ var o=JSON.parse(raw); if(o&&typeof o==='object') for(var k in save) if(k in o) save[k]=o[k]; } }catch(e){}
function persist(){ try{ localStorage.setItem(KEY,JSON.stringify(save)); }catch(e){} }
function ri(n){ return Math.floor(Math.random()*n); }
function randomLook(){ return {s:ri(SKIN.length),hc:ri(HAIRC.length),hs:ri(4),sh:ri(SHIRT.length),pa:ri(PANTS.length),hat:ri(4),gl:Math.random()<.3?1:0}; }
function cleanLook(l){ l=l||{}; function c(v,n,d){ v=Math.floor(+v); return v>=0&&v<n?v:d; } return {s:c(l.s,SKIN.length,1),hc:c(l.hc,HAIRC.length,0),hs:c(l.hs,HAIRS.length,0),sh:c(l.sh,SHIRT.length,1),pa:c(l.pa,PANTS.length,0),hat:c(l.hat,HATS.length,0),gl:l.gl?1:0}; }
function cleanName(n){ return String(n||'').replace(/[^A-Za-z0-9 _.\-]/g,'').trim().slice(0,14); }
if(!save.look) save.look=randomLook();
save.look=cleanLook(save.look);
if(!save.name) save.name='Player'+(1000+ri(9000));

/* ================= GENERIC UI ================= */
var ovOpen=null;
function openOv(id){ closeOv(); ovOpen=id; $(id).hidden=false; var f=$(id).querySelector('input,button'); if(f) f.focus(); onOvOpen(id); }
function closeOv(){ if(!ovOpen) return; var id=ovOpen; $(id).hidden=true; ovOpen=null; onOvClose(id); }
[].forEach.call(document.querySelectorAll('.ov [data-close]'),function(b){ b.addEventListener('click',closeOv); });
[].forEach.call(document.querySelectorAll('.ov'),function(o){ if(o.id==='welcome') return; o.addEventListener('click',function(e){ if(e.target===o) closeOv(); }); });
var onOvOpen=function(){}, onOvClose=function(){};
wireModal();
function toast(html,ms){ var el=document.createElement('div'); el.className='toast chunk'; el.innerHTML=html; $('toasts').appendChild(el); setTimeout(function(){ el.classList.add('out'); setTimeout(function(){ el.remove(); },320); },ms||2600); }
$('bQuick').addEventListener('click',openSite);
$('fbQuick').addEventListener('click',openSite);

/* fallback without WebGL */
function fallback(){ $('welcome').hidden=true; $('hud').style.display='none'; window.__islandFallback='webgl'; if(window.IslandMonitor) IslandMonitor.event('webgl_unavailable'); }
if(!window.THREE){ fallback(); return; }
var renderer;
try{ renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'}); }catch(err){ fallback(); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
if(window.IslandPerf) IslandPerf.attach(renderer,{max:Math.min(window.devicePixelRatio||1,1.75)});

/* ================= SOUND ================= */
var actx=null;
function beep(f1,f2,dur,type,vol){
  if(!save.sound) return; if(navigator.userActivation&&!navigator.userActivation.hasBeenActive&&!actx) return;
  try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); var t=actx.currentTime, o=actx.createOscillator(), g=actx.createGain();
    o.type=type||'sine'; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(vol||.06,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g); g.connect((typeof AUD!=='undefined'&&AUD.sfxBus())||actx.destination); o.start(t); o.stop(t+dur+.02);
  }catch(e){}
}
function sndSet(){ var b=$('bSound'); b.textContent=save.music?'🎵':save.sound?'🔊':'🔇'; b.setAttribute('aria-label','Sound and music settings'); b.title='Sound & music'; }
$('bSound').addEventListener('click',function(){ AUD.unlock(); renderAudOv(); openOv('audov'); }); sndSet();
/* ================= AUDIO: music + ambience =================
   Everything is made in the browser with Web Audio, so nothing has to load.
   Music: 4 small looping tracks (chosen in the Sound panel). Ambience follows the
   weather: wind, rain, storm thunder, snow hush, and birds only when it is clear by day.
   Sound effects + ambience and music can be turned on/off separately. */
var AUD=(function(){
  var ready=false, master=null, sfx=null, amb=null, mus=null, ambLP=null, noiseBuf=null;
  var wind=null, rain=null, snowN=null, birdT=2, thunderT=12;
  function ctx(){ if(!actx){ if(navigator.userActivation&&!navigator.userActivation.hasBeenActive) return null; try{ actx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } } return actx; }
  function init(){
    if(ready) return true; var c=ctx(); if(!c) return false;
    master=c.createGain(); master.gain.value=.9; master.connect(c.destination);
    sfx=c.createGain(); sfx.connect(master);
    ambLP=c.createBiquadFilter(); ambLP.type='lowpass'; ambLP.frequency.value=18000; ambLP.connect(master);
    amb=c.createGain(); amb.connect(ambLP);
    mus=c.createGain(); mus.gain.value=0; mus.connect(master);
    var n=c.sampleRate*2; noiseBuf=c.createBuffer(1,n,c.sampleRate); var d=noiseBuf.getChannelData(0); for(var i=0;i<n;i++) d[i]=Math.random()*2-1;
    wind=loopNoise('bandpass',500,.8); rain=loopNoise('highpass',1400,.4); snowN=loopNoise('lowpass',420,.6);
    ready=true; apply(); return true;
  }
  function loopNoise(type,f,q){ var c=actx, s=c.createBufferSource(); s.buffer=noiseBuf; s.loop=true; var fl=c.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; var g=c.createGain(); g.gain.value=0; s.connect(fl); fl.connect(g); g.connect(amb); s.start(); return {f:fl,g:g}; }
  function unlock(){ if(!init()) return; if(actx.state==='suspended') actx.resume(); if(save.music&&!MUSIC.playing&&gameStarted) MUSIC.start(); }
  ['pointerdown','keydown','touchstart'].forEach(function(ev){ addEventListener(ev,unlock,{passive:true}); });
  function apply(){ if(!ready) return; var t=actx.currentTime, quiet=siteOpen||!gameStarted;
    sfx.gain.setTargetAtTime(save.sound?save.sfxVol:0,t,.05); amb.gain.setTargetAtTime(save.sound&&!quiet?save.sfxVol:0,t,.3);
    mus.gain.setTargetAtTime(save.music&&!quiet?save.musVol*.55:0,t,.4); }
  function chirp(){ var c=actx, t=c.currentTime, n=2+Math.floor(Math.random()*3), base=2300+Math.random()*1400, pan=c.createStereoPanner?c.createStereoPanner():null;
    if(pan){ pan.pan.value=Math.random()*1.6-.8; pan.connect(amb); }
    for(var i=0;i<n;i++){ var o=c.createOscillator(), g=c.createGain(), st=t+i*(.09+Math.random()*.05);
      o.type='sine'; o.frequency.setValueAtTime(base,st); o.frequency.exponentialRampToValueAtTime(base*(1.25+Math.random()*.35),st+.05); o.frequency.exponentialRampToValueAtTime(base*.9,st+.08);
      g.gain.setValueAtTime(.0001,st); g.gain.exponentialRampToValueAtTime(.05,st+.01); g.gain.exponentialRampToValueAtTime(.0001,st+.085);
      o.connect(g); g.connect(pan||amb); o.start(st); o.stop(st+.1); } }
  function thunder(){ var c=actx, t=c.currentTime, s=c.createBufferSource(); s.buffer=noiseBuf; var f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(380,t); f.frequency.exponentialRampToValueAtTime(70,t+3.2); var g=c.createGain();
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.9,t+.08); g.gain.exponentialRampToValueAtTime(.35,t+.6); g.gain.exponentialRampToValueAtTime(.0001,t+3.6);
    s.connect(f); f.connect(g); g.connect(amb); s.start(t); s.stop(t+3.8); }
  function step(dt){
    if(!ready||!save.sound) return; var t=actx.currentTime, inside=typeof INDOOR!=='undefined'&&INDOOR;
    var clear=env.r<.15&&env.s<.15&&env.st<.15&&env.c<.6;
    var wl=.05+env.c*.05+env.st*.28+env.s*.07+(clear?0:.03), sway=.5+.5*Math.sin(t*.23)*Math.sin(t*.07);
    wind.g.gain.setTargetAtTime(wl*(.6+.6*sway),t,.5); wind.f.frequency.setTargetAtTime(320+sway*520+env.st*300,t,.8);
    rain.g.gain.setTargetAtTime(env.r*.16+env.st*.08,t,.6);
    snowN.g.gain.setTargetAtTime(env.s*.14,t,.8);
    ambLP.frequency.setTargetAtTime(inside?700:18000,t,.2);
    if(clear&&env.day>.45){ birdT-=dt; if(birdT<=0){ birdT=(inside?5:1.4)+Math.random()*(inside?6:3.5); chirp(); } }
    if(env.st>.5){ thunderT-=dt; if(thunderT<=0){ thunderT=7+Math.random()*13; thunder(); } }
  }
  return {init:init,apply:apply,step:step,sfxBus:function(){ return ready?sfx:null; },musBus:function(){ return ready?mus:null; },unlock:unlock};
})();

var MUSIC=(function(){
  var TR=[
    {id:'breeze',name:'Island Breeze',ic:'🏝️',bpm:104,swing:0,chords:[[60,64,67],[55,59,62],[57,60,64],[53,57,60]],scale:[72,74,76,79,81]},
    {id:'lofi',name:'Lo-fi Night',ic:'🌙',bpm:76,swing:.14,chords:[[57,60,64,67],[50,53,57,60],[55,59,62,65],[48,52,55,59]],scale:[69,72,74,76,79]},
    {id:'pixel',name:'Pixel Quest',ic:'👾',bpm:128,swing:0,chords:[[52,55,59],[48,52,55],[55,59,62],[50,54,57]],scale:[76,79,81,83,86]},
    {id:'piano',name:'Calm Piano',ic:'🎹',bpm:66,swing:0,chords:[[53,57,60],[48,52,55],[50,53,57],[46,50,53]],scale:[72,74,77,79,81]}
  ];
  var playing=false, timer=null, stepN=0, nextT=0, cur=null;
  function hz(m){ return 440*Math.pow(2,(m-69)/12); }
  function tone(type,m,t,dur,vol,lp,detune){ var c=actx, bus=AUD.musBus(); if(!bus) return; var o=c.createOscillator(), g=c.createGain(); o.type=type; o.frequency.value=hz(m); if(detune) o.detune.value=detune;
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.012); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    if(lp){ var f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t+dur+.05); }
  function hat(t,vol,hp){ var c=actx, bus=AUD.musBus(); if(!bus) return; var s=c.createBufferSource(); s.buffer=noise(); var f=c.createBiquadFilter(); f.type='highpass'; f.frequency.value=hp||7000; var g=c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+.05); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t+.06); }
  function snare(t,vol){ var c=actx, bus=AUD.musBus(); var s=c.createBufferSource(); s.buffer=noise(); var f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1800; var g=c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+.16); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t+.18); }
  function kick(t,vol){ var c=actx, bus=AUD.musBus(); var o=c.createOscillator(), g=c.createGain(); o.frequency.setValueAtTime(130,t); o.frequency.exponentialRampToValueAtTime(42,t+.14); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+.22); o.connect(g); g.connect(bus); o.start(t); o.stop(t+.25); }
  var nb=null; function noise(){ if(nb) return nb; var c=actx, n=c.sampleRate*.3; nb=c.createBuffer(1,n,c.sampleRate); var d=nb.getChannelData(0); for(var i=0;i<n;i++) d[i]=Math.random()*2-1; return nb; }
  function rnd(n){ return Math.floor(Math.random()*n); }
  function play(tr,s,t){ var bar=Math.floor(s/16)%4, k=s%16, ch=tr.chords[bar], root=ch[0];
    if(tr.id==='breeze'){
      if(k%2===0&&[0,2,6,8,10,14].indexOf(k)>-1) tone('triangle',ch[(k/2)%ch.length]+12,t,.32,.05,3200);
      if(k===0||k===8) tone('sine',root-12,t,.5,.11);
      if(k===12) tone('sine',ch[1]-12,t,.3,.07);
      if(k%4===2) hat(t,.012,8000);
      if(k%2===0&&Math.random()<.3) tone('sine',tr.scale[rnd(5)],t,.35,.03);
    } else if(tr.id==='lofi'){
      if(k===0) ch.forEach(function(m,i){ tone('triangle',m+12,t+i*.02,3.0,.018,1100,i%2?6:-6); tone('sine',m,t+i*.02,3.0,.016); });
      if(k===0||k===10) kick(t,.16); if(k===4||k===12) snare(t,.03);
      if(k%2===0) hat(t,.008,6500);
      if(k===0) tone('sine',root-12,t,1.6,.08);
      if(k%4===2&&Math.random()<.33) tone('sine',tr.scale[rnd(5)],t,.7,.028,2400);
    } else if(tr.id==='pixel'){
      tone('square',ch[k%ch.length]+12+(k>=8?12:0),t,.1,.018,4200);
      if(k%2===0) tone('square',root-12,t,.14,.03,700);
      if(k%4===0) kick(t,.14); if(k%4===2) hat(t,.012,9000);
      if(k===0||k===6||k===12) if(Math.random()<.6) tone('triangle',tr.scale[rnd(5)],t,.22,.03);
    } else {
      if(k===0||k===8) { tone('sine',root-12,t,2.6,.06); tone('sine',root,t,2.6,.02); }
      if(k%4===0){ var m=ch[(k/4)%ch.length]+12; tone('sine',m,t,2.2,.045); tone('sine',m+12,t,1.2,.008); }
      if((k===6||k===14)&&Math.random()<.5) tone('sine',tr.scale[rnd(5)],t,1.8,.03);
    } }
  function tick(){ if(!actx) return; var tr=cur, spb=60/tr.bpm/4;
    while(nextT<actx.currentTime+.25){ var sw=(stepN%2)?tr.swing*spb:0; play(tr,stepN,nextT+sw); nextT+=spb; stepN=(stepN+1)%64; } }
  function start(){ if(!AUD.init()) return; cur=TR.filter(function(x){ return x.id===save.track; })[0]||TR[0]; if(playing) return; playing=true; stepN=0; nextT=actx.currentTime+.1; timer=setInterval(tick,90); AUD.apply(); }
  function stop(){ playing=false; if(timer){ clearInterval(timer); timer=null; } }
  function pick(id){ save.track=id; persist(); cur=TR.filter(function(x){ return x.id===id; })[0]||TR[0]; stepN=0; if(actx) nextT=actx.currentTime+.15; if(save.music&&!playing) start(); }
  return {tracks:TR,start:start,stop:stop,pick:pick,get playing(){ return playing; }};
})();

function renderAudOv(){
  var h='<div class="opt"><b>Sound effects &amp; ambience</b><div class="tiles two"><button type="button" class="tile" data-snd="1" aria-pressed="'+!!save.sound+'"><span>🔊</span>On</button><button type="button" class="tile" data-snd="0" aria-pressed="'+!save.sound+'"><span>🔇</span>Off</button></div>'
    +'<label class="vol">Volume <input type="range" id="sfxVol" min="0" max="1" step="0.05" value="'+save.sfxVol+'"></label><p class="wxnote">Wind, rain, storm and snow follow the weather. Birds sing only when it is clear and sunny.</p></div>'
    +'<div class="opt"><b>Music</b><div class="tiles two"><button type="button" class="tile" data-mus="1" aria-pressed="'+!!save.music+'"><span>🎵</span>On</button><button type="button" class="tile" data-mus="0" aria-pressed="'+!save.music+'"><span>🤫</span>Off</button></div>'
    +'<div class="tiles" style="margin-top:8px">'+MUSIC.tracks.map(function(t){ return '<button type="button" class="tile" data-trk="'+t.id+'" aria-pressed="'+(save.track===t.id)+'"><span>'+t.ic+'</span>'+esc(t.name)+'</button>'; }).join('')+'</div>'
    +'<label class="vol">Volume <input type="range" id="musVol" min="0" max="1" step="0.05" value="'+save.musVol+'"></label></div>';
  $('audBody').innerHTML=h;
  [].forEach.call($('audBody').querySelectorAll('[data-snd]'),function(b){ b.addEventListener('click',function(){ save.sound=b.dataset.snd==='1'; persist(); sndSet(); AUD.unlock(); AUD.apply(); renderAudOv(); }); });
  [].forEach.call($('audBody').querySelectorAll('[data-mus]'),function(b){ b.addEventListener('click',function(){ save.music=b.dataset.mus==='1'; persist(); sndSet(); AUD.unlock(); if(save.music) MUSIC.start(); else MUSIC.stop(); AUD.apply(); renderAudOv(); }); });
  [].forEach.call($('audBody').querySelectorAll('[data-trk]'),function(b){ b.addEventListener('click',function(){ save.music=true; MUSIC.pick(b.dataset.trk); AUD.unlock(); AUD.apply(); sndSet(); renderAudOv(); }); });
  $('sfxVol').addEventListener('input',function(e){ save.sfxVol=+e.target.value; persist(); AUD.apply(); });
  $('musVol').addEventListener('input',function(e){ save.musVol=+e.target.value; persist(); AUD.apply(); });
}


/* ================= SCENE ================= */
var scene=new THREE.Scene();
var SKYC=new THREE.Color('#a8e6ff');
scene.fog=new THREE.Fog(SKYC.clone(),90,330);
scene.background=SKYC.clone();
var camera=new THREE.PerspectiveCamera(52,1,0.1,700);
var hemi=new THREE.HemisphereLight(0xe6f6ff,0x8fd16a,.7); scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff0d6,.75); sun.position.set(60,110,40); scene.add(sun);
var moonLight=new THREE.DirectionalLight(0x9fb4ff,0); moonLight.position.set(-60,90,-40); scene.add(moonLight);
var skyGeo=new THREE.SphereGeometry(500,24,14);
skyGeo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(skyGeo.attributes.position.count*3),3));
var skyMesh=new THREE.Mesh(skyGeo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})); scene.add(skyMesh);
function paintSky(top,hor){ var p=skyGeo.attributes.position, c=skyGeo.attributes.color, tmp=new THREE.Color();
  for(var i=0;i<p.count;i++){ var y=p.getY(i)/500, t=Math.max(0,Math.min(1,y*1.6)); tmp.copy(hor).lerp(top,t); c.setXYZ(i,tmp.r,tmp.g,tmp.b); } c.needsUpdate=true; }
var sunM=new THREE.Mesh(new THREE.SphereGeometry(16,20,12),new THREE.MeshBasicMaterial({color:0xfff6c8,fog:false,transparent:true})); scene.add(sunM);
var moonM=new THREE.Mesh(new THREE.SphereGeometry(11,20,12),new THREE.MeshBasicMaterial({color:0xeef2ff,fog:false,transparent:true,opacity:0})); scene.add(moonM);
var stars=(function(){ var n=700, a=new Float32Array(n*3); for(var i=0;i<n;i++){ var th=Math.random()*Math.PI*2, ph=Math.acos(Math.random()*.92+.05), r=460; a[i*3]=r*Math.sin(ph)*Math.cos(th); a[i*3+1]=r*Math.cos(ph); a[i*3+2]=r*Math.sin(ph)*Math.sin(th); }
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(a,3)); var m=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.8,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false})); scene.add(m); return m; })();
var MC={};
function M(c,o){ var k=c+(o?JSON.stringify(o):''); if(MC[k]) return MC[k]; var m=new THREE.MeshPhongMaterial(Object.assign({color:new THREE.Color(c),flatShading:true,shininess:0},o||{})); MC[k]=m; return m; }
function mesh(geo,color,x,y,z,parent,o){ var m=new THREE.Mesh(geo,typeof color==='string'?M(color,o):color); m.position.set(x||0,y||0,z||0); (parent||scene).add(m); return m; }

/* ================= TERRAIN ================= */
/* compact layout: everything is a short walk from the plaza */
var LAY={cottage:[-19.5,9.1],skills:[15.6,9],projects:[4.4,-20.5],experience:[21,-6.6],education:[-11.5,-9.6],contact:[-5.7,17.6],dock:[7.2,28.1],pond:[12.7,20.4],picnic:[-17,-3],lighthouse:[-27.5,-11],hill:[-16,-20],hillFoot:[-12,-15]};
var R0=33;
function islandR(a){ return R0+.6*(4*Math.sin(3*a+.5)+2.5*Math.sin(5*a+2)+1.5*Math.sin(9*a)); }
var HILL={x:LAY.hill[0],z:LAY.hill[1],h:6.2,s:5.2};
var PADS=[{x:0,z:0,r:11,h:.3},{x:LAY.cottage[0],z:LAY.cottage[1],r:7,h:.3},{x:LAY.skills[0],z:LAY.skills[1],r:7,h:.3},{x:LAY.projects[0],z:LAY.projects[1],r:10,h:.3},{x:LAY.experience[0],z:LAY.experience[1],r:8,h:.3},{x:LAY.education[0],z:LAY.education[1],r:3.5,h:.3},{x:LAY.contact[0],z:LAY.contact[1],r:7,h:.3},{x:LAY.lighthouse[0],z:LAY.lighthouse[1],r:3.5,h:.25},{x:LAY.pond[0],z:LAY.pond[1],r:4.6,h:.3}];
var PATHS=[LAY.cottage,LAY.skills,LAY.projects,LAY.experience,LAY.contact,LAY.dock,LAY.hillFoot].map(function(q){ return [0,0,q[0],q[1]]; });
function segDist(x,z,s){ var ax=s[0],az=s[1],bx=s[2],bz=s[3],dx=bx-ax,dz=bz-az,t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz); t=Math.max(0,Math.min(1,t)); var px=ax+t*dx-x,pz=az+t*dz-z; return Math.sqrt(px*px+pz*pz); }
function pathDist(x,z){ var d=1e9; for(var i=0;i<PATHS.length;i++) d=Math.min(d,segDist(x,z,PATHS[i])); return d; }
function rawH(x,z){
  var r=Math.sqrt(x*x+z*z), R=islandR(Math.atan2(z,x)), h;
  if(r<R-7) h=.3+.16*Math.sin(x*.21+1)*Math.cos(z*.17);
  else if(r<R){ var t=(r-(R-7))/7; t=t*t*(3-2*t); h=(.3+.16*Math.sin(x*.21+1)*Math.cos(z*.17))*(1-t)-.45*t; }
  else { var t2=Math.min(1,(r-R)/5); h=-.45-2.8*t2; }
  var dx=x-HILL.x, dz=z-HILL.z; h+=HILL.h*Math.exp(-(dx*dx+dz*dz)/(2*HILL.s*HILL.s));
  return h;
}
function terrainH(x,z){
  var h=rawH(x,z);
  for(var i=0;i<PADS.length;i++){ var p=PADS[i], dx=x-p.x, dz=z-p.z, d=Math.sqrt(dx*dx+dz*dz); if(d<p.r+3){ var t=d<p.r?1:1-(d-p.r)/3; h+=(p.h-h)*t; } }
  return h;
}
(function ground(){
  var g=new THREE.PlaneGeometry(170,170,130,130); g.rotateX(-Math.PI/2);
  var p=g.attributes.position, cols=[], c=new THREE.Color();
  var SAND=new THREE.Color('#ffe39a'), WET=new THREE.Color('#f2c46e'), G1=new THREE.Color('#52cc3c'), G2=new THREE.Color('#36b84c'), DIRT=new THREE.Color('#f7c77a'), STONE=new THREE.Color('#ffd09a'), HG=new THREE.Color('#47c654'), ROCK=new THREE.Color('#b4b0d4');
  for(var i=0;i<p.count;i++){
    var x=p.getX(i), z=p.getZ(i), h=terrainH(x,z); p.setY(i,h);
    var r=Math.sqrt(x*x+z*z), R=islandR(Math.atan2(z,x));
    var n=(Math.sin(x*.9)*Math.cos(z*1.1)+1)/2;
    if(h<-.25) c.copy(WET);
    else if(r>R-2.5) c.copy(SAND);
    else if(r>R-6.5) c.copy(G1).lerp(SAND,(r-(R-6.5))/4);
    else { c.copy(G1).lerp(G2,n); var hh=h-.3; if(hh>2.2) c.copy(HG).lerp(G2,n*.5); if(hh>6.2) c.copy(ROCK); }
    if(r<R-3){ var pd=pathDist(x,z); if(pd<1.9) c.lerp(DIRT,pd<1.3?1:.5); }
    if(Math.sqrt(x*x+z*z)<10.5) c.copy(STONE).lerp(DIRT,n*.25);
    cols.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:0})));
})();
/* opaque cartoon sea: shallow turquoise near the beach, deep blue further out, rolling waves and foam */
var SEA_Y=-.18;
function waveH(x,z,t){ return .17*Math.sin(x*.12+t*1.3)+.12*Math.cos(z*.15+t*1.05)+.08*Math.sin((x+z)*.31+t*2.1)+.09*Math.sin(x*.9+t*2.4)*Math.cos(z*.8-t*1.9); }
var SHORE=[]; (function(){ for(var i=0;i<240;i++){ var a=i/240*Math.PI*2, r=islandR(a)-6; while(r<islandR(a)+8&&rawH(Math.cos(a)*r,Math.sin(a)*r)>SEA_Y+.05) r+=.2; SHORE.push(r); } })();
function shoreR(a){ var f=((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2)/(Math.PI*2)*240, i=Math.floor(f)%240, k=f-Math.floor(f); return SHORE[i]*(1-k)+SHORE[(i+1)%240]*k; }
var water=(function(){
  var g=new THREE.PlaneGeometry(170,170,96,96); g.rotateX(-Math.PI/2);
  var n=g.attributes.position.count, col=new Float32Array(n*3); g.setAttribute('color',new THREE.BufferAttribute(col,3));
  var m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:55,specular:0x9fdcff})); m.position.y=SEA_Y; scene.add(m);
  var far=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400,1,1),new THREE.MeshPhongMaterial({color:0x0558b8,flatShading:true,shininess:30})); far.rotation.x=-Math.PI/2; far.position.y=SEA_Y-1.3; scene.add(far); m.userData.far=far;
  return m;
})();
var wbase=water.geometry.attributes.position.array.slice(), wdist=[];
(function(){ var a=wbase; for(var i=0;i<a.length;i+=3){ var x=a[i], z=a[i+2], ang=Math.atan2(z,x); wdist.push(Math.hypot(x,z)-shoreR(ang)); } })();
var SHALLOW=new THREE.Color('#3fe0d0'), MID=new THREE.Color('#0d9fe0'), DEEP=new THREE.Color('#0558b8'), FOAM=new THREE.Color('#ffffff'), tmpW=new THREE.Color();
function waveWater(t){
  var a=water.geometry.attributes.position.array, c=water.geometry.attributes.color.array;
  for(var i=0,v=0;i<a.length;i+=3,v++){ var x=wbase[i], z=wbase[i+2], d=wdist[v], h=waveH(x,z,t), foam=0;
    if(d>-2&&d<11){ var fall=Math.max(0,1-d/11), sw=Math.sin(d*.85-t*2.3); h+=.18*sw*fall; if(sw>.78&&d<7) foam=(sw-.78)/.22*fall; }
    if(d<.6) foam=Math.max(foam,.55+.45*Math.sin(t*3+x*.4));
    a[i+1]=h;
    if(d<3.5) tmpW.copy(SHALLOW).lerp(MID,Math.max(0,d)/3.5); else if(d<18) tmpW.copy(MID).lerp(DEEP,(d-3.5)/14.5); else tmpW.copy(DEEP);
    if(h>.3) foam=Math.max(foam,(h-.3)*3.5);
    if(foam>0) tmpW.lerp(FOAM,Math.min(.85,foam));
    c[v*3]=tmpW.r; c[v*3+1]=tmpW.g; c[v*3+2]=tmpW.b; }
  water.geometry.attributes.position.needsUpdate=true; water.geometry.attributes.color.needsUpdate=true;
  stepFoam(t);
}
/* foam lines that roll in to the beach */
var FOAMR=[];
(function(){ for(var k=0;k<2;k++){ var N=240, pos=new Float32Array((N+1)*2*3), idx=[]; for(var i=0;i<N;i++){ var p=i*2; idx.push(p,p+1,p+2, p+1,p+3,p+2); }
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setIndex(idx);
  var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false})); m.renderOrder=2; scene.add(m); FOAMR.push({m:m,pos:pos,N:N,ph:k*.5}); } })();
function stepFoam(t){ FOAMR.forEach(function(f){ var u=((t*.22+f.ph)%1), off=3.4*(1-u), w=.3+.4*u; f.m.material.opacity=.95*Math.sin(u*Math.PI);
  for(var i=0;i<=f.N;i++){ var a=i/f.N*Math.PI*2, r=shoreR(a)+off+Math.sin(a*7+t)*.25, ca=Math.cos(a), sa=Math.sin(a), y=SEA_Y+waveH(ca*r,sa*r,t)+.05, p=i*6;
    f.pos[p]=ca*r; f.pos[p+1]=y; f.pos[p+2]=sa*r; f.pos[p+3]=ca*(r+w); f.pos[p+4]=y; f.pos[p+5]=sa*(r+w); }
  f.m.geometry.attributes.position.needsUpdate=true; }); }

/* ================= COLLISION WORLD ================= */
var SOL=[], STEP_UP=.62, PR=.32;
function addC(x,z,r,top,block){ SOL.push({t:'c',x:x,z:z,r:r,top:top,block:block!==false}); }
function addB(x,z,hw,hd,top,block){ SOL.push({t:'b',x:x,z:z,hw:hw,hd:hd,top:top,block:block!==false}); }
function inside(s,x,z){ if(s.t==='c'){ var dx=x-s.x,dz=z-s.z; return dx*dx+dz*dz<s.r*s.r; } return Math.abs(x-s.x)<s.hw&&Math.abs(z-s.z)<s.hd; }
function groundAt(x,z,y){ if(INDOOR) return ROOM.ground(x,z,y); var g=terrainH(x,z); for(var i=0;i<SOL.length;i++){ var s=SOL[i]; if(s.top>g&&y>=s.top-STEP_UP&&inside(s,x,z)) g=s.top; } return g; }
function pushOut(o,y){
  if(INDOOR){ ROOM.push(o,y); return; }
  for(var i=0;i<SOL.length;i++){ var s=SOL[i]; if(!s.block||y>=s.top-STEP_UP) continue;
    if(s.t==='c'){ var dx=o.x-s.x,dz=o.z-s.z,d=Math.sqrt(dx*dx+dz*dz),R=s.r+PR; if(d<R){ if(d<1e-4){dx=1;dz=0;d=1;} o.x=s.x+dx/d*R; o.z=s.z+dz/d*R; } }
    else { var cx=Math.max(s.x-s.hw,Math.min(o.x,s.x+s.hw)), cz=Math.max(s.z-s.hd,Math.min(o.z,s.z+s.hd)), ex=o.x-cx, ez=o.z-cz, e=Math.sqrt(ex*ex+ez*ez);
      if(e<PR){ if(e>1e-4){ o.x=cx+ex/e*PR; o.z=cz+ez/e*PR; } else { var l=o.x-(s.x-s.hw), r=(s.x+s.hw)-o.x, b=o.z-(s.z-s.hd), f=(s.z+s.hd)-o.z, m=Math.min(l,r,b,f); if(m===l) o.x=s.x-s.hw-PR; else if(m===r) o.x=s.x+s.hw+PR; else if(m===b) o.z=s.z-s.hd-PR; else o.z=s.z+s.hd+PR; } } }
  }
}

/* ================= TEXT TEXTURES ================= */
var TEXS=[];
function texture(w,h,draw){ var cv=document.createElement('canvas'); cv.width=w; cv.height=h; var t=new THREE.CanvasTexture(cv); t.anisotropy=4; var e={cv:cv,t:t,draw:draw}; TEXS.push(e); draw(cv.getContext('2d'),w,h); t.needsUpdate=true; return t; }
function redrawTex(){ TEXS.forEach(function(e){ var c=e.cv.getContext('2d'); c.clearRect(0,0,e.cv.width,e.cv.height); e.draw(c,e.cv.width,e.cv.height); e.t.needsUpdate=true; }); }
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(redrawTex);
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function signTex(title,sub,color){
  return texture(512,256,function(c,w,h){
    c.fillStyle='#fffaf0'; rr(c,6,6,w-12,h-12,36); c.fill(); c.lineWidth=12; c.strokeStyle='#1f2340'; c.stroke();
    c.fillStyle=color; rr(c,26,26,w-52,58,22); c.fill();
    c.fillStyle='#fff'; c.font='700 40px Fredoka, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(sub.toUpperCase(),w/2,57);
    c.fillStyle='#1f2340'; c.font='700 '+(title.length>15?50:62)+'px Fredoka, sans-serif'; c.fillText(title,w/2,165);
  });
}
function sign(title,sub,color,x,z,rotY,scale){
  var s=scale||1, g=new THREE.Group(), gy=terrainH(x,z); g.position.set(x,gy,z); g.rotation.y=rotY; scene.add(g);
  mesh(new THREE.CylinderGeometry(.12*s,.14*s,2.2*s,6),'#7a5232',0,1.1*s,0,g);
  var t=signTex(title,sub,color), edge=M('#7a5232'), face=new THREE.MeshBasicMaterial({map:t});
  var b=new THREE.Mesh(new THREE.BoxGeometry(2.6*s,1.3*s,.14*s),[edge,edge,edge,edge,face,face]); b.position.y=2.5*s; g.add(b);
  addC(x,z,.3,2.2*s);
  return g;
}
function face(x,z){ return Math.atan2(-x,-z); }

/* ================= PLACES ================= */
var LOCS=[
 {id:'about',name:'Wishing Fountain',sec:'About me',x:0,z:0,r:6,c:'#ff6b5b',ic:'⛲'},
 {id:'plaza',name:'Welcome Plaza',sec:'Home',x:0,z:0,r:11,c:'#ffd23f',ic:'🏠'},
 {id:'skills',name:'Skill Snack Cart',sec:'Skills',x:LAY.education[0],z:LAY.education[1],r:5,c:'#2fc58f',ic:'🥨'},
 {id:'projects',name:'Scoops Ice Cream Cart',sec:'Projects',x:LAY.skills[0],z:LAY.skills[1],r:7,c:'#ff7ab6',ic:'🍦'},
 {id:'experience',name:'Career Car Park',sec:'Experience',x:LAY.experience[0],z:LAY.experience[1],r:8,c:'#ffb21e',ic:'🚗'},
 {id:'education',name:'Route D Bus Station',sec:'Education',x:LAY.projects[0],z:LAY.projects[1],r:11,c:'#2fa8ff',ic:'🚌'},
 {id:'contact',name:'Coffee & Chai Cart',sec:'Contact',x:LAY.contact[0],z:LAY.contact[1],r:7,c:'#b5733f',ic:'☕'},
 {id:'dock',name:'Fishing Dock',sec:'Fishing',x:LAY.dock[0],z:LAY.dock[1]+8,r:9,c:'#2fc5c5',ic:'🎣'},
 {id:'lookout',name:'Lookout Tower',sec:'Quick view',x:LAY.hill[0],z:LAY.hill[1],r:8,c:'#e2574c',ic:'🗼'}
];
var DECOR=[{x:LAY.lighthouse[0],z:LAY.lighthouse[1],r:5},{x:LAY.cottage[0],z:LAY.cottage[1],r:9},{x:LAY.picnic[0],z:LAY.picnic[1],r:3.5},{x:LAY.pond[0],z:LAY.pond[1],r:5.5}];
var FLAVOR=['#ff9ec8','#fff0b3','#9b6a4a','#a8e6a1','#c9a7ff','#ffb86b','#8fd6ff','#ff7b7b','#f6e27a'];
function loc(id){ return LOCS.filter(function(l){return l.id===id;})[0]; }
var INTER=[], MARKERS=[], smoke=[], COINSPOTS=[], NIGHT=[], scoops=[], FOCUS={}, VENDOR_SPOTS=[], SPOTS={};
function inter(x,z,r,label,fn,y,id){ var o={x:x,z:z,r:r,label:label,fn:fn,y:y,id:id}; INTER.push(o); return o; }
function marker(x,y,z,color){ var m=mesh(new THREE.OctahedronGeometry(.32,0),color,x,y,z,null,{emissive:new THREE.Color(color),emissiveIntensity:.45}); m.userData.by=y; MARKERS.push(m); return m; }
function worldOf(g,lx,ly,lz){ g.updateWorldMatrix(true,false); return new THREE.Vector3(lx,ly,lz).applyMatrix4(g.matrixWorld); }
function grp(x,y,z,ry,parent){ var g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry||0; (parent||scene).add(g); return g; }
function winMat(c){ var m=new THREE.MeshPhongMaterial({color:new THREE.Color(c||'#8fd6ff'),flatShading:true,shininess:80,specular:new THREE.Color('#ffffff'),emissive:new THREE.Color('#ffcf7a'),emissiveIntensity:0}); NIGHT.push(m); return m; }
var glowTex=texture(64,64,function(c,W,H){ var g=c.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.35,'rgba(255,255,255,.45)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,W,H); });
/* decorative lights: always on, brighter at night, soft twinkle. Glow sprites and light pools on the ground fade in at night. */
var DECO=[], DGLOW=[], POOLMATS=[], POOLC={}, POOLMESH=[], POOLGEO=new THREE.PlaneGeometry(2,2);
function decoMat(col,base,em){ var m=new THREE.MeshPhongMaterial({color:new THREE.Color(col),emissive:new THREE.Color(em||col),emissiveIntensity:.6,flatShading:true}); m.userData.base=base==null?.55:base; m.userData.ph=DECO.length*1.7; DECO.push(m); return m; }
function decoGlow(x,y,z,sz,col,parent,day){ var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:new THREE.Color(col||'#ffd58a'),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); sp.scale.set(sz,sz,1); sp.position.set(x,y,z); (parent||scene).add(sp); sp.userData.day=day||0; DGLOW.push(sp); return sp; }
function poolMat(col,day,night){ var k=col+'|'+day+'|'+night; if(POOLC[k]) return POOLC[k]; var m=new THREE.MeshBasicMaterial({map:glowTex,color:new THREE.Color(col),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}); m.userData={day:day,night:night}; POOLMATS.push(m); return (POOLC[k]=m); }
function lightPool(x,y,z,r,col,day,night){ var m=new THREE.Mesh(POOLGEO,poolMat(col||'#ffc870',day||0,night==null?.55:night)); m.rotation.x=-Math.PI/2; m.position.set(x,y+.08,z); m.scale.set(r,r,1); scene.add(m); POOLMESH.push(m); return m; }
/* merge the static light pools into one mesh per color (fewer draw calls) */
function bakePools(){ var by={}; POOLMESH.forEach(function(m){ (by[m.material.uuid]=by[m.material.uuid]||{mat:m.material,a:[]}).a.push(m); });
  Object.keys(by).forEach(function(k){ var B=by[k]; if(B.a.length<2) return; var P=[], U=[]; B.a.forEach(function(m){ m.updateMatrixWorld(true); var gi=POOLGEO.toNonIndexed(); gi.applyMatrix4(m.matrixWorld); var pa=gi.attributes.position.array, ua=gi.attributes.uv.array, i; for(i=0;i<pa.length;i++) P.push(pa[i]); for(i=0;i<ua.length;i++) U.push(ua[i]); gi.dispose(); scene.remove(m); });
    var mg=new THREE.BufferGeometry(); mg.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); mg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); mg.computeBoundingSphere(); scene.add(new THREE.Mesh(mg,B.mat)); }); POOLMESH=[]; }
function stepDeco(n){ var t=performance.now()/1000;
  DECO.forEach(function(m){ var b=m.userData.base, lv=b+(1-b)*n; m.emissiveIntensity=lv*(.82+.18*Math.sin(t*2.2+m.userData.ph)); });
  DGLOW.forEach(function(sp){ sp.material.opacity=sp.userData.day+(.9-sp.userData.day)*n; });
  POOLMATS.forEach(function(m){ m.opacity=m.userData.day+(m.userData.night-m.userData.day)*n; }); }
function plane(w,h,tex,x,y,z,parent,ry){ var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true})); m.position.set(x,y,z); if(ry) m.rotation.y=ry; (parent||scene).add(m); return m; }
function label(text,color,w){ var t=texture(256,96,function(c,W,H){ c.fillStyle='#fffaf0'; rr(c,4,4,W-8,H-8,24); c.fill(); c.lineWidth=7; c.strokeStyle=color; c.stroke(); c.fillStyle='#1f2340'; var fs=34; c.font='700 '+fs+'px Fredoka, sans-serif'; while(fs>14&&c.measureText(text).width>W-30){ fs-=2; c.font='700 '+fs+'px Fredoka, sans-serif'; } c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,W/2,H/2+2); });
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthWrite:false})); sp.scale.set(w||2.2,(w||2.2)*.375,1); scene.add(sp); return sp; }
function cRing(g,n,r,y,size,colors,top,lit){ var LM=lit?colors.map(function(c){ return decoMat(c,.3); }):null; for(var i=0;i<n;i++){ var a=i/n*Math.PI*2; var b=mesh(new THREE.BoxGeometry(size,size,size*.5),lit?LM[i%colors.length]:colors[i%colors.length],Math.cos(a)*r,y,Math.sin(a)*r,g); b.rotation.y=-a+Math.PI/2; if(top) b.rotation.z=Math.PI/4; } }
/* small round cafe table with stools and a parasol */
function bistro(g,lx,lz,top,para){
  var t=grp(lx,0,lz,0,g);
  mesh(new THREE.CylinderGeometry(.55,.55,.07,14),top,0,.78,0,t); mesh(new THREE.CylinderGeometry(.05,.07,.78,6),'#3a3f4a',0,.39,0,t); mesh(new THREE.CylinderGeometry(.3,.3,.05,10),'#3a3f4a',0,.03,0,t);
  [[.85,0],[-.85,0]].forEach(function(q){ mesh(new THREE.CylinderGeometry(.24,.24,.08,10),para,q[0],.5,q[1],t); mesh(new THREE.CylinderGeometry(.04,.04,.48,5),'#3a3f4a',q[0],.25,q[1],t); });
  if(para){ mesh(new THREE.CylinderGeometry(.035,.035,1.6,5),'#ffffff',0,1.55,0,t); var p=new THREE.Group(); p.position.y=2.25; t.add(p); for(var i=0;i<8;i++){ var w=mesh(new THREE.ConeGeometry(1.15,.42,8,1,true,i/8*Math.PI*2,Math.PI*2/8),i%2?'#ffffff':para,0,0,0,p,{side:THREE.DoubleSide}); } }
  var w=worldOf(t,0,0,0); addC(w.x,w.z,.6,w.y+.82);
  return t;
}
/* NPC vendor slot: the character is made later, once characters exist */
function vendorAt(g,lx,lz,o){ var w=worldOf(g,lx,0,lz); o.x=w.x; o.z=w.z; o.y=terrainH(w.x,w.z)+.02; o.ry=g.rotation.y; VENDOR_SPOTS.push(o); }

/* ABOUT ME: cartoon wishing fountain that pops tech tokens */
var TECHG=[['#ff6a3d',['Python','Java','C++','C#','JavaScript','TypeScript','SQL','PHP','HTML5','CSS3','Bash']],
 ['#8b5cf6',['.NET','ASP.NET Core','EF Core','Spring Boot','Spring Cloud','FastAPI','Flask','Express','Node.js','React','Next.js','React Native','Vite','WordPress','Swing']],
 ['#0ea5a0',['PostgreSQL','SQL Server','MySQL','Oracle DB','Oracle APEX','MongoDB','Snowflake','H2','SQLite','Redis','TimescaleDB','ChromaDB','Supabase','Pandas','Matplotlib','JFreeChart']],
 ['#e0a100',['AWS','GCP','Cloudflare','Vercel','Docker','GitHub','GitHub Actions','Jenkins','Maven','CMake','Flyway','Trivy','Linux','Git']],
 ['#2f7fd8',['Testcontainers','xUnit','ESLint','SpotBugs','cppcheck','TruffleHog']],
 ['#e0457b',['PyTorch','TensorFlow','Hugging Face','Scikit-learn','OpenCV','LangChain','LangGraph','MCP','Mem0','OpenAI']],
 ['#3fae4a',['CUDA','OpenCL','gRPC','Protobuf','MQTT','NodeMCU','Wireshark']],
 ['#1f2340',['Cursor','Claude Code','GitHub Copilot']]];
var TECH=[]; (function(){ var mx=Math.max.apply(null,TECHG.map(function(g){ return g[1].length; })); for(var i=0;i<mx;i++) TECHG.forEach(function(g){ if(g[1][i]) TECH.push([g[1][i],g[0]]); }); })();
function techTex(name,col){ return texture(192,192,function(c,W,H){
  c.setTransform(.75,0,0,.75,0,0); W=256; H=256; var cx=W/2, cy=H/2-4;
  c.fillStyle='rgba(31,35,64,.35)'; c.beginPath(); c.arc(cx,cy+14,104,0,Math.PI*2); c.fill();
  c.fillStyle='#1f2340'; c.beginPath(); c.arc(cx,cy,108,0,Math.PI*2); c.fill();
  var g=c.createRadialGradient(cx-34,cy-40,10,cx,cy,100); g.addColorStop(0,'#ffffff'); g.addColorStop(.25,'#fffaf0'); g.addColorStop(1,'#e9e0cc'); c.fillStyle=g; c.beginPath(); c.arc(cx,cy,98,0,Math.PI*2); c.fill();
  c.lineWidth=14; c.strokeStyle=col; c.beginPath(); c.arc(cx,cy,84,0,Math.PI*2); c.stroke();
  c.fillStyle='rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(cx-38,cy-52,26,13,-.6,0,Math.PI*2); c.fill();
  c.fillStyle=col; c.textAlign='center'; c.textBaseline='middle'; var parts=name.length>10&&name.indexOf(' ')>0?[name.slice(0,name.lastIndexOf(' ')),name.slice(name.lastIndexOf(' ')+1)]:[name], fs=58; c.font='700 '+fs+'px Fredoka, sans-serif'; while(fs>18&&Math.max.apply(null,parts.map(function(t){ return c.measureText(t).width; }))>148){ fs-=2; c.font='700 '+fs+'px Fredoka, sans-serif'; }
  if(parts.length>1){ c.fillText(parts[0],cx,cy-fs*.5+4); c.fillText(parts[1],cx,cy+fs*.55+4); } else c.fillText(name,cx,cy+4);
  c.setTransform(1,0,0,1,0,0);
}); }
var FNT=null;
var fountain=(function(){
  var gy=terrainH(0,0), g=new THREE.Group(); g.position.set(0,gy,0); scene.add(g);
  mesh(new THREE.CylinderGeometry(4.05,4.25,.26,32),'#ffb98a',0,.13,0,g);
  mesh(new THREE.CylinderGeometry(3.55,3.7,.66,32,1,true),'#ffd2b0',0,.55,0,g,{side:THREE.DoubleSide});
  mesh(new THREE.CylinderGeometry(3.4,3.4,.2,32),'#3fb0e8',0,.3,0,g);
  mesh(new THREE.TorusGeometry(3.55,.27,10,40),'#fff0dc',0,.88,0,g).rotation.x=Math.PI/2;
  cRing(g,20,3.72,.52,.34,['#2fa8ff','#ffd23f','#ff7ab6','#2fc58f'],true,true);
  var wmat=new THREE.MeshPhongMaterial({color:0x5fd6ff,flatShading:true,shininess:120,specular:0xffffff,transparent:true,opacity:.92,emissive:0x1a8fd0,emissiveIntensity:.25});
  var water1=new THREE.Mesh(new THREE.CylinderGeometry(3.42,3.42,.1,32),wmat); water1.position.y=.66; g.add(water1);
  var foam=[]; [1.6,2.5].forEach(function(r,i){ var f=mesh(new THREE.TorusGeometry(r,.06,6,36),'#ffffff',0,.73,0,g,{transparent:true,opacity:.7}); f.rotation.x=Math.PI/2; foam.push(f); });
  for(var c=0;c<11;c++){ var a=c*2.39, r=1.1+((c*37)%17)/10; var cm=mesh(new THREE.CylinderGeometry(.13,.13,.03,10),'#ffd23f',Math.cos(a)*r,.72,Math.sin(a)*r,g,{emissive:new THREE.Color('#b07800'),emissiveIntensity:.25}); cm.rotation.set((c%3-1)*.2,0,(c%2-.5)*.3); }
  mesh(new THREE.CylinderGeometry(.75,.95,.5,16),'#ffd2b0',0,.9,0,g);
  var bulb=mesh(new THREE.SphereGeometry(.62,16,12),'#ff9fc4',0,1.4,0,g); bulb.scale.set(1,.75,1);
  mesh(new THREE.CylinderGeometry(.34,.42,.8,14),'#ffd2b0',0,1.95,0,g);
  mesh(new THREE.CylinderGeometry(1.7,.55,.55,24),'#ffd2b0',0,2.55,0,g);
  mesh(new THREE.TorusGeometry(1.68,.16,8,32),'#fff0dc',0,2.82,0,g).rotation.x=Math.PI/2;
  cRing(g,10,1.82,2.55,.24,['#ff7ab6','#ffd23f','#2fa8ff'],true,true);
  var water2=new THREE.Mesh(new THREE.CylinderGeometry(1.58,1.58,.08,24),wmat); water2.position.y=2.78; g.add(water2);
  var curtainM=new THREE.MeshPhongMaterial({color:0x8fe3ff,transparent:true,opacity:.38,side:THREE.DoubleSide,depthWrite:false,shininess:100,emissive:0x3fb0e8,emissiveIntensity:.3});
  var curtain=new THREE.Mesh(new THREE.CylinderGeometry(1.78,2.25,2.05,28,1,true),curtainM); curtain.position.y=1.78; g.add(curtain);
  mesh(new THREE.CylinderGeometry(.5,.3,.35,14),'#ff9fc4',0,3.05,0,g);
  var jetM=new THREE.MeshPhongMaterial({color:0xcff4ff,transparent:true,opacity:.85,flatShading:true,emissive:0x5fd6ff,emissiveIntensity:.35});
  var jet=[]; [[.3,3.4],[.24,3.78],[.17,4.08]].forEach(function(q){ var s=new THREE.Mesh(new THREE.IcosahedronGeometry(q[0],1),jetM); s.position.y=q[1]; g.add(s); jet.push(s); });
  FNT={w:wmat,c:curtainM,j:jetM}; lightPool(0,gy,0,7.5,'#5fd6ff',0,.4);
  addC(0,0,3.85,gy+.98); addC(0,0,1.05,gy+3.2);
  inter(0,0,5.9,'Toss a coin in the fountain · About me',function(){ openFocus('about'); },null,'about');
  marker(0,gy+5.1,0,'#ff6b5b');
  FOCUS.about={eye:new THREE.Vector3(0,gy+8.4,7.6),look:new THREE.Vector3(0,gy+1.6,0)};
  loc('plaza').spawn=new THREE.Vector3(0,0,8); loc('about').spawn=new THREE.Vector3(0,0,6.6);
  /* tech tokens that pop out of the top jet */
  var TT=TECH.map(function(t){ return techTex(t[0],t[1]); });
  /* colorful coding characters that pop out with the tech tokens */
  var CODE=['{ }','</>','( )','[ ]',';','=>','&&','++','!=','#','λ','0 1','if','fn','==','::','$','*','</','/>','%','||'], CC=['#ff4d6d','#ffb000','#3ddc84','#38c6ff','#8b6cff','#ff7ab6','#ffd23f','#00d1b2','#ff7a2f'];
  function codeTex(sym,col){ return texture(128,128,function(c,W,H){ var fs=74; c.font='700 '+fs+'px "DM Mono", Fredoka, monospace'; while(fs>30&&c.measureText(sym).width>108){ fs-=4; c.font='700 '+fs+'px "DM Mono", Fredoka, monospace'; }
    c.textAlign='center'; c.textBaseline='middle'; c.lineJoin='round'; c.lineWidth=14; c.strokeStyle='rgba(31,35,64,.35)'; c.strokeText(sym,W/2+3,H/2+7); c.strokeStyle='#1f2340'; c.strokeText(sym,W/2,H/2+3); c.fillStyle=col; c.fillText(sym,W/2,H/2+3);
    c.lineWidth=3; c.strokeStyle='rgba(255,255,255,.65)'; c.strokeText(sym,W/2-2,H/2); }); }
  var CT=[]; CODE.forEach(function(sym,i){ CT.push(codeTex(sym,CC[i%CC.length])); CT.push(codeTex(sym,CC[(i+4)%CC.length])); });
  var pops=[], spawnT=0, nextTech=0, nKind=0;
  for(var i=0;i<24;i++){ var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:TT[0],transparent:true,depthWrite:false})); sp.visible=false; g.add(sp); pops.push({s:sp,live:false}); }
  function spawn(){ var p=null; for(var i=0;i<pops.length;i++) if(!pops[i].live){ p=pops[i]; break; } if(!p) return;
    var a=Math.random()*Math.PI*2, out=1.3+Math.random()*1.2; p.live=true; p.t=0; p.x=0; p.y=4.1; p.z=0; p.vx=Math.cos(a)*out; p.vz=Math.sin(a)*out; p.vy=3.9+Math.random()*1.1; p.spin=(Math.random()-.5)*2.4;
    nKind++; p.code=nKind%2===0; if(p.code){ p.s.material.map=CT[Math.floor(Math.random()*CT.length)]; p.spin=(Math.random()<.5?-1:1)*(2+Math.random()*3); p.vy+=.6; } else { p.s.material.map=TT[nextTech]; nextTech=(nextTech+1)%TT.length; } p.s.material.needsUpdate=true; p.s.visible=true; p.s.material.opacity=1; }
  var rip=[]; for(var k=0;k<6;k++){ var rm=mesh(new THREE.TorusGeometry(.3,.04,5,20),'#ffffff',0,-50,0,g,{transparent:true,opacity:0}); rm.rotation.x=Math.PI/2; rip.push({m:rm,t:1}); }
  function ripple(x,z){ for(var k=0;k<rip.length;k++) if(rip[k].t>=1){ var r=rip[k]; r.t=0; r.m.position.set(x,.74,z); return; } }
  return {update:function(dt,T){
    spawnT-=dt; if(spawnT<=0){ spawnT=.2; spawn(); }
    pops.forEach(function(p){ if(!p.live) return; p.t+=dt; p.vy-=9*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt;
      var pop=p.t<.28?(p.t/.28):1, sc=p.t<.28?(.3+1.05*Math.sin(pop*Math.PI*.62)/Math.sin(Math.PI*.62)):1;
      if(p.t>=.28&&p.t<.4) sc=1.05-(p.t-.28)*.4;
      var size=(p.code?1.35:1.15)*sc; p.s.scale.set(size,size,1); p.s.material.rotation=p.code?Math.sin(p.t*4)*.45*(p.spin>0?1:-1):Math.sin(p.t*3)*.15*p.spin;
      var r=Math.hypot(p.x,p.z), floor=r<1.6?2.86:.76;
      if(p.y<floor+.45&&p.vy<0){ if(floor>2&&r<1.6){ p.vy=Math.abs(p.vy)*.45; p.vx*=1.25; p.vz*=1.25; ripple(p.x,p.z); } else { ripple(p.x,p.z); p.live=false; p.s.visible=false; } }
      p.s.position.set(p.x,p.y,p.z); });
    rip.forEach(function(r){ if(r.t<1){ r.t+=dt*1.6; r.m.scale.setScalar(1+r.t*3.2); r.m.material.opacity=.8*(1-r.t); } else r.m.material.opacity=0; });
    jet.forEach(function(s,i){ s.position.y=[3.4,3.78,4.08][i]+Math.sin(T*9+i*1.7)*.06; s.scale.setScalar(1+Math.sin(T*11+i)*.1); });
    foam.forEach(function(f,i){ var s=1+((T*.35+i*.5)%1)*.25; f.scale.set(s,s,1); f.material.opacity=.7*(1-((T*.35+i*.5)%1)); });
    curtainM.opacity=.32+Math.sin(T*5)*.06;
  }};
})();
(function signpost(){
  var x=4.2,z=5.6,gy=terrainH(x,z); mesh(new THREE.CylinderGeometry(.14,.16,4.6,6),'#7a5232',x,gy+2.3,z); addC(x,z,.35,gy+4.4);
  ['skills','projects','experience','education','contact','dock','lookout'].forEach(function(id,i){
    var L=loc(id), ang=Math.atan2(L.x-x,L.z-z);
    var t=texture(256,64,function(c,w,h){ c.fillStyle=L.c; rr(c,2,2,w-4,h-4,14); c.fill(); c.fillStyle='#1f2340'; c.font='700 32px Fredoka, sans-serif'; c.textBaseline='middle'; c.textAlign='center'; c.fillText(L.sec+' ›',w/2,h/2+2); });
    var mat=new THREE.MeshBasicMaterial({map:t}), e=M('#5a3a20');
    var b=new THREE.Mesh(new THREE.BoxGeometry(.08,.4,1.6),[mat,mat,e,e,e,e]);
    var piv=new THREE.Group(); piv.position.set(x,gy+1.15+i*.44,z); piv.rotation.y=ang; b.position.z=.9; piv.add(b); scene.add(piv);
  });
  sign("Dylan's Island",'Welcome','#2fa8ff',-4.6,6.2,0,1.05);
  sign('Wishing Fountain','About me','#ff6b5b',3.9,-4.9,face(3.9,-4.9),.85);
})();

/* merge the static meshes of a group into one mesh per material (fewer draw calls) */
function bakeGroup(g){
  g.updateMatrixWorld(true); var inv=new THREE.Matrix4().copy(g.matrixWorld).invert(), rel=new THREE.Matrix4(), by={}, list=[];
  g.traverse(function(o){ if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)) list.push(o); });
  list.forEach(function(o){ var k=o.material.uuid; (by[k]=by[k]||{m:o.material,a:[]}).a.push(o); });
  Object.keys(by).forEach(function(k){ var B=by[k], vc=!!B.m.vertexColors, P=[], C=[];
    B.a.forEach(function(o){ var geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); rel.multiplyMatrices(inv,o.matrixWorld); geo.applyMatrix4(rel);
      var pa=geo.attributes.position.array; for(var i=0;i<pa.length;i++) P.push(pa[i]);
      if(vc){ var ca=geo.attributes.color?geo.attributes.color.array:null; for(i=0;i<pa.length;i++) C.push(ca?ca[i]:1); }
      geo.dispose(); o.parent.remove(o); });
    var mg=new THREE.BufferGeometry(); mg.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); if(vc) mg.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); mg.computeVertexNormals(); mg.computeBoundingSphere();
    g.add(new THREE.Mesh(mg,B.m)); });
}
/* decoration: Dylan's cottage (low-poly thatched cottage) */
(function cottage(){
  var x=LAY.cottage[0],z=LAY.cottage[1], gy=terrainH(x,z), g=grp(x,gy,z,face(x,z));
  var seed=7; function rnd(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
  var TIM='#d45f2a', CAP='#f6ad6a', WALL=M('#ffe1e8',{emissive:'#4a2430'}), BR=['#ea95b1','#d97c9c','#f3b0c6'];
  var glow=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffa23a')});
  function qb(p0,c,p1,t){ var u=1-t; return [u*u*p0[0]+2*u*t*c[0]+t*t*p1[0],u*u*p0[1]+2*u*t*c[1]+t*t*p1[1]]; }
  /* roof profile (front view): high eave on the left, long sweep down to the ground on the right */
  var IR=[[4.5,.55],[2.2,3.7],[0,6.1]], IL=[[0,6.1],[-2.2,3.7],[-4.5,.55]];
  var rs=new THREE.Shape(); rs.moveTo(-4.5,.55); rs.quadraticCurveTo(-5.0,.55,-4.82,1.1); rs.quadraticCurveTo(-2.75,4.55,-.75,6.7); rs.quadraticCurveTo(0,7.25,.75,6.7);
  rs.quadraticCurveTo(2.75,4.55,4.82,1.1); rs.quadraticCurveTo(5.0,.55,4.5,.55); rs.quadraticCurveTo(2.2,3.7,0,6.1); rs.quadraticCurveTo(-2.2,3.7,-4.5,.55);
  var rg=new THREE.ExtrudeGeometry(rs,{depth:7.2,bevelEnabled:true,bevelThickness:.38,bevelSize:.24,bevelSegments:2,curveSegments:5}); rg.translate(0,0,-3.6);
  function thatch(geo,y0,y1){ var pos=geo.attributes.position, col=new Float32Array(pos.count*3), lo=new THREE.Color('#f5a623'), hi=new THREE.Color('#ffd54d'), c=new THREE.Color(); for(var i=0;i<pos.count;i++){ var k=Math.max(0,Math.min(1,(pos.getY(i)-y0)/(y1-y0))); c.copy(lo).lerp(hi,k); col[i*3]=c.r; col[i*3+1]=c.g; col[i*3+2]=c.b; } geo.setAttribute('color',new THREE.BufferAttribute(col,3)); return geo; }
  var THM=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:0});
  mesh(thatch(rg,.4,7.2),THM,0,0,0,g);
  /* house body fitted under the roof */
  var ws=new THREE.Shape(), pts=[]; for(var i=0;i<=24;i++){ var q=qb(IR[0],IR[1],IR[2],i/24); if(q[0]<2.95) pts.push(q); } for(i=1;i<=24;i++){ q=qb(IL[0],IL[1],IL[2],i/24); if(q[0]>-2.95) pts.push(q); }
  ws.moveTo(-2.95,0); ws.lineTo(2.95,0); ws.lineTo(2.95,pts[0][1]-.05); pts.forEach(function(q){ ws.lineTo(q[0],q[1]-.05); }); ws.lineTo(-2.95,pts[pts.length-1][1]-.05);
  var wg=new THREE.ExtrudeGeometry(ws,{depth:6,bevelEnabled:false,curveSegments:4}); wg.translate(0,0,-3); mesh(wg,WALL,0,0,0,g);
  mesh(new THREE.BoxGeometry(6.4,.3,6.4),'#d8c8d8',0,.15,0,g);
  /* timber helpers: beam between two points on a wall plane, log ends */
  function beam(ax,ay,bx,by,zz,th,side){ var L=Math.hypot(bx-ax,by-ay), m=mesh(new THREE.BoxGeometry(L+th*.6,th,.2),TIM,(ax+bx)/2,(ay+by)/2,zz,g); m.rotation.z=Math.atan2(by-ay,bx-ax); if(side){ var w=new THREE.Group(); g.add(w); w.rotation.y=-Math.PI/2; w.position.set(side,0,0); g.remove(m); m.position.set((ax+bx)/2,(ay+by)/2,0); w.add(m); } return m; }
  function logEnd(px,py,pz,r,dir){ var c=mesh(new THREE.CylinderGeometry(r,r,.55,7),TIM,px,py,pz,g), e=mesh(new THREE.CylinderGeometry(r*.72,r*.72,.57,7),CAP,px,py,pz,g); if(dir==='x'){ c.rotation.z=e.rotation.z=Math.PI/2; } else { c.rotation.x=e.rotation.x=Math.PI/2; } }
  function win(px,py,pz,w,h,side){ var gw=new THREE.Group(); gw.position.set(px,py,pz); if(side) gw.rotation.y=side; g.add(gw);
    mesh(new THREE.BoxGeometry(w,h,.08),glow,0,0,0,gw);
    [[0,h/2+.07,w+.32,.16],[0,-h/2-.07,w+.32,.16]].forEach(function(b){ mesh(new THREE.BoxGeometry(b[2],b[3],.2),TIM,b[0],b[1],.04,gw); });
    [-1,1].forEach(function(sx){ mesh(new THREE.BoxGeometry(.16,h+.3,.2),TIM,sx*(w/2+.07),0,.04,gw); });
    mesh(new THREE.BoxGeometry(.07,h,.12),TIM,0,0,.04,gw); mesh(new THREE.BoxGeometry(w,.07,.12),TIM,0,0,.04,gw);
    mesh(new THREE.BoxGeometry(w+.5,.12,.34),TIM,0,-h/2-.2,.12,gw); }
  /* front (door side, gable end) */
  var FZ=3.03;
  beam(-3.05,.2,3.05,.2,FZ,.24); beam(-3.05,2.45,3.05,2.45,FZ,.26);
  [-2.92,2.92].forEach(function(px){ beam(px,0,px,2.6,FZ,.26); });
  beam(-2.55,2.5,-.18,5.62,FZ,.24); beam(2.55,2.5,.18,5.62,FZ,.24); beam(0,2.45,0,5.7,FZ,.22); beam(-1.3,4.25,1.3,4.25,FZ,.22);
  logEnd(-3.05,2.45,3.2,.17); logEnd(3.05,2.45,3.2,.17); logEnd(-1.3,4.25,3.2,.15); logEnd(1.3,4.25,3.2,.15); logEnd(0,5.6,3.2,.15);
  win(-1.85,1.35,FZ+.02,.95,.95); win(1.85,1.35,FZ+.02,.95,.95); win(-.75,3.35,FZ+.02,.55,.55); win(.75,3.35,FZ+.02,.5,.5);
  /* door with a warm glow window */
  mesh(new THREE.BoxGeometry(1.2,2.1,.16),'#a54d22',0,1.05,FZ+.03,g);
  [-.3,0,.3].forEach(function(dx){ mesh(new THREE.BoxGeometry(.04,2.0,.18),'#8a3d1a',dx,1.05,FZ+.04,g); });
  mesh(new THREE.BoxGeometry(.5,.42,.2),glow,0,1.6,FZ+.05,g); mesh(new THREE.SphereGeometry(.08,6,6),'#ffd23f',.4,1.05,FZ+.16,g);
  [-1,1].forEach(function(sx){ mesh(new THREE.BoxGeometry(.18,2.3,.24),TIM,sx*.69,1.15,FZ+.04,g); }); mesh(new THREE.BoxGeometry(1.56,.2,.26),TIM,0,2.25,FZ+.05,g);
  mesh(new THREE.BoxGeometry(1.8,.16,1.0),'#cfc6d6',0,.33,3.55,g);
  /* left wall (high eave) */
  mesh(new THREE.BoxGeometry(.2,.24,6.1),TIM,-3.03,.2,0,g); mesh(new THREE.BoxGeometry(.2,.24,6.1),TIM,3.03,.2,0,g);
  /* back wall */
  win(-1.2,1.35,-3.05,.9,.9,Math.PI); beam(-3.05,.2,3.05,.2,-3.03,.24); beam(-3.05,2.45,3.05,2.45,-3.03,.26);
  /* stone bricks scattered on the walls */
  function clear(px,py,list){ for(var k=0;k<list.length;k++){ var b=list[k]; if(Math.abs(px-b[0])<b[2]&&Math.abs(py-b[1])<b[3]) return false; } return true; }
  var FRONT=[[0,1.1,.95,1.35],[-1.85,1.3,.85,.8],[1.85,1.3,.85,.8],[-.75,3.35,.5,.45],[.75,3.35,.5,.45],[0,2.45,9,.3],[0,.2,9,.3],[-2.92,1.3,.32,9],[2.92,1.3,.32,9],[0,4,.3,9],[0,4.25,1.6,.25]];
  var placed=0; for(var t=0;t<120&&placed<16;t++){ var bx=-2.6+rnd()*5.2, by=.5+rnd()*3.3; if(by>2.6&&Math.abs(bx)>1.2) continue; if(by>3.9&&Math.abs(bx)>.7) continue; if(!clear(bx,by,FRONT)) continue;
    mesh(new THREE.BoxGeometry(.36+rnd()*.18,.2,.1),BR[placed%3],bx,by,FZ-.01,g); placed++; }
  placed=0; for(t=0;t<120&&placed<8;t++){ var kx=-2.6+rnd()*5.2, ky=.5+rnd()*1.8; if(!clear(kx,ky,[[-1.2,1.3,.8,.8],[0,.2,9,.3]])) continue; mesh(new THREE.BoxGeometry(.36+rnd()*.18,.2,.1),BR[placed%3],kx,ky,-3.01,g); placed++; }
  /* dormer on the long roof slope */
  [[1.55,-.6,0],[-1.55,.6,Math.PI]].forEach(function(D){ var dg=new THREE.Group(); dg.position.set(D[0],0,D[1]); dg.rotation.y=D[2]; g.add(dg);
  var ds=new THREE.Shape(); ds.moveTo(-.75,3.2); ds.lineTo(.75,3.2); ds.lineTo(.75,4.75); ds.lineTo(0,5.3); ds.lineTo(-.75,4.75); ds.closePath();
  var dbg=new THREE.ExtrudeGeometry(ds,{depth:1.6,bevelEnabled:false}); dbg.rotateY(Math.PI/2); mesh(dbg,WALL,0,0,0,dg);
  var dr=new THREE.Shape(); dr.moveTo(-1.18,4.55); dr.quadraticCurveTo(-1.3,4.8,-1.08,4.95); dr.quadraticCurveTo(-.5,5.55,0,5.85); dr.quadraticCurveTo(.5,5.55,1.08,4.95); dr.quadraticCurveTo(1.3,4.8,1.18,4.55); dr.quadraticCurveTo(.5,5.0,0,5.3); dr.quadraticCurveTo(-.5,5.0,-1.18,4.55);
  var drg=new THREE.ExtrudeGeometry(dr,{depth:1.75,bevelEnabled:true,bevelThickness:.2,bevelSize:.12,bevelSegments:2,curveSegments:4}); drg.rotateY(Math.PI/2); mesh(thatch(drg,4.4,5.9),THM,0,0,0,dg);
  var dw=new THREE.Group(); dw.position.set(1.62,4.15,0); dw.rotation.y=Math.PI/2; dg.add(dw);
  mesh(new THREE.BoxGeometry(.62,.62,.08),glow,0,0,0,dw); [[0,.38,.94,.14],[0,-.38,.94,.14]].forEach(function(b){ mesh(new THREE.BoxGeometry(b[2],b[3],.18),TIM,b[0],b[1],.04,dw); }); [-1,1].forEach(function(sx){ mesh(new THREE.BoxGeometry(.14,.9,.18),TIM,sx*.38,0,.04,dw); }); mesh(new THREE.BoxGeometry(.06,.62,.12),TIM,0,0,.04,dw); });
  /* round chimney with pink bricks */
  var cx0=-1.25, cz0=-2.15; var CHM=M('#fff1ec',{emissive:'#3a2228'}); mesh(new THREE.CylinderGeometry(.5,.56,4.0,8),CHM,cx0,6.0,cz0,g); mesh(new THREE.CylinderGeometry(.66,.6,.42,8),CHM,cx0,8.15,cz0,g); mesh(new THREE.CylinderGeometry(.42,.42,.05,8),'#5b3a3a',cx0,8.36,cz0,g);
  for(i=0;i<12;i++){ var a=i*2.39, by2=6.4+(i%6)*.3, bm=mesh(new THREE.BoxGeometry(.32,.17,.12),BR[i%3],cx0+Math.sin(a)*.53,by2,cz0+Math.cos(a)*.53,g); bm.rotation.y=a; }
  smoke.push(worldOf(g,cx0,8.5,cz0));
  /* flat stepping stones to the door */
  [[0,3.95,.42],[.32,4.7,.36],[-.3,5.35,.4],[.22,6.05,.36],[-.15,6.7,.34]].forEach(function(st,i){ var m=mesh(new THREE.CylinderGeometry(st[2],st[2]*1.08,.1,6),i%2?'#cfc8d8':'#bdb4c9',st[0],.05,st[1],g); m.scale.x=1.35; m.rotation.y=i*.7; });
  /* pink low-poly rocks */
  var RK=['#f3a9c4','#e993b4','#d99ab8','#c48aa9'];
  [[-5.0,4.7,.75],[-5.7,2.4,.42],[4.95,4.5,.85],[5.75,3.0,.4],[3.2,6.6,.48],[-3.5,6.4,.55],[-2.5,7.0,.3],[6.3,-.8,.62],[-6.1,-4.4,.7],[2.0,-4.6,.45]].forEach(function(r,i){
    var m=mesh(new THREE.IcosahedronGeometry(r[2],0),RK[i%4],r[0],r[2]*.45,r[1],g); m.scale.set(1.25,.85,1.05); m.rotation.set(rnd()*.6,rnd()*3,rnd()*.4);
    if(r[2]>=.55){ var w=worldOf(g,r[0],0,r[1]); addC(w.x,w.z,r[2]*1.1,gy+r[2]*.9); } });
  /* grass tufts */
  var tufts=[]; for(t=0;t<260&&tufts.length<46;t++){ var ga=rnd()*Math.PI*2, gr=3.6+rnd()*3.1, tx=Math.sin(ga)*gr, tz=Math.cos(ga)*gr; if(Math.abs(tx)<1.1&&tz>2.8) continue; if(Math.abs(tx)<5.2&&Math.abs(tz)<4.2) continue; tufts.push([tx,tz]); }
  var bl=new THREE.ConeGeometry(.07,.5,3); bl.translate(0,.25,0); var tm=new THREE.InstancedMesh(bl,M('#5cbf3f'),tufts.length*3), td=new THREE.Object3D();
  tufts.forEach(function(tf,i){ for(var k=0;k<3;k++){ td.position.set(tf[0]+(k-1)*.09,0,tf[1]+(k%2)*.06); td.rotation.set((k-1)*.35,0,(k-1)*.3); td.scale.setScalar(.8+rnd()*.5); td.updateMatrix(); tm.setMatrixAt(i*3+k,td.matrix); } }); g.add(tm);
  /* two low-poly trees like the picture: stacked bush tree (left) and a big forked tree (right) */
  var tl=new THREE.Group(); tl.position.set(-6.0,0,-2.7); g.add(tl);
  mesh(new THREE.CylinderGeometry(.22,.34,2.6,6),'#c9582b',0,1.3,0,tl);
  [[0,2.8,0,1.0,'#79c843'],[-.55,3.55,.25,.85,'#9ad94c'],[.5,3.4,-.3,.82,'#6abb3a'],[.1,4.35,.1,.75,'#a6e05a'],[-.25,2.55,.7,.68,'#8bd148'],[.35,2.5,-.75,.62,'#79c843'],[0,5.05,0,.5,'#b2e866']].forEach(function(b){ var m=mesh(new THREE.IcosahedronGeometry(b[3],0),b[4],b[0],b[1],b[2],tl); m.rotation.set(rnd(),rnd()*3,rnd()); });
  var tr=new THREE.Group(); tr.position.set(6.0,0,-3.1); g.add(tr);
  mesh(new THREE.CylinderGeometry(.3,.44,1.7,6),'#c9582b',0,.85,0,tr);
  [-.5,.5].forEach(function(a){ var br=mesh(new THREE.CylinderGeometry(.16,.26,1.9,6),'#c9582b',Math.sin(a)*.75,2.35,0,tr); br.rotation.z=-a; });
  var cn=mesh(new THREE.DodecahedronGeometry(2.0,0),'#a8d63a',0,4.3,0,tr); cn.scale.set(1.2,.82,1.1); cn.rotation.set(.3,.5,.1);
  [[-6.0,-2.7],[6.0,-3.1]].forEach(function(q){ var w=worldOf(g,q[0],0,q[1]); addC(w.x,w.z,.5,gy+3); });
  /* small flower patches for Rosa */
  [[2.1,5.1],[-1.9,4.8],[-2.3,5.7],[1.8,6.3]].forEach(function(f,i){ for(var k=0;k<4;k++){ mesh(new THREE.IcosahedronGeometry(.15,0),['#ff7ab6','#ffd23f','#ffffff','#ff6b5b'][(i+k)%4],f[0]+(k%2)*.3-.15,.32,f[1]+(k>1?.25:-.05),g); } mesh(new THREE.ConeGeometry(.3,.35,5),'#4fae3a',f[0],.17,f[1]+.1,g); });
  /* lights: string lights under the front of the roof, lanterns by the door, path lights, fairy lights in the trees */
  var CB=['#ffd23f','#ff7ab6','#7dd3fc','#86efac','#fdba74'].map(function(c){ return decoMat(c,.6); }), cbg=new THREE.SphereGeometry(.11,8,6), wire=[], ci=0;
  [[IL[2],IL[1],IL[0]],[IR[2],IR[1],IR[0]]].forEach(function(cv,side){ for(var k=0;k<=18;k++){ var q2=qb(cv[0],cv[1],cv[2],side?1-k/18:k/18); if(q2[1]<1.1) continue; var bx2=q2[0]*.97, by3=q2[1]-.42; wire.push(new THREE.Vector3(bx2,by3+.08,3.9)); if(k%1===0){ mesh(cbg,CB[ci%5],bx2,by3,3.9,g); if(ci%3===0) decoGlow(bx2,by3,3.95,.9,['#ffd23f','#ff7ab6','#7dd3fc','#86efac','#fdba74'][ci%5],g); ci++; } } });
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wire),new THREE.LineBasicMaterial({color:0x3a2a20})));
  var LNM=decoMat('#ffd27a',.5,'#ffb347');
  [-1.04,1.04].forEach(function(lx){ mesh(new THREE.BoxGeometry(.06,.06,.3),'#3a2a20',lx,2.05,FZ+.2,g); mesh(new THREE.BoxGeometry(.22,.3,.22),LNM,lx,1.85,FZ+.32,g); mesh(new THREE.ConeGeometry(.2,.16,4),'#3a2a20',lx,2.08,FZ+.32,g).rotation.y=Math.PI/4; decoGlow(lx,1.85,FZ+.38,1.8,'#ffc870',g,.1); });
  [[-1.1,4.45],[1.1,4.45],[-1.05,6.55],[1.05,6.55]].forEach(function(q){ mesh(new THREE.CylinderGeometry(.07,.09,.7,6),'#3a2a20',q[0],.35,q[1],g); mesh(new THREE.BoxGeometry(.2,.22,.2),LNM,q[0],.8,q[1],g); mesh(new THREE.ConeGeometry(.18,.14,4),'#3a2a20',q[0],.98,q[1],g).rotation.y=Math.PI/4; decoGlow(q[0],.82,q[1],1.2,'#ffc870',g); var w=worldOf(g,q[0],0,q[1]); lightPool(w.x,gy,w.z,1.5,'#ffc870',0,.5); });
  var FLM=decoMat('#fff1b0',.5,'#ffd27a');
  for(i=0;i<12;i++){ var fa=i*2.1, fy=2.5+(i%5)*.55; mesh(new THREE.SphereGeometry(.08,6,5),i%3?FLM:CB[i%5],Math.sin(fa)*1.02,fy,Math.cos(fa)*1.02,tl); }
  for(i=0;i<16;i++){ var fb=i*2.4, fe=-.55+(i%5)*.22, fk=.93; mesh(new THREE.SphereGeometry(.09,6,5),i%3?FLM:CB[i%5],Math.cos(fe)*Math.sin(fb)*2.4*fk,4.3+Math.sin(fe)*1.64*fk,Math.cos(fe)*Math.cos(fb)*2.2*fk,tr); }
  var dp=worldOf(g,0,0,4.6); lightPool(dp.x,gy,dp.z,3,'#ffc870',.04,.6);
  bakeGroup(g);
  /* colliders: house + low roof edge */
  addC(x,z,4.3,gy+6.9);
  [[3.7,-2.3],[3.7,0],[3.7,2.2],[-3.7,-2.3],[-3.7,0],[-3.7,2.2]].forEach(function(q){ var w=worldOf(g,q[0],0,q[1]); addC(w.x,w.z,1.15,gy+2); });
  var door=worldOf(g,0,0,4.9);
  inter(door.x,door.z,2.2,"Go inside Dylan's cottage 🏠",function(){ enterRoom(); },null,'cottage');
  var co=worldOf(g,0,0,6.0); co.y=terrainH(co.x,co.z); SPOTS.cottageOut={p:co,ry:g.rotation.y};
  var s=worldOf(g,5.4,0,6.2); sign("Dylan's Cottage",'Home','#ff6b5b',s.x,s.z,g.rotation.y,.9);
  var gp=worldOf(g,1.15,0,5.6); gp.y=terrainH(gp.x,gp.z); SPOTS.garden={p:gp,ry:g.rotation.y+Math.PI/2};
})();

/* light helpers for the carts, car park and bus station */
var DECOC={}; function decoCol(c,base){ var k=c+'|'+(base==null?.6:base); return DECOC[k]||(DECOC[k]=decoMat(c,base==null?.6:base)); }
/* a short lantern post with a glow and a light pool on the ground */
function lanternPost(g,lx,lz,h,col){ h=h||1.9; col=col||'#ffc870'; var lm=decoCol('#ffd27a',.5);
  mesh(new THREE.CylinderGeometry(.06,.08,h,6),'#3a2a20',lx,h/2,lz,g); mesh(new THREE.BoxGeometry(.32,.05,.32),'#3a2a20',lx,h,lz,g);
  mesh(new THREE.BoxGeometry(.28,.34,.28),lm,lx,h+.2,lz,g); mesh(new THREE.ConeGeometry(.24,.2,4),'#3a2a20',lx,h+.47,lz,g).rotation.y=Math.PI/4;
  decoGlow(lx,h+.2,lz,2.3,col,g,.08); var w=worldOf(g,lx,0,lz); lightPool(w.x,terrainH(w.x,w.z),w.z,2.3,col,0,.5); addC(w.x,w.z,.2,w.y+h+.5); }
/* colored bulbs hanging round the rim of a canopy */
function rimBulbs(parent,r,y,n,cols,sz){ var bg=new THREE.SphereGeometry(sz||.09,8,6); for(var i=0;i<n;i++){ var a=i/n*Math.PI*2, c=cols[i%cols.length]; mesh(bg,decoCol(c),Math.cos(a)*r,y,Math.sin(a)*r,parent); if(i%2===0) decoGlow(Math.cos(a)*r,y,Math.sin(a)*r,.9,c,parent); } }
/* a string of bulbs between two points with a little sag */
function bulbString(parent,a,b,n,sag,cols,sz){ var pts=[], bg=new THREE.SphereGeometry(sz||.09,8,6); for(var i=0;i<=n;i++){ var t=i/n, v=new THREE.Vector3().lerpVectors(a,b,t); v.y-=Math.sin(t*Math.PI)*sag; pts.push(v); if(i>0&&i<n){ var c=cols[i%cols.length]; mesh(bg,decoCol(c),v.x,v.y-.08,v.z,parent); if(i%2) decoGlow(v.x,v.y-.08,v.z,.9,c,parent); } }
  parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x2b2f3a}))); }
/* tall car park lamp: pole, arm toward the lot center, bright head, big light pool */
function tallLamp(g,lx,lz){ var d=Math.hypot(lx,lz)||1, dx=-lx/d, dz=-lz/d, hx=lx+dx*1.0, hz=lz+dz*1.0, hm=decoCol('#fff6d6',.35);
  mesh(new THREE.CylinderGeometry(.1,.14,4.4,7),'#3a3f4a',lx,2.2,lz,g); var arm=mesh(new THREE.BoxGeometry(1.1,.1,.1),'#3a3f4a',lx+dx*.5,4.35,lz+dz*.5,g); arm.rotation.y=Math.atan2(-dz,dx);
  var hd=mesh(new THREE.BoxGeometry(.62,.16,.38),'#3a3f4a',hx,4.32,hz,g); hd.rotation.y=arm.rotation.y; var lens=mesh(new THREE.BoxGeometry(.5,.05,.28),hm,hx,4.22,hz,g); lens.rotation.y=arm.rotation.y;
  decoGlow(hx,4.15,hz,3.2,'#fff1c8',g,.06); var w=worldOf(g,hx,0,hz); lightPool(w.x,terrainH(w.x,w.z),w.z,4.4,'#fff1c8',0,.55); var pw=worldOf(g,lx,0,lz); addC(pw.x,pw.z,.25,pw.y+4.5); }
var WARM=['#ffd23f','#ff7ab6','#7dd3fc','#86efac','#fdba74'], EDISON=['#ffe3a0','#ffd27a','#fff1c8'];
/* push cart builder shared by the ice cream and coffee carts */
function pushCart(g,body,stripe,trim,top){
  mesh(new THREE.BoxGeometry(3,.75,1.5),body,0,.66,0,g);
  for(var i=0;i<6;i++) mesh(new THREE.BoxGeometry(.25,.75,.04),stripe,-1.25+i*.5,.66,.77,g);
  mesh(new THREE.BoxGeometry(3.1,.1,1.6),trim,0,.27,0,g);
  mesh(new THREE.BoxGeometry(3.2,.1,1.7),top,0,1.08,0,g);
  [-1.6,1.6].forEach(function(x){ var w=mesh(new THREE.CylinderGeometry(.42,.42,.12,18),trim,x,.42,0,g); w.rotation.z=Math.PI/2; var hub=mesh(new THREE.CylinderGeometry(.14,.14,.14,8),'#ffffff',x*1.01,.42,0,g); hub.rotation.z=Math.PI/2; for(var k=0;k<4;k++){ var sp=mesh(new THREE.BoxGeometry(.03,.7,.05),'#ffffff',x*1.005,.42,0,g); sp.rotation.x=k*Math.PI/4; } });
  mesh(new THREE.BoxGeometry(.5,.06,.06),'#3a3f4a',1.95,.95,.45,g); mesh(new THREE.BoxGeometry(.5,.06,.06),'#3a3f4a',1.95,.95,-.45,g); mesh(new THREE.CylinderGeometry(.06,.06,1,6),'#3a3f4a',2.2,.95,0,g).rotation.x=Math.PI/2;
  [-.7,.7].forEach(function(x){ var w=worldOf(g,x,0,0); addC(w.x,w.z,.88,w.y+1.13); });
}
function stripeCanopy(parent,r,h,c1,c2,n){ for(var i=0;i<n;i++) mesh(new THREE.ConeGeometry(r,h,n,1,true,i/n*Math.PI*2,Math.PI*2/n),i%2?c2:c1,0,0,0,parent,{side:THREE.DoubleSide}); }

/* PROJECTS: ice cream cart with a vendor, one flavor per project */
(function iceCart(){
  var L=loc('projects'), gy=terrainH(L.x,L.z), g=grp(L.x,gy,L.z,face(L.x,L.z));
  pushCart(g,'#fff0f6','#ff9ec8','#ff7ab6','#ffffff');
  mesh(new THREE.BoxGeometry(2.75,.03,1.25),'#d9dee6',0,1.145,0,g);
  PJ.forEach(function(pj,k){ var tx=-.86+(k%3)*.86, tz=-.4+Math.floor(k/3)*.4;
    mesh(new THREE.CylinderGeometry(.18,.17,.12,14),'#eef1f5',tx,1.19,tz,g);
    mesh(new THREE.CylinderGeometry(.15,.15,.05,14),FLAVOR[k%9],tx,1.25,tz,g);
    var sc=mesh(new THREE.SphereGeometry(.11,10,8),FLAVOR[k%9],tx+.03,1.28,tz-.02,g); sc.scale.y=.6;
  });
  mesh(new THREE.BoxGeometry(.5,.2,.3),'#ffd23f',1.3,1.23,.62,g);
  var hide=new THREE.Group(); g.add(hide);
  mesh(new THREE.CylinderGeometry(.05,.05,2.4,6),'#ffffff',0,2.1,-.72,hide);
  var can=new THREE.Group(); can.position.set(0,3.3,-.72); hide.add(can); stripeCanopy(can,2.05,.6,'#ff7ab6','#ffffff',10); rimBulbs(can,1.98,-.38,14,['#ff9ec8','#fff2c0','#7dd3fc','#ffd23f','#c4b5fd']);
  mesh(new THREE.SphereGeometry(.12,8,6),'#ffd23f',0,3.65,-.72,hide);
  /* big cone on a pole */
  var cg=grp(-2.4,0,-.9,0,g); mesh(new THREE.CylinderGeometry(.07,.09,2.5,6),'#ffffff',0,1.25,0,cg);
  var cone=mesh(new THREE.ConeGeometry(.5,1.3,10),'#e0a95c',0,3.1,0,cg); cone.rotation.x=Math.PI;
  decoGlow(0,5.42,0,1.6,'#ff6b8a',cg,.15); mesh(new THREE.SphereGeometry(.56,12,10),'#ff9ec8',0,3.9,0,cg); mesh(new THREE.SphereGeometry(.5,12,10),'#fff2c0',0,4.45,0,cg); mesh(new THREE.SphereGeometry(.42,12,10),'#8b5a3c',0,4.92,0,cg); mesh(new THREE.SphereGeometry(.13,8,6),'#e2574c',0,5.42,0,cg);
  var cw=worldOf(cg,0,0,0); addC(cw.x,cw.z,.25,gy+5);
  lanternPost(g,-1.9,1.7,1.9,'#ffb3d1'); lanternPost(g,2.4,1.4,1.9,'#ffb3d1'); var icp=worldOf(g,0,0,.4); lightPool(icp.x,gy,icp.z,4.2,'#ff9ec8',0,.4);
  SPOTS.icT=[bistro(g,3.6,1.9,'#ffffff','#ff9ec8'),bistro(g,4.3,-1.6,'#ffffff','#8fd6ff')]; var iq=worldOf(g,1.1,0,2.7); iq.y=terrainH(iq.x,iq.z); SPOTS.icQ={p:iq,ry:g.rotation.y+Math.PI};
  vendorAt(g,0,-1.25,{id:'projects',name:'Mia · Ice cream',look:{s:1,hc:3,hs:3,sh:7,pa:4,hat:0,gl:0},apron:'#ff9ec8',line:function(){ return 'Hi '+save.name+'! Every flavor is a project 🍦'; }});
  var front=worldOf(g,0,0,1.9);
  inter(front.x,front.z,2.2,'Order a scoop · Projects',function(){ openFocus('projects'); },null,'projects');
  marker(front.x,gy+2.9,front.z,L.c);
  FOCUS.projects={eye:worldOf(g,0,4.25,1.1),look:worldOf(g,0,1.15,0),hide:[hide]};
  var s=worldOf(g,-4.3,0,2.2); sign('Scoops Ice Cream','Projects','#ff7ab6',s.x,s.z,g.rotation.y,.9);
  L.spawn=worldOf(g,0,0,6.2);
})();

/* PROJECTS: bus station */
function projTex(p){
  return texture(640,420,function(c,W,H){
    var g=c.createLinearGradient(0,0,W,H); g.addColorStop(0,p.c1); g.addColorStop(1,p.c2); c.fillStyle=g; c.fillRect(0,0,W,H);
    c.fillStyle='rgba(255,255,255,.1)'; for(var i=0;i<6;i++){ c.beginPath(); c.arc(80+i*110,H*.42+Math.sin(i)*30,40+i*6,0,Math.PI*2); c.fill(); }
    c.fillStyle='rgba(20,20,40,.55)'; c.fillRect(0,H-160,W,160);
    c.font='700 26px Fredoka, sans-serif'; var lbl=STL[p.st].toUpperCase(); var lw=c.measureText(lbl).width+40;
    c.fillStyle='#fffaf0'; rr(c,28,26,lw,46,23); c.fill(); c.fillStyle={prog:'#b07000',ship:'#178a5c',arch:'#5f6480'}[p.st]; c.fillText(lbl,48,58);
    c.fillStyle='#fff'; c.font='700 '+(p.t.length>14?50:60)+'px Fredoka, sans-serif'; c.fillText(p.t,30,H-96);
    c.fillStyle='rgba(255,255,255,.9)'; c.font='700 25px Nunito, sans-serif'; c.fillText(p.line,30,H-56);
    c.fillStyle={prog:'#ffd23f',ship:'#5ef0b5',arch:'#d6d9e6'}[p.st]; c.font='700 20px "DM Mono", monospace'; c.fillText(p.tags.slice(0,4).join(' · '),30,H-22);
  });
}
function eduTex(e){
  return texture(640,420,function(c,W,H){
    var g=c.createLinearGradient(0,0,W,H); g.addColorStop(0,e.c1); g.addColorStop(1,e.c2); c.fillStyle=g; c.fillRect(0,0,W,H);
    c.fillStyle='rgba(255,255,255,.12)'; for(var i=0;i<5;i++){ c.beginPath(); c.arc(520-i*40,110+i*18,60-i*8,0,Math.PI*2); c.fill(); }
    c.font='88px sans-serif'; c.fillText(e.k==='Degree'?'🎓':'📜',W-140,130);
    c.font='700 26px Fredoka, sans-serif'; var lbl=e.k.toUpperCase(), lw=c.measureText(lbl).width+40; c.fillStyle='#fffaf0'; rr(c,28,26,lw,46,23); c.fill(); c.fillStyle='#1f2340'; c.fillText(lbl,48,58);
    c.fillStyle='rgba(20,20,40,.55)'; c.fillRect(0,H-170,W,170);
    c.fillStyle='#fff'; var fs=e.s.length>16?44:56; c.font='700 '+fs+'px Fredoka, sans-serif'; c.fillText(e.s,30,H-104);
    c.fillStyle='rgba(255,255,255,.9)'; c.font='700 26px Nunito, sans-serif'; c.fillText(e.org,30,H-62);
    if(e.st==='prog'){ c.fillStyle='#c9ced6'; c.font='italic 700 24px Nunito, sans-serif'; } else { c.fillStyle='#5ef0b5'; c.font='700 22px "DM Mono", monospace'; } c.fillText(e.when,30,H-24);
  });
}
(function busStation(){
  var L=loc('education'), gy=terrainH(L.x,L.z), out=Math.atan2(L.x,L.z);
  mesh(new THREE.CylinderGeometry(4.2,4.4,.3,24),'#cfd3da',L.x,gy+.15,L.z);
  EDU.forEach(function(p,k){
    var ph=out+(k-3)*(25*Math.PI/180), bx=L.x+Math.sin(ph)*8.5, bz=L.z+Math.cos(ph)*8.5, by=terrainH(bx,bz);
    var g=grp(bx,by,bz,Math.atan2(L.x-bx,L.z-bz));
    mesh(new THREE.CylinderGeometry(.11,.13,3.1,6),'#3a3f4a',-1.55,1.55,0,g); mesh(new THREE.CylinderGeometry(.11,.13,3.1,6),'#3a3f4a',1.55,1.55,0,g);
    var e=M('#1f2340'), f=new THREE.MeshBasicMaterial({map:eduTex(p)});
    var b=new THREE.Mesh(new THREE.BoxGeometry(3.2,2.1,.12),[e,e,e,e,f,e]); b.position.y=2.05; g.add(b);
    mesh(new THREE.BoxGeometry(3.6,.16,.6),p.c2,0,3.2,0,g); mesh(new THREE.BoxGeometry(1.6,.06,.14),decoCol('#fff6d6',.35),0,3.09,.36,g); decoGlow(0,3.0,.45,1.8,'#fff1c8',g,.05); var bfp=worldOf(g,0,0,1.5); lightPool(bfp.x,by,bfp.z,2.2,'#fff1c8',0,.45);
    var l1=worldOf(g,-1.55,0,0), l2=worldOf(g,1.55,0,0); addC(l1.x,l1.z,.25,by+3.1); addC(l2.x,l2.z,.25,by+3.1);
    var front=worldOf(g,0,0,2.1);
    inter(front.x,front.z,1.6,'Read this stop: '+p.s,function(){ openFocus('education',k,{eye:worldOf(g,0,2.2,4.6),look:worldOf(g,0,2.05,0)}); },null,'education');
  });
  var d=Math.hypot(L.x,L.z), sx=L.x-L.x/d*4.6, sz=L.z-L.z/d*4.6, sgy=terrainH(sx,sz), g2=grp(sx,sgy,sz,face(L.x,L.z));
  [[-2.7,.9],[2.7,.9],[-2.7,-1],[2.7,-1]].forEach(function(q){ mesh(new THREE.CylinderGeometry(.1,.1,3.1,6),'#3a3f4a',q[0],1.55,q[1],g2); var w=worldOf(g2,q[0],0,q[1]); addC(w.x,w.z,.22,sgy+3.2); });
  mesh(new THREE.BoxGeometry(6.4,.22,2.8),'#2fa8ff',0,3.2,0,g2); mesh(new THREE.BoxGeometry(5.4,.06,.24),decoCol('#fff6d6',.4),0,3.06,.2,g2); [-1.8,0,1.8].forEach(function(x){ decoGlow(x,2.98,.25,2,'#fff1c8',g2,.05); }); var shp=worldOf(g2,0,0,.4); lightPool(shp.x,sgy,shp.z,4.2,'#fff1c8',0,.55);
  bulbString(g2,new THREE.Vector3(-3.2,3.05,1.4),new THREE.Vector3(3.2,3.05,1.4),14,.18,WARM,.09);
  mesh(new THREE.BoxGeometry(5.6,2,.06),winMat('#cfe9ff'),0,1.5,-1.05,g2);
  SPOTS.bench=[-.75,.75].map(function(bx){ var w=worldOf(g2,bx,0,-.62); w.y=sgy+.41; return {p:w,ry:g2.rotation.y}; }); var bst=worldOf(g2,-2.1,0,1.9); bst.y=terrainH(bst.x,bst.z); SPOTS.busStand={p:bst,ry:g2.rotation.y+Math.PI+.4};
  mesh(new THREE.BoxGeometry(3,.14,.55),'#b8895a',0,.55,-.6,g2); mesh(new THREE.BoxGeometry(.12,.5,.5),'#3a3f4a',-1.3,.27,-.6,g2); mesh(new THREE.BoxGeometry(.12,.5,.5),'#3a3f4a',1.3,.27,-.6,g2);
  var bwall=worldOf(g2,0,0,-1.05); addC(bwall.x,bwall.z,.6,sgy+3); var bw2=worldOf(g2,-2,0,-1.05), bw3=worldOf(g2,2,0,-1.05); addC(bw2.x,bw2.z,.5,sgy+3); addC(bw3.x,bw3.z,.5,sgy+3);
  var led=texture(512,140,function(c,W,H){ c.fillStyle='#0b0b0c'; c.fillRect(0,0,W,H); c.fillStyle='#ffb000'; c.font='700 26px "DM Mono", monospace'; c.fillText('D  ROUTE BOARD · EDUCATION',16,32);
    c.font='600 21px "DM Mono", monospace'; EDU.slice(0,3).forEach(function(p,i){ c.fillStyle='#ffcf5a'; c.fillText(p.s.toUpperCase().slice(0,20),16,66+i*26); c.fillStyle='#5ef0b5'; c.fillText(p.k==='Degree'?'DONE':'EARNED',380,66+i*26); }); });
  mesh(new THREE.BoxGeometry(3.9,1.1,.12),'#1f2340',0,2.45,1.22,g2);
  plane(3.7,1,led,0,2.45,1.29,g2);
  var ip=worldOf(g2,0,0,2.7);
  inter(ip.x,ip.z,2,'Read the route board · Education & certs',function(){ openFocus('education'); },null,'education');
  marker(ip.x,sgy+4.2,ip.z,L.c);
  FOCUS.education={eye:worldOf(g2,0,2.7,5.4),look:worldOf(g2,0,2.35,1.2)};
  var bus=grp(0,0,0,0); var bp=worldOf(g2,5.6,0,.6); bus.position.set(bp.x,terrainH(bp.x,bp.z),bp.z); bus.rotation.y=g2.rotation.y+Math.PI/2;
  mesh(new THREE.BoxGeometry(2.4,1.1,7.6),'#2fa8ff',0,.95,0,bus); mesh(new THREE.BoxGeometry(2.4,1.3,7.6),'#ffffff',0,2.15,0,bus); mesh(new THREE.BoxGeometry(2.3,.15,7.4),'#e8eef5',0,2.88,0,bus);
  var bw=winMat('#9fd8ff'); mesh(new THREE.BoxGeometry(2.46,.75,6.3),bw,0,2.2,-.4,bus); mesh(new THREE.BoxGeometry(2.1,1.05,.08),bw,0,2.05,3.81,bus);
  var rs=texture(256,48,function(c,W,H){ c.fillStyle='#0b0b0c'; c.fillRect(0,0,W,H); c.fillStyle='#ffb000'; c.font='700 28px "DM Mono", monospace'; c.textBaseline='middle'; c.fillText('D  YOUR TEAM',14,H/2+2); });
  plane(1.8,.34,rs,0,2.72,3.83,bus);
  [[-1.15,2.6],[1.15,2.6],[-1.15,-2.6],[1.15,-2.6]].forEach(function(q){ var wh=mesh(new THREE.CylinderGeometry(.5,.5,.35,12),'#1f2340',q[0],.5,q[1],bus); wh.rotation.z=Math.PI/2; });
  mesh(new THREE.BoxGeometry(.4,.2,.06),winMat('#fff7d1'),-.8,.95,3.81,bus); mesh(new THREE.BoxGeometry(.4,.2,.06),winMat('#fff7d1'),.8,.95,3.81,bus);
  [-2.2,0,2.2].forEach(function(zz){ var w=worldOf(bus,0,0,zz); addC(w.x,w.z,1.3,bus.position.y+3); });
  var s=worldOf(g2,-4,0,2.4); sign('Route D Bus Station','Education & certs','#2fa8ff',s.x,s.z,g2.rotation.y);
  L.spawn=worldOf(g2,0,0,7);
  SPOTS.driver={p:worldOf(g2,3.6,0,2.7),ry:g2.rotation.y+.5};
})();

/* EXPERIENCE: car park */
var barrier=null, carParkBooth=null;
(function carPark(){
  var L=loc('experience'), gy=terrainH(L.x,L.z), g=grp(L.x,gy,L.z,face(L.x,L.z));
  mesh(new THREE.BoxGeometry(13,.08,9.5),'#555a64',0,.04,0,g);
  [-4.5,-1.5,1.5,4.5].forEach(function(x){ mesh(new THREE.BoxGeometry(.14,.1,3.6),'#ffffff',x,.06,-2,g); });
  mesh(new THREE.BoxGeometry(9.1,.1,.14),'#ffffff',0,.06,-3.8,g);
  var park=texture(256,128,function(c,W,H){ c.clearRect(0,0,W,H); c.fillStyle='#ffd23f'; c.font='700 40px Fredoka, sans-serif'; c.textAlign='center'; c.fillText('RESERVED',W/2,52); c.fillText('YOUR TEAM?',W/2,100); });
  var pm=plane(2.6,1.3,park,3,.11,-2,g); pm.rotation.x=-Math.PI/2;
  JOBS.forEach(function(j,i){
    var col=['#ff6b5b','#8b6cff'][i], car=new THREE.Group(); car.position.set(i===0?-3:0,0,-1.7); g.add(car);
    mesh(new THREE.BoxGeometry(2,.75,3.9),col,0,.75,0,car); mesh(new THREE.BoxGeometry(1.75,.7,2.1),col,0,1.45,-.3,car);
    var cw=winMat('#bfe6ff'); var ws=mesh(new THREE.BoxGeometry(1.6,.55,.06),cw,0,1.45,.78,car); ws.rotation.x=-.35; mesh(new THREE.BoxGeometry(1.78,.45,1.7),cw,0,1.47,-.35,car);
    [[-1,1.25],[1,1.25],[-1,-1.25],[1,-1.25]].forEach(function(q){ var wh=mesh(new THREE.CylinderGeometry(.38,.38,.3,12),'#1f2340',q[0],.38,q[1],car); wh.rotation.z=Math.PI/2; });
    mesh(new THREE.BoxGeometry(.38,.16,.06),winMat('#fff7d1'),-.62,.82,1.96,car); mesh(new THREE.BoxGeometry(.38,.16,.06),winMat('#fff7d1'),.62,.82,1.96,car);
    var plate=texture(256,80,function(c,W,H){ c.fillStyle='#ffffff'; rr(c,3,3,W-6,H-6,10); c.fill(); c.strokeStyle='#1f2340'; c.lineWidth=5; c.stroke(); c.fillStyle='#1f2340'; c.font='700 34px "DM Mono", monospace'; c.textAlign='center'; c.textBaseline='middle'; c.fillText((i===0?'ICONSULT':'VERVALI')+' '+j.to.slice(-2),W/2,H/2+2); });
    plane(1,.31,plate,0,.55,1.97,car);
    var lb=label(j.org+' · '+j.from.slice(-4),col,3); var lw=worldOf(car,0,3,0); lb.position.copy(lw);
    var w1=worldOf(car,0,0,1), w2=worldOf(car,0,0,-1); addC(w1.x,w1.z,1.15,gy+1.9); addC(w2.x,w2.z,1.15,gy+1.9);
    var ip=worldOf(car,0,0,3.5);
    inter(ip.x,ip.z,1.8,'Check the ticket: '+j.org,function(){ openFocus('experience',i); },null,'experience');
    marker(ip.x,gy+2.6,ip.z,col);
  });
  [[-6.1,-4.3],[6.1,-4.3],[-6.1,1.2]].forEach(function(q){ tallLamp(g,q[0],q[1]); });
  var rsv=worldOf(g,3,0,-2); lightPool(rsv.x,gy,rsv.z,2,'#ffd23f',.05,.5);
  var booth=new THREE.Group(); booth.position.set(5.4,0,3); g.add(booth);
  mesh(new THREE.BoxGeometry(1.5,2.3,1.5),'#ffd23f',0,1.15,0,booth); mesh(new THREE.BoxGeometry(1.9,.2,1.9),'#1f2340',0,2.4,0,booth); mesh(new THREE.BoxGeometry(1,.7,.06),decoCol('#cfe9ff',.35),0,1.5,.77,booth);
  mesh(new THREE.BoxGeometry(.3,.12,.2),'#1f2340',0,2.2,.84,booth); mesh(new THREE.BoxGeometry(.26,.05,.16),decoCol('#fff1c8',.4),0,2.14,.86,booth); decoGlow(0,2.1,.95,1.6,'#fff1c8',booth,.06); var bpl=worldOf(booth,0,0,1.4); lightPool(bpl.x,gy,bpl.z,2.2,'#fff1c8',0,.5);
  var piv=new THREE.Group(); piv.position.set(-.8,1,.9); booth.add(piv);
  for(var k=0;k<6;k++) mesh(new THREE.BoxGeometry(.65,.14,.14),k%2?'#ffffff':'#e2574c',-.33-k*.65,0,0,piv);
  barrier=piv;
  var bwp=worldOf(booth,0,0,0); addC(bwp.x,bwp.z,1,gy+2.5);
  var at1=worldOf(booth,-.2,0,1.25); at1.y=terrainH(at1.x,at1.z); SPOTS.attendant={p:at1,ry:g.rotation.y}; var cl=worldOf(g,-4.6,0,.5); cl.y=terrainH(cl.x,cl.z); SPOTS.carLean={p:cl,ry:g.rotation.y-.5};
  var bi=worldOf(booth,0,0,1.8);
  inter(bi.x,bi.z,1.8,'Get your tickets · All experience',function(){ openFocus('experience',-1); },null,'experience');
  carParkBooth=bwp;
  FOCUS.experience={eye:worldOf(g,0,9,8.2),look:worldOf(g,0,.4,-1.2)};
  var pS=texture(128,128,function(c,W,H){ c.fillStyle='#2fa8ff'; rr(c,4,4,W-8,H-8,18); c.fill(); c.fillStyle='#fff'; c.font='700 92px Fredoka, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('P',W/2,H/2+6); });
  var pp=worldOf(g,-6.2,0,4.2); mesh(new THREE.CylinderGeometry(.08,.08,3,6),'#3a3f4a',pp.x,gy+1.5,pp.z); plane(1,1,pS,pp.x,gy+3.2,pp.z,null,g.rotation.y);
  var s=worldOf(g,-3.6,0,5.4); sign('Career Car Park','Experience','#ffb21e',s.x,s.z,g.rotation.y);
  L.spawn=worldOf(g,0,0,8);
})();

/* EDUCATION: snack cart */
(function snackCart(){
  var L=loc('skills'), gy=terrainH(L.x,L.z), g=grp(L.x,gy,L.z,face(L.x,L.z));
  var s8=new THREE.Group(); s8.scale.setScalar(.78); g.add(s8);
  mesh(new THREE.BoxGeometry(2.6,1.1,1.3),'#2fc58f',0,1.05,0,s8); mesh(new THREE.BoxGeometry(2.7,.12,1.4),'#ffffff',0,1.66,0,s8);
  [[-.8,.72],[.8,.72],[-.8,-.72],[.8,-.72]].forEach(function(q){ var w=mesh(new THREE.CylinderGeometry(.42,.42,.16,12),'#1f2340',q[0],.42,q[1],s8); w.rotation.x=Math.PI/2; });
  var hide=new THREE.Group(); s8.add(hide);
  mesh(new THREE.CylinderGeometry(.05,.05,2.4,5),'#5a3a20',0,2.8,-.4,hide);
  var can=new THREE.Group(); can.position.set(0,4,-.4); hide.add(can); stripeCanopy(can,1.9,.8,'#ffd23f','#ffffff',10); rimBulbs(can,1.84,-.48,12,WARM,.1);
  SK.forEach(function(gr,i){ var n=SK.length, row=i<Math.ceil(n/2)?0:1, k=row?i-Math.ceil(n/2):i, m=row?n-Math.ceil(n/2):Math.ceil(n/2), x=-1.05+k*(2.1/Math.max(1,m-1)), z=row?-.18:.24, y=row?2.0:1.92; mesh(new THREE.CylinderGeometry(.13,.13,.36,10),gr.c,x,y,z,s8); mesh(new THREE.CylinderGeometry(.14,.14,.06,10),'#ffffff',x,y+.21,z,s8); });
  var menu=texture(512,180,function(c,W,H){ c.fillStyle='#2b3a33'; rr(c,4,4,W-8,H-8,18); c.fill(); c.strokeStyle='#b8895a'; c.lineWidth=10; c.stroke(); c.fillStyle='#ffd23f'; c.font='700 40px Fredoka, sans-serif'; c.fillText('SKILL SNACKS',24,56); c.fillStyle='#ffffff'; c.font='700 21px Nunito, sans-serif'; c.fillText('Languages · Backend · Frontend · AI Agents',24,92); c.fillText('ML · Data · Cloud & DevOps · Testing',24,124); c.fillText('Systems & IoT · Reliability & Tools',24,156); });
  plane(2.4,.84,menu,0,1.05,.67,s8);
  addC(L.x,L.z,1.3,gy+1.6);
  lanternPost(g,2.3,1.2,1.8); lanternPost(g,-2.1,-1.1,1.8); lightPool(L.x,gy,L.z,3.8,'#ffd27a',0,.45);
  var sq=worldOf(g,1.2,0,2.4); sq.y=terrainH(sq.x,sq.z); SPOTS.snackQ={p:sq,ry:g.rotation.y+Math.PI+.3};
  vendorAt(g,0,-1.15,{id:'skills',name:'Sam · Snacks',look:{s:3,hc:0,hs:1,sh:4,pa:0,hat:1,gl:1},apron:'#2fc58f',hatc:'#2fc58f',line:function(){ return 'Hey '+save.name+'! Every skill is on the menu 🥨'; }});
  var ip=worldOf(g,0,0,2);
  inter(ip.x,ip.z,2,'Read the snack menu · Skills',function(){ openFocus('skills'); },null,'skills');
  marker(ip.x,gy+3.9,ip.z,L.c);
  FOCUS.skills={eye:worldOf(g,0,1.25,3.4),look:worldOf(g,0,.85,.5),hide:[hide]};
  var s=worldOf(g,-2.8,0,1.4); sign('Skill Snack Cart','Skills','#2fc58f',s.x,s.z,g.rotation.y,.85);
  L.spawn=worldOf(g,0,0,5);
})();

/* CONTACT: coffee cart with a barista */
(function coffeeCart(){
  var L=loc('contact'), gy=terrainH(L.x,L.z), g=grp(L.x,gy,L.z,face(L.x,L.z));
  pushCart(g,'#8a5a35','#fff1d6','#5a3a20','#f3e6d0');
  mesh(new THREE.BoxGeometry(.72,.62,.5),'#c9ced6',-.95,1.44,-.35,g,{shininess:60,specular:new THREE.Color('#ffffff')});
  mesh(new THREE.BoxGeometry(.6,.12,.3),'#3a3f4a',-.95,1.2,-.02,g); mesh(new THREE.SphereGeometry(.05,6,6),'#ff6b5b',-.75,1.62,-.09,g,{emissive:new THREE.Color('#ff3020'),emissiveIntensity:.6});
  mesh(new THREE.CylinderGeometry(.12,.16,.4,10),'#3a3f4a',-.35,1.34,-.45,g); mesh(new THREE.ConeGeometry(.16,.22,10),'#c9ced6',-.35,1.66,-.45,g);
  for(var i=0;i<4;i++) mesh(new THREE.CylinderGeometry(.11,.09,.14,10),'#ffffff',1.1,1.2+i*.12,-.4,g);
  mesh(new THREE.CylinderGeometry(.42,.42,.04,20),'#ffffff',.35,1.15,.2,g);
  mesh(new THREE.CylinderGeometry(.27,.22,.26,20),'#ffffff',.35,1.3,.2,g);
  mesh(new THREE.CylinderGeometry(.24,.24,.02,20),'#b07a4c',.35,1.43,.2,g);
  var hrt=mesh(new THREE.CylinderGeometry(.09,.09,.01,12),'#f3e3c8',.35,1.445,.21,g);
  mesh(new THREE.SphereGeometry(.17,12,10),'#e0794a',-.35,1.27,.38,g).scale.set(1,.85,1); mesh(new THREE.CylinderGeometry(.06,.08,.06,10),'#e0794a',-.35,1.43,.38,g); var spt=mesh(new THREE.ConeGeometry(.04,.2,6),'#e0794a',-.16,1.3,.38,g); spt.rotation.z=-1.1; mesh(new THREE.TorusGeometry(.09,.025,5,10),'#e0794a',-.53,1.29,.38,g);
  [[-.85,.4],[-1.05,.28]].forEach(function(q){ mesh(new THREE.CylinderGeometry(.065,.05,.12,10),'#c8643c',q[0],1.19,q[1],g); });
  var hide=new THREE.Group(); g.add(hide);
  [[-1.45,.7],[1.45,.7],[-1.45,-.7],[1.45,-.7]].forEach(function(q){ mesh(new THREE.CylinderGeometry(.04,.04,1.75,6),'#5a3a20',q[0],1.95,q[1],hide); });
  for(var j=0;j<8;j++){ var st=mesh(new THREE.BoxGeometry(.42,.07,1.9),j%2?'#fff1d6':'#b5733f',-1.47+j*.42,2.9,.05,hide); st.rotation.x=.12; }
  bulbString(hide,new THREE.Vector3(-1.55,2.74,1.02),new THREE.Vector3(1.55,2.74,1.02),12,.16,EDISON,.08); bulbString(hide,new THREE.Vector3(-1.55,2.92,-.9),new THREE.Vector3(1.55,2.92,-.9),12,.12,EDISON,.08);
  mesh(new THREE.CylinderGeometry(.42,.32,.55,14),'#ffffff',0,3.25,0,hide); mesh(new THREE.CylinderGeometry(.4,.4,.04,14),'#6b3f22',0,3.5,0,hide); mesh(new THREE.TorusGeometry(.17,.06,6,10),'#ffffff',.44,3.25,0,hide);
  var sm=worldOf(g,0,3.6,0); sm.fx='contact'; smoke.push(sm);
  lanternPost(g,-2.9,-.5,2.0); lanternPost(g,2.9,-.6,2.0); var cfp=worldOf(g,0,0,.5); lightPool(cfp.x,gy,cfp.z,4.4,'#ffc870',0,.5); [[-3.6,1.6],[3.8,1.4]].forEach(function(q){ var w=worldOf(g,q[0],0,q[1]); lightPool(w.x,terrainH(w.x,w.z),w.z,1.8,'#ffc870',0,.4); });
  SPOTS.cfT=[bistro(g,-3.6,1.6,'#ffffff','#b5733f'),bistro(g,3.8,1.4,'#ffffff','#ffd23f')]; var cq=worldOf(g,1,0,2.8); cq.y=terrainH(cq.x,cq.z); SPOTS.cfQ={p:cq,ry:g.rotation.y+Math.PI};
  var board=texture(256,320,function(c,W,H){ c.fillStyle='#2b2f3a'; rr(c,4,4,W-8,H-8,16); c.fill(); c.strokeStyle='#b5733f'; c.lineWidth=10; c.stroke(); c.fillStyle='#ffffff'; c.font='700 40px Fredoka, sans-serif'; c.textAlign='center'; c.fillText('Coffee',W/2,74); c.fillText('or chai?',W/2,122); c.fillStyle='#ffd23f'; c.font='700 30px Nunito, sans-serif'; c.fillText('Contact',W/2,200); c.fillText('here ☕',W/2,244); });
  var cb=worldOf(g,-1.9,0,2.3), cgy=terrainH(cb.x,cb.z); var bm=plane(.8,1,board,cb.x,cgy+.6,cb.z,null,g.rotation.y); bm.rotation.x=-.12; addC(cb.x,cb.z,.4,cgy+1.1);
  vendorAt(g,0,-1.25,{id:'contact',name:'Leo · Barista',look:{s:4,hc:0,hs:0,sh:6,pa:2,hat:2,gl:0},apron:'#b5733f',line:function(){ return 'Hi '+save.name+'! Coffee or chai? ☕🫖'; }});
  var front=worldOf(g,0,0,1.9);
  inter(front.x,front.z,2.2,'Order a coffee or chai chat · Contact',function(){ openFocus('contact'); },null,'contact');
  marker(front.x,gy+2.9,front.z,L.c);
  FOCUS.contact={eye:worldOf(g,.35,3.9,1.05),look:worldOf(g,.35,1.3,.15),hide:[hide]};
  var s=worldOf(g,5.2,0,-.6); sign('Coffee & Chai Cart','Contact','#b5733f',s.x,s.z,g.rotation.y,.9);
  L.spawn=worldOf(g,0,0,6.2);
})();

/* decoration: lighthouse on the shore */
var beam, beamMat, BEAMS=null;
/* where each lighthouse beam meets the ground or the sea: stretch the cone to it and put a light spot there */
var _bo=new THREE.Vector3(), _bd=new THREE.Vector3(), _bq=new THREE.Quaternion();
function stepBeams(){ if(!BEAMS) return; beam.updateMatrixWorld(true);
  BEAMS.forEach(function(b){ b.tilt.getWorldPosition(_bo); _bd.set(1,0,0).applyQuaternion(b.tilt.getWorldQuaternion(_bq));
    var hit=24, hy=SEA_Y+.45; for(var s2=3;s2<=24;s2+=.4){ var px=_bo.x+_bd.x*s2, py=_bo.y+_bd.y*s2, pz=_bo.z+_bd.z*s2, gh=Math.max(terrainH(px,pz),SEA_Y+.45); if(py<=gh){ hit=s2; hy=gh; break; } }
    b.cone.scale.x=hit/18; b.pg.position.set(_bo.x+_bd.x*hit,hy+.06,_bo.z+_bd.z*hit); b.pg.rotation.y=Math.atan2(_bd.x,_bd.z); b.spot.scale.set(1.5+hit*.05,2.2+hit*.13,1); }); }
(function lighthouse(){
  var x=LAY.lighthouse[0],z=LAY.lighthouse[1], gy=terrainH(x,z), g=grp(x,gy,z,face(x,z));
  mesh(new THREE.CylinderGeometry(2.7,3.1,1,14),'#bdb5a6',0,.5,0,g);
  var y=1, rb=2.4; for(var i=0;i<4;i++){ var rt=rb-.2; mesh(new THREE.CylinderGeometry(rt,rb,2.3,14),i%2?'#ff6b5b':'#ffffff',0,y+1.15,0,g); y+=2.3; rb=rt; }
  mesh(new THREE.CylinderGeometry(2.3,2.3,.25,14),'#1f2340',0,y+.12,0,g);
  mesh(new THREE.TorusGeometry(2.2,.06,6,24),'#1f2340',0,y+.75,0,g).rotation.x=Math.PI/2;
  mesh(new THREE.CylinderGeometry(1.15,1.15,1.4,12),decoMat('#fff2a8',.5,'#ffe27a'),0,y+.95,0,g); decoGlow(0,y+.95,0,7,'#fff2a8',g,.12);
  mesh(new THREE.ConeGeometry(1.6,1.5,12),'#ff6b5b',0,y+2.4,0,g);
  mesh(new THREE.BoxGeometry(1.2,2,.3),'#8a5a35',0,1.9,2.25,g);
  var piv=new THREE.Group(); piv.position.set(0,y+.95,0); g.add(piv);
  var cg=new THREE.ConeGeometry(1.5,18,16,1,true); cg.translate(0,-9,0); cg.rotateZ(Math.PI/2);
  beamMat=new THREE.MeshBasicMaterial({color:0xfff2a8,transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide});
  var pm=poolMat('#fff2a8',.14,.85);
  BEAMS=[0,Math.PI].map(function(a){ var arm=new THREE.Group(); arm.rotation.y=a; piv.add(arm); var tilt=new THREE.Group(); tilt.rotation.z=-.52; arm.add(tilt); var cone=new THREE.Mesh(cg,beamMat); tilt.add(cone);
    var pg=new THREE.Group(); scene.add(pg); var spot=new THREE.Mesh(POOLGEO,pm); spot.rotation.x=-Math.PI/2; pg.add(spot); return {tilt:tilt,cone:cone,pg:pg,spot:spot}; });
  beam=piv;
  addC(x,z,3.2,gy+12);
})();

var boat;
(function dock(){
  var x=LAY.dock[0],z0=LAY.dock[1]-.6,z1=LAY.dock[1]+15,top=.55,len=z1-z0,cz=(z0+z1)/2;
  mesh(new THREE.BoxGeometry(3,.3,len),'#b8895a',x,top-.15,cz);
  for(var i=0;i<len;i+=1.1) mesh(new THREE.BoxGeometry(3.05,.04,.06),'#8a6038',x,top+.01,z0+i);
  for(var j=0;j<=len;j+=3.5){ mesh(new THREE.CylinderGeometry(.16,.16,3,6),'#7a5232',x-1.45,-1,z0+j); mesh(new THREE.CylinderGeometry(.16,.16,3,6),'#7a5232',x+1.45,-1,z0+j); }
  addB(x,cz,1.5,len/2,top,false);
  mesh(new THREE.CylinderGeometry(.3,.25,.5,10),'#2fa8ff',x+.9,top+.25,z1-1);
  mesh(new THREE.CylinderGeometry(.05,.05,2.2,5),'#5a3a20',x-1.1,top+1.1,z1-.6).rotation.x=-.5;
  inter(x,z1-1.2,2,'Go fishing',function(){ openFishing(); },top,'dock');
  marker(x,top+2.6,z1-1.2,'#2fc58f');
  boat=new THREE.Group(); boat.position.set(x+4,-.1,z0+12); scene.add(boat);
  var hull=mesh(new THREE.BoxGeometry(1.8,.6,3.6),'#ff6b5b',0,0,0,boat); hull.scale.set(1,1,1);
  mesh(new THREE.BoxGeometry(1.5,.1,3.2),'#b8895a',0,.25,0,boat);
  sign('Fishing Dock','Fun','#2fc58f',x-2.6,z0-1.2,Math.PI,1);
  SPOTS.fisher={p:new THREE.Vector3(x+1.05,top,z0+11.5),ry:Math.PI/2}; SPOTS.dockSit={p:new THREE.Vector3(x-1.25,top-.21,z0+6.5),ry:-Math.PI/2};
})();

/* lookout: hill tower + jumping stones + chest */
var chestLid, towerTop;
(function lookout(){
  var L=loc('lookout'), hx=HILL.x, hz=HILL.z, hT=terrainH(hx,hz);
  var startA=Math.atan2(-hx,-hz)-0.3, sr=4.6, s0x=hx+Math.sin(startA)*sr, s0z=hz+Math.cos(startA)*sr, base=terrainH(s0x,s0z)+1.15;
  var stones=[];
  for(var k=0;k<4;k++){ var a=startA-k*(72*Math.PI/180), sx=hx+Math.sin(a)*sr, sz=hz+Math.cos(a)*sr, top=base+k*1.25;
    var m=mesh(new THREE.CylinderGeometry(1.05,.8,.5,9),'#b9b2a4',sx,top-.25,sz); mesh(new THREE.CylinderGeometry(1.06,1.06,.12,9),'#7fd05a',sx,top+.02,sz);
    addC(sx,sz,1.05,top,false); stones.push({x:sx,z:sz,top:top}); }
  towerTop=base+5;
  for(var i=-1;i<=1;i+=2) for(var j=-1;j<=1;j+=2){ var lx=hx+i*1.8, lz=hz+j*1.8, g0=terrainH(lx,lz); var leg=mesh(new THREE.CylinderGeometry(.16,.2,towerTop-g0,6),'#7a5232',lx,(towerTop+g0)/2,lz); addC(lx,lz,.25,towerTop-.3); }
  mesh(new THREE.BoxGeometry(4.6,.4,4.6),'#b8895a',hx,towerTop-.2,hz);
  addB(hx,hz,2.3,2.3,towerTop,false);
  [[0,2.25,4.6,.1],[0,-2.25,4.6,.1],[2.25,0,.1,4.6]].forEach(function(r){ mesh(new THREE.BoxGeometry(r[2],.12,r[3]),'#7a5232',hx+r[0],towerTop+.9,hz+r[1]); });
  mesh(new THREE.CylinderGeometry(.06,.06,3.2,5),'#5a3a20',hx-2,towerTop+1.6,hz-2);
  var flag=mesh(new THREE.BoxGeometry(1.3,.8,.05),'#ff6b5b',hx-1.32,towerTop+2.7,hz-2);
  var ch=new THREE.Group(); ch.position.set(hx+.6,towerTop,hz); scene.add(ch);
  mesh(new THREE.BoxGeometry(1.4,.8,.9),'#a0522d',0,.4,0,ch); mesh(new THREE.BoxGeometry(1.46,.12,.96),'#ffd23f',0,.75,0,ch);
  chestLid=new THREE.Group(); chestLid.position.set(0,.8,-.45); ch.add(chestLid);
  var lid=mesh(new THREE.CylinderGeometry(.45,.45,1.4,10,1,false,0,Math.PI),'#a0522d',0,0,.45,chestLid); lid.rotation.z=Math.PI/2; lid.rotation.y=Math.PI/2;
  /* lights: lanterns on the deck corners and the flag pole, string lights on the rails, a glowing chest, path lights on the stones */
  var lanM=decoMat('#ffd27a',.5,'#ffb347');
  function lantern(lx,ly,lz){ mesh(new THREE.BoxGeometry(.3,.36,.3),lanM,lx,ly,lz); mesh(new THREE.ConeGeometry(.26,.2,4),'#5a3a20',lx,ly+.28,lz).rotation.y=Math.PI/4; mesh(new THREE.BoxGeometry(.34,.05,.34),'#5a3a20',lx,ly-.2,lz); decoGlow(lx,ly,lz,2.6,'#ffc870',null,.1); }
  var CRN=[[1,-1],[-1,1],[1,1]].map(function(q){ var lx=hx+q[0]*2.05, lz=hz+q[1]*2.05; mesh(new THREE.CylinderGeometry(.06,.07,1.25,6),'#5a3a20',lx,towerTop+.62,lz); lantern(lx,towerTop+1.45,lz); return new THREE.Vector3(lx,towerTop+1.25,lz); });
  mesh(new THREE.BoxGeometry(.5,.05,.05),'#5a3a20',hx-1.78,towerTop+2.0,hz-2); lantern(hx-1.58,towerTop+1.6,hz-2);
  var TBM=['#ffd23f','#ff7ab6','#7dd3fc','#86efac'].map(function(c){ return decoMat(c,.6); }), tbg=new THREE.SphereGeometry(.1,8,6), bi=0;
  [[CRN[2],CRN[0]],[CRN[2],CRN[1]],[CRN[0],new THREE.Vector3(hx-2,towerTop+1.9,hz-2)],[CRN[1],new THREE.Vector3(hx-2,towerTop+1.9,hz-2)]].forEach(function(pr){ var pts=[];
    for(var k2=0;k2<=10;k2++){ var t2=k2/10, v=new THREE.Vector3().lerpVectors(pr[0],pr[1],t2); v.y-=Math.sin(t2*Math.PI)*.35; pts.push(v); if(k2>0&&k2<10){ mesh(tbg,TBM[bi++%4],v.x,v.y-.08,v.z); } }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x2b2f3a}))); });
  lightPool(hx,towerTop,hz,2.8,'#ffc870',.05,.6); lightPool(hx,hT,hz,5,'#ffc870',0,.35);
  var gold=decoMat('#ffd23f',.35,'#ffb000'); mesh(new THREE.BoxGeometry(1.48,.13,.98),gold,0,.75,0,ch); mesh(new THREE.BoxGeometry(.2,.26,.08),gold,0,.62,.47,ch); decoGlow(hx+.6,towerTop+1.1,hz,2.2,'#ffe27a',null,.2);
  var SLM=decoMat('#7dd3fc',.45); stones.forEach(function(st){ var a2=Math.atan2(st.x-hx,st.z-hz); var lx=st.x+Math.sin(a2)*.8, lz=st.z+Math.cos(a2)*.8; mesh(new THREE.SphereGeometry(.13,8,6),SLM,lx,st.top+.14,lz); decoGlow(lx,st.top+.18,lz,1.3,'#7dd3fc'); lightPool(st.x,st.top,st.z,1.4,'#7dd3fc',0,.4); });
  inter(hx+.6,hz,2.2,'Open the treasure chest · Quick view',function(){ chestLid.rotation.x=-1.1; completeQuest('lookout'); openSite(); },towerTop,'lookout');
  marker(hx+.6,towerTop+2.4,hz,L.c);
  var hd=Math.hypot(HILL.x,HILL.z), sx2=HILL.x-HILL.x/hd*9.6+(-HILL.z/hd)*2.4, sz2=HILL.z-HILL.z/hd*9.6+(HILL.x/hd)*2.4; sign('Lookout Tower','Jump up!','#e2574c',sx2,sz2,face(sx2,sz2),1);
  COINSPOTS.push([stones[0].x,stones[0].z,stones[0].top],[stones[1].x,stones[1].z,stones[1].top],[stones[2].x,stones[2].z,stones[2].top],[stones[3].x,stones[3].z,stones[3].top],[hx-1.2,hz+1,towerTop]);
})();

loc('dock').spawn=new THREE.Vector3(LAY.dock[0],0,LAY.dock[1]-2.2);
(function(){ var d=Math.hypot(HILL.x,HILL.z), ux=-HILL.x/d, uz=-HILL.z/d; loc('lookout').spawn=new THREE.Vector3(HILL.x+ux*8.6,0,HILL.z+uz*8.6); })();

var CAMLANE=[]; LOCS.forEach(function(l){ if(!l.spawn) return; var dx=l.spawn.x-l.x, dz=l.spawn.z-l.z, d=Math.hypot(dx,dz)||1; for(var k=0;k<=10;k+=2) CAMLANE.push([l.spawn.x+dx/d*k,l.spawn.z+dz/d*k]); });
function inCamLane(x,z,r){ for(var i=0;i<CAMLANE.length;i++) if(Math.hypot(x-CAMLANE[i][0],z-CAMLANE[i][1])<(r||3.4)) return true; return false; }
/* street lamps along the paths */
var lampGlow=[];
var LAMPM=null;
function lamp(x,z){ var gy=terrainH(x,z); LAMPM=LAMPM||decoMat('#fff3c4',.4,'#ffcf7a'); mesh(new THREE.CylinderGeometry(.08,.11,3.3,6),'#3a3f4a',x,gy+1.65,z); mesh(new THREE.ConeGeometry(.32,.3,8),'#3a3f4a',x,gy+3.5,z); mesh(new THREE.SphereGeometry(.2,8,6),LAMPM,x,gy+3.3,z); lightPool(x,gy,z,2.8,'#ffd08a',0,.5);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffd58a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); sp.scale.set(3.4,3.4,1); sp.position.set(x,gy+3.3,z); scene.add(sp); lampGlow.push(sp); addC(x,z,.25,gy+3.3); }
(function lamps(){
  PATHS.forEach(function(pth,pi){ var dx=pth[2]-pth[0], dz=pth[3]-pth[1], len=Math.hypot(dx,dz), nx=-dz/len, nz=dx/len;
    for(var t=11;t<len-6;t+=9){ var side=(Math.floor(t/9)+pi)%2?1:-1, x=pth[0]+dx*t/len+nx*2.4*side, z=pth[1]+dz*t/len+nz*2.4*side;
      var ok=true; LOCS.forEach(function(l){ if(Math.hypot(x-l.x,z-l.z)<l.r-1) ok=false; }); DECOR.forEach(function(l){ if(Math.hypot(x-l.x,z-l.z)<l.r) ok=false; }); if(ok&&!inCamLane(x,z,2.6)) lamp(x,z); } });
})();

/* ================= NATURE ================= */
function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
var rnd=mulberry(7);
function okSpot(x,z,clear){ for(var i=0;i<LOCS.length;i++){ var l=LOCS[i]; if(Math.hypot(x-l.x,z-l.z)<l.r+(clear||3)) return false; } if(pathDist(x,z)<3) return false; if(Math.abs(x-LAY.dock[0])<4&&z>LAY.dock[1]-3) return false; for(var k=0;k<DECOR.length;k++){ if(Math.hypot(x-DECOR[k].x,z-DECOR[k].z)<DECOR[k].r+(clear||3)) return false; } return true; }
function mergeGeos(list){ var pos=[]; list.forEach(function(g){ var a=(g.index?g.toNonIndexed():g).attributes.position.array; for(var i=0;i<a.length;i++) pos.push(a[i]); }); var m=new THREE.BufferGeometry(); m.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); m.computeVertexNormals(); return m; }
function blob(r,x,y,z,det){ var g=new THREE.IcosahedronGeometry(r,det==null?1:det); g.translate(x,y,z); return g; }
/* wind: vertices above "base" sway, more the higher they are */
var WIND={t:{value:0},g:{value:1}}, TREEC=[];
function windMat(color,amp,base,opts){
  var m=new THREE.MeshPhongMaterial(Object.assign({color:new THREE.Color(color),flatShading:true,shininess:0},opts||{})), A={value:amp}, B={value:base};
  m.onBeforeCompile=function(sh){ sh.uniforms.uT=WIND.t; sh.uniforms.uG=WIND.g; sh.uniforms.uA=A; sh.uniforms.uB=B;
    sh.vertexShader='uniform float uT;\nuniform float uG;\nuniform float uA;\nuniform float uB;\n'+sh.vertexShader.replace('#include <project_vertex>',
      'vec4 mvPosition = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix * mvPosition;\nvec2 ip = vec2( instanceMatrix[3][0], instanceMatrix[3][2] );\n#else\nvec2 ip = vec2( modelMatrix[3][0], modelMatrix[3][2] );\n#endif\nfloat hh = max( 0.0, transformed.y - uB );\nfloat ph = uT * 1.7 + ip.x * 0.31 + ip.y * 0.23;\nfloat ww = ( sin( ph ) + 0.45 * sin( ph * 2.3 + 1.7 ) + 0.35 ) * uA * uG * hh;\nmvPosition.x += ww; mvPosition.z += ww * 0.45;\nmvPosition = modelViewMatrix * mvPosition;\ngl_Position = projectionMatrix * mvPosition;'); };
  m.customProgramCacheKey=function(){ return 'wind-v1'; };
  return m;
}
(function trees(){
  var dummy=new THREE.Object3D();
  var trunkG=new THREE.CylinderGeometry(.22,.32,2,6); trunkG.translate(0,1,0);
  var crownG=mergeGeos([blob(1.45,0,3.1,0),blob(1.05,.95,2.65,.35),blob(1,-.85,2.75,-.4),blob(.9,.1,3.95,-.2)]);
  var pineG=mergeGeos([(function(){ var g=new THREE.ConeGeometry(1.6,2.4,8); g.translate(0,2.6,0); return g; })(),(function(){ var g=new THREE.ConeGeometry(1.25,2,8); g.translate(0,3.7,0); return g; })(),(function(){ var g=new THREE.ConeGeometry(.85,1.6,8); g.translate(0,4.7,0); return g; })()]);
  var palmT=new THREE.CylinderGeometry(.16,.28,4.2,6); palmT.translate(0,2.1,0);
  var palmL=new THREE.ConeGeometry(2.3,.9,7); palmL.translate(0,4.3,0);
  var list={round:[],pine:[],palm:[]};
  var tries=0; while(list.round.length+list.pine.length<92&&tries<7000){ tries++;
    var a=rnd()*Math.PI*2, r=8+rnd()*27, x=Math.cos(a)*r, z=Math.sin(a)*r;
    if(r>islandR(a)-7) continue; if(!okSpot(x,z,2.5)) continue; if(inCamLane(x,z)) continue;
    var nearHill=Math.hypot(x-HILL.x,z-HILL.z); if(nearHill<7.5) continue;
    var tooClose=false; list.round.concat(list.pine).forEach(function(t){ if(Math.hypot(t[0]-x,t[1]-z)<3.1) tooClose=true; }); if(tooClose) continue;
    (nearHill<13||rnd()<.22?list.pine:list.round).push([x,z,.7+rnd()*.45,rnd()]);
  }
  for(var k=0;k<30;k++){ var a2=k/30*Math.PI*2+rnd()*.08, R=islandR(a2)-3-rnd()*1.2, x2=Math.cos(a2)*R, z2=Math.sin(a2)*R; if(!okSpot(x2,z2,1)) continue; list.palm.push([x2,z2,.8+rnd()*.4,rnd()]); }
  function inst(geo,color,arr,tilt,wind){ var m=new THREE.InstancedMesh(geo,wind?windMat(color,wind[0],wind[1],wind[2]):M(color),Math.max(1,arr.length)); m.count=arr.length; arr.forEach(function(t,i){ dummy.position.set(t[0],terrainH(t[0],t[1])-.05,t[1]); dummy.rotation.set(tilt?(t[3]-.5)*.25:0,t[3]*6,tilt?(t[3]-.5)*.2:0); dummy.scale.setScalar(t[2]); dummy.updateMatrix(); m.setMatrixAt(i,dummy.matrix); }); scene.add(m); return m; }
  var CROWN=['#2fcf4f','#7ee03c','#22b85a','#ff8cc6','#ffc93c','#ff9a3d'];
  inst(trunkG,'#8a5a35',list.round);
  CROWN.forEach(function(c,i){ inst(crownG,c,list.round.filter(function(t){ var b=Math.floor(t[3]*20); return (b<11?b%3:3+b%3)===i; }),false,[.07,1.6]); });
  inst(trunkG,'#7a5232',list.pine); inst(pineG,'#14a86a',list.pine.filter(function(t){return t[3]<.5;}),false,[.05,1.4]); inst(pineG,'#1fc07c',list.pine.filter(function(t){return t[3]>=.5;}),false,[.05,1.4]);
  inst(palmT,'#d39a55',list.palm,true); inst(palmL,'#36d45a',list.palm,true,[.3,3.7]);
  list.round.concat(list.pine).forEach(function(t){ addC(t[0],t[1],.55*t[2],terrainH(t[0],t[1])+5); TREEC.push([t[0],terrainH(t[0],t[1])+3.1*t[2],t[1],1.85*t[2]]); });
  list.palm.forEach(function(t){ TREEC.push([t[0],terrainH(t[0],t[1])+4.3*t[2],t[1],1.5*t[2]]); });
  list.palm.forEach(function(t){ addC(t[0],t[1],.4*t[2],terrainH(t[0],t[1])+5); });
  var rocks=[]; for(var q=0;q<24;q++){ var a3=rnd()*Math.PI*2, r3=10+rnd()*24, x3=Math.cos(a3)*r3, z3=Math.sin(a3)*r3; if(r3>islandR(a3)-1||!okSpot(x3,z3,2)) continue; rocks.push([x3,z3,.5+rnd()*.9,rnd()]); }
  var rockG=new THREE.DodecahedronGeometry(.8,0); inst(rockG,'#b9b6d8',rocks);
  rocks.forEach(function(t){ addC(t[0],t[1],.7*t[2],terrainH(t[0],t[1])+.7*t[2]); });
  var bushG=mergeGeos([blob(.7,0,.45,0),blob(.55,.6,.35,.1),blob(.5,-.55,.35,-.1)]), bushes=[];
  for(var b=0;b<110;b++){ var a5=rnd()*Math.PI*2, r5=9+rnd()*24, x5=Math.cos(a5)*r5, z5=Math.sin(a5)*r5; if(r5>islandR(a5)-5||!okSpot(x5,z5,1.2)||pathDist(x5,z5)<2.6||inCamLane(x5,z5,2.2)) continue; bushes.push([x5,z5,.7+rnd()*.5,rnd()]); }
  inst(bushG,'#2bbf55',bushes.filter(function(t){return t[3]<.6;}),false,[.07,.1]); inst(bushG,'#5fd83f',bushes.filter(function(t){return t[3]>=.6;}),false,[.07,.1]);
  var berry=new THREE.IcosahedronGeometry(.11,0); berry.translate(.3,.85,.35); inst(berry,'#ff3d6e',bushes.filter(function(t){return t[3]>.75;}),false,[.07,.1]);
  var fl=[]; for(var f=0;f<420;f++){ var a4=rnd()*Math.PI*2, r4=6+rnd()*28, x4=Math.cos(a4)*r4, z4=Math.sin(a4)*r4; if(r4>islandR(a4)-6||pathDist(x4,z4)<1.6||Math.hypot(x4,z4)<10.5) continue; fl.push([x4,z4,.7+rnd()*.6,rnd()]); }
  var fG=new THREE.IcosahedronGeometry(.17,0); fG.translate(0,.42,0);
  var stemG=new THREE.CylinderGeometry(.03,.03,.42,4); stemG.translate(0,.21,0); inst(stemG,'#2fae4a',fl,false,[.22,.05]);
  ['#ff3d9a','#ffd000','#ffffff','#9b5cff','#ff6a3d','#38c6ff'].forEach(function(c,i){ inst(fG,c,fl.filter(function(t,k){return k%6===i;}),false,[.22,.05]); });
  var mush=[]; list.round.forEach(function(t,i){ if(i%3) return; var a6=t[3]*9; mush.push([t[0]+Math.cos(a6)*1.3,t[1]+Math.sin(a6)*1.3,.8+t[3]*.5,t[3]]); });
  var capG=new THREE.SphereGeometry(.26,10,6,0,Math.PI*2,0,Math.PI/2); capG.translate(0,.3,0); var mstem=new THREE.CylinderGeometry(.08,.1,.3,6); mstem.translate(0,.15,0);
  inst(mstem,'#fff6e2',mush); inst(capG,'#ff3b30',mush);
  var dotG=mergeGeos([blob(.05,.12,.5,.05,0),blob(.05,-.1,.48,.1,0),blob(.05,0,.52,-.13,0)]); inst(dotG,'#ffffff',mush);
})();
/* long grass tufts that move with the wind */
(function grass(){
  var pos=[], col=[], base=new THREE.Color('#2a9a3a'), tip=new THREE.Color('#b8ff7a');
  for(var b=0;b<6;b++){ var a=b/6*Math.PI*2+.3, ox=Math.cos(a)*.16, oz=Math.sin(a)*.16, lean=.18+(b%3)*.08, w=.075, h=.75+(b%2)*.3, nx=-Math.sin(a)*w, nz=Math.cos(a)*w;
    pos.push(ox-nx,0,oz-nz, ox+nx,0,oz+nz, ox+Math.cos(a)*lean,h,oz+Math.sin(a)*lean);
    col.push(base.r,base.g,base.b, base.r,base.g,base.b, tip.r,tip.g,tip.b); }
  var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals();
  var spots=[], tries=0;
  while(spots.length<3200&&tries<16000){ tries++;
    var a=rnd()*Math.PI*2, r=Math.sqrt(rnd())*(R0+3), x=Math.cos(a)*r, z=Math.sin(a)*r;
    if(r>islandR(a)-6.2||r<11.2) continue; if(pathDist(x,z)<1.9) continue;
    var bad=false; for(var i=1;i<PADS.length;i++){ var p=PADS[i]; if(Math.hypot(x-p.x,z-p.z)<p.r-1.2){ bad=true; break; } } if(bad) continue;
    if(terrainH(x,z)>5.6) continue; if(Math.abs(x-LAY.dock[0])<2.5&&z>LAY.dock[1]-2) continue;
    spots.push([x,z,.5+rnd()*.55,rnd()]); }
  var m=new THREE.InstancedMesh(g,windMat('#ffffff',.32,0,{vertexColors:true,side:THREE.DoubleSide}),spots.length), d=new THREE.Object3D(), c=new THREE.Color();
  var TINT=['#7bdc54','#a6e85a','#58cf55','#c9f06a','#6fd88a'];
  spots.forEach(function(s,i){ d.position.set(s[0],terrainH(s[0],s[1])-.04,s[1]); d.rotation.set(0,s[3]*6.28,0); d.scale.set(1,s[2],1); d.updateMatrix(); m.setMatrixAt(i,d.matrix); c.set(TINT[i%TINT.length]); m.setColorAt(i,c); });
  scene.add(m);
})();
var birds=[];
(function makeBirds(){ for(var i=0;i<4;i++){ var g=new THREE.Group(); var wm=M('#ffffff',{side:THREE.DoubleSide});
  var wg=new THREE.BufferGeometry(); wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, -1.2,0,-.3, -.2,0,.4],3)); wg.computeVertexNormals();
  var l=new THREE.Mesh(wg,wm), r=l.clone(); r.scale.x=-1; g.add(l,r); mesh(new THREE.SphereGeometry(.18,6,4),'#ffffff',0,0,0,g); g.userData={l:l,r:r,a:i*1.6,rad:30+i*9,h:18+i*3,sp:.18+i*.03}; scene.add(g); birds.push(g); } })();
var crabs=[];
(function makeCrabs(){ [[1.9,0],[4.3,1]].forEach(function(c,i){ var g=new THREE.Group(); mesh(new THREE.SphereGeometry(.35,8,6),'#ff5a3c',0,.25,0,g).scale.set(1.3,.6,1); mesh(new THREE.SphereGeometry(.07,6,6),'#1f2340',-.12,.45,.25,g); mesh(new THREE.SphereGeometry(.07,6,6),'#1f2340',.12,.45,.25,g); mesh(new THREE.BoxGeometry(.2,.12,.16),'#ff5a3c',-.5,.25,.2,g); mesh(new THREE.BoxGeometry(.2,.12,.16),'#ff5a3c',.5,.25,.2,g); g.userData={a:c[0],dir:1}; scene.add(g); crabs.push(g); }); })();
/* ================= COZY PROPS ================= */
var flutter=[], flies=null;
(function cozy(){
  var py=terrainH(0,0);
  function ring(r0,r1,col,y){ var m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,56),new THREE.MeshPhongMaterial({color:new THREE.Color(col),flatShading:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); m.rotation.x=-Math.PI/2; m.position.y=py+(y||.012); scene.add(m); return m; }
  ring(9.7,10.5,'#ff9fc4'); ring(4.45,4.95,'#7fd3ff');
  var GLM=['#ffd23f','#2fc58f','#8b6cff'].map(function(c){ return decoMat(c,.45); });
  for(var i=0;i<24;i++){ var a=i/24*Math.PI*2; var t=mesh(new THREE.CylinderGeometry(.22,.22,.05,6),GLM[i%3],Math.cos(a)*7.3,py+.03,Math.sin(a)*7.3); lightPool(Math.cos(a)*7.3,py,Math.sin(a)*7.3,1.1,['#ffd23f','#2fc58f','#8b6cff'][i%3],0,.45); }
  /* benches around the fountain */
  [-114,-48,183].forEach(function(deg){ var a=deg*Math.PI/180, x=Math.cos(a)*8, z=Math.sin(a)*8, g=grp(x,py,z,face(x,z));
    mesh(new THREE.BoxGeometry(1.8,.1,.55),'#d98a46',0,.48,0,g); mesh(new THREE.BoxGeometry(1.8,.4,.08),'#d98a46',0,.82,-.26,g);
    [-.75,.75].forEach(function(lx){ mesh(new THREE.BoxGeometry(.08,.46,.5),'#3a3f4a',lx,.23,0,g); mesh(new THREE.BoxGeometry(.08,.5,.08),'#3a3f4a',lx,.78,-.26,g); });
    addC(x,z,.75,py+.53,false); });
  /* string lights over the plaza */
  var poles=[-114,-48,50,183].map(function(deg){ var a=deg*Math.PI/180; return new THREE.Vector3(Math.cos(a)*10.1,py+4.1,Math.sin(a)*10.1); });
  var PTM=decoMat('#ffd23f',.6,'#ffb000'); poles.forEach(function(p){ mesh(new THREE.CylinderGeometry(.09,.12,4.1,6),'#5a3a20',p.x,py+2.05,p.z); mesh(new THREE.SphereGeometry(.18,8,6),PTM,p.x,p.y+.1,p.z); decoGlow(p.x,p.y+.1,p.z,1.8,'#ffd58a'); lightPool(p.x,py,p.z,2.4,'#ffd08a',0,.45); addC(p.x,p.z,.25,py+4); });
  var BC=['#ff4d6d','#ffd23f','#2fc5ff','#7dff6a','#c77dff'], bulbs=BC.map(function(){ return []; });
  var bulbGeo=new THREE.SphereGeometry(.13,8,6);
  for(var k=0;k<poles.length;k++){ var A=poles[k], B=poles[(k+1)%poles.length], pts=[], n=Math.max(8,Math.round(A.distanceTo(B)/.9));
    for(var j=0;j<=n;j++){ var t=j/n, v=new THREE.Vector3().lerpVectors(A,B,t); v.y-=Math.sin(t*Math.PI)*1.1; pts.push(v); if(j>0&&j<n) bulbs[(j+k)%BC.length].push(v); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x2b2f3a}))); }
  var dd=new THREE.Object3D();
  bulbs.forEach(function(list,ci){ var mat=decoMat(BC[ci],.6);
    var im=new THREE.InstancedMesh(bulbGeo,mat,list.length); list.forEach(function(v,i){ dd.position.copy(v); dd.position.y-=.12; dd.updateMatrix(); im.setMatrixAt(i,dd.matrix);
      if(i%2===0){ var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:new THREE.Color(BC[ci]),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); sp.scale.set(1.2,1.2,1); sp.position.copy(dd.position); scene.add(sp); lampGlow.push(sp); } }); scene.add(im); });
  /* picnic blanket near the hill */
  var px=LAY.picnic[0],pz=LAY.picnic[1],pgy=terrainH(px,pz);
  var chk=texture(128,128,function(c,W,H){ for(var y=0;y<8;y++) for(var x=0;x<8;x++){ c.fillStyle=(x+y)%2?'#ffffff':'#ff4d6d'; c.fillRect(x*16,y*16,16,16); } });
  var bl=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.6),new THREE.MeshPhongMaterial({map:chk,polygonOffset:true,polygonOffsetFactor:-2})); bl.rotation.x=-Math.PI/2; bl.rotation.z=.3; bl.position.set(px,pgy+.04,pz); scene.add(bl);
  var bk=grp(px+.7,pgy,pz-.4,.4); mesh(new THREE.BoxGeometry(.8,.45,.55),'#c98b4f',0,.25,0,bk); var hd=mesh(new THREE.TorusGeometry(.32,.04,5,12,Math.PI),'#8a5a35',0,.47,0,bk);
  mesh(new THREE.SphereGeometry(.16,8,6),'#ff3b30',-.6,.16,.5,bk); mesh(new THREE.SphereGeometry(.15,8,6),'#7dd33f',-.3,.15,.7,bk);
  mesh(new THREE.CylinderGeometry(.3,.3,.05,12),'#ffd23f',-1.1,.05,-.2,bk); mesh(new THREE.BoxGeometry(.5,.2,.5),'#8fd6ff',.6,.12,.8,bk);
  var bw=worldOf(bk,0,0,0); addC(bw.x,bw.z,.45,pgy+.5);
  var sx=px-.7, sz=pz+.4; SPOTS.picnic={p:new THREE.Vector3(sx,terrainH(sx,sz)-.17,sz),ry:Math.atan2(bw.x-sx,bw.z-sz)};
  /* butterflies by day */
  var WC=['#ff7ab6','#ffd23f','#38c6ff','#ff8a3d','#b07bff'];
  var wGeo=new THREE.BufferGeometry(); wGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, .34,0,.2, .3,0,-.22, 0,0,0, .3,0,-.22, .12,0,-.32],3)); wGeo.computeVertexNormals();
  var homes=[[-19,15],[19,15],[-9,23],[6,13],[-6,-6],[24,3],[-15,-4],[11,-11],[-24,2],[3,23]];
  homes.forEach(function(h,i){ var g=new THREE.Group(), m=M(WC[i%WC.length],{side:THREE.DoubleSide,emissive:new THREE.Color(WC[i%WC.length]),emissiveIntensity:.15});
    var L=new THREE.Mesh(wGeo,m), R=new THREE.Mesh(wGeo,m); R.scale.x=-1; g.add(L,R); mesh(new THREE.CylinderGeometry(.025,.025,.3,4),'#1f2340',0,0,0,g).rotation.x=Math.PI/2;
    g.userData={hx:h[0],hz:h[1],a:i*1.3,s:.5+(i%3)*.15,L:L,R:R}; scene.add(g); flutter.push(g); });
  /* fireflies by night */
  var N=80, fp=new Float32Array(N*3), fc=new Float32Array(N*3), seeds=[];
  for(var q=0;q<N;q++){ var a2=rnd()*Math.PI*2, r2=8+rnd()*22; seeds.push({x:Math.cos(a2)*r2,z:Math.sin(a2)*r2,ph:rnd()*20,sp:.4+rnd()*.6}); }
  var fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.BufferAttribute(fp,3)); fg.setAttribute('color',new THREE.BufferAttribute(fc,3));
  var pts=new THREE.Points(fg,new THREE.PointsMaterial({size:.7,map:glowTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); scene.add(pts);
  flies={pts:pts,seeds:seeds,fp:fp,fc:fc,g:fg};
})();
function stepCozy(dt,T){
  var day=env.day>.35&&env.r<.3&&env.s<.3;
  flutter.forEach(function(b){ var u=b.userData; b.visible=day; if(!day) return; u.a+=dt*u.s;
    var x=u.hx+Math.cos(u.a)*3+Math.sin(u.a*2.3)*1.2, z=u.hz+Math.sin(u.a*1.3)*3, y=terrainH(x,z)+1+Math.sin(u.a*3.1)*.5;
    b.rotation.y=Math.atan2(x-b.position.x,z-b.position.z); b.position.set(x,y,z); var f=Math.sin(T*18+u.a)*1.1; u.L.rotation.z=f; u.R.rotation.z=-f; });
  if(flies){ var n=Math.max(0,1-env.day*1.6)*(1-env.r*.8), s=flies.seeds;
    flies.pts.visible=n>.02;
    if(flies.pts.visible){ for(var i=0;i<s.length;i++){ var q=s[i], t=T*q.sp+q.ph; var x=q.x+Math.sin(t)*2, z=q.z+Math.cos(t*.8)*2;
      flies.fp[i*3]=x; flies.fp[i*3+1]=terrainH(x,z)+.8+Math.sin(t*1.7)*.5; flies.fp[i*3+2]=z;
      var b=n*Math.max(0,Math.sin(T*2.2+q.ph*3)); flies.fc[i*3]=.85*b; flies.fc[i*3+1]=1*b; flies.fc[i*3+2]=.35*b; }
      flies.g.attributes.position.needsUpdate=true; flies.g.attributes.color.needsUpdate=true; } }
}
/* pond with lily pads and ducks, flower arches, dock lanterns, crates, drifting leaves */
var ducks=[], petals=null;
(function moreCozy(){
  var x=LAY.pond[0],z=LAY.pond[1],gy=terrainH(x,z);
  var w=new THREE.Mesh(new THREE.CircleGeometry(3.4,28),new THREE.MeshPhongMaterial({color:0x2fc8f0,shininess:90,specular:0xffffff,flatShading:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); w.rotation.x=-Math.PI/2; w.position.set(x,gy+.04,z); scene.add(w);
  for(var i=0;i<18;i++){ var a=i/18*Math.PI*2; var st=mesh(new THREE.DodecahedronGeometry(.42,0),['#c9c3e6','#b9b6d8','#e2dcf7'][i%3],x+Math.cos(a)*3.55,gy+.06,z+Math.sin(a)*3.55); st.scale.y=.55; st.rotation.y=i; }
  [[1.2,.8],[-1.4,.5],[.3,-1.6],[-.6,1.9],[1.6,-1]].forEach(function(q,i){ var lp=mesh(new THREE.CylinderGeometry(.42,.42,.03,10,1,false,.4,5.6),'#3fc45a',x+q[0],gy+.07,z+q[1]); lp.rotation.y=i*1.3; if(i%2===0) mesh(new THREE.IcosahedronGeometry(.13,0),'#ff7ab6',x+q[0]+.1,gy+.17,z+q[1]); });
  for(var k=0;k<6;k++){ var a2=2.0+k*.2, cx=x+Math.cos(a2)*3.05, cz=z+Math.sin(a2)*3.05; mesh(new THREE.CylinderGeometry(.03,.03,1.4,4),windMat('#3a9a3a',.18,0),cx,gy+.7,cz); mesh(new THREE.CylinderGeometry(.08,.08,.32,6),'#8a5a35',cx,gy+1.32,cz); }
  (function(){ var dd=Math.hypot(x,z), bx=x-x/dd*4.8, bz=z-z/dd*4.8, bgy=terrainH(bx,bz), bg=grp(bx,bgy,bz,Math.atan2(x-bx,z-bz)); mesh(new THREE.BoxGeometry(1.6,.1,.5),'#d98a46',0,.48,0,bg); mesh(new THREE.BoxGeometry(1.6,.38,.08),'#d98a46',0,.8,-.24,bg); [-.65,.65].forEach(function(lx){ mesh(new THREE.BoxGeometry(.08,.46,.46),'#3a3f4a',lx,.23,0,bg); }); addC(bx,bz,.7,bgy+.53,false); var sp=worldOf(bg,.35,0,.02); sp.y=bgy+.32; SPOTS.pondBench={p:sp,ry:bg.rotation.y}; })();
  for(var d=0;d<2;d++){ var dk=new THREE.Group(); var bd=mesh(new THREE.SphereGeometry(.28,10,8),'#ffffff',0,.16,0,dk); bd.scale.set(1,.75,1.35); mesh(new THREE.SphereGeometry(.17,10,8),d?'#2e8b57':'#ffffff',0,.42,.26,dk); var bk=mesh(new THREE.ConeGeometry(.07,.18,6),'#ff9a3d',0,.4,.46,dk); bk.rotation.x=Math.PI/2; mesh(new THREE.SphereGeometry(.03,6,4),'#1f2340',.08,.47,.36,dk); mesh(new THREE.SphereGeometry(.03,6,4),'#1f2340',-.08,.47,.36,dk); scene.add(dk); ducks.push({g:dk,a:d*Math.PI,r:1.7+d*.6,s:.35+d*.12,cx:x,cz:z,y:gy+.04}); }
  /* flower arches where paths leave the plaza */
  [[1,'#ff7ab6'],[2,'#2fa8ff'],[3,'#ffb21e'],[4,'#b5733f']].forEach(function(q){ var P0=PATHS[q[0]], len=Math.hypot(P0[2],P0[3]), dx=P0[2]/len, dz=P0[3]/len, cx=dx*12.9, cz=dz*12.9, ag=terrainH(cx,cz), g=grp(cx,ag,cz,Math.atan2(dx,dz));
    [-1.9,1.9].forEach(function(px){ mesh(new THREE.BoxGeometry(.22,2.4,.22),'#fff6e2',px,1.2,0,g); var w2=worldOf(g,px,0,0); addC(w2.x,w2.z,.2,ag+2.4); });
    var arc=mesh(new THREE.TorusGeometry(1.9,.13,6,20,Math.PI),'#fff6e2',0,2.4,0,g);
    for(var f=0;f<14;f++){ var t=f/13*Math.PI; mesh(new THREE.IcosahedronGeometry(.2,0),f%3===0?'#ffffff':f%3===1?q[1]:'#7ee03c',Math.cos(t)*1.9,2.4+Math.sin(t)*1.9,(f%2-.5)*.18,g); }
    [-1.9,1.9].forEach(function(px){ for(var v=0;v<4;v++) mesh(new THREE.IcosahedronGeometry(.15,0),v%2?'#7ee03c':q[1],px+(v%2-.5)*.2,.5+v*.5,.12,g); });
  });
  /* dock lanterns and crates */
  var dx0=LAY.dock[0], dz0=LAY.dock[1]-.6, top=.55;
  [3,9,15].forEach(function(o,i){ var lx=dx0+(i%2?1.42:-1.42), lz=dz0+o; mesh(new THREE.CylinderGeometry(.06,.06,1.5,5),'#5a3a20',lx,top+.75,lz); mesh(new THREE.BoxGeometry(.32,.38,.32),winMat('#ffe9a8'),lx,top+1.65,lz); mesh(new THREE.ConeGeometry(.28,.22,4),'#5a3a20',lx,top+1.95,lz).rotation.y=Math.PI/4;
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffd58a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false})); sp.scale.set(2.2,2.2,1); sp.position.set(lx,top+1.65,lz); scene.add(sp); lampGlow.push(sp); });
  [[dx0+2.9,dz0-1.2,.2],[dx0+3.5,dz0-.1,.7],[dx0+3.1,dz0-.6,.4,1]].forEach(function(c){ var gy2=terrainH(c[0],c[1]); var b=mesh(new THREE.BoxGeometry(.8,.8,.8),'#c98b4f',c[0],gy2+.4+(c[3]?.8:0),c[1]); b.rotation.y=c[2]; mesh(new THREE.BoxGeometry(.84,.1,.84),'#8a5a35',c[0],gy2+.6+(c[3]?.8:0),c[1]).rotation.y=c[2]; if(!c[3]) addC(c[0],c[1],.5,gy2+.8); });
  [[dx0-3,dz0-1],[dx0-3.7,dz0-.2]].forEach(function(c){ var gy3=terrainH(c[0],c[1]); mesh(new THREE.CylinderGeometry(.35,.35,.85,10),'#8a5a35',c[0],gy3+.43,c[1]); mesh(new THREE.TorusGeometry(.36,.04,4,12),'#3a3f4a',c[0],gy3+.25,c[1]).rotation.x=Math.PI/2; mesh(new THREE.TorusGeometry(.36,.04,4,12),'#3a3f4a',c[0],gy3+.62,c[1]).rotation.x=Math.PI/2; addC(c[0],c[1],.4,gy3+.85); });
  /* leaves and petals drifting on the wind */
  var N=48, m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.26,.16),new THREE.MeshPhongMaterial({side:THREE.DoubleSide,flatShading:true}),N), c2=new THREE.Color(), L=[], cols=['#ff8cc6','#7ee03c','#ffc93c','#ff9a3d','#2fcf4f','#ffffff'];
  for(var n=0;n<N;n++){ var a3=rnd()*Math.PI*2, r3=Math.sqrt(rnd())*R0; L.push({x:Math.cos(a3)*r3,z:Math.sin(a3)*r3,y:1+rnd()*5,ph:rnd()*9,sp:.6+rnd()*.8,rx:rnd()*6,ry:rnd()*6}); c2.set(cols[n%cols.length]); m.setColorAt(n,c2); }
  scene.add(m); petals={m:m,L:L,d:new THREE.Object3D()};
})();
function stepCozy2(dt,T){
  ducks.forEach(function(k,i){ k.a+=dt*k.s; var x=k.cx+Math.cos(k.a)*k.r, z=k.cz+Math.sin(k.a)*k.r; k.g.position.set(x,k.y+Math.sin(T*3+i)*.025,z); k.g.rotation.y=Math.atan2(-Math.sin(k.a),Math.cos(k.a)); });
  var g=WIND.g.value, d=petals.d;
  petals.L.forEach(function(p,i){ p.x+=dt*1.3*g*p.sp; p.z+=dt*.6*g*p.sp+Math.sin(T*.7+p.ph)*dt*.7; p.y+=Math.sin(T*1.3+p.ph)*dt*.6-dt*.1; if(p.y<.4) p.y=3+Math.random()*3;
    if(Math.hypot(p.x,p.z)>R0+4){ var a=Math.atan2(p.z,p.x)+Math.PI+(Math.random()-.5); p.x=Math.cos(a)*R0*.9; p.z=Math.sin(a)*R0*.9; p.y=2+Math.random()*4; }
    d.position.set(p.x,Math.max(p.y,terrainH(p.x,p.z)+.3),p.z); d.rotation.set(p.rx+T*2*p.sp,p.ry+T*1.3,T*1.7+p.ph); d.updateMatrix(); petals.m.setMatrixAt(i,d.matrix); });
  petals.m.instanceMatrix.needsUpdate=true;
}
var puffs=[];
smoke.forEach(function(sp,e){ for(var q=0;q<5;q++){ var pm=mesh(new THREE.IcosahedronGeometry(.4,0),'#f2f2f2',0,-50,0,null,{transparent:true,opacity:.7}); puffs.push({m:pm,t:q/5,e:e}); } });

/* ================= SKY: SYRACUSE TIME + WEATHER ================= */
var clouds=[], cloudMat=new THREE.MeshPhongMaterial({color:0xffffff,flatShading:true,emissive:0xffffff,emissiveIntensity:.35,fog:false,transparent:true,opacity:.95});
(function makeClouds(){ for(var i=0;i<26;i++){ var g=new THREE.Group(); var n=3+ri(3); for(var k=0;k<n;k++){ var s=new THREE.Mesh(new THREE.IcosahedronGeometry(3+Math.random()*3,0),cloudMat); s.position.set(k*4-n*2,Math.random()*1.5,Math.random()*3); g.add(s); }
  var a=Math.random()*Math.PI*2, r=30+Math.random()*130; g.position.set(Math.cos(a)*r,36+Math.random()*26,Math.sin(a)*r); g.userData.s=.6+Math.random()*.8; g.visible=i<10; scene.add(g); clouds.push(g); } })();
var RAIN_N=1100, rainPos=new Float32Array(RAIN_N*6);
var rainGeo=new THREE.BufferGeometry(); rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
var rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xcfe3ff,transparent:true,opacity:.55})); rain.frustumCulled=false; scene.add(rain);
var SNOW_N=1500, snowPos=new Float32Array(SNOW_N*3), snowPh=[];
var snowGeo=new THREE.BufferGeometry(); snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
var snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xffffff,size:.2,transparent:true,opacity:.95,depthWrite:false})); snow.frustumCulled=false; scene.add(snow);
for(var si=0;si<SNOW_N;si++){ snowPos[si*3]=(Math.random()-.5)*60; snowPos[si*3+1]=Math.random()*30; snowPos[si*3+2]=(Math.random()-.5)*60; snowPh.push(Math.random()*6); }
for(var ri2=0;ri2<RAIN_N;ri2++){ var rx=(Math.random()-.5)*60, ry=Math.random()*30, rz=(Math.random()-.5)*60; rainPos.set([rx,ry,rz,rx+.15,ry-.9,rz],ri2*6); }
rainGeo.setDrawRange(0,0); snowGeo.setDrawRange(0,0);

var SUNTAB=[[7.58,16.83],[7.1,17.5],[7.25,19.1],[6.5,19.67],[5.75,20.25],[5.42,20.67],[5.67,20.67],[6.25,20.08],[6.83,19.17],[7.42,18.25],[6.92,16.75],[7.42,16.5]];
var WXW={1:{snow:.5,cloudy:.3,clear:.2},2:{snow:.45,cloudy:.3,clear:.25},3:{snow:.25,rain:.2,cloudy:.35,clear:.2},4:{rain:.35,cloudy:.3,clear:.35},5:{rain:.3,cloudy:.25,clear:.45},6:{clear:.5,cloudy:.25,rain:.15,storm:.1},7:{clear:.55,cloudy:.2,rain:.12,storm:.13},8:{clear:.5,cloudy:.25,rain:.15,storm:.1},9:{clear:.4,cloudy:.3,rain:.25,fog:.05},10:{clear:.3,cloudy:.4,rain:.25,fog:.05},11:{cloudy:.4,rain:.3,snow:.15,clear:.15},12:{snow:.45,cloudy:.3,clear:.15,fog:.1}};
var WXP={clear:{c:0,n:130,f:400,r:0,s:0,st:0},cloudy:{c:.7,n:95,f:320,r:0,s:0,st:0},rain:{c:.85,n:55,f:230,r:1,s:0,st:0},snow:{c:.75,n:45,f:210,r:0,s:1,st:0},fog:{c:.6,n:8,f:70,r:0,s:0,st:0},storm:{c:1,n:35,f:170,r:1,s:0,st:1}};
var WXI={clear:'☀️',cloudy:'☁️',rain:'🌧️',snow:'❄️',fog:'🌫️',storm:'⛈️'};
var WXN={clear:'Clear',cloudy:'Cloudy',rain:'Rain',snow:'Snow',fog:'Fog',storm:'Storm'};
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
if(save.tm==null||save.tm==='') save.tm='auto'; if(!save.wx) save.wx='auto';
function syrClock(){
  var o={}; try{ new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()).forEach(function(p){ o[p.type]=p.value; }); }catch(e){ var d=new Date(); o={year:d.getFullYear(),month:d.getMonth()+1,day:d.getDate(),hour:d.getHours(),minute:d.getMinutes()}; }
  var h=(+o.hour)%24, m=+o.minute; return {y:+o.year,mo:+o.month,d:+o.day,h:h+m/60,hh:h,mm:m};
}
function fmtTime(c){ var h=c.hh%12||12; return h+':'+('0'+c.mm).slice(-2)+' '+(c.hh<12?'AM':'PM'); }
function sunTimes(mo,d){ var a=SUNTAB[mo-1], b=SUNTAB[mo%12], t=(d-1)/30; return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; }
function autoWx(c){ var w=WXW[c.mo], keys=Object.keys(w), r=mulberry(c.y*10000+c.mo*100+c.d*3+Math.floor(c.h/3))(), acc=0; for(var i=0;i<keys.length;i++){ acc+=w[keys[i]]; if(r<=acc) return keys[i]; } return keys[0]; }
function ss(a,b,x){ var t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }
var envT={day:1,tw:0,frac:.5,nfrac:.5}, env={day:1,tw:0,c:0,n:100,f:340,r:0,s:0,st:0}, wxNow='clear', clockNow=syrClock(), flash=0, flashT=6;
function computeEnv(){
  clockNow=syrClock(); var st=sunTimes(clockNow.mo,clockNow.d), sr=st[0], su=st[1];
  var h=typeof save.tm==='number'?save.tm:save.tm==='auto'?clockNow.h:({morning:sr+1.3,day:13,sunset:su-.1,night:22.5}[save.tm]||clockNow.h);
  envT.day=ss(sr-.6,sr+.6,h)*(1-ss(su-.6,su+.6,h));
  envT.tw=Math.min(1,Math.exp(-Math.pow((h-sr)/.75,2))+Math.exp(-Math.pow((h-su)/.75,2)));
  envT.frac=Math.max(0,Math.min(1,(h-sr)/(su-sr)));
  envT.nfrac=h>su?(h-su)/(24-su+sr):h<sr?(h+24-su)/(24-su+sr):0;
  wxNow=save.wx==='auto'?autoWx(clockNow):save.wx;
  updateWxChip();
}
var C={dayTop:new THREE.Color('#1688ff'),dayHor:new THREE.Color('#9fe4ff'),nightTop:new THREE.Color('#0b1550'),nightHor:new THREE.Color('#2c3c96'),duskTop:new THREE.Color('#5a3cc4'),duskHor:new THREE.Color('#ff8a5c'),grayTop:new THREE.Color('#7aa6d6'),grayHor:new THREE.Color('#cfe6f6'),ngTop:new THREE.Color('#182258'),ngHor:new THREE.Color('#38458a'),wDay:new THREE.Color('#14c3f5'),wNight:new THREE.Color('#1d3f9a'),white:new THREE.Color('#ffffff')};
C.hemiN=new THREE.Color('#8ea6ff'); C.wNightM=new THREE.Color('#2f4aa8'); C.wGrayM=new THREE.Color('#b9c8d6'); C.hemiNG=new THREE.Color('#4a3a8f');
var cTop=new THREE.Color(), cHor=new THREE.Color(), tmpC=new THREE.Color(), skyKey='', skyT=0;
function stepEnv(dt){
  var k=Math.min(1,dt*.9), p=WXP[wxNow];
  env.day+=(envT.day-env.day)*k; env.tw+=(envT.tw-env.tw)*k;
  ['c','n','f','r','s','st'].forEach(function(q){ env[q]+=(p[q]-env[q])*Math.min(1,dt*.7); });
  if(env.st>.5&&!RM){ flashT-=dt; if(flashT<=0){ flash=1; flashT=5+Math.random()*8; setTimeout(function(){ beep(70,35,1.2,'sawtooth',.03); },400+Math.random()*900); } }
  flash=Math.max(0,flash-dt*4);
  var d=env.day, tw=env.tw*(1-env.c*.7), cl=env.c, n=1-d;
  cTop.copy(C.nightTop).lerp(C.dayTop,d).lerp(C.duskTop,tw*.55); tmpC.copy(C.ngTop).lerp(C.grayTop,d); cTop.lerp(tmpC,cl*.5);
  cHor.copy(C.nightHor).lerp(C.dayHor,d).lerp(C.duskHor,tw*.7); tmpC.copy(C.ngHor).lerp(C.grayHor,d); cHor.lerp(tmpC,cl*.5);
  if(flash>0){ cTop.lerp(C.white,flash*.6); cHor.lerp(C.white,flash*.5); }
  skyT+=dt; var key=cTop.getHexString()+cHor.getHexString(); if(key!==skyKey&&skyT>.08){ skyKey=key; skyT=0; paintSky(cTop,cHor); }
  scene.fog.color.copy(cHor); scene.background.copy(cHor); scene.fog.near=env.n; scene.fog.far=env.f;
  hemi.intensity=(.4+.27*d)*(1-.12*cl)+flash*.9; hemi.color.set('#e6f6ff').lerp(C.hemiN,n*.8); hemi.groundColor.set('#8fd16a').lerp(C.hemiNG,n*.85);
  sun.intensity=(.06+.7*d)*(1-.45*cl); sun.color.setRGB(1,.94,.84).lerp(new THREE.Color('#ffb27a'),tw);
  moonLight.intensity=.38*n*(1-cl*.5);
  var a=Math.PI*(1-envT.frac), el=Math.sin(Math.PI*envT.frac)*.95+.03, dir=new THREE.Vector3(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)*.6-.4).normalize();
  sun.position.copy(dir).multiplyScalar(100); sunM.position.copy(dir).multiplyScalar(430); sunM.material.opacity=Math.max(0,d*(1-cl*1.1)); sunM.visible=sunM.material.opacity>.02;
  sunM.material.color.setRGB(1,.97,.78).lerp(new THREE.Color('#ffb070'),tw);
  var a2=Math.PI*(1-envT.nfrac), el2=Math.sin(Math.PI*envT.nfrac)*.9+.08, dir2=new THREE.Vector3(Math.cos(a2)*Math.cos(el2),Math.sin(el2),-.3).normalize();
  moonM.position.copy(dir2).multiplyScalar(430); moonLight.position.copy(dir2).multiplyScalar(100); moonM.material.opacity=n*(1-cl*.85); moonM.visible=moonM.material.opacity>.02;
  stars.material.opacity=Math.max(0,n-.15)*(1-cl);
  cloudMat.color.setRGB(1,1,1).lerp(new THREE.Color('#8f98a6'),cl*.8).multiplyScalar(.3+.7*Math.max(d,.15)); cloudMat.emissiveIntensity=.35*d+.05;
  var vis=Math.round(10+16*cl); clouds.forEach(function(c,i){ c.visible=i<vis; });
  NIGHT.forEach(function(m){ m.emissiveIntensity=Math.min(1,n*1.1+(cl>.6?.15*d:0)); });
  lampGlow.forEach(function(s){ s.material.opacity=Math.min(.9,n*.95); });
  if(beamMat) beamMat.opacity=.06+.22*n;
  stepDeco(n); if(FNT){ FNT.w.emissiveIntensity=.25+.55*n; FNT.c.emissiveIntensity=.3+.5*n; FNT.j.emissiveIntensity=.35+.5*n; }
  water.material.color.setRGB(1,1,1).lerp(C.wNightM,n*.82).lerp(C.wGrayM,cl*.3*d); water.userData.far.material.color.set('#0558b8').lerp(C.wNight,n*.85);
  rainGeo.setDrawRange(0,Math.floor(RAIN_N*2*env.r)); snowGeo.setDrawRange(0,Math.floor(SNOW_N*env.s));
}
function stepPrecip(dt){
  var cx=camera.position.x, cy=camera.position.y, cz=camera.position.z;
  if(env.r>.02){ var nr=Math.floor(RAIN_N*env.r); for(var i=0;i<nr;i++){ var o=i*6; rainPos[o+1]-=dt*30; rainPos[o+4]-=dt*30;
      if(rainPos[o+1]<cy-12||Math.abs(rainPos[o]-cx)>32||Math.abs(rainPos[o+2]-cz)>32){ var x=cx+(Math.random()-.5)*60, y=cy+8+Math.random()*20, z=cz+(Math.random()-.5)*60; rainPos[o]=x; rainPos[o+1]=y; rainPos[o+2]=z; rainPos[o+3]=x+.15; rainPos[o+4]=y-.9; rainPos[o+5]=z; } }
    rainGeo.attributes.position.needsUpdate=true; }
  if(env.s>.02){ var ns=Math.floor(SNOW_N*env.s), t=performance.now()/1000; for(var j=0;j<ns;j++){ var q=j*3; snowPos[q+1]-=dt*(1.6+(j%5)*.2); snowPos[q]+=Math.sin(t+snowPh[j])*dt*.6;
      if(snowPos[q+1]<cy-12||Math.abs(snowPos[q]-cx)>32||Math.abs(snowPos[q+2]-cz)>32){ snowPos[q]=cx+(Math.random()-.5)*60; snowPos[q+1]=cy+6+Math.random()*18; snowPos[q+2]=cz+(Math.random()-.5)*60; } }
    snowGeo.attributes.position.needsUpdate=true; }
}
function skyHour(){ var st=sunTimes(clockNow.mo,clockNow.d); return typeof save.tm==='number'?save.tm:save.tm==='auto'?clockNow.h:({morning:st[0]+1.3,day:13,sunset:st[1]-.1,night:22.5}[save.tm]); }
function updateWxChip(){ var night=envT.day<.3; var ic=wxNow==='clear'&&night?'🌙':WXI[wxNow]; $('wxIcon').textContent=ic; $('wxTime').textContent=save.tm==='auto'?fmtTime(clockNow)+' Syracuse':fmtH(skyHour()); }
function renderWxOv(){
  var st=sunTimes(clockNow.mo,clockNow.d);
  $('wxNow').textContent=(save.tm==='auto'?'Live Syracuse time · '+fmtTime(clockNow):'Island time · '+fmtH(skyHour()))+' · '+(save.wx==='auto'?'Auto weather: ':'')+WXN[wxNow];
  var tms=[['auto','🕒','Live'],['morning','🌅','Morning'],['day','☀️','Day'],['sunset','🌇','Sunset'],['night','🌙','Night']];
  $('tmBtns').innerHTML=tms.map(function(t){ return '<button type="button" class="tile" data-tm="'+t[0]+'" aria-pressed="'+(save.tm===t[0])+'"><i>'+t[1]+'</i><span>'+t[2]+'</span></button>'; }).join('');
  $('wxBtns').innerHTML=[['auto','🔄','Auto']].concat(Object.keys(WXN).map(function(k){ return [k,WXI[k],WXN[k]]; })).map(function(t){ return '<button type="button" class="tile" data-wx="'+t[0]+'" aria-pressed="'+(save.wx===t[0])+'"><i>'+t[1]+'</i><span>'+t[2]+'</span></button>'; }).join('');
  [].forEach.call($('tmBtns').querySelectorAll('[data-tm]'),function(b){ b.addEventListener('click',function(){ save.tm=b.dataset.tm; persist(); computeEnv(); renderWxOv(); beep(660,880,.08,'sine',.03); }); });
  [].forEach.call($('wxBtns').querySelectorAll('[data-wx]'),function(b){ b.addEventListener('click',function(){ save.wx=b.dataset.wx; persist(); computeEnv(); renderWxOv(); beep(520,700,.08,'sine',.03); }); });
  var r=$('tmRange'), hv=skyHour(); r.value=hv; $('tmOut').textContent=fmtH(hv%24);
  var a=(st[0]/24*100).toFixed(1), b=(st[1]/24*100).toFixed(1), pc=function(h){ return (h/24*100).toFixed(1)+'%'; };
  r.style.background='linear-gradient(90deg,#14204f 0%,#2c3c96 '+pc(st[0]-1.2)+',#ff9a5c '+pc(st[0])+',#8fdcff '+pc(st[0]+1.2)+',#4fb6ff '+pc((st[0]+st[1])/2)+',#8fdcff '+pc(st[1]-1.2)+',#ff8a5c '+pc(st[1])+',#5a3cc4 '+pc(st[1]+1.2)+',#14204f 100%)';
  $('wxNote').textContent='Live time follows the real clock in Syracuse, NY (sunrise about '+fmtH(st[0])+', sunset about '+fmtH(st[1])+' today). Live weather cannot load inside this page, so Auto weather shows a mix that is typical for Syracuse in '+MONTHS[clockNow.mo-1]+'. Your choice is saved in this browser.';
}
$('tmRange').addEventListener('input',function(){ save.tm=+this.value; computeEnv(); $('tmOut').textContent=fmtH(save.tm%24); [].forEach.call($('tmBtns').querySelectorAll('[data-tm]'),function(b){ b.setAttribute('aria-pressed','false'); }); $('wxNow').textContent='Island time · '+fmtH(save.tm%24)+' · '+(save.wx==='auto'?'Auto weather: ':'')+WXN[wxNow]; updateWxChip(); });
$('tmRange').addEventListener('change',function(){ persist(); });
function toggleDayNight(){ save.tm=envT.day>.5?'night':'day'; persist(); computeEnv(); if(ovOpen==='wxov') renderWxOv(); toast(save.tm==='night'?'🌙 Night on the island. Press <b>N</b> again for day, or <b>K</b> for more sky options.':'☀️ Day on the island. Press <b>K</b> to pick any time or weather.',2600); }
function fmtH(h){ var hh=Math.floor(h), mm=Math.round((h-hh)*60); if(mm===60){ hh++; mm=0; } return (hh%12||12)+':'+('0'+mm).slice(-2)+(hh<12?' AM':' PM'); }
$('bWx').addEventListener('click',function(){ renderWxOv(); openOv('wxov'); });
computeEnv(); env.day=envT.day; env.tw=envT.tw; (function(){ var p=WXP[wxNow]; ['c','n','f','r','s','st'].forEach(function(q){ env[q]=p[q]; }); })();
setInterval(computeEnv,20000);

/* ================= COINS ================= */
COINSPOTS=(COINSPOTS||[]).concat([[7,7],[-7,7],[7,-7],[-7,-7],[-11,4],[-14,14],[11,5],[20,14],[-15,-13],[2,-14],[10,-16],[3,-28],[16,-14],[27,-4],[-3,13],[-11,22],[LAY.dock[0],LAY.dock[1]+2],[LAY.dock[0],LAY.dock[1]+7.5],[LAY.dock[0],LAY.dock[1]+13],[9,23]].map(function(p){ return [p[0],p[1],null]; }));
var coins=[];
(function placeCoins(){ var g=new THREE.CylinderGeometry(.42,.42,.12,16); g.rotateX(Math.PI/2);
  COINSPOTS.slice(0,25).forEach(function(c,i){ var id='c'+i; if(save.coins.indexOf(id)>-1) return; var y=(c[2]!=null?c[2]:groundAt(c[0],c[1],50))+1; var m=mesh(g,'#ffd23f',c[0],y,c[1],null,{emissive:new THREE.Color('#ffb000'),emissiveIntensity:.35,shininess:90,specular:new THREE.Color('#ffffff')}); m.userData={id:id,y:y}; coins.push(m); }); })();

/* ================= CHARACTERS ================= */
var CH_S=.72;
function makeChar(look,extra){
  extra=extra||{};
  var g=new THREE.Group(), m=new THREE.Group(); g.add(m); g.scale.setScalar(CH_S);
  var skin=SKIN[look.s], hair=HAIRC[look.hc], shirt=SHIRT[look.sh], pants=PANTS[look.pa];
  var parts={};
  function limb(px,py,len,r,col,endCol,endR,isLeg){ var piv=new THREE.Group(); piv.position.set(px,py,0); m.add(piv); mesh(new THREE.CylinderGeometry(r,r*.92,len,8),col,0,-len/2,0,piv); if(isLeg){ mesh(new THREE.BoxGeometry(.26,.16,.4),'#2b2f3a',0,-len-.04,.06,piv); } else mesh(new THREE.SphereGeometry(endR,8,6),endCol,0,-len-.04,0,piv); return piv; }
  parts.lL=limb(-.2,.92,.78,.15,pants,null,0,true); parts.lR=limb(.2,.92,.78,.15,pants,null,0,true);
  parts.torso=mesh(new THREE.CylinderGeometry(.38,.45,.82,10),shirt,0,1.28,0,m);
  mesh(new THREE.CylinderGeometry(.46,.46,.14,10),pants,0,.9,0,m);
  if(extra.apron){ mesh(new THREE.BoxGeometry(.62,.72,.06),extra.apron,0,1.2,.42,m); mesh(new THREE.BoxGeometry(.5,.05,.04),'#ffffff',0,1.5,.46,m); }
  parts.aL=limb(-.5,1.58,.6,.11,shirt,skin,.14); parts.aR=limb(.5,1.58,.6,.11,shirt,skin,.14);
  var head=new THREE.Group(); head.position.y=2.1; m.add(head); parts.head=head;
  mesh(new THREE.SphereGeometry(.46,14,12),skin,0,0,0,head);
  parts.eyes=[mesh(new THREE.SphereGeometry(.065,8,6),'#1f2340',-.16,.05,.42,head),mesh(new THREE.SphereGeometry(.065,8,6),'#1f2340',.16,.05,.42,head)];
  parts.det=parts.eyes.slice(); parts.det.push(mesh(new THREE.SphereGeometry(.07,8,6),'#ff9e9e',-.28,-.1,.36,head,{transparent:true,opacity:.7}),mesh(new THREE.SphereGeometry(.07,8,6),'#ff9e9e',.28,-.1,.36,head,{transparent:true,opacity:.7}));
  var smile=mesh(new THREE.TorusGeometry(.09,.022,6,10,Math.PI),'#1f2340',0,-.12,.43,head); smile.rotation.z=Math.PI; parts.det.push(smile);
  var hs=HAIRS[look.hs];
  if(hs!=='bald'){ var cap=mesh(new THREE.SphereGeometry(.49,14,10,0,Math.PI*2,0,Math.PI*.5),hair,0,.02,-.03,head); cap.scale.set(1,.95,1.02); mesh(new THREE.BoxGeometry(.8,.18,.2),hair,0,.32,.32,head).rotation.x=.3; }
  if(hs==='spiky'){ for(var s=0;s<6;s++){ var c=mesh(new THREE.ConeGeometry(.13,.34,5),hair,Math.cos(s)*.22,.5,Math.sin(s*1.7)*.2-.02,head); c.rotation.set((s%2?.3:-.3),0,(s-2.5)*.18); } }
  if(hs==='long'){ mesh(new THREE.BoxGeometry(.86,.75,.3),hair,0,-.25,-.32,head); }
  if(hs==='bun'){ mesh(new THREE.SphereGeometry(.22,10,8),hair,0,.48,-.32,head); }
  var hat=HATS[look.hat], hc=extra.hat||shirt;
  if(hat==='cap'){ mesh(new THREE.SphereGeometry(.5,14,10,0,Math.PI*2,0,Math.PI*.45),hc,0,.12,0,head); mesh(new THREE.BoxGeometry(.6,.05,.4),hc,0,.28,.48,head); }
  if(hat==='beanie'){ mesh(new THREE.SphereGeometry(.5,14,10,0,Math.PI*2,0,Math.PI*.5),'#ff6b5b',0,.1,0,head); mesh(new THREE.TorusGeometry(.48,.07,6,16),'#ffd23f',0,.14,0,head).rotation.x=Math.PI/2; mesh(new THREE.SphereGeometry(.12,8,6),'#ffffff',0,.62,0,head); }
  if(hat==='straw'){ mesh(new THREE.CylinderGeometry(.82,.82,.05,16),'#e8c56a',0,.3,0,head); mesh(new THREE.CylinderGeometry(.42,.48,.3,14),'#e8c56a',0,.45,0,head); mesh(new THREE.CylinderGeometry(.485,.485,.08,14),'#ff6b5b',0,.36,0,head); }
  if(hat==='crown'){ mesh(new THREE.CylinderGeometry(.42,.42,.2,10,1,true),'#ffd23f',0,.46,0,head,{side:THREE.DoubleSide,emissive:new THREE.Color('#ffb000'),emissiveIntensity:.4}); for(var q=0;q<5;q++){ var a=q/5*Math.PI*2; mesh(new THREE.ConeGeometry(.08,.2,4),'#ffd23f',Math.cos(a)*.42,.65,Math.sin(a)*.42,head,{emissive:new THREE.Color('#ffb000'),emissiveIntensity:.4}); } }
  if(look.gl){ [-.16,.16].forEach(function(x){ mesh(new THREE.TorusGeometry(.11,.025,6,14),'#1f2340',x,.05,.45,head); }); mesh(new THREE.BoxGeometry(.12,.025,.02),'#1f2340',0,.06,.46,head); }
  var rod=new THREE.Group(); rod.position.set(0,-.66,0); parts.aR.add(rod); mesh(new THREE.CylinderGeometry(.03,.04,2.4,5),'#5a3a20',0,0,1.1,rod).rotation.x=Math.PI/2; rod.visible=false; parts.rod=rod;
  var shadow=new THREE.Mesh(new THREE.CircleGeometry(.6*CH_S,16),new THREE.MeshBasicMaterial({color:0x1f2340,transparent:true,opacity:.22,depthWrite:false})); shadow.rotation.x=-Math.PI/2; scene.add(shadow);
  scene.add(g);
  return {g:g,m:m,p:parts,shadow:shadow,phase:0,look:look,sq:0,prev:'idle',blinkT:1+Math.random()*3,blink:0,lastRy:0,turn:0};
}
function disposeChar(c){ if(c.g.parent) c.g.parent.remove(c.g); if(c.shadow&&c.shadow.parent) c.shadow.parent.remove(c.shadow); }
var AIR={jump:1,fall:1,flip:1};
function animChar(c,anim,dt,speed,flip){
  var p=c.p, t=performance.now()/1000+(c.ph||0); c.phase+=dt*(anim==='run'?14:anim==='walk'?9.5:2);
  var sw=0, bob=0, aLz=0, aRz=0, aLx=0, aRx=0, lLx=0, lRx=0, body=0, headY=0, lean=0, headX=0;
  p.rod.visible=anim==='fish'||anim==='sitfish';
  if(anim==='walk'||anim==='run'){ var k=anim==='run'?1.15:.75; sw=Math.sin(c.phase)*k; lLx=sw; lRx=-sw; aLx=-sw*.9; aRx=sw*.9; bob=Math.abs(Math.cos(c.phase))*(anim==='run'?.16:.09); aLz=.1; aRz=-.1; lean=anim==='run'?.22:.07; body=Math.sin(c.phase)*.08; headX=-lean*.6; }
  else if(anim==='jump'){ lLx=-.7; lRx=.35; aLz=2.4; aRz=-2.4; lean=.08; }
  else if(anim==='fall'){ lLx=.3; lRx=-.2; aLz=1.7; aRz=-1.7; headX=.15; }
  else if(anim==='flip'){ lLx=-1.2; lRx=-1.2; aLz=.6; aRz=-.6; }
  else if(anim==='wave'){ aRz=-2.7+Math.sin(t*12)*.3; aLz=.1; headY=Math.sin(t*3)*.12; bob=Math.sin(t*6)*.02; }
  else if(anim==='dance'){ body=Math.sin(t*6)*.35; aLz=1.4+Math.sin(t*6)*.9; aRz=-1.4+Math.sin(t*6)*.9; lLx=Math.max(0,Math.sin(t*6))*.6; lRx=Math.max(0,-Math.sin(t*6))*.6; bob=Math.abs(Math.sin(t*6))*.12; headY=Math.sin(t*3)*.25; }
  else if(anim==='sit'){ lLx=-1.5; lRx=-1.5; bob=-.62; aLx=-.4; aRx=-.4; }
  else if(anim==='cheer'){ aLz=2.8; aRz=-2.8; bob=Math.abs(Math.sin(t*8))*.25; }
  else if(anim==='fish'){ aRx=-1.1; aLx=-.9; aLz=-.3; }
  else if(anim==='siteat'||anim==='sitsip'||anim==='sitfish'||anim==='sitfeed'){ lLx=-1.5; lRx=-1.5; bob=-.62; aLx=-.4; aRx=-.4;
    if(anim==='sitfish'){ aRx=-1.1; aLx=-.9; aLz=-.3; } else if(anim==='sitfeed'){ aRx=-.5-1.2*Math.max(0,Math.sin(t*1.3)); headX=.25; } else { var up=Math.max(0,Math.sin(t*(anim==='sitsip'?.9:1.3))); aRx=-.8-1.2*up; aRz=.4*up; headX=-.12*up; } }
  else if(anim==='eat'||anim==='sip'){ var up2=Math.max(0,Math.sin(t*(anim==='sip'?.9:1.3))); aRx=-.6-1.4*up2; aRz=.4*up2; headX=-.12*up2; bob=Math.sin(t*2.2)*.02; headY=Math.sin(t*.6)*.2; }
  else if(anim==='phone'){ aRx=-1.35; aLx=-1.15; aRz=.25; aLz=-.25; headX=.4; bob=Math.sin(t*2)*.015; }
  else if(anim==='photo'){ aRx=-1.55; aLx=-1.55; aRz=.45; aLz=-.45; headY=Math.sin(t*.4)*.5; bob=Math.sin(t*2)*.015; }
  else if(anim==='look'){ headY=Math.sin(t*.5)*.9; aLz=.1; aRz=-.1; bob=Math.sin(t*2.2)*.02; }
  else if(anim==='serve'){ aRx=-1.15+Math.sin(t*4)*.25; aLx=-.7; headX=.25; headY=Math.sin(t*1.3)*.2; bob=Math.sin(t*4)*.015; }
  else { bob=Math.sin(t*2.2)*.025; aLz=.07+Math.sin(t*2.2)*.03; aRz=-.07-Math.sin(t*2.2)*.03; headY=Math.sin(t*.7)*.18; }
  /* squash and stretch on take-off and landing */
  if(anim==='jump'&&!AIR[c.prev]) c.sq=1; if(AIR[c.prev]&&!AIR[anim]) c.sq=-1;
  c.prev=anim; c.sq+=(0-c.sq)*Math.min(1,dt*7);
  var sy=1+.16*c.sq, sxz=1-.1*c.sq; if(anim==='idle') sy*=1+Math.sin(t*2.2)*.012;
  c.m.scale.set(sxz,sy,sxz);
  /* turn tilt */
  var dr=c.g.rotation.y-c.lastRy; while(dr>Math.PI) dr-=Math.PI*2; while(dr<-Math.PI) dr+=Math.PI*2; c.lastRy=c.g.rotation.y;
  c.turn+=((dt>0?dr/dt:0)-c.turn)*Math.min(1,dt*6);
  /* blink */
  c.blinkT-=dt; if(c.blinkT<=0){ c.blink=.13; c.blinkT=2+Math.random()*3.5; } if(c.blink>0) c.blink-=dt;
  var ey=c.blink>0?.15:1; p.eyes[0].scale.y=ey; p.eyes[1].scale.y=ey;
  function lerp(o,prop,v,s){ o[prop]+=(v-o[prop])*Math.min(1,dt*(s||14)); }
  lerp(p.lL.rotation,'x',lLx); lerp(p.lR.rotation,'x',lRx); lerp(p.aL.rotation,'x',aLx); lerp(p.aR.rotation,'x',aRx); lerp(p.aL.rotation,'z',-aLz); lerp(p.aR.rotation,'z',-aRz);
  lerp(p.head.rotation,'y',headY,8); lerp(p.head.rotation,'x',headX,8); lerp(c.m.position,'y',bob); lerp(c.m.rotation,'y',body,10);
  if(flip){ var th=-flip*Math.PI*2; c.m.rotation.x=th; c.m.rotation.z=0; c.m.position.y=1.2-1.2*Math.cos(th); c.m.position.z=-1.2*Math.sin(th); }
  else { lerp(c.m.rotation,'x',lean,8); lerp(c.m.rotation,'z',Math.max(-.28,Math.min(.28,-c.turn*.07)),8); c.m.position.z=0; }
}

/* ================= PLAYER ================= */
var P={x:0,y:terrainH(0,8),z:8,vx:0,vz:0,vy:0,ry:Math.PI,onGround:true,jumps:0,flip:0,emote:null,emoteT:0,fishing:false};
var me=makeChar(save.look), myTag=null, myBubble=null;
var tagsEl=$('tags');
function makeTag(cls,text){ var el=document.createElement('div'); el.className='tag '+cls; el.textContent=text; tagsEl.appendChild(el); return el; }
function makeBubble(){ var el=document.createElement('div'); el.className='bubble'; tagsEl.appendChild(el); return el; }
myTag=makeTag('me',''); myBubble=makeBubble();
function refreshMe(){ myTag.textContent=save.name; var y=document.createElement('small'); y.textContent='(you)'; myTag.appendChild(y); $('hudName').textContent=save.name; $('hudAv').textContent=(save.name[0]||'?').toUpperCase(); $('hudAv').style.background=SHIRT[save.look.sh]; $('hudAv').style.color=[4,7].indexOf(save.look.sh)>-1?'#1f2340':'#fff'; }
function rebuildMe(){ var old=me; me=makeChar(save.look); me.g.position.copy(old.g.position); me.g.rotation.y=old.g.rotation.y; disposeChar(old); if(INDOOR&&typeof ROOM!=='undefined'){ ROOM.scene.add(me.g); ROOM.scene.add(me.shadow); } refreshMe(); }
refreshMe();

/* NPC guide */
var guide=makeChar({s:2,hc:0,hs:0,sh:3,pa:2,hat:3,gl:1}); var gx=-5,gz=9.5; guide.g.position.set(gx,terrainH(gx,gz),gz); guide.g.rotation.y=Math.PI*.85;
var guideTag=makeTag('npc','Island Guide'), guideBubble=makeBubble();
addC(gx,gz,.5,terrainH(gx,gz)+2.4);
inter(gx+.6,gz-1.4,2.3,'Talk to the Island Guide',function(){ openGuide(); },null,'plaza');
var NPCS=[{c:guide,tag:guideTag,bub:guideBubble,ry:guide.g.rotation.y,near:6,turn:9,line:function(){ return 'Hi '+save.name+'! Press E to talk.'; }}];
VENDOR_SPOTS.forEach(function(v){ var c=makeChar(v.look,{apron:v.apron,hat:v.hatc}); c.g.position.set(v.x,v.y,v.z); c.g.rotation.y=v.ry; addC(v.x,v.z,.32,v.y+1.9);
  NPCS.push({c:c,tag:makeTag('npc',v.name),bub:makeBubble(),ry:v.ry,near:7.5,turn:1.1,line:v.line,vendor:true,id:v.id}); });
function stepNPCs(dt){ NPCS.forEach(function(n){ var g=n.c.g, d=Math.hypot(P.x-g.position.x,P.z-g.position.z);
  if(d<n.near&&!n.said&&!FX.id){ n.said=1; n.waveT=2.6; showBubble(n.bub,n.line()); beep(700,900,.1,'sine',.03); } if(d>n.near+6) n.said=0;
  n.waveT=Math.max(0,(n.waveT||0)-dt);
  var an=n.move?n.move(dt,!n.alwaysMove&&(d<3.4||n.waveT>0)):null;
  if(an===null){
    var base=n.move?g.rotation.y:n.ry, want=base; if(d<12&&n.turn>0){ var a=Math.atan2(P.x-g.position.x,P.z-g.position.z), dd=a-n.ry; if(n.move) dd=a-g.rotation.y; while(dd>Math.PI) dd-=Math.PI*2; while(dd<-Math.PI) dd+=Math.PI*2; want=(n.move?g.rotation.y:n.ry)+Math.max(-n.turn,Math.min(n.turn,dd)); }
    var dr=want-g.rotation.y; while(dr>Math.PI) dr-=Math.PI*2; while(dr<-Math.PI) dr+=Math.PI*2; g.rotation.y+=dr*Math.min(1,dt*4);
    an=n.pose&&n.pose!=='serve'?n.pose:(n.waveT>0||(FX.id&&FX.id===n.id&&FX.t<2.2))?'wave':n.vendor?(Math.sin(performance.now()/1000*.5+g.position.x)>.35?'serve':'idle'):n.pose==='serve'?'serve':'idle';
  }
  var farN=camera.position.distanceTo(g.position)>22; if(n.far!==farN){ n.far=farN; n.c.p.det.forEach(function(m){ m.visible=!farN; }); }
  animChar(n.c,an,dt,0,0); n.c.shadow.position.set(g.position.x,groundAt(g.position.x,g.position.z,g.position.y+.2)+.03,g.position.z); n.c.shadow.scale.setScalar(g.scale.x/CH_S); }); }
/* villagers: sitters, a gardener, a fisher, a driver, walkers, a jogger and a kid */
function addNPC(o){ var c=makeChar(o.look); if(o.scale) c.g.scale.setScalar(o.scale); c.g.position.copy(o.p); c.g.rotation.y=o.ry||0;
  var n={c:c,tag:makeTag('',o.name),bub:makeBubble(),ry:o.ry||0,near:o.near||5,turn:o.turn!=null?o.turn:1.2,line:o.line,pose:o.pose,move:o.move,h:o.h,speed:o.speed||2.2};
  if(o.block) addC(o.p.x,o.p.z,.3,o.p.y+1.8); NPCS.push(n); return n; }
function sayLine(t){ return function(){ return t.replace('{n}',save.name); }; }
(function villagers(){
  var py=terrainH(0,0), ba=183*Math.PI/180, bx=Math.cos(ba)*8, bz=Math.sin(ba)*8;
  addNPC({name:'Bea · Reader',look:{s:1,hc:4,hs:2,sh:5,pa:0,hat:0,gl:1},p:new THREE.Vector3(bx,py+.32,bz),ry:face(bx,bz),pose:'sit',turn:0,h:1.85,line:sayLine('Hi {n}! Tip: press M for the map 📖')});
  var pk=SPOTS.picnic; addNPC({name:'Sol · Picnic',look:{s:3,hc:5,hs:1,sh:3,pa:3,hat:3,gl:0},p:pk.p,ry:pk.ry,pose:'sit',turn:0,h:1.85,line:sayLine('Climb the lookout tower. The chest has a quick view! 🧺')});
  var fs=SPOTS.fisher; addNPC({name:'Kai · Fisher',look:{s:2,hc:0,hs:0,sh:1,pa:2,hat:3,gl:0},p:fs.p,ry:fs.ry,pose:'fish',turn:0,block:true,line:sayLine('Can you catch the Golden LedgerBull Koi? 🎣')});
  var dr=SPOTS.driver; addNPC({name:'Dot · Bus driver',look:{s:0,hc:2,hs:3,sh:1,pa:0,hat:1,gl:0},p:dr.p,ry:dr.ry,block:true,line:sayLine('Route D stops at every degree and cert 🎓')});
  var gd=SPOTS.garden; addNPC({name:'Rosa · Gardener',look:{s:4,hc:4,hs:3,sh:3,pa:2,hat:3,gl:1},p:gd.p,ry:gd.ry,pose:'serve',turn:.9,block:true,line:sayLine("Dylan's cottage is open. Walk to the door and step inside 🏠")});
  /* walkers: plaza edge -> out along a path -> wait -> back, then pick another path */
  function endStop(pi){ var ex=PATHS[pi][2], ez=PATHS[pi][3], best=0; LOCS.concat(DECOR).forEach(function(l){ if(Math.hypot(l.x-ex,l.z-ez)<2&&l.r) best=Math.max(best,l.r*.75); }); return best; }
  function plan(W){ var from=W.pi, to; do{ to=Math.floor(Math.random()*PATHS.length); }while(to===from);
    var R=12.4, a0=Math.atan2(PATHS[from][3],PATHS[from][2]), a1=Math.atan2(PATHS[to][3],PATHS[to][2]), da=a1-a0; while(da>Math.PI) da-=2*Math.PI; while(da<-Math.PI) da+=2*Math.PI;
    var wp=[], steps=Math.max(1,Math.ceil(Math.abs(da)/.25)); for(var i=1;i<=steps;i++){ var a=a0+da*i/steps; wp.push([Math.cos(a)*R,Math.sin(a)*R,0]); }
    var ex=PATHS[to][2], ez=PATHS[to][3], len=Math.hypot(ex,ez), far=Math.max(R+2,len-endStop(to)); wp.push([ex/len*far,ez/len*far,2+Math.random()*3]); wp.push([ex/len*R,ez/len*R,0]); W.wp=wp; W.pi=to; }
  function walkTo(n,dt,tx,tz){ var g=n.c.g, dx=tx-g.position.x, dz=tz-g.position.z, d=Math.hypot(dx,dz); if(d<.05) return d; var k=Math.min(1,n.speed*dt/d); g.position.x+=dx*k; g.position.z+=dz*k; g.position.y=terrainH(g.position.x,g.position.z);
    var want=Math.atan2(dx,dz), dr=want-g.rotation.y; while(dr>Math.PI) dr-=Math.PI*2; while(dr<-Math.PI) dr+=Math.PI*2; g.rotation.y+=dr*Math.min(1,dt*6); return d; }
  [[{s:2,hc:1,hs:0,sh:0,pa:0,hat:0,gl:0},'Theo · Visitor','Hi {n}! Every place here is part of the resume 🗺️',2],[{s:5,hc:0,hs:2,sh:2,pa:5,hat:2,gl:0},'Ava · Visitor','The coffee & chai cart is the fastest way to reach Dylan ☕',0]].forEach(function(q){
    var W={pi:q[3],wp:[]}, a=Math.atan2(PATHS[q[3]][3],PATHS[q[3]][2]);
    addNPC({name:q[1],look:q[0],p:new THREE.Vector3(Math.cos(a)*12.4,py,Math.sin(a)*12.4),turn:Math.PI,line:sayLine(q[2]),speed:2.1,
      move:function(dt,stop){ if(stop) return null; if(!W.wp.length) plan(W); var t=W.wp[0], d=walkTo(this,dt,t[0],t[1]); if(d<.15){ if(t[2]>0){ t[2]-=dt; return 'idle'; } W.wp.shift(); } return 'walk'; }});
  });
  var ja=0; addNPC({name:'Noor · Jogger',look:{s:1,hc:6,hs:3,sh:4,pa:1,hat:0,gl:0},p:new THREE.Vector3(12.9,py,0),turn:Math.PI,speed:4.2,line:sayLine('Morning! The ice cream cart has a flavor for every project 🍦'),
    move:function(dt,stop){ if(stop) return null; ja-=dt*this.speed/12.9; walkTo(this,dt,Math.cos(ja)*12.9,Math.sin(ja)*12.9); return 'run'; }});
  var ka=1.5; addNPC({name:'Pip',look:{s:2,hc:3,hs:1,sh:5,pa:3,hat:1,gl:0},scale:.5,p:new THREE.Vector3(5.3,py,0),turn:Math.PI,speed:2.6,h:1.7,line:sayLine('The fountain pops out Dylan\'s tech stack! 🎉'),
    move:function(dt,stop){ if(stop) return null; ka+=dt*this.speed/5.3; walkTo(this,dt,Math.cos(ka)*5.3,Math.sin(ka)*5.3); this.c.g.position.y+=Math.abs(Math.sin(ka*9))*.18; return 'run'; }});
})();/* ================= A football that rolls around the island, and Tico who plays with it ================= */
var BALL=null;
(function(){
  var tex=texture(256,128,function(c,W,H){ c.fillStyle='#ffffff'; c.fillRect(0,0,W,H); c.fillStyle='#1f2340'; for(var r=0;r<4;r++) for(var k=0;k<6;k++){ var x=k*W/6+(r%2?W/12:0)+10, y=r*H/4+16; c.beginPath(); for(var q=0;q<5;q++){ var a=q/5*Math.PI*2-Math.PI/2; c.lineTo(x+Math.cos(a)*11,y+Math.sin(a)*11*.9); } c.closePath(); c.fill(); } });
  var bm=new THREE.Mesh(new THREE.IcosahedronGeometry(.24,2),new THREE.MeshPhongMaterial({map:tex,flatShading:true,shininess:40})); scene.add(bm);
  var sh=new THREE.Mesh(new THREE.CircleGeometry(.26,14),new THREE.MeshBasicMaterial({color:0x1f2340,transparent:true,opacity:.25,depthWrite:false})); sh.rotation.x=-Math.PI/2; scene.add(sh);
  var x=6, z=4; BALL={m:bm,sh:sh,x:x,z:z,y:terrainH(x,z)+.24,vx:0,vz:0,vy:0,r:.24,last:'',kidSaid:0};
})();
function kickBall(dx,dz,pow,lift,who){ var d=Math.hypot(dx,dz)||1; BALL.vx=dx/d*pow; BALL.vz=dz/d*pow; BALL.vy=lift||0; BALL.last=who; if(who==='you'||who==='me'||who==='player') beep(180,120,.06,'square',.04); }
/* places the kid likes to dribble to: spots along the paths and around the plaza, where the grass is short */
function ballTarget(){ for(var i=0;i<20;i++){ var x,z; if(Math.random()<.35){ var a=Math.random()*Math.PI*2, r=6.5+Math.random()*3.5; x=Math.cos(a)*r; z=Math.sin(a)*r; } else { var p=PATHS[Math.floor(Math.random()*PATHS.length)], t=.5+Math.random()*.4; x=p[2]*t; z=p[3]*t; } if(freeAt(x,z,.8)) return [x,z]; } return [0,7]; }
function stepBall(dt){ if(!BALL) return; var B=BALL;
  var fr=Math.exp(-1.05*dt); B.vx*=fr; B.vz*=fr; B.x+=B.vx*dt; B.z+=B.vz*dt;
  var gy=terrainH(B.x,B.z)+B.r; B.vy-=14*dt; B.y+=B.vy*dt; if(B.y<gy){ B.y=gy; B.vy=Math.abs(B.vy)>1.2?-B.vy*.45:0; }
  var r=Math.hypot(B.x,B.z), ang=Math.atan2(B.z,B.x), lim=shoreR(ang)-2; if(r>lim){ var nx=B.x/r, nz=B.z/r, vn=B.vx*nx+B.vz*nz; B.x=nx*lim; B.z=nz*lim; if(vn>0){ B.vx-=1.7*vn*nx; B.vz-=1.7*vn*nz; } }
  for(var i=0;i<SOL.length;i++){ var s=SOL[i]; if(!s.block||s.top<B.y-B.r+.05) continue;
    if(s.t==='c'){ var ex=B.x-s.x, ez=B.z-s.z, d=Math.hypot(ex,ez), mn=s.r+B.r; if(d<mn&&d>1e-4){ var nx2=ex/d, nz2=ez/d, v2=B.vx*nx2+B.vz*nz2; B.x=s.x+nx2*mn; B.z=s.z+nz2*mn; if(v2<0){ B.vx-=1.6*v2*nx2; B.vz-=1.6*v2*nz2; } } }
    else { var dx=B.x-s.x, dz=B.z-s.z, ox=s.hw+B.r-Math.abs(dx), oz=s.hd+B.r-Math.abs(dz); if(ox>0&&oz>0){ if(ox<oz){ B.x+=Math.sign(dx)*ox; B.vx=-B.vx*.6; } else { B.z+=Math.sign(dz)*oz; B.vz=-B.vz*.6; } } } }
  var pd=Math.hypot(B.x-P.x,B.z-P.z); if(pd<PR+B.r+.12&&Math.abs(P.y-(B.y-B.r))<1){ var sp=Math.hypot(P.vx,P.vz), kx=B.x-P.x, kz=B.z-P.z; if(sp>.5){ kx=kx*.4+P.vx/sp*.6; kz=kz*.4+P.vz/sp*.6; } kickBall(kx,kz,Math.max(3.2,sp*1.35),sp>7?3.2:.8,'you'); B.x=P.x+(B.x-P.x)/(pd||1)*(PR+B.r+.14); B.z=P.z+(B.z-P.z)/(pd||1)*(PR+B.r+.14); }
  var v=Math.hypot(B.vx,B.vz); if(v>.01){ var ax=new THREE.Vector3(B.vz,0,-B.vx).normalize(); B.m.rotateOnWorldAxis(ax,v*dt/B.r); }
  B.m.position.set(B.x,B.y,B.z); B.sh.position.set(B.x,terrainH(B.x,B.z)+.03,B.z); }
(function(){ var K={tx:0,tz:7,cool:0};
  var T0=ballTarget(); K.tx=T0[0]; K.tz=T0[1];
  var tico=addNPC({name:'Tico ⚽',look:{s:2,hc:0,hs:1,sh:0,pa:5,hat:0,gl:0},scale:.55,p:new THREE.Vector3(4.5,terrainH(4.5,4),4),turn:Math.PI,speed:3.6,h:1.6,line:sayLine('Hi {n}! Walk into the ball to pass it to me ⚽'),
    move:function(dt){ var g=this.c.g, B=BALL; if(!B) return 'idle'; K.cool-=dt;
      if(B.last==='you'&&Math.hypot(B.vx,B.vz)>2&&performance.now()/1000-B.kidSaid>7){ B.kidSaid=performance.now()/1000; showBubble(this.bub,'Nice pass, '+save.name+'! ⚽'); }
      if(Math.hypot(K.tx-B.x,K.tz-B.z)<1.8){ var t=ballTarget(); K.tx=t[0]; K.tz=t[1]; }
      var dx=K.tx-B.x, dz=K.tz-B.z, dl=Math.hypot(dx,dz)||1, bx=B.x-dx/dl*.42, bz=B.z-dz/dl*.42;
      var d=Math.hypot(bx-g.position.x,bz-g.position.z), bd=Math.hypot(B.x-g.position.x,B.z-g.position.z);
      if(bd<.6&&K.cool<=0&&Math.hypot(B.vx,B.vz)<2.2){ var pow=Math.min(5.5,2.2+dl*.45); kickBall(dx,dz+(Math.random()-.5)*.6,pow,Math.random()<.15?2.6:.4,'Tico'); K.cool=.7; return 'run'; }
      if(d<.12) return 'idle';
      var k=Math.min(1,this.speed*dt/d); g.position.x+=(bx-g.position.x)*k; g.position.z+=(bz-g.position.z)*k; g.position.y=terrainH(g.position.x,g.position.z);
      var want=Math.atan2(bx-g.position.x,bz-g.position.z), dr=want-g.rotation.y; while(dr>Math.PI) dr-=Math.PI*2; while(dr<-Math.PI) dr+=Math.PI*2; g.rotation.y+=dr*Math.min(1,dt*8);
      return d>1.2?'run':'walk'; }});
  tico.alwaysMove=true;
})();
/* more villagers at every place: customers, passengers, a car park attendant, a hiker, a lighthouse keeper */
function giveProp(c,kind){ var h=new THREE.Group(); h.position.set(0,-.72,.08); c.p.aR.add(h);
  if(kind==='cone'){ var cn=mesh(new THREE.ConeGeometry(.09,.24,8),'#e0a95c',0,.02,0,h); cn.rotation.x=Math.PI; mesh(new THREE.SphereGeometry(.1,8,6),['#ff9ec8','#fff2c0','#8b5a3c','#9fe0a0','#c9a0ff'][Math.floor(Math.random()*5)],0,.17,0,h); }
  else if(kind==='cup'){ mesh(new THREE.CylinderGeometry(.08,.065,.16,10),'#ffffff',0,.06,0,h); mesh(new THREE.CylinderGeometry(.076,.076,.01,10),'#7a4a2b',0,.145,0,h); }
  else if(kind==='chai'){ mesh(new THREE.CylinderGeometry(.075,.055,.14,10),'#c8643c',0,.05,0,h); mesh(new THREE.CylinderGeometry(.072,.072,.01,10),'#e3a86b',0,.122,0,h); }
  else if(kind==='phone'){ mesh(new THREE.BoxGeometry(.1,.17,.025),'#1f2340',0,.02,.05,h); }
  else if(kind==='camera'){ mesh(new THREE.BoxGeometry(.22,.13,.1),'#1f2340',-.08,.05,.08,h); mesh(new THREE.CylinderGeometry(.045,.045,.08,8),'#5f6480',-.08,.05,.16,h).rotation.x=Math.PI/2; }
  else if(kind==='snack'){ mesh(new THREE.TorusGeometry(.07,.025,5,10),'#c98b4f',0,.05,0,h); }
  else if(kind==='bread'){ mesh(new THREE.BoxGeometry(.12,.07,.16),'#f2c178',0,.03,0,h); }
}
(function moreVillagers(){
  function L(s,hc,hs,sh,pa,hat,gl){ return {s:s,hc:hc,hs:hs,sh:sh,pa:pa,hat:hat,gl:gl}; }
  function at(o){ var n=addNPC(o); if(o.prop) giveProp(n.c,o.prop); n.c.ph=Math.random()*9; return n; }
  function stool(t,side){ var p=worldOf(t,side*.85,0,0), c=worldOf(t,0,0,0); p.y=terrainH(p.x,p.z)+.33; return {p:p,ry:Math.atan2(c.x-p.x,c.z-p.z)}; }
  /* ice cream cart: two at the tables, one in line */
  var it=SPOTS.icT; if(it){ var a=stool(it[0],1), b=stool(it[1],-1);
    at({name:'Lena',look:L(1,3,2,4,3,0,0),p:a.p,ry:a.ry,pose:'siteat',prop:'cone',turn:0,h:1.85,line:sayLine('Every flavor here is one of Dylan\'s projects 🍦')});
    at({name:'Max',look:L(4,0,0,1,0,1,0),p:b.p,ry:b.ry,pose:'siteat',prop:'cone',turn:0,h:1.85,line:sayLine('Best ice cream on the island 🍨')}); }
  if(SPOTS.icQ) at({name:'Omar',look:L(3,0,1,3,1,0,1),p:SPOTS.icQ.p,ry:SPOTS.icQ.ry,pose:'look',turn:1,line:sayLine('Waiting for my scoop 🍦')});
  /* coffee & chai cart */
  var ct=SPOTS.cfT; if(ct){ var c1=stool(ct[0],1), c2=stool(ct[1],-1);
    at({name:'Priya',look:L(2,0,2,5,4,0,0),p:c1.p,ry:c1.ry,pose:'sitsip',prop:'chai',turn:0,h:1.85,line:sayLine('The chai here is so good 🫖')});
    at({name:'Ben',look:L(0,1,0,6,1,0,1),p:c2.p,ry:c2.ry,pose:'sitsip',prop:'cup',turn:0,h:1.85,line:sayLine('Order a coffee or chai chat to reach Dylan ☕')}); }
  if(SPOTS.cfQ) at({name:'Mei',look:L(1,0,3,7,0,2,0),p:SPOTS.cfQ.p,ry:SPOTS.cfQ.ry,pose:'look',turn:1,line:sayLine('One chai, please! 🫖')});
  /* bus stop */
  var bs=SPOTS.bench; if(bs){ bs.forEach(function(q,i){ at({name:['Hana','Arjun'][i],look:[L(1,7,2,1,4,0,0),L(3,0,0,4,0,1,0)][i],p:q.p,ry:q.ry,pose:i?'sit':'sitsip',prop:i?null:'cup',turn:0,h:1.85,line:sayLine(['Waiting for Route D 🚌','Each poster here is a degree or cert 🎓'][i])}); }); }
  if(SPOTS.busStand) at({name:'Zoe',look:L(2,6,3,5,3,0,0),p:SPOTS.busStand.p,ry:SPOTS.busStand.ry,pose:'phone',prop:'phone',turn:.8,line:sayLine('Reading the route board for certs 📱')});
  /* car park */
  if(SPOTS.attendant) at({name:'Gus · Attendant',look:L(4,4,0,4,0,1,1),p:SPOTS.attendant.p,ry:SPOTS.attendant.ry,turn:1,block:true,line:sayLine('Welcome! Your tickets show where Dylan worked 🎫')});
  if(SPOTS.carLean) at({name:'Nia',look:L(0,2,2,2,1,0,0),p:SPOTS.carLean.p,ry:SPOTS.carLean.ry,pose:'phone',prop:'phone',turn:.8,line:sayLine('Nice cars. Check the parking tickets 🚗')});
  /* dock */
  if(SPOTS.dockSit) at({name:'Mo',look:L(5,0,0,3,0,3,0),p:SPOTS.dockSit.p,ry:SPOTS.dockSit.ry,pose:'sitfish',turn:0,h:1.85,line:sayLine('The fish jump near the end of the dock 🐟')});
  /* lookout tower top */
  var hd=Math.hypot(HILL.x,HILL.z); at({name:'Ivy · Hiker',look:L(1,2,3,3,2,2,0),p:new THREE.Vector3(HILL.x-.8,towerTop+.02,HILL.z+1.5),ry:Math.atan2(HILL.x/hd,HILL.z/hd),pose:'photo',prop:'camera',turn:.5,line:sayLine('Great view from up here! 📸')});
  /* pond bench */
  if(SPOTS.pondBench) at({name:'Grandpa Joe',look:L(1,4,0,1,2,3,1),p:SPOTS.pondBench.p,ry:SPOTS.pondBench.ry,pose:'sitfeed',prop:'bread',turn:0,h:1.85,line:sayLine('The ducks love bread crumbs 🦆')});
  /* lighthouse keeper */
  var lh=LAY.lighthouse, ld=Math.hypot(lh[0],lh[1]), kx=lh[0]-lh[0]/ld*3.6, kz=lh[1]-lh[1]/ld*3.6; at({name:'Captain Rae',look:L(3,4,0,7,0,1,0),p:new THREE.Vector3(kx,terrainH(kx,kz),kz),ry:Math.atan2(-lh[0],-lh[1]),pose:'look',turn:1,block:true,line:sayLine('Welcome to the lighthouse ⛵')});
  /* plaza benches */
  var py=terrainH(0,0); [[-114,'Ana',L(5,0,2,0,3,0,0),'cup','What a cozy island ☕'],[-48,'Raj',L(2,1,0,2,0,0,1),'chai','Chai on a bench is the best 🫖']].forEach(function(q){ var a=q[0]*Math.PI/180, x=Math.cos(a)*8, z=Math.sin(a)*8; at({name:q[1],look:q[2],p:new THREE.Vector3(x,py+.32,z),ry:face(x,z),pose:'sitsip',prop:q[3],turn:0,h:1.85,line:sayLine(q[4])}); });
  /* snack cart customer */
  if(SPOTS.snackQ) at({name:'Kofi',look:L(5,0,1,0,0,1,0),p:SPOTS.snackQ.p,ry:SPOTS.snackQ.ry,pose:'eat',prop:'snack',turn:1,line:sayLine('These skill snacks are tasty 🥨')});
  /* cottage neighbour on the path */
  var ck=LAY.cottage, nx=ck[0]*.6, nz=ck[1]*.6+1.6; at({name:'Mrs. Kim',look:L(1,4,3,5,2,3,1),p:new THREE.Vector3(nx,terrainH(nx,nz),nz),ry:Math.atan2(-nx,-nz),pose:'sip',prop:'chai',turn:1.2,line:sayLine('Good to see you, {n}! 🌷')});
})();
/* ================= ANIMALS: cats, dogs, bunnies, a kangaroo with a joey, a hen with chicks ================= */
var ANIMALS=[];
function freeAt(x,z,cl){ var r=Math.hypot(x,z); if(r>islandR(Math.atan2(z,x))-3.5||terrainH(x,z)<.15) return false;
  if(Math.hypot(x-LAY.pond[0],z-LAY.pond[1])<4.1) return false;
  for(var i=0;i<SOL.length;i++){ var s=SOL[i]; if(s.t==='c'){ if(Math.hypot(x-s.x,z-s.z)<s.r+cl) return false; } else if(Math.abs(x-s.x)<s.hw+cl&&Math.abs(z-s.z)<s.hd+cl) return false; } return true; }
function clearLine(x0,z0,x1,z1,cl){ for(var k=1;k<=5;k++){ var t=k/5; if(!freeAt(x0+(x1-x0)*t,z0+(z1-z0)*t,cl)) return false; } return true; }
function heartTex(){ return texture(64,64,function(c){ c.fillStyle='#ff4d6d'; c.strokeStyle='#1f2340'; c.lineWidth=4; c.beginPath(); c.moveTo(32,54); c.bezierCurveTo(4,34,8,10,24,12); c.bezierCurveTo(30,12,32,18,32,20); c.bezierCurveTo(32,18,34,12,40,12); c.bezierCurveTo(56,10,60,34,32,54); c.closePath(); c.fill(); c.stroke(); }); }
var HEARTS=[], HT=null;
function hearts(x,y,z,n){ if(!HT) HT=heartTex(); for(var i=0;i<n;i++){ var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:HT,transparent:true,depthWrite:false})); sp.position.set(x+(Math.random()-.5)*.5,y,z+(Math.random()-.5)*.5); sp.scale.set(.32,.32,1); scene.add(sp); HEARTS.push({s:sp,t:-i*.12,vx:(Math.random()-.5)*.4}); } }
function eyes(head,x,y,z,r){ [-x,x].forEach(function(ex){ mesh(new THREE.SphereGeometry(r,8,6),'#1f2340',ex,y,z,head); mesh(new THREE.SphereGeometry(r*.35,6,4),'#ffffff',ex+r*.3,y+r*.35,z+r*.6,head); }); }
function legSet(b,pts,len,r,col){ return pts.map(function(q){ var piv=new THREE.Group(); piv.position.set(q[0],q[1],q[2]); b.add(piv); mesh(new THREE.CylinderGeometry(r,r*.9,len,6),col,0,-len/2,0,piv); mesh(new THREE.SphereGeometry(r*1.2,6,5),col,0,-len,0.02,piv); return piv; }); }
function makeCat(c1,c2){ var g=new THREE.Group(), b=new THREE.Group(); g.add(b);
  var body=mesh(new THREE.SphereGeometry(.2,12,10),c1,0,.3,0,b); body.scale.set(1,.9,1.55);
  mesh(new THREE.SphereGeometry(.12,10,8),c2,0,.29,.2,b).scale.set(1,.9,.7);
  var head=new THREE.Group(); head.position.set(0,.5,.28); b.add(head);
  mesh(new THREE.SphereGeometry(.16,12,10),c1,0,0,0,head).scale.set(1.08,.95,1);
  mesh(new THREE.SphereGeometry(.07,8,6),c2,0,-.05,.12,head).scale.set(1.3,.8,.8);
  mesh(new THREE.SphereGeometry(.025,6,4),'#ff8fab',0,-.01,.16,head);
  [-.09,.09].forEach(function(x){ var e=mesh(new THREE.ConeGeometry(.065,.13,4),c1,x,.15,-.01,head); e.rotation.set(0,Math.PI/4,x>0?-.3:.3); var ei=mesh(new THREE.ConeGeometry(.035,.08,4),'#ffb3c7',x,.14,.02,head); ei.rotation.set(0,Math.PI/4,x>0?-.3:.3); });
  eyes(head,.06,.03,.13,.028);
  [-1,1].forEach(function(sd){ for(var w=0;w<2;w++){ var wh=mesh(new THREE.BoxGeometry(.13,.006,.006),'#ffffff',sd*.11,-.04+w*.025,.13,head); wh.rotation.z=sd*(w?-.12:.12); } });
  var legs=legSet(b,[[-.09,.2,.17],[.09,.2,.17],[-.09,.2,-.17],[.09,.2,-.17]],.17,.04,c1);
  var tail=new THREE.Group(); tail.position.set(0,.36,-.3); b.add(tail);
  [0,1,2,3].forEach(function(k){ mesh(new THREE.SphereGeometry(.045-k*.004,6,5),k===3?c2:c1,0,k*.07,-k*.035,tail); });
  return {g:g,b:b,head:head,legs:legs,tail:tail};
}
function makeDog(c1,c2){ var g=new THREE.Group(), b=new THREE.Group(); g.add(b);
  var body=mesh(new THREE.SphereGeometry(.24,12,10),c1,0,.42,0,b); body.scale.set(1,.88,1.6);
  mesh(new THREE.SphereGeometry(.15,10,8),c2,0,.4,.24,b).scale.set(1,.9,.7);
  mesh(new THREE.TorusGeometry(.13,.03,6,14),'#ff4d6d',0,.58,.3,b).rotation.x=Math.PI/2.4;
  mesh(new THREE.SphereGeometry(.04,6,5),'#ffd23f',0,.5,.42,b);
  var head=new THREE.Group(); head.position.set(0,.68,.36); b.add(head);
  mesh(new THREE.SphereGeometry(.18,12,10),c1,0,0,0,head);
  mesh(new THREE.BoxGeometry(.17,.12,.17),c2,0,-.05,.15,head);
  mesh(new THREE.SphereGeometry(.045,8,6),'#1f2340',0,-.01,.24,head);
  var tongue=mesh(new THREE.BoxGeometry(.05,.012,.07),'#ff8fab',0,-.11,.2,head); tongue.rotation.x=.5;
  var ears=[-1,1].map(function(sd){ var ep=new THREE.Group(); ep.position.set(sd*.15,.09,0); head.add(ep); var e=mesh(new THREE.BoxGeometry(.06,.2,.12),c2===c1?'#8a5a35':c2,0,-.09,0,ep); return ep; });
  eyes(head,.075,.05,.14,.03);
  var legs=legSet(b,[[-.11,.3,.2],[.11,.3,.2],[-.11,.3,-.2],[.11,.3,-.2]],.26,.05,c1);
  var tail=new THREE.Group(); tail.position.set(0,.5,-.36); b.add(tail); var tl=mesh(new THREE.CylinderGeometry(.035,.025,.26,6),c1,0,.11,-.05,tail); tl.rotation.x=-.5;
  return {g:g,b:b,head:head,legs:legs,tail:tail,ears:ears,tongue:tongue};
}
function makeBunny(c1){ var g=new THREE.Group(), b=new THREE.Group(); g.add(b);
  var body=mesh(new THREE.SphereGeometry(.15,10,8),c1,0,.15,0,b); body.scale.set(1,.95,1.2);
  mesh(new THREE.SphereGeometry(.06,8,6),'#ffffff',0,.18,-.18,b);
  var head=new THREE.Group(); head.position.set(0,.29,.12); b.add(head);
  mesh(new THREE.SphereGeometry(.105,10,8),c1,0,0,0,head);
  var ears=[-1,1].map(function(sd){ var ep=new THREE.Group(); ep.position.set(sd*.045,.08,-.02); head.add(ep); mesh(new THREE.BoxGeometry(.05,.2,.03),c1,0,.1,0,ep); mesh(new THREE.BoxGeometry(.028,.15,.01),'#ffb3c7',0,.1,.017,ep); ep.rotation.z=sd*-.15; return ep; });
  eyes(head,.05,.02,.08,.02); var nose=mesh(new THREE.SphereGeometry(.018,6,4),'#ff8fab',0,-.01,.1,head);
  [[-.07,.03,.1],[.07,.03,.1]].forEach(function(q){ mesh(new THREE.SphereGeometry(.035,6,5),c1,q[0],q[1],q[2],b); });
  [[-.08,.04,-.08],[.08,.04,-.08]].forEach(function(q){ mesh(new THREE.SphereGeometry(.05,6,5),c1,q[0],q[1],q[2],b).scale.set(.8,.6,1.4); });
  return {g:g,b:b,head:head,ears:ears,nose:nose};
}
function makeKangaroo(){ var C='#c98b54', BL='#f2d2a9', g=new THREE.Group(), b=new THREE.Group(); g.add(b);
  var tilt=new THREE.Group(); tilt.position.y=.62; b.add(tilt);
  var body=mesh(new THREE.SphereGeometry(.34,14,12),C,0,.18,0,tilt); body.scale.set(.85,1.25,.85);
  mesh(new THREE.SphereGeometry(.24,12,10),BL,0,.08,.17,tilt).scale.set(.9,1.2,.6);
  var pouch=mesh(new THREE.SphereGeometry(.17,10,8,0,Math.PI*2,Math.PI*.45,Math.PI*.55),BL,0,-.05,.25,tilt); pouch.scale.set(1,.9,.7);
  var joey=new THREE.Group(); joey.position.set(0,.08,.3); tilt.add(joey);
  mesh(new THREE.SphereGeometry(.08,10,8),C,0,0,0,joey); mesh(new THREE.ConeGeometry(.035,.08,6),BL,0,-.015,.08,joey).rotation.x=Math.PI/2; eyes(joey,.032,.02,.06,.014);
  [-1,1].forEach(function(sd){ var e=mesh(new THREE.ConeGeometry(.025,.09,4),C,sd*.04,.09,-.01,joey); e.rotation.z=sd*-.3; });
  var head=new THREE.Group(); head.position.set(0,.68,.08); tilt.add(head);
  mesh(new THREE.SphereGeometry(.15,12,10),C,0,0,0,head).scale.set(.95,1,1.05);
  var sn=mesh(new THREE.ConeGeometry(.08,.2,8),BL,0,-.04,.17,head); sn.rotation.x=Math.PI/2; mesh(new THREE.SphereGeometry(.03,6,5),'#1f2340',0,-.03,.27,head);
  var ears=[-1,1].map(function(sd){ var ep=new THREE.Group(); ep.position.set(sd*.07,.12,-.02); head.add(ep); var e=mesh(new THREE.ConeGeometry(.05,.22,5),C,0,.1,0,ep); mesh(new THREE.ConeGeometry(.028,.15,5),'#ffb3c7',0,.09,.018,ep); ep.rotation.z=sd*-.25; return ep; });
  eyes(head,.06,.04,.12,.025);
  var arms=[-1,1].map(function(sd){ var ap=new THREE.Group(); ap.position.set(sd*.2,.36,.15); tilt.add(ap); mesh(new THREE.CylinderGeometry(.035,.03,.25,6),C,0,-.11,.04,ap).rotation.x=-.5; return ap; });
  [-1,1].forEach(function(sd){ mesh(new THREE.SphereGeometry(.17,10,8),C,sd*.2,.34,-.04,b).scale.set(.7,1,1.25); mesh(new THREE.BoxGeometry(.11,.07,.42),C,sd*.16,.035,.1,b); });
  var tail=new THREE.Group(); tail.position.set(0,.4,-.22); b.add(tail); var tc=mesh(new THREE.ConeGeometry(.11,.95,8),C,0,0,-.45,tail); tc.rotation.x=-Math.PI/2+.25;
  return {g:g,b:b,tilt:tilt,head:head,ears:ears,arms:arms,tail:tail,joey:joey};
}
function makeHen(){ var g=new THREE.Group(), b=new THREE.Group(); g.add(b);
  mesh(new THREE.SphereGeometry(.2,10,8),'#ffffff',0,.3,0,b).scale.set(.9,.9,1.2);
  var tf=mesh(new THREE.ConeGeometry(.12,.22,6),'#ffffff',0,.44,-.18,b); tf.rotation.x=-.7;
  var head=new THREE.Group(); head.position.set(0,.5,.17); b.add(head);
  mesh(new THREE.SphereGeometry(.1,10,8),'#ffffff',0,0,0,head); mesh(new THREE.BoxGeometry(.03,.08,.1),'#ff3b30',0,.1,0,head); mesh(new THREE.SphereGeometry(.03,6,5),'#ff3b30',0,-.08,.06,head);
  var bk=mesh(new THREE.ConeGeometry(.03,.08,5),'#ffb000',0,-.01,.11,head); bk.rotation.x=Math.PI/2; eyes(head,.055,.02,.07,.018);
  legSet(b,[[-.06,.14,0],[.06,.14,0]],.14,.018,'#ffb000');
  return {g:g,b:b,head:head};
}
function makeChick(){ var g=new THREE.Group(), b=new THREE.Group(); g.add(b);
  mesh(new THREE.SphereGeometry(.08,8,6),'#ffe14d',0,.09,0,b); var head=new THREE.Group(); head.position.set(0,.18,.03); b.add(head);
  mesh(new THREE.SphereGeometry(.055,8,6),'#ffe14d',0,0,0,head); var bk=mesh(new THREE.ConeGeometry(.018,.04,4),'#ff9a3d',0,-.005,.06,head); bk.rotation.x=Math.PI/2; eyes(head,.026,.012,.04,.011);
  return {g:g,b:b,head:head};
}
(function spawnAnimals(){
  function add(kind,model,name,home,range,o){ o=o||{}; var a={kind:kind,m:model,name:name,home:home,range:range,x:home[0],z:home[1],tx:home[0],tz:home[1],wait:1+Math.random()*3,ry:Math.random()*6,hop:0,state:'idle',ph:Math.random()*9,speed:o.speed||1,tagH:o.tagH||1,pet:0,sit:0};
    a.m.g.position.set(a.x,terrainH(a.x,a.z),a.z); scene.add(a.m.g); a.tag=makeTag('pet',name);
    a.it=inter(a.x,a.z,1.7,'Pet '+name,function(){ petAnimal(a); },null,'pet'); ANIMALS.push(a); return a; }
  var cw=worldOf; void cw;
  var ck=LAY.cottage, dcx=ck[0]*.72, dcz=ck[1]*.72;
  add('cat',makeCat('#ff9a3d','#fff1d6'),'Mochi 🐱',[dcx,dcz],3,{speed:.7,tagH:.95});
  add('cat',makeCat('#2b2f3a','#ffffff'),'Luna 🐱',[LAY.contact[0]+2.5,LAY.contact[1]-3.2],3,{speed:.7,tagH:.95});
  add('cat',makeCat('#9aa3b5','#ffffff'),'Pepper 🐱',[-8.6,3.4],2.4,{speed:.7,tagH:.95});
  var biscuit=add('dog',makeDog('#e0a95c','#fff1d6'),'Biscuit 🐶',[3.5,12.2],4,{speed:2.6,tagH:1.2}); biscuit.follow=true;
  add('dog',makeDog('#7a5232','#ffffff'),'Coco 🐶',[LAY.dock[0]-2.6,LAY.dock[1]-4],3.5,{speed:2.2,tagH:1.2});
  [['#ffffff',[18,3.5]],['#c98b54',[9,19.5]],['#d8d2c8',[-14,-4]],['#ffffff',[-6,-15]],['#8a6a50',[26,-1]],['#f2d2a9',[-14,20]]].forEach(function(q,i){ add('bunny',makeBunny(q[0]),['Bun 🐰','Clover 🐰','Pip Pip 🐰','Snowy 🐰','Hazel 🐰','Daisy 🐰'][i],q[1],3.2,{speed:1.6,tagH:.75}); });
  var hd=Math.hypot(HILL.x,HILL.z); var roo=add('roo',makeKangaroo(),'Roo & Joey 🦘',[HILL.x+HILL.x/hd*-6.4,HILL.z+HILL.z/hd*-6.4],5,{speed:2.4,tagH:2}); roo.ring=6.6; roo.ang=Math.atan2(-HILL.z,-HILL.x);
  var hen=add('hen',makeHen(),'Henny 🐔',[ck[0]+4.6,ck[1]-5.6],2.6,{speed:.8,tagH:.95});
  for(var c=0;c<3;c++){ var ch=add('chick',makeChick(),'Chick 🐥',[hen.x-.4*(c+1),hen.z],0,{speed:1.4,tagH:.5}); ch.lead=c?ANIMALS[ANIMALS.length-2]:hen; ch.it.label='Pet the chick'; }
})();
function petAnimal(a){ a.pet=1.6; a.wait=Math.max(a.wait,1.6); a.tx=a.x; a.tz=a.z; var p=a.m.g.position; hearts(p.x,p.y+a.tagH*.8,p.z,a.kind==='roo'?5:3);
  var snd={cat:[880,1240],dog:[420,760],bunny:[1400,1800],roo:[300,520],hen:[900,700],chick:[1800,2200]}[a.kind]; beep(snd[0],snd[1],.14,'triangle',.05); setTimeout(function(){ beep(snd[1],snd[0],.12,'triangle',.04); },150);
  var lines={cat:'purrs happily',dog:'wags a lot',bunny:'wiggles its nose',roo:'does a happy hop. Joey waves',hen:'clucks',chick:'cheeps'}; toast('💕 <b>'+esc(a.name.replace(/ \S+$/,''))+'</b> '+lines[a.kind]+'!',2000); }
function pickTarget(a){ for(var i=0;i<14;i++){ var ang=Math.random()*Math.PI*2, d=(a.range>0?.8+Math.random()*a.range:0), x=a.home[0]+Math.cos(ang)*d, z=a.home[1]+Math.sin(ang)*d; if(freeAt(x,z,.35)&&clearLine(a.x,a.z,x,z,.3)){ a.tx=x; a.tz=z; return true; } } return false; }
/* fish swimming at the fishing spot (backs and fins above the water), jumpers, and koi in the pond */
var FISHES=[];
function makeFish(c1,c2,s){ var g=new THREE.Group();
  var b=mesh(new THREE.SphereGeometry(.2,10,8),c1,0,0,0,g); b.scale.set(.75,.7,1.6);
  mesh(new THREE.SphereGeometry(.12,8,6),c2,0,-.04,.08,g).scale.set(.9,.7,1.6);
  var tail=new THREE.Group(); tail.position.set(0,0,-.3); g.add(tail); var tf=mesh(new THREE.ConeGeometry(.15,.22,4),c2,0,0,-.08,tail); tf.rotation.x=-Math.PI/2; tf.scale.set(.25,1,1);
  var df=mesh(new THREE.ConeGeometry(.09,.2,4),c2,0,.15,-.02,g); df.scale.set(.25,1,1.4);
  eyes(g,.09,.04,.22,.03); g.scale.setScalar(s||1); scene.add(g); return {g:g,tail:tail};
}
(function(){
  var cx=LAY.dock[0], cz=LAY.dock[1]+17.5;
  [['#ff7a2f','#fff1d6'],['#ffd23f','#ff9a3d'],['#38c6ff','#ffffff'],['#ff7ab6','#ffffff'],['#7dd33f','#fff1d6'],['#ffb000','#ff3b30'],['#8b6cff','#fff1d6']].forEach(function(c,i){
    var f=makeFish(c[0],c[1],1.5+(i%3)*.2); FISHES.push({f:f,kind:'sea',cx:cx+(i%2?1.4:-1.4),cz:cz+(i%3-1)*1.6,r:1.8+(i%4)*.9,a:i*.9,s:(.35+(i%3)*.12)*(i%2?1:-1),jump:-1,next:3+i*2.3}); });
  var px=LAY.pond[0], pz=LAY.pond[1], py=terrainH(px,pz)+.1;
  [['#ff7a2f','#ffffff'],['#ffffff','#ff3b30'],['#ffd23f','#ffffff']].forEach(function(c,i){ var f=makeFish(c[0],c[1],.8); FISHES.push({f:f,kind:'pond',cx:px,cz:pz,r:1+i*.55,a:i*2,s:(.45-i*.08)*(i%2?-1:1),y:py}); });
})();
function stepSeaFish(dt,T){ FISHES.forEach(function(F,i){ var g=F.f.g; F.a+=dt*F.s; var x=F.cx+Math.cos(F.a)*F.r, z=F.cz+Math.sin(F.a)*F.r, dir=F.s>0?1:-1;
  var ry=Math.atan2(-Math.sin(F.a)*dir,Math.cos(F.a)*dir); F.f.tail.rotation.y=Math.sin(T*9+i)*.5;
  if(F.kind==='pond'){ g.position.set(x,F.y+Math.sin(T*2+i)*.01,z); g.rotation.set(0,ry,0); return; }
  var wy=SEA_Y+waveH(x,z,T);
  if(F.jump<0){ F.next-=dt; if(F.next<=0){ F.jump=0; splash(x,z); } g.position.set(x,wy-.05+Math.sin(T*2+i)*.04,z); g.rotation.set(Math.sin(T*1.7+i)*.08,ry,Math.sin(T*2.3+i)*.1); }
  else { F.jump+=dt/.9; var h=Math.sin(F.jump*Math.PI)*1.6; g.position.set(x,wy-.05+h,z); g.rotation.set(-Math.cos(F.jump*Math.PI)*.9,ry,0);
    if(F.jump>=1){ F.jump=-1; F.next=3+Math.random()*5; splash(x,z); splash(x+.2,z-.1); } } }); }
function stepAnimals(dt,T){
  for(var i=HEARTS.length-1;i>=0;i--){ var h=HEARTS[i]; h.t+=dt; if(h.t<0){ h.s.visible=false; continue; } h.s.visible=true; h.s.position.y+=dt*.9; h.s.position.x+=h.vx*dt; h.s.material.opacity=Math.max(0,1-h.t/1.3); var sc=.25+Math.min(.12,h.t*.5); h.s.scale.set(sc,sc,1); if(h.t>1.3){ scene.remove(h.s); h.s.material.dispose(); HEARTS.splice(i,1); } }
  ANIMALS.forEach(function(a){ var m=a.m, g=m.g, dP=Math.hypot(P.x-a.x,P.z-a.z), moving=false, spd=a.speed;
    a.pet=Math.max(0,a.pet-dt);
    if(a.kind==='chick'){ var L=a.lead, bx=L.x-Math.sin(L.ry)*.45, bz=L.z-Math.cos(L.ry)*.45, dl=Math.hypot(bx-a.x,bz-a.z); if(dl>.12&&a.pet<=0){ a.tx=bx; a.tz=bz; spd=Math.min(2.4,.8+dl*1.6); } else { a.tx=a.x; a.tz=a.z; } }
    else if(a.kind==='roo'){ if(a.pet<=0){ a.wait-=dt; if(a.wait<=0&&Math.hypot(a.tx-a.x,a.tz-a.z)<.2){ a.ang+=(.7+Math.random()*.9)*(Math.random()<.8?1:-1); a.tx=HILL.x+Math.cos(a.ang)*a.ring; a.tz=HILL.z+Math.sin(a.ang)*a.ring; a.wait=1.2+Math.random()*2.5; } } }
    else if(a.follow&&dP<9&&Math.hypot(P.x-a.home[0],P.z-a.home[1])<15&&a.pet<=0){ var off=Math.atan2(a.x-P.x,a.z-P.z); if(dP>1.9){ a.tx=P.x+Math.sin(off)*1.4; a.tz=P.z+Math.cos(off)*1.4; spd=Math.min(5.5,a.speed+dP*.35); } else { a.tx=a.x; a.tz=a.z; } a.wait=.5; }
    else if(a.kind==='bunny'&&dP<2.6&&a.pet<=0&&!a.flee){ var fa=Math.atan2(a.z-P.z,a.x-P.x); for(var k=0;k<6;k++){ var fx=a.x+Math.cos(fa+(k-2.5)*.4)*2.2, fz=a.z+Math.sin(fa+(k-2.5)*.4)*2.2; if(freeAt(fx,fz,.3)){ a.tx=fx; a.tz=fz; a.flee=1; break; } } }
    else { var dd=Math.hypot(a.tx-a.x,a.tz-a.z); if(dd<.12){ a.flee=0; a.wait-=dt; if(a.wait<=0){ if(pickTarget(a)) a.wait=a.kind==='cat'?4+Math.random()*6:a.kind==='bunny'?1.2+Math.random()*2.5:2+Math.random()*4; else a.wait=1; } } }
    var dx=a.tx-a.x, dz=a.tz-a.z, d=Math.hypot(dx,dz);
    if(d>.08&&a.pet<=0){ moving=true; if(a.kind==='bunny'||a.kind==='roo'){ a.hop+=dt*(a.kind==='roo'?1.9:3.2); var air=(a.hop%1); spd*= (air<.75?1.25:.05); } var k=Math.min(1,spd*dt/d); a.x+=dx*k; a.z+=dz*k; var want=Math.atan2(dx,dz), dr=want-a.ry; while(dr>Math.PI) dr-=Math.PI*2; while(dr<-Math.PI) dr+=Math.PI*2; a.ry+=dr*Math.min(1,dt*7); }
    else if(dP<4&&a.kind!=='chick'){ var wp=Math.atan2(P.x-a.x,P.z-a.z), dr2=wp-a.ry; while(dr2>Math.PI) dr2-=Math.PI*2; while(dr2<-Math.PI) dr2+=Math.PI*2; a.ry+=dr2*Math.min(1,dt*2.5); }
    var gy=terrainH(a.x,a.z), lift=0, t=T*1+a.ph;
    if(a.kind==='cat'||a.kind==='dog'){ var sw=moving?Math.sin(T*(a.kind==='dog'?14:9)+a.ph):0, amp=a.kind==='dog'?.7:.5;
      m.legs[0].rotation.x=sw*amp; m.legs[3].rotation.x=sw*amp; m.legs[1].rotation.x=-sw*amp; m.legs[2].rotation.x=-sw*amp;
      var sitting=!moving&&(a.kind==='cat'?(Math.sin(T*.13+a.ph)>-.2):dP<3);
      a.sit+=((sitting?1:0)-a.sit)*Math.min(1,dt*4); m.b.rotation.x=-a.sit*.45; m.b.position.y=-a.sit*.05; m.legs[2].rotation.x+=a.sit*1.1; m.legs[3].rotation.x+=a.sit*1.1; m.legs[0].rotation.x-=a.sit*.45; m.legs[1].rotation.x-=a.sit*.45;
      m.head.rotation.x=a.sit*.4+Math.sin(t*.7)*.08; m.head.rotation.y=Math.sin(t*.5)*.3; m.head.rotation.z=a.pet>0?Math.sin(T*10)*.15:0;
      if(a.kind==='cat'){ m.tail.rotation.z=Math.sin(T*1.6+a.ph)*.5; m.tail.rotation.x=-.2+Math.sin(T*1.1+a.ph)*.15; lift=moving?Math.abs(Math.sin(T*9))*.02:0; }
      else { var wag=a.pet>0||dP<4?22:9; m.tail.rotation.y=Math.sin(T*wag)*.7; m.ears.forEach(function(e,i){ e.rotation.z=(i?1:-1)*(moving?.3+Math.sin(T*14)*.25:.1); }); m.tongue.visible=moving||dP<4; lift=moving?Math.abs(Math.sin(T*14))*.05:0; if(a.pet>0) lift+=Math.abs(Math.sin(T*9))*.25; } }
    else if(a.kind==='bunny'){ var air2=moving?(a.hop%1):1, hp=air2<.75?Math.sin(air2/.75*Math.PI):0; lift=hp*.22; m.b.rotation.x=moving?-.35*Math.cos(air2/.75*Math.PI):0; m.b.scale.set(1,moving&&air2>=.75?.88:1,1);
      m.ears.forEach(function(e,i){ e.rotation.x=moving?-.4*hp:Math.sin(T*2+i+a.ph)*.12; }); m.nose.scale.setScalar(1+Math.max(0,Math.sin(T*16))*.4); m.head.rotation.x=!moving&&Math.sin(T*.8+a.ph)>.5?.5:0; if(a.pet>0) lift=Math.abs(Math.sin(T*10))*.18; }
    else if(a.kind==='roo'){ var air3=moving?(a.hop%1):1, h3=air3<.75?Math.sin(air3/.75*Math.PI):0; lift=h3*.75; m.tilt.rotation.x=moving?.55+h3*.15:.05+Math.sin(T*.8)*.03; m.tail.rotation.x=moving?.2-h3*.35:.05; m.b.scale.set(1,moving&&air3>=.75?.9:1,1);
      m.ears.forEach(function(e,i){ e.rotation.x=Math.sin(T*3+i*2)*.12-(moving?h3*.3:0); }); m.arms.forEach(function(ar,i){ ar.rotation.x=a.pet>0?-1.6+Math.sin(T*12+i)*.3:moving?-.3:Math.sin(T*1.5+i)*.1; });
      m.joey.rotation.y=Math.sin(T*1.3)*.6; m.joey.position.y=.08+(moving?h3*.04:Math.max(0,Math.sin(T*.9))*.05); m.head.rotation.y=moving?0:Math.sin(T*.6)*.4; if(a.pet>0) lift=Math.abs(Math.sin(T*6))*.5; }
    else if(a.kind==='hen'||a.kind==='chick'){ var peck=!moving&&Math.sin(T*(a.kind==='chick'?3:2)+a.ph)>.6; m.head.rotation.x=peck?.9:moving?Math.sin(T*10)*.15:0; lift=moving?Math.abs(Math.sin(T*12))*.03:0; m.b.rotation.z=moving?Math.sin(T*12)*.08:0; }
    g.position.set(a.x,gy+lift,a.z); g.rotation.y=a.ry;
    a.it.x=a.x; a.it.z=a.z; a.it.y=gy; a.dP=dP;
  });
}


/* ================= INPUT ================= */
var keys={}, jumpQ=false, camYaw=0, camPitch=.42, camDist=8.5, dragging=false, lx=0, ly=0, joy={x:0,y:0,on:false};
function uiLocked(){ return !!ovOpen||modalOpen||!!FX.id||siteOpen||osOpen; }
addEventListener('keydown',function(e){
  var tag=(document.activeElement&&document.activeElement.tagName)||'';
  if(e.key==='Escape'){ if(escHadModal){ escHadModal=false; return; } if(siteOpen){ if(sMenuClose()) return; closeSite(); return; } if(osOpen){ OS.hide(); return; } if(INDOOR&&window.__roomUnfocus&&window.__roomUnfocus()) return; if(FX.id){ closeFocus(); return; } if(ovOpen&&ovOpen!=='welcome') closeOv(); $('chatmenu').classList.remove('on'); return; }
  if(tag==='INPUT') { if(e.key==='Enter'&&ovOpen==='welcome') startPlay(); return; }
  if(ovOpen==='fishov'&&(e.code==='KeyE'||e.code==='Space'||e.code==='Enter')){ e.preventDefault(); reel(); return; }
  if(uiLocked()) return;
  keys[e.code]=true;
  if(e.code==='Space'){ e.preventDefault(); if(!e.repeat) jumpQ=true; }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code)>-1) e.preventDefault();
  if(e.repeat) return;
  if(e.code==='KeyE'||e.code==='Enter') doInteract();
  else if(e.code==='Digit1') emote('wave'); else if(e.code==='Digit2') emote('dance'); else if(e.code==='Digit3') emote('sit'); else if(e.code==='Digit4') emote('cheer');
  else if(e.code==='KeyT') toggleChat();
  else if(e.code==='KeyK'){ renderWxOv(); openOv('wxov'); } else if(e.code==='KeyN') toggleDayNight();
  else if(e.code==='KeyM') openMap(); else if(e.code==='KeyQ') openQuests(); else if(e.code==='KeyC') openWardrobe(); else if(e.code==='KeyH') openOv('helpov'); else if(e.code==='KeyV') openSite();
});
addEventListener('keydown',function(e){ if(e.key==='Escape') escHadModal=modalOpen; },true);
addEventListener('keyup',function(e){ keys[e.code]=false; });
addEventListener('blur',function(){ keys={}; });
var cv=$('world');
cv.addEventListener('pointerdown',function(e){ if(e.pointerType==='touch'&&e.clientX<innerWidth*.35&&e.clientY>innerHeight*.55) return; dragging=true; lx=e.clientX; ly=e.clientY; cv.classList.add('drag'); try{cv.setPointerCapture(e.pointerId);}catch(_){} $('chatmenu').classList.remove('on'); });
cv.addEventListener('pointermove',function(e){ if(!dragging) return; camYaw-=(e.clientX-lx)*.006; camPitch=Math.max(.08,Math.min(1.25,camPitch+(e.clientY-ly)*.004)); lx=e.clientX; ly=e.clientY; });
function endDrag(){ dragging=false; cv.classList.remove('drag'); }
cv.addEventListener('pointerup',endDrag); cv.addEventListener('pointercancel',endDrag);
var canLock=!!cv.requestPointerLock&&!matchMedia('(pointer:coarse)').matches;
cv.addEventListener('click',function(){ if(!canLock||uiLocked()||document.pointerLockElement||(INDOOR&&ROOM.focused())) return; try{ var pr=cv.requestPointerLock(); if(pr&&pr.catch) pr.catch(function(){ canLock=false; }); }catch(err){ canLock=false; } });
document.addEventListener('pointerlockerror',function(){ canLock=false; });
document.addEventListener('pointerlockchange',function(){ var on=document.pointerLockElement===cv; document.body.classList.toggle('mlook',on); if(on&&!save.lookTip){ save.lookTip=1; persist(); toast('🖱️ Mouse look is on. Press <b>Esc</b> to get your cursor back.',3800); } });
document.addEventListener('mousemove',function(e){ if(document.pointerLockElement!==cv) return; camYaw-=e.movementX*.0025; camPitch=Math.max(.08,Math.min(1.25,camPitch+e.movementY*.002)); });
cv.addEventListener('wheel',function(e){ e.preventDefault(); camDist=Math.max(3.5,Math.min(20,camDist+e.deltaY*.01)); },{passive:false});
(function joystick(){ var j=$('joy'), k=$('knob'), id=null;
  function set(e){ var r=j.getBoundingClientRect(), dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2), d=Math.hypot(dx,dy), mx=r.width/2-14; if(d>mx){ dx*=mx/d; dy*=mx/d; } k.style.transform='translate('+dx+'px,'+dy+'px)'; joy.x=dx/mx; joy.y=dy/mx; }
  j.addEventListener('pointerdown',function(e){ id=e.pointerId; joy.on=true; try{j.setPointerCapture(id);}catch(_){} set(e); });
  j.addEventListener('pointermove',function(e){ if(e.pointerId===id) set(e); });
  function end(){ id=null; joy.on=false; joy.x=0; joy.y=0; k.style.transform=''; }
  j.addEventListener('pointerup',end); j.addEventListener('pointercancel',end);
  $('tJump').addEventListener('pointerdown',function(e){ e.preventDefault(); jumpQ=true; });
  $('tAct').addEventListener('click',doInteract);
  $('tEmote').addEventListener('click',toggleChat);
})();
[].forEach.call(document.querySelectorAll('[data-emote]'),function(b){ b.addEventListener('click',function(){ emote(b.dataset.emote); b.blur(); }); });
$('prompt').addEventListener('click',doInteract);
$('bMap').addEventListener('click',openMap); $('miniWrap').addEventListener('click',openMap);
$('bQuest').addEventListener('click',openQuests); $('bWard').addEventListener('click',openWardrobe); $('bHelp').addEventListener('click',function(){ openOv('helpov'); });

/* emotes + chat */
var EMOTE_T={wave:2.4,cheer:2.2,dance:999,sit:999};
function emote(n){ if(uiLocked()||!P.onGround) return; P.emote=n; P.emoteT=EMOTE_T[n]; if(n==='cheer') beep(520,880,.25,'triangle'); }
var PHRASES=['Hi! 👋','Nice island!','Cool projects!','Are you hiring?','Follow me!','Race you to the lookout!','GG 🎉'];
$('chatmenu').innerHTML=PHRASES.map(function(p,i){ return '<button type="button" data-say="'+i+'">'+esc(p)+'</button>'; }).join('')+'<button type="button" data-emo="wave">👋 Wave</button><button type="button" data-emo="dance">💃 Dance</button><button type="button" data-emo="sit">🪑 Sit</button><button type="button" data-emo="cheer">🎉 Cheer</button>';
[].forEach.call($('chatmenu').querySelectorAll('[data-say]'),function(b){ b.addEventListener('click',function(){ say(+b.dataset.say); $('chatmenu').classList.remove('on'); }); });
[].forEach.call($('chatmenu').querySelectorAll('[data-emo]'),function(b){ b.addEventListener('click',function(){ emote(b.dataset.emo); $('chatmenu').classList.remove('on'); }); });
function toggleChat(){ $('chatmenu').classList.toggle('on'); }
$('bChat').addEventListener('click',toggleChat);
var mySay={i:-1,t:0};
function say(i){ mySay={i:i,t:Date.now()}; showBubble(myBubble,PHRASES[i]); pushPresence(true); }
function showBubble(el,text){ el.textContent=text; el.style.display='block'; el._until=performance.now()+4500; }

/* ================= PHYSICS ================= */
var G=28, JUMP=10.2, JUMP2=9.2;
function stepPlayer(dt){
  var ix=0,iz=0;
  if(!uiLocked()&&!P.fishing){
    if(keys.KeyW) iz+=1; if(keys.KeyS) iz-=1; if(keys.KeyA) ix-=1; if(keys.KeyD) ix+=1;
    if(joy.on){ ix+=joy.x; iz-=joy.y; }
  }
  var il=Math.hypot(ix,iz); if(il>1){ ix/=il; iz/=il; il=1; }
  var fx=-Math.sin(camYaw), fz=-Math.cos(camYaw), rx=-fz, rz=fx;
  var dx=fx*iz+rx*ix, dz=fz*iz+rz*ix;
  var run=keys.ShiftLeft||keys.ShiftRight||(joy.on&&il>.92);
  var wading=terrainH(P.x,P.z)<-.12&&groundAt(P.x,P.z,P.y)===terrainH(P.x,P.z);
  var sp=(run?10:5.8)*(wading?.6:1);
  if(il>.05&&P.emote){ P.emote=null; }
  var acc=P.onGround?16:6;
  P.vx+=(dx*sp-P.vx)*Math.min(1,acc*dt); P.vz+=(dz*sp-P.vz)*Math.min(1,acc*dt);
  if(jumpQ&&!uiLocked()){ jumpQ=false; P.emote=null;
    if(P.onGround){ P.vy=JUMP; P.onGround=false; P.jumps=1; beep(330,620,.16,'square',.035); dust(P.x,P.y,P.z,6); }
    else if(P.jumps<2){ P.vy=JUMP2; P.jumps=2; P.flip=.0001; beep(500,900,.18,'square',.035); }
  } else jumpQ=false;
  P.vy-=G*dt;
  var o={x:P.x+P.vx*dt,z:P.z+P.vz*dt};
  if(groundAt(o.x,o.z,P.y)<-1.0){ if(groundAt(o.x,P.z,P.y)>=-1.0) o.z=P.z; else if(groundAt(P.x,o.z,P.y)>=-1.0) o.x=P.x; else { o.x=P.x; o.z=P.z; } }
  pushOut(o,P.y);
  var ny=P.y+P.vy*dt, g=groundAt(o.x,o.z,Math.max(P.y,ny));
  var wasAir=!P.onGround;
  if(ny<=g){ if(wasAir&&P.vy<-12){ dust(o.x,g,o.z,8); beep(180,90,.12,'sine',.05); } ny=g; P.vy=0; P.onGround=true; P.jumps=0; P.flip=0; }
  else if(P.onGround&&P.vy<=0&&P.y-g<.5){ ny=g; P.vy=0; }
  else P.onGround=false;
  P.x=o.x; P.z=o.z; P.y=ny;
  if(P.flip>0){ P.flip+=dt/.5; if(P.flip>=1) P.flip=0; }
  var hs=Math.hypot(P.vx,P.vz);
  if(hs>.6){ var tr=Math.atan2(P.vx,P.vz), d=tr-P.ry; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; P.ry+=d*Math.min(1,dt*12); }
  if(P.y<-8){ P.x=0; P.z=8; P.y=terrainH(0,8)+2; P.vx=P.vz=P.vy=0; toast('Whoops! Back to the plaza.'); }
  if(P.emote&&P.emoteT<900){ P.emoteT-=dt; if(P.emoteT<=0) P.emote=null; }
  if(wading&&hs>1&&Math.random()<dt*10) splash(P.x,P.z);
  var anim=P.fishing?'fish':P.emote?P.emote:!P.onGround?(P.flip>0?'flip':(P.vy>0?'jump':'fall')):hs>7.5?'run':hs>.5?'walk':'idle';
  P.anim=anim;
  me.g.position.set(P.x,P.y,P.z); me.g.rotation.y=P.ry;
  animChar(me,anim,dt,hs,P.flip);
  me.shadow.position.set(P.x,groundAt(P.x,P.z,P.y)+.03,P.z); var sh=Math.max(.3,1-(P.y-groundAt(P.x,P.z,P.y))*.12); me.shadow.scale.setScalar(sh);
  if(P.onGround&&hs>7.5){ P.dustT=(P.dustT||0)-dt; if(P.dustT<=0){ P.dustT=.11; dust(P.x-P.vx*.03,P.y,P.z-P.vz*.03,2); } }
}

/* particles */
var parts=[];
var partGeo=new THREE.IcosahedronGeometry(.14,0);
function dust(x,y,z,n){ for(var i=0;i<n;i++){ var m=mesh(partGeo,'#e8dcc4',x,y+.1,z,null,{transparent:true,opacity:.85}); parts.push({m:m,vx:(Math.random()-.5)*3,vy:Math.random()*2,vz:(Math.random()-.5)*3,life:.5}); } }
function splash(x,z){ var m=mesh(partGeo,'#ffffff',x,SEA_Y+.1,z,null,{transparent:true,opacity:.95}); parts.push({m:m,vx:(Math.random()-.5)*2,vy:2+Math.random()*2,vz:(Math.random()-.5)*2,life:.6}); }
function sparkle(x,y,z){ for(var i=0;i<10;i++){ var m=mesh(partGeo,'#ffd23f',x,y,z,null,{emissive:new THREE.Color('#ffb000'),emissiveIntensity:.6}); parts.push({m:m,vx:(Math.random()-.5)*5,vy:2+Math.random()*4,vz:(Math.random()-.5)*5,life:.7}); } }
function stepParts(dt){ for(var i=parts.length-1;i>=0;i--){ var p=parts[i]; p.life-=dt; p.vy-=9*dt; p.m.position.x+=p.vx*dt; p.m.position.y+=p.vy*dt; p.m.position.z+=p.vz*dt; p.m.scale.setScalar(Math.max(.01,p.life*1.6)); if(p.life<=0){ scene.remove(p.m); parts.splice(i,1); } } }

/* ================= CAMERA ================= */
var DBGSHOT=null, camT=new THREE.Vector3(P.x,P.y+1.1,P.z), showcase=false, nearT=0, nearC=[], camDistNow=8.5;
function stepCamera(dt){
  if(!uiLocked()&&!showcase){ if(keys.ArrowLeft) camYaw+=1.9*dt; if(keys.ArrowRight) camYaw-=1.9*dt; if(keys.ArrowUp) camPitch=Math.max(.08,camPitch-1.1*dt); if(keys.ArrowDown) camPitch=Math.min(1.25,camPitch+1.1*dt); }
  if(INDOOR&&!showcase){ ROOM.cam(dt); return; }
  var tx=P.x, ty=P.y+1.1, tz=P.z;
  if(showcase){ var d=P.ry-camYaw; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; camYaw+=d*Math.min(1,dt*4); camPitch+=(.18-camPitch)*Math.min(1,dt*4); var off=innerWidth>760?.9:0; tx+=Math.cos(camYaw)*off; tz+=-Math.sin(camYaw)*off; ty=P.y+(innerWidth>760?.95:.45); }
  camT.x+=(tx-camT.x)*Math.min(1,dt*10); camT.y+=(ty-camT.y)*Math.min(1,dt*8); camT.z+=(tz-camT.z)*Math.min(1,dt*10);
  var dist=showcase?3.8:camDist;
  var cx=camT.x+Math.sin(camYaw)*Math.cos(camPitch)*dist, cz=camT.z+Math.cos(camYaw)*Math.cos(camPitch)*dist, cy=camT.y+Math.sin(camPitch)*dist;
  nearT-=dt; if(nearT<=0){ nearT=.25; nearC=TREEC.filter(function(c){ return Math.abs(c[0]-P.x)<26&&Math.abs(c[2]-P.z)<26; }); }
  for(var it=0;it<14&&dist>2.4;it++){ var hit=false; for(var q=0;q<nearC.length;q++){ var c=nearC[q], ex=cx-c[0], ey=cy-c[1], ez=cz-c[2]; if(ex*ex+ey*ey+ez*ez<(c[3]+.35)*(c[3]+.35)){ hit=true; break; } } if(!hit) break;
    dist-=.6; cx=camT.x+Math.sin(camYaw)*Math.cos(camPitch)*dist; cz=camT.z+Math.cos(camYaw)*Math.cos(camPitch)*dist; cy=camT.y+Math.sin(camPitch)*dist; }
  camDistNow+=(dist-camDistNow)*Math.min(1,dt*(dist<camDistNow?14:3)); dist=camDistNow;
  cx=camT.x+Math.sin(camYaw)*Math.cos(camPitch)*dist; cz=camT.z+Math.cos(camYaw)*Math.cos(camPitch)*dist; cy=camT.y+Math.sin(camPitch)*dist;
  var minY=terrainH(cx,cz)+.7; if(cy<minY) cy=minY;
  if(FX.id){ var kf=Math.min(1,dt*4.2); camP.lerp(FX.eye,kf); camL.lerp(FX.look,kf); FX.k=1; camera.position.copy(camP); camera.lookAt(camL); return; }
  if(FX.k>0){ FX.k=Math.max(0,FX.k-dt*1.6); var kb=Math.min(1,dt*6); camP.x+=(cx-camP.x)*kb; camP.y+=(cy-camP.y)*kb; camP.z+=(cz-camP.z)*kb; camL.lerp(camT,kb); if(FX.k>0){ camera.position.copy(camP); camera.lookAt(camL); return; } }
  camera.position.set(cx,cy,cz); camera.lookAt(camT); camP.set(cx,cy,cz); camL.copy(camT);
  if(DBGSHOT){ camera.position.fromArray(DBGSHOT.e); camera.lookAt(new THREE.Vector3().fromArray(DBGSHOT.l)); }
}

/* ================= INTERACTION ================= */
var nearI=null;
function stepInteract(){
  nearI=null; var best=1e9;
  for(var i=0;i<INTER.length;i++){ var it=INTER[i], d=Math.hypot(P.x-it.x,P.z-it.z); if(d<it.r&&d<best){ var gy=it.y!=null?it.y:terrainH(it.x,it.z); if(Math.abs(P.y-gy)<2.6){ best=d; nearI=it; } } }
  var pr=$('prompt');
  if(nearI&&!uiLocked()){ $('promptTxt').textContent=nearI.label; pr.classList.add('on'); } else pr.classList.remove('on');
}
function doInteract(){ if(nearI&&!uiLocked()){ beep(660,990,.12,'triangle',.04); nearI.fn(); } }
var curLoc=null;
function stepLocation(){
  var found=null; for(var i=0;i<LOCS.length;i++){ var l=LOCS[i]; if(Math.hypot(P.x-l.x,P.z-l.z)<l.r) { found=l; break; } }
  if(found!==curLoc){ curLoc=found; navActive(found?found.id:''); var el=$('loc'); if(found){ el.innerHTML='<i style="background:'+found.c+'"></i>'+esc(found.name)+' · '+esc(found.sec); el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(function(){ el.classList.remove('on'); },2600); } }
}

/* ================= PANELS ================= */
function grad(c){ return 'linear-gradient(120deg,'+c+',#fffaf0)'; }
/* ================= FOCUS POP-UPS (camera zoom + themed card) ================= */
var FX={id:null,arg:null,eye:new THREE.Vector3(),look:new THREE.Vector3(),t:0,shown:false,k:0,cleanup:null,ht:0}, escHadModal=false;
var camP=new THREE.Vector3(), camL=new THREE.Vector3();
var FXQ={about:'about',skills:'skills',experience:'experience',education:'education',contact:'contact'};
function setHide(id,v){ var f=FOCUS[id]; if(f&&f.hide) f.hide.forEach(function(o){ o.visible=v; }); }
function openFocus(id,arg,view){
  var f=FOCUS[id]; if(!f||!RENDER[id]) return;
  if(ovOpen) closeOv(); if(modalOpen) closeModal();
  if(FX.id){ setHide(FX.id,true); if(FX.cleanup){ FX.cleanup(); FX.cleanup=null; } }
  FX.id=id; FX.arg=arg; FX.t=0; FX.shown=false;
  var v=view||f; FX.eye.copy(v.eye); FX.look.copy(v.look);
  setHide(id,false);
  keys={}; P.emote=null; P.vx=P.vz=0; $('chatmenu').classList.remove('on');
  if(FXQ[id]) completeQuest(FXQ[id]);
  var el=$('fx'); clearTimeout(FX.ht); el.className='fx th-'+(THEME[id]||id); el.hidden=false;
  $('fxBody').innerHTML=''; RENDER[id](arg);
  document.body.classList.add('focusing'); navActive(id);
  beep(520,780,.18,'sine',.05);
}
function closeFocus(){
  if(!FX.id) return; var id=FX.id; FX.id=null; setHide(id,true);
  if(FX.cleanup){ FX.cleanup(); FX.cleanup=null; }
  var el=$('fx'); el.classList.remove('on'); document.body.classList.remove('focusing');
  clearTimeout(FX.ht); FX.ht=setTimeout(function(){ if(!FX.id) el.hidden=true; },280);
  try{ $('world').focus({preventScroll:true}); }catch(e){}
}
function stepFocus(dt){
  if(!FX.id) return; FX.t+=dt;
  if(!FX.shown&&FX.t>.5){ FX.shown=true; $('fx').classList.add('on'); var b=$('fx').querySelector('[data-first]')||$('fxX'); try{ b.focus({preventScroll:true}); }catch(e){} }
}
$('fxX').addEventListener('click',closeFocus);
$('fxShade').addEventListener('click',closeFocus);
function fxHead(kick,title,npc){ $('fxKick').textContent=kick; $('fxTitle').textContent=title; var n=$('fxNpc'); if(npc){ n.hidden=false; n.textContent=npc; } else { n.hidden=true; n.textContent=''; } }
function fxScroll(el){ if(FX.shown&&innerWidth<780&&el&&el.scrollIntoView) setTimeout(function(){ el.scrollIntoView({block:'nearest',behavior:'smooth'}); },60); }
function qa(sel){ return [].slice.call($('fxBody').querySelectorAll(sel)); }

var THEME={about:'about',skills:'snack',projects:'icecream',experience:'experience',education:'bus',contact:'contact'};
var RENDER={
about:function(){
  fxHead('Wishing Fountain · About me','Toss a coin, learn a thing');
  var n=ABOUT.length;
  $('fxBody').innerHTML='<div class="wish"><div class="pool"><span class="pool-rip"></span>'+ABOUT.map(function(a,i){ var ang=i/n*Math.PI*2-Math.PI/2; return '<button type="button" class="wcoin" data-i="'+i+'"'+(i===0?' data-first':'')+' style="--x:'+(50+34*Math.cos(ang)).toFixed(1)+'%;--y:'+(50+34*Math.sin(ang)).toFixed(1)+'%;--d:'+(i*.35)+'s"><span class="cf">'+a.ic+'</span><small>'+esc(a.k)+'</small></button>'; }).join('')+'<span class="pool-mid">⛲</span></div><article class="wcard" id="wCard" aria-live="polite"></article></div>';
  function show(i){ var a=ABOUT[i];
    $('wCard').innerHTML='<span class="wnum">Coin '+(i+1)+' of '+n+'</span><h3>'+a.ic+' '+esc(a.h)+'</h3>'+a.p.map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('')
      +(a.f?'<dl class="wfacts">'+a.f.map(function(f){ return '<div><dt>'+esc(f[0])+'</dt><dd>'+esc(f[1])+'</dd></div>'; }).join('')+'</dl>':'')
      +(a.cta?'<div class="row"><button class="pbtn" type="button" data-sec="projects">🚌 See my projects</button><button class="pbtn" type="button" data-sec="contact">☕ Contact me</button></div>':'')
      +'<div class="wnav"><button class="pbtn" type="button" data-step="-1">‹ Prev</button><button class="pbtn" type="button" data-step="1">Next coin ›</button></div>';
    $('wCard').classList.remove('pop'); void $('wCard').offsetWidth; $('wCard').classList.add('pop');
    qa('.wcoin').forEach(function(b){ b.classList.toggle('on',+b.dataset.i===i); if(+b.dataset.i===i) b.classList.add('seen'); });
    [].forEach.call($('wCard').querySelectorAll('[data-sec]'),function(b){ b.addEventListener('click',function(){ goSection(b.dataset.sec); }); });
    [].forEach.call($('wCard').querySelectorAll('[data-step]'),function(b){ b.addEventListener('click',function(){ toss((i+ +b.dataset.step+n)%n); }); });
    fxScroll($('wCard')); FX.cur=i; }
  function toss(i){ var b=qa('.wcoin')[i]; b.classList.remove('toss'); void b.offsetWidth; b.classList.add('toss'); var r=$('fxBody').querySelector('.pool-rip'); r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); beep(1320,1980,.12,'triangle',.05); setTimeout(function(){ beep(420,260,.2,'sine',.04); },240); show(i); }
  qa('.wcoin').forEach(function(b){ b.addEventListener('click',function(){ toss(+b.dataset.i); }); });
  show(0);
},
skills:function(){
  fxHead('Skill Snack Cart · Skills',"Today's skill menu",'Sam: "Hey '+save.name+'! Every skill is on the menu today."');
  $('fxBody').innerHTML='<div class="chalk wide"><div class="ch-grid">'+SK.map(function(g,i){ return '<div class="ch-sec"><h4><i style="background:'+g.c+'"></i>'+esc(g.g)+'</h4><div class="ch-chips">'+g.s.map(function(x,k){ return '<button type="button" class="ch-chip"'+(i===0&&k===0?' data-first':'')+'>'+esc(x)+'</button>'; }).join('')+'</div></div>'; }).join('')+'</div><p class="ch-foot">Tap a skill to circle it in chalk ✏️</p></div>';
  qa('.ch-chip').forEach(function(b){ b.addEventListener('click',function(){ b.classList.toggle('circled'); beep(200,160,.06,'sawtooth',.02); }); });
},
projects:function(arg){
  fxHead('Scoops Ice Cream Cart · Projects','Pick a flavor','Mia: "Hi '+save.name+'! '+PJ.length+' flavors. Every flavor is one project."');
  $('fxBody').innerHTML='<div class="icecart"><div class="counter"><div class="tray">'+PJ.map(function(p,i){ return '<button type="button" class="tub" data-i="'+i+'"'+(i===0?' data-first':'')+' style="--c:'+FLAVOR[i%9]+'"><span class="tin"><span class="cream"></span><span class="scoop-l"></span></span><span class="tlabel">'+esc(p.t)+'<small>'+STL[p.st]+'</small></span></button>'; }).join('')+'</div></div><article class="scard" id="scCard" aria-live="polite"></article></div>';
  function one(i){ var p=PJ[i];
    $('scCard').innerHTML='<div class="cone-wrap"><span class="cone-scoop" style="--c:'+FLAVOR[i%9]+'"></span><span class="cone-cone"></span></div><div class="sc-txt"><span class="sc-k" style="--c:'+p.c2+'">Flavor '+(i+1)+' of '+PJ.length+'</span> <span class="badge '+p.st+'">'+STL[p.st]+'</span><h3>'+esc(p.t)+'</h3><p class="sline">'+esc(p.sub||p.line)+'</p><p class="stext">'+esc(p.ctx||p.text)+'</p>'+(p.pts?'<ul class="spts">'+p.pts.slice(0,3).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>'+(p.pts.length>3?'<p class="smore">+ '+(p.pts.length-3)+' more points inside ▶ Open project</p>':''):'')
      +(p.metric?'<p class="smetric">'+esc(p.metric)+'</p>':'')+(p.note?'<p class="snote">'+esc(p.note)+'</p>':'')
      +'<div class="chips sprinkles" style="--c:'+p.c1+'">'+p.tags.map(function(t,k){ return '<span style="--dl:'+(k*.04)+'s">'+esc(t)+'</span>'; }).join('')+'</div>'
      +'<div class="row"><button class="pbtn hot" type="button" id="spOpen">▶ Open project'+(p.game?' + demo':'')+'</button>'+(p.link?'<a class="pbtn" href="'+esc(p.link)+'" target="_blank" rel="noopener">GitHub ↗</a>':'')+'<button class="pbtn" type="button" data-step="-1">‹</button><button class="pbtn" type="button" data-step="1">Next flavor ›</button></div></div>';
    $('spOpen').addEventListener('click',function(){ openProj(p.id); });
    [].forEach.call($('scCard').querySelectorAll('[data-step]'),function(b){ b.addEventListener('click',function(){ one((i+ +b.dataset.step+PJ.length)%PJ.length); }); });
    qa('.tub').forEach(function(b){ b.classList.toggle('on',+b.dataset.i===i); });
    var c=$('scCard'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); beep(700,1100,.1,'triangle',.04); fxScroll(c); FX.cur=i; }
  qa('.tub').forEach(function(b){ b.addEventListener('click',function(){ one(+b.dataset.i); }); });
  one(typeof arg==='number'?arg:0);
},
experience:function(arg){
  fxHead('Career Car Park · Experience','Your parking tickets','Newest first. One ticket per job.');
  $('fxBody').innerHTML='<div class="lot">'+JOBS.map(function(j,i){ return '<article class="ticket'+(i===arg?' hi':'')+'" style="--c:'+['#ff6b5b','#a78bfa'][i]+';--dl:'+(i*.12)+'s"><div class="t-top"><span>CAREER CAR PARK</span><span>No. 00'+(i+1)+'</span></div>'
    +'<div class="t-io"><div><small>IN</small><b>'+esc(j.from)+'</b></div><span class="t-ar">→</span><div><small>OUT</small><b>'+esc(j.to)+'</b></div></div>'
    +'<h3>'+esc(j.org)+'</h3><p class="t-role">'+esc(j.role)+'</p><div class="barcode"></div></article>'; }).join('')
    +'<article class="ticket res" style="--dl:.24s"><div class="t-top"><span>RESERVED SPOT</span><span>No. 003</span></div><div class="t-io"><div><small>IN</small><b>Your date</b></div><span class="t-ar">→</span><div><small>OUT</small><b>Open</b></div></div><h3>Your team?</h3><p class="t-role">Software Engineer</p><p class="t-res">I am open to full-time SWE, AI/ML and DevOps roles in the US.</p><button class="pbtn hot" type="button" data-first id="tCta">☕ Get in touch</button><div class="barcode"></div></article></div>';
  $('tCta').addEventListener('click',function(){ goSection('contact'); });
  beep(300,600,.15,'square',.03);
  if(arg>=0) setTimeout(function(){ var h=$('fxBody').querySelector('.ticket.hi'); if(h&&h.scrollIntoView) h.scrollIntoView({block:'nearest',inline:'nearest'}); },600);
},
education:function(arg){
  var start=typeof arg==='number'?arg:0, tab=EDU[start]&&EDU[start].k==='Degree'?'deg':'cert';
  fxHead('Route D Bus Station · Education & certs','Pick a route: degrees or certs');
  $('fxBody').innerHTML='<div class="etabs" role="tablist" aria-label="Education or certifications"><button type="button" role="tab" class="etab" data-tab="deg">🎓 Degrees <small>'+EDU.filter(function(e){ return e.k==='Degree'; }).length+'</small></button><button type="button" role="tab" class="etab" data-tab="cert">📜 Certifications <small>'+EDU.filter(function(e){ return e.k!=='Degree'; }).length+'</small></button></div><div id="eBoard"></div><article class="stopcard" id="stopCard" aria-live="polite"></article>';
  var list=[];
  function board(t){ tab=t; list=EDU.map(function(e,i){ return {e:e,i:i}; }).filter(function(o){ return (o.e.k==='Degree')===(t==='deg'); });
    qa('.etab').forEach(function(b){ var on=b.dataset.tab===t; b.setAttribute('aria-selected',on?'true':'false'); b.classList.toggle('on',on); });
    $('eBoard').innerHTML='<div class="rboard"><div class="led"><b>D</b><span class="led-t">ROUTE D · '+(t==='deg'?'EDUCATION':'CERTIFICATIONS')+'</span><span class="led-n">NEXT STOP <em id="rbNext"></em></span></div>'
     +'<div class="rwrap" id="rwrap"><ol class="route'+(list.length<4?' few':'')+'">'+list.map(function(o,k){ var e=o.e; return '<li><button type="button" class="stop st-'+(e.st==='prog'?'prog':'ship')+'" data-i="'+o.i+'" aria-label="Stop '+(k+1)+': '+esc(e.t)+', '+esc(e.when)+'"><i class="dot"></i><span class="nm'+(e.st==='prog'?' ip':'')+'">'+esc(e.s)+'</span><small>'+esc(e.when)+'</small></button></li>'; }).join('')+'</ol><span class="busic" id="busic" aria-hidden="true">🚌</span></div>'
     +'<div class="legend"><span class="st-ship"><i></i>'+(t==='deg'?'Done':'Earned')+'</span>'+(t==='cert'?'<span class="st-prog"><i></i>In progress</span>':'')+'</div></div>';
    qa('.stop').forEach(function(b){ b.addEventListener('click',function(){ show(+b.dataset.i); }); }); }
  function moveBus(i){ var w=$('rwrap'), d=$('fxBody').querySelector('.stop[data-i="'+i+'"] .dot'), bus=$('busic'); if(!w||!d) return; var wr=w.getBoundingClientRect(), dr=d.getBoundingClientRect();
    var x=dr.left-wr.left+dr.width/2, y=dr.top-wr.top+dr.height/2; bus.style.transform='translate('+x.toFixed(1)+'px,'+(y-3).toFixed(1)+'px) translate(-50%,-50%)'; }
  function show(i){ var e=EDU[i], t=e.k==='Degree'?'deg':'cert'; if(t!==tab) board(t);
    var pos=list.map(function(o){ return o.i; }).indexOf(i);
    $('rbNext').textContent=e.s.toUpperCase();
    $('stopCard').innerHTML='<div class="sc-top"><span class="stopno">'+(t==='deg'?'DEGREE':'CERT')+' '+(pos+1)+' OF '+list.length+'</span><span class="badge '+(e.st==='prog'?'prog':'ship')+'">'+(e.st==='prog'?'In Progress':t==='deg'?'Done ✓':'Earned ✓')+'</span></div><h3>'+(t==='deg'?'🎓 ':'📜 ')+esc(e.t)+'</h3><p class="sline">'+esc(e.org)+'</p>'
      +'<p class="'+(e.st==='prog'?'when-ip':'when')+'">'+esc(e.when)+'</p>'+(e.cw?'<p class="cw-h">Relevant coursework</p><div class="chips cw">'+e.cw.map(function(x){ return '<span>'+esc(x)+'</span>'; }).join('')+'</div>':'')
      +'<div class="row"><button class="pbtn" type="button" data-step="-1">‹ Prev stop</button><button class="pbtn" type="button" data-step="1">Next stop ›</button><button class="pbtn" type="button" data-sw="1">'+(t==='deg'?'📜 See certifications':'🎓 See degrees')+'</button></div>';
    [].forEach.call($('stopCard').querySelectorAll('[data-step]'),function(b){ b.addEventListener('click',function(){ show(list[(pos+ +b.dataset.step+list.length)%list.length].i); }); });
    $('stopCard').querySelector('[data-sw]').addEventListener('click',function(){ var other=EDU.map(function(x,j){ return j; }).filter(function(j){ return (EDU[j].k==='Degree')!==(t==='deg'); })[0]; show(other); });
    qa('.stop').forEach(function(b){ b.classList.toggle('on',+b.dataset.i===i); });
    var c=$('stopCard'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
    setTimeout(function(){ moveBus(i); },20); FX.cur=i; beep(880,660,.12,'square',.03); fxScroll(c); }
  qa('.etab').forEach(function(b){ b.addEventListener('click',function(){ var first=EDU.map(function(x,j){ return j; }).filter(function(j){ return (EDU[j].k==='Degree')===(b.dataset.tab==='deg'); })[0]; board(b.dataset.tab); show(first); }); });
  board(tab); show(start);
  var first=$('fxBody').querySelector('.etab.on'); if(first) first.setAttribute('data-first','');
  var onR=function(){ moveBus(FX.cur||0); }; addEventListener('resize',onR); setTimeout(onR,560);
  FX.cleanup=function(){ removeEventListener('resize',onR); };
},
contact:function(){
  fxHead('Coffee & Chai Cart · Contact',"Let's grab a coffee or chai",'Leo: "Hi '+save.name+'! Coffee or chai? One chat with Dylan, coming up."');
  $('fxBody').innerHTML='<div class="cafe"><div class="cupwrap" aria-hidden="true"><span class="steam s1"></span><span class="steam s2"></span><span class="steam s3"></span><div class="saucer"><div class="cup"><div class="coffee"><span class="heart"></span></div></div><span class="handle"></span></div><span class="bean b1"></span><span class="bean b2"></span><span class="spoon"></span></div>'
   +'<div class="order"><h3>Your chat order</h3><div class="drink" role="group" aria-label="Pick a drink"><button type="button" class="pbtn" data-dr="coffee" aria-pressed="true">☕ Coffee</button><button type="button" class="pbtn" data-dr="chai" aria-pressed="false">🫖 Chai</button></div><p class="o-sub">Open to full-time SWE, AI/ML and DevOps roles in the US. I reply within a day.</p>'
   +'<div class="o-line"><small>Email</small><span id="oEmail"></span><button class="pbtn" type="button" id="oCopy" data-first>Copy</button><span class="okk" id="oOk" role="status"></span></div>'
   +'<div class="o-line"><small>GitHub</small><a href="https://github.com/dylan1011" target="_blank" rel="noopener">github.com/dylan1011 ↗</a></div>'
   +'<div class="o-line"><small>LinkedIn</small>'+(LINKEDIN?'<a href="'+esc(LINKEDIN)+'" target="_blank" rel="noopener">'+esc(LINKEDIN.replace(/^https?:\/\//,''))+' ↗</a>':'<span>add your LinkedIn URL</span>')+'</div>'
   +'<div class="o-line"><small>Desktop</small><a href="https://dylanbutelho.vercel.app" target="_blank" rel="noopener">dylanbutelho.vercel.app ↗</a></div>'
   +'<div class="row"><button class="pbtn hot" type="button" id="oOrder">☕ Place order</button><button class="pbtn" type="button" id="oQuick">📄 Quick view of everything</button></div>'
   +'<div class="receipt" id="oReceipt" hidden></div></div></div>';
  $('oEmail').textContent=EMAIL;
  FX.drink='coffee'; qa('[data-dr]').forEach(function(b){ b.addEventListener('click',function(){ FX.drink=b.dataset.dr; qa('[data-dr]').forEach(function(x){ x.setAttribute('aria-pressed',x===b?'true':'false'); }); $('fxBody').querySelector('.cafe').classList.toggle('chai',FX.drink==='chai'); beep(FX.drink==='chai'?600:500,800,.08,'sine',.03); }); });
  $('oCopy').addEventListener('click',function(){ copyText(EMAIL,$('oOk')); });
  $('oQuick').addEventListener('click',function(){ openSite(); });
  $('oOrder').addEventListener('click',function(){ var r=$('oReceipt'), no=1000+Math.floor(Math.random()*9000);
    r.innerHTML='<div class="rc-h">COFFEE &amp; CHAI CART</div><div class="rc-l"><span>Order</span><span>#'+no+'</span></div><div class="rc-l"><span>1 x '+(FX.drink==='chai'?'Chai':'Coffee')+' chat with Dylan</span><span>free</span></div><div class="rc-l"><span>For</span><span></span></div><div class="rc-l"><span>Email</span><span id="rcOk">copying...</span></div><div class="rc-f">Thank you! See you soon ☕</div>';
    r.querySelectorAll('.rc-l span')[5].textContent=save.name;
    r.hidden=false; r.classList.remove('print'); void r.offsetWidth; r.classList.add('print');
    copyText(EMAIL,$('rcOk')); setTimeout(function(){ var k=$('rcOk'); if(k&&!k.textContent) k.textContent=EMAIL; },2400);
    for(var q=0;q<6;q++) setTimeout(function(){ beep(1800,1700,.03,'square',.015); },q*70); });
}
};
function openProj(id){ completeQuest('project'); openProject(id); }
function goSection(id,arg){ if(!gameStarted){ takeName(); beginGame(true); } goingSection=true; if(siteOpen) closeSite(); goingSection=false; if(FX.id) closeFocus(); if(ovOpen) closeOv(); if(modalOpen) closeModal(); teleport(id); if(FOCUS[id]) setTimeout(function(){ if(!ovOpen&&!modalOpen) openFocus(id,arg); },380); else if(id==='lookout') toast('Climb the stones and open the chest at the top! 🗼',3000); }
/* ================= PORTFOLIO VIEW: the whole resume as a card website ================= */
var CR_TOK=['{ }','</>','=>','( )','[ ]',';','//','&&','||','!==','===','::','->','<T>','#include','def','fn()','λ','{...}','?.','0101','async','await','return','$ git push','SELECT *','docker run','npm run build','@Override','import','const','++','%','#!','</div>','x => x * 2','O(log n)','200 OK'];
var CR_COL=['#6366f1','#ec4899','#f59e0b','#10b981','#0ea5e9','#8b5cf6','#ef4444','#14b8a6','#f97316'];
function codeRibbon(rev){ var n=CR_TOK.length, list=[]; for(var i=0;i<n;i++){ var k=rev?(i*7+3)%n:i; list.push('<span style="--k:'+CR_COL[(k+(rev?4:0))%CR_COL.length]+'">'+esc(CR_TOK[k])+'</span>'); } var row=list.join(''); return '<div class="code-ribbon'+(rev?' rev':'')+'" aria-hidden="true"><div class="cr-track">'+row+row+'</div></div>'; }
function applySiteTheme(){ var dark=save.siteTheme==='dark'; document.documentElement.classList.toggle('qv-dark',dark); var b=$('sTheme'); if(b){ b.textContent=dark?'☀️':'🌙'; b.setAttribute('aria-pressed',dark?'true':'false'); b.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode'); b.title=dark?'Light mode':'Dark mode'; } }
applySiteTheme();
var siteOpen=false, siteFrom=null;
function openSite(){
  if(FX.id) closeFocus(); if(ovOpen&&ovOpen!=='welcome') closeOv(); $('chatmenu').classList.remove('on');
  var el=$('site'), jobsC=['#ff6b5b','#a78bfa'], certs=EDU.filter(function(e){ return e.k!=='Degree'; }), earned=certs.filter(function(e){ return e.st!=='prog'; }).length;
  function sec(id,ic,title,sub,inner,islandId,islandLbl,islandArg){ return '<section class="s-sec" id="s-'+id+'"><div class="s-h"><div><span class="s-kick">'+ic+' '+esc(title.toUpperCase())+'</span><h2>'+esc(sub)+'</h2></div>'+(islandId?'<button type="button" class="sbtn ghost" data-isl="'+islandId+'"'+(islandArg!=null?' data-arg="'+islandArg+'"':'')+'>'+islandLbl+'</button>':'')+'</div>'+inner+'</section>'; }
  var h='<nav class="s-nav"><div class="s-logo"><i>D</i><span>Dylan Butelho</span></div><div class="s-links">'
    +[['about','About'],['skills','Skills'],['projects','Projects'],['experience','Experience'],['education','Education'],['certs','Certifications'],['contact','Contact']].map(function(q){ return '<a href="#s-'+q[0]+'" data-to="'+q[0]+'">'+q[1]+'</a>'; }).join('')
    +'</div><button type="button" class="sbtn s-theme" id="sTheme" aria-pressed="false">🌙</button><button type="button" class="sbtn hot" id="sBack">🏝️ <span>Visit my island</span></button><button type="button" class="sbtn s-burger" id="sBurger" aria-expanded="false" aria-controls="sMenu" aria-label="Open the section menu"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span></button></nav>'
    +'<div class="s-menu" id="sMenu" hidden>'+[['about','⛲','About'],['skills','🥨','Skills'],['projects','🍦','Projects'],['experience','🚗','Experience'],['education','🎓','Education'],['certs','📜','Certifications'],['contact','☕','Contact']].map(function(q){ return '<a href="#s-'+q[0]+'" data-to="'+q[0]+'" data-menu><span>'+q[1]+'</span>'+q[2]+'</a>'; }).join('')+'<button type="button" class="sbtn hot" id="sMenuPlay">🏝️ Visit my island</button></div><div class="s-wrap s-top">';
  /* hero */
  h+='<header class="s-hero"><div class="s-card hero-main"><span class="s-kick dark">PORTFOLIO · DYLAN BUTELHO</span><h1>Hi, I\'m Dylan Butelho</h1><p class="hero-role">Software Engineer · full-stack, backend, data pipelines, DevOps, AI agents, machine learning</p>'
    +'<div class="hero-chips"><span>📍 '+esc(LOCATION)+'</span><span>🎓 M.S. CS, Syracuse University, 2026</span><span class="open">🟢 Open to full-time SWE, AI/ML and DevOps roles in the US</span></div>'
    +'<div class="s-btns"><span class="play-wrap"><button type="button" class="sbtn hot" id="sPlay">🏝️ Visit my island</button><svg class="play-arrow" viewBox="0 0 120 60" aria-hidden="true" focusable="false"><path class="pa-ink pa-line" d="M113 7C84 4 44 12 17 47"/><path class="pa-ink pa-head" d="M12 29L16 49L36 45"/><path class="pa-col pa-line" d="M113 7C84 4 44 12 17 47"/><path class="pa-col pa-head" d="M12 29L16 49L36 45"/></svg></span><button type="button" class="sbtn" data-to="contact">☕ Contact me</button><button type="button" class="sbtn" data-to="projects">🍦 See projects</button><a class="sbtn" href="https://github.com/dylan1011" target="_blank" rel="noopener">GitHub ↗</a>'+(LINKEDIN?'<a class="sbtn" href="'+esc(LINKEDIN)+'" target="_blank" rel="noopener">LinkedIn ↗</a>':'')+'</div></div>'
    +'<div class="hero-stats">'
    +'<button type="button" class="s-card stat" data-to="projects" style="--c:#ff7ab6"><b>'+PJ.length+'</b><span>Projects</span></button>'
    +'<button type="button" class="s-card stat" data-to="experience" style="--c:#ffb21e"><b>'+JOBS.length+'</b><span>Software Engineer roles</span></button>'
    +'<button type="button" class="s-card stat" data-to="education" style="--c:#2fa8ff"><b>'+EDU.filter(function(e){ return e.k==='Degree'; }).length+'</b><span>Degrees</span></button>'
    +'<button type="button" class="s-card stat" data-to="certs" style="--c:#2fc58f"><b>'+earned+'</b><span>Certs earned, 1 in progress</span></button></div></header></div>'+'<div class="cr-wrap">'+codeRibbon(false)+codeRibbon(true)+'</div>'+'<div class="s-wrap s-rest">';
  /* about */
  h+=sec('about','⛲','About me','A little about me','<article class="s-card sumc"><span class="s-kick dark">PROFESSIONAL SUMMARY</span><p>'+esc(SUMMARY)+'</p></article><div class="s-grid about-g">'+ABOUT.map(function(a){ return '<article class="s-card ab"><span class="ab-ic">'+a.ic+'</span><h3>'+esc(a.h)+'</h3>'+a.p.map(function(x){ return '<p>'+esc(x)+'</p>'; }).join('')+'</article>'; }).join('')+'</div>','about','⛲ See at the fountain');
  /* skills */
  h+=sec('skills','🥨','Skills','What I work with','<div class="s-grid sk-g">'+SK.map(function(g){ return '<article class="s-card skc" style="--c:'+g.c+'"><h3><i></i>'+esc(g.g)+'<small>'+g.s.length+'</small></h3><div class="s-chips">'+g.s.map(function(x){ return '<span>'+esc(x)+'</span>'; }).join('')+'</div></article>'; }).join('')+'</div><div class="s-grid two-g"><article class="s-card skc wide" style="--c:#ff7a2f"><h3><i></i>Core competencies<small>'+COMPETENCIES.length+'</small></h3><div class="s-chips">'+COMPETENCIES.map(function(x){ return '<span>'+esc(x)+'</span>'; }).join('')+'</div></article><article class="s-card skc wide" style="--c:#2fa8ff"><h3><i></i>Domains<small>'+DOMAINS.length+'</small></h3><div class="s-chips">'+DOMAINS.map(function(x){ return '<span>'+esc(x)+'</span>'; }).join('')+'</div></article></div>','skills','🥨 See at the snack cart');
  /* projects */
  var counts={all:PJ.length}; PJ.forEach(function(p){ counts[p.st]=(counts[p.st]||0)+1; });
  h+=sec('projects','🍦','Projects','Things I built','<div class="s-filt" role="group" aria-label="Filter projects">'+[['all','All'],['ship','Shipped'],['prog','In progress'],['arch','Archived']].filter(function(f){ return counts[f[0]]; }).map(function(f,i){ return '<button type="button" data-f="'+f[0]+'" aria-pressed="'+(i===0)+'">'+f[1]+' <small>'+counts[f[0]]+'</small></button>'; }).join('')+'</div>'
    +'<div class="s-grid pj-g">'+PJ.map(function(p,i){ return '<article class="s-card pc" data-st="'+p.st+'" style="--c1:'+p.c1+';--c2:'+p.c2+'"><div class="pc-win" aria-hidden="true"><i></i><i></i><i></i><span>~/projects/'+esc(p.t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))+'</span></div><div class="pc-top"><span class="pc-st">'+STL[p.st]+'</span><h3>'+esc(p.t)+'</h3><p>'+esc(p.line)+'</p></div><div class="pc-body"><p class="pc-text">'+esc(p.ctx||p.text)+'</p>'+(p.metric?'<p class="pc-metric">'+esc(p.metric)+'</p>':'')
      +'<div class="s-chips sm">'+p.tags.map(function(t){ return '<span>'+esc(t)+'</span>'; }).join('')+'</div>'+(p.pts?'<details class="pc-more"><summary>What I did · '+p.pts.length+' points</summary><ul>'+p.pts.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul></details>':'')+'<div class="pc-btns"><button type="button" class="sbtn hot sm" data-proj="'+p.id+'">▶ Open'+(p.game?' + demo':'')+'</button>'+(p.link?'<a class="sbtn sm" href="'+esc(p.link)+'" target="_blank" rel="noopener">GitHub ↗</a>':'')+'<button type="button" class="sbtn ghost sm" data-isl="projects" data-arg="'+i+'">🍦 On island</button></div></div></article>'; }).join('')+'</div>','projects','🍦 See at the ice cream cart');
  /* experience */
  h+=sec('experience','🚗','Experience','Where I worked','<div class="lot qlot">'+JOBS.map(function(j,i){ return '<article class="ticket" style="--c:'+jobsC[i%2]+';--dl:'+(i*.12)+'s"><div class="t-top"><span>CAREER CAR PARK</span><span>No. 00'+(i+1)+'</span></div><div class="t-io"><div><small>IN</small><b>'+esc(j.from)+'</b></div><span class="t-ar">→</span><div><small>OUT</small><b>'+esc(j.to)+'</b></div></div><h3>'+esc(j.org)+'</h3><p class="t-role">'+esc(j.role)+'</p><div class="barcode"></div><div class="t-btn"><button type="button" class="sbtn sm" data-isl="experience" data-arg="'+i+'">🎫 See it on the island</button></div></article>'; }).join('')
    +'<article class="ticket res" style="--dl:.24s"><div class="t-top"><span>RESERVED SPOT</span><span>No. 00'+(JOBS.length+1)+'</span></div><div class="t-io"><div><small>IN</small><b>Your date</b></div><span class="t-ar">→</span><div><small>OUT</small><b>Open</b></div></div><h3>Your team?</h3><p class="t-role">Software Engineer</p><p class="t-res">I am open to full-time SWE, AI/ML and DevOps roles in the US.</p><div class="barcode"></div><div class="t-btn"><button type="button" class="sbtn hot sm" data-to="contact">☕ Get in touch</button></div></article></div>','experience','🚗 See at the car park');
  /* education (degrees) */
  h+=sec('education','🎓','Education','Degrees','<div class="s-grid deg-g">'+EDU.filter(function(e){ return e.k==='Degree'; }).map(function(e,i){ return '<article class="s-card edu deg" style="--c:'+e.c1+'"><div class="bus-top"><span class="bus-no">🚌</span><span class="bus-led">STOP '+(i+1)+' · DEGREE</span></div><div class="bus-route" aria-hidden="true"></div><span class="edu-ic">🎓</span><span class="edu-k">Degree</span><h3>'+esc(e.t)+'</h3><p class="edu-org">'+esc(e.org)+'</p><p class="edu-when">'+esc(e.when)+'</p>'+(e.cw?'<p class="cw-h">Relevant coursework</p><div class="s-chips sm">'+e.cw.map(function(x){ return '<span>'+esc(x)+'</span>'; }).join('')+'</div>':'')+'</article>'; }).join('')+'</div>','education','🚌 See at the bus station');
  /* certifications */
  h+=sec('certs','📜','Certifications','Certificates I earned','<div class="s-grid edu-g">'+EDU.map(function(e,i){ return [e,i]; }).filter(function(q){ return q[0].k!=='Degree'; }).map(function(q){ var e=q[0], ip=e.st==='prog'; return '<article class="s-card edu cert'+(ip?' ip':'')+'" style="--c:'+e.c1+'"><span class="edu-ic">🏅</span><span class="edu-k">Certification</span><h3>'+esc(e.t)+'</h3><p class="edu-org">'+esc(e.org)+'</p><p class="edu-when">'+esc(e.when)+'</p></article>'; }).join('')+'</div>','education','🚌 See on the cert route','2');
  /* contact */
  h+=sec('contact','☕','Contact',"Let's talk",'<div class="s-card ct ct-chalk"><div class="ct-l"><h3>Open to full-time SWE, AI/ML and DevOps roles in the US. Open to relocate.</h3><p>I reply within a day. A coffee or chai chat works too ☕🫖</p></div><div class="ct-r">'
    +'<div class="ct-row"><span class="ct-k">Email</span><span class="ct-v" id="sEmail"></span><button type="button" class="sbtn hot sm" id="sCopy">Copy</button><span class="okk" id="sOk" role="status"></span></div>'
    +'<div class="ct-row"><span class="ct-k">GitHub</span><a class="ct-v" href="https://github.com/dylan1011" target="_blank" rel="noopener">github.com/dylan1011 ↗</a></div>'
    +(LINKEDIN?'<div class="ct-row"><span class="ct-k">LinkedIn</span><a class="ct-v" href="'+esc(LINKEDIN)+'" target="_blank" rel="noopener">'+esc(LINKEDIN.replace(/^https?:\/\//,''))+' ↗</a></div>':'')
    +'<div class="ct-row"><span class="ct-k">Website</span><a class="ct-v" href="https://dylanbutelho.vercel.app" target="_blank" rel="noopener">dylanbutelho.vercel.app ↗</a></div></div></div>','contact','☕ See at the coffee & chai cart');
  h+='<footer class="s-foot"><p>This is my portfolio. There is also a 3D island version you can walk around.</p><button type="button" class="sbtn hot" id="sBack2">🏝️ Visit my island: walk around it in 3D</button></footer></div>';
  el.innerHTML=h; $('sEmail').textContent=EMAIL; siteOpen=true; AUD.apply(); siteOpen=false;
  el.hidden=false; el.scrollTop=0; siteOpen=true; keys={}; siteFrom=document.activeElement;
  function go(id){ var t=$('s-'+id); if(t) el.scrollTo({top:t.offsetTop-70,behavior:'smooth'}); }
  [].forEach.call(el.querySelectorAll('[data-to]'),function(b){ b.addEventListener('click',function(e){ e.preventDefault(); go(b.dataset.to); }); });
  [].forEach.call(el.querySelectorAll('[data-proj]'),function(b){ b.addEventListener('click',function(){ openProj(b.dataset.proj); }); });
  [].forEach.call(el.querySelectorAll('[data-isl]'),function(b){ b.addEventListener('click',function(){ closeSite(); goSection(b.dataset.isl,b.dataset.arg!=null?+b.dataset.arg:undefined); }); });
  [].forEach.call(el.querySelectorAll('[data-f]'),function(b){ b.addEventListener('click',function(){ var f=b.dataset.f; [].forEach.call(el.querySelectorAll('[data-f]'),function(x){ x.setAttribute('aria-pressed',x===b?'true':'false'); }); [].forEach.call(el.querySelectorAll('.pc'),function(c){ c.hidden=!(f==='all'||c.dataset.st===f); }); applyLimits(); }); });
  /* at most 3 cards per section; "Show more" opens one section at a time */
  var LIMS=[['about','.about-g > .ab',1],['skills','.sk-g > .skc',1],['projects','.pj-g > .pc',0],['certs','.edu-g > .edu',0]], expandedSec=null;
  function applyLimits(){ LIMS.forEach(function(L){ var sec=$('s-'+L[0]); if(!sec) return; var isOpen=expandedSec===L[0], items=[].slice.call(sec.querySelectorAll(L[1])).filter(function(c){ return !c.hidden; });
    items.forEach(function(c,i){ c.classList.toggle('lim-hide',!isOpen&&i>=3); }); sec.classList.toggle('collapsed',!isOpen);
    var more=Math.max(0,items.length-3), b=sec.querySelector('.s-more'); if(!b) return; b.parentNode.hidden=!more&&!L[2];
    b.innerHTML=isOpen?'Show less ▲':'Show more ▼'+(more?' <small>'+more+' more</small>':''); b.setAttribute('aria-expanded',isOpen?'true':'false'); }); }
  LIMS.forEach(function(L){ var sec=$('s-'+L[0]); if(!sec) return; var row=document.createElement('div'); row.className='s-more-row'; row.innerHTML='<button type="button" class="sbtn s-more" aria-controls="s-'+L[0]+'"></button>'; sec.appendChild(row);
    row.firstChild.addEventListener('click',function(){ expandedSec=expandedSec===L[0]?null:L[0]; applyLimits(); go(L[0]); beep(600,800,.06,'sine',.03); }); });
  applyLimits();
  $('sCopy').addEventListener('click',function(){ copyText(EMAIL,$('sOk')); });
  $('sBurger').addEventListener('click',function(e){ e.stopPropagation(); var m=$('sMenu'), open=m.hidden; m.hidden=!open; $('sBurger').setAttribute('aria-expanded',open?'true':'false'); $('sBurger').setAttribute('aria-label',open?'Close the section menu':'Open the section menu'); if(open){ var f=m.querySelector('a'); if(f) f.focus({preventScroll:true}); } });
  [].forEach.call(el.querySelectorAll('[data-menu]'),function(a){ a.addEventListener('click',sMenuClose); });
  $('sMenuPlay').addEventListener('click',function(){ sMenuClose(); closeSite(); });
  el.addEventListener('click',function(e){ var m=$('sMenu'); if(m&&!m.hidden&&!m.contains(e.target)&&!$('sBurger').contains(e.target)) sMenuClose(); });
  $('sBack').addEventListener('click',closeSite);
  $('sTheme').addEventListener('click',function(){ save.siteTheme=save.siteTheme==='dark'?'light':'dark'; persist(); applySiteTheme(); });
  applySiteTheme(); $('sBack2').addEventListener('click',closeSite); $('sPlay').addEventListener('click',closeSite);
  var links=[].slice.call(el.querySelectorAll('.s-links a')), mlinks=[].slice.call(el.querySelectorAll('.s-menu a'));
  el.onscroll=function(){ var cur=null; links.forEach(function(a){ var t=$('s-'+a.dataset.to); if(t&&t.offsetTop-120<=el.scrollTop) cur=a; }); if(el.scrollTop+el.clientHeight>=el.scrollHeight-4) cur=links[links.length-1]; links.forEach(function(a){ a.classList.toggle('on',a===cur); }); mlinks.forEach(function(a){ a.classList.toggle('on',!!cur&&a.dataset.to===cur.dataset.to); }); };
  try{ el.setAttribute('tabindex','-1'); el.focus({preventScroll:true}); }catch(e){}
  beep(520,780,.12,'sine',.04);
}
function sMenuClose(){ var m=$('sMenu'); if(m&&!m.hidden){ m.hidden=true; $('sBurger').setAttribute('aria-expanded','false'); $('sBurger').setAttribute('aria-label','Open the section menu'); return true; } return false; }
function closeSite(){ if(!siteOpen) return; sMenuClose(); siteOpen=false; $('site').hidden=true; $('site').onscroll=null; AUD.apply(); if(!gameStarted&&!goingSection){ showWelcome(); return; } try{ $('world').focus({preventScroll:true}); }catch(e){} }
var goingSection=false;
function openGuide(){
  openSheet('ISLAND GUIDE','Welcome to the island!','Every place is one part of my resume.',grad('#2fc58f'),
   '<p>Hi! I can send you anywhere. You can also use the bar at the bottom, or follow the signpost by the fountain. The fountain itself is the About me part.</p>'
  +'<div class="cl">'+LOCS.filter(function(l){return l.id!=='plaza';}).map(function(l){ return '<div class="cline"><span>'+l.ic+' '+esc(l.name)+' · '+esc(l.sec)+'</span><button class="pbtn" type="button" data-tp="'+l.id+'">Take me there</button></div>'; }).join('')+'</div>'
  +'<p style="margin-top:12px;font-size:13.5px;color:#5f6480">Tip: jump twice for a flip, and climb the stones on the hill to find the treasure chest. The sky follows the real time in Syracuse.</p>');
  [].forEach.call($('mBody').querySelectorAll('[data-tp]'),function(b){ b.addEventListener('click',function(){ closeModal(); goSection(b.dataset.tp); }); });
}
function teleport(id){
  if(INDOOR) exitRoom(true);
  var L=loc(id); if(!L) return;
  var sp=L.spawn||new THREE.Vector3(L.x,0,L.z+6);
  P.x=sp.x; P.z=sp.z; P.y=groundAt(sp.x,sp.z,50); P.vx=P.vz=P.vy=0; P.emote=null; P.ry=Math.atan2(L.x-sp.x,L.z-sp.z); camYaw=P.ry+Math.PI; camPitch=.38; camT.set(P.x,P.y+1.1,P.z);
  sparkle(P.x,P.y+1,P.z); beep(400,1200,.3,'sine',.05);
}
/* section nav */
(function secnav(){
  var ids=['plaza','about','skills','projects','experience','education','contact'];
  $('secnav').innerHTML=ids.map(function(id){ var L=loc(id); return '<button type="button" data-go="'+id+'" style="--c:'+L.c+'"><span class="ic">'+L.ic+'</span><span class="lbl">'+esc(L.sec)+'</span></button>'; }).join('');
  [].forEach.call($('secnav').querySelectorAll('[data-go]'),function(b){ b.addEventListener('click',function(){ b.blur(); if(ovOpen) closeOv(); if(modalOpen) closeModal(); goSection(b.dataset.go); }); });
})();
function navActive(id){ [].forEach.call($('secnav').querySelectorAll('[data-go]'),function(b){ if(b.dataset.go===id) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); }); }

/* ================= FISHING ================= */
var FISH=[['Bug-free Bass',30],['Null Pointer Pike',20],['Race Condition Carp',15],['Off-by-one Flounder',15],['Merge Conflict Mackerel',12],['Golden LedgerBull Koi',8]];
var fz={c:.5,w:.2,sp:2.6,ph:0,t:0,live:false};
function openFishing(){ P.fishing=true; P.emote=null; openOv('fishov'); newCast(); }
function newCast(){ fz={c:.2+Math.random()*.6,w:.15+Math.random()*.08,sp:2.2+Math.random()*1.4,ph:Math.random()*6,t:0,live:true}; var z=$('fzone'); z.style.left=((fz.c-fz.w/2)*100)+'%'; z.style.width=(fz.w*100)+'%'; $('fres').innerHTML='<small>Wait for it...</small>'; $('freel').hidden=false; $('fagain').hidden=true; }
function fishPos(){ return .5+.46*Math.sin(fz.t*fz.sp+fz.ph); }
function stepFish(dt){ if(ovOpen!=='fishov') return; if(fz.live){ fz.t+=dt; } $('ffish').style.left=(fishPos()*100)+'%'; }
function reel(){
  if(!fz.live){ newCast(); return; }
  fz.live=false; $('freel').hidden=true; $('fagain').hidden=false;
  if(Math.abs(fishPos()-fz.c)<fz.w/2){ var tot=FISH.reduce(function(a,f){return a+f[1];},0), r=Math.random()*tot, f=FISH[0]; for(var i=0;i<FISH.length;i++){ r-=FISH[i][1]; if(r<=0){ f=FISH[i]; break; } }
    save.fish++; save.best=f[0]; persist(); hud(); completeQuest('fish');
    $('fres').innerHTML='You caught a '+esc(f[0])+'!'+(f[1]<10?' ✨ Rare!':'')+'<small>Fish caught so far: '+save.fish+'</small>'; beep(520,1040,.3,'triangle',.06); splash(LAY.dock[0],LAY.dock[1]+15); splash(LAY.dock[0]+.4,LAY.dock[1]+15.1);
  } else { $('fres').innerHTML='It got away! 🐟<small>Try again.</small>'; beep(300,150,.25,'sine',.05); }
}
$('freel').addEventListener('click',reel); $('fagain').addEventListener('click',newCast);

/* ================= QUESTS + COINS ================= */
var QUESTS=[['look','Create your character'],['about','Toss a coin in the Wishing Fountain (About me)'],['skills','Read the menu at the Skill Snack Cart (Skills)'],['project','Open a project at the ice cream cart (Projects)'],['experience','Check your tickets at the Career Car Park (Experience)'],['education','Check the route board at the bus station (Education)'],['contact','Order a coffee or chai chat at the cart (Contact)'],['fish','Catch a fish at the dock'],['lookout','Climb the Lookout Tower and open the chest'],['coins','Collect all 25 coins']];
function allDone(){ return QUESTS.every(function(q){ return save.q[q[0]]; }); }
function completeQuest(id){
  if(save.q[id]) return; save.q[id]=1; persist();
  var q=QUESTS.filter(function(x){return x[0]===id;})[0]; if(q) toast('✅ Quest done: <b>'+esc(q[1])+'</b>',3000);
  $('bQuest').classList.add('dot');
  if(allDone()){ setTimeout(function(){ toast('👑 All quests done! The golden crown is in your wardrobe.',4500); confetti(); },900); }
}
function confetti(){ for(var i=0;i<40;i++){ var m=mesh(partGeo,['#ff6b5b','#ffd23f','#2fa8ff','#8b6cff','#2fc58f'][i%5],P.x,P.y+2.5,P.z); parts.push({m:m,vx:(Math.random()-.5)*8,vy:4+Math.random()*6,vz:(Math.random()-.5)*8,life:1.4}); } beep(523,1046,.5,'triangle',.06); }
function stepCoins(dt,t){
  for(var i=coins.length-1;i>=0;i--){ var c=coins[i]; c.rotation.y+=dt*2.6; c.position.y=c.userData.y+Math.sin(t*2+i)*.15;
    if(Math.abs(P.x-c.position.x)<1.1&&Math.abs(P.z-c.position.z)<1.1&&Math.abs(P.y+1-c.position.y)<1.6){ save.coins.push(c.userData.id); persist(); sparkle(c.position.x,c.position.y,c.position.z); scene.remove(c); coins.splice(i,1); beep(988,1976,.12,'square',.035); hud(); if(save.coins.length>=25) completeQuest('coins'); }
  }
}
function hud(){ $('hudCoins').textContent=save.coins.length; $('hudFish').textContent=save.fish; }
hud();
function openQuests(){
  $('bQuest').classList.remove('dot');
  $('qlist').innerHTML=QUESTS.map(function(q){ var d=!!save.q[q[0]]; return '<div class="quest'+(d?' done':'')+'"><span class="ck">'+(d?'✓':'')+'</span><span>'+esc(q[1])+'</span></div>'; }).join('');
  $('qstats').innerHTML='<span><i class="coin"></i>'+save.coins.length+' / 25 coins</span><span>🐟 '+save.fish+' fish'+(save.best?' · last: '+esc(save.best):'')+'</span><span>'+QUESTS.filter(function(q){return save.q[q[0]];}).length+' / '+QUESTS.length+' quests</span>';
  openOv('questov');
}

/* ================= WARDROBE ================= */
function openWardrobe(){ $('wName').value=save.name; renderWardrobe(); openOv('wardrobe'); }
function renderWardrobe(){
  var L=save.look;
  function sw(key,arr,label){ return '<div class="opt"><b>'+label+'</b><div class="sw">'+arr.map(function(c,i){ return '<button type="button" data-k="'+key+'" data-v="'+i+'" style="background:'+c+'" aria-label="'+label+' '+(i+1)+'" aria-pressed="'+(L[key]===i)+'"></button>'; }).join('')+'</div></div>'; }
  function tx(key,arr,label,lock){ return '<div class="opt"><b>'+label+'</b><div class="sw">'+arr.map(function(n,i){ var locked=lock&&lock(i); return '<button type="button" class="txt" data-k="'+key+'" data-v="'+i+'" aria-pressed="'+(L[key]===i)+'"'+(locked?' disabled title="Finish all quests to unlock"':'')+'>'+(locked?'🔒 ':'')+esc(n)+'</button>'; }).join('')+'</div></div>'; }
  $('wOpts').innerHTML=sw('s',SKIN,'Skin')+tx('hs',HAIRS,'Hair style')+sw('hc',HAIRC,'Hair color')+sw('sh',SHIRT,'Shirt')+sw('pa',PANTS,'Pants')+tx('hat',HATS,'Hat',function(i){ return HATS[i]==='crown'&&!allDone(); })+tx('gl',['No glasses','Glasses'],'Glasses');
  [].forEach.call($('wOpts').querySelectorAll('[data-k]'),function(b){ b.addEventListener('click',function(){ save.look[b.dataset.k]=+b.dataset.v; save.look=cleanLook(save.look); persist(); rebuildMe(); renderWardrobe(); pushPresence(true); }); });
}
$('wName').addEventListener('input',function(){ var n=cleanName($('wName').value); if(n){ save.name=n; persist(); refreshMe(); pushPresence(true); } });
$('wRandom').addEventListener('click',function(){ var l=randomLook(); if(allDone()&&Math.random()<.3) l.hat=4; save.look=l; persist(); rebuildMe(); renderWardrobe(); pushPresence(true); });
onOvOpen=function(id){ if(id==='wardrobe') showcase=true; };
onOvClose=function(id){ if(id==='wardrobe'){ showcase=false; completeQuest('look'); camYaw=P.ry+Math.PI; camPitch=.42; } if(id==='fishov'){ P.fishing=false; } };

/* ================= MAPS ================= */
function drawMap(c,S,big){
  var sc=S/84, cx=S/2, cy=S/2;
  c.clearRect(0,0,S,S); c.fillStyle='#7fd3ff'; c.fillRect(0,0,S,S);
  c.beginPath(); for(var i=0;i<=72;i++){ var a=i/72*Math.PI*2, r=islandR(a)+.5; var x=cx+Math.cos(a)*r*sc, y=cy+Math.sin(a)*r*sc; if(i===0) c.moveTo(x,y); else c.lineTo(x,y); } c.closePath(); c.fillStyle='#f3dca6'; c.fill();
  c.beginPath(); for(var j=0;j<=72;j++){ var a2=j/72*Math.PI*2, r2=islandR(a2)-4; var x2=cx+Math.cos(a2)*r2*sc, y2=cy+Math.sin(a2)*r2*sc; if(j===0) c.moveTo(x2,y2); else c.lineTo(x2,y2); } c.closePath(); c.fillStyle='#86d662'; c.fill();
  c.fillStyle='#5fae48'; c.beginPath(); c.arc(cx+HILL.x*sc,cy+HILL.z*sc,9*sc,0,Math.PI*2); c.fill();
  c.strokeStyle='#e6c58e'; c.lineWidth=3*sc; c.lineCap='round'; PATHS.forEach(function(p){ c.beginPath(); c.moveTo(cx+p[0]*sc,cy+p[1]*sc); c.lineTo(cx+p[2]*sc,cy+p[3]*sc); c.stroke(); });
  c.fillStyle='#b8895a'; c.fillRect(cx+(LAY.dock[0]-1.5)*sc,cy+(LAY.dock[1]-.6)*sc,3*sc,15.6*sc);
  c.fillStyle='#38c6ff'; c.beginPath(); c.arc(cx+LAY.pond[0]*sc,cy+LAY.pond[1]*sc,3.4*sc,0,Math.PI*2); c.fill();
  c.fillStyle='#ff6b5b'; c.strokeStyle='#1f2340'; c.lineWidth=2; var hx0=LAY.cottage[0], hz0=LAY.cottage[1]; c.beginPath(); c.moveTo(cx+hx0*sc,cy+(hz0-3.5)*sc); c.lineTo(cx+(hx0-3)*sc,cy+(hz0-.5)*sc); c.lineTo(cx+(hx0-3)*sc,cy+(hz0+2.5)*sc); c.lineTo(cx+(hx0+3)*sc,cy+(hz0+2.5)*sc); c.lineTo(cx+(hx0+3)*sc,cy+(hz0-.5)*sc); c.closePath(); c.fill(); c.stroke();
  if(big){ c.fillStyle='#1f2340'; c.font='700 13px Fredoka, sans-serif'; c.textAlign='center'; c.fillText('Cottage',cx+hx0*sc,cy+(hz0+5.5)*sc); c.fillText('Pond',cx+LAY.pond[0]*sc,cy+(LAY.pond[1]+6)*sc); }
  LOCS.forEach(function(l){ if(l.id==='plaza') return; c.fillStyle=l.c; c.strokeStyle='#1f2340'; c.lineWidth=big?4:3; c.beginPath(); c.arc(cx+l.x*sc,cy+l.z*sc,(big?13:9)*S/300,0,Math.PI*2); c.fill(); c.stroke();
    if(big){ c.fillStyle='#1f2340'; c.font='700 15px Fredoka, sans-serif'; c.textAlign='center'; c.fillText(l.sec,cx+l.x*sc,cy+l.z*sc-18); } });
  Object.keys(remotes).forEach(function(k){ var r=remotes[k]; c.fillStyle='#ffffff'; c.strokeStyle='#1f2340'; c.lineWidth=2; c.beginPath(); c.arc(cx+r.c.g.position.x*sc,cy+r.c.g.position.z*sc,6*S/300,0,Math.PI*2); c.fill(); c.stroke(); });
  var px=cx+P.x*sc, py=cy+P.z*sc; c.save(); c.translate(px,py); c.rotate(-P.ry+Math.PI); c.fillStyle='#ff6b5b'; c.strokeStyle='#1f2340'; c.lineWidth=2.5; c.beginPath(); c.moveTo(0,-11*S/300); c.lineTo(8*S/300,8*S/300); c.lineTo(-8*S/300,8*S/300); c.closePath(); c.fill(); c.stroke(); c.restore();
}
var miniC=$('mini').getContext('2d');
function openMap(){
  $('places').innerHTML=['plaza','about','skills','projects','experience','education','contact','dock','lookout'].map(loc).map(function(l){ return '<div class="place"><i style="background:'+l.c+'"></i><span>'+esc(l.name)+'<small>'+l.ic+' '+esc(l.sec)+'</small></span><button class="go" type="button" data-tp="'+l.id+'">Go</button></div>'; }).join('');
  [].forEach.call($('places').querySelectorAll('[data-tp]'),function(b){ b.addEventListener('click',function(){ closeOv(); goSection(b.dataset.tp); }); });
  openOv('mapov'); drawMap($('bigmap').getContext('2d'),600,true);
}

/* ================= MULTIPLAYER (room presence) ================= */
var room=null, remotes={}, lastPush=0, pushedKey='';
var ANIMS=['idle','walk','run','jump','fall','flip','wave','dance','sit','cheer','fish'];
function pushPresence(force){
  if(!room) return; var now=performance.now(); if(!force&&now-lastPush<90) return;
  var pp=INDOOR&&SPOTS.cottageOut?SPOTS.cottageOut.p:P; var data={v:1,n:save.name,l:save.look,p:[+pp.x.toFixed(2),+pp.y.toFixed(2),+pp.z.toFixed(2)],r:+P.ry.toFixed(2),a:ANIMS.indexOf(P.anim||'idle'),f:+P.flip.toFixed(2),c:mySay.i,ct:mySay.t};
  var key=JSON.stringify(data); if(key===pushedKey&&!force) return; pushedKey=key; lastPush=now;
  room.presence(data).catch(function(){});
}
function num(v,lo,hi,d){ v=+v; return isFinite(v)?Math.max(lo,Math.min(hi,v)):d; }
function onPeers(ch){
  var seen={};
  ch.peers.forEach(function(p){
    if(p.isMe&&p.sameTab) return; if(p.kind!=='viewer') return;
    var s=p.presence||{}; if(!s.p||!Array.isArray(s.p)) return;
    seen[p.peer]=1;
    var r=remotes[p.peer], look=cleanLook(s.l), name=cleanName(s.n)||'Visitor';
    var lk=JSON.stringify(look);
    if(!r){ r=remotes[p.peer]={c:makeChar(look),lk:lk,tag:makeTag('',name),bub:makeBubble(),tx:0,ty:0,tz:0,ry:0,a:'idle',f:0,ct:0,first:true}; }
    else if(r.lk!==lk){ var pos=r.c.g.position.clone(); disposeChar(r.c); r.c=makeChar(look); r.c.g.position.copy(pos); r.lk=lk; }
    r.tag.textContent=name; if(p.isMe){ var y=document.createElement('small'); y.textContent='(your other tab)'; r.tag.appendChild(y); } else if(p.guest){ var y2=document.createElement('small'); y2.textContent='guest'; r.tag.appendChild(y2); }
    r.tx=num(s.p[0],-90,90,0); r.ty=num(s.p[1],-10,40,0); r.tz=num(s.p[2],-90,90,0); r.ry=num(s.r,-20,20,0); r.a=ANIMS[Math.floor(num(s.a,0,ANIMS.length-1,0))]||'idle'; r.f=num(s.f,0,1,0);
    if(r.first){ r.c.g.position.set(r.tx,r.ty,r.tz); r.first=false; }
    var ci=Math.floor(num(s.c,-1,PHRASES.length-1,-1)), ct=num(s.ct,0,1e15,0);
    if(ci>=0&&ct!==r.ct){ r.ct=ct; if(Date.now()-ct<8000) showBubble(r.bub,PHRASES[ci]); }
  });
  Object.keys(remotes).forEach(function(k){ if(!seen[k]){ var r=remotes[k]; disposeChar(r.c); r.tag.remove(); r.bub.remove(); delete remotes[k]; } });
  $('hudOnline').textContent=1+Object.keys(remotes).length;
}
function stepRemotes(dt){
  Object.keys(remotes).forEach(function(k){ var r=remotes[k], g=r.c.g, k2=Math.min(1,dt*10);
    var ox=g.position.x, oz=g.position.z; g.position.x+=(r.tx-g.position.x)*k2; g.position.y+=(r.ty-g.position.y)*k2; g.position.z+=(r.tz-g.position.z)*k2;
    var d=r.ry-g.rotation.y; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; g.rotation.y+=d*k2;
    animChar(r.c,r.a,dt,Math.hypot(g.position.x-ox,g.position.z-oz)/Math.max(dt,1e-3),r.a==='flip'?r.f:0);
    r.c.shadow.position.set(g.position.x,groundAt(g.position.x,g.position.z,g.position.y)+.03,g.position.z);
  });
}
try{ var RT=(window.IslandRealtime&&IslandRealtime.enabled())?window.IslandRealtime:window.claude; if(RT&&typeof RT.use==='function'){ RT.use('room').then(function(r){ if(!r) return; room=r; r.onPeers(onPeers,function(){}); pushPresence(true); }).catch(function(){}); } }catch(e){}

/* ================= TAGS ================= */
var v3=new THREE.Vector3(), W=0, H=0;
function placeEl(el,x,y,z){ v3.set(x,y,z).project(camera); if(v3.z>1||v3.z<-1){ el.style.display='none'; return false; } var sx=(v3.x*.5+.5)*W, sy=(-v3.y*.5+.5)*H; el.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) translate(-50%,-100%)'; return true; }
function stepTags(){
  var now=performance.now();
  function one(tag,bub,g,showTag,h){ h=h||2.3; var vis=placeEl(tag,g.position.x,g.position.y+h,g.position.z); tag.style.display=vis&&showTag?'block':'none';
    if(bub._until&&now<bub._until&&vis){ bub.style.display='block'; placeEl(bub,g.position.x,g.position.y+h+.55,g.position.z); } else bub.style.display='none'; }
  one(myTag,myBubble,me.g,true);
  NPCS.forEach(function(n,i){ var d=Math.hypot(P.x-n.c.g.position.x,P.z-n.c.g.position.z); one(n.tag,n.bub,n.c.g,d<(n.vendor||i===0?22:12),n.h); });
  ANIMALS.forEach(function(a){ if(a.dP<7&&!FX.id){ var v=placeEl(a.tag,a.m.g.position.x,a.m.g.position.y+a.tagH,a.m.g.position.z); a.tag.style.display=v?'block':'none'; } else a.tag.style.display='none'; });
  Object.keys(remotes).forEach(function(k){ var r=remotes[k]; if(INDOOR){ r.tag.style.display='none'; r.bub.style.display='none'; return; } one(r.tag,r.bub,r.c.g,true); });
}

/* ================= WELCOME ================= */
$('welName').value=save.seen?save.name:'';
if(save.seen){ $('welWho').textContent='Welcome back, '+save.name+'! Your character and progress are saved in this browser.'; $('welCreate').textContent='🎨 Change my look'; }
else $('welWho').textContent='Tip: your character and progress are saved in this browser.';
function takeName(){ var n=cleanName($('welName').value); if(n){ save.name=n; } save.seen=true; persist(); refreshMe(); }
function startPlay(){ takeName(); closeWelcome(); }
function closeWelcome(){ $('welcome').hidden=true; ovOpen=null; beginGame(false); if(!save.skyTip){ save.skyTip=1; persist(); setTimeout(function(){ toast('🌤️ Tip: tap <b>Sky</b> at the top (or press K) to change the weather and the time of day.',5200); },4300); } }
var TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&!matchMedia('(pointer:fine)').matches);
function renderControls(){
  var rows=TOUCH?[['🕹️','Joystick (bottom left)','walk around'],['👆','Drag the screen','look around'],['🟡','JUMP button','jump, tap twice to flip'],['🔵','E button','open places, talk, kick the ball']]
    :[['⌨️','W A S D','walk (hold Shift to run)'],['🖱️','Click the island','look around with the mouse, like an open-world game'],['⎋','Esc','get your cursor back'],['⬅️','Arrow keys','look left, right, up and down'],['␣','Space / E','jump · open places and talk']];
  $('welCtl').innerHTML='<b>'+(TOUCH?'📱 On a phone or tablet':'💻 On a laptop or PC')+'</b>'+rows.map(function(r){ return '<div class="ctl-r"><span class="ctl-i">'+r[0]+'</span><kbd>'+esc(r[1])+'</kbd><span>'+esc(r[2])+'</span></div>'; }).join('');
}
renderControls();
var gameStarted=false;
function showWelcome(){ renderControls(); $('welcome').hidden=false; ovOpen='welcome'; var f=$('welPlay'); if(f) f.focus(); }
function beginGame(quiet){ if(gameStarted) return; gameStarted=true; save.seen=true; persist(); AUD.unlock(); if(save.music) MUSIC.start(); AUD.apply(); pushPresence(true);
  if(!quiet){ toast('Welcome, <b>'+esc(save.name)+'</b>! '+(TOUCH?'Use the joystick to walk and drag to look around.':'WASD to walk. Click the island for mouse look, Esc frees the cursor.'),4600); } }
$('welPlay').addEventListener('click',startPlay);
$('welCreate').addEventListener('click',function(){ takeName(); $('welcome').hidden=true; ovOpen=null; openWardrobe(); });
$('welQuick').addEventListener('click',function(){ $('welcome').hidden=true; ovOpen=null; openSite(); });

/* ================= LOOP ================= */
function resize(){ W=innerWidth; H=innerHeight; renderer.setSize(W,H,false); camera.aspect=W/H; camera.updateProjectionMatrix(); }
addEventListener('resize',resize); resize();
camYaw=0;
var clock=new THREE.Clock(), T=0, miniT=0, waveT=0;
/* ================= DylanOS: the computer in the room =================
   A small macOS-style desktop: menu bar, dock, windows you can drag, close,
   minimise and zoom. Three apps: Code (IDE + terminal like my portfolio site),
   Music (tracks, sound on/off, volume) and Finder (files, projects, socials).
   Plus a Contact Me page. Everything reads from the same content data. */
var osOpen=false;
var OS=(function(){
  var root=$('os'), wins=$('osWins'), zc=20, open={}, count=0, hist=[], hIdx=0, matrixT=null;
  var GH='https://github.com/dylan1011', WEB='https://dylanbutelho.vercel.app';
  var PERSON=(typeof CONTENT!=='undefined'&&CONTENT.person)||{name:'Dylan Clement Butelho',title:'Software Engineer',openTo:'Full-time SWE, AI/ML and DevOps roles in the US'};
  function E(tag,cls,html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
  function link(href,txt){ return '<a href="'+esc(href)+'" target="_blank" rel="noopener">'+esc(txt)+'</a>'; }
  function bare(u){ return String(u).replace(/^https?:\/\/(www\.)?/,'').replace(/^mailto:/,'').replace(/\/$/,''); }
  function small(){ return innerWidth<720; }

  /* ---------- windows ---------- */
  function focusWin(w){ w.style.zIndex=++zc; [].forEach.call(wins.children,function(x){ x.classList.toggle('front',x===w); }); $('osApp').textContent=w.dataset.title; dockState(); }
  function closeWin(id){ var w=open[id]; if(!w) return; w.remove(); delete open[id]; if(id==='code'&&matrixT){ clearInterval(matrixT); matrixT=null; } dockState(); var top=null, z=-1; Object.keys(open).forEach(function(k){ var o=open[k]; if(!o.hidden&&+o.style.zIndex>z){ z=+o.style.zIndex; top=o; } }); $('osApp').textContent=top?top.dataset.title:'Finder'; }
  function win(id,title,cls,html,w,h){
    if(open[id]){ open[id].hidden=false; focusWin(open[id]); return open[id]; }
    var el=E('section','os-win '+(cls||'')); el.dataset.title=title; el.dataset.id=id; el.setAttribute('role','dialog'); el.setAttribute('aria-label',title);
    el.innerHTML='<header class="os-tb"><span class="os-lights"><button type="button" class="l-r" aria-label="Close '+esc(title)+'"></button><button type="button" class="l-y" aria-label="Minimise"></button><button type="button" class="l-g" aria-label="Zoom"></button></span><b>'+esc(title)+'</b></header><div class="os-wb">'+html+'</div>';
    var n=count++%6;
    if(!small()){ el.style.width=Math.min(w,innerWidth-40)+'px'; el.style.height=Math.min(h,innerHeight-120)+'px'; el.style.left=Math.max(10,(innerWidth-Math.min(w,innerWidth-40))/2-90+n*36)+'px'; el.style.top=(48+n*26)+'px'; }
    el.addEventListener('pointerdown',function(){ focusWin(el); });
    el.querySelector('.l-r').addEventListener('click',function(e){ e.stopPropagation(); closeWin(id); });
    el.querySelector('.l-y').addEventListener('click',function(e){ e.stopPropagation(); el.hidden=true; dockState(); });
    el.querySelector('.l-g').addEventListener('click',function(e){ e.stopPropagation(); el.classList.toggle('max'); });
    var tb=el.querySelector('.os-tb'), drag=null;
    tb.addEventListener('dblclick',function(){ el.classList.toggle('max'); });
    tb.addEventListener('pointerdown',function(e){ if(e.target.closest('button')||small()||el.classList.contains('max')) return; drag={x:e.clientX-el.offsetLeft,y:e.clientY-el.offsetTop,id:e.pointerId}; try{ tb.setPointerCapture(e.pointerId); }catch(_){} });
    tb.addEventListener('pointermove',function(e){ if(!drag||e.pointerId!==drag.id) return; el.style.left=Math.max(-el.offsetWidth+80,Math.min(innerWidth-80,e.clientX-drag.x))+'px'; el.style.top=Math.max(28,Math.min(innerHeight-60,e.clientY-drag.y))+'px'; });
    tb.addEventListener('pointerup',function(){ drag=null; });
    wins.appendChild(el); open[id]=el; focusWin(el); return el;
  }
  function dockState(){ [].forEach.call(root.querySelectorAll('[data-app]'),function(b){ b.classList.toggle('running',!!open[b.dataset.app]); }); }

  /* ---------- Contact Me page ---------- */
  function contactApp(){
    var rows=[['✉️','Email','mailto:'+EMAIL,EMAIL],['🐙','GitHub',GH,bare(GH)]];
    if(LINKEDIN) rows.push(['💼','LinkedIn',LINKEDIN,bare(LINKEDIN)]);
    rows.push(['🌐','Website',WEB,bare(WEB)]);
    var html='<div class="os-contact"><div class="oc-av">D</div><h2>'+esc(PERSON.name)+'</h2><p class="oc-role">'+esc(PERSON.title)+' · '+esc(LOCATION)+'</p><p class="oc-open">🟢 Open to '+esc(PERSON.openTo)+'</p>'
      +'<div class="oc-list">'+rows.map(function(r){ return '<a class="oc-row" href="'+esc(r[2])+'" target="_blank" rel="noopener"><span class="oc-ic">'+r[0]+'</span><span><b>'+r[1]+'</b><small>'+esc(r[3])+'</small></span><span class="oc-go">↗</span></a>'; }).join('')+'</div>'
      +'<button type="button" class="os-btn" id="ocCopy">📋 Copy email</button><span class="okk" id="ocOk" role="status"></span></div>';
    var w=win('contact','Contact Me','light',html,460,560);
    var b=w.querySelector('#ocCopy'); if(b&&!b._on){ b._on=1; b.addEventListener('click',function(){ copyText(EMAIL,w.querySelector('#ocOk')); }); }
  }

  /* ---------- Finder ---------- */
  var FOLDERS={
    Socials:function(){ var a=[['🐙','GitHub',GH],['✉️','Email','mailto:'+EMAIL],['🌐','Portfolio',WEB]]; if(LINKEDIN) a.splice(1,0,['💼','LinkedIn',LINKEDIN]); return a.map(function(x){ return {ic:x[0],name:x[1],href:x[2]}; }); },
    Documents:function(){ return [{ic:'📇',name:'Contact Me.page',act:'contact'},{ic:'📄',name:'Resume.pdf',act:'resume'},{ic:'📝',name:'About Me.txt',act:'about'}]; },
    Projects:function(){ return PJ.map(function(p){ return {ic:p.st==='prog'?'🚧':p.st==='arch'?'🗄️':'📦',name:p.t,act:'proj:'+p.id}; }); },
    Desktop:function(){ return [{ic:'📁',name:'Projects',act:'go:Projects'},{ic:'📁',name:'Socials',act:'go:Socials'},{ic:'📇',name:'Contact Me.page',act:'contact'},{ic:'📄',name:'Resume.pdf',act:'resume'}]; }
  };
  function finderApp(folder){
    folder=folder||'Socials';
    var html='<div class="fd"><aside class="fd-side"><small>Favorites</small>'+['Desktop','Documents','Projects','Socials'].map(function(f){ return '<button type="button" data-f="'+f+'"'+(f===folder?' class="on"':'')+'>'+({Desktop:'🖥️',Documents:'📂',Projects:'📁',Socials:'🌐'}[f])+' '+f+'</button>'; }).join('')+'</aside>'
      +'<div class="fd-main"><div class="fd-path">📁 Dylan › '+esc(folder)+'</div><div class="fd-grid">'+FOLDERS[folder]().map(function(it){ return it.href?'<a class="fd-item" href="'+esc(it.href)+'" target="_blank" rel="noopener"><span>'+it.ic+'</span>'+esc(it.name)+'</a>':'<button type="button" class="fd-item" data-act="'+esc(it.act)+'"><span>'+it.ic+'</span>'+esc(it.name)+'</button>'; }).join('')+'</div><p class="fd-hint">'+(folder==='Socials'?'Links open in a new tab.':folder==='Projects'?'Double-click or tap a project to open it.':'Tap a file to open it.')+'</p></div></div>';
    var w=win('finder','Finder','light',html,640,440);
    w.querySelector('.os-wb').innerHTML=html;
    [].forEach.call(w.querySelectorAll('[data-f]'),function(b){ b.addEventListener('click',function(){ finderApp(b.dataset.f); }); });
    [].forEach.call(w.querySelectorAll('[data-act]'),function(b){ b.addEventListener('click',function(){ act(b.dataset.act); }); });
  }
  function act(a){
    if(a==='contact') contactApp();
    else if(a==='resume'){ previewApp(); }
    else if(a==='about') win('about','About Me.txt','light','<div class="os-txt"><p>'+esc(SUMMARY)+'</p></div>',560,460);
    else if(a.indexOf('proj:')===0) openProj(a.slice(5));
    else if(a.indexOf('go:')===0) finderApp(a.slice(3));
  }

  /* ---------- Music ---------- */
  function musicApp(){
    var html='<div class="mu"><aside class="mu-side"><small>Library</small><button type="button" class="on">🎵 Island tracks</button><small>Settings</small><div class="mu-tg"><span>Music</span><button type="button" class="os-sw" data-sw="music" aria-pressed="'+!!save.music+'"><i></i></button></div><div class="mu-tg"><span>Sound effects</span><button type="button" class="os-sw" data-sw="sound" aria-pressed="'+!!save.sound+'"><i></i></button></div></aside>'
      +'<div class="mu-main"><h3>Island tracks</h3><p class="mu-sub">Made live in your browser. Pick one to play.</p><div class="mu-list">'+MUSIC.tracks.map(function(t,i){ var on=save.track===t.id; return '<button type="button" class="mu-row'+(on?' on':'')+'" data-trk="'+t.id+'"><span class="mu-n">'+(on&&save.music?'▶':i+1)+'</span><span class="mu-art" style="--k:'+['#22c55e','#6366f1','#ec4899','#f59e0b'][i]+'">'+t.ic+'</span><span class="mu-t"><b>'+esc(t.name)+'</b><small>DylanOS · '+t.bpm+' BPM</small></span></button>'; }).join('')+'</div>'
      +'<div class="mu-now"><button type="button" class="mu-play" id="muPlay" aria-label="Play or pause">'+(save.music?'⏸':'▶')+'</button><div class="mu-np"><b>'+esc((MUSIC.tracks.filter(function(t){ return t.id===save.track; })[0]||MUSIC.tracks[0]).name)+'</b><small>'+(save.music?'Playing':'Paused')+'</small></div>'
      +'<label>🎵<input type="range" min="0" max="1" step="0.05" value="'+save.musVol+'" data-vol="musVol" aria-label="Music volume"></label><label>🔊<input type="range" min="0" max="1" step="0.05" value="'+save.sfxVol+'" data-vol="sfxVol" aria-label="Sound volume"></label></div></div></div>';
    var w=win('music','Music','light mu-win',html,640,460);
    w.querySelector('.os-wb').innerHTML=html;
    function redo(){ AUD.apply(); sndSet(); musicApp(); }
    [].forEach.call(w.querySelectorAll('[data-trk]'),function(b){ b.addEventListener('click',function(){ save.music=true; MUSIC.pick(b.dataset.trk); AUD.unlock(); if(!MUSIC.playing) MUSIC.start(); redo(); }); });
    [].forEach.call(w.querySelectorAll('[data-sw]'),function(b){ b.addEventListener('click',function(){ var k=b.dataset.sw; save[k]=!save[k]; persist(); AUD.unlock(); if(k==='music'){ if(save.music) MUSIC.start(); else MUSIC.stop(); } redo(); }); });
    w.querySelector('#muPlay').addEventListener('click',function(){ save.music=!save.music; persist(); AUD.unlock(); if(save.music) MUSIC.start(); else MUSIC.stop(); redo(); });
    [].forEach.call(w.querySelectorAll('[data-vol]'),function(r){ r.addEventListener('input',function(){ save[r.dataset.vol]=+r.value; persist(); AUD.apply(); }); });
  }

  /* ---------- Code: editor + terminal ---------- */
  var CMDS=[['','// ──── Terminal Commands ────────────'],['',''],['','// Quick actions'],['whoami','about me'],['status',"what I'm doing now"],['projects',"things I've built"],['contact','email, github, linkedin'],['resume','view and download my resume (PDF)'],['',''],['','// Discover more'],['help','show important commands'],['list','list all commands'],['search','search <term>'],['skills','my tech stack'],['experience','where I worked'],['education','degrees and certs'],['',''],['','// Just for fun'],['coffee','brew a cup'],['chai','brew some chai'],['matrix','enter the matrix'],['dice','roll a dice'],['music','on, off or next'],['weather','see or change the sky'],['clear','clear the terminal']];
  function pyLines(){ return [
    ['c','# contact.py'],['k','from','dylan','import','Engineer'],['',''],['p','dylan = Engineer('],['a','name','"'+PERSON.name+'"'],['a','role','"'+PERSON.title+'"'],['a','location','"'+LOCATION+'"'],['p',')'],['',''],['p','contact = {'],
    ['d','email',EMAIL,'mailto:'+EMAIL],['d','github',bare(GH),GH]].concat(LINKEDIN?[['d','linkedin',bare(LINKEDIN),LINKEDIN]]:[]).concat([['d','website',bare(WEB),WEB],['p','}'],['',''],['k','if','__name__ == "__main__":',''],['m','    dylan.say_hi(contact)','# open to full-time roles']]); }
  function edShell(){ return CMDS.map(function(l,i){ var body=l[0]?'<button type="button" class="ed-cmd" data-run="'+l[0]+'">'+l[0]+'</button> <i>// '+esc(l[1])+'</i>':(l[1]?'<i>'+esc(l[1])+'</i>':''); return '<div class="ed-l" data-ln="'+(i+1)+'"><span class="ed-n">'+(i+1)+'</span><span class="ed-c">'+body+'</span></div>'; }).join(''); }
  function edPy(){ return pyLines().map(function(l,i){ var b='';
      if(l[0]==='c') b='<i>'+esc(l[1])+'</i>';
      else if(l[0]==='k'&&l[1]==='from') b='<span class="kw">from</span> '+l[2]+' <span class="kw">import</span> <span class="ty">'+l[4]+'</span>';
      else if(l[0]==='k') b='<span class="kw">if</span> '+esc(l[2]);
      else if(l[0]==='a') b='    '+l[1]+'=<span class="st">'+esc(l[2])+'</span>,';
      else if(l[0]==='d') b='    <span class="st">"'+l[1]+'"</span>: <a class="st" href="'+esc(l[3])+'" target="_blank" rel="noopener">"'+esc(l[2])+'"</a>,';
      else if(l[0]==='m') b=esc(l[1])+'  <i>'+esc(l[2])+'</i>';
      else b=esc(l[1]||'');
      return '<div class="ed-l" data-ln="'+(i+1)+'"><span class="ed-n">'+(i+1)+'</span><span class="ed-c">'+b+'</span></div>'; }).join(''); }
  function codeApp(){
    if(open.code){ open.code.hidden=false; focusWin(open.code); var ti=open.code.querySelector('#tIn'); if(ti) ti.focus(); return; }
    var html='<div class="ide"><div class="ide-top"><div class="ide-tabs"><button type="button" class="ide-tab on" data-tab="sh">commands.sh</button><button type="button" class="ide-tab" data-tab="py">contact.py</button></div><div class="ide-crumb">dylan › <span>DylanButelho</span> › <span id="ideCrumb">commands</span></div></div>'
      +'<div class="ide-ed" id="ideEd">'+edShell()+'</div>'
      +'<div class="ide-panel"><div class="ide-ptabs"><button type="button" data-p="problems">PROBLEMS</button><button type="button" data-p="output">OUTPUT</button><button type="button" class="on" data-p="terminal">TERMINAL</button><button type="button" data-p="debug">DEBUG CONSOLE</button><span class="ide-bash">BASH</span></div>'
      +'<div class="ide-term" id="ideTerm"><div class="t-out" id="tOut"></div><label class="t-line"><span class="t-ps">$</span><input id="tIn" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal input"></label></div><div class="ide-alt" id="ideAlt" hidden></div></div>'
      +'<div class="ide-status"><span>⎇ main</span><span id="ideLang">✓ Shell Script</span><span>0 errors, 0 warnings</span><span class="sp"></span><span id="ideLn">Ln 1, Col 1</span><span>UTF-8</span><span>Spaces: 2</span></div></div>';
    var w=win('code','Code · DylanButelho','dark ide-win',html,960,640);
    var out=w.querySelector('#tOut'), inp=w.querySelector('#tIn'), ed=w.querySelector('#ideEd');
    function print(h,cls){ var d=E('div','t-row'+(cls?' '+cls:''),h); out.appendChild(d); var term=w.querySelector('#ideTerm'); term.scrollTop=term.scrollHeight; return d; }
    print('<span class="t-dim">dylan@portfolio</span> <span class="t-blue">~/portfolio</span> <span class="t-dim">(main)</span>');
    print('<span class="t-blue">Welcome! Type "help" for essentials, "list" for all commands, or "search &lt;term&gt;".</span>');
    print('<span class="t-dim">$ whoami, skills, coffee, matrix, dice...</span>');
    function run(raw){
      var line=String(raw||'').trim(); print('<span class="t-green">$</span> '+esc(line),'t-echo'); if(!line) return;
      hist.push(line); hIdx=hist.length;
      var parts=line.split(/\s+/), cmd=parts[0].toLowerCase(), arg=parts.slice(1).join(' ');
      var f=TERM[cmd]; if(f) f(arg,print); else print('<span class="t-red">command not found: '+esc(cmd)+'</span>. Try <b>help</b>.');
    }
    w._run=run;
    inp.addEventListener('keydown',function(e){
      if(e.key==='Enter'){ run(inp.value); inp.value=''; }
      else if(e.key==='ArrowUp'){ e.preventDefault(); if(hIdx>0){ hIdx--; inp.value=hist[hIdx]; } }
      else if(e.key==='ArrowDown'){ e.preventDefault(); if(hIdx<hist.length-1){ hIdx++; inp.value=hist[hIdx]; } else { hIdx=hist.length; inp.value=''; } }
      else if(e.key==='Tab'){ e.preventDefault(); var v=inp.value.toLowerCase(), m=Object.keys(TERM).filter(function(k){ return k.indexOf(v)===0; }); if(m.length===1) inp.value=m[0]+' '; else if(m.length>1) print('<span class="t-dim">'+m.join('  ')+'</span>'); }
    });
    function wireEd(){ [].forEach.call(ed.querySelectorAll('.ed-l'),function(l){ l.addEventListener('click',function(){ [].forEach.call(ed.querySelectorAll('.ed-l'),function(x){ x.classList.toggle('cur',x===l); }); w.querySelector('#ideLn').textContent='Ln '+l.dataset.ln+', Col 1'; }); });
      [].forEach.call(ed.querySelectorAll('[data-run]'),function(b){ b.addEventListener('click',function(){ showPanel('terminal'); run(b.dataset.run); inp.focus({preventScroll:true}); }); }); }
    wireEd();
    [].forEach.call(w.querySelectorAll('[data-tab]'),function(t){ t.addEventListener('click',function(){ var py=t.dataset.tab==='py'; [].forEach.call(w.querySelectorAll('[data-tab]'),function(x){ x.classList.toggle('on',x===t); }); ed.innerHTML=py?edPy():edShell(); wireEd(); w.querySelector('#ideCrumb').textContent=py?'contact':'commands'; w.querySelector('#ideLang').textContent=py?'✓ Python':'✓ Shell Script'; }); });
    function showPanel(p){ [].forEach.call(w.querySelectorAll('[data-p]'),function(x){ x.classList.toggle('on',x.dataset.p===p); }); var alt=w.querySelector('#ideAlt'), term=w.querySelector('#ideTerm');
      term.hidden=p!=='terminal'; alt.hidden=p==='terminal';
      alt.innerHTML=p==='problems'?'<p class="t-green">✓ No problems have been detected in the workspace.</p>':p==='output'?'<p class="t-dim">[build] content.js ok · 9 projects · 2 jobs · 7 education entries</p><p class="t-dim">[build] island ready</p><p class="t-green">✓ Build finished, 0 errors, 0 warnings</p>':'<p class="t-dim">Nothing to debug here. Everything is working ✓</p>'; }
    [].forEach.call(w.querySelectorAll('[data-p]'),function(b){ b.addEventListener('click',function(){ showPanel(b.dataset.p); }); });
    w.querySelector('#ideTerm').addEventListener('click',function(e){ if(!e.target.closest('a')) inp.focus({preventScroll:true}); });
    if(!small()) setTimeout(function(){ inp.focus({preventScroll:true}); },60);
  }
  var STL2={prog:'in progress',ship:'shipped',arch:'archived'};
  var TERM={
    help:function(a,p){ p('<b>Essentials</b>'); [['whoami','about me'],['status',"what I'm doing now"],['projects',"things I've built"],['open &lt;project&gt;','read one project'],['contact','email, github, linkedin'],['resume','open my resume'],['list','every command']].forEach(function(r){ p('  <span class="t-yel">'+r[0]+'</span> <span class="t-dim">· '+r[1]+'</span>'); }); },
    list:function(a,p){ p('<span class="t-yel">'+Object.keys(TERM).sort().join('  ')+'</span>'); },
    whoami:function(a,p){ p('<b>'+esc(PERSON.name)+'</b> · '+esc(PERSON.title)); p(esc(SUMMARY.split('. ')[0]+'.')); p('<span class="t-dim">'+esc(LOCATION)+'</span>'); },
    status:function(a,p){ p('🟢 Open to '+esc(PERSON.openTo)+'. Open to relocate.'); p('<span class="t-dim">M.S. Computer Science, Syracuse University, May 2026. Building LedgerBull (in progress).</span>'); },
    projects:function(a,p){ PJ.forEach(function(x){ p('<span class="t-yel">'+esc(x.id)+'</span> <span class="t-dim">['+STL2[x.st]+']</span> '+esc(x.line||x.sub||'')); }); p('<span class="t-dim">Type</span> open &lt;name&gt; <span class="t-dim">to read one, for example</span> open ledgerbull'); },
    open:function(a,p){ var q=a.toLowerCase().replace(/\s+/g,''); var x=PJ.filter(function(y){ return y.id===q||y.t.toLowerCase().replace(/\s+/g,'').indexOf(q)===0; })[0]; if(!q||!x){ p('<span class="t-red">No project called "'+esc(a)+'".</span> Try <b>projects</b>.'); return; } p('Opening <b>'+esc(x.t)+'</b>...'); openProj(x.id); },
    contact:function(a,p){ p('✉️  '+link('mailto:'+EMAIL,EMAIL)); p('🐙 '+link(GH,bare(GH))); if(LINKEDIN) p('💼 '+link(LINKEDIN,bare(LINKEDIN))); p('🌐 '+link(WEB,bare(WEB))); contactApp(); },
    resume:function(a,p){ p('📄 Opening <b>Dylan_Clement_Butelho_Master_Resume.pdf</b>. Use <b>⬇ Download PDF</b> to save it.'); previewApp(); },
    skills:function(a,p){ SK.forEach(function(gp){ p('<span class="t-yel">'+esc(gp.g)+'</span> <span class="t-dim">·</span> '+esc(gp.s.join(', '))); }); },
    experience:function(a,p){ JOBS.forEach(function(j){ p('<b>'+esc(j.org)+'</b> · '+esc(j.role)+' <span class="t-dim">· '+esc(j.from)+' – '+esc(j.to)+'</span>'); }); },
    education:function(a,p){ EDU.forEach(function(e){ p((e.k==='Degree'?'🎓 ':'📜 ')+(e.st==='prog'?'<i class="t-dim">'+esc(e.t)+' (In Progress)</i>':'<b>'+esc(e.t)+'</b>')+' <span class="t-dim">· '+esc(e.org)+(e.k==='Degree'?' · '+esc(e.when):'')+'</span>'); }); },
    search:function(a,p){ var q=a.toLowerCase().trim(); if(!q){ p('Usage: search &lt;term&gt;, for example <b>search docker</b>'); return; } var hits=[];
      PJ.forEach(function(x){ if((x.t+' '+x.tags.join(' ')+' '+(x.ctx||'')).toLowerCase().indexOf(q)>-1) hits.push('📦 '+esc(x.t)+' <span class="t-dim">(open '+x.id+')</span>'); });
      SK.forEach(function(gp){ gp.s.forEach(function(s){ if(s.toLowerCase().indexOf(q)>-1) hits.push('🧰 '+esc(s)+' <span class="t-dim">· '+esc(gp.g)+'</span>'); }); });
      JOBS.forEach(function(j){ if((j.org+' '+j.role+' '+j.pts.join(' ')).toLowerCase().indexOf(q)>-1) hits.push('💼 '+esc(j.org)+' <span class="t-dim">· '+esc(j.role)+'</span>'); });
      EDU.forEach(function(e){ if((e.t+' '+e.org).toLowerCase().indexOf(q)>-1) hits.push((e.k==='Degree'?'🎓 ':'📜 ')+esc(e.t)); });
      if(!hits.length) p('<span class="t-dim">No results for "'+esc(a)+'".</span>'); else { p('<span class="t-green">'+hits.length+' result'+(hits.length>1?'s':'')+' for "'+esc(a)+'"</span>'); hits.slice(0,20).forEach(function(h){ p('  '+h); }); } },
    coffee:function(a,p){ p('<pre class="t-art">    ( (\n     ) )\n  ........\n  |      |]\n  \\      /\n   `----\'</pre>'); p('☕ Coffee is ready. Let\'s talk: <b>contact</b>'); },
    chai:function(a,p){ p('<pre class="t-art">   ~  ~\n  .-----.\n  | chai |]\n  `-----\'</pre>'); p('🫖 Masala chai, extra ginger.'); },
    dice:function(a,p){ var n=1+Math.floor(Math.random()*6), F=['','  ·  ','·   ·','·  ·  ·','· · · ·','· · ·  · ·','· · · · · ·']; p('🎲 You rolled a <b>'+n+'</b>  <span class="t-dim">['+F[n]+']</span>'); },
    matrix:function(a,p){ var row=p('<pre class="t-matrix"></pre>').firstChild, chars='01アイウエオカキクケコサシスセソ{}<>/=;', k=0; if(matrixT) clearInterval(matrixT);
      function frame(){ var lines=[]; for(var r=0;r<6;r++){ var s=''; for(var c=0;c<46;c++) s+=Math.random()<.5?chars[Math.floor(Math.random()*chars.length)]:' '; lines.push(s); } row.textContent=lines.join('\n'); }
      if(RM){ frame(); return; } matrixT=setInterval(function(){ frame(); if(++k>36){ clearInterval(matrixT); matrixT=null; row.textContent+='\n\nWake up, visitor... follow the white rabbit 🐇'; } },70); },
    music:function(a,p){ var q=a.toLowerCase().trim();
      if(q==='off'){ save.music=false; MUSIC.stop(); }
      else if(q==='on'||q==='play'){ save.music=true; AUD.unlock(); MUSIC.start(); }
      else if(q==='next'){ var i=MUSIC.tracks.map(function(t){ return t.id; }).indexOf(save.track); save.music=true; MUSIC.pick(MUSIC.tracks[(i+1)%MUSIC.tracks.length].id); AUD.unlock(); MUSIC.start(); }
      else if(q){ var t=MUSIC.tracks.filter(function(t2){ return t2.id===q||t2.name.toLowerCase().indexOf(q)===0; })[0]; if(t){ save.music=true; MUSIC.pick(t.id); AUD.unlock(); MUSIC.start(); } else { p('Tracks: '+MUSIC.tracks.map(function(t2){ return t2.id; }).join(', ')); return; } }
      persist(); AUD.apply(); sndSet(); if(open.music) musicApp();
      var cur=MUSIC.tracks.filter(function(t2){ return t2.id===save.track; })[0]; p('🎵 Music '+(save.music?'on: <b>'+esc(cur.name)+'</b>':'off')+' <span class="t-dim">(music on | off | next | '+MUSIC.tracks.map(function(t2){ return t2.id; }).join(' | ')+')</span>'); },
    weather:function(a,p){ var q=a.toLowerCase().trim();
      if(q){ if(q==='auto'||WXN[q]){ save.wx=q; persist(); computeEnv(); p('🌦️ Sky set to <b>'+(q==='auto'?'Auto':WXN[q])+'</b>. Look out of the window.'); } else p('Options: auto, '+Object.keys(WXN).join(', ')); return; }
      p('🌤️ '+WXN[wxNow]+' · '+fmtH(skyHour())+' on the island <span class="t-dim">(weather &lt;'+Object.keys(WXN).join('|')+'&gt;)</span>'); },
    date:function(a,p){ p('🕒 '+fmtH(skyHour())+' island time'); },
    echo:function(a,p){ p(esc(a)); },
    sudo:function(a,p){ p('Nice try 😄 You are already the admin of this island.'); },
    clear:function(a,p){ var w=open.code; if(w) w.querySelector('#tOut').innerHTML=''; },
    exit:function(a,p){ closeWin('code'); }
  };

  /* ---------- Resume.pdf viewer (Preview) ---------- */
  var pdfUrl=null, pdfBlob=null;
  function pdfHref(R){ if(pdfUrl) return pdfUrl; if(R.pdf.indexOf('data:')!==0) return (pdfUrl=R.pdf);
    try{ var b64=R.pdf.split(',')[1], bin=atob(b64), arr=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i); pdfBlob=new Blob([arr],{type:'application/pdf'}); pdfUrl=URL.createObjectURL(pdfBlob); }catch(e){ pdfUrl=R.pdf; } return pdfUrl; }
  /* inside the Claude artifact viewer a plain download link is blocked, so save through its downloads API; on the real site the link works as is */
  var DLP=null; function dlApi(){ if(!DLP){ try{ DLP=(window.claude&&typeof window.claude.use==='function')?window.claude.use('downloads'):Promise.resolve(null); }catch(e){ DLP=Promise.resolve(null); } } return DLP; }
  function downloadPdf(R,ev){
    if(!(window.claude&&typeof window.claude.use==='function')) return;
    ev.preventDefault();
    var getData=pdfBlob?Promise.resolve(pdfBlob):fetch(pdfHref(R)).then(function(r){ return r.blob(); });
    Promise.all([dlApi(),getData]).then(function(v){ var api=v[0];
      if(!api){ toast('Download is not available in this preview. Open the live site to download.'); return; }
      return api.save({filename:R.name,data:v[1]}).then(function(){ toast('📄 Resume saved'); });
    }).catch(function(err){ var c=err&&err.code; if(c==='declined') return; if(c==='rate_limited') toast('One moment, then try again.'); else toast('Download is not available here. Open the live site to download.'); });
  }
  function previewApp(){
    var R=window.RESUME_FILES; if(!R||!R.pages){ openSite(); return; }
    var n=R.pages.length;
    var html='<div class="pv"><div class="pv-bar"><span class="pv-name">📄 '+esc(R.name)+'</span><span class="pv-info">'+n+' pages</span><span class="sp"></span><button type="button" data-z="-1" aria-label="Zoom out">−</button><span class="pv-z" id="pvZ">100%</span><button type="button" data-z="1" aria-label="Zoom in">+</button><a class="os-btn" id="pvDl" href="#" download="'+esc(R.name)+'">⬇ Download PDF</a></div>'
      +'<div class="pv-body"><aside class="pv-thumbs" aria-label="Pages">'+R.pages.map(function(src,i){ return '<button type="button" data-pg="'+i+'"'+(i===0?' class="on"':'')+' aria-label="Page '+(i+1)+'"><img src="'+src+'" alt="" loading="lazy"><small>'+(i+1)+'</small></button>'; }).join('')+'</aside>'
      +'<div class="pv-pages" id="pvPages">'+R.pages.map(function(src,i){ return '<img src="'+src+'" alt="Resume page '+(i+1)+' of '+n+'" data-page="'+i+'" loading="lazy">'; }).join('')+'</div></div></div>';
    if(open.preview){ open.preview.hidden=false; focusWin(open.preview); return; }
    var w=win('preview',R.name,'light pv-win',html,820,720), z=100, pages=w.querySelector('#pvPages');
    var dl=w.querySelector('#pvDl'); dl.href=pdfHref(R); dl.addEventListener('click',function(e){ downloadPdf(R,e); }); dlApi();
    function setZ(v){ z=Math.max(50,Math.min(200,v)); pages.style.setProperty('--z',z); w.querySelector('#pvZ').textContent=z+'%'; }
    [].forEach.call(w.querySelectorAll('[data-z]'),function(b){ b.addEventListener('click',function(){ setZ(z+(+b.dataset.z)*25); }); });
    [].forEach.call(w.querySelectorAll('[data-pg]'),function(b){ b.addEventListener('click',function(){ var img=pages.querySelector('[data-page="'+b.dataset.pg+'"]'); if(img) pages.scrollTo({top:img.offsetTop-14,behavior:'smooth'}); }); });
    pages.addEventListener('scroll',function(){ var cur=0; [].forEach.call(pages.querySelectorAll('img'),function(img,i){ if(img.offsetTop-pages.scrollTop<pages.clientHeight/2) cur=i; }); [].forEach.call(w.querySelectorAll('[data-pg]'),function(b,i){ b.classList.toggle('on',i===cur); }); });
  }

  /* ---------- desktop ---------- */
  function openApp(id){ if(id==='code') codeApp(); else if(id==='music') musicApp(); else if(id==='finder') finderApp(); else if(id==='contact') contactApp(); else if(id==='preview') previewApp(); }
  function clock(){ var el=$('osClock'); if(el) el.textContent=fmtH(skyHour()); }
  setInterval(function(){ if(osOpen) clock(); },5000);
  [].forEach.call(root.querySelectorAll('[data-app]'),function(b){ b.addEventListener('click',function(){ openApp(b.dataset.app); }); });
  [].forEach.call(root.querySelectorAll('[data-desk]'),function(b){ b.addEventListener('click',function(){ act(b.dataset.desk); }); });
  $('osLeave').addEventListener('click',function(){ hide(); });
  function show(){ if(osOpen) return; osOpen=true; keys={}; try{ if(document.pointerLockElement) document.exitPointerLock(); }catch(e){} root.hidden=false; clock(); if(!Object.keys(open).length) openApp(small()?'contact':'code'); else { var any=Object.keys(open)[0]; open[any].hidden=false; focusWin(open[any]); } dockState(); beep(660,880,.1,'sine',.03); }
  function hide(){ if(!osOpen) return; osOpen=false; root.hidden=true; if(window.__roomUnfocus) window.__roomUnfocus(); try{ $('world').focus({preventScroll:true}); }catch(e){} }
  return {show:show,hide:hide,open:openApp};
})();

/* ================= DYLAN'S ROOM (inside the cottage) =================
   Its own small scene, rendered instead of the island while you are inside.
   Square dollhouse room: back wall, two side walls, open front. Walls are tall.
   Window shows the live sky: time of day and the selected weather.
   Mirror reflects the room (render-to-texture). Wall clock and a watch show island time.
   The ball has very low friction, so one kick rolls slowly for a long time. */
var INDOOR=false;
var ROOM=(function(){
  var RX=400, RZ=0, W=8, D=8, HW=W/2, HD=D/2, WH=5.1;
  var rs=new THREE.Scene(); rs.background=new THREE.Color('#1d2347');
  var g=new THREE.Group(); g.position.set(RX,0,RZ); rs.add(g);
  var gBack=new THREE.Group(), gLeft=new THREE.Group(), gRight=new THREE.Group(), gFront=new THREE.Group(); g.add(gBack); g.add(gLeft); g.add(gRight); g.add(gFront);
  var cur=g;
  function box(w,h,d,c,x,y,z,parent,o){ return mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z,parent||cur,o); }
  function tmat(tex,o){ return new THREE.MeshPhongMaterial(Object.assign({map:tex,flatShading:true,shininess:0},o||{})); }
  function glow(c,i){ return {emissive:new THREE.Color(c),emissiveIntensity:i}; }

  /* lights */
  var hemi=new THREE.HemisphereLight(0xfff4e6,0x8a6a55,.62); rs.add(hemi);
  rs.add(new THREE.AmbientLight(0xffffff,.2));
  var lamp=new THREE.PointLight(0xffd9a0,.8,16,1.6); lamp.position.set(RX,3.6,RZ-.3); rs.add(lamp);
  var sunIn=new THREE.DirectionalLight(0xfff1d0,.6); sunIn.position.set(RX+1,7,RZ-9); sunIn.target.position.set(RX,0,RZ+1); rs.add(sunIn); rs.add(sunIn.target);
  var deskLamp=new THREE.PointLight(0xffc870,.5,4.5,2); deskLamp.position.set(RX+3.6,1.7,RZ-3.3); rs.add(deskLamp);
  var cornerLamp=new THREE.PointLight(0xffb870,.55,5,2); cornerLamp.position.set(RX+3.4,1.8,RZ+1.3); rs.add(cornerLamp);

  /* floor slab, planks, rug */
  var plank=texture(256,256,function(c,w,h){ for(var i=0;i<8;i++){ c.fillStyle=['#c98d5b','#bf8352','#d29864','#c4885a'][i%4]; c.fillRect(0,i*h/8,w,h/8); c.fillStyle='rgba(60,30,10,.35)'; c.fillRect(0,i*h/8,w,2); var off=(i*97)%w; c.fillRect(off,i*h/8,2,h/8); c.fillRect((off+128)%w,i*h/8,2,h/8); } });
  plank.wrapS=plank.wrapT=THREE.RepeatWrapping; plank.repeat.set(2.2,2.2);
  box(W+.6,.5,D+.3,tmat(plank),0,-.25,.15); box(W+.6,.14,D+.3,'#8a5a35',0,-.57,.15);
  /* round rug in blue and garnet stripes */
  var rugT=texture(256,256,function(c,w,h){ var cx=w/2, cy=h/2, R=w/2-2; c.save(); c.beginPath(); c.arc(cx,cy,R,0,7); c.clip();
    var n=9, sw=w/n; for(var i=0;i<n;i++){ c.fillStyle=i%2?'#a50044':'#004d98'; c.fillRect(i*sw,0,sw+1,h); }
    c.fillStyle='rgba(255,255,255,.06)'; for(var y=0;y<h;y+=6) c.fillRect(0,y,w,2);
    c.restore(); c.lineWidth=10; c.strokeStyle='#14213d'; c.beginPath(); c.arc(cx,cy,R-5,0,7); c.stroke(); c.lineWidth=3; c.strokeStyle='#edbb00'; c.beginPath(); c.arc(cx,cy,R-12,0,7); c.stroke(); });
  var rug=new THREE.Mesh(new THREE.CircleGeometry(1.55,40),new THREE.MeshPhongMaterial({map:rugT,flatShading:true})); rug.rotation.x=-Math.PI/2; rug.position.set(.2,.012,.9); g.add(rug);

  /* tall walls, lower panel band, baseboards, top trim */
  box(W+.6,WH,.3,'#f4f1ff',0,WH/2,-HD-.15,gBack); var leftWall=box(.3,WH,D,'#fff6ec',-HW-.15,WH/2,0,gLeft); var rightWall=box(.3,WH,D,'#fff6ec',HW+.15,WH/2,0,gRight);
  box(W,1.15,.04,'#e0e7ff',0,.58,-HD+.02,gBack); box(.04,1.15,D,'#fde7f0',-HW+.02,.58,0,gLeft); box(.04,1.15,D,'#fde7f0',HW-.02,.58,0,gRight);
  box(W,.06,.08,'#ffffff',0,1.17,-HD+.04,gBack); box(.08,.06,D,'#ffffff',-HW+.04,1.17,0,gLeft); box(.08,.06,D,'#ffffff',HW-.04,1.17,0,gRight);
  box(W+.6,.22,.34,'#6366f1',0,.11,-HD-.13,gBack); box(.34,.22,D,'#ec4899',-HW-.13,.11,0,gLeft); var rightBase=box(.34,.22,D,'#10b981',HW+.13,.11,0,gRight);
  box(W+.6,.16,.36,'#ffffff',0,WH,-HD-.15,gBack); box(.36,.16,D,'#ffffff',-HW-.15,WH,0,gLeft); var rightTrim=box(.36,.16,D,'#ffffff',HW+.15,WH,0,gRight);

  /* fairy lights along the top of the back wall */
  cur=gBack;
  var bulbs=[]; (function(){ var cols=['#ffd23f','#ff7ab6','#7dd3fc','#86efac','#fdba74']; for(var i=0;i<=22;i++){ var t=i/22, x=-HW+.25+t*(W-.5), y=4.55-Math.sin(t*Math.PI*3)*.0-Math.abs(Math.sin(t*Math.PI*3))*.28; var b=mesh(new THREE.SphereGeometry(.06,8,6),cols[i%5],x,y,-HD+.08,cur,glow(cols[i%5],.6)); bulbs.push(b); if(i<22){ var t2=(i+.5)/22, x2=-HW+.25+t2*(W-.5), y2=4.6-Math.abs(Math.sin(t2*Math.PI*3))*.28; var wr=box(.36,.015,.015,'#1f2340',x2,y2+.04,-HD+.08); wr.rotation.z=Math.atan2(-(Math.abs(Math.sin((i+1)/22*Math.PI*3))-Math.abs(Math.sin(t*Math.PI*3)))*.28,(W-.5)/22); } } })();

    cur=g;
/* window on the back wall: live sky with the selected time and weather */
  cur=gBack;
  var VW=288, VH=224, drops=[], flakes=[], cl=[];
  for(var i=0;i<70;i++) drops.push([Math.random(),Math.random(),.6+Math.random()*.6]);
  for(var j=0;j<60;j++) flakes.push([Math.random(),Math.random(),.4+Math.random()*.8,Math.random()*6]);
  for(var k=0;k<5;k++) cl.push([Math.random(),.12+Math.random()*.3,.8+Math.random()*.7,.004+Math.random()*.006]);
  var viewCv=document.createElement('canvas'); viewCv.width=VW; viewCv.height=VH; var vc=viewCv.getContext('2d'); var viewTex=new THREE.CanvasTexture(viewCv);
  function hexOf(c){ return '#'+c.getHexString(); }
  function drawView(t){
    var c=vc, w=VW, h=VH, n=1-env.day, rainK=env.r, snowK=env.s, stormK=env.st, cloudK=env.c, fogK=Math.max(0,Math.min(1,(150-env.f)/90));
    var sky=c.createLinearGradient(0,0,0,h*.64); sky.addColorStop(0,hexOf(cTop)); sky.addColorStop(1,hexOf(cHor)); c.fillStyle=sky; c.fillRect(0,0,w,h);
    if(n>.3){ c.fillStyle='rgba(255,255,255,'+((n-.3)*(1-cloudK)).toFixed(2)+')'; for(var s=0;s<46;s++) c.fillRect((s*61)%w,(s*37)%Math.floor(h*.55),2,2); }
    var hr=skyHour(), fr=(hr-6)/12;
    if(fr>0&&fr<1&&env.day>.2){ var sx=w*(.08+fr*.84), sy=h*(.6-Math.sin(fr*Math.PI)*.48); c.fillStyle='rgba(255,243,176,'+Math.max(.15,1-cloudK*1.05).toFixed(2)+')'; c.beginPath(); c.arc(sx,sy,17,0,7); c.fill(); }
    else if(n>.4){ var mf=((hr+6)%24)/12, mx=w*(.1+Math.min(1,mf)*.8), my=h*(.55-Math.sin(Math.min(1,mf)*Math.PI)*.4); c.fillStyle='rgba(244,241,208,'+Math.max(.2,1-cloudK).toFixed(2)+')'; c.beginPath(); c.arc(mx,my,12,0,7); c.fill(); c.fillStyle=hexOf(cTop); c.beginPath(); c.arc(mx+5,my-3,10,0,7); c.fill(); }
    var cg=Math.round(255-cloudK*70-stormK*80-n*120), cc='rgba('+cg+','+cg+','+Math.min(255,cg+12)+','+(.45+cloudK*.5).toFixed(2)+')';
    var count=1+Math.round(cloudK*4);
    for(var q=0;q<count;q++){ var p=cl[q], x=((p[0]+t*p[3])%1.3-.15)*w, y=p[1]*h, sc=p[2]*(1+cloudK*.6); c.fillStyle=cc; c.beginPath(); c.arc(x,y,13*sc,0,7); c.arc(x+16*sc,y-6*sc,16*sc,0,7); c.arc(x+34*sc,y,12*sc,0,7); c.arc(x+17*sc,y+5*sc,13*sc,0,7); c.fill(); }
    var seaD=[47,168,255], seaN=[23,48,106], sk=env.day; c.fillStyle='rgb('+Math.round(seaN[0]+(seaD[0]-seaN[0])*sk)+','+Math.round(seaN[1]+(seaD[1]-seaN[1])*sk)+','+Math.round(seaN[2]+(seaD[2]-seaN[2])*sk)+')'; c.fillRect(0,h*.64,w,h*.36);
    c.fillStyle='rgba(255,255,255,'+(.25*sk).toFixed(2)+')'; for(var wv=0;wv<7;wv++){ var wx=((wv*47+t*14)%(w+40))-20; c.fillRect(wx,h*.7+(wv%3)*14,18,2); }
    var gr=snowK>.5?'#eef4ff':(sk>.45?'#46c06a':'#1e5a3a'); c.fillStyle=gr; c.beginPath(); c.moveTo(0,h); c.quadraticCurveTo(w*.3,h*.52,w*.64,h); c.fill();
    c.strokeStyle=sk>.45?'#5a3a20':'#2a1e14'; c.lineWidth=4; c.beginPath(); c.moveTo(w*.22,h*.8); c.quadraticCurveTo(w*.25,h*.62,w*.2,h*.55); c.stroke();
    c.fillStyle=snowK>.5?'#dfe9f7':(sk>.45?'#2e9a52':'#163f2a'); [[-1,0],[1,0],[0,-1],[-1,-.6],[1,-.6]].forEach(function(o){ c.beginPath(); c.ellipse(w*.2+o[0]*14,h*.55+o[1]*5,14,4.5,o[0]*.5,0,7); c.fill(); });
    if(rainK>.05){ c.strokeStyle='rgba(120,150,200,'+(.35+rainK*.5).toFixed(2)+')'; c.lineWidth=1.6; c.beginPath(); var lean=2+stormK*5; for(var r=0;r<drops.length*rainK;r++){ var d=drops[r], dy=((d[1]+t*d[2]*1.6)%1)*h, dx=d[0]*w; c.moveTo(dx,dy); c.lineTo(dx-lean,dy+11); } c.stroke();
      c.fillStyle='rgba(220,236,255,.35)'; for(var gd=0;gd<10*rainK;gd++){ c.beginPath(); c.arc((gd*53)%w,(gd*29+t*6)%h,2.2,0,7); c.fill(); } }
    if(snowK>.05){ c.fillStyle='rgba(255,255,255,.92)'; for(var f=0;f<flakes.length*snowK;f++){ var fl=flakes[f], fy=((fl[1]+t*.06*fl[2])%1)*h, fx=(fl[0]*w+Math.sin(t*1.3+fl[3])*7+w)%w; c.beginPath(); c.arc(fx,fy,1.4+fl[2]*1.2,0,7); c.fill(); } }
    if(fogK>0){ c.fillStyle='rgba(225,232,240,'+(fogK*.65).toFixed(2)+')'; c.fillRect(0,0,w,h); }
    if(typeof flash!=='undefined'&&flash>0){ c.fillStyle='rgba(255,255,255,'+(flash*.7).toFixed(2)+')'; c.fillRect(0,0,w,h); }
    viewTex.needsUpdate=true;
  }
  drawView(0);
  var view=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.7),new THREE.MeshBasicMaterial({map:viewTex})); view.position.set(.3,2.55,-HD+.02); cur.add(view);
  box(2.5,.14,.2,'#ffffff',.3,3.45,-HD+.08); box(2.5,.14,.2,'#ffffff',.3,1.65,-HD+.08);
  [-.87,1.47].forEach(function(x){ box(.14,1.94,.2,'#ffffff',x,2.55,-HD+.08); }); box(.07,1.7,.2,'#ffffff',.3,2.55,-HD+.08); box(2.2,.07,.2,'#ffffff',.3,2.55,-HD+.08);
  box(2.7,.1,.42,'#ffffff',.3,1.58,-HD+.2);
  box(.5,3.0,.14,'#ff7ab6',-1.3,2.6,-HD+.14); box(.5,3.0,.14,'#ff7ab6',1.9,2.6,-HD+.14); box(3.8,.12,.12,'#8a5a35',.3,4.05,-HD+.12);
  [[-1.3,2.2],[1.9,2.2]].forEach(function(q){ box(.54,.1,.18,'#ffd23f',q[0],q[1],-HD+.16); });
  mesh(new THREE.CylinderGeometry(.13,.1,.2,8),'#ff6b5b',1.0,1.73,-HD+.24,cur); mesh(new THREE.IcosahedronGeometry(.19,0),'#3fae4a',1.0,1.95,-HD+.24,cur);
  mesh(new THREE.CylinderGeometry(.1,.08,.16,8),'#8b5cf6',-.35,1.71,-HD+.24,cur); [[0,.1],[.07,.05],[-.06,.06]].forEach(function(q){ mesh(new THREE.ConeGeometry(.05,.22,5),'#2e9a52',-.35+q[0],1.88+q[1]*.5,-HD+.24+q[1]*.2,cur); });

    cur=g;
/* wall clock on the back wall, shows island time */
  cur=gBack;
  var clk=new THREE.Group(); clk.position.set(2.7,3.75,-HD+.06); cur.add(clk);
  var face=mesh(new THREE.CylinderGeometry(.4,.4,.06,24),'#ffffff',0,0,0,clk); face.rotation.x=Math.PI/2;
  var rim=mesh(new THREE.TorusGeometry(.4,.05,8,28),'#f59e0b',0,0,.02,clk);
  for(var tk=0;tk<12;tk++){ var a=tk/12*Math.PI*2; box(tk%3?.03:.05,tk%3?.06:.1,.02,'#1f2340',Math.sin(a)*.32,Math.cos(a)*.32,.04,clk).rotation.z=-a; }
  var hH=new THREE.Group(); hH.position.z=.05; clk.add(hH); box(.05,.2,.02,'#1f2340',0,.09,0,hH);
  var mH=new THREE.Group(); mH.position.z=.06; clk.add(mH); box(.035,.29,.02,'#1f2340',0,.13,0,mH);
  mesh(new THREE.SphereGeometry(.035,8,6),'#ec4899',0,0,.08,clk);

    cur=g;
/* front wall: shown when you turn the camera round to the back of the room */
  box(W+.6,WH,.3,'#f4f1ff',0,WH/2,HD+.15,gFront); box(W,1.15,.04,'#e0e7ff',0,.58,HD-.02,gFront); box(W,.06,.08,'#ffffff',0,1.17,HD-.04,gFront);
  box(W+.6,.22,.34,'#f59e0b',0,.11,HD+.13,gFront); box(W+.6,.16,.36,'#ffffff',0,WH,HD+.15,gFront);
  var view2=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.7),new THREE.MeshBasicMaterial({map:viewTex})); view2.position.set(.3,2.55,HD-.02); view2.rotation.y=Math.PI; gFront.add(view2);
  box(2.5,.14,.2,'#ffffff',.3,3.45,HD-.08,gFront); box(2.5,.14,.2,'#ffffff',.3,1.65,HD-.08,gFront); [-.87,1.47].forEach(function(x){ box(.14,1.94,.2,'#ffffff',x,2.55,HD-.08,gFront); }); box(.07,1.7,.2,'#ffffff',.3,2.55,HD-.08,gFront); box(2.2,.07,.2,'#ffffff',.3,2.55,HD-.08,gFront);
  box(2.7,.1,.42,'#ffffff',.3,1.58,HD-.2,gFront); box(.5,3.0,.14,'#7dd3fc',-1.3,2.6,HD-.14,gFront); box(.5,3.0,.14,'#7dd3fc',1.9,2.6,HD-.14,gFront); box(3.8,.12,.12,'#8a5a35',.3,4.05,HD-.12,gFront);
  box(1.4,.08,.36,'#8a5a35',2.8,2.4,HD-.2,gFront); mesh(new THREE.CylinderGeometry(.1,.06,.22,10),'#ffd23f',2.45,2.56,HD-.2,gFront,{emissive:new THREE.Color('#b8860b'),emissiveIntensity:.2}); box(.16,.05,.16,'#8a5a35',2.45,2.46,HD-.2,gFront);
  mesh(new THREE.CylinderGeometry(.12,.1,.18,8),'#ec4899',3.1,2.53,HD-.2,gFront); mesh(new THREE.IcosahedronGeometry(.17,0),'#3fae4a',3.1,2.72,HD-.2,gFront);
  box(1.2,.9,.05,'#1f2340',-2.6,2.6,HD-.05,gFront); var signT=texture(240,180,function(c,w,h){ c.fillStyle='#fff7ea'; c.fillRect(0,0,w,h); c.fillStyle='#ec4899'; c.font='700 30px Fredoka, Nunito, sans-serif'; c.fillText('Home',80,70); c.fillStyle='#6366f1'; c.font='700 24px Fredoka, Nunito, sans-serif'; c.fillText('sweet home',56,110); c.fillStyle='#f59e0b'; c.font='700 26px Nunito, sans-serif'; c.fillText('♥',108,150); });
  var sign=new THREE.Mesh(new THREE.PlaneGeometry(1.08,.78),new THREE.MeshBasicMaterial({map:signT})); sign.position.set(-2.6,2.6,HD-.08); sign.rotation.y=Math.PI; gFront.add(sign);
  gFront.visible=false;
/* door on the left wall, coat hooks */
  cur=gLeft;
  box(.12,2.6,1.4,'#7a4a28',-HW+.06,1.3,1.7); box(.16,2.76,.14,'#ffffff',-HW+.08,1.38,.93); box(.16,2.76,.14,'#ffffff',-HW+.08,1.38,2.47); box(.16,.14,1.68,'#ffffff',-HW+.08,2.7,1.7);
  [.75,1.85].forEach(function(y){ box(.14,.6,.5,'#8a5a35',-HW+.1,y,1.7); });
  mesh(new THREE.SphereGeometry(.07,8,8),'#ffd23f',-HW+.2,1.25,2.2,cur);
  box(1.0,.03,.7,'#ffb21e',-HW+.7,.015,1.7,g);
  box(.06,.08,.9,'#8a5a35',-HW+.06,2.1,3.2); [2.95,3.45].forEach(function(z){ mesh(new THREE.SphereGeometry(.05,6,6),'#1f2340',-HW+.12,2.1,z,cur); });
  box(.18,.75,.55,'#0ea5e9',-HW+.18,1.7,2.95); box(.12,.6,.22,'#f59e0b',-HW+.18,1.75,3.45);

    cur=g;
/* bed, cat, nightstand with a lamp and a watch */
  box(2.0,.36,3.0,'#8a5a35',-3.0,.18,-2.45); box(1.9,.22,2.9,'#ffffff',-3.0,.47,-2.45);
  box(1.96,.12,2.0,'#6366f1',-3.0,.6,-1.9); box(1.98,.13,.3,'#f59e0b',-3.0,.61,-1.25);
  box(1.3,.18,.55,'#fffaf0',-3.0,.66,-3.55); box(.6,.16,.4,'#ec4899',-3.35,.76,-3.3).rotation.z=.2; box(2.1,1.3,.16,'#8a5a35',-3.0,.65,-3.98);
  box(.55,.02,.24,'#7dd3fc',-1.75,.01,-.75); box(.55,.02,.24,'#7dd3fc',-1.75,.01,-.42);
  var cat=makeCat('#f2c18d','#fff1d6'); cat.g.position.set(-2.55,.56,-1.55); cat.g.rotation.y=-.9; cat.g.scale.setScalar(1.05); g.add(cat.g); if(cat.legs) cat.legs.forEach(function(l){ l.visible=false; });
  box(.6,.6,.55,'#c98d5b',-1.55,.3,-3.6); box(.5,.06,.06,'#8a5a35',-1.55,.42,-3.32);
  mesh(new THREE.CylinderGeometry(.05,.08,.32,8),'#1f2340',-1.6,.76,-3.7,g);
  var shade=mesh(new THREE.ConeGeometry(.2,.22,10,1,true),'#ffd23f',-1.6,1.0,-3.7,g,{emissive:new THREE.Color('#ffb000'),emissiveIntensity:.35,side:THREE.DoubleSide});
  var watch=new THREE.Group(); watch.position.set(-1.4,.63,-3.45); watch.rotation.y=.4; g.add(watch);
  var band=mesh(new THREE.TorusGeometry(.09,.022,6,16),'#ec4899',0,0,0,watch); band.rotation.x=Math.PI/2; band.scale.set(1,1.35,1);
  box(.09,.035,.11,'#1f2340',0,.025,0,watch); var watchFace=box(.07,.008,.085,'#22d3ee',0,.045,0,watch,glow('#22d3ee',.6));

  /* desk with the computer */
  box(2.4,.08,1.0,'#c98d5b',2.7,.8,-3.45); [[1.55,-3.85],[3.85,-3.85],[1.55,-3.05],[3.85,-3.05]].forEach(function(q){ box(.08,.8,.08,'#8a5a35',q[0],.4,q[1]); });
  var codeT=texture(320,200,function(c,w,h){ c.fillStyle='#10152e'; c.fillRect(0,0,w,h); c.fillStyle='#1b2246'; c.fillRect(0,0,w,18); ['#ff6b5b','#ffd23f','#2fc58f'].forEach(function(col,i){ c.fillStyle=col; c.beginPath(); c.arc(10+i*12,9,4,0,7); c.fill(); });
    c.font='600 11px "DM Mono", monospace'; c.fillStyle='#a8b2cc'; c.fillText('portfolio.ts',60,13);
    var lines=[['#8b5cf6','const ','#e5e7eb','dylan = {'],['#0ea5e9','  role: ','#f59e0b',"'Software Engineer',"],['#0ea5e9','  open: ','#10b981','true,'],['#0ea5e9','  loves: ','#ec4899',"['backend', 'AI'],"],['#e5e7eb','};','',''],['#64748b','// build, test, ship','',''],['#8b5cf6','await ','#e5e7eb','deploy(island);'],['#10b981','✓ ','#a8b2cc','0 errors, 0 warnings']];
    lines.forEach(function(l,i){ var y=40+i*20; c.fillStyle='#4b5577'; c.fillText(String(i+1),8,y); c.fillStyle=l[0]; c.fillText(l[1],28,y); var x=28+c.measureText(l[1]).width; c.fillStyle=l[2]; c.fillText(l[3],x,y); }); });
  box(1.36,.86,.08,'#1f2340',2.7,1.43,-3.75); var scr=new THREE.Mesh(new THREE.PlaneGeometry(1.24,.76),new THREE.MeshBasicMaterial({map:codeT})); scr.position.set(2.7,1.43,-3.705); g.add(scr);
  box(.12,.36,.12,'#1f2340',2.7,1.0,-3.78); box(.5,.04,.3,'#1f2340',2.7,.85,-3.78);
  var cursor=box(.05,.06,.01,'#e5e7eb',2.32,1.17,-3.7,null,glow('#ffffff',.8));
  box(.9,.04,.3,'#e5e7eb',2.65,.86,-3.2); box(.14,.04,.2,'#e5e7eb',3.35,.86,-3.2);
  mesh(new THREE.CylinderGeometry(.08,.07,.16,10),'#f59e0b',1.85,.92,-3.3,g); box(.04,.36,.04,'#1f2340',3.65,1.0,-3.75); box(.26,.1,.16,'#ffd23f',3.6,1.2,-3.7,null,glow('#ffb000',.5));
  box(.7,.08,.7,'#ec4899',2.7,.5,-2.45); box(.7,.7,.08,'#ec4899',2.7,.85,-2.12); [[2.42,-2.72],[2.98,-2.72],[2.42,-2.18],[2.98,-2.18]].forEach(function(q){ box(.06,.46,.06,'#1f2340',q[0],.23,q[1]); });
  mesh(new THREE.CylinderGeometry(.24,.2,.55,10),'#0ea5e9',1.15,.28,-3.55,g); [[0,1.0,0],[.18,.85,.1],[-.16,.9,-.1],[.05,1.18,-.1],[-.1,1.12,.12]].forEach(function(q){ mesh(new THREE.IcosahedronGeometry(.26,0),'#3fae4a',1.15+q[0],q[1],-3.55+q[2],g); });

  /* posters (original designs) */
  function posterTex(kind){ return texture(256,360,function(c,w,h){
    if(kind===0){ c.fillStyle='#f76b1c'; c.fillRect(0,0,w,h); c.fillStyle='rgba(255,255,255,.16)'; c.font='800 46px Fredoka, Nunito, sans-serif'; for(var r=0;r<8;r++) c.fillText('CLASS OF 2026',-30+(r%2)*40,40+r*46);
      c.fillStyle='#1b2a5c'; c.strokeStyle='#ffffff'; c.lineWidth=6; c.font='800 96px Fredoka, Nunito, sans-serif'; c.strokeText('M.S.',34,170); c.fillText('M.S.',34,170); c.font='800 60px Fredoka, Nunito, sans-serif'; c.strokeText('CS 2026',36,240); c.fillText('CS 2026',36,240);
      c.fillStyle='#1b2a5c'; c.beginPath(); c.moveTo(128,268); c.lineTo(188,292); c.lineTo(128,316); c.lineTo(68,292); c.closePath(); c.fill(); c.fillRect(110,300,36,20); c.strokeStyle='#ffd23f'; c.lineWidth=3; c.beginPath(); c.moveTo(178,292); c.lineTo(182,330); c.stroke();
      c.fillStyle='#ffffff'; c.font='700 16px "DM Mono", monospace'; c.fillText('GRADUATE · COMPUTER SCIENCE',22,350); }
    else if(kind===1){ for(var s=0;s<6;s++){ c.fillStyle=s%2?'#33a85a':'#2e9a52'; c.fillRect(0,s*60,w,60); }
      c.strokeStyle='#ffffff'; c.lineWidth=4; c.strokeRect(16,16,w-32,h-32); c.beginPath(); c.moveTo(16,h/2); c.lineTo(w-16,h/2); c.stroke(); c.beginPath(); c.arc(w/2,h/2,42,0,7); c.stroke(); c.strokeRect(w/2-50,16,100,44); c.strokeRect(w/2-50,h-60,100,44);
      c.fillStyle='#ffffff'; c.beginPath(); c.arc(w/2,h/2,24,0,7); c.fill(); c.fillStyle='#1f2340'; for(var k2=0;k2<5;k2++){ var a2=k2/5*Math.PI*2; c.beginPath(); c.arc(w/2+Math.cos(a2)*14,h/2+Math.sin(a2)*14,5,0,7); c.fill(); } c.beginPath(); c.arc(w/2,h/2,7,0,7); c.fill();
      c.fillStyle='#ffd23f'; c.font='800 46px Fredoka, Nunito, sans-serif'; c.fillText('KICK',70,118); c.fillText('OFF',84,300); }
    else if(kind===2){ c.fillStyle='#f3f0e6'; c.fillRect(0,0,w,h); c.fillStyle='#14161f'; c.font='800 44px Nunito, Arial, sans-serif'; ['Build.','Test.','Debug.','Repeat.'].forEach(function(tx,i){ c.fillText(tx,22,96+i*58); });
      c.fillStyle='#6366f1'; c.fillRect(22,320,60,6); c.fillStyle='#ec4899'; c.fillRect(86,320,40,6); c.fillStyle='#f59e0b'; c.fillRect(130,320,24,6); }
    else { c.fillStyle='#14161f'; c.fillRect(0,0,w,h); var cols=['#5fb8b0','#f0a08a','#9b7bd0']; var rows=[[30,110,0],[52,100,1],[70,60,2],[52,160,2],[80,80,0],[66,70,1],[90,100,0],[66,100,2],[86,60,0],[66,100,1],[56,70,2],[66,90,1],[30,90,0]];
      rows.forEach(function(r,i){ c.fillStyle=cols[r[2]]; rr(c,r[0],26+i*24,r[1],10,5); c.fill(); if(i%4===1){ c.fillStyle='#f2c14e'; c.beginPath(); c.arc(r[0]-14,31+i*24,4,0,7); c.fill(); } }); }
  }); }
  function poster(kind,x,y,z,ry,parent){ var t=posterTex(kind); var fr=box(1.12,1.52,.06,'#1f2340',x,y,z,parent); fr.rotation.y=ry; var p=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.4),new THREE.MeshBasicMaterial({map:t})); p.position.set(x+Math.sin(ry)*.04,y,z+Math.cos(ry)*.04); p.rotation.y=ry; (parent||g).add(p); return [fr,p]; }
  poster(0,-3.0,3.4,-HD+.06,0,gBack);
  poster(1,-HW+.06,3.3,-2.5,Math.PI/2,gLeft);
  poster(2,-HW+.06,3.3,-.9,Math.PI/2,gLeft);
  var rightPoster=poster(3,HW-.06,3.3,-2.4,-Math.PI/2,gRight);

  /* mirror on the right wall: renders the room from a reflected camera */
  var rt=new THREE.WebGLRenderTarget(512,512,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  var tm=new THREE.Matrix4(), vcam=new THREE.PerspectiveCamera();
  var mirMat=new THREE.ShaderMaterial({uniforms:{tex:{value:rt.texture},tm:{value:tm}},
    vertexShader:'uniform mat4 tm; varying vec4 vP; varying vec2 vU; void main(){ vU=uv; vP=tm*modelMatrix*vec4(position,1.0); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'uniform sampler2D tex; varying vec4 vP; varying vec2 vU; void main(){ vec3 c=texture2DProj(tex,vP).rgb; c=mix(c,vec3(.86,.93,1.),.1); float e=smoothstep(.0,.05,vU.x)*smoothstep(1.,.95,vU.x)*smoothstep(.0,.04,vU.y)*smoothstep(1.,.96,vU.y); gl_FragColor=vec4(c*(.82+.18*e),1.); }'});
  var mg=new THREE.Group(); mg.position.set(3.25,0,.15); mg.rotation.y=-.95; g.add(mg);
  var mirror=new THREE.Mesh(new THREE.PlaneGeometry(1.0,2.1),mirMat); mirror.position.set(0,1.45,.03); mg.add(mirror);
  [['#6366f1',0,2.55,1.2,.1],['#ec4899',0,.35,1.2,.1],['#f59e0b',-.55,1.45,.1,2.3],['#10b981',.55,1.45,.1,2.3]].forEach(function(q){ box(q[3],q[4],.08,q[0],q[1],q[2],-.02,mg); });
  box(1.0,2.1,.05,'#c98d5b',0,1.45,-.08,mg); [[-.45,1],[.45,1]].forEach(function(q){ var lg=box(.07,.5,.07,'#8a5a35',q[0],.25,-.25,mg); lg.rotation.x=.45; });
  var mv=new THREE.Vector3(), cv3=new THREE.Vector3(), nrm=new THREE.Vector3(), rot=new THREE.Matrix4(), look=new THREE.Vector3(), tgt=new THREE.Vector3(), mplane=new THREE.Plane(), clipP=new THREE.Vector4(), qv=new THREE.Vector4();
  function renderMirror(){
    mirror.updateMatrixWorld(); camera.updateMatrixWorld();
    mv.setFromMatrixPosition(mirror.matrixWorld); cv3.setFromMatrixPosition(camera.matrixWorld);
    rot.extractRotation(mirror.matrixWorld); nrm.set(0,0,1).applyMatrix4(rot);
    var view=new THREE.Vector3().subVectors(mv,cv3); if(view.dot(nrm)>0) return;
    view.reflect(nrm).negate(); view.add(mv);
    rot.extractRotation(camera.matrixWorld); look.set(0,0,-1).applyMatrix4(rot).add(cv3);
    tgt.subVectors(mv,look); tgt.reflect(nrm).negate(); tgt.add(mv);
    vcam.position.copy(view); vcam.up.set(0,1,0).applyMatrix4(rot).reflect(nrm); vcam.lookAt(tgt);
    vcam.near=camera.near; vcam.far=camera.far; vcam.updateMatrixWorld(); vcam.projectionMatrix.copy(camera.projectionMatrix);
    tm.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1); tm.multiply(vcam.projectionMatrix); tm.multiply(vcam.matrixWorldInverse);
    /* oblique near plane: clip everything behind the mirror (walls, the outside) */
    mplane.setFromNormalAndCoplanarPoint(nrm,mv); mplane.applyMatrix4(vcam.matrixWorldInverse);
    clipP.set(mplane.normal.x,mplane.normal.y,mplane.normal.z,mplane.constant);
    var pm=vcam.projectionMatrix.elements;
    qv.x=(Math.sign(clipP.x)+pm[8])/pm[0]; qv.y=(Math.sign(clipP.y)+pm[9])/pm[5]; qv.z=-1; qv.w=(1+pm[10])/pm[14];
    clipP.multiplyScalar(2/clipP.dot(qv)); pm[2]=clipP.x; pm[6]=clipP.y; pm[10]=clipP.z+1-.003; pm[14]=clipP.w;
    mirror.visible=false;
    var old=renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(rs,vcam); renderer.setRenderTarget(old);
    mirror.visible=true;
  }

  /* bookshelf, floor lamp, bean bag */
  box(.08,2.0,1.6,'#a8744a',HW-.04,1.0,2.6); box(.5,2.0,.08,'#c98d5b',HW-.25,1.0,1.8); box(.5,2.0,.08,'#c98d5b',HW-.25,1.0,3.4); box(.5,.08,1.6,'#c98d5b',HW-.25,2.0,2.6);
  [.06,.62,1.22].forEach(function(y,i){ box(.48,.06,1.52,'#8a5a35',HW-.25,y,2.6); for(var b=0;b<6;b++){ var bk=box(.34,.38+((b*7+i)%3)*.06,.17,['#6366f1','#ec4899','#f59e0b','#10b981','#0ea5e9','#8b5cf6'][(b+i)%6],HW-.28,y+.24,2.02+b*.23); if(b===5&&i===1) bk.rotation.x=.25; } });
  mesh(new THREE.IcosahedronGeometry(.16,0),'#3fae4a',HW-.25,2.2,2.2,g); box(.18,.24,.18,'#ff6b5b',HW-.25,2.12,2.2);
  mesh(new THREE.ConeGeometry(.16,.3,4),'#ffd23f',HW-.25,2.2,3.0,g,glow('#ffb000',.3));
  box(.3,.04,.3,'#1f2340',3.4,.02,1.4); box(.04,1.6,.04,'#1f2340',3.4,.82,1.4);
  var cshade=mesh(new THREE.CylinderGeometry(.18,.26,.32,12,1,true),'#fdba74',3.4,1.72,1.4,g,{emissive:new THREE.Color('#ffb000'),emissiveIntensity:.4,side:THREE.DoubleSide});
  var bean=mesh(new THREE.SphereGeometry(.62,14,10),'#f97316',2.2,.38,2.9,g); bean.scale.set(1.1,.62,1.0); mesh(new THREE.SphereGeometry(.26,10,8),'#fde68a',2.45,.72,3.2,g).scale.set(1,.55,1);
  mesh(new THREE.CylinderGeometry(.28,.28,.05,12),'#c98d5b',1.15,.52,3.25,g); box(.05,.5,.05,'#8a5a35',1.15,.26,3.25); mesh(new THREE.CylinderGeometry(.06,.05,.12,8),'#ec4899',1.15,.6,3.25,g);
  [0,1,2].forEach(function(i){ box(.42-i*.04,.08,.3,['#0ea5e9','#f59e0b','#8b5cf6'][i],-1.75,.04+i*.08,-.05).rotation.y=i*.25; });

  /* tall lamp in the front-left corner */
  mesh(new THREE.CylinderGeometry(.2,.24,.06,14),'#1f2340',-3.68,.03,3.68,g); box(.05,2.3,.05,'#1f2340',-3.68,1.18,3.68);
  var cornerShade=mesh(new THREE.CylinderGeometry(.22,.34,.42,14,1,true),'#fde68a',-3.68,2.38,3.68,g,{emissive:new THREE.Color('#ffc14d'),emissiveIntensity:.45,side:THREE.DoubleSide});
  mesh(new THREE.SphereGeometry(.09,8,6),'#fff7d6',-3.68,2.3,3.68,g,{emissive:new THREE.Color('#ffe9a8'),emissiveIntensity:1});
  var lamp2=new THREE.PointLight(0xffc98a,.6,6,2); lamp2.position.set(RX-3.6,2.2,RZ+3.55); rs.add(lamp2);
  /* easel with a half-done painting, palette on a stool */
  var eg=new THREE.Group(); eg.position.set(-2.9,0,3.0); eg.rotation.y=.5; g.add(eg);
  [[-.45,.06],[.45,.06]].forEach(function(q){ var l=box(.07,2.1,.07,'#8a5a35',q[0],1.0,q[1],eg); l.rotation.z=q[0]>0?-.08:.08; });
  var back=box(.07,2.0,.07,'#8a5a35',0,.95,-.45,eg); back.rotation.x=-.3; box(1.1,.06,.16,'#8a5a35',0,.72,.1,eg);
  var paintT=texture(256,200,function(c,w,h){ c.fillStyle='#fdfbf4'; c.fillRect(0,0,w,h);
    c.save(); c.beginPath(); c.moveTo(0,0); c.lineTo(w*.58,0); c.lineTo(w*.5,h); c.lineTo(0,h); c.closePath(); c.clip();
    var sk=c.createLinearGradient(0,0,0,h*.6); sk.addColorStop(0,'#ff7ab6'); sk.addColorStop(.6,'#ffb27a'); sk.addColorStop(1,'#ffe36e'); c.fillStyle=sk; c.fillRect(0,0,w,h*.6);
    c.fillStyle='#ffd23f'; c.beginPath(); c.arc(w*.38,h*.5,22,0,7); c.fill(); c.fillStyle='#2f7fd8'; c.fillRect(0,h*.6,w,h*.4); c.fillStyle='rgba(255,255,255,.5)'; for(var i2=0;i2<6;i2++) c.fillRect(10+i2*22,h*.68+i2%3*12,14,3);
    c.fillStyle='#3fae4a'; c.beginPath(); c.ellipse(w*.18,h*.74,60,22,0,0,7); c.fill(); c.strokeStyle='#5a3a20'; c.lineWidth=5; c.beginPath(); c.moveTo(w*.16,h*.7); c.quadraticCurveTo(w*.2,h*.45,w*.14,h*.32); c.stroke();
    c.fillStyle='#2e9a52'; [[-1,0],[1,0],[0,-1],[-1,-1],[1,-1]].forEach(function(q){ c.beginPath(); c.ellipse(w*.14+q[0]*16,h*.31+q[1]*6,16,5,q[0]*.5,0,7); c.fill(); });
    c.restore();
    c.strokeStyle='rgba(31,35,64,.55)'; c.lineWidth=1.5; c.beginPath(); c.moveTo(w*.54,h*.6); c.lineTo(w,h*.6); c.stroke(); c.beginPath(); c.arc(w*.78,h*.32,20,0,7); c.stroke();
    c.beginPath(); c.moveTo(w*.62,h*.82); c.quadraticCurveTo(w*.75,h*.66,w*.92,h*.8); c.stroke(); c.beginPath(); c.moveTo(w*.86,h*.76); c.quadraticCurveTo(w*.9,h*.52,w*.84,h*.42); c.stroke();
    c.strokeStyle='#ff7ab6'; c.lineWidth=6; c.beginPath(); c.moveTo(w*.5,h*.1); c.quadraticCurveTo(w*.6,h*.18,w*.68,h*.12); c.stroke();
    c.strokeStyle='#2f7fd8'; c.beginPath(); c.moveTo(w*.48,h*.72); c.lineTo(w*.62,h*.74); c.stroke(); });
  box(1.36,1.08,.06,'#fdfbf4',0,1.32,.02,eg); var pc=new THREE.Mesh(new THREE.PlaneGeometry(1.28,1.0),new THREE.MeshBasicMaterial({map:paintT})); pc.position.set(0,1.32,.06); eg.add(pc);
  var brush=box(.03,.03,.4,'#8a5a35',.3,.77,.14,eg); brush.rotation.y=1.2; box(.05,.05,.07,'#ff7ab6',.48,.77,.07,eg);
  mesh(new THREE.CylinderGeometry(.28,.28,.06,12),'#c98d5b',-1.7,.62,3.3,g); [[-1.85,3.2],[-1.55,3.2],[-1.7,3.48]].forEach(function(q){ box(.05,.6,.05,'#8a5a35',q[0],.3,q[1]); });
  var pal=mesh(new THREE.CylinderGeometry(.22,.22,.03,12),'#f2e3c6',-1.7,.67,3.3,g); pal.scale.z=.75; ['#ff6b5b','#ffd23f','#2f7fd8','#3fae4a','#ff7ab6'].forEach(function(col,i3){ var a3=i3/5*Math.PI*1.5; mesh(new THREE.SphereGeometry(.035,6,6),col,-1.7+Math.cos(a3)*.13,.7,3.3+Math.sin(a3)*.09,g); });

  /* window seat under the back window: cushion, pillows, an open book and a mug */
  box(1.7,.42,.5,'#c98d5b',-.1,.21,-3.72); box(1.72,.12,.5,'#7dd3fc',-.1,.48,-3.72); box(1.7,.06,.06,'#8a5a35',-.1,.03,-3.48);
  [[-.68,'#f9a8d4',-.2],[.48,'#fde68a',.25]].forEach(function(q){ var pw=box(.46,.32,.14,q[1],q[0],.69,-3.86); pw.rotation.x=-.25; pw.rotation.z=q[2]*.3; });
  var ob=new THREE.Group(); ob.position.set(-.08,.56,-3.66); ob.rotation.y=.35; g.add(ob); box(.18,.03,.26,'#6366f1',-.09,0,0,ob).rotation.z=.12; box(.18,.03,.26,'#6366f1',.09,0,0,ob).rotation.z=-.12; box(.17,.02,.24,'#fffaf0',-.085,.025,0,ob).rotation.z=.12; box(.17,.02,.24,'#fffaf0',.085,.025,0,ob).rotation.z=-.12;
  mesh(new THREE.CylinderGeometry(.07,.06,.13,10),'#f59e0b',.32,.6,-3.64,g); var mugH=mesh(new THREE.TorusGeometry(.04,.012,5,10),'#f59e0b',.4,.6,-3.64,g); mugH.rotation.y=Math.PI/2;

  /* mini football goal against the right wall: kick the ball in for a GOAL */
  var netT=texture(64,64,function(c,w,h){ c.clearRect(0,0,w,h); c.strokeStyle='rgba(31,35,64,.7)'; c.lineWidth=2; for(var i=0;i<=8;i++){ c.beginPath(); c.moveTo(i*8,0); c.lineTo(i*8,h); c.stroke(); c.beginPath(); c.moveTo(0,i*8); c.lineTo(w,i*8); c.stroke(); } });
  netT.wrapS=netT.wrapT=THREE.RepeatWrapping; var netM=new THREE.MeshBasicMaterial({map:netT,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  var GX0=HW-.8, GX1=HW-.12, GZ0=-2.4, GZ1=-.9, GH=1.15, gs=cur; cur=gRight;
  [GZ0,GZ1].forEach(function(z){ box(.1,GH,.1,'#ffffff',GX0,GH/2,z); box(.11,.08,.11,'#ef4444',GX0,GH*.25,z); box(.11,.08,.11,'#ef4444',GX0,GH*.75,z); box(.05,.05,GX1-GX0,'#ffffff',(GX0+GX1)/2,.03,z).rotation.y=Math.PI/2; box(.05,GH*.6,.05,'#ffffff',GX1,GH*.3,z); });
  box(.1,.1,GZ1-GZ0+.1,'#ffffff',GX0,GH,(GZ0+GZ1)/2);
  var turf=texture(128,96,function(c,w,h){ for(var i=0;i<6;i++){ c.fillStyle=i%2?'#2e9a52':'#33a85a'; c.fillRect(i*w/6,0,w/6+1,h); } c.strokeStyle='#ffffff'; c.lineWidth=4; c.strokeRect(w-46,14,44,h-28); c.beginPath(); c.arc(w-46,h/2,16,Math.PI/2,Math.PI*1.5); c.stroke(); });
  var tm2=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.9),new THREE.MeshPhongMaterial({map:turf,flatShading:true})); tm2.rotation.x=-Math.PI/2; tm2.position.set(GX0-.55,.014,(GZ0+GZ1)/2); g.add(tm2);
  function netP(w,h,x,y,z,rx,ry){ var t=netM.clone(); t.map=netT.clone(); t.map.needsUpdate=true; t.map.repeat.set(w*3,h*3); var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),t); m.position.set(x,y,z); m.rotation.set(rx||0,ry||0,0); gRight.add(m); }
  netP(GZ1-GZ0,GH*.6,GX1,GH*.3,(GZ0+GZ1)/2,0,Math.PI/2);
  var topW=Math.hypot(GX1-GX0,GH*.4); var tp=new THREE.Mesh(new THREE.PlaneGeometry(GZ1-GZ0,topW),netM); tp.position.set((GX0+GX1)/2,GH*.8,(GZ0+GZ1)/2); tp.rotation.order='YXZ'; tp.rotation.y=Math.PI/2; tp.rotation.x=-Math.PI/2+Math.atan2(GH*.4,GX1-GX0); gRight.add(tp);
  [GZ0,GZ1].forEach(function(z){ var sg=new THREE.Shape(); sg.moveTo(0,0); sg.lineTo(GX1-GX0,0); sg.lineTo(GX1-GX0,GH*.6); sg.lineTo(0,GH); sg.closePath(); var sm=new THREE.Mesh(new THREE.ShapeGeometry(sg),netM); sm.position.set(GX0,0,z); gRight.add(sm); });
  cur=gs; var goalCool=0;

  /* guitar leaning in the front-right corner */
  var gt=new THREE.Group(); gt.position.set(3.05,0,3.72); gt.rotation.set(.2,Math.PI+.15,0); g.add(gt);
  mesh(new THREE.SphereGeometry(.3,14,10),'#d97706',0,.4,0,gt).scale.set(1,1,.32); mesh(new THREE.SphereGeometry(.23,14,10),'#d97706',0,.76,0,gt).scale.set(1,1,.32);
  mesh(new THREE.CircleGeometry(.08,14),'#1f2340',0,.62,.1,gt); box(.2,.05,.03,'#1f2340',0,.34,.1,gt);
  box(.08,.8,.05,'#7a4a28',0,1.32,0,gt); box(.13,.2,.05,'#5a3a20',0,1.8,0,gt);
  [-.02,0,.02].forEach(function(x){ box(.006,1.38,.006,'#e5e7eb',x,1.05,.11,gt); });

  /* backpack by the left wall */
  var bp=new THREE.Group(); bp.position.set(-3.6,0,-.45); bp.rotation.y=1.25; g.add(bp);
  box(.5,.6,.3,'#f97316',0,.32,0,bp); mesh(new THREE.SphereGeometry(.25,10,6,0,Math.PI*2,0,Math.PI/2),'#f97316',0,.6,0,bp).scale.set(1,.45,.6);
  box(.36,.28,.1,'#1b2a5c',0,.24,.18,bp); box(.38,.04,.02,'#ffd23f',0,.4,.235,bp); box(.06,.5,.04,'#1b2a5c',-.16,.38,-.17,bp); box(.06,.5,.04,'#1b2a5c',.16,.38,-.17,bp);

  /* photo string above the bed */
  (function(){ var gs2=cur; cur=gBack; var x0=-3.8, x1=-2.2, pts=[]; for(var i=0;i<=12;i++){ var t=i/12; pts.push(new THREE.Vector3(x0+(x1-x0)*t,2.42-Math.sin(t*Math.PI)*.12,-HD+.05)); }
    gBack.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x8a5a35})));
    [['#7dd3fc','#3fae4a'],['#fdba74','#2f7fd8'],['#f9a8d4','#ffd23f'],['#86efac','#6366f1']].forEach(function(c,i){ var t=(i+.5)/4, x=x0+(x1-x0)*t, y=2.42-Math.sin(t*Math.PI)*.12-.24;
      var f=box(.3,.36,.02,'#ffffff',x,y,-HD+.06); f.rotation.z=(i%2?.08:-.08); box(.24,.12,.022,c[0],x,y+.06,-HD+.07).rotation.z=f.rotation.z; box(.24,.1,.022,c[1],x,y-.04,-HD+.07).rotation.z=f.rotation.z; box(.05,.08,.03,'#ffd23f',x,y+.2,-HD+.08); });
    cur=gs2; })();

  /* headphones on the desk */
  var hp=mesh(new THREE.TorusGeometry(.15,.022,6,16,Math.PI),'#1f2340',2.05,.87,-3.5,g); hp.rotation.x=-Math.PI/2; [-.15,.15].forEach(function(x){ mesh(new THREE.CylinderGeometry(.07,.07,.06,12),'#ec4899',2.05+x,.87,-3.5,g); });

  /* wall shelf with little plants on the right wall */
  (function(){ var gs3=cur; cur=gRight; box(.3,.05,1.1,'#8a5a35',HW-.15,2.05,-2.4); [[-2.8,'#f59e0b'],[-2.4,'#ec4899'],[-2.0,'#0ea5e9']].forEach(function(q){ mesh(new THREE.CylinderGeometry(.08,.065,.14,8),q[1],HW-.17,2.15,q[0],gRight); mesh(new THREE.IcosahedronGeometry(.11,0),'#3fae4a',HW-.17,2.3,q[0],gRight); }); cur=gs3; })();

  /* the ball */
  var ballM=new THREE.Mesh(BALL.m.geometry,BALL.m.material); g.add(ballM);
  var ballSh=new THREE.Mesh(new THREE.CircleGeometry(.26,14),new THREE.MeshBasicMaterial({color:0x1f2340,transparent:true,opacity:.22,depthWrite:false})); ballSh.rotation.x=-Math.PI/2; g.add(ballSh);
  var ball={x:.6,z:1.5,vx:0,vz:0,r:.24,cool:0};

  /* colliders in room coordinates: x0,x1,z0,z1,top, plat = can stand on it */
  var BOX=[
    {x0:-3.95,x1:-2.05,z0:-4,z1:-.95,top:.66,plat:true},
    {x0:-1.85,x1:-1.25,z0:-3.9,z1:-3.3,top:.6,plat:true},
    {x0:1.5,x1:3.9,z0:-4,z1:-2.95,top:.84},
    {x0:2.35,x1:3.05,z0:-2.8,z1:-2.1,top:1.2},
    {x0:.9,x1:1.4,z0:-3.85,z1:-3.3,top:1.2},
    {x0:HW-.5,x1:HW,z0:1.8,z1:3.4,top:2.0},
    {x0:3.25,x1:3.55,z0:1.25,z1:1.55,top:1.9},
    {x0:2.85,x1:3.75,z0:-.35,z1:.6,top:2.6},
    {x0:1.55,x1:2.85,z0:2.35,z1:3.45,top:.6,plat:true},
    {x0:.9,x1:1.4,z0:3.0,z1:3.5,top:.6},
    {x0:-3.5,x1:-2.3,z0:2.5,z1:3.5,top:2.2},
    {x0:-2.0,x1:-1.4,z0:3.0,z1:3.6,top:.66},
    {x0:-3.95,x1:-3.4,z0:3.4,z1:3.95,top:2.6},
    {x0:-.95,x1:.75,z0:-4,z1:-3.47,top:.54,plat:true},
    {x0:2.75,x1:3.35,z0:3.45,z1:3.95,top:1.9},
    {x0:-3.95,x1:-3.3,z0:-.75,z1:-.15,top:.62},
    {x0:GX0-.06,x1:GX0+.06,z0:GZ0-.06,z1:GZ0+.06,top:1.2},{x0:GX0-.06,x1:GX0+.06,z0:GZ1-.06,z1:GZ1+.06,top:1.2}
  ];
  var MINX=-HW+.36, MAXX=HW-.36, MINZ=-HD+.38, MAXZ=HD-.45;
  function local(x,z){ return {x:x-RX,z:z-RZ}; }
  function inBox(b,x,z){ return x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1; }
  function ground(x,z,y){ var p=local(x,z), gy=0; BOX.forEach(function(b){ if(b.plat&&b.top>gy&&y>=b.top-STEP_UP&&inBox(b,p.x,p.z)) gy=b.top; }); return gy; }
  function pushBox(p,b,r){ var cx=Math.max(b.x0,Math.min(p.x,b.x1)), cz=Math.max(b.z0,Math.min(p.z,b.z1)), ex=p.x-cx, ez=p.z-cz, e=Math.sqrt(ex*ex+ez*ez);
    if(e>=r) return null;
    if(e>1e-4){ p.x=cx+ex/e*r; p.z=cz+ez/e*r; return {nx:ex/e,nz:ez/e}; }
    var l=p.x-b.x0, r2=b.x1-p.x, bk=p.z-b.z0, f=b.z1-p.z, m=Math.min(l,r2,bk,f);
    if(m===l){ p.x=b.x0-r; return {nx:-1,nz:0}; } if(m===r2){ p.x=b.x1+r; return {nx:1,nz:0}; } if(m===bk){ p.z=b.z0-r; return {nx:0,nz:-1}; } p.z=b.z1+r; return {nx:0,nz:1}; }
  function push(o,y){ var p=local(o.x,o.z);
    BOX.forEach(function(b){ if(b.plat&&y>=b.top-.05) return; pushBox(p,b,PR); });
    p.x=Math.max(MINX,Math.min(MAXX,p.x)); p.z=Math.max(MINZ,Math.min(MAXZ,p.z));
    o.x=p.x+RX; o.z=p.z+RZ; }

  var kickSnd=0;
  function kick(dx,dz,speed){ var d=Math.hypot(dx,dz)||1; ball.vx=dx/d*speed; ball.vz=dz/d*speed; ball.cool=.3; beep(170,110,.07,'square',.045); }
  function stepBallIn(dt){
    var p=local(P.x,P.z), hs=Math.hypot(P.vx,P.vz);
    ball.cool=Math.max(0,ball.cool-dt);
    var dx=ball.x-p.x, dz=ball.z-p.z, d=Math.hypot(dx,dz), reach=PR+ball.r+.06;
    if(d<reach&&P.y<.7){
      if(hs>.4&&ball.cool<=0&&(dx*P.vx+dz*P.vz)>0){ var mx=dx/d+P.vx/hs, mz=dz/d+P.vz/hs; kick(mx,mz,Math.min(4.2,1.4+hs*.38)); }
      var k2=reach/(d||1e-3); ball.x=p.x+dx*k2; ball.z=p.z+dz*k2;
    }
    var sp=Math.hypot(ball.vx,ball.vz);
    if(sp>0){ var ns=Math.max(0,sp*Math.exp(-.16*dt)-.035*dt); if(ns<.02) ns=0; ball.vx*=ns/sp; ball.vz*=ns/sp; }
    ball.x+=ball.vx*dt; ball.z+=ball.vz*dt;
    goalCool=Math.max(0,goalCool-dt);
    if(ball.x>GX0+.05&&ball.z>GZ0+.08&&ball.z<GZ1-.08){ if(goalCool<=0&&Math.hypot(ball.vx,ball.vz)>.25){ goalCool=3; toast('⚽ GOAL! Nice kick.'); beep(523,659,.12,'square',.05); setTimeout(function(){ beep(659,880,.18,'square',.05); },150); }
      if(ball.vx>0) ball.vx*=-.15; ball.vz*=.6; if(ball.x>GX1-ball.r) ball.x=GX1-ball.r; }
    var bounced=0, e=.84;
    if(ball.x<-HW+ball.r){ ball.x=-HW+ball.r; ball.vx=Math.abs(ball.vx)*e; bounced=Math.abs(ball.vx); }
    if(ball.x>HW-ball.r){ ball.x=HW-ball.r; ball.vx=-Math.abs(ball.vx)*e; bounced=Math.abs(ball.vx); }
    if(ball.z<-HD+ball.r){ ball.z=-HD+ball.r; ball.vz=Math.abs(ball.vz)*e; bounced=Math.abs(ball.vz); }
    if(ball.z>HD-.35){ ball.z=HD-.35; ball.vz=-Math.abs(ball.vz)*e; bounced=Math.abs(ball.vz); }
    BOX.forEach(function(b){ var q={x:ball.x,z:ball.z}, n=pushBox(q,b,ball.r); if(n){ ball.x=q.x; ball.z=q.z; var vn=ball.vx*n.nx+ball.vz*n.nz; if(vn<0){ ball.vx-=(1+e)*vn*n.nx; ball.vz-=(1+e)*vn*n.nz; bounced=Math.max(bounced,-vn); } } });
    if(bounced>.7&&T-kickSnd>.12){ kickSnd=T; beep(120,90,.05,'sine',Math.min(.05,bounced*.012)); }
    ballM.position.set(ball.x,ball.r,ball.z); ballSh.position.set(ball.x,.015,ball.z);
    var s2=Math.hypot(ball.vx,ball.vz); if(s2>0){ var ax=new THREE.Vector3(ball.vz,0,-ball.vx).normalize(); ballM.rotateOnWorldAxis(ax,s2*dt/ball.r); }
    kickI.x=RX+ball.x; kickI.z=RZ+ball.z;
  }

  function timeStr(){ var h=skyHour(), hh=Math.floor(h), mm=Math.floor((h-hh)*60); return ((hh%12)||12)+':'+(mm<10?'0':'')+mm+' '+(hh<12?'AM':'PM'); }
  function sitAt(x,z,y,ry){ P.x=RX+x; P.z=RZ+z; P.y=y; P.vx=P.vz=P.vy=0; P.ry=ry; P.emote='sit'; P.emoteT=999; }

  /* interactions (only reachable inside, the room is far from the island) */
  inter(RX-HW+.9,RZ+1.7,1.1,'Go back outside 🚪',function(){ exitRoom(); },0,'roomdoor');
  inter(RX+2.7,RZ-1.9,1.3,'Use the computer 💻',function(){ focusOn(new THREE.Vector3(RX+2.7,1.43,RZ-3.705),new THREE.Vector3(0,0,1),1.05); setTimeout(function(){ if(INDOOR&&RF) OS.show(); },650); },0,'roompc');
  inter(RX-2.4,RZ+2.1,1.2,'Look at the painting 🎨',function(){ var c=worldOf(eg,0,1.32,.06); focusOn(c,new THREE.Vector3(Math.sin(eg.rotation.y),0,Math.cos(eg.rotation.y)),1.55); toast('A sunset over the island. Half done 🎨 Walk to step back.',3400); },0,'roompaint');
  inter(RX-1.75,RZ-1.7,1.0,'Sit on the bed 🛏️',function(){ sitAt(-2.45,-1.95,.66,Math.PI/2); },0,'roombed');
  inter(RX-2.2,RZ-.55,1.0,'Pet Kiwi the cat 🐱',function(){ toast('Kiwi purrs and keeps sleeping 💤',2600); beep(300,260,.25,'sine',.03); },0,'roomcat');
  inter(RX-1.2,RZ-2.8,.9,'Check the watch ⌚',function(){ toast('⌚ It is '+timeStr()+' on the island.',2800); },0,'roomwatch');
  inter(RX+2.3,RZ+.75,1.0,'Look in the mirror 🪞',function(){ P.ry=Math.atan2(.95,-.6); emote('wave'); toast('Looking good, <b>'+esc(save.name)+'</b>! ✨',2600); },0,'roommirror');
  inter(RX+2.2,RZ+2.0,.9,'Relax on the bean bag 🛋️',function(){ sitAt(2.2,2.9,.6,Math.PI); },0,'roombean');
  inter(RX-2.6,RZ+.1,1.0,'Look at the posters 🖼️',function(){ focusOn(new THREE.Vector3(RX-HW+.06,3.25,RZ-1.7),new THREE.Vector3(1,0,0),2.7); toast('My M.S. CS class of 2026 poster, Kick Off, and Build. Test. Debug. Repeat. Walk to step back.',3600); },0,'roomposters');
  var kickI=inter(RX+ball.x,RZ+ball.z,1.2,'Kick the ball ⚽',function(){ kick(Math.sin(P.ry),Math.cos(P.ry),5.2); },0,'roomball');

  function enter(){
    if(INDOOR) return;
    INDOOR=true; document.body.classList.add('indoor');
    rs.add(me.g); rs.add(me.shadow);
    P.x=RX-HW+2.2; P.z=RZ+1.0; P.y=0; P.vx=P.vz=P.vy=0; P.ry=Math.PI/2; P.emote=null; P.onGround=true;
    camYaw=0; camPitch=.55; RF=null; camT.set(P.x,1.1,P.z); cam(1);
    beep(520,780,.12,'triangle',.04); fadeFlash();
    var el=$('loc'); el.innerHTML='<i style="background:#ff6b5b"></i>Dylan\'s Room · Home'; el.classList.add('on'); clearTimeout(el._t); el._t=setTimeout(function(){ el.classList.remove('on'); },2600);
    if(!save.roomSeen){ save.roomSeen=1; persist(); toast('Welcome to my room 🏠 Walk into the ball to kick it. The computer opens my portfolio.',4200); }
  }
  function exit(silent){
    if(!INDOOR) return;
    INDOOR=false; RF=null; document.body.classList.remove('indoor'); gBack.visible=gLeft.visible=gRight.visible=true; gFront.visible=false; if(osOpen) OS.hide();
    scene.add(me.g); scene.add(me.shadow);
    var o=SPOTS.cottageOut; P.x=o.p.x; P.z=o.p.z; P.y=groundAt(o.p.x,o.p.z,50); P.vx=P.vz=P.vy=0; P.ry=o.ry; P.emote=null;
    camYaw=P.ry+Math.PI; camPitch=.38; camT.set(P.x,P.y+1.1,P.z);
    if(!silent){ beep(780,520,.12,'triangle',.04); fadeFlash(); }
  }
  function fadeFlash(){ var f=document.createElement('div'); f.className='room-fade'; document.body.appendChild(f); setTimeout(function(){ f.remove(); },520); }
  var RF=null;
  function freeCursor(){ try{ if(document.pointerLockElement) document.exitPointerLock(); }catch(e){} }
  function focusOn(pos,nrm,dist,cb){ freeCursor(); RF={eye:pos.clone().add(nrm.clone().multiplyScalar(dist)).add(new THREE.Vector3(0,.1,0)),look:pos.clone(),cb:cb}; P.vx=P.vz=0; }
  function unfocus(){ if(!RF) return false; var cb=RF.cb; RF=null; if(cb) cb(); return true; }
  window.__roomUnfocus=unfocus;
  function cut(){ var cx=camera.position.x-RX, cz=camera.position.z-RZ; gRight.visible=!(cx>HW-.25); gLeft.visible=!(cx<-HW+.25); gBack.visible=!(cz<-HD+.25); gFront.visible=!(cz>HD-.25); }
  function cam(dt){
    var k=Math.min(1,dt*5);
    if(RF){ var kf=Math.min(1,dt*4); camP.lerp(RF.eye,kf); camL.lerp(RF.look,kf); camera.position.copy(camP); camera.lookAt(camL); cut(); return; }
    var p=local(P.x,P.z), asp=camera.aspect||1.6, t=Math.tan(camera.fov*Math.PI/360);
    var base=Math.max(9,Math.min(16,4.9/(t*Math.min(asp,1.6)))), d=Math.max(4.5,Math.min(18,base*camDist/8.5));
    var pitch=Math.max(.12,Math.min(1.35,camPitch));
    var tx=RX+p.x*.45, ty=1.25, tz=RZ+p.z*.45;
    var ex=tx+Math.sin(camYaw)*Math.cos(pitch)*d, ey=ty+Math.sin(pitch)*d, ez=tz+Math.cos(camYaw)*Math.cos(pitch)*d;
    camP.x+=(ex-camP.x)*k; camP.y+=(ey-camP.y)*k; camP.z+=(ez-camP.z)*k;
    camL.x+=(tx-camL.x)*k; camL.y+=(ty-camL.y)*k; camL.z+=(tz-camL.z)*k;
    camera.position.copy(camP); camera.lookAt(camL); cut();
  }
  var dayTex=null, chk=0, viewT=0;
  function step(dt,T2){
    if(!INDOOR) return;
    stepBallIn(dt);
    if(RF&&!osOpen&&(keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||joy.on)) unfocus();
    cursor.visible=(T2%1)<.55; watchFace.visible=(T2%2)<1.6;
    var hr=skyHour(); hH.rotation.z=-((hr%12)/12)*Math.PI*2; mH.rotation.z=-((hr%1))*Math.PI*2;
    viewT+=dt; if(viewT>.12){ viewT=0; drawView(T2); }
    var night=env.day<.42, bi=night?1.0:.45;
    bulbs.forEach(function(b,i){ b.material.emissiveIntensity=bi*(.75+.25*Math.sin(T2*2+i)); });
    chk-=dt; if(chk<=0){ chk=.5; sunIn.intensity=(.12+env.day*.55)*(1-env.c*.4); hemi.intensity=.45+env.day*.25; rs.background.set(night?'#141a38':'#2a3466'); lamp.intensity=night?.95:.7; cornerLamp.intensity=night?.8:.4; }
    shade.material.emissiveIntensity=night?.7:.25; cshade.material.emissiveIntensity=night?.8:.35; cornerShade.material.emissiveIntensity=night?.85:.4; lamp2.intensity=night?.85:.45;
    var br=1+Math.sin(T2*1.6)*.03; cat.b.scale.set(1,br,1); if(cat.tail) cat.tail.rotation.y=Math.sin(T2*.8)*.3;
    renderMirror();
  }
  return {scene:rs,enter:enter,exit:exit,ground:ground,push:push,cam:cam,step:step,RX:RX,RZ:RZ,ball:function(){ return {x:ball.x,z:ball.z,vx:ball.vx,vz:ball.vz}; },focused:function(){ return !!RF; },kick:function(dx,dz,s){ kick(dx,dz,s); },indoor:function(){ return INDOOR; }};
})();
function enterRoom(){ ROOM.enter(); }
function exitRoom(silent){ ROOM.exit(silent); }

function frame(){
  var dt=Math.min(.05,clock.getDelta()); T+=dt;
  if(document.pointerLockElement&&(uiLocked()||(INDOOR&&ROOM.focused()))) document.exitPointerLock();
  if(siteOpen||osOpen){ requestAnimationFrame(frame); return; }
  AUD.step(dt);
  stepPlayer(dt); stepCamera(dt); stepInteract(); stepLocation(); stepCoins(dt,T); stepParts(dt); stepRemotes(dt); stepFish(dt);
  fountain.update(dt,T);
  waveT+=dt; if(waveT>.033){ waveWater(T); waveT=0; }
  if(beam){ beam.rotation.y+=dt*.8; stepBeams(); }
  stepEnv(dt); stepPrecip(dt);
  scoops.forEach(function(c,i){ c.rotation.y+=dt*1.2; c.position.y=c.userData.by+Math.sin(T*1.6+i)*.1; });
  if(barrier&&carParkBooth){ var bd=Math.hypot(P.x-carParkBooth.x,P.z-carParkBooth.z); barrier.rotation.z+=((bd<6?1.3:0)-barrier.rotation.z)*Math.min(1,dt*4); }
  MARKERS.forEach(function(m,i){ m.visible=!FX.id; m.rotation.y+=dt*2; m.position.y=m.userData.by+Math.sin(T*3+i)*.2; });
  clouds.forEach(function(c){ c.position.x+=c.userData.s*dt*2; if(c.position.x>200) c.position.x=-200; });
  birds.forEach(function(b){ var u=b.userData; u.a+=dt*u.sp; b.position.set(Math.cos(u.a)*u.rad,u.h+Math.sin(u.a*3)*1.5,Math.sin(u.a)*u.rad); b.rotation.y=-u.a; var fl=Math.sin(T*8+u.rad)*.6; u.l.rotation.z=fl; u.r.rotation.z=-fl; });
  crabs.forEach(function(c){ var u=c.userData; u.a+=dt*.05*u.dir; var R=islandR(u.a)-2.2; c.position.set(Math.cos(u.a)*R,terrainH(Math.cos(u.a)*R,Math.sin(u.a)*R),Math.sin(u.a)*R); c.rotation.y=-u.a; if(Math.random()<dt*.15) u.dir*=-1; });
  if(boat){ boat.position.y=SEA_Y+.1+waveH(boat.position.x,boat.position.z,T); boat.rotation.z=Math.sin(T*1.1)*.05; }
  puffs.forEach(function(p){ p.t+=dt*.25; if(p.t>1) p.t-=1; var e=smoke[p.e]; p.m.visible=!(e.fx&&FX.id===e.fx); p.m.position.set(e.x+p.t*1.2,e.y+p.t*4,e.z); p.m.scale.setScalar(.6+p.t*1.4); p.m.material.opacity=.7*(1-p.t); });
  WIND.t.value=T; WIND.g.value=1+env.st*1.6+env.r*.6+env.c*.25;
  stepNPCs(dt); stepAnimals(dt,T); stepSeaFish(dt,T); stepBall(dt); stepCozy(dt,T); stepCozy2(dt,T); stepFocus(dt);
  stepTags();
  miniT+=dt; if(miniT>.1){ miniT=0; drawMap(miniC,300,false); }
  ROOM.step(dt,T);
  pushPresence(false);
  renderer.render(INDOOR?ROOM.scene:scene,camera);
  requestAnimationFrame(frame);
}
bakePools();
requestAnimationFrame(frame);
openSite();
window.__islandBooted=true; if(window.IslandMonitor) IslandMonitor.mark('island_ready');
if(location.protocol==='file:') window.__dbg={shot:function(e,l){ DBGSHOT=e?{e:e,l:l}:null; },lay:LAY,face:face,cam:function(y,p,d){ camYaw=y; camPitch=p; if(d){ camDist=d; camDistNow=d; } camT.set(P.x,P.y+1.1,P.z); },room:ROOM,P:P,groundAt:groundAt,terrainH:terrainH,SOL:SOL,tower:function(){return towerTop;},teleport:teleport,fish:function(){ return FISHES.slice(0,3).map(function(F){ var p=F.f.g.position; return [p.x.toFixed(2),p.y.toFixed(2),p.z.toFixed(2),F.f.g.visible,F.f.g.parent===scene]; }).concat([[camera.position.x.toFixed(1),camera.position.y.toFixed(1),camera.position.z.toFixed(1)],[P.x.toFixed(1),P.z.toFixed(1)]]); }};
})();
