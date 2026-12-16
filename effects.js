'use strict';

window.createShowEffects = function createShowEffects(canvas) {
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let audio, output, timer, frame, started, rolling = false, sound = false;

  // Only unlock audio from a user interaction. A muted or unavailable device
  // must never interrupt the draw.
  function unlock() {
    if (!sound) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      if (!output) {
        output = audio.createGain();
        output.connect(audio.destination);
      }
    } catch { output = null; }
  }

  function silence() {
    clearTimeout(timer);
    if (output) {
      output.gain.setTargetAtTime(0, audio.currentTime, 0.01);
      output = null;
    }
  }

  function tone(hz, duration, volume, delay = 0) {
    if (!output || audio.state !== 'running') return;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const t = audio.currentTime + delay;
    oscillator.frequency.value = hz;
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(volume, t + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(envelope).connect(output);
    oscillator.start(t);
    oscillator.stop(t + duration);
  }

  function tick() {
    if (!rolling || !output) return;
    const elapsed = performance.now() - started;
    if (elapsed > 15000) return;
    tone(520 + Math.min(320, elapsed / 12), 0.068, 0.066);
    timer = setTimeout(tick, Math.max(68, 130 - elapsed / 55));
  }

  function clear() {
    cancelAnimationFrame(frame);
    if (!ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function fireworks() {
    if (!ctx || reduced.matches) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(1.6, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    const size = Math.min(w * 0.56, h);
    const colors = ['#ffe29c', '#fffad5', '#ffb42d', '#ff5876', '#6fe4ff'];
    const random = Math.random;
    const sparks = [], ribbons = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const delay = i * 0.55 + (side === 1 ? 0.17 : 0);
        const x = w * (0.5 + side * [0.32, 0.41, 0.27][i]);
        const y = h * [0.29, 0.46, 0.18][i];
        for (let j = 0; j < 72; j++) {
          const angle = j * Math.PI / 36 + random() * 0.04;
          const speed = size * (0.12 + 0.19 * random());
          sparks.push({
            delay, x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            life: 0.85 + random() * 0.75, color: colors[j % 3 || 2 + i]
          });
        }
      }
      for (let i = 0; i < 55; i++) {
        ribbons.push({
          side, delay: random() * 0.55, speed: 0.07 + random() * 0.13,
          lift: 0.75 + random() * 0.65, phase: random() * 6.28, color: colors[i % 5]
        });
      }
    }

    // Compute positions from elapsed time so slow frames cannot prolong the effect.
    const begin = performance.now();
    function draw(now) {
      const t = (now - begin) / 1000;
      if (t >= 3.45 || reduced.matches) return clear();
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sparks) {
        const age = t - s.delay;
        if (age < 0 || age > s.life) continue;
        const tail = Math.max(0, age - 0.105);
        const dist = 1 - Math.exp(-2.3 * age);
        const prev = 1 - Math.exp(-2.3 * tail);
        const gravity = size * 0.088;
        const x = s.x + s.vx * dist, y = s.y + s.vy * dist + gravity * age * age;
        ctx.strokeStyle = ctx.fillStyle = s.color;
        ctx.globalAlpha = (1 - age / s.life) * (0.78 + 0.22 * Math.sin(age * 28 + s.vx));
        ctx.lineWidth = 1.1 + ctx.globalAlpha;
        ctx.beginPath();
        ctx.moveTo(s.x + s.vx * prev, s.y + s.vy * prev + gravity * tail * tail);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillRect(x - 1.3, y - 1.3, 2.6, 2.6);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const r of ribbons) {
        const a = t - r.delay;
        if (a < 0) continue;
        const x = w * (0.5 + r.side * (0.5 - r.speed * a)) + 14 * Math.sin(5 * a + r.phase);
        const y = 0.84 * h + size * a * (0.52 * a - r.lift);
        if (y > h + 10) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a * 6 + r.phase);
        ctx.fillStyle = r.color;
        ctx.globalAlpha = Math.min(1, (3.45 - t) * 2) * (Math.abs(x / w - 0.5) < 0.2 ? 0.26 : 0.93);
        ctx.fillRect(-2.5, -5, 5, 10 * Math.cos(a * 10 + r.phase));
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function cancel() {
    rolling = false;
    silence();
    clear();
  }

  return {
    setSound(enabled) {
      if (sound === enabled) return;
      sound = enabled;
      if (!sound) return silence();
      unlock();
      if (rolling) tick();
    },
    start() {
      cancel();
      rolling = true;
      started = performance.now();
      unlock();
      tick();
    },
    stopReel(index) {
      if (!rolling) return;
      tone([659.25, 783.99, 1046.5][index], 0.32, 0.15);
      if (index === 2) clearTimeout(timer);
    },
    celebrate() {
      rolling = false;
      clearTimeout(timer);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((hz, i) => tone(hz, 0.95, 0.105, 0.09 * i));
      clear();
      fireworks();
    },
    cancel
  };
};
