import { useState, useRef, useEffect } from 'react'
import { useTurbineStore } from '../../stores/turbineStore'

function formatDate(ts: number) {
  const d = new Date(ts)
  const now = Date.now()
  const diff = now - ts
  if (diff < 60_000) return 'just now'
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86400_000) return `${Math.floor(diff / 3600_000)}h ago`
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

interface SavePanelProps {
  onClose: () => void
}

export default function SavePanel({ onClose }: SavePanelProps) {
  const { savedDesigns, saveDesign, loadSavedDesign, deleteDesign, bladePoints } = useTurbineStore()
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    setTimeout(() => document.addEventListener('mousedown', handler), 0)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  const handleSave = () => {
    const trimmed = name.trim() || `Design ${savedDesigns.length + 1}`
    saveDesign(trimmed)
    setName('')
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave()
    if (e.key === 'Escape') onClose()
  }

  return (
    <div
      ref={panelRef}
      className="absolute top-full mt-2 right-0 z-50 w-72 overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Save Design</span>
        <button onClick={onClose} className="text-sm leading-none text-muted-foreground hover:text-foreground">✕</button>
      </div>

      <div className="border-b border-border p-3">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Design ${savedDesigns.length + 1}`}
            disabled={bladePoints.length < 2}
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-teal disabled:opacity-50"
          />
          <button
            onClick={handleSave}
            disabled={bladePoints.length < 2}
            className="rounded-lg border border-teal/40 bg-teal/15 px-3 py-2 text-[11px] font-semibold text-teal disabled:opacity-40"
          >
            {saved ? '✓' : 'Save'}
          </button>
        </div>
        {bladePoints.length < 2 && (
          <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">Draw a blade first to save a design.</p>
        )}
      </div>

      <div className="max-h-64 overflow-y-auto">
        {savedDesigns.length === 0 ? (
          <div className="px-4 py-5 text-center">
            <p className="text-[12px] text-muted-foreground">No saved designs yet.</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Save your first design above.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1 p-2">
            {[...savedDesigns].reverse().map(design => (
              <div
                key={design.name + design.timestamp}
                className="group flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-secondary"
              >
                <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded border border-teal/30 bg-teal/10 text-xs text-teal">
                  {design.bladeCount}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-foreground">{design.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(design.timestamp)} · {design.bladeCount} blades · {design.height.toFixed(1)}m</p>
                </div>
                <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={() => { loadSavedDesign(design.name); onClose() }}
                    className="rounded border border-teal/30 bg-teal/10 px-2 py-0.5 text-[11px] font-semibold text-teal"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => deleteDesign(design.name)}
                    className="rounded border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
