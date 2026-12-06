import { useEffect, useRef } from 'react';
import { dspEngine } from '@/src/audio/dspEngine';

interface SpectrumAnalyzerProps {
  isPlaying: boolean;
  height?: number;
  compact?: boolean;
}

export function SpectrumAnalyzer({
  isPlaying,
  height = 110,
  compact = false,
}: SpectrumAnalyzerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const bars = compact ? 48 : 72;
    const smoothed = new Float32Array(bars);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const styles = getComputedStyle(document.documentElement);
      const accentRgb = styles.getPropertyValue('--th-accent-rgb').trim() || '229, 152, 56';
      const gridColor = styles.getPropertyValue('--th-border').trim() || 'rgba(255, 255, 255, 0.08)';
      const peakColor = styles.getPropertyValue('--th-text-bright').trim() || 'rgba(245, 239, 230, 0.85)';

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const snapshot = dspEngine.getMeterSnapshot();
      const spec = snapshot.spectrum;

      // Subtle reference grid lines
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      for (let g = 1; g <= 3; g++) {
        const y = Math.floor((h * g) / 4) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const gap = compact ? 3 : 4;
      const barWidth = Math.max(2, (w - gap * (bars - 1)) / bars);

      for (let i = 0; i < bars; i++) {
        // Logarithmic bin mapping across 20Hz - 20kHz
        const normIdx = i / (bars - 1);
        const bin = Math.min(
          spec.length - 1,
          Math.floor(Math.pow(normIdx, 1.85) * (spec.length * 0.72))
        );
        const target = isPlaying ? spec[bin] / 255 : 0.02;
        smoothed[i] = smoothed[i] * 0.72 + target * 0.28;

        const barH = Math.max(2, smoothed[i] * (h - 8));
        const x = i * (barWidth + gap);
        const y = h - barH;

        ctx.fillStyle =
          smoothed[i] > 0.65
            ? `rgba(${accentRgb}, 0.92)`
            : `rgba(${accentRgb}, 0.45)`;
        ctx.fillRect(x, y, barWidth, barH);

        // Peak cap
        if (isPlaying && smoothed[i] > 0.06) {
          ctx.fillStyle = peakColor;
          ctx.fillRect(x, Math.max(0, y - 2), barWidth, 1.5);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, compact]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-label="Real-time frequency spectrum analyzer"
    />
  );
}
