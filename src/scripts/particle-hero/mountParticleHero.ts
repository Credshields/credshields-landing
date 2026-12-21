import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  FloatType,
  MathUtils,
  Group,
  Mesh,
  MeshBasicMaterial,
  NearestFilter,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Quaternion,
  RGBAFormat,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  Sphere,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { GPUComputationRenderer } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import { particleConfig } from "./config";
import { fibonacciSphere } from "./geometry/fibonacciSphere";
import { fitPointCloud } from "./geometry/fitPointCloud";
import {
  fallbackVertex,
  particleFragment,
  particleVertex,
  positionShader,
  velocityShader,
} from "./shaders";
import type { ParticleConfig, ParticleHeroHandle, ParticleHeroOptions, ParticlePalette } from "./types";

const STEP = 1 / 60;
const UP = new Vector3(0, 1, 0);

export function mountParticleHero(canvas: HTMLCanvasElement, options: ParticleHeroOptions = {}): ParticleHeroHandle {
  const config: ParticleConfig = { ...particleConfig, ...stripRenderOptions(options) };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse = window.matchMedia("(pointer: coarse)");
  const count = particleCount(config, coarse.matches || window.innerWidth < 760);
  const positions = options.positions ? fitPointCloud(options.positions, config.radius) : fibonacciSphere(count, config.radius);
  const active = Math.min(count, Math.floor(positions.length / 3));
  const side = Math.ceil(Math.sqrt(active));

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
    premultipliedAlpha: false,
    preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const gl = renderer.getContext();
  const floatTarget = renderer.capabilities.isWebGL2 && Boolean(gl.getExtension("EXT_color_buffer_float"));

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const group = new Group();
  scene.add(group);

  const proxy = new Mesh(
    new SphereGeometry(config.radius, 24, 16),
    new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  proxy.visible = false;
  group.add(proxy);

  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const color = new Color(options.color ?? "#F3FFE4");
  const colorAlt = new Color("#A8FF45");
  const localPointer = new Vector3();
  const lastLocal = new Vector3();
  const pointerVelocity = new Vector3();
  const scratchVel = new Vector3();
  const angular = new Vector3();
  const axis = new Vector3();
  const ballLast = new Vector3();
  const ballNow = new Vector3();
  const delta = new Quaternion();
  const spin = new Quaternion();
  const identity = new Quaternion();

  const seeds = new Float32Array(active);
  const sizes = new Float32Array(active);
  for (let i = 0; i < active; i++) {
    const h = hash(i);
    seeds[i] = h;
    sizes[i] = 0.72 + h * 0.55;
  }

  let gpu: any = null;
  let velocityVar: any = null;
  let positionVar: any = null;
  let restTexture: any = null;
  let points: any;
  let material: any;
  let stateful = false;

  if (floatTarget) {
    const built = buildSimulation(renderer, side, active, positions, seeds);
    gpu = built.gpu;
    velocityVar = built.velocityVar;
    positionVar = built.positionVar;
    restTexture = built.restTexture;
    const error = gpu.init();
    stateful = error === null;
    if (!stateful) {
      gpu.dispose();
      gpu = null;
      restTexture.dispose();
      restTexture = null;
    }
  }

  if (stateful) {
    material = new ShaderMaterial({
      uniforms: {
        texturePosition: { value: null },
        uColor: { value: color },
        uColorAlt: { value: colorAlt },
        uPointSize: { value: config.pointSize },
        uDpr: { value: 1 },
        uCameraZ: { value: 4 },
        uRadius: { value: config.radius },
        uOpacity: { value: config.pointOpacity },
      },
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      toneMapped: false,
    });
    const geometry = new BufferGeometry();
    const dummy = new Float32Array(active * 3);
    const uvs = new Float32Array(active * 2);
    for (let i = 0; i < active; i++) {
      const x = i % side;
      const y = Math.floor(i / side);
      uvs[i * 2] = (x + 0.5) / side;
      uvs[i * 2 + 1] = (y + 0.5) / side;
    }
    geometry.setAttribute("position", new BufferAttribute(dummy, 3));
    geometry.setAttribute("simUv", new BufferAttribute(uvs, 2));
    geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
    geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
    geometry.boundingSphere = new Sphere(new Vector3(), config.radius + config.maxDisplacement);
    points = new Points(geometry, material);
  } else {
    material = new ShaderMaterial({
      uniforms: {
        uColor: { value: color },
        uColorAlt: { value: colorAlt },
        uTime: { value: 0 },
        uPointSize: { value: config.pointSize },
        uDpr: { value: 1 },
        uCameraZ: { value: 4 },
        uRadius: { value: config.radius },
        uOpacity: { value: config.pointOpacity },
        uBreathAmp: { value: 0 },
        uBreathFreq: { value: config.breathingFrequency },
        uNoiseAmp: { value: 0 },
        uNoiseFreq: { value: config.noiseFrequency },
        uNoiseSpeed: { value: config.noiseSpeed },
        uInteractionRadius: { value: config.interactionRadius },
        uPointerStrength: { value: 0 },
        uPointer: { value: localPointer },
        uPush: { value: 0.22 },
      },
      vertexShader: fallbackVertex,
      fragmentShader: particleFragment,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      toneMapped: false,
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions.slice(0, active * 3), 3));
    geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
    geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
    geometry.boundingSphere = new Sphere(new Vector3(), config.radius + config.maxDisplacement);
    points = new Points(geometry, material);
  }
  points.frustumCulled = false;
  group.add(points);

  let width = 1;
  let height = 1;
  let dprCap = config.maxDpr;
  let raf = 0;
  let looping = false;
  let visible = true;
  let last = performance.now();
  let elapsed = 0;
  let accumulator = 0;
  let pointerStrength = 0;
  let pointerTarget = 0;
  let pointerInside = false;
  let hasLocal = false;
  let clientX = 0;
  let clientY = 0;
  let dragging = false;
  let pointerId = -1;
  let lastDragAt = 0;
  let idleHold = 0;
  let idleMix = 0;
  let slowFrames = 0;
  let dropped = false;

  canvas.style.touchAction = "none";
  canvas.style.userSelect = "none";

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const half = Math.tan((camera.fov * Math.PI) / 180 / 2);
    const fit = config.radius * 1.42;
    camera.position.z = fit / (half * Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
    material.uniforms.uDpr.value = dpr;
    material.uniforms.uCameraZ.value = camera.position.z;
  }

  function motionScale() {
    return reduced.matches ? 0 : 1;
  }

  function updateRotation(dt: number) {
    if (dragging && performance.now() - lastDragAt > 48) {
      angular.multiplyScalar(Math.exp(-14 * dt));
    }
    const speed = angular.length();
    const spinning = !dragging && config.inertia && !reduced.matches && speed > 0.01;
    if (spinning) {
      axis.copy(angular).multiplyScalar(1 / speed);
      const step = Math.min(speed, config.maxAngularVelocity) * dt;
      spin.setFromAxisAngle(axis, step);
      group.quaternion.premultiply(spin);
      angular.multiplyScalar(Math.exp(-config.rotationFriction * dt));
    } else if (!dragging) {
      angular.multiplyScalar(Math.exp(-config.rotationFriction * dt));
    }

    const idleWanted = config.idleAnimation && !dragging && !spinning && motionScale() > 0;
    idleHold = idleWanted ? idleHold + dt : 0;
    const idleTarget = idleHold > config.idleResumeDelay ? 1 : 0;
    idleMix += (idleTarget - idleMix) * (1 - Math.exp(-2.4 * dt));
    if (idleMix > 0.001) {
      spin.setFromAxisAngle(UP, config.idleRotationSpeed * idleMix * dt);
      group.quaternion.premultiply(spin);
    }
    group.quaternion.normalize();
  }

  function refreshPointer(dt: number) {
    if (!config.interactive) {
      pointerTarget = 0;
    } else if (pointerInside) {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      camera.updateMatrixWorld();
      raycaster.setFromCamera(ndc, camera);
      group.updateWorldMatrix(true, true);
      const hits = raycaster.intersectObject(proxy, false);
      if (hits.length > 0) {
        localPointer.copy(hits[0].point);
        group.worldToLocal(localPointer);
        if (hasLocal && dt > 0) {
          scratchVel.copy(localPointer).sub(lastLocal).multiplyScalar(1 / dt);
          const mag = scratchVel.length();
          if (mag > 1.6) scratchVel.multiplyScalar(1.6 / mag);
          pointerVelocity.lerp(scratchVel, 1 - Math.exp(-12 * dt));
        }
        lastLocal.copy(localPointer);
        hasLocal = true;
        pointerTarget = 1;
      } else {
        pointerTarget = 0;
        pointerVelocity.multiplyScalar(Math.exp(-8 * dt));
      }
    } else {
      pointerTarget = 0;
      pointerVelocity.multiplyScalar(Math.exp(-8 * dt));
    }
    pointerStrength += (pointerTarget - pointerStrength) * (1 - Math.exp(-10 * dt));
    if (!dragging) {
      canvas.style.cursor = pointerTarget > 0.4 && config.draggable ? "grab" : "default";
    }
  }

  function projectBall(x: number, y: number, out: InstanceType<typeof Vector3>) {
    const rect = canvas.getBoundingClientRect();
    const visibleHalf = Math.tan((camera.fov * Math.PI) / 180 / 2) * camera.position.z;
    const pixelRadius = (config.radius / visibleHalf) * (rect.height / 2);
    const bx = (x - rect.left - rect.width / 2) / pixelRadius;
    const by = -(y - rect.top - rect.height / 2) / pixelRadius;
    const r2 = bx * bx + by * by;
    out.set(bx, by, 0);
    if (r2 <= 0.5) out.z = Math.sqrt(1 - r2);
    else out.z = 0.5 / Math.sqrt(Math.max(r2, 1e-6));
    out.normalize();
  }

  function applyDrag(x: number, y: number) {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastDragAt) / 1000));
    lastDragAt = now;
    projectBall(x, y, ballNow);
    delta.identity();
    delta.setFromUnitVectors(ballLast, ballNow);
    identity.identity();
    const amount = MathUtils.clamp(config.dragSensitivity, 0, 2);
    identity.slerp(delta, amount);
    group.quaternion.premultiply(identity);
    const w = MathUtils.clamp(identity.w, -1, 1);
    const sinHalf = Math.hypot(identity.x, identity.y, identity.z);
    const angle = 2 * Math.atan2(sinHalf, w);
    if (sinHalf > 1e-5 && dt > 0) {
      axis.set(identity.x, identity.y, identity.z).multiplyScalar(1 / sinHalf);
      const sample = Math.min(Math.abs(angle) / dt, config.maxAngularVelocity);
      scratchVel.copy(axis).multiplyScalar(sample * Math.sign(angle || 1));
      angular.lerp(scratchVel, 1 - Math.exp(-16 * dt));
    }
    ballLast.copy(ballNow);
  }

  function stepSimulation(dt: number) {
    const motion = motionScale();
    if (!stateful || !gpu) {
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uBreathAmp.value = config.breathingAmplitude * motion;
      material.uniforms.uNoiseAmp.value = config.noiseAmplitude * motion;
      material.uniforms.uPointerStrength.value = pointerStrength;
      material.uniforms.uInteractionRadius.value = config.interactionRadius;
      return;
    }

    accumulator += dt;
    let steps = 0;
    while (accumulator >= STEP && steps < 3) {
      writeSimUniforms(STEP, motion);
      gpu.compute();
      accumulator -= STEP;
      steps += 1;
    }
    if (steps === 3) accumulator = 0;
    material.uniforms.texturePosition.value = gpu.getCurrentRenderTarget(positionVar).texture;
  }

  function writeSimUniforms(dt: number, motion: number) {
    for (const variable of [velocityVar, positionVar]) {
      const u = variable.material.uniforms;
      u.uDt.value = dt;
      u.uTime.value = elapsed;
      u.uStiffness.value = config.springStiffness;
      u.uDamping.value = config.springDamping;
      u.uInteractionRadius.value = config.interactionRadius;
      u.uInteractionStrength.value = config.interactionStrength * (motion === 0 ? 0.7 : 1);
      u.uPointerStrength.value = pointerStrength;
      u.uPointer.value.copy(localPointer);
      u.uPointerVelocity.value.copy(pointerVelocity);
      u.uVelocityInfluence.value = config.pointerVelocityInfluence;
      u.uBreathAmp.value = config.breathingAmplitude * motion;
      u.uBreathFreq.value = config.breathingFrequency;
      u.uNoiseAmp.value = config.noiseAmplitude * motion;
      u.uNoiseFreq.value = config.noiseFrequency;
      u.uNoiseSpeed.value = config.noiseSpeed;
      u.uMaxSpeed.value = 1.8;
    }
    positionVar.material.uniforms.uMaxDisplacement.value = config.maxDisplacement;
  }

  function frame(now: number) {
    if (!looping) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    const t0 = performance.now();
    updateRotation(dt);
    refreshPointer(dt);
    stepSimulation(dt);
    renderer.render(scene, camera);
    watchFrame(performance.now() - t0);
    raf = requestAnimationFrame(frame);
  }

  function watchFrame(cost: number) {
    if (dropped) return;
    if (cost > 21) slowFrames += 1;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 40 && dprCap > 1) {
      dropped = true;
      dprCap = 1;
      resize();
    }
  }

  function start() {
    if (looping || document.hidden || !visible) return;
    looping = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    looping = false;
    cancelAnimationFrame(raf);
  }

  function onDown(event: PointerEvent) {
    if (!config.draggable || event.button !== 0) return;
    clientX = event.clientX;
    clientY = event.clientY;
    pointerInside = true;
    refreshPointer(1 / 60);
    if (pointerTarget < 0.5) return;
    dragging = true;
    pointerId = event.pointerId;
    idleHold = 0;
    idleMix = 0;
    angular.set(0, 0, 0);
    lastDragAt = performance.now();
    projectBall(event.clientX, event.clientY, ballLast);
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
    event.preventDefault();
  }

  function onMove(event: PointerEvent) {
    clientX = event.clientX;
    clientY = event.clientY;
    pointerInside = true;
    if (!dragging || event.pointerId !== pointerId) return;
    applyDrag(event.clientX, event.clientY);
  }

  function endDrag(event: PointerEvent) {
    if (!dragging || (event.pointerId !== pointerId && event.pointerId !== undefined)) return;
    dragging = false;
    pointerId = -1;
    idleHold = 0;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    canvas.style.cursor = "grab";
  }

  function onLeave() {
    if (!dragging) pointerInside = false;
  }

  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else stop();
  }, { threshold: 0.02 });

  const onLost = (event: Event) => {
    event.preventDefault();
    stop();
  };

  observer.observe(canvas);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("webglcontextlost", onLost);
  document.addEventListener("visibilitychange", onVisibility);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  if (stateful) {
    writeSimUniforms(STEP, motionScale());
    material.uniforms.texturePosition.value = gpu.getCurrentRenderTarget(positionVar).texture;
  }
  start();

  if (import.meta.env.DEV) {
    Object.assign(window, {
      __particleConfig: config,
      __particleState: {
        get quaternion() {
          return group.quaternion.toArray();
        },
        get pointerStrength() {
          return pointerStrength;
        },
        stateful,
      },
    });
  }

  return {
    config,
    setPalette(palette: ParticlePalette) {
      if (palette === "cream") {
        color.set("#1A331C");
        colorAlt.set("#2E7D0E");
      } else {
        color.set("#F3FFE4");
        colorAlt.set("#B6F56A");
      }
    },
    destroy() {
      stop();
      observer.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("lostpointercapture", endDrag);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", onVisibility);
      points.geometry.dispose();
      material.dispose();
      proxy.geometry.dispose();
      proxy.material.dispose();
      restTexture?.dispose();
      gpu?.dispose();
      renderer.dispose();
    },
  };
}

