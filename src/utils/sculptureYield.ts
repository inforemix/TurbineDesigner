import { computePowerCurve, solveDMST, type DMSTOutput } from '../physics/dmst'
import {
  STUDIO_FINISHES,
  type SculptureModel,
  type StudioFinish,
} from './sculptureModels'

export interface SculptureAero {
  radius: number
  height: number
  count: number
  chord: number
  cd0: number
  solidityScale: number
}

/** Map a studio sculpture onto the VAWT solver. Color is ignored on purpose. */
export function sculptureAero(model: SculptureModel, shellFinish?: StudioFinish): SculptureAero {
  const finish = shellFinish ?? model.partFinishes.shell
  const roughness = STUDIO_FINISHES[finish].roughness
  const cd0 = 0.008 + roughness * 0.022
  let chord: number
  let solidityScale: number
  if (model.family === 'glass-vanes') {
    chord = model.radius * (0.38 + (1 - model.openness) * 0.28)
    solidityScale = 0.72 + (1 - model.openness) * 0.28
  } else if (model.family === 'porous-helix') {
    chord = model.radius * 0.2 * (1.2 - model.openness * 0.45)
    solidityScale = 0.32 + (1 - model.openness) * 0.55
  } else {
    chord = model.radius * 0.11
    solidityScale = 0.22 + (1 - model.openness) * 0.4
  }
  return {
    radius: model.radius,
    height: model.height,
    count: Math.max(2, Math.round(model.count)),
    chord: Math.max(0.02, chord),
    cd0,
    solidityScale: Math.max(0.05, solidityScale),
  }
}

export function yieldFromSculpture(
  model: SculptureModel,
  windSpeed: number,
  shellFinish?: StudioFinish,
  tsr = 3.5,
): DMSTOutput {
  const aero = sculptureAero(model, shellFinish)
  return solveDMST({
    windSpeed,
    radius: aero.radius,
    height: aero.height,
    numBlades: aero.count,
    chord: aero.chord,
    tsr,
    cd0: aero.cd0,
    solidityScale: aero.solidityScale,
  })
}

export function sculpturePowerCurve(
  model: SculptureModel,
  windSpeed: number,
  shellFinish?: StudioFinish,
) {
  const aero = sculptureAero(model, shellFinish)
  return computePowerCurve({
    windSpeed,
    radius: aero.radius,
    height: aero.height,
    numBlades: aero.count,
    chord: aero.chord,
    cd0: aero.cd0,
    solidityScale: aero.solidityScale,
  }, 7, 24)
}
