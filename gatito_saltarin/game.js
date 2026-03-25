const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const GRAVITY = 0.55;
const JUMP_FORCE = -12;
const HOLD_BONUS = -0.4;
const MAX_HOLD = 14;
const GROUND_Y = 240;
const W = 800, H = 300;

let state = 'title';
let score = 0, best = 0, lives = 3, level = 1;
let frameCount = 0, speed = 4, obstacleTimer = 0, obstacleInterval = 90;
let jumpHeld = false, jumpHoldFrames = 0;
let bgOffset = 0;
let particles = [], stars = [], clouds = [];
let bannerTimer = 0;

const cat = {
  x: 100, y: GROUND_Y, vy: 0,
  w: 40, h: 40,
  onGround: true,
  animFrame: 0, animTimer: 0,
  dead: false, deadTimer: 0
};

let obstacles = [];

const LEVELS = [
  {
    name: 'NIVEL 1\nEL JARDÍN',
    bgColor: ['#87CEEB', '#c8f0a0'],
    groundColor: '#5a9e32',
    groundPattern: '#4a8a22',
    obstacleTypes: ['pot', 'flower', 'stone'],
    baseSpeed: 4,
    obstacleInterval: 90,
    scoreToNext: 300,
  },
  {
    name: 'NIVEL 2\nLA CASA',
    bgColor: ['#f0dcc8', '#d4a86a'],
    groundColor: '#8b6b3d',
    groundPattern: '#7a5c2e',
    obstacleTypes: ['box', 'yarn', 'toy'],
    baseSpeed: 5,
    obstacleInterval: 80,
    scoreToNext: 700,
  },
  {
    name: 'NIVEL 3\nLA CIUDAD',
    bgColor: ['#b0c8e8', '#7898b8'],
    groundColor: '#666',
    groundPattern: '#555',
    obstacleTypes: ['cone', 'puddle', 'fire_hydrant'],
    baseSpeed: 6,
    obstacleInterval: 70,
    scoreToNext: 1200,
  },
  {
    name: 'NIVEL 4\nEL ESPACIO',
    bgColor: ['#050520', '#0a0a40'],
    groundColor: '#1a1a4a',
    groundPattern: '#0f0f35',
    obstacleTypes: ['asteroid', 'ufo', 'moon_rock'],
    baseSpeed: 7,
    obstacleInterval: 60,
    scoreToNext: 99999,
  },
];

for (let i = 0; i < 80; i++) {
  stars.push({
    x: Math.random() * W,
    y: Math.random() * H * 0.6,
    r: Math.random() * 1.5 + 0.3,
    twinkle: Math.random() * Math.PI * 2
  });
}

function px(x) { return Math.round(x); }

function drawRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(px(x), px(y), w, h);
}

