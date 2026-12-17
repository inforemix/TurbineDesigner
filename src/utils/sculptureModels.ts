import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'

export type SculptureFamily = 'orbital-cage' | 'glass-vanes'
export type PartRole = 'shell' | 'ribbons' | 'core' | 'base'
export type StudioFinish = 'limestone' | 'ceramic' | 'metal' | 'iridescent' | 'glass'

export interface SculpturePalette {
  shell: string
  ribbons: string
  core: string
  base: string
}

export interface SculptureModel {
  family: SculptureFamily
  radius: number
  height: number
  count: number
  openness: number
  twist: number
  palette: SculpturePalette
  partFinishes: Record<PartRole, StudioFinish>
  /** Fan outline from base to tip, each sample in -1…1. Empty leaves the preset shape. */
  profile?: number[]
}

export interface SculptureParts {
  rotor: Group
  base: Group
}

export const FAMILY_LABELS: Record<SculptureFamily, string> = {
  'orbital-cage': 'Orbital cage',
  'glass-vanes': 'Glass vanes',
}

export const PART_LABELS: Record<SculptureFamily, Record<PartRole, string>> = {
  'orbital-cage': { shell: 'Fans', ribbons: 'Equator', core: 'Core', base: 'Disc' },
  'glass-vanes': { shell: 'Vanes', ribbons: 'Accents', core: 'Shaft', base: 'Disc' },
}

export const STUDIO_FINISHES: Record<StudioFinish, {
  label: string
  roughness: number
  metalness: number
  iridescence: number
  opacity: number
  clearcoat: number
}> = {
  limestone: { label: 'Matte stone', roughness: 0.92, metalness: 0.02, iridescence: 0, opacity: 1, clearcoat: 0.04 },
  ceramic: { label: 'Glazed ceramic', roughness: 0.22, metalness: 0.06, iridescence: 0.15, opacity: 1, clearcoat: 0.85 },
  metal: { label: 'Satin metal', roughness: 0.34, metalness: 0.84, iridescence: 0.05, opacity: 1, clearcoat: 0.25 },
  iridescent: { label: 'Iridescent metal', roughness: 0.16, metalness: 0.78, iridescence: 1, opacity: 1, clearcoat: 0.55 },
  glass: { label: 'Frosted glass', roughness: 0.12, metalness: 0.08, iridescence: 0.95, opacity: 0.62, clearcoat: 1 },
}

export const SCULPTURE_STARTERS: Record<SculptureFamily, SculptureModel> = {
  'orbital-cage': {
    family: 'orbital-cage',
    radius: 0.58,
    height: 1.18,
    count: 4,
    openness: 0.62,
    twist: 28,
    palette: { shell: '#e4eaf2', ribbons: '#f4f1ea', core: '#f6d48a', base: '#c6a15a' },
    partFinishes: { shell: 'iridescent', ribbons: 'metal', core: 'ceramic', base: 'metal' },
  },
  'glass-vanes': {
    family: 'glass-vanes',
    radius: 0.5,
    height: 1.28,
    count: 4,
    openness: 0.34,
    twist: 10,
    palette: { shell: '#f4fbff', ribbons: '#ffffff', core: '#d5dde6', base: '#c5ced6' },
    partFinishes: { shell: 'glass', ribbons: 'iridescent', core: 'metal', base: 'metal' },
  },
}

export function cloneSculpture(model: SculptureModel): SculptureModel {
  return {
    ...model,
    palette: { ...model.palette },
    partFinishes: { ...model.partFinishes },
    profile: model.profile ? [...model.profile] : undefined,
  }
}

export function sanitizeSculpture(model: SculptureModel): SculptureModel {
  const family: SculptureFamily = (model.family as string) === 'orbital-cage' ? 'orbital-cage' : 'glass-vanes'
  const profile = model.profile?.filter(value => Number.isFinite(value)).map(value => clamp(value, -1, 1))
  return {
    ...model,
    family,
    radius: clamp(model.radius, 0.28, 0.85),
    height: clamp(model.height, 0.8, 1.8),
    count: clamp(Math.round(model.count), 2, 8),
    openness: clamp(model.openness, 0.05, 0.9),
    twist: clamp(model.twist, -270, 270),
    palette: { ...model.palette },
    partFinishes: { ...model.partFinishes },
    profile: profile?.length ? profile : undefined,
  }
}

export interface FanPoint {
  t: number
  width: number
  hx: number
  hy: number
}

