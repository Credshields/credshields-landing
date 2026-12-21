import * as THREE from "three";

// Live honeycomb-glass shield, ported from the handoff prototype (Three.js r160).
// Runs only from a client script. WebGL is created here, never during SSR.
export function buildShield(canvas, opts) {
  const T = THREE;
  const probe = document.createElement("canvas");
  const glOk = probe.getContext("webgl2") || probe.getContext("webgl");
  if (!glOk) return null;

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;

  const env = new T.Scene();
  env.background = new T.Color("#324a37");
  function strip(w, h, col, i, pos) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col }));
    m.material.color.multiplyScalar(i);
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 0, 0);
    env.add(m);
  }
  strip(12, 2, "#F4F8F4", 6, [0, 8, -2]);
  strip(2, 14, "#F4F8F4", 5, [-9, 2, 3]);
  strip(2, 12, "#A8FF45", 3, [8, -1, 4]);
  strip(6, 1.2, "#F4F8F4", 8, [3, 6, 8]);
  strip(10, 1, "#A8FF45", 2, [0, -8, 2]);
  const pm = new T.PMREMGenerator(renderer);
  const envTex = pm.fromScene(env, 0.02).texture;
  pm.dispose();

  const scene = new T.Scene();
  scene.environment = envTex;
  const cam = new T.PerspectiveCamera(28, 1, 0.1, 100);
  cam.position.set(3.2, 1.6, 12.5);
  cam.lookAt(0, -0.2, 0);

  let seed = 3;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  function mk(k, cy) {
    const p = new T.Shape();
    function f(x, y) {
      return [x * k, (y - cy) * k + cy];
    }
    const a = f(-1.7, 1.5);
    p.moveTo(a[0], a[1]);
    let b = f(0, 1.85);
    let c = f(1.7, 1.5);
    p.quadraticCurveTo(b[0], b[1], c[0], c[1]);
    b = f(1.9, -0.4);
    c = f(0, -2.1);
    p.quadraticCurveTo(b[0], b[1], c[0], c[1]);
    b = f(-1.9, -0.4);
    c = f(-1.7, 1.5);
    p.quadraticCurveTo(b[0], b[1], c[0], c[1]);
    return p;
  }
  const outline = mk(0.985, -0.3).getPoints(160);
  function inside(x, y) {
    let c = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[i];
      const b = outline[j];
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }

  const g = new T.Group();
  scene.add(g);
  const deepM = new T.MeshPhysicalMaterial({ color: "#1E3A24", metalness: 0.25, roughness: 0.3, clearcoat: 1 });
  const glass = new T.MeshPhysicalMaterial({
    color: "#EEF7EA",
    transmission: 1,
    thickness: 0.5,
    roughness: 0.03,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    attenuationColor: new T.Color("#2E7D0E"),
    attenuationDistance: 3,
    envMapIntensity: 1.5,
  });
  const forestG = new T.MeshPhysicalMaterial({
    color: "#2E7D0E",
    transmission: 0.45,
    thickness: 0.4,
    roughness: 0.06,
    ior: 1.5,
    clearcoat: 1,
    envMapIntensity: 1.3,
  });
  const lime = new T.MeshPhysicalMaterial({
    color: "#A8FF45",
    emissive: "#A8FF45",
    emissiveIntensity: 0.3,
    roughness: 0.3,
    clearcoat: 1,
  });
  const rimShape = mk(1.05, -0.3);
  rimShape.holes.push(mk(0.965, -0.3));
  const rim = new T.Mesh(
    new T.ExtrudeGeometry(rimShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 64,
    }),
    deepM,
  );
  rim.position.z = -0.22;
  g.add(rim);

  const D = 0.22;
  function dome(x, y) {
    return Math.max(0, D * (1 - Math.pow(x / 2.05, 2) - Math.pow((y + 0.25) / 2.35, 2)));
  }
  const s = 0.23;
  const hw = s * Math.sqrt(3);
  function hexPts(k) {
    const a = [];
    for (let i = 0; i < 6; i++) {
      const t = Math.PI / 6 + (i * Math.PI) / 3;
      a.push(new T.Vector2(Math.cos(t) * s * k, Math.sin(t) * s * k));
    }
    return a;
  }
  const cellGeo = new T.ExtrudeGeometry(new T.Shape(hexPts(0.84)), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const cellGeoS = new T.ExtrudeGeometry(new T.Shape(hexPts(0.78)), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const fr = new T.Shape(hexPts(1.0));
  fr.holes.push(new T.Path(hexPts(0.86)));
  const frameGeo = new T.ExtrudeGeometry(fr, { depth: 0.08, bevelEnabled: false });
  const cells = [];
  for (let r = -9; r <= 8; r++) {
    for (let c = -8; c <= 8; c++) {
      const cx = c * hw + (r % 2 ? hw / 2 : 0);
      const cy = r * s * 1.5;
      if (!inside(cx, cy)) continue;
      const corners = hexPts(1);
      let nin = 0;
      for (let q = 0; q < 6; q++) if (inside(corners[q].x + cx, corners[q].y + cy)) nin++;
      if (nin < 4) continue;
      const rr = rnd();
      if (rr < 0.04) continue;
      let mat = glass;
      let lift = 0;
      let geo = cellGeo;
      let kind = "glass";
      if (rr < 0.09) {
        mat = lime;
        lift = 0.16;
        geo = cellGeoS;
        kind = "lime";
      } else if (rr < 0.17) {
        mat = forestG;
        lift = 0.03;
        kind = "forest";
      } else if (rr < 0.3) {
        lift = 0.05 + rnd() * 0.14;
      }
      const z = dome(cx, cy);
      const e = 0.02;
      const n = new T.Vector3(
        -(dome(cx + e, cy) - dome(cx - e, cy)) / (2 * e),
        -(dome(cx, cy + e) - dome(cx, cy - e)) / (2 * e),
        1,
      ).normalize();
      const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n);
      const cell = new T.Mesh(geo, mat);
      cell.quaternion.copy(quat);
      cell.position.set(cx, cy, z).addScaledVector(n, lift - 0.07);
      g.add(cell);
      const fm = new T.Mesh(frameGeo, deepM);
      fm.quaternion.copy(quat);
      fm.position.set(cx, cy, z).addScaledVector(n, -0.06);
      g.add(fm);
      cells.push({ mesh: cell, base: cell.position.clone(), n, mat, kind, x: cx, y: cy });
    }
  }
  const back = new T.Mesh(
    new T.ExtrudeGeometry(mk(0.965, -0.3), { depth: 0.08, bevelEnabled: false, curveSegments: 64 }),
    new T.MeshPhysicalMaterial({
      color: "#F4F8F4",
      transmission: 1,
      thickness: 0.2,
      roughness: 0.05,
      ior: 1.4,
      attenuationColor: new T.Color("#2E7D0E"),
      attenuationDistance: 20,
    }),
  );
  back.position.z = -0.32;
  g.add(back);
  const ringMat = new T.MeshPhysicalMaterial({ color: "#4a6650", roughness: 0.5, transparent: true, opacity: 0.6 });
  const r1 = new T.Mesh(new T.TorusGeometry(2.95, 0.013, 12, 200), ringMat);
  r1.rotation.set(1.3, 0.2, 0.12);
  g.add(r1);
  const r2 = new T.Mesh(new T.TorusGeometry(3.3, 0.009, 12, 200), ringMat);
  r2.rotation.set(1.12, -0.55, 0.35);
  g.add(r2);
  const probes = [];
  function addProbe(ring, ang, rad, mesh, speed) {
    g.add(mesh);
    probes.push({ ring, ang, rad, mesh, speed });
  }
  const fragGeo = new T.ExtrudeGeometry(new T.Shape(hexPts(0.7)), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  function hexFrag() {
    const m = new T.Mesh(fragGeo, glass);
    m.rotation.set(0.5, 0.8, 0.2);
    return m;
  }
  addProbe(r1, 0.6, 2.95, hexFrag(), 0.25);
  addProbe(r1, 3.5, 2.95, new T.Mesh(new T.SphereGeometry(0.09, 20, 14), lime), 0.25);
  addProbe(r2, 2.1, 3.3, hexFrag(), -0.18);
  addProbe(r2, 5.0, 3.3, new T.Mesh(new T.SphereGeometry(0.07, 20, 14), lime), -0.18);
  scene.add(new T.AmbientLight("#F4F8F4", 0.3));
  const key = new T.DirectionalLight("#F4F8F4", 1.2);
  key.position.set(4, 7, 5);
  scene.add(key);

  function nearest(x, y) {
    let best = null;
    let bd = 1e9;
    cells.forEach((cell) => {
      const d = (cell.x - x) * (cell.x - x) + (cell.y - y) * (cell.y - y);
      if (d < bd) {
        bd = d;
        best = cell;
      }
    });
    return best;
  }
  const anchors = [nearest(-0.9, 1.0), nearest(1.15, 0.2), nearest(0.6, -1.0), nearest(-0.85, -0.7)];

  let ready = false;
  const rot = { x: 0.08, y: -0.38 };
  const target = { x: 0.08, y: -0.38 };
  const hover = { x: 0, y: 0 };
  let drag = null;
  const t0 = performance.now();
  let last = t0;
  let active = null;
  let nextProbe = 1.2;
  let W = 0;
  let H = 0;
  let raf = 0;
  let disposed = false;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== W || h !== H) {
      W = w;
      H = h;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
  }
  const v = new T.Vector3();
  function project(cell) {
    v.copy(cell.base).addScaledVector(cell.n, 0.08);
    g.localToWorld(v);
    v.project(cam);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
  }
  function frame(now) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    resize();
    if (!W) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;
    if (!drag) {
      target.y = -0.38 + Math.sin(t * 0.25) * 0.22 + hover.x * 0.35;
      target.x = 0.08 + Math.sin(t * 0.17) * 0.06 - hover.y * 0.25;
    }
    rot.x += (target.x - rot.x) * 0.08;
    rot.y += (target.y - rot.y) * 0.08;
    g.rotation.set(rot.x, rot.y, 0.03);
    g.position.y = Math.sin(t * 0.8) * 0.06;
    probes.forEach((p) => {
      p.ang += p.speed * dt;
      p.mesh.position.set(p.rad * Math.cos(p.ang), p.rad * Math.sin(p.ang), 0).applyEuler(p.ring.rotation);
      p.mesh.rotation.y += dt;
    });
    nextProbe -= dt;
    if (!active && nextProbe <= 0) {
      const pool = cells.filter((cell) => cell.kind === "glass");
      active = { c: pool[Math.floor(Math.random() * pool.length)], age: 0 };
      active.c.mesh.material = lime;
    }
    if (active) {
      active.age += dt;
      const k = Math.sin(Math.min(1, active.age / 1.4) * Math.PI);
      active.c.mesh.position.copy(active.c.base).addScaledVector(active.c.n, 0.22 * k);
      if (active.age >= 1.4) {
        active.c.mesh.material = active.c.mat;
        active.c.mesh.position.copy(active.c.base);
        active = null;
        nextProbe = 0.9 + Math.random() * 1.2;
      }
    }
    renderer.render(scene, cam);
    if (!ready) {
      ready = true;
      if (opts && opts.onReady) opts.onReady();
    }
    if (opts && opts.onAnchors) opts.onAnchors(anchors.map(project));
  }
  raf = requestAnimationFrame(frame);
  return {
    setHover(x, y) {
      hover.x = x;
      hover.y = y;
    },
    dragStart() {
      drag = { y: rot.y, x: rot.x };
      target.x = rot.x;
      target.y = rot.y;
    },
    dragMove(dx, dy) {
      if (!drag) return;
      target.y = drag.y + dx * 0.006;
      target.x = Math.max(-0.5, Math.min(0.6, drag.x + dy * 0.004));
    },
    dragEnd() {
      drag = null;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      renderer.dispose();
    },
  };
}

