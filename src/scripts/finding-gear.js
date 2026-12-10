import * as THREE from "three";

// Autonomous finding gear for #fix.
// Scene and timing are ported from the handoff "Five-Step Gear Process" composition.
// The design-tool player stays out; this file advances the same timeline.

const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

const NAMES = ["Attack", "Validate", "Evidence", "Remediate", "Retest"];
const STEPS = [
  { n: "01", label: "Attack", head: "The agents attack the app, inside the scope the team set.", term: "GET /api/admin/metrics with a forged HS256 cookie → 200 OK", status: "Exploit found" },
  { n: "02", label: "Validate", head: "Whatever worked is run again from a clean session. If it does not reproduce, it is dropped.", term: "Reproduced 3 times from a clean session · exploit validated", status: "Exploit reproduced" },
  { n: "03", label: "Evidence", head: "The finding lists the requests, the steps to reproduce it, what it exposes, and how to fix it.", term: "Observed: forged cookie accepted, admin access granted", status: "Reported with evidence" },
  { n: "04", label: "Remediate", head: "The team ships a fix, working from the steps in the finding.", term: "Expected: 401 or 403 for a token the login service did not issue", status: "Fix shipped" },
  { n: "05", label: "Retest", head: "The same exploit runs again, this time against the fix.", term: "Retest: forged cookie rejected · 401", status: "Closed: the exploit no longer works" },
];

const SCENE_ORDER = [
  ["Intro", 3],
  ["Attack", 5.5],
  ["Validate", 5.5],
  ["Evidence", 5.5],
  ["Remediate", 5.5],
  ["Retest", 6.5],
  ["Outro", 3],
];
const CUES = {};
let cursor = 0;
for (const [name, duration] of SCENE_ORDER) {
  CUES[name] = cursor;
  cursor += duration;
}
const DURATION = cursor;
const HOLD = CUES.Retest + 4;

const THEME = {
  disc: "#F7FAF6",
  ink: "#0E1F12",
  accent: "#2F7D1C",
  line: "#8DB592",
  faint: "#C3D8C5",
  side: 0xe9f1e7,
  wedge: 0x7be05a,
  beam: 0x46d02a,
  coin: 0xffffff,
  active: 0x2f7d1c,
  done: 0xd6eecc,
  trace: 0x2f7d1c,
  shadow: 0.13,
};

const DEG = Math.PI / 180;
const R = 9;
const HGT = 1.1;
const NODE_R = 5.8;
const CORE_R = 2.3;
const BEAM_L = 4.6;
const FOCUS = 200 * DEG;
const FOCUS_X = NODE_R * Math.cos(FOCUS);
const FOCUS_Z = NODE_R * Math.sin(FOCUS);
const FRAME = { dist: 0.9, look: 0.62, lookY: 1.35 };

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOutCubic = (t) => {
  const u = t - 1;
  return u * u * u + 1;
};
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1);
const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};
const easeInOutBack = (t) => {
  const c1 = 1.70158;
  const c2 = c1 * 1.525;
  return t < 0.5
    ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
    : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
};

function tween({ from = 0, to = 1, start = 0, end = 1, ease = easeOutCubic }) {
  return (time) => {
    if (end <= start) return time >= end ? to : from;
    if (time <= start) return from;
    if (time >= end) return to;
    return from + (to - from) * ease((time - start) / (end - start));
  };
}

const MOTION = {
  enter: (a, b) => tween({ start: a, end: b, ease: easeOutCubic }),
  turn: (a, b) => tween({ start: a, end: b, ease: easeInOutBack }),
  pop: (a, b) => tween({ start: a, end: b, ease: easeOutBack }),
  draw: (a, b) => tween({ start: a, end: b, ease: easeInOutCubic }),
};

const thetaK = (k) => k * 72 * DEG;
const phiK = (k) => thetaK(k) - FOCUS;

