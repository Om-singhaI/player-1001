/* ═══════════════════════════════════════════════════════════════
   PLAYER 1001 — app.js
   One vanilla-JS file: three demo state machines + shared engines.
   Everything "live" on this page is simulated right here, in the
   open, on purpose. 0 dependencies · 0 external requests.
   — Om Singhal
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = n => Math.round(n).toLocaleString('en-US');

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(key) { try { return localStorage.getItem('p1001.' + key); } catch { return null; } },
  set(key, val) { try { localStorage.setItem('p1001.' + key, val); } catch { /* private mode — nothing persists, game still works */ } },
};

const NAMES = ['jakob_dk', 'mia.plays', 'grit.queen', 'notjimmy', 'tapgod', 'couch_champ',
  'elena.w', 'brick.by.brick', 'zerolatency', 'feastmode', 'pixel_pat', 'vault_b_truther',
  'ok_denki', 'srirachasam', 'glassbridge_gal', 'holdmycocoa', 'last2leave', 'wafflewizard'];

/* ───────────────────────── odometer ───────────────────────── */

class Odometer {
  constructor(el) {
    this.el = el; this.shown = null; this.cells = [];
    /* the 0-9 strips are gibberish to screen readers — hide them and
       mirror the value into a visually-hidden sibling, throttled */
    el.setAttribute('aria-hidden', 'true');
    this.sr = document.createElement('span');
    this.sr.className = 'sr-only';
    el.insertAdjacentElement('afterend', this.sr);
    this.srAt = 0;
  }
  set(value) {
    const s = fmt(Math.max(0, value));
    if (this.shown === s) return;
    const now = performance.now();
    if (now - this.srAt > 1000) { this.sr.textContent = s; this.srAt = now; }
    if (!this.shown || this.shown.length !== s.length) this.build(s);
    [...s].forEach((ch, i) => {
      const cell = this.cells[i];
      if (cell.dataset.ch === ch) return;
      cell.dataset.ch = ch;
      if (/\d/.test(ch)) cell.firstChild.style.transform = `translateY(-${+ch}em)`;
      else cell.textContent = ch;
    });
    this.shown = s;
  }
  build(s) {
    this.el.textContent = '';
    this.cells = [...s].map(ch => {
      const cell = document.createElement('span');
      cell.className = 'odo-cell';
      if (/\d/.test(ch)) {
        const strip = document.createElement('span');
        strip.className = 'odo-strip';
        for (let d = 0; d <= 9; d++) {
          const digit = document.createElement('span');
          digit.textContent = d;
          strip.appendChild(digit);
        }
        cell.appendChild(strip);
      } else {
        cell.classList.add('odo-sep');
        cell.textContent = ch;
      }
      this.el.appendChild(cell);
      return cell;
    });
    this.shown = null;
  }
}

/* ───────────────────────── confetti ───────────────────────── */

const Confetti = {
  canvas: $('#confettiCanvas'),
  parts: [],
  running: false,
  init() {
    this.ctx = this.canvas.getContext('2d');
    const size = () => {
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = innerWidth * dpr;
      this.canvas.height = innerHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    addEventListener('resize', size);
  },
  burst(x, y, colors, count = 130) {
    if (REDUCED) return;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(150, 620);
      this.parts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 220,
        rot: rand(0, Math.PI * 2),
        vr: rand(-8, 8),
        w: rand(5, 11),
        h: rand(3, 7),
        color: pick(colors),
        ttl: rand(0.9, 1.9),
      });
    }
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); }
  },
  loop(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    const { ctx } = this;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    this.parts = this.parts.filter(p => (p.ttl -= dt) > 0);
    for (const p of this.parts) {
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = clamp(p.ttl / 0.4, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (this.parts.length) requestAnimationFrame(tt => this.loop(tt));
    else { this.running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  },
};
Confetti.init();

const WIN_COLORS = ['#00A2FF', '#FFC61A', '#FFFFFF', '#FF3D33'];
const CASH_COLORS = ['#FFC61A', '#FFE066', '#FFFFFF'];

/* ───────────────────────── fx helpers ───────────────────────── */

const flashEl = $('#flash');
function flash() {
  if (REDUCED) return;
  flashEl.classList.remove('fading');
  flashEl.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    flashEl.classList.remove('on');
    flashEl.classList.add('fading');
    setTimeout(() => flashEl.classList.remove('fading'), 250);
  }));
}