export const DEFAULT_FAN_POINTS: FanPoint[] = [
  { t: 0.05, width: -0.05, hx: 0.04, hy: 0.08 },
  { t: 0.32, width: 0.22, hx: 0.02, hy: 0.1 },
  { t: 0.58, width: 0.08, hx: -0.02, hy: 0.08 },
  { t: 0.9, width: -0.12, hx: -0.04, hy: 0.06 },
]

export function fanPointsFromSamples(samples: number[]): FanPoint[] {
  if (samples.length < 2) return DEFAULT_FAN_POINTS.map(point => ({ ...point }))
  const indexes = [0, 0.25, 0.5, 0.75, 1].map(fraction => Math.round(fraction * (samples.length - 1)))
  return indexes.map(index => ({
    t: index / (samples.length - 1),
    width: clamp(samples[index] ?? 0, -1, 1),
    hx: 0,
    hy: 0,
  }))
}

/** Width offset (-1…1) of a fan outline at height t. */
export function sampleFanWidth(points: FanPoint[], t: number): number {
  if (!points.length) return 0
  const sorted = [...points].sort((a, b) => a.t - b.t)
  if (t <= sorted[0].t) return sorted[0].width
  if (t >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].width
  const samples: { t: number; width: number }[] = []
  for (let index = 0; index < sorted.length - 1; index++) {
    const start = sorted[index]
    const end = sorted[index + 1]
    const p0 = { x: start.width, y: start.t }
    const p3 = { x: end.width, y: end.t }
    const out = start.hx === 0 && start.hy === 0
      ? { x: (end.width - start.width) / 3, y: (end.t - start.t) / 3 }
      : { x: start.hx, y: start.hy }
    const inn = end.hx === 0 && end.hy === 0
      ? { x: (end.width - start.width) / 3, y: (end.t - start.t) / 3 }
      : { x: end.hx, y: end.hy }
    const p1 = { x: p0.x + out.x, y: p0.y + out.y }
    const p2 = { x: p3.x - inn.x, y: p3.y - inn.y }
    for (let step = 0; step <= 16; step++) {
      const u = step / 16
      const point = cubic(p0, p1, p2, p3, u)
      samples.push({ t: point.y, width: point.x })
    }
  }
  samples.sort((a, b) => a.t - b.t)
  let lower = samples[0]
  for (const sample of samples) {
    if (sample.t <= t) lower = sample
    else return lower.width + (sample.width - lower.width) * ((t - lower.t) / Math.max(0.0001, sample.t - lower.t))
  }
  return lower.width
}

function cubic(p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }, p3: { x: number; y: number }, u: number) {
  const k = 1 - u
  return {
    x: k ** 3 * p0.x + 3 * k ** 2 * u * p1.x + 3 * k * u ** 2 * p2.x + u ** 3 * p3.x,
    y: k ** 3 * p0.y + 3 * k ** 2 * u * p1.y + 3 * k * u ** 2 * p2.y + u ** 3 * p3.y,
  }
}
export interface FanFields {
  bodyStyle: 'classic' | 'orbital' | 'glass'
  bladeCount: number
  height: number
  twist: number
  thickness: number
  fanProfile?: FanPoint[]
  fanOpenness?: number
  fanPalette?: SculpturePalette
  materialColor?: string
}

/** Build the orbital or glass fan from the shared turbine sliders. Classic has no fan. */
export function fanFromFields(fields: FanFields): SculptureModel | null {
  if (fields.bodyStyle === 'classic') return null
  const family: SculptureFamily = fields.bodyStyle === 'orbital' ? 'orbital-cage' : 'glass-vanes'
  const starter = SCULPTURE_STARTERS[family]
  const radius = clamp(0.32 + fields.thickness * 1.1, 0.28, 0.85)
  return sanitizeSculpture({
    ...cloneSculpture(starter),
    height: fields.height,
    count: fields.bladeCount,
    twist: fields.twist,
    radius,
    openness: fields.fanOpenness ?? starter.openness,
    profile: fields.fanProfile?.length
      ? Array.from({ length: 33 }, (_, index) => sampleFanWidth(fields.fanProfile!, index / 32))
      : undefined,
    palette: {
      ...(fields.fanPalette ?? starter.palette),
      shell: fields.fanPalette?.shell ?? fields.materialColor ?? starter.palette.shell,
    },
  })
}

export function buildSculpture(model: SculptureModel): SculptureParts {
  const spec = sanitizeSculpture(model)
  if (spec.family === 'orbital-cage') return buildOrbitalCage(spec)
  return buildGlassVanes(spec)
}