const PIN_SIDE = [1, 0, 0, 1];

const PINS = [
  {
    k: "01 · Map",
    t: "The agent maps the application the way a user sees it",
    d: "It signs in with the test accounts the team provides, walks every flow, and enumerates the endpoints, parameters, and permissions behind the login.",
    l1: "GET /api/v2 · 42 endpoints enumerated",
    l2: "Scope: 4 roles, 11 authenticated flows",
  },
  {
    k: "02 · Probe",
    t: "The agent forms a hypothesis and attempts exploitation",
    d: "It replays account reads with a second user’s session, swaps identifiers and tokens, and chains low severity weaknesses into something that matters.",
    l1: "GET /api/v2/accounts/8841 · session: user B",
    l2: "200 OK · owner: customer A",
  },
  {
    k: "03 · Result",
    t: "Only what reproduces is reported",
    d: "The request sequence is repeated from a clean session. If it does not reproduce, it is dropped. If it does, it ships with the evidence that proves it.",
    l1: "Repeated 3 times from a clean session",
    l2: "Exploit validated: cross account read",
  },
  {
    k: "04 · Retest",
    t: "The job ends when the fix is proven to work",
    d: "The fix is retested against the same request sequence. A finding closes when it stops reproducing, not when a ticket does.",
    l1: "Fix: scope the lookup to the session’s account",
    l2: "Retest: request now returns 403",
  },
];

