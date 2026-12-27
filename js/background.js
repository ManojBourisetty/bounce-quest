import { WORLD_HEIGHT } from './constants.js';

function hash(i) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawRepeating(spacing, offsetX, visibleWidth, draw) {
  const start = Math.floor((offsetX - spacing) / spacing) - 1;
  const end = Math.ceil((offsetX + visibleWidth + spacing) / spacing) + 1;
  for (let i = start; i <= end; i++) {
    draw(i * spacing - offsetX, i);
  }
}

function hill(ctx, x, baseY, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, baseY);
  ctx.quadraticCurveTo(x, baseY - h, x + w / 2, baseY);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 32 * scale, 16 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 24 * scale, y + 4 * scale, 22 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 22 * scale, y + 6 * scale, 20 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function pineTree(ctx, x, baseY, scale, color) {
  ctx.fillStyle = '#7A5230';
  ctx.fillRect(x - 3 * scale, baseY - 14 * scale, 6 * scale, 14 * scale);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const w = (34 - i * 8) * scale;
    const y = baseY - 10 * scale - i * 16 * scale;
    ctx.beginPath();
    ctx.moveTo(x, y - 22 * scale);
    ctx.lineTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function cactus(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 6 * scale, baseY - 40 * scale, 12 * scale, 40 * scale);
  ctx.fillRect(x - 22 * scale, baseY - 26 * scale, 16 * scale, 9 * scale);
  ctx.fillRect(x + 6 * scale, baseY - 32 * scale, 16 * scale, 9 * scale);
}

function snowman(ctx, x, baseY, scale) {
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, baseY - 12 * scale, 14 * scale, 0, Math.PI * 2);
  ctx.arc(x, baseY - 32 * scale, 10 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FF9F5A';
  ctx.beginPath();
  ctx.moveTo(x, baseY - 32 * scale);
  ctx.lineTo(x + 14 * scale, baseY - 30 * scale);
  ctx.lineTo(x, baseY - 28 * scale);
  ctx.fill();
}

function candyCane(ctx, x, baseY, scale, colorA, colorB) {
  ctx.lineWidth = 6 * scale;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = i % 2 === 0 ? colorA : colorB;
    ctx.beginPath();
    ctx.moveTo(x, baseY - i * 6 * scale);
    ctx.lineTo(x, baseY - (i + 1) * 6 * scale);
    ctx.stroke();
  }
  ctx.strokeStyle = colorA;
  ctx.beginPath();
  ctx.arc(x + 8 * scale, baseY - 24 * scale, 8 * scale, Math.PI, Math.PI * 2.1);
  ctx.stroke();
}

function bird(ctx, x, y, t, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  const flap = Math.sin(t * 6 + x) * 4;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - flap);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 8, y - flap);
  ctx.stroke();
}

