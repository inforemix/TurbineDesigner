declare module 'threejs-tree-gen' {
  import { Object3D } from 'three'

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
}
