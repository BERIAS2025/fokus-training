// Spiel 2: Blick folgen (Augenfolgebewegung)
// Ein Ball wandert in den Ring auf der Zielseite (links, rechts oder im Wechsel). Dort tippt man ihn an.
import { shape } from '../icons.js';
import { focusSide } from '../state.js';
import { rnd, bounds, blocked, tap } from './common.js';
import { hitSound } from '../audio.js';

export default function blick(R) {
  let trial = null;
  let endAfter = false;
  let lastStartY = null;
  let trialNum = 0;
  const maxTrials = R.cap('maxTrials');

  function newTrial() {
    if (trial) trial.els.forEach(e => e.remove());
    if (R.timeUp || endAfter || (maxTrials && trialNum >= maxTrials)) return R.end();
    const b = bounds();
    const side = focusSide();
    const toLeft = side === 'left' ? true : side === 'right' ? false : (trialNum % 2 === 0);
    trialNum++;

    const amp = R.p('amplitude'), waves = R.p('waves'), size = R.p('ball');
    const ringSize = size * 0.875 + 67;
    const x0 = toLeft ? (b.x1 - 30 - size / 2) : (b.x0 + 30 + size / 2);
    const x1 = toLeft ? (b.x0 + 80) : (b.x1 - 80);
    const dir = toLeft ? -1 : 1;
    const span = Math.abs(x1 - x0);

    const minY = Math.max(170 + amp, 190 + Math.max(size / 2 + 16, ringSize / 2));
    const maxY = Math.min(690 - amp, 760 - Math.max(size / 2 + 16, ringSize / 2));
    const lo = Math.min(minY, maxY), hi = Math.max(minY, maxY);

    let ys, ye, phase, yAt;
    for (let tries = 0; tries < 40; tries++) {
      ys = rnd(lo, hi);
      if (lastStartY != null && Math.abs(ys - lastStartY) < 80 && hi - lo > 160 && tries < 20) continue;
      ye = R.p('diagonal') ? rnd(lo, hi) : ys;
      phase = Math.random() < 0.5 ? 1 : -1;
      yAt = x => {
        const f = Math.abs(x - x0) / span;
        return ys + (ye - ys) * f + phase * amp * Math.sin(Math.PI * waves * f);
      };
      // Sicherstellen, dass Start, Zielring und Pfad den Pause-Knopf freihalten
      const clearR = Math.max(size / 2 + 16, ringSize / 2);
      const hitsPause = blocked(x0, yAt(x0), size / 2 + 16) || blocked(x1, yAt(x1), clearR) ||
        [0.15, 0.3, 0.7, 0.85].some(f => blocked(x0 + dir * span * f, yAt(x0 + dir * span * f), size / 2 + 16));
      if (!hitsPause) break;
    }
    lastStartY = ys;

    const els = [];
    // Pfadpunkte: hinter dem Ball kräftig, vor dem Ball nur auf leichten Stufen
    const dots = [];
    for (let dist = 40; dist < span - size * 0.6; dist += 34) {
      const x = x0 + dir * dist;
      const d = document.createElement('div');
      d.className = 'dot';
      const ahead = R.p('showPath');
      d.style.cssText = `left:${x - 4}px;top:${yAt(x) - 4}px;width:8px;height:8px;opacity:${ahead ? 0.55 : 0}`;
      R.field.appendChild(d); els.push(d); dots.push({ x, d });
    }
    const ring = document.createElement('div');
    ring.className = 'ring-goal';
    const rHalo = R.helpHalo(x1);
    ring.style.cssText = `left:${x1 - ringSize / 2}px;top:${yAt(x1) - ringSize / 2}px;width:${ringSize}px;height:${ringSize}px;${rHalo !== 'transparent' ? `background:${rHalo};` : ''}`;
    ring.innerHTML = shape('ring', ringSize);
    R.field.appendChild(ring); els.push(ring);

    const halo = document.createElement('div');
    halo.className = 'ball-halo';
    const hs = size + 32;
    halo.style.cssText = `left:0;top:0;width:${hs}px;height:${hs}px`;
    const ball = document.createElement('div');
    ball.className = 'ball';
    ball.style.cssText = `left:0;top:0;width:${size}px;height:${size}px`;
    R.field.appendChild(halo); R.field.appendChild(ball); els.push(halo, ball);

    trial = { els, x: x0, y: yAt(x0), arrived: false, tg: null, timer: null, ring, ball, done: false };
    const place = () => {
      halo.style.transform = `translate(${trial.x - hs / 2}px, ${trial.y - hs / 2}px)`;
      ball.style.transform = `translate(${trial.x - size / 2}px, ${trial.y - size / 2}px)`;
    };
    place();
    trial.move = dt => {
      if (trial.arrived) return;
      const step = R.p('speed') / R.slow * dt / 1000;
      trial.x = toLeft ? Math.max(x1, trial.x - step) : Math.min(x1, trial.x + step);
      trial.y = yAt(trial.x);
      dots.forEach(o => {
        const passed = toLeft ? (o.x > trial.x + size * 0.6) : (o.x < trial.x - size * 0.6);
        if (passed && !o.passed) { o.passed = true; o.d.style.cssText += ';width:12px;height:12px;opacity:1;margin:-2px 0 0 -2px'; }
      });
      place();
      if (toLeft ? trial.x <= x1 : trial.x >= x1) arrive();
    };

    const onTap = () => {
      if (trial.done) return;
      // Auch kurz vor dem Stillstand im Zielring annehmen (reaktionsfreundlicher)
      const inRing = trial.arrived || Math.abs(trial.x - x1) <= ringSize * 0.45;
      if (!inRing) return;
      if (!trial.arrived) {
        trial.arrived = true;
        trial.x = x1; trial.y = yAt(x1);
        place();
        trial.tg = R.present(trial.x, trial.y);
      }
      trial.done = true;
      R.cancel(trial.timer);
      R.hit(trial.tg, trial.tg ? Math.max(0, R.t - trial.tg.shownAt) : 0);
      hitSound();
      ball.classList.add('found');
      ring.classList.remove('hint');
      ring.style.background = '';
      R.after(900, gap);
    };
    tap(ball, onTap);
    tap(halo, onTap);
    tap(ring, onTap);
  }

  function arrive() {
    if (trial.arrived) return;
    trial.arrived = true;
    trial.tg = R.present(trial.x, trial.y);
    const t = trial;
    R.after(3000, () => { if (!t.done) t.ring.classList.add('hint'); });
    trial.timer = R.after(R.p('tapSeconds') * 1000 * R.slow, () => {
      if (trial.done) return;
      trial.done = true;
      R.miss(trial.tg);
      R.error();
      gap();
    });
  }

  function gap() {
    trial.els.forEach(e => { e.style.transition = 'opacity .4s'; e.style.opacity = '0'; });
    R.after(700, newTrial);
  }

  R.onFrame(dt => { if (trial && !trial.done) trial.move(dt); });

  return {
    start: newTrial,
    hint() { if (trial && trial.arrived && !trial.done) trial.ring.classList.add('hint'); },
    unhint() {},
    onTimeUp() { if (!trial || trial.done) R.end(); else endAfter = true; },
    finish() {
      if (trial && trial.tg && !trial.done) R.drop(trial.tg);
      if (trial) trial.els.forEach(e => e.remove());
    }
  };
}
