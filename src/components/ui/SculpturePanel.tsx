import { useState } from 'react'
import { Plus, Shuffle, Trash2 } from 'lucide-react'
import { useTurbineStore } from '../../stores/turbineStore'
import { DETAIL_COLORS, DETAIL_FINISHES, DETAIL_LABELS, type DetailFinish, type DetailKind, type DetailLayer } from '../../utils/sculptureDetails'
import { Button } from './button'
import SculptureSketch from './SculptureSketch'

const finishes = Object.keys(DETAIL_FINISHES) as DetailFinish[]
const kinds = Object.keys(DETAIL_LABELS) as DetailKind[]
const controls = [
  { key: 'repeats', label: 'Repeats', min: 2, max: 12, step: 1 },
  { key: 'irregularity', label: 'Irregularity', min: 0, max: 1, step: 0.01 },
  { key: 'radius', label: 'Reach', min: 0.15, max: 0.95, step: 0.01 },
  { key: 'sweep', label: 'Sweep', min: -270, max: 270, step: 5 },
  { key: 'profileDepth', label: 'Sketch strength', min: 0, max: 1, step: 0.05, fallback: 0.65, unit: '' },
  { key: 'ripple', label: 'Ripple depth', min: 0, max: 0.45, step: 0.01, fallback: 0, unit: '' },
  { key: 'frequency', label: 'Ripple count', min: 1, max: 8, step: 1, fallback: 3, unit: '' },
  { key: 'thickness', label: 'Strand thickness', min: 0.5, max: 3, step: 0.1, fallback: 1, unit: '×' },
  { key: 'rotation', label: 'Rotation', min: -180, max: 180, step: 5, fallback: 0, unit: '°' },
] as const

export default function SculpturePanel() {
  const layers = useTurbineStore(state => state.detailLayers)
  const setLayers = useTurbineStore(state => state.setDetailLayers)
  const [selectedId, setSelectedId] = useState<string>()
  const layer = layers.find(item => item.id === selectedId) ?? layers.at(-1)

  function add(kind: DetailKind) {
    const id = globalThis.crypto.randomUUID()
    setLayers([...layers, {
      id, kind, repeats: kind === 'lattice' ? 6 : 3,
      irregularity: 0.24, radius: kind === 'ribs' ? 0.62 : 0.38,
      sweep: kind === 'lattice' ? 155 : 100, seed: layers.length + 1,
    }])
    setSelectedId(id)
  }

  function update(patch: Partial<DetailLayer>) {
    setLayers(layers.map(item => item.id === layer?.id ? { ...item, ...patch } : item))
  }

  return (
    <aside aria-label="Core controls" className="min-h-0 overflow-y-auto border-t md:border-t-0 md:border-l border-border bg-card px-4 py-4 md:px-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-teal">Turbine details</p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight">Core layers</h1>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Add a detail, then blend even repeats with an irregular shape.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {kinds.map(kind => (
          <Button key={kind} variant="outline" size="sm" onClick={() => add(kind)} disabled={layers.length >= 8}>
            <Plus className="size-3" /> {DETAIL_LABELS[kind]}
          </Button>
        ))}
      </div>

      {layer && (
        <div className="mt-4 border-t border-border pt-4">
          <label className="block text-xs font-medium">
            Active layer
            <select
              className="mt-1 block w-full cursor-pointer rounded-md border border-border bg-background px-2 py-2 transition-colors hover:border-teal/50 focus-visible:outline-2 focus-visible:outline-teal"
              value={layer.id}
              onChange={event => setSelectedId(event.target.value)}
            >
              {layers.map((item, index) => (
                <option key={item.id} value={item.id}>{index + 1}. {DETAIL_LABELS[item.kind]}</option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_4rem] gap-3">
            <label className="block text-xs font-medium">
              Material
              <select
                className="mt-1 block h-9 w-full rounded-md border border-border bg-background px-2 hover:border-teal/50 focus-visible:outline-2 focus-visible:outline-teal"
                value={layer.finish ?? ''}
                onChange={event => {
                  const finish = finishes.find(option => option === event.target.value)
                  update({ finish })
                }}
              >
                <option value="">Layer default</option>
                {finishes.map(finish => <option key={finish} value={finish}>{DETAIL_FINISHES[finish].label}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Color
              <input
                className="mt-1 block h-9 w-full rounded-md border border-border bg-background p-1 hover:border-teal/50 focus-visible:outline-2 focus-visible:outline-teal"
                type="color"
                value={layer.color ?? DETAIL_COLORS[layer.kind]}
                onChange={event => update({ color: event.target.value })}
              />
            </label>
          </div>
          <Button variant="ghost" size="sm" className="mt-1 h-8 px-2 text-xs" disabled={!layer.color && !layer.finish} onClick={() => update({ color: undefined, finish: undefined })}>
            Reset finish
          </Button>
          <SculptureSketch
            key={layer.id}
            profile={layer.profile?.length ? layer.profile : undefined}
            onChange={profile => update({ profile })}
          />
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-1">
            {controls.map(control => {
              const { key, label, min, max, step } = control
              const value = layer[key] ?? ('fallback' in control ? control.fallback : min)
              return (
                <label key={key} className="block text-xs font-medium">
                  <span className="flex justify-between gap-2">
                    {label}
                    <span className="tabular-nums text-muted-foreground">
                      {key === 'irregularity' ? Math.round(value * 100) + '%' : value + ('unit' in control ? control.unit : key === 'sweep' ? '°' : '')}
                    </span>
                  </span>
                  <input
                    className="mt-1 block w-full cursor-pointer accent-teal hover:accent-primary focus-visible:outline-2 focus-visible:outline-teal disabled:cursor-default"
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={value}
                    disabled={(key === 'profileDepth' && !layer.profile?.length) || (key === 'frequency' && !layer.ripple)}
                    onChange={event => update({ [key]: event.target.valueAsNumber })}
                  />
                </label>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={layer.irregularity === 0} onClick={() => update({ seed: layer.seed + 1 })}>
              <Shuffle className="size-3" /> New variation
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLayers(layers.filter(item => item.id !== layer.id))}>
              <Trash2 className="size-3" /> Remove
            </Button>
          </div>
        </div>
      )}
      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        {layers.length}/8 layers · Decorative geometry · Included in GLB
      </p>
    </aside>
  )
}
