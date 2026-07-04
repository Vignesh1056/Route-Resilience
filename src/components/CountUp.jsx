import React, { useEffect, useState } from 'react';

export function CountUp({ end, duration = 1.5, decimals = 0, prefix = "", suffix = "" }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    const endVal = parseFloat(end);
    
    if (isNaN(endVal)) {
      setCount(end);
      return;
    }
    
    if (endVal === 0) {
      setCount(0);
      return;
    }
    
    let animId;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / (duration * 1000), 1);
      
      // Easing function - easeOutQuad
      const easedProgress = progress * (2 - progress);
      const currentVal = easedProgress * endVal;
      
      setCount(currentVal);
      
      if (progress < 1) {
        animId = requestAnimationFrame(step);
      } else {
        setCount(endVal);
      }
    };
    
    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [end, duration]);

  return (
    <span>
      {prefix}
      {count.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}
