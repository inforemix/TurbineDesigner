import * as THREE from 'three'
import { MATERIAL_PRESETS } from '../stores/turbineStore'

export type BaseStyle = 'orbital' | 'glass'

function applyOilSlick(material: THREE.MeshPhysicalMaterial, strength: number) {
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

function finish(style: BaseStyle) {
  const preset = MATERIAL_PRESETS[style]
  const material = new THREE.MeshPhysicalMaterial({
    color: preset.color,
    metalness: preset.metalness,
    roughness: preset.roughness,
    opacity: preset.opacity,
    transparent: preset.transparent,
    clearcoat: preset.clearcoat ?? 0,
    clearcoatRoughness: 0.15,
    iridescence: preset.iridescence ?? 0,
    iridescenceIOR: 1.8,
    iridescenceThicknessRange: [120, 480],
    side: THREE.DoubleSide,
  })
  if (style === 'orbital') applyOilSlick(material, preset.iridescence ?? 1)
  return material
}

/** Orbital or Glass plinth under the drawn rotor. The silhouette stays the Draw curve. */
export function createBaseSupport(style: BaseStyle, y: number): THREE.Group {
  const group = new THREE.Group()
  group.name = style === 'orbital' ? 'OrbitalBase' : 'GlassBase'
  const material = finish(style)

  if (style === 'orbital') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.05, 56), material)
    disc.name = 'Disc'
    disc.position.y = y
    disc.receiveShadow = true
    disc.castShadow = true
    group.add(disc)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.1, 16), material)
    neck.name = 'Neck'
    neck.position.y = y + 0.07
    neck.castShadow = true
    group.add(neck)
    return group
  }

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.038, 64), material)
  disc.name = 'Disc'
  disc.position.y = y
  disc.receiveShadow = true
  disc.castShadow = true
  group.add(disc)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.014, 10, 64), material)
  halo.name = 'DiscHalo'
  halo.rotation.x = Math.PI / 2
  halo.position.y = y + 0.028
  group.add(halo)
  return group
}

export function disposeBase(group: THREE.Group) {
  const materials = new Set<THREE.Material>()
  group.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    const list = Array.isArray(object.material) ? object.material : [object.material]
    list.forEach(material => materials.add(material))
  })
  materials.forEach(material => material.dispose())
}
