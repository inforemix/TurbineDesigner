import { useRef, type PointerEvent } from 'react'
import { PROFILE_SAMPLES } from '../../utils/sculptureDetails'
import { Button } from './button'

const blank = Array<number>(PROFILE_SAMPLES).fill(0)
const width = 200
const height = 144

export default function SculptureSketch({ profile, onChange, hint }: {
  profile?: number[]
  onChange: (profile: number[]) => void
  hint?: string
}) {
  const stroke = useRef<{ pointer: number; row: number | null; value: number; samples: number[] } | null>(null)
  const samples = profile ?? blank

  function paint(event: PointerEvent<SVGSVGElement>) {
    const active = stroke.current
    if (active?.pointer !== event.pointerId) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const row = Math.round(Math.max(0, Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height)) * (PROFILE_SAMPLES - 1))
    const value = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1))
    const previousRow = active.row ?? row
    const first = Math.min(row, previousRow)
    const last = Math.max(row, previousRow)
    for (let index = first; index <= last; index++) {
      const fraction = row === previousRow ? 1 : (index - previousRow) / (row - previousRow)
      active.samples[index] = active.value + (value - active.value) * fraction
    }
    active.row = row
    active.value = value
    onChange([...active.samples])
  }

  const points = samples.map((sample, index) => [
    (sample + 1) * width / 2,
    height * (1 - index / (PROFILE_SAMPLES - 1)),
  ].join(',')).join(' ')

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Draw profile</h2>
        <Button size="sm" variant="ghost" disabled={!profile} onClick={() => onChange([])}>Clear sketch</Button>
      </div>
      <p className="mb-2 text-xs leading-relaxed text-muted-foreground">
        {hint ?? 'Draw from base to tip. Left pulls inward and right pushes outward from the layer’s preset.'}
      </p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="block h-36 w-full touch-none cursor-crosshair rounded-md border border-border bg-background text-teal"
        role="img"
        aria-label="Freehand profile from base at the bottom to tip at the top. The center line is the preset shape."
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          stroke.current = { pointer: event.pointerId, row: null, value: 0, samples: [...samples] }
          paint(event)
        }}
        onPointerMove={paint}
        onLostPointerCapture={event => {
          if (stroke.current?.pointer === event.pointerId) stroke.current = null
        }}
      >
        <path d="M0 36H200 M0 72H200 M0 108H200" className="stroke-border" />
        <path d="M100 0V144" className="stroke-muted-foreground" strokeDasharray="4 4" />
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>Inward</span><span>Preset</span><span>Outward</span>
      </div>
    </div>
  )
}