export function disposeSculpture(parts: SculptureParts) {
  const materials = new Set<MeshPhysicalMaterial>()
  for (const group of [parts.rotor, parts.base]) {
    group.traverse(obj => {
      if (obj instanceof Mesh) {
        obj.geometry.dispose()
        const list = Array.isArray(obj.material) ? obj.material : [obj.material]
        list.forEach(material => {
          if (material instanceof MeshPhysicalMaterial) materials.add(material)
        })
      }
    })
  }
  materials.forEach(material => material.dispose())
}

function buildOrbitalCage(model: SculptureModel): SculptureParts {
  const { radius, height, count, openness, twist, palette, partFinishes, profile } = model
  const rotor = new Group()
  const base = new Group()
  rotor.name = 'OrbitalCage'
  const fanMat = finishMaterial(partFinishes.shell, palette.shell)
  const ringMat = finishMaterial(partFinishes.ribbons, palette.ribbons)
  const coreMat = finishMaterial(partFinishes.core, palette.core, 1.15)
  const baseMat = finishMaterial(partFinishes.base, palette.base)
  const plateHeight = height * 0.68
  const chord = radius * (0.82 - openness * 0.28)
  const radial = radius * 0.5
  const foot = height * 0.18
  const shaftRadius = Math.max(0.03, radius * 0.07)
  const cy = foot + plateHeight * 0.5

  const shaft = new Mesh(new CylinderGeometry(shaftRadius, shaftRadius * 1.15, plateHeight, 20), coreMat)
  shaft.name = 'Shaft'
  shaft.position.y = cy
  shaft.castShadow = true
  rotor.add(shaft)

  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2 + (twist * Math.PI) / 180 * 0.15
    const fan = new Mesh(vaneGeometry(plateHeight, chord, radius * 0.16, profile, 0.085), fanMat)
    fan.name = `Fan_${index}`
    fan.position.set(Math.cos(angle) * radial, foot, Math.sin(angle) * radial)
    fan.rotation.y = -angle
    fan.castShadow = true
    rotor.add(fan)

    for (const fraction of [0.22, 0.55, 0.82]) {
      const y = foot + plateHeight * fraction
      const outer = new Vector3(Math.cos(angle) * radial * 0.9, y, Math.sin(angle) * radial * 0.9)
      const inner = new Vector3(Math.cos(angle) * shaftRadius, y, Math.sin(angle) * shaftRadius)
      const strut = strutBetween(inner, outer, shaftRadius * 0.32, ringMat)
      strut.name = `Strut_${index}`
      rotor.add(strut)
    }
  }

  const equator = new Mesh(new TorusGeometry(radius * 0.92, radius * 0.04, 12, 64), ringMat)
  equator.name = 'Equator'
  equator.rotation.x = Math.PI / 2
  equator.position.y = cy
  equator.castShadow = true
  rotor.add(equator)

  addLatticeCore(rotor, radius * 0.28, height * 0.72, height * 0.14, Math.max(0.006, radius * 0.012), coreMat, 0.9)
  const hub = new Mesh(new SphereGeometry(radius * 0.055, 20, 16), ringMat)
  hub.name = 'Hub'
  hub.position.y = cy
  rotor.add(hub)
  const waist = new Mesh(new TorusGeometry(radius * 0.3, radius * 0.012, 8, 32), coreMat)
  waist.name = 'WaistRing'
  waist.rotation.x = Math.PI / 2
  waist.position.y = cy
  rotor.add(waist)

  const disc = new Mesh(new CylinderGeometry(radius * 1.15, radius * 1.22, 0.045, 56), baseMat)
  disc.name = 'Disc'
  disc.position.y = 0.028
  disc.receiveShadow = true
  base.add(disc)
  const neck = new Mesh(new CylinderGeometry(radius * 0.08, radius * 0.1, 0.08, 16), baseMat)
  neck.position.y = 0.07
  base.add(neck)
  return { rotor, base }
}

