// Lantern Cove entry point: canvas setup, input, and the main loop.
import { newGame, startCast, releaseCast, hookAttempt, update, nextDay, buyRod, buyBait, BAITS, VIEW } from './game.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let game = shot ? stageShot(shot) : newGame((Math.random() * 1e9) | 0);

function press() {
  if (game.phase === 'title') { game.phase = 'idle'; return; }
  if (game.phase === 'summary') { nextDay(game); return; }
  if (game.shopOpen || game.logOpen) return;
  if (game.phase === 'idle') startCast(game);
  else if (game.phase === 'bite' || game.phase === 'waiting') hookAttempt(game);
  else if (game.phase === 'fight' && game.fight) game.fight.reeling = true;
}

function release() {
  if (game.phase === 'charging') releaseCast(game);
  if (game.phase === 'fight' && game.fight) game.fight.reeling = false;
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); press(); }
  if (e.code === 'KeyM') setMuted(!isMuted());
  if (e.code === 'KeyB' && game.phase !== 'title') { game.shopOpen = !game.shopOpen; game.logOpen = false; }
  if (e.code === 'KeyL' && game.phase !== 'title') { game.logOpen = !game.logOpen; game.shopOpen = false; }
  if (game.shopOpen && e.code.startsWith('Digit')) {
    const n = Number(e.code.slice(5));
    if (n === 1) buyRod(game);
    else if (n >= 2 && n <= 5) buyBait(game, BAITS[n - 2]);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') release();
});
canvas.addEventListener('mousedown', press);
window.addEventListener('mouseup', release);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(game, dt);
  else game.time += dt;
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
