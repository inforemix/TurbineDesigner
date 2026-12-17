import { useState } from 'react'
import { useTurbineStore, type SkyPreset, type TreeSpecies, GRASS_PRESETS } from '../../stores/turbineStore'
import { Slider } from '../ui/slider'

const SKY: SkyPreset[] = ['sunny', 'cloudy', 'sunset', 'stormy', 'night']

const VEGETATION: { id: TreeSpecies, name: string, note: string, image: string }[] = [
  { id: 'oak', name: 'English Oak', note: 'Broad crown', image: '/trees/oak.png' },
  { id: 'pine', name: 'Scots Pine', note: 'Upright conifer', image: '/trees/pine.png' },
  { id: 'mixed', name: 'Mixed woodland', note: 'Oak, pine, birch', image: '/trees/oak.png' },
  { id: 'baobab', name: 'African Baobab', note: 'Thick trunk', image: '/trees/baobab.png' },
  { id: 'redwood', name: 'Coast Redwood', note: 'Tall column', image: '/trees/redwood.png' },
  { id: 'jacaranda', name: 'Jacaranda', note: 'Open canopy', image: '/trees/jacaranda.png' },
]

export default function SceneControls() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const { environmentConfig, setEnvironmentConfig } = useTurbineStore()
  const plants = VEGETATION.filter(plant => {
    const needle = query.trim().toLowerCase()
    return !needle || `${plant.name} ${plant.note}`.toLowerCase().includes(needle)
  })

  return (
    <div className="scene-dock absolute top-3 left-3 z-30">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-pressed={open}
        title="Scene"
        className="scene-tool"
      >
        <LeafIcon />
      </button>

      {open && (
        <aside className="scene-inspector">
          <header className="scene-title">
            <strong>Scene</strong>
            <span>Ground and vegetation</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close scene">✕</button>
          </header>

          <div className="scene-scroll">
            <details open>
              <summary>Ground</summary>
              <div className="scene-chips">
                {GRASS_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={environmentConfig.grassPreset === preset.id}
                    onClick={() => setEnvironmentConfig({ grassPreset: preset.id })}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </details>

            <details open>
              <summary>Vegetation</summary>
              <label className="scene-search">
                <input
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="Search names or tags"
                />
              </label>
              <label className="scene-field">
                <span>Count</span>
                <output>{environmentConfig.treeCount}</output>
                <Slider
                  min={0}
                  max={24}
                  step={1}
                  value={[environmentConfig.treeCount]}
                  onValueChange={([value]) => setEnvironmentConfig({ treeCount: value })}
                />
              </label>
              <div className="scene-actions">
                <button
                  type="button"
                  onClick={() => setEnvironmentConfig({
                    treeSeed: Math.floor(Math.random() * 1_000_000),
                    treeCount: environmentConfig.treeCount || 3,
                  })}
                >
                  Reseed
                </button>
              </div>
              <div className="scene-plants">
                {plants.map(plant => (
                  <button
                    key={plant.id}
                    type="button"
                    aria-pressed={environmentConfig.treeSpecies === plant.id}
                    onClick={() => setEnvironmentConfig({ treeSpecies: plant.id })}
                  >
                    <img src={plant.image} alt="" />
                    <span>
                      <b>{plant.name}</b>
                      <small>{plant.note}</small>
                    </span>
                  </button>
                ))}
                {plants.length === 0 && <p className="scene-empty">No plants match that search.</p>}
              </div>
            </details>

            <details>
              <summary>Weather</summary>
              <div className="scene-chips">
                {SKY.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={environmentConfig.skyPreset === preset}
                    onClick={() => setEnvironmentConfig({ skyPreset: preset })}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <label className="scene-field">
                <span>Clouds</span>
                <output>{Math.round(environmentConfig.cloudIntensity * 100)}%</output>
                <Slider
                  min={0}
                  max={1}
                  step={0.05}
                  value={[environmentConfig.cloudIntensity]}
                  onValueChange={([value]) => setEnvironmentConfig({ cloudIntensity: value })}
                />
              </label>
            </details>
          </div>
        </aside>
      )}
    </div>
  )
}

function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 19c8-1 13-8 14-15-7 1-14 6-14 15z" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9 15c2-2 4-5 6-8" fill="none" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  )
}
