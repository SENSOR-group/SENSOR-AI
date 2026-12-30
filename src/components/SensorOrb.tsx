import {useEffect, useRef} from 'react';
import type {AssistantPhase} from '../types';

interface SensorOrbProps {
  phase: AssistantPhase;
  audioLevel: number; // 0..1
  size?: number;
  lowMemoryMode?: boolean;
  onClick?: () => void;
}

export function SensorOrb({
  phase,
  audioLevel,
  size = 240,
  lowMemoryMode = false,
  onClick,
}: SensorOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<AssistantPhase>(phase);
  const levelRef = useRef<number>(audioLevel);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    levelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, lowMemoryMode ? 1.5 : 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let rafId = 0;
    let time = 0;
    let smoothedLevel = 0;
    const bars = lowMemoryMode ? 48 : 64;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const draw = () => {
      const activePhase = phaseRef.current;
      const targetLevel = levelRef.current;
      smoothedLevel += (targetLevel - smoothedLevel) * 0.22;

      time += prefersReduced ? 0.003 : activePhase === 'thinking' ? 0.055 : activePhase === 'listening' ? 0.042 : activePhase === 'speaking' ? 0.05 : 0.018;

      const cx = size / 2;
      const cy = size / 2;
      const baseRadius = size * 0.24;

      ctx.clearRect(0, 0, size, size);

      // Subtle radial core aura
      const auraRadius =
        baseRadius *
        (activePhase === 'listening'
          ? 1.9 + smoothedLevel * 0.45
          : activePhase === 'speaking'
            ? 1.85 + Math.sin(time * 2.2) * 0.14
            : activePhase === 'thinking'
              ? 1.75
              : 1.55);

      const aura = ctx.createRadialGradient(cx, cy, baseRadius * 0.2, cx, cy, auraRadius);
      if (activePhase === 'thinking') {
        aura.addColorStop(0, 'rgba(0, 230, 118, 0.28)');
        aura.addColorStop(0.55, 'rgba(16, 185, 129, 0.09)');
        aura.addColorStop(1, 'rgba(8, 11, 16, 0)');
      } else if (activePhase === 'listening') {
        aura.addColorStop(0, 'rgba(0, 230, 118, 0.36)');
        aura.addColorStop(0.55, 'rgba(0, 230, 118, 0.12)');
        aura.addColorStop(1, 'rgba(8, 11, 16, 0)');
      } else if (activePhase === 'speaking') {
        aura.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        aura.addColorStop(0.35, 'rgba(0, 230, 118, 0.26)');
        aura.addColorStop(1, 'rgba(8, 11, 16, 0)');
      } else {
        aura.addColorStop(0, 'rgba(0, 230, 118, 0.18)');
        aura.addColorStop(0.6, 'rgba(0, 230, 118, 0.04)');
        aura.addColorStop(1, 'rgba(8, 11, 16, 0)');
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Outer structural octagonal reticle ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(activePhase === 'thinking' ? time * 0.45 : time * 0.08);
      ctx.strokeStyle =
        activePhase === 'idle' ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 230, 118, 0.28)';
      ctx.lineWidth = 1;
      const ringR = baseRadius * 1.62;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const x = Math.cos(a) * ringR;
        const y = Math.sin(a) * ringR;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Radial audio waveform bars
      for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
        let amp = 0;

        if (activePhase === 'listening') {
          const wave =
            Math.abs(Math.sin(time * 2.4 + i * 0.42)) * 0.55 +
            Math.abs(Math.cos(time * 1.7 - i * 0.25)) * 0.45;
          amp = 5 + wave * (14 + smoothedLevel * 38);
        } else if (activePhase === 'speaking') {
          const wave =
            Math.abs(Math.sin(time * 3.1 + i * 0.35)) * 0.65 +
            Math.abs(Math.sin(time * 1.4 - i * 0.6)) * 0.35;
          amp = 4 + wave * 24;
        } else if (activePhase === 'thinking') {
          const sweep = (Math.sin(angle - time * 2.4) + 1) / 2;
          amp = 3 + Math.pow(sweep, 3) * 18;
        } else {
          amp = 2.5 + (Math.sin(time + i * 0.25) * 0.5 + 0.5) * 4.5;
        }

        const r1 = baseRadius * 1.15;
        const r2 = r1 + amp;
        const x1 = cx + Math.cos(angle) * r1;
        const y1 = cy + Math.sin(angle) * r1;
        const x2 = cx + Math.cos(angle) * r2;
        const y2 = cy + Math.sin(angle) * r2;

        ctx.strokeStyle =
          activePhase === 'speaking'
            ? `rgba(255, 255, 255, ${0.28 + (amp / 30) * 0.58})`
            : activePhase === 'idle'
              ? `rgba(0, 230, 118, ${0.18 + (amp / 10) * 0.28})`
              : `rgba(0, 230, 118, ${0.32 + (amp / 36) * 0.65})`;
        ctx.lineWidth = activePhase === 'idle' ? 1.5 : 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Inner dark metallic orb sphere
      const breathe =
        activePhase === 'listening'
          ? 1 + smoothedLevel * 0.14
          : activePhase === 'speaking'
            ? 1 + Math.sin(time * 2.8) * 0.05
            : 1 + Math.sin(time * 0.9) * 0.025;
      const orbR = baseRadius * breathe;

      const sphereGrad = ctx.createRadialGradient(
        cx - orbR * 0.3,
        cy - orbR * 0.35,
        orbR * 0.1,
        cx,
        cy,
        orbR,
      );
      sphereGrad.addColorStop(0, '#1B2D26');
      sphereGrad.addColorStop(0.5, '#0B1218');
      sphereGrad.addColorStop(1, '#05070B');

      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Inner emerald rim ring
      ctx.strokeStyle =
        activePhase === 'idle' ? 'rgba(0, 230, 118, 0.45)' : 'rgba(0, 230, 118, 0.92)';
      ctx.lineWidth = activePhase === 'idle' ? 1.25 : 1.75;
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx.stroke();

      // Precision scanning arc inside orb
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(activePhase === 'thinking' ? time * 2.2 : time * 0.55);
      ctx.strokeStyle = 'rgba(0, 230, 118, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, orbR * 0.62, 0, Math.PI * 0.68);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, orbR * 0.4, Math.PI, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();

      // Center precision dot
      ctx.fillStyle = '#00E676';
      ctx.beginPath();
      ctx.arc(cx, cy, activePhase === 'idle' ? 3.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [size, lowMemoryMode]);

  const labelMap: Record<AssistantPhase, string> = {
    idle: 'Tap orb to speak',
    listening: 'Listening to you',
    thinking: 'Processing locally',
    speaking: 'Speaking response',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex items-center justify-center rounded-full focus-visible:outline-[#00E676] cursor-pointer transition-transform duration-200 active:scale-[0.97]"
      style={{width: size, height: size}}
      aria-label={labelMap[phase]}
    >
      <canvas
        ref={canvasRef}
        style={{width: size, height: size}}
        className="block select-none"
      />
    </button>
  );
}
