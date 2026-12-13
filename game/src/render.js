// Lantern Cove rendering: sky by hour, layered water, pier and angler,
// fish silhouettes by species, rod bend and line tension, HUD, log, shop.
import { VIEW, RODS, BAITS, timeOfDay } from './game.js';
import { ZONES } from './species.js';
import { isMuted } from './audio.js';

const SKIES = {
  dawn: ['#2c3a5e', '#c96f4a', '#f2c184'],
  day: ['#7db8d9', '#bfe3f0', '#eaf7fb'],
  dusk: ['#3a2f5e', '#b85a6b', '#f0a868'],
  night: ['#10182e', '#1d2a4a', '#2c3a5e'],
};

export function draw(ctx, g) {
  drawSky(ctx, g);
  drawWater(ctx, g);
  drawAmbientFish(ctx, g);
  drawPierAndAngler(ctx, g);
  drawLineAndBobber(ctx, g);
  if (g.phase === 'fight' && g.fight) drawFightingFish(ctx, g);
  drawParticles(ctx, g);
  drawHud(ctx, g);
  if (g.phase === 'charging') drawPowerMeter(ctx, g);
  if (g.phase === 'fight') drawTensionMeter(ctx, g);
  if (g.phase === 'bite') drawBiteMarker(ctx, g);
  if (g.catchCard) drawCatchCard(ctx, g);
  if (g.shopOpen) drawShop(ctx, g);
  if (g.logOpen) drawLog(ctx, g);
  if (g.phase === 'title') drawTitle(ctx, g);
  if (g.phase === 'summary') drawSummary(ctx, g);
  if (g.messageTimer > 0 && g.phase !== 'title') drawMessage(ctx, g);
}

function drawSky(ctx, g) {
  const sky = SKIES[timeOfDay(g)];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, sky[0]); grad.addColorStop(0.62, sky[1]); grad.addColorStop(1, sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.waterY);
  const sunX = 180 + g.dayFrac * 920;
  const sunY = VIEW.waterY - 40 - Math.sin(Math.min(1, g.dayFrac) * Math.PI) * 170;
  ctx.fillStyle = timeOfDay(g) === 'night' ? '#e8ecf4' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, timeOfDay(g) === 'night' ? 24 : 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,200,0.25)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 58, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(40,52,80,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, VIEW.waterY - 46 - Math.sin(x * 0.011 + 2) * 30 - (x > 900 ? 26 : 0));
  }
  ctx.lineTo(VIEW.width, VIEW.waterY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + g.time * 6) % 1400) - 60;
    const cy = 52 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 15, 0, 0, 6.29);
    ctx.ellipse(cx + 38, cy + 5, 42, 12, 0, 0, 6.29);
    ctx.fill();
  }
}

function drawWater(ctx, g) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  grad.addColorStop(0, '#2e7d9b'); grad.addColorStop(0.4, '#1d5a7d'); grad.addColorStop(1, '#0e3350');
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 24) {
      const y = VIEW.waterY + 14 + row * 34 + Math.sin(x * 0.02 + g.time * 1.6 + row) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('REED SHALLOWS', 360, VIEW.height - 18);
  ctx.fillText('LANTERN CHANNEL', 640, VIEW.height - 18);
  ctx.fillText('THE DEEP HOLE', 1010, VIEW.height - 18);
  drawReeds(ctx, g, 300); drawReeds(ctx, g, 470);
  ctx.fillStyle = 'rgba(20,40,60,0.5)';
  ctx.beginPath(); ctx.ellipse(1080, VIEW.height - 60, 170, 60, 0, 0, 6.29); ctx.fill();
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.life * 0.55)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, VIEW.waterY + 8, r.r, r.r * 0.28, 0, 0, 6.29); ctx.stroke();
  }
}

function drawReeds(ctx, g, baseX) {
  ctx.strokeStyle = '#3f7d4e';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    const x = baseX + i * 17;
    const sway = Math.sin(g.time * 1.3 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY + 46);
    ctx.quadraticCurveTo(x + sway, VIEW.waterY - 30, x + sway * 1.8, VIEW.waterY - 74 - (i % 3) * 16);
    ctx.stroke();
  }
}

