import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export default function AnimatedCounter({
  value,
  decimals = 1,
  prefix = '',
  suffix = '',
  formatFn = null,
}) {
  const numRef = useRef({ val: 0 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const target = Number(value) || 0;
    const tween = gsap.to(numRef.current, {
      val: target,
      duration: 0.75,
      ease: 'power2.out',
      onUpdate: () => {
        setDisplay(numRef.current.val);
      },
    });
    return () => tween.kill();
  }, [value]);

  const formatted = formatFn
    ? formatFn(display)
    : `${prefix}${Number(display).toFixed(decimals)}${suffix}`;

  return <span>{formatted}</span>;
}
