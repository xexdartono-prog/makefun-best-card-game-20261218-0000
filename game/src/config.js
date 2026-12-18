// Emberfall Duel — suits, the card pool and deck recipes.
// Four suits, told apart by colour AND shape: Ember (flame), Tide (wave),
// Thorn (leaf) and Star (wild star, counts toward every suit's synergy).

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a3c', deep: '#8f2d12', glow: 'rgba(255,122,60,.55)' },
  tide:  { name: 'Tide',  color: '#38b6ff', deep: '#0d4a73', glow: 'rgba(56,182,255,.55)' },
  thorn: { name: 'Thorn', color: '#5fd35f', deep: '#1d5c26', glow: 'rgba(95,211,95,.5)' },
  star:  { name: 'Star',  color: '#c99aff', deep: '#4b2a7a', glow: 'rgba(201,154,255,.55)' },
};

// kind: 'creature' | 'spell'. Keywords: swift (strikes the turn it lands),
// drain (face damage heals its owner), guard (takes 1 less damage),
// blast N (N damage to the foe across its lane when played),
// flow (draw a card when played).
export const CARDS = {
  cinderImp:    { name: 'Cinder Imp',    suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, kw: ['swift'],        text: 'Swift — strikes at once.' },
  ashHound:     { name: 'Ash Hound',     suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, kw: [],               text: 'All teeth, no patience.' },
  magmaBrute:   { name: 'Magma Brute',   suit: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 4, kw: [],               text: 'The lane it stands in glows.' },
  phoenixHerald:{ name: 'Phoenix Herald',suit: 'ember', kind: 'creature', cost: 5, atk: 4, hp: 5, kw: ['blast2'],       text: 'Arrival: 2 damage across its lane.' },
  emberBolt:    { name: 'Ember Bolt',    suit: 'ember', kind: 'spell',    cost: 2, dmg: 3, target: 'foe',          text: 'Deal 3 damage to a foe or the Warden.' },

  mistSprite:   { name: 'Mist Sprite',   suit: 'tide', kind: 'creature', cost: 1, atk: 1, hp: 2, kw: ['drain'],         text: 'Drain — face damage heals you.' },
  reefGuardian: { name: 'Reef Guardian', suit: 'tide', kind: 'creature', cost: 3, atk: 2, hp: 5, kw: ['guard'],         text: 'Guard — takes 1 less damage.' },
  tidecaller:   { name: 'Tidecaller',    suit: 'tide', kind: 'creature', cost: 3, atk: 3, hp: 3, kw: ['flow'],          text: 'Flow — draw a card on arrival.' },
  waveSerpent:  { name: 'Wave Serpent',  suit: 'tide', kind: 'creature', cost: 4, atk: 4, hp: 4, kw: ['drain'],         text: 'Drain — face damage heals you.' },
  riptide:      { name: 'Riptide',       suit: 'tide', kind: 'spell',    cost: 3, target: 'allFoes',                  text: '1 damage to every foe. Draw a card.' },

  sproutling:   { name: 'Sproutling',    suit: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 3, kw: [],               text: 'Small roots, stubborn heart.' },
  briarWolf:    { name: 'Briar Wolf',    suit: 'thorn', kind: 'creature', cost: 2, atk: 2, hp: 3, kw: ['guard'],        text: 'Guard — takes 1 less damage.' },
  thornArcher:  { name: 'Thorn Archer',  suit: 'thorn', kind: 'creature', cost: 3, atk: 3, hp: 2, kw: ['swift'],        text: 'Swift — strikes at once.' },
  elderTreant:  { name: 'Elder Treant',  suit: 'thorn', kind: 'creature', cost: 5, atk: 4, hp: 7, kw: ['guard'],        text: 'Guard — takes 1 less damage.' },
  verdantMend:  { name: 'Verdant Mend',  suit: 'thorn', kind: 'spell',    cost: 2, heal: 4, target: 'ally',         text: 'Restore 4 life to you or an ally.' },

  starMoth:     { name: 'Star Moth',     suit: 'star', kind: 'creature', cost: 2, atk: 2, hp: 2, kw: ['swift'],         text: 'Swift. Star counts for every suit.' },
  voidOracle:   { name: 'Void Oracle',   suit: 'star', kind: 'creature', cost: 4, atk: 3, hp: 4, kw: ['flow'],          text: 'Flow — draw a card. Wild suit.' },
  cometKnight:  { name: 'Comet Knight',  suit: 'star', kind: 'creature', cost: 6, atk: 6, hp: 6, kw: ['swift'],         text: 'Swift. Star counts for every suit.' },
  wish:         { name: 'Falling Wish',  suit: 'star', kind: 'spell',    cost: 2, target: 'self',                     text: 'Draw 2 cards.' },
};

export const PLAYER_DECK = [
  'cinderImp', 'cinderImp', 'ashHound', 'ashHound', 'magmaBrute', 'phoenixHerald', 'emberBolt', 'emberBolt',
  'mistSprite', 'mistSprite', 'reefGuardian', 'tidecaller', 'waveSerpent', 'riptide',
  'sproutling', 'sproutling', 'briarWolf', 'thornArcher', 'elderTreant', 'verdantMend',
  'starMoth', 'voidOracle', 'cometKnight', 'wish',
];

export const WARDEN_DECK = [
  'cinderImp', 'ashHound', 'ashHound', 'magmaBrute', 'magmaBrute', 'phoenixHerald', 'emberBolt',
  'mistSprite', 'reefGuardian', 'reefGuardian', 'tidecaller', 'waveSerpent', 'waveSerpent', 'riptide',
  'sproutling', 'briarWolf', 'briarWolf', 'thornArcher', 'elderTreant', 'verdantMend',
  'starMoth', 'starMoth', 'voidOracle', 'cometKnight',
];

export const LANES = ['Ember Lane', 'Tide Lane', 'Thorn Lane'];
export const START_LIFE = { you: 20, foe: 22 };
export const HAND_LIMIT = 7;