function buildGlassVanes(model: SculptureModel): SculptureParts {
  const { radius, height, count, openness, twist, palette, partFinishes, profile } = model
  const rotor = new Group()
  const base = new Group()
  rotor.name = 'GlassVanes'
  const vaneMat = finishMaterial(partFinishes.shell, palette.shell)
  const accentMat = finishMaterial(partFinishes.ribbons, palette.ribbons)
  const shaftMat = finishMaterial(partFinishes.core, palette.core, 0.15)
  const baseMat = finishMaterial(partFinishes.base, palette.base)
  const plateHeight = height * 0.78
  const chord = radius * (0.9 - openness * 0.38)
  const radial = radius * 0.62
  const foot = height * 0.1
  const shaftRadius = Math.max(0.02, radius * 0.055)

  const shaft = new Mesh(new CylinderGeometry(shaftRadius, shaftRadius * 1.08, plateHeight, 20), shaftMat)
  shaft.name = 'Shaft'
  shaft.position.y = foot + plateHeight / 2
  shaft.castShadow = true
  rotor.add(shaft)

  const cap = new Mesh(new SphereGeometry(shaftRadius * 1.35, 16, 12), accentMat)
  cap.position.y = foot + plateHeight
  rotor.add(cap)

  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2
    const vane = new Mesh(vaneGeometry(plateHeight, chord, radius * 0.08, profile), vaneMat)
    vane.name = `Vane_${index}`
    vane.position.set(Math.cos(angle) * radial, foot, Math.sin(angle) * radial)
    vane.rotation.y = -angle + (twist * Math.PI) / 180 * 0.08
    vane.castShadow = true
    rotor.add(vane)

    for (const fraction of [0.18, 0.52, 0.84]) {
      const y = foot + plateHeight * fraction
      const outer = new Vector3(Math.cos(angle) * radial * 0.92, y, Math.sin(angle) * radial * 0.92)
      const inner = new Vector3(Math.cos(angle) * shaftRadius, y, Math.sin(angle) * shaftRadius)
      const strut = strutBetween(inner, outer, shaftRadius * 0.28, shaftMat)
      strut.name = `Strut_${index}`
      rotor.add(strut)
      const hub = new Mesh(new SphereGeometry(shaftRadius * 0.55, 10, 8), accentMat)
      hub.position.copy(outer)
      rotor.add(hub)
    }
  }

  const discRadius = radius * 1.35
  const disc = new Mesh(new CylinderGeometry(discRadius, discRadius, 0.04, 64), baseMat)
  disc.name = 'Disc'
  disc.position.y = 0.02
  disc.receiveShadow = true
  base.add(disc)
  const halo = new Mesh(new TorusGeometry(discRadius * 0.72, radius * 0.012, 8, 64), accentMat)
  halo.name = 'DiscHalo'
  halo.rotation.x = Math.PI / 2
  halo.position.y = 0.045
  base.add(halo)
  return { rotor, base }
}

function addLatticeCore(
  group: Group,
  radius: number,
  height: number,
  y0: number,
  tubeRadius: number,
  material: MeshPhysicalMaterial,
  pinch: number,
) {
  const strands = 8
  for (let index = 0; index < strands; index++) {
    const phase = (index / strands) * Math.PI * 2
    const points: Vector3[] = []
    for (let step = 0; step <= 18; step++) {
      const t = step / 18
      const envelope = 0.55 + 0.45 * Math.sin(Math.PI * t)
      const waist = 1 - pinch * Math.sin(Math.PI * t)
      const r = radius * envelope * (0.72 + 0.28 * waist)
      const angle = phase + t * 0.8
      points.push(new Vector3(Math.cos(angle) * r, y0 + t * height, Math.sin(angle) * r))
    }
    const mesh = new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 48, tubeRadius, 5, false), material)
    mesh.name = 'CoreStrand'
    mesh.castShadow = true
    group.add(mesh)
  }
  for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) {
    const envelope = 0.55 + 0.45 * Math.sin(Math.PI * t)
    const r = radius * envelope * (1 - pinch * Math.sin(Math.PI * t) * 0.25)
    const points: Vector3[] = []
    for (let step = 0; step < 20; step++) {
      const angle = (step / 20) * Math.PI * 2
      points.push(new Vector3(Math.cos(angle) * r, y0 + t * height, Math.sin(angle) * r))
    }
    const curve = new CatmullRomCurve3(points, true)
    const ring = new Mesh(new TubeGeometry(curve, 40, tubeRadius * 0.85, 5, true), material)
    ring.name = 'CoreRing'
    group.add(ring)
  }
}


