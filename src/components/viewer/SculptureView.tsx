import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { useTurbineStore } from '../../stores/turbineStore'
import { buildSculpture, disposeSculpture, type SculptureModel } from '../../utils/sculptureModels'

export default function SculptureView({ model, children }: { model: SculptureModel; children?: ReactNode }) {
  const rotorPivot = useRef<Group>(null)
  const built = useMemo(() => buildSculpture(model), [model])
  const mounted = useRef(built)
  const alive = useRef(false)

  useEffect(() => {
    alive.current = true
    mounted.current = built
    const current = built
    return () => {
      alive.current = false
      requestAnimationFrame(() => {
        if (!alive.current || mounted.current !== current) disposeSculpture(current)
      })
    }
  }, [built])

  const isSpinning = useTurbineStore(state => state.isSpinning)
  const windSpeed = useTurbineStore(state => state.windSpeed)
  useFrame((_, delta) => {
    if (!rotorPivot.current || !isSpinning) return
    rotorPivot.current.rotation.y += delta * (0.12 + windSpeed * 0.07)
  })

  return (
    <>
      <group ref={rotorPivot}>
        <primitive object={built.rotor} />
        {children}
      </group>
      <primitive object={built.base} />
      <pointLight
        position={[0, model.height * 0.48, 0]}
        color={model.palette.core}
        intensity={model.family === 'glass-vanes' ? 1.2 : 4}
        distance={model.height * 1.8}
        decay={2}
      />
    </>
  )
}
