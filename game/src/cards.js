// Ember Tide Duel: the four elements and every original card in the game.
// A card is a creature that holds a lane, or a spell that resolves at once.
// Keywords: swift (attacks the turn it is played), guard (enemy creatures
// must attack it first), thorns (reflects damage), surge (draw on play),
// mend (heal your hero on play).

export const ELEMENTS = {
  ember: { name: 'Ember', color: '#ff7a3c', deep: '#8f2d12', glow: '#ffb37a', shape: 'flame' },
  tide: { name: 'Tide', color: '#39b6e8', deep: '#14507a', glow: '#9fe2ff', shape: 'drop' },
  grove: { name: 'Grove', color: '#62c95e', deep: '#1f5c2a', glow: '#b6f2a8', shape: 'leaf' },
  storm: { name: 'Storm', color: '#b07fe8', deep: '#4b2a7a', glow: '#dcbcff', shape: 'bolt' },
  prism: { name: 'Prism', color: '#f2c94c', deep: '#7a5410', glow: '#ffe9a8', shape: 'gem' },
};

export const CARD_LIBRARY = [
  { id: 'cinder-imp', name: 'Cinder Imp', element: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1,
    keywords: ['swift'], rarity: 'common', art: 'imp', text: 'Swift. A spark with a grin.' },
  { id: 'magma-brute', name: 'Magma Brute', element: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 4,
    keywords: [], rarity: 'rare', art: 'brute', text: 'The lane shakes when it lands.' },
  { id: 'ember-volley', name: 'Ember Volley', element: 'ember', kind: 'spell', cost: 2, damage: 3,
    keywords: [], rarity: 'common', art: 'volley', text: 'Deal 3 damage to a lane or the hero behind it.' },
  { id: 'mist-sprite', name: 'Mist Sprite', element: 'tide', kind: 'creature', cost: 1, atk: 1, hp: 3,
    keywords: ['surge'], rarity: 'common', art: 'sprite', text: 'Surge: draw a card when played.' },
  { id: 'wave-knight', name: 'Wave Knight', element: 'tide', kind: 'creature', cost: 3, atk: 3, hp: 5,
    keywords: ['guard'], rarity: 'rare', art: 'knight', text: 'Guard. Enemy creatures must attack it first.' },
  { id: 'healing-rain', name: 'Healing Rain', element: 'tide', kind: 'spell', cost: 2, heal: 5, draw: 1,
    keywords: [], rarity: 'common', art: 'rain', text: 'Restore 5 life. Draw a card.' },
  { id: 'sproutling', name: 'Sproutling', element: 'grove', kind: 'creature', cost: 1, atk: 1, hp: 2,
    keywords: ['mend'], rarity: 'common', art: 'sprout', text: 'Mend: restore 2 life when played.' },
  { id: 'thornback', name: 'Thornback', element: 'grove', kind: 'creature', cost: 3, atk: 2, hp: 6,
    keywords: ['guard', 'thorns'], rarity: 'rare', art: 'thorn', text: 'Guard. Thorns 1: attackers take 1 damage.' },
  { id: 'ancient-oak', name: 'Ancient Oak', element: 'grove', kind: 'creature', cost: 5, atk: 4, hp: 8,
    keywords: ['guard'], rarity: 'epic', art: 'oak', text: 'Guard. Older than the table it stands on.' },
  { id: 'spark-runner', name: 'Spark Runner', element: 'storm', kind: 'creature', cost: 2, atk: 3, hp: 2,
    keywords: ['swift'], rarity: 'common', art: 'runner', text: 'Swift. Gone before the thunder.' },
  { id: 'tempest-drake', name: 'Tempest Drake', element: 'storm', kind: 'creature', cost: 5, atk: 6, hp: 4,
    keywords: ['swift'], rarity: 'epic', art: 'drake', text: 'Swift. The sky folds around it.' },
  { id: 'chain-lightning', name: 'Chain Lightning', element: 'storm', kind: 'spell', cost: 3, damageAll: 2,
    keywords: [], rarity: 'rare', art: 'chain', text: 'Deal 2 damage to every enemy creature.' },
  { id: 'prism-phoenix', name: 'Prism Phoenix', element: 'prism', kind: 'creature', cost: 6, atk: 6, hp: 6,
    keywords: ['swift', 'mend'], rarity: 'legend', art: 'phoenix', text: 'Swift. Mend: restore 3 life when played.' },
  { id: 'void-leviathan', name: 'Void Leviathan', element: 'prism', kind: 'creature', cost: 7, atk: 8, hp: 7,
    keywords: [], rarity: 'legend', art: 'leviathan', text: 'The deep end of every lane.' },
  { id: 'tidecaller', name: 'Tidecaller', element: 'tide', kind: 'creature', cost: 4, atk: 4, hp: 5,
    keywords: ['surge'], rarity: 'rare', art: 'caller', text: 'Surge: draw a card when played.' },
  { id: 'ash-witch', name: 'Ash Witch', element: 'ember', kind: 'creature', cost: 3, atk: 4, hp: 3,
    keywords: [], rarity: 'rare', art: 'witch', text: 'She reads the smoke like a letter.' },
];

const DECK_RECIPE = [
  ['cinder-imp', 2], ['magma-brute', 2], ['ember-volley', 2], ['ash-witch', 1],
  ['mist-sprite', 2], ['wave-knight', 2], ['healing-rain', 1], ['tidecaller', 1],
  ['sproutling', 2], ['thornback', 1], ['ancient-oak', 1],
  ['spark-runner', 2], ['tempest-drake', 1], ['chain-lightning', 1],
  ['prism-phoenix', 1], ['void-leviathan', 1],
];

let uid = 1;
export function makeCard(id) {
  const base = CARD_LIBRARY.find((c) => c.id === id);
  return { ...base, keywords: [...base.keywords], uid: uid++ };
}

export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i++) deck.push(makeCard(id));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardById(id) {
  return CARD_LIBRARY.find((c) => c.id === id);
}
