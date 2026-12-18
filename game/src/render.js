// Rendering Emberfall Duel: suit emblems as inline SVG (flame, wave, leaf,
// star — shape as well as colour), parchment hand cards, board tokens with
// big attack/health orbs, portraits with life totals, and the HUD rail.

import { SUITS, LANES } from './config.js';
import { effAtk, synergyBonus } from './state.js';

const $ = (id) => document.getElementById(id);

export function suitIcon(suit, cls = '') {
  const c = SUITS[suit].color;
  const paths = {
    ember: `<path d="M50 4 C58 22 76 32 76 56 A26 26 0 1 1 24 56 C24 42 32 33 39 24 C40 33 45 38 50 39 C45 27 46 15 50 4 Z" fill="${c}"/><path d="M50 44 C55 52 62 56 62 66 A12 12 0 1 1 38 66 C38 57 45 52 50 44 Z" fill="#ffe6b0"/>`,
    tide: `<path d="M8 34 C22 20 36 20 50 34 C64 48 78 48 92 34 L92 48 C78 62 64 62 50 48 C36 34 22 34 8 48 Z" fill="${c}"/><path d="M8 60 C22 46 36 46 50 60 C64 74 78 74 92 60 L92 74 C78 88 64 88 50 74 C36 60 22 60 8 74 Z" fill="${c}" opacity=".65"/><circle cx="74" cy="18" r="8" fill="#dff4ff"/>`,
    thorn: `<path d="M82 14 C46 16 22 40 19 80 C58 78 82 52 82 14 Z" fill="${c}"/><path d="M24 76 C38 56 56 38 78 20" stroke="#eaffea" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 84 C26 72 30 64 34 56" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    star: `<path d="M50 5 L61 38 L96 39 L68 60 L78 94 L50 73 L22 94 L32 60 L4 39 L39 38 Z" fill="${c}"/><circle cx="50" cy="52" r="9" fill="#fff3d6"/>`,
  };
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${paths[suit]}</svg>`;
}

const heartIcon = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 86 C20 62 8 44 8 29 A21 21 0 0 1 50 20 A21 21 0 0 1 92 29 C92 44 80 62 50 86 Z" fill="#ff5d5d"/></svg>`;
const flamePip = (on) => `<svg class="pip" viewBox="0 0 100 100"><path class="${on ? 'on' : 'off'}" d="M50 4 C58 22 76 32 76 56 A26 26 0 1 1 24 56 C24 42 32 33 39 24 C40 33 45 38 50 39 C45 27 46 15 50 4 Z"/></svg>`;

export function wardenFace() {
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 4 C74 10 86 30 84 58 L78 96 L22 96 L16 58 C14 30 26 10 50 4 Z" fill="#3a2c4d"/>
    <path d="M50 16 C66 20 74 34 73 54 C72 72 63 84 50 86 C37 84 28 72 27 54 C26 34 34 20 50 16 Z" fill="#171021"/>
    <circle cx="39" cy="50" r="5" fill="#ffb02e"/><circle cx="61" cy="50" r="5" fill="#ffb02e"/>
    <path d="M38 70 C45 65 55 65 62 70" stroke="#ff7a3c" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M50 4 L58 22 L50 30 L42 22 Z" fill="#ff9a3c"/></svg>`;
}

export function challengerFace() {
  return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="46" fill="#173f3a"/>
    <path d="M50 14 L78 34 L72 74 C64 88 36 88 28 74 L22 34 Z" fill="#c8b18a"/>
    <path d="M50 14 L78 34 L50 44 L22 34 Z" fill="#8a6f45"/>
    <rect x="34" y="50" width="32" height="7" rx="3.5" fill="#241a10"/>
    <path d="M50 44 L50 82" stroke="#8a6f45" stroke-width="5"/>
    <path d="M50 6 C54 14 60 16 60 24 A10 10 0 1 1 40 24 C40 16 46 14 50 6 Z" fill="#ff9a3c"/></svg>`;
}

const KW_LABEL = { swift: 'Swift', drain: 'Drain', guard: 'Guard', blast2: 'Arrival blast', flow: 'Flow' };

export function cardHTML(card, { mini = false, selected = false, affordable = true, index = -1, fan = 0 } = {}) {
  const suit = SUITS[card.suit];
  const stats = card.kind === 'creature'
    ? `<div class="cstats"><div class="stat atk">${card.atk}<small>ATK</small></div><div class="stat hp">${card.curHp ?? card.hp}<small>HP</small></div></div>`
    : `<div class="cstats"><div class="spell-tag">Spell</div></div>`;
  const style = `--suit:${suit.color};--deep:${suit.deep};--glow:${suit.glow};transform:rotate(${fan}deg);animation-delay:${Math.max(0, index) * 60}ms`;
  return `<div class="card${mini ? ' mini' : ''}${selected ? ' selected' : ''}${affordable ? '' : ' unaffordable'}"
      data-hand-index="${index}" style="${style}" title="${card.name} — ${card.text}">
    <div class="cost">${card.cost}</div>
    ${!mini && index >= 0 ? `<div class="keyhint">${index + 1}</div>` : ''}
    <div class="cname">${card.name}</div>
    <div class="art">${suitIcon(card.suit)}<span class="suit-tag">${suit.name}</span></div>
    <div class="ctext">${card.text}</div>
    ${stats}
  </div>`;
}

function tokenHTML(state, sideKey, lane, card) {
  const suit = SUITS[card.suit];
  const syn = synergyBonus(state, sideKey, card);
  const kws = card.kw.map((k) => KW_LABEL[k]).join(' · ');
  const status = card.justPlayed && !card.ready
    ? '<div class="sleep">Gathering strength…</div>'
    : syn ? `<div class="kw"><span class="syn">Suit synergy +1 ATK</span>${kws ? ' · ' + kws : ''}</div>`
    : kws ? `<div class="kw">${kws}</div>` : `<div class="kw">${suit.name}</div>`;
  return `<div class="token ${sideKey === 'foe' ? 'foe-side' : ''}" data-token="${sideKey}-${lane}"
      style="--suit:${suit.color};--deep:${suit.deep};--glow:${suit.glow}">
    ${suitIcon(card.suit, 'emblem')}
    <div class="info"><div class="tname">${card.name}</div>${status}</div>
    <div class="stats">
      <div class="stat atk">${effAtk(state, sideKey, card)}<small>ATK</small></div>
      <div class="stat hp${card.curHp < card.hp ? ' hurt' : ''}">${card.curHp}<small>HP</small></div>
    </div>
  </div>`;
}

function slotHTML(state, sideKey, lane, ui) {
  const card = state[sideKey].board[lane];
  let targetable = false;
  if (ui.mode === 'place' && sideKey === 'you' && !card) targetable = true;
  if (ui.mode === 'targetFoe' && sideKey === 'foe' && card) targetable = true;
  if (ui.mode === 'targetAlly' && sideKey === 'you' && card) targetable = true;
  const keyHint = sideKey === 'you' ? ['Q', 'W', 'E'][lane] : '';
  const inner = card ? tokenHTML(state, sideKey, lane, card)
    : `<div class="empty-hint">${sideKey === 'you' && ui.mode === 'place' ? `<b>${keyHint}</b><br>play here` : 'empty lane'}</div>`;
  return `<div class="slot${card ? ' filled' : ''}${targetable ? ' targetable' : ''}"
    data-slot="${sideKey}-${lane}">${inner}</div>`;
}

// ui: { selected, mode, message, intent, busy }
export function render(state, ui) {
  // Warden hand, face-up and fanned so its plan can be read.
  const foeHand = state.foe.hand;
  $('foeHand').innerHTML = foeHand.map((c, i) =>
    cardHTML(c, { mini: true, index: i, fan: (i - (foeHand.length - 1) / 2) * 3.2 })).join('')
    || '<div class="zone-label" style="width:auto">Warden hand empty</div>';

  $('boardFoe').innerHTML = [0, 1, 2].map((l) => slotHTML(state, 'foe', l, ui)).join('');
  $('boardYou').innerHTML = [0, 1, 2].map((l) => slotHTML(state, 'you', l, ui)).join('');

  const hand = state.you.hand;
  $('hand').innerHTML = hand.map((c, i) => cardHTML(c, {
    index: i,
    selected: ui.selected === i,
    affordable: state.you.energy >= c.cost,
    fan: (i - (hand.length - 1) / 2) * 2.4,
  })).join('');

  $('foeLife').innerHTML = `${heartIcon}${state.foe.life}`;
  $('youLife').innerHTML = `${heartIcon}${state.you.life}`;
  $('foeDeck').textContent = `Deck ${state.foe.deck.length} · Hand ${state.foe.hand.length}`;
  $('youDeck').textContent = `Deck ${state.you.deck.length} · Hand ${state.you.hand.length}`;
  $('intentText').textContent = ui.intent;
  $('roundLabel').textContent = `Round ${state.round}`;
  $('energyNum').textContent = `${state.you.energy}/${state.you.maxEnergy}`;
  $('pips').innerHTML = Array.from({ length: state.you.maxEnergy }, (_, i) => flamePip(i < state.you.energy)).join('');
  $('message').textContent = ui.message || '';
  $('log').innerHTML = state.log.slice(-3).map((l) => `<div>${l}</div>`).join('');

  $('endTurnBtn').disabled = ui.busy || state.phase !== 'play';
  $('endTurnBtn').classList.toggle('pulse', !ui.busy && state.phase === 'play' && !hand.some((c) => state.you.energy >= c.cost));
  const kindleBtn = $('kindleBtn');
  kindleBtn.disabled = ui.busy || state.phase !== 'play' || state.you.kindled || hand.length === 0;
  kindleBtn.classList.toggle('armed', ui.mode === 'kindle');
  kindleBtn.textContent = state.you.kindled ? 'Kindled ✓' : ui.mode === 'kindle' ? 'Pick a card to burn' : 'Kindle +1';
  $('foePortrait').classList.toggle('targetable', ui.mode === 'targetFoe');
  $('youPortrait').classList.toggle('targetable', ui.mode === 'targetAlly');
}

export function banner(text) {
  const el = $('banner');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

export function floaterAt(el, text, cls) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = `floater ${cls}`;
  f.textContent = text;
  f.style.left = `${r.left + r.width / 2}px`;
  f.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1100);
}

export const tokenEl = (side, lane) => document.querySelector(`[data-token="${side}-${lane}"]`);
export const slotEl = (side, lane) => document.querySelector(`[data-slot="${side}-${lane}"]`);
export const portraitEl = (side) => $(side === 'foe' ? 'foePortrait' : 'youPortrait');
export { LANES };
