const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export function fibonacciSphere(count: number, radius: number): Float32Array {
  const n = Math.max(2, count);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const radial = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN * i;
    const o = i * 3;
    out[o] = Math.cos(theta) * radial * radius;
    out[o + 1] = y * radius;
    out[o + 2] = Math.sin(theta) * radial * radius;
  }
  return out;
}
