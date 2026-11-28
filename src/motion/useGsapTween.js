import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import gsap from 'gsap';

export function prefersReducedMotionSync(reduceMotionProp = false) {
  if (reduceMotionProp) return true;
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

// Menginterpolasi angka bulat secara mulus memakai GSAP pada semua platform (Android, iOS, Web).
export function useGsapCountUp(
  targetValue = 0,
  { duration = 0.5, ease = 'power3.out', reduceMotion = false } = {}
) {
  const numericTarget = Number.isFinite(Number(targetValue))
    ? Number(targetValue)
    : 0;
  const [displayValue, setDisplayValue] = useState(Math.round(numericTarget));
  const proxyRef = useRef({ val: numericTarget });

  useEffect(() => {
    if (prefersReducedMotionSync(reduceMotion)) {
      proxyRef.current.val = numericTarget;
      setDisplayValue(Math.round(numericTarget));
      return undefined;
    }

    const tween = gsap.to(proxyRef.current, {
      val: numericTarget,
      duration,
      ease,
      overwrite: 'auto',
      onUpdate: () => {
        setDisplayValue(Math.round(proxyRef.current.val));
      },
    });

    return () => {
      tween.kill();
    };
  }, [numericTarget, duration, ease, reduceMotion]);

  return displayValue;
}

// Menggerakkan nilai rasio kontinu (0..1 atau 0..100) memakai GSAP untuk bilah progres dan grafik SVG.
export function useGsapTweenNumber(
  targetValue = 0,
  { duration = 0.58, delay = 0, ease = 'power3.out', reduceMotion = false } = {}
) {
  const numericTarget = Number.isFinite(Number(targetValue))
    ? Number(targetValue)
    : 0;
  const [currentValue, setCurrentValue] = useState(
    prefersReducedMotionSync(reduceMotion) ? numericTarget : 0
  );
  const proxyRef = useRef({
    val: prefersReducedMotionSync(reduceMotion) ? numericTarget : 0,
  });

  useEffect(() => {
    if (prefersReducedMotionSync(reduceMotion)) {
      proxyRef.current.val = numericTarget;
      setCurrentValue(numericTarget);
      return undefined;
    }

    const tween = gsap.to(proxyRef.current, {
      val: numericTarget,
      duration,
      delay,
      ease,
      overwrite: 'auto',
      onUpdate: () => {
        setCurrentValue(proxyRef.current.val);
      },
    });

    return () => {
      tween.kill();
    };
  }, [numericTarget, duration, delay, ease, reduceMotion]);

  return currentValue;
}

// Menganimasikan deret nilai kolom grafik secara bertahap (stagger) menggunakan GSAP timeline.
export function useGsapStaggerArray(
  targetValues = [],
  { duration = 0.56, stagger = 0.038, ease = 'power3.out', reduceMotion = false } = {}
) {
  const signature = targetValues.map((n) => Number(n) || 0).join(',');
  const [animatedList, setAnimatedList] = useState(() =>
    prefersReducedMotionSync(reduceMotion)
      ? targetValues.map((n) => Number(n) || 0)
      : targetValues.map(() => 0)
  );
  const proxiesRef = useRef([]);

  useEffect(() => {
    const cleanTargets = targetValues.map((n) => Number(n) || 0);

    if (prefersReducedMotionSync(reduceMotion)) {
      proxiesRef.current = cleanTargets.map((val) => ({ val }));
      setAnimatedList(cleanTargets);
      return undefined;
    }

    while (proxiesRef.current.length < cleanTargets.length) {
      proxiesRef.current.push({ val: 0 });
    }
    proxiesRef.current.length = cleanTargets.length;

    const tl = gsap.timeline({
      onUpdate: () => {
        setAnimatedList(proxiesRef.current.map((p) => p.val));
      },
    });

    proxiesRef.current.forEach((proxy, idx) => {
      tl.to(
        proxy,
        {
          val: cleanTargets[idx],
          duration,
          ease,
          overwrite: 'auto',
        },
        idx * stagger
      );
    });

    return () => {
      tl.kill();
    };
  }, [signature, duration, stagger, ease, reduceMotion]);

  return animatedList;
}
