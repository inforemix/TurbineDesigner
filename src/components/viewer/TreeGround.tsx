import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createGrassTile } from 'threejs-tree-gen'
import { useTurbineStore } from '../../stores/turbineStore'

export default function TreeGround() {
  const grassPreset = useTurbineStore(state => state.environmentConfig.grassPreset)
  const seed = useTurbineStore(state => state.environmentConfig.treeSeed)
  const windSpeed = useTurbineStore(state => state.windSpeed)
  const elapsed = useRef(0)

  const tile = useMemo(() => createGrassTile({
    preset: grassPreset,
    seed,
    size: 8,
    quality: 'balanced',
    wind: 0.45,
  }, 256), [grassPreset, seed])

  useEffect(() => () => tile.dispose(), [tile])

  useFrame((_, delta) => {
    elapsed.current += delta
    tile.updateWind(elapsed.current, Math.min(1.4, windSpeed / 8))
  })

  return <primitive object={tile} />
}
