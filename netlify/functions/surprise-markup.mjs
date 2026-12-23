export const SURPRISE_HTML = `<audio id="bgm" src="Dilruba_Dilnasheen.mp3" loop preload="auto"></audio>
<button class="mu lockbtn" id="lockbtn" type="button" aria-label="Lock surprise" title="Lock">
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
  </svg>
</button>
<button class="mu" id="mu" aria-label="Music on or off">♪</button>

<div id="gate">
  <div class="gatecircle" id="gatecircle"><img src="images/baby1.jpeg" alt="Baby Halarshi among clouds and flowers"></div>
  <div class="greveal" id="greveal">
    <button class="jbtn" id="tojourney" type="button">HALARSHI JOURNEY</button>
  </div>
</div>

<section class="slide on" id="s1">
  <div>
    <div class="hb">For Someone Special</div>
    <div class="nm">Halarshi</div>
  </div>
  <div class="stage" id="stage"><div class="scene"><div class="ring" id="ring">
    <div class="c" style="--a:0deg"><img data-i="0" alt="Halarshi smiling in a green silk saree with gold jewellery"></div>
    <div class="c" style="--a:60deg"><img data-i="1" alt="Halarshi smiling in a pink saree with a purple blouse"></div>
    <div class="c" style="--a:120deg"><img data-i="2" alt="Halarshi sitting by a window in a red saree"></div>
    <div class="c" style="--a:180deg"><img data-i="3" alt="Halarshi standing in a pink saree with a gold necklace"></div>
    <div class="c" style="--a:240deg"><img data-i="0" alt="Halarshi smiling in a green silk saree with gold jewellery"></div>
    <div class="c" style="--a:300deg"><img data-i="2" alt="Halarshi sitting by a window in a red saree"></div>
  </div></div></div>
  <p class="wish">You light up every room like a thousand stars. This little surprise is all for you.</p>
  <div><span class="hint">Swipe the photos to turn them</span></div>
  <div class="nav"><button class="btn" id="to2">Beautiful Petals ✦</button><button class="btn" id="tofilm">A little film ✦</button><button class="btn" id="to4">Bonding Memories ✦</button><button class="btn" id="to5">Celebraties ✦</button></div>
</section>

<section class="slide" id="s2">
  <div class="nm s">Beautiful Petals</div>
  <div class="wall"><div class="row" id="row">
    <div class="c" style="--ry:30deg;--tz:30px;--d:0s"><img data-i="0" alt="Halarshi in a green saree"></div>
    <div class="c" style="--ry:12deg;--tz:0px;--d:-1s"><img data-i="1" alt="Halarshi smiling in a pink saree"></div>
    <div class="c" style="--ry:-12deg;--tz:0px;--d:-2s"><img data-i="2" alt="Halarshi by the window"></div>
    <div class="c" style="--ry:-30deg;--tz:30px;--d:-3s"><img data-i="3" alt="Halarshi in a pink saree"></div>
  </div></div>
  <div class="mem" id="mem">
    <p style="--d:.3s">Every laugh we shared became a star in my sky.</p>
    <p style="--d:1.6s">Your smile is the softest light I know. It turns ordinary days into memories I will keep forever.</p>
    <p style="--d:3s">Through every little fight and every late-night talk, you have been my friend, my strength, my home.</p>
    <p style="--d:4.6s">May your days be filled with joy as bright as your smile, dreams as high as the stars, and love that never runs out.</p>
    <p class="sig" style="--d:6.4s">Thinking of you, always.<br>With all my love, your brother Nithin</p>
  </div>
  <div class="nav"><button class="btn bk" id="to1">← Back</button><button class="btn" id="to3">A little film ✦</button></div>
</section>

<section class="slide" id="s3">
  <div class="nm s">A Little Film</div>
  <div class="film-row">
    <div class="film">
      <div class="nav picknav">
        <button class="btn on" id="v1btn" type="button">Bro–Sis Film</button>
        <button class="btn b2" id="v2btn" type="button">Nithu Film</button>
      </div>
      <video id="film" src="bro-sis.mp4" playsinline controls preload="none"></video>
      <video id="film2" src="nithu.mp4" playsinline controls preload="none" hidden></video>
      <p class="hint" id="vidhint">Playing continuously — tap to switch</p>
      <p class="hint viddate" id="viddate">28 Aug 2026</p>
    </div>
    <div class="bond-col">
      <div class="bond-title">Brother–Sister Bonding</div>
      <div class="bond" id="bond">
        <img id="bondimg" alt="">
        <p id="bondthought"></p>
      </div>
      <div class="dots" id="dots" role="tablist" aria-label="Bonding photos"></div>
      <div class="nav">
        <button class="btn g" id="bprev" type="button">Previous</button>
        <button class="btn" id="bnext" type="button">Next ✦</button>
      </div>
    </div>
  </div>
  <div class="nav"><button class="btn bk" id="to2b">← Back</button><button class="btn" id="wishbtn">Make a wish ✦</button></div>
</section>

<section class="slide" id="s4">
  <div class="nm s">Bonding Memories</div>
  <div class="nav gal-nav">
    <button class="btn b2" id="modebond" type="button">Brother–Sister Bonding</button>
    <button class="btn on" id="modesis" type="button">Sisters Bonding Memories</button>
  </div>
  <div class="bond-col gal-col">
    <div class="bond-title" id="galtitle">Brother–Sister Bonding</div>
    <div class="bond" id="gbond">
      <img id="gimg" alt="">
      <p id="gth"></p>
    </div>
    <div class="dots" id="gdots" role="tablist" aria-label="Bonding photos"></div>
    <div class="nav">
      <button class="btn g" id="gprev" type="button">Previous</button>
      <button class="btn" id="gnext" type="button">Next ✦</button>
    </div>
  </div>
  <div class="nav"><button class="btn bk" id="to1c">← Back</button></div>
</section>

<section class="slide" id="s5">
  <div class="nm s">Celebraties</div>
  <p class="wish celeb-intro">A few lovely surprises, waiting to be opened.</p>
  <div class="celebrity-links" aria-label="Celebraties websites">
    <a class="celebrity-link" href="https://halarshi.vercel.app/" target="_blank" rel="noopener noreferrer"><span class="celebrity-number">01</span><span class="celebrity-url">halarshi.vercel.app</span><span class="celebrity-arrow" aria-hidden="true">↗</span></a>
    <a class="celebrity-link" href="https://anuanuanu.vercel.app/" target="_blank" rel="noopener noreferrer"><span class="celebrity-number">02</span><span class="celebrity-url">anuanuanu.vercel.app</span><span class="celebrity-arrow" aria-hidden="true">↗</span></a>
    <a class="celebrity-link" href="https://anu1.vercel.app/" target="_blank" rel="noopener noreferrer"><span class="celebrity-number">03</span><span class="celebrity-url">anu1.vercel.app</span><span class="celebrity-arrow" aria-hidden="true">↗</span></a>
  </div>
  <div class="nav"><button class="btn bk" id="to1d" type="button">← Back</button></div>
</section>`;
