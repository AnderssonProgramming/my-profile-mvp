import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { brand } from '../lib/brand'
import { motion } from '../lib/motion'
import { hexToRgb, placeholderCloud, splatTier, SPLAT_FRAGMENT, SPLAT_POINTS, SPLAT_VERTEX } from '../splat'

const SCALE = 1.7

/**
 * The shared hero splat, lit orange (the portfolio lights the same cloud blue). It lives in the
 * stage's scene, so it costs no second WebGL context. Dissolves as the hero scrolls away.
 * Tiering (../splat.ts): 'off' leaves it out, 'still' freezes it.
 */
export default function SplatFigure() {
  const tier = useMemo(() => splatTier(), [])
  if (tier === 'off') return null
  return <Figure count={SPLAT_POINTS[tier]} still={tier === 'still'} />
}

function Figure({ count, still }: { count: number; still: boolean }) {
  const group = useRef<THREE.Group>(null)
  const { size, viewport } = useThree()

  const geometry = useMemo(() => {
    const cloud = placeholderCloud(count)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(cloud.positions, 3))
    g.setAttribute('aData', new THREE.BufferAttribute(cloud.data, 2))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 1.6)
    return g
  }, [count])

  const material = useMemo(
    () =>
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: SPLAT_VERTEX,
        fragmentShader: SPLAT_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uScatter: { value: 0 },
          uSize: { value: 20 },
          uTint: { value: new THREE.Color(...hexToRgb(brand.orange)) },
          uAccent: { value: new THREE.Color(...hexToRgb(brand.yellow)) },
          uOpacity: { value: 0.3 },
        },
        transparent: true,
        depthWrite: false,
        // premultiplied colours, added: a glow over the dark page
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      }),
    [],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame((state, dt) => {
    if (!group.current) return
    const u = material.uniforms
    const t = still ? 0 : state.clock.elapsedTime
    u.uTime.value = t
    u.uScatter.value = Math.min(1, motion.hero * 1.4)
    // point size scales with the canvas, like the portfolio's
    u.uSize.value = size.height * state.viewport.dpr * 0.034 * SCALE
    group.current.visible = viewport.aspect >= 0.9 && motion.hero < 0.75
    // a sway, not a turntable: side-on, the figure is a sliver
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, 0.45 * Math.sin(t * 0.25) + motion.mouseX * 0.35, 4, dt)
  })

  return (
    <group ref={group} position={[0.2, -1.75, -3]} scale={SCALE}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  )
}
