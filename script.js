const P=["images/photo1.jpg","images/photo2.jpg","images/photo3.jpg","images/photo4.jpg"];
document.querySelectorAll("img[data-i]").forEach(i=>i.src=P[i.dataset.i]);
const $=s=>document.querySelector(s),sl=[...document.querySelectorAll(".slide")],cv=$("#sky"),cx=cv.getContext("2d"),ring=$("#ring"),row=$("#row");
const rm=matchMedia("(prefers-reduced-motion:reduce)").matches;
let W,H,D=1,stars=[],ps=[],sh=[],ang=0,vel=rm?0:.28,drag=false,lx=0,tx=0,ac=null,muted=false;
function size(){D=Math.min(devicePixelRatio||1,2);W=cv.width=innerWidth*D;H=cv.height=innerHeight*D;stars=Array.from({length:Math.round(innerWidth*innerHeight/6500)},()=>({x:Math.random()*W,y:Math.random()*H,r:(Math.random()*1.5+.4)*D,p:Math.random()*6.28,s:Math.random()*.02+.005}))}
size();addEventListener("resize",size);
function burst(x,y,n){const c=["#ffd27a","#ff4f93","#fff3d6","#b58cff","#7de0ff"];for(let i=0;i<n;i++){const a=Math.random()*6.283,v=(Math.random()*5+1.5)*D;ps.push({x:x*D,y:y*D,vx:Math.cos(a)*v,vy:Math.sin(a)*v-D,r:(Math.random()*2.4+1)*D,c:c[i%5],l:1})}}
function frame(t){
  cx.globalCompositeOperation="source-over";cx.clearRect(0,0,W,H);
  stars.forEach(s=>{cx.globalAlpha=.25+.75*Math.abs(Math.sin(t*s.s*.12+s.p));cx.fillStyle="#fff3d6";cx.beginPath();cx.arc(s.x,s.y,s.r,0,6.283);cx.fill()});
  if(!rm&&Math.random()<.012)sh.push({x:Math.random()*W*.7,y:Math.random()*H*.5,l:1});
  sh.forEach(o=>{o.x+=9*D;o.y+=4*D;o.l-=.02;cx.globalAlpha=Math.max(o.l,0);const g=cx.createLinearGradient(o.x,o.y,o.x-120*D,o.y-53*D);g.addColorStop(0,"#fff");g.addColorStop(1,"rgba(255,255,255,0)");cx.strokeStyle=g;cx.lineWidth=2*D;cx.beginPath();cx.moveTo(o.x,o.y);cx.lineTo(o.x-120*D,o.y-53*D);cx.stroke()});
  sh=sh.filter(o=>o.l>0);
  cx.globalCompositeOperation="lighter";
  ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.05*D;p.vx*=.99;p.l-=.012;cx.globalAlpha=Math.max(p.l,0);cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,p.r,0,6.283);cx.fill()});
  ps=ps.filter(p=>p.l>0);
  if(!drag)ang+=vel;
  ring.style.transform=`rotateX(${tx}deg) rotateY(${ang}deg)`;
  requestAnimationFrame(frame)}
requestAnimationFrame(frame);
$("#stage").addEventListener("pointerdown",e=>{drag=true;lx=e.clientX});
addEventListener("pointerup",()=>drag=false);
addEventListener("pointermove",e=>{
  if(drag){ang+=(e.clientX-lx)*.45;lx=e.clientX}
  tx=(.5-e.clientY/innerHeight)*14;
  if(sl[1].classList.contains("on"))row.style.transform=`rotateY(${(e.clientX/innerWidth-.5)*30}deg) rotateX(${tx}deg)`});
