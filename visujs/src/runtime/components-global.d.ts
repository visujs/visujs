import type { VisuLink, VisuView } from './components/index.js'

declare module 'vue' {
  export interface GlobalComponents {
    VisuLink: typeof VisuLink
    VisuView: typeof VisuView
  }
}
