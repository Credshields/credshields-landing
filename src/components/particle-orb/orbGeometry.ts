const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export type Cloud = {
  rest: Float32Array;
  count: number;
  shell: number;
};

export function buildOrb(shellCount: number, logo: boolean): Cloud {
  const rings = logo ? 3 : 0;
  const perRing = logo ? 180 : 0;
  const nucleus = logo ? 70 : 0;
  const count = shellCount + rings * perRing + nucleus;
  const rest = new Float32Array(count * 3);
  let n = 0;

  const shell = Math.max(2, shellCount);
  for (let i = 0; i < shell; i++) {
    const y = Math.max(-1, Math.min(1, 1 - (i / (shell - 1)) * 2 + (hash01(i) - 0.5) * 0.045));
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN * i + hash01(i + 3) * 0.35;
    const radius = 0.985 + hash01(i + 9) * 0.03;
    const o = n * 3;
    rest[o] = Math.cos(theta) * radial * radius;
    rest[o + 1] = y * radius;
    rest[o + 2] = Math.sin(theta) * radial * radius;
    n += 1;
  }

  if (logo) {
    const rx = 0.36;
    const ry = 0.125;
    for (let ring = 0; ring < rings; ring++) {
      const spin = (ring * Math.PI) / 3;
      const c = Math.cos(spin);
      const s = Math.sin(spin);
      for (let i = 0; i < perRing; i++) {
        const a = (i / perRing) * Math.PI * 2;
        const jitter = ((i * 13) % 7) / 7 - 0.5;
        const x = Math.cos(a) * (rx + jitter * 0.012);
        const y = Math.sin(a) * (ry + jitter * 0.008);
        const z = Math.sin(a * 2) * 0.012;
        const o = n * 3;
        rest[o] = x * c - y * s;
        rest[o + 1] = x * s + y * c;
        rest[o + 2] = z;
        n += 1;
      }
    }
    for (let i = 0; i < nucleus; i++) {
      const y = 1 - (i / Math.max(1, nucleus - 1)) * 2;
      const radial = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN * i;
      const o = n * 3;
      const r = 0.04;
      rest[o] = Math.cos(theta) * radial * r;
      rest[o + 1] = y * r;
      rest[o + 2] = Math.sin(theta) * radial * r;
      n += 1;
    }
  }

  return { rest, count: n, shell };
}

function hash01(i: number) {
  let x = Math.imul(i + 1, 374761393);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}
