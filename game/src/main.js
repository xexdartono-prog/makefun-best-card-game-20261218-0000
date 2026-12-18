// Emberfall Duel — turn orchestration, input, animation pacing, screens.
// Rules live in state.js, the Warden in ai.js, drawing in render.js.

import { createGame, startTurn, drawCard, playCreature, castSpell, kindle,
         attackLane, checkEnd, log } from './state.js';
import { wardenStep, wardenIntent } from './ai.js';
import { render, banner, floaterAt, tokenEl, slotEl, portraitEl,
         cardHTML, wardenFace, challengerFace } from './render.js';
import { makeCard } from './state.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';
import { keyAction } from './input.js';
import { seedFromQuery, makeRng } from './rng.js';
import { coverState, winState, lossState } from './shots.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state;
let ui = { selected: null, mode: 'idle', message: '', intent: 'watching…', busy: false };

function draw() {
  ui.intent = state.phase === 'over' ? 'the court is silent' : wardenIntent(state);
  render(state, ui);
}

function setMessage(m) { ui.message = m; draw(); }

// ---- event animation: floaters, flashes, sounds, then a fresh render ----
async function animateEvents(events, { pause = 520 } = {}) {
  for (const ev of events) {
    if (ev.type === 'attack') {
      const el = tokenEl(ev.side, ev.lane);
      if (el) { el.classList.add('attacking'); }
      sfx.hit();
      await wait(300);
    } else if (ev.type === 'damage') {
      const el = tokenEl(ev.side, ev.lane);
      if (el) el.classList.add('hitflash');
      floaterAt(el, `-${ev.amount}`, 'dmg');
      await wait(240);
    } else if (ev.type === 'death') {
      const el = tokenEl(ev.side, ev.lane);
      if (el) el.classList.add('dying');
      floaterAt(el, 'SHATTERED', 'info');
      sfx.death();
      await wait(360);
    } else if (ev.type === 'faceDamage') {
      const el = portraitEl(ev.side);
      el.classList.add('hurt');
      setTimeout(() => el.classList.remove('hurt'), 450);
      floaterAt(el, `-${ev.amount} LIFE`, 'dmg');
      sfx.faceHit();
      await wait(300);
    } else if (ev.type === 'heal') {
      floaterAt(portraitEl(ev.side), `+${ev.amount} LIFE`, 'heal');
      sfx.heal();
      await wait(260);
    } else if (ev.type === 'healCreature') {
      floaterAt(tokenEl(ev.side, ev.lane), `+${ev.amount}`, 'heal');
      sfx.heal();
      await wait(260);
    } else if (ev.type === 'play') {
      sfx.play();
      draw();
      floaterAt(tokenEl(ev.side, ev.lane), ev.name, 'info');
      await wait(pause);
    } else if (ev.type === 'spell') {
      sfx.spell();
      banner(ev.name.toUpperCase());
      await wait(620);
    } else if (ev.type === 'kindle') {
      sfx.kindle();
      floaterAt(portraitEl(ev.side), '+1 EMBER', 'info');
      await wait(300);
    }
  }
  draw();
}

// ---- player actions ----
function selectedCard() {
  return ui.selected !== null ? state.you.hand[ui.selected] : null;
}

function pickCard(index) {
  if (state.phase !== 'play' || ui.busy) return;
  const card = state.you.hand[index];
  if (!card) return;
  initAudio();
  if (ui.mode === 'kindle') { doKindle(index); return; }
  if (ui.selected === index) { ui.selected = null; ui.mode = 'idle'; setMessage(''); return; }
  ui.selected = index;
  sfx.select();
  if (state.you.energy < card.cost) {
    ui.mode = 'idle';
    setMessage(`${card.name} costs ${card.cost} ember — you have ${state.you.energy}. Kindle a card (K) or end the turn.`);
    return;
  }
  if (card.kind === 'creature') {
    ui.mode = 'place';
    setMessage(`${card.name} selected — choose a lane (Q / W / E).`);
  } else if (card.target === 'foe') {
    ui.mode = 'targetFoe';
    setMessage(`${card.name}: choose a foe, or the Warden itself.`);
  } else if (card.target === 'ally') {
    ui.mode = 'targetAlly';
    setMessage(`${card.name}: choose an ally, or yourself.`);
  } else {
    ui.mode = 'castNow';
    setMessage(`${card.name}: click it again or press Enter to cast.`);
  }
}