function palmTree(ctx, x, baseY, scale, trunkColor, leafColor) {
  ctx.strokeStyle = trunkColor;
  ctx.lineWidth = 6 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + 6 * scale, baseY - 20 * scale, x + 2 * scale, baseY - 38 * scale);
  ctx.stroke();
  ctx.fillStyle = leafColor;
  const topX = x + 2 * scale;
  const topY = baseY - 38 * scale;
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(topX + Math.cos(a) * 16 * scale, topY + Math.sin(a) * 10 * scale, 18 * scale, 7 * scale, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function starfish(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.save();
  ctx.translate(x, baseY - 6 * scale);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    const a2 = a + Math.PI / 5;
    ctx.lineTo(Math.cos(a) * 14 * scale, Math.sin(a) * 14 * scale * 0.6);
    ctx.lineTo(Math.cos(a2) * 6 * scale, Math.sin(a2) * 6 * scale * 0.6);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function crystalCluster(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  const shards = [[-11, 26], [0, 42], [11, 24]];
  for (const [dx, h] of shards) {
    const w = 9 * scale;
    ctx.beginPath();
    ctx.moveTo(x + dx * scale - w / 2, baseY);
    ctx.lineTo(x + dx * scale, baseY - h * scale);
    ctx.lineTo(x + dx * scale + w / 2, baseY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(x - 4 * scale, baseY);
  ctx.lineTo(x, baseY - 42 * scale);
  ctx.lineTo(x + 2 * scale, baseY);
  ctx.closePath();
  ctx.fill();
}

function volcanoCone(ctx, x, baseY, scale, bodyColor, glowColor) {
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(x - 36 * scale, baseY);
  ctx.lineTo(x, baseY - 50 * scale);
  ctx.lineTo(x + 36 * scale, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.moveTo(x - 8 * scale, baseY - 42 * scale);
  ctx.lineTo(x, baseY - 50 * scale);
  ctx.lineTo(x + 8 * scale, baseY - 42 * scale);
  ctx.closePath();
  ctx.fill();
}

function cloudIsland(ctx, x, y, scale, cloudColor, underColor) {
  cloud(ctx, x, y, scale, cloudColor);
  ctx.fillStyle = underColor;
  ctx.beginPath();
  ctx.ellipse(x, y + 9 * scale, 28 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function planet(ctx, x, y, scale, bodyColor, ringColor) {
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.ellipse(x, y, 28 * scale, 9 * scale, -0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(x, y, 15 * scale, 0, Math.PI * 2);
  ctx.fill();
}

// --- Expansion worlds (levels 101-200) ---

function mapleTree(ctx, x, baseY, scale, color) {
  ctx.fillStyle = '#7A5230';
  ctx.fillRect(x - 3 * scale, baseY - 16 * scale, 6 * scale, 16 * scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, baseY - 26 * scale, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x - 12 * scale, baseY - 18 * scale, 11 * scale, 0, Math.PI * 2);
  ctx.arc(x + 12 * scale, baseY - 18 * scale, 11 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function beachUmbrella(ctx, x, baseY, scale, colorA, colorB) {
  ctx.strokeStyle = '#8C6A4E';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - 36 * scale);
  ctx.stroke();
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const a0 = Math.PI + (Math.PI * i) / segs;
    const a1 = Math.PI + (Math.PI * (i + 1)) / segs;
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 36 * scale);
    ctx.arc(x, baseY - 36 * scale, 22 * scale, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
}

function balloonCluster(ctx, x, y, scale, colorA, colorB) {
  [[-10, colorA, 0], [10, colorB, 1], [0, colorA, 2]].forEach(([dx, color, i]) => {
    const by = y - i * 4 * scale;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + dx * scale, by + 13 * scale);
    ctx.lineTo(x, y + 30 * scale);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + dx * scale, by, 10 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function snowPeak(ctx, x, baseY, scale, rockColor, snowColor) {
  ctx.fillStyle = rockColor;
  ctx.beginPath();
  ctx.moveTo(x - 34 * scale, baseY);
  ctx.lineTo(x, baseY - 60 * scale);
  ctx.lineTo(x + 34 * scale, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = snowColor;
  ctx.beginPath();
  ctx.moveTo(x - 10 * scale, baseY - 44 * scale);
  ctx.lineTo(x, baseY - 60 * scale);
  ctx.lineTo(x + 10 * scale, baseY - 44 * scale);
  ctx.lineTo(x + 4 * scale, baseY - 40 * scale);
  ctx.lineTo(x - 4 * scale, baseY - 40 * scale);
  ctx.closePath();
  ctx.fill();
}

function lilyPad(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, baseY - 4 * scale, 14 * scale, 0.4, Math.PI * 2 - 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.arc(x - 3 * scale, baseY - 6 * scale, 3 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function toyBlock(ctx, x, baseY, scale, colorA, colorB) {
  const w = 26 * scale, h = 26 * scale;
  ctx.fillStyle = colorA;
  ctx.fillRect(x - w / 2, baseY - h, w, h);
  ctx.fillStyle = colorB;
  ctx.beginPath();
  ctx.arc(x, baseY - h / 2, 6 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function mesaSpire(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  const tiers = [{ w: 48, h: 20 }, { w: 34, h: 18 }, { w: 20, h: 16 }];
  let y = baseY;
  for (const tier of tiers) {
    ctx.fillRect(x - (tier.w / 2) * scale, y - tier.h * scale, tier.w * scale, tier.h * scale);
    y -= tier.h * scale;
  }
}

function coralBranch(ctx, x, baseY, scale, color) {
  const arms = [[-8, 26], [0, 34], [9, 22]];
  ctx.strokeStyle = color;
  ctx.lineWidth = 5 * scale;
  ctx.lineCap = 'round';
  for (const [dx, h] of arms) {
    ctx.beginPath();
    ctx.moveTo(x + dx * scale, baseY);
    ctx.lineTo(x + dx * scale, baseY - h * scale);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  for (const [dx, h] of arms) {
    ctx.beginPath();
    ctx.arc(x + dx * scale, baseY - h * scale, 4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bush(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x - 10 * scale, baseY - 8 * scale, 9 * scale, 0, Math.PI * 2);
  ctx.arc(x, baseY - 12 * scale, 11 * scale, 0, Math.PI * 2);
  ctx.arc(x + 10 * scale, baseY - 8 * scale, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function chimneyPot(ctx, x, baseY, scale, colorA, colorB) {
  ctx.fillStyle = colorA;
  ctx.fillRect(x - 8 * scale, baseY - 24 * scale, 16 * scale, 24 * scale);
  ctx.fillStyle = colorB;
  ctx.beginPath();
  ctx.ellipse(x, baseY - 30 * scale, 7 * scale, 4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function gearProp(ctx, x, baseY, scale, color) {
  ctx.strokeStyle = '#8C9CAA';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - 20 * scale);
  ctx.stroke();
  ctx.fillStyle = color;
  const cx = x, cy = baseY - 32 * scale, r = 12 * scale;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    const rr = i % 2 === 0 ? r : r * 0.7;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

// --- Third-tier expansion worlds (levels 201-500) ---
// A handful of flexible, parameterized primitives reused (with different
// colors/styles) across many of the 36 new worlds, rather than one
// bespoke function per world - keeps this file's growth proportionate as
// more worlds get added in the future.

function treeVariant(ctx, x, baseY, scale, canopyColor, trunkColor, style) {
  ctx.fillStyle = trunkColor;
  ctx.fillRect(x - 3 * scale, baseY - 16 * scale, 6 * scale, 16 * scale);
  ctx.fillStyle = canopyColor;
  if (style === 'flat') {
    ctx.beginPath();
    ctx.ellipse(x, baseY - 28 * scale, 22 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'blossom') {
    for (const [dx, dy, r] of [[0, -10, 14], [-11, -2, 10], [11, -2, 10], [0, 6, 9]]) {
      ctx.beginPath();
      ctx.arc(x + dx * scale, baseY - 20 * scale + dy * scale, r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'fern') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(x, baseY);
      ctx.rotate(side * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, -4 * scale);
      ctx.quadraticCurveTo(side * 14 * scale, -20 * scale, side * 4 * scale, -34 * scale);
      ctx.quadraticCurveTo(side * -4 * scale, -22 * scale, 0, -4 * scale);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.beginPath();
    ctx.arc(x, baseY - 26 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.arc(x - 12 * scale, baseY - 18 * scale, 11 * scale, 0, Math.PI * 2);
    ctx.arc(x + 12 * scale, baseY - 18 * scale, 11 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A thin post with a swappable "topper" icon, covering most of the
// new worlds' human-made props (windmills, lighthouses, signals, clocks,
// books, flags, easels, chairlifts, arcade cabinets).
function topperPost(ctx, x, baseY, scale, postColor, style) {
  ctx.strokeStyle = postColor;
  ctx.lineWidth = 4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - 34 * scale);
  ctx.stroke();
  const topY = baseY - 34 * scale;

  switch (style) {
    case 'windmill':
      ctx.strokeStyle = '#F0F0F0';
      ctx.lineWidth = 5 * scale;
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x + Math.cos(a) * 16 * scale, topY + Math.sin(a) * 16 * scale);
        ctx.stroke();
      }
      break;
    case 'lighthouse':
      ctx.fillStyle = '#F0F0F0';
      ctx.fillRect(x - 7 * scale, topY - 24 * scale, 14 * scale, 24 * scale);
      ctx.fillStyle = '#E85C3D';
      ctx.beginPath();
      ctx.arc(x, topY - 28 * scale, 8 * scale, Math.PI, 0);
      ctx.fill();
      break;
    case 'signal':
      ctx.fillStyle = '#2A2222';
      ctx.fillRect(x - 6 * scale, topY - 18 * scale, 12 * scale, 18 * scale);
      ctx.fillStyle = '#E85C3D';
      ctx.beginPath();
      ctx.arc(x, topY - 9 * scale, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'clock':
      ctx.fillStyle = '#F0F0F0';
      ctx.beginPath();
      ctx.arc(x, topY - 12 * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4A3C3A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, topY - 12 * scale);
      ctx.lineTo(x, topY - 20 * scale);
      ctx.moveTo(x, topY - 12 * scale);
      ctx.lineTo(x + 7 * scale, topY - 12 * scale);
      ctx.stroke();
      break;
    case 'books':
      ['#E85C5C', '#6EC9D9', '#F0D955'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(x - 12 * scale, topY - (i + 1) * 7 * scale, 24 * scale, 6 * scale);
      });
      break;
    case 'flag':
      ctx.fillStyle = '#E85C5C';
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x + 18 * scale, topY + 6 * scale);
      ctx.lineTo(x, topY + 12 * scale);
      ctx.closePath();
      ctx.fill();
      break;
    case 'easel':
      ctx.strokeStyle = '#8C6A42';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(x - 10 * scale, baseY);
      ctx.lineTo(x, topY);
      ctx.lineTo(x + 10 * scale, baseY);
      ctx.stroke();
      ctx.fillStyle = '#F0EEE0';
      ctx.fillRect(x - 9 * scale, topY, 18 * scale, 16 * scale);
      ctx.fillStyle = '#E85C6E';
      ctx.fillRect(x - 5 * scale, topY + 4 * scale, 10 * scale, 8 * scale);
      break;
    case 'chairlift':
      ctx.strokeStyle = '#8C9CAA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 40 * scale, topY - 10 * scale);
      ctx.lineTo(x + 40 * scale, topY - 14 * scale);
      ctx.stroke();
      ctx.fillStyle = '#E85C5C';
      ctx.fillRect(x - 6 * scale, topY - 6 * scale, 12 * scale, 8 * scale);
      break;
    case 'cabinet':
      ctx.fillStyle = '#3A2058';
      ctx.fillRect(x - 10 * scale, topY - 20 * scale, 20 * scale, 20 * scale);
      ctx.fillStyle = '#6EDCE8';
      ctx.globalAlpha = 0.8;
      ctx.fillRect(x - 7 * scale, topY - 16 * scale, 14 * scale, 10 * scale);
      ctx.globalAlpha = 1;
      break;
    default:
      break;
  }
}

function banner(ctx, x, y, scale, colorA, colorB) {
  for (let i = 0; i < 4; i++) {
    const bx = x + (i - 1.5) * 16 * scale;
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.beginPath();
    ctx.moveTo(bx - 8 * scale, y);
    ctx.lineTo(bx + 8 * scale, y);
    ctx.lineTo(bx, y + 14 * scale);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 32 * scale, y - 2);
  ctx.quadraticCurveTo(x, y + 6, x + 32 * scale, y - 2);
  ctx.stroke();
}

function glowOrb(ctx, x, y, scale, color) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 14 * scale);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 14 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 4 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function critterSilhouette(ctx, x, baseY, scale, color, style) {
  ctx.fillStyle = color;
  if (style === 'dino') {
    ctx.beginPath();
    ctx.ellipse(x, baseY - 14 * scale, 18 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 20 * scale, baseY - 26 * scale, 7 * scale, 9 * scale, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 20 * scale, baseY - 20 * scale, 5 * scale, 20 * scale);
  } else if (style === 'butterfly') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + side * 9 * scale, baseY - 18 * scale, 9 * scale, 7 * scale, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x - 1 * scale, baseY - 24 * scale, 2 * scale, 12 * scale);
  }
}

function houseProp(ctx, x, baseY, scale, wallColor, roofColor, style) {
  const w = 30 * scale, h = 22 * scale;
  ctx.fillStyle = wallColor;
  ctx.fillRect(x - w / 2, baseY - h, w, h);
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 4 * scale, baseY - h);
  ctx.lineTo(x, baseY - h - 14 * scale);
  ctx.lineTo(x + w / 2 + 4 * scale, baseY - h);
  ctx.closePath();
  ctx.fill();
  if (style === 'gingerbread') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - w / 2 + 6 * scale + i * 9 * scale, baseY - h + 4 * scale, 2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'stall') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - w / 2, baseY - h, w, 4 * scale);
  }
}

function mushroomProp(ctx, x, baseY, scale, capColor) {
  ctx.fillStyle = '#F0F0E0';
  ctx.fillRect(x - 3 * scale, baseY - 16 * scale, 6 * scale, 16 * scale);
  ctx.fillStyle = capColor;
  ctx.beginPath();
  ctx.ellipse(x, baseY - 18 * scale, 15 * scale, 10 * scale, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  [[-6, -20], [5, -22], [0, -16]].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(x + dx * scale, baseY + dy * scale, 2 * scale, 0, Math.PI * 2);
    ctx.fill();
  });
}

function bambooStalk(ctx, x, baseY, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 6 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - 46 * scale);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 3 * scale, baseY - i * 12 * scale);
    ctx.lineTo(x + 3 * scale, baseY - i * 12 * scale);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x + 8 * scale, baseY - 44 * scale, 8 * scale, 3 * scale, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function ghostProp(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, baseY - 18 * scale, 11 * scale, Math.PI, 0);
  ctx.lineTo(x + 11 * scale, baseY - 8 * scale);
  for (let i = 0; i < 3; i++) {
    ctx.lineTo(x + 11 * scale - (i + 0.5) * (22 * scale / 3), baseY - (i % 2 === 0 ? 12 : 8) * scale);
  }
  ctx.lineTo(x - 11 * scale, baseY - 8 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(x - 4 * scale, baseY - 19 * scale, 1.5 * scale, 0, Math.PI * 2);
  ctx.arc(x + 4 * scale, baseY - 19 * scale, 1.5 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function noteProp(ctx, x, y, scale, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 5 * scale, 4 * scale, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 4.5 * scale, y - 20 * scale, 2 * scale, 20 * scale);
  ctx.beginPath();
  ctx.moveTo(x + 4.5 * scale, y - 20 * scale);
  ctx.quadraticCurveTo(x + 14 * scale, y - 18 * scale, x + 5 * scale, y - 10 * scale);
  ctx.closePath();
  ctx.fill();
}

function flaskProp(ctx, x, baseY, scale, liquidColor) {
  ctx.strokeStyle = 'rgba(140,160,170,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 4 * scale, baseY - 30 * scale);
  ctx.lineTo(x - 4 * scale, baseY - 18 * scale);
  ctx.lineTo(x - 12 * scale, baseY);
  ctx.lineTo(x + 12 * scale, baseY);
  ctx.lineTo(x + 4 * scale, baseY - 18 * scale);
  ctx.lineTo(x + 4 * scale, baseY - 30 * scale);
  ctx.stroke();
  ctx.fillStyle = liquidColor;
  ctx.beginPath();
  ctx.moveTo(x - 8 * scale, baseY - 8 * scale);
  ctx.lineTo(x - 10 * scale, baseY - 2 * scale);
  ctx.lineTo(x + 10 * scale, baseY - 2 * scale);
  ctx.lineTo(x + 8 * scale, baseY - 8 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(x - 3 * scale, baseY - 6 * scale, 1.5 * scale, 0, Math.PI * 2);
  ctx.arc(x + 4 * scale, baseY - 4 * scale, 1 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function origamiCrane(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  ctx.save();
  ctx.translate(x, baseY - 14 * scale);
  ctx.beginPath();
  ctx.moveTo(0, -10 * scale);
  ctx.lineTo(16 * scale, 2 * scale);
  ctx.lineTo(0, 6 * scale);
  ctx.lineTo(-16 * scale, 2 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(0, -10 * scale);
  ctx.lineTo(0, 6 * scale);
  ctx.lineTo(-16 * scale, 2 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function rainbowArc(ctx, x, y, scale, colors) {
  colors.forEach((c, i) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.arc(x, y + 14 * scale, (22 - i * 5) * scale, Math.PI, 0);
    ctx.stroke();
  });
}

export function renderBackground(ctx, theme, opts) {
  const { canvasWidth, canvasHeight, cameraX, scale, visibleWidth, time } = opts;

  const grad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.save();
  ctx.scale(scale, scale);

  // Sun / moon glow (very slow parallax)
  const sunX = visibleWidth * 0.78 - cameraX * 0.04;
  const sunY = WORLD_HEIGHT * 0.18;
  const glow = ctx.createRadialGradient(sunX, sunY, 5, sunX, sunY, 70);
  glow.addColorStop(0, theme.accent);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 80, sunY - 80, 160, 160);
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();

  // Far hills (parallax 0.2)
  const farOffset = cameraX * 0.2;
  drawRepeating(280, farOffset, visibleWidth, (x, i) => {
    const h = 70 + hash(i) * 50;
    hill(ctx, x, WORLD_HEIGHT - 30, 320, h, withAlpha(theme.groundBody, 0.35));
  });

  // Clouds (parallax 0.35, gentle drift)
  const cloudOffset = cameraX * 0.35 - time * 6;
  drawRepeating(260, cloudOffset, visibleWidth, (x, i) => {
    const y = 30 + hash(i * 3.1) * 70;
    const s = 0.7 + hash(i * 7.7) * 0.6;
    cloud(ctx, x, y, s, 'rgba(255,255,255,0.85)');
  });

  // Mid hills (parallax 0.5)
  const midOffset = cameraX * 0.5;
  drawRepeating(220, midOffset, visibleWidth, (x, i) => {
    const h = 40 + hash(i * 2.3) * 35;
    hill(ctx, x, WORLD_HEIGHT - 10, 240, h, withAlpha(theme.groundBody, 0.55));
  });

  // Theme-specific props (parallax 0.75)
  const propOffset = cameraX * 0.75;
  drawRepeating(360, propOffset, visibleWidth, (x, i) => {
    const baseY = WORLD_HEIGHT - 6;
    const s = 0.8 + hash(i * 5.5) * 0.5;
    switch (theme.decor) {
      case 'meadow':
        cloud(ctx, x, 26 + hash(i * 9) * 30, 0.5, 'rgba(255,255,255,0.6)');
        break;
      case 'desert':
        if (i % 2 === 0) cactus(ctx, x, baseY, s * 0.8, theme.accent2);
        break;
      case 'forest':
        pineTree(ctx, x, baseY, s, theme.accent);
        break;
      case 'snow':
        if (i % 2 === 0) snowman(ctx, x, baseY, s * 0.9);
        break;
      case 'sunset':
        bird(ctx, x, 50 + hash(i * 4.2) * 40, time, 'rgba(80,40,60,0.5)');
        break;
      case 'candy':
        candyCane(ctx, x, baseY, s, '#FFFFFF', theme.groundBody);
        break;
      case 'jungle':
        palmTree(ctx, x, baseY, s, '#7A5230', theme.accent2);
        break;
      case 'ocean':
        if (i % 2 === 0) starfish(ctx, x, baseY - 4, s * 0.8, theme.accent2);
        break;
      case 'cave':
        crystalCluster(ctx, x, baseY, s, theme.accent);
        break;
      case 'volcano':
        volcanoCone(ctx, x, baseY, s * 0.85, theme.groundBody, theme.accent);
        break;
      case 'sky':
        cloudIsland(ctx, x, 40 + hash(i * 9) * 60, s, 'rgba(255,255,255,0.9)', theme.accent2);
        break;
      case 'space':
        planet(ctx, x, 40 + hash(i * 9) * 70, s * 0.7, theme.accent2, theme.accent);
        break;
      case 'autumn':
        mapleTree(ctx, x, baseY, s, i % 2 === 0 ? theme.accent : theme.accent2);
        break;
      case 'beach':
        if (i % 2 === 0) beachUmbrella(ctx, x, baseY, s * 0.8, theme.accent, theme.accent2);
        break;
      case 'carnival':
        balloonCluster(ctx, x, 50 + hash(i * 9) * 40, s * 0.8, theme.accent, theme.accent2);
        break;
      case 'alpine':
        snowPeak(ctx, x, baseY, s * 0.9, theme.groundBody, '#FFFFFF');
        break;
      case 'swamp':
        if (i % 2 === 0) lilyPad(ctx, x, baseY - 2, s * 0.9, theme.accent2);
        break;
      case 'toybox':
        toyBlock(ctx, x, baseY, s * 0.9, theme.accent, theme.accent2);
        break;
      case 'aurora':
        pineTree(ctx, x, baseY, s * 0.8, theme.groundBody);
        break;
      case 'canyon':
        mesaSpire(ctx, x, baseY, s * 0.85, theme.groundBody);
        break;
      case 'reef':
        if (i % 2 === 0) coralBranch(ctx, x, baseY, s * 0.85, theme.accent2);
        break;
      case 'firefly':
        bush(ctx, x, baseY, s * 0.9, theme.groundBody);
        break;
      case 'rooftop':
        chimneyPot(ctx, x, baseY, s * 0.85, theme.groundBody, theme.accent2);
        break;
      case 'factory':
        gearProp(ctx, x, baseY, s * 0.8, theme.accent);
        break;
      case 'orchard':
        treeVariant(ctx, x, baseY, s, theme.accent, '#7A5230', 'round');
        break;
      case 'vineyard':
        bush(ctx, x, baseY, s * 0.9, theme.accent2);
        break;
      case 'windmill':
        topperPost(ctx, x, baseY, s, theme.groundBody, 'windmill');
        break;
      case 'lighthouse':
        topperPost(ctx, x, baseY, s, theme.groundBody, 'lighthouse');
        break;
      case 'trainyard':
        topperPost(ctx, x, baseY, s, theme.groundBody, 'signal');
        break;
      case 'circus':
        if (i % 2 === 0) balloonCluster(ctx, x, 50 + hash(i * 9) * 30, s * 0.8, theme.accent, theme.accent2);
        else banner(ctx, x, 70 + hash(i * 7) * 20, s * 0.7, theme.accent, theme.accent2);
        break;
      case 'library':
        topperPost(ctx, x, baseY, s, '#8C6A42', 'books');
        break;
      case 'clockwork':
        topperPost(ctx, x, baseY, s, theme.groundBody, 'clock');
        break;
      case 'gingerbread':
        houseProp(ctx, x, baseY, s * 0.9, theme.groundBody, theme.accent, 'gingerbread');
        break;
      case 'pirate':
        if (i % 2 === 0) topperPost(ctx, x, baseY, s, '#5C4A32', 'flag');
        else palmTree(ctx, x, baseY, s * 0.8, '#7A5230', theme.accent2);
        break;
      case 'savanna':
        treeVariant(ctx, x, baseY, s, theme.accent2, '#8C6A3A', 'flat');
        break;
      case 'mistyfalls':
        treeVariant(ctx, x, baseY, s, theme.groundTop, '#4A6E4A', 'fern');
        break;
      case 'crystalspires':
        crystalCluster(ctx, x, baseY, s * 1.1, theme.accent2);
        break;
      case 'obsidian':
        mesaSpire(ctx, x, baseY, s * 0.85, theme.groundBody);
        break;
      case 'tundra':
        snowPeak(ctx, x, baseY, s * 0.8, theme.groundBody, '#FFFFFF');
        break;
      case 'mushroom':
        mushroomProp(ctx, x, baseY, s, theme.accent);
        break;
      case 'bamboo':
        bambooStalk(ctx, x, baseY, s, theme.accent2);
        break;
      case 'blossom':
        treeVariant(ctx, x, baseY, s, theme.accent2, '#8C5C6E', 'blossom');
        break;
      case 'nightmarket':
        houseProp(ctx, x, baseY, s * 0.8, theme.groundBody, theme.accent2, 'stall');
        break;
      case 'orbit':
        planet(ctx, x, 40 + hash(i * 9) * 60, s * 0.6, theme.groundBody, theme.accent2);
        break;
      case 'spooky':
        ghostProp(ctx, x, baseY - 4, s * 0.9, theme.accent2);
        break;
      case 'toytrain':
        if (i % 2 === 0) toyBlock(ctx, x, baseY, s * 0.8, theme.accent, theme.accent2);
        else topperPost(ctx, x, baseY, s, '#5C5248', 'signal');
        break;
      case 'arcade':
        topperPost(ctx, x, baseY, s, '#3A2058', 'cabinet');
        break;
      case 'music':
        noteProp(ctx, x, 60 + hash(i * 9) * 40, s, theme.accent);
        break;
      case 'gallery':
        topperPost(ctx, x, baseY, s, '#8C6A42', 'easel');
        break;
      case 'lab':
        flaskProp(ctx, x, baseY, s, theme.accent);
        break;
      case 'dino':
        critterSilhouette(ctx, x, baseY, s, theme.groundBody, 'dino');
        break;
      case 'butterfly':
        critterSilhouette(ctx, x, 60 + hash(i * 9) * 50, s, theme.accent2, 'butterfly');
        break;
      case 'waterpark':
        if (i % 2 === 0) beachUmbrella(ctx, x, baseY, s * 0.75, theme.accent, theme.accent2);
        else starfish(ctx, x, baseY - 4, s * 0.7, theme.accent2);
        break;
      case 'ski':
        if (i % 2 === 0) snowPeak(ctx, x, baseY, s * 0.85, theme.groundBody, '#FFFFFF');
        else topperPost(ctx, x, baseY, s, '#5C6C7A', 'chairlift');
        break;
      case 'farm':
        if (i % 2 === 0) treeVariant(ctx, x, baseY, s, theme.accent, '#7A5230', 'round');
        else bush(ctx, x, baseY, s * 0.8, theme.groundTop);
        break;
      case 'stardust':
        glowOrb(ctx, x, 40 + hash(i * 9) * 70, s * 0.7, theme.accent);
        break;
      case 'geode':
        mesaSpire(ctx, x, baseY, s * 0.8, theme.accent2);
        break;
      case 'origami':
        origamiCrane(ctx, x, baseY, s, theme.accent2);
        break;
      case 'rainbow':
        if (i % 2 === 0) rainbowArc(ctx, x, 60 + hash(i * 9) * 30, s * 0.8, ['#E85C5C', '#F0D955', '#8FBF6A', '#5C9CD9']);
        break;
      case 'celebration':
        if (i % 2 === 0) balloonCluster(ctx, x, 50 + hash(i * 9) * 30, s * 0.8, theme.accent, theme.accent2);
        else banner(ctx, x, 70 + hash(i * 7) * 20, s * 0.7, theme.accent2, theme.accent);
        break;
    }
  });

  // Falling snow ambience
  if (theme.decor === 'snow' || theme.decor === 'tundra' || theme.decor === 'ski') {
    const snowOffset = cameraX * 0.9;
    drawRepeating(60, snowOffset, visibleWidth, (x, i) => {
      const y = ((time * 30 + hash(i) * 400) % (WORLD_HEIGHT + 20));
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(time + i) * 10, y, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Rising smoke puffs over the lava
  if (theme.decor === 'volcano' || theme.decor === 'obsidian') {
    const smokeOffset = cameraX * 0.6;
    drawRepeating(360, smokeOffset, visibleWidth, (x, i) => {
      if (i % 2 !== 0) return;
      const rise = (time * 10 + hash(i) * 60) % 70;
      cloud(ctx, x, WORLD_HEIGHT - 50 - rise, 0.35, `rgba(200,200,200,${0.45 - rise / 200})`);
    });
  }

  // Twinkling stars
  if (theme.decor === 'space' || theme.decor === 'aurora' || theme.decor === 'orbit' || theme.decor === 'stardust') {
    const starOffset = cameraX * 0.6;
    drawRepeating(46, starOffset, visibleWidth, (x, i) => {
      const y = hash(i * 3.7) * WORLD_HEIGHT * 0.6;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillStyle = `rgba(255,255,255,${tw})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Drifting aurora ribbons across the night sky
  if (theme.decor === 'aurora') {
    const auroraOffset = cameraX * 0.3;
    const ribbonColors = ['rgba(110,220,201,0.25)', 'rgba(184,140,232,0.22)'];
    drawRepeating(220, auroraOffset, visibleWidth, (x, i) => {
      const bandY = 50 + hash(i * 5.3) * 60;
      ctx.strokeStyle = ribbonColors[i % 2];
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let px = -110; px <= 110; px += 10) {
        const py = bandY + Math.sin((px + time * 40 + i * 30) * 0.02) * 14;
        if (px === -110) ctx.moveTo(x + px, py);
        else ctx.lineTo(x + px, py);
      }
      ctx.stroke();
    });
  }

  // Bubbles rising past the coral
  if (theme.decor === 'reef' || theme.decor === 'waterpark') {
    const bubbleOffset = cameraX * 0.7;
    drawRepeating(70, bubbleOffset, visibleWidth, (x, i) => {
      const rise = (time * 26 + hash(i) * 300) % 320;
      const y = WORLD_HEIGHT - 20 - rise;
      if (y < 0) return;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(time * 1.5 + i) * 6, y, 2.5 + hash(i * 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Drifting, pulsing firefly glow
  if (theme.decor === 'firefly' || theme.decor === 'mushroom') {
    const fireflyOffset = cameraX * 0.6;
    drawRepeating(80, fireflyOffset, visibleWidth, (x, i) => {
      const y = WORLD_HEIGHT - 40 - hash(i * 4.1) * 90;
      const glow = 0.3 + 0.5 * Math.abs(Math.sin(time * 2.4 + i * 3));
      const fx = x + Math.sin(time * 0.8 + i) * 14;
      const fy = y + Math.cos(time * 0.6 + i) * 10;
      ctx.fillStyle = `rgba(240,217,85,${glow})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Falling confetti for the campaign's finale world
  if (theme.decor === 'celebration') {
    const confettiOffset = cameraX * 0.85;
    const confettiColors = ['#F0D955', '#E85C7A', '#5CDCE8', '#8FBF6A'];
    drawRepeating(50, confettiOffset, visibleWidth, (x, i) => {
      const y = ((time * 40 + hash(i) * 400) % (WORLD_HEIGHT + 20));
      ctx.save();
      ctx.translate(x + Math.sin(time * 2 + i) * 12, y);
      ctx.rotate(time * 3 + i);
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    });
  }

  ctx.restore();
}

function withAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
