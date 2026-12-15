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

export type SculptureFamily = 'porous-helix' | 'orbital-cage' | 'glass-vanes'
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
}

export interface SculptureParts {
  rotor: Group
  base: Group
}

export const FAMILY_LABELS: Record<SculptureFamily, string> = {
  'porous-helix': 'Porous helix',
  'orbital-cage': 'Orbital cage',
  'glass-vanes': 'Glass vanes',
}

export const PART_LABELS: Record<SculptureFamily, Record<PartRole, string>> = {
  'porous-helix': { shell: 'Shell', ribbons: 'Ribbons', core: 'Core', base: 'Plinth' },
  'orbital-cage': { shell: 'Bands', ribbons: 'Equator', core: 'Core', base: 'Disc' },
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
  'porous-helix': {
    family: 'porous-helix',
    radius: 0.48,
    height: 1.42,
    count: 3,
    openness: 0.58,
    twist: 210,
    palette: { shell: '#e4dfd6', ribbons: '#d5dee8', core: '#f0b15a', base: '#cfc6b8' },
    partFinishes: { shell: 'limestone', ribbons: 'iridescent', core: 'metal', base: 'limestone' },
  },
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
  }
}

export function sanitizeSculpture(model: SculptureModel): SculptureModel {
  return {
    ...model,
    radius: clamp(model.radius, 0.28, 0.85),
    height: clamp(model.height, 0.8, 1.8),
    count: clamp(Math.round(model.count), 2, 8),
    openness: clamp(model.openness, 0.05, 0.9),
    twist: clamp(model.twist, -270, 270),
    palette: { ...model.palette },
    partFinishes: { ...model.partFinishes },
  }
}

