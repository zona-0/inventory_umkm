"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function DonutChart({
  data,
  totalValue,
  size = 200,
  strokeWidth = 20,
  animationDuration = 1,
  animationDelayPerSegment = 0.05,
  highlightOnHover = true,
  centerContent,
  onSegmentHover,
  className = "",
}) {
  const [hoveredSegment, setHoveredSegment] = React.useState(null);

  const total = React.useMemo(
    () => totalValue || data.reduce((sum, s) => sum + s.value, 0),
    [data, totalValue]
  );

  const radius = size / 2 - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercentage = 0;

  React.useEffect(() => {
    onSegmentHover?.(hoveredSegment);
  }, [hoveredSegment, onSegmentHover]);

  return (
    <div
      className={`donut-chart ${className}`}
      style={{ width: size, height: size }}
      onMouseLeave={() => setHoveredSegment(null)}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ overflow: "visible", transform: "rotate(-90deg)" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#edf1f7"
          strokeWidth={strokeWidth}
        />
        <AnimatePresence>
          {data.map((segment, index) => {
            if (segment.value === 0) return null;
            const percentage = total === 0 ? 0 : (segment.value / total) * 100;
            const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
            const strokeDashoffset = (cumulativePercentage / 100) * circumference;
            const isActive = hoveredSegment?.label === segment.label;
            cumulativePercentage += percentage;

            return (
              <motion.circle
                key={segment.label || index}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={segment.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeLinecap="round"
                initial={{ opacity: 0, strokeDashoffset: circumference }}
                animate={{ opacity: 1, strokeDashoffset: -strokeDashoffset }}
                transition={{
                  opacity: { duration: 0.3, delay: index * animationDelayPerSegment },
                  strokeDashoffset: { duration: animationDuration, delay: index * animationDelayPerSegment, ease: "easeOut" },
                }}
                style={{
                  transformOrigin: "50% 50%",
                  cursor: highlightOnHover ? "pointer" : "default",
                  filter: isActive ? `drop-shadow(0px 0px 6px ${segment.color}) brightness(1.08)` : "none",
                  transform: isActive ? "scale(1.03)" : "scale(1)",
                  transition: "filter 0.2s ease-out, transform 0.2s ease-out",
                }}
                onMouseEnter={() => setHoveredSegment(segment)}
              />
            );
          })}
        </AnimatePresence>
      </svg>
      {centerContent && (
        <div
          className="donut-chart-center"
          style={{ width: size - strokeWidth * 2.5, height: size - strokeWidth * 2.5 }}
        >
          {centerContent}
        </div>
      )}
    </div>
  );
}
