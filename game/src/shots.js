// Staged screenshot states (?shot=table|title|win|loss): real game states
// arranged mid-duel so the maker's screenshots show a complete card game —
// both hands, both boards, readable costs, life totals, intent and score.

import { makeCard } from './cards.js';
import { creatureFromCard } from './state.js';

function place(game, side, lane, id, ready = true) {
  const creature = creatureFromCard(makeCard(id), false);
  creature.ready = ready;
  creature.justPlayed = false;
  game[side].lanes[lane] = creature;
  return creature;
}

function setHand(game, side, ids) {
  game[side].hand = ids.map((id) => makeCard(id));
}

export function stageShot(game, shot) {
  if (shot === 'title') {
    game.screen = 'title';
    return;
  }
  game.screen = 'match';
  game.phase = 'player';
  game.turn = 6;
  game.player.life = 24;
  game.warden.life = 17;
  game.player.maxEnergy = 7;
  game.player.energy = 5;
  game.warden.maxEnergy = 7;
  game.warden.energy = 0;
  game.affinityLane = 1;
  game.affinityElement = 'ember';
  place(game, 'warden', 0, 'wave-knight');
  place(game, 'warden', 1, 'ash-witch');
  place(game, 'warden', 2, 'spark-runner');
  place(game, 'player', 0, 'thornback');
  const brute = place(game, 'player', 1, 'magma-brute');
  brute.hp = 3;
  place(game, 'player', 2, 'mist-sprite');
  setHand(game, 'player', ['tempest-drake', 'ember-volley', 'healing-rain', 'cinder-imp', 'ancient-oak']);
  setHand(game, 'warden', ['chain-lightning', 'tidecaller', 'sproutling', 'void-leviathan']);
  game.selected = 0;
  game.intent = { element: 'storm', lane: 1, text: 'Intent: storm spell → lane 2' };
  game.log = 'Resonance! Your next Ember card gains +1/+1.';
  game.banner = '';
  game.bannerUntil = 0;
  game.stats = { cardsPlayed: 11, damageDealt: 13, creaturesLost: 2 };
  if (shot === 'win') {
    game.screen = 'end';
    game.winner = 'player';
    game.warden.life = 0;
    game.player.life = 18;
    game.banner = '';
  }
  if (shot === 'loss') {
    game.screen = 'end';
    game.winner = 'warden';
    game.player.life = 0;
    game.warden.life = 9;
    game.banner = '';
  }
}