function wirePinDetails(stage, pins) {
  const detail = stage.querySelector(".cs-detail");
  if (!detail) return () => false;
  const card = detail.querySelector(".cs-reveal");
  const k = detail.querySelector("[data-pin-k]");
  const title = detail.querySelector("[data-pin-t]");
  const body = detail.querySelector("[data-pin-d]");
  const l1 = detail.querySelector("[data-pin-l1]");
  const l2 = detail.querySelector("[data-pin-l2]");
  let selected = -1;

  const paint = (index) => {
    selected = index;
    pins.forEach((pin, i) => {
      const on = i === index;
      pin.setAttribute("aria-pressed", on ? "true" : "false");
      const dot = pin.querySelector(".cs-pin__dot");
      if (dot) dot.style.background = on ? "#2e7d0e" : "#f4f8f4";
    });
    if (index < 0) {
      detail.hidden = true;
      return;
    }
    const step = PINS[index];
    k.textContent = step.k;
    title.textContent = step.t;
    body.textContent = step.d;
    l1.textContent = step.l1;
    l2.textContent = step.l2;
    detail.hidden = false;
    if (card) {
      card.classList.remove("cs-reveal");
      void card.offsetWidth;
      card.classList.add("cs-reveal");
    }
  };

  pins.forEach((pin, i) => {
    pin.addEventListener("click", () => paint(selected === i ? -1 : i));
  });
  detail.querySelector("[data-pin-close]")?.addEventListener("click", () => paint(-1));
  return () => selected >= 0;
}

