import {
  GRAVITY, MAX_FALL_SPEED, MOVE_SPEED, GROUND_ACCEL, AIR_ACCEL,
  GROUND_FRICTION, AIR_FRICTION, JUMP_VELOCITY, JUMP_CUT_MULTIPLIER,
  COYOTE_TIME, JUMP_BUFFER, PLAYER_W, PLAYER_H,
} from './constants.js';
import { clamp, randRange } from './utils.js';
import { CHARACTERS } from './characters.js';

const EYE_WHITE = '#FFFFFF';
const PUPIL = '#5A4A42';
const DEFAULT_PALETTE = CHARACTERS[0].palette;

// Realistic-style characters are illustrated sprite images
// (icons/characters/<id>.webp); classic characters are drawn procedurally
// from a color palette (see renderProcedural()). An image is loaded once
// per src and reused across every Player instance (the active one, plus
// the character-select previews).
const imageCache = new Map();
export function getCharacterImage(src) {
  let img = imageCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imageCache.set(src, img);
  }
  return img;
}

// Kick off loading every realistic character's art immediately, so by the
// time the player opens the character screen (or a level starts) it's
// very likely already cached and ready to draw with no pop-in.
for (const ch of CHARACTERS) {
  if (ch.palette.img) getCharacterImage(ch.palette.img);
}

export class Player {
  constructor(x, y, palette = DEFAULT_PALETTE) {
    this.spawnX = x;
    this.spawnY = y;
    this.w = PLAYER_W;
    this.h = PLAYER_H;
    this.palette = palette;
    this.reset();
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.facing = 1;
    this.groundPlatform = null;

    this.squashX = 1;
    this.squashY = 1;
    this.targetSquashX = 1;
    this.targetSquashY = 1;
    this.legPhase = 0;
    this.tilt = 0;
    this.breatheTimer = 0;

    this.blinkTimer = randRange(2, 4);
    this.blinking = false;

    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.justJumped = false;
    this.justLanded = false;
    this.justStepped = false;
    this.dead = false;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(dt, input, platforms) {
    this.justJumped = false;
    this.justLanded = false;
    this.justStepped = false;

    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const accel = this.grounded ? GROUND_ACCEL : AIR_ACCEL;
    const friction = this.grounded ? GROUND_FRICTION : AIR_FRICTION;

    if (moveDir !== 0) {
      this.vx += moveDir * accel * dt;
      this.vx = clamp(this.vx, -MOVE_SPEED, MOVE_SPEED);
      this.facing = moveDir;
    } else if (this.vx > 0) {
      this.vx = Math.max(0, this.vx - friction * dt);
    } else if (this.vx < 0) {
      this.vx = Math.min(0, this.vx + friction * dt);
    }

    // Gravity
    this.vy += GRAVITY * dt;
    if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

    // Jump buffering + coyote time
    if (this.grounded) this.coyoteTimer = COYOTE_TIME;
    else this.coyoteTimer -= dt;

    if (input.jumpPressed) this.jumpBufferTimer = JUMP_BUFFER;
    else this.jumpBufferTimer -= dt;

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -JUMP_VELOCITY;
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.grounded = false;
      this.targetSquashX = 0.78;
      this.targetSquashY = 1.28;
      this.justJumped = true;
    }

    // Variable jump height
    if (input.jumpReleasedEdge && this.vy < -JUMP_VELOCITY * JUMP_CUT_MULTIPLIER) {
      this.vy = -JUMP_VELOCITY * JUMP_CUT_MULTIPLIER;
    }

    const wasGrounded = this.grounded;
    this.grounded = false;
    this.groundPlatform = null;

    // Horizontal movement + collision
    this.x += this.vx * dt;
    this.resolveHorizontal(platforms);

    // Vertical movement + collision
    this.y += this.vy * dt;
    this.resolveVertical(platforms);

    // Carry on moving platforms
    if (this.groundPlatform && this.groundPlatform.type === 'moving') {
      this.x += this.groundPlatform.dx || 0;
    }

    if (!wasGrounded && this.grounded) {
      this.justLanded = true;
      this.targetSquashX = 1.32;
      this.targetSquashY = 0.68;
    }

    // Squash/stretch springs back to normal
    const squashSpeed = Math.min(1, dt * 12);
    this.squashX += (this.targetSquashX - this.squashX) * squashSpeed;
    this.squashY += (this.targetSquashY - this.squashY) * squashSpeed;
    const recover = Math.min(1, dt * 9);
    this.targetSquashX += (1 - this.targetSquashX) * recover;
    this.targetSquashY += (1 - this.targetSquashY) * recover;

    // Running cadence - no longer drives a leg swap (see render()), but
    // still paces the footstep sound and the run "hop".
    if (this.grounded && Math.abs(this.vx) > 4) {
      const prevPhase = this.legPhase;
      this.legPhase += dt * (5 + Math.abs(this.vx) / 28);
      if (Math.floor(this.legPhase / Math.PI) > Math.floor(prevPhase / Math.PI)) {
        this.justStepped = true;
      }
    } else {
      this.legPhase += dt * 1.2;
    }

    // Air tilt
    const targetTilt = this.grounded ? 0 : clamp(this.vx / MOVE_SPEED, -1, 1) * 0.22;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 8);

