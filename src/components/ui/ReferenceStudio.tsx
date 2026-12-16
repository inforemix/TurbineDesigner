import { useMemo, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import SculptureSketch from './SculptureSketch'
import { useTurbineStore } from '../../stores/turbineStore'
import { fitReferenceImage } from '../../utils/referenceFit'
import {
  FAMILY_LABELS,
  PART_LABELS,
  SCULPTURE_STARTERS,
  STUDIO_FINISHES,
  cloneSculpture,
  type PartRole,
  type SculptureFamily,
  type StudioFinish,
} from '../../utils/sculptureModels'
import { sculptureAero, sculpturePowerCurve, yieldFromSculpture, type SculptureAero } from '../../utils/sculptureYield'
import type { DMSTOutput } from '../../physics/dmst'
import type { SculptureModel } from '../../utils/sculptureModels'
import { Button } from './button'

const families = Object.keys(FAMILY_LABELS) as SculptureFamily[]
const finishes = Object.keys(STUDIO_FINISHES) as StudioFinish[]
const roles: PartRole[] = ['shell', 'ribbons', 'core', 'base']

const sliders = [
  { key: 'count', label: 'Count', min: 2, max: 8, step: 1 },
  { key: 'height', label: 'Height', min: 0.8, max: 1.8, step: 0.01, unit: ' m' },
  { key: 'radius', label: 'Radius', min: 0.28, max: 0.85, step: 0.01, unit: ' m' },
  { key: 'openness', label: 'Openness', min: 0.05, max: 0.9, step: 0.01 },
  { key: 'twist', label: 'Twist', min: -270, max: 270, step: 1, unit: '°' },
] as const

export default function ReferenceStudio() {
  const model = useTurbineStore(state => state.sculptureModel)
  const setModel = useTurbineStore(state => state.setSculptureModel)
  const patchModel = useTurbineStore(state => state.patchSculptureModel)
  const preview = useTurbineStore(state => state.referencePreview)
  const note = useTurbineStore(state => state.referenceNote)
  const setReference = useTurbineStore(state => state.setReference)
  const windSpeed = useTurbineStore(state => state.windSpeed)
  const setWindSpeed = useTurbineStore(state => state.setWindSpeed)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [compare, setCompare] = useState<StudioFinish | ''>('')

  const yieldResult = useMemo(
    () => model ? yieldFromSculpture(model, windSpeed) : null,
    [model, windSpeed],
  )
  const compareResult = useMemo(
    () => model && compare ? yieldFromSculpture(model, windSpeed, compare) : null,
    [model, windSpeed, compare],
  )
  const curve = useMemo(
    () => model ? sculpturePowerCurve(model, windSpeed) : [],
    [model, windSpeed],
  )
  const aero = model ? sculptureAero(model) : null

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(undefined)
    try {
      const fitted = await fitReferenceImage(file)
      setModel(fitted.model)
      setReference(fitted.previewUrl, fitted.note)
    } catch {
      setError('That image could not be read. Try a JPG or PNG.')
    } finally {
      setBusy(false)
    }
  }

  function start(family: SculptureFamily) {
    setModel(cloneSculpture(SCULPTURE_STARTERS[family]))
    setReference(null, null)
    setError(undefined)
  }

  return (
    <aside aria-label="Studio" className="min-h-0 overflow-y-auto border-t border-border bg-card px-4 py-4 md:border-t-0 md:border-l md:px-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-teal">Version 1.5</p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight">Reference studio</h1>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Upload a photo or start from a fan. Draw the outline to change the blade shape on the model.
      </p>

      <div className="mt-4">
        <label className={`relative inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-secondary ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          <ImagePlus className="size-4" /> {busy ? 'Reading…' : 'Upload photo'}
          <input
            className="absolute inset-0 cursor-pointer opacity-0"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            disabled={busy}
            onChange={event => {
              void onFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </label>
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {families.map(family => (
          <button
            key={family}
            type="button"
            onClick={() => start(family)}
            className={`rounded-md border px-2 py-2 text-left text-[11px] font-medium leading-tight transition-colors hover:border-teal/50 ${
              model?.family === family && !preview ? 'border-teal/50 bg-teal/10 text-teal' : 'border-border bg-background'
            }`}
          >
            {FAMILY_LABELS[family]}
          </button>
        ))}
      </div>

      {preview && (
        <img src={preview} alt="Uploaded reference" className="mt-3 aspect-[3/4] w-full rounded-md border border-border object-cover" />
      )}
      {note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{note}</p>}

      <SculptureSketch
        profile={model?.profile}
        hint="Draw the fan from base to tip. Left narrows that section and right widens it on the model."
        onChange={profile => {
          if (!model) {
            setModel({ ...cloneSculpture(SCULPTURE_STARTERS['glass-vanes']), profile })
            setReference(null, 'Drawing started a glass-vane fan. Keep sketching to change its outline.')
            return
          }
          patchModel({ profile })
        }}
      />

      {model && aero && yieldResult && (
        <div className="mt-4 border-t border-border pt-4">
          <label className="block text-xs font-medium">
            Family
            <select
              className="mt-1 block h-9 w-full rounded-md border border-border bg-background px-2 hover:border-teal/50 focus-visible:outline-2 focus-visible:outline-teal"
              value={model.family}
              onChange={event => {
                const family = families.find(item => item === event.target.value)
                if (family) patchModel({ family })
              }}
            >
              {families.map(family => <option key={family} value={family}>{FAMILY_LABELS[family]}</option>)}
            </select>
          </label>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-1">
            {sliders.map(slider => {
              const value = model[slider.key]
              const shown = slider.key === 'openness' ? `${Math.round(value * 100)}%` : `${format(value, slider.step)}${'unit' in slider ? slider.unit : ''}`
              return (
                <label key={slider.key} className="block text-xs font-medium">
                  <span className="flex justify-between gap-2">
                    {slider.label}
                    <span className="tabular-nums text-muted-foreground">{shown}</span>
                  </span>
                  <input
                    className="mt-1 block w-full cursor-pointer accent-teal"
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={value}
                    onChange={event => patchModel({ [slider.key]: event.target.valueAsNumber })}
                  />
                </label>
              )
            })}
            <label className="block text-xs font-medium">
              <span className="flex justify-between gap-2">
                Wind
                <span className="tabular-nums text-muted-foreground">{windSpeed.toFixed(1)} m/s</span>
              </span>
              <input
                className="mt-1 block w-full cursor-pointer accent-teal"
                type="range"
                min={0}
                max={25}
                step={0.5}
                value={windSpeed}
                onChange={event => setWindSpeed(event.target.valueAsNumber)}
              />
            </label>
          </div>

          {yieldResult && (
            <YieldCard
              model={model}
              result={yieldResult}
              compareResult={compareResult}
              curve={curve}
              aero={aero}
              compare={compare}
              onCompare={setCompare}
            />
          )}

          <div className="mt-4 space-y-2">
            {roles.map(role => (
              <div key={role} className="grid grid-cols-[minmax(0,1fr)_4.5rem] gap-2">
                <label className="block text-xs font-medium">
                  {PART_LABELS[model.family][role]}
                  <select
                    className="mt-1 block h-9 w-full rounded-md border border-border bg-background px-2 hover:border-teal/50 focus-visible:outline-2 focus-visible:outline-teal"
                    value={model.partFinishes[role]}
                    onChange={event => {
                      const finish = finishes.find(item => item === event.target.value)
                      if (finish) patchModel({ partFinishes: { ...model.partFinishes, [role]: finish } })
                    }}
                  >
                    {finishes.map(finish => <option key={finish} value={finish}>{STUDIO_FINISHES[finish].label}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-medium">
                  Color
                  <input
                    className="mt-1 block h-9 w-full rounded-md border border-border bg-background p-1"
                    type="color"
                    value={model.palette[role]}
                    onChange={event => patchModel({ palette: { ...model.palette, [role]: event.target.value } })}
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void downloadGlb()}>
              <Download className="size-3" /> GLB
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setModel(null); setReference(null, null) }}>
              Clear model
            </Button>
          </div>
        </div>
      )}
    </aside>
  )
}

function YieldCard({
  model,
  result,
  compareResult,
  curve,
  aero,
  compare,
  onCompare,
}: {
  model: SculptureModel
  result: DMSTOutput
  compareResult: DMSTOutput | null
  curve: { cp: number }[]
  aero: SculptureAero
  compare: StudioFinish | ''
  onCompare: (finish: StudioFinish | '') => void
}) {
  return (
    <div className="mt-4 rounded-lg border border-border bg-background p-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-teal">Wind yield</p>
        <p className="font-mono text-sm font-semibold tabular-nums">{result.power.toFixed(1)} W</p>
      </div>
      <Sparkline points={curve.map(point => point.cp)} />
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-muted-foreground">Power coeff. Cp</dt>
        <dd className="text-right font-mono tabular-nums">{result.cp.toFixed(3)}</dd>
        <dt className="text-muted-foreground">Torque</dt>
        <dd className="text-right font-mono tabular-nums">{result.torque.toFixed(2)} Nm</dd>
        <dt className="text-muted-foreground">Swept area</dt>
        <dd className="text-right font-mono tabular-nums">{(2 * aero.radius * aero.height).toFixed(2)} m²</dd>
        <dt className="text-muted-foreground">Solidity</dt>
        <dd className="text-right font-mono tabular-nums">{((aero.count * aero.chord) / (2 * aero.radius) * aero.solidityScale).toFixed(3)}</dd>
      </dl>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        Color and iridescence change the look only. A rougher shell raises drag, and openness lowers solidity.
      </p>
      <label className="mt-3 block text-xs font-medium">
        Compare shell finish
        <select
          className="mt-1 block h-9 w-full rounded-md border border-border bg-card px-2"
          value={compare}
          onChange={event => {
            const finish = finishes.find(item => item === event.target.value)
            onCompare(finish ?? '')
          }}
        >
          <option value="">None</option>
          {finishes.map(finish => <option key={finish} value={finish}>{STUDIO_FINISHES[finish].label}</option>)}
        </select>
      </label>
      {compareResult && compare && (
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-md border border-border px-2 py-2">
            <p className="text-muted-foreground">{STUDIO_FINISHES[model.partFinishes.shell].label}</p>
            <p className="mt-1 font-mono text-sm tabular-nums">{result.power.toFixed(1)} W</p>
            <p className="font-mono tabular-nums text-muted-foreground">Cp {result.cp.toFixed(3)}</p>
          </div>
          <div className="rounded-md border border-teal/40 bg-teal/5 px-2 py-2">
            <p className="text-muted-foreground">{STUDIO_FINISHES[compare].label}</p>
            <p className="mt-1 font-mono text-sm tabular-nums">{compareResult.power.toFixed(1)} W</p>
            <p className="font-mono tabular-nums text-muted-foreground">Cp {compareResult.cp.toFixed(3)}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null
  const max = Math.max(...points, 0.001)
  const width = 200
  const height = 42
  const line = points.map((value, index) => {
    const x = (index / (points.length - 1)) * width
    const y = height - (value / max) * (height - 4)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  return (
    <svg className="mt-2 w-full" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Power coefficient versus tip-speed ratio">
      <polyline points={line} fill="none" stroke="#2dd4bf" strokeWidth="1.6" />
    </svg>
  )
}

function format(value: number, step: number) {
  if (step >= 1) return value.toFixed(0)
  return value.toFixed(step < 0.1 ? 2 : 1)
}

async function downloadGlb() {
  const { generateTurbineMesh, exportToGLB } = await import('../../utils/meshGenerator')
  const store = useTurbineStore.getState()
  const group = generateTurbineMesh({
    detailLayers: store.detailLayers,
    sculptureModel: store.sculptureModel,
    bladePoints: store.bladePoints,
    bladeHandles: store.bladeHandles,
    bladeCount: store.bladeCount,
    height: store.height,
    twist: store.twist,
    taper: store.taper,
    thickness: store.thickness,
    symmetryMode: store.symmetryMode,
    curveSmoothing: store.curveSmoothing,
    bladeSections: store.bladeSections,
    chordCurve: store.chordCurve,
    twistCurve: store.twistCurve,
    airfoilPreset: store.airfoilPreset,
    customNacaM: store.customNacaM,
    customNacaP: store.customNacaP,
    customNacaT: store.customNacaT,
    materialPreset: store.materialPreset,
    materialOverrides: store.materialOverrides,
  })
  const blob = await exportToGLB(group)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `turbine-studio-${Date.now()}.glb`
  link.click()
  URL.revokeObjectURL(url)
}