function gearGeo(radius, teeth, depth, height) {
  const shape = new THREE.Shape();
  const step = (2 * Math.PI) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const angle = i * step;
    [[radius - depth, angle], [radius, angle + step * 0.12], [radius, angle + step * 0.5], [radius - depth, angle + step * 0.62]].forEach(([rr, aa], j) => {
      const x = rr * Math.cos(aa);
      const y = rr * Math.sin(aa);
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function makeTex(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

function flatCircle(radius, y, material) {
  const geometry = new THREE.CircleGeometry(radius, 128);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = y;
  return mesh;
}

function stepSpan(index) {
  const start = CUES[NAMES[index]];
  const end = index < 4 ? CUES[NAMES[index + 1]] : CUES.Outro;
  return { start, end };
}

function computeState(time, drift) {
  const starts = NAMES.map((name) => CUES[name]);
  const ends = [CUES.Validate, CUES.Evidence, CUES.Remediate, CUES.Retest, CUES.Outro];
  let phi = phiK(-1);
  for (let k = 0; k < 5; k += 1) phi += 72 * DEG * MOTION.turn(starts[k], starts[k] + 1.3)(time);
  let trace = 0;
  for (let k = 1; k < 5; k += 1) trace += 72 * DEG * MOTION.enter(starts[k] + 0.15, starts[k] + 1.25)(time);
  trace += 72 * DEG * MOTION.draw(CUES.Retest + 3.0, CUES.Retest + 4.2)(time);
  const reset = (k) => 1 - MOTION.enter(CUES.Outro + 0.6 + k * 0.12, CUES.Outro + 1.2 + k * 0.12)(time);
  const nodes = starts.map((start, k) => ({
    active: MOTION.pop(start + 1.0, start + 1.6)(time) * (1 - MOTION.enter(ends[k] - 0.7, ends[k] - 0.2)(time)),
    done: MOTION.enter(ends[k] - 0.6, ends[k] - 0.2)(time) * reset(k),
  }));
  let beam = 0;
  starts.forEach((start, k) => {
    beam = Math.max(beam, MOTION.enter(start + 1.3, start + 2.1)(time) * (1 - MOTION.enter(ends[k] - 0.9, ends[k] - 0.4)(time)));
  });
  const traceOp = trace > 0 ? 1 - MOTION.enter(CUES.Outro + 0.4, CUES.Outro + 1.4)(time) : 0;
  const loop = drift ? (2 * Math.PI * time) / DURATION : 0;
  return {
    phi,
    trace,
    traceOp,
    nodes,
    beam,
    dist: 27.5 + (drift ? 1.6 * Math.cos(loop) : 0),
    az: drift ? 0.05 * Math.sin(loop) : 0,
  };
}

function buildScene(canvas) {
  const probe = document.createElement("canvas");
  const gl = probe.getContext("webgl2") || probe.getContext("webgl");
  if (!gl) return null;

  const th = THEME;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd5e2d5, 0.85));
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(-7, 20, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: th.shadow }));
  ground.receiveShadow = true;
  scene.add(ground);

  const disc = new THREE.Group();
  scene.add(disc);
  const body = new THREE.Mesh(gearGeo(R, 200, 0.09, HGT), new THREE.MeshStandardMaterial({ color: th.side, roughness: 0.75 }));
  body.castShadow = true;
  disc.add(body);
  const topRadius = R - 0.09;

  const topTex = makeTex(2048, (ctx, size) => {
    const k = size / 2 / topRadius;
    const c = size / 2;
    const u = size / 2048;
    const circ = (radius, width, color, dash) => {
      ctx.setLineDash((dash || []).map((d) => d * u));
      ctx.lineWidth = width * u;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(c, c, radius * k, 0, Math.PI * 2);
      ctx.stroke();
    };
    const point = (radius, angle) => [c + radius * k * Math.cos(angle), c + radius * k * Math.sin(angle)];
    ctx.fillStyle = th.disc;
    ctx.fillRect(0, 0, size, size);
    const shade = ctx.createRadialGradient(size * 0.42, size * 0.4, size * 0.05, c, c, c);
    shade.addColorStop(0, "rgba(255,255,255,.35)");
    shade.addColorStop(0.75, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(0,0,0,.045)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
    circ(topRadius - 0.05, 2.5, th.line);
    circ(topRadius - 0.45, 1.5, th.faint);
    circ(topRadius - 0.75, 2, th.line, [16, 12]);
    circ(topRadius - 1.05, 2, th.line);
    circ(CORE_R + 0.45, 2, th.line);
    circ(CORE_R + 0.75, 1.5, th.faint, [8, 9]);
    circ(NODE_R, 1.5, th.faint, [5, 10]);
    ctx.setLineDash([]);
    for (let i = 0; i < 5; i += 1) {
      const angle = thetaK(i) + 36 * DEG;
      ctx.strokeStyle = th.line;
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      ctx.moveTo(...point(CORE_R + 0.45, angle));
      ctx.lineTo(...point(topRadius - 1.05, angle));
      ctx.stroke();
      ctx.save();
      ctx.translate(...point(topRadius - 1.75, thetaK(i)));
      ctx.rotate(thetaK(i) + Math.PI / 2);
      ctx.fillStyle = th.line;
      ctx.font = `500 ${30 * u}px ${MONO}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${STEPS[i].n}  ${STEPS[i].label.toUpperCase().split("").join(" ")}`, 0, 0);
      ctx.restore();
    }
    for (let i = 0; i < 180; i += 1) {
      const angle = i * 2 * DEG;
      ctx.strokeStyle = th.faint;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(...point(topRadius - 0.45, angle));
      ctx.lineTo(...point(topRadius - (i % 5 ? 0.32 : 0.16), angle));
      ctx.stroke();
    }
  });
  disc.add(flatCircle(topRadius, HGT + 0.003, new THREE.MeshBasicMaterial({ map: topTex })));
  const topShadow = flatCircle(topRadius, HGT + 0.006, new THREE.ShadowMaterial({ opacity: th.shadow * 0.9 }));
  topShadow.receiveShadow = true;
  disc.add(topShadow);

  const wedges = [];
  for (let i = 0; i < 5; i += 1) {
    const t = thetaK(i);
    const inner = CORE_R + 0.45;
    const outer = topRadius - 1.05;
    const geometry = new THREE.RingGeometry(inner, outer, 64, 1, -(t + 36 * DEG), 72 * DEG);
    geometry.rotateX(-Math.PI / 2);
    const fill = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: th.wedge, transparent: true, opacity: 0, depthWrite: false }));
    fill.position.y = HGT + 0.01;
    disc.add(fill);
    const pts = [];
    for (let j = 0; j <= 40; j += 1) {
      const angle = t - 36 * DEG + (j * 72 * DEG) / 40;
      pts.push(new THREE.Vector3(outer * Math.cos(angle), 0, outer * Math.sin(angle)));
    }
    for (let j = 40; j >= 0; j -= 1) {
      const angle = t - 36 * DEG + (j * 72 * DEG) / 40;
      pts.push(new THREE.Vector3(inner * Math.cos(angle), 0, inner * Math.sin(angle)));
    }
    pts.push(pts[0].clone());
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: th.beam, transparent: true, opacity: 0 }),
    );
    line.position.y = HGT + 0.015;
    disc.add(line);
    wedges.push({ fill, line });
  }

  const capTex = (index, state) => makeTex(512, (ctx, size) => {
    const c = size / 2;
    const u = size / 256;
    const accent = `#${new THREE.Color(th.active).getHexString()}`;
    const fill = state === "active" ? accent : state === "done" ? `#${new THREE.Color(th.done).getHexString()}` : "#ffffff";
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = state === "pending" ? th.line : state === "active" ? "rgba(255,255,255,.5)" : accent;
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.arc(c, c, size * 0.41, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5 * u;
    ctx.setLineDash([4 * u, 5 * u]);
    ctx.beginPath();
    ctx.arc(c, c, size * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    if (state === "done") {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 15 * u;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(c - 36 * u, c + 2 * u);
      ctx.lineTo(c - 10 * u, c + 28 * u);
      ctx.lineTo(c + 40 * u, c - 28 * u);
      ctx.stroke();
    } else {
      ctx.fillStyle = state === "active" ? "#fff" : th.ink;
      ctx.font = `600 ${104 * u}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(index + 1), c, c + 6 * u);
    }
  });

  const glowTex = makeTex(256, (ctx, size) => {
    const glow = ctx.createRadialGradient(size / 2, size / 2, size * 0.2, size / 2, size / 2, size / 2);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  });

  const nodeGeo = (() => {
    const points = [];
    const radius = 0.85;
    const height = 0.34;
    const bevel = 0.07;
    points.push(new THREE.Vector2(0, 0), new THREE.Vector2(radius - 0.02, 0), new THREE.Vector2(radius, 0.02), new THREE.Vector2(radius, height - bevel));
    for (let j = 1; j <= 8; j += 1) {
      const angle = (j / 8) * (Math.PI / 2);
      points.push(new THREE.Vector2(radius - bevel + bevel * Math.cos(angle), height - bevel + bevel * Math.sin(angle)));
    }
    points.push(new THREE.Vector2(0, height));
    return new THREE.LatheGeometry(points, 64);
  })();

  const nodes = [];
  for (let i = 0; i < 5; i += 1) {
    const group = new THREE.Group();
    const t = thetaK(i);
    group.position.set(NODE_R * Math.cos(t), HGT, NODE_R * Math.sin(t));
    const material = new THREE.MeshStandardMaterial({ color: th.coin, roughness: 0.45, metalness: 0.02 });
    const coin = new THREE.Mesh(nodeGeo, material);
    coin.castShadow = true;
    group.add(coin);
    const tex = { pending: capTex(i, "pending"), active: capTex(i, "active"), done: capTex(i, "done") };
    const capMat = new THREE.MeshBasicMaterial({ map: tex.pending });
    group.add(flatCircle(0.81, 0.342, capMat));
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: glowTex, color: th.wedge, transparent: true, opacity: 0, depthWrite: false }),
    );
    glow.position.set(group.position.x, HGT + 0.02, group.position.z);
    disc.add(glow);
    disc.add(group);
    nodes.push({ group, material, capMat, tex, glow });
  }

  const traceMat = new THREE.MeshBasicMaterial({ color: th.trace, transparent: true });
  let trace = null;
  let traceArc = -1;
  const setTrace = (arc, opacity) => {
    const a = Math.round(arc / (0.5 * DEG)) * 0.5 * DEG;
    if (a !== traceArc) {
      if (trace) {
        disc.remove(trace);
        trace.geometry.dispose();
        trace = null;
      }
      traceArc = a;
      if (a > 0.001) {
        const geometry = new THREE.TorusGeometry(NODE_R, 0.085, 6, Math.max(8, Math.ceil(a / (1.5 * DEG))), a);
        geometry.rotateX(Math.PI / 2);
        trace = new THREE.Mesh(geometry, traceMat);
        trace.position.y = HGT + 0.02;
        trace.scale.y = 0.3;
        disc.add(trace);
      }
    }
    traceMat.opacity = opacity;
  };

  const core = new THREE.Mesh(gearGeo(CORE_R, 48, 0.1, 0.75), new THREE.MeshStandardMaterial({ color: th.side, roughness: 0.6 }));
  core.position.y = HGT;
  core.castShadow = true;
  scene.add(core);
  const coreTex = makeTex(1024, (ctx, size) => {
    const c = size / 2;
    const k = size / 2 / (CORE_R - 0.1);
    ctx.fillStyle = th.disc;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = th.line;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(c, c, (CORE_R - 0.35) * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c, c, (CORE_R - 0.6) * k, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = th.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 46px ${MONO}`;
    ctx.fillText("THE FINDING", c, c - 30);
    ctx.fillStyle = `#${new THREE.Color(th.active).getHexString()}`;
    ctx.font = `600 64px ${FONT}`;
    ctx.fillText("Session forgery", c, c + 50);
  });
  scene.add(flatCircle(CORE_R - 0.1, HGT + 0.753, new THREE.MeshBasicMaterial({ map: coreTex })));

  const beam = new THREE.Group();
  scene.add(beam);
  const beamCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1, 12).translate(0, 0.5, 0),
    new THREE.MeshBasicMaterial({ color: th.beam }),
  );
  const beamGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 1, 24, 1, true).translate(0, 0.5, 0),
    new THREE.MeshBasicMaterial({ color: th.beam, transparent: true, opacity: 0.2, depthWrite: false }),
  );
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 16).translate(0, 0.2, 0), new THREE.MeshBasicMaterial({ color: th.beam }));
  beam.add(beamCore, beamGlow, cone);
  const nodeTopY = HGT + 0.34 + 0.5;
  beam.position.set(FOCUS_X, nodeTopY, FOCUS_Z);

  const coinColor = new THREE.Color(th.coin);
  const doneColor = new THREE.Color(th.done);
  const activeColor = new THREE.Color(th.active);
  const mixed = new THREE.Color();
  const pointer = new THREE.Vector3();
  let sizedWidth = 0;
  let sizedHeight = 0;

  function resize(width, height) {
    if (width < 2 || height < 2 || (width === sizedWidth && height === sizedHeight)) return;
    sizedWidth = width;
    sizedHeight = height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    // Shift the frame down so the beam tip and its label clear the card edge.
    const headroom = Math.round(Math.min(64, height * 0.1));
    camera.setViewOffset(width, height, 0, -headroom, width, height);
  }

  function render(state) {
    disc.rotation.y = state.phi;
    core.rotation.y = -state.phi * 2.5;
    nodes.forEach((node, index) => {
      const step = state.nodes[index];
      node.group.position.y = HGT + step.active * 0.5;
      node.group.rotation.y = -state.phi;
      mixed.copy(coinColor).lerp(doneColor, step.done).lerp(activeColor, step.active);
      node.material.color.copy(mixed);
      node.material.emissive.copy(mixed).multiplyScalar(0.35);
      const map = step.active > 0.5 ? node.tex.active : step.done > 0.5 ? node.tex.done : node.tex.pending;
      if (node.capMat.map !== map) node.capMat.map = map;
      node.glow.material.opacity = step.active * 0.85;
      wedges[index].fill.material.opacity = step.active * 0.3;
      wedges[index].line.material.opacity = step.active;
    });
    setTrace(state.trace, state.traceOp);
    beam.visible = state.beam > 0.002;
    const length = Math.max(0.001, state.beam * BEAM_L);
    beamCore.scale.y = length;
    beamGlow.scale.y = length;
    cone.position.y = length;
    cone.scale.setScalar(Math.min(1, state.beam * 3));
    const distance = state.dist * FRAME.dist;
    const elevation = 36 * DEG;
    camera.position.set(
      distance * Math.cos(elevation) * Math.sin(state.az),
      distance * Math.sin(elevation),
      distance * Math.cos(elevation) * Math.cos(state.az),
    );
    camera.lookAt(FOCUS_X * FRAME.look, FRAME.lookY, FOCUS_Z * FRAME.look);
    renderer.render(scene, camera);
    pointer.set(FOCUS_X, nodeTopY + BEAM_L + 0.4, FOCUS_Z).project(camera);
    return { x: ((pointer.x + 1) / 2) * 100, y: ((1 - pointer.y) / 2) * 100 };
  }

  function dispose() {
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { resize, render, dispose };
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function win(time, a, b, c, d) {
  return MOTION.enter(a, b)(time) * (1 - MOTION.enter(c, d)(time));
}

export function mountFindingGear(root) {
  root._gearStop?.();
  let alive = true;

  root.innerHTML = `
    <div class="cs-gear__stage">
      <div class="cs-gear__copy"></div>
      <div class="cs-gear__view">
        <div class="cs-gear__fit">
          <canvas aria-label="A finding moves around a gear: attack, validate, evidence, remediate, and retest, until the exploit no longer works."></canvas>
          <div class="cs-gear__calls"></div>
          <div class="cs-gear__closed" hidden><span aria-hidden="true">✓</span> CLOSED</div>
        </div>
      </div>
    </div>`;

  const copy = root.querySelector(".cs-gear__copy");
  const view = root.querySelector(".cs-gear__view");
  const fit = root.querySelector(".cs-gear__fit");
  const canvas = root.querySelector("canvas");
  const calls = root.querySelector(".cs-gear__calls");
  const closedEl = root.querySelector(".cs-gear__closed");

  const intro = document.createElement("div");
  intro.className = "cs-gear__step";
  intro.innerHTML = `<div class="cs-gear__body"><p class="cs-gear__k">The finding</p><h3 class="cs-gear__t">Forged session cookie grants admin access</h3></div>`;
  copy.appendChild(intro);

  const steps = STEPS.map((step) => {
    const node = document.createElement("div");
    node.className = "cs-gear__step";
    node.innerHTML = `
      <div class="cs-gear__n">${step.n}</div>
      <div class="cs-gear__body">
        <p class="cs-gear__k">${step.label}</p>
        <h3 class="cs-gear__t">${step.head}</h3>
        <div class="cs-gear__term"><i></i><span></span></div>
      </div>`;
    copy.appendChild(node);
    return node;
  });

  const outro = document.createElement("div");
  outro.className = "cs-gear__step";
  outro.innerHTML = `<div class="cs-gear__body"><p class="cs-gear__k">Closed</p><h3 class="cs-gear__t">The exploit no longer works.</h3></div>`;
  copy.appendChild(outro);

  const bars = document.createElement("div");
  bars.className = "cs-gear__bars";
  bars.innerHTML = STEPS.map(() => "<span><i></i></span>").join("");
  copy.appendChild(bars);

  const callouts = STEPS.map((step) => {
    const node = document.createElement("div");
    node.className = "cs-gear__call";
    node.hidden = true;
    node.innerHTML = `<p class="cs-gear__ck">Step ${step.n} · ${step.label}</p><p class="cs-gear__cs"><b>${step.label}:</b> ${step.status}</p>`;
    calls.appendChild(node);
    return node;
  });

  let scene = null;
  let running = true;
  let visible = true;
  let frame = 0;
  const started = performance.now();

  const fonts = Promise.all([
    document.fonts.load(`600 40px ${FONT}`),
    document.fonts.load(`500 20px ${MONO}`),
  ]).catch(() => {});
  fonts.then(() => {
    if (!alive || !root.isConnected) return;
    scene = buildScene(canvas);
  });

  function paint(now) {
    if (!root.isConnected) {
      running = false;
      return;
    }
    const still = reducedMotion();
    const time = still ? HOLD : ((now - started) / 1000) % DURATION;
    const state = computeState(time, !still);
    const blink = Math.floor(time * 2.5) % 2 === 0;
    const introOp = win(time, 0.3, 1.0, CUES.Attack - 0.5, CUES.Attack);
    const outroOp = win(time, CUES.Outro + 0.2, CUES.Outro + 0.8, DURATION - 0.8, DURATION - 0.3);
    intro.style.opacity = String(introOp);
    intro.style.visibility = introOp > 0.01 ? "visible" : "hidden";
    intro.style.transform = `translateY(${(1 - introOp) * 24}px)`;
    outro.style.opacity = String(outroOp);
    outro.style.visibility = outroOp > 0.01 ? "visible" : "hidden";
    outro.style.transform = `translateY(${(1 - outroOp) * 24}px)`;

    let active = 0;
    let activeOpacity = -1;
    steps.forEach((node, index) => {
      const { start, end } = stepSpan(index);
      const opacity = win(time, start + 0.4, start + 1.1, end - 0.5, end - 0.1);
      const enter = MOTION.enter(start + 0.4, start + 1.1)(time);
      const exit = MOTION.enter(end - 0.5, end - 0.1)(time);
      if (opacity > activeOpacity) {
        active = index;
        activeOpacity = opacity;
      }
      node.style.opacity = String(opacity);
      node.style.visibility = opacity > 0.01 ? "visible" : "hidden";
      node.querySelector(".cs-gear__n").style.transform = `translateY(${(1 - enter) * 28 - exit * 16}px)`;
      node.querySelector(".cs-gear__body").style.transform = `translateY(${(1 - enter) * 22 - exit * 12}px)`;
      const typed = MOTION.enter(start + 1.2, start + 1.2 + STEPS[index].term.length * 0.028)(time);
      node.querySelector(".cs-gear__term span").textContent = STEPS[index].term.slice(0, Math.round(STEPS[index].term.length * typed));
      node.querySelector(".cs-gear__term i").style.opacity = blink || typed < 1 ? "1" : "0.25";
      const span = end - start;
      const fill = Math.max(0, Math.min(1, (time - start) / span));
      bars.children[index].firstElementChild.style.width = `${fill * 100}%`;
      const callout = win(time, start + 1.9, start + 2.5, end - 0.9, end - 0.5);
      callouts[index].hidden = callout <= 0.02;
      callouts[index].style.opacity = String(callout);
      callouts[index].style.transform = `translateY(calc(-100% + ${(1 - callout) * 14}px))`;
    });
    bars.style.opacity = String(win(time, CUES.Attack - 0.3, CUES.Attack + 0.3, CUES.Outro + 0.2, CUES.Outro + 0.7));
    root.dataset.step = activeOpacity > introOp && activeOpacity > outroOp ? STEPS[active].label : introOp >= outroOp ? "Intro" : "Outro";

    const closed = MOTION.pop(CUES.Retest + 3.0, CUES.Retest + 3.5)(time) * (1 - MOTION.enter(CUES.Outro - 0.9, CUES.Outro - 0.5)(time));
    closedEl.hidden = closed <= 0.02;
    closedEl.style.opacity = String(Math.min(1, closed));
    closedEl.style.transform = `scale(${0.6 + 0.4 * Math.min(1, closed)})`;

    if (scene) {
      scene.resize(fit.clientWidth, fit.clientHeight);
      const point = scene.render(state);
      calls.style.left = `${point.x}%`;
      calls.style.top = `${point.y}%`;
      closedEl.style.left = `${point.x}%`;
      closedEl.style.top = `calc(${point.y}% + 18px)`;
    }

    if (running && visible && !still) frame = requestAnimationFrame(paint);
  }

  frame = requestAnimationFrame(paint);

  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible && running && !reducedMotion()) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    }
  }, { threshold: 0.05 });
  observer.observe(root);

  const onHide = () => {
    if (document.hidden) {
      visible = false;
      return;
    }
    visible = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  };
  document.addEventListener("visibilitychange", onHide);

  const stop = () => {
    alive = false;
    running = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", onHide);
    scene?.dispose();
    if (root._gearStop === stop) delete root._gearStop;
  };
  root._gearStop = stop;
  return stop;
}