function shake(el) {
  if (REDUCED) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function centerOf(el) {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}

/* ───────────────────────── ticker ───────────────────────── */

(function buildTicker() {
  const track = $('#tickerTrack');
  const items = [];
  for (let i = 0; i < 12; i++) {
    const name = pick(NAMES);
    const kind = i % 6;
    if (kind === 0) items.push(`<b>@${name}</b> declined a <span class="t-money">$${fmt(pick([500, 1000, 2000, 5000]))}</span> buyout`);
    else if (kind === 1) items.push(`<b>@${pick(NAMES)}</b> <span class="t-out">ELIMINATED</span> at ${randInt(0, 3)}:${String(randInt(10, 59))}`);
    else if (kind === 2) items.push(`pot now <span class="t-money">$${fmt(randInt(1100000, 1900000))}</span>`);
    else if (kind === 3) items.push(`<b>@${name}</b> won <span class="t-money">$${fmt(pick([1000, 5000, 10000]))}</span> in SQUAD SURVIVAL`);
    else if (kind === 4) items.push(`<b>@${pick(NAMES)}</b> CROWD STREAK ×${randInt(3, 14)}`);
    else items.push(`GOLDEN TICKET #${fmt(randInt(3800, 4200))} minted`);
  }
  const half = items.map(s => `<span>⚡ ${s}</span>`).join('');
  track.innerHTML = half + half; /* duplicate for a seamless -50% loop */
})();

/* ═════════════════════ DEMO 1 · HOLD TO STAY IN ═════════════════════ */

const Hold = {
  N0: 2847312,
  TAU: 15.5,          /* decay constant: ~59k players left at 60s — top 2.1% */
  WIN_AT: 60,         /* seconds */
  state: 'IDLE',      /* IDLE → HOLDING → (TEMPTED) → ELIMINATED | BOUGHT_OUT | GOLDEN */
  grit: 0,
  offerIdx: 0,
  offers: [500, 2000, 5000, 10000, 25000],

  el: {
    demo: $('#holdDemo'), btn: $('#holdBtn'), timer: $('#holdTimer'), grit: $('#gritScore'),
    tempt: $('#temptation'), temptAmount: $('#temptAmount'), temptCount: $('#temptCount'),
    result: $('#resultCard'), resultTitle: $('#resultTitle'), resultBody: $('#resultBody'),
    resultGrit: $('#resultGrit'), retry: $('#retryBtn'), camWall: $('#camWall'),
  },

  init() {
    this.odo = new Odometer($('#holdOdo'));
    this.odo.set(this.N0);
    this.buildWall();

    /* the hold is a union of concurrent inputs (fingers, mouse, Space) —
       the run only ends when the LAST one lets go */
    this.holders = new Set();
    const addHolder = key => { this.holders.add(key); this.start(); };
    const dropHolder = key => { this.holders.delete(key); if (this.holders.size === 0) this.release(); };

    /* Space is only hijacked while the hero is on screen or a run is live */
    this.heroVisible = true;
    new IntersectionObserver(entries => { this.heroVisible = entries[0].isIntersecting; }, { threshold: 0.05 })
      .observe(this.el.demo);

    this.el.btn.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      addHolder('p' + e.pointerId);
      /* capture so sliding off the button doesn't drop the hold */
      try { this.el.btn.setPointerCapture(e.pointerId); } catch { /* pointer already gone — pointerup will still land */ }
    });
    const up = e => dropHolder('p' + e.pointerId);
    this.el.btn.addEventListener('pointerup', up);
    this.el.btn.addEventListener('pointercancel', up);

    addEventListener('keydown', e => {
      if (e.code !== 'Space') return;
      const t = e.target;
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) return;
      if (t.tagName === 'BUTTON' && t !== this.el.btn) return;
      const runActive = this.state === 'HOLDING' || this.state === 'TEMPTED';
      if (!runActive && !this.heroVisible) return;   /* elsewhere on the page, Space scrolls */
      e.preventDefault();                             /* key-repeats included */
      if (e.repeat) return;
      addHolder('space');
    });
    addEventListener('keyup', e => { if (e.code === 'Space') dropHolder('space'); });

    /* leaving the tab mid-run counts as letting go (and keyups land elsewhere) */
    const abandon = () => {
      this.holders.clear();
      if (this.state === 'HOLDING' || this.state === 'TEMPTED') this.end('ELIMINATED');
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) abandon(); });
    addEventListener('blur', abandon);

    this.el.retry.addEventListener('click', () => { PT.log('retry'); this.reset(); });
  },

  buildWall() {
    this.tiles = [];
    for (let i = 0; i < 60; i++) {
      const tile = document.createElement('div');
      tile.className = 'cam-tile';
      const h1 = randInt(0, 360), h2 = (h1 + randInt(40, 120)) % 360;
      tile.style.background = `linear-gradient(135deg, hsl(${h1} 55% 42%), hsl(${h2} 65% 26%))`;
      tile.textContent = pick(NAMES).slice(0, 2).toUpperCase();
      this.el.camWall.appendChild(tile);
      this.tiles.push(tile);
    }
    /* pre-shuffled elimination order so the wall grays out randomly */
    this.wallOrder = this.tiles.map((_, i) => i).sort(() => Math.random() - 0.5);
  },

  start() {
    if (this.state !== 'IDLE' || this.holders.size === 0) return;
    PT.log('hold_start');
    this.state = 'HOLDING';
    this.grit = 0;
    this.offerIdx = 0;
    this.lastN = this.N0;
    this.t0 = performance.now();
    this.el.btn.classList.add('holding');
    this.el.grit.textContent = '0';
    this.scheduleOffer();
    this.raf = requestAnimationFrame(() => this.tick());
  },

  tick() {
    if (this.state !== 'HOLDING' && this.state !== 'TEMPTED') return;
    const t = (performance.now() - this.t0) / 1000;

    /* players remaining: exponential decay + jitter, forced monotonic */
    const base = this.N0 * Math.exp(-t / this.TAU);
    const n = Math.min(this.lastN, Math.round(base * (1 + Math.sin(t * 7) * 0.004)));
    this.lastN = n;
    this.odo.set(n);

    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const tenths = Math.floor((t * 10) % 10);
    this.el.timer.textContent = `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;

    /* gray out the webcam wall in sync with the count */
    const gone = Math.round((1 - n / this.N0) * this.tiles.length);
    for (let i = 0; i < this.tiles.length; i++) {
      this.tiles[this.wallOrder[i]].classList.toggle('out', i < gone);
    }

    /* temptation countdown */
    if (this.state === 'TEMPTED') {
      const left = Math.ceil((this.offerEnds - performance.now()) / 1000);
      this.el.temptCount.textContent = Math.max(1, left);
      if (performance.now() >= this.offerEnds) this.surviveOffer();
    }

    if (t >= this.WIN_AT) { this.win(); return; }
    this.raf = requestAnimationFrame(() => this.tick());
  },

  scheduleOffer() {
    clearTimeout(this.offerTimer);
    this.offerTimer = setTimeout(() => {
      if (this.state !== 'HOLDING') return;
      this.state = 'TEMPTED';
      PT.log('offer_shown', { amt: this.offers[Math.min(this.offerIdx, this.offers.length - 1)] });
      this.el.temptAmount.textContent = '$' + fmt(this.offers[Math.min(this.offerIdx, this.offers.length - 1)]);
      this.el.tempt.hidden = false;
      this.offerEnds = performance.now() + 3000;
    }, rand(8000, 12000));
  },

  surviveOffer() {
    this.state = 'HOLDING';
    PT.log('offer_declined', { amt: this.offers[Math.min(this.offerIdx, this.offers.length - 1)] });
    this.el.tempt.hidden = true;
    this.grit++;
    this.offerIdx++;
    this.el.grit.textContent = this.grit;
    this.scheduleOffer();
  },

  release() {
    /* a sub-150ms tap (mouse click, screen-reader activation) isn't a hold —
       reset quietly instead of punishing it with an instant elimination */
    if (this.state === 'HOLDING' && performance.now() - this.t0 < 150) {
      this.stopRun();
      this.state = 'IDLE';
      this.odo.set(this.N0);
      this.el.timer.textContent = '0:00.0';
      return;
    }
    if (this.state === 'HOLDING') this.end('ELIMINATED');
    else if (this.state === 'TEMPTED') this.end('BOUGHT_OUT');
  },

  end(kind) {
    const outlasted = (1 - this.lastN / this.N0) * 100;
    const held = (performance.now() - this.t0) / 1000;
    PT.log('run_end', { kind, held: +held.toFixed(1), grit: this.grit, outlasted: +outlasted.toFixed(1),
      taken: kind === 'BOUGHT_OUT' ? this.offers[Math.min(this.offerIdx, this.offers.length - 1)] : 0 });
    this.stopRun();
    this.state = kind;

    flash();
    shake(this.el.demo);
    this.el.result.classList.remove('golden');
    this.el.result.classList.add('glitching');

    if (kind === 'BOUGHT_OUT') {
      const amt = this.offers[Math.min(this.offerIdx, this.offers.length - 1)];
      this.el.resultTitle.textContent = 'BOUGHT OUT';
      this.el.resultBody.innerHTML = `You let go for <strong>$${fmt(amt)}</strong>. The pot rolled on without you. You outlasted <strong>${outlasted.toFixed(1)}%</strong> of ${fmt(this.N0)} players.`;
    } else {
      this.el.resultTitle.textContent = 'ELIMINATED';
      this.el.resultBody.innerHTML = `You let go. You outlasted <strong>${outlasted.toFixed(1)}%</strong> of ${fmt(this.N0)} players.`;
    }
    this.el.resultGrit.textContent = this.grit > 0 ? `GRIT ${this.grit} — you stared down ${this.grit} buyout${this.grit > 1 ? 's' : ''}` : '';
    this.showResult();
    this.saveBest(outlasted);
  },

  /* keep focus (and screen readers) on the card, not the covered button */
  showResult() {
    this.el.btn.disabled = true;
    this.el.result.hidden = false;
    this.el.result.focus({ preventScroll: true });
  },

  win() {
    const outlasted = (1 - this.lastN / this.N0) * 100;
    PT.log('run_end', { kind: 'GOLDEN', held: 60, grit: this.grit, outlasted: +outlasted.toFixed(1), taken: 0 });
    this.stopRun();
    this.state = 'GOLDEN';

    let num = store.get('playerNum');
    if (!num) { num = String(1000000 + randInt(1000, 250000)); store.set('playerNum', num); }

    this.el.result.classList.remove('glitching');
    this.el.result.classList.add('golden');
    this.el.resultTitle.textContent = 'GOLDEN TICKET';
    this.el.resultBody.innerHTML = `You outlasted <strong>${outlasted.toFixed(1)}%</strong> of ${fmt(this.N0)} players. Player <strong>#${fmt(+num)}</strong>, you're in the casting pool. <small class="result-note">(Demo compressed — the real ladder takes a season, not 60 seconds.)</small>`;
    this.el.resultGrit.textContent = this.grit > 0 ? `GRIT ${this.grit} — every buyout declined` : '';
    this.showResult();

    const [cx, cy] = centerOf(this.el.demo);
    Confetti.burst(cx, cy, WIN_COLORS, 180);
    this.saveBest(outlasted);
  },

  stopRun() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.offerTimer);
    this.el.tempt.hidden = true;
    this.el.btn.classList.remove('holding');
  },

  saveBest(outlasted) {
    const prev = parseFloat(store.get('bestOutlasted') || '0');
    if (outlasted > prev) store.set('bestOutlasted', outlasted.toFixed(1));
    paintReturningPlayer();
  },

  reset() {
    this.el.result.hidden = true;
    this.el.btn.disabled = false;
    this.holders.clear();
    this.odo.set(this.N0);
    this.el.timer.textContent = '0:00.0';
    this.tiles.forEach(tile => tile.classList.remove('out'));
    this.state = 'IDLE';
  },
};

