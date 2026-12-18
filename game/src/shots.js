// Deterministic screenshot states (?shot=cover|title|win|loss&seed=N).
// Each builds a real mid-duel position through the same state objects the
// game uses, so screenshots are honest renders of the game's own code.

import { createGame, makeCard, startTurn, log } from './state.js';

function place(state, side, lane, id, curHp = null, ready = true) {
  const card = makeCard(id);
  if (curHp !== null) card.curHp = curHp;
  card.ready = ready;
  card.justPlayed = !ready;
  state[side].board[lane] = card;
  return card;
}

function setHand(state, side, ids) {
  state[side].hand = ids.map(makeCard);
}

// A rich mid-duel: synergy live on both sides, a hurt guardian, a selected
// Phoenix Herald about to land, life totals and intent all readable.
export function coverState(seed) {
  const s = createGame(seed);
  s.phase = 'play';
  s.round = 4;
  s.you.life = 16; s.foe.life = 14;
  place(s, 'foe', 0, 'magmaBrute', 3);
  place(s, 'foe', 1, 'reefGuardian', 4);
  place(s, 'foe', 2, 'starMoth');
  place(s, 'you', 0, 'ashHound');
  place(s, 'you', 1, 'waveSerpent', 3);
  place(s, 'you', 2, 'briarWolf');
  setHand(s, 'foe', ['emberBolt', 'elderTreant', 'cinderImp', 'voidOracle']);
  setHand(s, 'you', ['phoenixHerald', 'emberBolt', 'thornArcher', 'verdantMend', 'starMoth']);
  startTurn(s, 'you');
  s.you.energy = 5; s.you.maxEnergy = 6;
  s.foe.energy = 3; s.foe.maxEnergy = 6;
  s.you.deck.length = 14; s.foe.deck.length = 15;
  s.log = [];
  log(s, 'Star Moth lands — synergy live.');
  log(s, 'Phoenix Herald can blast the Brute.');
  return { state: s, ui: { selected: 0, mode: 'place', message: 'Phoenix Herald selected — choose a lane (Q / W / E), its arrival blast hits across.' } };
}

export function winState(seed) {
  const { state } = coverState(seed);
  state.phase = 'over';
  state.winner = 'you';
  state.foe.life = 0;
  state.you.life = 9;
  state.round = 8;
  state.stats = { played: 14, dealt: 22, taken: 11, kindled: 3 };
  return { state, ui: { selected: null, mode: 'idle', message: '' } };
}

export function lossState(seed) {
  const { state } = coverState(seed);
  state.phase = 'over';
  state.winner = 'foe';
  state.you.life = 0;
  state.foe.life = 6;
  state.round = 9;
  state.stats = { played: 15, dealt: 16, taken: 20, kindled: 2 };
  return { state, ui: { selected: null, mode: 'idle', message: '' } };
}
