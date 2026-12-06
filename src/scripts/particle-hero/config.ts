import type { ParticleConfig } from "./types";

// Starting points for a shape whose radius is 1 world unit.
// Rotation is radians per second. Simulation time is seconds.
export const particleConfig: ParticleConfig = {
  count: 32000,
  mobileCount: 10000,

  radius: 1,

  pointSize: 2.15,
  pointOpacity: 0.92,

  interactionRadius: 0.26,
  interactionStrength: 5.2,
  pointerVelocityInfluence: 0.85,

  springStiffness: 18,
  springDamping: 7.5,
  maxDisplacement: 0.22,

  dragSensitivity: 1.15,
  rotationFriction: 2.2,
  maxAngularVelocity: 5.5,

  idleRotationSpeed: 0.08,
  idleResumeDelay: 0.85,

  breathingAmplitude: 0.012,
  breathingFrequency: 0.55,

  noiseAmplitude: 0.028,
  noiseFrequency: 1.35,
  noiseSpeed: 0.22,

  maxDpr: 1.5,

  interactive: true,
  draggable: true,
  inertia: true,
  idleAnimation: true,
};
