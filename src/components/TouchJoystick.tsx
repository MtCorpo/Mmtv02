import React, { useRef, useState } from 'react';

interface TouchJoystickProps {
  onMove: (vec: { x: number; z: number }) => void;
}

const MAX_RADIUS = 38;

/** Analog finger-touch virtual joystick for smartphone 3D avatar walking */
export const TouchJoystick: React.FC<TouchJoystickProps> = ({ onMove }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onMove({
      x: dx / MAX_RADIUS,
      z: dy / MAX_RADIUS,
    });
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove({ x: 0, z: 0 });
  };

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div
        ref={baseRef}
        role="application"
        aria-label="Joystick dotykowy do sterowania awatarem"
        onPointerDown={(e) => {
          e.stopPropagation();
          pointerIdRef.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Fallback for browsers that restrict pointer capture
          }
          setActive(true);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          reset();
        }}
        onPointerCancel={reset}
        className={`relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 transition-colors ${
          active
            ? 'border-cyan-400 bg-[#0b1829]/92 shadow-[0_0_24px_rgba(6,182,212,0.35)]'
            : 'border-slate-600/80 bg-[#0b1424]/88 shadow-xl'
        }`}
      >
        {/* Crosshair guide lines */}
        <span className="pointer-events-none absolute h-px w-16 bg-slate-600/40" />
        <span className="pointer-events-none absolute h-16 w-px bg-slate-600/40" />

        {/* Thumbstick knob */}
        <div
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
          className={`pointer-events-none h-12 w-12 rounded-full border-2 shadow-lg transition-transform duration-75 ${
            active
              ? 'border-cyan-200 bg-cyan-500'
              : 'border-slate-300/70 bg-slate-200/90'
          }`}
        />
      </div>
      <span className="rounded-md bg-[#0b1424]/85 px-2 py-0.5 text-[10px] font-medium text-slate-300">
        Steruj palcem
      </span>
    </div>
  );
};
