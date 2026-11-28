import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkyieSignature } from './SkyieSignature';

interface SitePreloaderProps {
  loaders: Array<() => Promise<unknown>>;
  onComplete: () => void;
}

export const RouteFallback = () => (
  <div className="flex items-center justify-center min-h-[60vh] w-full bg-[#F9F9F8]">
    <div className="w-6 h-6 border-2 border-[#FF4400] border-t-transparent rounded-full animate-spin" />
  </div>
);

export const SitePreloader = ({ loaders, onComplete }: SitePreloaderProps) => {
  const [targetProgress, setTargetProgress] = useState(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [isSignatureDone, setIsSignatureDone] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const totalSteps = loaders.length + 2; // route/section chunks + fonts + window load

  useEffect(() => {
    let cancelled = false;
    let completed = 0;

    const advance = () => {
      if (cancelled) return;
      completed += 1;
      setTargetProgress(Math.min(100, Math.round((completed / totalSteps) * 100)));
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const fontsTask =
      'fonts' in document
        ? Promise.race([
            document.fonts.ready,
            new Promise((resolve) => window.setTimeout(resolve, 2500)),
          ]).then(advance, advance)
        : Promise.resolve().then(advance);

    const windowTask =
      document.readyState === 'complete'
        ? Promise.resolve().then(advance)
        : new Promise<void>((resolve) => {
            const done = () => {
              window.removeEventListener('load', done);
              resolve();
            };
            window.addEventListener('load', done, { once: true });
            window.setTimeout(done, 3500);
          }).then(advance);

    const chunkTasks = loaders.map((load) =>
      load().then(advance, advance)
    );

    const signatureSafetyTimer = window.setTimeout(() => {
      if (!cancelled) setIsSignatureDone(true);
    }, 3500);

    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) {
        setTargetProgress(100);
        setIsSignatureDone(true);
      }
    }, 5000);

    Promise.allSettled([fontsTask, windowTask, ...chunkTasks]).then(() => {
      if (!cancelled) setTargetProgress(100);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(signatureSafetyTimer);
      window.clearTimeout(safetyTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [loaders, totalSteps]);

  useEffect(() => {
    let rafId: number;
    const tick = () => {
      setDisplayProgress((prev) => {
        if (prev >= targetProgress) return prev;
        const step = Math.max(1, Math.ceil((targetProgress - prev) * 0.18));
        return Math.min(targetProgress, prev + step);
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetProgress]);

  useEffect(() => {
    if (displayProgress < 100 || !isSignatureDone || isExiting) return;
    const finishTimer = window.setTimeout(() => setIsExiting(true), 220);
    return () => window.clearTimeout(finishTimer);
  }, [displayProgress, isSignatureDone, isExiting]);

  const statusLabel =
    displayProgress < 45
      ? 'LOADING MODULES'
      : displayProgress < 95 || !isSignatureDone
        ? 'PREPARING ASSETS'
        : 'READY';

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {!isExiting && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
          initial={{ y: 0 }}
          exit={{
            y: '-100%',
            transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
          }}
          className="fixed inset-0 z-[200] bg-[#F9F9F8] text-[#1C1917] flex flex-col justify-between px-6 sm:px-10 py-8 select-none"
        >
          {/* Top Header */}
          <div className="flex items-center justify-between text-[11px] font-mono tracking-[0.22em] text-stone-500 uppercase">
            <span>BHUSHAN KOLTE // PORTFOLIO</span>
            <span>PUNE, IN</span>
          </div>

          {/* Center Signature & Progress Rule */}
          <div className="max-w-xs sm:max-w-sm w-full mx-auto flex flex-col items-center text-center gap-4">
            <SkyieSignature
              className="w-52 sm:w-64 text-[#1C1917]"
              onComplete={() => setIsSignatureDone(true)}
            />

            <div className="w-full h-[1.5px] bg-stone-200 overflow-hidden rounded-full">
              <div
                className="h-full bg-[#FF4400] origin-left transition-transform duration-150 ease-out"
                style={{ transform: `scaleX(${displayProgress / 100})` }}
              />
            </div>
          </div>

          {/* Bottom Ledger */}
          <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.2em] text-stone-500 uppercase">
            <span>PRELOADING FULL EXPERIENCE</span>
            <span>{statusLabel}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
