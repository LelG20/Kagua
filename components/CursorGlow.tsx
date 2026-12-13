'use client';

import { useEffect, useRef } from 'react';

/** A soft lime light that trails the pointer. Decorative; hidden for touch and reduced motion in CSS. */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ref.current?.style.setProperty('transform', `translate(${e.clientX}px, ${e.clientY}px)`));
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={ref} className="cursor-glow" aria-hidden="true" />;
}
