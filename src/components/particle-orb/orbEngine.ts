import { animate } from "motion";
import { buildOrb } from "./orbGeometry";
import {
  quatFromAxisAngle,
  quatFromEuler,
  quatFromUnitVectors,
  quatIdentity,
  quatMul,
  quatNormalize,
  quatRotate,
  smoothstep,
  type Quat,
} from "./orbMath";

export type OrbOptions = {
  shellCount: number;
  logo: boolean;
  color: string;
  logoColor: string;
  interactive: boolean;
};

type Playback = { stop: () => void };

export class OrbEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private shellColor: string;
  private logoColor: string;
  private bins: number[][];
  private count: number;
  private shell: number;
  private rest: Float32Array;
  private pos: Float32Array;
  private vel: Float32Array;
  private depth: Float32Array;
  private screenX: Float32Array;
  private screenY: Float32Array;
  private reveal = 0;
  private squeeze = 0;
  private revealAnim: Playback | null = null;
  private squeezeAnim: Playback | null = null;
  private reduced: boolean;
  private raf = 0;
  private running = false;
  private last = 0;
  private elapsed = 0;
  private spin = 0.4;
  private hoverX = 0;
  private hoverY = 0;
  private hoverTargetX = 0;
  private hoverTargetY = 0;
  private pointerInside = false;
  private pointerX = 0;
  private pointerY = 0;
  private influence = 0;
  private dragging = false;
  private pointerId = -1;
  private lastDragAt = 0;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private readonly user: Quat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly idle: Quat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly pose: Quat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly delta: Quat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly spinQ: Quat = { x: 0, y: 0, z: 0, w: 1 };
  private readonly av = { x: 0, y: 0, z: 0 };
  private readonly ball = { x: 0, y: 0, z: 0 };
  private readonly ballPrev = { x: 0, y: 0, z: 0 };
  private readonly rotated = { x: 0, y: 0, z: 0 };
  private readonly hit = { x: 0, y: 0, z: 0 };
  private hitActive = false;
  private interactive = true;

  constructor(canvas: HTMLCanvasElement, options: OrbOptions) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    this.ctx = ctx;
    this.shellColor = options.color;
    this.logoColor = options.logoColor;
    this.bins = Array.from({ length: 8 }, () => []);
    const cloud = buildOrb(options.shellCount, options.logo);
    this.count = cloud.count;
    this.shell = cloud.shell;
    this.rest = cloud.rest;
    this.pos = cloud.rest.slice();
    this.vel = new Float32Array(cloud.count * 3);
    this.depth = new Float32Array(cloud.count);
    this.screenX = new Float32Array(cloud.count);
    this.screenY = new Float32Array(cloud.count);
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (this.reduced) this.reveal = 1;
    else this.playReveal();

    this.interactive = options.interactive;
    canvas.style.touchAction = options.interactive ? "none" : "auto";
    canvas.style.cursor = options.interactive ? "grab" : "default";
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onPointerLeave = this.onPointerLeave.bind(this);
    if (options.interactive) {
      canvas.addEventListener("pointerdown", this.onPointerDown);
      canvas.addEventListener("pointermove", this.onPointerMove);
      canvas.addEventListener("pointerup", this.onPointerUp);
      canvas.addEventListener("pointercancel", this.onPointerUp);
      canvas.addEventListener("pointerleave", this.onPointerLeave);
    }
    this.ro.observe(canvas);
    this.resize();
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private playReveal() {
    this.revealAnim = animate(0, 1, {
      type: "spring",
      stiffness: 32,
      damping: 14,
      restDelta: 0.001,
      onUpdate: (value) => {
        this.reveal = value;
      },
    });
  }

  private playSqueeze(to: number) {
    this.squeezeAnim?.stop();
    const from = this.squeeze;
    this.squeezeAnim = animate(from, to, {
      type: "spring",
      stiffness: 460,
      damping: 26,
      onUpdate: (value) => {
        this.squeeze = value;
      },
    });
  }

  private resize = () => {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    this.elapsed += dt;
    this.step(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.frame);
  };

  private step(dt: number) {
    if (!this.reduced) this.spin += dt * 0.18;
    const sway = this.reduced ? 0 : 1;
    this.hoverX += (this.hoverTargetX - this.hoverX) * (1 - Math.exp(-5 * dt));
    this.hoverY += (this.hoverTargetY - this.hoverY) * (1 - Math.exp(-5 * dt));
    quatFromEuler(
      Math.sin(this.elapsed * 0.7) * 0.14 * sway + this.hoverY,
      this.spin + this.hoverX,
      Math.sin(this.elapsed * 0.45) * 0.07 * sway,
      this.idle,
    );

    if (this.dragging && performance.now() - this.lastDragAt > 50) {
      this.av.x *= Math.exp(-14 * dt);
      this.av.y *= Math.exp(-14 * dt);
      this.av.z *= Math.exp(-14 * dt);
    }
    if (!this.dragging) this.restoreOrientation(dt);

    quatMul(this.user, this.idle, this.pose);
    this.solvePointer(dt);

    const sx = 1 - this.squeeze * 0.08;
    const sy = 1 - this.squeeze * 0.22;
    const stiffness = 34;
    const damping = 8.5;
    const reach = 0.48;
    const push = 16 * this.influence;

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      const gather = this.reduced ? 1 : smoothstep(0.08 + (i % 17) / 80, 0.72, this.reveal);
      const spread = 1 + (1 - gather) * 1.7;
      const tx = this.rest[o] * spread * sx;
      const ty = this.rest[o + 1] * spread * sy;
      const tz = this.rest[o + 2] * spread * sx;
      let fx = (tx - this.pos[o]) * stiffness - this.vel[o] * damping;
      let fy = (ty - this.pos[o + 1]) * stiffness - this.vel[o + 1] * damping;
      let fz = (tz - this.pos[o + 2]) * stiffness - this.vel[o + 2] * damping;
      if (this.hitActive && i < this.shell) {
        const dx = this.pos[o] - this.hit.x;
        const dy = this.pos[o + 1] - this.hit.y;
        const dz = this.pos[o + 2] - this.hit.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < reach && dist > 1e-4) {
          const falloff = (1 - dist / reach) ** 2;
          const s = (push * falloff) / dist;
          fx += dx * s;
          fy += dy * s;
          fz += dz * s;
        }
      }
      this.vel[o] += fx * dt;
      this.vel[o + 1] += fy * dt;
      this.vel[o + 2] += fz * dt;
      this.pos[o] += this.vel[o] * dt;
      this.pos[o + 1] += this.vel[o + 1] * dt;
      this.pos[o + 2] += this.vel[o + 2] * dt;
    }
  }

  private restoreOrientation(dt: number) {
    const w = Math.min(1, Math.max(-1, this.user.w));
    const sinHalf = Math.hypot(this.user.x, this.user.y, this.user.z);
    const angle = 2 * Math.atan2(sinHalf, w);
    if (sinHalf > 1e-5) {
      const inv = 1 / sinHalf;
      const torque = -7.5 * angle;
      this.av.x += this.user.x * inv * torque * dt;
      this.av.y += this.user.y * inv * torque * dt;
      this.av.z += this.user.z * inv * torque * dt;
    }
    const damp = Math.exp(-2.8 * dt);
    this.av.x *= damp;
    this.av.y *= damp;
    this.av.z *= damp;
    const speed = Math.hypot(this.av.x, this.av.y, this.av.z);
    if (speed < 1e-3 && angle < 1e-3) {
      quatIdentity(this.user);
      this.av.x = 0;
      this.av.y = 0;
      this.av.z = 0;
      return;
    }
    if (speed < 1e-4) return;
    const capped = Math.min(speed, 7);
    quatFromAxisAngle(this.av.x / speed, this.av.y / speed, this.av.z / speed, capped * dt, this.spinQ);
    quatMul(this.spinQ, this.user, this.delta);
    this.user.x = this.delta.x;
    this.user.y = this.delta.y;
    this.user.z = this.delta.z;
    this.user.w = this.delta.w;
    quatNormalize(this.user);
  }

  private solvePointer(dt: number) {
    const target = this.pointerInside && !this.dragging ? 1 : this.dragging ? 0.35 : 0;
    this.influence += (target - this.influence) * (1 - Math.exp(-8 * dt));
    if (this.influence < 0.02 || !this.pointerInside) {
      this.hitActive = false;
      return;
    }
    const radiusPx = Math.min(this.width, this.height) * 0.34;
    const cx = this.width * 0.5;
    const cy = this.height * 0.48;
    const nx = (this.pointerX - cx) / radiusPx;
    const ny = (this.pointerY - cy) / radiusPx;
    const r2 = nx * nx + ny * ny;
    if (r2 > 1.05) {
      this.hitActive = false;
      this.hoverTargetX = 0;
      this.hoverTargetY = 0;
      return;
    }
    this.hoverTargetX = Math.max(-1, Math.min(1, nx)) * 0.16;
    this.hoverTargetY = Math.max(-1, Math.min(1, ny)) * -0.12;
    const z = Math.sqrt(Math.max(0, 1 - Math.min(1, r2)));
    const inv: Quat = { x: -this.pose.x, y: -this.pose.y, z: -this.pose.z, w: this.pose.w };
    quatRotate(inv, nx, ny, z, this.hit);
    this.hitActive = true;
  }

  private draw() {
    const ctx = this.ctx;
    const radiusPx = Math.min(this.width, this.height) * 0.34;
    const cx = this.width * 0.5;
    const cy = this.height * 0.48;
    const cam = 3.15;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.count; i++) {
      const o = i * 3;
      quatRotate(this.pose, this.pos[o], this.pos[o + 1], this.pos[o + 2], this.rotated);
      const f = cam / (cam - this.rotated.z);
      this.screenX[i] = cx + this.rotated.x * f * radiusPx;
      this.screenY[i] = cy + this.rotated.y * f * radiusPx;
      this.depth[i] = this.rotated.z;
    }

    for (const bin of this.bins) bin.length = 0;
    for (let i = 0; i < this.count; i++) {
      const b = Math.max(0, Math.min(7, ((this.depth[i] + 1) * 4) | 0));
      this.bins[b].push(i);
    }
    const gatherBase = this.reduced ? 1 : Math.min(1, this.reveal * 1.15);

    for (let b = 0; b < this.bins.length; b++) {
      const bin = this.bins[b];
      const facing = b / 7;
      ctx.fillStyle = this.shellColor;
      ctx.globalAlpha = (0.34 + facing * facing * 0.66) * gatherBase;
      for (let k = 0; k < bin.length; k++) {
        const i = bin[k];
        if (i >= this.shell) continue;
        const size = 1.55 + facing * 1.35;
        ctx.fillRect(this.screenX[i], this.screenY[i], size, size);
      }
      ctx.fillStyle = this.logoColor;
      ctx.globalAlpha = (0.45 + facing * 0.55) * gatherBase;
      for (let k = 0; k < bin.length; k++) {
        const i = bin[k];
        if (i < this.shell) continue;
        const size = 1.7 + facing * 0.8;
        ctx.fillRect(this.screenX[i], this.screenY[i], size, size);
      }
    }
    ctx.globalAlpha = 1;
  }

  private pixelRadius() {
    return Math.min(this.width, this.height) * 0.34;
  }

  private ballVector(clientX: number, clientY: number, out: { x: number; y: number; z: number }) {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const x = (px - this.width * 0.5) / this.pixelRadius();
    const y = -((py - this.height * 0.48) / this.pixelRadius());
    const r2 = x * x + y * y;
    out.x = x;
    out.y = y;
    out.z = r2 <= 0.5 ? Math.sqrt(1 - r2) : 0.5 / Math.sqrt(Math.max(r2, 1e-4));
    const m = Math.hypot(out.x, out.y, out.z) || 1;
    out.x /= m;
    out.y /= m;
    out.z /= m;
  }

  private onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    this.pointerInside = true;
    this.pointerX = event.clientX - this.canvas.getBoundingClientRect().left;
    this.pointerY = event.clientY - this.canvas.getBoundingClientRect().top;
    const localX = this.pointerX - this.width * 0.5;
    const localY = this.pointerY - this.height * 0.48;
    if (localX * localX + localY * localY > this.pixelRadius() ** 2 * 1.15) return;
    this.dragging = true;
    this.pointerId = event.pointerId;
    this.lastDragAt = performance.now();
    this.av.x = 0;
    this.av.y = 0;
    this.av.z = 0;
    this.ballVector(event.clientX, event.clientY, this.ballPrev);
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture needs an active pointer. The drag still tracks move events.
    }
    this.canvas.style.cursor = "grabbing";
    this.playSqueeze(1);
    event.preventDefault();
  }

  private onPointerMove(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = event.clientX - rect.left;
    this.pointerY = event.clientY - rect.top;
    this.pointerInside = true;
    if (!this.dragging || event.pointerId !== this.pointerId) {
      const localX = this.pointerX - this.width * 0.5;
      const localY = this.pointerY - this.height * 0.48;
      const over = localX * localX + localY * localY <= this.pixelRadius() ** 2 * 1.05;
      this.canvas.style.cursor = over ? "grab" : "default";
      return;
    }
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastDragAt) / 1000));
    this.lastDragAt = now;
    this.ballVector(event.clientX, event.clientY, this.ball);
    quatFromUnitVectors(
      this.ballPrev.x,
      this.ballPrev.y,
      this.ballPrev.z,
      this.ball.x,
      this.ball.y,
      this.ball.z,
      this.delta,
    );
    quatMul(this.delta, this.user, this.spinQ);
    this.user.x = this.spinQ.x;
    this.user.y = this.spinQ.y;
    this.user.z = this.spinQ.z;
    this.user.w = this.spinQ.w;
    quatNormalize(this.user);
    const sinHalf = Math.hypot(this.delta.x, this.delta.y, this.delta.z);
    const angle = 2 * Math.atan2(sinHalf, this.delta.w);
    if (sinHalf > 1e-5) {
      const speed = Math.min(Math.abs(angle) / dt, 7);
      const sign = Math.sign(angle || 1);
      this.av.x = (this.delta.x / sinHalf) * speed * sign;
      this.av.y = (this.delta.y / sinHalf) * speed * sign;
      this.av.z = (this.delta.z / sinHalf) * speed * sign;
    }
    this.ballPrev.x = this.ball.x;
    this.ballPrev.y = this.ball.y;
    this.ballPrev.z = this.ball.z;
  }

  private onPointerUp(event: PointerEvent) {
    if (!this.dragging || event.pointerId !== this.pointerId) return;
    this.dragging = false;
    this.pointerId = -1;
    if (this.canvas.hasPointerCapture(event.pointerId)) this.canvas.releasePointerCapture(event.pointerId);
    this.canvas.style.cursor = "grab";
    this.playSqueeze(0);
  }

  private onPointerLeave() {
    if (this.dragging) return;
    this.pointerInside = false;
    this.hoverTargetX = 0;
    this.hoverTargetY = 0;
    this.canvas.style.cursor = "grab";
  }

  private ro = new ResizeObserver(() => this.resize());

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.revealAnim?.stop();
    this.squeezeAnim?.stop();
    this.ro.disconnect();
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerup", this.onPointerUp);
    this.canvas.removeEventListener("pointercancel", this.onPointerUp);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
  }
}

