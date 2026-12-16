import { useMemo, useState } from 'react'
import { LIBRARY } from '../../data/library'
import { useTurbineStore } from '../../stores/turbineStore'

export default function PresetBrowser() {
  const activePreset = useTurbineStore(state => state.activePreset)
  const loadLibrary = useTurbineStore(state => state.loadLibrary)
  const clearBlade = useTurbineStore(state => state.clearBlade)
  const setBodyStyle = useTurbineStore(state => state.setBodyStyle)
  const [query, setQuery] = useState('')
  const designs = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return LIBRARY.filter(item => !needle || `${item.name} ${item.group} ${item.summary}`.toLowerCase().includes(needle))
  }, [query])
  const groups = ['Classic', 'Orbital', 'Glass'] as const

  return (
    <div className="flex flex-col gap-3">
      <div>
        <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground font-semibold">Library</span>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Pick a turbine the way TreeGen picks a species. The card sets the body and the outline.</p>
      </div>
      <input
        value={query}
        onChange={event => setQuery(event.target.value)}
        placeholder="Search designs"
        className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-teal"
        aria-label="Search the design library"
      />
      {groups.map(group => {
        const items = designs.filter(item => item.group === group)
        if (!items.length) return null
        return (
          <div key={group}>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{group}</p>
            <div className="grid gap-1.5">
              {items.map(item => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => loadLibrary(item.name)}
                  className={`rounded-md border px-2.5 py-2 text-left transition-colors ${
                    activePreset === item.name
                      ? 'border-teal/60 bg-teal/15 text-foreground'
                      : 'border-border bg-background text-muted-foreground hover:border-teal/40 hover:text-foreground'
                  }`}
                >
                  <span className="block text-sm font-semibold text-foreground">{item.name}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug">{item.summary}</span>
                </button>
              ))}
            </div>
          </div>
        )
      })}
      <button
        type="button"
        onClick={() => { clearBlade(); setBodyStyle('classic') }}
        className="h-9 rounded-md border border-destructive/30 bg-destructive/5 text-sm font-medium text-destructive hover:border-destructive/50"
      >
        Clear canvas
      </button>
    </div>
  )
}
