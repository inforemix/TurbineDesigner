import { useEffect, useMemo } from 'react'
import { useTurbineStore } from '../../stores/turbineStore'
import { createBaseSupport, disposeBase } from '../../utils/baseSupport'

export default function BaseSupport({ y }: { y: number }) {
  const style = useTurbineStore(state => state.baseStyle)
  const group = useMemo(() => createBaseSupport(style, y), [style, y])

  useEffect(() => () => disposeBase(group), [group])

  return <primitive object={group} />
}
