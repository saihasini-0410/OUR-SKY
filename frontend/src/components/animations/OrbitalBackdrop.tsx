import { useEffect, useRef } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface StarParticle {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  vx: number;
  vy: number;
  twinklePhase: number;
  isCyan: boolean;
}

/**
 * Animated star-particle field and subtle concentric orbital rings.
 * Automatically switches to a static render when prefers-reduced-motion is enabled.
 */
export function OrbitalBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let stars: StarParticle[] = [];

    const createStars = (count: number): StarParticle[] =>
      Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.7 + Math.random() * 1.5,
        alpha: 0.25 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.04 - Math.random() * 0.12,
        twinklePhase: Math.random() * Math.PI * 2,
        isCyan: Math.random() > 0.45,
      }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(95, Math.max(40, Math.floor((width * height) / 18000)));
      stars = createStars(targetCount);
    };

    const drawFrame = (timeMs: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      for (const star of stars) {
        if (animate) {
          star.x += star.vx;
          star.y += star.vy;

          if (star.y < -4) star.y = height + 4;
          if (star.x < -4) star.x = width + 4;
          if (star.x > width + 4) star.x = -4;
        }

        const twinkle = animate
          ? 0.72 + 0.28 * Math.sin(timeMs * 0.0014 + star.twinklePhase)
          : 1;
        const opacity = Math.min(0.95, star.alpha * twinkle);

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = star.isCyan
          ? `rgba(112, 216, 255, ${opacity.toFixed(3)})`
          : `rgba(22, 139, 206, ${opacity.toFixed(3)})`;
        ctx.fill();
      }
    };

    resize();
    window.addEventListener("resize", resize);

    if (prefersReducedMotion) {
      drawFrame(0, false);
    } else {
      const loop = (timestamp: number) => {
        drawFrame(timestamp, true);
        animationFrameId = window.requestAnimationFrame(loop);
      };
      animationFrameId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [prefersReducedMotion]);

  return (
    <div className="orbital-backdrop" aria-hidden="true">
      <div className="orbital-backdrop__grid" />
      <div className="orbital-ring orbital-ring--outer" />
      <div className="orbital-ring orbital-ring--mid" />
      <div className="orbital-ring orbital-ring--inner" />
      <canvas ref={canvasRef} className="orbital-backdrop__canvas" />
    </div>
  );
}
