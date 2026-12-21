export type ParticlePalette = "deep" | "cream";

export type ParticleConfig = {
  /** Active particles on a pointer-fine screen. */
  count: number;
  /** Active particles on a coarse pointer or narrow screen. */
  mobileCount: number;
  /** Fit radius of the rest shape, in world units. */
  radius: number;
  /** Base point diameter in CSS pixels at the camera distance. */
  pointSize: number;
  pointOpacity: number;
  /** Local-space radius of the cursor force, in world units. */
  interactionRadius: number;
  interactionStrength: number;
  pointerVelocityInfluence: number;
  /** Spring acceleration toward the rest pose, per second squared. */
  springStiffness: number;
  /** Velocity damping, per second. */
  springDamping: number;
  /** Clamp on how far a particle may leave its rest position. */
  maxDisplacement: number;
  dragSensitivity: number;
  /** Exponential decay rate of spin after release, per second. */
  rotationFriction: number;
  /** Clamp on inertial spin, in radians per second. */
  maxAngularVelocity: number;
  /** Autonomous spin, in radians per second. */
  idleRotationSpeed: number;
  /** Seconds after a drag before idle spin returns. */
  idleResumeDelay: number;
  breathingAmplitude: number;
  /** Breathing cycles, in radians per second. */
  breathingFrequency: number;
  noiseAmplitude: number;
  noiseFrequency: number;
  noiseSpeed: number;
  maxDpr: number;
  interactive: boolean;
  draggable: boolean;
  inertia: boolean;
  idleAnimation: boolean;
};

export type ParticleHeroOptions = Partial<ParticleConfig> & {
  color?: string;
  /** xyz rest positions. Recentered and scaled to `radius`. */
  positions?: Float32Array;
  preserveDrawingBuffer?: boolean;
};

export type ParticleHeroHandle = {
  destroy: () => void;
  setPalette: (palette: ParticlePalette) => void;
  config: ParticleConfig;
};
