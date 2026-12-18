// The Warden: a readable opponent. Its intent is telegraphed a turn ahead
// (the element and lane it means to strike), and its plays follow plain
// priorities a player can learn and counter: guard the open lane, remove
// the biggest threat, heal when low, otherwise build the board.

export function planIntent(game) {
  const hand = game.warden.hand.filter((c) => c.cost <= Math.min(7, 3 + game.turn));
  if (!hand.length) return { element: 'prism', lane: 1, text: 'The Warden waits…' };
  const best = [...hand].sort((a, b) => b.cost - a.cost)[0];
  const openLane = game.player.lanes.findIndex((c) => !c);
  const lane = best.kind === 'creature'
    ? game.warden.lanes.findIndex((c) => !c)
    : (openLane >= 0 ? openLane : 1);
  return {
    element: best.element,
    lane: lane >= 0 ? lane : 1,
    text: `Intent: ${best.element} ${best.kind === 'creature' ? 'creature' : 'spell'} → lane ${(lane >= 0 ? lane : 1) + 1}`,
  };
}

function scorePlay(game, card, lane) {
  const warden = game.warden;
  const player = game.player;
  let score = card.cost * 2;
  if (card.kind === 'creature') {
    score += card.atk + card.hp * 0.7;
    if (card.keywords.includes('guard') && player.lanes.some((c) => c && c.ready)) score += 4;
    if (card.keywords.includes('swift')) score += 2;
    if (lane === game.affinityLane && card.element === game.affinityElement) score += 2;
    if (player.lanes[lane] && card.atk >= player.lanes[lane].hp) score += 3;
  } else {
    if (card.damage) {
      const target = player.lanes[lane];
      if (target && card.damage >= target.hp) score += target.atk + 4;
      else if (!target) score += card.damage + (player.life <= 10 ? 5 : 0);
      else score += 1;
    }
    if (card.damageAll) score += player.lanes.filter(Boolean).length * 3;
    if (card.heal) score += warden.life <= 14 ? 8 : 1;
  }
  if (warden.playedThisTurn.some((p) => p.element === card.element)) score += 2;
  return score;
}

// Returns the Warden's next play, or null when it should stop playing.
export function chooseAiPlay(game) {
  const warden = game.warden;
  let best = null;
  warden.hand.forEach((card, handIndex) => {
    if (card.cost > warden.energy) return;
    const lanes = card.kind === 'creature'
      ? [0, 1, 2].filter((lane) => !warden.lanes[lane])
      : card.damage ? [0, 1, 2] : [1];
    for (const lane of lanes) {
      const score = scorePlay(game, card, lane) + (game.difficulty === 'novice' ? game.rng() * 6 : 0);
      if (!best || score > best.score) best = { handIndex, lane, score };
    }
  });
  return best;
}
