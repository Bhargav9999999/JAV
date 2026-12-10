'use client'

import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { JarvisCore } from './JarvisCore'
import { VeronaCore } from './VeronaCore'
import { HologramFallback } from './HologramFallback'
import { useDeviceTier } from '@/hooks/useDeviceTier'
import type { AgentVisualState } from '@/hooks/useAgentVisualState'

interface HologramCanvasProps {
  agentId: 'jarvis' | 'verona'
  state: AgentVisualState
  className?: string
}

export function HologramCanvas({
  agentId,
  state,
  className = '',
}: HologramCanvasProps) {
  const tier = useDeviceTier()

  if (tier === 'low') {
    return <HologramFallback agentId={agentId} state={state} />
  }

  const isJarvis = agentId === 'jarvis'
  const bgColor = isJarvis ? '#020617' : '#0c0202'

  return (
    <div className={`relative ${className}`}>
      <Canvas
        camera={{ position: [0, 0, 4.5], fov: 45 }}
        dpr={tier === 'high' ? [1, 2] : [1, 1.5]}
        gl={{ antialias: tier === 'high', alpha: false }}
        style={{ background: bgColor }}
      >
        <ambientLight intensity={0.2} />
        <pointLight
          position={[2, 2, 3]}
          intensity={isJarvis ? 1.5 : 1.2}
          color={isJarvis ? '#0EA5E9' : '#DC2626'}
        />
        <pointLight position={[-2, -1, 2]} intensity={0.5} color="#ffffff" />

        <Suspense fallback={null}>
          {isJarvis ? (
            <JarvisCore state={state} tier={tier} />
          ) : (
            <VeronaCore state={state} tier={tier} />
          )}
        </Suspense>
      </Canvas>
    </div>
  )
}