// Shared by all of piggy's games: coins (mynt) that you earn by finishing games,
// and the hat shop where they buy new hats. Everything is saved in the browser.
//
// A game uses it like this:
//   <span id="hats"></span>                         where the hat shop button should go
//   Piggy.mount(document.getElementById('hats'));
//   let hat = Piggy.hat();  Piggy.onHatChange(h => { hat = h; });
//   const earned = Piggy.reward(10);                when the game is completed
const Piggy = (() => {
  const HATS = [
    { hat: null, icon: '🚫', name: 'Ingen hatt', price: 0 },
    { hat: '🎩', name: 'Hög hatt', price: 0 },
    { hat: '👑', name: 'Krona', price: 0 },
    { hat: '🧢', name: 'Keps', price: 0 },
    { hat: '👒', name: 'Solhatt', price: 0 },
    { hat: '🎓', name: 'Studentmössa', price: 0 },
    { hat: '🎀', name: 'Rosett', price: 0 },
    // These have to be bought with coins. Anything can be a hat!
    { hat: '🌸', name: 'Blomma', price: 10 },
    { hat: '🍌', name: 'Banan', price: 12 },
    { hat: '🍄', name: 'Svamp', price: 15 },
    { hat: '⛑️', name: 'Hjälm', price: 20 },
    { hat: '🧁', name: 'Muffin', price: 25 },
    { hat: '🐸', name: 'Groda', price: 30 },
    { hat: '🍦', name: 'Glass', price: 35 },
    { hat: '🎃', name: 'Pumpa', price: 40 },
    { hat: '🐢', name: 'Sköldpadda', price: 45 },
    { hat: '🦆', name: 'Anka', price: 50 },
    { hat: '🌵', name: 'Kaktus', price: 55 },
    { hat: '🍕', name: 'Pizza', price: 60 },
    { hat: '🍉', name: 'Vattenmelon', price: 70 },
    { hat: '🌈', name: 'Regnbåge', price: 80 },
    { hat: '🦖', name: 'Dinosaurie', price: 90 },
    { hat: '🦄', name: 'Enhörning', price: 100 },
    { hat: '🚀', name: 'Raket', price: 110 },
    { hat: '🐙', name: 'Bläckfisk', price: 120 },
    { hat: '🪐', name: 'Planet', price: 150 },
    // Gifts can't be bought: they only show up in the shop once you have been given them
    { hat: '🎂', name: 'Födelsedagstårta', price: 0, gift: true },
  ];

  // ---- Birthday party (kalas): on her birthday, 20 and 21 December, everything gets festive ----
  // Try it on any day by adding ?kalas to the address (it lasts until the tab is closed),
  // and turn it off again with ?kalas=0.
  const realBirthday = (() => {
    const d = new Date();
    return d.getMonth() === 11 && (d.getDate() === 20 || d.getDate() === 21);
  })();
  const party = (() => {
    const q = new URLSearchParams(location.search);
    try {
      if (q.has('kalas')) sessionStorage.setItem('piggyKalas', q.get('kalas') === '0' ? '0' : '1');
      const forced = sessionStorage.getItem('piggyKalas');
      if (forced !== null) return forced === '1';
    } catch (_) { /* storage blocked */ }
    return realBirthday;
  })();

  // ---- Saved state (storage can be blocked, e.g. in private windows: then it lasts until reload) ----
  const get = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const set = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* storage blocked */ } };
  let coins = Number(get('piggyCoins')) || 0;
  let bought = [];
  try { bought = JSON.parse(get('piggyHatsBought')) || []; } catch (_) { bought = []; }
  let hat = get('piggyHat') || null;
  const owns = h => (h.price === 0 && !h.gift) || bought.includes(h.hat);
  if (hat && !HATS.some(h => h.hat === hat && owns(h))) hat = null;

  const listeners = [];
  const buttons = [];

  function save() {
    set('piggyCoins', String(coins));
    set('piggyHatsBought', JSON.stringify(bought));
    set('piggyHat', hat || '');
  }

  // ---- Looks (only uses classes starting with pg- so it never clashes with a game) ----
  const css = `
    .pg-btn { font: inherit; font-size: 20px; border: none; border-radius: 14px; padding: 6px 14px;
      background: #fff; color: #5a3b2e; cursor: pointer; box-shadow: 0 3px 0 #0002; touch-action: manipulation; }
    .pg-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #0002; }
    .pg-btn.pg-pulse { animation: pg-pulse 0.6s 3; }
    @keyframes pg-pulse { 50% { transform: scale(1.2); background: #ffe27a; } }
    .pg-shop { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
      background: #0005; padding: 16px; z-index: 100; touch-action: manipulation; }
    .pg-card { max-width: 560px; width: 100%; max-height: calc(100vh - 32px); overflow-y: auto; background: #fff;
      color: #5a3b2e; border-radius: 24px; padding: 20px 24px; text-align: center; box-shadow: 0 10px 40px #0003;
      font-family: "Comic Sans MS", "Chalkboard SE", "Comic Neue", system-ui, sans-serif; }
    .pg-card h2 { margin: 0 0 4px; font-size: 30px; }
    .pg-coins { font-size: 24px; margin-bottom: 12px; }
    .pg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 10px; }
    .pg-hat { font: inherit; border: 3px solid transparent; border-radius: 16px; padding: 8px 4px; cursor: pointer;
      background: #fdf3e1; color: #5a3b2e; display: flex; flex-direction: column; align-items: center; gap: 2px;
      box-shadow: 0 3px 0 #0001; }
    .pg-hat .pg-icon { font-size: 40px; line-height: 1.2; }
    .pg-hat .pg-name { font-size: 15px; }
    .pg-hat .pg-tag { font-size: 16px; font-weight: bold; }
    .pg-hat.pg-chosen { border-color: #ff8fb1; background: #ffe3ec; }
    .pg-hat.pg-locked { background: #f1ece6; }
    .pg-hat.pg-locked .pg-icon { filter: grayscale(1); opacity: 0.45; }
    .pg-hat.pg-afford { background: #fff6cf; border-color: #ffc35a; }
    .pg-hat.pg-afford .pg-icon { filter: none; opacity: 1; }
    .pg-hat.pg-new { animation: pg-pop 0.5s; }
    @keyframes pg-pop { 0% { transform: scale(0.5); } 60% { transform: scale(1.2); } 100% { transform: scale(1); } }
    .pg-hat.pg-shake { animation: pg-shake 0.4s; }
    @keyframes pg-shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
    .pg-top { position: sticky; top: -20px; z-index: 1; background: #fff; margin: 0 -8px; padding: 0 8px 4px; }
    .pg-preview { position: relative; display: inline-block; font-size: 72px; line-height: 1; margin: 22px 0 6px; }
    .pg-phat { position: absolute; left: 50%; top: -0.32em; font-size: 0.5em; transform: translateX(-50%) rotate(-12deg); }
    .pg-phat.pg-new { animation: pg-hatpop 0.4s; }
    @keyframes pg-hatpop { 0% { transform: translateX(-50%) translateY(-30px) rotate(-12deg); opacity: 0; } }
    .pg-hat.pg-trying { border-color: #ffc35a; border-style: dashed; }
    .pg-hat.pg-trying .pg-icon { filter: none; opacity: 1; }
    .pg-buy { font: inherit; font-size: 22px; border: none; border-radius: 14px; padding: 8px 20px; cursor: pointer;
      background: #ffc35a; color: #5a3b2e; box-shadow: 0 3px 0 #c98a1e; margin: 0 6px 14px; }
    .pg-buy.pg-poor { background: #e6ded5; box-shadow: 0 3px 0 #0002; }
    .pg-buy.pg-shake { animation: pg-shake 0.4s; }
    .pg-msg { min-height: 1.4em; margin: 4px 0 10px; font-size: 19px; }
    .pg-done { font: inherit; font-size: 24px; margin-top: 16px; border: none; border-radius: 14px; padding: 8px 24px; cursor: pointer;
      background: #ff8fb1; color: #fff; box-shadow: 0 3px 0 #c4577b; }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // ---- The button that opens the shop: shows the hat you wear and your coins ----
  function refreshButtons() {
    for (const b of buttons) b.textContent = `${hat || '🎩'} Hattar · 🪙 ${coins}`;
  }

  function mount(el) {
    const btn = document.createElement('button');
    btn.className = 'pg-btn';
    btn.title = 'Hattbutiken: välj eller köp en hatt åt grisen';
    btn.onclick = () => { btn.blur(); open(); };
    el.appendChild(btn);
    buttons.push(btn);
    refreshButtons();
  }

  // ---- The shop ----
  let shop = null;
  let trying = null;   // a hat that isn't bought yet but that the pig is trying on in the shop
  function open() {
    if (shop) return;
    shop = document.createElement('div');
    shop.className = 'pg-shop';
    shop.innerHTML = `
      <div class="pg-card" role="dialog" aria-label="Hattbutiken">
        <h2>🎩 Hattbutiken</h2>
        <div class="pg-coins"></div>
        <div class="pg-top">
          <div class="pg-preview"><span class="pg-phat"></span>🐷</div>
          <p class="pg-msg">Tryck på en hatt för att prova den! Klara spel för att tjäna mynt 🪙</p>
          <button class="pg-buy" hidden></button>
        </div>
        <div class="pg-grid"></div>
        <button class="pg-done">Klar ✔️</button>
      </div>`;
    shop.querySelector('.pg-done').onclick = close;
    shop.querySelector('.pg-buy').onclick = () => buy(trying);
    shop.addEventListener('click', e => { if (e.target === shop) close(); });   // tap outside the card
    document.body.appendChild(shop);
    renderShop();
    shop.querySelector('.pg-done').focus({ preventScroll: true });
  }

  function close() {
    if (!shop) return;
    shop.remove();
    shop = null;
    trying = null;   // a hat you only tried on comes off again
  }

  function say(text) { shop.querySelector('.pg-msg').textContent = text; }

  function renderShop(popHat) {
    shop.querySelector('.pg-coins').textContent = `Du har 🪙 ${coins} mynt`;
    const worn = trying ? trying.hat : hat;
    const phat = shop.querySelector('.pg-phat');
    phat.textContent = worn || '';
    phat.classList.remove('pg-new');
    if (popHat !== undefined) { void phat.offsetWidth; phat.classList.add('pg-new'); }
    const buyBtn = shop.querySelector('.pg-buy');
    buyBtn.hidden = !trying;
    if (trying) {
      buyBtn.textContent = `Köp ${trying.hat} för 🪙 ${trying.price}`;
      buyBtn.classList.toggle('pg-poor', coins < trying.price);
    }
    const grid = shop.querySelector('.pg-grid');
    grid.innerHTML = '';
    for (const h of HATS) {
      const have = owns(h);
      if (h.gift && !have) continue;
      const b = document.createElement('button');
      b.className = 'pg-hat';
      if (h.hat === hat && !trying) b.classList.add('pg-chosen');
      if (h === trying) b.classList.add('pg-trying');
      if (!have) b.classList.add('pg-locked');
      if (!have && coins >= h.price) b.classList.add('pg-afford');
      if (h.hat === popHat) b.classList.add('pg-new');
      const tag = h === trying ? '👀 Provar' : h.hat === hat && !trying ? '✔️ På' : have ? 'Välj' : `🪙 ${h.price}`;
      b.innerHTML = `<span class="pg-icon">${h.icon || h.hat}</span><span class="pg-name">${h.name}</span><span class="pg-tag">${tag}</span>`;
      b.onclick = () => choose(h);
      grid.appendChild(b);
    }
  }

  // Tapping a hat you own puts it on. Tapping one you don't own lets the pig try it on first;
  // tapping it again (or the buy button) buys it.
  function choose(h) {
    if (!owns(h)) {
      if (trying === h) { buy(h); return; }
      trying = h;
      const left = h.price - coins;
      say(left > 0
        ? `Grisen provar ${h.name.toLowerCase()} ${h.hat}. Den kostar ${h.price} mynt, du behöver ${left} till.`
        : `Grisen provar ${h.name.toLowerCase()} ${h.hat}. Vill du köpa den för ${h.price} mynt?`);
      renderShop(h.hat);
      return;
    }
    trying = null;
    say(h.hat ? `Grisen har på sig ${h.name.toLowerCase()} ${h.hat}` : 'Ingen hatt');
    wear(h, h.hat);
  }

  function buy(h) {
    if (!h) return;
    if (coins < h.price) {
      const btn = shop.querySelector('.pg-buy');
      btn.classList.remove('pg-shake');
      void btn.offsetWidth;   // restart the shake
      btn.classList.add('pg-shake');
      say(`${h.hat} kostar ${h.price} mynt. Du behöver ${h.price - coins} till!`);
      return;
    }
    coins -= h.price;
    bought.push(h.hat);
    trying = null;
    say(`Du köpte ${h.name.toLowerCase()} ${h.hat}! 🎉`);
    wear(h, h.hat);
  }

  function wear(h, popHat) {
    hat = h.hat;
    save();
    renderShop(popHat);
    refreshButtons();
    listeners.forEach(cb => cb(hat));
  }

  // While the shop is open, keys and taps belong to the shop and not to the game behind it
  addEventListener('keydown', e => {
    if (!shop) return;
    if (e.key === 'Escape') close();
    e.stopImmediatePropagation();
  }, true);
  addEventListener('pointerdown', e => { if (shop) e.stopImmediatePropagation(); }, true);

  // ---- Earning coins (double on the birthday!) ----
  function reward(n) {
    if (party) n *= 2;
    coins += n;
    save();
    refreshButtons();
    for (const b of buttons) {
      b.classList.remove('pg-pulse');
      void b.offsetWidth;
      b.classList.add('pg-pulse');
    }
    return n;
  }

  // ---- Party decorations: bunting, balloons, confetti and the birthday song ----
  const partyCss = `
    .pg-bunting { position: fixed; top: 0; left: 0; right: 0; height: 20px; display: flex; gap: 6px;
      justify-content: center; overflow: hidden; pointer-events: none; z-index: 50;
      border-top: 2px solid #c4577b; }
    .pg-flag { flex: none; width: 18px; height: 18px; clip-path: polygon(0 0, 100% 0, 50% 100%);
      transform-origin: top center; animation: pg-flap 2s ease-in-out infinite alternate; }
    @keyframes pg-flap { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
    .pg-balloon { position: fixed; top: 100vh; z-index: 60; line-height: 1; pointer-events: none;
      animation: pg-rise linear forwards; }
    .pg-balloon > span { display: inline-block; animation: pg-sway 1.8s ease-in-out infinite alternate; }
    .pg-balloon.pg-pop { pointer-events: auto; cursor: pointer; touch-action: manipulation; }
    @keyframes pg-rise { to { transform: translateY(calc(-100vh - 160px)); } }
    @keyframes pg-sway { from { transform: translateX(-12px) rotate(-6deg); } to { transform: translateX(12px) rotate(6deg); } }
    .pg-bang { position: fixed; z-index: 61; font-size: 50px; pointer-events: none; transform: translate(-50%, -50%);
      animation: pg-bang 0.4s forwards; }
    @keyframes pg-bang { to { transform: translate(-50%, -50%) scale(1.8); opacity: 0; } }
    .pg-confetti { position: fixed; top: -20px; z-index: 99; width: 9px; height: 14px; border-radius: 2px;
      pointer-events: none; animation: pg-fall linear forwards; }
    @keyframes pg-fall { to { transform: translate(var(--dx), calc(100vh + 40px)) rotate(var(--spin)); } }
    .pg-present { font-size: 110px; line-height: 1.1; background: none; border: none; cursor: pointer;
      padding: 0; animation: pg-wobble 1.2s ease-in-out infinite; touch-action: manipulation; }
    @keyframes pg-wobble { 0%, 100% { transform: rotate(-6deg) scale(1); } 50% { transform: rotate(6deg) scale(1.08); } }
    .pg-present.pg-open { animation: pg-pop 0.6s; cursor: default; }
  `;
  const PARTY_COLORS = ['#ff5c8a', '#ffc35a', '#5cc8ff', '#8be06c', '#b78cff', '#ff8f3c'];
  const rand = (a, b) => a + Math.random() * (b - a);

  function bunting() {
    const row = document.createElement('div');
    row.className = 'pg-bunting';
    for (let i = 0; i < 90; i++) {
      const flag = document.createElement('span');
      flag.className = 'pg-flag';
      flag.style.background = PARTY_COLORS[i % PARTY_COLORS.length];
      flag.style.animationDelay = `${-rand(0, 2)}s`;
      row.appendChild(flag);
    }
    document.body.appendChild(row);
  }

  // Colourful paper falling from the top of the screen
  function confetti(n = 80) {
    if (!party) return;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'pg-confetti';
      c.style.left = `${rand(0, 100)}vw`;
      c.style.background = PARTY_COLORS[i % PARTY_COLORS.length];
      c.style.setProperty('--dx', `${rand(-80, 80)}px`);
      c.style.setProperty('--spin', `${rand(-900, 900)}deg`);
      c.style.animationDuration = `${rand(2.2, 4.5)}s`;
      c.style.animationDelay = `${rand(0, 0.8)}s`;
      c.addEventListener('animationend', () => c.remove());
      document.body.appendChild(c);
    }
  }

  // Balloons that float up the screen. Poppable ones can be tapped (on the start page);
  // in the games they let taps through so they never get in the way.
  function balloons(n = 6, poppable = false) {
    if (!party) return;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('div');
      b.className = 'pg-balloon' + (poppable ? ' pg-pop' : '');
      b.innerHTML = '<span>🎈</span>';
      b.style.left = `${rand(2, 92)}vw`;
      b.style.fontSize = `${rand(44, 76)}px`;
      b.style.filter = `hue-rotate(${Math.floor(rand(0, 360))}deg)`;   // balloons in every colour
      b.style.animationDuration = `${rand(8, 13)}s`;
      b.style.animationDelay = `${i * rand(0.3, 0.9)}s`;
      b.addEventListener('animationend', () => b.remove());
      if (poppable) b.addEventListener('pointerdown', e => {
        const r = b.getBoundingClientRect();
        const bang = document.createElement('div');
        bang.className = 'pg-bang';
        bang.textContent = '💥';
        bang.style.left = `${r.left + r.width / 2}px`;
        bang.style.top = `${r.top + r.height / 2}px`;
        bang.addEventListener('animationend', () => bang.remove());
        document.body.appendChild(bang);
        b.remove();
        popSound();
        e.preventDefault();
      });
      document.body.appendChild(b);
    }
  }

  // Sounds for the party (the games have their own sounds for everything else)
  let audio;
  function note(freq, start, dur, type = 'triangle', vol = 0.18) {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + start;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur);
  }
  function popSound() {
    try { note(900, 0, 0.06, 'square', 0.12); note(300, 0.03, 0.1, 'sawtooth', 0.08); } catch (_) { /* no audio */ }
  }
  // "Happy birthday to you": [note, beats]
  const SONG = [
    ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
    ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
    ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
    ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2],
  ];
  const HZ = { G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784 };
  let singing = 0;
  function song() {
    if (performance.now() < singing) return;   // already playing
    const beat = 0.36;
    let t = 0;
    try {
      for (const [n, beats] of SONG) { note(HZ[n], t, beats * beat * 0.95); t += beats * beat; }
    } catch (_) { return; }
    singing = performance.now() + t * 1000;
  }

  // ---- The birthday present: once a year, a cake hat and some coins ----
  const GIFT_COINS = 50;
  let gift = null;
  function birthdayGift() {
    if (!party || gift) return;
    const year = String(new Date().getFullYear());
    // Only the real birthday is remembered, so trying it out with ?kalas doesn't use up the present
    if (realBirthday && get('piggyBirthdayGift') === year) return;
    // And it only pops up once per visit, not every time you come back to the start page from a game
    try {
      if (sessionStorage.getItem('piggyGiftShown')) return;
      sessionStorage.setItem('piggyGiftShown', '1');
    } catch (_) { /* storage blocked */ }
    gift = document.createElement('div');
    gift.className = 'pg-shop';
    gift.innerHTML = `
      <div class="pg-card" role="dialog" aria-label="Present">
        <h2>🎉 Grattis på födelsedagen! 🎉</h2>
        <p class="pg-msg">Grisen har en present till dig. Tryck på den!</p>
        <button class="pg-present">🎁</button>
        <p class="pg-msg pg-what"></p>
        <button class="pg-done" hidden>Tack! 💖</button>
      </div>`;
    const present = gift.querySelector('.pg-present');
    const done = gift.querySelector('.pg-done');
    present.onclick = () => {
      if (present.classList.contains('pg-open')) return;
      present.classList.add('pg-open');
      present.textContent = '🐷🎂';
      gift.querySelector('.pg-msg').textContent = 'Wow! En tårta som grisen kan ha som hatt!';
      gift.querySelector('.pg-what').textContent = `Och ${GIFT_COINS} mynt 🪙 till hattbutiken!`;
      done.hidden = false;
      done.focus({ preventScroll: true });
      if (!bought.includes('🎂')) bought.push('🎂');
      coins += GIFT_COINS;
      hat = '🎂';
      if (realBirthday) set('piggyBirthdayGift', year);
      save();
      refreshButtons();
      listeners.forEach(cb => cb(hat));
      confetti(120);
      song();
    };
    const closeGift = () => { gift.remove(); gift = null; };
    done.onclick = closeGift;
    gift.addEventListener('click', e => { if (e.target === gift) closeGift(); });   // tap outside: maybe later
    document.body.appendChild(gift);
    present.focus({ preventScroll: true });
  }

  if (party) {
    const s = document.createElement('style');
    s.textContent = partyCss;
    document.head.appendChild(s);
    const decorate = () => { bunting(); confetti(60); };
    if (document.body) decorate(); else addEventListener('DOMContentLoaded', decorate);
  }

  return {
    mount, reward, open, close,
    party, confetti, balloons, song, birthdayGift,
    isOpen: () => !!shop || !!gift,
    hat: () => hat,
    coins: () => coins,
    onHatChange: cb => listeners.push(cb),
  };
})();
