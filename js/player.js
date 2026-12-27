import {
  GRAVITY, MAX_FALL_SPEED, MOVE_SPEED, GROUND_ACCEL, AIR_ACCEL,
  GROUND_FRICTION, AIR_FRICTION, JUMP_VELOCITY, JUMP_CUT_MULTIPLIER,
  COYOTE_TIME, JUMP_BUFFER, PLAYER_W, PLAYER_H,
} from './constants.js';
import { clamp } from './utils.js';
import { CHARACTERS } from './characters.js';

const DEFAULT_PALETTE = CHARACTERS[0].palette;

// Character art is a realistic-style illustrated sprite per character
// (icons/characters/<id>.webp) rather than hand-drawn shapes, so it's
// loaded once per image src and reused across every Player instance
// (the active one, plus the character-select previews).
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

// Kick off loading every character's art immediately, so by the time the
// player opens the character screen (or a level starts) it's very likely
// already cached and ready to draw with no pop-in.
for (const ch of CHARACTERS) getCharacterImage(ch.palette.img);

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

    this.breatheTimer += dt;
  }

  idleTick(dt) {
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

    const img = getCharacterImage(this.palette.img);
    if (!img.complete || !img.naturalWidth) return; // not loaded yet - skip this frame

    // A gentle up-down hop while running, since one static image can't
    // swap leg poses the way the old hand-drawn run cycle did.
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
}
