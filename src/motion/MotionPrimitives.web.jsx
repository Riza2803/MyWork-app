import React, { useEffect, useRef } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import gsap from 'gsap';
import { prefersReducedMotionSync } from './useGsapTween';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

export function MotionScreenTransition({
  screenKey,
  reduceMotion = false,
  style,
  children,
}) {
  if (prefersReducedMotionSync(reduceMotion)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, ...style }}>
        {children}
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={screenKey}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          ...style,
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function MotionListGroup({ id, children }) {
  return <LayoutGroup id={id}>{children}</LayoutGroup>;
}

export function MotionStaggerItem({
  index = 0,
  itemKey,
  reduceMotion = false,
  layoutTransition = true,
  children,
}) {
  if (prefersReducedMotionSync(reduceMotion)) {
    return <div>{children}</div>;
  }

  const cappedDelay = Math.min(Number(index) || 0, 8) * 0.035;

  return (
    <motion.div
      key={itemKey}
      layout={layoutTransition ? 'position' : false}
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
      transition={{
        duration: 0.28,
        delay: cappedDelay,
        ease: EASE_OUT_EXPO,
        layout: { type: 'spring', stiffness: 380, damping: 32 },
      }}
    >
      {children}
    </motion.div>
  );
}

// Efek angkat mikro saat hover di Web menggunakan gsap.quickTo tanpa membuat tween berulang.
export function GsapHoverLift({
  liftPx = -3,
  scale = 1.01,
  reduceMotion = false,
  disabled = false,
  children,
}) {
  const nodeRef = useRef(null);
  const quickYRef = useRef(null);
  const quickScaleRef = useRef(null);

  useEffect(() => {
    const el = nodeRef.current;
    if (!el || disabled || prefersReducedMotionSync(reduceMotion)) {
      return undefined;
    }

    quickYRef.current = gsap.quickTo(el, 'y', {
      duration: 0.22,
      ease: 'power2.out',
    });
    quickScaleRef.current = gsap.quickTo(el, 'scale', {
      duration: 0.22,
      ease: 'power2.out',
    });

    return () => {
      gsap.killTweensOf(el);
    };
  }, [disabled, reduceMotion]);

  return (
    <div
      ref={nodeRef}
      style={{ cursor: disabled ? 'default' : 'pointer', willChange: 'transform' }}
      onMouseEnter={() => {
        if (disabled || prefersReducedMotionSync(reduceMotion)) return;
        quickYRef.current?.(liftPx);
        quickScaleRef.current?.(scale);
      }}
      onMouseLeave={() => {
        if (disabled || prefersReducedMotionSync(reduceMotion)) return;
        quickYRef.current?.(0);
        quickScaleRef.current?.(1);
      }}
    >
      {children}
    </div>
  );
}

export function MotionToastPresence({ visible, message, children }) {
  return (
    <AnimatePresence>
      {visible && message ? (
        <motion.div
          key={message}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