/* ═════════════════════ DEMO 2 · THE VAULT VOTE ═════════════════════ */

const Vote = {
  WINDOW: 15,
  scenarios: [
    {
      kind: 'vault',
      title: '$500,000 IS IN ONE OF THESE VAULTS',
      sub: 'The crowd picks which one gets blown up.',
      a: 'VAULT A', b: 'VAULT B',
      outcome: w => ({ head: `VAULT ${w} BLOWS — the money was in VAULT ${w === 'A' ? 'B' : 'A'}`, payout: 500000 }),
    },
    {
      kind: 'flash',
      title: 'HOUR 71 OF THE SUBATHON',
      sub: 'Extend the stream or end it now — majority rules.',
      a: '+1 HOUR', b: 'END IT',
      outcome: w => ({ head: w === 'A' ? 'HOUR 72 BEGINS — the stream goes on' : 'THE STREAM ENDS — <span class="money">$50,000</span> pot splits now' }),
    },
    {
      kind: 'flash',
      title: 'GLASS BRIDGE — PANEL 7',
      sub: 'Left or right? One shatters. The crowd sends the contestant.',
      a: 'LEFT', b: 'RIGHT',
      outcome: w => ({ head: `${w === 'A' ? 'LEFT' : 'RIGHT'} HOLDS — the run continues` }),
    },
  ],

  el: {
    panel: $('#votePanel'), title: $('#voteTitle'), sub: $('#voteSub'),
    ring: $('#voteRing'), ringNum: $('#voteRingNum'),
    btnA: $('#voteA'), btnB: $('#voteB'), tallyA: $('#tallyA'),
    pctA: $('#tallyPctA'), pctB: $('#tallyPctB'),
    toast: $('#voteToast'), streak: $('#voteStreak'),
    reveal: $('#voteReveal'), doors: $('#vaultDoors'), outcome: $('#revealOutcome'),
  },

  init() {
    this.odo = new Odometer($('#voteOdo'));
    this.payoutOdo = new Odometer($('#payoutOdo'));
    this.votes = randInt(2300000, 2600000);
    this.idx = 0;
    this.el.btnA.addEventListener('click', () => this.castVote('A'));
    this.el.btnB.addEventListener('click', () => this.castVote('B'));
    /* the countdown runs on wall-clock; don't let a hidden tab flash-expire it */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.hiddenAt = performance.now();
      else if (this.hiddenAt && this.phase === 'RUNNING') {
        this.endsAt += performance.now() - this.hiddenAt;
        this.hiddenAt = 0;
      }
    });
    this.paintStreak();
    this.setup();
    this.last = performance.now();
    requestAnimationFrame(t => this.loop(t));
  },

  setup() {
    const s = this.scenarios[this.idx];
    this.el.title.textContent = s.title;
    this.el.sub.textContent = s.sub;
    this.el.btnA.textContent = s.a;
    this.el.btnB.textContent = s.b;
    for (const btn of [this.el.btnA, this.el.btnB]) { btn.disabled = false; btn.classList.remove('picked'); }
    this.el.toast.hidden = true;
    this.el.reveal.hidden = true;
    this.el.doors.classList.remove('open');
    this.userSide = null;
    this.phase = 'RUNNING';
    this.split = rand(42, 58);            /* displayed % for side A */
    this.target = rand(30, 70);
    this.driftAt = 0;
    this.endsAt = performance.now() + this.WINDOW * 1000;
  },

  castVote(side) {
    if (this.phase !== 'RUNNING' || this.userSide) return;
    PT.log('vote_cast', { side, remain: +Math.max(0, (this.endsAt - performance.now()) / 1000).toFixed(1) });
    this.userSide = side;
    const btn = side === 'A' ? this.el.btnA : this.el.btnB;
    const other = side === 'A' ? this.el.btnB : this.el.btnA;
    btn.classList.add('picked');
    other.disabled = true;
    this.votes += 1;
    this.el.toast.textContent = `✓ VOTE LOCKED — you're voter #${fmt(this.votes)}`;
    this.el.toast.hidden = false;
    /* the crowd "feels" your vote */
    this.target = clamp(this.target + (side === 'A' ? rand(4, 9) : -rand(4, 9)), 15, 85);
  },

  loop(t) {
    const dt = Math.min(0.1, (t - this.last) / 1000);
    this.last = t;

    if (this.phase === 'RUNNING') {
      this.votes += 2100 * dt * rand(0.75, 1.25);
      this.odo.set(this.votes);

      if (t > this.driftAt) { this.target = clamp(this.target + rand(-7, 7), 15, 85); this.driftAt = t + 1200; }
      this.split += (this.target - this.split) * 0.06;
      this.el.tallyA.style.width = this.split.toFixed(1) + '%';
      this.el.pctA.textContent = Math.round(this.split) + '%';
      this.el.pctB.textContent = (100 - Math.round(this.split)) + '%';

      const remain = Math.max(0, (this.endsAt - t) / 1000);
      this.el.ring.style.setProperty('--t', (remain / this.WINDOW).toFixed(3));
      this.el.ringNum.textContent = Math.ceil(remain);
      this.el.ring.classList.toggle('urgent', remain < 5);

      if (remain <= 0) this.resolve();
    }
    requestAnimationFrame(tt => this.loop(tt));
  },

  resolve() {
    this.phase = 'REVEAL';
    const s = this.scenarios[this.idx];

    /* rigged kindly: your first pick wins ~70% of the time */
    let winner;
    if (this.userSide) winner = Math.random() < 0.7 ? this.userSide : (this.userSide === 'A' ? 'B' : 'A');
    else winner = this.split >= 50 ? 'A' : 'B';
    if (this.userSide) PT.log('vote_result', { picked: this.userSide, winner });

    /* reconcile the tally with the rigged outcome so the last visible
       frame never contradicts THE CROWD DECIDED */
    const w = winner === 'A' ? rand(54, 67) : rand(33, 46);
    this.split = this.target = w;
    this.el.tallyA.style.width = w.toFixed(1) + '%';
    this.el.pctA.textContent = Math.round(w) + '%';
    this.el.pctB.textContent = (100 - Math.round(w)) + '%';

    /* nothing under the reveal overlay should keep focus */
    this.el.btnA.disabled = true;
    this.el.btnB.disabled = true;

    const { head, payout } = s.outcome(winner);
    this.el.outcome.innerHTML = head;
    this.el.reveal.hidden = false;
    this.el.doors.hidden = s.kind !== 'vault';

    shake(this.el.panel);
    const [cx, cy] = centerOf(this.el.panel);

    if (s.kind === 'vault') {
      this.payoutOdo.set(0);
      setTimeout(() => {
        this.el.doors.classList.add('open');
        Confetti.burst(cx, cy, CASH_COLORS, 150);
        const t0 = performance.now();
        const roll = () => {
          const p = clamp((performance.now() - t0) / 1200, 0, 1);
          this.payoutOdo.set(payout * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(roll);
        };
        roll();
      }, 350);
    } else {
      Confetti.burst(cx, cy, WIN_COLORS, 90);
    }

    /* crowd streak */
    if (this.userSide) {
      let streak = parseInt(store.get('streak') || '0', 10);
      streak = this.userSide === winner ? streak + 1 : 0;
      store.set('streak', String(streak));
      this.paintStreak();
    }

    setTimeout(() => { this.idx = (this.idx + 1) % this.scenarios.length; this.setup(); }, 4800);
  },

  paintStreak() {
    const streak = parseInt(store.get('streak') || '0', 10);
    this.el.streak.hidden = streak < 2;
    this.el.streak.textContent = `⚡ CROWD STREAK ×${streak} — you keep siding with the majority`;
  },
};

