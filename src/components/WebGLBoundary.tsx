import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode; fallback?: ReactNode }

/**
 * Contains a failed WebGL canvas. Without it, a browser that cannot create a WebGL context
 * (GPU blocklisted, hardware acceleration off, headless CI) throws during render and React
 * unmounts the whole page. With it, only the 3D layer is swapped for `fallback`.
 */
export default class WebGLBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('3D scene disabled:', error instanceof Error ? error.message : error)
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}
