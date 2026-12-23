const P=["images/photo1.jpg","images/photo2.jpg","images/photo3.jpg","images/photo4.jpg"];
const BONDS=[
  ["images/bond1.jpg","Halarshi hugging her brother from behind, both faces clear","A hug from behind, and the day feels safe. This is our bond — close, warm, and never in doubt."],
  ["images/bond2.jpg","Halarshi leaning on her brother as they sit together","You lean on me, and I lean right back. Brother and sister, side by side, for every chapter still to come."],
  ["images/bond3.jpg","Halarshi and her brother seated together, his arm around her","Brother and sister. Two smiles, one heartbeat, and a love that does not need a reason."],
  ["images/bond4.jpg","A collage of Halarshi and her brother laughing and sitting close","Look at us — laughing, teasing, holding on. These moments are my favourite kind of forever."]
];
const SIS=[
  ["images/sis1.jpg","Halarshi and her sister sharing a happy moment","Sisters share secrets, silly fights and the best memories. This one is just for us."],
  ["images/sis2.jpg","Halarshi and her sister laughing together","Her laugh is my favourite sound. Whatever the day brings, she is always on my side."],
  ["images/sis3.jpg","Halarshi with her sister during a special occasion","Celebrations feel brighter when my sister is beside me. Happy memories, always."],
  ["images/sis4.jpg","Halarshi and her sister relaxing together","No words needed. Just us, being silly, being sisters, being home."],
  ["images/sis5.jpg","Halarshi and her sister at a fun outing","From little adventures to big dreams — she has been with me through them all."],
  ["images/sis6.jpg","Halarshi and her sister in a candid happy moment","Some moments we never planned, and some we will never forget."],
  ["images/sis7.jpg","Halarshi and her sister sharing a sweet moment","Thank you for every laugh, every hug, and every memory. I love you, didi."]
];

