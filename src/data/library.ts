import type { MaterialPreset, Vec2 } from '../stores/turbineStore'

export interface LibraryDesign {
  name: string
  group: 'Classic' | 'Orbital' | 'Glass'
  summary: string
  points: Vec2[]
  material: MaterialPreset
  bladeCount?: number
  height?: number
  twist?: number
}

const breeze: Vec2[] = [
  { x: 0.0, y: 0.05 }, { x: 0.15, y: 0.12 }, { x: 0.35, y: 0.18 },
  { x: 0.55, y: 0.15 }, { x: 0.75, y: 0.08 }, { x: 0.95, y: 0.02 },
]
const storm: Vec2[] = [
  { x: 0.0, y: 0.02 }, { x: 0.1, y: 0.2 }, { x: 0.25, y: 0.35 },
  { x: 0.45, y: 0.3 }, { x: 0.65, y: 0.18 }, { x: 0.85, y: 0.05 },
]
const zephyr: Vec2[] = [
  { x: 0.0, y: 0.03 }, { x: 0.2, y: 0.08 }, { x: 0.4, y: 0.14 },
  { x: 0.6, y: 0.12 }, { x: 0.8, y: 0.06 }, { x: 1.0, y: 0.01 },
]
const typhoon: Vec2[] = [
  { x: 0.0, y: 0.04 }, { x: 0.12, y: 0.25 }, { x: 0.3, y: 0.4 },
  { x: 0.5, y: 0.35 }, { x: 0.7, y: 0.2 }, { x: 0.9, y: 0.03 },
]
const lotus: Vec2[] = [
  { x: 0.0, y: 0.06 }, { x: 0.15, y: 0.15 }, { x: 0.3, y: 0.22 },
  { x: 0.5, y: 0.22 }, { x: 0.7, y: 0.15 }, { x: 0.9, y: 0.06 },
]

export const LIBRARY: LibraryDesign[] = [
  { name: 'Breeze Petal', group: 'Classic', summary: 'Soft three-blade petal', points: breeze, material: 'teal-metal', bladeCount: 3, height: 1.5, twist: 0 },
  { name: 'Storm Scoop', group: 'Classic', summary: 'Deep camber for stronger wind', points: storm, material: 'brushed-steel', bladeCount: 3, height: 1.6, twist: 12 },
  { name: 'Zephyr Wing', group: 'Classic', summary: 'Long shallow wing', points: zephyr, material: 'matte-white', bladeCount: 2, height: 1.7, twist: 8 },
  { name: 'Typhoon Sail', group: 'Classic', summary: 'Full sail with a hard nose', points: typhoon, material: 'copper-patina', bladeCount: 4, height: 1.45, twist: 18 },
  { name: 'Lotus Blade', group: 'Classic', summary: 'Even camber from root to tip', points: lotus, material: 'frosted-glass', bladeCount: 5, height: 1.4, twist: 6 },
  { name: 'Orbital Ring', group: 'Orbital', summary: 'Petal curve in iridescent metal', points: breeze, material: 'orbital', bladeCount: 4, height: 1.2, twist: 24 },
  { name: 'Cage Lantern', group: 'Orbital', summary: 'Lotus curve with the orbital finish', points: lotus, material: 'orbital', bladeCount: 6, height: 1.45, twist: 36 },
  { name: 'Glass Sail', group: 'Glass', summary: 'Long wing in frosted iridescent glass', points: zephyr, material: 'glass', bladeCount: 4, height: 1.28, twist: 10 },
  { name: 'Prism Rotor', group: 'Glass', summary: 'Full sail in glass', points: typhoon, material: 'glass', bladeCount: 6, height: 1.35, twist: 16 },
]