export function mountHeroShield(stage) {
  const canvas = stage.querySelector("canvas");
  const still = stage.querySelector(".cs-float");
  const pins = [...stage.querySelectorAll(".cs-pin")];
  wirePinDetails(stage, pins);
  if (!canvas) return;
  canvas.style.opacity = "0";
  const api = buildShield(canvas, {
    onReady() {
      canvas.style.opacity = "1";
      if (still) still.hidden = true;
    },
    onAnchors(points) {
      points.forEach((p, i) => {
        const pin = pins[i];
        if (!pin || !p) return;
        pin.style.left = `${p.x}px`;
        pin.style.top = `${p.y}px`;
        const selected = pin.getAttribute("aria-pressed") === "true";
        pin.style.transform = `translate(${PIN_SIDE[i] ? "-100%" : "0"}, -50%)${selected ? " scale(1.06)" : ""}`;
      });
    },
  });
  if (!api) {
    canvas.hidden = true;
    return;
  }

  let dragging = null;
  const onMove = (event) => {
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    if (dragging) api.dragMove(event.clientX - dragging.x, event.clientY - dragging.y);
    else api.setHover(x, y);
  };
  const onLeave = () => {
    api.setHover(0, 0);
    if (dragging) api.dragEnd();
    dragging = null;
  };
  const onDown = (event) => {
    if (event.target.closest("button, .cs-detail")) return;
    dragging = { x: event.clientX, y: event.clientY };
    api.dragStart();
  };
  const onUp = () => {
    if (dragging) api.dragEnd();
    dragging = null;
  };
  const onTouchStart = (event) => {
    if (!event.touches[0] || event.target.closest("button, .cs-detail")) return;
    dragging = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    api.dragStart();
  };
  const onTouchMove = (event) => {
    if (!dragging || !event.touches[0]) return;
    api.dragMove(event.touches[0].clientX - dragging.x, event.touches[0].clientY - dragging.y);
  };

  stage.addEventListener("mousemove", onMove);
  stage.addEventListener("mouseleave", onLeave);
  stage.addEventListener("mousedown", onDown);
  stage.addEventListener("mouseup", onUp);
  stage.addEventListener("touchstart", onTouchStart, { passive: true });
  stage.addEventListener("touchmove", onTouchMove, { passive: true });
  stage.addEventListener("touchend", onUp);
}
