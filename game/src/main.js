// Ember Tide Duel: main loop and turn flow. The player plays cards into
// three lanes, ends the turn, their creatures attack, then the Warden
// plays by its telegraphed intent and attacks back. First hero to 0 loses.

import { ELEMENTS } from './cards.js';
import {
  attackLane, checkWinner, createMatch, creatureFromCard, drawCard,
  resonanceFor, resolveSpell, startTurn, sweepDead,
} from './state.js';
import { chooseAiPlay, planIntent } from './ai.js';
import { Effects } from './effects.js';
import { setMuted, sfx } from './sound.js';
import { drawEnd, drawMatch, drawTitle, laneRect, W, H } from './render.js';
import { clickAction, hoverIndex, keyAction } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const effects = new Effects();
const anim = { lunge: null };

let game = createMatch(Number(params.get('seed') || Date.now() % 100000), 'adept');
const shot = params.get('shot');
if (shot) stageShot(game, shot);

function say(text) {
  game.log = text;
  status.textContent = text;
}

function banner(text) {
  game.banner = text;
  game.bannerUntil = game.time + 1.6;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function laneCenter(side, lane) {
  const r = laneRect(side, lane);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function playEvents(events) {
  for (const event of events) {
    if (event.type === 'hitCreature') {
      const c = laneCenter(event.side, event.lane);
      effects.floatText(c.x, c.y - 40, `-${event.amount}`, '#ff8a7a', 36);
      sfx.hit();
    } else if (event.type === 'hitHero') {
      const pos = event.side === 'player' ? { x: 128, y: 512 } : { x: 128, y: 118 };
      effects.floatText(pos.x, pos.y - 70, `-${event.amount}`, '#ff5a4e', 44);
      effects.addShake(7);
      sfx.heroHit();
    } else if (event.type === 'healHero') {
      const pos = event.side === 'player' ? { x: 128, y: 512 } : { x: 128, y: 118 };
      effects.floatText(pos.x, pos.y - 70, `+${event.amount}`, '#8dffb0', 38);
      sfx.heal();
    } else if (event.type === 'death') {
      const c = laneCenter(event.side, event.lane);
      effects.burst(c.x, c.y, event.element, 34);
    }
  }
}

function finishIfWon() {
  if (!checkWinner(game)) return false;
  game.screen = 'end';
  game.phase = 'end';
  game.busy = false;
  if (game.winner === 'player') {
    sfx.win();
    for (let i = 0; i < 5; i++) effects.burst(240 + i * 200, 220, ['ember', 'tide', 'grove', 'storm', 'prism'][i], 40);
    say('Victory! The Warden bows.');
  } else {
    sfx.loss();
    say('Defeat. The Warden keeps the table.');
  }
  return true;
}

// Play one card from a side's hand into a lane. Returns true when played.
function playCard(sideName, handIndex, lane) {
  const side = game[sideName];
  const foe = sideName === 'player' ? game.warden : game.player;
  const card = side.hand[handIndex];
  if (!card || card.cost > side.energy) return false;
  if (card.kind === 'creature' && side.lanes[lane]) {
    if (sideName === 'player') say(`Lane ${lane + 1} is occupied. Pick an empty lane.`);
    return false;
  }
  const resonance = resonanceFor(side, card);
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  side.playedThisTurn.push(card);
  if (sideName === 'player') {
    game.stats.cardsPlayed += 1;
    game.selected = -1;
  }
  const events = [];
  if (card.kind === 'creature') {
    side.lanes[lane] = creatureFromCard(card, resonance);
    const c = laneCenter(sideName, lane);
    effects.burst(c.x, c.y, card.element, 22);
    sfx.playCard(card.element);
    if (card.keywords.includes('surge')) drawCard(game, side);
    if (card.keywords.includes('mend')) {
      const amount = card.id === 'prism-phoenix' ? 3 : 2;
      side.life = Math.min(side.maxLife, side.life + amount);
      events.push({ type: 'healHero', side: sideName, amount });
    }
    say(`${sideName === 'player' ? 'You play' : 'Warden plays'} ${card.name} in lane ${lane + 1}.`);
  } else {
    sfx.spell(card.element);
    const targetLane = card.damage ? lane : 1;
    const c = laneCenter(sideName === 'player' ? 'warden' : 'player', targetLane);
    effects.burst(c.x, c.y, card.element, 30);
    resolveSpell(game, side, foe, card, lane, resonance, events);
    sweepDead(game, events);
    say(`${sideName === 'player' ? 'You cast' : 'Warden casts'} ${card.name}.`);
  }
  if (resonance) {
    banner('RESONANCE +1/+1');
    sfx.resonance();
  }
  playEvents(events);
  return true;
}

async function attackPhase(sideName) {
  const side = game[sideName];
  const foe = sideName === 'player' ? game.warden : game.player;
  for (let lane = 0; lane < 3; lane++) {
    const creature = side.lanes[lane];
    if (!creature || !creature.ready) continue;
    const guardLane = foe.lanes.findIndex((c) => c && c.card.keywords.includes('guard'));
    anim.lunge = { side: sideName, lane, targetLane: guardLane >= 0 ? guardLane : lane, t: 0 };
    await sleep(340);
    const events = [];
    attackLane(game, side, foe, lane, events);
    playEvents(events);
    await sleep(300);
    anim.lunge = null;
    if (finishIfWon()) return;
  }
}

async function endPlayerTurn() {
  if (game.phase !== 'player' || game.busy || game.screen !== 'match') return;
  game.busy = true;
  game.selected = -1;
  sfx.endTurn();
  say('Your creatures attack!');
  await attackPhase('player');
  if (game.screen === 'end') return;
  game.phase = 'warden';
  startTurn(game, game.warden, false);
  say('The Warden plays…');
  await sleep(650);
  let guard = 0;
  while (guard++ < 8) {
    const play = chooseAiPlay(game);
    if (!play) break;
    playCard('warden', play.handIndex, play.lane);
    await sleep(720);
    if (finishIfWon()) return;
  }
  say('Warden creatures attack!');
  await attackPhase('warden');
  if (game.screen === 'end') return;
  game.phase = 'player';
  startTurn(game, game.player, true);
  game.intent = planIntent(game);
  game.busy = false;
  banner(`TURN ${game.turn}`);
  say(`Turn ${game.turn}. ${game.intent.text}.`);
  finishIfWon();
}

function startMatch() {
  const difficulty = game.difficulty;
  const muted = game.muted;
  game = createMatch(Date.now() % 100000, difficulty);
  game.muted = muted;
  game.screen = 'match';
  game.phase = 'player';
  startTurn(game, game.player, true);
  game.intent = planIntent(game);
  banner('DUEL!');
  say('Your move. Click a card, then a lane. Enter ends your turn.');
}

function handleAction(action) {
  if (!action) return;
  if (action.type === 'help') { game.help = !game.help; return; }
  if (action.type === 'mute') {
    game.muted = !game.muted;
    setMuted(game.muted);
    return;
  }
  if (action.type === 'difficulty') { game.difficulty = action.value; sfx.select(); return; }
  if (action.type === 'play') { startMatch(); return; }
  if (game.screen !== 'match' || game.phase !== 'player' || game.busy) return;
  if (action.type === 'select') {
    const card = game.player.hand[action.index];
    if (!card) return;
    if (card.cost > game.player.energy) {
      say(`${card.name} costs ${card.cost}; you have ${game.player.energy} energy.`);
      return;
    }
    game.selected = game.selected === action.index ? -1 : action.index;
    sfx.select();
    if (game.selected >= 0) {
      say(card.kind === 'creature'
        ? `${card.name} selected — click an empty lane (Q/W/E).`
        : `${card.name} selected — click a target lane (Q/W/E).`);
    }
  } else if (action.type === 'lane') {
    if (game.selected < 0) {
      say('Select a card from your hand first (click or keys 1–8).');
      return;
    }
    const card = game.player.hand[game.selected];
    if (card.kind === 'creature' && action.side === 'warden') {
      say('Creatures go in your own lanes, below.');
      return;
    }
    playCard('player', game.selected, action.lane);
    finishIfWon();
  } else if (action.type === 'endTurn') {
    endPlayerTurn();
  } else if (action.type === 'deselect') {
    game.selected = -1;
  }
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = toGameCoords(event);
  handleAction(clickAction(game, x, y));
});
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = toGameCoords(event);
  game.hover = hoverIndex(game, x, y);
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  handleAction(keyAction(game, event.key));
});

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (anim.lunge) anim.lunge.t += dt / 0.34;
  for (const side of [game.player, game.warden]) {
    for (const creature of side.lanes) {
      if (creature) creature.hurt = Math.max(0, creature.hurt - dt * 2.4);
    }
  }
  if (game.screen === 'title' || game.screen === 'end') effects.embers(W, H);
  effects.update(dt);
  ctx.save();
  if (effects.shake > 0) {
    ctx.translate((Math.random() - 0.5) * effects.shake, (Math.random() - 0.5) * effects.shake);
  }
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'end') drawEnd(ctx, game, game.winner === 'player');
  else drawMatch(ctx, game, anim);
  effects.draw(ctx);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for the maker's own play-tests in a browser console.
window.emberTide = { get game() { return game; }, startMatch, playCard, endPlayerTurn, ELEMENTS };
