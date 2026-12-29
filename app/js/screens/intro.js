// Kurze, leicht verständliche Erklärung vor jedem Spiel (visuell + vorgelesen)
import { register, go, onAct, anchorHTML } from '../ui.js';
import { ICON, gameIcon, shape } from '../icons.js';
import { gameName, lv, focusSide } from '../state.js';
import { pick } from '../games/common.js';
import { say } from '../audio.js';

const NAMES = { sun8: 'Sonnen', star: 'Sterne', circle: 'Kreise', triangle: 'Dreiecke', heart: 'Herzen' };
const NAME_1 = { sun8: 'diese Sonne', star: 'diesen Stern', circle: 'diesen Kreis', triangle: 'dieses Dreieck', heart: 'dieses Herz' };

// Ziel für Spiele mit wechselndem Zielsymbol schon hier festlegen, damit Erklärung und Spiel passen
export function chooseTarget(game, level) {
  if (game === 'finden') return level >= 3 ? pick(['sun8', 'star']) : 'sun8';
  if (game === 'nur') return level >= 3 ? pick(['star', 'circle', 'triangle', 'heart']) : 'star';
  return null;
}

const okBadge = (size = 42) => `<span style="width:${size}px;height:${size}px;border-radius:999px;background:var(--green);color:var(--on-blue);display:inline-flex;align-items:center;justify-content:center;border:3px solid var(--surface);flex:none">${ICON.check(Math.round(size * 0.55), 4)}</span>`;

