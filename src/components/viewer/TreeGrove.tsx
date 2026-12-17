import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { ThreeJSTreeGen } from 'threejs-tree-gen'
import { useTurbineStore, type TreeSpecies } from '../../stores/turbineStore'

const SPECIES: Record<TreeSpecies, { names: string[], height: [number, number] }> = {
  oak: { names: ['English Oak'], height: [3.2, 4.6] },
  pine: { names: ['Scots Pine'], height: [3.4, 5.2] },
  mixed: { names: ['English Oak', 'Scots Pine', 'Silver Birch'], height: [3.0, 4.8] },
  baobab: { names: ['African Baobab'], height: [4.2, 6.4] },
  redwood: { names: ['Coast Redwood'], height: [6.5, 9.5] },
  jacaranda: { names: ['Jacaranda'], height: [3.6, 5.4] },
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
      const species = names.names[Math.floor(random() * names.names.length)] ?? names.names[0]
      const [short, tall] = names.height
      const tree = new ThreeJSTreeGen({
        species,
        seed: Math.floor(random() * 1_000_000),
        height: short + random() * (tall - short),
        detail: 'balanced',
      })
      const angle = (index / Math.max(treeCount, 1)) * Math.PI * 2 + random() * 0.35
      const distance = 5.2 + random() * 2.4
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
