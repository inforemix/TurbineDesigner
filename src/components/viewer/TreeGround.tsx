import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { createGrassTile } from 'threejs-tree-gen'
import { useTurbineStore } from '../../stores/turbineStore'

const TILE = 8
const OFFSETS: [number, number][] = [
  [-TILE / 2, -TILE / 2],
  [TILE / 2, -TILE / 2],
  [-TILE / 2, TILE / 2],
  [TILE / 2, TILE / 2],
]

export default function TreeGround() {
  const grassPreset = useTurbineStore(state => state.environmentConfig.grassPreset)
  const seed = useTurbineStore(state => state.environmentConfig.treeSeed)
  const windSpeed = useTurbineStore(state => state.windSpeed)
  const elapsed = useRef(0)

  const field = useMemo(() => {
    const group = new Group()
    group.name = 'TreeGround'
    OFFSETS.forEach(([x, z], index) => {
      const tile = createGrassTile({
        preset: grassPreset,
        seed: (seed + index * 97) % 1_000_000,
        size: TILE,
        quality: 'balanced',
        wind: 0.45,
      }, 128)
      tile.position.set(x, 0, z)
      group.add(tile)
    })
    return group
  }, [grassPreset, seed])

  useEffect(() => () => {
    field.children.forEach(child => {
      if ('dispose' in child && typeof child.dispose === 'function') child.dispose()
    })
  }, [field])

  useFrame((_, delta) => {
    elapsed.current += delta
    const strength = Math.min(1.4, windSpeed / 8)
    field.children.forEach(child => {
      if ('updateWind' in child && typeof child.updateWind === 'function') {
        child.updateWind(elapsed.current, strength)
      }
    })
  })

  return <primitive object={field} />
}
