/* Generative background music. No audio files: every note is drawn live from
   random seeds, so the piece is never the same twice. Off until the visitor
   presses the button (browsers block autoplay with sound anyway). */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.music-btn{position:fixed;right:max(2vw,14px);bottom:max(2vw,14px);z-index:20;display:flex;align-items:center;gap:8px;' +
    'font:500 14px/1 "Schibsted Grotesk",system-ui,sans-serif;color:var(--ink,#ece6dc);background:rgba(18,29,32,.9);' +
    'border:1px solid var(--line,#26343a);border-radius:999px;padding:10px 16px 10px 12px;cursor:pointer;backdrop-filter:blur(8px)}' +
    '.music-btn:hover{border-color:var(--red,#ff5b3a)}' +
    '.music-btn .bars{display:flex;align-items:flex-end;gap:2px;height:14px}' +
    '.music-btn .bars i{display:block;width:3px;height:4px;background:var(--red,#ff5b3a);border-radius:1px}' +
    '.music-btn[aria-pressed="true"] .bars i{animation:mb 1.1s ease-in-out infinite}' +
    '.music-btn[aria-pressed="true"] .bars i:nth-child(2){animation-delay:-.4s}' +
    '.music-btn[aria-pressed="true"] .bars i:nth-child(3){animation-delay:-.8s}' +
    '@keyframes mb{0%,100%{height:4px}50%{height:14px}}' +
    '@media(prefers-reduced-motion:reduce){.music-btn[aria-pressed="true"] .bars i{animation:none;height:10px}}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'music-btn';
  btn.setAttribute('aria-pressed', 'false');
  btn.title = 'Generative music: notes drawn from random seeds, never the same piece twice.';
  btn.innerHTML = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="lbl">Play music</span>';
  document.body.appendChild(btn);
  var lbl = btn.querySelector('.lbl');

  var ctx, master, wet, timer, playing = false, nextChord = 0, chordIdx = 0, nextNote = 0;
  var CHORD_LEN = 8;
  // Am7, Fmaj7, Cmaj7, G6 (MIDI notes)
  var CHORDS = [[45, 57, 60, 64, 67], [41, 57, 60, 64, 65], [48, 55, 59, 64, 67], [43, 55, 59, 62, 64]];
  var SCALE = [69, 72, 74, 76, 79, 81, 84, 86, 88]; // A minor pentatonic, upper octaves

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function impulse(sec) {
    var len = ctx.sampleRate * sec, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  function setup() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(comp);
    var rev = ctx.createConvolver();
    rev.buffer = impulse(4);
    wet = ctx.createGain();
    wet.gain.value = 0.5;
    wet.connect(rev);
    rev.connect(master);
    return true;
  }

  function voice(freq, t, dur, type, peak, attack, cutoff, pan) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = (Math.random() - 0.5) * 14;
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    f.connect(g);
    var out = g;
    if (ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = pan || 0;
      g.connect(p);
      out = p;
    }
    out.connect(master);
    out.connect(wet);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  function chord(t) {
    var notes = CHORDS[chordIdx % CHORDS.length];
    chordIdx++;
    voice(hz(notes[0] - 12), t, CHORD_LEN + 2, 'sine', 0.09, 2, 400, 0);
    for (var i = 1; i < notes.length; i++) {
      voice(hz(notes[i]), t + i * 0.12, CHORD_LEN + 3, 'triangle', 0.028, 2.5, 1100, (i % 2 ? -0.35 : 0.35));
      voice(hz(notes[i]), t + i * 0.12, CHORD_LEN + 3, 'sawtooth', 0.006, 3, 700, (i % 2 ? 0.25 : -0.25));
    }
  }

  function seedNote(t) {
    // A falling seed: random pitch, random place in the stereo field
    var m = SCALE[Math.floor(Math.random() * SCALE.length)];
    voice(hz(m), t, 2.4, 'sine', 0.05, 0.01, 3000, Math.random() * 1.4 - 0.7);
    if (Math.random() < 0.3) voice(hz(m + 12), t + 0.002, 1.2, 'sine', 0.012, 0.01, 4000, 0);
  }

  function schedule() {
    var ahead = ctx.currentTime + 1.2;
    while (nextChord < ahead) { chord(nextChord); nextChord += CHORD_LEN; }
    while (nextNote < ahead) {
      if (Math.random() < 0.55) seedNote(nextNote);
      nextNote += [0.5, 0.75, 1, 1.5][Math.floor(Math.random() * 4)];
    }
  }

  function start() {
    if (!ctx && !setup()) { lbl.textContent = 'Audio not supported'; return; }
    ctx.resume();
    var now = ctx.currentTime;
    nextChord = now + 0.05;
    nextNote = now + 1.5;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0.9, now + 2);
    schedule();
    timer = setInterval(schedule, 250);
    playing = true;
    btn.setAttribute('aria-pressed', 'true');
    lbl.textContent = 'Pause music';
  }

  function stop() {
    clearInterval(timer);
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 1.2);
    setTimeout(function () { if (!playing) ctx.suspend(); }, 1400);
    playing = false;
    btn.setAttribute('aria-pressed', 'false');
    lbl.textContent = 'Play music';
  }

  btn.addEventListener('click', function () { playing ? stop() : start(); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (playing) ctx.resume();
  });
})();
