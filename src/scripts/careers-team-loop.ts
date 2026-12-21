// Sprite bounds, pivots, and timing from the Team Loop 3D handoff.
const floaters = [
  { x: 206, y: 76, width: 162, height: 160, period: 3, phase: 0, lift: 10, rotation: 6 },
  { x: 114, y: 222, width: 134, height: 134, period: 6, phase: 0.25, lift: 12, rotation: 0 },
  { x: 386, y: 204, width: 68, height: 70, period: 2, phase: 0.1, lift: 6, rotation: 25 },
  { x: 636, y: 106, width: 198, height: 140, period: 3, phase: 0.5, lift: 9, rotation: 5 },
  { x: 1056, y: 230, width: 98, height: 98, period: 2, phase: 0.6, lift: 7, rotation: 12 },
  { x: 1164, y: 152, width: 178, height: 178, period: 3, phase: 0.3, lift: 10, rotation: 8 },
];

const heads = [
  { x: 318, y: 362, width: 114, height: 126, pivotX: 368, pivotY: 482, period: 3, phase: 0, rotation: 4 },
  { x: 500, y: 220, width: 122, height: 126, pivotX: 568, pivotY: 345, period: 6, phase: 0.3, rotation: 3.5 },
  { x: 728, y: 310, width: 124, height: 152, pivotX: 786, pivotY: 460, period: 3, phase: 0.55, rotation: 4 },
  { x: 862, y: 186, width: 150, height: 150, pivotX: 938, pivotY: 335, period: 6, phase: 0.7, rotation: 3 },
  { x: 1088, y: 348, width: 118, height: 124, pivotX: 1148, pivotY: 470, period: 3, phase: 0.2, rotation: 3.5 },
];

const background = "#eef3e9";
const intensity = 0.6;
const radians = Math.PI / 180;
const cycle = 2 * Math.PI;

function wave(time: number, period: number, phase: number) {
  return Math.sin(cycle * (time / period + phase)) * intensity;
}

export async function mountCareersTeamLoop(stage: HTMLElement) {
  const image = stage.querySelector("img");
  const canvas = stage.querySelector("canvas");
  const context = canvas?.getContext("2d");
  if (!image || !canvas || !context) return;

  try {
    await image.decode();
  } catch {
    return;
  }

  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;

  const draw = (now: number) => {
    const time = (now / 1000) % 6;
    const breath = (1 - Math.cos(cycle * time / 3)) / 2 * intensity;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    context.save();
    context.translate(width / 2, height * 0.82 - breath * 5);
    context.rotate(wave(time, 6, 0) * 0.5 * radians);
    context.scale(1 - breath * 0.012, 1 + breath * 0.012);
    context.translate(-width / 2, -height * 0.82);
    context.drawImage(image, 0, 0);

    for (const floater of floaters) {
      context.fillRect(floater.x - 2, floater.y - 2, floater.width + 4, floater.height + 4);
    }

    for (const head of heads) {
      const { x, y, width, height, pivotX, pivotY, period, phase, rotation } = head;
      context.save();
      context.translate(pivotX, pivotY + wave(time, period, phase + 0.25) * 2);
      context.rotate(wave(time, period, phase) * rotation * radians);
      context.translate(-pivotX, -pivotY);
      context.beginPath();
      context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, cycle);
      context.clip();
      context.drawImage(image, x, y, width, height, x, y, width, height);
      context.restore();
    }
    context.restore();

    for (const floater of floaters) {
      const { x, y, width, height, period, phase, lift, rotation } = floater;
      context.save();
      context.translate(
        x + width / 2 + wave(time, 6, phase + 0.25) * lift * 0.4,
        y + height / 2 + wave(time, period, phase) * lift,
      );
      context.rotate(wave(time, period, phase + 0.15) * rotation * radians);
      context.drawImage(image, x, y, width, height, -width / 2, -height / 2, width, height);
      context.restore();
    }

    canvas.hidden = false;
    frame = requestAnimationFrame(draw);
  };

  const syncAnimation = () => {
    if (visible && !reducedMotion.matches) {
      if (!frame) frame = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.hidden = true;
    }
  };

  new ResizeObserver(([entry]) => {
    const physicalWidth = Math.round(entry.contentRect.width * window.devicePixelRatio);
    canvas.width = Math.max(1, Math.min(width, physicalWidth));
    canvas.height = Math.max(1, Math.round(canvas.width * height / width));
  }).observe(stage);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncAnimation();
  }).observe(stage);

  reducedMotion.addEventListener("change", syncAnimation);
}