addEventListener("pointerdown",e=>{if(!e.target.closest("button"))burst(e.clientX,e.clientY,18)});
let vb=0;
function vibeBar(){
  if(!ac||ac.state==="suspended")return;
  const bars=[[220,261.63,329.63,392],[174.61,220,261.63,329.63],[130.81,196,261.63,329.63],[196,246.94,293.66,392]];
  const mel=[220,261.63,293.66,329.63,392,440];
  const ch=bars[vb++%bars.length],t=ac.currentTime+.08;
  ch.forEach(f=>{const o=ac.createOscillator(),g=ac.createGain();o.type="triangle";o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+1.6);g.gain.setValueAtTime(.05,t+3);g.gain.linearRampToValueAtTime(0,t+4.2);o.start(t);o.stop(t+4.3)});
  const b=ac.createOscillator(),bg=ac.createGain();b.type="sine";b.frequency.value=ch[0]/2;b.connect(bg);bg.connect(ac.destination);bg.gain.setValueAtTime(0,t);bg.gain.linearRampToValueAtTime(.1,t+.6);bg.gain.setValueAtTime(.1,t+3.4);bg.gain.linearRampToValueAtTime(0,t+4.2);b.start(t);b.stop(t+4.3);
  for(let i=0;i<4;i++){if(Math.random()<.6){const f=mel[Math.floor(Math.random()*mel.length)],o=ac.createOscillator(),g=ac.createGain(),st=t+i*1.05;o.type="sine";o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(0,st);g.gain.linearRampToValueAtTime(.06,st+.03);g.gain.exponentialRampToValueAtTime(.001,st+2.2);o.start(st);o.stop(st+2.3)}}
}
function startWater(){
  if(ac._water)return;ac._water=1;
  const len=ac.sampleRate*2,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);
  let b=0;for(let i=0;i<len;i++){b=.985*b+.015*(Math.random()*2-1);d[i]=b*3.2}
  const src=ac.createBufferSource();src.buffer=buf;src.loop=true;
  const lp=ac.createBiquadFilter();lp.type="lowpass";lp.frequency.value=520;lp.Q.value=.4;
  const g=ac.createGain();g.gain.value=.05;
  const lfo=ac.createOscillator();lfo.frequency.value=.09;
  const lg=ac.createGain();lg.gain.value=180;lfo.connect(lg);lg.connect(lp.frequency);
  const lfo2=ac.createOscillator();lfo2.frequency.value=.05;
  const lg2=ac.createGain();lg2.gain.value=.025;lfo2.connect(lg2);lg2.connect(g.gain);
  src.connect(lp);lp.connect(g);g.connect(ac.destination);src.start();lfo.start();lfo2.start();
}
const bgm=$("#bgm");bgm.volume=.9;
function play(){bgm.muted=muted;bgm.play().catch(()=>{})}
const vid=$("#film"),vid2=$("#film2");
vid.volume=.8;vid2.volume=.8;
function pickVid(which){
  const on=which===1?vid:vid2,off=which===1?vid2:vid;
  off.pause();off.hidden=true;
  on.hidden=false;
  $("#v1btn").classList.toggle("on",which===1);
  $("#v2btn").classList.toggle("on",which===2);
  $("#vidhint").textContent=which===2?"Nithu — press play":"Press play";
  $("#viddate").textContent=which===2?"14 Nov 2026":"28 Aug 2026";
}
$("#v1btn").onclick=()=>pickVid(1);
$("#v2btn").onclick=()=>pickVid(2);
vid.onplay=vid2.onplay=()=>bgm.pause();
vid.onpause=vid2.onpause=()=>{if(!vid.paused&&!vid2.paused)return;play()};
vid.onended=vid2.onended=()=>play();
$("#mu").onclick=()=>{muted=!muted;$("#mu").style.opacity=muted?.45:1;vid.muted=muted;vid2.muted=muted;bgm.muted=muted;if(!muted)play()};
const BONDS=[
  ["images/bond1.jpg","Halarshi hugging her brother from behind, both faces clear","A hug from behind, and the day feels safe. This is our bond — close, warm, and never in doubt."],
  ["images/bond2.jpg","Halarshi leaning on her brother as they sit together","You lean on me, and I lean right back. Brother and sister, side by side, for every chapter still to come."],
  ["images/bond3.jpg","Halarshi and her brother seated together, his arm around her","Brother and sister. Two smiles, one heartbeat, and a love that does not need a reason."],
  ["images/bond4.jpg","A collage of Halarshi and her brother laughing and sitting close","Look at us — laughing, teasing, holding on. These moments are my favourite kind of forever."]
];
let bi=0;
const bimg=$("#bondimg"),bth=$("#bondthought");
function showBond(i){
  bi=(i+BONDS.length)%BONDS.length;
  bimg.src=BONDS[bi][0];
  bimg.alt=BONDS[bi][1];
  bth.textContent=BONDS[bi][2];
  document.querySelectorAll("#dots button").forEach((d,n)=>d.classList.toggle("on",n===bi));
}
BONDS.forEach((_,i)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Photo "+(i+1));b.onclick=()=>showBond(i);$("#dots").appendChild(b)});
showBond(0);
let bx=0,bdrag=false;
$("#bond").addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;bdrag=true;bx=e.clientX});
$("#bond").addEventListener("pointerup",e=>{if(!bdrag)return;bdrag=false;const dx=e.clientX-bx;if(dx>50)showBond(bi-1);else if(dx<-50)showBond(bi+1)});
$("#bnext").onclick=()=>showBond(bi+1);
$("#bprev").onclick=()=>showBond(bi-1);
const SIS=[
  ["images/sis1.jpg","Halarshi and her sister sharing a happy moment","Sisters share secrets, silly fights and the best memories. This one is just for us."],
  ["images/sis2.jpg","Halarshi and her sister laughing together","Her laugh is my favourite sound. Whatever the day brings, she is always on my side."],
  ["images/sis3.jpg","Halarshi with her sister during a special occasion","Celebrations feel brighter when my sister is beside me. Happy memories, always."],
  ["images/sis4.jpg","Halarshi and her sister relaxing together","No words needed. Just us, being silly, being sisters, being home."],
  ["images/sis5.jpg","Halarshi and her sister at a fun outing","From little adventures to big dreams — she has been with me through them all."],
  ["images/sis6.jpg","Halarshi and her sister in a candid happy moment","Some moments we never planned, and some we will never forget."],
  ["images/sis7.jpg","Halarshi and her sister sharing a sweet moment","Thank you for every laugh, every hug, and every memory. I love you, didi."]
];
const GALS={bond:{items:BONDS,idx:0,title:"Brother–Sister Bonding"},sis:{items:SIS,idx:0,title:"Sisters Bonding Memories"}};
let gmode="sis";
const gimg=$("#gimg"),gth=$("#gth"),galt=$("#galtitle");
function showGal(mode,i){
  gmode=mode;
  const g=GALS[mode];
  g.idx=(i===undefined?g.idx:(i+g.items.length))%g.items.length;
  const cur=g.items[g.idx];
  gimg.src=cur[0];
  gimg.alt=cur[1];
  gth.textContent=cur[2];
  galt.textContent=g.title;
  $("#modebond").classList.toggle("on",mode==="bond");
  $("#modesis").classList.toggle("on",mode==="sis");
  const dots=$("#gdots");
  dots.innerHTML="";
  g.items.forEach((_,n)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label","Photo "+(n+1));b.classList.toggle("on",n===g.idx);b.onclick=()=>showGal(mode,n);dots.appendChild(b)});
}
$("#modebond").onclick=()=>showGal("bond");
$("#modesis").onclick=()=>showGal("sis");
$("#gnext").onclick=()=>showGal(gmode,GALS[gmode].idx+1);
$("#gprev").onclick=()=>showGal(gmode,GALS[gmode].idx-1);
let gx=0,gdrag=false;
$("#gbond").addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;gdrag=true;gx=e.clientX});
$("#gbond").addEventListener("pointerup",e=>{if(!gdrag)return;gdrag=false;const dx=e.clientX-gx;if(dx>50)showGal(gmode,GALS[gmode].idx-1);else if(dx<-50)showGal(gmode,GALS[gmode].idx+1)});
showGal("sis");
function go(n){sl.forEach((s,i)=>s.classList.toggle("on",i===n));$("#mem").classList.toggle("show",n===1);if(n!==2){vid.pause();vid2.pause()}if(n===1)setTimeout(()=>burst(innerWidth/2,innerHeight*.3,70),500)}
$("#gatecircle").onclick=()=>{document.getElementById("gate").classList.add("lit");burst(innerWidth/2,innerHeight/2,60)};
$("#tojourney").onclick=()=>{document.body.classList.add("open");go(0);play();burst(innerWidth/2,innerHeight/2,150);[500,1000,1600,2300].forEach(t=>setTimeout(()=>burst(Math.random()*innerWidth,Math.random()*innerHeight*.6,70),t))};
$("#to2").onclick=()=>go(1);$("#to1").onclick=()=>go(0);$("#to3").onclick=()=>go(2);$("#tofilm").onclick=()=>go(2);$("#to2b").onclick=()=>go(1);$("#to4").onclick=()=>go(3);$("#to1c").onclick=()=>go(0);
$("#wishbtn").onclick=()=>{vid.pause();vid2.pause();muted=false;vid.muted=false;$("#mu").style.opacity=1;play();[0,300,700,1100].forEach(t=>setTimeout(()=>burst(Math.random()*innerWidth,Math.random()*innerHeight*.7,90),t))};
