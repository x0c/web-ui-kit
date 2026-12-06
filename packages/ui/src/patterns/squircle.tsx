import { useId, type CSSProperties, type ReactNode } from 'react'
import { cn } from '../lib/utils'

/**
 * Normalized 1x1 SwiftUI RoundedRectangle(cornerRadius: 22.5, style: .continuous) path
 * for SVG clipPathUnits="objectBoundingBox".
 */
export const APPLE_SQUIRCLE_CLIP_PATH =
  'M1.000000,0.500000L1.000000,0.656050C1.000000,0.755090 1.000000,0.804608 0.983145,0.857914C0.961961,0.916115 0.916115,0.961961 0.857914,0.983145C0.804608,1.000000 0.755090,1.000000 0.656050,1.000000L0.343950,1.000000C0.244910,1.000000 0.195392,1.000000 0.142086,0.983145C0.083885,0.961961 0.038039,0.916115 0.016855,0.857914C0.000000,0.804608 0.000000,0.755090 0.000000,0.656050L0.000000,0.343950C0.000000,0.244910 0.000000,0.195392 0.016855,0.142086C0.038039,0.083885 0.083885,0.038039 0.142086,0.016855C0.195392,0.000000 0.244910,0.000000 0.343950,0.000000L0.656050,0.000000C0.755090,0.000000 0.804608,0.000000 0.857914,0.016855C0.916115,0.038039 0.961961,0.083885 0.983145,0.142086C1.000000,0.195392 1.000000,0.244910 1.000000,0.343950Z'

/**
 * Inset half-stroke path over viewBox="0 0 100 100" (0.5..99.5, cornerRadius: 22.275)
 * paired with vectorEffect="non-scaling-stroke" so border curvature matches clipPath without half-clipping.
 */
export const APPLE_SQUIRCLE_STROKE_PATH =
  'M99.5000,50.0000L99.5000,65.4490C99.5000,75.2539 99.5000,80.1562 97.8313,85.4335C95.7342,91.1953 91.1953,95.7342 85.4335,97.8313C80.1562,99.5000 75.2539,99.5000 65.4490,99.5000L34.5510,99.5000C24.7461,99.5000 19.8438,99.5000 14.5665,97.8313C8.8047,95.7342 4.2658,91.1953 2.1687,85.4335C0.5000,80.1562 0.5000,75.2539 0.5000,65.4490L0.5000,34.5510C0.5000,24.7461 0.5000,19.8438 2.1687,14.5665C4.2658,8.8047 8.8047,4.2658 14.5665,2.1687C19.8438,0.5000 24.7461,0.5000 34.5510,0.5000L65.4490,0.5000C75.2539,0.5000 80.1562,0.5000 85.4335,2.1687C91.1953,4.2658 95.7342,8.8047 97.8313,14.5665C99.5000,19.8438 99.5000,24.7461 99.5000,34.5510Z'

export interface SquircleProps {
  children: ReactNode
  bordered?: boolean
  strokeClassName?: string
  className?: string
  innerClassName?: string
  style?: CSSProperties
}

/**
 * Apple continuous-corner squircle container using objectBoundingBox SVG clipPath
 * and a matching non-scaling-stroke inset hairline. Keeps focus outlines & badges outside clipPath.
 */
export function Squircle({
  children,
  bordered = true,
  strokeClassName = 'text-border',
  className,
  innerClassName,
  style,
}: SquircleProps) {
  const rawId = useId()
  const clipId = `x0c-squircle-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <span data-slot="squircle" className={cn('relative inline-block shrink-0', className)} style={style}>
      <svg aria-hidden="true" width="0" height="0" className="pointer-events-none fixed size-0 overflow-hidden">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={APPLE_SQUIRCLE_CLIP_PATH} />
          </clipPath>
        </defs>
      </svg>
      <span
        className={cn('block size-full overflow-hidden', innerClassName)}
        style={{ borderRadius: '22.5%', clipPath: `url(#${clipId})` }}
      >
        {children}
      </span>
      {bordered && (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          fill="none"
          className={cn('pointer-events-none absolute inset-0 size-full', strokeClassName)}
        >
          <path
            d={APPLE_SQUIRCLE_STROKE_PATH}
            stroke="currentColor"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </span>
  )
}