/* ═════════════════════ DEMO 3 · BEAST VISION 360 ═════════════════════ */

const Pano = {
  el: {
    wrap: $('#panoWrap'), stage: $('#panoStage'), hint: $('#panoHint'),
    sting: $('#jumboSting'), count: $('#bleacherCount'),
    form: $('#handleForm'), input: $('#handleInput'),
    stereoBtn: $('#stereoBtn'), gyroBtn: $('#gyroBtn'),
  },

  init() {
    this.pan = 0;
    this.panTarget = 0;
    this.bleacherN = 1204391;
    this.dragged = false;

    /* drag to look — one tracked pointer, so a second finger can't hijack dx */
    this.el.wrap.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.dragId !== undefined) return;
      this.dragId = e.pointerId;
      this.lastX = e.clientX;
      this.el.wrap.classList.add('dragging');
      try { this.el.wrap.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    });
    this.el.wrap.addEventListener('pointermove', e => {
      if (e.pointerId !== this.dragId) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.panTarget = clamp(this.panTarget - dx / (this.el.wrap.clientWidth * 0.35), -1, 1);
      if (!this.dragged) { this.dragged = true; this.el.hint.classList.add('hide'); }
    });
    const stop = e => {
      if (e.pointerId !== this.dragId) return;
      this.dragId = undefined;
      this.el.wrap.classList.remove('dragging');
    };
    this.el.wrap.addEventListener('pointerup', stop);
    this.el.wrap.addEventListener('pointercancel', stop);
    this.el.wrap.addEventListener('lostpointercapture', stop);

    /* keyboard look */
    this.el.wrap.tabIndex = 0;
    this.el.wrap.setAttribute('role', 'group');
    this.el.wrap.setAttribute('aria-roledescription', '360-degree panorama');
    this.el.wrap.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight');
    this.el.wrap.setAttribute('aria-label', 'Simulated contestant point-of-view of a challenge set. Drag or use arrow keys to look around.');
    this.el.wrap.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { this.panTarget = clamp(this.panTarget - 0.09, -1, 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { this.panTarget = clamp(this.panTarget + 0.09, -1, 1); e.preventDefault(); }
    });

    /* gyro (touch devices) */
    if ('ontouchstart' in window && window.DeviceOrientationEvent) {
      this.el.gyroBtn.hidden = false;
      const gyroFail = () => {
        this.el.gyroBtn.textContent = 'GYRO UNAVAILABLE';
        this.el.gyroBtn.disabled = true;
      };
      this.el.gyroBtn.addEventListener('click', async () => {
        if (this.gyroOn) return;
        try {
          if (typeof DeviceOrientationEvent.requestPermission === 'function') {
            const ok = await DeviceOrientationEvent.requestPermission();
            if (ok !== 'granted') { gyroFail(); return; }
          }
          this.gyroOn = true;
          addEventListener('deviceorientation', e => {
            if (e.gamma != null) this.panTarget = clamp(e.gamma / 40, -1, 1);
          });
          this.el.gyroBtn.textContent = 'GYRO ON ✓';
          this.el.gyroBtn.disabled = true;
        } catch { gyroFail(); }
      });
    }

    /* stereo split */
    this.el.stereoBtn.addEventListener('click', () => this.toggleStereo());

    /* jumbotron handle */
    const saved = store.get('handle');
    if (saved) this.el.input.value = saved;
    this.el.form.addEventListener('submit', e => {
      e.preventDefault();
      const clean = this.el.input.value.toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 18);
      if (!clean) return;
      this.handle = '@' + clean;
      this.el.input.value = this.handle;
      store.set('handle', this.handle);
      this.stingAt = performance.now() + rand(6000, 14000);   /* you're on within ~20s, promise */
      this.stung = false;
    });
    if (saved) { this.handle = saved; this.stingAt = performance.now() + rand(8000, 16000); this.stung = false; }

    /* jumbotron rotation */
    this.jumboAt = performance.now() + 5000;

    /* crowd cheers */
    this.scheduleCheer();

    this.last = performance.now();
    requestAnimationFrame(t => this.loop(t));
  },

  loop(t) {
    /* eased pan, shared with any stereo clone via one CSS var */
    this.pan += (this.panTarget - this.pan) * 0.12;
    this.el.wrap.style.setProperty('--pan', this.pan.toFixed(4));

    /* bleacher counter drift */
    if (!this.countAt || t > this.countAt) {
      this.bleacherN += randInt(-180, 420);
      this.el.count.textContent = fmt(this.bleacherN);
      this.countAt = t + 1000;
    }

    /* jumbotron rotation + rigged personal feature */
    if (t > this.jumboAt) {
      let name;
      if (this.handle && !this.stung && t > this.stingAt) {
        name = this.handle;
        this.stung = true;
        this.el.sting.hidden = false;
        setTimeout(() => { this.el.sting.hidden = true; }, 3200);
      } else {
        name = (this.handle && Math.random() < 0.3) ? this.handle : '@' + pick(NAMES);
      }
      $$('.jumbo-text').forEach(node => { node.textContent = name; });
      this.jumboAt = t + 8000;
    }

    requestAnimationFrame(tt => this.loop(tt));
  },

  scheduleCheer() {
    setTimeout(() => {
      if (!REDUCED) {
        for (const bl of $$('.bleachers')) {
          const cheer = document.createElement('span');
          cheer.className = 'cheer';
          cheer.textContent = pick(['🎉', '🙌', '🔥', '⚡', '💛', '🤯', '👏', '💸']);
          cheer.style.left = rand(4, 92) + '%';
          bl.appendChild(cheer);
          setTimeout(() => cheer.remove(), 1200);
        }
      }
      this.scheduleCheer();
    }, rand(300, 900));
  },

  toggleStereo() {
    const on = this.el.stereoBtn.getAttribute('aria-pressed') !== 'true';
    this.el.stereoBtn.setAttribute('aria-pressed', String(on));
    this.el.wrap.classList.toggle('stereo', on);
    if (on && !this.cell2) {
      /* clone the whole scene into a second eye; the shared --pan var
         drives both, the offset fakes interpupillary distance */
      this.cell2 = document.createElement('div');
      this.cell2.className = 'pano-cell';
      this.cell2.style.setProperty('--pan-offset', '0.05');
      const stage2 = this.el.stage.cloneNode(true);
      /* strip cloned ids — url(#...) refs resolve to the originals, DOM stays valid */
      stage2.removeAttribute('id');
      stage2.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      this.cell2.appendChild(stage2);
      this.el.wrap.appendChild(this.cell2);
    } else if (this.cell2) {
      this.cell2.style.display = on ? '' : 'none';
    }
  },
};