const $=s=>document.querySelector(s);
const IS_APP=location.hostname==="appassets.androidplatform.net"||!!window.AndroidShare;
const APP_VERSION=window.AndroidShare?.getVersionCode?Number(window.AndroidShare.getVersionCode()):0;
const AUTH_URL=IS_APP?"https://halarshianu.netlify.app/.netlify/functions/auth":"/.netlify/functions/auth";
const TOKEN_KEY="halarshi_auth_token";
const HTML_KEY="halarshi_app_html";
const cv=$("#sky"),cx=cv.getContext("2d"),rm=matchMedia("(prefers-reduced-motion:reduce)").matches;
let sl=[],ring=null,row=null;
let W,H,D=1,stars=[],ps=[],sh=[],ang=0,vel=rm?0:.28,drag=false,lx=0,tx=0,muted=false;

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
  if(ring)ring.style.transform=`rotateX(${tx}deg) rotateY(${ang}deg)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

addEventListener("pointerup",()=>drag=false);
addEventListener("pointermove",e=>{
  if(drag){ang+=(e.clientX-lx)*.45;lx=e.clientX}
  tx=(.5-e.clientY/innerHeight)*14;
  if(row&&sl[1]&&sl[1].classList.contains("on"))row.style.transform=`rotateY(${(e.clientX/innerWidth-.5)*30}deg) rotateX(${tx}deg)`;
});
addEventListener("pointerdown",e=>{if(!e.target.closest("button,input,a"))burst(e.clientX,e.clientY,18)});

function initSurpriseApp(){
  sl=[...document.querySelectorAll(".slide")];
  ring=$("#ring");
  row=$("#row");
  document.querySelectorAll("img[data-i]").forEach(i=>i.src=P[i.dataset.i]);
  $("#stage").addEventListener("pointerdown",e=>{drag=true;lx=e.clientX});

  const bgm=$("#bgm"),vid=$("#film"),vid2=$("#film2");
  const VID_META={
    1:{src:"bro-sis.mp4",hint:"Bro–Sis Film — playing continuously",date:"28 Aug 2026"},
    2:{src:"nithu.mp4",hint:"Nithu Film — playing continuously",date:"14 Nov 2026"}
  };
  let currentVid=1,onFilmSlide=false,switchingVid=false,retryTimer=null;
  bgm.volume=.9;vid.volume=.8;vid2.volume=.8;

  function syncMute(){
    bgm.muted=muted;vid.muted=muted;vid2.muted=muted;
    $("#mu").style.opacity=muted?.45:1;
  }
  function play(){
    if(onFilmSlide&&(!vid.paused||!vid2.paused))return;
    bgm.muted=muted;
    bgm.play().catch(()=>{});
  }
  function releaseVideo(v){
    v.pause();
    v.hidden=true;
    if(v.hasAttribute("src")){
      v.removeAttribute("src");
      v.load();
    }
  }
  function pickVid(which,autoplay=false){
    clearTimeout(retryTimer);
    switchingVid=true;
    currentVid=which;
    const on=which===1?vid:vid2,off=which===1?vid2:vid;
    releaseVideo(off);
    on.hidden=false;
    on.muted=muted;
    on.preload="auto";
    const meta=VID_META[which];
    $("#v1btn").classList.toggle("on",which===1);
    $("#v2btn").classList.toggle("on",which===2);
    $("#vidhint").textContent=meta.hint;
    $("#viddate").textContent=meta.date;
    if(on.getAttribute("src")!==meta.src){
      on.src=meta.src;
      on.load();
    }
    if(autoplay){
      bgm.pause();
      const attemptPlay=()=>{
        if(!onFilmSlide||currentVid!==which||!on.paused)return;
        on.play().catch(()=>{
          $("#vidhint").textContent=(which===2?"Nithu — ":"")+"Tap play";
        });
      };
      if(on.readyState>=2)attemptPlay();
      else{
        on.addEventListener("canplay",attemptPlay,{once:true});
        attemptPlay();
      }
    }
    setTimeout(()=>{switchingVid=false;},120);
  }

  releaseVideo(vid);
  releaseVideo(vid2);

  $("#v1btn").onclick=()=>pickVid(1,true);
  $("#v2btn").onclick=()=>pickVid(2,true);
  [vid,vid2].forEach((el,idx)=>{
    const num=idx+1;
    el.onloadstart=()=>{if(onFilmSlide&&currentVid===num&&el.readyState<2)$("#vidhint").textContent="Loading video..."};
    el.oncanplay=()=>{if(onFilmSlide&&currentVid===num&&!el.paused)$("#vidhint").textContent=VID_META[num].hint};
    el.onplay=()=>{bgm.pause();if(onFilmSlide&&currentVid===num)$("#vidhint").textContent=VID_META[num].hint};
    el.onwaiting=()=>{if(onFilmSlide&&currentVid===num)$("#vidhint").textContent="Loading video..."};
    el.onplaying=()=>{if(onFilmSlide&&currentVid===num)$("#vidhint").textContent=VID_META[num].hint};
    el.onended=()=>{if(!onFilmSlide||currentVid!==num)return;pickVid(num===1?2:1,true)};
    el.onerror=()=>{
      if(!onFilmSlide||currentVid!==num||switchingVid)return;
      $("#vidhint").textContent="Retrying video...";
      clearTimeout(retryTimer);
      retryTimer=setTimeout(()=>{
        if(!onFilmSlide||currentVid!==num)return;
        el.src=VID_META[num].src;
        el.load();
        el.play().catch(()=>{});
      },300);
    };
  });
  $("#mu").onclick=()=>{muted=!muted;syncMute();if(!muted&&(!onFilmSlide||(vid.paused&&vid2.paused)))play()};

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

  function go(n){
    onFilmSlide=n===2;
    sl.forEach((s,i)=>s.classList.toggle("on",i===n));
    $("#mem").classList.toggle("show",n===1);
    if(onFilmSlide){
      bgm.pause();
      pickVid(1,true);
    }else{
      clearTimeout(retryTimer);
      releaseVideo(vid);
      releaseVideo(vid2);
      if(document.body.classList.contains("open")&&!muted)play();
    }
    if(n===1)setTimeout(()=>burst(innerWidth/2,innerHeight*.3,70),500);
  }
  $("#tojourney").onclick=()=>{document.body.classList.add("open");go(0);play();burst(innerWidth/2,innerHeight/2,150);[500,1000,1600,2300].forEach(t=>setTimeout(()=>burst(Math.random()*innerWidth,Math.random()*innerHeight*.6,70),t))};
  $("#to2").onclick=()=>go(1);$("#to1").onclick=()=>go(0);$("#to3").onclick=()=>go(2);$("#tofilm").onclick=()=>go(2);$("#to2b").onclick=()=>go(1);$("#to4").onclick=()=>go(3);$("#to1c").onclick=()=>go(0);
  $("#wishbtn").onclick=()=>{vid.pause();vid2.pause();muted=false;syncMute();bgm.play().catch(()=>{});[0,300,700,1100].forEach(t=>setTimeout(()=>burst(Math.random()*innerWidth,Math.random()*innerHeight*.7,90),t))};
  $("#to5").onclick=()=>go(4);$("#to1d").onclick=()=>go(0);

  if(window.AndroidShare&&!$("#shareapp")){
    const sbtn=document.createElement("button");
    sbtn.className="btn b2";
    sbtn.id="shareapp";
    sbtn.type="button";
    sbtn.textContent="Share App ↗";
    sbtn.onclick=()=>window.AndroidShare.shareApp();
    $("#s1 .nav").appendChild(sbtn);
  }

  $("#lockbtn").onclick=()=>{
    clearTimeout(retryTimer);
    onFilmSlide=false;
    bgm.pause();releaseVideo(vid);releaseVideo(vid2);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(HTML_KEY);
    document.body.classList.remove("open");
    $("#appRoot").innerHTML="";
    sl=[];ring=null;row=null;
    $("#loginForm").reset();
    $("#authMsg").textContent="";
    $("#authMsg").classList.remove("ok");
    $("#authGate").classList.remove("auth-hidden","auth-checking");
    $("#loginPass").focus();
  };
}

async function postAuth(payload){
  const body=IS_APP&&APP_VERSION>0?{...payload,appVersion:APP_VERSION}:payload;
  const res=await fetch(AUTH_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  return res.json();
}

function setMsg(el,text,isOk=false){el.textContent=text||"";el.classList.toggle("ok",isOk)}

function checkAppUpdate(){
  if(!IS_APP)return;
  const updateGate=$("#updateGate");
  if(!updateGate)return;
  const timeout=new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),4500));
  Promise.race([postAuth({action:"version"}),timeout])
    .then(data=>{
      const latest=Number(data?.latestVersionCode||0);
      if(!data?.ok||latest<=APP_VERSION)return;
      const verLabel=data.latestVersionName?`v${data.latestVersionName}`:"the latest version";
      $("#updateDesc").textContent=`Update to ${verLabel} for instant offline video playback. Your password stays the same.`;
      const apkUrl=data.apkUrl||"https://github.com/nithina200520-maker/HNB_spec/releases/latest/download/Halarshi.apk";
      $("#updateAppBtn").onclick=()=>{
        if(window.AndroidShare?.openUpdateUrl)window.AndroidShare.openUpdateUrl(apkUrl);
        else window.open(apkUrl,"_blank","noopener");
      };
      $("#continueAppBtn").onclick=()=>{updateGate.hidden=true};
      updateGate.hidden=false;
    })
    .catch(()=>{});
}

function initAuthGate(){
  checkAppUpdate();
  const gate=$("#authGate"),appRoot=$("#appRoot");
  const loginForm=$("#loginForm"),adminForm=$("#adminForm");
  const authMsg=$("#authMsg"),adminMsg=$("#adminMsg");

  document.querySelectorAll(".eye-btn").forEach(btn=>{
    btn.onclick=()=>{
      const inp=$("#"+btn.dataset.target);
      const show=inp.type==="password";
      inp.type=show?"text":"password";
      btn.setAttribute("aria-label",show?"Hide input":"Show input");
    };
  });

  function showPanel(panel){
    const isAdmin=panel==="admin";
    loginForm.hidden=isAdmin;
    adminForm.hidden=!isAdmin;
    setMsg(authMsg,"");
    setMsg(adminMsg,"");
    if(isAdmin)$("#adminKey").focus();else $("#loginPass").focus();
  }

  function unlockApp(appHtml,token){
    if(token){
      sessionStorage.setItem(TOKEN_KEY,token);
      if(IS_APP){
        localStorage.setItem(TOKEN_KEY,token);
        localStorage.setItem(HTML_KEY,appHtml);
      }
    }
    appRoot.innerHTML=appHtml;
    $("#appUpdateGate")?.remove();
    initSurpriseApp();
    gate.classList.remove("auth-checking");
    gate.classList.add("auth-hidden");
    burst(innerWidth/2,innerHeight/2,110);
  }

  $("#toAdminReset").onclick=()=>showPanel("admin");
  $("#backToLogin").onclick=()=>showPanel("login");

  loginForm.onsubmit=async e=>{
    e.preventDefault();
    const btn=$("#loginSubmit");
    btn.disabled=true;
    setMsg(authMsg,"Checking password...");
    try{
      const data=await postAuth({action:"login",password:$("#loginPass").value});
      if(!data.ok){setMsg(authMsg,data.error||"Incorrect password.");return}
      unlockApp(data.appHtml,data.token);
    }catch{
      setMsg(authMsg,"Could not connect. Please check your internet connection.");
    }finally{
      btn.disabled=false;
    }
  };

  adminForm.onsubmit=async e=>{
    e.preventDefault();
    const secretKey=$("#adminKey").value.trim();
    const newPassword=$("#newPass").value.trim();
    const confirmPassword=$("#confirmPass").value.trim();
    if(newPassword.length<4){setMsg(adminMsg,"New password must be at least 4 characters.");return}
    if(newPassword!==confirmPassword){setMsg(adminMsg,"Passwords do not match.");return}
    const btn=$("#adminSubmit");
    btn.disabled=true;
    setMsg(adminMsg,"Updating password...");
    try{
      const data=await postAuth({action:"reset",secretKey,newPassword});
      if(!data.ok){setMsg(adminMsg,data.error||"Failed to update password.");return}
      adminForm.reset();
      loginForm.reset();
      showPanel("login");
      setMsg(authMsg,data.message||"Password updated! Enter your new password.",true);
    }catch{
      setMsg(adminMsg,"Could not reach auth server.");
    }finally{
      btn.disabled=false;
    }
  };

  const savedToken=sessionStorage.getItem(TOKEN_KEY)||(IS_APP?localStorage.getItem(TOKEN_KEY):null);
  const offlineHtml=IS_APP?localStorage.getItem(HTML_KEY):null;
  if(savedToken){
    gate.classList.add("auth-checking");
    postAuth({action:"verify",token:savedToken})
      .then(data=>{
        if(data.ok)unlockApp(data.appHtml,savedToken);
        else{
          sessionStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(HTML_KEY);
          gate.classList.remove("auth-checking");
        }
      })
      .catch(()=>{
        if(offlineHtml)unlockApp(offlineHtml,savedToken);
        else gate.classList.remove("auth-checking");
      });
  }
}

initAuthGate();