export function buildSculpture(model: SculptureModel): SculptureParts {
  const spec = sanitizeSculpture(model)
  if (spec.family === 'orbital-cage') return buildOrbitalCage(spec)
  if (spec.family === 'glass-vanes') return buildGlassVanes(spec)
  return buildPorousHelix(spec)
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

function buildPorousHelix(model: SculptureModel): SculptureParts {
  const { radius, height, count, openness, twist, palette, partFinishes } = model
  const rotor = new Group()
  const base = new Group()
  rotor.name = 'PorousHelix'
  const shellMat = finishMaterial(partFinishes.shell, palette.shell)
  const ribbonMat = finishMaterial(partFinishes.ribbons, palette.ribbons)
  const coreMat = finishMaterial(partFinishes.core, palette.core, 2.2)
  const baseMat = finishMaterial(partFinishes.base, palette.base)

  const shell = new Mesh(porousShellGeometry(radius, height, openness), shellMat)
  shell.name = 'Shell'
  shell.castShadow = true
  rotor.add(shell)

  const lip = (t: number, name: string) => {
    const ring = new Mesh(new TorusGeometry(vaseRadius(t, radius), radius * 0.028, 8, 48), shellMat)
    ring.name = name
    ring.rotation.x = Math.PI / 2
    ring.position.y = t * height
    ring.castShadow = true
    return ring
  }
  rotor.add(lip(0.995, 'TopLip'))
  rotor.add(lip(0.02, 'FootLip'))

  const tubeR = Math.max(0.008, radius * 0.018)
  addLatticeCore(rotor, radius * 0.34, height * 0.86, height * 0.07, tubeR * 1.35, coreMat, 0.15)

  const ribbonWidth = radius * (0.11 + (1 - openness) * 0.05)
  const turns = twist / 360
  for (let index = 0; index < count; index++) {
    const phase = (index / count) * Math.PI * 2
    const points: Vector3[] = []
    const steps = 80
    for (let step = 0; step <= steps; step++) {
      const t = 0.04 + 0.92 * (step / steps)
      const angle = phase + turns * Math.PI * 2 * (t - 0.5)
      const r = vaseRadius(t, radius) * 1.02
      points.push(new Vector3(Math.cos(angle) * r, t * height, Math.sin(angle) * r))
    }
    const ribbon = new Mesh(ribbonGeometry(points, ribbonWidth, 'radial'), ribbonMat)
    ribbon.name = `Ribbon_${index}`
    ribbon.castShadow = true
    rotor.add(ribbon)
  }

  const disc = new Mesh(new CylinderGeometry(radius * 1.28, radius * 1.38, 0.05, 56), baseMat)
  disc.name = 'Plinth'
  disc.position.y = 0.025
  disc.receiveShadow = true
  disc.castShadow = true
  base.add(disc)
  return { rotor, base }
}

function buildOrbitalCage(model: SculptureModel): SculptureParts {
  const { radius, height, count, openness, twist, palette, partFinishes } = model
  const rotor = new Group()
  const base = new Group()
  rotor.name = 'OrbitalCage'
  const bandMat = finishMaterial(partFinishes.shell, palette.shell)
  const ringMat = finishMaterial(partFinishes.ribbons, palette.ribbons)
  const coreMat = finishMaterial(partFinishes.core, palette.core, 1.15)
  const baseMat = finishMaterial(partFinishes.base, palette.base)
  const gap = 0.45 + openness * 1.15
  const bandWidth = radius * (0.16 + (1 - openness) * 0.08)
  const cy = height * 0.5

  for (let index = 0; index < count; index++) {
    const tilt = (index / count) * Math.PI + (twist * Math.PI) / 1800
    const points: Vector3[] = []
    const steps = 56
    for (let step = 0; step <= steps; step++) {
      const u = gap / 2 + (Math.PI * 2 - gap) * (step / steps)
      const ly = Math.cos(u) * height * 0.4
      const lx = Math.sin(u) * radius
      points.push(new Vector3(lx * Math.cos(tilt), cy + ly, lx * Math.sin(tilt)))
    }
    const planeNormal = new Vector3(-Math.sin(tilt), 0, Math.cos(tilt))
    const band = new Mesh(ribbonGeometry(points, bandWidth, planeNormal), bandMat)
    band.name = `Band_${index}`
    band.castShadow = true
    rotor.add(band)
  }

  const equator = new Mesh(new TorusGeometry(radius * 0.96, radius * 0.018, 10, 64), ringMat)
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
  const { radius, height, count, openness, twist, palette, partFinishes } = model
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
    const vane = new Mesh(vaneGeometry(plateHeight, chord, radius * 0.08), vaneMat)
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

function porousShellGeometry(radius: number, height: number, openness: number) {
  const rows = 34
  const cols = 40
  const positions: number[] = []
  const indices: number[] = []
  const push = (x: number, y: number, z: number) => {
    positions.push(x, y, z)
    return positions.length / 3 - 1
  }
  const outer: number[][] = []
  const inner: number[][] = []
  for (let y = 0; y <= rows; y++) {
    const t = y / rows
    const r = vaseRadius(t, radius)
    outer[y] = []
    inner[y] = []
    for (let i = 0; i <= cols; i++) {
      const angle = (i / cols) * Math.PI * 2
      outer[y][i] = push(Math.cos(angle) * r, t * height, Math.sin(angle) * r)
      const ri = r * 0.9
      inner[y][i] = push(Math.cos(angle) * ri, t * height, Math.sin(angle) * ri)
    }
  }
  const solid: boolean[][] = []
  for (let y = 0; y < rows; y++) {
    solid[y] = []
    for (let i = 0; i < cols; i++) {
      const t = (y + 0.5) / rows
      const angle = ((i + 0.5) / cols) * Math.PI * 2
      solid[y][i] = !isPore(t, angle, openness)
    }
  }
  const quad = (a: number, b: number, c: number, d: number) => {
    indices.push(a, b, c, a, c, d)
  }
  for (let y = 0; y < rows; y++) {
    for (let i = 0; i < cols; i++) {
      const i1 = i + 1
      if (!solid[y][i]) {
        const left = solid[y][(i - 1 + cols) % cols]
        const right = solid[y][(i + 1) % cols]
        const below = y === 0 || solid[y - 1][i]
        const above = y === rows - 1 || solid[y + 1][i]
        if (below) quad(outer[y][i], outer[y][i1], inner[y][i1], inner[y][i])
        if (above) quad(outer[y + 1][i1], outer[y + 1][i], inner[y + 1][i], inner[y + 1][i1])
        if (left) quad(outer[y + 1][i], outer[y][i], inner[y][i], inner[y + 1][i])
        if (right) quad(outer[y][i1], outer[y + 1][i1], inner[y + 1][i1], inner[y][i1])
        continue
      }
      quad(outer[y][i], outer[y][i1], outer[y + 1][i1], outer[y + 1][i])
      quad(inner[y][i], inner[y + 1][i], inner[y + 1][i1], inner[y][i1])
    }
  }
  for (let i = 0; i < cols; i++) {
    quad(outer[0][i], inner[0][i], inner[0][i + 1], outer[0][i + 1])
    quad(outer[rows][i + 1], inner[rows][i + 1], inner[rows][i], outer[rows][i])
  }
  return geometryFrom(positions, indices)
}

function vaneGeometry(height: number, chord: number, bow: number) {
  const rows = 22
  const cols = 10
  const thick = Math.max(0.008, chord * 0.035)
  const positions: number[] = []
  const indices: number[] = []
  const push = (x: number, y: number, z: number) => {
    positions.push(x, y, z)
    return positions.length / 3 - 1
  }
  const widthAt = (t: number) => {
    const belly = Math.sin(Math.PI * Math.min(1, t * 0.9)) ** 0.72
    const foot = Math.sin(Math.min(1, t) * Math.PI)
    return chord * (0.22 + 0.78 * Math.max(belly, foot * 0.55))
  }
  const grid: number[][] = [[], []]
  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? -1 : 1
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        const t = y / rows
        const u = x / cols
        const arch = Math.sin(Math.PI * u) * Math.sin(Math.PI * t) * bow
        grid[side].push(push((u - 0.5) * widthAt(t), t * height, sign * thick + arch))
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

function ribbonGeometry(points: Vector3[], width: number, axis: 'radial' | Vector3) {
  const positions: number[] = []
  const tangent = new Vector3()
  const side = new Vector3()
  const radial = new Vector3()
  const previous = new Vector3()
  let hasPrevious = false
  for (let index = 0; index < points.length; index++) {
    const point = points[index]
    const prev = points[Math.max(0, index - 1)]
    const next = points[Math.min(points.length - 1, index + 1)]
    tangent.subVectors(next, prev)
    if (tangent.lengthSq() < 1e-8) tangent.set(0, 1, 0)
    tangent.normalize()
    if (axis === 'radial') {
      radial.set(point.x, 0, point.z)
      if (radial.lengthSq() < 1e-6) radial.set(1, 0, 0)
      side.crossVectors(tangent, radial.normalize())
    } else {
      side.crossVectors(tangent, axis)
    }
    if (side.lengthSq() < 1e-6) side.set(0, 1, 0)
    side.normalize()
    if (hasPrevious && side.dot(previous) < 0) side.negate()
    previous.copy(side)
    hasPrevious = true
    side.multiplyScalar(width)
    positions.push(
      point.x + side.x, point.y + side.y, point.z + side.z,
      point.x - side.x, point.y - side.y, point.z - side.z,
    )
  }
  const indices: number[] = []
  const steps = points.length - 1
  for (let index = 0; index < steps; index++) {
    const a = index * 2
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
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

function vaseRadius(t: number, radius: number) {
  const knots = [0, 0.12, 0.3, 0.48, 0.66, 0.84, 1]
  const radii = [0.72, 1, 0.58, 0.4, 0.96, 0.52, 0.84]
  let index = 0
  while (index < knots.length - 2 && t > knots[index + 1]) index++
  const span = knots[index + 1] - knots[index]
  const u = span > 0 ? (t - knots[index]) / span : 0
  const smooth = u * u * (3 - 2 * u)
  return radius * (radii[index] + (radii[index + 1] - radii[index]) * smooth)
}

function isPore(t: number, angle: number, openness: number) {
  if (t < 0.07 || t > 0.93) return false
  const gy = 11
  const ga = 9
  const iy = Math.floor(t * gy)
  const turns = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  const ia = Math.floor((turns / (Math.PI * 2)) * ga)
  if (hash(iy, ia) > 0.18 + openness * 0.62) return false
  const fy = (t * gy) % 1
  const fa = ((turns / (Math.PI * 2)) * ga) % 1
  const margin = 0.28 - openness * 0.12
  return fy > margin && fy < 1 - margin && fa > margin && fa < 1 - margin
}

function hash(i: number, j: number) {
  const value = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return value - Math.floor(value)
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
