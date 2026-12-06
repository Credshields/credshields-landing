import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { Vector3 } from "three";
import { fitPointCloud } from "./fitPointCloud";

type SurfaceMesh = {
  geometry: object;
  matrixWorld?: { elements: number[] };
};

// Area-weighted samples from a mesh, then recentered and fit to `radius`.
export function sampleMeshSurface(mesh: SurfaceMesh, count: number, radius: number): Float32Array {
  const sampler = new MeshSurfaceSampler(mesh).build();
  const probe = new Vector3();
  const raw = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    sampler.sample(probe);
    raw[i * 3] = probe.x;
    raw[i * 3 + 1] = probe.y;
    raw[i * 3 + 2] = probe.z;
  }
  return fitPointCloud(raw, radius);
}