async function afterPlayerAction(events) {
  ui.selected = null; ui.mode = 'idle';
  draw();
  await animateEvents(events);
  if (checkEnd(state)) return endGame();
  draw();
}

async function chooseLane(side, lane) {
  if (state.phase !== 'play' || ui.busy) return;
  const card = selectedCard();
  if (!card) return;
  initAudio();
  let events = null;
  if (ui.mode === 'place' && side === 'you') events = playCreature(state, 'you', ui.selected, lane);
  else if (ui.mode === 'targetFoe' && side === 'foe') events = castSpell(state, 'you', ui.selected, { lane });
  else if (ui.mode === 'targetAlly' && side === 'you') events = castSpell(state, 'you', ui.selected, { lane });
  if (!events) { sfx.deny(); setMessage('That lane will not take it — pick a glowing target.'); return; }
  ui.busy = true;
  await afterPlayerAction(events);
  ui.busy = false;
  if (state.phase === 'play') setMessage('Play another card, kindle (K), or end your turn (Enter).');
}

async function chooseFace(side) {
  if (state.phase !== 'play' || ui.busy || !selectedCard()) return;
  let events = null;
  if (ui.mode === 'targetFoe' && side === 'foe') events = castSpell(state, 'you', ui.selected, { face: true });
  else if (ui.mode === 'targetAlly' && side === 'you') events = castSpell(state, 'you', ui.selected, { face: true });
  if (!events) { sfx.deny(); return; }
  ui.busy = true;
  await afterPlayerAction(events);
  ui.busy = false;
  if (state.phase === 'play') setMessage('Play another card, kindle (K), or end your turn (Enter).');
}

async function castSelectedNow() {
  const card = selectedCard();
  if (!card || ui.mode !== 'castNow') return;
  const events = castSpell(state, 'you', ui.selected, null);
  if (!events) { sfx.deny(); return; }
  ui.busy = true;
  await afterPlayerAction(events);
  ui.busy = false;
  if (state.phase === 'play') setMessage('Play another card, kindle (K), or end your turn (Enter).');
}

async function doKindle(index) {
  const events = kindle(state, 'you', index);
  if (!events) { sfx.deny(); return; }
  ui.selected = null; ui.mode = 'idle'; ui.busy = true;
  draw();
  await animateEvents(events);
  ui.busy = false;
  setMessage('+1 ember from the ashes. Spend it well.');
}

function toggleKindle() {
  if (state.phase !== 'play' || ui.busy || state.you.kindled) return;
  initAudio();
  if (ui.mode === 'kindle') { ui.mode = 'idle'; setMessage(''); return; }
  ui.mode = 'kindle'; ui.selected = null;
  sfx.select();
  setMessage('Kindle: click a hand card to burn it for +1 ember.');
}

// ---- turn flow: your combat, then the Warden plays and strikes ----
async function combatPhase(sideKey) {
  for (let lane = 0; lane < 3; lane++) {
    const events = attackLane(state, sideKey, lane);
    if (events.length) {
      draw();
      await animateEvents(events);
      if (checkEnd(state)) return true;
    }
  }
  return false;
}

async function endTurn() {
  if (state.phase !== 'play' || ui.busy) return;
  initAudio();
  ui.busy = true; ui.selected = null; ui.mode = 'idle';
  state.phase = 'combat';
  setMessage('Your creatures strike!');
  banner('STRIKE!');
  await wait(650);
  if (await combatPhase('you')) return endGame();

  state.phase = 'foeTurn';
  banner('WARDEN’S TURN');
  sfx.turn();
  startTurn(state, 'foe');
  drawCard(state, 'foe');
  setMessage('The Ashen Warden moves…');
  draw();
  await wait(700);
  let guard = 0;
  while (guard++ < 12) {
    const events = wardenStep(state);
    if (!events) break;
    draw();
    await animateEvents(events, { pause: 640 });
    if (checkEnd(state)) return endGame();
    await wait(220);
  }
  if (await combatPhase('foe')) return endGame();

  state.round += 1;
  state.phase = 'play';
  startTurn(state, 'you');
  const drawn = drawCard(state, 'you');
  if (drawn) sfx.draw();
  if (checkEnd(state)) return endGame();
  ui.busy = false;
  banner(`ROUND ${state.round}`);
  setMessage(`Round ${state.round} — ${state.you.maxEnergy} ember. Read the Warden's hand, then strike.`);
}

