// Rendering: the duel table, readable cards, portraits, title and end
// screens. Everything is drawn with canvas shapes; there are no images.
// The cover screenshot must read at thumbnail size, so life totals, costs,
// attack/health badges and element shapes are large and colour-coded.

import { ELEMENTS, CARD_LIBRARY } from './cards.js';

export const W = 1280;
export const H = 720;
export const LANE_X = [430, 640, 850];
export const BOARD_CARD = { w: 124, h: 156 };
export const HAND_CARD = { w: 146, h: 204 };

export function laneRect(side, lane) {
  const y = side === 'warden' ? 162 : 326;
  return { x: LANE_X[lane] - BOARD_CARD.w / 2, y, w: BOARD_CARD.w, h: BOARD_CARD.h };
}

export function handCardRect(index, count) {
  const spacing = count > 6 ? 104 : 122;
  const total = spacing * (count - 1);
  const x = 640 - total / 2 + index * spacing - HAND_CARD.w / 2;
  return { x, y: 512, w: HAND_CARD.w, h: HAND_CARD.h };
}

export const BUTTONS = {
  endTurn: { x: 1062, y: 408, w: 176, h: 58 },
  play: { x: 490, y: 468, w: 300, h: 68 },
  again: { x: 490, y: 512, w: 300, h: 64 },
  help: { x: 972, y: 18, w: 74, h: 40 },
  mute: { x: 888, y: 18, w: 76, h: 40 },
};

export function difficultyRect(i) {
  return { x: 400 + i * 170, y: 552, w: 150, h: 44 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function elementShape(ctx, shape, cx, cy, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (shape === 'flame') {
    ctx.moveTo(cx + s * 0.15, cy - s);
    ctx.bezierCurveTo(cx + s * 0.25, cy - s * 0.45, cx + s * 0.95, cy - s * 0.25, cx + s * 0.72, cy + s * 0.35);
    ctx.bezierCurveTo(cx + s * 0.55, cy + s * 0.85, cx + s * 0.3, cy + s, cx, cy + s);
    ctx.bezierCurveTo(cx - s * 0.55, cy + s, cx - s * 0.85, cy + s * 0.55, cx - s * 0.68, cy + s * 0.05);
    ctx.bezierCurveTo(cx - s * 0.55, cy - s * 0.35, cx - s * 0.15, cy - s * 0.5, cx - s * 0.2, cy - s * 0.85);
    ctx.bezierCurveTo(cx - s * 0.02, cy - s * 0.62, cx + s * 0.08, cy - s * 0.8, cx + s * 0.15, cy - s);
  } else if (shape === 'drop') {
    ctx.moveTo(cx, cy - s);
    ctx.bezierCurveTo(cx + s * 0.85, cy + s * 0.25, cx + s * 0.55, cy + s, cx, cy + s);
    ctx.bezierCurveTo(cx - s * 0.55, cy + s, cx - s * 0.85, cy + s * 0.25, cx, cy - s);
  } else if (shape === 'leaf') {
    ctx.moveTo(cx - s * 0.8, cy + s * 0.8);
    ctx.bezierCurveTo(cx - s * 0.8, cy - s * 0.7, cx + s * 0.5, cy - s, cx + s * 0.9, cy - s * 0.9);
    ctx.bezierCurveTo(cx + s * 0.8, cy + s * 0.6, cx - s * 0.1, cy + s * 0.9, cx - s * 0.8, cy + s * 0.8);
  } else if (shape === 'bolt') {
    ctx.moveTo(cx + s * 0.25, cy - s);
    ctx.lineTo(cx - s * 0.55, cy + s * 0.2);
    ctx.lineTo(cx - s * 0.02, cy + s * 0.2);
    ctx.lineTo(cx - s * 0.3, cy + s);
    ctx.lineTo(cx + s * 0.6, cy - s * 0.25);
    ctx.lineTo(cx + s * 0.05, cy - s * 0.25);
    ctx.closePath();
  } else {
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.75, cy - s * 0.2);
    ctx.lineTo(cx + s * 0.45, cy + s);
    ctx.lineTo(cx - s * 0.45, cy + s);
    ctx.lineTo(cx - s * 0.75, cy - s * 0.2);
    ctx.closePath();
  }
  ctx.fill();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function drawCardArt(ctx, card, x, y, w, h) {
  const el = ELEMENTS[card.element];
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, el.glow);
  grad.addColorStop(0.55, el.color);
  grad.addColorStop(1, el.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // layered hills / waves behind the emblem
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = el.deep;
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const base = y + h * (0.62 + layer * 0.13);
    ctx.moveTo(x, base);
    for (let px = 0; px <= w; px += 8) {
      ctx.lineTo(x + px, base + Math.sin((px / w) * 6 + layer * 2 + card.name.length) * h * 0.05);
    }
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sun ring and the element emblem as the creature's crest
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(2, w * 0.02);
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.46, w * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  elementShape(ctx, el.shape, x + w / 2, y + h * 0.46, w * 0.2, '#ffffff');
  if (el.shape === 'flame') elementShape(ctx, 'flame', x + w / 2, y + h * 0.56, w * 0.1, el.color);
  if (el.shape === 'drop') elementShape(ctx, 'drop', x + w / 2 - w * 0.04, y + h * 0.5, w * 0.07, el.glow);
  // sparkles seeded by name so each card keeps its own sky
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  let seed = card.name.length * 37 + card.cost * 11;
  for (let i = 0; i < 9; i++) {
    seed = (seed * 73 + 41) % 997;
    const sx = x + (seed % 100) / 100 * w;
    const sy = y + ((seed >> 3) % 55) / 100 * h;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.2, w * 0.012), 0, Math.PI * 2);
    ctx.fill();
  }
}

