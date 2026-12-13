'use client';

import { useEffect } from 'react';

/** Marks [data-reveal] elements with data-shown once they scroll into view; CSS animates them in. */
export function Reveal() {
  useEffect(() => {
    document.documentElement.classList.add('reveal-ready');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.setAttribute('data-shown', ''); io.unobserve(e.target); }
    }, { threshold: 0.2 });
    const observe = () => document.querySelectorAll('[data-reveal]:not([data-shown])').forEach((el) => io.observe(el));
    observe();
    // Client navigations swap the page without remounting the layout.
    const mo = new MutationObserver(observe);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
