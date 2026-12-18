// Ember Tide Duel: match state and the rules that change it.
// Three lanes per side. Creatures hold a lane and attack across it at the
// end of their owner's turn; a Guard creature pulls every enemy attack to
// itself. Playing a second card of one element in a turn triggers Resonance.

import { buildDeck } from './cards.js';

export const LANES = 3;
export const HERO_LIFE = 30;

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSide(rng, life) {
  return {
    life,
    maxLife: life,
    energy: 0,
    maxEnergy: 0,
    deck: buildDeck(rng),
    hand: [],
    lanes: [null, null, null],
    fatigue: 0,
    playedThisTurn: [],
  };
}

export function createMatch(seed, difficulty) {
  const rng = seededRng(seed);
  const wardenLife = difficulty === 'novice' ? 24 : difficulty === 'warden' ? 32 : 28;
  const game = {
    screen: 'title',
    difficulty,
    rng,
    turn: 0,
    phase: 'title',
    player: makeSide(rng, HERO_LIFE),
    warden: makeSide(rng, wardenLife),
    selected: -1,
    hover: -1,
    affinityLane: 1,
    affinityElement: 'ember',
    log: 'Welcome to the duel table.',
    banner: '',
    bannerUntil: 0,
    intent: null,
    stats: { cardsPlayed: 0, damageDealt: 0, creaturesLost: 0 },
    winner: null,
    busy: false,
    help: false,
    muted: false,
    time: 0,
  };
  for (let i = 0; i < 5; i++) drawCard(game, game.player);
  for (let i = 0; i < 5; i++) drawCard(game, game.warden);
  return game;
}

export function drawCard(game, side) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.life -= side.fatigue;
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length < 8) side.hand.push(card);
  return card;
}

export function startTurn(game, side, isPlayer) {
  game.turn += isPlayer ? 1 : 0;
  // The player moves first; the Warden runs one energy behind as the handicap.
  side.maxEnergy = isPlayer ? Math.min(7, 2 + game.turn) : Math.min(7, 1 + game.turn);
  side.energy = side.maxEnergy;
  side.playedThisTurn = [];
  for (const creature of side.lanes) if (creature) creature.ready = true;
  drawCard(game, side);
  const elements = ['ember', 'tide', 'grove', 'storm'];
  game.affinityLane = Math.floor(game.rng() * LANES);
  game.affinityElement = elements[Math.floor(game.rng() * elements.length)];
}

export function creatureFromCard(card, resonance) {
  const bonus = resonance ? 1 : 0;
  return {
    card,
    atk: card.atk + bonus,
    hp: card.hp + bonus,
    maxHp: card.hp + bonus,
    ready: card.keywords.includes('swift'),
    justPlayed: true,
    hurt: 0,
  };
}

export function resonanceFor(side, card) {
  return side.playedThisTurn.some((played) => played.element === card.element);
}

export function effectiveAtk(game, side, lane) {
  const creature = side.lanes[lane];
  if (!creature) return 0;
  const affinity = lane === game.affinityLane && creature.card.element === game.affinityElement ? 1 : 0;
  return creature.atk + affinity;
}

// Resolve a spell. lane is the targeted enemy lane for single-target spells.
export function resolveSpell(game, side, foe, card, lane, resonance, events) {
  const bonus = resonance ? 1 : 0;
  if (card.damage) {
    const target = foe.lanes[lane];
    if (target) {
      target.hp -= card.damage + bonus;
      target.hurt = 1;
      events.push({ type: 'hitCreature', side: foe === game.player ? 'player' : 'warden', lane, amount: card.damage + bonus });
    } else {
      foe.life -= card.damage + bonus;
      events.push({ type: 'hitHero', side: foe === game.player ? 'player' : 'warden', amount: card.damage + bonus });
    }
  }
  if (card.damageAll) {
    foe.lanes.forEach((target, i) => {
      if (!target) return;
      target.hp -= card.damageAll + bonus;
      target.hurt = 1;
      events.push({ type: 'hitCreature', side: foe === game.player ? 'player' : 'warden', lane: i, amount: card.damageAll + bonus });
    });
  }
  if (card.heal) {
    side.life = Math.min(side.maxLife, side.life + card.heal + bonus);
    events.push({ type: 'healHero', side: side === game.player ? 'player' : 'warden', amount: card.heal + bonus });
  }
  if (card.draw) for (let i = 0; i < card.draw; i++) drawCard(game, side);
}

export function sweepDead(game, events) {
  for (const [name, side] of [['player', game.player], ['warden', game.warden]]) {
    side.lanes.forEach((creature, lane) => {
      if (creature && creature.hp <= 0) {
        events.push({ type: 'death', side: name, lane, element: creature.card.element });
        if (name === 'player') game.stats.creaturesLost += 1;
        side.lanes[lane] = null;
      }
    });
  }
}

// One creature attacks. Guard on the defending side redirects the attack.
export function attackLane(game, attackerSide, defenderSide, lane, events) {
  const attacker = attackerSide.lanes[lane];
  if (!attacker || !attacker.ready) return;
  attacker.ready = false;
  const power = effectiveAtk(game, attackerSide, lane);
  const guardLane = defenderSide.lanes.findIndex((c) => c && c.card.keywords.includes('guard'));
  const targetLane = guardLane >= 0 ? guardLane : lane;
  const target = defenderSide.lanes[targetLane];
  const attackerName = attackerSide === game.player ? 'player' : 'warden';
  const defenderName = defenderSide === game.player ? 'player' : 'warden';
  events.push({ type: 'lunge', side: attackerName, lane, targetLane });
  if (target) {
    target.hp -= power;
    target.hurt = 1;
    attacker.hp -= target.atk;
    attacker.hurt = 1;
    if (target.card.keywords.includes('thorns')) attacker.hp -= 1;
    events.push({ type: 'hitCreature', side: defenderName, lane: targetLane, amount: power });
    events.push({ type: 'hitCreature', side: attackerName, lane, amount: target.atk });
  } else {
    defenderSide.life -= power;
    if (attackerName === 'player') game.stats.damageDealt += power;
    events.push({ type: 'hitHero', side: defenderName, amount: power });
  }
  sweepDead(game, events);
}

export function checkWinner(game) {
  if (game.warden.life <= 0 && game.player.life > 0) game.winner = 'player';
  else if (game.player.life <= 0) game.winner = 'warden';
  return game.winner;
}