function endGame() {
  ui.busy = false;
  state.phase = 'over';
  draw();
  const won = state.winner === 'you';
  if (won) sfx.win(); else sfx.lose();
  showEnd(won);
}

function showEnd(won) {
  $('endTitle').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('endTitle').classList.toggle('lose', !won);
  $('endKicker').textContent = won ? 'The Warden crumbles to ash' : 'The court keeps its champion';
  $('endText').textContent = won
    ? `You out-read the Ashen Warden in ${state.round} rounds and leave the court with ${state.you.life} life to spare. The embers bow to you.`
    : `The Warden still stands with ${state.foe.life} life after ${state.round} rounds. Study its face-up hand — every plan it makes can be countered.`;
  $('endStats').innerHTML = [
    [state.round, 'Rounds'], [state.stats.dealt, 'Damage dealt'],
    [state.stats.played, 'Cards played'], [state.stats.kindled, 'Kindled'],
  ].map(([n, cap]) => `<div><div class="num">${n}</div><div class="cap">${cap}</div></div>`).join('');
  $('endScreen').classList.add('open');
}

// ---- game start / screens ----
function newGame(seed = seedFromQuery()) {
  state = createGame(seed);
  state.phase = 'play';
  startTurn(state, 'you');
  ui = { selected: null, mode: 'idle', busy: false, intent: '',
    message: 'Round 1 — 3 ember. Click a card, then a lane. The Warden shows its hand: read it.' };
  log(state, 'The duel begins. Bring the Warden from 22 life to 0.');
  $('titleScreen').classList.remove('open');
  $('endScreen').classList.remove('open');
  $('helpScreen').classList.remove('open');
  draw();
}

function titleState(seed) {
  state = createGame(seed);
  state.phase = 'title';
  startTurn(state, 'you');
  ui = { selected: null, mode: 'idle', busy: true, intent: 'waiting for a challenger', message: '' };
  draw();
  $('titleScreen').classList.add('open');
}