function vaneGeometry(height: number, chord: number, bow: number, profile?: number[], thickness = 0.045) {
  const rows = 22
  const cols = 10
  const thick = Math.max(0.012, chord * thickness)
  const positions: number[] = []
  const indices: number[] = []
  const push = (x: number, y: number, z: number) => {
    positions.push(x, y, z)
    return positions.length / 3 - 1
  }
  const widthAt = (t: number) => {
    const belly = Math.sin(Math.PI * Math.min(1, t * 0.9)) ** 0.72
    const foot = Math.sin(Math.min(1, t) * Math.PI)
    const drawn = profile?.length
      ? profile[Math.min(profile.length - 1, Math.round(t * (profile.length - 1)))] ?? 0
      : 0
    return Math.max(chord * 0.12, chord * (0.22 + 0.78 * Math.max(belly, foot * 0.55)) * (1 + drawn * 0.55))
  }
  const grid: number[][] = [[], []]
  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? -1 : 1
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        const t = y / rows
        const u = x / cols
        const arch = Math.sin(Math.PI * u) * Math.sin(Math.PI * t) * bow
        const grain = Math.sin(u * Math.PI * 8) * Math.sin(t * Math.PI * 5) * thick * 0.35
        grid[side].push(push((u - 0.5) * widthAt(t), t * height, sign * thick + arch + grain))
      }
    }
  }
  const at = (side: number, y: number, x: number) => grid[side][y * (cols + 1) + x]
  for (let side = 0; side < 2; side++) {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const a = at(side, y, x)
        const b = at(side, y, x + 1)
        const c = at(side, y + 1, x + 1)
        const d = at(side, y + 1, x)
        if (side === 0) indices.push(a, d, b, b, d, c)
        else indices.push(a, b, d, b, c, d)
      }
    }
  }
  const stitch = (edge: [number, number, number, number][]) => {
    edge.forEach(([a, b, c, d]) => indices.push(a, b, c, a, c, d))
  }
  const left: [number, number, number, number][] = []
  const right: [number, number, number, number][] = []
  for (let y = 0; y < rows; y++) {
    left.push([at(0, y, 0), at(0, y + 1, 0), at(1, y + 1, 0), at(1, y, 0)])
    right.push([at(0, y, cols), at(1, y, cols), at(1, y + 1, cols), at(0, y + 1, cols)])
  }
  stitch(left)
  stitch(right)
  const bottom: [number, number, number, number][] = []
  const top: [number, number, number, number][] = []
  for (let x = 0; x < cols; x++) {
    bottom.push([at(0, 0, x), at(1, 0, x), at(1, 0, x + 1), at(0, 0, x + 1)])
    top.push([at(0, rows, x), at(0, rows, x + 1), at(1, rows, x + 1), at(1, rows, x)])
  }
  stitch(bottom)
  stitch(top)
  return geometryFrom(positions, indices)
}


function strutBetween(a: Vector3, b: Vector3, radius: number, material: MeshPhysicalMaterial) {
  const dir = new Vector3().subVectors(b, a)
  const length = Math.max(0.001, dir.length())
  const mesh = new Mesh(new CylinderGeometry(radius, radius, length, 6), material)
  mesh.position.copy(a).add(b).multiplyScalar(0.5)
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize())
  return mesh
}

function geometryFrom(positions: number[], indices: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function finishMaterial(finish: StudioFinish, color: string, glow = 0) {
  const spec = STUDIO_FINISHES[finish]
  const material = new MeshPhysicalMaterial({
    color,
    roughness: spec.roughness,
    metalness: spec.metalness,
    iridescence: spec.iridescence,
    iridescenceIOR: 1.8,
    iridescenceThicknessRange: [120, 480],
    clearcoat: spec.clearcoat,
    clearcoatRoughness: 0.18,
    transparent: spec.opacity < 1,
    opacity: spec.opacity,
    emissive: glow > 0 ? color : '#000000',
    emissiveIntensity: glow,
    side: DoubleSide,
  })
  if (spec.iridescence > 0.4) applyOilSlick(material, spec.iridescence)
  return material
}

function applyOilSlick(material: MeshPhysicalMaterial, strength: number) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
        float iridFresnel = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 1.35);
        float iridBand = iridFresnel * 1.4 + vViewPosition.y * 0.22;
        vec3 iridTint = 0.5 + 0.5 * cos(6.28318 * (iridBand + vec3(0.0, 0.33, 0.67)));
        outgoingLight = mix(outgoingLight, outgoingLight * iridTint + iridTint * 0.55, ${Math.min(0.82, 0.35 + strength * 0.45).toFixed(3)});
        #include <opaque_fragment>
      `,
    )
  }
  material.customProgramCacheKey = () => `oilslick-${strength.toFixed(2)}`
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