export function drawFishShape(ctx, sp, x, y, size, dir, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * size, size);
  ctx.globalAlpha = alpha;
  if (sp.shape === 'boot') {
    ctx.fillStyle = sp.body;
    ctx.fillRect(-0.25, -0.55, 0.42, 0.85);
    ctx.fillRect(-0.25, 0.18, 0.85, 0.3);
    ctx.fillStyle = sp.fin;
    ctx.fillRect(-0.25, 0.42, 0.85, 0.12);
    ctx.restore();
    return;
  }
  if (sp.glow) {
    ctx.fillStyle = 'rgba(255,200,80,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, 1.15, 0, 6.29); ctx.fill();
  }
  const len = sp.shape === 'eel' ? 1.5 : sp.shape === 'pike' ? 1.35 : 1;
  const tall = sp.shape === 'deep' ? 0.52 : sp.shape === 'eel' ? 0.2 : 0.38;
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.82, 0);
  ctx.lineTo(-len * 1.25, -tall * 0.95);
  ctx.lineTo(-len * 1.18, 0);
  ctx.lineTo(-len * 1.25, tall * 0.95);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.1, -tall * 0.8);
  ctx.lineTo(0.28, -tall * 1.5);
  ctx.lineTo(0.5, -tall * 0.72);
  ctx.closePath(); ctx.fill();
  const bodyGrad = ctx.createLinearGradient(0, -tall, 0, tall);
  bodyGrad.addColorStop(0, sp.body); bodyGrad.addColorStop(1, sp.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len, tall, 0, 0, 6.29);
  ctx.fill();
  if (sp.stripes) {
    ctx.fillStyle = 'rgba(40,60,30,0.45)';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 0.3 - 0.06, -tall * 0.9, 0.12, tall * 1.8);
  }
  if (sp.spots) {
    ctx.fillStyle = 'rgba(255,240,220,0.8)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-0.6 + (i % 3) * 0.5, -tall * 0.4 + Math.floor(i / 3) * tall * 0.4, 0.07, 0, 6.29);
      ctx.fill();
    }
  }
  if (sp.patches) {
    ctx.fillStyle = '#d95f43';
    ctx.beginPath(); ctx.ellipse(-0.25, -tall * 0.3, 0.34, tall * 0.55, 0.4, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0.45, tall * 0.25, 0.26, tall * 0.45, -0.3, 0, 6.29); ctx.fill();
  }
  if (sp.shape === 'catfish') {
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = 0.05;
    for (const dy of [-0.16, 0, 0.16]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.9, dy);
      ctx.quadraticCurveTo(len * 1.25, dy * 2.2, len * 1.45, dy * 3);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(len * 0.62, -tall * 0.25, 0.09, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.65, -tall * 0.32, 0.035, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawAmbientFish(ctx, g) {
  for (const f of g.ambientFish) {
    const y = VIEW.waterY + 40 + f.depth * (VIEW.height - VIEW.waterY - 110)
      + Math.sin(g.time * 1.8 + f.phase) * 7;
    drawFishShape(ctx, f.sp, f.x, y, 26 + f.depth * 16, f.dir, 0.5);
  }
}

function rodTip(g) {
  const bend = g.phase === 'fight' && g.fight ? g.fight.tension * 46
    : g.phase === 'charging' ? -g.power * 26 : 6;
  return { x: VIEW.pierX + 118 - bend * 0.4, y: VIEW.waterY - 196 + bend };
}

function drawPierAndAngler(ctx, g) {
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(0, VIEW.waterY + 26, VIEW.pierX + 60, 16);
  ctx.fillStyle = '#5f452c';
  for (let x = 16; x < VIEW.pierX + 50; x += 52) ctx.fillRect(x, VIEW.waterY + 40, 13, 120);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < VIEW.pierX + 60; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, VIEW.waterY + 26); ctx.lineTo(x, VIEW.waterY + 42); ctx.stroke();
  }
  const ax = VIEW.pierX - 6, ay = VIEW.waterY + 26;
  ctx.strokeStyle = '#33415e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 12, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax + 16, ay); ctx.stroke();
  ctx.strokeStyle = '#b8543f'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax, ay - 104); ctx.lineTo(ax + 4, ay - 50); ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(ax + 6, ay - 122, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath(); ctx.ellipse(ax + 6, ay - 132, 26, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(ax - 8, ay - 146, 28, 15);
  const tip = rodTip(g);
  const hand = { x: ax + 34, y: ay - 88 };
  ctx.strokeStyle = '#b8543f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 4, ay - 96); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 22);
  ctx.quadraticCurveTo(hand.x + 70, hand.y - 88, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.arc(56, VIEW.waterY - 66 + Math.sin(g.time * 2) * 3, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(247,201,72,0.28)';
  ctx.beginPath(); ctx.arc(56, VIEW.waterY - 66, 30, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(56, VIEW.waterY + 26); ctx.lineTo(56, VIEW.waterY - 82); ctx.stroke();
}

function drawLineAndBobber(ctx, g) {
  const tip = rodTip(g);
  let end = null;
  if (g.phase === 'fight' && g.fight) {
    end = { x: g.fight.fishX, y: VIEW.waterY + 30 + g.fight.fishDepth * 330 };
  } else if (g.bobber) {
    const dip = g.phase === 'bite' ? 16 : g.phase === 'waiting' ? Math.sin(g.time * 3.2) * 3 : 0;
    end = { x: g.bobber.x, y: g.bobber.y + dip };
  }
  if (!end) return;
  const tension = g.phase === 'fight' && g.fight ? g.fight.tension : 0.15;
  const sag = (1 - Math.min(1, tension)) * 60;
  ctx.strokeStyle = tension > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = tension > 0.85 ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();
  if (g.bobber && g.phase !== 'fight') {
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.arc(end.x, end.y, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(end.x, end.y, 8, 0, Math.PI); ctx.fill();
  }
}

function drawFightingFish(ctx, g) {
  const f = g.fight;
  const y = VIEW.waterY + 30 + f.fishDepth * 330;
  const size = 30 + g.fish.weight * 7;
  drawFishShape(ctx, g.fish.species, f.fishX, y, size, f.runDir > 0 ? 1 : -1, 0.92);
  if (f.fishDepth < 0.24 && Math.random() < 0.3) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(f.fishX, VIEW.waterY + 8, 30, 7, 0, 0, 6.29); ctx.fill();
  }
}

function drawParticles(ctx, g) {
  ctx.fillStyle = 'rgba(230,246,255,0.9)';
  for (const p of g.particles) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 6.29); ctx.fill();
  }
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(13,26,40,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(247,201,72,0.5)';
  ctx.lineWidth = 1.6; ctx.stroke();
}

function drawHud(ctx, g) {
  panel(ctx, 18, 16, 430, 86);
  ctx.fillStyle = '#f7c948';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('Lantern Cove', 36, 52);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 16px Georgia, serif';
  const tod = timeOfDay(g);
  ctx.fillText(`Day ${g.day} · ${tod[0].toUpperCase() + tod.slice(1)} · ${g.dayCatches} caught · ${g.dayEarnings} coins today`, 36, 80);
  panel(ctx, 884, 16, 378, 86);
  ctx.fillStyle = '#f7c948';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`🪙 ${g.coins}`, 904, 50);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText(`${RODS[g.rodTier].name} · ${BAITS.find(b => b.id === g.bait).name}`, 904, 78);
  ctx.fillText(isMuted() ? 'M sound off' : 'M sound on', 1150, 50);
  const bx = 884, bw = 378;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(bx, 112, bw, 12, 6); ctx.fill();
  const dayGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  dayGrad.addColorStop(0, '#f2a65a'); dayGrad.addColorStop(0.5, '#ffe9a8'); dayGrad.addColorStop(1, '#5a4a8e');
  ctx.fillStyle = dayGrad;
  ctx.beginPath(); ctx.roundRect(bx, 112, bw * Math.min(1, g.dayFrac), 12, 6); ctx.fill();
  ctx.fillStyle = 'rgba(13,26,40,0.72)';
  ctx.beginPath(); ctx.roundRect(18, VIEW.height - 52, 700, 38, 10); ctx.fill();
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('Hold SPACE / mouse: charge cast · release to cast · SPACE on the plunge: hook · hold to reel, ease when it runs · B shop · L log', 32, VIEW.height - 28);
  if (g.log.length) {
    panel(ctx, 884, 140, 378, 30 + Math.min(5, g.log.length) * 30, 0.68);
    ctx.fillStyle = '#f7c948';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText("TODAY'S CATCH LOG", 904, 164);
    ctx.font = '600 15px Georgia, serif';
    g.log.slice(0, 5).forEach((entry, i) => {
      ctx.fillStyle = entry.trophy ? '#ffd970' : '#dcebf5';
      ctx.fillText(`${entry.species.name} — ${entry.weight.toFixed(2)} kg · ${entry.value} coins`,
        904, 192 + i * 30);
    });
  }
}

function drawPowerMeter(ctx, g) {
  const x = 440, y = 120, w = 400;
  panel(ctx, x - 16, y - 38, w + 32, 84);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('CAST POWER — release to throw', x, y - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 22, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.55, '#f7c948'); grad.addColorStop(1, '#e2574c');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w * g.power, 22, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 13px Georgia, serif';
  const zone = g.power * RODS[g.rodTier].cast < 0.38 ? 'Reed Shallows'
    : g.power * RODS[g.rodTier].cast < 0.72 ? 'Lantern Channel' : 'The Deep Hole';
  ctx.fillText(`landing: ${zone}`, x, y + 42);
}

function drawTensionMeter(ctx, g) {
  const f = g.fight;
  const x = 440, y = 108, w = 400;
  panel(ctx, x - 16, y - 40, w + 32, 104);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(f.reeling ? 'REELING...' : 'LINE TENSION — hold to reel, ease on the run', x, y - 14);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 20, 8); ctx.fill();
  ctx.fillStyle = f.tension > 0.85 ? '#e23b3b' : f.tension > 0.6 ? '#f2a65a' : '#7fd08a';
  ctx.beginPath(); ctx.roundRect(x, y, w * Math.min(1, f.tension), 20, 8); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + w * 0.92, y - 4, 3, 28);
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('snap!', x + w * 0.92 - 12, y + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y + 48, w, 12, 6); ctx.fill();
  ctx.fillStyle = '#7db8d9';
  ctx.beginPath(); ctx.roundRect(x, y + 48, w * (f.stamina / f.maxStamina), 12, 6); ctx.fill();
  ctx.fillStyle = '#dcebf5';
  ctx.fillText('fish stamina', x, y + 78);
}