function drawText(text, x, y, size, color, align = 'left') {
  ctx.font = `${size}px "Press Start 2P", monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, px(x), px(y));
  ctx.textAlign = 'left';
}

function drawCat(x, y, frame, dead) {
  const fur = '#c8a06a', furDark = '#a07840', inner = '#f0c896';
  const eye = '#222', nose = '#e06080';

  ctx.save();
  if (dead) {
    ctx.translate(px(x + 20), px(y + 20));
    ctx.rotate(Math.PI);
    ctx.translate(-20, -20);
  }

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(px(x+20), px(y+40), 18, 5, 0, 0, Math.PI*2);
  ctx.fill();

  const tailWag = Math.sin(frame * 0.3) * 8;
  ctx.strokeStyle = fur; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px(x+4), px(y+30));
  ctx.quadraticCurveTo(px(x-10), px(y+20+tailWag), px(x-4), px(y+10+tailWag));
  ctx.stroke();
  ctx.strokeStyle = furDark; ctx.lineWidth = 2; ctx.stroke();

  drawRect(x+8,  y+16, 24, 22, fur);
  drawRect(x+8,  y+16,  2, 22, furDark);
  drawRect(x+20, y+16,  2, 22, furDark);
  drawRect(x+12, y+22, 14, 14, inner);
  drawRect(x+10, y+4,  22, 18, fur);
  drawRect(x+18, y+4,   2,  8, furDark);

  drawRect(x+10, y+0, 6, 8, fur);
  drawRect(x+26, y+0, 6, 8, fur);
  drawRect(x+12, y+2, 3, 5, '#e08898');
  drawRect(x+27, y+2, 3, 5, '#e08898');

  const eyeOpen = frame < 14;
  drawRect(x+14, y+8, 4, eyeOpen ? 5 : 2, eye);
  drawRect(x+24, y+8, 4, eyeOpen ? 5 : 2, eye);
  if (eyeOpen) {
    drawRect(x+15, y+9, 2, 3, '#44aaff');
    drawRect(x+25, y+9, 2, 3, '#44aaff');
  }

  drawRect(x+18, y+15, 4, 3, nose);
  ctx.strokeStyle = furDark; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px(x+20), px(y+18)); ctx.lineTo(px(x+16), px(y+20));
  ctx.moveTo(px(x+20), px(y+18)); ctx.lineTo(px(x+24), px(y+20));
  ctx.stroke();

  ctx.strokeStyle = '#fff8'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(px(x+10), px(y+14+i*2)); ctx.lineTo(px(x+2),  px(y+12+i*2)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px(x+30), px(y+14+i*2)); ctx.lineTo(px(x+38), px(y+12+i*2)); ctx.stroke();
  }

  const legOff = cat.onGround ? Math.sin(frame * 0.4) * 4 : 0;
  drawRect(x+10, y+34,          8, 8+legOff, furDark);
  drawRect(x+22, y+34,          8, 8-legOff, furDark);
  drawRect(x+10, y+40+legOff,   8, 4, '#5a3820');
  drawRect(x+22, y+40-legOff,   8, 4, '#5a3820');

  ctx.restore();
}

function drawObstacle(obs) {
  const { x, y, type, w, h } = obs;
  switch (type) {
    case 'pot':
      drawRect(x, y+h*0.3, w, h*0.7, '#c06030');
      drawRect(x+w*0.1, y, w*0.8, h*0.35, '#d07040');
      drawRect(x+w*0.2, y+h*0.05, w*0.6, h*0.2, '#88bb44');
      break;
    case 'flower':
      drawRect(x+w*0.4, y+h*0.3, w*0.2, h*0.7, '#44aa44');
      for (let a = 0; a < 5; a++) {
        const ang = (a/5)*Math.PI*2;
        ctx.fillStyle = '#ffaa00';
        ctx.beginPath();
        ctx.ellipse(px(x+w/2+Math.cos(ang)*8), px(y+h*0.25+Math.sin(ang)*8), 5,5,0,0,Math.PI*2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff4466';
      ctx.beginPath(); ctx.arc(px(x+w/2), px(y+h*0.25), 6, 0, Math.PI*2); ctx.fill();
      break;
    case 'stone':
      drawRect(x, y+h*0.4, w, h*0.6, '#808080');
      drawRect(x+w*0.1, y, w*0.8, h*0.45, '#909090');
      drawRect(x+w*0.2, y+2, w*0.2, 4, '#b0b0b0');
      break;
    case 'box':
      drawRect(x, y, w, h, '#c8a050');
      drawRect(x, y, w, 4, '#a08030');
      drawRect(x, y, 4, h, '#a08030');
      drawRect(x+w/2-2, y, 4, h, '#e0b860');
      drawRect(x, y+h/2-2, w, 4, '#e0b860');
      break;
    case 'yarn':
      ctx.fillStyle = '#ff6688';
      ctx.beginPath(); ctx.arc(px(x+w/2), px(y+h/2), w/2, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#cc4466'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(px(x+w/2), px(y+h/2), w/2*(0.3+i*0.2), i*0.5, i*0.5+Math.PI*1.5);
        ctx.stroke();
      }
      break;
    case 'toy':
      drawRect(x+w*0.2, y+h*0.5, w*0.6, h*0.5, '#dd4444');
      drawRect(x, y+h*0.2, w, h*0.35, '#ffaa00');
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(px(x+w/2), px(y+h*0.35), 6, 0, Math.PI*2); ctx.fill();
      break;
    case 'cone':
      ctx.fillStyle = '#ff6600';
      ctx.beginPath();
      ctx.moveTo(px(x+w/2), px(y));
      ctx.lineTo(px(x+w), px(y+h));
      ctx.lineTo(px(x), px(y+h));
      ctx.fill();
      drawRect(x, y+h*0.33-3, w, 5, '#fff');
      drawRect(x, y+h*0.66-3, w, 5, '#fff');
      break;
    case 'puddle':
      ctx.fillStyle = '#4488cc88';
      ctx.beginPath();
      ctx.ellipse(px(x+w/2), px(y+h*0.7), w*0.6, h*0.35, 0, 0, Math.PI*2);
      ctx.fill();
      break;
    case 'fire_hydrant':
      drawRect(x+w*0.2, y+h*0.6, w*0.6, h*0.4, '#cc2222');
      drawRect(x+w*0.1, y+h*0.3, w*0.8, h*0.35, '#dd3333');
      drawRect(x+w*0.25, y, w*0.5, h*0.35, '#cc2222');
      drawRect(x, y+h*0.45, w*0.2, h*0.12, '#cc2222');
      drawRect(x+w*0.8, y+h*0.45, w*0.2, h*0.12, '#cc2222');
      break;
    case 'asteroid':
      ctx.fillStyle = '#666';
      ctx.beginPath(); ctx.arc(px(x+w/2), px(y+h/2), w/2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#888';
      ctx.beginPath(); ctx.arc(px(x+w*0.3), px(y+h*0.3), w*0.15, 0, Math.PI*2); ctx.fill();
      break;
    case 'ufo':
      ctx.fillStyle = '#8844ff';
      ctx.beginPath(); ctx.ellipse(px(x+w/2), px(y+h*0.65), w*0.5, h*0.2, 0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#cc88ff';
      ctx.beginPath(); ctx.ellipse(px(x+w/2), px(y+h*0.5), w*0.3, h*0.35, 0,0,Math.PI*2); ctx.fill();
      ['#ff0','#0f0','#f00'].forEach((c,i) => {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(px(x+w*0.2+i*w*0.3), px(y+h*0.65), 4, 0, Math.PI*2); ctx.fill();
      });
      break;
    case 'moon_rock':
      ctx.fillStyle = '#aaa8b8';
      ctx.beginPath();
      ctx.moveTo(px(x),       px(y+h));
      ctx.lineTo(px(x+w*0.15),px(y+h*0.4));
      ctx.lineTo(px(x+w*0.4), px(y));
      ctx.lineTo(px(x+w*0.7), px(y+h*0.3));
      ctx.lineTo(px(x+w),     px(y+h));
      ctx.fill();
      break;
  }
}

function drawBackground() {
  const lv = LEVELS[level-1];
  const grad = ctx.createLinearGradient(0, 0, 0, H*0.7);
  grad.addColorStop(0, lv.bgColor[0]);
  grad.addColorStop(1, lv.bgColor[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (level === 4) {
    stars.forEach(s => {
      s.twinkle += 0.05;
      ctx.fillStyle = `rgba(255,255,200,${0.5+Math.sin(s.twinkle)*0.5})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2); ctx.fill();
    });
  }

  if (level === 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    clouds.forEach(c => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI*2);
      ctx.arc(c.x+c.r*0.6, c.y-c.r*0.3, c.r*0.7, 0, Math.PI*2);
      ctx.arc(c.x+c.r*1.2, c.y, c.r*0.8, 0, Math.PI*2);
      ctx.fill();
    });
  }

  drawRect(0, H*0.78, W, H*0.22, lv.groundColor);
  for (let i = 0; i < W/40+1; i++) {
    const gx = (i*40) - (bgOffset*0.5 % 40);
    drawRect(gx, H*0.78, 20, H*0.02, lv.groundPattern);
  }

  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.2; p.life--;
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.fillRect(px(p.x), px(p.y), p.size, p.size);
    ctx.globalAlpha = 1;
  });
}

