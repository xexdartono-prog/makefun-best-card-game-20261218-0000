// The Ashen Warden: a readable opponent. Its hand is face-up and its intent
// line telegraphs the plan, so every Warden turn can be read and countered.
// It blocks your biggest threat, chases suit synergy, bolts what it can kill,
// and kindles a spare card when one energy short of a strong play.

import { effAtk, playCreature, castSpell, kindle, canAfford } from './state.js';

const laneThreat = (state, lane) => {
  const c = state.you.board[lane];
  return c ? effAtk(state, 'you', c) : 0;
};

export function wardenIntent(state) {
  const foe = state.foe;
  const affordable = foe.hand.filter((c) => canAfford(state, 'foe', c));
  const bolt = affordable.find((c) => c.id === 'emberBolt');
  const killable = state.you.board.some((c) => c && c.curHp <= 3);
  if (bolt && killable) return 'holding an Ember Bolt for a kill';
  const big = affordable.filter((c) => c.kind === 'creature').sort((a, b) => b.cost - a.cost)[0];
  const threatLane = [0, 1, 2].sort((a, b) => laneThreat(state, b) - laneThreat(state, a))[0];
  if (big && laneThreat(state, threatLane) >= 3 && !foe.board[threatLane]) {
    return `moving to block your ${state.you.board[threatLane].name}`;
  }
  if (big) return `saving ember for ${big.name}`;
  if (foe.hand.some((c) => c.cost === foe.energy + 1) && !foe.kindled) return 'eyeing a card to kindle';
  return 'watching, ember low';
}

function bestLaneFor(state, card) {
  const foe = state.foe;
  let best = -1, bestScore = -Infinity;
  for (let lane = 0; lane < 3; lane++) {
    if (foe.board[lane]) continue;
    let score = state.rng() * 0.5;
    const yours = state.you.board[lane];
    if (yours) {
      score += laneThreat(state, lane) * 1.6;                 // block real threats
      if (card.atk >= yours.curHp) score += 3;                // favourable trade
      if (yours.atk >= card.hp) score -= 2;                   // suicidal block
    } else {
      score += card.atk * 1.2;                                // open lane = face damage
    }
    const mates = foe.board.filter(Boolean);
    if (mates.some((c) => c.suit === card.suit || c.suit === 'star' || card.suit === 'star')) score += 2.5; // synergy
    if (card.kw.includes('blast2') && yours) score += 2;
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

// One Warden action per call (so main.js can animate between them).
// Returns events, or null when the Warden is done playing cards.
export function wardenStep(state) {
  const foe = state.foe;

  // Bolt: kill the most dangerous creature it can finish, else go face late.
  const boltIdx = foe.hand.findIndex((c) => c.id === 'emberBolt' && canAfford(state, 'foe', c));
  if (boltIdx >= 0) {
    let lane = -1, threat = -1;
    state.you.board.forEach((c, i) => {
      if (c && c.curHp <= 3 && effAtk(state, 'you', c) > threat) { threat = effAtk(state, 'you', c); lane = i; }
    });
    if (lane >= 0) return castSpell(state, 'foe', boltIdx, { lane });
    if (state.you.life <= 5) return castSpell(state, 'foe', boltIdx, { face: true });
  }

  // Mend when hurt and nothing better to do with the energy.
  const mendIdx = foe.hand.findIndex((c) => c.id === 'verdantMend' && canAfford(state, 'foe', c));
  if (mendIdx >= 0 && foe.life <= foe.maxLife - 5 && foe.energy <= 3) {
    return castSpell(state, 'foe', mendIdx, { face: true });
  }

  // Riptide when it hits two or more, or kills something.
  const ripIdx = foe.hand.findIndex((c) => c.id === 'riptide' && canAfford(state, 'foe', c));
  if (ripIdx >= 0) {
    const targets = state.you.board.filter(Boolean);
    if (targets.length >= 2 || targets.some((c) => c.curHp <= 1)) {
      return castSpell(state, 'foe', ripIdx, null);
    }
  }

  // Play the strongest affordable creature; wish for cards when hand is thin.
  const creatures = foe.hand
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => c.kind === 'creature' && canAfford(state, 'foe', c) && foe.board.some((b) => !b))
    .sort((a, b) => (b.c.cost + b.c.atk) - (a.c.cost + a.c.atk));
  if (creatures.length) {
    const { c, i } = creatures[0];
    const lane = bestLaneFor(state, c);
    if (lane >= 0) return playCreature(state, 'foe', i, lane);
  }
  const wishIdx = foe.hand.findIndex((c) => c.id === 'wish' && canAfford(state, 'foe', c));
  if (wishIdx >= 0 && foe.hand.length <= 3) return castSpell(state, 'foe', wishIdx, null);

  // Kindle the cheapest spare when one energy unlocks a creature.
  if (!foe.kindled && foe.board.some((b) => !b)) {
    const unlock = foe.hand.some((c) => c.kind === 'creature' && c.cost === foe.energy + 1);
    if (unlock && foe.hand.length > 1) {
      const spare = foe.hand.map((c, i) => ({ c, i }))
        .filter(({ c }) => !(c.kind === 'creature' && c.cost === foe.energy + 1))
        .sort((a, b) => a.c.cost - b.c.cost)[0];
      if (spare) return kindle(state, 'foe', spare.i);
    }
  }
  return null;
}
