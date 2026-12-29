// Aurora Curling - original curling game for the make.fun bounty.
// Run: deno run --allow-net main.ts (serves on :8000). No assets, no dependencies.
export const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Aurora Curling</title><style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,Segoe UI,Roboto,sans-serif;color:#eaf2ff;min-height:100vh;background:radial-gradient(900px 420px at 20% -10%,rgba(64,255,190,.28),transparent 60%),radial-gradient(800px 400px at 85% -5%,rgba(150,90,255,.3),transparent 60%),linear-gradient(#060b1d,#0a1430)}
.wrap{max-width:1240px;margin:0 auto;padding:18px 16px 28px}h1{margin:4px 0 2px;font-size:clamp(28px,4vw,44px)}h1 span{background:linear-gradient(90deg,#5fffc4,#6fc7ff,#c49aff);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{opacity:.85;margin:0 0 12px}.hud{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:10px 0}
.pill{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);border-radius:999px;padding:7px 14px;font-weight:600}.pill b{color:#5fffc4}.ai{color:#ff9db1}
button{background:#173a6b;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer}button:hover{background:#1f4c8a}#sweep.on{background:#0e7a5f}
input[type=range]{width:150px;vertical-align:middle}canvas{width:100%;height:auto;display:block;border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.5);touch-action:none;cursor:crosshair}
#msg{font-size:18px;font-weight:700;min-height:26px;margin:10px 2px 0}.help{opacity:.82;line-height:1.55;max-width:920px}</style></head>
<body><div class="wrap"><h1>🥌 <span>Aurora Curling</span></h1>
<p class="sub">Three ends under the northern lights. Out-draw the Aurora AI, guard the house, take out its stones.</p>
<div class="hud"><span class="pill">End <b id="end">1</b>/3</span><span class="pill">You <b id="ps">0</b> · <span class="ai">AI</span> <b id="as">0</b></span>
<span class="pill">Stones left — You <b id="pl">4</b> · AI <b id="al">4</b></span>
<label><b>Curl</b> <input id="spin" type="range" min="-100" max="100" value="25"> <span id="spinv"></span></label>
<button id="sweep">🧹 Hold to sweep (Space)</button><button id="restart">↻ New match</button><button id="sound">🔊 Sound</button></div>
<canvas id="c" width="1200" height="640"></canvas><p id="msg"></p>
<p class="help"><b>How to play:</b> drag back from your stone like a slingshot — the dotted line previews the shot — and release to throw. Set <b>curl</b> first to bend around guards. While your stone slides, <b>hold Space / Sweep</b> to polish the ice: less friction, straighter, farther. You and the AI alternate 4 stones each per end. Only the team closest to the button scores, one point per stone nearer than the opponent best. Highest total after 3 ends wins.</p></div>
<script>'use strict';var cv=document.getElementById('c'),ctx=cv.getContext('2d');
var W=1200,H=640,HOUSE={x:975,y:320},HACK={x:155,y:320},R=22,FRIC=58;
var stones=[],turn='you',thrown={you:0,ai:0},score={you:0,ai:0},end=1,state='aim',drag=null,sweeping=false,soundOn=true,aiTimer=0,shake=0;
var stars=[];for(var i=0;i<130;i++)stars.push({x:Math.random()*W,y:Math.random()*150,r:Math.random()*1.6+.4});
function el(id){return document.getElementById(id)}function say(t){el('msg').textContent=t}
function beep(f,d,g){if(!soundOn)return;try{var A=beep.a||(beep.a=new (window.AudioContext||window.webkitAudioContext)());var o=A.createOscillator(),v=A.createGain();o.frequency.value=f;v.gain.setValueAtTime(g||.12,A.currentTime);v.gain.exponentialRampToValueAtTime(.001,A.currentTime+(d||.15));o.connect(v);v.connect(A.destination);o.start();o.stop(A.currentTime+(d||.15))}catch(e){}}
function spinVal(){return el('spin').value/100}
function spinLabel(){var s=spinVal();el('spinv').textContent=s===0?'straight':(s>0?'↷ ':'↶ ')+(Math.abs(s)<.4?'gentle':Math.abs(s)<.75?'medium':'strong')}
el('spin').addEventListener('input',spinLabel);spinLabel();
function hud(){el('end').textContent=Math.min(end,3);el('ps').textContent=score.you;el('as').textContent=score.ai;el('pl').textContent=4-thrown.you;el('al').textContent=4-thrown.ai}
function newEnd(){stones=[];thrown={you:0,ai:0};turn='you';state='aim';drag=null;say('End '+end+' — your throw. Drag back from the stone and release!');hud()}
function newMatch(){score={you:0,ai:0};end=1;newEnd()}el('restart').onclick=newMatch;
el('sound').onclick=function(){soundOn=!soundOn;this.textContent=soundOn?'🔊 Sound':'🔇 Muted'};
function pos(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
cv.addEventListener('pointerdown',function(e){if(state!=='aim'||turn!=='you')return;var p=pos(e);if(Math.hypot(p.x-HACK.x,p.y-HACK.y)<140){drag=p;cv.setPointerCapture(e.pointerId)}});
cv.addEventListener('pointermove',function(e){if(drag)drag=pos(e)});
cv.addEventListener('pointerup',function(e){if(!drag)return;var p=pos(e),vx=(HACK.x-p.x)*2.3,vy=(HACK.y-p.y)*2.3;drag=null;var sp=Math.hypot(vx,vy);if(sp<70){say('Too soft — drag back further.');return}if(sp>560){vx*=560/sp;vy*=560/sp}throwStone('you',vx,vy,spinVal())});
function throwStone(team,vx,vy,spin){stones.push({x:HACK.x,y:HACK.y,vx:vx,vy:vy,team:team,spin:spin,out:false});thrown[team]++;state='slide';beep(team==='you'?520:340,.18,.08);say(team==='you'?'Stone away! Hold Space to sweep.':'AI throws…');hud()}
function aiThrow(){var yours=stones.filter(function(s){return s.team==='you'&&!s.out});var tx=HOUSE.x+(Math.random()*70-35),ty=HOUSE.y+(Math.random()*90-45),take=false;
var best=yours.sort(function(a,b){return Math.hypot(a.x-HOUSE.x,a.y-HOUSE.y)-Math.hypot(b.x-HOUSE.x,b.y-HOUSE.y)})[0];
if(best&&Math.hypot(best.x-HOUSE.x,best.y-HOUSE.y)<95&&Math.random()<.65){tx=best.x;ty=best.y;take=true}
var dx=tx-HACK.x,dy=ty-HACK.y,dist=Math.hypot(dx,dy);var power=Math.sqrt(2*FRIC*dist)*(take?1.12:1)*(0.97+Math.random()*0.06);
var ang=Math.atan2(dy,dx)+(Math.random()-.5)*0.022;throwStone('ai',Math.cos(ang)*power,Math.sin(ang)*power,(Math.random()-.5)*1.1)}
function allStopped(){return stones.every(function(s){return s.out||Math.hypot(s.vx,s.vy)<4})}
function endScore(){function d(s){return Math.hypot(s.x-HOUSE.x,s.y-HOUSE.y)}var live=stones.filter(function(s){return !s.out&&d(s)<=172}).sort(function(a,b){return d(a)-d(b)});
if(!live.length)return{team:null,pts:0};var t=live[0].team,pts=0;for(var i=0;i<live.length;i++){if(live[i].team===t)pts++;else break}return{team:t,pts:pts}}
function finishEnd(){var r=endScore();if(r.team)score[r.team]+=r.pts;hud();
if(end>=3){state='over';say((score.you>score.ai?'🏆 You win the Aurora Cup '+score.you+'–'+score.ai+'!':score.you<score.ai?'The AI takes it '+score.ai+'–'+score.you+'. Rematch?':'🤝 A perfect tie, '+score.you+'–'+score.ai+'!')+' Press New match to play again.');beep(660,.4,.15);setTimeout(function(){beep(880,.5,.15)},220)}
else{say(r.team?('End '+end+': '+(r.team==='you'?'you score ':'AI scores ')+r.pts+'. Next end…'):('End '+end+': blank end, no score.'));state='between';setTimeout(function(){end++;newEnd()},2600)}}
function nextTurn(){if(thrown.you>=4&&thrown.ai>=4){finishEnd();return}turn=turn==='you'?'ai':'you';
if(turn==='ai'){state='aiwait';aiTimer=1.1;say('AI is reading the ice…')}else{state='aim';say('Your throw — '+(4-thrown.you)+' stone(s) left this end.')}hud()}
function physics(dt){stones.forEach(function(s){if(s.out)return;var sp=Math.hypot(s.vx,s.vy);if(sp<4){s.vx=0;s.vy=0;return}
var mine=s===stones[stones.length-1]&&s.team==='you';var fr=mine&&sweeping?FRIC*.45:FRIC;
var curl=26*s.spin*Math.min(1,sp/220)*(mine&&sweeping?.35:1);var px=-s.vy/sp,py=s.vx/sp;
s.vx+=px*curl*dt;s.vy+=py*curl*dt;var ns=Math.max(0,sp-fr*dt);s.vx*=ns/sp;s.vy*=ns/sp;s.x+=s.vx*dt;s.y+=s.vy*dt;
if(s.y<140+R){s.y=140+R;s.vy=Math.abs(s.vy)*.55}if(s.y>H-54-R){s.y=H-54-R;s.vy=-Math.abs(s.vy)*.55}
if(s.x>W-28||s.x<24){s.out=true;s.vx=0;s.vy=0;say('Stone slides out of play!')}});
for(var i=0;i<stones.length;i++)for(var j=i+1;j<stones.length;j++){var a=stones[i],b=stones[j];if(a.out||b.out)continue;
var dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>0&&d<R*2){var nx=dx/d,ny=dy/d,ov=(R*2-d)/2;a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
var va=a.vx*nx+a.vy*ny,vb=b.vx*nx+b.vy*ny;if(va-vb>0){var imp=(va-vb)*.92;a.vx-=imp*nx;a.vy-=imp*ny;b.vx+=imp*nx;b.vy+=imp*ny;
if(va-vb>40){beep(180+Math.random()*80,.09,.16);shake=Math.min(5,(va-vb)/60)}}}}
if(state==='slide'&&allStopped()){stones.forEach(function(s){s.vx=0;s.vy=0});nextTurn()}}
function circle(x,y,r,f){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=f;ctx.fill()}
function drawStone(x,y,team){ctx.beginPath();ctx.ellipse(x+3,y+6,R,R*.82,0,0,7);ctx.fillStyle='rgba(20,50,90,.28)';ctx.fill();
var g=ctx.createRadialGradient(x-7,y-9,4,x,y,R);g.addColorStop(0,'#fff');g.addColorStop(.55,'#cfd9e6');g.addColorStop(1,'#7e93ad');
circle(x,y,R,g);ctx.lineWidth=2;ctx.strokeStyle='#54687f';ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.stroke();
circle(x,y,R*.62,team==='you'?'#0e9f7a':'#e5486c');circle(x,y,R*.3,'#f4f8ff');
ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,R*.45,-.6,1.5);ctx.stroke()}
function draw(t){ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.85;if(shake<.2)shake=0}
var sky=ctx.createLinearGradient(0,0,0,170);sky.addColorStop(0,'#071233');sky.addColorStop(1,'#123a5e');ctx.fillStyle=sky;ctx.fillRect(-10,-10,W+20,180);
stars.forEach(function(s){ctx.globalAlpha=.5+.5*Math.sin(t/700+s.x);circle(s.x,s.y,s.r,'#fff')});ctx.globalAlpha=1;
for(var band=0;band<3;band++){ctx.beginPath();for(var x=0;x<=W;x+=24){var y=34+band*26+Math.sin(x/210+t/1600+band*1.7)*20;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}
for(var x2=W;x2>=0;x2-=24)ctx.lineTo(x2,86+band*26+Math.sin(x2/210+t/1600+band*1.7)*20);ctx.closePath();
ctx.fillStyle=['rgba(80,255,190,.2)','rgba(110,200,255,.16)','rgba(190,130,255,.15)'][band];ctx.fill()}
ctx.fillStyle='#eaf6ff';ctx.font='700 21px system-ui';ctx.fillText('AURORA CURLING CLUB',28,42);
ctx.font='600 15px system-ui';ctx.globalAlpha=.85;ctx.fillText('you = teal · AI = rose · closest to the button scores',28,66);ctx.globalAlpha=1;
var ice=ctx.createLinearGradient(0,120,0,H);ice.addColorStop(0,'#eef7ff');ice.addColorStop(.5,'#d7ecfb');ice.addColorStop(1,'#bcdcf5');
ctx.fillStyle=ice;ctx.beginPath();ctx.roundRect(18,118,W-36,H-150,26);ctx.fill();ctx.strokeStyle='rgba(70,130,190,.35)';ctx.lineWidth=2;ctx.stroke();
ctx.save();ctx.beginPath();ctx.roundRect(18,118,W-36,H-150,26);ctx.clip();
for(var px=60;px<W;px+=46){ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px,118);ctx.lineTo(px,H-32);ctx.stroke()}
ctx.strokeStyle='rgba(40,100,180,.55)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(30,HOUSE.y);ctx.lineTo(W-30,HOUSE.y);ctx.stroke();
ctx.strokeStyle='rgba(220,60,80,.7)';[HOUSE.x,360].forEach(function(x){ctx.beginPath();ctx.moveTo(x,128);ctx.lineTo(x,H-42);ctx.stroke()});
ctx.fillStyle='rgba(40,80,140,.85)';ctx.font='600 13px system-ui';ctx.fillText('hog line',368,146);ctx.fillText('tee line',HOUSE.x+8,146);
circle(HOUSE.x,HOUSE.y,150,'#2f6fd0');circle(HOUSE.x,HOUSE.y,104,'#f7fbff');circle(HOUSE.x,HOUSE.y,58,'#e5486c');circle(HOUSE.x,HOUSE.y,22,'#f7fbff');circle(HOUSE.x,HOUSE.y,5,'#173a6b');
ctx.fillStyle='#173a6b';ctx.beginPath();ctx.roundRect(HACK.x-34,HACK.y-8,68,16,8);ctx.fill();ctx.fillStyle='rgba(40,80,140,.85)';ctx.fillText('hack',HACK.x-16,HACK.y+44);
if(state==='aim'&&turn==='you'){drawStone(HACK.x,HACK.y,'you');if(drag){var vx=(HACK.x-drag.x)*2.3,vy=(HACK.y-drag.y)*2.3,sp=Math.hypot(vx,vy);if(sp>560){vx*=560/sp;vy*=560/sp}
var sx=HACK.x,sy=HACK.y,svx=vx,svy=vy;for(var k=0;k<90;k++){var s2=Math.hypot(svx,svy);if(s2<12)break;var cu=26*spinVal()*Math.min(1,s2/220);
var qx=-svy/s2,qy=svx/s2;svx+=qx*cu*.06;svy+=qy*cu*.06;var ns2=Math.max(0,s2-FRIC*.06);svx*=ns2/s2;svy*=ns2/s2;sx+=svx*.06;sy+=svy*.06;if(k%3===0)circle(sx,sy,4,'rgba(10,90,70,.75)')}
ctx.strokeStyle='rgba(10,90,70,.6)';ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(HACK.x,HACK.y);ctx.lineTo(drag.x,drag.y);ctx.stroke();ctx.setLineDash([]);
ctx.fillStyle='#0a3d2e';ctx.font='800 20px system-ui';ctx.fillText('power '+Math.round(Math.min(560,sp)/560*100)+'%',HACK.x-46,HACK.y-52)}}
stones.forEach(function(s){if(!s.out)drawStone(s.x,s.y,s.team)});
if(sweeping&&state==='slide'){var last=stones[stones.length-1];if(last&&last.team==='you'){ctx.font='34px system-ui';ctx.fillText('🧹',last.x+16,last.y-24)}}
ctx.restore();ctx.restore()}
var lastT=performance.now();function loop(t){var dt=Math.min(.033,(t-lastT)/1000);lastT=t;
if(state==='slide'){physics(dt/2);physics(dt/2)}if(state==='aiwait'){aiTimer-=dt;if(aiTimer<=0)aiThrow()}draw(t);requestAnimationFrame(loop)}
window.addEventListener('keydown',function(e){if(e.code==='Space'){sweeping=true;el('sweep').classList.add('on');e.preventDefault()}});
window.addEventListener('keyup',function(e){if(e.code==='Space'){sweeping=false;el('sweep').classList.remove('on')}});
var sw=el('sweep');sw.addEventListener('pointerdown',function(){sweeping=true;sw.classList.add('on')});
['pointerup','pointerleave','pointercancel'].forEach(function(ev){sw.addEventListener(ev,function(){sweeping=false;sw.classList.remove('on')})});
newMatch();requestAnimationFrame(loop);</script></body></html>`;
// Serve when run directly with Deno (kit runtime); harmless elsewhere.
// @ts-ignore Deno may not exist in other runtimes
if (typeof Deno !== "undefined" && Deno.serve) {
  // @ts-ignore Deno global
  Deno.serve({ port: 8000 }, () => new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } }));
}
export default html;
