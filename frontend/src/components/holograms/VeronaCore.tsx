'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ParticleField } from './ParticleField'
import type { AgentVisualState } from '@/hooks/useAgentVisualState'

interface VeronaCoreProps {
  state: AgentVisualState
  tier: 'high' | 'medium' | 'low'
}

// VERONA has a distinctly different motion profile — more angular, sharper
const STATE_SPEED: Record<AgentVisualState, number> = {
  idle: 0.2,
  listening: 0.5,
  thinking: 0.9,
  speaking: 0.6,
  researching: 1.1,
  verifying: 1.4, // Her verification state is her fastest — she is actively examining
  error: 0.1,
}

const STATE_EMISSIVE: Record<AgentVisualState, number> = {
  idle: 0.3,
  listening: 0.7,
  thinking: 1.0,
  speaking: 0.8,
  researching: 0.9,
  verifying: 1.6, // Verification glows brightest
  error: 0.2,
}

export function VeronaCore({ state, tier }: VeronaCoreProps) {
  const coreRef = useRef<THREE.Mesh>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const shard1Ref = useRef<THREE.Mesh>(null)
  const shard2Ref = useRef<THREE.Mesh>(null)

  const speed = STATE_SPEED[state]
  const emissiveIntensity = STATE_EMISSIVE[state]

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    if (coreRef.current) {
      // Verona's core is octahedral — sharper than Jarvis's icosahedron
      coreRef.current.rotation.y = t * speed * 0.4
      coreRef.current.rotation.z = Math.sin(t * speed * 0.5) * 0.15
      const scale = 1 + Math.sin(t * speed * 1.8) * 0.04
      coreRef.current.scale.setScalar(scale)
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = -t * speed * 1.2
      ring1Ref.current.rotation.x = Math.PI / 2 + Math.sin(t * speed * 0.6) * 0.25
    }

    if (ring2Ref.current) {
      ring2Ref.current.rotation.x = t * speed * 0.9
      ring2Ref.current.rotation.z = Math.PI / 3
    }

    // Orbiting shards — Verona's signature element
    if (shard1Ref.current) {
      shard1Ref.current.position.x = Math.cos(t * speed * 0.8) * 1.4
      shard1Ref.current.position.z = Math.sin(t * speed * 0.8) * 1.4
      shard1Ref.current.rotation.y = t * speed * 2
    }

    if (shard2Ref.current) {
      shard2Ref.current.position.x = Math.cos(t * speed * 0.8 + Math.PI) * 1.4
      shard2Ref.current.position.z = Math.sin(t * speed * 0.8 + Math.PI) * 1.4
      shard2Ref.current.rotation.y = -t * speed * 2
    }
  })

  const particleCount = tier === 'high' ? 140 : tier === 'medium' ? 50 : 0

  return (
    <group>
      {/* Octahedral core — angular, distinct from Jarvis */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[0.9, tier === 'high' ? 3 : 1]} />
        <meshStandardMaterial
          color="#DC2626"
          emissive="#991B1B"
          emissiveIntensity={emissiveIntensity}
          wireframe
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Inner glow */}
      <mesh>
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshBasicMaterial
          color="#DC2626"
          transparent
          opacity={0.12 * emissiveIntensity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Two perpendicular rings — simpler than Jarvis's three, but faster */}
      <mesh ref={ring1Ref}>
        <torusGeometry args={[1.3, 0.012, 6, 48]} />
        <meshStandardMaterial
          color="#DC2626"
          emissive="#DC2626"
          emissiveIntensity={emissiveIntensity * 0.9}
        />
      </mesh>

      <mesh ref={ring2Ref}>
        <torusGeometry args={[1.6, 0.008, 6, 48]} />
        <meshStandardMaterial
          color="#A8A29E"
          emissive="#991B1B"
          emissiveIntensity={emissiveIntensity * 0.5}
        />
      </mesh>

      {/* Orbiting tetrahedral shards — Verona's analytical "fragments" */}
      <mesh ref={shard1Ref}>
        <tetrahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial
          color="#DC2626"
          emissive="#DC2626"
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      <mesh ref={shard2Ref}>
        <tetrahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial
          color="#991B1B"
          emissive="#991B1B"
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {particleCount > 0 && (
        <ParticleField
          count={particleCount}
          color="#DC2626"
          radius={2.0}
          speed={speed * 0.25}
        />
      )}
    </group>
  )
}