// ---- ember particle backdrop ----
function startEmbers(seed) {
  const canvas = $('embers');
  const ctx = canvas.getContext('2d');
  const rng = makeRng(seed ^ 0x9e3779b9);
  let W, H;
  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 90 }, () => ({
    x: rng(), y: rng(), r: 0.8 + rng() * 2.4, s: 0.008 + rng() * 0.03,
    drift: (rng() - 0.5) * 0.012, hue: 18 + rng() * 34, tw: rng() * Math.PI * 2,
  }));
  const paint = (t) => {
    ctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t / 700 + m.tw));
      ctx.beginPath();
      ctx.fillStyle = `hsla(${m.hue}, 95%, 62%, ${alpha})`;
      ctx.shadowColor = `hsla(${m.hue}, 95%, 55%, .9)`;
      ctx.shadowBlur = 9;
      ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  };
  if (shot) { paint(1200); return; }
  let last = performance.now();
  const frame = (t) => {
    const dt = Math.min(50, t - last); last = t;
    for (const m of motes) {
      m.y -= m.s * dt / 1000;
      m.x += m.drift * dt / 1000 + Math.sin(t / 1600 + m.tw) * 0.00012;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -0.02) m.x = 1.02; if (m.x > 1.02) m.x = -0.02;
    }
    paint(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ---- wiring ----
function wire() {
  $('foeFace').innerHTML = wardenFace();
  $('youFace').innerHTML = challengerFace();
  $('titleFan').innerHTML = ['phoenixHerald', 'waveSerpent', 'elderTreant', 'cometKnight']
    .map((id, i) => cardHTML(makeCard(id), { index: -1, fan: (i - 1.5) * 7 })).join('');

  $('hand').addEventListener('click', (e) => {
    const el = e.target.closest('[data-hand-index]');
    if (!el) return;
    const index = Number(el.dataset.handIndex);
    if (ui.mode === 'castNow' && ui.selected === index) castSelectedNow();
    else pickCard(index);
  });
  $('board').addEventListener('click', (e) => {
    const el = e.target.closest('[data-slot]');
    if (!el) return;
    const [side, lane] = el.dataset.slot.split('-');
    chooseLane(side, Number(lane));
  });
  $('foePortrait').addEventListener('click', () => chooseFace('foe'));
  $('youPortrait').addEventListener('click', () => chooseFace('you'));
  $('endTurnBtn').addEventListener('click', endTurn);
  $('kindleBtn').addEventListener('click', toggleKindle);
  $('playBtn').addEventListener('click', () => { initAudio(); sfx.play(); newGame(); banner('ROUND 1'); });
  $('againBtn').addEventListener('click', () => { initAudio(); newGame((Math.random() * 2 ** 31) | 0); banner('ROUND 1'); });
  $('restartBtn').addEventListener('click', () => { initAudio(); newGame((Math.random() * 2 ** 31) | 0); });
  $('helpBtn').addEventListener('click', () => $('helpScreen').classList.add('open'));
  $('howBtn').addEventListener('click', () => $('helpScreen').classList.add('open'));
  $('helpCloseBtn').addEventListener('click', () => $('helpScreen').classList.remove('open'));
  $('muteBtn').addEventListener('click', () => {
    initAudio();
    $('muteBtn').textContent = toggleMute() ? '✕' : '♪';
  });

  addEventListener('keydown', (e) => {
    const action = keyAction(e);
    if (!action) return;
    if (action.type === 'confirm') e.preventDefault();
    initAudio();
    if ($('titleScreen').classList.contains('open')) {
      if (action.type === 'confirm') { newGame(); banner('ROUND 1'); }
      if (action.type === 'help') $('helpScreen').classList.add('open');
      return;
    }
    if ($('helpScreen').classList.contains('open')) {
      if (action.type === 'help' || action.type === 'cancel' || action.type === 'confirm') {
        $('helpScreen').classList.remove('open');
      }
      return;
    }
    if (state.phase === 'over') {
      if (action.type === 'restart' || action.type === 'confirm') newGame((Math.random() * 2 ** 31) | 0);
      return;
    }
    switch (action.type) {
      case 'pick': pickCard(action.index); break;
      case 'lane': {
        const side = ui.mode === 'targetFoe' ? 'foe' : 'you';
        chooseLane(side, action.lane);
        break;
      }
      case 'confirm':
        if (ui.mode === 'castNow') castSelectedNow();
        else if (ui.mode === 'targetFoe') chooseFace('foe');
        else if (ui.mode === 'targetAlly') chooseFace('you');
        else endTurn();
        break;
      case 'kindle': toggleKindle(); break;
      case 'help': $('helpScreen').classList.add('open'); break;
      case 'mute': $('muteBtn').textContent = toggleMute() ? '✕' : '♪'; break;
      case 'restart': newGame((Math.random() * 2 ** 31) | 0); break;
      case 'cancel': ui.selected = null; ui.mode = 'idle'; setMessage(''); break;
    }
  });
}

// ---- boot ----
wire();
const seed = seedFromQuery();
startEmbers(seed);
if (shot) {
  document.body.classList.add('shot');
  if (shot === 'title') titleState(seed);
  else {
    const built = shot === 'win' ? winState(seed) : shot === 'loss' ? lossState(seed) : coverState(seed);
    state = built.state;
    ui = { busy: shot !== 'cover', intent: '', ...built.ui };
    draw();
    if (shot === 'win') showEnd(true);
    if (shot === 'loss') showEnd(false);
  }
} else {
  titleState(seed);
}

// Exposed for headless play-tests; harmless in the browser.
window.__emberfall = { get state() { return state; }, get ui() { return ui; }, newGame, endTurn, pickCard, chooseLane };
