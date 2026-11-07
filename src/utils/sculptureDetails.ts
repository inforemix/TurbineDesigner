import { CatmullRomCurve3, Mesh, MeshPhysicalMaterial, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type DetailKind = 'ribs' | 'lattice' | 'lights'

export const DETAIL_FINISHES = {
  limestone: { label: 'Matte stone', roughness: 0.9, metalness: 0, iridescence: 0 },
  ceramic: { label: 'Glazed ceramic', roughness: 0.25, metalness: 0, iridescence: 0, clearcoat: 0.85 },
  metal: { label: 'Satin metal', roughness: 0.38, metalness: 0.8, iridescence: 0 },
  iridescent: { label: 'Iridescent metal', roughness: 0.24, metalness: 0.65, iridescence: 1 },
} as const

export type DetailFinish = keyof typeof DETAIL_FINISHES

export const DETAIL_COLORS: Record<DetailKind, string> = {
  ribs: '#81bcc5',
  lattice: '#d6c9b5',
  lights: '#ffd59d',
}

export interface DetailLayer {
  id: string
  kind: DetailKind
  repeats: number
  irregularity: number
  radius: number
  sweep: number
  seed: number
  profile?: number[]
  profileDepth?: number
  ripple?: number
  frequency?: number
  thickness?: number
  rotation?: number
  color?: string
  finish?: DetailFinish
}

export const PROFILE_SAMPLES = 33

export const DETAIL_LABELS: Record<DetailKind, string> = {
  ribs: 'Sculpted ribs',
  lattice: 'Open lattice',
  lights: 'Light ribbons',
}

export function createDetailMesh(layer: DetailLayer, height: number) {
  const { kind, repeats, irregularity, radius, sweep, seed } = layer
  const { profile, profileDepth = 0.65, ripple = 0, frequency = 3, thickness = 1, rotation = 0 } = layer
  const tubes: TubeGeometry[] = []
  const strands = kind === 'lattice' ? [1, -1] : [1]

  for (let index = 0; index < repeats; index++) {
    const phase = index / repeats * Math.PI * 2 + rotation * Math.PI / 180
    const variation = Math.sin(index * 8.173 + seed * 2.399)
    const offset = Math.cos(index * 4.719 + seed * 3.117)
    for (const direction of strands) {
      const points = Array.from({ length: PROFILE_SAMPLES }, (_, step) => {
        const t = step / (PROFILE_SAMPLES - 1)
        const envelope = Math.sin(Math.PI * t)
        const warp = envelope * irregularity
        const angle = phase + direction * sweep * Math.PI / 180 * (t - 0.5)
          + warp * (variation * 0.5 + Math.sin(t * Math.PI * 4 + offset) * 0.28)
        const drawnOffset = (profile?.[step] ?? 0) * profileDepth
        const wave = ripple * envelope * Math.sin(t * Math.PI * 2 * frequency)
        const r = radius * Math.max(0.1, 0.36 + 0.64 * envelope + warp * offset * 0.25 + drawnOffset + wave)
        return new Vector3(r * Math.cos(angle), height * (0.25 + 0.8 * t), r * Math.sin(angle))
      })
      const tubeRadius = kind === 'ribs' ? 0.023 : kind === 'lattice' ? 0.012 : 0.009
      tubes.push(new TubeGeometry(new CatmullRomCurve3(points), profile?.length || ripple ? 96 : 48, tubeRadius * thickness, 8))
    }
  }

  const geometry = mergeGeometries(tubes)
  tubes.forEach(tube => tube.dispose())
  const finish = layer.finish ? DETAIL_FINISHES[layer.finish] : undefined
  const material = new MeshPhysicalMaterial({
    color: layer.color ?? DETAIL_COLORS[kind],
    roughness: finish?.roughness ?? (kind === 'lattice' ? 0.65 : 0.28),
    metalness: finish?.metalness ?? (kind === 'ribs' ? 0.65 : 0.1),
    iridescence: finish?.iridescence ?? (kind === 'ribs' ? 0.85 : 0),
    clearcoat: finish && 'clearcoat' in finish ? finish.clearcoat : 0,
    emissive: kind === 'lights' ? (layer.color ?? '#ff9d45') : '#000000',
    emissiveIntensity: kind === 'lights' ? 2 : 0,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = DETAIL_LABELS[kind]
  return mesh
}