function spawnParticles(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random()-0.5)*6,
      vy: (Math.random()-0.5)*6-2,
      life: 30, maxLife: 30,
      color,
      size: Math.random()*4+2
    });
  }
}

function spawnObstacle() {
  const lv = LEVELS[level-1];
  const type = lv.obstacleTypes[Math.floor(Math.random()*lv.obstacleTypes.length)];
  const heights = { pot:44, flower:52, stone:28, box:36, yarn:28, toy:36, cone:48, puddle:24, fire_hydrant:50, asteroid:36, ufo:36, moon_rock:44 };
  const widths  = { pot:28, flower:24, stone:36, box:32, yarn:28, toy:30, cone:24, puddle:44, fire_hydrant:24, asteroid:32, ufo:44, moon_rock:40 };
  const h = heights[type]||36, w = widths[type]||32;
  obstacles.push({ x: W+10, y: GROUND_Y+cat.h-h, w, h, type });
}

function initClouds() {
  clouds = [];
  for (let i = 0; i < 5; i++) {
    clouds.push({
      x: Math.random()*W,
      y: 30+Math.random()*80,
      r: 20+Math.random()*20,
      speed: 0.3+Math.random()*0.3
    });
  }
}

function startLevel(lv) {
  level = lv;
  obstacles = []; particles = [];
  bgOffset = 0; frameCount = 0; obstacleTimer = 0;
  const lvConf = LEVELS[lv-1];
  speed = lvConf.baseSpeed;
  obstacleInterval = lvConf.obstacleInterval;
  cat.y = GROUND_Y; cat.vy = 0; cat.onGround = true;
  cat.dead = false; cat.deadTimer = 0; cat.animFrame = 0;
  initClouds();
  const banner = document.getElementById('levelBanner');
  banner.textContent = lvConf.name;
  banner.style.display = 'block';
  bannerTimer = 120;
  state = 'playing';
}

