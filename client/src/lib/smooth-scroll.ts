import Lenis from 'lenis';

let lenis: Lenis | null = null;

function isScrollLocked(): boolean {
  const body = getComputedStyle(document.body);
  const html = getComputedStyle(document.documentElement);

  return body.overflow === 'hidden' || html.overflow === 'hidden';
}

/**
 * Starts inertia-based wheel scrolling. Returns a cleanup function, or
 * undefined when the user prefers reduced motion or Lenis is already running.
 */
export function initSmoothScroll(): (() => void) | undefined {
  if (typeof window === 'undefined' || lenis) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  lenis = new Lenis({
    autoRaf: true,
    anchors: true,
    duration: 1.1,
    wheelMultiplier: 1,
    touchMultiplier: 1.2,
    stopInertiaOnNavigate: true,
  });

  // Dialogs (Radix) lock the page with `overflow: hidden`; pause Lenis so a
  // wheel gesture can't move the page behind the overlay.
  const syncLock = () => {
    if (!lenis) return;
    if (isScrollLocked()) lenis.stop();
    else lenis.start();
  };

  const observer = new MutationObserver(syncLock);
  const options = { attributes: true, attributeFilter: ['style', 'class'] };
  observer.observe(document.documentElement, options);
  observer.observe(document.body, options);

  return () => {
    observer.disconnect();
    lenis?.destroy();
    lenis = null;
  };
}

export function getLenis(): Lenis | null {
  return lenis;
}
