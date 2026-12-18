// Pure game state and rules for Emberfall Duel. No DOM here: main.js animates
// the events these functions return, and the same rules run in Node tests.
//
// A duel: 3 lanes, each side holds one creature per lane. On your turn you
// spend ember energy on creatures and spells, may Kindle (burn) one hand card
// for +1 energy, then end the turn and your ready creatures strike across
// their lane — the creature opposite, or the duelist behind an empty lane.
// Two creatures sharing a suit (Star is wild) each gain +1 attack: synergy.

import { CARDS, PLAYER_DECK, WARDEN_DECK, START_LIFE, HAND_LIMIT } from './config.js';
import { makeRng, shuffle } from './rng.js';

let uid = 1;
export function makeCard(id) {
  const base = CARDS[id];
  return { uid: uid++, id, ...base, curHp: base.hp ?? null, ready: false, justPlayed: false };
}

function makeSide(deckIds, life, rng) {
  return {
    life, maxLife: life,
    deck: shuffle(deckIds, rng).map(makeCard),
    hand: [], board: [null, null, null],
    energy: 0, maxEnergy: 0, kindled: false, fatigue: 0,
  };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    rng, round: 1, phase: 'title', // title | play | foeTurn | combat | over
    you: makeSide(PLAYER_DECK, START_LIFE.you, rng),
    foe: makeSide(WARDEN_DECK, START_LIFE.foe, rng),
    log: [], stats: { played: 0, dealt: 0, taken: 0, kindled: 0 },
    winner: null,
  };
  for (let i = 0; i < 5; i++) { drawCard(state, 'you'); drawCard(state, 'foe'); }
  return state;
}

export const other = (side) => (side === 'you' ? 'foe' : 'you');

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 30) state.log.shift();
}

export function drawCard(state, sideKey) {
  const side = state[sideKey];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.life -= side.fatigue;
    log(state, `${sideKey === 'you' ? 'You' : 'The Warden'} draw ash — ${side.fatigue} fatigue damage.`);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length >= HAND_LIMIT) {
    log(state, `${card.name} burns away — hand is full.`);
    return null;
  }
  side.hand.push(card);
  return card;
}

export function startTurn(state, sideKey) {
  const side = state[sideKey];
  side.maxEnergy = Math.min(3 + state.round - 1, 8);
  side.energy = side.maxEnergy;
  side.kindled = false;
  for (const c of side.board) if (c) { c.ready = true; c.justPlayed = false; }
}

// Suit synergy: a creature gains +1 attack while a lane-mate shares its suit.
// Star creatures count toward every suit, and gain the bonus if any pair forms.
export function synergyBonus(state, sideKey, card) {
  const board = state[sideKey].board.filter(Boolean);
  if (board.length < 2) return 0;
  const counts = {};
  for (const c of board) if (c.suit !== 'star') counts[c.suit] = (counts[c.suit] || 0) + 1;
  const stars = board.filter((c) => c.suit === 'star').length;
  if (card.suit === 'star') {
    return (stars >= 2 || Object.values(counts).some((n) => n + stars >= 2)) ? 1 : 0;
  }
  return (counts[card.suit] || 0) + stars >= 2 ? 1 : 0;
}

export const effAtk = (state, sideKey, card) => card.atk + synergyBonus(state, sideKey, card);

function hurtCreature(state, sideKey, lane, amount, events) {
  const side = state[sideKey];
  const c = side.board[lane];
  if (!c) return;
  const dealt = c.kw.includes('guard') ? Math.max(0, amount - 1) : amount;
  c.curHp -= dealt;
  events.push({ type: 'damage', side: sideKey, lane, amount: dealt, name: c.name });
  if (c.curHp <= 0) {
    side.board[lane] = null;
    events.push({ type: 'death', side: sideKey, lane, name: c.name });
    log(state, `${c.name} shatters into embers.`);
  }
}

function hurtFace(state, sideKey, amount, events, drainFor = null) {
  const side = state[sideKey];
  side.life -= amount;
  events.push({ type: 'faceDamage', side: sideKey, amount });
  if (sideKey === 'foe') state.stats.dealt += amount; else state.stats.taken += amount;
  if (drainFor) {
    const owner = state[drainFor];
    const healed = Math.min(amount, owner.maxLife - owner.life);
    if (healed > 0) {
      owner.life += healed;
      events.push({ type: 'heal', side: drainFor, amount: healed });
    }
  }
}

export function canAfford(state, sideKey, card) {
  return state[sideKey].energy >= card.cost;
}

