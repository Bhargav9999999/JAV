'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ParticleField } from './ParticleField'
import type { AgentVisualState } from '@/hooks/useAgentVisualState'

interface JarvisCoreProps {
  state: AgentVisualState
  tier: 'high' | 'medium' | 'low'
}

const STATE_SPEED: Record<AgentVisualState, number> = {
  idle: 0.3,
  listening: 0.6,
  thinking: 1.2,
  speaking: 0.8,
  researching: 1.5,
  verifying: 1.0,
  error: 0.1,
}

const STATE_EMISSIVE: Record<AgentVisualState, number> = {
  idle: 0.4,
  listening: 0.8,
  thinking: 1.2,
  speaking: 1.0,
  researching: 1.5,
  verifying: 0.9,
  error: 0.3,
}

export function JarvisCore({ state, tier }: JarvisCoreProps) {
  const coreRef = useRef<THREE.Mesh>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const ring3Ref = useRef<THREE.Mesh>(null)

  const speed = STATE_SPEED[state]
  const emissiveIntensity = STATE_EMISSIVE[state]

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (coreRef.current) {
      coreRef.current.rotation.y = t * speed * 0.5
      coreRef.current.rotation.x = Math.sin(t * speed * 0.3) * 0.2
      const scale = 1 + Math.sin(t * speed * 2) * 0.05
      coreRef.current.scale.setScalar(scale)
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * speed
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * speed * 0.5) * 0.2
    }

    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * speed * 0.7
      ring2Ref.current.rotation.y = Math.PI / 4 + Math.cos(t * speed * 0.4) * 0.3
    }

    if (ring3Ref.current) {
      ring3Ref.current.rotation.x = t * speed * 0.4
      ring3Ref.current.rotation.y = -t * speed * 0.6
    }
  })

  const particleCount = tier === 'high' ? 180 : tier === 'medium' ? 60 : 0

  return (
    <group>
      {/* Central core */}
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.8, tier === 'high' ? 4 : 2]} />
        <meshStandardMaterial
          color="#0EA5E9"
          emissive="#06B6D4"
          emissiveIntensity={emissiveIntensity}
          wireframe
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Inner glow sphere */}
      <mesh>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshBasicMaterial
          color="#0EA5E9"
          transparent
          opacity={0.15 * emissiveIntensity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Rotating rings */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.2, 0.015, 8, 64]} />
        <meshStandardMaterial
          color="#06B6D4"
          emissive="#06B6D4"
          emissiveIntensity={emissiveIntensity * 0.8}
        />
      </mesh>

      <mesh ref={ring2Ref}>
        <torusGeometry args={[1.5, 0.01, 8, 64]} />
        <meshStandardMaterial
          color="#E2E8F0"
          emissive="#0EA5E9"
          emissiveIntensity={emissiveIntensity * 0.5}
        />
      </mesh>

      <mesh ref={ring3Ref}>
        <torusGeometry args={[1.8, 0.008, 8, 64]} />
        <meshStandardMaterial
          color="#0EA5E9"
          emissive="#06B6D4"
          emissiveIntensity={emissiveIntensity * 0.4}
        />
      </mesh>

      {particleCount > 0 && (
        <ParticleField
          count={particleCount}
          color="#06B6D4"
          radius={2.2}
          speed={speed * 0.3}
        />
      )}
    </group>
  )
}