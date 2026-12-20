import classes from "./fingerprint.module.css";
import { ridges } from "./ridges";

const point = (cx: number, cy: number, rx: number, ry: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return `${(cx + rx * Math.cos(rad)).toFixed(1)} ${(cy + ry * Math.sin(rad)).toFixed(1)}`;
};

const arc = (ring: number, from: number, to: number) => {
  const rx = 6 + ring * 7;
  const ry = 9 + ring * 8.6;
  // Each ring sits a little lower, like the whorl of a real print.
  const cy = 108 + ring * 1.6;
  const large = to - from > 180 ? 1 : 0;
  return `M ${point(100, cy, rx, ry, from)} A ${rx} ${ry} 0 ${large} 1 ${point(100, cy, rx, ry, to)}`;
};

type Props = {
  /** Draws only the first so many ridges, inner ones first. */
  lit?: number;
  size?: number | string;
  /** Draws the ridges one after another; "loop" keeps repeating. */
  animate?: "once" | "loop";
  className?: string;
};

export const Fingerprint = ({
  size = 96,
  animate,
  className,
  lit = ridges.length,
}: Props) => (
  <svg
    viewBox="0 0 200 232"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="3.4"
    strokeLinecap="round"
    aria-hidden="true"
    focusable="false"
    className={[animate && classes[animate], className]
      .filter(Boolean)
      .join(" ")}
  >
    {ridges.slice(0, lit).map(([ring, from, to], index) => (
      <path
        key={index}
        d={arc(ring, from, to)}
        pathLength={1}
        style={{ animationDelay: `${index * 25}ms` }}
      />
    ))}
  </svg>
);

export const FingerprintLoader = () => (
  <div className={classes.loader} role="status" aria-label="Laden">
    <Fingerprint size={88} animate="loop" />
  </div>
);
