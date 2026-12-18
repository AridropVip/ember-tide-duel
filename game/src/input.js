// Input mapping: mouse clicks and keyboard shortcuts become game actions.
// 1-8 select a hand card, Q/W/E pick a lane, Enter ends the turn,
// H toggles help, M toggles sound, Esc clears the selection.

import { BUTTONS, difficultyRect, handCardRect, laneRect } from './render.js';

function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function clickAction(game, x, y) {
  if (inside(x, y, BUTTONS.help)) return { type: 'help' };
  if (inside(x, y, BUTTONS.mute)) return { type: 'mute' };
  if (game.screen === 'title') {
    if (inside(x, y, BUTTONS.play)) return { type: 'play' };
    const names = ['novice', 'adept', 'warden'];
    for (let i = 0; i < 3; i++) {
      if (inside(x, y, difficultyRect(i))) return { type: 'difficulty', value: names[i] };
    }
    return null;
  }
  if (game.screen === 'end') {
    if (inside(x, y, { ...BUTTONS.again, y: 622 })) return { type: 'play' };
    return null;
  }
  if (inside(x, y, BUTTONS.endTurn)) return { type: 'endTurn' };
  for (let i = game.player.hand.length - 1; i >= 0; i--) {
    const rect = handCardRect(i, game.player.hand.length);
    if (inside(x, y, { ...rect, y: rect.y - 26 })) return { type: 'select', index: i };
  }
  for (let lane = 0; lane < 3; lane++) {
    if (inside(x, y, laneRect('player', lane))) return { type: 'lane', lane, side: 'player' };
    if (inside(x, y, laneRect('warden', lane))) return { type: 'lane', lane, side: 'warden' };
  }
  return { type: 'deselect' };
}

export function hoverIndex(game, x, y) {
  if (game.screen !== 'match') return -1;
  for (let i = game.player.hand.length - 1; i >= 0; i--) {
    const rect = handCardRect(i, game.player.hand.length);
    if (inside(x, y, { ...rect, y: rect.y - 26 })) return i;
  }
  return -1;
}

export function keyAction(game, key) {
  const k = key.toLowerCase();
  if (k === 'h') return { type: 'help' };
  if (k === 'm') return { type: 'mute' };
  if (game.screen === 'title' || game.screen === 'end') {
    if (k === 'enter' || k === ' ') return { type: 'play' };
    return null;
  }
  if (k >= '1' && k <= '8') return { type: 'select', index: Number(k) - 1 };
  const lanes = { q: 0, w: 1, e: 2 };
  if (k in lanes) return { type: 'lane', lane: lanes[k], side: 'player' };
  if (k === 'enter') return { type: 'endTurn' };
  if (k === 'escape') return { type: 'deselect' };
  return null;
}