function resetGame() {
  score = 0; lives = 3; level = 1;
  updateHUD();
  startLevel(1);
}

function updateHUD() {
  document.getElementById('scoreDisplay').textContent = score;
  document.getElementById('levelDisplay').textContent = level;
  document.getElementById('bestDisplay').textContent = best;
  const hearts = ['','❤️','❤️❤️','❤️❤️❤️'];
  document.getElementById('livesDisplay').textContent = hearts[Math.max(0,lives)]||'';
}

function rectsOverlap(ax,ay,aw,ah,bx,by,bw,bh) {
  return ax<bx+bw && ax+aw>bx && ay<by+bh && ay+ah>by;
}

function gameLoop() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();

  if (state==='title'||state==='gameover'||state==='win') {
    requestAnimationFrame(gameLoop); return;
  }

  if (bannerTimer > 0) {
    bannerTimer--;
    if (bannerTimer===0) document.getElementById('levelBanner').style.display='none';
  }

  if (state==='paused') {
    drawCat(cat.x, cat.y, cat.animFrame, false);
    ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(0,0,W,H);
    drawText('PAUSA', W/2, H/2, 24, '#ffdd57', 'center');
    drawText('PRESIONA P PARA CONTINUAR', W/2, H/2+40, 7, '#fff', 'center');
    requestAnimationFrame(gameLoop); return;
  }

  frameCount++;
  bgOffset += speed;
  clouds.forEach(c => { c.x -= c.speed; if (c.x < -100) c.x = W+100; });

  if (!cat.dead) {
    if (!cat.onGround) {
      cat.vy += GRAVITY;
      if (jumpHeld && jumpHoldFrames < MAX_HOLD) { cat.vy += HOLD_BONUS; jumpHoldFrames++; }
    }
    cat.y += cat.vy;
    if (cat.y >= GROUND_Y) { cat.y=GROUND_Y; cat.vy=0; cat.onGround=true; }

    cat.animTimer++;
    if (cat.animTimer > 4) { cat.animTimer=0; cat.animFrame=(cat.animFrame+1)%16; }

    obstacleTimer++;
    const interval = Math.max(45, obstacleInterval - Math.floor(score/100)*2);
    if (obstacleTimer >= interval) { obstacleTimer=0; spawnObstacle(); }

    speed = LEVELS[level-1].baseSpeed + score/400;

    obstacles.forEach(obs => {
      obs.x -= speed;
      drawObstacle(obs);
      const m = 6;
      if (!cat.dead && rectsOverlap(
        cat.x+m, cat.y+m, cat.w-m*2, cat.h-m,
        obs.x+m, obs.y+m, obs.w-m*2, obs.h-m
      )) {
        cat.dead=true; lives--;
        spawnParticles(cat.x+20, cat.y+20, '#ff4455', 12);
        spawnParticles(obs.x+obs.w/2, obs.y+obs.h/2, '#ffdd57', 8);
        updateHUD();
      }
      if (!obs.passed && obs.x+obs.w < cat.x) {
        obs.passed=true; score+=10;
        spawnParticles(obs.x+obs.w/2, obs.y-10, '#44ff88', 5);
        updateHUD();
      }
    });

    obstacles = obstacles.filter(o => o.x > -100);

    const lvConf = LEVELS[level-1];
    if (score >= lvConf.scoreToNext && level < 4) {
      level++; updateHUD(); startLevel(level);
    } else if (score >= lvConf.scoreToNext && level===4) {
      state='win'; best=Math.max(best,score);
      document.getElementById('winScore').textContent=score;
      document.getElementById('winScreen').style.display='flex';
      return;
    }

  } else {
    cat.deadTimer++;
    obstacles.forEach(o => drawObstacle(o));
    drawCat(cat.x, cat.y-Math.min(cat.deadTimer*2,40), cat.animFrame, true);

    if (cat.deadTimer > 60) {
      if (lives <= 0) {
        state='gameover'; best=Math.max(best,score);
        document.getElementById('finalScore').textContent=score;
        document.getElementById('finalBest').textContent=best;
        document.getElementById('gameOverScreen').style.display='flex';
        updateHUD(); return;
      } else {
        obstacles=[]; cat.dead=false; cat.deadTimer=0;
        cat.y=GROUND_Y; cat.vy=0; cat.onGround=true;
      }
    }
    requestAnimationFrame(gameLoop); return;
  }

  drawCat(cat.x, cat.y, cat.animFrame, false);

  if (frameCount%3===0 && !cat.dead) {
    score++;
    if (frameCount%30===0) updateHUD();
  }

  requestAnimationFrame(gameLoop);
}