// One card face. opts: atk/hp overrides for board creatures, selected,
// playable, dim, resting.
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const el = ELEMENTS[card.element];
  const scale = w / HAND_CARD.w;
  ctx.save();
  if (opts.lift) y -= opts.lift;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14 * scale;
  ctx.shadowOffsetY = 6 * scale;
  roundRect(ctx, x, y, w, h, 14 * scale);
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, '#2b2340');
  frame.addColorStop(1, '#171126');
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 5 * scale : 3 * scale;
  ctx.strokeStyle = opts.selected ? '#ffd94d' : el.color;
  ctx.stroke();
  if (opts.playable && !opts.selected) {
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = 'rgba(120,255,170,0.9)';
    roundRect(ctx, x - 4 * scale, y - 4 * scale, w + 8 * scale, h + 8 * scale, 17 * scale);
    ctx.stroke();
  }
  // name banner
  ctx.fillStyle = el.deep;
  roundRect(ctx, x + 6 * scale, y + 6 * scale, w - 12 * scale, 30 * scale, 8 * scale);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.max(11, 15 * scale)}px Georgia, serif`;
  ctx.fillText(card.name, x + 34 * scale, y + 26 * scale, w - 44 * scale);
  // cost orb
  ctx.beginPath();
  ctx.arc(x + 19 * scale, y + 21 * scale, 15 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#2f9df4';
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = '#d9f2ff';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `900 ${19 * scale}px Georgia, serif`;
  ctx.fillText(String(card.cost), x + 19 * scale, y + 28 * scale);
  // art window
  const artY = y + 42 * scale;
  const artH = h * 0.42;
  ctx.save();
  roundRect(ctx, x + 8 * scale, artY, w - 16 * scale, artH, 9 * scale);
  ctx.clip();
  drawCardArt(ctx, card, x + 8 * scale, artY, w - 16 * scale, artH);
  ctx.restore();
  // element + kind line
  elementShape(ctx, el.shape, x + 20 * scale, artY + artH + 17 * scale, 9 * scale, el.color);
  ctx.fillStyle = el.glow;
  ctx.textAlign = 'left';
  ctx.font = `700 ${12.5 * scale}px Georgia, serif`;
  ctx.fillText(`${el.name} ${card.kind === 'creature' ? 'Creature' : 'Spell'}`, x + 34 * scale, artY + artH + 22 * scale);
  // rules text
  ctx.fillStyle = '#efe9ff';
  if (w < 132 && card.kind === 'creature') {
    ctx.font = `800 ${(card.keywords.join('').length > 9 ? 10.5 : 13) * scale}px Georgia, serif`;
    ctx.textAlign = 'center';
    const words = card.keywords.length ? card.keywords.map((k) => k.toUpperCase()).join(' · ') : '—';
    ctx.fillText(words, x + w / 2, artY + artH + 44 * scale);
  } else {
    ctx.font = `${12.5 * scale}px Georgia, serif`;
    wrapText(ctx, card.text, x + 12 * scale, artY + artH + 42 * scale, w - 24 * scale, 15 * scale, 2);
  }
  // attack / health badges
  if (card.kind === 'creature') {
    const atk = opts.atk ?? card.atk;
    const hp = opts.hp ?? card.hp;
    badge(ctx, x + 22 * scale, y + h - 22 * scale, 19 * scale, '#e8a13a', String(atk));
    badge(ctx, x + w - 22 * scale, y + h - 22 * scale, 19 * scale, hp < (opts.maxHp ?? card.hp) ? '#e8452c' : '#d63a4e', String(hp));
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 ${10.5 * scale}px Georgia, serif`;
    ctx.textAlign = 'center';
    if (w >= 132) ctx.fillText('ATK', x + 22 * scale, y + h - 46 * scale);
    if (w >= 132) ctx.fillText('LIFE', x + w - 22 * scale, y + h - 46 * scale);
  }
  if (opts.resting) {
    ctx.fillStyle = 'rgba(10,10,30,0.45)';
    roundRect(ctx, x, y, w, h, 14 * scale);
    ctx.fill();
    ctx.fillStyle = '#cfd8ff';
    ctx.font = `900 ${17 * scale}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('RESTING', x + w / 2, y + h / 2);
  }
  if (opts.dim) {
    ctx.fillStyle = 'rgba(8,6,18,0.55)';
    roundRect(ctx, x, y, w, h, 14 * scale);
    ctx.fill();
  }
  ctx.restore();
}

function badge(ctx, cx, cy, r, color, text) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `900 ${r * 1.05}px Georgia, serif`;
  ctx.fillText(text, cx, cy + r * 0.38);
}

function drawCardBack(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 10);
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#3a2a63');
  grad.addColorStop(1, '#191030');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#8f7fd6';
  ctx.stroke();
  elementShape(ctx, 'flame', x + w / 2 - w * 0.16, y + h / 2, w * 0.17, '#ff7a3c');
  elementShape(ctx, 'drop', x + w / 2 + w * 0.16, y + h / 2, w * 0.17, '#39b6e8');
}

function drawTable(ctx, game) {
  const bg = ctx.createRadialGradient(640, 360, 120, 640, 360, 820);
  bg.addColorStop(0, '#14532d');
  bg.addColorStop(0.55, '#0d3b26');
  bg.addColorStop(1, '#06231a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // wooden rim
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#4a2c17';
  roundRect(ctx, 14, 14, W - 28, H - 28, 46);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#c9974f';
  roundRect(ctx, 30, 30, W - 60, H - 60, 38);
  ctx.stroke();
  // centre emblem and lane guides
  ctx.globalAlpha = 0.16;
  elementShape(ctx, 'flame', 596, 330, 44, '#ffb37a');
  elementShape(ctx, 'drop', 684, 330, 44, '#9fe2ff');
  ctx.globalAlpha = 1;
  for (let lane = 0; lane < 3; lane++) {
    for (const side of ['warden', 'player']) {
      const r = laneRect(side, lane);
      const isAffinity = lane === game.affinityLane;
      ctx.fillStyle = isAffinity ? 'rgba(255,217,77,0.13)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 18);
      ctx.fill();
      ctx.lineWidth = isAffinity ? 3 : 1.5;
      ctx.strokeStyle = isAffinity ? 'rgba(255,217,77,0.85)' : 'rgba(255,255,255,0.22)';
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LANE ${lane + 1}`, LANE_X[lane], 320);
    if (lane === game.affinityLane) {
      const el = ELEMENTS[game.affinityElement];
      elementShape(ctx, el.shape, LANE_X[lane] - 62, 314, 11, el.color);
      ctx.fillStyle = '#ffd94d';
      ctx.font = '800 14px Georgia, serif';
      ctx.fillText(`${el.name} +1 ATK`, LANE_X[lane] + 16, 320);
    }
  }
}

