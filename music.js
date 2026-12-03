/* Site-wide background music: an 8-bit jukebox of film, sci-fi, AI and old-game tunes,
   public-domain pieces (composed before 1929) plus original tunes, played live with Web Audio. No audio files.
   On by default (starts on the first tap if the browser holds sound); pausing is remembered across pages. */
(function () {
  /* Songs: "note:duration" with duration in sixteenth notes, R = rest. */
  var SONGS = [
    {
      title: 'Daisy Bell',
      by: 'Harry Dacre, 1892',
      note: 'The first song a computer ever sang (IBM 7094, 1961), and the one HAL 9000 sings while being unplugged in 2001. Listen to the last round.',
      bpm: 150,
      lead: 'G5:12 E5:12 C5:12 G4:12 A4:4 B4:4 C5:4 A4:8 C5:4 G4:24 ' +
            'D5:12 G5:12 E5:12 C5:12 A4:4 B4:4 C5:4 D5:8 E5:4 D5:24 R:12',
      bass: 'C3:4 G3:4 G3:4',
      times: 2,
      dying: true
    },
    {
      title: 'Mars, the Bringer of War',
      by: 'Gustav Holst, 1914',
      note: 'The grandfather of every space-villain march in sci-fi cinema. In 5/4, because the Empire never counts in fours.',
      bpm: 100,
      lead: 'G3:1.3333 G3:1.3333 G3:1.3333 G3:4 G3:4 G3:2 G3:2 G3:4 G3:1.3333 G3:1.3333 G3:1.3333 G3:4 G3:4 G3:2 G3:2 G3:4 G3:1.3333 G3:1.3333 G3:1.3333 G3:4 G3:4 G3:2 G3:2 G3:4 G3:1.3333 G3:1.3333 G3:1.3333 G3:4 G3:4 G3:2 G3:2 G3:4 G#3:1.3333 G#3:1.3333 G#3:1.3333 G#3:4 G#3:4 G#3:2 G#3:2 G#3:4 G#3:1.3333 G#3:1.3333 G#3:1.3333 G#3:4 G#3:4 G#3:2 G#3:2 G#3:4 G3:1.3333 G3:1.3333 G3:1.3333 G3:4 G3:4 G3:2 G3:2 G3:4 G3:1.3333 G3:1.3333 G3:1.3333 G3:4 G3:4 G3:2 G3:2 G3:4 G3:20 R:8',
      bass: 'G2:20 G2:20 G2:20 G2:20 G#2:20 G#2:20 G2:20 G2:20 G2:28',
      times: 1
    },
    {
      title: 'Korobeiniki',
      by: 'Russian folk song, 1860s',
      note: 'Better known as the Tetris theme (Game Boy, 1989). Speeds up every level. Lines cleared: 0. Papers submitted: several.',
      bpm: 150,
      speedup: 1.15,
      lead: 'E5:4 B4:2 C5:2 D5:4 C5:2 B4:2 A4:4 A4:2 C5:2 E5:4 D5:2 C5:2 B4:6 C5:2 D5:4 E5:4 C5:4 A4:4 A4:8 ' +
            'R:2 D5:4 F5:2 A5:4 G5:2 F5:2 E5:6 C5:2 E5:4 D5:2 C5:2 B4:4 B4:2 C5:2 D5:4 E5:4 C5:4 A4:4 A4:8',
      bass: 'E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 E2:2 E3:2 A2:2 A3:2 A2:2 A3:2 A2:2 A3:2 A2:2 A3:2 G#2:2 G#3:2 G#2:2 G#3:2 E2:2 E3:2 E2:2 E3:2 A2:2 A3:2 A2:2 A3:2 A2:2 A3:2 A2:2 A3:2 D2:2 D3:2 D2:2 D3:2 D2:2 D3:2 D2:2 D3:2 C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 C2:2 C3:2 G#2:2 G#3:2 G#2:2 G#3:2 E2:2 E3:2 E2:2 E3:2 A2:2 A3:2 A2:2 A3:2 A2:2 A3:2 A2:2 A3:2',
      times: 3
    },
    {
      title: 'William Tell Overture',
      by: 'Rossini, 1829',
      note: 'Every cartoon chase scene ever made. Also how fast I left the room after my viva.',
      bpm: 152,
      lead: 'G4:1 G4:1 G4:2 G4:1 G4:1 G4:2 G4:1 G4:1 C5:2 D5:2 E5:2 G4:1 G4:1 G4:2 G4:1 G4:1 G4:2 G4:1 G4:1 C5:2 E5:2 D5:2 B4:2 G4:2 G4:1 G4:1 G4:2 G4:1 G4:1 G4:2 G4:1 G4:1 C5:2 D5:2 E5:2 E5:1 E5:1 E5:2 D5:1 D5:1 D5:2 C5:4 G4:4 C5:4 R:4',
      bass: 'C3:2 G2:2',
      times: 2
    },
    {
      title: 'Fascinating',
      by: 'an original tune for Mr Spock',
      note: 'A theremin, a minor key and no unnecessary emotion. Live long and converge.',
      bpm: 84,
      voice: 'theremin',
      lead: 'D4:8 A4:8 G4:4 F4:4 E4:8 F4:4 G4:4 A4:16 R:8 D5:8 C5:4 A4:4 F4:8 G4:8 E4:4 F4:4 D4:24 R:8',
      bass: 'D2:8 A2:8 F2:8 C3:8',
      times: 2
    },
    {
      title: 'In the Hall of the Mountain King',
      by: 'Grieg, 1875',
      note: 'Heard in The Social Network. Gets faster every round, like a learning rate nobody tuned.',
      bpm: 96,
      speedup: 1.3,
      lead: 'B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:4 F4:2 C#4:2 F4:4 E4:2 C4:2 E4:4 ' +
            'B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:2 B4:2 A4:2 F#4:2 D4:2 F#4:2 A4:8',
      bass: 'B2:4 F#2:4',
      times: 4
    },
    {
      title: 'Can-Can',
      by: 'Offenbach, 1858',
      note: 'Cartoon characters have kicked their legs to this for a century. So do I when a model finally beats the baseline.',
      bpm: 150,
      lead: 'C5:4 D5:2 F5:2 E5:2 D5:2 G5:4 G5:4 G5:2 A5:2 E5:2 F5:2 D5:4 D5:4 D5:2 F5:2 E5:2 D5:2 C5:2 C6:2 B5:2 A5:2 G5:2 F5:2 E5:2 D5:2 ' +
            'C5:4 D5:2 F5:2 E5:2 D5:2 G5:4 G5:4 G5:2 A5:2 E5:2 F5:2 D5:4 D5:4 D5:2 G5:2 E5:2 D5:2 C5:8 R:4',
      bass: 'C3:2 G3:2 C3:2 G3:2 G2:2 D3:2 G2:2 D3:2',
      times: 2
    },
    {
      title: 'Bigger on the Inside',
      by: 'an original tune for the Doctor',
      note: 'A galloping bass and a wobbly 1960s oscillator. Like a neural network: bigger on the inside.',
      bpm: 132,
      voice: 'theremin',
      lead: 'E5:12 D5:4 C5:8 A4:8 B4:12 G4:4 A4:16 C5:12 D5:4 E5:8 G5:8 F5:12 E5:4 D5:16 ' +
            'E5:12 D5:4 C5:8 A4:8 B4:12 G4:4 A4:8 E4:8 C5:12 D5:4 E5:8 B4:8 A4:24 R:8',
      bass: 'A2:1 A2:1 C3:2 A2:1 A2:1 E3:2',
      times: 2
    },
    {
      title: 'Ride of the Valkyries',
      by: 'Wagner, 1870',
      note: 'The helicopters in Apocalypse Now. Also the soundtrack of every paper deadline.',
      bpm: 100,
      lead: 'F#4:1 B4:3 F#4:1 B4:2 D5:6 B4:5 B4:1 D5:3 B4:1 D5:2 F#5:6 D5:5 ' +
            'D5:1 F#5:3 D5:1 F#5:2 A5:6 A4:5 A4:1 D5:3 A4:1 D5:2 F#5:12 R:6',
      bass: 'B2:3 B2:3',
      times: 2
    },
    {
      title: 'Insert Coin',
      by: 'an original arcade loop',
      note: 'For the arcade cabinets of the 80s. Game over is just early stopping.',
      bpm: 140,
      lead: 'C5:2 E5:2 G5:2 C6:2 B5:2 G5:2 E5:2 G5:2 A5:2 F5:2 D5:2 F5:2 G5:4 R:4 ' +
            'C5:2 E5:2 G5:2 C6:2 D6:2 C6:2 B5:2 A5:2 G5:2 E5:2 F5:2 D5:2 C5:8',
      bass: 'C3:2 C4:2 C3:2 C4:2 C3:2 C4:2 C3:2 C4:2 F2:2 F3:2 F2:2 F3:2 G2:2 G3:2 G2:2 G3:2',
      times: 3
    }
  ];

  var NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function parse(s) {
    if (!s) return [];
    return s.trim().split(/\s+/).map(function (tok) {
      var p = tok.split(':'), n = p[0], d = +p[1];
      if (n === 'R') return [null, d];
      var m = /^([A-G])(#?)(\d)$/.exec(n);
      return [NAMES[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1), d];
    });
  }
  SONGS.forEach(function (s) { s.l = parse(s.lead); s.b = parse(s.bass); });

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------- UI ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.music{position:fixed;right:max(2vw,14px);bottom:max(2vw,14px);z-index:30;display:flex;flex-direction:column;align-items:flex-end;gap:8px;font:500 14px/1.2 "Schibsted Grotesk",system-ui,sans-serif}' +
    '.music .row{display:flex;gap:6px}' +
    '.music button{display:flex;align-items:center;gap:8px;font:inherit;color:var(--ink,#ece6dc);background:rgba(18,29,32,.92);border:1px solid var(--line,#26343a);border-radius:999px;padding:10px 16px 10px 12px;cursor:pointer;backdrop-filter:blur(8px)}' +
    '.music button:hover{border-color:var(--red,#ff5b3a)}' +
    '.music .skip{padding:10px 12px}' +
    '.music .skip[hidden]{display:none}' +
    '.music .bars{display:flex;align-items:flex-end;gap:2px;height:14px}' +
    '.music .bars i{display:block;width:3px;height:4px;background:var(--red,#ff5b3a);border-radius:1px}' +
    '.music [aria-pressed="true"] .bars i{animation:mb .5s steps(3) infinite}' +
    '.music [aria-pressed="true"] .bars i:nth-child(2){animation-delay:-.2s}' +
    '.music [aria-pressed="true"] .bars i:nth-child(3){animation-delay:-.35s}' +
    '@keyframes mb{0%,100%{height:4px}50%{height:14px}}' +
    '.music .cap{max-width:min(320px,calc(100vw - 28px));background:var(--bg2,#121d20);border:1px solid var(--line,#26343a);border-radius:8px;padding:10px 14px;color:var(--soft,#a39d93);font-size:13px;line-height:1.45;opacity:0;transform:translateY(6px);transition:opacity .4s,transform .4s;pointer-events:none}' +
    '.music .cap.on{opacity:1;transform:none}' +
    '.music .cap b{color:var(--ink,#ece6dc);font-weight:500}' +
    '@media(max-width:560px){.music button{padding:8px 12px 8px 10px;font-size:13px}.music .lbl{max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}' +
    '@media(prefers-reduced-motion:reduce){.music [aria-pressed="true"] .bars i{animation:none;height:10px}}';
  document.head.appendChild(css);

  var box = document.createElement('div');
  box.className = 'music';
  box.innerHTML =
    '<div class="cap" aria-live="polite"></div>' +
    '<div class="row"><button type="button" class="skip" hidden aria-label="Next song" title="Next song">&#9197;</button>' +
    '<button type="button" class="tog" aria-pressed="false" title="An 8-bit jukebox of film, sci-fi, AI and old-game tunes"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="lbl">Play music</span></button></div>';
  document.body.appendChild(box);
  var tog = box.querySelector('.tog'), skip = box.querySelector('.skip'), lbl = box.querySelector('.lbl'), cap = box.querySelector('.cap');
  var capTimer;
  function caption(html, ms) {
    cap.innerHTML = html;
    cap.classList.add('on');
    clearTimeout(capTimer);
    capTimer = setTimeout(function () { cap.classList.remove('on'); }, ms || 6000);
  }

  /* ---------- Audio ---------- */
  var ctx, master, timer, playing = false, blocked = false;
  var song, idx = +(store('musicTrack') || 0) % SONGS.length, round, li, bi, tLead, tBass, step;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function setup() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5000;
    master.connect(lp);
    lp.connect(ctx.destination);
    return true;
  }

  function blip(m, t, dur, type, vol, cents, theremin) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = hz(m);
    if (cents) o.detune.value = cents;
    if (theremin) {
      o.frequency.setValueAtTime(hz(m - 1), t);
      o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.09);
      var lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 5.5;
      lg.gain.value = 28;
      lfo.connect(lg);
      lg.connect(o.detune);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    var len = Math.max(0.05, dur * 0.85);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol, t + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  function loadSong(t) {
    song = SONGS[idx];
    store('musicTrack', String(idx));
    round = 0;
    startRound(t);
    if (blocked) return;
    lbl.textContent = song.title;
    caption('<b>' + song.title + '</b>, ' + song.by + '.<br>' + song.note);
  }

  function startRound(t) {
    step = 60 / (song.bpm * Math.pow(song.speedup || 1, round)) / 4;
    li = 0; bi = 0; tLead = t; tBass = t;
  }

  function schedule() {
    var ahead = ctx.currentTime + 0.4;
    /* HAL's last round: each note slower and lower, like a computer being switched off */
    var dying = song.dying && round === song.times - 1, k = 0;
    while (tLead < ahead && li < song.l.length) {
      k = dying ? li / song.l.length : 0;
      var n = song.l[li++], d = n[1] * step * (1 + 1.6 * k * k);
      if (n[0] !== null) {
        if (song.voice === 'theremin') blip(n[0], tLead, d, 'sine', 0.16, 0, true);
        else blip(n[0], tLead, d, 'square', 0.07, -900 * k * k);
      }
      tLead += d;
    }
    while (song.b.length && tBass < ahead && tBass < tLead - 0.001) {
      k = dying ? li / song.l.length : 0;
      var b = song.b[bi++ % song.b.length], bd = b[1] * step * (1 + 1.6 * k * k);
      if (b[0] !== null) blip(b[0], tBass, bd, 'triangle', 0.16, -900 * k * k);
      tBass += bd;
    }
    if (li >= song.l.length && ctx.currentTime > tLead - 0.4) {
      round++;
      if (round < song.times) startRound(tLead);
      else { idx = (idx + 1) % SONGS.length; loadSong(tLead + 0.8); }
    }
  }

  function start() {
    if (!ctx && !setup()) { lbl.textContent = 'No audio here'; return; }
    ctx.resume();
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.8, now + 0.3);
    loadSong(now + 0.1);
    clearInterval(timer);
    timer = setInterval(schedule, 100);
    schedule();
    playing = true;
    tog.setAttribute('aria-pressed', 'true');
    skip.hidden = false;
    store('music', 'on');
  }

  function stop(remember) {
    clearInterval(timer);
    playing = false;
    if (ctx) {
      var now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 0.3);
      setTimeout(function () { if (!playing) ctx.suspend(); }, 400);
    }
    tog.setAttribute('aria-pressed', 'false');
    skip.hidden = true;
    lbl.textContent = 'Play music';
    if (remember !== false) store('music', 'off');
  }

  tog.addEventListener('click', function () {
    if (blocked) { ctx.resume(); return; }
    playing ? stop() : start();
  });
  skip.addEventListener('click', function () {
    idx = (idx + 1) % SONGS.length;
    stop(false);
    setTimeout(start, 350);
  });
  document.addEventListener('visibilitychange', function () {
    if (!ctx || !playing) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  /* On by default. Browsers hold sound until the visitor's first tap or key press,
     so if it is held, it starts on that first interaction. "Pause" is remembered. */
  if (store('music') !== 'off') {
    start();
    if (ctx && ctx.state !== 'running') {
      blocked = true;
      lbl.textContent = 'Music on, tap anywhere';
      skip.hidden = true;
      cap.classList.remove('on');
      var wake = function () {
        ctx.resume();
        if (ctx.state === 'running') unblock();
      };
      var unblock = function () {
        if (!blocked) return;
        blocked = false;
        ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { removeEventListener(ev, wake, true); });
        if (playing) { skip.hidden = false; lbl.textContent = song.title; caption('<b>' + song.title + '</b>, ' + song.by + '.<br>' + song.note); }
      };
      ctx.resume().then(unblock);
      ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { addEventListener(ev, wake, true); });
    }
  }
})();
