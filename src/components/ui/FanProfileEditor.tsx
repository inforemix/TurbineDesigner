import { useRef, useState } from 'react'
import { DEFAULT_FAN_POINTS, sampleFanWidth, type FanPoint } from '../../utils/sculptureModels'
import { Button } from './button'

const viewWidth = 220
const viewHeight = 168

export default function FanProfileEditor({ points, onChange }: {
  points?: FanPoint[]
  onChange: (points: FanPoint[]) => void
}) {
  const curve = points?.length ? points : DEFAULT_FAN_POINTS
  const [selected, setSelected] = useState(0)
  const drag = useRef<{ pointer: number; kind: 'point' | 'out' | 'in'; index: number } | null>(null)
  const index = Math.min(selected, curve.length - 1)
  const active = curve[index]

  function commit(next: FanPoint[], select = index) {
    const ordered = [...next].sort((a, b) => a.t - b.t)
    onChange(ordered)
    setSelected(Math.max(0, ordered.indexOf(next[select] ?? ordered[0])))
  }

  function pointerAt(event: { clientX: number; clientY: number; currentTarget: SVGSVGElement }) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    return {
      width: Math.max(-1, Math.min(1, x * 2 - 1)),
      t: Math.max(0, Math.min(1, 1 - y)),
    }
  }

  function move(event: React.PointerEvent<SVGSVGElement>) {
    const action = drag.current
    if (!action || action.pointer !== event.pointerId) return
    const spot = pointerAt(event)
    const next = curve.map(point => ({ ...point }))
    const point = next[action.index]
    if (!point) return
    if (action.kind === 'point') {
      point.width = spot.width
      point.t = spot.t
    } else {
      const sign = action.kind === 'out' ? 1 : -1
      point.hx = sign * (spot.width - point.width)
      point.hy = sign * (spot.t - point.t)
    }
    commit(next, action.index)
  }

  const samples = Array.from({ length: 48 }, (_, step) => {
    const t = step / 47
    return `${toX(sampleFanWidth(curve, t))},${toY(t)}`
  }).join(' ')

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Draw profile</h2>
        <Button size="sm" variant="ghost" onClick={() => onChange(DEFAULT_FAN_POINTS.map(point => ({ ...point })))}>Reset</Button>
      </div>
      <p className="mb-2 text-xs leading-relaxed text-muted-foreground">
        Drag a point to place it. Drag the diamonds to bend the curve. Height separates points that stacked on the same row.
      </p>
      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="block h-44 w-full touch-none rounded-md border border-border bg-background"
        role="img"
        aria-label="Fan outline with draggable points and bezier handles"
        onPointerMove={move}
        onPointerUp={() => { drag.current = null }}
        onPointerLeave={() => { drag.current = null }}
        onDoubleClick={event => {
          const spot = pointerAt(event)
          const next = [...curve.map(point => ({ ...point })), { t: spot.t, width: spot.width, hx: 0, hy: 0 }]
          commit(next, next.length - 1)
        }}
      >
        <path d={`M0 ${viewHeight / 2} H${viewWidth}`} className="stroke-border" />
        <path d={`M${viewWidth / 2} 0 V${viewHeight}`} className="stroke-muted-foreground" strokeDasharray="3 4" />
        <polyline points={samples} fill="none" className="stroke-teal" strokeWidth="2" />
        {curve.map((point, pointIndex) => {
          const chosen = pointIndex === index
          const handle = tangent(curve, pointIndex)
          const origin = { x: toX(point.width), y: toY(point.t) }
          const out = { x: toX(point.width + handle.x), y: toY(point.t + handle.y) }
          const inn = { x: toX(point.width - handle.x), y: toY(point.t - handle.y) }
          return (
            <g key={`${point.t}-${pointIndex}`}>
              {chosen && (
                <>
                  <line x1={inn.x} y1={inn.y} x2={out.x} y2={out.y} className="stroke-bloom-violet" strokeDasharray="3 3" />
                  <Handle x={out.x} y={out.y} onPointerDown={event => startDrag(event, pointIndex, 'out')} />
                  <Handle x={inn.x} y={inn.y} onPointerDown={event => startDrag(event, pointIndex, 'in')} />
                </>
              )}
              <circle
                cx={origin.x}
                cy={origin.y}
                r={chosen ? 6 : 4.5}
                className={chosen ? 'fill-teal stroke-background' : 'fill-card stroke-teal'}
                strokeWidth="1.5"
                onPointerDown={event => startDrag(event, pointIndex, 'point')}
              />
            </g>
          )
        })}
      </svg>
      {active && (
        <div className="mt-3 grid gap-3">
          <SliderRow
            label="Height"
            value={active.t}
            min={0}
            max={1}
            display={`${Math.round(active.t * 100)}%`}
            onChange={value => updateSelected({ t: value })}
          />
          <SliderRow
            label="Width"
            value={active.width}
            min={-1}
            max={1}
            display={active.width.toFixed(2)}
            onChange={value => updateSelected({ width: value })}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={curve.length <= 2}
            onClick={() => commit(curve.filter((_, pointIndex) => pointIndex !== index), Math.max(0, index - 1))}
          >
            Remove point
          </Button>
        </div>
      )}
    </div>
  )

  function updateSelected(patch: Partial<FanPoint>) {
    const next = curve.map((point, pointIndex) => pointIndex === index ? { ...point, ...patch } : { ...point })
    commit(next, index)
  }

  function startDrag(event: React.PointerEvent, pointIndex: number, kind: 'point' | 'out' | 'in') {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointer: event.pointerId, kind, index: pointIndex }
    setSelected(pointIndex)
  }
}

function Handle({ x, y, onPointerDown }: { x: number; y: number; onPointerDown: (event: React.PointerEvent) => void }) {
  return (
    <rect
      x={x - 4}
      y={y - 4}
      width="8"
      height="8"
      transform={`rotate(45 ${x} ${y})`}
      className="fill-bloom-violet stroke-background"
      strokeWidth="1"
      onPointerDown={onPointerDown}
    />
  )
}

function SliderRow({ label, value, min, max, display, onChange }: {
  label: string
  value: number
  min: number
  max: number
  display: string
  onChange: (value: number) => void
}) {
  return (
    <label className="block text-xs font-medium">
      <span className="flex justify-between">
        {label}
        <span className="tabular-nums text-muted-foreground">{display}</span>
      </span>
      <input
        className="mt-1 block w-full cursor-pointer accent-teal"
        type="range"
        min={min}
        max={max}
        step={0.01}
        value={value}
        onChange={event => onChange(event.target.valueAsNumber)}
      />
    </label>
  )
}

function toX(width: number) {
  return ((width + 1) / 2) * viewWidth
}

function toY(t: number) {
  return (1 - t) * viewHeight
}

function tangent(points: FanPoint[], index: number) {
  const point = points[index]
  if (point.hx !== 0 || point.hy !== 0) return { x: point.hx, y: point.hy }
  const previous = points[index - 1] ?? point
  const next = points[index + 1] ?? point
  return { x: (next.width - previous.width) / 6, y: (next.t - previous.t) / 6 }
}
