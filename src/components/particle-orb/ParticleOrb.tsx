import { useEffect, useRef } from "react";
import { OrbEngine } from "./orbEngine";

export type ParticleOrbProps = {
  className?: string;
  /** Shell particle color. */
  color?: string;
  /** Color of the mark floating inside the shell. */
  logoColor?: string;
  /** Particles on the outer shell. The inner mark is added on top. */
  count?: number;
  /** Draw the orbiting mark inside the shell. */
  logo?: boolean;
  interactive?: boolean;
};

export function ParticleOrb({
  className,
  color = "#7ED4F5",
  logoColor = "#E7F8FF",
  count = 5200,
  logo = true,
  interactive = true,
}: ParticleOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const shellCount = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 760
      ? Math.min(count, 2400)
      : count;
    const engine = new OrbEngine(canvas, { shellCount, logo, color, logoColor, interactive });
    return () => engine.destroy();
  }, [color, logoColor, count, logo, interactive]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-label="Particle orb. Drag to rotate it, and move across the surface to part the dots."
      style={{ display: "block", width: "100%", height: "100%", touchAction: "none" }}
    />
  );
}