/* ═════════════════ scroll reveals + count-ups ═════════════════ */

function initReveals() {
  /* stagger siblings a touch */
  const groups = new Map();
  for (const el of $$('.reveal')) {
    const key = el.parentElement;
    const i = groups.get(key) || 0;
    groups.set(key, i + 1);
    el.style.transitionDelay = Math.min(i * 70, 210) + 'ms';
  }

  /* pre-trigger below the fold so fast scrollers never see blank stage */
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      for (const el of $$('[data-count]', entry.target)) countUp(el);
      if (entry.target.matches('[data-count]')) countUp(entry.target);
      io.unobserve(entry.target);
    }
  }, { threshold: 0.05, rootMargin: '0px 0px 25% 0px' });

  for (const el of $$('.reveal, .bolt-divider')) io.observe(el);
}

function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = '1';
  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';
  let target = parseFloat(el.dataset.count);
  let decimals = 0;
  if (el.dataset.abbrev) {
    const m = el.dataset.abbrev.match(/^([\d.]+)(\D*)$/);
    target = parseFloat(m[1]);
    decimals = (m[1].split('.')[1] || '').length;
    el.dataset.suffix2 = m[2];
  }
  const sfx = el.dataset.suffix2 || suffix;
  if (REDUCED) { el.textContent = prefix + target.toFixed(decimals) + sfx; return; }
  const t0 = performance.now();
  const step = () => {
    const p = clamp((performance.now() - t0) / 1100, 0, 1);
    const v = target * (1 - Math.pow(1 - p, 3));
    el.textContent = prefix + (decimals ? v.toFixed(decimals) : fmt(v)) + sfx;
    if (p < 1) requestAnimationFrame(step);
  };
  step();
}

