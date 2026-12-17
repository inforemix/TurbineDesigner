declare module 'threejs-tree-gen' {
  import { Group, Object3D } from 'three'

  export class ThreeJSTreeGen extends Object3D {
    constructor(options: {
      species: string
      seed?: number
      height?: number
      detail?: string
    })
    updateWind(elapsedSeconds: number, strength: number): void
    dispose(): void
  }

  export function createGrassTile(
    input?: {
      preset?: 'meadow' | 'lawn' | 'pasture' | 'tussock' | 'prairie' | 'sedge' | 'woodland' | 'alpine' | 'dirt'
      seed?: number
      size?: number
      quality?: 'mobile' | 'balanced' | 'high'
      wind?: number
    },
    resolution?: number,
  ): Group & {
    updateWind(seconds: number, strength: number): void
    dispose(): void
  }
}
