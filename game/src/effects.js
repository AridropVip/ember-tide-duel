// Particles and floating combat text: embers on the title screen, bursts
// when a creature falls, damage numbers that rise and fade.

import { ELEMENTS } from './cards.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
  }

  burst(x, y, element, count = 26) {
    const color = ELEMENTS[element]?.color || '#ffffff';
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 220;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.6 + Math.random() * 0.7,
        age: 0,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  embers(width, height) {
    if (Math.random() < 0.5) {
      this.particles.push({
        x: Math.random() * width,
        y: height + 8,
        vx: -12 + Math.random() * 24,
        vy: -28 - Math.random() * 46,
        life: 3.5 + Math.random() * 2.5,
        age: 0,
        size: 1.5 + Math.random() * 3,
        color: Math.random() < 0.7 ? '#ffb37a' : '#9fe2ff',
      });
    }
  }

  floatText(x, y, text, color = '#ffffff', size = 34) {
    this.floaters.push({ x, y, text, color, size, age: 0, life: 1.15 });
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  update(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 130 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floaters) {
      f.age += dt;
      f.y -= 46 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
    this.shake = Math.max(0, this.shake - dt * 26);
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
      ctx.font = `900 ${f.size}px Georgia, serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10,8,20,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
