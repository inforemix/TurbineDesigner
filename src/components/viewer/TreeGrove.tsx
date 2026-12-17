import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { ThreeJSTreeGen } from 'threejs-tree-gen'
import { useTurbineStore, type TreeSpecies } from '../../stores/turbineStore'

const SPECIES: Record<TreeSpecies, string[]> = {
  oak: ['English Oak'],
  pine: ['Scots Pine'],
  mixed: ['English Oak', 'Scots Pine', 'Silver Birch'],
}

export default function TreeGrove() {
  const treeCount = useTurbineStore(state => state.environmentConfig.treeCount)
  const treeSeed = useTurbineStore(state => state.environmentConfig.treeSeed)
  const treeSpecies = useTurbineStore(state => state.environmentConfig.treeSpecies)
  const windSpeed = useTurbineStore(state => state.windSpeed)
  const elapsed = useRef(0)

  const grove = useMemo(() => {
    const group = new Group()
    group.name = 'TreeGrove'
    const random = mulberry32(treeSeed)
    const names = SPECIES[treeSpecies]
    for (let index = 0; index < treeCount; index++) {
      const species = names[Math.floor(random() * names.length)] ?? names[0]
      const tree = new ThreeJSTreeGen({
        species,
        seed: Math.floor(random() * 1_000_000),
        height: 2.4 + random() * 1.4,
        detail: 'balanced',
      })
      const angle = Math.PI + (index - (treeCount - 1) / 2) * 0.72 + (random() - 0.5) * 0.18
      const distance = 3.2 + random() * 0.45
      tree.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance)
      tree.rotation.y = random() * Math.PI * 2
      group.add(tree)
    }
    return group
  }, [treeCount, treeSeed, treeSpecies])

  useEffect(() => () => {
    grove.traverse(object => {
      if (object instanceof ThreeJSTreeGen) object.dispose()
    })
  }, [grove])

  useFrame((_, delta) => {
    elapsed.current += delta
    const strength = Math.min(1, windSpeed / 12)
    grove.traverse(object => {
      if (object instanceof ThreeJSTreeGen) object.updateWind(elapsed.current, strength)
    })
  })

  if (treeCount <= 0) return null
  return <primitive object={grove} />
}

function mulberry32(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value + 0x6D2B79F5) | 0
    let mix = Math.imul(value ^ (value >>> 15), 1 | value)
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix
    return ((mix ^ (mix >>> 14)) >>> 0) / 4294967296
  }
}
