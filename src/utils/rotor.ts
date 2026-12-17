import type { Vec2 } from '../stores/turbineStore'

/** Rotor size taken from the drawn side profile, plus drag from the material finish. */
export function rotorFromCurve(points: Vec2[], thickness: number, roughness: number) {
  if (points.length < 2) {
    return { radius: 0.5, chord: Math.max(0.04, thickness * 2 + 0.05), cd0: 0.008 + roughness * 0.022 }
  }
  const maxX = Math.max(...points.map(point => Math.abs(point.x)), 0.15)
  const averageCamber = points.reduce((sum, point) => sum + Math.abs(point.y), 0) / points.length
  return {
    radius: Math.max(0.2, maxX * 0.6),
    chord: Math.max(0.04, thickness * 1.4 + averageCamber * 0.35),
    cd0: 0.008 + roughness * 0.022,
  }
}