function doJump() {
  if (state==='title') {
    document.getElementById('titleScreen').style.display='none';
    resetGame(); gameLoop(); return;
  }
  if (state==='playing' && cat.onGround && !cat.dead) {
    cat.vy=JUMP_FORCE; cat.onGround=false;
    jumpHeld=true; jumpHoldFrames=0;
  }
}

document.addEventListener('keydown', e => {
  if (e.code==='Space') { e.preventDefault(); doJump(); }
  if (e.code==='KeyP' && state==='playing') state='paused';
  else if (e.code==='KeyP' && state==='paused') { state='playing'; gameLoop(); }
});
document.addEventListener('keyup', e => { if (e.code==='Space') jumpHeld=false; });

document.getElementById('jumpTouchBtn').addEventListener('touchstart', e=>{e.preventDefault();doJump();},{passive:false});
document.getElementById('jumpTouchBtn').addEventListener('touchend',   e=>{e.preventDefault();jumpHeld=false;},{passive:false});
canvas.addEventListener('touchstart', e=>{e.preventDefault();doJump();},{passive:false});
canvas.addEventListener('touchend',   e=>{e.preventDefault();jumpHeld=false;},{passive:false});

document.getElementById('restartBtn').addEventListener('click', () => {
  document.getElementById('gameOverScreen').style.display='none';
  resetGame(); gameLoop();
});
document.getElementById('winRestartBtn').addEventListener('click', () => {
  document.getElementById('winScreen').style.display='none';
  resetGame(); gameLoop();
});

(function idleRender() {
  if (state !== 'title') return;
  ctx.clearRect(0, 0, W, H);
  const lv = LEVELS[0];
  const grad = ctx.createLinearGradient(0, 0, 0, H*0.7);
  grad.addColorStop(0, lv.bgColor[0]);
  grad.addColorStop(1, lv.bgColor[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  drawRect(0, H*0.78, W, H*0.22, lv.groundColor);
  const t = Date.now() / 1000;
  drawCat(350, GROUND_Y+Math.sin(t*2)*4, Math.floor(t*4)%16, false);
  if (state === 'title') requestAnimationFrame(idleRender);
})();