function drawPortrait(ctx, x, y, name, life, maxLife, isWarden, active) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 58, 0, Math.PI * 2);
  const grad = ctx.createLinearGradient(x, y - 58, x, y + 58);
  if (isWarden) { grad.addColorStop(0, '#5b2a7a'); grad.addColorStop(1, '#24103d'); }
  else { grad.addColorStop(0, '#1d6f8e'); grad.addColorStop(1, '#0d2f45'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = active ? 6 : 4;
  ctx.strokeStyle = active ? '#ffd94d' : '#c9974f';
  ctx.stroke();
  ctx.clip();
  // hooded figure / masked warden, drawn from simple shapes
  ctx.fillStyle = isWarden ? '#12081f' : '#0a2033';
  ctx.beginPath();
  ctx.moveTo(x - 44, y + 58);
  ctx.quadraticCurveTo(x - 40, y - 6, x, y - 34);
  ctx.quadraticCurveTo(x + 40, y - 6, x + 44, y + 58);
  ctx.fill();
  ctx.fillStyle = isWarden ? '#e8ddff' : '#f2c99a';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 21, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isWarden ? '#7a2ea0' : '#173a52';
  ctx.beginPath();
  ctx.ellipse(x - 8, y - 6, 4, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 8, y - 6, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isWarden) elementShape(ctx, 'bolt', x, y - 34, 13, '#dcbcff');
  else elementShape(ctx, 'flame', x, y - 34, 12, '#ffb37a');
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '900 21px Georgia, serif';
  ctx.fillText(name, x, y + 86);
  // life bar + big number
  const bw = 150;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - bw / 2, y + 96, bw, 24, 12);
  ctx.fill();
  ctx.fillStyle = life > maxLife * 0.35 ? '#e8452c' : '#ff2e2e';
  const frac = Math.max(0, life / maxLife);
  if (frac > 0) {
    roundRect(ctx, x - bw / 2 + 3, y + 99, (bw - 6) * frac, 18, 9);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText(`♥ ${Math.max(0, life)} / ${maxLife}`, x, y + 115);
}

function drawEnergy(ctx, x, y, energy, maxEnergy) {
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('ENERGY', x, y - 12);
  for (let i = 0; i < maxEnergy; i++) {
    ctx.beginPath();
    ctx.arc(x + 14 + i * 29, y + 12, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < energy ? '#2f9df4' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d9f2ff';
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(`${energy}/${maxEnergy}`, x + 14, y + 52);
}

function drawButton(ctx, rect, label, enabled, accent = '#e8a13a') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (enabled) { grad.addColorStop(0, accent); grad.addColorStop(1, '#9c5a12'); }
  else { grad.addColorStop(0, '#5a5a66'); grad.addColorStop(1, '#33333c'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = enabled ? '#ffe9a8' : '#888';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  let fontSize = Math.min(30, rect.h * 0.44);
  ctx.font = `900 ${fontSize}px Georgia, serif`;
  while (ctx.measureText(label).width > rect.w - 18 && fontSize > 10) {
    fontSize -= 1;
    ctx.font = `900 ${fontSize}px Georgia, serif`;
  }
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + fontSize * 0.36);
  ctx.restore();
}

export function drawMatch(ctx, game, anim) {
  drawTable(ctx, game);
  const playerTurn = game.phase === 'player';
  drawPortrait(ctx, 128, 118, 'THE WARDEN', game.warden.life, game.warden.maxLife, true, !playerTurn);
  drawPortrait(ctx, 128, 512, 'YOU', game.player.life, game.player.maxLife, false, playerTurn);
  // warden hand backs and deck
  game.warden.hand.forEach((_, i) => {
    drawCardBack(ctx, 470 + i * 62, 42, 54, 76);
  });
  drawCardBack(ctx, 1052, 42, 62, 88);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Deck ${game.warden.deck.length}`, 1083, 152);
  drawCardBack(ctx, 1052, 540, 62, 88);
  ctx.fillText(`Deck ${game.player.deck.length}`, 1083, 650);
  // intent bubble
  if (game.intent) {
    const el = ELEMENTS[game.intent.element];
    ctx.fillStyle = 'rgba(16,10,34,0.88)';
    roundRect(ctx, 372, 124, 536, 36, 18);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = el.color;
    ctx.stroke();
    elementShape(ctx, el.shape, 402, 142, 12, el.color);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.intent.text, 652, 149);
  }
  // board creatures
  for (const side of ['warden', 'player']) {
    game[side].lanes.forEach((creature, lane) => {
      if (!creature) return;
      const r = laneRect(side, lane);
      let { x, y } = r;
      const lunge = anim?.lunge;
      if (lunge && lunge.side === side && lunge.lane === lane) {
        const t = Math.sin(Math.min(1, lunge.t) * Math.PI);
        y += (side === 'player' ? -1 : 1) * 74 * t;
        x += (LANE_X[lunge.targetLane] - LANE_X[lane]) * 0.55 * t;
      }
      drawCard(ctx, creature.card, x, y, r.w, r.h, {
        atk: creature.atk + (lane === game.affinityLane && creature.card.element === game.affinityElement ? 1 : 0),
        hp: creature.hp,
        maxHp: creature.maxHp,
        resting: side === 'player' && !creature.ready && playerTurn,
      });
      if (creature.hurt > 0) {
        ctx.fillStyle = `rgba(255,60,40,${creature.hurt * 0.4})`;
        roundRect(ctx, x, y, r.w, r.h, 14);
        ctx.fill();
      }
    });
  }
  // turn + log
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`TURN ${Math.max(1, game.turn)}`, 44, 360);
  ctx.fillStyle = playerTurn ? '#8dffb0' : '#dcbcff';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText(playerTurn ? 'Your move' : 'Warden moves…', 44, 388);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'italic 600 18px Georgia, serif';
  wrapText(ctx, game.log, 44, 420, 250, 23, 4);
  // energy + end turn
  drawEnergy(ctx, 1046, 316, game.player.energy, game.player.maxEnergy);
  drawButton(ctx, BUTTONS.endTurn, 'END TURN ▸', playerTurn && !game.busy);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Click a card, then a lane', 1150, 492);
  ctx.fillText('Keys 1–8 · Q W E lanes · Enter ends', 1150, 514);
  // player hand
  game.player.hand.forEach((card, i) => {
    const r = handCardRect(i, game.player.hand.length);
    const playable = playerTurn && card.cost <= game.player.energy
      && (card.kind !== 'creature' || game.player.lanes.some((c) => !c));
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      selected: game.selected === i,
      playable,
      dim: playerTurn && !playable,
      lift: game.hover === i || game.selected === i ? 26 : 0,
    });
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h - 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), r.x + r.w / 2, r.y + r.h);
  });
  drawButton(ctx, BUTTONS.mute, game.muted ? 'SOUND OFF' : 'SOUND ON', true, '#3a6ea8');
  drawButton(ctx, BUTTONS.help, 'HELP', true, '#3a6ea8');
  if (game.banner && game.time < game.bannerUntil) {
    ctx.fillStyle = 'rgba(16,10,34,0.82)';
    roundRect(ctx, 390, 300, 500, 64, 20);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd94d';
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, 640, 343);
  }
  if (game.help) drawHelp(ctx);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,6,20,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#171126';
  roundRect(ctx, 290, 90, 700, 540, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c9974f';
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOW TO DUEL', 640, 150);
  const lines = [
    'Play creatures into your 3 lanes. At END TURN they attack',
    'across their lane — or the hero behind an empty lane.',
    'A GUARD creature pulls every enemy attack onto itself.',
    'SWIFT creatures attack the turn they are played; others rest.',
    'Second card of one element in a turn: RESONANCE +1/+1.',
    'The glowing lane grants +1 ATK to its element each round.',
    'Read the Warden\'s INTENT bubble and counter it.',
    'Energy grows each turn. Reduce the Warden to 0 life!',
    '',
    'Mouse: click card, click lane.  Keys: 1–8 select,',
    'Q / W / E choose lane, Enter end turn, H help, M mute.',
  ];
  ctx.fillStyle = '#efe9ff';
  ctx.font = '600 22px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 205 + i * 34));
  ctx.fillStyle = '#8dffb0';
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText('Press H or click HELP to close', 640, 600);
}

export function drawTitle(ctx, game) {
  const bg = ctx.createRadialGradient(640, 300, 80, 640, 360, 860);
  bg.addColorStop(0, '#1d4d33');
  bg.addColorStop(0.6, '#0d2f22');
  bg.addColorStop(1, '#04170f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#4a2c17';
  roundRect(ctx, 14, 14, W - 28, H - 28, 46);
  ctx.stroke();
  // fanned showcase cards
  const showcase = ['prism-phoenix', 'wave-knight', 'tempest-drake', 'ancient-oak', 'magma-brute'];
  showcase.forEach((id, i) => {
    const card = CARD_LIBRARY.find((c) => c.id === id);
    ctx.save();
    ctx.translate(640 + (i - 2) * 168, 318 + Math.abs(i - 2) * 16);
    ctx.rotate((i - 2) * 0.09);
    drawCard(ctx, card, -73, -102, HAND_CARD.w, HAND_CARD.h, {});
    ctx.restore();
  });
  ctx.textAlign = 'center';
  ctx.font = '900 86px Georgia, serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10,6,24,0.9)';
  ctx.strokeText('EMBER TIDE DUEL', 640, 118);
  const titleGrad = ctx.createLinearGradient(300, 40, 980, 130);
  titleGrad.addColorStop(0, '#ffb37a');
  titleGrad.addColorStop(0.5, '#ffd94d');
  titleGrad.addColorStop(1, '#9fe2ff');
  ctx.fillStyle = titleGrad;
  ctx.fillText('EMBER TIDE DUEL', 640, 118);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 700 25px Georgia, serif';
  ctx.fillText('Three lanes. Four elements. One Warden to outwit.', 640, 158);
  drawButton(ctx, BUTTONS.play, '▶  PLAY THE DUEL', true);
  const labels = ['Novice', 'Adept', 'Warden'];
  labels.forEach((label, i) => {
    const active = game.difficulty === label.toLowerCase();
    drawButton(ctx, difficultyRect(i), label, true, active ? '#2e9e5b' : '#3a6ea8');
  });
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Mouse + keyboard · H for help · M for sound', 640, 648);
  if (game.help) drawHelp(ctx);
}

export function drawEnd(ctx, game, won) {
  drawMatch(ctx, game, null);
  ctx.fillStyle = won ? 'rgba(24,40,8,0.72)' : 'rgba(30,6,18,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 96px Georgia, serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,6,24,0.92)';
  const headline = won ? 'VICTORY!' : 'DEFEAT';
  ctx.strokeText(headline, 640, 238);
  ctx.fillStyle = won ? '#ffd94d' : '#ff7a8a';
  ctx.fillText(headline, 640, 238);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillText(won ? 'The Warden bows. The table is yours.' : 'The Warden keeps the table… this time.', 640, 292);
  // final life totals, big and readable
  ctx.font = '900 40px Georgia, serif';
  ctx.fillStyle = '#8dffb0';
  ctx.fillText(`YOU ♥ ${Math.max(0, game.player.life)}`, 470, 372);
  ctx.fillStyle = '#ff9aa8';
  ctx.fillText(`WARDEN ♥ ${Math.max(0, game.warden.life)}`, 820, 372);
  ctx.fillStyle = '#efe9ff';
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText(
    `${game.turn} turns · ${game.stats.cardsPlayed} cards played · ${game.stats.damageDealt} hero damage · ${game.stats.creaturesLost} creatures lost`,
    640, 428,
  );
  const hero = CARD_LIBRARY.find((c) => c.id === (won ? 'prism-phoenix' : 'void-leviathan'));
  drawCard(ctx, hero, 640 - 62, 448, 124, 156, {});
  drawButton(ctx, { ...BUTTONS.again, y: 622 }, '↻  PLAY AGAIN', true);
}