function sternePic(side) {
  const arrow = side === 'right'
    ? 'M230 22 H70 M88 8 L70 22 L88 36'
    : side === 'none'
      ? 'M90 22 H210 M106 8 L90 22 L106 36 M194 8 L210 22 L194 36'
      : 'M70 22 H230 M212 8 L230 22 L212 36';
  const doneIdx = side === 'right' ? 2 : 0;
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:28px">
    <div style="display:flex;align-items:center;gap:22px">
      ${[0, 1, 2].map(i => i === doneIdx
        ? `<div style="position:relative;width:104px;height:104px;border-radius:999px;background:var(--green-halo);color:var(--green);display:flex;align-items:center;justify-content:center">${shape('star', 78)}<span style="position:absolute;top:-6px;right:-6px">${okBadge(36)}</span></div>`
        : `<div style="width:92px;height:92px;display:flex;align-items:center;justify-content:center;color:var(--ink)">${shape('star', 74)}</div>`
      ).join('')}
    </div>
    <svg width="300" height="44" viewBox="0 0 300 44"><path d="${arrow}" stroke="var(--blue)" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </div>`;
}

function blickSVG(side) {
  if (side === 'right') {
    return `<svg width="320" height="220" viewBox="0 0 320 220">
      <circle cx="52" cy="96" r="32" fill="currentColor"/>
      ${[108, 138, 168].map(x => `<circle cx="${x}" cy="96" r="5" fill="var(--path-dot)"/>`).join('')}
      <circle cx="248" cy="96" r="56" fill="var(--green-halo)" stroke="var(--blue)" stroke-width="6" stroke-dasharray="14 10"/>
      <circle cx="286" cy="54" r="18" fill="var(--green)"/>
      <path d="M278 54 l5 5 l10 -10" fill="none" stroke="var(--on-blue)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M90 182 H186 M170 168 L186 182 L170 196" stroke="var(--blue)" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  if (side === 'none') {
    return `<svg width="320" height="220" viewBox="0 0 320 220">
      <circle cx="72" cy="96" r="56" fill="var(--green-halo)" stroke="var(--blue)" stroke-width="6" stroke-dasharray="14 10"/>
      <circle cx="110" cy="54" r="18" fill="var(--green)"/>
      <path d="M102 54 l5 5 l10 -10" fill="none" stroke="var(--on-blue)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      ${[152, 182, 212].map(x => `<circle cx="${x}" cy="96" r="5" fill="var(--path-dot)"/>`).join('')}
      <circle cx="268" cy="96" r="32" fill="currentColor"/>
      <path d="M110 182 H210 M126 168 L110 182 L126 196 M194 168 L210 182 L194 196" stroke="var(--blue)" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg width="320" height="220" viewBox="0 0 320 220">
    <circle cx="72" cy="96" r="56" fill="var(--green-halo)" stroke="var(--blue)" stroke-width="6" stroke-dasharray="14 10"/>
    <circle cx="110" cy="54" r="18" fill="var(--green)"/>
    <path d="M102 54 l5 5 l10 -10" fill="none" stroke="var(--on-blue)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${[152, 182, 212].map(x => `<circle cx="${x}" cy="96" r="5" fill="var(--path-dot)"/>`).join('')}
    <circle cx="268" cy="96" r="32" fill="currentColor"/>
    <path d="M230 182 H134 M150 168 L134 182 L150 196" stroke="var(--blue)" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function content(game, level, target) {
  const side = focusSide();
  const card = inner => `<div style="width:380px;height:380px;border-radius:48px;background:var(--surface);border:3px solid var(--line);display:flex;align-items:center;justify-content:center;flex:none;position:relative;color:var(--ink)">${inner}</div>`;
  switch (game) {
    case 'sterne': return {
      pic: card(sternePic(side)),
      text: [
        'Tippe jeden Stern an.',
        side === 'right' ? 'Beginne rechts und suche nach links.' : side === 'none' ? 'Schau in Ruhe über das ganze Bild.' : 'Beginne links und suche nach rechts.'
      ]
    };
    case 'blick': return {
      pic: card(blickSVG(side)),
      text: [
        'Folge dem Punkt mit den Augen.',
        side === 'right' ? 'Sobald er rechts im Ring ist, tippe ihn an.' : side === 'none' ? 'Sobald er im Ring ist, tippe ihn an.' : 'Sobald er links im Ring ist, tippe ihn an.'
      ]
    };
    case 'finden': return {
      pic: card(`<div style="display:flex;flex-direction:column;align-items:center;gap:26px">
        <div style="position:relative;width:176px;height:176px;border-radius:999px;background:var(--green-halo);display:flex;align-items:center;justify-content:center;color:var(--ink)">
          ${shape(target, 132)}
          <span style="position:absolute;top:2px;right:2px">${okBadge(46)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:28px;opacity:.4">
          ${(target === 'star' ? ['starO', 'diamond'] : ['sun4', 'square']).map(k => shape(k, 62)).join('')}
        </div>
      </div>`),
      text: [
        `Tippe nur die ${NAMES[target]} an.`,
        'Lass alle anderen Zeichen einfach stehen.'
      ]
    };
    case 'paare': return {
      pic: card(`<div style="position:relative;display:flex;gap:24px;align-items:center">
        ${[0, 1].map(() => `<div class="card matched" style="position:static;width:132px;height:176px">${shape('heart', 76)}</div>`).join('')}
        <span style="position:absolute;left:50%;top:-18px;transform:translateX(-50%)">${okBadge(48)}</span>
      </div>`),
      text: [
        'Decke zwei Karten auf.',
        'Gleiche Bilder gehören zusammen und bleiben offen.'
      ]
    };
    case 'folge': return {
      pic: card(`<div style="display:grid;grid-template-columns:124px 124px;gap:24px">
        ${[['#1B4FA8', 'circle', '#fff', '1'], ['#1E7A45', 'triangle', '#fff', '2'], ['#E9B21C', 'square', '#1F2430', ''], ['#6B3FA0', 'diamond', '#fff', '']].map((c, i) =>
          `<div class="pad ${i === 1 ? 'lit' : ''}" style="position:relative;width:124px;height:124px;background:${c[0]};color:${c[2]};${i === 1 ? `box-shadow:0 0 0 8px ${c[0]},0 0 36px 10px rgba(255,236,180,.9)` : ''}">
            ${shape(c[1], 50)}
            ${c[3] ? `<span style="position:absolute;top:-14px;right:-14px;width:40px;height:40px;border-radius:999px;background:var(--ink);color:var(--surface);border:3px solid var(--surface);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700">${c[3]}</span>` : ''}
          </div>`).join('')}
      </div>`),
      text: [
        'Erst schauen, dann nachtippen.',
        'Tippe die Felder in der gleichen Reihenfolge an.'
      ]
    };
    case 'nur': return {
      pic: card(`<div style="display:flex;flex-direction:column;align-items:center;gap:28px">
        <div class="target-box" style="position:static;width:210px;height:112px">${shape(target, 74)}</div>
        <div style="display:flex;align-items:center;gap:34px">
          <div style="position:relative;width:128px;height:128px;border-radius:999px;background:var(--green-halo);display:flex;align-items:center;justify-content:center;color:var(--ink)">
            ${shape(target, 90)}
            <span style="position:absolute;top:-4px;right:-4px">${okBadge(40)}</span>
          </div>
          <div style="opacity:.32">${shape(target === 'circle' ? 'square' : 'circle', 72)}</div>
        </div>
      </div>`),
      text: [
        `Tippe nur auf ${NAME_1[target]}.`,
        'Bei allen anderen Zeichen einfach warten.',
        ...(lv('nur', 'switchEvery', level) ? ['Wechselt das Bild oben, gilt ab dann das neue.'] : [])
      ]
    };
  }
}

register('intro', (el, { game, level, target }) => {
  const c = content(game, level, target);
  el.innerHTML = `
    ${anchorHTML()}
    <div class="content" style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:56px 64px">
      <div style="display:flex;align-items:center;gap:28px;align-self:flex-start;margin-left:24px;color:var(--ink)">
        ${gameIcon(game, 64)}<div style="font-size:44px;font-weight:700">${gameName(game)}</div>
      </div>
      <div style="display:flex;align-items:center;gap:60px;align-self:flex-start;margin-left:24px">
        ${c.pic}
        <div style="display:flex;flex-direction:column;gap:20px;max-width:560px">
          ${c.text.map((t, i) => `<div style="font-size:${i === 0 ? 48 : 34}px;font-weight:700;line-height:1.22;color:${i === 0 ? 'var(--ink)' : 'var(--ink-2)'}">${t}</div>`).join('')}
          <button class="btn btn-secondary" style="align-self:flex-start;margin-top:8px;height:68px;padding:0 26px;border-radius:34px;font-size:26px;gap:14px" data-act="speak" aria-label="Vorlesen">${ICON.speaker(34)}<span>Vorlesen</span></button>
        </div>
      </div>
      <div style="display:flex;gap:48px;align-items:center">
        <button class="btn btn-secondary btn-pill" style="width:280px" data-act="home" aria-label="Start">${ICON.home(44)}<span>Start</span></button>
        <button class="btn btn-primary btn-pill" style="width:340px" data-act="go">${ICON.play(40)}<span>Los</span></button>
      </div>
    </div>`;
  const read = () => say(c.text.join(' '));
  const t = setTimeout(read, 400);
  const stopVoice = () => { if (window.speechSynthesis) window.speechSynthesis.cancel(); };
  const off = onAct(el, {
    speak: read,
    home: () => { stopVoice(); go('start'); },
    go: () => { stopVoice(); go('game', { game, level, target }); }
  });
  return () => { off(); clearTimeout(t); stopVoice(); };
});
