export type Quat = { x: number; y: number; z: number; w: number };

export function quatIdentity(q: Quat) {
  q.x = 0;
  q.y = 0;
  q.z = 0;
  q.w = 1;
}

export function quatNormalize(q: Quat) {
  const m = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  q.x /= m;
  q.y /= m;
  q.z /= m;
  q.w /= m;
}

export function quatMul(a: Quat, b: Quat, out: Quat) {
  const ax = a.x;
  const ay = a.y;
  const az = a.z;
  const aw = a.w;
  out.x = aw * b.x + ax * b.w + ay * b.z - az * b.y;
  out.y = aw * b.y - ax * b.z + ay * b.w + az * b.x;
  out.z = aw * b.z + ax * b.y - ay * b.x + az * b.w;
  out.w = aw * b.w - ax * b.x - ay * b.y - az * b.z;
}

export function quatFromEuler(pitch: number, yaw: number, roll: number, out: Quat) {
  const hy = yaw * 0.5;
  const hp = pitch * 0.5;
  const hr = roll * 0.5;
  const cy = Math.cos(hy);
  const sy = Math.sin(hy);
  const cp = Math.cos(hp);
  const sp = Math.sin(hp);
  const cr = Math.cos(hr);
  const sr = Math.sin(hr);
  out.w = cy * cp * cr + sy * sp * sr;
  out.x = cy * sp * cr + sy * cp * sr;
  out.y = sy * cp * cr - cy * sp * sr;
  out.z = cy * cp * sr - sy * sp * cr;
}

export function quatFromAxisAngle(ax: number, ay: number, az: number, angle: number, out: Quat) {
  const h = angle * 0.5;
  const s = Math.sin(h);
  out.x = ax * s;
  out.y = ay * s;
  out.z = az * s;
  out.w = Math.cos(h);
}

export function quatFromUnitVectors(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  out: Quat,
) {
  const dot = ax * bx + ay * by + az * bz;
  if (dot > 0.999999) {
    quatIdentity(out);
    return;
  }
  if (dot < -0.999999) {
    let ox = 1;
    let oy = 0;
    let oz = 0;
    if (Math.abs(ax) > 0.9) {
      ox = 0;
      oy = 1;
    }
    const cx = oy * az - oz * ay;
    const cy = oz * ax - ox * az;
    const cz = ox * ay - oy * ax;
    const cl = Math.hypot(cx, cy, cz) || 1;
    quatFromAxisAngle(cx / cl, cy / cl, cz / cl, Math.PI, out);
    return;
  }
  out.x = ay * bz - az * by;
  out.y = az * bx - ax * bz;
  out.z = ax * by - ay * bx;
  out.w = 1 + dot;
  quatNormalize(out);
}

export function quatRotate(q: Quat, x: number, y: number, z: number, out: { x: number; y: number; z: number }) {
  const tx = 2 * (q.y * z - q.z * y);
  const ty = 2 * (q.z * x - q.x * z);
  const tz = 2 * (q.x * y - q.y * x);
  out.x = x + q.w * tx + (q.y * tz - q.z * ty);
  out.y = y + q.w * ty + (q.z * tx - q.x * tz);
  out.z = z + q.w * tz + (q.x * ty - q.y * tx);
}

export function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}
