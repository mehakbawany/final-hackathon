import { useEffect, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Scroll-reveal for anything inside `ref` marked:
 *   data-reveal                → fades/slides itself in
 *   data-stagger (container)   → fades/slides its children in one after another
 */
export function useReveal(ref, deps = []) {
  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((el) => {
        gsap.fromTo(el, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
      gsap.utils.toArray('[data-stagger]').forEach((el) => {
        gsap.fromTo(el.children, { y: 40, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      });
    }, ref);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Simple entrance animation for dashboard pages: children of [data-enter] rise in. */
export function useEnter(ref, deps = []) {
  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('[data-enter] > *', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.06, clearProps: 'transform' });
    }, ref);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Live booking updates delivered by the polling bridge (see components/LiveBridge.jsx). */
export function useLiveBooking(handler) {
  useEffect(() => {
    const fn = (e) => handler(e.detail);
    window.addEventListener('sahulat:booking', fn);
    return () => window.removeEventListener('sahulat:booking', fn);
  }, [handler]);
}
