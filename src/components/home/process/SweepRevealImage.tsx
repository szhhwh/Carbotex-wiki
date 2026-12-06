import { useId } from "react";
import { sweepPath, type Sweep } from "./sweep";

interface SweepRevealImageProps {
  src: string;
  width: number;
  height: number;
  /** One sweep per separate piece of the artwork. */
  sweeps: readonly Sweep[];
  className?: string;
  /** Animation hooks (e.g. `data-bottle-ribbon`) set on the `<svg>`. */
  [data: `data-${string}`]: string;
}

/**
 * Clips the artwork to the filled sweep outlines as GSAP advances. The hard
 * edge needs only the outline geometry. Renders fully revealed by default
 * for reduced motion.
 */
export function SweepRevealImage({
  src,
  width,
  height,
  sweeps,
  className,
  ...data
}: SweepRevealImageProps) {
  const clipId = `sweep-reveal-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
      focusable="false"
      {...data}
    >
      <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
        {sweeps.map((sweep, index) => (
          <path key={index} data-sweep={index} d={sweepPath(sweep, 1)} />
        ))}
      </clipPath>
      <image
        href={src}
        width={width}
        height={height}
        preserveAspectRatio="none"
        clipPath={`url(#${clipId})`}
      />
    </svg>
  );
}