function particleCount(config: ParticleConfig, mobile: boolean) {
  return Math.max(2, mobile ? config.mobileCount : config.count);
}

function hash(i: number) {
  let x = Math.imul(i + 1, 374761393);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}

function stripRenderOptions(options: ParticleHeroOptions): Partial<ParticleConfig> {
  const { color: _color, positions: _positions, preserveDrawingBuffer: _buffer, ...config } = options;
  return config;
}

function buildSimulation(renderer: any, side: number, active: number, positions: Float32Array, seeds: Float32Array) {
  const gpu = new GPUComputationRenderer(side, side, renderer);
  const restTexture = new DataTexture(new Float32Array(side * side * 4), side, side, RGBAFormat, FloatType);
  restTexture.minFilter = NearestFilter;
  restTexture.magFilter = NearestFilter;
  restTexture.needsUpdate = true;
  const restData = restTexture.image.data as Float32Array;

  const position0 = gpu.createTexture();
  const velocity0 = gpu.createTexture();
  const positionData = position0.image.data as Float32Array;
  const velocityData = velocity0.image.data as Float32Array;

  for (let i = 0; i < active; i++) {
    const o = i * 4;
    restData[o] = positions[i * 3];
    restData[o + 1] = positions[i * 3 + 1];
    restData[o + 2] = positions[i * 3 + 2];
    restData[o + 3] = seeds[i];
    positionData[o] = restData[o];
    positionData[o + 1] = restData[o + 1];
    positionData[o + 2] = restData[o + 2];
    positionData[o + 3] = 1;
    velocityData[o + 3] = 0;
  }

  const velocityVar = gpu.addVariable("textureVelocity", velocityShader, velocity0);
  const positionVar = gpu.addVariable("texturePosition", positionShader, position0);
  gpu.setVariableDependencies(velocityVar, [velocityVar, positionVar]);
  gpu.setVariableDependencies(positionVar, [velocityVar, positionVar]);

  const simUniforms = {
    uDt: { value: STEP },
    uTime: { value: 0 },
    uStiffness: { value: 18 },
    uDamping: { value: 7.5 },
    uInteractionRadius: { value: 0.32 },
    uInteractionStrength: { value: 7.5 },
    uPointerStrength: { value: 0 },
    uPointer: { value: new Vector3() },
    uPointerVelocity: { value: new Vector3() },
    uVelocityInfluence: { value: 0.85 },
    uBreathAmp: { value: 0 },
    uBreathFreq: { value: 0.55 },
    uNoiseAmp: { value: 0 },
    uNoiseFreq: { value: 1.35 },
    uNoiseSpeed: { value: 0.22 },
    uMaxSpeed: { value: 1.8 },
    textureRest: { value: restTexture },
  };
  Object.assign(velocityVar.material.uniforms, simUniforms);
  Object.assign(positionVar.material.uniforms, {
    ...cloneUniforms(simUniforms),
    uMaxDisplacement: { value: 0.38 },
  });

  return { gpu, velocityVar, positionVar, restTexture };
}

function cloneUniforms(source: Record<string, { value: any }>) {
  const copy: Record<string, { value: any }> = {};
  for (const key of Object.keys(source)) {
    const value = source[key].value;
    if (value && typeof value.copy === "function" && typeof value.set === "function" && "z" in value) {
      copy[key] = { value: value.clone() };
    } else {
      copy[key] = { value };
    }
  }
  return copy;
}
