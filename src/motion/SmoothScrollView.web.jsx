import React, { forwardRef, useEffect, useRef } from 'react';
import { ScrollView } from 'react-native';
import Lenis from 'lenis';
import gsap from 'gsap';
import { prefersReducedMotionSync } from './useGsapTween';

function resolveScrollableElement(refInstance) {
  if (!refInstance) return null;
  if (typeof HTMLElement !== 'undefined' && refInstance instanceof HTMLElement) {
    return refInstance;
  }
  if (typeof refInstance.getScrollableNode === 'function') {
    const node = refInstance.getScrollableNode();
    if (typeof HTMLElement !== 'undefined' && node instanceof HTMLElement) {
      return node;
    }
  }
  return null;
}

const SmoothScrollView = forwardRef(function SmoothScrollView(
  { reduceMotion = false, children, ...restProps },
  forwardedRef
) {
  const localScrollRef = useRef(null);

  const setRefs = (instance) => {
    localScrollRef.current = instance;
    if (typeof forwardedRef === 'function') {
      forwardedRef(instance);
    } else if (forwardedRef && typeof forwardedRef === 'object') {
      forwardedRef.current = instance;
    }
  };

  useEffect(() => {
    if (prefersReducedMotionSync(reduceMotion)) {
      return undefined;
    }

    const wrapperEl = resolveScrollableElement(localScrollRef.current);
    const contentEl = wrapperEl?.firstElementChild;
    if (!wrapperEl || !contentEl) {
      return undefined;
    }

    const lenis = new Lenis({
      wrapper: wrapperEl,
      content: contentEl,
      duration: 0.92,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      autoResize: true,
    });

    const onTick = (timeSec) => {
      lenis.raf(timeSec * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, [reduceMotion]);

  return (
    <ScrollView ref={setRefs} {...restProps}>
      {children}
    </ScrollView>
  );
});

export default SmoothScrollView;