function drawBiteMarker(ctx, g) {
  const x = g.bobber.x, y = VIEW.waterY - 58 + Math.sin(g.time * 14) * 5;
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x, y + 13);
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('STRIKE!', x, y - 40);
  ctx.textAlign = 'left';
}

function drawCatchCard(ctx, g) {
  const f = g.catchCard.fish;
  const x = 390, y = 210, w = 500, h = 300;
  panel(ctx, x, y, w, h, 0.9);
  ctx.fillStyle = f.trophy ? '#ffd970' : '#f7c948';
  ctx.font = '700 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(f.trophy ? '★ TROPHY CATCH ★' : 'CAUGHT!', x + w / 2, y + 46);
  drawFishShape(ctx, f.species, x + w / 2, y + 140, 62 + f.weight * 8, 1, 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText(f.species.name, x + w / 2, y + 222);
  ctx.font = '600 20px Georgia, serif';
  ctx.fillStyle = '#dcebf5';
  ctx.fillText(`${f.weight.toFixed(2)} kg · ${f.length.toFixed(0)} cm · ${f.species.rarity}`, x + w / 2, y + 254);
  ctx.fillStyle = '#ffd970';
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(`+ ${f.value} coins`, x + w / 2, y + 288);
  ctx.textAlign = 'left';
}

function drawShop(ctx, g) {
  const x = 340, y = 150, w = 600, h = 430;
  panel(ctx, x, y, w, h, 0.94);
  ctx.fillStyle = '#f7c948';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText("Pier Hut — gear & bait", x + 30, y + 50);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText(`You have ${g.coins} coins. Keys 1-5 buy, B closes.`, x + 30, y + 82);
  const next = RODS[g.rodTier + 1];
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(next
    ? `1 · ${next.name} — ${next.price} coins (farther cast, stronger line)`
    : `1 · ${RODS[g.rodTier].name} — the finest rod, already yours`, x + 30, y + 132);
  BAITS.forEach((bait, i) => {
    const owned = g.ownedBaits.includes(bait.id);
    ctx.fillStyle = g.bait === bait.id ? '#ffd970' : '#ffffff';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(`${i + 2} · ${bait.name}${owned ? (g.bait === bait.id ? ' — in use' : ' — owned') : ` — ${bait.price} coins`}`,
      x + 30, y + 188 + i * 58);
    ctx.fillStyle = '#a9c4d8';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText(bait.note, x + 62, y + 212 + i * 58);
  });
}

function drawLog(ctx, g) {
  const x = 340, y = 130, w = 600, h = 470;
  panel(ctx, x, y, w, h, 0.94);
  ctx.fillStyle = '#f7c948';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('Catch log', x + 30, y + 50);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 17px Georgia, serif';
  if (!g.log.length) ctx.fillText('No catches yet. The cove is waiting.', x + 30, y + 96);
  g.log.slice(0, 11).forEach((entry, i) => {
    ctx.fillStyle = entry.trophy ? '#ffd970' : '#ffffff';
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText(`Day ${entry.day} ${entry.time} · ${entry.species.name} — ${entry.weight.toFixed(2)} kg, ${entry.length.toFixed(0)} cm · ${entry.value} coins`,
      x + 30, y + 96 + i * 34);
  });
  ctx.fillStyle = '#a9c4d8';
  ctx.fillText('L closes', x + 30, y + h - 24);
}

function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(10,20,34,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd970';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillText('Lantern Cove', VIEW.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('One pier, one rod, and everything the water is hiding.', VIEW.width / 2, 268);
  ctx.font = '600 21px Georgia, serif';
  ctx.fillStyle = '#dcebf5';
  const lines = [
    'Hold SPACE to charge your cast, release to throw into shallows, channel or deep.',
    'Watch the bobber: nibbles tease, the plunge is the bite. Strike on the plunge!',
    'Hold to reel, ease off when the fish runs — a snapped line feeds no one.',
    'Species keep their own hours and depths. Earn coins, buy gear, chase the Golden Carp.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 340 + i * 36));
  ctx.fillStyle = '#ffd970';
  ctx.font = '700 30px Georgia, serif';
  if (Math.sin(g.time * 3) > -0.4) ctx.fillText('Press SPACE to start fishing', VIEW.width / 2, 560);
  ctx.textAlign = 'left';
}

function drawSummary(ctx, g) {
  ctx.fillStyle = 'rgba(10,20,34,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 390, y = 170, w = 500, h = 400;
  panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd970';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText(`Day ${g.day} — dusk settles`, x + w / 2, y + 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 23px Georgia, serif';
  ctx.fillText(`${g.dayCatches} fish caught`, x + w / 2, y + 126);
  ctx.fillText(`${g.dayEarnings} coins earned today`, x + w / 2, y + 166);
  if (g.bestFish) {
    ctx.fillText(`Best: ${g.bestFish.species.name}, ${g.bestFish.weight.toFixed(2)} kg`, x + w / 2, y + 206);
    drawFishShape(ctx, g.bestFish.species, x + w / 2, y + 268, 52, 1, 1);
  }
  const grade = g.dayEarnings >= 160 ? 'S — legend of the cove'
    : g.dayEarnings >= 90 ? 'A — a fine day'
    : g.dayEarnings >= 45 ? 'B — supper and then some'
    : g.dayEarnings >= 15 ? 'C — the fish were smarter' : 'D — the boot sends regards';
  ctx.fillStyle = '#ffd970';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(grade, x + w / 2, y + 340);
  ctx.fillStyle = '#dcebf5';
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText('Press SPACE for the next dawn', x + w / 2, y + 378);
  ctx.textAlign = 'left';
}

function drawMessage(ctx, g) {
  ctx.font = '600 20px Georgia, serif';
  const w = ctx.measureText(g.message).width + 44;
  const x = (VIEW.width - w) / 2;
  panel(ctx, x, 648, w, 46, 0.85);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(g.message, VIEW.width / 2, 678);
  ctx.textAlign = 'left';
}
