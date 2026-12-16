import type { BodyStyle, Vec2 } from '../stores/turbineStore'
import type { FanPoint } from '../utils/sculptureModels'

export interface LibraryDesign {
  name: string
  group: 'Classic' | 'Orbital' | 'Glass'
  summary: string
  points: Vec2[]
  bodyStyle: BodyStyle
  fanPoints?: FanPoint[]
  bladeCount?: number
  height?: number
  twist?: number
  openness?: number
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
  { name: 'Breeze Petal', group: 'Classic', summary: 'Soft three-blade petal', points: breeze, bodyStyle: 'classic', bladeCount: 3, height: 1.5, twist: 0 },
  { name: 'Storm Scoop', group: 'Classic', summary: 'Deep camber for stronger wind', points: storm, bodyStyle: 'classic', bladeCount: 3, height: 1.6, twist: 12 },
  { name: 'Zephyr Wing', group: 'Classic', summary: 'Long shallow wing', points: zephyr, bodyStyle: 'classic', bladeCount: 2, height: 1.7, twist: 8 },
  { name: 'Typhoon Sail', group: 'Classic', summary: 'Full sail with a hard nose', points: typhoon, bodyStyle: 'classic', bladeCount: 4, height: 1.45, twist: 18 },
  { name: 'Lotus Blade', group: 'Classic', summary: 'Even camber from root to tip', points: lotus, bodyStyle: 'classic', bladeCount: 5, height: 1.4, twist: 6 },
  {
    name: 'Orbital Ring', group: 'Orbital', summary: 'Four thick fans on a ring', points: breeze, bodyStyle: 'orbital',
    bladeCount: 4, height: 1.2, twist: 24, openness: 0.58,
    fanPoints: [
      { t: 0.06, width: -0.08, hx: 0.05, hy: 0.1 },
      { t: 0.38, width: 0.28, hx: 0, hy: 0.12 },
      { t: 0.7, width: 0.1, hx: -0.04, hy: 0.08 },
      { t: 0.94, width: -0.16, hx: -0.02, hy: 0.04 },
    ],
  },
  {
    name: 'Cage Lantern', group: 'Orbital', summary: 'Taller cage with a narrow waist', points: lotus, bodyStyle: 'orbital',
    bladeCount: 6, height: 1.45, twist: 36, openness: 0.7,
    fanPoints: [
      { t: 0.04, width: 0.18, hx: 0, hy: 0.08 },
      { t: 0.46, width: -0.22, hx: 0.06, hy: 0.1 },
      { t: 0.88, width: 0.14, hx: 0, hy: 0.06 },
    ],
  },
  {
    name: 'Glass Sail', group: 'Glass', summary: 'Four iridescent vanes', points: zephyr, bodyStyle: 'glass',
    bladeCount: 4, height: 1.28, twist: 10, openness: 0.32,
    fanPoints: [
      { t: 0.08, width: 0.02, hx: 0.08, hy: 0.12 },
      { t: 0.42, width: 0.34, hx: 0, hy: 0.1 },
      { t: 0.78, width: 0.16, hx: -0.06, hy: 0.08 },
    ],
  },
  {
    name: 'Prism Rotor', group: 'Glass', summary: 'Six narrow glass plates', points: typhoon, bodyStyle: 'glass',
    bladeCount: 6, height: 1.35, twist: 16, openness: 0.48,
    fanPoints: [
      { t: 0.1, width: -0.2, hx: 0.1, hy: 0.1 },
      { t: 0.5, width: 0.05, hx: 0, hy: 0.14 },
      { t: 0.9, width: 0.22, hx: -0.08, hy: 0.06 },
    ],
  },
]