// Play a creature from hand into a lane. Returns events, or null if illegal.
export function playCreature(state, sideKey, handIndex, lane) {
  const side = state[sideKey];
  const card = side.hand[handIndex];
  if (!card || card.kind !== 'creature' || side.board[lane] || !canAfford(state, sideKey, card)) return null;
  const events = [];
  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  card.ready = card.kw.includes('swift');
  card.justPlayed = true;
  side.board[lane] = card;
  if (sideKey === 'you') state.stats.played += 1;
  log(state, `${sideKey === 'you' ? 'You play' : 'Warden plays'} ${card.name} (${card.atk}/${card.hp}).`);
  events.push({ type: 'play', side: sideKey, lane, name: card.name });
  if (card.kw.includes('blast2') && state[other(sideKey)].board[lane]) {
    hurtCreature(state, other(sideKey), lane, 2, events);
  }
  if (card.kw.includes('flow')) drawCard(state, sideKey);
  return events;
}

// Cast a spell. target: {lane} for a creature, {face:true}, or null.
export function castSpell(state, sideKey, handIndex, target) {
  const side = state[sideKey];
  const card = side.hand[handIndex];
  if (!card || card.kind !== 'spell' || !canAfford(state, sideKey, card)) return null;
  const events = [{ type: 'spell', side: sideKey, name: card.name, suit: card.suit }];
  const foeKey = other(sideKey);

  if (card.id === 'emberBolt') {
    if (target?.face) hurtFace(state, foeKey, card.dmg, events);
    else if (target && state[foeKey].board[target.lane]) hurtCreature(state, foeKey, target.lane, card.dmg, events);
    else return null;
  } else if (card.id === 'riptide') {
    for (let lane = 0; lane < 3; lane++) if (state[foeKey].board[lane]) hurtCreature(state, foeKey, lane, 1, events);
    drawCard(state, sideKey);
  } else if (card.id === 'verdantMend') {
    if (target?.face) {
      const healed = Math.min(card.heal, side.maxLife - side.life);
      side.life += healed;
      events.push({ type: 'heal', side: sideKey, amount: healed });
    } else if (target && side.board[target.lane]) {
      const c = side.board[target.lane];
      const healed = Math.min(card.heal, c.hp - c.curHp);
      c.curHp += healed;
      events.push({ type: 'healCreature', side: sideKey, lane: target.lane, amount: healed });
    } else return null;
  } else if (card.id === 'wish') {
    drawCard(state, sideKey);
    drawCard(state, sideKey);
  } else return null;

  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  if (sideKey === 'you') state.stats.played += 1;
  log(state, `${sideKey === 'you' ? 'You cast' : 'Warden casts'} ${card.name}.`);
  return events;
}

// Kindle: burn one hand card for +1 energy this turn, once per turn.
export function kindle(state, sideKey, handIndex) {
  const side = state[sideKey];
  if (side.kindled || !side.hand[handIndex]) return null;
  const [card] = side.hand.splice(handIndex, 1);
  side.kindled = true;
  side.energy += 1;
  if (sideKey === 'you') state.stats.kindled += 1;
  log(state, `${sideKey === 'you' ? 'You kindle' : 'Warden kindles'} ${card.name} for +1 energy.`);
  return [{ type: 'kindle', side: sideKey, name: card.name }];
}

// One lane of combat for the attacking side. The defender strikes back at the
// same time, so trading is a real decision. Returns events (possibly empty).
export function attackLane(state, sideKey, lane) {
  const atk = state[sideKey].board[lane];
  if (!atk || !atk.ready) return [];
  const foeKey = other(sideKey);
  const def = state[foeKey].board[lane];
  const events = [{ type: 'attack', side: sideKey, lane, name: atk.name }];
  atk.ready = false;
  if (def) {
    const aDmg = effAtk(state, sideKey, atk);
    const dDmg = effAtk(state, foeKey, def);
    hurtCreature(state, foeKey, lane, aDmg, events);
    if (state[sideKey].board[lane] === atk) hurtCreature(state, sideKey, lane, dDmg, events);
  } else {
    hurtFace(state, foeKey, effAtk(state, sideKey, atk), events,
      atk.kw.includes('drain') ? sideKey : null);
    log(state, `${atk.name} strikes ${foeKey === 'you' ? 'you' : 'the Warden'} for ${effAtk(state, sideKey, atk)}.`);
  }
  return events;
}

export function checkEnd(state) {
  if (state.foe.life <= 0 && state.you.life > 0) state.winner = 'you';
  else if (state.you.life <= 0 && state.foe.life > 0) state.winner = 'foe';
  else if (state.you.life <= 0 && state.foe.life <= 0) state.winner = 'you'; // mutual ruin favours the challenger
  if (state.winner) state.phase = 'over';
  return state.winner;
}