    // Blinking (classic/procedural characters only; harmless no-op cost
    // for realistic/image characters, which don't read it)
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (this.blinking) {
        this.blinking = false;
        this.blinkTimer = randRange(2, 5);
      } else {
        this.blinking = true;
        this.blinkTimer = 0.12;
      }
    }

    this.breatheTimer += dt;
  }

  idleTick(dt) {
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (this.blinking) {
        this.blinking = false;
        this.blinkTimer = randRange(2, 5);
      } else {
        this.blinking = true;
        this.blinkTimer = 0.12;
      }
    }
    this.breatheTimer += dt;
  }

  bounce(velocity) {
    this.vy = -velocity;
    this.grounded = false;
    this.groundPlatform = null;
    this.targetSquashX = 0.65;
    this.targetSquashY = 1.45;
  }

  resolveHorizontal(platforms) {
    // Only the ground is a solid wall; floating/moving platforms can be
    // entered from the side and below (one-way, land-on-top only).
    for (const p of platforms) {
      if (p.type !== 'ground') continue;
      if (
        this.x + this.w > p.x &&
        this.x < p.x + p.w &&
        this.y + this.h > p.y &&
        this.y < p.y + p.h
      ) {
        if (this.vx > 0) {
          this.x = p.x - this.w;
        } else if (this.vx < 0) {
          this.x = p.x + p.w;
        }
        this.vx = 0;
      }
    }
  }

  resolveVertical(platforms) {
    for (const p of platforms) {
      if (
        this.x + this.w > p.x &&
        this.x < p.x + p.w &&
        this.y + this.h > p.y &&
        this.y < p.y + p.h
      ) {
        if (this.vy > 0) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.grounded = true;
          this.groundPlatform = p;
        } else if (this.vy < 0 && p.type === 'ground') {
          this.y = p.y + p.h;
          this.vy = 0;
        }
      }
    }
  }

  render(ctx) {
    const cx = this.x + this.w / 2;
    const baseR = this.w / 2;

    // Shadow
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(cx, this.y + this.h + 4, baseR * 0.9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (this.palette.img) this.renderImage(ctx, cx, baseR);
    else this.renderProcedural(ctx, cx, baseR);
  }

  renderImage(ctx, cx, baseR) {
    const img = getCharacterImage(this.palette.img);
    if (!img.complete || !img.naturalWidth) return; // not loaded yet - skip this frame

    // A gentle up-down hop while running, since one static image can't
    // swap leg poses the way the hand-drawn classic characters' run cycle
    // does.
    const running = this.grounded && Math.abs(this.vx) > 30;
    const walkBob = running ? Math.abs(Math.sin(this.legPhase)) * 2.5 : 0;

    // A faint idle "breathing" pulse when standing still, so the character
    // doesn't look frozen between jumps.
    const idling = this.grounded && Math.abs(this.vx) < 10 ? 1 : 0;
    const breathe = 1 + Math.sin(this.breatheTimer * 2.2) * 0.018 * idling;

    ctx.save();
    ctx.translate(cx, this.y + this.h - walkBob);
    ctx.rotate(this.tilt);
    ctx.scale((this.facing < 0 ? -1 : 1) * this.squashX / breathe, this.squashY * breathe);

    const drawH = baseR * 2.4;
    const drawW = drawH * (img.naturalWidth / img.naturalHeight);
    ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);

    ctx.restore();
  }

  renderProcedural(ctx, cx, baseR) {
    ctx.save();
    ctx.translate(cx, this.y + this.h);
    ctx.rotate(this.tilt);
    // A faint idle "breathing" pulse when standing still, so the character
    // doesn't look frozen between jumps - fades out while airborne or moving.
    const idling = this.grounded && Math.abs(this.vx) < 10 ? 1 : 0;
    const breathe = 1 + Math.sin(this.breatheTimer * 2.2) * 0.018 * idling;
    ctx.scale(this.squashX / breathe, this.squashY * breathe);

    const shape = this.palette.shape || 'bear';

    // Tail (drawn behind the body)
    if (shape === 'fox' || shape === 'otter' || shape === 'dragon') {
      const tailSide = -this.facing;
      const tailLen = shape === 'otter' ? 0.55 : shape === 'dragon' ? 0.95 : 0.75;
      const tailW = shape === 'fox' ? 0.35 : 0.3;
      ctx.save();
      ctx.translate(tailSide * baseR * 0.95, -baseR * 0.5);
      ctx.rotate(tailSide * 0.35);
      ctx.fillStyle = this.palette.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * tailW, baseR * tailLen, 0, 0, Math.PI * 2);
      ctx.fill();
      if (shape === 'dragon') {
        ctx.fillStyle = this.palette.bodyShade;
        ctx.beginPath();
        ctx.moveTo(0, -baseR * tailLen * 0.9);
        ctx.lineTo(baseR * 0.18, -baseR * tailLen * 0.55);
        ctx.lineTo(0, -baseR * tailLen * 0.3);
        ctx.closePath();
        ctx.fill();
      } else {
        const bellyW = shape === 'fox' ? 0.24 : 0.2;
        const bellyH = shape === 'fox' ? 0.32 : 0.28;
        ctx.fillStyle = this.palette.belly;
        ctx.beginPath();
        ctx.ellipse(0, baseR * 0.35, baseR * bellyW, baseR * bellyH, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Shell (drawn behind the body)
    if (shape === 'turtle') {
      ctx.fillStyle = this.palette.bodyShade;
      ctx.beginPath();
      ctx.ellipse(0, -baseR * 0.9, baseR * 1.38, baseR * 1.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ears (drawn behind the body so the base is hidden)
    this.drawEars(ctx, baseR, shape);

    // Feet
    const footBob = Math.sin(this.legPhase) * 3 * (this.grounded ? 1 : 0);
    ctx.fillStyle = this.palette.foot;
    ctx.strokeStyle = this.palette.bodyShade;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    for (const side of [-1, 1]) {
      const fx = side * baseR * 0.45;
      const fy = -2 - footBob * side;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(fx - 3, fy - 4);
      ctx.lineTo(fx - 3, fy + 2);
      ctx.moveTo(fx + 3, fy - 4);
      ctx.lineTo(fx + 3, fy + 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Body
    const grad = ctx.createRadialGradient(-baseR * 0.3, -baseR * 1.6, baseR * 0.3, 0, -baseR, baseR * 1.6);
    grad.addColorStop(0, this.palette.bodyLight);
    grad.addColorStop(1, this.palette.body);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -baseR, baseR, baseR, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.palette.bodyShade;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Soft fur tufts along the crown, for a bit more texture than a flat
    // silhouette (skipped on the shell-backed turtle).
    if (shape !== 'turtle') {
      ctx.strokeStyle = this.palette.bodyShade;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const a = -Math.PI / 2 + i * 0.22;
        const x0 = Math.cos(a) * baseR * 0.95;
        const y0 = -baseR + Math.sin(a) * baseR * 0.95;
        const x1 = Math.cos(a) * baseR * 1.12;
        const y1 = -baseR + Math.sin(a) * baseR * 1.12;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Belly
    ctx.fillStyle = this.palette.belly;
    ctx.beginPath();
    ctx.ellipse(0, -baseR * 0.78, baseR * 0.62, baseR * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.palette.bodyShade;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Shell scute pattern
    if (shape === 'turtle') {
      ctx.fillStyle = this.palette.bodyShade;
      ctx.globalAlpha = 0.45;
      this.drawHexagon(ctx, 0, -baseR * 0.85, baseR * 0.30);
      this.drawHexagon(ctx, -baseR * 0.55, -baseR * 0.62, baseR * 0.24);
      this.drawHexagon(ctx, baseR * 0.55, -baseR * 0.62, baseR * 0.24);
      this.drawHexagon(ctx, -baseR * 0.40, -baseR * 1.20, baseR * 0.22);
      this.drawHexagon(ctx, baseR * 0.40, -baseR * 1.20, baseR * 0.22);
      ctx.globalAlpha = 1;
    }

    // Shading crescent
    ctx.fillStyle = this.palette.bodyShade;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(baseR * 0.35, -baseR * 0.55, baseR * 0.55, baseR * 0.85, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Glossy highlight, for a shinier "toy" look rather than a flat fill
    const sheen = ctx.createRadialGradient(
      -baseR * 0.4, -baseR * 1.55, 1, -baseR * 0.4, -baseR * 1.55, baseR * 0.55
    );
    sheen.addColorStop(0, 'rgba(255,255,255,0.55)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.ellipse(-baseR * 0.4, -baseR * 1.55, baseR * 0.55, baseR * 0.4, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // A signature accessory on unlockable characters, so paying coins for
    // one gets you something visibly special rather than just a recolor.
    this.drawAccessory(ctx, baseR);

    // Cheeks
    ctx.fillStyle = this.palette.cheek;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(-baseR * 0.55 * this.facing, -baseR * 0.95, baseR * 0.18, baseR * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Eyes - bigger and glossier than a flat dot-eye for a more expressive
    // look.
    const eyeY = -baseR * 1.46;
    const eyeSpacing = baseR * 0.52;
    const eyeDir = this.facing * baseR * 0.12;
    for (const side of [-1, 1]) {
      const ex = side * eyeSpacing + eyeDir;
      ctx.fillStyle = EYE_WHITE;
      ctx.beginPath();
      const eyeH = this.blinking ? 1.5 : baseR * 0.38;
      ctx.ellipse(ex, eyeY, baseR * 0.28, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!this.blinking) {
        ctx.strokeStyle = 'rgba(0,0,0,0.15)';
        ctx.lineWidth = 1;
        ctx.stroke();
        const pupilOffset = baseR * 0.07 * this.facing;
        ctx.fillStyle = this.palette.bodyShade;
        ctx.beginPath();
        ctx.ellipse(ex + pupilOffset, eyeY + baseR * 0.05, baseR * 0.19, baseR * 0.21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PUPIL;
        ctx.beginPath();
        ctx.ellipse(ex + pupilOffset, eyeY + baseR * 0.06, baseR * 0.12, baseR * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(ex + pupilOffset - baseR * 0.05, eyeY - baseR * 0.02, baseR * 0.055, baseR * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.ellipse(ex + pupilOffset + baseR * 0.06, eyeY + baseR * 0.11, baseR * 0.025, baseR * 0.025, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Nose
    if (shape !== 'duck' && shape !== 'penguin') {
      ctx.fillStyle = this.palette.bodyShade;
      ctx.beginPath();
      ctx.ellipse(eyeDir * 0.5, -baseR * 1.18, baseR * 0.07, baseR * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Whiskers, for the shapes with a visible muzzle
    if (shape === 'cat' || shape === 'fox' || shape === 'otter') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.3, -baseR * 1.08 + i * baseR * 0.07);
          ctx.lineTo(side * baseR * 0.62, -baseR * 1.1 + i * baseR * 0.1);
          ctx.stroke();
        }
      }
    }

    // Mouth / beak
    if (shape === 'duck') {
      const beakW = baseR * 0.42;
      const beakH = this.grounded ? baseR * 0.16 : baseR * 0.24;
      ctx.fillStyle = '#F4A93B';
      ctx.beginPath();
      ctx.ellipse(eyeDir * 0.5, -baseR * 1.02, beakW, beakH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D9842A';
      ctx.lineWidth = Math.max(1, baseR * 0.04);
      ctx.beginPath();
      ctx.moveTo(eyeDir * 0.5 - beakW, -baseR * 1.02);
      ctx.lineTo(eyeDir * 0.5 + beakW, -baseR * 1.02);
      ctx.stroke();
    } else if (shape === 'penguin') {
      ctx.fillStyle = '#F0A030';
      ctx.beginPath();
      ctx.moveTo(eyeDir * 0.5 - baseR * 0.14, -baseR * 1.0);
      ctx.lineTo(eyeDir * 0.5 + baseR * 0.14, -baseR * 1.0);
      ctx.lineTo(eyeDir * 0.5, -baseR * 0.88);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8C5A42';
      ctx.lineWidth = Math.max(1.5, baseR * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (!this.grounded) {
        // open "o" while airborne
        ctx.ellipse(eyeDir * 0.5, -baseR * 1.05, baseR * 0.14, baseR * 0.18, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#8C5A42';
        ctx.fill();
      } else {
        ctx.arc(eyeDir * 0.5, -baseR * 1.1, baseR * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawEars(ctx, baseR, shape) {
    const p = this.palette;
    switch (shape) {
      case 'bear':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.bodyShade;
          ctx.beginPath();
          ctx.ellipse(side * baseR * 0.62, -baseR * 1.78, baseR * 0.30, baseR * 0.30, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.belly;
          ctx.beginPath();
          ctx.ellipse(side * baseR * 0.62, -baseR * 1.78, baseR * 0.15, baseR * 0.15, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'bunny':
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * baseR * 0.40, -baseR * 1.65);
          ctx.rotate(side * 0.18);
          ctx.fillStyle = p.body;
          ctx.beginPath();
          ctx.ellipse(0, -baseR * 0.55, baseR * 0.22, baseR * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.cheek;
          ctx.beginPath();
          ctx.ellipse(0, -baseR * 0.50, baseR * 0.11, baseR * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      case 'cat':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.body;
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.35, -baseR * 1.55);
          ctx.lineTo(side * baseR * 0.85, -baseR * 2.15);
          ctx.lineTo(side * baseR * 1.0, -baseR * 1.35);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = p.cheek;
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.45, -baseR * 1.58);
          ctx.lineTo(side * baseR * 0.78, -baseR * 2.0);
          ctx.lineTo(side * baseR * 0.88, -baseR * 1.42);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'owl':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.bodyShade;
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.08, -baseR * 1.58);
          ctx.lineTo(side * baseR * 0.42, -baseR * 2.35);
          ctx.lineTo(side * baseR * 0.58, -baseR * 1.5);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'fox':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.body;
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.30, -baseR * 1.5);
          ctx.lineTo(side * baseR * 0.95, -baseR * 2.25);
          ctx.lineTo(side * baseR * 1.05, -baseR * 1.30);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = p.belly;
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.42, -baseR * 1.55);
          ctx.lineTo(side * baseR * 0.88, -baseR * 2.05);
          ctx.lineTo(side * baseR * 0.95, -baseR * 1.40);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'koala':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.body;
          ctx.beginPath();
          ctx.ellipse(side * baseR * 1.05, -baseR * 1.35, baseR * 0.40, baseR * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.belly;
          ctx.beginPath();
          ctx.ellipse(side * baseR * 1.05, -baseR * 1.35, baseR * 0.20, baseR * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'otter':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.body;
          ctx.beginPath();
          ctx.ellipse(side * baseR * 0.55, -baseR * 1.68, baseR * 0.20, baseR * 0.20, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'dragon':
        for (const side of [-1, 1]) {
          ctx.fillStyle = p.bodyShade;
          ctx.beginPath();
          ctx.moveTo(side * baseR * 0.18, -baseR * 1.6);
          ctx.lineTo(side * baseR * 0.38, -baseR * 2.3);
          ctx.lineTo(side * baseR * 0.5, -baseR * 1.52);
          ctx.closePath();
          ctx.fill();
        }
        break;
      default:
        break;
    }
  }

  drawHexagon(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // A small signature accessory (bow, bandana, or flower) that most
  // unlockable classic characters wear, so picking one feels like a
  // distinct pick rather than just a different paint job on the same
  // shape.
  drawAccessory(ctx, baseR) {
    const acc = this.palette.accessory;
    if (!acc) return;
    const color = acc.color;

    if (acc.type === 'bow') {
      const y = -baseR * 1.9;
      ctx.fillStyle = color;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(side * baseR * 0.28, y - baseR * 0.16);
        ctx.lineTo(side * baseR * 0.28, y + baseR * 0.16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, y, baseR * 0.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc.type === 'bandana') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, -baseR * 0.28, baseR * 0.7, baseR * 0.18, 0, 0, Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(baseR * 0.1, -baseR * 0.24);
      ctx.lineTo(baseR * 0.3, baseR * 0.02);
      ctx.lineTo(baseR * 0.0, -baseR * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (acc.type === 'flower') {
      const y = -baseR * 1.9;
      ctx.fillStyle = color;
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * baseR * 0.12, y + Math.sin(a) * baseR * 0.12, baseR * 0.1, baseR * 0.07, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F0C955';
      ctx.beginPath();
      ctx.arc(0, y, baseR * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
