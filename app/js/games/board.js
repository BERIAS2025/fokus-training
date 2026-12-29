// Ablauf für Such-Spiele mit Brettern (Sterne suchen, Finden und zählen):
// Brett aufbauen, alle Ziele finden, nächstes Brett. Nicht gefundene Ziele zählen als verpasst.
import { hitSound } from '../audio.js';
import { focusSide } from '../state.js';
import { bounds, tap } from './common.js';

function sideOrder(items) {
  const side = focusSide();
  const mid = bounds().mid;
  if (side === 'right') return [...items].sort((a, b) => b.x - a.x);
  if (side === 'none') return [...items].sort((a, b) => Math.hypot(a.x - mid, a.y - 400) - Math.hypot(b.x - mid, b.y - 400));
  return [...items].sort((a, b) => a.x - b.x);
}

export function boardCycle(R, opts) {
  let board = null;   // { entries, timer, fades, born, extras }
  let lastHit = 0;
  let ending = false;
  let boardsDone = 0;
  const maxBoards = R.cap('maxBoards');

  function clear() {
    if (!board) return;
    R.cancel(board.timer);
    (board.fades || []).forEach(t => R.cancel(t));
    board.entries.forEach(e => e.el.remove());
    board.extras.forEach(x => x.remove());
    board = null;
  }

  function next() {
    clear();
    if (R.timeUp || (maxBoards && boardsDone >= maxBoards)) return R.end();
    const built = opts.build();
    board = { entries: [], timer: null, fades: [], born: R.t, extras: built.extras || [] };
    board.extras.forEach(x => R.field.appendChild(x));
    // Einblend-Reihenfolge passend zur Fokus-Seite (links, rechts oder Mitte)
    const sorted = sideOrder(built.items);
    const step = Math.min(70, 1200 / Math.max(1, sorted.length));
    sorted.forEach((it, i) => {
      it.el.style.opacity = '0';
      it.el.dataset.t = it.target ? '1' : '0';
      R.field.appendChild(it.el);
      const entry = { ...it, tg: null };
      board.entries.push(entry);
      const task = R.after(i * step, () => {
        it.el.style.transition = 'opacity .35s ease, background .3s, color .3s';
        it.el.style.opacity = '1';
        if (it.target) entry.tg = R.present(it.x, it.y);
      });
      board.fades.push(task);
      tap(it.el, () => onTap(entry));
    });
    lastHit = R.t;
    board.timer = R.after(opts.boardSeconds() * 1000 * R.slow, expire);
    if (opts.onBoard) opts.onBoard(board);
  }

  function onTap(entry) {
    if (!entry.target) {
      if (opts.onDistractor) opts.onDistractor(entry);
      R.falseTap(entry.x, entry.y);
      return;
    }
    if (!entry.tg) return;
    if (entry.tg.done) { R.repeat(); return; }
    R.hit(entry.tg, R.t - Math.max(entry.tg.shownAt, lastHit));
    lastHit = R.t;
    hitSound();
    entry.el.classList.remove('hint');
    entry.el.style.background = '';
    entry.el.classList.add('found');
    if (opts.onHit) opts.onHit(entry, board);
    if (remaining().length === 0) {
      boardsDone++;
      R.cancel(board.timer);
      board.timer = R.after(900, next);
    }
  }

  const remaining = () => board ? board.entries.filter(e => e.target && (!e.tg || !e.tg.done)) : [];

  function expire() {
    remaining().forEach(e => { if (e.tg) R.miss(e.tg); });
    boardsDone++;
    next();
  }

  return {
    start: next,
    hint() {
      const r = sideOrder(remaining().filter(e => e.tg))[0];
      if (r) r.el.classList.add('hint');
    },
    unhint() {},
    onTimeUp() {
      if (ending || !board) return R.end();
      ending = true;
      // Frisches Brett nicht werten, sonst Brett noch zu Ende spielen lassen
      if (R.t - board.born < 6000) {
        remaining().forEach(e => { if (e.tg) R.drop(e.tg); else e.dropped = true; });
        board.entries.forEach(e => { if (!e.tg && e.target) e.dropped = true; });
        R.end();
      } else {
        R.cancel(board.timer);
        board.timer = R.after(20000, expire);
      }
    },
    finish() {
      // Bei "Ende" zählen offene Ziele nicht als verpasst
      remaining().forEach(e => { if (e.tg) R.drop(e.tg); });
      clear();
    }
  };
}
