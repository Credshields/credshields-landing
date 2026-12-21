// Shared by the position and velocity passes so both integrate the same spring.
// Dependency samplers (texturePosition, textureVelocity) are prepended by
// GPUComputationRenderer and must not be declared here.
export const simulationHeader = /* glsl */ `
uniform float uDt;
uniform float uTime;
uniform float uStiffness;
uniform float uDamping;
uniform float uInteractionRadius;
uniform float uInteractionStrength;
uniform float uPointerStrength;
uniform vec3 uPointer;
uniform vec3 uPointerVelocity;
uniform float uVelocityInfluence;
uniform float uBreathAmp;
uniform float uBreathFreq;
uniform float uNoiseAmp;
uniform float uNoiseFreq;
uniform float uNoiseSpeed;
uniform float uMaxSpeed;
uniform sampler2D textureRest;

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash13(i);
  float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

vec3 nextVelocity(vec3 rest, float seed, vec3 pos, vec3 vel) {
  vec3 nrm = normalize(rest + vec3(1e-5));
  float breathe = sin(uTime * uBreathFreq + seed) * uBreathAmp;
  vec3 sampleP = rest * uNoiseFreq + vec3(uTime * uNoiseSpeed, seed * 2.0, 0.0);
  float e = 0.22;
  float n0 = noise3(sampleP);
  vec3 grad = vec3(
    noise3(sampleP + vec3(e, 0.0, 0.0)) - n0,
    noise3(sampleP + vec3(0.0, e, 0.0)) - n0,
    noise3(sampleP + vec3(0.0, 0.0, e)) - n0
  );
  vec3 flow = cross(nrm, grad);
  float flowLen = length(flow);
  if (flowLen > 1e-5) flow /= flowLen;
  vec3 target = rest * (1.0 + breathe) + flow * uNoiseAmp;

  vec3 force = (target - pos) * uStiffness - vel * uDamping;

  vec3 away = pos - uPointer;
  float dist = length(away);
  float influence = (1.0 - smoothstep(0.0, uInteractionRadius, dist)) * uPointerStrength;
  vec3 dir = dist > 1e-4 ? away / dist : nrm;
  force += dir * uInteractionStrength * influence;
  force += nrm * (uInteractionStrength * 0.35) * influence;
  force += uPointerVelocity * uVelocityInfluence * influence;

  vec3 next = vel + force * uDt;
  float speed = length(next);
  if (speed > uMaxSpeed) next *= uMaxSpeed / speed;
  return next;
}
`;

export const velocityShader = /* glsl */ `
${simulationHeader}
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 restSample = texture2D(textureRest, uv);
  vec3 pos = texture2D(texturePosition, uv).xyz;
  vec3 vel = texture2D(textureVelocity, uv).xyz;
  gl_FragColor = vec4(nextVelocity(restSample.xyz, restSample.w, pos, vel), 0.0);
}
`;

export const positionShader = /* glsl */ `
${simulationHeader}
uniform float uMaxDisplacement;
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 restSample = texture2D(textureRest, uv);
  vec3 rest = restSample.xyz;
  vec3 pos = texture2D(texturePosition, uv).xyz;
  vec3 vel = texture2D(textureVelocity, uv).xyz;
  vec3 stepped = pos + nextVelocity(rest, restSample.w, pos, vel) * uDt;
  vec3 offset = stepped - rest;
  float mag = length(offset);
  if (mag > uMaxDisplacement) stepped = rest + offset * (uMaxDisplacement / mag);
  gl_FragColor = vec4(stepped, 1.0);
}
`;

export const particleVertex = /* glsl */ `
attribute vec2 simUv;
attribute float aSeed;
attribute float aSize;
uniform sampler2D texturePosition;
uniform float uPointSize;
uniform float uDpr;
uniform float uCameraZ;
uniform float uRadius;
uniform float uOpacity;

varying float vAlpha;
varying float vSeed;

void main() {
  vec3 pos = texture2D(texturePosition, simUv).xyz;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float depth = max(0.25, -mv.z);
  float facing = smoothstep(uCameraZ + uRadius * 0.75, uCameraZ - uRadius * 0.9, depth);
  facing = facing * facing;
  gl_PointSize = clamp(aSize * uPointSize * uDpr * mix(0.55, 1.4, facing) * (uCameraZ / depth), 1.0, 9.0);
  vAlpha = mix(0.045, 1.0, facing) * uOpacity;
  vSeed = aSeed;
}
`;

export const particleFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uColorAlt;
varying float vAlpha;
varying float vSeed;

void main() {
  vec2 p = gl_PointCoord - vec2(0.5);
  float dist = length(p);
  float alpha = 1.0 - smoothstep(0.35, 0.5, dist);
  if (alpha < 0.01) discard;
  vec3 color = mix(uColor, uColorAlt, smoothstep(0.35, 0.85, vSeed));
  gl_FragColor = vec4(color, alpha * vAlpha);
}
`;

export const fallbackVertex = /* glsl */ `
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uPointSize;
uniform float uDpr;
uniform float uCameraZ;
uniform float uRadius;
uniform float uOpacity;
uniform float uBreathAmp;
uniform float uBreathFreq;
uniform float uNoiseAmp;
uniform float uNoiseFreq;
uniform float uNoiseSpeed;
uniform float uInteractionRadius;
uniform float uPointerStrength;
uniform vec3 uPointer;
uniform float uPush;

varying float vAlpha;
varying float vSeed;

void main() {
  vec3 rest = position;
  vec3 nrm = normalize(rest + vec3(1e-5));
  float breathe = sin(uTime * uBreathFreq + aSeed * 6.283) * uBreathAmp;
  float wave = sin(dot(rest, vec3(1.7, 0.8, 1.2)) * uNoiseFreq + uTime * uNoiseSpeed + aSeed * 6.283);
  vec3 pos = rest * (1.0 + breathe) + nrm * wave * uNoiseAmp;
  vec3 away = rest - uPointer;
  float dist = length(away);
  float influence = (1.0 - smoothstep(0.0, uInteractionRadius, dist)) * uPointerStrength;
  vec3 dir = dist > 1e-4 ? away / dist : nrm;
  pos += (dir + nrm * 0.35) * influence * uPush;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = max(0.25, -mv.z);
  float facing = smoothstep(uCameraZ + uRadius * 0.75, uCameraZ - uRadius * 0.9, depth);
  facing = facing * facing;
  gl_PointSize = clamp(aSize * uPointSize * uDpr * mix(0.55, 1.4, facing) * (uCameraZ / depth), 1.0, 9.0);
  vAlpha = mix(0.045, 1.0, facing) * uOpacity;
  vSeed = aSeed;
}
`;
