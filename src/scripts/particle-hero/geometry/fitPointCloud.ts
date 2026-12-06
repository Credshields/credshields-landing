export function fitPointCloud(positions: Float32Array, radius: number): Float32Array {
  const count = Math.floor(positions.length / 3);
  const out = new Float32Array(count * 3);
  if (count === 0) return out;

  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < count; i++) {
    cx += positions[i * 3];
    cy += positions[i * 3 + 1];
    cz += positions[i * 3 + 2];
  }
  cx /= count;
  cy /= count;
  cz /= count;

  let max = 0;
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3] - cx;
    const y = positions[i * 3 + 1] - cy;
    const z = positions[i * 3 + 2] - cz;
    const d = Math.hypot(x, y, z);
    if (d > max) max = d;
  }
  const scale = max > 1e-6 ? radius / max : 1;
  for (let i = 0; i < count; i++) {
    out[i * 3] = (positions[i * 3] - cx) * scale;
    out[i * 3 + 1] = (positions[i * 3 + 1] - cy) * scale;
    out[i * 3 + 2] = (positions[i * 3 + 2] - cz) * scale;
  }
  return out;
}
