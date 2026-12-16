import { useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { useTurbineStore, type BodyStyle } from '../../stores/turbineStore'
import { fitReferenceImage } from '../../utils/referenceFit'
import SculptureSketch from './SculptureSketch'
import { Label } from './label'

const bodies: { value: BodyStyle; label: string }[] = [
  { value: 'classic', label: 'Classic' },
  { value: 'orbital', label: 'Orbital' },
  { value: 'glass', label: 'Glass' },
]

export default function FanControls() {
  const bodyStyle = useTurbineStore(state => state.bodyStyle)
  const setBodyStyle = useTurbineStore(state => state.setBodyStyle)
  const fanProfile = useTurbineStore(state => state.fanProfile)
  const setFanProfile = useTurbineStore(state => state.setFanProfile)
  const fanOpenness = useTurbineStore(state => state.fanOpenness)
  const setFanOpenness = useTurbineStore(state => state.setFanOpenness)
  const preview = useTurbineStore(state => state.referencePreview)
  const note = useTurbineStore(state => state.referenceNote)
  const setReference = useTurbineStore(state => state.setReference)
  const applyFanReference = useTurbineStore(state => state.applyFanReference)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const openness = fanOpenness ?? (bodyStyle === 'orbital' ? 0.62 : 0.34)

  async function onFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(undefined)
    try {
      const fitted = await fitReferenceImage(file)
      applyFanReference(fitted.model)
      setReference(fitted.previewUrl, fitted.note)
    } catch {
      setError('That image could not be read. Try a JPG or PNG.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground block mb-2.5 font-semibold">Body</Label>
      <div className="flex gap-2">
        {bodies.map(option => (
          <button
            key={option.value}
            type="button"
            onClick={() => setBodyStyle(option.value)}
            className={`flex-1 h-10 rounded-lg text-xs font-semibold transition-all border ${
              bodyStyle === option.value
                ? 'bg-teal/30 text-teal border-teal/40 shadow-sm'
                : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:border-teal/30'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {bodyStyle !== 'classic' && (
        <div className="mt-3">
          <label className={`relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-xs font-medium hover:bg-secondary ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            <ImagePlus className="size-3.5" /> {busy ? 'Reading…' : 'Upload photo'}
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
          {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
          {preview && <img src={preview} alt="Uploaded reference" className="mt-2 h-28 w-full rounded-md border border-border object-cover" />}
          {note && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{note}</p>}
          <label className="mt-3 block text-xs font-medium">
            <span className="flex justify-between">
              Openness
              <span className="tabular-nums text-muted-foreground">{Math.round(openness * 100)}%</span>
            </span>
            <input
              className="mt-1 block w-full cursor-pointer accent-teal"
              type="range"
              min={0.05}
              max={0.9}
              step={0.01}
              value={openness}
              onChange={event => setFanOpenness(event.target.valueAsNumber)}
            />
          </label>
          <SculptureSketch
            profile={fanProfile}
            hint="Draw the fan from base to tip. Left narrows that section and right widens it."
            onChange={setFanProfile}
          />
        </div>
      )}
    </div>
  )
}