/* ═════════════════ returning players ═════════════════ */

function paintReturningPlayer() {
  const best = store.get('bestOutlasted');
  const num = store.get('playerNum');

  const welcome = $('#welcomeBack');
  if (num && best) {
    welcome.textContent = `Welcome back, Player #${fmt(+num)} — best run: top ${(100 - parseFloat(best)).toFixed(1)}%`;
    welcome.hidden = false;
  }

  const golden = $('#footerGolden');
  if (best && parseFloat(best) > 0) {
    golden.textContent = `You outlasted ${best}% of players up there. Now imagine this for real.`;
    golden.hidden = false;
  }
}


/* ───────────────── playtest mode (?pt=COHORT) ─────────────────
   Local-only telemetry for structured playtests. Activates ONLY when
   the URL has ?pt=..., e.g. /player-1001/?pt=A. Nothing leaves the
   device — the tester copies their log into a form at the end.
   Without the flag this whole block is a no-op, so the public page
   still makes 0 external requests and shows no extra UI. */

const PT = (() => {
  const cohort = new URLSearchParams(location.search).get('pt');
  if (!cohort) return { on: false, log() {} };

  let pid = store.get('ptid');
  if (!pid) { pid = Math.random().toString(36).slice(2, 8); store.set('ptid', pid); }

  const KEY = 'p1001.ptlog';
  let events;
  try { events = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { events = []; }
  const t0 = performance.now();

  const chip = document.createElement('div');
  chip.innerHTML = `
    <span style="font-weight:800;letter-spacing:.08em">PLAYTEST ${cohort}</span>
    <span data-pt-count style="opacity:.85"></span>
    <button type="button" data-pt-copy>COPY LOG</button>
    <button type="button" data-pt-save>SAVE</button>
    <button type="button" data-pt-reset title="clear this device's log">RESET</button>`;
  chip.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;display:flex;gap:8px;align-items:center;' +
    'background:#071B3D;color:#fff;border:2px solid #0A2757;border-radius:10px;padding:8px 10px;' +
    'font:700 11px ui-monospace,Menlo,monospace;box-shadow:0 4px 0 rgba(0,0,0,.35)';
  for (const btn of chip.querySelectorAll('button')) {
    btn.style.cssText = 'font:inherit;border:2px solid #FFC61A;background:#FFC61A;color:#0A2757;' +
      'border-radius:6px;padding:2px 8px;cursor:pointer';
  }
  document.body.appendChild(chip);
  const countEl = chip.querySelector('[data-pt-count]');

  const payload = () => JSON.stringify({ v: 1, cohort, pid, ua: navigator.userAgent.slice(0, 60), events });
  const paint = () => { countEl.textContent = `· ${events.length} events`; };

  function log(type, data = {}) {
    events.push({ t: Math.round(performance.now() - t0), type, ...data });
    try { localStorage.setItem(KEY, JSON.stringify(events)); } catch { /* private mode: log lives in memory only */ }
    paint();
  }

  chip.querySelector('[data-pt-copy]').addEventListener('click', async e => {
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(payload()); btn.textContent = 'COPIED ✓'; }
    catch { window.prompt('Copy your playtest log:', payload()); btn.textContent = 'COPY LOG'; }
    setTimeout(() => { btn.textContent = 'COPY LOG'; }, 1600);
  });
  chip.querySelector('[data-pt-save]').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([payload()], { type: 'application/json' }));
    a.download = `p1001-playtest-${cohort}-${pid}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  chip.querySelector('[data-pt-reset]').addEventListener('click', () => {
    events.length = 0;
    try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
    paint();
  });

  log('session_start', {
    cohort, pid,
    mobile: matchMedia('(pointer: coarse)').matches,
    reduced: REDUCED,
    w: innerWidth, h: innerHeight,
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) log('tab_hidden'); });
  paint();
  return { on: true, log };
})();

/* ═════════════════ boot ═════════════════ */

Hold.init();
Vote.init();
Pano.init();
initReveals();
paintReturningPlayer();
