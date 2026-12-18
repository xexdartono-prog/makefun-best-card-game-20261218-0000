// Keyboard map for Emberfall Duel. Mouse play lives in main.js click handlers;
// every mouse action has a key: 1-7 pick a hand card, Q/W/E choose a lane,
// K kindles, Enter ends the turn (or confirms), H help, M mute, R restart.

export function keyAction(event) {
  const k = event.key.toLowerCase();
  if (k >= '1' && k <= '7') return { type: 'pick', index: Number(k) - 1 };
  if (k === 'q') return { type: 'lane', lane: 0 };
  if (k === 'w') return { type: 'lane', lane: 1 };
  if (k === 'e') return { type: 'lane', lane: 2 };
  if (k === 'enter' || k === ' ') return { type: 'confirm' };
  if (k === 'k') return { type: 'kindle' };
  if (k === 'h') return { type: 'help' };
  if (k === 'm') return { type: 'mute' };
  if (k === 'r') return { type: 'restart' };
  if (k === 'escape') return { type: 'cancel' };
  return null;
}
