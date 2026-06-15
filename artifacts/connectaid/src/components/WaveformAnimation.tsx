import { motion } from "framer-motion";

interface WaveformAnimationProps {
  isActive?: boolean;
  color?: string;
  bars?: number;
}

export function WaveformAnimation({
  isActive = true,
  color = "#ef4444",
  bars = 8,
}: WaveformAnimationProps) {
  return (
    <div className="flex items-center gap-1 h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div
          key={i}
          className="w-1.5 rounded-full"
          style={{ backgroundColor: color }}
          animate={
            isActive
              ? {
                  height: [
                    "12px",
                    `${Math.floor(20 + Math.random() * 24)}px`,
                    "8px",
                    `${Math.floor(24 + Math.random() * 16)}px`,
                    "12px",
                  ],
                }
              : { height: "4px" }
          }
          transition={{
            duration: isActive ? 0.6 + i * 0.05 : 0.3,
            repeat: isActive ? Infinity : 0,
            ease: "easeInOut",
            delay: i * 0.08,
          }}
        />
      ))}
    </div>
  );
}
