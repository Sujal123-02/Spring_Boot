import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * MagneticButton — Smooth pointer-tracking spring pull using a static outer hitbox
 * so translating the inner button never shifts getBoundingClientRect() or jitters.
 */
export const MagneticButton = ({
  children,
  className = '',
  wrapperClassName = 'inline-flex',
  strength = 0.25,
  maxPull = 14,
  onClick,
  type = 'button',
  ...props
}) => {
  const hitboxRef = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 220, damping: 18, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 220, damping: 18, mass: 0.5 });

  const clamp = (val, limit) => Math.max(-limit, Math.min(limit, val));

  const handleMouseMove = (e) => {
    const el = hitboxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const offsetX = clamp((e.clientX - (rect.left + rect.width / 2)) * strength, maxPull);
    const offsetY = clamp((e.clientY - (rect.top + rect.height / 2)) * strength, maxPull);
    x.set(offsetX);
    y.set(offsetY);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div
      ref={hitboxRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={wrapperClassName}
    >
      <motion.button
        type={type}
        onClick={onClick}
        style={{ x: springX, y: springY }}
        whileTap={{ scale: 0.97 }}
        className={className}
        {...props}
      >
        {children}
      </motion.button>
    </div>
  );
};
