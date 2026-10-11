import { useId, useState, type PointerEvent } from 'react'
import styles from './LineChart.module.css'
import { linear, niceTicks } from './scale'

export type ChartPoint = { x: number; y: number }

const WIDTH = 340
const HEIGHT = 200
const PAD = { top: 12, right: 12, bottom: 24, left: 38 }

/**
 * A single-series line chart in SVG. Tap or drag across it to read any point; the latest point is
 * shown by default. `x` is any increasing number (day numbers here).
 */
export function LineChart({
  points,
  formatX,
  formatY,
  formatTick = formatY,
  label,
}: {
  points: ChartPoint[]
  formatX: (x: number) => string
  formatY: (y: number) => string
  formatTick?: (y: number) => string
  label: string
}) {
  const gradientId = useId()
  const [selected, setSelected] = useState<number>()
  if (points.length === 0) return null

  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const yTicks = niceTicks(Math.min(...ys), Math.max(...ys))
  const x = linear(minX, maxX, PAD.left, WIDTH - PAD.right)
  const y = linear(yTicks[0], yTicks.at(-1)!, HEIGHT - PAD.bottom, PAD.top)
  const single = points.length === 1
  const px = (p: ChartPoint) => (single ? (PAD.left + WIDTH - PAD.right) / 2 : x(p.x))

  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p).toFixed(1)},${y(p.y).toFixed(1)}`)
    .join('')
  const baseline = HEIGHT - PAD.bottom
  const area = `${path}L${px(points.at(-1)!).toFixed(1)},${baseline}L${px(points[0]).toFixed(1)},${baseline}Z`
  const xLabels = single ? [minX] : [...new Set([minX, Math.round((minX + maxX) / 2), maxX])]
  const index = selected !== undefined && selected < points.length ? selected : points.length - 1
  const current = points[index]

  function pick(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const svgX = ((event.clientX - rect.left) / rect.width) * WIDTH
    let best = 0
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(px(points[i]) - svgX) < Math.abs(px(points[best]) - svgX)) best = i
    }
    setSelected(best)
  }

  const anchor = (i: number) =>
    single ? 'middle' : i === 0 ? 'start' : i === xLabels.length - 1 ? 'end' : 'middle'

  return (
    <figure className={styles.wrap}>
      <div className={styles.readout} aria-live="polite">
        <span className={styles.readoutValue}>{formatY(current.y)}</span>
        <span className={styles.readoutLabel}>{formatX(current.x)}</span>
      </div>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        onPointerDown={pick}
        onPointerMove={(e) => e.buttons > 0 && pick(e)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.45" />
            <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((t) => (
          <g key={t}>
            <line
              className={styles.grid}
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y(t)}
              y2={y(t)}
            />
            <text
              className={styles.axisText}
              x={PAD.left - 6}
              y={y(t)}
              dy="0.35em"
              textAnchor="end"
            >
              {formatTick(t)}
            </text>
          </g>
        ))}
        {xLabels.map((value, i) => (
          <text
            key={value}
            className={styles.axisText}
            x={single ? px(points[0]) : x(value)}
            y={HEIGHT - 6}
            textAnchor={anchor(i)}
          >
            {formatX(value)}
          </text>
        ))}
        {!single && <path d={area} fill={`url(#${gradientId})`} />}
        {!single && <path className={styles.line} d={path} />}
        {points.length <= 60 &&
          points.map((p, i) => (
            <circle key={i} className={styles.dot} cx={px(p)} cy={y(p.y)} r={2.5} />
          ))}
        <line
          className={styles.cursor}
          x1={px(current)}
          x2={px(current)}
          y1={PAD.top}
          y2={baseline}
        />
        <circle className={styles.selected} cx={px(current)} cy={y(current.y)} r={5} />
      </svg>
    </figure>
  )
}
